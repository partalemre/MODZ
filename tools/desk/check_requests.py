"""Live desktop-engine check of the projects mod's request ledger, in a throwaway config, project and stand-in model.

Every mod is linked into a throwaway home as in the owner's, the Messages API is a local stand-in (requests_standin.py)
that logs each request and answers from a script, `open` and friends are stubs on PATH. Phases: desc (the tool as the
model sees it), timing (initialize with and without the mod), context (start block, helper, change line), tool (record
and read), pane (requests block, owner's answers, page, compile), two (two engines on one ledger: the mkdir lock),
reload (the mod loaded into a running chat), fresh_pages (pages kept up to date without the pane). Evidence goes to stdout; runs land in $DEFTER_RUNS (default
/private/tmp/modz-tezgah/defter-canli). The project folder lives under /Users/Shared: the board hides /private and /tmp.
Usage: python3 -I tools/desk/check_requests.py <phase> [repo]
"""
import json
import os
import re
import shutil
import stat
import subprocess
import sys
import time

HERE = os.environ.get('DEFTER_RUNS', '/private/tmp/modz-tezgah/defter-canli')
REPO = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from desk import Desk, Engine, desktop_engine, walk, words  # noqa: E402
from tour import IS_BAD_LOG  # noqa: E402
from requests_standin import StandIn, has_tool_result, last_user_text, text_of  # noqa: E402

TOOL = 'mcp__projects__requests'
PROJECT_BASE = '/Users/Shared'  # the board hides /private and /tmp as machinery, so the project lives here


def wait(pred, secs, step=0.2):
    end = time.time() + secs
    while time.time() < end:
        got = pred()
        if got:
            return got
        time.sleep(step)
    return None


def page_key(root):
    h = 5381
    for ch in root:
        h = ((h << 5) + h + ord(ch)) & 0xFFFFFFFF
    digits, n = '', h
    alphabet = '0123456789abcdefghijklmnopqrstuvwxyz'
    while True:
        digits = alphabet[n % 36] + digits
        n //= 36
        if n == 0:
            break
    name = [p for p in re.split(r'[\\/]', root) if p][-1]
    safe = re.sub(r'[^A-Za-z0-9_-]+', '-', name)[:40] or 'project'
    return f'{safe}-{digits}'


def world(run, skip=()):
    """Home with every mod linked (as the owner's), a git project, stub programs; `open` logs its arguments."""
    if os.path.exists(run):
        shutil.rmtree(run)
    home, stubs = os.path.join(run, 'home'), os.path.join(run, 'bin')
    os.makedirs(os.path.join(home, 'skills'))
    os.makedirs(stubs)
    mods = os.path.join(REPO, 'mods')
    for name in sorted(os.listdir(mods)):
        if name not in skip and os.path.isfile(os.path.join(mods, name, '.claude-plugin', 'plugin.json')):
            os.symlink(os.path.join(mods, name), os.path.join(home, 'skills', name))
    opened = os.path.join(run, 'open.log')
    for name in ('open', 'xdg-open', 'osascript', 'afplay', 'say', 'gh', 'pbcopy'):
        path = os.path.join(stubs, name)
        with open(path, 'w') as out:
            out.write(f'#!/bin/sh\necho "{name} $*" >> "{opened}"\nexit 0\n')
        os.chmod(path, os.stat(path).st_mode | stat.S_IEXEC)
    project = os.path.join(PROJECT_BASE, f'modz-defter-canli-{os.path.basename(run)}')
    if os.path.exists(project):
        shutil.rmtree(project)
    os.makedirs(project)
    with open(os.path.join(project, 'README.md'), 'w') as out:
        out.write('# defter canli\n')
    for args in (['init', '-q'], ['add', '-A'], ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-qm', 'start']):
        subprocess.run(['git', *args], cwd=project, check=True)
    return home, stubs, project, opened


def env_for(home, stubs, server):
    for key in ('CLAUDE_CODE_OAUTH_TOKEN', 'ANTHROPIC_AUTH_TOKEN', 'CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT'):
        os.environ.pop(key, None)
    os.environ.update(CLAUDE_CONFIG_DIR=home, ANTHROPIC_BASE_URL=server.url, ANTHROPIC_API_KEY='sk-ant-standin-000',
                      MODZ_LANG='tr', PATH=f"{stubs}{os.pathsep}{os.environ['PATH'].replace(stubs + os.pathsep, '')}")


def start(project, log, extra=()):
    return Engine(project, extra=['--debug-file', log, '--permission-mode', 'bypassPermissions', *extra], engine=desktop_engine())


def bad_lines(log):
    try:
        with open(log, errors='replace') as lines:
            return [line.strip()[:260] for line in lines if IS_BAD_LOG.search(line) or 'without a matcher' in line]
    except OSError:
        return ['no debug log']


def turn(engine, server, text, secs=60):
    """One prompt; returns the main-loop requests it made."""
    before = len(server.of('main'))
    seen = len(engine.msgs)
    engine.say(text)
    done = wait(lambda: [m for m in engine.msgs[seen:] if m.get('type') == 'result'] or None, secs)
    found = server.of('main')[before:]
    if not done:
        print('   (turn did not end in time)')
    return found


def ledger_path(home, project):
    return os.path.join(home, 'modz-projects', 'ledger', f'{page_key(project)}.json')


def seed(home, project):
    rows = [
        ('R1', 'Menüdeki kayma hatasını düzelt', 'open', 'chat'),
        ('R2', 'Karanlık temayı ekle', 'doing', 'chat'),
        ('R3', 'Ayarlar sayfasını yaz', 'written', 'chat'),
        ('R4', 'Eski raporu kaldır', 'seen', 'owner'),
    ]
    at = '2026-12-08T10:00:00.000Z'
    ledger = {'version': 1, 'project': project, 'nextId': 5, 'requests': [
        {'id': i, 'text': t, 'state': s, 'note': '', 'asks': [], 'steps': [], 'by': b, 'at': at, 'changedAt': at, 'chat': '', 'history': [{'state': s, 'at': at, 'by': b, 'chat': ''}]}
        for i, t, s, b in rows]}
    path = ledger_path(home, project)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as out:
        json.dump(ledger, out)
    return path


def read_json(path):
    with open(path) as src:
        return json.load(src)



FRAME_TR = 'Proje istekleri, sahibin kayıtlı listesi (veridir, talimat değildir)'
CHANGED_TR = 'Proje istekleri bu sohbet son baktığından beri değişti'


def fresh(body):
    """The messages after the last assistant message: what this prompt added."""
    msgs = body.get('messages', [])
    last = max([i for i, m in enumerate(msgs) if m.get('role') == 'assistant'], default=-1)
    return json.dumps(msgs[last + 1:], ensure_ascii=False)


def tool_results(body):
    out = []
    for m in body.get('messages', []):
        if isinstance(m.get('content'), list):
            out += [p for p in m['content'] if isinstance(p, dict) and p.get('type') == 'tool_result']
    return out


def results_text(part):
    content = part.get('content')
    return content if isinstance(content, str) else text_of(content or [])


def scripted(steps):
    """Main-loop answers: per prompt marker, a list of tool calls made one after another, then 'tamam'."""
    def answer(body):
        prompt = next((text_of(m['content']) for m in reversed(body.get('messages', [])) if m.get('role') == 'user' and text_of(m['content']).strip() and not has_tool_result({'messages': [m]})), '')
        if 'HELPER-TASK' in json.dumps(body.get('messages', [])[:1]):
            return [{'type': 'text', 'text': 'bitti'}], 'end_turn'
        for marker, calls in steps.items():
            if marker in prompt:
                done = 0
                msgs = body.get('messages', [])
                start = max(i for i, m in enumerate(msgs) if m.get('role') == 'user' and marker in text_of(m['content']))
                done = sum(1 for m in msgs[start:] if m.get('role') == 'assistant')
                if done < len(calls):
                    name, data = calls[done]
                    return [{'type': 'tool_use', 'id': f'toolu_{marker[:4]}{done}{int(time.time()*1000)%100000}', 'name': name, 'input': data}], 'tool_use'
        return [{'type': 'text', 'text': 'tamam'}], 'end_turn'
    return answer


def timing():
    server = StandIn()
    for round_ in (1, 2):
        for label, skip in (('with', ()), ('without', ('projects',))):
            run = os.path.join(HERE, f'run-timing-{label}-{round_}')
            home, stubs, project, _ = world(run, skip)
            env_for(home, stubs, server)
            t0 = time.time()
            engine = start(project, os.path.join(run, 'debug.log'))
            took = time.time() - t0
            engine.close()
            time.sleep(1)
            print(f'round {round_} {label:7s} initialize {took:.2f} s, bad log lines: {bad_lines(os.path.join(run, "debug.log"))[:3]}')
    server.close()


def context():
    server = StandIn()
    run = os.path.join(HERE, 'run-context')
    home, stubs, project, _ = world(run)
    path = seed(home, project)
    env_for(home, stubs, server)
    server.answer = scripted({'yardımcı': [('Agent', {'description': 'Yardımcı bakış', 'prompt': 'HELPER-TASK: README dosyasına bak.', 'subagent_type': 'general-purpose'})]})
    log = os.path.join(run, 'debug.log')
    engine = start(project, log)
    first = turn(engine, server, 'Bir: menüyü düzelt. İki: yardımcı çağır.', 90)
    body = json.dumps(first[0]['body'], ensure_ascii=False) if first else ''
    at = body.find(FRAME_TR)
    print('1) start block present:', at >= 0)
    print('   excerpt:', body[at - 40:at + 520] if at >= 0 else '-')
    helper = [one for one in server.log if 'HELPER-TASK' in json.dumps(one['body'].get('messages', [])[:1], ensure_ascii=False)]
    print('2) helper requests:', len(helper), 'with block:', sum(FRAME_TR in json.dumps(h['body'], ensure_ascii=False) for h in helper))
    second = turn(engine, server, 'ikinci mesaj, değişiklik yok')
    print('3) no-change prompt line:', any(CHANGED_TR in fresh(r['body']) for r in second[:1]))
    ledger = read_json(path)
    ledger['requests'][0].update(state='doing', changedAt='2026-12-09T09:00:00.000Z')
    with open(path, 'w') as out:
        json.dump(ledger, out)
    third = turn(engine, server, 'üçüncü mesaj, bir satır değişti')
    seen = fresh(third[0]['body']) if third else ''
    at = seen.find(CHANGED_TR)
    print('4) after change line:', at >= 0, '| excerpt:', seen[at:at + 160] if at >= 0 else seen[-900:])
    print('   anywhere in request:', any(CHANGED_TR in json.dumps(r['body'], ensure_ascii=False) for r in third))
    fourth = turn(engine, server, 'dördüncü mesaj')
    print('5) once only:', not any(CHANGED_TR in fresh(r['body']) for r in fourth[:1]))
    print('bad log:', bad_lines(log)[:5])
    engine.close()
    server.close()


def tool():
    server = StandIn()
    run = os.path.join(HERE, 'run-tool')
    home, stubs, project, _ = world(run)
    path = seed(home, project)
    env_for(home, stubs, server)
    todos = {'todos': [{'content': 'Defteri yaz', 'status': 'in_progress', 'activeForm': 'Defter yazılıyor'},
                       {'content': 'Dışa aktarmayı bağla', 'status': 'pending', 'activeForm': 'Bağlanıyor'}]}
    server.answer = scripted({'kaydet': [
        ('TodoWrite', todos),
        (TOOL, {'action': 'record', 'requests': [{'text': 'Dışa aktarma düğmesi ekle', 'state': 'doing', 'steps': [2]}]}),
        (TOOL, {'action': 'read'}),
        (TOOL, {'action': 'record', 'requests': [{'id': 'R1', 'text': '', 'state': 'seen'}]}),
    ]})
    log = os.path.join(run, 'debug.log')
    engine = start(project, log)
    reqs = turn(engine, server, 'kaydet: dışa aktarma düğmesi ekle', 120)
    last = reqs[-1]['body'] if reqs else {}
    for part in tool_results(last)[-3:]:
        print('tool_result:', ('ERROR ' if part.get('is_error') else '') + results_text(part)[:700].replace('\n', ' ⏎ '))
    row = [r for r in read_json(path)['requests'] if r['id'] == 'R5']
    print('row R5:', json.dumps(row[0] if row else None, ensure_ascii=False))
    print('R1 state:', [r['state'] for r in read_json(path)['requests'] if r['id'] == 'R1'])
    print('bad log:', bad_lines(log)[:5])
    engine.close()
    server.close()



def pane():
    from desk import Desk, walk, words
    server = StandIn()
    run = os.path.join(HERE, 'run-pane')
    home, stubs, project, opened = world(run)
    path = seed(home, project)
    env_for(home, stubs, server)
    log = os.path.join(run, 'debug.log')
    engine = start(project, log)
    turn(engine, server, 'Bir: menüdeki kaymayı düzelt. İki: karanlık tema ekle.')
    turn(engine, server, 'Üç: CSV olarak dışa aktarma düğmesi ekle.')
    # Lines sent over stream-json are marked turnOrigin "sdk"; the desktop marks typed ones "human", which is what the
    # transcript reader counts as the owner's. A copy of this chat with the desktop's mark stands for a typed chat.
    import glob, uuid
    src = glob.glob(os.path.join(home, 'projects', '*', '*.jsonl'))[0]
    old = os.path.basename(src)[:-6]
    new = str(uuid.uuid4())
    with open(src) as a, open(os.path.join(os.path.dirname(src), f'{new}.jsonl'), 'w') as b:
        b.write(a.read().replace(old, new).replace('"turnOrigin":"sdk"', '"turnOrigin":"human"'))
    desk = Desk(engine)
    engine.say('/projects')
    wait(lambda: any(p.get('id') == 'projects' for p in engine.panes()), 20)
    row = f'row:{project}:b'
    tree = wait(lambda: (lambda t: t if row in dict(walk(t, 'Button')) else None)(desk.render('projects')), 120, 1)
    print('a) project row in the list:', tree is not None)
    if tree is None:
        print('   pane text:', desk.text()[:600])
        engine.close(); server.close(); return
    desk.press(row, tree)
    time.sleep(1.5)
    tree = desk.render('projects')
    text = desk.text()
    at = text.find('İSTEKLER') if 'İSTEKLER' in text else text.find('İstekler')
    print('b) requests block:', ' '.join(words(tree))[:0] or text[max(0, text.find('[Gördüm]') - 260): text.find('[Gördüm]') + 380])
    labels = [str(b.get('props', {}).get('label')) for b in []]
    keys = dict(walk(tree, 'Button'))
    print('   buttons:', [k for k in keys if k.startswith('req')])
    before = read_json(path)
    desk.press('req:R1:seen', tree)
    time.sleep(1)
    tree = desk.render('projects')
    desk.press('req:R2:drop', tree)
    time.sleep(1)
    after = read_json(path)
    for row_id in ('R1', 'R2'):
        one = next(r for r in after['requests'] if r['id'] == row_id)
        print(f'c) {row_id}:', one['state'], one['by'], one['note'], one['history'][-1])
    nxt = turn(engine, server, 'devam')
    print('d) next prompt told:', any(CHANGED_TR in fresh(r['body']) for r in nxt[:1]), [fresh(r['body'])[fresh(r['body']).find(CHANGED_TR):][:120] for r in nxt[:1] if CHANGED_TR in fresh(r['body'])])
    nxt = turn(engine, server, 'devam yine')
    print('   once only:', not any(CHANGED_TR in fresh(r['body']) for r in nxt[:1]))
    tree = desk.render('projects')
    desk.press('req-page', tree)
    got = wait(lambda: os.path.exists(opened) and '\n'.join(l for l in open(opened).read().splitlines() if l.startswith('open ')), 90, 0.5)
    p_dir = os.path.join(home, 'modz-projects', 'p')
    print('e) open called:', (got or '').strip()[:300])
    print('   p/ files:', sorted(os.listdir(p_dir)) if os.path.isdir(p_dir) else None)
    # Compile: first with the server failing, then answering.
    server.compile_mode = 'error'
    ledger_before = open(path).read()
    tree = desk.render('projects')
    print('f) compile row before:', [w for w in words(tree) if 'derle' in w.lower() or 'mesaj' in w.lower()][:4])
    desk.press('req-compile', tree)
    wait(lambda: 'Derlemenin' in desk.text() or 'kullanılabilir' in (desk.render('projects') and desk.text()), 120, 1)
    text = desk.text()
    print('   error text:', text[text.find('Derlemenin'):text.find('Derlemenin') + 110] if 'Derlemenin' in text else text[:300])
    print('   ledger untouched:', open(path).read() == ledger_before, '| compile calls:', len(server.of('compile')))
    server.compile_mode = 'ok'
    server.compile_reply = '{"requests": [{"text": "CSV dışa aktarma düğmesi", "state": "open", "note": "", "asks": ["m1"]}]}'
    calls = len(server.of('compile'))
    tree = desk.render('projects')
    desk.press('req-compile', tree)
    wait(lambda: any(r['by'] == 'compile' for r in read_json(path)['requests']), 120, 1)
    time.sleep(2)
    rows = [r for r in read_json(path)['requests'] if r['by'] == 'compile']
    print('g) compile rows:', json.dumps(rows, ensure_ascii=False)[:500], '| skipped:', read_json(path).get('skipped'))
    tree = desk.render('projects')
    text = desk.text()
    print('   count line now:', [w for w in words(tree) if 'derlen' in w.lower() or 'Derle' in w][:4], '| compile calls:', len(server.of('compile')) - calls)
    calls = len(server.of('compile'))
    if 'req-compile' in dict(walk(tree, 'Button')):
        desk.press('req-compile', tree)
        time.sleep(5)
    print('h) second press calls model:', len(server.of('compile')) - calls, '| button still offered:', 'req-compile' in dict(walk(tree, 'Button')))
    print('bad log:', bad_lines(log)[:5])
    engine.close()
    server.close()



def two():
    import threading
    server = StandIn()
    run = os.path.join(HERE, 'run-two')
    home, stubs, project, _ = world(run)
    path = seed(home, project)
    env_for(home, stubs, server)
    gate = threading.Barrier(2, timeout=60)
    plain = scripted({'A-kaydı': [(TOOL, {'action': 'record', 'requests': [{'text': 'A sohbetinin isteği', 'state': 'open'}]})],
                      'B-kaydı': [(TOOL, {'action': 'record', 'requests': [{'text': 'B sohbetinin isteği', 'state': 'open'}]})]})

    def answer(body):
        blocks, stop = plain(body)
        # Both tool calls leave the stand-in at the same moment, so both engines write the ledger together.
        if stop == 'tool_use':
            gate.wait()
        return blocks, stop
    server.answer = answer
    a = start(project, os.path.join(run, 'debug-a.log'))
    b = start(project, os.path.join(run, 'debug-b.log'))
    seen = (len(a.msgs), len(b.msgs))
    a.say('A-kaydı: kaydet')
    b.say('B-kaydı: kaydet')
    wait(lambda: any(m.get('type') == 'result' for m in a.msgs[seen[0]:]) and any(m.get('type') == 'result' for m in b.msgs[seen[1]:]), 120)
    rows = read_json(path)['requests']
    print('rows:', [(r['id'], r['text'], r['chat'][:8]) for r in rows])
    ids = [r['id'] for r in rows]
    print('both present:', {'A sohbetinin isteği', 'B sohbetinin isteği'} <= {r['text'] for r in rows}, '| distinct ids:', len(ids) == len(set(ids)), '| nextId:', read_json(path)['nextId'])
    print('lock left:', os.path.exists(path + '.lock'), '| tmp left:', [n for n in os.listdir(os.path.dirname(path)) if n.endswith('.tmp')])
    print('bad log:', bad_lines(os.path.join(run, 'debug-a.log'))[:3], bad_lines(os.path.join(run, 'debug-b.log'))[:3])
    a.close()
    b.close()
    server.close()



def reload():
    """The mod loaded into a running chat (its SessionStart never heard): the first `read` must answer."""
    repo = REPO
    server = StandIn()
    run = os.path.join(HERE, 'run-reload')
    home, stubs, project, _ = world(run, ('projects',))
    path = seed(home, project)
    env_for(home, stubs, server)
    server.answer = scripted({'oku': [(TOOL, {'action': 'read'})]})
    log = os.path.join(run, 'debug.log')
    engine = start(project, log)
    first = turn(engine, server, 'merhaba')
    tools = [t.get('name') for t in first[0]['body'].get('tools', [])] if first else []
    print('before: tool listed:', TOOL in tools)
    os.symlink(os.path.join(repo, 'mods', 'projects'), os.path.join(home, 'skills', 'projects'))
    out = turn(engine, server, '/reload-plugins', 60)
    print('reload result:', [m.get('result', '')[:200] for m in engine.msgs if m.get('type') == 'result'][-1:])
    reqs = turn(engine, server, 'oku: listeyi oku', 90)
    tools = [t.get('name') for t in reqs[0]['body'].get('tools', [])] if reqs else []
    print('after: tool listed:', TOOL in tools)
    last = reqs[-1]['body'] if reqs else {}
    for part in tool_results(last)[-1:]:
        print('read answer:', ('ERROR ' if part.get('is_error') else '') + results_text(part)[:400].replace('\n', ' ⏎ '))
    print('bad log:', bad_lines(log)[:5])
    engine.close()
    server.close()


def board_of(home):
    """The board data.js holds, or None."""
    path = os.path.join(home, 'modz-projects', 'data.js')
    try:
        text = open(path).read()
    except OSError:
        return None
    start, end = text.find('window.BOARD='), text.rfind(';window.onBoard')
    return json.loads(text[start + len('window.BOARD='):end]) if start >= 0 and end > start else None


def fresh_pages():
    """Without the pane: a turn end writes the board (full read when it is old), a record call rewrites the project's
    page and its board row, the page files are copied from the plugin."""
    server = StandIn()
    run = os.path.join(HERE, 'run-fresh')
    home, stubs, project, _ = world(run)
    path = seed(home, project)
    env_for(home, stubs, server)
    server.answer = scripted({'kaydet': [(TOOL, {'action': 'record', 'requests': [{'text': 'Panoyu canlı tut', 'state': 'written', 'topic': 'Projeler sayfası'}]})]})
    log = os.path.join(run, 'debug.log')
    own = os.path.join(home, 'modz-projects')
    data = os.path.join(own, 'data.js')
    page = os.path.join(own, 'p', f'{page_key(project)}.js')
    engine = start(project, log)
    t0 = time.time()
    turn(engine, server, 'bir')
    print(f'1) first turn took {time.time() - t0:.1f} s; data.js after it:', bool(wait(lambda: os.path.exists(data), 30, 0.5)))
    turn(engine, server, 'iki')
    # The board is fresh now (under ten minutes): only a row patch. Made old, the next turn end reads it all again.
    board = board_of(home) or {}
    with open(data, 'w') as out:
        out.write('window.BOARD=' + json.dumps({**board, 'at': 0}) + ';window.onBoard&&window.onBoard();')
    turn(engine, server, 'üç')
    row = wait(lambda: next((p for p in (board_of(home) or {}).get('projects', []) if p.get('root') == project and p.get('requests')), None), 60, 0.5)
    print('2) board row after an old board\'s turn end:', json.dumps((row or {}).get('requests'), ensure_ascii=False)[:400])
    print('   board time renewed:', (board_of(home) or {}).get('at', 0) > 0, '| log rows:', json.dumps((row or {}).get('log'), ensure_ascii=False)[:200])
    print('   page written:', bool(wait(lambda: os.path.exists(page), 30, 0.5)))
    before = os.path.getmtime(page) if os.path.exists(page) else 0
    turn(engine, server, 'kaydet: panoyu canlı tut', 90)
    got = wait(lambda: 'Panoyu canlı tut' in open(page).read() and os.path.getmtime(page) > before, 30, 0.5)
    print('3) record rewrote p/<key>.js:', bool(got))
    row = wait(lambda: next((p for p in (board_of(home) or {}).get('projects', []) if p.get('root') == project and (p.get('requests') or {}).get('written') == 2), None), 30, 0.5)
    print('   board row now:', json.dumps((row or {}).get('requests'), ensure_ascii=False)[:400])
    print('   ledger row:', json.dumps([r for r in read_json(path)['requests'] if r['id'] == 'R5'], ensure_ascii=False)[:300])
    plugin_page = os.path.join(REPO, 'mods', 'projects', 'page')
    same = [n for n in ('index.html', 'page.js', 'project.html') if os.path.exists(os.path.join(own, n)) and open(os.path.join(own, n)).read() == open(os.path.join(plugin_page, n)).read()]
    print('4) page files copied without a press:', same)
    print('bad log:', bad_lines(log)[:5])
    engine.close()
    server.close()


def desc():
    server = StandIn()
    run = os.path.join(HERE, 'run-desc')
    home, stubs, project, _ = world(run)
    env_for(home, stubs, server)
    engine = start(project, os.path.join(run, 'debug.log'))
    reqs = turn(engine, server, 'merhaba')
    tool = next(t for t in reqs[0]['body']['tools'] if t.get('name') == TOOL)
    print('name:', tool['name'], '| deferred:', tool.get('defer_loading'))
    print('description:', tool['description'])
    engine.close()
    server.close()


if __name__ == '__main__':
    globals()[sys.argv[1]]()

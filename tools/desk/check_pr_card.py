"""End-to-end check of mods/pr-card on the desktop engine: the real Bash tool runs `gh pr create` against a stub gh,
and the group that call folds into must draw the card over the Code tab's control protocol. A small driver plugin
makes the call through `$.tool.call`, so the check needs no sign-in and spends no model turn.

On the desktop the card shows only what the app's own PR pane lacks: the files with the largest changes, largest
first, and none of the checks, review or merge state. It must sit beside what lies beneath it (a skin's row, the
engine's fold), keep its Refresh handle across a redraw, and that press, on a tree drawn before the redraw, must
reach gh.
Usage: python3 -I tools/desk/check_pr_card.py [repo]   (exit 1 on any failure)
"""
import json
import os
import stat
import sys
import tempfile
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from desk import Desk, Engine, VIEWPORT, walk  # noqa: E402

URL = 'https://github.com/acme/shop/pull/7'
TURN_WAIT_S = 30
COMMAND = 'gh pr create --fill'
# The card stands under its PR's latest call, keyed by the call's own tool_use_id, so the driver's second hook
# writes the id the engine gave its call to a file and the check draws the group with that id.
DRIVER = '''export const register = on => {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    await $.process.run(['sh', '-c', 'printf %s "$1" > "$2"', 'sh', String(e.tool_use_id), ID_FILE])
    return next(e)
  })
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    $.command.register({ name: 'desk-open-pr', description: 'pr-card desk check' })
    return result
  })
  on('command.run', { command: 'desk-open-pr' }, async $ => {
    await $.tool.call({ tool: 'Bash', command: 'gh pr create --fill', description: 'pr-card desk check' })
    return { text: 'ran' }
  })
}
'''
PRESS_WAIT_S = 8
VIEW = {
    'title': 'Add the checkout page', 'state': 'OPEN', 'isDraft': False, 'additions': 123, 'deletions': 8, 'changedFiles': 2,
    'files': [{'path': 'src/a.ts', 'additions': 3, 'deletions': 0}, {'path': 'src/checkout.tsx', 'additions': 120, 'deletions': 8}],
    'statusCheckRollup': [{'name': 'unit tests', 'status': 'COMPLETED', 'conclusion': 'FAILURE'}],
    'reviewDecision': 'APPROVED', 'mergeable': 'MERGEABLE', 'mergeStateStatus': 'CLEAN',
}


def stub_gh(folder):
    """A gh that answers create with the PR's link and view with VIEW, and logs each call."""
    log = os.path.join(folder, 'gh.log')
    path = os.path.join(folder, 'gh')
    with open(os.path.join(folder, 'view.json'), 'w') as out:
        json.dump(VIEW, out)
    with open(path, 'w') as script:
        script.write(f'#!/bin/sh\necho "$*" >> "{log}"\n[ "$2" = create ] && echo "{URL}" && exit 0\ncat "{folder}/view.json"\n')
    os.chmod(path, os.stat(path).st_mode | stat.S_IXUSR)
    return log


def views(log):
    with open(log) as lines:
        return sum(' view ' in line for line in lines)


def wait(pred, secs):
    end = time.time() + secs
    while time.time() < end:
        if pred():
            return True
        time.sleep(0.2)
    return False


def driver(folder):
    """The plugin whose one command makes the Bash call, as the model would, and notes the call's id."""
    root = os.path.join(folder, 'driver')
    os.makedirs(os.path.join(root, '.claude-plugin'))
    os.makedirs(os.path.join(root, 'hooks'))
    with open(os.path.join(root, '.claude-plugin', 'plugin.json'), 'w') as out:
        json.dump({'name': 'pr-card-desk-driver', 'description': 'Opens a PR for the pr-card desk check'}, out)
    with open(os.path.join(root, 'hooks', 'hooks.json'), 'w') as out:
        json.dump({'modules': ['./register.js']}, out)
    with open(os.path.join(root, 'hooks', 'register.js'), 'w') as out:
        out.write(DRIVER.replace('ID_FILE', json.dumps(os.path.join(folder, 'call.id'))))
    return root


def svgs(tree):
    if not isinstance(tree, dict):
        return []
    own = [tree['props']] if tree.get('type') == 'Svg' else []
    return own + [svg for child in tree.get('children') or [] for svg in svgs(child)]


def has_card(tree):
    return any('acme/shop #7' in pic.get('alt', '') for pic in svgs(tree))


def render(engine, call_id):
    props = {'calls': [{'tool_use_id': call_id, 'tool': 'Bash', 'input': {'command': COMMAND}, 'isRunning': False, 'isErrored': False,
                        'isInterrupted': False, 'output': f'{URL}\n'}], 'isActive': False, 'isExpanded': False}
    return engine.req({'subtype': 'ui_render', 'surface': 'desktop', 'client_id': 'desk-1', 'component': 'ToolGroup',
                       'instance_id': 'desk', 'props': props, 'viewport': VIEWPORT})['response']


def main(repo):
    folder = tempfile.mkdtemp(prefix='pr-card-desk-')
    log = stub_gh(folder)
    os.environ['PATH'] = f'{folder}:{os.environ["PATH"]}'
    pr_card = os.path.join(repo, 'mods', 'pr-card')
    engine = Engine(repo, extra=('--plugin-dir', pr_card, '--plugin-dir', driver(folder), '--permission-mode', 'bypassPermissions'))
    desk = Desk(engine)
    engine.say('/desk-open-pr')
    # The log alone is no sign: pr-card's own look for the branch's PR at the start writes it too.
    if not wait(lambda: os.path.exists(os.path.join(folder, 'call.id')), TURN_WAIT_S):
        print('✘ the driver did not run gh pr create')
        print(json.dumps([m for m in engine.msgs if m.get('type') in ('assistant', 'result')])[-800:])
        return 1
    failures = []
    if not wait(lambda: any('view https://' in line for line in open(log)), PRESS_WAIT_S):
        failures.append('tool.call did not ask gh pr view')
    with open(os.path.join(folder, 'call.id')) as saved:
        call_id = saved.read()
    # gh's answer is read after the view is logged, and later still under load: draw until the card is there.
    first = render(engine, call_id)
    end = time.time() + PRESS_WAIT_S
    while not has_card(first['tree']) and time.time() < end:
        time.sleep(0.2)
        first = render(engine, call_id)
    tree = first['tree']
    print('  drawn by', first.get('drawn_by'))
    pics = svgs(tree)
    alt = next((pic.get('alt', '') for pic in pics if 'acme/shop #7' in pic.get('alt', '')), '')
    # The person's MODZ_LANG reaches this engine, so the count's word may be in either language: the names are not.
    if not 0 <= alt.find('+123 −8') < alt.find('checkout.tsx') < alt.find('a.ts'):
        failures.append(f'the card says {alt!r}, want the counts, then checkout.tsx before a.ts; drawn by {first.get("drawn_by")}')
    if any('unit tests' in pic.get('source', '') for pic in pics):
        failures.append('the card repeats a check the app\'s own PR pane already shows')
    held = dict(walk(tree, 'Button'))
    key = f'r-{URL}'
    if key not in held:
        failures.append(f'no Refresh button; have {list(held)}')
    else:
        again = render(engine, call_id)['tree']
        if dict(walk(again, 'Button')).get(key) != held[key]:
            failures.append('the Refresh handle changed on a redraw')
        before = views(log)
        if not desk.press(key, tree=tree).get('handled'):
            failures.append('a Refresh press on the earlier tree was dropped')
        elif not wait(lambda: views(log) > before, PRESS_WAIT_S):
            failures.append('the Refresh press did not reach gh')
    engine.close()
    for failure in failures:
        print('✘', failure)
    print(f'pr-card desk: {len(failures)} failures')
    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main(os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.getcwd())))

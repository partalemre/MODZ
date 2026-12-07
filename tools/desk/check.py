"""End-to-end check of the MODZ mods on the desktop engine, the way the Code tab drives them.

A session starts in the repo with every linked mod, a desktop attaches, and the MODZ hub stays closed until the strip's "Open panel" button is pressed. Each hub
row is pressed on a tree drawn before a redraw (what a desktop click is) and must swap the one panel to that mod:
its pane open, the hub closed, nothing else left as a tab, also when the hub holds the keyboard (a desktop click into its
body) and when the row is pressed a second time. A client that leaves and comes back finds the same pane. That pane must draw a tree of its own, keep each button's
press handle across a focus flip, and offer "‹ modz", whose press swaps the panel back to the hub alone. Its Svgs
(save a pressed row's still image, kit/press.tsx) must be interactive frames that entered as it opened, say their colour scheme and keep their very sources on a
redraw (kit/moving.ts), else the desktop rebuilds each frame and its loops restart. The band must draw a tree of its
own too, and the prompt footer (SessionMode) the engine's labels plus a "modz panel" button: a press on the tree drawn before
a redraw takes the hub away, the next brings it back alone. In the band only this repo's mods are held to the
pinned-handle rule; another plugin's buttons there are named, not failed. The catalog must list another mod's slash
commands: the engine itself enumerates them, so the hub keeps no table of its own.
Run from a checkout the home's skills links do not point at (a worktree), the mods checked are this checkout's own,
in a throwaway home and project as the tour's: otherwise the main checkout's mods would stand in and pass for them.
Usage: python3 -I tools/desk/check.py [repo]   (exit 1 on any failure)
"""
import json
import os
import re
import shutil
import sys
import tempfile
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from desk import Desk, Engine, walk, words  # noqa: E402
from tour import SKIP_ROWS, world  # noqa: E402

HUB = 'modz'
SETTLE_S = 1.5
OPEN_WAIT_S = 8


def handles(tree, owners=None):
    """Each pressable element's handle; with `owners`, only those plugins' elements."""
    return {f'{kind}:{key}': p['handle'] for kind in ('Button', 'Input', 'Select') for key, p in walk(tree, kind)
            if owners is None or p['plugin'] in owners}


def own_mods(repo):
    """The plugin names this repo ships: the band check holds only them to the pinned-handle rule."""
    mods = os.path.join(repo, 'mods')
    manifests = [os.path.join(mods, name, '.claude-plugin', 'plugin.json') for name in os.listdir(mods)]
    return {json.load(open(path))['name'] for path in manifests if os.path.isfile(path)}


def check_band(desk, owners, is_new_home=False):
    """The band draws a tree, and MODZ's own buttons keep their handles across a focus flip. Other
    plugins' buttons are theirs to pin: they are named, not failed. In a throwaway home no mod has anything to say
    above the prompt (no usage, no turn, no notice), so every band hook passes the engine's own tree through."""
    first = desk.render('above-prompt', 'AbovePrompt')
    if not isinstance(first, dict) or first.get('type') == 'engine':
        return (None, ['nothing to say in a new home']) if is_new_home else ('AbovePrompt above-prompt: drew no tree of its own', [])
    desk.render('above-prompt', 'AbovePrompt', {'isFocused': False, 'bodyColumns': 80})
    again = desk.render('above-prompt', 'AbovePrompt')
    others = sorted({p['plugin'] for kind in ('Button', 'Input', 'Select') for _, p in walk(first, kind)} - owners)
    same = handles(first, owners) == handles(again, owners)
    return (None if same else 'AbovePrompt above-prompt: press handles changed on a redraw'), others


def wait(pred, secs):
    end = time.time() + secs
    while time.time() < end:
        if pred():
            return True
        time.sleep(0.2)
    return False


def check_site(desk, inst, comp='Pane'):
    """A tree of the mod's own (not the engine's fallback), whose handles survive a focus flip."""
    first = desk.render(inst, comp)
    if not isinstance(first, dict) or first.get('type') == 'engine':
        return f'{comp} {inst}: drew no tree of its own'
    desk.render(inst, comp, {'isFocused': False, 'bodyColumns': 80})
    again = desk.render(inst, comp)
    return None if handles(first) == handles(again) else f'{comp} {inst}: press handles changed on a redraw'


# A pressed row: a row box whose own drawing (an icon) stands beside the button that row presses (a hub row: the
# icon, then its name as a button). That drawing is a plain still picture by design; every other drawing is held to
# the frame rules. Only the row's direct Svg children count, never a drawing deeper in the tree under some button.
ROW_BUTTON_DEPTH = 3


def buttons(tree, depth=None):
    """The Buttons in a tree, to `depth` levels below it when given."""
    if not isinstance(tree, dict):
        return []
    own = [tree] if tree.get('type') == 'Button' else []
    if depth == 0:
        return own
    deeper = None if depth is None else depth - 1
    return own + [b for child in tree.get('children') or [] for b in buttons(child, deeper)]


def is_press_row(tree):
    """A row box holding a drawing of its own and, within a few levels, the button the row is pressed by."""
    if not isinstance(tree, dict) or tree.get('type') != 'Box' or tree.get('props', {}).get('flexDirection') != 'row':
        return False
    kids = [c for c in tree.get('children') or [] if isinstance(c, dict)]
    return any(c.get('type') == 'Svg' for c in kids) and len(buttons(tree, ROW_BUTTON_DEPTH)) > 0


def has_cover(tree):
    """A box whose drawing lies under a control laid over it (the "‹ modz" over a pane's head line). A frame there
    would take the click, so the drawing is a plain image."""
    over = [c for c in tree.get('children') or [] if isinstance(c, dict) and c.get('type') == 'Box' and c.get('props', {}).get('position') == 'absolute']
    return any(buttons(box) for box in over)


def svgs(tree, is_pressed=False):
    """(alt, props, is_pressed) for every Svg in a tree, in document order; `is_pressed`: the direct drawing of a
    pressed row, or under a control laid over it."""
    if not isinstance(tree, dict):
        return []
    own = [(tree['props'].get('alt'), tree['props'], is_pressed)] if tree.get('type') == 'Svg' else []
    is_row = tree.get('type') == 'Box' and is_press_row(tree)
    is_covered = is_pressed or (tree.get('type') == 'Box' and has_cover(tree))
    found = []
    for child in tree.get('children') or []:
        is_direct_svg = isinstance(child, dict) and child.get('type') == 'Svg'
        found += svgs(child, is_covered or (is_row and is_direct_svg))
    return own + found


def check_motion(desk, inst):
    """The pane's drawings in motion: kept frames that entered, said their scheme and hold still on a redraw."""
    # A pressed row's drawing is a still image under its buttons (a frame would swallow the click): held to the
    # stable-source rule, not to the frame and entrance rules.
    first, again = svgs(desk.render(inst)), svgs(desk.render(inst))
    if not first:
        return None
    framed = [(alt, props) for alt, props, is_pressed in first if not is_pressed]
    plain = [alt for alt, props in framed if not props.get('isInteractive')]
    if plain:
        return f'Pane {inst}: {len(plain)} Svg not interactive, e.g. {plain[0]!r}'
    if framed and not any('m-in' in props['source'] for _, props in framed):
        return f'Pane {inst}: no drawing entered as the pane opened'
    if not all(':root{color-scheme:' in props['source'] for _, props in framed):
        return f'Pane {inst}: a drawing does not say its colour scheme'
    moved = [alt for (alt, a, _), (_, b, _) in zip(first, again) if a['source'] != b['source']]
    return f'Pane {inst}: {len(moved)} source(s) changed on a redraw, e.g. {moved[0]!r}' if moved else None


def ids(engine):
    return [p['id'] for p in engine.panes()]


def check_home(desk, engine, inst):
    """The panel's way back: a "‹ modz" press that leaves the hub alone in the panel."""
    tree = desk.render(inst)
    if 'modz-home' not in [key for key, _ in walk(tree, 'Button')]:
        return f'Pane {inst}: no ‹ modz button'
    if not desk.press('modz-home', tree=tree).get('handled'):
        return f'Pane {inst}: the ‹ modz press was dropped'
    back = wait(lambda: ids(engine) == [HUB] and shows_rows(desk), OPEN_WAIT_S)
    return None if back else f'Pane {inst}: ‹ modz left {ids(engine)} (want the hub alone, drawing its rows)'


# Rows whose page the hub draws in its own pane (mods/modz/hooks/pages/): the panel stays the hub's.
HUB_PAGES = ('open-plan', 'open-agents', 'open-checkpoints', 'open-files', 'open-tests', 'open-usage', 'open-modz-mods', 'open-modz-links', 'open-modz-weight', 'open-modz-updates')


def shows_rows(desk):
    """Whether the hub's pane draws the hub (its rows), not one of the pages it draws."""
    return any(key.startswith('open-') for key, _ in walk(desk.render(HUB), 'Button'))


def bring_hub(desk, engine):
    """The hub alone in the panel, by "‹ modz" on a page it draws or /modz when a check left something else there."""
    if ids(engine) == [HUB]:
        if shows_rows(desk):
            return True
        desk.press('modz-home', tree=desk.render(HUB))
        return wait(lambda: shows_rows(desk), OPEN_WAIT_S)
    engine.say('/modz')
    return wait(lambda: HUB in ids(engine), OPEN_WAIT_S * 2)


def press_row(desk, engine, row):
    """A press on the stale hub tree; the problem, or None once the row's pane alone holds the panel."""
    if not bring_hub(desk, engine):
        return f'hub {row}: the hub could not be brought back'
    stale = desk.render(HUB)
    desk.render(HUB, props={'isFocused': False, 'bodyColumns': 80})
    if not desk.press(row, tree=stale).get('handled'):
        return f'hub {row}: a press on the earlier tree was dropped'
    if row in HUB_PAGES:
        paged = wait(lambda: ids(engine) == [HUB] and not shows_rows(desk), OPEN_WAIT_S)
        return None if paged else f'hub {row}: the hub\'s pane did not turn to the page (panel {ids(engine)})'
    swapped = wait(lambda: len(ids(engine)) == 1 and ids(engine) != [HUB], OPEN_WAIT_S)
    return None if swapped else f'hub {row}: the panel holds {ids(engine)}, want only the row\'s pane'


def check_held(desk, engine, row):
    """A desktop click lands in the hub's body first, so the hub holds the keyboard: one press must still swap."""
    if not bring_hub(desk, engine):
        return f'hub {row}: the hub could not be brought back'
    desk.hold(HUB)
    problem = press_row(desk, engine, row)
    return f'{problem} (the hub held the keyboard)' if problem else check_home(desk, engine, ids(engine)[0])


def check_row(desk, engine, row):
    """One press swaps the panel to the row's pane; that pane then draws and goes home; so does a held press."""
    problem = press_row(desk, engine, row)
    shown = ids(engine)
    print(f'  {row:<20} pressed ✔  panel {"✘ " + str(shown) if problem else "✔ " + shown[0]}')
    if problem:
        return [problem]
    problems = []
    time.sleep(SETTLE_S)
    for problem in (check_motion(desk, shown[0]), check_site(desk, shown[0]), check_home(desk, engine, shown[0])):
        problems += [problem] if problem else []
    problem = check_held(desk, engine, row)
    return problems + ([problem] if problem else [])


def check_reattach(desk, engine, row):
    """A client that leaves and comes back finds the mod's pane where it left it, the hub not over it."""
    problem = press_row(desk, engine, row)
    if problem:
        return f'reattach: {problem}'
    shown = ids(engine)
    desk.detach()
    desk.attach()
    time.sleep(SETTLE_S)
    return None if ids(engine) == shown else f'reattach: the panel went from {shown} to {ids(engine)}'


CATALOG = 'modz-mods'
# A catalog row is words (mods/modz/hooks/pane.tsx desktopRow), its commands on a line of their own ("/files");
# "/plugin" starts only the options line. The hub's own row does not count.
GUIDE_LINE = re.compile(r'^/(?!plugin\b)[\w-]+')


def guide_rows(tree):
    """The keys of the catalog rows (Box mod-<name>) that name a slash command, the hub's own aside."""
    if not isinstance(tree, dict):
        return []
    key = str((tree.get('props') or {}).get('key') or '')
    if tree.get('type') == 'Box' and key.startswith('mod-') and key != 'mod-modz':
        return [key] if any(GUIDE_LINE.match(word) for word in words(tree)) else []
    return [row for child in tree.get('children') or [] for row in guide_rows(child)]


def check_guide(desk, engine):
    """The catalog's index of commands: at least one other mod's command, as the engine lists it."""
    # The catalog's row sits in the Upkeep group, folded at first: open the group, then press the row.
    if not bring_hub(desk, engine):
        return 'guide: the hub could not be brought back'
    tree = desk.render(HUB)
    if 'fold-upkeep' in [key for key, _ in walk(tree, 'Button')] and f'open-{CATALOG}' not in [key for key, _ in walk(tree, 'Button')]:
        desk.press('fold-upkeep', tree=tree)
        time.sleep(SETTLE_S)
    problem = press_row(desk, engine, f'open-{CATALOG}')
    if problem:
        return f'guide: {problem}'
    rows = guide_rows(desk.render(HUB))
    return None if rows else 'guide: the catalog lists no other mod\'s slash command'


FOOTER_PROPS = {'modes': ['focus']}


def check_footer(desk, engine):
    """The footer keeps the engine's labels and its "modz panel" button shows the hub, and never takes it away."""
    if not bring_hub(desk, engine):
        return 'footer: the hub could not be brought back first'
    tree = desk.render('session-mode', 'SessionMode', FOOTER_PROPS)
    if not isinstance(tree, dict) or tree.get('type') == 'engine':
        return 'footer: drew no tree of its own'
    if 'focus' not in ' '.join(words(tree)):
        return 'footer: the engine\'s labels were dropped'
    if handles(tree) != handles(desk.render('session-mode', 'SessionMode', FOOTER_PROPS)):
        return 'footer: press handles changed on a redraw'
    for label in ('first', 'second'):
        stale = desk.tree
        desk.render('session-mode', 'SessionMode', FOOTER_PROPS)
        if not desk.press('modz-panel', tree=stale).get('handled'):
            return f'footer: the panel press ({label}) was dropped'
        if not wait(lambda: ids(engine) == [HUB], OPEN_WAIT_S):
            return f'footer: the {label} press left {ids(engine)}, want {[HUB]}'
    return None


# The strip's way to the panel: a named button (savvy-progress hooks/strip-row.tsx).
CHIP = 'savvy-panel'


def check_start(desk, engine, is_new_home=False):
    """The hub stays closed at session start, and one press on the strip's "Open panel" button opens it."""
    time.sleep(SETTLE_S)
    if ids(engine):
        return f'start: the panel opened by itself with {ids(engine)}'
    band = desk.render('above-prompt', 'AbovePrompt')
    if CHIP not in [key for key, _ in walk(band, 'Button')]:
        return None if is_new_home and bring_hub(desk, engine) else 'start: the strip drew no "Open panel" button'
    if not desk.press(CHIP, tree=band).get('handled'):
        return 'start: the "Open panel" press was dropped'
    return None if wait(lambda: ids(engine) == [HUB], OPEN_WAIT_S) else f'start: the "Open panel" press left {ids(engine)}, want the hub'


def check_kept_tab(engine):
    """A tab the desktop kept from before an engine restart: asked to draw, the hub this engine never opened opens."""
    desk = Desk(engine)
    time.sleep(SETTLE_S)
    if ids(engine):
        return f'kept tab: the panel opened by itself with {ids(engine)}'
    desk.render(HUB)
    return None if wait(lambda: ids(engine) == [HUB], OPEN_WAIT_S) else f'kept tab: a draw of the hub left {ids(engine)}, want the hub'


def is_linked_here(repo):
    """Whether the home's skills links load this checkout's mods (the hub's link stands for them all)."""
    link = os.path.expanduser('~/.claude/skills/modz')
    return os.path.realpath(link) == os.path.realpath(os.path.join(repo, 'mods', 'modz'))


# A row whose mod opens a pane of its own (the hub draws the Tests, Usage, Restore points and Plan pages itself).
RELOAD_ROW = 'open-handoff'
RELOAD_PANE = 'handoff'
RELOADED = 'modz@skills-dir reloaded in'


def reloads(log):
    try:
        with open(log, errors='replace') as lines:
            return sum(RELOADED in line for line in lines)
    except OSError:
        return 0


def swap_then_reload(engine, desk, home, log):
    """Row press swaps the panel; then the hub's bundle is rebuilt (its copy here) and its pane asked to draw once."""
    engine.say('/modz')
    if not wait(lambda: ids(engine) == [HUB], OPEN_WAIT_S * 2):
        return 'reload: the hub could not be brought up'
    stale = desk.render(HUB)
    desk.hold(HUB)
    if not desk.press(RELOAD_ROW, tree=stale).get('handled') or not wait(lambda: ids(engine) == [RELOAD_PANE], OPEN_WAIT_S):
        return f'reload: {RELOAD_ROW} left {ids(engine)}, want the {RELOAD_PANE} pane alone'
    before = reloads(log)
    with open(os.path.join(home, 'skills', HUB, 'hooks', 'bundle.js'), 'a') as bundle:
        bundle.write(f'\n// rebuilt {time.time()}\n')
    if not wait(lambda: reloads(log) > before, OPEN_WAIT_S * 2):
        return 'reload: the rebuilt hub did not reload'
    time.sleep(SETTLE_S)
    desk.render(HUB)
    time.sleep(SETTLE_S)
    return None if ids(engine) == [RELOAD_PANE] else f'reload: a draw of the reloaded hub left {ids(engine)}, want the {RELOAD_PANE} pane alone'


def check_hub_reload(repo):
    """A hub rebuilt while a mod's pane holds the panel stays away: its kept-tab reopen must not fire (DESIGN.md §9)."""
    with tempfile.TemporaryDirectory(prefix='modz-reload-', ignore_cleanup_errors=True) as root:
        home, project = world(repo, root)
        hub = os.path.join(home, 'skills', HUB)
        os.unlink(hub)
        shutil.copytree(os.path.join(repo, 'mods', HUB), hub, ignore=shutil.ignore_patterns('node_modules', 'tests', '.git'))
        log = os.path.join(root, 'debug.log')
        engine = Engine(project, extra=['--debug-file', log], home=home)
        try:
            return swap_then_reload(engine, Desk(engine), home, log)
        finally:
            engine.close()


def main(repo):
    if is_linked_here(repo):
        failed = check(lambda: Engine(repo), own_mods(repo))
    else:
        print('  the home links another checkout: this one\'s mods run in a throwaway home')
        with tempfile.TemporaryDirectory(prefix='modz-desk-', ignore_cleanup_errors=True) as root:
            home, project = world(repo, root)
            failed = check(lambda: Engine(project, home=home), own_mods(repo), SKIP_ROWS)
    problem = check_hub_reload(repo)
    print(f'  hub reload {"":<12} {"✘ " + problem if problem else "✔"}')
    return 1 if failed or problem else 0


def check(make, owners, skipped=None):
    engine = make()
    desk = Desk(engine)
    failures = []
    problem = check_start(desk, engine, is_new_home=skipped is not None)
    print(f'  start {"":<17} {"✘ " + problem if problem else "✔"}')
    failures += [problem] if problem else []
    rows = [key for key, _ in walk(desk.render(HUB), 'Button') if key.startswith('open-') and key != 'open-focus' and key not in (skipped or ())]
    failures += [problem for problem in (check_motion(desk, HUB), check_site(desk, HUB)) if problem]
    for row in rows:
        failures += check_row(desk, engine, row)
    problem = check_reattach(desk, engine, rows[0])
    print(f'  reattach {"":<14} {"✘ " + problem if problem else "✔"}')
    failures += [problem] if problem else []
    problem, others = check_band(desk, owners, is_new_home=skipped is not None)
    note = f'  (not ours, not checked: {", ".join(others)})' if others else ''
    print(f'  band {"":<18} {"✘ " + problem if problem else "✔"}{note}')
    failures += [problem] if problem else []
    problem = check_guide(desk, engine)
    print(f'  guide {"":<17} {"✘ " + problem if problem else "✔"}')
    failures += [problem] if problem else []
    problem = check_footer(desk, engine)
    print(f'  footer {"":<16} {"✘ " + problem if problem else "✔"}')
    failures += [problem] if problem else []
    engine.close()
    engine = make()
    problem = check_kept_tab(engine)
    print(f'  kept tab {"":<14} {"✘ " + problem if problem else "✔"}')
    failures += [problem] if problem else []
    engine.close()
    for failure in failures:
        print('✘', failure)
    print(f'desk: {len(rows)} hub rows, {len(failures)} failures')
    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main(os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.getcwd())))

import { atom, read, update } from 'claude-code'
import type { EngineInterface, On, Register, RenderSurface } from 'claude-code'

import type { Commands } from './detect'
import { hookBand } from './band-hook'
import { hookCi } from './ci'
import { hookHandoff } from './handoff'
import { HUB_PANE, isOpenFor } from './hub'
import { EMPTY, OPEN_TIMEOUT_MS } from './limits'
import { openCandidates, pathOf, placeOf } from './open'
import { openAtLine } from './kit/file-open'
import { pagePressOf } from './page-act'
import { failuresOf } from './parse'
import { overridesOf, type Overrides } from './options'
import { withHome } from './home'
import { hookRuns } from './runs'
import { isOffStage, paneOf, shownOf } from './stage'
import { pinned } from './pin'
import { AUTO } from './tidemark'
import { motion } from './pane-pic'
import { failingPaths, paneTree } from './view'
import { failingCards } from './file-refs'
import { words } from './words'
import type { CiWatch, Failure, SuiteFilter } from '../types'
import { learnAddedFolders } from './kit/session-dirs'

// The $.state values this file reads or writes, declared here: the scan lists them per file.
const badgeAtom = atom({ plugin: 'test-badge', key: 'badge' } as const, EMPTY)
const ciAtom = atom({ plugin: 'test-badge', key: 'ci' } as const, null as CiWatch | null)
const enabledAtom = atom({ plugin: 'test-badge', key: 'isEnabled' } as const, true)
const filterAtom = atom({ plugin: 'test-badge', key: 'filter' } as const, 'all' as SuiteFilter)
const noticeAtom = atom({ plugin: 'test-badge', key: 'notice' } as const, null)
const commandsAtom = atom({ plugin: 'test-badge', key: 'commands' } as const, null as Commands | null)
const themeAtom = atom({ plugin: 'test-badge', key: 'theme' } as const, AUTO)
// A press asks runs.ts for a run by bumping this count.
const rerunAtom = atom({ plugin: 'test-badge', key: 'rerun' } as const, 0)

const COMMAND = 'test-badge'
const PANE = 'test-badge'
const STORE_KEY = 'test-badge.enabled'
// `on`/`off` set the switch; any other argument flips it.
const SWITCH_ARGS = new Map([['on', true], ['off', false]])

const homeRef = { plugin: 'test-badge', key: 'home' } as const

// Asked at each press, which is rare: one short command.
const isMac = ($: EngineInterface): Promise<boolean> =>
  $.process.run(['uname', '-s'], { timeoutMs: OPEN_TIMEOUT_MS }).then(out => out.stdout.trim() === 'Darwin', () => false)

// Opens the failure's file at its line; where no opener runs, copies "file:line" instead.
async function openFailure($: EngineInterface, failure: Failure, where: { root: string; template: string; surface: RenderSurface }): Promise<void> {
  const path = pathOf(failure, where.root)
  if (path === null) return
  const isWindows = (await $.env.get('OS').catch(() => undefined)) === 'Windows_NT'
  if (where.template.trim() === '' && !isWindows && (await isMac($))) {
    const io = { os: 'darwin' as const, run: (argv: string[], init: { timeoutMs: number }) => $.process.run(argv, init), stat: (p: string) => $.fs.stat(p), home: await $.env.get('HOME') }
    const done = await openAtLine(io, { target: path, line: failure.line ?? 1, setting: await $.env.get('MODZ_OPEN_WITH') })
    if (done.ok) return
    if (done.why === 'missing' || done.note !== undefined) return void $.ui.toast(done.note ?? words().fileGone(path))
  } else {
    for (const argv of openCandidates(where.template, { path, line: failure.line }, isWindows)) {
      const out = await $.process.run(argv, { timeoutMs: OPEN_TIMEOUT_MS }).catch(() => null)
      if (out !== null && out.exitCode === 0) return
    }
  }
  const place = placeOf(failure)
  const copied = await $.ui.copy({ text: place, surface: where.surface })
  $.ui.toast(copied.isCopied ? words().openCopied(place) : words().openFailed(place))
}

// Tells the hub this pane now holds the panel, so the hub and every other pane step aside (kit/stage.ts).
async function reportShown($: EngineInterface): Promise<void> {
  try {
    if ((await $.state.get({ plugin: 'modz', key: 'isOn' })).value !== true) return
    await $.state.set({ plugin: 'test-badge', key: 'shown' }, shownOf(HUB_PANE, await $.clock.now()))
  } catch (error) {
    $.ui.log(`test-badge: shown failed (${String(error)})`, { to: 'debug' })
  }
}

// The same pane whoever asks (/test-badge details, the MODZ main panel; band-hook.tsx opens it the same way); an
// open one comes forward.
async function openPane($: EngineInterface): Promise<void> {
  motion.reset()
  const opened = await $.ui.open({ id: PANE, title: words().paneTitle, focus: true })
  if (opened.isPlaced) await reportShown($)
}

// A hub that draws this pane in its own (modz.drawn) is asked for its page through this mod's `home`; else the pane
// opens. Deferred: asked inside the hub's own open request, the hub would not hear this write (re-entry).
async function askForPage($: EngineInterface): Promise<void> {
  const drawn = (await $.state.get({ plugin: 'modz', key: 'drawn' })).value
  if (!Array.isArray(drawn) || !drawn.includes(HUB_PANE)) return openPane($)
  const at = await $.clock.now()
  $.clock.after(0, () => void $.state.set(homeRef, { pane: HUB_PANE, at }).catch(error => $.ui.log(`test-badge: could not ask the hub for the page (${String(error)})`, { to: 'debug' })))
}

// A press on the hub's page (modz.act), done as this pane's own button does it.
async function onAct($: EngineInterface, value: unknown, overrides: Overrides): Promise<void> {
  const press = pagePressOf(value)
  if (press === null) return
  // A rerun is runs.ts's to start, from the same write.
  if (press.kind === 'rerun') return
  if (press.kind === 'filter') return void (await update($, filterAtom, () => press.filter))
  const badge = await read($, badgeAtom)
  const failure = failuresOf(badge)[press.index]
  if (failure !== undefined) await openFailure($, failure, { root: badge.root ?? (await $.session.cwd()), template: overrides.open, surface: press.surface })
}

async function runCommand($: EngineInterface, arg: string): Promise<string> {
  if (arg === 'run') {
    await update($, rerunAtom, count => count + 1)

    return words().commandRunning
  }
  if (arg === 'details') {
    await askForPage($)

    return words().commandDetails
  }
  const isOn = SWITCH_ARGS.get(arg) ?? !(await read($, enabledAtom))
  await update($, enabledAtom, () => isOn)
  await $.store.set(STORE_KEY, isOn)
  if (!isOn) await update($, noticeAtom, () => null)

  return words().commandSwitched(isOn)
}

// The main panel's open request opens the details pane, or brings it forward; it never closes it. Another
// pane taking the main panel closes it, so it never waits as a tab.
function hookHub(on: On, overrides: Overrides): void {
  on('state.set', { plugin: 'modz', key: 'open' }, async ($, e, next) => {
    const done = await next(e)
    if (isOpenFor(e.value, HUB_PANE)) await askForPage($)

    return done
  }).catch(($, e, next) => next(e))
  on('state.set', { plugin: 'modz', key: 'stage' }, async ($, e, next) => {
    const done = await next(e)
    // The hub drawing this page in its own pane counts as another pane taking the panel.
    const drawn = (await $.state.get({ plugin: 'modz', key: 'drawn' })).value
    const isInHub = paneOf(e.value) === HUB_PANE && Array.isArray(drawn) && drawn.includes(HUB_PANE)
    if (isOffStage(e.value, HUB_PANE) || isInHub) await $.ui.close({ id: PANE })

    return done
  }).catch(($, e, next) => next(e))
  // Run after the hub's write settles, so the hub hears this mod's writes.
  on('state.set', { plugin: 'modz', key: 'act' }, async ($, e, next) => {
    const done = await next(e)
    const value: unknown = e.value
    $.clock.after(0, () => void onAct($, value, overrides).catch(error => $.ui.log(`test-badge: a press on the hub's page failed (${String(error)})`, { to: 'debug' })))

    return done
  }).catch(($, e, next) => next(e))
}

function hookPane(on: On, overrides: Overrides): void {
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    // Side by side: in a busy hooks worker every await waits its turn, and this is the pane's first draw.
    const [badge, isOn, now, filter, theme, ci, commands] = await Promise.all([
      read($, badgeAtom), $.state.get({ plugin: 'modz', key: 'isOn' }), $.clock.now(), read($, filterAtom), read($, themeAtom), read($, ciAtom), read($, commandsAtom),
    ])
    const where = { root: badge.root ?? (await $.session.cwd()), template: overrides.open, surface: e.surface }
    const isHubOn = isOn.value === true
    // Written when pressed, never while drawing; a failure only goes to the debug log.
    const goHome = () => void $.clock.now().then(at => $.state.set(homeRef, { at })).catch(() => $.ui.log('test-badge: could not go back to MODZ', { to: 'debug' }))
    const ui = $.ui.resolve(e)
    const files = e.surface === 'terminal' ? undefined : await failingCards($, failingPaths(badge))
    const tree = paneTree(ui, {
      ...(files ? { files } : {}),
      badge, now, columns: e.props.bodyColumns, filter, theme, isRich: e.surface !== 'terminal',
      onOpen: failure => openFailure($, failure, where),
      onRerun: () => update($, rerunAtom, count => count + 1),
      onFilter: next => update($, filterAtom, () => next),
      ci,
      commands,
    })

    return pinned(e, withHome(ui, tree, { onHome: isHubOn ? goHome : null, title: words().paneTitle }))
  })
}

export const register: Register = (on, options) => {
  // What the session counts as its own, for which file names the app opens in Claude (kit/file-side.ts).
  learnAddedFolders(on)
  const overrides = overridesOf(options)
  hookRuns(on, overrides)
  on('command.run', { command: COMMAND }, async ($, e) => ({ text: await runCommand($, e.args.trim().toLowerCase()) }))
  hookHub(on, overrides)
  hookBand(on)
  hookPane(on, overrides)
  hookCi(on)
  hookHandoff(on)
}

import { type EngineInterface, type On, type Register, update } from 'claude-code'

import { filesActs } from './actions'
import { drawDesktop, opening } from './desktop'
import { HomeButton } from './home'
import { gitDir, hubAfterTurn, quickStatus } from './gitread'
import type { Host, StateHost, UiHost } from './host'
import { ioOf } from './register-io'
import { actOf, onHubAct } from './hubact'
import { HUB_PANE, isOpenFor } from './hub'
import { setLang as setKitLang } from './kit/lang'
import { setLang } from './lang'
import { isPageTaller, onRows, type RowsMessage, scrollBy } from './keys'
import { refreshLook } from './look'
import { sync } from './pane'
import { promptContext } from './prompt'
import { loopDone, noteRead, stepDone, takeReads } from './readstep'
import { sceneOf } from './scene'
import { HUB_PANE as HUB_ID, isAskedFor, isOffStage, shownOf } from './stage'
import { mem } from './session'
import { pinned } from './pin'
import { isPreviewOff } from './kit/file-peek'
import { peekEditor, wantPeeks } from './peeks'
import { catchUp, cwdMoved, gitMoved, readTouched, settleBackground } from './quiet'
import { drawnAgain, openByCommand, openForHub, resumePane, showInHub } from './start'
import { drawTerminal } from './terminal'
import { afterCall, beforeCall, callFailed, isWatched } from './toolcall'
import { emptyTree, join, posix, useDrives } from './tree'
import { NO_TURN, syncHub } from './turn'
import { words } from './words'
import { learnAddedFolders } from './kit/session-dirs'

const TREE = { plugin: 'filetree', key: 'tree' } as const
const THEME = { plugin: 'filetree', key: 'theme' } as const
const ACTIVITY = { plugin: 'filetree', key: 'activity' } as const
const TURN = { plugin: 'filetree', key: 'turn' } as const
const READS = { plugin: 'filetree', key: 'reads' } as const
const LOOK = { plugin: 'filetree', key: 'look' } as const
const HUB = { plugin: 'filetree', key: 'hub' } as const
const FEEL = { plugin: 'filetree', key: 'feel' } as const
const PEEKS = { plugin: 'filetree', key: 'peeks' } as const
const PANE = 'filetree'
const ACTIVITY_KEEP = 6
// Git writes its index and HEAD in steps; the tree reads them once the burst settles.
const GIT_SETTLE_MS = 300
const MIN_WIDTH = 24
const DEFAULT_ROWS = 40
// The "← MODZ" button's row (the desktop's column gap adds one more).
const HOME_ROWS = 2

function stateOf($: EngineInterface): StateHost {
  return {
    tree: async () => ({ ...emptyTree(''), ...(await $.state.get(TREE)).value }),
    putTree: async fn => { await update($, TREE, cur => fn({ ...emptyTree(''), ...cur })) },
    activities: async () => (await $.state.get(ACTIVITY)).value ?? [],
    setActivities: async fn => { await update($, ACTIVITY, cur => fn(cur ?? []).slice(-ACTIVITY_KEEP)) },
    turn: async () => ({ ...NO_TURN, ...(await $.state.get(TURN)).value }),
    setTurn: async fn => { await update($, TURN, cur => fn({ ...NO_TURN, ...cur })) },
    readTotal: async () => (await $.state.get(READS)).value,
    setReadTotal: async fn => { await update($, READS, cur => fn(cur)) },
    hubCard: async () => (await $.state.get(HUB)).value,
    setHubCard: async card => { await $.state.set(HUB, card) },
    look: async () => (await $.state.get(LOOK)).value,
    setLook: async look => { await update($, LOOK, () => look) },
    theme: async () => (await $.state.get(THEME)).value,
    setTheme: async theme => { await $.state.set(THEME, theme) },
    feel: async () => (await $.state.get(FEEL)).value,
    setFeel: async feel => { await $.state.set(FEEL, feel) },
    peeks: async () => (await $.state.get(PEEKS)).value ?? {},
    setPeeks: async peeks => { await $.state.set(PEEKS, peeks) },
    isHubOn: async () => (await $.state.get({ plugin: 'modz', key: 'isOn' })).value === true,
    isHubDrawing: async () => [(await $.state.get({ plugin: 'modz', key: 'drawn' })).value].flat().includes(HUB_PANE),
    isHubOnPage: async () => isAskedFor((await $.state.get({ plugin: 'modz', key: 'stage' } as any)).value, HUB_PANE),
    goHome: pane =>
      $.clock.now().then(at => $.state.set({ plugin: 'filetree', key: 'home' }, { at, ...(pane ? { pane } : {}) })).then(
        () => undefined,
        error => $.ui.log(`filetree: home failed (${String(error)})`, { to: 'debug' }),
      ),
    reportShown: async () => {
      try {
        if ((await $.state.get({ plugin: 'modz', key: 'isOn' })).value !== true) return
        await $.state.set({ plugin: 'filetree', key: 'shown' }, shownOf(HUB_PANE, await $.clock.now()))
      } catch (error) {
        $.ui.log(`filetree: shown failed (${String(error)})`, { to: 'debug' })
      }
    },
  }
}

function uiOf($: EngineInterface): UiHost {
  return {
    toast: text => $.ui.toast(text),
    openPane: isFocused => opening(() => $.ui.open(isFocused ? { id: PANE, title: words().title, focus: true } : { id: PANE, title: words().title })),
    isPaneOpen: async () => {
      try {
        return (await $.ui.panes()).some(p => p.id === PANE)
      } catch {
        return false
      }
    },
    copy: args => $.ui.copy(args),
    surfaces: () => $.session.surfaces(),
    config: () => $.config.list(),
  }
}

// Every change to the tree or the turn asks for the hover cards to be read again (peeks.ts), after it settles.
function hostOf($: EngineInterface): Host {
  const h: Host = { ...stateOf($), ...ioOf($), ...uiOf($) }
  const { putTree, setTurn } = h
  h.putTree = async fn => { await putTree(fn); void wantPeeks(h) }
  h.setTurn = async fn => { await setTurn(fn); void wantPeeks(h) }
  return h
}

function onStart(on: On): void {
  // DESIGN.md §9: the MODZ main panel asks for a pane by key; this only opens, never closes.
  // modz's contract is not this mod's to import, so its address stays untyped here.
  on('state.set', { plugin: 'modz', key: 'open' } as any, async ($: EngineInterface, e: any, next: any) => {
    const done = await next(e)
    if (isOpenFor(e.value, HUB_PANE)) await openForHub(hostOf($))

    return done
  }).catch(($, e, next) => next(e))
  // Another pane took the MODZ panel: this one steps aside rather than wait as a tab. The hub turning to this mod's
  // page in its own pane closes it too; the tree is then loaded once the write has settled.
  on('state.set', { plugin: 'modz', key: 'stage' } as any, async ($: EngineInterface, e: any, next: any) => {
    const done = await next(e)
    const isInHub = isAskedFor(e.value, HUB_PANE) && (await hostOf($).isHubDrawing())
    if (isOffStage(e.value, HUB_PANE) || isInHub) await $.ui.close({ id: PANE })
    if (isInHub) $.clock.after(0, () => void showInHub(hostOf($)))

    return done
  }).catch(($, e, next) => next(e))
  // The hub's pane closed with this page on it: nobody sees the tree until that pane opens again.
  on('ui.close', { id: HUB_ID }, async (_$, e, next) => {
    mem.isHubClosed = true
    return next(e)
  }).catch((_$, e, next) => next(e))
  on('ui.close', { id: PANE }, async (_$, e, next) => {
    mem.isKeptTab = false
    return next(e)
  }).catch((_$, e, next) => next(e))
  on('ui.open', { id: HUB_ID }, async ($, e, next) => {
    const done = await next(e)
    mem.isHubClosed = false
    if (mem.isStale) $.clock.after(0, () => void hostOf($).isHubOnPage().then(isOn => (isOn ? catchUp(hostOf($)) : undefined)))
    return done
  }).catch(($, e, next) => next(e))
  // A press on the Files page the hub draws: what the same control does here, once the hub's write has settled.
  on('state.set', { plugin: 'modz', key: 'act' } as any, async ($: EngineInterface, e: any, next: any) => {
    const done = await next(e)
    const act = actOf(e.value)
    if (act !== null) $.clock.after(0, () => void onHubAct(hostOf($), act).catch(cause => $.ui.log(`filetree: the hub's ${act.action} failed (${String(cause)})`, { to: 'debug' })))

    return done
  }).catch(($, e, next) => next(e))
  on('session.start', async ($, e, next) => {
    // The interface language (kit/lang.ts). Spelled out: the engine admits an env read by a literal name only.
    const language = await $.env.get('MODZ_LANG').catch(() => undefined)
    setLang(language)
    // The kit's own copy (kit/file-peek.ts's card words) reads its own variable.
    setKitLang(language)
    await $.command.register({ name: 'filetree', description: words().command })
    const isWindows = (await $.env.get('OS')) === 'Windows_NT'
    useDrives(isWindows)
    mem.home = posix(((await $.env.get('HOME')) || (await $.env.get('USERPROFILE')) || '').replace(/[\\/]+$/, ''))
    mem.activityId = Math.max(mem.activityId, ...(await hostOf($).activities()).map(a => a.id))
    mem.look = { isWindows, isRemote: async () => Boolean((await $.env.get('SSH_CONNECTION')) || (await $.env.get('SSH_TTY'))) }
    void quickStatus(hostOf($))
    return next(e)
  })
  on('command.run', { command: 'filetree' }, async ($, e) => ({ text: await openByCommand(hostOf($), e) }))
}

function onTools(on: On): void {
  on('tool.call', async ($, e, next) => {
    if (!isWatched(e.tool)) return next(e)
    const host = hostOf($)
    const call = await beforeCall(host, e)
    let result: Awaited<ReturnType<typeof next>>
    try {
      result = await next(e)
    } catch (err) {
      await callFailed(host, call)
      throw err
    }
    return afterCall(host, call, result)
  }).catch(($, e, next) => next(e))
  on('tool.call', { tool: 'Read' }, async ($, e, next) => {
    const result = await next(e)
    if (result.deny || result.isError || e.tool !== 'Read') return result
    noteRead({ id: e.tool_use_id ?? '', file: e.file_path, text: result.text ?? '', agentId: e.agentId })
    void readTouched(hostOf($), posix(e.file_path))
    return result
  })
  // Each model request's size measures what the step before it read (readcost.ts); the request itself passes untouched.
  on('turn.step', async function* ($, e, next) {
    const reads = takeReads(e.agentId)
    const step = yield* next(e)
    void stepDone(hostOf($), { turnId: e.turnId, agentId: e.agentId, reads, usage: step.usage })
    return step
  }).catch(async function* ($, e, next) {
    return yield* next(e)
  })
}

function onTurns(on: On): void {
  on('turn.start', async ($, e, next) => {
    const host = hostOf($)
    mem.held = []
    await host.setTurn(() => ({ ...NO_TURN, isRunning: true, hasRun: true }))
    await syncHub(host)
    return next(e)
  })
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    const host = hostOf($)
    await loopDone(host, e.agentId)
    if (!e.agentId) await host.setTurn(cur => ({ ...NO_TURN, ...cur, isRunning: false }))
    // Not waited for: its `git status` takes seconds in a large project, and the turn would read as running until then.
    if (!e.agentId) void hubAfterTurn(host)
    return result
  })
  on('ui.message', async ($, e, next) => {
    if (e.requestId !== PANE || e.element !== 'rows' || !e.data || typeof e.data !== 'object') return next(e)
    await onRows(hostOf($), e.data as RowsMessage, e.surface)
    return {}
  })
}

function onClassic(on: On): void {
  on('classic.SessionStart', async ($, e, next) => {
    const result = await next(e)
    const host = hostOf($)
    if (e.source === 'clear' || e.source === 'resume' || e.source === 'fork') void resumePane(host)
    const gd = await gitDir(host, posix(e.cwd))
    return gd ? { ...result, watchPaths: [...(result.watchPaths ?? []), join(gd, 'index'), join(gd, 'HEAD')] } : result
  })
  on('classic.CwdChanged', async ($, e, next) => {
    const result = await next(e)
    if (mem.isLooked) void cwdMoved(hostOf($))
    return result
  })
  on('classic.FileChanged', async ($, e, next) => {
    const result = await next(e)
    if (mem.isLooked && /[\\/]\.git[\\/]|[\\/](index|HEAD)$/.test(e.file_path)) $.clock.after(GIT_SETTLE_MS, () => void gitMoved(hostOf($)))
    return result
  })
}

function onPane(on: On): void {
  on('ui.focus', { component: 'Pane', requestId: PANE }, async ($, e, next) => {
    const result = await next(e)
    const host = hostOf($)
    void sync(host)
    if (await host.look()) void refreshLook(host)
    return result
  })
  on('ui.scroll', { component: 'Pane', requestId: PANE }, async ($, e, next) => {
    // A page taller than the panel (the desktop draws the tree whole) is the panel's to scroll; the terminal sizes
    // its tree to the panel and moves a window of rows itself. Read from the event: there is no surface on it.
    if (isPageTaller(e)) return next(e)
    await scrollBy(hostOf($), e.by)
    return {}
  })
  on('prompt.submit', async ($, e, next) => {
    const context = await promptContext(hostOf($), e)
    return next(context.length ? { ...e, context } : e)
  }).catch(($, e, next) => next(e))
  on('prompt.attachment', async ($, e, next) => {
    void settleBackground(hostOf($), e.text)
    return next(e)
  })
}

function onRender(on: On): void {
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e, next) => {
    if (e.surface !== 'terminal' && e.surface !== 'desktop') return next(e)
    if (e.surface === 'terminal' && e.props.placement === 'inline') {
      mem.noDock = true
      void $.ui.close({ id: PANE }).catch(() => undefined)
      const { Box: Empty } = $.ui.resolve(e)
      return <Empty />
    }
    const host = hostOf($)
    void drawnAgain(host)
    const [s, isHubOn] = await Promise.all([sceneOf(host, e.surface === 'desktop'), host.isHubOn()])
    const room = { width: Math.max(MIN_WIDTH, e.props.bodyColumns), bodyRows: (e.props.scroll?.bodyRows ?? DEFAULT_ROWS) - (isHubOn ? HOME_ROWS : 0) }
    const act = filesActs(host, s.t)
    if (e.surface === 'desktop') {
      const desk = $.ui.resolve(e)
      const [peeks, preview] = await Promise.all([host.peeks(), host.previewEnv()])
      void wantPeeks(host)
      return pinned(e, drawDesktop(desk, { s, room, home: isHubOn ? HomeButton(desk, () => void host.goHome(), words().title) : null, peeks, isCardless: isPreviewOff(preview), ...(peekEditor() ? { editor: peekEditor() } : {}) }, act))
    }
    const ui = $.ui.resolve(e)
    return pinned(e, drawTerminal(ui, { s, room, home: isHubOn ? HomeButton(ui, () => void host.goHome(), words().title) : null }, act))
  })
}

export const register: Register = (on, options) => {
  // What the session counts as its own, for which file names the app opens in Claude (kit/file-side.ts).
  learnAddedFolders(on)
  mem.glyphSetting = typeof options?.glyphs === 'string' ? options.glyphs : 'auto'
  const activity = typeof options?.activity === 'string' ? options.activity : 'reads and writes'
  mem.showReads = activity.includes('reads')
  mem.showWrites = activity.includes('writes')
  mem.followClaude = options?.follow !== 'off'
  mem.sizeDefault = options?.column === 'size'
  onStart(on)
  onTools(on)
  onTurns(on)
  onClassic(on)
  onPane(on)
  onRender(on)
}

import { atom, memberOf, read, update } from 'claude-code'
import type { EngineInterface, Frozen, On, Register, RenderInput } from 'claude-code'

import type { Prefs, SkinSlot, UsageSnap } from '../types'
import { cachedActive, onActiveCache } from './active-cache'
import { afterPress, onAppLook, repaint } from './app-hooks'
import { DEFAULT_PREFS } from './command'
import { resolveSkin } from './custom'
import { DESIGN_TOOL, runDesign } from './designer'
import { emptyOf, guarded, passOn } from './draw-guard'
import { EMPTY_HUB, HUB_PANE, isOwnOpen } from './hub'
import { lookOf } from './look'
import { opening } from './moving-look'
import { activeSkin, commit, load, syncHub } from './prefs-store'
import type { PrefsHost } from './prefs-store'
import { abovePromptView, askView } from './render-bands'
import { FRAME_MS, replyView, spinnerView, turnDurationView, userMessageView } from './render-messages'
import { galleryMotion, galleryView, settingsMotion, settingsTitle, settingsView } from './render-panes'
import type { SettingsHost } from './render-panes'
import { toolGroupView, toolResultView, toolUseView } from './render-tools'
import { runSkin, skinCommand } from './skin-command'
import { DESIGN_WAIT_MS, type SessionHost, type SessionLoad, sessionLoad, waitAtMost } from './session-load'
import { PROBE_MS, refreshTheme } from './theme'
import type { ThemeHost } from './theme'
import { usageSnap } from './svg-usage'
import { type Live, NO_STATS, withTurn } from './turn-stats'
import { onCalls } from './call-marks'
import type { View } from './view'
import { setLang } from './lang'
import { setLang as setKitLang } from './kit/lang'
import { isOffStage, shownOf } from './stage'
import { answerWeather, isNudgeDue, NUDGED_KEY } from './weather-pref'
import type { WeatherAnswer } from './weather-pref'
import type { PlaceAnswer } from './place-pref'
import { runPlace } from './place-run'
import { say } from './words'
import { openFileOf } from './file-press'
import { learnAddedFolders, readSessionCwd } from './kit/session-dirs'

const SETTINGS = 'skins-settings'
const GALLERY = 'skins-gallery'
const DESIGN_MATCH = /^mcp__skins__design$/
// /compact starts on the next tick, in a dispatch of its own (see compact).
const NEXT_TICK_MS = 1
// Long enough to read two sentences.
const NUDGE_MS = 15_000

const prefsAtom = atom({ plugin: 'skins', key: 'prefs' } as const, DEFAULT_PREFS)
const customAtom = atom({ plugin: 'skins', key: 'custom' } as const, {})
const startedAtom = atom({ plugin: 'skins', key: 'startedAt' } as const, 0)
const frameAtom = atom({ plugin: 'skins', key: 'frame' } as const, 0)
const turnsAtom = atom({ plugin: 'skins', key: 'turns' } as const, {})
const durationAtom = atom({ plugin: 'skins', key: 'duration' } as const, -1)
const editingAtom = atom({ plugin: 'skins', key: 'editing' } as const, 'user' as SkinSlot)
const typingAtom = atom({ plugin: 'skins', key: 'typing' } as const, false)
const lightAtom = atom({ plugin: 'skins', key: 'isLight' } as const, false)
const imagesAtom = atom({ plugin: 'skins', key: 'images' } as const, false)
const usageAtom = atom({ plugin: 'skins', key: 'usage' } as const, { context: null, limits: [] } as UsageSnap)
const compactingAtom = atom({ plugin: 'skins', key: 'compacting' } as const, false)
const pinnedAtom = atom({ plugin: 'skins', key: 'pinned' } as const, false)
const hubAtom = atom({ plugin: 'skins', key: 'hub' } as const, EMPTY_HUB)
const customOpenAtom = atom({ plugin: 'skins', key: 'customOpen' } as const, false)
const weatherAtom = atom({ plugin: 'skins', key: 'weather' } as const, 'unasked' as WeatherAnswer)
const placeAtom = atom({ plugin: 'skins', key: 'place' } as const, null as PlaceAnswer)
const placingAtom = atom({ plugin: 'skins', key: 'placing' } as const, false)

// The prefs store's port (prefs-store.ts).
function storeOf($: EngineInterface): PrefsHost {
  return {
    storeGet: key => $.store.get(key),
    storeSet: (key, value) => $.store.set(key, value),
    cwd: () => readSessionCwd($),
    now: () => $.clock.now(),
    prefs: () => read($, prefsAtom),
    setPrefs: async prefs => {
      const { band } = await read($, prefsAtom)
      await update($, prefsAtom, () => prefs)
      // Its numbers are kept only while it is on: the first draw after the switch needs them.
      if (prefs.band && !band) await refreshUsage($)
    },
    custom: () => read($, customAtom),
    setCustom: custom => update($, customAtom, () => custom),
    isPinned: () => read($, pinnedAtom),
    setPinned: isPinned => update($, pinnedAtom, () => isPinned),
    isLight: () => read($, lightAtom),
    hub: () => read($, hubAtom),
    setHub: card => update($, hubAtom, () => card),
    weather: () => read($, weatherAtom),
    setWeather: answer => update($, weatherAtom, () => answer),
    place: () => read($, placeAtom),
    setPlace: place => update($, placeAtom, () => place),
    lookUp: async url => (await $.http.fetch(url)).text,
  }
}

// The theme's port (theme.ts).
function themeOf($: EngineInterface): ThemeHost {
  return {
    hints: async () => {
      const rows = await $.config.list()

      return { override: await $.env.get('SKINS_THEME'), theme: rows.find(row => row.key === 'theme')?.value, colorfgbg: await $.env.get('COLORFGBG') }
    },
    probe: argv => $.process.run(argv, { timeoutMs: PROBE_MS }),
    setLight: isLight => update($, lightAtom, () => isLight),
  }
}

// The band's numbers; with the band off nobody reads them, and the count behind them is not free.
async function refreshUsage($: EngineInterface): Promise<void> {
  if (!(await read($, prefsAtom)).band) return
  // A summary breakdown is counted locally; it is asked for only for its window.
  const snap = usageSnap(await $.session.usage({ breakdown: 'summary' }))
  if (JSON.stringify(await read($, usageAtom)) !== JSON.stringify(snap)) await update($, usageAtom, () => snap)
}

// Only the terminal's spinner reads the frame, and only while Claude works: a desktop animates its own vector. Asked
// again at each turn and as a client joins, since a terminal may come to a session the desktop opened.
async function tickSpinner($: EngineInterface, live: Live): Promise<void> {
  // An engine that cannot say is taken for a terminal.
  const surfaces: readonly string[] = live.isWorking ? await $.session.surfaces().catch(() => ['terminal']) : []
  const isTicking = live.isWorking && surfaces.includes('terminal')
  if (isTicking === (live.ticker !== undefined)) return
  live.ticker?.cancel()
  live.ticker = isTicking ? $.clock.every(FRAME_MS, () => void update($, frameAtom, frame => frame + 1)) : undefined
}

// Opened by the person (/skin, or a press on its MODZ hub row) it asks for the keyboard: the hub
// stays open, so only a focused pane comes in front of it. Opened otherwise it takes none, so
// letters typed meant elsewhere never reach its hotkeys.
async function openSettings($: EngineInterface, isAsked: boolean): Promise<void> {
  const opened = await opening(settingsMotion, () => $.ui.open({ id: SETTINGS, title: settingsTitle(), closeOnEscape: true, ...(isAsked ? { focus: true } : {}) }))
  await $.ui.close({ id: GALLERY })
  if (isAsked && opened.isPlaced) await reportShown($)
}

// The settings, opened when asked, take a running hub's one panel, so the hub and every other pane step aside
// (kit/stage.ts). A failed note of that is only logged: the pane is open either way.
async function reportShown($: EngineInterface): Promise<void> {
  try {
    if ((await $.state.get({ plugin: 'modz', key: 'isOn' })).value !== true) return
    await $.state.set({ plugin: 'skins', key: 'shown' }, shownOf(HUB_PANE, await $.clock.now()))
  } catch {
    $.ui.log('skins: could not tell the hub the settings are shown', { to: 'debug' })
  }
}

// The gallery takes the settings' place in the one panel; its way back opens them again.
async function openGallery($: EngineInterface): Promise<void> {
  await opening(galleryMotion, () => $.ui.open({ id: GALLERY, title: say().galleryTitle, focus: true, closeOnEscape: true }))
  await $.ui.close({ id: SETTINGS })
}

// Runs Claude Code's own /compact, so the person sees its usual progress and result.
// Work a press starts is abandoned when the press ends, which cancels a compaction
// still running, so a timer starts it in a dispatch of its own, which returns the run
// so that dispatch lasts until the compaction ends. The button hides until then, so
// repeated presses do not queue one /compact each.
function compact($: EngineInterface): void {
  void update($, compactingAtom, () => true)
  $.clock.after(NEXT_TICK_MS, () =>
    $.command
      .run({ command: 'compact' })
      .catch((error: unknown) => $.ui.toast(say().compactFailed(error instanceof Error ? error.message : String(error))))
      .finally(() => update($, compactingAtom, () => false)),
  )
}

// The render modules' port (view.ts), for the drawing `e`.
function viewOf($: EngineInterface, e: Frozen<RenderInput>, live: Live): View {
  const copy = (text: string) => void $.ui.copy({ text, surface: e.surface }).then(result => $.ui.toast(result.isCopied ? say().copied : say().notCopied))

  return {
    active: () => cachedActive(() => activeSkin(storeOf($))),
    ui: () => $.ui.resolve(e),
    look: (active, isCopying = false) => lookOf({ ui: $.ui.resolve(e), active, surface: e.surface, open: path => void openFileOf($, path), ...(isCopying ? { copy } : {}) }),
    cwd: () => readSessionCwd($),
    now: () => $.clock.now(),
    duration: () => read($, memberOf(durationAtom, e)),
    hasImages: () => read($, memberOf(imagesAtom, e)),
    frame: () => read($, frameAtom),
    startedAt: () => read($, startedAtom),
    turns: () => read($, turnsAtom),
    usage: () => read($, usageAtom),
    isCompacting: () => read($, compactingAtom),
    compact: () => compact($),
    drewAt: columns => {
      live.lastColumns = columns
    },
  }
}

// The way back to the MODZ hub: this mod's own `home` value, which the hub hears. A press never throws.
function goHome($: EngineInterface): void {
  void $.clock.now()
    .then(at => $.state.set({ plugin: 'skins', key: 'home' }, { at }))
    .catch(() => $.ui.log('skins: could not go back to the hub', { to: 'debug' }))
}

// Whether a colour's code, or a city's name, is awaited on the Look page: one field at a time. Written only when it
// changes, so a press redraws once.
async function typed($: EngineInterface, isTyping: boolean, isPlacing = false): Promise<void> {
  if ((await read($, typingAtom)) !== isTyping) await update($, typingAtom, () => isTyping)
  if ((await read($, placingAtom)) !== isPlacing) await update($, placingAtom, () => isPlacing)
}

// The settings pane's port (render-panes.tsx).
function paneOf($: EngineInterface, e: Frozen<RenderInput>): SettingsHost {
  return {
    ...storeOf($),
    ui: () => $.ui.resolve(e),
    editing: () => read($, editingAtom),
    isTyping: () => read($, typingAtom),
    isPlacing: () => read($, placingAtom),
    isCustomOpen: () => read($, customOpenAtom),
    isHubOn: async () => (await $.state.get({ plugin: 'modz', key: 'isOn' })).value === true,
    ports: {
      home: () => goHome($),
      // A press's write reaches none of this mod's own `state.set` hooks (app-hooks.ts, afterPress).
      commit: state => commit(storeOf($), state).then(() => afterPress($)).then(() => typed($, false)),
      edit: slot => void update($, editingAtom, () => slot).then(() => typed($, true)),
      fold: isOpen => void update($, customOpenAtom, () => isOpen).then(() => typed($, false)),
      toast: text => $.ui.toast(text),
      gallery: () => void openGallery($),
      placing: isOpen => void typed($, false, isOpen),
      // Returned: a press that ends takes its unfinished work with it, and a city may have to be looked up.
      place: async city => {
        const { isDone, text } = await runPlace(storeOf($), city)
        $.ui.toast(text)
        if (isDone) await typed($, false)
      },
      weather: isOn => void answerWeather(storeOf($), isOn).catch((error: unknown) => $.ui.log(`skins: weather answer not kept: ${String(error)}`, { to: 'debug' })),
    },
  }
}

// The new-session load's port (session-load.ts), which the theme's change also takes.
const sessionOf = ($: EngineInterface): SessionHost => ({
  id: () => $.session.id().catch(() => undefined),
  load: () => load(storeOf($)),
  theme: () => refreshTheme(themeOf($)).then(() => syncHub(storeOf($))),
  log: text => $.ui.log(text, { to: 'debug' }),
})

// While the real-weather question is unanswered, the first session someone looks at points at it, once per machine:
// a toast has no buttons, so the answer is one press in the settings pane (or /skin weather on|off).
async function nudgeWeather($: EngineInterface): Promise<void> {
  const surfaces = await $.session.surfaces().catch(() => [] as readonly string[])
  if (!isNudgeDue(await read($, weatherAtom), { isNudged: (await $.store.get(NUDGED_KEY)) === true, surfaces })) return
  await $.store.set(NUDGED_KEY, true)
  $.ui.toast(say().weatherNudge, { timeoutMs: NUDGE_MS })
}

function onSession(on: On, live: Live, loaded: SessionLoad): void {
  on('session.start', async ($, e, next) => {
    // The interface language (kit/lang.ts). Spelled out: the engine admits an env read by a literal name only.
    // The kit's own copy too: its file-open notes speak the same language.
    setKitLang(setLang(await $.env.get('MODZ_LANG').catch(() => undefined)))
    await $.command.register(skinCommand())
    const design = $.tool.register(DESIGN_TOOL)
    await waitAtMost(design.catch((error: unknown) => $.ui.log(`skins: design tool: ${String(error)}`, { to: 'debug' })), DESIGN_WAIT_MS, (ms, fn) => $.clock.after(ms, fn))
    await loaded.start(sessionOf($))
    // A mod that loads again has lost its theme, and the load's own write may not reach the hook that paints.
    await repaint($)
    await refreshUsage($)
    await nudgeWeather($)

    return next(e)
  })

  on('session.attach', async ($, e, next) => {
    const done = await next(e)
    await tickSpinner($, live)

    return done
  }).catch(($, e, next) => next(e))

  // /clear, /resume and /branch reset $.state to its defaults and skip session.start; /resume loads for its own id.
  on('classic.SessionStart', { source: ['clear', 'resume', 'fork'] }, async ($, e, next) => {
    await loaded.start(sessionOf($), typeof e.session_id === 'string' && e.session_id !== '' ? e.session_id : undefined)
    await repaint($)
    return next(e)
  })
}

function onTurnStart(on: On, live: Live, loaded: SessionLoad): void {
  on('turn.start', async ($, e, next) => {
    // Where the guard holds classic.SessionStart back (Team, Enterprise), a new session's first turn loads it.
    await loaded.turn(sessionOf($))
    await repaint($)
    live.stats = NO_STATS
    live.isWorking = true
    await tickSpinner($, live)
    const now = await $.clock.now()
    await update($, startedAtom, () => now)

    return next(e)
  })

  on('config.set', async ($, e, next) => {
    const result = await next(e)
    if (e.key === 'theme') await sessionOf($).theme()

    return result
  })
}

function onTurnEnd(on: On, live: Live): void {
  // A turn's end and a plan limit's move are when the band's numbers change.
  on('session.measure', async ($, e, next) => {
    await refreshUsage($)

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      await refreshUsage($)
      live.isWorking = false
      await tickSpinner($, live)
      const finished = live.stats
      await update($, turnsAtom, turns => withTurn(turns, e.durationMs, finished))
    }

    return next(e)
  })

  onCalls(on, live)
}

function onCommands(on: On, live: Live): void {
  on('tool.call', { tool: DESIGN_MATCH }, async ($, e) => {
    const outcome = runDesign(e, { prefs: await read($, prefsAtom), custom: await read($, customAtom) })
    if (outcome.isError) return { deny: outcome.text }
    await commit(storeOf($), outcome.state)

    return { result: outcome.text }
  })

  // The MODZ main panel asks for the settings by writing `{ pane: 'skins' }` to `modz.open`.
  // modz's contract is not this mod's to import, so its address stays untyped here.
  on('state.set', { plugin: 'modz', key: 'open' } as any, async ($: EngineInterface, e: any, next: any) => {
    const done = await next(e)
    if (isOwnOpen(e.value)) await openSettings($, true)

    return done
  }).catch(($: EngineInterface, e: any, next: any) => next(e))

  // Another pane took the hub's one panel: the settings and the gallery step aside rather than wait as tabs.
  on('state.set', { plugin: 'modz', key: 'stage' } as any, async ($: EngineInterface, e: any, next: any) => {
    const done = await next(e)
    if (isOffStage(e.value, HUB_PANE)) for (const id of [SETTINGS, GALLERY]) await $.ui.close({ id })

    return done
  }).catch(($: EngineInterface, e: any, next: any) => next(e))

  on('command.run', { command: 'skin' }, ($, e) =>
    runSkin({ ...storeOf($), openSettings: () => openSettings($, true), openGallery: () => openGallery($), toast: text => $.ui.toast(text), columns: () => live.lastColumns }, e.args),
  )
}

// Each draw settles at its signal, and one that fails leaves the row to those beneath (draw-guard.tsx).
function onRenders(on: On, live: Live): void {
  on('ui.render', { component: 'Pane', requestId: SETTINGS }, ($, e, next) => guarded(next.signal, () => settingsView(paneOf($, e), e), () => emptyOf($, e))).catch(passOn)
  on('ui.render', { component: 'Pane', requestId: GALLERY }, ($, e, next) => guarded(next.signal, () => galleryView({ view: viewOf($, e, live), e, back: () => void openSettings($, true) }), () => emptyOf($, e))).catch(passOn)
  on('ui.render', { component: 'ToolUse' }, ($, e, next) => guarded(next.signal, () => toolUseView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn)
  on('ui.render', { component: 'ToolGroup' }, ($, e, next) => guarded(next.signal, () => toolGroupView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn)
  on('ui.render', { component: 'ToolResult' }, ($, e, next) => guarded(next.signal, () => toolResultView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn)
  on('ui.render', { component: 'UserMessage' }, ($, e, next) => guarded(next.signal, () => userMessageView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn)
  on('ui.render', { component: 'AssistantMessage' }, ($, e, next) => guarded(next.signal, () => replyView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn)
  on('ui.render', { component: 'Spinner' }, ($, e, next) => guarded(next.signal, () => spinnerView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn)
  on('ui.render', { component: 'TurnDuration' }, ($, e, next) => guarded(next.signal, () => turnDurationView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn)
  on('ui.render', { component: 'AbovePrompt' }, ($, e, next) => guarded(next.signal, () => abovePromptView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn)
  on('ui.render', { component: 'AskUserQuestion' }, ($, e, next) => guarded(next.signal, () => askView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn)
}

export const register: Register = on => {
  // What the session counts as its own, for which file names the app opens in Claude (kit/file-side.ts).
  learnAddedFolders(on)
  const live: Live = { stats: NO_STATS, isWorking: false }
  const loaded = sessionLoad()

  onSession(on, live, loaded)
  onTurnStart(on, live, loaded)
  onTurnEnd(on, live)
  onCommands(on, live)
  onRenders(on, live)
  onAppLook(on)
  onActiveCache(on)
}

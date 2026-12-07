// Copyright 2026 Anthropic PBC
// SPDX-License-Identifier: Apache-2.0
//
// Replay Theater: records the file edits Claude makes in a turn, then lets you step through them in a pane,
// one diff at a time. Modified 2026 (MODZ): Tidemark drawing, no card nobody asked for (/replay and the hub's row
// open it), what each change does (Claude's own words first, one Haiku call at most), the plan step each edit
// served, the file around each edit, and a plain word on changes made by commands.

import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { bringReplay, handlersOf, openList, openReplay } from './actions'
import { stdoutOf, whereOf } from './archive'
import type { ArchiveIo } from './archive'
import { shortLine } from './explain'
import { explainReplay, why } from './explainer'
import type { ExplainIo } from './explainer'
import { hookEdits } from './edits-hook'
import { withHome } from './home'
import { HUB_PANE, hubOf, isOpenFor } from './hub'
import { turnName } from './kit/turn-name'
import { lang, setLang } from './lang'
import { motion } from './pane-motion'
import { LIST_PAGE, PANE_ROWS_MAX } from './pane-io'
import type { PaneIo } from './pane-io'
import { pinned } from './pin'
import { isOffStage, shownOf } from './stage'
import { bodyView } from './screen'
import type { Site, Snapshot } from './screen'
import { themeOf } from './ui/theme'
import { words } from './words'
import type { HubCard } from '../types'
import { readStepFiles, stepFiles } from './file-refs'
import { setLang as setKitLang } from './kit/lang'
import { learnAddedFolders } from './kit/session-dirs'

const pendingAtom = atom({ plugin: 'replay-theater', key: 'pending' } as const, [])
const replayAtom = atom({ plugin: 'replay-theater', key: 'replay' } as const, null)
const indexAtom = atom({ plugin: 'replay-theater', key: 'index' } as const, 0)
const commandsAtom = atom({ plugin: 'replay-theater', key: 'commands' } as const, 0)
const viewAtom = atom({ plugin: 'replay-theater', key: 'view' } as const, { isOpen: false, inBand: false, theme: 'auto' })
const planAtom = atom({ plugin: 'replay-theater', key: 'plan' } as const, [])
const browseAtom = atom({ plugin: 'replay-theater', key: 'browse' } as const, { mode: 'replay', source: 'live', shown: LIST_PAGE })
const sessionsAtom = atom({ plugin: 'replay-theater', key: 'sessions' } as const, { status: 'loading', rows: [], older: 0 })
const turnsAtom = atom({ plugin: 'replay-theater', key: 'turns' } as const, null)
const pastAtom = atom({ plugin: 'replay-theater', key: 'past' } as const, null)
const PANE_ID = 'replay-theater'
const HUB = { plugin: 'replay-theater', key: 'hub' } as const
const HOME = { plugin: 'replay-theater', key: 'home' } as const
const KEPT_KEY = 'sessions'
const PANE_COLUMNS = 64

type On = Parameters<Register>[0]

// The session's folder, for relative paths, and its transcript, whose folder holds this project's sessions;
// both set when the session starts. `kept`: the sessions read last, while their transcripts do not change.
const flags = { cwd: '', ask: '', transcript: '' }
const kept: ArchiveIo['kept'] = new Map()

// The engine calls explaining needs, as closures: only this module holds `$`.
function explainIo($: EngineInterface): ExplainIo {
  return {
    replay: () => read($, replayAtom),
    change: (id, change) => update($, replayAtom, replay => (replay !== null && replay.id === id ? change(replay) : replay)),
    messages: agentId => $.session.messages(agentId === undefined ? {} : { agentId }),
    complete: request => $.model.complete(request),
    log: line => $.ui.log(line, { to: 'debug' }),
  }
}

function archiveIo($: EngineInterface): ArchiveIo {
  return { list: dir => $.fs.list(dir), read: path => $.fs.read(path), pieces: argv => stdoutOf($.process.spawn({ argv })), log: line => $.ui.log(line, { to: 'debug' }), kept }
}

// Every open of the pane is a person's (a press, /replay, the hub's row): placed, it tells a running hub it holds
// the panel, so the hub and every other pane step aside (kit/stage.ts).
async function reportShown($: EngineInterface): Promise<void> {
  try {
    if ((await $.state.get({ plugin: 'modz', key: 'isOn' })).value !== true) return
    await $.state.set({ plugin: 'replay-theater', key: 'shown' }, shownOf(HUB_PANE, await $.clock.now()))
  } catch (error) {
    $.ui.log(`replay-theater: shown failed (${why(error)})`, { to: 'debug' })
  }
}

// The pane's actions over this session's values and the engine, as closures.
function paneIo($: EngineInterface): PaneIo {
  const title = words().title

  return {
    browse: { get: () => read($, browseAtom), set: change => update($, browseAtom, change) },
    view: { get: () => read($, viewAtom), set: change => update($, viewAtom, change) },
    index: { get: () => read($, indexAtom), set: change => update($, indexAtom, change) },
    replay: { get: () => read($, replayAtom), set: change => update($, replayAtom, change) },
    past: { get: () => read($, pastAtom), set: change => update($, pastAtom, change) },
    turns: { get: () => read($, turnsAtom), set: change => update($, turnsAtom, change) },
    sessions: { get: () => read($, sessionsAtom), set: change => update($, sessionsAtom, change) },
    kept: { get: () => $.store.get(KEPT_KEY), set: value => $.store.set(KEPT_KEY, value) },
    open: async rows => {
      const size = rows === undefined ? {} : { closeOnEscape: true as const, rows, columns: PANE_COLUMNS }
      motion.reset()
      const isPlaced = (await $.ui.open({ id: PANE_ID, title, focus: true, ...size })).isPlaced !== false
      if (isPlaced) await reportShown($)

      return isPlaced
    },
    close: () => $.ui.close({ id: PANE_ID }),
    sleep: ms => $.clock.sleep(ms),
    explain: id => void explainReplay(explainIo($), id),
    archive: archiveIo($),
    where: () => whereOf(flags.transcript, flags.cwd),
  }
}

// What the pane draws, from every value it shows, with its presses.
// What the replay draws, and whether the hub's way back heads it (the band never has one).
async function drawn($: EngineInterface, ui: Record<string, any>, site: Site) {
  // Side by side: in a busy hooks worker every await waits its turn, and the pane opens on this draw.
  const [browse, view, replay, past, index, sessions, turns, now, hub, cards] = await Promise.all([
    read($, browseAtom), read($, viewAtom), read($, replayAtom), read($, pastAtom), read($, indexAtom), read($, sessionsAtom), read($, turnsAtom), $.clock.now(),
    $.state.get({ plugin: 'modz', key: 'isOn' }), readStepFiles($),
  ])
  const snap: Snapshot = { browse, view, replay, past, index, sessions, turns, now }
  const isHomed = !site.inBand && hub.value === true

  const files = site.surface === 'desktop' ? stepFiles($, cards, { file: snap.replay?.steps[snap.index]?.file, now }) : undefined
  return { body: bodyView(ui, snap, { site: { ...site, isHomed }, on: { ...handlersOf(paneIo($), snap.browse), ...(files ? { files } : {}) } }), isHomed }
}

async function refreshTheme($: EngineInterface): Promise<void> {
  try {
    const rows = await $.config.list()
    const theme = themeOf(rows.find(row => row.key === 'theme')?.value)
    await update($, viewAtom, view => ({ ...view, theme }))
  } catch (error) {
    $.ui.log(`replay-theater: theme not readable (${why(error)})`, { to: 'debug' })
  }
}

// The main panel's card (DESIGN.md §9), written only when what it shows changes so the panel does not redraw for nothing.
async function writeHub($: EngineInterface): Promise<void> {
  const shown = hubOf(await read($, replayAtom))
  const { value } = await $.state.get(HUB)
  if (value !== undefined && value.detail === shown.detail && value.tone === shown.tone) return
  // Under Work: a replay looks back at what happened, it guards nothing.
  const card: HubCard = { pane: HUB_PANE, ...shown, section: 'work', at: await $.clock.now() }
  await $.state.set(HUB, card)
}

function hookSession(on: On): void {
  on('session.start', async ($, e, next) => {
    // The interface language (kit/lang.ts). Spelled out: the engine admits an env read by a literal name only.
    const language = await $.env.get('MODZ_LANG').catch(() => undefined)
    setLang(language)
    // The hover card's words (kit/file-peek.ts) read the kit folder's own copy.
    setKitLang(language)
    const r = await next(e)
    flags.cwd = e.cwd.replace(/\/$/, '')
    await $.command.register({ name: 'replay', description: words().command, argumentHint: '[turns|sessions]' })
    await refreshTheme($)
    await writeHub($)

    return r
  })

  on('session.end', async ($, e, next) => {
    if (e.reason === 'clear') await update($, planAtom, () => [])

    return next(e)
  }).catch(($, e, next) => next(e))

  on('state.set', { plugin: 'modz', key: 'open' }, async ($, e, next) => {
    const done = await next(e)
    if (isOpenFor(e.value, HUB_PANE)) await bringReplay(paneIo($))

    return done
  }).catch(($, e, next) => next(e))

  // Another pane took the main panel: this one steps aside rather than wait as a tab. A replay shown in the band
  // has no pane there, so it stays.
  on('state.set', { plugin: 'modz', key: 'stage' }, async ($, e, next) => {
    const done = await next(e)
    const view = await read($, viewAtom)
    if (isOffStage(e.value, HUB_PANE) && view.isOpen && !view.inBand) await $.ui.close({ id: PANE_ID })

    return done
  }).catch(($, e, next) => next(e))
}

// `/replay` opens the last turn; `/replay turns` this session's turns, `/replay sessions` the project's sessions.
function hookCommand(on: On): void {
  // The transcript's path comes with the classic start, and again after /clear, a resume or a fork.
  on('classic.SessionStart', async ($, e, next) => {
    flags.transcript = typeof e.transcript_path === 'string' ? e.transcript_path : ''

    return next(e)
  }).catch(($, e, next) => next(e))

  on('command.run', { command: 'replay' }, async ($, e) => {
    const list = String(e.args ?? '').trim().toLowerCase()
    if (list === 'turns' || list === 'sessions') {
      await openList(paneIo($), { mode: list })

      return {}
    }
    const opened = await openReplay(paneIo($))
    const count = (await read($, replayAtom))?.steps.length ?? 0
    if (opened.hasEdits) return { text: words().commandCount(count) }

    // Only a terminal too narrow for the pane hears it as text.
    return opened.isPlaced ? {} : { text: words().commandEmpty }
  })
}

function hookRecording(on: On): void {
  hookEdits(on, flags)

  on('turn.start', async ($, e, next) => {
    if ((e as { agentId?: string }).agentId === undefined) {
      flags.ask = typeof (e as { text?: unknown }).text === 'string' ? (e as { text: string }).text : ''
      await update($, pendingAtom, () => [])
      await update($, commandsAtom, () => 0)
    }

    return next(e)
  })

  // At the end of a main-loop turn the pending edits, and the commands that may have changed files, become the
  // replay; nothing is shown until /replay or the hub's row asks.
  on('turn.complete', async ($, e, next) => {
    const r = await next(e)
    const pending = await read($, pendingAtom)
    const byCommands = await read($, commandsAtom)
    if (e.agentId !== undefined || (pending.length === 0 && byCommands === 0)) return r
    // A turn that changed files only by command has no step to play: the last turn with edits stays on screen.
    if (pending.length === 0 && ((await read($, replayAtom))?.steps.length ?? 0) > 0) {
      await update($, commandsAtom, () => 0)

      return r
    }
    const turn = { quote: shortLine(e.answer ?? ''), ask: shortLine(turnName(flags.ask, lang())), at: await $.clock.now(), ...(byCommands > 0 ? { byCommands } : {}) }
    await update($, replayAtom, () => ({ id: e.turnId, steps: pending, explain: 'none' as const, ...turn }))
    await update($, pendingAtom, () => [])
    await update($, commandsAtom, () => 0)
    await update($, indexAtom, () => 0)
    await refreshTheme($)
    await writeHub($)

    return r
  })
}

// A terminal with no room for the pane draws the replay above the other band lines; a survey holds the band alone.
function hookBand(on: On): void {
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const theirs = await next(e)
    const view = await read($, viewAtom)
    if (!view.isOpen || !view.inBand) return theirs
    const ui = $.ui.resolve(e)
    const { body } = await drawn($, ui, { surface: e.surface, columns: e.props.bodyColumns, inBand: true, maxRows: e.props.maxRows })

    return pinned(e, <ui.Box flexDirection="column">{body}{theirs}</ui.Box>)
  })
}

function hookPane(on: On): void {
  on('ui.render', { component: 'Pane', requestId: PANE_ID }, async ($, e) => {
    const site = { surface: e.surface, columns: e.props.bodyColumns, inBand: false, maxRows: e.props.scroll?.bodyRows ?? PANE_ROWS_MAX }
    // Written when pressed, never while drawing; a failure only goes to the debug log.
    const goHome = () => void $.clock.now().then(at => $.state.set(HOME, { at })).catch(() => $.ui.log('replay-theater: could not go back to MODZ', { to: 'debug' }))
    const ui = $.ui.resolve(e)
    const { body, isHomed } = await drawn($, ui, site)

    return pinned(e, withHome(ui, body, { onHome: isHomed ? goHome : null, title: words().title }))
  })

  // The person closed the pane (Escape, the close mark): keep the view in step.
  on('ui.close', { id: PANE_ID }, async ($, e, next) => {
    await update($, viewAtom, view => ({ ...view, isOpen: false, inBand: false }))

    return next(e)
  }).catch(($, e, next) => next(e))
}

export const register: Register = on => {
  // What the session counts as its own, for which file names the app opens in Claude (kit/file-side.ts).
  learnAddedFolders(on)
  hookSession(on)
  hookCommand(on)
  hookRecording(on)
  hookBand(on)
  hookPane(on)
}

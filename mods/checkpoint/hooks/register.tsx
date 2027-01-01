import { atom, read, update } from 'claude-code'
import type { EngineInterface, PluginOptions, Register } from 'claude-code'

import { DEFAULT_FILE_MB, dropStale, limits, list } from './git'
import { retire } from './retire'
import { HUB_PANE, isOpenFor } from './hub'
import { glyphOf, sortGlyphs } from './meta'
import type { MetaMap } from './meta'
import { motion, paneTree, undoPaths } from './pane'
import { withHome } from './home'
import { pinned } from './pin'
import { shownOf } from './stage'
import { hookStage } from './stage-hook'
import { armTurn, isFileTool, isWrite, turn, untilSafe } from './turn'
import { setLang } from './lang'
import { themeFrom } from './tidemark'
import { META_KEY, diskFor, enabledAtom, gitOf, greetHub, homeOf, isHelperAway, metaAtom, noteFolder, repoOf, runnerOf, saveMeta, setView, take, themeAtom, viewAtom, writeHub } from './state'
import { ask, confirm } from './undo'
import { words } from './words'
import type { CheckpointEntry } from '../types'
import { openUndoFile, undoCards } from './file-refs'
import { setLang as setKitLang } from './kit/lang'
import { learnAddedFolders } from './kit/session-dirs'

const PANE = 'checkpoints'
const TOGGLE = 'checkpoint'
const STORE_KEY = 'checkpoint.enabled'
const HOME = { plugin: 'checkpoint', key: 'home' } as const

async function wantedOn($: EngineInterface, arg: string): Promise<boolean> {
  if (arg === 'on') return true
  if (arg === 'off') return false

  return !(await read($, enabledAtom))
}

async function toggle($: EngineInterface, arg: string): Promise<void> {
  const isOn = await wantedOn($, arg)
  await update($, enabledAtom, () => isOn)
  await $.store.set(STORE_KEY, isOn)
  $.ui.toast(words().toggled(isOn))
}

// What the list shows, read anew as it comes up (its own pane, or the page the hub draws).
async function refresh($: EngineInterface): Promise<void> {
  try {
    // A point still being listed would be missing from what is read here.
    await turn.saved
    const repo = await repoOf($)
    const entries = repo === null ? [] : await list(runnerOf($), repo)
    await setView($, { entries, status: null, pending: null })
    await writeHub($, entries)
  } catch {
    $.ui.log('checkpoint: could not list checkpoints', { to: 'debug' })
  }
}

// `isFocused` for the main panel's request: an open pane comes forward. Once up it takes a running hub's panel (kit/stage.ts).
async function openPane($: EngineInterface, isFocused = false): Promise<void> {
  await refresh($)
  motion.reset()
  const opened = await $.ui.open({ id: PANE, title: words().title, ...(isFocused ? { focus: true } : {}) })
  try {
    const isHubOn = (await $.state.get({ plugin: 'modz', key: 'isOn' })).value === true
    if (opened.isPlaced && isHubOn) await $.state.set({ plugin: 'checkpoint', key: 'shown' }, shownOf(HUB_PANE, await $.clock.now()))
  } catch (error) {
    $.ui.log(`checkpoint: shown failed (${String(error)})`, { to: 'debug' })
  }
}

// A hub that draws this list in its own pane (modz.drawn) is asked for it through this mod's `home`; else the pane opens.
async function askForPage($: EngineInterface, isFocused = false): Promise<void> {
  const drawn = (await $.state.get({ plugin: 'modz', key: 'drawn' })).value
  if (!Array.isArray(drawn) || !drawn.includes(HUB_PANE)) return openPane($, isFocused)
  await $.state.set(HOME, { pane: HUB_PANE, at: await $.clock.now() })
}

// A press on the page the hub draws (modz.act), done as this pane's own button does it; the ref names the checkpoint.
async function onAct($: EngineInterface, value: unknown): Promise<void> {
  const press = (value ?? {}) as { page?: unknown; action?: unknown; arg?: unknown }
  if (press.page !== HUB_PANE) return
  if (press.action === 'confirm') return confirm($)
  if (press.action === 'cancel') return setView($, { pending: null, status: null })
  if (press.action !== 'undo') return
  const view = await read($, viewAtom)
  const entry = [...view.entries, ...(view.status?.redo === undefined ? [] : [view.status.redo])].find(each => each.ref === press.arg)
  if (entry !== undefined) await ask($, entry)
}

type On = Parameters<Register>[0]

// The plugin's options (plugin.json `userConfig`). `keepDays` 0 keeps every chat's points: nothing is dropped
// until the owner sets a number of days.
export type Settings = { keepDays: number; fileMb: number }

export function settingsOf(options: PluginOptions | undefined): Settings {
  const days = Number(options?.keepDays)
  const mb = Number(options?.maxFileMb)

  return { keepDays: Number.isFinite(days) && days >= 1 ? Math.round(days) : 0, fileMb: Number.isFinite(mb) && mb > 0 ? mb : DEFAULT_FILE_MB }
}

// Old chats' points go, in the background, and one dim line says how many and how much disk came back.
async function retireOld($: EngineInterface, days: number): Promise<void> {
  if (days === 0) return
  const home = await homeOf($)
  const bin = await gitOf($, home || (await $.session.cwd()))
  if (bin === null) return
  const repo = await repoOf($, true)
  const at = { bin, home, repoRoot: repo === null || repo.isShadow ? null : repo.root }
  const log = (text: string) => $.ui.log(text, { to: 'debug' })
  const done = await retire(runnerOf($), at, { days, now: await $.clock.now(), session: await $.session.id(), log })
  if (done.points > 0) $.ui.log(words().retired({ ...done, days }))
}

// Commands answer with no text: a transcript row would be read by the model on its next request.
function hookCommands(on: On, settings: Settings): void {
  on('session.start', async ($, e, next) => {
    const language = await $.env.get('MODZ_LANG').catch(() => undefined)
    setLang(language)
    // The kit's own copy (the hover cards' words, kit/file-peek.ts) reads its own variable.
    setKitLang(language)
    try {
      const saved = await $.store.get(STORE_KEY)
      await update($, enabledAtom, () => saved !== false)
      const meta = await $.store.get(META_KEY)
      if (typeof meta === 'object' && meta !== null) await update($, metaAtom, () => meta as MetaMap)
      const pinned = await $.env.get('MODZ_THEME').catch(() => undefined)
      await update($, themeAtom, () => themeFrom(pinned))
      await $.command.register({ name: TOGGLE, description: words().toggleLine, argumentHint: '[on|off]' })
      await $.command.register({ name: PANE, description: words().paneLine })
    } catch {
      $.ui.log('checkpoint: could not load settings', { to: 'debug' })
    }
    const done = await next(e)
    await noteFolder($)
    // Not waited for: it starts git three times, and the session's start would stand still for each.
    void greetHub($)
    const home = await homeOf($)
    void retireOld($, settings.keepDays).catch(cause => $.ui.log(`checkpoint: old chats' points could not be dropped (${String(cause)})`, { to: 'debug' }))
    void dropStale(runnerOf($), home, diskFor($, home)).catch(cause => $.ui.log(`checkpoint: old stores could not be dropped (${String(cause)})`, { to: 'debug' }))

    return done
  })

  on('command.run', { command: TOGGLE }, async ($, e) => (await toggle($, e.args.trim().toLowerCase()), {}))

  on('command.run', { command: PANE }, async $ => (await askForPage($), {}))
}

// The turn's one snapshot, begun by its first write or as that write is announced.
async function beginPoint($: EngineInterface): Promise<void> {
  if (!turn.isArmed || !(await read($, enabledAtom)) || !turn.isArmed) return
  turn.isArmed = false
  const { stored, saved } = take($, { label: turn.label, number: turn.number })
  Object.assign(turn, { pending: stored, saved })
}

// Every hook hands the event on untouched: nothing reaches the prompt, a request or a tool result.
function hookTurns(on: On): void {
  on('prompt.submit', async ($, e, next) => (armTurn(e.text), await noteFolder($), next(e))).catch(($, e, next) => next(e))

  on('tool.call', async ($, e, next) => {
    const glyph = glyphOf(String(e.tool))
    if (glyph !== undefined) turn.tools.add(glyph)
    // A helper in its own copy of the project: the turn's point stays for the chat's own first write.
    if (await isHelperAway($, e)) return next(e)
    if (e.agentId === undefined) await noteFolder($)
    if (!isWrite(e)) return next(e)
    await beginPoint($)
    await untilSafe(e)

    return next(e)
  }).catch(($, e, next) => next(e))

  // The chat's own request names a file tool before it writes out what goes in the file, which takes seconds: the
  // snapshot is taken meanwhile, so the write itself seldom waits for git (each of its programs is dear on Windows).
  on('turn.step', async function* ($, e, next) {
    if (e.agentId !== undefined || !turn.isArmed) return yield* next(e)
    const stream = next(e)
    for await (const chunk of stream) {
      // Not waited for: the response goes on as it came, and a failure shows as a write's own would.
      if (chunk.kind === 'tool' && isFileTool(chunk.name)) void noteFolder($).then(() => beginPoint($)).catch(() => undefined)
      yield chunk
    }

    return await stream.result
  }).catch(async function* (_$, e, next) {
    return yield* next(e)
  })

  // The turn's files and tools join its checkpoint once it ends.
  on('turn.complete', async ($, e, next) => {
    // Read before the wait: the next prompt starts them anew.
    const { saved } = turn
    const done = { files: turn.files.size, tools: sortGlyphs(turn.tools) }
    if (e.agentId === undefined) await noteFolder($)
    const ref = e.agentId === undefined ? await saved : null
    if (ref !== null) {
      await saveMeta($, meta => ({ ...meta, [ref]: { ...meta[ref], ...done } })).catch(() => $.ui.log('checkpoint: could not keep turn notes', { to: 'debug' }))
    }

    return next(e)
  })
}

export const register: Register = (on, options) => {
  const settings = settingsOf(options)
  limits.fileMb = settings.fileMb
  // What the session counts as its own, for which file names the app opens in Claude (kit/file-side.ts).
  learnAddedFolders(on)
  hookCommands(on, settings)
  hookTurns(on)
  hookStage(on)

  // The main panel's open request: opens only, so a pane already open comes forward instead of closing.
  on('state.set', { plugin: 'modz', key: 'open' }, async ($, e, next) => {
    const done = await next(e)
    if (isOpenFor(e.value, HUB_PANE)) await askForPage($, true)

    return done
  }).catch(($, e, next) => next(e))

  // The hub puts this list in its own pane: what it shows is read anew, as the pane does on opening.
  on('state.set', { plugin: 'modz', key: 'stage' }, async ($, e, next) => {
    const done = await next(e)
    const drawn = (await $.state.get({ plugin: 'modz', key: 'drawn' })).value
    if (isOpenFor(e.value, HUB_PANE) && Array.isArray(drawn) && drawn.includes(HUB_PANE)) await refresh($)

    return done
  }).catch(($, e, next) => next(e))

  // A press on the hub's page: the git work runs after the hub's write settles, so this mod's own writes are heard.
  on('state.set', { plugin: 'modz', key: 'act' }, async ($, e, next) => {
    const done = await next(e)
    const value: unknown = e.value
    $.clock.after(0, () => void onAct($, value).catch(cause => $.ui.log(`checkpoint: a press on the hub's page failed (${String(cause)})`, { to: 'debug' })))

    return done
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const actions = {
      onUndo: (entry: CheckpointEntry) => ask($, entry),
      onConfirm: () => confirm($),
      onCancel: () => setView($, { pending: null, status: null }),
    }
    // Side by side: in a busy hooks worker every await waits its turn, and this is the pane's first draw.
    const [theme, isOn, view, now, meta] = await Promise.all([read($, themeAtom), $.state.get({ plugin: 'modz', key: 'isOn' }), read($, viewAtom), $.clock.now(), read($, metaAtom)])
    const look = { theme, columns: e.props.bodyColumns, isRich: e.surface !== 'terminal' }
    const isHubOn = isOn.value === true
    // Written when pressed, never while drawing; a failure only goes to the debug log.
    const goHome = () => void $.clock.now().then(at => $.state.set(HOME, { at })).catch(() => $.ui.log('checkpoint: could not go back to MODZ', { to: 'debug' }))
    const ui = $.ui.resolve(e)
    const cards = look.isRich ? await undoCards($, undoPaths(view.pending)) : null
    const files = cards ? { ...cards, now, open: (path: string) => void openUndoFile($, path) } : undefined
    const tree = paneTree(ui, view, { now, meta, look, actions, isHomed: isHubOn, ...(files ? { files } : {}) })

    return pinned(e, withHome(ui, tree, { onHome: isHubOn ? goHome : null, title: words().title }))
  })
}

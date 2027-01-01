import { atom, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { isOwnOpen } from './hub'
import { NOTE_PREFIX, noteKey, restorePane, staleNotes, watchPane } from './kit/pane-keep'
import { isOffStage, paneOf, shownOf } from './stage'
import { t } from './i18n'
import { motion } from './pane-motion'
import { paneHeld } from './pane-held'
import { stir } from './rest'
import { DIMI_PANE, HUB_PANE, PANE } from './state'

// The Agents pane's ways in and its keeping: the command, the hub's open request, the band's and the strip's press.
// State refs live in each file that reads them: the scan follows literals, not imports.
const now = atom({ plugin: 'savvy-progress', key: 'now' } as const, 0)
const paneBeat = atom({ plugin: 'savvy-progress', key: 'paneBeat' } as const, 0)
const HOME = { plugin: 'savvy-progress', key: 'home' } as const

type On = Parameters<Register>[0]

// Tells the hub this pane now holds the panel, so the hub and every other pane step aside (kit/stage.ts).
async function reportShown($: EngineInterface, at: number): Promise<void> {
  try {
    if ((await $.state.get({ plugin: 'modz', key: 'isOn' })).value !== true) return
    await $.state.set({ plugin: 'savvy-progress', key: 'shown' }, shownOf(HUB_PANE, at))
  } catch (cause) {
    $.ui.log(`savvy-progress: could not tell MODZ the pane is shown: ${String(cause)}`, { to: 'debug' })
  }
}

// Opens the İlerleme pane, or brings it forward when it is up already; never closes it.
async function openPane($: EngineInterface): Promise<void> {
  stir()
  paneHeld.isHeld = true
  const at = await $.clock.now()
  await update($, now, () => at)
  motion.reset()
  const opened = await $.ui.open({ id: PANE, title: t().pane, focus: true })
  if (opened.isPlaced) await reportShown($, at)
  watchWhileOpen($)
}

// The pane's watch (kit/pane-keep.tsx): whether it was open is noted in the store, as it must outlive the engine, and
// a draw that failed or never came is asked for again. It starts at the first attach, so a pane not yet restored
// isn't noted; every BEAT_LOOKS-th look redraws whatever the last draw was. It runs only while the pane is open: the look
// that finds it gone (closed, or lost with the app) clears the note and stops, and the next open starts it again.
type Timer = { cancel: () => void }
const watch: { isOn: boolean; timer: Timer | null } = { isOn: false, timer: null }
const WATCH_MS = 5000
const BEAT_LOOKS = 6

/** Opens the pane without the keyboard, for a tab or a note that says it was open, and tells the hub. */
export async function reopenPane($: EngineInterface): Promise<void> {
  stir()
  const opened = await $.ui.open({ id: PANE, title: t().pane })
  if (opened.isPlaced) await reportShown($, await $.clock.now())
  watchWhileOpen($)
}

// What the kit asks of the engine for this pane; built here, where `$` is.
const keepNouns = ($: EngineInterface) => ({
  isListed: async () => (await $.ui.panes()).some(p => p.id === PANE),
  reopen: () => reopenPane($),
  redraw: () => $.ui.invalidate('ui.render'),
  note: {
    read: async () => $.store.get(noteKey(await $.session.id())),
    write: async (at: number | undefined) => {
      const key = noteKey(await $.session.id())
      return at === undefined ? $.store.delete(key) : $.store.set(key, at)
    },
  },
  now: () => $.clock.now(),
  log: (text: string) => $.ui.log(`savvy-progress: ${text}`, { to: 'debug' }),
})

// Notes left by sessions long gone (a session that ends with its pane open never clears its own) are dropped.
async function pruneNotes($: EngineInterface): Promise<void> {
  try {
    const entries: [string, unknown][] = []
    for (const key of await $.store.keys()) if (key.startsWith(NOTE_PREFIX)) entries.push([key, await $.store.get(key)])
    for (const key of staleNotes(entries, { own: noteKey(await $.session.id()), now: await $.clock.now() })) await $.store.delete(key)
  } catch (cause) {
    $.ui.log(`savvy-progress: could not drop old pane notes: ${String(cause)}`, { to: 'debug' })
  }
}

// A redraw for the pane alone: `ui.render` would draw every row of the conversation again. A pane that failed to draw
// or never did reads no value, so it still takes the whole one.
async function redrawPane($: EngineInterface): Promise<void> {
  if (paneHeld.needsDraw) await $.ui.invalidate('ui.render')
  else await update($, paneBeat, beat => beat + 1)
}

function watchWhileOpen($: EngineInterface): void {
  if (!watch.isOn || watch.timer !== null) return
  let looks = 0
  watch.timer = $.clock.every(WATCH_MS, () => void lookAtPane($, ++looks % BEAT_LOOKS === 0))
}

async function lookAtPane($: EngineInterface, isBeat: boolean): Promise<void> {
  const nouns = keepNouns($)
  const failed = (cause: unknown) => nouns.log(`could not redraw the pane: ${String(cause)}`)
  await watchPane(paneHeld, { ...nouns, redraw: () => void redrawPane($).catch(failed) }, isBeat)
  if (await nouns.isListed().catch(() => true)) return
  watch.timer?.cancel()
  watch.timer = null
}

// Whether the MODZ hub draws the Agents page in its own pane (modz/hooks/pages/agents.tsx): then it is asked for it.
async function isHubDrawn($: EngineInterface): Promise<boolean> {
  const drawn = (await $.state.get({ plugin: 'modz', key: 'drawn' })).value
  return Array.isArray(drawn) && drawn.includes(HUB_PANE)
}

// The hub hears this mod's `home` naming the page and shows it; this mod's own pane stays shut.
async function askHub($: EngineInterface, page = HUB_PANE): Promise<void> {
  await $.state.set(HOME, { pane: page, at: await $.clock.now() })
}

// /agents-info: open the pane, or close it when it is up; true when it ends up open. With the hub drawing the page,
// the hub is asked for it instead. A command, typed on purpose; the buttons only open (showPane).
async function togglePane($: EngineInterface): Promise<boolean> {
  if (await isHubDrawn($)) {
    await askHub($)
    return true
  }
  const isOpen = (await $.ui.panes()).some(p => p.id === PANE)
  if (isOpen) {
    paneHeld.isHeld = true
    await $.ui.close({ id: PANE })
    return false
  }
  await openPane($)
  return true
}

// The band's and the strip's "Agents" press: it only opens, or brings forward. A toggle closed a pane the engine still
// listed after the person folded the app's side panel, so the first press seemed to do nothing (the footer's lesson).
export async function showPane($: EngineInterface): Promise<void> {
  if (await isHubDrawn($)) return askHub($)
  await openPane($)
}

/** The card's "open the step log" press: the hub opens the pane of the mod that shows Dimi's log. */
export const showDimiLog = ($: EngineInterface): Promise<void> => askHub($, DIMI_PANE)

// The ways in to the pane: the command, and the MODZ hub's open request (DESIGN.md §9).
export function onOpen(on: On): void {
  on('command.run', { command: 'agents-info' }, async $ => {
    const isOpen = await togglePane($)
    return { text: isOpen ? t().opened : t().closed }
  })

  // A desktop that comes back (the app restarted, a session resumed) keeps this pane's tab, but the engine's panes are
  // gone and the tab reads "Nothing to show yet" until the pane opens again. The stage can't say so: the hub writes it
  // back to itself on every start. So the note the watch keeps decides; the pane is drawn again either way.
  on('session.attach', async ($, e, next) => {
    const done = await next(e)
    if (e.surface !== 'desktop') return done
    await restorePane(paneHeld, keepNouns($))
    if (!watch.isOn) {
      watch.isOn = true
      await pruneNotes($)
      watchWhileOpen($)
    }
    return done
  }).catch(($, e, next) => next(e))

  on('state.set', { plugin: 'modz', key: 'open' }, async ($, e, next) => {
    const done = await next(e)
    if (!isOwnOpen(e.value)) return done
    // Inside the hub's own write its `home` hook would not hear this one: asked once that write has settled.
    if (await isHubDrawn($)) $.clock.after(0, () => void askHub($).catch(cause => $.ui.log(`savvy-progress: could not ask MODZ for the page: ${String(cause)}`, { to: 'debug' })))
    else await openPane($)
    return done
  }).catch(($, e, next) => next(e))

  // Another pane took the MODZ panel: this one steps aside rather than wait as a tab.
  on('state.set', { plugin: 'modz', key: 'stage' }, async ($, e, next) => {
    const done = await next(e)
    // The Agents page may be the one that came on: what it shows is looked at again at the next tick.
    stir()
    // The hub drawing this mod's page in its own pane holds the panel too: this pane would be a second tab.
    if (isOffStage(e.value, HUB_PANE) || (paneOf(e.value) === HUB_PANE && (await isHubDrawn($)))) {
      paneHeld.isHeld = true
      await $.ui.close({ id: PANE })
    }
    return done
  }).catch(($, e, next) => next(e))
}

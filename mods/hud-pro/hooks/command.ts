import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { BAND_KEY, band, parseBand } from './band-mode'
import { HUB_PANE, isOwnOpen } from './hub'
import { motion } from './pane-motion'
import { isOffStage, shownOf } from './stage'
import { words } from './words'

// What /hud does: hide or show the line, open the pane (`full`), or pick the band (`band <mode>`).

export const PANE = 'hud-pro'
export const HIDDEN_KEY = 'hud-pro.hidden'

const hiddenAtom = atom({ plugin: 'hud-pro', key: 'isHidden' } as const, false)
// The section the Usage view leads with: the one a meter mod's command asked for, or none (Limits first).
const focusAtom = atom({ plugin: 'hud-pro', key: 'focus' } as const, null as string | null)
const openAtom = atom({ plugin: 'hud-pro', key: 'open' } as const, [] as string[])
const homeRef = { plugin: 'hud-pro', key: 'home' } as const

async function toggle($: EngineInterface): Promise<{ text: string }> {
  await update($, hiddenAtom, isHidden => !isHidden)
  const isHidden = await read($, hiddenAtom)
  await $.store.set(HIDDEN_KEY, isHidden)

  return { text: isHidden ? words().hidden : words().shown }
}

// Placed, the pane takes a running MODZ hub's panel, so the hub and every other pane step aside (kit/stage.ts).
// A failed note of that is only logged: the pane is open either way.
async function reportShown($: EngineInterface): Promise<void> {
  try {
    if ((await $.state.get({ plugin: 'modz', key: 'isOn' })).value !== true) return
    await $.state.set({ plugin: 'hud-pro', key: 'shown' }, shownOf(HUB_PANE, await $.clock.now()))
  } catch {
    $.ui.log('hud-pro: could not tell the hub the pane is shown', { to: 'debug' })
  }
}


// The meter mods whose sections the pane draws, by the section each publishes.
const SECTION_OF: Readonly<Record<string, string>> = { 'session-budget': 'budget', 'cache-tax': 'cache', 'effort-router': 'effort' }
// The hub's Effort row asks for effort-router's pane, which the Usage pane stands in for once that mod reports.
const EFFORT_PANE = 'effort'

// Opens the pane, or brings it forward when it is open already; never closes it. A hub that draws the Usage page in
// its own pane (modz.drawn) is asked for it through this mod's `home` instead; deferred, since asked inside a write
// of the hub's (its open request) the hub would not hear it.
async function openPane($: EngineInterface, section: string | null = null): Promise<void> {
  await update($, focusAtom, () => section)
  // The mod asked to be seen: its row leads, its fold open (a row whose id is its section's: sections.tsx foldIdOf).
  if (section !== null) await update($, openAtom, open => (open.includes(section) ? open : [...open, section]))
  const drawn = (await $.state.get({ plugin: 'modz', key: 'drawn' })).value
  if (Array.isArray(drawn) && drawn.includes(HUB_PANE)) {
    const at = await $.clock.now()
    $.clock.after(0, () => void $.state.set(homeRef, { pane: HUB_PANE, at }).catch(() => $.ui.log('hud-pro: could not ask the hub for the Usage page', { to: 'debug' })))

    return
  }
  motion.reset()
  const opened = await $.ui.open({ id: PANE, title: words().paneTitle, focus: true, closeOnEscape: true })
  if (opened.isPlaced) await reportShown($)
}

// `/hud band <mode>`: stored, so it holds in every session, and drawn at once.
async function setBand($: EngineInterface, args: string): Promise<{ text: string }> {
  const mode = parseBand(args)
  if (mode === null) return { text: words().bandUsage }
  band.chosen = mode
  await $.store.set(BAND_KEY, mode)
  $.ui.invalidate('ui.render')

  return { text: words().bandSet(mode) }
}

async function runCommand($: EngineInterface, args: string): Promise<{ text?: string }> {
  const arg = args.trim().toLowerCase()
  if (arg.startsWith('band')) return setBand($, args)
  if (arg === '') return toggle($)
  // A typo is answered, not taken as "hide the line".
  if (arg !== 'full') return { text: words().hudUsage }
  await openPane($)

  return {}
}

type On = Parameters<Register>[0]

export function onCommand(on: On) {
  on('command.run', { command: 'hud' }, async ($, e) => {
    try {
      return await runCommand($, e.args)
    } catch {
      return { text: words().commandFailed }
    }
  })
  // The MODZ main panel asks for this pane by writing `{ pane: 'usage' }` to `modz.open`; modz's contract is not
  // this mod's to import, so its address stays untyped here.
  on('state.set', { plugin: 'modz', key: 'open' } as any, async ($: EngineInterface, e: any, next: any) => {
    const done = await next(e)
    if (isOwnOpen(e.value)) await openPane($)
    else if (e.value?.pane === EFFORT_PANE && (await $.state.get({ plugin: 'effort-router', key: 'section' })).value !== undefined) {
      await openPane($, 'effort')
    }

    return done
  }).catch(($: EngineInterface, e: any, next: any) => next(e))
  // Another pane took the hub's one panel: this one steps aside rather than wait as a tab.
  on('state.set', { plugin: 'modz', key: 'stage' } as any, async ($: EngineInterface, e: any, next: any) => {
    const done = await next(e)
    if (isOffStage(e.value, HUB_PANE)) await $.ui.close({ id: PANE })

    return done
  }).catch(($: EngineInterface, e: any, next: any) => next(e))
  onUsageAsks(on)
}

// The other meter mods: an ask for the pane at their section, a changed section, a louder notice that comes or goes.
function onUsageAsks(on: On) {
  // `/budget`, `/cache-tax` or `/effort-router` while this mod runs: the Usage pane opens at that mod's section.
  on('state.set', { key: 'openUsage' } as any, async ($: EngineInterface, e: any, next: any) => {
    const done = await next(e)
    const section = SECTION_OF[e.plugin]
    if (section !== undefined) await openPane($, section)

    return done
  }).catch(($: EngineInterface, e: any, next: any) => next(e))
  // A changed section or louder notice needs no hook: the drawing reads them, so the engine redraws just its readers.
}

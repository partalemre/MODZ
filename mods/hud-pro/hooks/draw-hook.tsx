import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderElement } from 'claude-code'

import { bandRow } from './band'
import { band, isAlertsOnly } from './band-mode'
import type { ContextView } from './breakdown'
import { PANE } from './command'
import { compactedOf, forecastsFrom, forgetBreakdown, freshBreakdown, keepBreakdown, keepLast, reasonOf } from './context'
import type { Forecasts } from './model'
import { rewriteHub } from './hub-hooks'
import { withMemory } from './memory'
import { pacesOf } from './pace'
import { allowanceOf } from './pace-section'
import { pageWords } from './page-words'
import { isUnreadOf, paneTree, withHome } from './pane'
import type { CardData } from './pane'
import { pastViewOf } from './past'
import { pinned } from './pin'
import { isSection } from './sections'
import { headToDraw, isLive } from './slot'
import { toUsage } from './usage'
import { words } from './words'
import type { HudUsage, UsageSection } from '../types'

// What the HUD draws: the Usage pane, and its rows of the band above the prompt (the shared notice line on top,
// the HUD line at the bottom).

const usageAtom = atom({ plugin: 'hud-pro', key: 'usage' } as const, null)
const turnAtom = atom({ plugin: 'hud-pro', key: 'turn' } as const, { requests: 0, input: 0, output: 0, cacheRead: 0 })
const lastTurnAtom = atom({ plugin: 'hud-pro', key: 'lastTurn' } as const, null)
const hiddenAtom = atom({ plugin: 'hud-pro', key: 'isHidden' } as const, false)
const historyAtom = atom({ plugin: 'hud-pro', key: 'history' } as const, [])
const compactingAtom = atom({ plugin: 'hud-pro', key: 'isCompacting' } as const, false)
const contextTurnsAtom = atom({ plugin: 'hud-pro', key: 'contextTurns' } as const, [])
const lastCompactAtom = atom({ plugin: 'hud-pro', key: 'lastCompact' } as const, null)
const liveAtom = atom({ plugin: 'hud-pro', key: 'isLive' } as const, false)
const pastAtom = atom({ plugin: 'hud-pro', key: 'past' } as const, null)
const rangeAtom = atom({ plugin: 'hud-pro', key: 'pastRange' } as const, 7)
const sharesAtom = atom({ plugin: 'hud-pro', key: 'shares' } as const, [])
const noticesAtom = atom({ plugin: 'hud-pro', key: 'notices' } as const, [])
const focusAtom = atom({ plugin: 'hud-pro', key: 'focus' } as const, null as string | null)
const openAtom = atom({ plugin: 'hud-pro', key: 'open' } as const, [] as string[])

async function forecastsOf($: EngineInterface, usage: HudUsage | null): Promise<Forecasts> {
  return forecastsFrom({ history: await read($, historyAtom), turns: await read($, contextTurnsAtom), usage })
}

// One count at a time: a draw and a reading that come together share it.
let reading: Promise<ContextView | null> | null = null

// The window by category: the local estimate, read again once it is stale. The pane reads it while it draws, and
// each reading reads it too, so the memory meter above the prompt says the same figure (memory.ts).
export async function breakdownView($: EngineInterface): Promise<ContextView | null> {
  const nowMs = await $.clock.now()
  const fresh = freshBreakdown(nowMs)
  if (fresh !== undefined) return fresh
  reading ??= readBreakdown($, nowMs).finally(() => {
    reading = null
  })

  return reading
}

async function readBreakdown($: EngineInterface, nowMs: number): Promise<ContextView | null> {
  try {
    return keepBreakdown(nowMs, (await $.session.usage({ breakdown: 'summary' })).context.breakdown)
  } catch {
    $.ui.log('hud-pro: context breakdown failed', { to: 'debug' })

    return keepLast(nowMs)
  }
}

// Compacts as /compact does, through the engine's own call. A press's own work is abandoned when the
// press ends, so a timer starts it in a dispatch of its own that lasts until it ends; the buttons
// hide until then. A refusal says why in one toast; while a turn runs the ask waits for its end. `then`: more work once it compacted (the
// hub's Usage page reads the window again; this mod's own compact hook does not hear a compaction asked from here).
const TURN_RUNNING = /a turn is running/i
let owed: { then: (() => Promise<void>) | undefined } | null = null

// The engine summarizes between turns only: a press while Claude works is kept and done when the turn ends.
function waitForTurn($: EngineInterface, then?: () => Promise<void>): void {
  owed = { then }
  $.ui.toast(words().compactQueued)
}

async function compactOnce($: EngineInterface, then?: () => Promise<void>): Promise<void> {
  try {
    if (await read($, liveAtom)) return waitForTurn($, then)
    const result = await $.session.compact()
    forgetBreakdown()
    const done = compactedOf(result, await $.clock.now())
    if (done !== null) await update($, lastCompactAtom, () => done)
    await then?.()
    // The hub's bar shows the room made at once, not at the next turn's reading.
    const fresh = withMemory(toUsage(await $.session.usage()), await breakdownView($))
    await update($, usageAtom, () => fresh)
  } catch (error) {
    // The engine's own word for the same thing, should this mod's note of the turn be behind.
    if (TURN_RUNNING.test(reasonOf(error))) waitForTurn($, then)
    else $.ui.toast(words().compactFailed(reasonOf(error)))
  } finally {
    await update($, compactingAtom, () => false)
    await rewriteHub($)
  }
}

export function compactNow($: EngineInterface, then?: () => Promise<void>): void {
  void update($, compactingAtom, () => true).then(() => rewriteHub($)).catch(() => $.ui.log('hud-pro: the card could not be written', { to: 'debug' }))
  $.clock.after(1, () => void compactOnce($, then))
}

/** Summarizes for a press that had to wait for its turn to end; turns-hook.ts calls it at each `turn.complete`. */
export function compactOwed($: EngineInterface): void {
  if (owed === null) return
  const { then } = owed
  owed = null
  compactNow($, then)
}

// The way back to the MODZ hub: written to this mod's own `home` value, which the hub hears. A press
// never throws out of the handler, so a failed write is logged and the pane stays as it is.
async function goHome($: EngineInterface): Promise<void> {
  try {
    await $.state.set({ plugin: 'hud-pro', key: 'home' }, { at: await $.clock.now() })
  } catch {
    $.ui.log('hud-pro: could not go back to the hub', { to: 'debug' })
  }
}

// Everything the pane reads, side by side: under a busy hooks worker each await waits its turn. The two reads that
// depend on another (the last turn while this one has none, the shares once there is a reading) follow in one more
// round, so the same writes redraw the pane as before.
async function paneFacts($: EngineInterface) {
  const [, turn, isOn, usage, history, nowMs, view, turns, lastCompact, isCompacting, live, past, range, focus, open, ...published] = await Promise.all([
    $.state.get({ plugin: 'hud-pro', key: 'beat' }), read($, turnAtom), $.state.get({ plugin: 'modz', key: 'isOn' }), read($, usageAtom),
    read($, historyAtom), $.clock.now(), breakdownView($), read($, contextTurnsAtom), read($, lastCompactAtom), read($, compactingAtom),
    read($, liveAtom), read($, pastAtom), read($, rangeAtom), read($, focusAtom), read($, openAtom),
    $.state.get({ plugin: 'session-budget', key: 'section' }).then(got => got.value as unknown),
    $.state.get({ plugin: 'cache-tax', key: 'section' }).then(got => got.value as unknown),
    $.state.get({ plugin: 'effort-router', key: 'section' }).then(got => got.value as unknown),
  ])
  const [shown, shares] = await Promise.all([turn.requests > 0 ? turn : read($, lastTurnAtom), isUnreadOf(usage) ? null : read($, sharesAtom)])
  // Before any reading the pane's own line says readings are coming; a verdict would only repeat it.
  const allowance = shares === null ? null : allowanceOf({ paces: pacesOf({ usage, history, nowMs }), shares, nowMs })

  return { isHubOn: isOn.value === true, usage, history, turn: shown, nowMs, card: { view, turns, lastCompact, isCompacting }, isLive: live, past, range, focus, open, allowance, sections: published.filter(isSection) as UsageSection[] }
}

// A section's button: written for the mod that owns the section, which hears it and acts; then drawn again, since
// that mod's new section was written inside this write, where this mod's own hooks hear nothing.
export async function pressSection($: EngineInterface, section: string, action: string): Promise<void> {
  try {
    await $.state.set({ plugin: 'hud-pro', key: 'press' }, { section, action, at: await $.clock.now() })
    $.ui.invalidate('ui.render')
  } catch {
    $.ui.log('hud-pro: a section press failed', { to: 'debug' })
  }
}

// A fold opens or shuts: the one list of open folds, which both the pane and the hub's page read.
export async function toggleFold($: EngineInterface, id: string): Promise<void> {
  await update($, openAtom, open => (open.includes(id) ? open.filter(each => each !== id) : [...open, id]))
}

// A command line onto the clipboard of the surface that was pressed; a toast says whether it took.
async function copyLine($: EngineInterface, text: string, press: unknown): Promise<void> {
  const surface = (press as { surface?: 'desktop' | 'terminal' } | undefined)?.surface
  try {
    const done = await $.ui.copy(surface === undefined ? { text } : { text, surface })
    $.ui.toast(done.isCopied ? pageWords().copied : pageWords().notCopied)
  } catch {
    $.ui.log('hud-pro: a command could not be copied', { to: 'debug' })
  }
}

type On = Parameters<Register>[0]

function onPane(on: On) {
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const ui = $.ui.resolve(e)
    const f = await paneFacts($)
    const card: CardData = { ...f.card, compact: () => compactNow($) }
    const tree = paneTree(ui, {
      usage: f.usage,
      history: f.history,
      turn: f.turn,
      columns: e.props.bodyColumns,
      nowMs: f.nowMs,
      card,
      isLive: f.isLive,
      // The breakdown read first, so the forecast counts up to the compaction point it names.
      forecasts: forecastsFrom({ history: f.history, turns: f.card.turns, usage: f.usage }),
      past: pastViewOf(f.past, { range: f.range, choose: range => void update($, rangeAtom, () => range) }),
      allowance: f.allowance,
      sections: {
        sections: f.sections,
        press: (section, action) => void pressSection($, section, action),
        folds: { columns: e.props.bodyColumns, open: f.open, fold: id => void toggleFold($, id), copy: (text, press) => void copyLine($, text, press) },
      },
      focus: f.focus,
      ...(e.surface !== 'terminal' && 'Svg' in ui ? { svg: ui.Svg } : {}),
    })

    return pinned(e, f.isHubOn ? withHome(ui, { tree, goHome: () => void goHome($) }) : tree)
  })
}

// A louder mod's live notice holds the shared line (slot.ts LOUDER).
async function isOutranked($: EngineInterface): Promise<boolean> {
  const nowMs = await $.clock.now()
  const values: unknown[] = [
    (await $.state.get({ plugin: 'reflect', key: 'notice' })).value,
    (await $.state.get({ plugin: 'you-should-know', key: 'notice' })).value,
    (await $.state.get({ plugin: 'cache-tax', key: 'notice' })).value,
    (await $.state.get({ plugin: 'session-budget', key: 'notice' })).value,
    (await $.state.get({ plugin: 'effort-router', key: 'notice' })).value,
  ]

  return values.some(value => isLive(value, nowMs))
}

// The HUD's notice for the shared line, or null when it has none or a louder one holds the line.
async function noticeRow($: EngineInterface, ui: Record<string, any>): Promise<RenderElement | null> {
  const queue = await read($, noticesAtom)
  if (queue.length === 0 || (await isOutranked($))) return null
  const head = headToDraw(queue, await $.clock.now())
  const { Box, Text } = ui

  return head === null ? null : (
    <Box key="hud-pro-notice">
      <Text dimColor wrap="wrap">{head.text}</Text>
    </Box>
  )
}

type BandSite = { ui: Record<string, any>; surface: string; columns: number; isWorking: boolean }

async function hudRow($: EngineInterface, site: BandSite): Promise<RenderElement | null> {
  const usage = await read($, usageAtom)
  if (usage === null || (await read($, hiddenAtom))) return null
  // On the desktop nothing stands above the message box: the app frames whatever is there as a panel of its own, and
  // the owner asked for that panel to go (2026-12-07). What the line warned of is said on the hub's Usage row (hub.ts).
  if (site.surface !== 'terminal' && 'Svg' in site.ui) return null

  return bandRow(site.ui, {
    usage,
    columns: site.columns,
    nowMs: await $.clock.now(),
    forecasts: await forecastsOf($, usage),
    canCompact: !site.isWorking && !(await read($, compactingAtom)),
    compact: () => compactNow($),
    isAlertsOnly: isAlertsOnly(band.chosen ?? band.setting),
  })
}

function onBand(on: On) {
  // The notice above what the plugins beneath drew, as notices go; the HUD line at the bottom, next to the prompt.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const theirs = await next(e)
    try {
      if (e.props.hasSurvey) return theirs
      // Read so the minute refresh (register.ts) redraws the band alone.
      await $.state.get({ plugin: 'hud-pro', key: 'beat' })
      const ui = $.ui.resolve(e)
      const notice = await noticeRow($, ui)
      const row = await hudRow($, { ui, surface: e.surface, columns: e.props.bodyColumns, isWorking: e.props.isWorking })
      if (notice === null && row === null) return theirs
      const { Box } = ui

      return (
        <Box flexDirection="column">
          {notice}
          {theirs}
          {row === null ? null : pinned(e, row)}
        </Box>
      )
    } catch {
      $.ui.log('hud-pro: band render failed', { to: 'debug' })

      return theirs
    }
  })
}

export function onDraw(on: On) {
  onPane(on)
  onBand(on)
}

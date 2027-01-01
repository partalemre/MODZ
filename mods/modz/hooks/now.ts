// The hub's top, answering "what is asked of me, and what is happening now?": what needs the person (a failure, a held
// command, a limit near), then the plan's current step, the agents at work and anything else that runs. Each is a mod's own row lifted to the
// top, with the lines of its live payload (HubLive) under it. Pure: no `$`.
import type { HubCard } from '../types'
import type { HubRow } from './hub'
import { hubWords } from './words'

export type NowLine = { label: string; value: string }

// A row in the area, its live lines and how many more its mod has than the lines say.
// `needsYou`: a failure or a warning, drawn under its own heading before the running work.
export type NowRow = { row: HubRow; lines: NowLine[]; more: number; needsYou: boolean }

const SECOND = 1_000
const MINUTE_S = 60
const HOUR_M = 60
// Under a minute the time is said in steps this long, so the hub redraws for it a few times, not every second.
const STEP_S = 10

// How long something has run, as short as a glance needs: "now", "40s", "4m", "1h 05m".
export function elapsedText(ms: number): string {
  const ago = hubWords().ago
  const seconds = Math.max(0, Math.floor(ms / SECOND))
  if (seconds < STEP_S) return ago.now
  if (seconds < MINUTE_S) return ago.seconds(Math.floor(seconds / STEP_S) * STEP_S)
  const minutes = Math.floor(seconds / MINUTE_S)

  return minutes < HOUR_M ? ago.minutes(minutes) : ago.hours(Math.floor(minutes / HOUR_M), minutes % HOUR_M)
}

// What needs the person leads, a failure before a warning; the running work follows in the order a person asks of it:
// where the plan is, who works on it, then the rest.
const LIVE_FIRST = ['plan', 'agents']
const RANK_BAD = 0
const RANK_WARN = 1
const RANK_OTHER_LIVE = LIVE_FIRST.length

const needsYou = (card: HubCard): boolean => card.tone === 'bad' || card.tone === 'warn'
const isRunning = (card: HubCard): boolean => card.tone === 'live' || card.live !== undefined

function rankOf(card: HubCard): number {
  if (needsYou(card)) return card.tone === 'bad' ? RANK_BAD : RANK_WARN
  const at = LIVE_FIRST.indexOf(card.pane)

  return at === -1 ? RANK_OTHER_LIVE : at
}

const isNow = (card: HubCard | null): card is HubCard => card !== null && (card.detail !== '' || card.live !== undefined) && (needsYou(card) || isRunning(card))

function linesOf(card: HubCard, now: number): NowLine[] {
  return (card.live?.lines ?? []).map(line => {
    const ran = line.since === undefined ? undefined : elapsedText(now - line.since)

    return { label: line.label, value: [ran, line.value].filter(Boolean).join(' · ') }
  })
}

// The area's rows: what needs the person first, then the running ones in their order; one rank keeps the hub's order.
export function nowOf(rows: HubRow[], now: number): NowRow[] {
  const items = rows.flatMap(row => (isNow(row.card) ? [{ row, card: row.card }] : []))
  const of = (wantsYou: boolean) => items.filter(item => needsYou(item.card) === wantsYou).sort((a, b) => rankOf(a.card) - rankOf(b.card))

  return [...of(true), ...of(false)].map(({ row, card }) => ({ row, lines: linesOf(card, now), more: card.live?.more ?? 0, needsYou: needsYou(card) }))
}

// Whether any card shows a time that runs: only then does the hub redraw on its own beat.
export const hasRunningClock = (cards: Record<string, HubCard>): boolean =>
  Object.values(cards).some(card => card.live?.lines.some(line => line.since !== undefined) === true)

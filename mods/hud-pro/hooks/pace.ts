import { burnOf, fullAtOf, pointsOf, recentOf } from './forecast'
import { FIVE_HOUR, paceOf as evenPaceOf, PERCENT } from './format'
import type { HudGauge, HudSample, HudUsage, TurnShare } from '../types'

// The pace of the limit window that exists (the 5-hour one, else the weekly one): each recent turn's share of it,
// its burn rate, and when it fills at that rate. Pure.

export const SEVEN_DAY = 'seven_day'
const HOUR_MS = 3_600_000
const DAY_HOURS = 24
const WEEK_HOURS = 7 * DAY_HOURS
// Readings exist only while Claude works, so a fit over them counts nights and idle days as work and empties a
// week days too early. A week is paced at its whole-window average instead, once this much of it has passed.
export const WEEK_MIN_EVEN_PERCENT = 5
const LOOKBACK_MS: Readonly<Record<string, number>> = { [FIVE_HOUR]: HOUR_MS, [SEVEN_DAY]: DAY_HOURS * HOUR_MS }
export const SHARES_KEPT = 5

export type Pace = { gauge: HudGauge; readings: number; perHour: number | null; fullAt: number | null }

export function paceWindow(usage: HudUsage | null): HudGauge | null {
  const gauges = usage?.gauges ?? []

  return gauges.find(gauge => gauge.id === FIVE_HOUR) ?? gauges.find(gauge => gauge.id === SEVEN_DAY) ?? null
}

// A turn's share: the points the window rose while it ran; all of the new reading when the window reset meanwhile.
export function shareOf(before: HudGauge | null, after: HudGauge): number {
  const isSameWindow = before !== null && before.id === after.id && before.resetsAt === after.resetsAt

  return Math.max(0, isSameWindow ? after.percent - before.percent : after.percent)
}

export const addShare = (shares: readonly TurnShare[], share: TurnShare): TurnShare[] => [...shares, share].slice(-SHARES_KEPT)

// The week's average pace since it opened, and when it fills at that pace before its reset.
function weekPaceOf(gauge: HudGauge, nowMs: number): Pick<Pace, 'perHour' | 'fullAt'> {
  const even = evenPaceOf(gauge, nowMs)
  if (even === null || even < WEEK_MIN_EVEN_PERCENT || gauge.resetsAt === null) return { perHour: null, fullAt: null }
  const perHour = gauge.percent / ((even / PERCENT) * WEEK_HOURS)
  if (perHour <= 0 || gauge.percent >= PERCENT) return { perHour, fullAt: null }
  const fullAt = nowMs + ((PERCENT - gauge.percent) / perHour) * HOUR_MS

  return { perHour, fullAt: fullAt < Date.parse(gauge.resetsAt) ? Math.round(fullAt) : null }
}

// One window's pace: its burn rate and when it fills at that rate before its reset.
export function paceFor(gauge: HudGauge, spec: { history: readonly HudSample[]; nowMs: number }): Pace {
  // A window that refilled since its last reading has no readings of its own yet: its old ones are another window's.
  if (gauge.resetsAt !== null && Date.parse(gauge.resetsAt) <= spec.nowMs) return { gauge, readings: 0, perHour: null, fullAt: null }
  const burn = { points: pointsOf(spec.history, gauge.id), nowMs: spec.nowMs, lookbackMs: LOOKBACK_MS[gauge.id] ?? HOUR_MS }
  const readings = recentOf(burn).length
  if (gauge.id === SEVEN_DAY && gauge.resetsAt !== null) return { gauge, readings, ...weekPaceOf(gauge, spec.nowMs) }
  const slope = burnOf(burn)

  return {
    gauge,
    readings,
    perHour: slope === null ? null : slope * HOUR_MS,
    fullAt: fullAtOf({ ...burn, percent: gauge.percent, resetsAt: gauge.resetsAt }),
  }
}

export function paceOf(spec: { usage: HudUsage | null; history: readonly HudSample[]; nowMs: number }): Pace | null {
  const gauge = paceWindow(spec.usage)

  return gauge === null ? null : paceFor(gauge, spec)
}

// Every allowance window's pace, the 5-hour one first: the verdict weighs them all.
export function pacesOf(spec: { usage: HudUsage | null; history: readonly HudSample[]; nowMs: number }): Pace[] {
  const gauges = (spec.usage?.gauges ?? []).filter(gauge => gauge.id === FIVE_HOUR || gauge.id === SEVEN_DAY)

  const rank = (gauge: HudGauge): number => (gauge.id === FIVE_HOUR ? 0 : 1)

  return [...gauges].sort((a, b) => rank(a) - rank(b)).map(gauge => paceFor(gauge, spec))
}

import { PACE_MIN_SAMPLES, PACE_MIN_SPAN_MS } from './forecast'
import { longLabelOf, PERCENT, percentText } from './format'
import { SEVEN_DAY, WEEK_MIN_EVEN_PERCENT } from './pace'
import type { Pace } from './pace'
import { capital, usageWords } from './usage-words'
import { waitText, whenText } from './when'
import { units } from './words'
import type { TurnShare, UsageTone } from '../types'

// What the Usage view says under the allowance: one verdict a person reads in a second, weighing every window (one
// used up first, else the one that runs out soonest, else the fullest), when each window refills in plain words, and
// the details folded under it (the rates, each turn's share). Pure.

const MINUTE_MS = 60_000
const TENTHS = 10
const BEFORE_SEPARATOR = ' · '

export type Allowance = { verdict: string; tone: UsageTone; resets: string[]; details: string[] }

// "1.4%" under ten points an hour, where a whole number would round a weekly rate to nothing; "12%" above.
function rateText(perHour: number): string {
  const rate = Math.max(0, perHour)
  if (rate >= TENTHS) return percentText(rate)

  return units().percent(Math.round(rate * TENTHS) / TENTHS).replace('.', units().decimalMark)
}

const resetOf = (pace: Pace): number => (pace.gauge.resetsAt === null ? Number.NaN : Date.parse(pace.gauge.resetsAt))
const isRefilled = (pace: Pace, nowMs: number): boolean => resetOf(pace) <= nowMs

// Why there is no pace yet, as it is: a window just refilled, a week just begun, too few readings, or too close.
export function whyNoPace(pace: Pace, nowMs: number): string {
  const says = usageWords()
  const minutes = PACE_MIN_SPAN_MS / MINUTE_MS
  if (isRefilled(pace, nowMs)) return says.refilled(longLabelOf(pace.gauge.id))
  if (pace.gauge.id === SEVEN_DAY && pace.gauge.resetsAt !== null) return says.weekNew(percentText(WEEK_MIN_EVEN_PERCENT))
  if (pace.readings < PACE_MIN_SAMPLES) return says.tooFew(pace.readings, PACE_MIN_SAMPLES, minutes)

  return says.tooShort(minutes)
}

// `why`: what the details say first, where the head could not tell a pace.
type Verdict = Pick<Allowance, 'verdict' | 'tone'> & { why?: string }

// The window a person should hear about: the fullest of those still in their window, else the first.
const riskiest = (paces: readonly Pace[]): Pace | undefined => [...paces].sort((a, b) => b.gauge.percent - a.gauge.percent)[0]

function verdictOf(paces: readonly Pace[], nowMs: number): Verdict | null {
  const says = usageWords()
  const live = paces.filter(pace => !isRefilled(pace, nowMs))
  const full = live.find(pace => pace.gauge.percent >= PERCENT)
  if (full !== undefined) return { verdict: says.usedUp(longLabelOf(full.gauge.id)), tone: 'danger' }
  const first = live.filter(pace => pace.fullAt !== null).sort((a, b) => (a.fullAt ?? 0) - (b.fullAt ?? 0))[0]
  if (first?.fullAt != null) return { verdict: says.fills(longLabelOf(first.gauge.id), whenText(first.fullAt, nowMs)), tone: 'warn' }
  // A rising window with no known reset may yet run out: its rate is all that can honestly be said.
  const blind = live.find(pace => Number.isNaN(resetOf(pace)) && (pace.perHour ?? 0) > 0)
  if (blind !== undefined) return { verdict: says.rateOnly(longLabelOf(blind.gauge.id), rateText(blind.perHour ?? 0)), tone: 'neutral' }
  const pace = riskiest(live) ?? paces[0]
  if (pace === undefined) return null
  if (isRefilled(pace, nowMs)) return { verdict: whyNoPace(pace, nowMs), tone: 'neutral' }
  // No pace yet: what is left is known all the same, and is what the person came to read.
  if (pace.perHour === null) return { verdict: capital(says.left(longLabelOf(pace.gauge.id), percentText(PERCENT - Math.round(pace.gauge.percent)))), tone: 'neutral', why: whyNoPace(pace, nowMs) }
  const isAll = live.length > 1 && live.every(each => each.perHour !== null)

  return { verdict: isAll ? says.allLast : says.lasts(longLabelOf(pace.gauge.id)), tone: 'neutral' }
}

function resetLines(paces: readonly Pace[], nowMs: number): string[] {
  return paces.flatMap(pace => {
    const resetMs = resetOf(pace)
    if (Number.isNaN(resetMs) || resetMs <= nowMs) return []

    return [usageWords().refills(longLabelOf(pace.gauge.id), whenText(resetMs, nowMs), waitText(resetMs - nowMs))]
  })
}

// Each turn's share of the window the turns are measured against; turns that took none are counted, not listed.
function shareLines(pace: Pace, shares: readonly TurnShare[]): string[] {
  const says = usageWords()
  const mine = shares.filter(share => share.window === pace.gauge.id)
  if (mine.length === 0) return [says.noTurns]
  const isSome = (share: TurnShare): boolean => Math.round(share.share) > 0
  const last = mine[mine.length - 1]
  const before = mine.slice(0, -1).reverse().filter(isSome).map(share => percentText(share.share))
  const none = mine.filter(share => !isSome(share)).length
  const head = last !== undefined && isSome(last) ? [says.lastTurn(percentText(last.share), longLabelOf(last.window))] : []

  return [...head, ...(before.length === 0 ? [] : [says.before(before.join(BEFORE_SEPARATOR))]), ...(none === 0 ? [] : [says.noShares(none)]), says.sharesNote]
}

/** The verdict, the refill times and the details for every allowance window; null on an account with none. */
export function allowanceOf(spec: { paces: readonly Pace[]; shares: readonly TurnShare[]; nowMs: number }): Allowance | null {
  const head = verdictOf(spec.paces, spec.nowMs)
  const measured = spec.paces[0]
  if (head === null || measured === undefined) return null
  const { why, ...verdict } = head
  const rates = spec.paces.flatMap(pace => (pace.perHour === null ? [] : [usageWords().rate(longLabelOf(pace.gauge.id), percentText(pace.gauge.percent), rateText(pace.perHour))]))

  return { ...verdict, resets: resetLines(spec.paces, spec.nowMs), details: [...(why === undefined ? [] : [why]), ...rates, ...shareLines(measured, spec.shares)] }
}

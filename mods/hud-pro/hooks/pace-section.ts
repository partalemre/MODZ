import { clockText, PACE_MIN_SAMPLES, PACE_MIN_SPAN_MS } from './forecast'
import { FIVE_HOUR, longLabelOf, PERCENT, percentText } from './format'
import { WEEK_MIN_EVEN_PERCENT } from './pace'
import type { Pace } from './pace'
import { usageWords } from './usage-words'
import { units } from './words'
import type { TurnShare, UsageTone } from '../types'

// What the Usage view says under the allowance: one verdict a person reads in a second (it lasts, it runs out first,
// it is used up, or why there is no pace yet), and the details folded under it (the rate, each turn's share). Pure.

const MINUTE_MS = 60_000
const TENTHS = 10
const BEFORE_SEPARATOR = ' · '

export type Allowance = { verdict: string; tone: UsageTone; details: string[] }

// "1.4%" under ten points an hour, where a whole number would round a weekly rate to nothing; "12%" above.
function rateText(perHour: number): string {
  const rate = Math.max(0, perHour)
  if (rate >= TENTHS) return percentText(rate)

  return units().percent(Math.round(rate * TENTHS) / TENTHS).replace('.', units().decimalMark)
}

// Why there is no pace yet, as it is: too few readings, readings too close together, or a week just begun.
export function whyNoPace(pace: Pace): string {
  const says = usageWords()
  const minutes = PACE_MIN_SPAN_MS / MINUTE_MS
  if (pace.gauge.id !== FIVE_HOUR && pace.gauge.resetsAt !== null) return says.weekNew(percentText(WEEK_MIN_EVEN_PERCENT))
  if (pace.gauge.id !== FIVE_HOUR || pace.readings < PACE_MIN_SAMPLES) return says.tooFew(pace.readings, PACE_MIN_SAMPLES, minutes)

  return says.tooShort(minutes)
}

function verdictOf(pace: Pace, nowMs: number): Pick<Allowance, 'verdict' | 'tone'> {
  const says = usageWords()
  const window = longLabelOf(pace.gauge.id)
  const resetMs = pace.gauge.resetsAt === null ? Number.NaN : Date.parse(pace.gauge.resetsAt)
  const reset = Number.isNaN(resetMs) ? null : clockText(resetMs, nowMs)
  // A window past its reset kept its old reading: its percent is the window before's, so no verdict rests on it.
  if (!Number.isNaN(resetMs) && resetMs <= nowMs) return { verdict: whyNoPace(pace), tone: 'neutral' }
  if (pace.gauge.percent >= PERCENT) return { verdict: says.usedUp(window, reset ?? '—'), tone: 'danger' }
  if (pace.perHour === null) return { verdict: whyNoPace(pace), tone: 'neutral' }
  if (pace.fullAt === null) return { verdict: reset === null ? says.lastsAlways(window) : says.lasts(window, reset), tone: 'neutral' }
  const time = clockText(pace.fullAt, nowMs)

  return { verdict: reset === null ? says.fillsAlways(window, time) : says.fills(window, time, reset), tone: 'warn' }
}

function shareLines(pace: Pace, shares: readonly TurnShare[]): string[] {
  const says = usageWords()
  const mine = shares.filter(share => share.window === pace.gauge.id)
  const last = mine[mine.length - 1]
  if (last === undefined) return [says.noTurns]
  const before = mine.slice(0, -1).reverse().map(share => percentText(share.share))
  const head = says.lastTurn(percentText(last.share), longLabelOf(last.window))

  return [head, ...(before.length === 0 ? [] : [says.before(before.join(BEFORE_SEPARATOR))]), says.sharesNote]
}

/** The verdict and its details for the window the pace reads; null on an account with no allowance. */
export function allowanceOf(spec: { pace: Pace | null; shares: readonly TurnShare[]; nowMs: number }): Allowance | null {
  const pace = spec.pace
  if (pace === null) return null
  const rate = pace.perHour === null ? [] : [usageWords().rate(longLabelOf(pace.gauge.id), percentText(pace.gauge.percent), rateText(pace.perHour))]

  return { ...verdictOf(pace, spec.nowMs), details: [...rate, ...shareLines(pace, spec.shares)] }
}

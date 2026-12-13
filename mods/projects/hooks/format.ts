import { fitText } from './kit/svg-metrics'
import type { Measure } from './kit/svg-metrics'
import { words } from './words'
import { lang } from './kit/lang'
import type { Percent, RequestCounts, Work } from '../types'

// A request list as the four questions read it. `live` and `seen` are both done; dropped requests are no work left, so
// `counted` (the "of N") leaves them out.
export type Tally = { done: number; doing: number; written: number; open: number; dropped: number; counted: number }
export const SEGMENTS = ['done', 'doing', 'written', 'open'] as const
export type Segment = typeof SEGMENTS[number]

// Null for a project with no list (no counts, or every one zero).
export function tallyOf(requests: RequestCounts | undefined): Tally | null {
  if (requests === undefined) return null
  const done = requests.live + requests.seen
  const counted = done + requests.doing + requests.written + requests.open
  if (counted + requests.dropped === 0) return null

  return { done, doing: requests.doing, written: requests.written, open: requests.open, dropped: requests.dropped, counted }
}

export const isAllDone = (tally: Tally): boolean => tally.counted > 0 && tally.done === tally.counted

const K = 1000
const M = 1_000_000
const MIN_MS = 60_000
const HOUR_MS = 3_600_000
const DAY_MS = 86_400_000

const trimmed = (value: number): string => (value >= 100 ? String(Math.round(value)) : String(Math.round(value * 10) / 10))

export function tokensText(count: number): string {
  if (count >= K * M) return `${trimmed(count / (K * M))}B`
  if (count >= M) return `${trimmed(count / M)}M`
  if (count >= K) return `${trimmed(count / K)}k`

  return String(count)
}

export function agoText(thenMs: number, nowMs: number): string {
  const { ago } = words()
  const gap = nowMs - thenMs
  if (thenMs === 0) return '—'
  if (gap < MIN_MS) return ago.now
  if (gap < HOUR_MS) return ago.min(Math.floor(gap / MIN_MS))
  if (gap < DAY_MS) return ago.hour(Math.floor(gap / HOUR_MS))

  return ago.day(Math.floor(gap / DAY_MS))
}

// The same age for a row's narrow column: no "ago", every row reading the same way.
export function agoShortText(thenMs: number, nowMs: number): string {
  const { agoShort } = words()
  const gap = nowMs - thenMs
  if (thenMs === 0) return '—'
  if (gap < MIN_MS) return agoShort.now
  if (gap < HOUR_MS) return agoShort.min(Math.floor(gap / MIN_MS))
  if (gap < DAY_MS) return agoShort.hour(Math.floor(gap / HOUR_MS))

  return agoShort.day(Math.floor(gap / DAY_MS))
}

export function spanText(ms: number): string {
  const { span } = words()
  if (ms < MIN_MS) return span.second(Math.round(ms / 1000))
  if (ms < HOUR_MS) return span.min(Math.round(ms / MIN_MS))

  return span.hour(trimmed(ms / HOUR_MS))
}

// `~` marks a number that is a judgment (DESIGN.md §1.2); a counted one has none, and no number is a dash.
export function percentText(percent: Percent): string {
  if (percent.value === null) return '—'

  return `${percent.kind === 'estimate' ? '~' : ''}${percent.value}%`
}

// A week without commits still leaves work the model never read: past it, an estimate reads as old.
const ESTIMATE_FRESH_MS = 7 * DAY_MS

export const isFaded = (percent: Percent, nowMs: number): boolean =>
  percent.isStale || (percent.kind === 'estimate' && percent.at > 0 && nowMs - percent.at > ESTIMATE_FRESH_MS)

// A folder under the home folder as `~`, with either kind of slash.
export function shortPath(root: string, home: string): string {
  if (home === '' || !root.startsWith(home)) return root
  const rest = root.slice(home.length)

  return rest === '' || rest.startsWith('/') || rest.startsWith('\\') ? `~${rest}` : root
}

// A path cut in its middle, since its two ends say the most: `~/…/clients/app`.
export function fitPath(path: string, max: number, measure: Measure): string {
  if (measure(path) <= max) return path
  const slash = path.includes('/') ? '/' : '\\'
  const parts = path.split(slash)
  for (let kept = parts.length - 2; kept > 0; kept -= 1) {
    const cut = [parts[0], '…', ...parts.slice(-kept)].join(slash)
    if (measure(cut) <= max) return cut
  }

  return fitText(path, max, measure)
}

// The answer to "how much of what I asked is done", as one sentence, and the rest of the counts as one quiet line.
export function answerText(tally: Tally): string {
  const say = words()
  if (tally.counted === 0) return say.answerDropped(tally.dropped)
  if (tally.counted === 1) return say.answerOne(tally.done === 1)
  if (tally.done === tally.counted) return say.answerAll(tally.counted)

  return tally.done === 0 ? say.answerNone(tally.counted) : say.answer(tally.counted, tally.done)
}

export function restText(tally: Tally): string {
  const say = words()
  const todo = (['doing', 'written', 'open'] as const).filter(state => tally[state] > 0).map(state => say.rest[state](tally[state]))
  const dropped = tally.dropped > 0 && tally.counted > 0 ? [say.restDropped(tally.dropped)] : []

  return [...todo, ...dropped].join(' · ')
}

const MINUTE_MS = 60_000
const HOURS_FROM_MIN = 90
const MINUTE_STEP = 5
const HALF_HOUR_MIN = 30

// A working time as a person says it: minutes to the nearest five under an hour and a half, half hours after.
export function workSpanText(ms: number): string {
  const say = words()
  const minutes = ms / MINUTE_MS
  if (minutes < HOURS_FROM_MIN) return say.workMinutes(Math.max(MINUTE_STEP, Math.round(minutes / MINUTE_STEP) * MINUTE_STEP))

  return say.workHours((Math.round(minutes / HALF_HOUR_MIN) / 2).toLocaleString(lang() === 'tr' ? 'tr-TR' : 'en-GB'))
}

/** What is left, a line each: the agents' share with the time it measured to, what waits on the owner, what waits on
 * someone else. None for a list that is all done. `work` counts only when it was measured for this many rows. */
export function leftLines(requests: RequestCounts, work: Work | undefined): string[] {
  const say = words()
  const tally = tallyOf(requests)
  if (tally === null || tally.done === tally.counted) return []
  const todo = requests.todo ?? requests.open + requests.doing
  const agents = todo === 0 ? say.leftNone
    : work !== undefined && work.rows === todo ? say.leftWork(todo, workSpanText(work.lowMs), workSpanText(work.highMs)) : say.leftPlain(todo)
  const mine = requests.waitingOwner ?? 0
  const others = requests.waitingOther ?? 0

  return [agents, ...(mine > 0 ? [say.leftMine(mine)] : []), ...(others > 0 ? [say.leftOthers(others)] : [])]
}

/** The percent counted from the requests, as the row leads with it; '' when nothing can be counted. */
export function countedPercent(requests: RequestCounts | undefined): string {
  const tally = tallyOf(requests)
  if (tally === null || tally.counted === 0) return ''

  return words().percentOf(requests?.percent ?? Math.floor((tally.done / tally.counted) * 100))
}

const FOLD_SLACK = 1.15

// Text cut at a word near `chars`, or whole when folding would hide next to nothing.
export function foldText(text: string, chars: number): { text: string; isCut: boolean } {
  if (text.length <= chars * FOLD_SLACK) return { text, isCut: false }
  const space = text.lastIndexOf(' ', chars)

  return { text: `${text.slice(0, space > 0 ? space : chars).trimEnd()}…`, isCut: true }
}

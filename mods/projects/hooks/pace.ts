import type { Ask, Ledger, Pace, RequestCounts, Work } from '../types'

// How long a request takes in this project, from what its finished requests measured: the working time of the chats'
// turns that served each one. Agent working time only; never calendar time, and never a guess.
//
// Tried against the past (2026-12-13, the 214 finished requests of the largest ledger, each next 3 and 8 requests told
// from the 30 before them): the mean of the newest 30 gave the total with no lean (ratio 1.0), and the span below
// held 77% of the next-3 and 89% of the next-8 totals. With fewer than 30 measured the same rule was wrong by a half
// to tenfold in the smaller ledgers, so under 30 nothing is said.
export const PACE_SAMPLE = 30
const LOW_OF_MEDIAN = 0.6
const HIGH_OF_MEAN = 2
const FINISHED: readonly string[] = ['live', 'seen']

type Measured = { at: string; ms: number }

// Each finished row's working time: its asks' turns, a turn that served several rows split evenly among them.
function measuredRows(ledger: Ledger, asks: readonly Ask[]): Measured[] {
  const byId = new Map(asks.map(ask => [ask.id, ask]))
  const rowsOf = new Map<string, number>()
  for (const row of ledger.requests) for (const id of new Set(row.asks)) rowsOf.set(id, (rowsOf.get(id) ?? 0) + 1)

  return ledger.requests.filter(row => FINISHED.includes(row.state)).map(row => {
    const own = [...new Set(row.asks)].map(id => byId.get(id)).filter(ask => ask !== undefined)

    return { at: own.reduce((newest, ask) => (ask.at > newest ? ask.at : newest), ''), ms: own.reduce((sum, ask) => sum + ask.ms / (rowsOf.get(ask.id) ?? 1), 0) }
  }).filter(one => one.ms > 0)
}

/** The project's pace from its newest finished requests, in the order they were worked on; undefined under PACE_SAMPLE. */
export function paceOf(ledger: Ledger, asks: readonly Ask[], nowMs: number): Pace | undefined {
  const newest = measuredRows(ledger, asks).sort((a, b) => a.at.localeCompare(b.at)).slice(-PACE_SAMPLE)
  if (newest.length < PACE_SAMPLE) return undefined
  const sorted = newest.map(one => one.ms).sort((a, b) => a - b)
  const meanMs = Math.round(sorted.reduce((sum, ms) => sum + ms, 0) / sorted.length)

  return { sample: sorted.length, meanMs, medianMs: Math.round(sorted[Math.floor(sorted.length / 2)] ?? 0), at: nowMs }
}

const isPace = (held: unknown): held is Pace => {
  const pace = held as Partial<Pace> | null

  return pace !== null && typeof pace === 'object' && [pace.sample, pace.meanMs, pace.medianMs, pace.at].every(one => typeof one === 'number' && Number.isFinite(one) && one > 0)
}

/** What a pace file holds; undefined for anything but a whole pace of enough requests. */
export function parsePace(raw: string): Pace | undefined {
  try {
    const held: unknown = JSON.parse(raw)

    return isPace(held) && held.sample >= PACE_SAMPLE ? { sample: held.sample, meanMs: held.meanMs, medianMs: held.medianMs, at: held.at } : undefined
  } catch {
    return undefined
  }
}

/** The span the work still to do would take; undefined when nothing is the agents' to do or no pace was measured. */
export function workOf(todo: number, pace: Pace | undefined): Work | undefined {
  if (todo <= 0 || pace === undefined) return undefined

  return { rows: todo, lowMs: Math.round(todo * pace.medianMs * LOW_OF_MEDIAN), highMs: Math.round(todo * pace.meanMs * HIGH_OF_MEAN), sample: pace.sample }
}

/** The counts with the span their `todo` would take; the counts as they are when there is none to give. */
export function withWork(counts: RequestCounts, pace: Pace | undefined): RequestCounts {
  const { work: _old, ...rest } = counts
  const work = workOf(counts.todo ?? 0, pace)

  return work === undefined ? rest : { ...rest, work }
}

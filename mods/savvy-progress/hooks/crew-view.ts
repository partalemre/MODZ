import { atom, read, update } from 'claude-code'
import type { AgentInfo, EngineInterface } from 'claude-code'

import type { AgentRun, CrewSpot, CrewTally } from '../types'
import { crewNow, heldRequests, holdRequest, noteCrew, withRequest } from './crew-memory'
import { FINAL, answeredOf, isWorking, kindOf, withStates } from './crew-state'
import { syncPlaces } from './crew-rows'
import { isSame } from './same'
import { MAX_RUNS } from './state'

// The one way the agents list is written, and what the conversation's rows read instead of the whole list (which
// reached 1.36 MB): a small index of which helper stands where, and one value per helper with what its card shows.
// Every write goes through one queue, in order: the list (each run's state worked out anew, crew-state.ts), then the
// index and the changed cards. A write that fails stops there and the next one brings index and cards in line, so a
// card can lag its list by one failed write at most, never stand against it for good.

// State refs live in each file that reads them: the scan follows literals, not imports.
const agents = atom({ plugin: 'savvy-progress', key: 'agents' } as const, [])
const crewIndex = atom({ plugin: 'savvy-progress', key: 'crewIndex' } as const, [])
const crewRow = atom({ plugin: 'savvy-progress', key: 'crewRow' } as const, '')
const crewGone = atom({ plugin: 'savvy-progress', key: 'crewGone' } as const, { done: 0, failed: 0, stopped: 0, ended: 0 })
const crewGoneIds = atom({ plugin: 'savvy-progress', key: 'crewGoneIds' } as const, [] as string[])

/** How many dropped helpers' ids are kept, newest last: enough to outlast the engine's own list of them. */
export const GONE_IDS_MAX = 500

// A card says the work before and the work now, each a run of like calls merged with its count: enough steps for that.
const CARD_STEPS = 12

/** Where each helper stands and what it is doing: never its words or its tools. */
export const crewIndexOf = (list: readonly AgentRun[]): CrewSpot[] =>
  list
    .filter(run => run.isMain !== true)
    .map(run => ({ id: run.id, ...(run.toolUseId === undefined ? {} : { toolUseId: run.toolUseId }), status: run.status, kind: kindOf(run) }))

/** A helper as its card needs it: its newest steps, none of what only the Agents page shows. */
export const cardRunOf = (run: AgentRun): AgentRun => {
  const { files: _files, thread: _thread, todos: _todos, ...rest } = run
  return (run.history?.length ?? 0) > CARD_STEPS ? { ...rest, history: run.history?.slice(-CARD_STEPS) } : rest
}

/**
 * A list over MAX_RUNS without its oldest ended helpers (never one still open, never the session's own loop): kept
 * as `list`, the dropped ones as `gone`, to be counted (`crewGone`) so the chat's total never shrinks.
 */
export function evicted(list: AgentRun[]): { list: AgentRun[]; gone: AgentRun[] } {
  let over = list.length - MAX_RUNS
  if (over <= 0) return { list, gone: [] }
  const gone = list.filter(run => {
    const isDropped = over > 0 && run.isMain !== true && FINAL.includes(kindOf(run))
    if (isDropped) over -= 1
    return isDropped
  })
  return { list: list.filter(run => !gone.includes(run)), gone }
}

/** The dropped helpers added to the count of earlier ones, each under how it ended. */
export const tallied = (tally: CrewTally, gone: readonly AgentRun[]): CrewTally =>
  gone.reduce((sum, run) => {
    const kind = kindOf(run)
    const key: keyof CrewTally = kind === 'done' || kind === 'failed' || kind === 'stopped' ? kind : 'ended'
    return { ...sum, [key]: sum[key] + 1 }
  }, tally)

// The cards last written, by what they held. Lost on a reload: each card is then read back once before any write.
const written = new Map<string, AgentRun>()

// A card write failed: the beat writes the list again (`writeAgents` with no change) until index and cards agree.
let isBehind = false

/** Whether a card or the index lags the list after a failed write. */
export const isCrewBehind = (): boolean => isBehind

async function syncCard($: EngineInterface, run: AgentRun): Promise<void> {
  const card = cardRunOf(run)
  if (!written.has(run.id)) written.set(run.id, (await $.state.get({ plugin: 'savvy-progress', key: 'crewCard', id: run.id })).value ?? ({} as AgentRun))
  if (isSame(card, written.get(run.id))) return
  await $.state.set({ plugin: 'savvy-progress', key: 'crewCard', id: run.id }, card)
  // Noted only once it is stored: a write that failed is tried again by the next one.
  written.set(run.id, card)
}

// The placement as stored: which helpers stand where, and the newest row of the main loop's work.
const storedPlacement = async ($: EngineInterface) => ({ index: await read($, crewIndex), newest: await read($, crewRow) })

/**
 * Brings the index, the rows' places and the changed helpers' cards in line with `list`, the newest row moved to `row`
 * when given (in the same pass, so a helper born on its row is placed once); a dropped helper's card is emptied.
 * `isMoved` says which runs this write touched: the others' cards already hold what they show.
 */
async function syncCrew($: EngineInterface, list: readonly AgentRun[], moves: { gone: readonly AgentRun[]; row?: string; isMoved: (run: AgentRun) => boolean }): Promise<void> {
  const { gone } = moves
  const index = crewIndexOf(list)
  const stored = await storedPlacement($)
  const newest = moves.row ?? stored.newest
  if (!isSame(index, stored.index)) await update($, crewIndex, () => index)
  if (newest !== stored.newest) await update($, crewRow, () => newest)
  await syncPlaces($, { index, newest }, stored)
  for (const run of list) if (run.isMain !== true && (moves.isMoved(run) || !written.has(run.id))) await syncCard($, run)
  for (const run of gone) {
    await $.state.set({ plugin: 'savvy-progress', key: 'crewCard', id: run.id }, null)
    written.delete(run.id)
  }
}

// Writes started so far: one that settles after a newer one started wrote an older list's index and cards.
let started = 0

async function writeNow($: EngineInterface, fn: (list: AgentRun[]) => AgentRun[], row?: string): Promise<AgentRun[]> {
  const mine = ++started
  const wasBehind = isBehind
  isBehind = true
  const at = await $.clock.now()
  const requests = heldRequests()
  let gone: AgentRun[] = []
  let still = new Set<string>()
  const next = await update($, agents, list => {
    const kept = evicted(withStates(fn(requests.apply(list)), at))
    gone = kept.gone
    // A run nothing touched is the very object read: told by that, no run is compared field by field.
    const stored = new Set(list)
    still = new Set(kept.list.filter(run => stored.has(run)).map(run => run.id))
    return kept.list
  })
  requests.drop()
  noteCrew(next)
  if (gone.length > 0) {
    await update($, crewGone, tally => tallied(tally, gone))
    await update($, crewGoneIds, ids => [...ids, ...gone.map(run => run.agentId ?? run.id)].slice(-GONE_IDS_MAX))
  }
  await syncCrew($, next, { gone, row, isMoved: run => wasBehind || !still.has(run.id) })
  // A late one (it outlived WRITE_WAIT_MS) leaves the beat to bring the cards back in line with the list.
  isBehind = mine !== started
  return next
}

// The queue's tail: each write starts once the one before it settled, whether it was stored or failed.
let tail: Promise<unknown> = Promise.resolve()
let queuedCount = 0

/** A write that never settles (another mod's hook stuck on one of these values) holds the next one this long at most. */
export const WRITE_WAIT_MS = 5000

// The write before, or WRITE_WAIT_MS, whichever comes first: one stuck write must not freeze every surface. The list
// itself is safe out of order: each write's change is applied to the list as stored when it runs.
const settledOrLate = ($: EngineInterface, before: Promise<unknown>): Promise<void> =>
  new Promise(resolve => {
    const timer = $.clock.after(WRITE_WAIT_MS, () => resolve())
    void before.then(() => {
      timer.cancel()
      resolve()
    })
  })

// Each write starts once the one before it settled: an older placement never lands after a newer one.
function queued<T>($: EngineInterface, work: () => Promise<T>): Promise<T> {
  queuedCount += 1
  const turn = settledOrLate($, tail).then(work).finally(() => {
    queuedCount -= 1
  })
  tail = turn.catch(() => undefined)
  return turn
}

/**
 * The one way the agents list is written: in order, each run's state with it, the rows' index and cards after it.
 * `row`: the main loop's newest row, where the helpers at work now stand, moved in the same write.
 */
export function writeAgents($: EngineInterface, fn: (list: AgentRun[]) => AgentRun[], row?: string): Promise<AgentRun[]> {
  return queued($, () => writeNow($, fn, row))
}

/**
 * A model request of `who` went out. One already at work shows nothing new until the reply, so its request is stored
 * with the next write of the list; one that had ended, waited or gone silent is woken at once. With writes still in
 * the queue (one may end this very run) it takes its place behind them.
 */
export async function requestOut($: EngineInterface, who: string, at: number): Promise<void> {
  const run = (await crewNow($)).find(a => a.agentId === who)
  const isQuietlyKept = queuedCount === 0 && run !== undefined && isWorking(run) && run.status === 'running' && answeredOf(run) === undefined
  if (isQuietlyKept) holdRequest(who, at)
  else await writeAgents($, list => withRequest(list, who, at))
}

async function moveNow($: EngineInterface, row: string): Promise<void> {
  const stored = await storedPlacement($)
  if (stored.newest === row) return
  await update($, crewRow, () => row)
  await syncPlaces($, { index: stored.index, newest: row }, stored)
}

/** The main loop's newest row moved (its own call, or its words): the helpers at work stand there now. */
export function moveCrew($: EngineInterface, row: string): Promise<void> {
  return queued($, () => moveNow($, row))
}

/**
 * The engine's list without the helpers dropped past the cap: one it still lists (idle, say) would come back as a new
 * arrival and be counted twice, once in the list and once among the dropped.
 */
export async function withoutGone($: EngineInterface, roster: readonly AgentInfo[]): Promise<AgentInfo[]> {
  const ids = await read($, crewGoneIds)
  if (ids.length === 0) return [...roster]
  const gone = new Set(ids)
  return roster.filter(info => !gone.has(info.id))
}

/** For a draw: the cards of the helpers standing at a row, in the index's order; one not yet written is left out. */
export async function cardsOf($: EngineInterface, spots: readonly CrewSpot[]): Promise<AgentRun[]> {
  // One helper's own value each: its write redraws the rows it stands at, no other.
  const runs = await Promise.all(spots.map(async spot => (await $.state.get({ plugin: 'savvy-progress', key: 'crewCard', id: spot.id })).value))
  return runs.filter((run): run is AgentRun => run !== null && run !== undefined)
}

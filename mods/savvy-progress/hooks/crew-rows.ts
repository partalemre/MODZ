import { atom, read } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { CrewKind, CrewPlace, CrewSpot, PlacedSpot } from '../types'
import { KEY_MARK, isNewestWords } from './agents'
import { isSame } from './same'

// Where the helpers stand, one value per row. Every row of a long chat once read the whole index and the newest row,
// so each move of a helper redrew hundreds of rows through every mod's draw, past the hooks worker's budget
// (2026-12-07). A row now reads its own value alone, and a move rewrites only the rows it left and reached.

// State refs live in each file that reads them: the scan follows literals, not imports.
const crewIndex = atom({ plugin: 'savvy-progress', key: 'crewIndex' } as const, [])
const crewRow = atom({ plugin: 'savvy-progress', key: 'crewRow' } as const, '')

type Standing = { isMain?: boolean; toolUseId?: string; status: string; kind?: CrewKind }

// Only a helper at work follows the conversation; a waiting, silent or ended one stays where it was set to work.
// An index an older build wrote has no `kind`: its status stands in until the next write.
export const isAtWork = (run: Standing): boolean => (run.kind === undefined ? run.status === 'running' : run.kind === 'working')

/**
 * The agents that stand at some rows of the conversation. One at work follows the conversation: it stands at its
 * newest row (`newest`: a call's id, or the key of the main loop's latest words), so it stays beside what is
 * happening as the conversation grows; with none known, at the row that set it to work (the call that started it,
 * or a message that woke it). One that ended stays where it was set to work.
 */
export function crewAt<T extends Standing>(list: readonly T[], rows: readonly string[], newest: string): T[] {
  const helpers = list.filter(run => run.isMain !== true)
  const isHere = (run: T): boolean => run.toolUseId !== undefined && rows.includes(run.toolUseId)
  const atWork = helpers.filter(isAtWork)
  const following = newest === '' ? atWork.filter(isHere) : rows.includes(newest) ? atWork : []

  return [...following, ...helpers.filter(run => !isAtWork(run) && isHere(run))]
}

// At most this many helpers' crabs move at once, the newest; the others stand still (each moving one is a document).
export const MOVING_MAX = 4

/** The helpers whose crabs move: the newest started of those at work. */
export const movingOf = (index: readonly CrewSpot[]): Set<string> =>
  new Set(index.filter(isAtWork).slice(-MOVING_MAX).map(spot => spot.id))

// How much of a message's end names its row: a row that holds only a reply's last block ends with the same words.
// A row with fewer words than this reads the shared index instead (`sharedAt`).
export const WORDS_TAIL = 24

const wordsOf = (row: string): string => row.slice(KEY_MARK.length)

/** Whether a message row is too short to be told by its tail: it reads the shared values, as rows did before. */
export const isShortWords = (row: string): boolean => row.startsWith(KEY_MARK) && wordsOf(row).length < WORDS_TAIL

/** The key a row's value is stored under: a call's id, or the tail of a message's words. */
export const rowKeyOf = (row: string): string => (row.startsWith(KEY_MARK) ? KEY_MARK + wordsOf(row).slice(-WORDS_TAIL) : row)

/** Each row with helpers at it, by its key, by the same rule as `crewAt`: at work first, each in the index's order. */
export function placesOf(index: readonly CrewSpot[], newest: string): Map<string, CrewPlace> {
  const moving = movingOf(index)
  const places = new Map<string, CrewPlace>()
  const put = (row: string, spot: CrewSpot, rank: number): void => {
    const key = rowKeyOf(row)
    places.set(key, { row, spots: [...(places.get(key)?.spots ?? []), { ...spot, rank, isMoving: moving.has(spot.id) }] })
  }
  index.forEach((spot, rank) => {
    const row = newest === '' ? spot.toolUseId : newest
    if (isAtWork(spot) && row !== undefined) put(row, spot, rank)
  })
  index.forEach((spot, rank) => {
    if (!isAtWork(spot) && spot.toolUseId !== undefined) put(spot.toolUseId, spot, rank)
  })
  return places
}

const placeOf = async ($: EngineInterface, key: string): Promise<CrewPlace | null> =>
  (await $.state.get({ plugin: 'savvy-progress', key: 'crewAt', id: key })).value ?? null

/** For a draw: the helpers standing at these calls' rows, at work first, each in the index's order. */
export async function standingAt($: EngineInterface, rows: readonly string[]): Promise<PlacedSpot[]> {
  const places = await Promise.all(rows.map(row => placeOf($, row)))
  return places.flatMap(place => place?.spots ?? []).sort((a, b) => Number(isAtWork(b)) - Number(isAtWork(a)) || a.rank - b.rank)
}

/** For a draw: the helpers standing under a message, when its words are the main loop's newest. */
export async function standingAtWords($: EngineInterface, row: string): Promise<PlacedSpot[]> {
  const place = await placeOf($, rowKeyOf(row))
  return place !== null && isNewestWords(row, place.row) ? place.spots : []
}

/** For a short message's draw: the shared index and newest row, as every row read them before. */
export async function sharedAt($: EngineInterface, row: string): Promise<PlacedSpot[]> {
  const [index, newest] = [await read($, crewIndex), await read($, crewRow)]
  const moving = movingOf(index)
  return crewAt(index, [isNewestWords(row, newest) ? newest : row], newest).map((spot, rank) => ({ ...spot, rank, isMoving: moving.has(spot.id) }))
}

export type Placement = { index: readonly CrewSpot[]; newest: string }

// The places last written, by key; `undefined` for one not known to be stored (after a reload), which is written again.
let placed: Map<string, CrewPlace | undefined> | undefined

async function setPlace($: EngineInterface, key: string, place: CrewPlace | null): Promise<void> {
  await $.state.set({ plugin: 'savvy-progress', key: 'crewAt', id: key }, place)
  // Noted only once it is stored: a write that failed is tried again by the next one.
  if (place === null) placed?.delete(key)
  else placed?.set(key, place)
}

/**
 * Brings each row's value in line with `now`: only rows that gained, lost or changed helpers are written. `stored` is
 * the placement as it stood before this write; after a reload it says which rows may still hold helpers.
 */
export async function syncPlaces($: EngineInterface, now: Placement, stored: Placement): Promise<void> {
  placed ??= new Map([...placesOf(stored.index, stored.newest).keys()].map(key => [key, undefined]))
  const next = placesOf(now.index, now.newest)
  for (const key of [...placed.keys()]) if (!next.has(key)) await setPlace($, key, null)
  for (const [key, place] of next) if (!isSame(place, placed.get(key))) await setPlace($, key, place)
}

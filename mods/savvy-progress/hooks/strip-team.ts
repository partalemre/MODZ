// Who else works on this project (the transceiver mod's `team` state), read at the boundary, and what the scene says
// of it (strip-mate.ts): the teammate's figure and the one line it shows.

export type Mate = { name: string; at: number; branch?: string }
export type Line = { name: string; text: string; isAgent: boolean }
/** `mine`: the room's newest line when the owner wrote it; null when someone else spoke last, or it is not told. */
export type Team = { roomId: string; mates: [Mate, ...Mate[]]; unread: number; last: Line | null; mine: { text: string; ts: number } | null }
// Someone counts as working now while their last work is this recent.
const WORKING_MS = 10 * 60_000
// The crab in the wordmark's pixel letters' manner, a size down: claws up, a body, legs.
export const CRAB = ['X.....X', 'XX...XX', '.XXXXX.', 'XXXXXXX', '.X.X.X.']
export const PIXEL = { pitch: 1.9, cell: 1.6 }

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''

const mateFrom = (one: unknown): Mate[] => {
  const m = one as { name?: unknown; at?: unknown; branch?: unknown } | null
  if (!isText(m?.name) || typeof m.at !== 'number') return []

  return [{ name: m.name, at: m.at, ...(isText(m.branch) ? { branch: m.branch } : {}) }]
}

const lastFrom = (value: unknown): Team['last'] => {
  const l = value as { name?: unknown; text?: unknown; isAgent?: unknown } | null | undefined
  if (!isText(l?.name) || !isText(l.text)) return null

  return { name: l.name, text: oneLine(l.text), isAgent: l.isAgent === true }
}

const oneLine = (s: string): string => s.replace(/\s+/g, ' ').trim()

// `recent` is newer than this mod's first reading of `team`, so an older transceiver leaves it out.
const mineFrom = (recent: unknown): Team['mine'] => {
  const newest = (Array.isArray(recent) ? recent.at(-1) : undefined) as { text?: unknown; ts?: unknown; isMine?: unknown } | undefined
  if (newest?.isMine !== true || !isText(newest.text) || typeof newest.ts !== 'number') return null

  return { text: oneLine(newest.text), ts: newest.ts }
}

/** Another mod's value, read at the boundary: null unless someone else is there. */
export function teamFrom(value: unknown): Team | null {
  const v = value as { roomId?: unknown; mates?: unknown; unread?: unknown; last?: unknown; recent?: unknown } | null | undefined
  const [first, ...rest] = Array.isArray(v?.mates) ? v.mates.flatMap(mateFrom) : []
  if (first === undefined || !isText(v?.roomId)) return null

  return { roomId: v.roomId, mates: [first, ...rest], unread: typeof v?.unread === 'number' ? v.unread : 0, last: lastFrom(v?.last), mine: mineFrom(v?.recent) }
}

export const isWorking = (at: number, now: number): boolean => now - at < WORKING_MS

/** What the scene says: who is there, and the one line it shows, theirs unread or the owner's own fresh one. */
export type Talk = { name: string; isWorking: boolean; said: Line | null; mine: string | null }

export function talkOf(team: Team, now: number): Talk {
  const [mate] = team.mates
  const mine = team.mine !== null && isWorking(team.mine.ts, now) ? team.mine.text : null
  const said = mine === null && team.unread > 0 ? team.last : null

  return { name: mate.name, isWorking: isWorking(mate.at, now), said, mine }
}

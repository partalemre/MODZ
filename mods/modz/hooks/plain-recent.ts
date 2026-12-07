// The chat rows' newest detail cards, for the modz panel's inspector (plain-inspect.tsx): resting the pointer on a row
// shows its card there, the row and the card sharing a hover group. One value, written after the rows draw (a draw
// may not write) and only when it changes, since every write redraws the panel and a redraw resets its hover
// (memory: hover-redraw-flicker).
import type { EngineInterface } from 'claude-code'

import { isSame } from './kit/same'
import type { Peek } from './plain-peek'

export type Recent = { id: string; peek: Peek }

const RECENT_MAX = 8
const SCOPE_MAX = 64

/** The hover group a row and its card in the panel share. */
export const scopeOf = (id: string): string => `peek-${id}`.slice(0, SCOPE_MAX)

export const isRecentList = (value: unknown): value is Recent[] =>
  Array.isArray(value) && value.every(one => typeof one?.id === 'string' && typeof one?.peek === 'object' && one.peek !== null)

/** The list with `entries` as its newest, at most RECENT_MAX. */
export function withRecent(kept: readonly Recent[], entries: readonly Recent[]): Recent[] {
  const fresh = new Set(entries.map(one => one.id))

  return [...kept.filter(one => !fresh.has(one.id)), ...entries].slice(-RECENT_MAX)
}

/** Keeps the rows' cards for the panel, once the draw is over and only where the list changes. */
export function noteRecent($: EngineInterface, entries: readonly Recent[]): void {
  if (entries.length === 0) return
  $.clock.after(0, async () => {
    const { value } = await $.state.get({ plugin: 'modz', key: 'peeks' })
    const kept = isRecentList(value) ? value : []
    const next = withRecent(kept, entries)
    if (!isSame(next, kept)) await $.state.set({ plugin: 'modz', key: 'peeks' }, next)
  })
}

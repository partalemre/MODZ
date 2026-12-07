// The chat rows' newest detail cards, for the modz panel's inspector (plain-inspect.tsx). Kept in this module's
// memory, never in `$.state`: a state write redraws every page that reads it, and a redraw resets hover there, the
// flicker the owner rejected (PR #154). It also keeps file contents and command output where no other plugin reads
// them. The inspector's own Client asks for news now and then and is handed the cards as its props.
import type { Peek } from './plain-peek'

export type Recent = { id: string; peek: Peek }

/** More than a screen of rows, so a hovered row nearly always has its card. */
export const RECENT_MAX = 24
const SCOPE_MAX = 64

/** The hover group a row and its card in the panel share. */
export const scopeOf = (id: string): string => `peek-${id}`.slice(0, SCOPE_MAX)

const kept: Recent[] = []
let version = 0

/** Keeps the rows' cards: a card already kept is changed where it stands; a new one joins at the end. */
export function noteRecent(entries: readonly Recent[]): void {
  for (const entry of entries) {
    const at = kept.findIndex(one => one.id === entry.id)
    if (at < 0) kept.push(entry)
    else if (JSON.stringify(kept[at]?.peek) !== JSON.stringify(entry.peek)) kept[at] = entry
    else continue
    version += 1
  }
  if (kept.length > RECENT_MAX) kept.splice(0, kept.length - RECENT_MAX)
}

/** The cards kept now, the oldest first, and the count of changes so far (it moves only when a card does). */
export const recentNow = (): { cards: readonly Recent[]; version: number } => ({ cards: kept, version })

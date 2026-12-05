import { t } from './i18n'
import { BRAND_W, PANEL } from './strip-brand'
import { buttonW, chipWidth, FACT_GAP } from './strip-chips'
import type { Chip } from './strip-chips'
import type { Drawing, TeamArt, Tier } from './strip-team'

// Which of the strip's facts fit its row. Every width is decided by the widest reading a fact can show, so the row
// never moves under the pointer as numbers change. A fact that does not fit leaves whole: words are never cut.

/**
 * `rank` 0 never leaves the row; when it is tight the highest rank leaves first. `isNoteKept`: the note is the point.
 * `art`: a fact that draws itself (the teammate), at the width `tier` names. `isMarked`: the way to the panel has room
 * for the pixel wordmark beside its button.
 */
export type Slot = { chip: Chip; rank: number; isNoteKept?: boolean; press: () => unknown; art?: TeamArt; tier?: Tier; isMarked?: boolean }

const withoutNote = (slot: Slot): Slot => {
  const { note: _dropped, ...chip } = slot.chip

  return slot.isNoteKept === true ? slot : { ...slot, chip }
}

export const drawingOf = (slot: Slot): Drawing | undefined => slot.art?.[slot.tier ?? 'full']

// The teammate is its picture and its named button (strip-row.tsx), side by side.
const artW = (drawn: Drawing): number => drawn.width + buttonW(t().stripTeamPress)
const fitW = (slot: Slot): number => {
  const drawn = drawingOf(slot)
  if (drawn !== undefined) return artW(drawn)
  return slot.chip.value === '' ? buttonW(slot.chip.label) : chipWidth(slot.chip)
}

const rowW = (row: readonly Slot[]): number => row.reduce((sum, slot) => sum + fitW(slot), 0) + FACT_GAP * Math.max(0, row.length - 1)

// Side notes give way first, then whole facts by rank.
function trimmed(slots: readonly Slot[], width: number): Slot[] {
  let row = rowW(slots) > width ? slots.map(withoutNote) : [...slots]
  while (rowW(row) > width && row.some(slot => slot.rank > 0)) {
    const top = Math.max(...row.map(slot => slot.rank))
    row = row.filter(slot => slot.rank !== top)
  }

  return row
}

const quiet = (row: readonly Slot[]): Slot[] => row.map(withoutNote)

// When room is short, what gives way, in order: the side values (the teammate's, then the other facts' notes), then
// whole facts (the teammate's face, the 5-hour allowance ranked with it, then the rest by rank). The teammate only
// ever takes room the others leave.
function withTeam(slots: readonly Slot[], width: number): Slot[] {
  const team = slots.find(slot => slot.art !== undefined)
  const others = slots.filter(slot => slot !== team)
  if (team === undefined) return trimmed(others, width)
  const yielding = quiet(others.filter(slot => slot.rank < team.rank))
  const tries: [Slot[], Tier][] = [[others, 'full'], [others, 'bare'], [quiet(others), 'bare'], [quiet(others), 'face'], [yielding, 'face']]
  const hit = tries.find(([row, tier]) => rowW([...row, { ...team, tier }]) <= width)
  if (hit === undefined) return trimmed(others, width)
  const [row, tier] = hit

  return slots.flatMap(slot => (slot === team ? [{ ...team, tier }] : row.filter(kept => kept.chip.id === slot.chip.id)))
}

const shapeOf = (row: readonly Slot[]): string => row.map(slot => `${slot.chip.id}:${slot.tier ?? ''}:${slot.chip.note ?? ''}`).join()

/**
 * The facts that fit `width` px, in order: the teammate in the room left, side notes, then whole facts by rank. The
 * wordmark beside the way to the panel is identity, the facts are information: it shows only when it takes nothing.
 */
export function fitRow(slots: readonly Slot[], width: number): Slot[] {
  const bare = withTeam(slots, width)
  if (!slots.some(slot => slot.chip.id === PANEL)) return bare
  const marked = withTeam(slots, width - BRAND_W)
  if (shapeOf(marked) !== shapeOf(bare)) return bare

  return marked.map(slot => (slot.chip.id === PANEL ? { ...slot, isMarked: true } : slot))
}

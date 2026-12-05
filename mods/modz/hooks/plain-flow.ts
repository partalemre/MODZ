// The small picture at the head of a step's line: the kind of work it is. Colour is state only (DESIGN.md §0): a
// live step in the accent, a failed one in Flare, the rest in quiet ink.
import { lang } from './kit/lang'
import { KIND_ICON, kindWord } from './kit/plain'
import type { Kind } from './kit/plain'
import { pixelGlyph } from './kit/pixels'
import { toPic } from './kit/svg-core'
import type { SvgPic } from './kit/svg-core'
import type { StepState } from './plain-trail'

export const ICON = 16

const PAINT: Record<StepState, string> = { done: 'mid', live: 'edit', failed: 'danger', stopped: 'lo' }
// The hub's own pixel cells (kit/pixels.ts) on whole pixels, touching: a 7-cell glyph is 14 px in the 16 px box.
// Cells of 1.8 px with a 0.4 px gap fell between the screen's pixels and read as a smudge (owner, 2026-12-05).
const CELLS = { cell: 2, pitch: 2 }

const glyphAt = (kind: Kind, state: StepState, x: number, y: number): string =>
  pixelGlyph(KIND_ICON[kind], { x, y, box: ICON, ...CELLS, className: `f-${PAINT[state]}` })

/** One kind's icon alone, for the head of a step's line. */
export function kindPic(kind: Kind, state: StepState): SvgPic {
  const body = glyphAt(kind, state, 0, 0)

  return toPic({ body, width: ICON, height: ICON, alt: kindWord(kind, lang()) })
}

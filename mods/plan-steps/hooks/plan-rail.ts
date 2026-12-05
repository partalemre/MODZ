import { stepDot } from './ui/steps'
import type { DotState } from './ui/steps'
import { svgDoc } from './ui/theme'
import type { Theme } from './ui/theme'

// One step's piece of the plan's path, the only drawing on the Plan page: its mark (✓, the live dot, a hollow ring)
// and the line through it to the steps above and below. The step's words beside it are native text whose height the
// drawing cannot know, so the piece is drawn taller than any step and the row clips it to its own height
// (plan-page.tsx): the line always reaches the next mark, however many lines the words wrap to.

export const RAIL = { w: 16, h: 720, cx: 8, cy: 11 } as const

// Only the running step's dot breathes; a quiet plan's dot is still (DESIGN.md §5).
const CSS = '.breathe{animation:br 1.8s ease-in-out infinite}@keyframes br{50%{opacity:.35}}'
// The line stops short of a mark, so it never touches or shows through one.
const GAP = 9

export type RailPiece = {
  state: DotState
  isLive: boolean
  /** Lines above and below the mark: none above the first step, none below the last. */
  hasAbove: boolean
  hasBelow: boolean
  /** The stretch already walked is firmer: above if the step before is done, below if this one is. */
  isAboveWalked: boolean
  isBelowWalked: boolean
  theme: Theme
}

const line = (from: number, to: number, isWalked: boolean): string =>
  `<line x1="${RAIL.cx}" y1="${from}" x2="${RAIL.cx}" y2="${to}" stroke="var(${isWalked ? '--line2' : '--line'})"/>`

export function railSvg(piece: RailPiece): string {
  const parts = [
    piece.hasAbove ? line(0, RAIL.cy - GAP, piece.isAboveWalked) : '',
    piece.hasBelow ? line(RAIL.cy + GAP, RAIL.h, piece.isBelowWalked) : '',
    stepDot({ cx: RAIL.cx, cy: RAIL.cy, state: piece.state, isLive: piece.isLive }),
  ]
  const isBreathing = piece.state === 'current' && piece.isLive
  return svgDoc({ width: RAIL.w, height: RAIL.h, theme: piece.theme }, parts.join(''), isBreathing ? CSS : '')
}

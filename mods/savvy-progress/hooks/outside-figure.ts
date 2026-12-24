import type { OutsideWorker } from '../types'
import { EDGE, INK, WHITE, WOOD, crabBody, stamp } from './crab-parts'
import type { Box, Fill } from './crab-parts'
import type { CrabRect } from './crabs'
import { drawnLookOf } from './looks'
import { paneSvg } from './theme'

// An outside worker on the scene (Codex's Sol, Antigravity's Neon, Dimi, or a chat the owner runs in those apps): a crab in
// its maker's shell, in a dark messenger's cap with a satchel on a strap, holding up a sign with the maker's mark. No
// Claude helper carries a sign or wears that shell, so it is told apart at a glance; the mark says whose it is. Drawn
// from the same body and stamps as every crab (crab-parts.ts), so it stands beside them on the same grid.

/** How big it stands beside the helpers (species.ts sizes: a Haiku 1, an Opus 1.5). */
export const OUTSIDE_SIZE = 1.5

// The mark on the sign, in the maker's deep colour on white: a knotted ring for ChatGPT, a four-point star for Gemini, a
// plain D for Dimi, two pixels larger each way so that it reads as a letter.
const MARKS: Record<OutsideWorker, { rows: string[]; c: string }> = {
  chatgpt: { rows: ['.mmm.', 'm.m.m', 'mmmmm', 'm.m.m', '.mmm.'], c: '#0B6E55' },
  gemini: { rows: ['..m..', '.mmm.', 'mmmmm', '.mmm.', '..m..'], c: '#2B57B8' },
  dimi: { rows: ['mmmmm..', 'mm..mm.', 'mm...mm', 'mm...mm', 'mm...mm', 'mm..mm.', 'mmmmm..'], c: '#7A5200' },
}
const CAP = { m: '#2B2A33', d: '#17161C' }
// The face of one that finished (crabs.ts FACES.happy): arched eyes.
const HAPPY: Box[] = [[9, 12, 2, 1], [8, 13, 1, 1], [11, 13, 1, 1], [19, 12, 2, 1], [18, 13, 1, 1], [21, 13, 1, 1]]

// The tag at its side that counts its own sub-agents at work, 1 to 9 (more read as 9 here, the card says the number),
// drawn five by seven so that it is read at the scene's size.
const DIGITS = [
  ['..m..', '.mm..', '..m..', '..m..', '..m..', '..m..', '.mmm.'],
  ['.mmm.', 'm...m', '....m', '...m.', '..m..', '.m...', 'mmmmm'],
  ['mmmm.', '....m', '....m', '.mmm.', '....m', '....m', 'mmmm.'],
  ['...m.', '..mm.', '.m.m.', 'm..m.', 'mmmmm', '...m.', '...m.'],
  ['mmmmm', 'm....', 'mmmm.', '....m', '....m', 'm...m', '.mmm.'],
  ['.mmm.', 'm....', 'm....', 'mmmm.', 'm...m', 'm...m', '.mmm.'],
  ['mmmmm', '....m', '...m.', '..m..', '..m..', '..m..', '..m..'],
  ['.mmm.', 'm...m', 'm...m', '.mmm.', 'm...m', 'm...m', '.mmm.'],
  ['.mmm.', 'm...m', 'm...m', '.mmmm', '....m', '....m', '.mmm.'],
]

/** Its boxes on the 30 × 28 grid, painted in order: body, cap, strap and satchel, then the sign it holds up (`it`). */
export function outsideRects(worker: OutsideWorker, at: { id: string; isDone: boolean; helpers?: number }): CrabRect[] {
  const rects: CrabRect[] = []
  const f: Fill = (box, c, cls = 'bd') => void rects.push([...box, c, cls])
  const look = drawnLookOf({ id: at.id, outside: { worker } })
  const mark = MARKS[worker]
  crabBody(f, { front: -4, cls: 'it' }, at.isDone ? { ...look, face: HAPPY } : look)
  stamp(f, { x: 7, y: 5, rows: ['...mmmmmmmmmm...', '..mmmmmmmmmmmm..', '..mmmmmmmmmmmm..', '.dddddddddddddddddd'], map: { m: CAP.m, d: CAP.d } })
  f([12, 6, 6, 1], mark.c)
  // The strap from the right shoulder down across the body to the satchel at the left hip.
  stamp(f, { x: 9, y: 15, rows: ['..........ww', '........ww..', '......ww....', '....ww......', '..ww........'], map: { w: WHITE } })
  stamp(f, { x: 4, y: 18, rows: ['eeeeee', 'ewwwwe', 'ewmmwe', 'eeeeee'], map: { e: EDGE, w: WHITE, m: mark.c } })
  // The sign, high in its raised claw: a pole and a white board as tall as the mark, the mark in its middle.
  const tall = mark.rows.length
  f([26, tall + 1, 1, 14 - tall], WOOD.d, 'it')
  stamp(f, { x: 22, y: 0, rows: ['eeeeeeeee', ...mark.rows.map(() => 'ewwwwwwwe'), 'eeeeeeeee'], map: { e: INK, w: WHITE }, cls: 'it' })
  stamp(f, { x: 26 - (tall - 1) / 2, y: 1, rows: mark.rows, map: { m: mark.c }, cls: 'it' })

  const digit = DIGITS[Math.min(at.helpers ?? 0, DIGITS.length) - 1]
  if (digit !== undefined) {
    f([1, 0, 5, 9], mark.c)
    f([0, 1, 7, 7], mark.c)
    stamp(f, { x: 1, y: 1, rows: digit, map: { m: WHITE } })
  }

  return rects
}

/** Its size on the Agents page: one and a half a helper's, so the mark on its sign reads. */
export const OUTSIDE_PIC = { w: 48, h: 42, scale: 1.5 } as const

/** The same figure as the Agents page's picture of it, standing still. Boxes of one colour in a row share a path. */
export function outsideCrabSvg(worker: OutsideWorker, at: { id: string; isDone: boolean }): string {
  const paths: { c: string; d: string }[] = []
  for (const [x, y, w, h, c] of outsideRects(worker, at)) {
    const last = paths.at(-1)
    const d = `M${x} ${y}h${w}v${h}h-${w}z`
    if (last?.c === c) last.d += d
    else paths.push({ c, d })
  }
  const body = paths.map(one => `<path fill="${one.c}" d="${one.d}"/>`).join('')

  return paneSvg(OUTSIDE_PIC.w, OUTSIDE_PIC.h, `<g transform="scale(${OUTSIDE_PIC.scale})">${body}</g>`)
}

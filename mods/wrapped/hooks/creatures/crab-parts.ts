import type { Eyes, Look } from './identity'
import { creature } from './species'

// What every costume is drawn with: the crab's own body on its 30×28 grid, a stamp for pixel maps, and the colours
// the outfits are cut from. An Svg cannot read the app's theme, so every piece has a bright face that holds on a dark
// ground and a dark rim that holds on a light one.

export const INK = '#1F1E1D'

export type Box = [x: number, y: number, w: number, h: number]

// `cls` puts a pixel in a named group: `bd` (the default) is the body and its
// costume, `la`/`lb` the leg pairs, anything else a prop with its own motion.
export type Fill = (box: Box, c: string, cls?: string) => void

type Sprite = { x: number; y: number; rows: string[]; map: Record<string, string>; cls?: string }

// One box per run of a colour in a row, so an outfit costs a few dozen boxes, not hundreds of pixels.
export const stamp = (f: Fill, { x, y, rows, map, cls }: Sprite): void =>
  rows.forEach((row, dy) => {
    for (const run of row.matchAll(/(.)\1*/g)) {
      const c = map[run[0][0] ?? '']
      if (c) f([x + (run.index ?? 0), y + dy, run[0].length, 1], c, cls)
    }
  })

// The kinds of work's colours (DESIGN rule C, the dark-scheme shade as the face, the light-scheme shade as the rim).
export const TIDE = { m: '#7FB6E8', d: '#2464A0' }
export const KILN = { m: '#E58A5F', d: '#A94A26' }
export const IRIS = { m: '#B19CF3', d: '#6243C4' }
export const LAGOON = { m: '#5CC8C2', d: '#12757A' }
export const MOSS = { m: '#6FC593', d: '#1F6E43' }
export const ORCHID = { m: '#E07BC0', d: '#A8337F' }
export const AMBER = { m: '#E9B949', d: '#8A6000' }
export const FLARE = { m: '#F2727F', d: '#C0263A' }
export const WHITE = '#F4F3EE'
// The rim of a white thing, so it keeps its outline on a light card.
export const EDGE = '#B4B2A6'
export const STEEL = { s: '#9AA1AB', h: '#D5DAE0', d: '#6E757F' }
export const WOOD = { m: '#B07A45', d: '#6E4421' }

// Four pairs of eyes tell agents of one tier apart; a wink keeps one eye and closes the other.
const eyesOf = (f: Fill, kind: Eyes): void => {
  const isWide = kind === 'wide'
  const isTall = kind === 'tall'
  const y = isTall ? 11 : 12
  const h = isTall ? 3 : 2
  f([isWide ? 8 : 9, y, 2, h], INK)
  if (kind === 'wink') f([19, 13, 3, 1], INK)
  else f([isWide ? 20 : 19, y, 2, h], INK)
}

/** A look as a costume wears it: a mood's face, when there is one, stands in for the eyes under any outfit. */
export type Worn = Look & { face?: Box[] }

// `front` lifts a claw and `cls` lets it travel with the prop it holds; `face` stands in for the eyes.
export type Arm = { front?: number; cls?: string; face?: Box[] }

export const crabBody = (f: Fill, arm: Arm, look: Worn): void => {
  // An agent of a known model family is that family's creature; any other is the crab as it always was.
  if (look.kind !== undefined) return creature(f, arm, { ...look, kind: look.kind })
  const c = look.shell
  f([7, 10, 16, 12], c)
  f([3, 14, 4, 4], c)
  f([23, 14 + (arm.front ?? 0), 4, 4], c, arm.cls)
  const face = arm.face ?? look.face
  if (face) face.forEach(box => f(box, INK))
  else eyesOf(f, look.eyes)
  f([7, 22, 2, 4], c, 'la')
  f([17, 22, 2, 4], c, 'la')
  f([11, 22, 2, 4], c, 'lb')
  f([21, 22, 2, 4], c, 'lb')
}

/** A costume: the body and what it wears, drawn with `t`, its accent colour (one small piece: a band, a badge). */
export type Costume = (f: Fill, t: string, look: Worn) => void

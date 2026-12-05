import type { Eyes, Look } from './identity'

// What every costume is drawn with: the crab's own body on its 30×28 grid, and a stamp for pixel maps.

export const INK = '#1F1E1D'

export type Box = [x: number, y: number, w: number, h: number]

// `cls` puts a pixel in a named group: `bd` (the default) is the body and its
// costume, `la`/`lb` the leg pairs, anything else a prop with its own motion.
export type Fill = (box: Box, c: string, cls?: string) => void

type Sprite = { x: number; y: number; rows: string[]; map: Record<string, string>; cls?: string }

export const stamp = (f: Fill, { x, y, rows, map, cls }: Sprite): void =>
  rows.forEach((row, dy) => [...row].forEach((ch, dx) => map[ch] && f([x + dx, y + dy, 1, 1], map[ch] ?? '', cls)))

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

// `front` lifts a claw and `cls` lets it travel with the prop it holds; `face` stands in for the eyes.
export type Arm = { front?: number; cls?: string; face?: Box[] }

export const crabBody = (f: Fill, arm: Arm, look: Look): void => {
  const c = look.shell
  f([7, 10, 16, 12], c)
  f([3, 14, 4, 4], c)
  f([23, 14 + (arm.front ?? 0), 4, 4], c, arm.cls)
  if (arm.face) arm.face.forEach(box => f(box, INK))
  else eyesOf(f, look.eyes)
  f([7, 22, 2, 4], c, 'la')
  f([17, 22, 2, 4], c, 'la')
  f([11, 22, 2, 4], c, 'lb')
  f([21, 22, 2, 4], c, 'lb')
}

/** A costume: the body and what it wears, drawn with `t`, its accent colour. */
export type Costume = (f: Fill, t: string, look: Look) => void

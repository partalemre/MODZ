import { n1, rnd, times } from './shore-draw'
import type { InkName } from './shore-ink'
import { box, disc, dome, line, spire } from './shore-shapes'
import type { Sheet } from './shore-shapes'

// What the far shores are built of (backdrop-istanbul.ts, backdrop-europe.ts and the rest): hills, trees, houses, tall
// blocks, domes and bridges, in flat tones under one light from the upper left. What it falls on is one tone, what it
// leaves the other. Px: x from the window's left, heights up from the water's line.

/** Layers from the back. */
export const AT = { haze: 0, hill: 1, trees: 2, back: 3, body: 4, shade: 5, roof: 6, lit: 7, front: 8, lamps: 9 } as const
/** `isLit`: the lamps are on; `isSmall`: seen in the panel's little picture, where a window is finer than a pixel. */
export type Light = { isLit: boolean; isSmall: boolean }
/** What a wall is built of: pale stone, brick, or slate, lead and glass. */
export type Stuff = 'stone' | 'rose' | 'dome'

// --- The land. ---

const RIDGE_STEP = 22
/** The land's line from `from` to `to`, `high` over the water at each place. */
export const ridge = (from: number, to: number, high: (x: number) => number, step = RIDGE_STEP): string => {
  const count = Math.round((to - from) / step)

  return `M${from} 0${times(count + 1, i => `L${n1(from + ((to - from) * i) / count)} ${n1(-high(from + ((to - from) * i) / count))}`).join('')}V0z`
}
/** A hill's height at `x`: nothing at its two ends, `tall` between them. */
export const mound = (x: number, { from, to, tall, soft = 0.8 }: { from: number; to: number; tall: number; soft?: number }): number =>
  tall * Math.sin(Math.PI * Math.max(0, Math.min(1, (x - from) / (to - from)))) ** soft
/** Crowns of trees along a line, each darker below and lighter above. */
export function trees(to: Sheet, { from, every, count, seed, high, size = 7, layer = AT.trees }: { from: number; every: number; count: number; seed: number; high: (x: number) => number; size?: number; layer?: number }): void {
  const all = times(count, i => {
    const x = from + i * every + (rnd(i, seed) - 0.5) * every * 0.6

    return { x, up: high(x) + rnd(i, seed + 1) * 3, r: size * (0.7 + rnd(i, seed + 2) * 0.6) }
  })
  to.rounds(layer, 'pine1', ...all.map(({ x, up, r }) => ({ x, up: up - 2, r })))
  to.rounds(layer + 0.1, 'pine0', ...all.map(({ x, up, r }) => ({ x: x - 2, up: up + 1, r: r * 0.66 })))
}

// --- Houses. ---

/** A house seen end on or along, its roof over it; some of its windows lit. `isRose`: brick; told by its seed unless said. */
export function house(to: Sheet, at: { x: number; up: number; wide: number; tall: number; seed: number; isRose?: boolean; roof?: InkName }, { isLit, isSmall }: Light): void {
  const { x, up, wide, tall, seed, isRose = rnd(seed, 51) < 0.45, roof = 'roof' } = at
  const layer = AT.back + 0.3
  to.add(layer, isRose ? 'rose0' : 'stone0', box(x, up, wide, tall))
  to.add(layer, isRose ? 'rose1' : 'stone1', box(x + wide * 0.68, up, wide * 0.32, tall))
  to.add(layer, roof, `M${n1(x - 1)} ${n1(-up - tall)}l2-3h${n1(wide - 2)}l2 3z`)
  const [across, down] = [Math.max(1, Math.floor(wide / 5)), Math.max(1, Math.floor(tall / 7))]
  if (isSmall) return
  // A floor's windows are one stroke in pieces; by lamplight a row begins later or ends sooner, so not every one is lit.
  const isOn = (row: number, end: number): number => (isLit ? Math.floor(rnd(seed + row, 52 + end) * 2.2) : 0)
  const rows = times(down, i => ({ y: up + tall - 4.1 - i * 7, from: isOn(i, 0), to: across - isOn(i, 7) })).filter(row => row.to > row.from)
  to.draw(layer + 0.2, isLit ? 'lamp' : 'dome1', { wide: 2.8, dash: '1.7 3.3' }, ...rows.map(row => `M${n1(x + 1.8 + row.from * 5)} ${n1(-row.y)}h${n1((row.to - row.from) * 5 - 3.3)}`))
}
type Row = { from: number; to: number; up: (x: number) => number; wide: readonly [number, number]; tall: readonly [number, number]; seed: number; gap?: number; isRose?: boolean; roof?: InkName }
/** Houses side by side from `from` to `to`, each as wide and as tall as a seeded number says. */
export function street(to: Sheet, { from, to: end, up, wide, tall, seed, gap = 1, ...more }: Row, light: Light): void {
  for (let x = from, i = seed; x < end; i += 1) {
    const w = wide[0] + rnd(i, 55) * (wide[1] - wide[0])
    house(to, { x, up: up(x + w / 2), wide: w, tall: tall[0] + rnd(i, 57) * (tall[1] - tall[0]), seed: i, ...more }, light)
    x += w + gap * (0.4 + rnd(i, 58) * 1.2)
  }
}

// --- Walls and towers. ---

/** A wall or a tower with its right side in shade. */
export function slab(to: Sheet, layer: number, stuff: Stuff, { x, up, wide, tall, dark = 0.36 }: { x: number; up: number; wide: number; tall: number; dark?: number }): void {
  to.add(layer, `${stuff}0`, box(x, up, wide, tall))
  to.add(layer + 0.1, `${stuff}1`, box(x + wide * (1 - dark), up, wide * dark, tall))
}
type Glass = { x: number; up: number; wide: number; tall: number; seed: number; every?: number }
/** A tall block's windows, one stroke in pieces down each column; by lamplight parts of a column are dark. */
export function panes(to: Sheet, layer: number, { x, up, wide, tall, seed, every = 5 }: Glass, { isLit, isSmall }: Light): void {
  if (isSmall) return
  const columns = Math.max(1, Math.floor((wide - 2) / every))
  const first = x + (wide - (columns - 1) * every) / 2
  to.draw(layer, isLit ? 'lamp' : 'dome1', { wide: 2, dash: '2.4 3.6' }, ...times(columns, i => {
    const [from, end] = isLit ? [rnd(seed + i, 74) * 0.5, 0.55 + rnd(seed + i, 75) * 0.45] : [0, 1]
    // Whole floors, or the windows of two columns stand on different heights.
    const floors = Math.floor((tall - 5) / 6)
    const [low, high] = [Math.floor(from * floors), Math.ceil(end * floors)]

    return `M${n1(first + i * every)} ${n1(-up - 3 - low * 6)}v${n1(-(high - low) * 6 + 3.6)}`
  }))
}
/** A tall block: its wall, its windows and what stands on its roof. */
export function block(to: Sheet, { stuff, layer = AT.back + 0.3, ...at }: Glass & { stuff: Stuff; layer?: number }, light: Light): void {
  slab(to, layer, stuff, at)
  panes(to, layer + 0.2, at, light)
}
/** A district of tall blocks from `from` to `to`, `tall(x)` high, in three stuffs by turns. */
export function blocks(to: Sheet, { from, to: end, tall, seed, layer, wide = [15, 30], stuffs = ['stone', 'dome', 'rose'] }: { from: number; to: number; tall: (x: number) => number; seed: number; layer?: number; wide?: readonly [number, number]; stuffs?: readonly Stuff[] }, light: Light): void {
  for (let x = from, i = seed; x < end; i += 1) {
    const w = Math.round(wide[0] + rnd(i, 76) * (wide[1] - wide[0]))
    const high = Math.round(tall(x + w / 2) * (0.62 + rnd(i, 77) * 0.5))
    const stuff = stuffs[Math.floor(rnd(i, 78) * stuffs.length)] ?? 'stone'
    block(to, { x: Math.round(x), up: 0, wide: w, tall: high, seed: i, stuff, ...(layer === undefined ? {} : { layer }) }, light)
    if (rnd(i, 79) < 0.3) to.add((layer ?? AT.back + 0.3) - 0.1, 'dome1', box(x + w * 0.3, high, w * 0.34, 5))
    x += w + 1 + rnd(i, 80) * 4
  }
}
/** A far town, one tone in the haze. */
export function farTown(to: Sheet, { from, to: end, tall, seed }: { from: number; to: number; tall: (x: number) => number; seed: number }): void {
  let d = `M${from} 0`
  for (let x = from, i = seed; x < end; i += 1) {
    const w = Math.round(12 + rnd(i, 81) * 20)
    d += `V${Math.round(-tall(x) * (0.55 + rnd(i, 82) * 0.6))}h${w}`
    x += w
  }
  to.add(AT.haze, 'isle0', `${d}V0z`)
}

// --- Domes and minarets. ---

/** A minaret: its shaft, its galleries, its cone of lead and its tip. */
export type Minaret = { x: number; tall: number; wide?: number; galleries?: number; layer?: number }
export function minaret(to: Sheet, { x, tall, wide = 4.2, galleries = 2, layer = AT.front }: Minaret, up: number): void {
  to.add(layer, 'stone0', box(x - wide / 2, up, wide, tall), ...times(galleries, i => box(x - wide / 2 - 1.2, up + tall * (0.58 + 0.2 * i), wide + 2.4, 2.2)))
  to.add(layer + 0.1, 'stone1', box(x + wide * 0.1, up, wide * 0.4, tall))
  to.add(layer + 0.1, 'dome1', spire(x, up + tall, wide + 1, 13), box(x - 0.4, up + tall + 12, 0.8, 4))
}
/** A great dome on its drum, lit on the left, with its finial. */
export function cupola(to: Sheet, x: number, up: number, r: number, tall: number, layer: number = AT.roof): void {
  to.add(layer, 'dome1', dome(x, up, r, tall))
  to.add(layer + 0.1, 'dome0', `M${n1(x - r)} ${n1(-up)}a${n1(r)} ${n1(tall)} 0 0 1 ${n1(r)} ${n1(-tall)}q${n1(-r * 0.12)} ${n1(tall * 0.5)} ${n1(r * 0.1)} ${n1(tall)}z`)
  if (r > 8) to.add(layer, 'lamp', box(x - 0.6, up + tall - 0.5, 1.2, 5), disc(x, up + tall + 5, 1.3))
}
/** An arched window or a door, its foot at (x, up). */
export const arch = (x: number, up: number, wide: number, tall: number): string => `M${n1(x)} ${n1(-up)}v${n1(-tall + wide / 2)}a${n1(wide / 2)} ${n1(wide / 2)} 0 0 1 ${n1(wide)} 0v${n1(tall - wide / 2)}z`
/** A wall with its right end in shade and a row of arched windows, which glow when the lamps are lit. */
export function wall(to: Sheet, at: { x: number; up: number; wide: number; tall: number; windows?: number; isRose?: boolean }, isLit: boolean): void {
  const { x, up, wide, tall, windows = 0, isRose = false } = at
  to.add(AT.body, isRose ? 'rose0' : 'stone0', box(x - wide / 2, up, wide, tall))
  to.add(AT.shade, isRose ? 'rose1' : 'stone1', box(x + wide * 0.3, up, wide * 0.2, tall))
  if (windows > 0) to.add(AT.lit, isLit ? 'lamp' : 'dome1', ...times(windows, i => `M${n1(x - wide / 2 + (wide * (i + 0.5)) / windows - 1)} ${n1(-up - tall * 0.28)}v${n1(-tall * 0.34)}a1 1 0 0 1 2 0v${n1(tall * 0.34)}z`))
}

// --- Bridges. ---

type Hung = { from: number; near: number; far: number; to: number; deck: number; tall: number; ink: InkName; cable: InkName; every?: number }
/** A hanging bridge's deck, cables and the lamps along them, between towers that each bridge draws for itself. */
export function hungDeck(to: Sheet, { from, near, far, to: end, deck, tall, ink, cable, every = 14 }: Hung, { isLit }: Light): void {
  const mid = (near + far) / 2
  const sag = (x: number): number => deck + 9 + (tall - deck - 12) * ((x - mid) / ((far - near) / 2)) ** 2
  to.add(AT.back, ink, box(from, deck - 4, end - from, 4.5))
  to.draw(AT.back, ink, { wide: 0.8, alpha: 0.7 }, ...times(Math.ceil((far - near) / every), i => near + every * (i + 1)).filter(x => x < far - 6).map(x => line(x, deck, x, sag(x))))
  to.draw(AT.back, cable, { wide: 1.8 }, `M${near} ${-tall + 2}Q${mid} ${-(2 * (deck + 9) - tall + 2)} ${far} ${-tall + 2}M${near} ${-tall + 2}L${from + 6} ${-deck}M${far} ${-tall + 2}L${end - 6} ${-deck}`)
  if (isLit) to.add(AT.lamps, 'lamp', ...times(Math.floor((end - from) / 21), i => disc(from + 8 + i * 21, deck + 2, 1.5)), ...[near, far].map(x => disc(x + 1, tall + 3, 2)))
}
/** A stone bridge of round arches between `from` and `to`. */
export function arched(to: Sheet, { from, to: end, count, deck, stuff, layer = AT.front }: { from: number; to: number; count: number; deck: number; stuff: Stuff; layer?: number }, { isLit }: Light): void {
  const each = (end - from) / count
  const pier = 11
  const r = (each - pier) / 2
  const high = deck - 7
  const bays = times(count, i => from + i * each + pier / 2)
  // The wall with its arches left out of it: each bay is one step of its foot.
  const foot = bays.map(x => `L${n1(x)} 0V${n1(-high * 0.25)}a${n1(r)} ${n1(high * 0.75)} 0 0 1 ${n1(2 * r)} 0V0`).join('')
  to.add(layer, `${stuff}0`, `M${n1(from)} ${n1(-deck)}V0${foot}H${n1(end)}V${n1(-deck)}z`)
  to.add(layer + 0.1, `${stuff}1`, box(from, deck - 4.5, end - from, 1.6), ...bays.map(x => `M${n1(x + 2 * r)} 0V${n1(-high * 0.25)}a${n1(r)} ${n1(high * 0.75)} 0 0 0 ${n1(-r * 0.5)} ${n1(-high * 0.65)}q${n1(r * 0.2)} ${n1(high * 0.3)} ${n1(r * 0.16)} ${n1(high * 0.9)}z`))
  if (isLit) to.add(AT.lamps, 'lamp', ...times(count + 1, i => disc(from + i * each, deck + 6, 1.8)))
  to.add(layer, 'iron', ...times(count + 1, i => box(from + i * each - 0.5, deck, 1, 6)))
}

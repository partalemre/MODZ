import { bank } from './backdrop-europe'
import { n1, rnd, times } from './shore-draw'
import { box, disc, line, spire } from './shore-shapes'
import type { Sheet } from './shore-shapes'
import { AT, arch, block, blocks, cupola, minaret, mound, panes, ridge, slab, street, trees, wall } from './shore-town'
import type { Light } from './shore-town'

// Ankara over its lake and İzmir round its gulf (backdrop-places.ts). Px: x from the window's left, heights up from the
// water's line.

// Bare hills in the haze, one line behind another.
const farHills = (to: Sheet, tall: number, seed: number): void => {
  const high = (k: number) => (x: number): number => tall * (1 - k * 0.3) * (0.66 + 0.22 * Math.sin(x / (210 - k * 60) + seed + k * 2) + 0.12 * Math.sin(x / (83 - k * 20) + seed * 2))
  to.add(AT.haze, 'isle0', ridge(0, 3200, high(0), 40))
  to.add(AT.haze + 0.1, 'isle1', ridge(0, 3200, x => high(1)(x) * 0.72, 40))
}

// --- Ankara. ---

const CASTLE = { from: 250, to: 640, tall: 74 }
const crag = (x: number): number => mound(x, { ...CASTLE, soft: 0.7 }) + (x > CASTLE.from && x < CASTLE.to ? 2 * Math.sin(x / 13) : 0)
// The old castle on its hill, its walls with their square towers, and the houses under them.
function castle(to: Sheet, light: Light): void {
  to.add(AT.hill, 'isle2', ridge(CASTLE.from, CASTLE.to, x => Math.max(0, crag(x)), 16))
  for (const [i, share] of [0.62, 0.36, 0.1].entries()) street(to, { from: CASTLE.from + 46 - i * 14, to: CASTLE.to - 60 + i * 16, up: x => crag(x) * share, wide: [11, 17], tall: [10, 17], seed: 1100 + i * 50 }, light)
  const stand = (x: number): number => crag(x) - 5
  const towers = [372, 404, 436, 468, 500, 530]
  for (const [i, x] of towers.entries()) {
    const next = towers[i + 1]
    slab(to, AT.body + 0.2, 'rose', { x: x - 6, up: stand(x), wide: 13, tall: 27 })
    to.add(AT.body + 0.3, 'rose0', ...[-6, -1.4, 3.2].map(dx => box(x + dx, stand(x) + 27, 2.8, 3)))
    if (next !== undefined) to.add(AT.body, 'rose1', `M${x} ${n1(-stand(x) + 4)}V${n1(-stand(x) - 18)}L${next} ${n1(-stand(next) - 18)}V${n1(-stand(next) + 4)}z`)
  }
  to.add(AT.body + 0.4, 'iron', box(435.6, stand(436) + 27, 1, 20))
  to.add(AT.body + 0.4, 'roof', box(436.6, stand(436) + 38, 14, 9))
}
// Anıtkabir: the hall of square pillars on its hill, its long steps, a tower at each side.
function anitkabir(to: Sheet, x: number, light: Light): void {
  const high = (at: number): number => mound(at, { from: x - 210, to: x + 210, tall: 34, soft: 0.6 })
  to.add(AT.hill, 'isle2', ridge(x - 210, x + 210, high, 20))
  trees(to, { from: x - 196, every: 11, count: 36, seed: 1150, high: at => high(at) * 0.5, size: 9 })
  const up = 32
  to.add(AT.body, 'stone0', box(x - 104, up, 208, 5), box(x - 92, up + 5, 184, 4))
  to.add(AT.body + 0.1, 'stone1', ...[0, 1, 2, 3].map(i => box(x - 40, up + 1 + i * 2.2, 80, 0.9)))
  to.add(AT.body + 0.1, light.isLit ? 'lamp' : 'rose1', box(x - 82, up + 9, 164, 38))
  slab(to, AT.lit, 'stone', { x: x - 86, up: up + 46, wide: 172, tall: 9, dark: 0.08 })
  for (const i of times(10, k => k)) slab(to, AT.lit, 'stone', { x: x - 84 + i * 17.8, up: up + 9, wide: 8, tall: 37 })
  slab(to, AT.lit + 0.2, 'stone', { x: x - 60, up: up + 55, wide: 120, tall: 12, dark: 0.1 })
  for (const dx of [-132, 116]) {
    slab(to, AT.lit, 'stone', { x: x + dx, up: up - 2, wide: 16, tall: 20 })
    to.add(AT.lit + 0.2, 'dome1', spire(x + dx + 8, up + 18, 19, 9))
  }
  to.add(AT.lit, 'iron', box(x - 112, up, 1.2, 62))
  to.add(AT.lit, 'roof', box(x - 111, up + 50, 17, 11))
}
// The great mosque on its hill at Kocatepe: one dome over half domes, four tall minarets.
function kocatepe(to: Sheet, x: number, { isLit }: Light): void {
  const up = 16
  to.add(AT.hill, 'isle2', ridge(x - 130, x + 130, at => mound(at, { from: x - 130, to: x + 130, tall: 20 }), 20))
  for (const dx of [-38, 38]) minaret(to, { x: x + dx, tall: 96, layer: AT.back, galleries: 3 }, up)
  wall(to, { x, up, wide: 116, tall: 21, windows: 14 }, isLit)
  wall(to, { x, up: up + 21, wide: 82, tall: 13, windows: 10 }, isLit)
  wall(to, { x, up: up + 34, wide: 48, tall: 9, windows: 8 }, isLit)
  for (const dx of [-47, 47]) cupola(to, x + dx, up + 21, 8, 8)
  for (const dx of [-28, 28]) cupola(to, x + dx, up + 33, 13, 12)
  cupola(to, x, up + 43, 23, 21, AT.lit)
  for (const dx of [-62, 62]) minaret(to, { x: x + dx, tall: 104, galleries: 3 }, up)
}
/** The tower at Çankaya with its turning room, Ankara's light. */
export const ATAKULE = { x: 1400, tall: 168 }
function atakule(to: Sheet, { isLit }: Light): void {
  const { x } = ATAKULE
  slab(to, AT.body, 'stone', { x: x - 6, up: 0, wide: 12, tall: 118 })
  to.add(AT.body + 0.2, 'stone1', `M${x - 6}-100l-14-18h40l-14 18z`)
  to.add(AT.body + 0.3, 'stone0', box(x - 24, 118, 48, 5), box(x - 20, 131, 40, 3))
  to.add(AT.body + 0.3, isLit ? 'lamp' : 'dome1', box(x - 21, 123, 42, 8))
  cupola(to, x, 134, 17, 17, AT.body + 0.4)
  to.add(AT.body + 0.4, 'iron', box(x - 0.7, 150, 1.4, 20))
}
/** Ankara over its lake. */
export function ankara(to: Sheet, light: Light): void {
  farHills(to, 64, 1.1)
  blocks(to, { from: 20, to: 268, tall: x => 44 + 12 * Math.sin(x / 50), seed: 1160, wide: [20, 32], stuffs: ['stone', 'rose'] }, light)
  castle(to, light)
  blocks(to, { from: 622, to: 720, tall: () => 46, seed: 1170, wide: [20, 30], stuffs: ['stone', 'rose'] }, light)
  anitkabir(to, 846, light)
  blocks(to, { from: 1010, to: 1086, tall: () => 50, seed: 1176, wide: [20, 30], stuffs: ['stone', 'rose'] }, light)
  kocatepe(to, 1178, light)
  blocks(to, { from: 1270, to: 1384, tall: () => 62, seed: 1184, wide: [18, 28] }, light)
  atakule(to, light)
  blocks(to, { from: 1420, to: 2000, tall: x => 66 + 34 * Math.sin(x / 110) ** 2, seed: 1190, wide: [20, 34] }, light)
  blocks(to, { from: 2000, to: 3200, tall: x => 50 + 20 * Math.sin(x / 160) ** 2, seed: 1230, wide: [26, 48], stuffs: ['stone', 'rose'] }, light)
  // Poplars along the lake.
  const poplars = times(26, i => 30 + i * 61 + rnd(i, 1240) * 22)
  to.add(AT.front, 'pine1', ...poplars.map((x, i) => poplar(x, 30 + rnd(i, 1241) * 14)))
  to.add(AT.front + 0.1, 'pine0', ...poplars.map((x, i) => poplar(x - 1.6, 25 + rnd(i, 1241) * 12, 2.4)))
  bank(to, { from: 0, to: 3200, seed: 1250 })
}
/** A poplar, tall and narrow. */
export const poplar = (x: number, tall: number, half = 4.6): string => `M${n1(x)} ${n1(-tall)}q${n1(half * 1.5)} ${n1(tall * 0.5)} ${n1(half * 0.6)} ${n1(tall)}h${n1(-half * 1.2)}q${n1(-half * 0.9)} ${n1(-tall * 0.5)} ${n1(half * 0.6)} ${n1(-tall)}z`

// --- İzmir. ---

const kadifekale = (x: number): number => mound(x, { from: 320, to: 980, tall: 84, soft: 0.75 })
const varyant = (x: number): number => mound(x, { from: 1010, to: 1640, tall: 62, soft: 0.7 })
// The clock tower of Konak square: a pavilion with four little fountains, and the tower in tiers of white stone.
/** Where İzmir's clock tower stands. */
export const CLOCK = { x: 968, tall: 112 }
function clockTower(to: Sheet, { isLit }: Light): void {
  const { x } = CLOCK
  const glass = isLit ? 'lamp' : 'rose1'
  to.add(AT.front, 'stone1', box(x - 32, 4, 64, 4), box(x - 27, 8, 54, 3))
  for (const dx of [-21, 21]) {
    slab(to, AT.front + 0.1, 'stone', { x: x + dx - 7, up: 11, wide: 14, tall: 17 })
    to.add(AT.front + 0.3, glass, arch(x + dx - 3.4, 11, 6.8, 13))
    cupola(to, x + dx, 28, 7, 9, AT.front + 0.2)
  }
  slab(to, AT.front + 0.3, 'stone', { x: x - 13, up: 11, wide: 26, tall: 30 })
  to.add(AT.front + 0.5, glass, arch(x - 6, 11, 12, 24))
  to.add(AT.front + 0.3, 'stone0', box(x - 15, 41, 30, 3))
  slab(to, AT.front + 0.3, 'stone', { x: x - 9.5, up: 44, wide: 19, tall: 24 })
  to.add(AT.front + 0.5, 'lamp', disc(x - 1, 57, 5.6))
  to.draw(AT.front + 0.6, 'iron', { wide: 1 }, `M${x - 1}-57v-3.6M${x - 1}-57l2.6 1.4`)
  to.add(AT.front + 0.3, 'stone0', box(x - 12, 68, 24, 3))
  slab(to, AT.front + 0.3, 'stone', { x: x - 7, up: 71, wide: 14, tall: 15 })
  to.add(AT.front + 0.5, glass, ...[-5, 1].map(dx => arch(x + dx, 73, 3.6, 10)))
  to.add(AT.front + 0.3, 'stone0', box(x - 9, 86, 18, 2.4))
  cupola(to, x, 88, 6.4, 13, AT.front + 0.4)
  to.add(AT.front + 0.4, 'iron', box(x - 0.6, 101, 1.2, 9))
}
// The lift of brick that joins the shore to the street on the cliff.
function asansor(to: Sheet, x: number, light: Light): void {
  slab(to, AT.body, 'rose', { x: x - 11, up: 6, wide: 22, tall: 78 })
  to.add(AT.body + 0.2, light.isLit ? 'lamp' : 'dome1', ...[0, 1, 2].flatMap(i => [-7, 1].map(dx => arch(x + dx, 18 + i * 20, 5, 12))))
  slab(to, AT.body + 0.1, 'rose', { x: x + 11, up: 72, wide: 62, tall: 9, dark: 0 })
  to.add(AT.body, 'rose1', ...[28, 50].map(dx => box(x + dx, 34, 4, 38)))
  slab(to, AT.body + 0.2, 'stone', { x: x - 14, up: 84, wide: 28, tall: 10 })
  to.add(AT.body + 0.4, 'roof', spire(x, 94, 32, 11))
}
/** İzmir round its gulf: houses up to the old castle, the towers at Bayraklı, the long front of Kordon, the clock tower. */
export function izmir(to: Sheet, light: Light): void {
  farHills(to, 104, 2.7)
  // The towers at the gulf's head, glass and slender.
  for (const [x, wide, tall] of [[96, 26, 118], [132, 24, 148], [166, 24, 148], [212, 30, 100], [256, 28, 86]] as const) block(to, { x, up: 0, wide, tall, seed: 1300 + x, stuff: 'dome', layer: AT.back - 0.5 }, light)
  to.add(AT.hill, 'isle2', ridge(320, 980, kadifekale))
  for (const [i, share] of [0.84, 0.6, 0.38].entries()) street(to, { from: 352 - i * 4, to: 950, up: x => kadifekale(x) * share, wide: [13, 21], tall: [10, 16], seed: 1310 + i * 60, gap: 2, isRose: false }, light)
  // The castle's ring of wall on the top.
  const rampart = (up: number): string => times(13, i => `${i === 0 ? 'M' : 'L'}${562 + i * 15} ${n1(-kadifekale(562 + i * 15) - up)}`).join('')
  to.draw(AT.body, 'rose1', { wide: 13 }, rampart(6))
  to.draw(AT.body + 0.05, 'rose0', { wide: 2.4 }, rampart(12))
  for (const x of [566, 612, 656, 700, 736]) slab(to, AT.body + 0.1, 'rose', { x: x - 6, up: kadifekale(x) + 2, wide: 12, tall: 20 })
  to.add(AT.body + 0.2, 'pine0', ...times(14, i => disc(566 + i * 13, kadifekale(566 + i * 13) - 3, 6)))
  // Kordon: seven floors of white along the whole front.
  for (let x = 24, i = 0; x < 900; i += 1) {
    const wide = Math.round(24 + rnd(i, 1560) * 16)
    const tall = Math.round(38 + rnd(i, 1561) * 12)
    slab(to, AT.lit, 'stone', { x, up: 4, wide, tall, dark: 0.2 })
    panes(to, AT.lit + 0.2, { x, up: 4, wide, tall, seed: 1562 + i }, light)
    to.draw(AT.lit + 0.2, 'stone1', { wide: 0.9 }, ...times(Math.floor(tall / 6) - 1, k => line(x + 1, 9.4 + k * 6, x + wide - 1, 9.4 + k * 6)))
    x += wide + 1
  }
  to.add(AT.hill, 'isle2', ridge(1010, 1640, varyant))
  for (const [i, share] of [0.8, 0.5, 0.16].entries()) street(to, { from: 1040 - i * 6, to: 1610, up: x => varyant(x) * share, wide: [14, 22], tall: [12, 20], seed: 1700 + i * 60, gap: 2, isRose: false }, light)
  asansor(to, 1196, light)
  clockTower(to, light)
  blocks(to, { from: 1620, to: 3200, tall: x => 46 + 18 * Math.sin(x / 120) ** 2, seed: 1900, wide: [24, 42], stuffs: ['stone', 'stone', 'rose'] }, light)
  to.add(AT.front + 0.4, 'stone1', box(0, 0, 3200, 5))
  palmRow(to, [...times(15, i => 52 + i * 58), 912, 1024, ...times(18, i => 1068 + i * 62)])
}
// The palms of the front, seen from over the water.
function palmRow(to: Sheet, xs: readonly number[]): void {
  to.draw(AT.front + 0.5, 'wood', { wide: 1.8 }, ...xs.map(x => `M${x}-5v-19`))
  to.draw(AT.front + 0.6, 'pine0', { wide: 2.4 }, ...xs.map(x => `M${x}-24q-6-6-11 1M${x}-24q-3-9-8-8M${x}-24q3-9 8-8M${x}-24q6-6 11 1`))
}

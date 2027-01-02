import { SEA } from './backdrop-land'
import { poplar } from './backdrop-anatolia'
import { n1, rnd, times } from './shore-draw'
import type { InkName } from './shore-ink'
import { box, disc, line, oval, sheet, spire } from './shore-shapes'
import type { Sheet } from './shore-shapes'
import { AT, arch, mound, slab, trees } from './shore-town'
import type { Light } from './shore-town'
import { isWhite } from './sun'
import type { Sky } from './sun'

// The places with no skyline of their own, drawn by the land they lie in (backdrop-places.ts): a lake under mountains, a
// river in a plain, an oasis among dunes, a fjord. Each has one lamp that says Claude is at work. Px: x from the window's
// left, heights up from the water's line.

const WIDE = 3200

// --- Mountains. ---

type Peak = { x: number; tall: number; half: number; seed: number }
// A peak's line from its foot up and down again, broken as rock is; `share` of the way out from its top on each side.
function sides({ x, tall, half, seed }: Peak): { left: [number, number][]; right: [number, number][] } {
  const side = (way: 1 | -1, salt: number): [number, number][] =>
    times(8, i => {
      const t = (i + 1) / 8
      const jag = i === 7 ? 0 : (rnd(seed + i, salt) - 0.5) * 0.15

      return [x + way * half * (t + jag * 0.5), Math.max(0, tall * ((1 - t) ** 1.18 + jag * (1 - t)))]
    })

  return { left: side(-1, 90), right: side(1, 91) }
}
const along = (points: readonly (readonly [number, number])[]): string => points.map(([x, up]) => `L${n1(x)} ${n1(-up)}`).join('')
/** A range of peaks: each one's body, its flank away from the light, and snow on its top as far down as `snow` says. */
function range(to: Sheet, layer: number, peaks: readonly Peak[], inks: { lit: InkName; shade: InkName; snow?: number }): void {
  peaks.forEach((peak, i) => {
    const at = layer + i * 0.01
    const { left, right } = sides(peak)
    const top = `M${n1(peak.x)} ${n1(-peak.tall)}`
    to.add(at, inks.lit, `${top}${along(left)}H${n1(peak.x + peak.half)}${along([...right].reverse())}z`)
    // The ridge that parts light from shade comes down in steps.
    const spine = times(6, k => [peak.x + (k % 2 === 0 ? 0.13 : -0.05) * peak.half * (0.4 + k * 0.22), peak.tall * (1 - (k + 1) / 6.4)] as const)
    to.add(at + 0.003, inks.shade, `${top}${along(right)}L${n1(peak.x + peak.half * 0.24)} 0${along([...spine].reverse())}z`)
    if (inks.snow === undefined) return
    const low = peak.tall * (1 - inks.snow)
    const over = (points: readonly [number, number][]): [number, number][] => points.filter(([, up]) => up > low)
    const [west, east] = [over(left), over(right)]
    const teeth = times(7, k => {
      const from = west.at(-1)?.[0] ?? peak.x - 8
      const end = east.at(-1)?.[0] ?? peak.x + 8

      return [end + ((from - end) * (k + 0.5)) / 7, low + (k % 2 === 0 ? -0.07 : 0.1) * peak.tall * (0.7 + rnd(peak.seed + k, 92))] as const
    })
    to.add(at + 0.005, 'sail', `${top}${along(west)}${along([...teeth].reverse())}${along([...east].reverse())}z`)
    const mid = teeth[3]?.[1] ?? low
    to.add(at + 0.006, 'cloud', `${top}${along(east)}${along(teeth.slice(0, 3))}L${n1(peak.x + peak.half * 0.05)} ${n1(-mid)}L${n1(peak.x - peak.half * 0.02)} ${n1(-(peak.tall + mid) / 2)}z`)
  })
}
/** A fir: three skirts on a stem. */
export const fir = (x: number, up: number, tall: number): string => {
  const w = tall * 0.2

  return `M${n1(x)} ${n1(-up - tall)}l${n1(w * 0.62)} ${n1(tall * 0.38)}h${n1(-w * 0.26)}l${n1(w * 0.5)} ${n1(tall * 0.3)}h${n1(-w * 0.28)}l${n1(w * 0.52)} ${n1(tall * 0.32)}h${n1(-2.2 * w)}l${n1(w * 0.52)} ${n1(-tall * 0.32)}h${n1(-w * 0.28)}l${n1(w * 0.5)} ${n1(-tall * 0.3)}h${n1(-w * 0.26)}z`
}
const firs = (to: Sheet, { from, every, count, seed, high, tall }: { from: number; every: number; count: number; seed: number; high: (x: number) => number; tall: number }): void => {
  const all = times(count, i => ({ x: from + i * every + (rnd(i, seed) - 0.5) * every, t: tall * (0.65 + rnd(i, seed + 1) * 0.6) })).map(({ x, t }) => ({ x, t, up: Math.max(0, high(x)) }))
  to.add(AT.trees + 0.3, 'pine1', ...all.map(({ x, up, t }) => fir(x, up, t)))
  to.add(AT.trees + 0.4, 'pine0', ...all.filter((_, i) => i % 2 === 0).map(({ x, up, t }) => `M${n1(x)} ${n1(-up - t)}l${n1(-t * 0.19)} ${n1(t * 0.94)}h${n1(t * 0.12)}z`))
}
// A gabled house with its roof down to its shoulders, as they are built under snow.
function chalet(to: Sheet, { x, up, wide, seed }: { x: number; up: number; wide: number; seed: number }, { isLit }: Light): void {
  const tall = wide * 0.5
  to.add(AT.front, 'stone0', box(x, up, wide, tall * 0.55))
  to.add(AT.front, 'rose1', box(x, up + tall * 0.55, wide, tall * 0.5))
  to.add(AT.front + 0.1, 'rose0', spire(x + wide / 2, up + tall, wide, wide * 0.34))
  to.draw(AT.front + 0.2, 'roof', { wide: 3 }, `M${n1(x - 4)} ${n1(-up - tall + 2)}L${n1(x + wide / 2)} ${n1(-up - tall - wide * 0.36)}L${n1(x + wide + 4)} ${n1(-up - tall + 2)}`)
  to.add(AT.front + 0.2, isLit && rnd(seed, 93) > 0.25 ? 'lamp' : 'dome1', ...[0.2, 0.62].map(t => box(x + wide * t, up + tall * 0.6, wide * 0.17, tall * 0.3)), box(x + wide * 0.4, up, wide * 0.18, tall * 0.42))
}
/** Where the church by the mountain lake has its bell, and its lamp. */
export const CHAPEL = { x: 1020, up: 74 }
function church(to: Sheet, { x, up }: { x: number; up: number }, { isLit }: Light): void {
  slab(to, AT.front, 'stone', { x: x + 9, up, wide: 42, tall: 20, dark: 0 })
  to.add(AT.front + 0.1, 'roof', `M${x + 5} ${-up - 20}l8-15h34l8 15z`)
  slab(to, AT.front + 0.2, 'stone', { x: x - 9, up, wide: 18, tall: 44 })
  to.add(AT.front + 0.4, isLit ? 'lamp' : 'dome1', arch(x - 4, up + 29, 7, 11), ...[17, 28, 39].map(dx => arch(x + dx, up + 5, 5, 10)))
  to.add(AT.front + 0.3, 'dome1', `M${x - 11} ${-up - 44}h22l-7-9-4-31-4 31z`)
  to.add(AT.front + 0.4, 'dome0', `M${x - 11} ${-up - 44}h10l1-40-4 31z`)
}
/** A lake under mountains: two ranges, the near one in snow, firs down to the water and a village on the shore. */
export function mountains(to: Sheet, light: Light, sky: Sky): void {
  const isCold = sky.season === 'winter' || isWhite(sky)
  const snow = isCold ? 0.72 : sky.season === 'summer' ? 0.22 : 0.4
  range(to, AT.haze, times(9, i => ({ x: 60 + i * 392 + rnd(i, 94) * 120, tall: 130 + rnd(i, 95) * 60, half: 300, seed: i * 9 })), { lit: 'belly', shade: 'isle1', snow: snow * 0.8 })
  range(to, AT.hill, [[250, 168, 300], [660, 226, 340], [1180, 176, 320], [1560, 236, 360], [2080, 190, 340], [2520, 230, 360], [3000, 180, 330]].map(([x = 0, tall = 0, half = 0], i) => ({ x, tall, half, seed: 100 + i * 9 })), { lit: 'dome1', shade: 'bird', snow })
  const foot = (x: number): number => 22 + 15 * Math.sin(x / 190 + 1) + 8 * Math.sin(x / 71)
  to.add(AT.trees, 'isle2', `M0 0${times(81, i => `L${i * 40} ${n1(-foot(i * 40))}`).join('')}V0z`)
  firs(to, { from: 10, every: 22, count: 146, seed: 96, high: x => foot(x) - 6, tall: 36 })
  // The meadow the village stands on.
  const field = (x: number): number => mound(x, { from: 830, to: 1390, tall: 24, soft: 0.6 })
  to.add(AT.back, 'lit2', `M830 0${times(15, i => `L${830 + i * 40} ${n1(-field(830 + i * 40))}`).join('')}V0z`)
  church(to, { x: CHAPEL.x, up: 13 }, light)
  for (const [i, [x, up, wide]] of ([[884, 5, 30], [928, 9, 26], [968, 4, 28], [1086, 12, 30], [1128, 5, 34], [1176, 9, 28], [1222, 4, 32], [1270, 7, 26], [1316, 3, 30]] as const).entries()) chalet(to, { x, up, wide, seed: i }, light)
  // A landing with a boat shed.
  to.add(AT.front + 0.5, 'wood', box(1040, 2, 66, 2.4), ...[1044, 1062, 1080, 1100].map(x => box(x, 0, 1.8, 4)))
}

// --- The plain. ---

/** Where the plain's landing has its lamp. */
export const LANDING = { x: 1030, up: 62 }
/** A river in a plain: low hills in fields, rows of poplars, farms with their silos, and turbines on the rise. */
export function plain(to: Sheet, light: Light, sky: Sky): void {
  const roll = (k: number) => (x: number): number => [74, 58, 15][k]! * (0.72 + 0.28 * Math.sin(x / [330, 260, 210][k]! + k * 2.2)) + 3 * Math.sin(x / 90 + k)
  const line = (high: (x: number) => number): string => `M0 0${times(81, i => `L${i * 40} ${n1(-high(i * 40))}`).join('')}V0z`
  to.add(AT.haze, 'isle0', line(x => roll(0)(x) + 22))
  to.add(AT.haze + 0.1, 'isle1', line(roll(0)))
  // Fields on the middle rise, side by side and each its own colour.
  to.add(AT.hill, 'isle2', line(roll(1)))
  const field = (from: number, wide: number, high: (x: number) => number): string => `M${from} ${n1(-high(from) * 0.42)}L${from + wide * 0.16} ${n1(-high(from + wide * 0.16) + 1)}${times(4, i => `L${n1(from + wide * (0.16 + (i + 1) * 0.16))} ${n1(-high(from + wide * (0.16 + (i + 1) * 0.16)) + 1)}`).join('')}L${from + wide} ${n1(-high(from + wide) * 0.42)}z`
  const inks: readonly InkName[] = isWhite(sky) ? ['sand1', 'lit2'] : sky.season === 'summer' ? ['lamp', 'lit2', 'leaf0'] : sky.season === 'autumn' ? ['leaf0', 'sand2', 'roof'] : ['lit2', 'leaf1', 'leaf0']
  times(22, i => to.add(AT.hill + 0.1 + (i % 2) * 0.1, inks[i % inks.length] ?? 'lit2', field(i * 148 + rnd(i, 1400) * 40, 128 + rnd(i, 1401) * 40, roll(1))))
  // Turbines far off, white and still: what moves here moves in front.
  for (const [x, size] of [[560, 1], [660, 0.86], [742, 0.94], [1480, 1], [1590, 0.88], [1676, 0.96], [2360, 1], [2470, 0.9]] as const) {
    const up = roll(0)(x) - 4
    const hub = up + 92 * size
    to.add(AT.hill - 0.5, 'stone0', `M${n1(x - 2)} ${n1(-up)}l1.2 ${n1(-92 * size)}h1.6l1.2 ${n1(92 * size)}z`, disc(x, hub, 2.4))
    to.draw(AT.hill - 0.4, 'stone0', { wide: 2.2 }, ...[0.3, 0.3 + 2.0944, 0.3 + 4.1888].map(turn => `M${x} ${n1(-hub)}L${n1(x + Math.sin(turn + x) * 40 * size)} ${n1(-hub - Math.cos(turn + x) * 40 * size)}`))
  }
  to.add(AT.trees - 0.1, 'isle2', line(x => roll(2)(x) * 0.7))
  trees(to, { from: 10, every: 31, count: 104, seed: 1410, high: x => roll(2)(x) * 0.55, size: 9 })
  const rows = [[120, 9], [430, 8], [880, 7], [1230, 11], [1720, 9], [2140, 10], [2620, 9]] as const
  to.add(AT.back, 'pine1', ...rows.flatMap(([x, count], k) => times(count, i => poplar(x + i * 13, 40 + rnd(i, 1420 + k) * 22, 5))))
  to.add(AT.back + 0.1, 'pine0', ...rows.flatMap(([x, count], k) => times(count, i => poplar(x + i * 13 - 1.8, 35 + rnd(i, 1420 + k) * 20, 2.6))))
  for (const [x, seed] of [[330, 1], [704, 2], [1096, 3], [1500, 4], [1950, 5], [2460, 6]] as const) farm(to, x, seed, light)
  // The landing: a stage of planks, and a post with its lamp.
  to.add(AT.front + 0.5, 'wood', box(972, 3, 74, 3), ...[976, 994, 1012, 1040].map(x => box(x, 0, 2, 5)), box(1028, 4, 4, 56))
  to.add(AT.front + 0.6, 'roof', spire(1030, 68, 13, 7))
  to.add(AT.front + 0.6, light.isLit ? 'lamp' : 'sky3', box(1025.5, 59, 9, 9))
}
function farm(to: Sheet, x: number, seed: number, { isLit }: Light): void {
  const up = 5
  // The barn with its broken roof, the house, a silo or two.
  to.add(AT.front, 'rose0', `M${x} ${-up}v-20l8-11 15-6 15 6 8 11v20z`)
  to.add(AT.front + 0.1, 'rose1', `M${x + 30} ${-up}v-35l8 4 8 11v20z`)
  to.draw(AT.front + 0.2, 'dome1', { wide: 2.4 }, `M${x - 2} ${-up - 19}l9-13 16-6.4 16 6.4 9 13`)
  to.add(AT.front + 0.2, 'stone0', box(x + 15, up, 14, 15))
  for (const k of times(1 + (seed % 2), i => i)) {
    slab(to, AT.front, 'dome', { x: x + 54 + k * 15, up, wide: 12, tall: 34 - k * 7 })
    to.add(AT.front + 0.2, 'dome0', `M${x + 54 + k * 15} ${-up - 34 + k * 7}a6 5 0 0 1 12 0z`)
  }
  slab(to, AT.front, 'stone', { x: x - 48, up, wide: 32, tall: 14 })
  to.add(AT.front + 0.1, 'roof', `M${x - 52} ${-up - 14}l7-11h26l7 11z`)
  to.add(AT.front + 0.2, isLit ? 'lamp' : 'dome1', ...[-43, -34, -25].map(dx => box(x + dx, up + 5, 4, 5)))
}

// --- The desert. ---

/** The watchtower of the oasis town, with its lamp. */
export const WATCH = { x: 1086, up: 98 }
/** An oasis: dunes behind dunes, a caravan on a crest, a town of clay with its palms at the water. */
export function desert(to: Sheet, light: Light): void {
  // Each dune: a long back to the wind, a steep face in shade beyond its crest.
  const dune = (layer: number, { x, half, tall }: { x: number; half: number; tall: number }, inks: readonly [InkName, InkName]): void => {
    to.add(layer, inks[0], `M${x - half} 0Q${n1(x - half * 0.42)} ${n1(-tall * 0.28)} ${x} ${n1(-tall)}Q${n1(x + half * 0.4)} ${n1(-tall * 0.42)} ${n1(x + half)} 0z`)
    to.add(layer + 0.02, inks[1], `M${x} ${n1(-tall)}Q${n1(x + half * 0.4)} ${n1(-tall * 0.42)} ${n1(x + half)} 0H${n1(x + half * 0.16)}q${n1(-half * 0.02)} ${n1(-tall * 0.34)} ${n1(-half * 0.14)} ${n1(-tall * 0.52)}t${n1(-half * 0.02)} ${n1(-tall * 0.48)}z`)
  }
  times(8, i => dune(AT.hill + i * 0.05, { x: 120 + i * 430, half: 330, tall: 70 + rnd(i, 1500) * 26 }, ['sand1', 'sand2']))
  times(8, i => dune(AT.trees + i * 0.05, { x: -40 + i * 440 + rnd(i, 1502) * 60, half: 310, tall: 46 + rnd(i, 1501) * 22 }, ['sand0', 'wood']))
  dune(AT.trees + 0.42, TREK, ['sand0', 'wood'])
  caravan(to)
  town(to, light)
  // Date palms about the town and along the shore.
  const palms = [770, 806, 838, 1214, 1250, 1284, 1330, 240, 276, 520, 1560, 1600, 1920, 2200, 2240, 2700].map((x, i) => ({ x, tall: 42 + rnd(i, 1510) * 24, lean: (rnd(i, 1511) - 0.5) * 16 }))
  to.draw(AT.front + 0.5, 'wood', { wide: 2.8 }, ...palms.map(({ x, tall, lean }) => `M${x}-2q${n1(lean * 0.2)} ${n1(-tall * 0.6)} ${n1(lean)} ${n1(-tall)}`))
  const crown = ({ x, tall, lean }: { x: number; tall: number; lean: number }, k: number): string => `M${n1(x + lean)} ${n1(-tall - 2)}${[[-17, 7], [-15, -3], [-8, -11], [8, -11], [15, -3], [17, 7]].filter((_, i) => (i < 3 ? 0 : 1) === k).map(([dx = 0, dy = 0]) => `q${n1(dx * 0.6)} ${n1(dy - 7)} ${dx} ${dy}m${-dx} ${-dy}`).join('')}`
  to.draw(AT.front + 0.6, 'pine0', { wide: 3 }, ...palms.map(palm => crown(palm, 0)))
  to.draw(AT.front + 0.6, 'pine1', { wide: 3 }, ...palms.map(palm => crown(palm, 1)))
  to.add(AT.front + 0.4, 'pine0', ...times(60, i => `M${n1(i * 52 + rnd(i, 1520) * 30)} 0l-3-9 4 5 1-9 2 8 4-6-2 11z`))
  to.add(AT.front + 0.3, 'sand1', `M0 0V-5q400-5 800-1t800-2 800 2 800-1V0z`)
}
// Four camels one behind another up the long back of a dune, and the one who leads them.
const TREK = { x: 742, half: 330, tall: 96 }
function caravan(to: Sheet): void {
  const at = (t: number): readonly [number, number] => {
    const { x, half, tall } = TREK
    const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t]

    return [a * (x - half) + b * (x - half * 0.42) + c * x, b * tall * 0.28 + c * tall]
  }
  const camel = ([x, up]: readonly [number, number]): string => `M${n1(x)} ${n1(-up + 1)}v-9l-2-3q1-4 5-4 2-5 5-4 3 0 4 4h3q3 0 4-4l1-5 5-1 1 2-3 1q0 8-5 11l-1 2v10h-1.6v-9h-8v9h-1.6v-9l-2 9z`
  const [x, up] = at(0.92)
  to.add(AT.trees + 0.45, 'wood', ...[0.44, 0.56, 0.68, 0.8].map(t => camel(at(t))), `M${n1(x)} ${n1(-up + 1)}v-9q-1-4 2-4t2 4v9z`, disc(x + 2, up + 13, 2))
}
function town(to: Sheet, { isLit }: Light): void {
  const glass = isLit ? 'lamp' : 'rose1'
  const clay = (x: number, up: number, wide: number, tall: number, layer: number = AT.front): void => {
    slab(to, layer, 'rose', { x, up, wide, tall, dark: 0.28 })
    to.add(layer + 0.2, glass, ...times(Math.max(1, Math.floor(wide / 15)), i => arch(x + 5 + i * 14, up + tall * 0.42, 4, 8)))
    to.add(layer + 0.2, 'wood', ...times(Math.floor(wide / 8), i => box(x + 3 + i * 8, up + tall - 5, 1.6, 1.6)))
  }
  for (const [x, wide, tall] of [[866, 44, 38], [930, 52, 50], [1000, 46, 44], [1116, 50, 40], [1174, 34, 34]] as const) clay(x, 3, wide, tall, AT.body)
  for (const [x, wide, tall] of [[846, 40, 22], [892, 46, 26], [944, 38, 20], [988, 56, 28], [1052, 30, 20], [1104, 44, 24], [1154, 50, 20]] as const) clay(x, 3, wide, tall)
  to.add(AT.body + 0.3, 'stone0', `M944-53a14 15 0 0 1 28 0z`)
  to.add(AT.body + 0.4, 'stone1', `M960-67q12 3 12 14h-9q1-8-3-14z`)
  slab(to, AT.front + 0.1, 'rose', { x: WATCH.x - 9, up: 3, wide: 18, tall: 84, dark: 0.34 })
  to.add(AT.front + 0.3, glass, ...[24, 46, 66].map(up => arch(WATCH.x - 3, up, 4, 9)))
  slab(to, AT.front + 0.2, 'rose', { x: WATCH.x - 12, up: 87, wide: 24, tall: 4 })
  to.add(AT.front + 0.3, 'rose0', ...[-12, -5, 2, 9].map(dx => box(WATCH.x + dx, 91, 3.4, 5)))
}

// --- The fjord. ---

const SKERRY = { x: 1030, down: 38 }
/** Where the lighthouse on the skerry carries its lamp. */
export const SKERRY_LAMP = { x: SKERRY.x, up: -SKERRY.down + 92 }
/** A fjord: walls of rock that step back into the haze, a fall down one of them, red cabins on their stilts. */
export function fjord(to: Sheet, light: Light, sky: Sky): void {
  const snow = sky.season === 'winter' || isWhite(sky) ? 0.78 : sky.season === 'summer' ? 0.24 : 0.46
  range(to, AT.haze, [[640, 150, 260], [960, 128, 240], [1180, 160, 260]].map(([x = 0, tall = 0, half = 0], i) => ({ x, tall, half, seed: 200 + i * 9 })), { lit: 'belly', shade: 'isle1', snow: snow * 0.8 })
  range(to, AT.hill, [[420, 216, 330], [1420, 228, 330], [2200, 200, 360], [2760, 230, 360]].map(([x = 0, tall = 0, half = 0], i) => ({ x, tall, half, seed: 240 + i * 9 })), { lit: 'dome1', shade: 'bird', snow })
  range(to, AT.hill + 0.2, [[110, 262, 300], [1700, 274, 330], [3060, 240, 320]].map(([x = 0, tall = 0, half = 0], i) => ({ x, tall, half, seed: 280 + i * 9 })), { lit: 'lit2', shade: 'isle2', snow: snow * 0.72 })
  to.draw(AT.hill + 0.3, 'foam', { wide: 3, alpha: 0.8 }, 'M1606-122q-5 30 2 52t-1 66')
  to.draw(AT.hill + 0.3, 'foam', { wide: 1.4, alpha: 0.7 }, 'M1612-116q-3 30 3 50t2 62', 'M1594-3h26')
  firs(to, { from: 6, every: 19, count: 24, seed: 1600, high: x => mound(x, { from: -240, to: 470, tall: 26 }), tall: 30 })
  firs(to, { from: 1330, every: 19, count: 98, seed: 1604, high: x => 7 + 7 * Math.sin(x / 120), tall: 30 })
  to.add(AT.back, 'isle2', `M300 0q40-16 120-15t160 6 140 9z`, `M1290 0q50-13 130-12h1780V0z`)
  for (const [i, [x, wide]] of ([[332, 26], [370, 30], [412, 24], [450, 32], [494, 26], [534, 28], [1326, 28], [1366, 24], [1404, 32], [1450, 26], [1492, 30], [1538, 24], [1960, 30], [2010, 26], [2056, 30]] as const).entries()) cabin(to, x, wide, i, light)
}
function cabin(to: Sheet, x: number, wide: number, seed: number, { isLit }: Light): void {
  const up = 7
  const tall = 12 + rnd(seed, 1610) * 4
  const wallInk = seed % 4 === 2 ? 'lamp' : 'roof'
  to.add(AT.front, 'wood', ...[1, wide / 2, wide - 2.6].map(dx => box(x + dx, 0, 1.6, up)), box(x - 3, up - 1.6, wide + 6, 1.8))
  to.add(AT.front, wallInk === 'lamp' ? 'stone0' : 'roof', box(x, up, wide, tall))
  to.add(AT.front + 0.1, wallInk === 'lamp' ? 'stone1' : 'rose1', box(x + wide * 0.72, up, wide * 0.28, tall))
  to.add(AT.front + 0.1, 'dome1', `M${n1(x - 3)} ${n1(-up - tall)}l6-10h${n1(wide - 6)}l6 10z`)
  to.add(AT.front + 0.2, isLit && rnd(seed, 1611) > 0.2 ? 'lamp' : 'sail', ...times(Math.floor(wide / 9), i => box(x + 4 + i * 8, up + 4, 4, 5)))
}
/** The lighthouse on its skerry, near in the fjord's mouth. */
export function skerry(sky: Sky, isLit: boolean): string {
  const to = sheet()
  to.add(0, 'sea2', oval(0, -5, 78, 6))
  to.add(1, 'belly', 'M-66 4q8-10 20-10 10-8 24-7 12-5 28-2 16-1 24 6 18 1 30 13z')
  if (isWhite(sky)) to.add(1.1, 'sand1', 'M-46-6q10-7 24-7 12-5 28-2 16-1 24 6-40-5-76 3z')
  to.add(2, 'roof', box(20, 10, 30, 12))
  to.add(2.1, 'dome1', `M17-22l6-8h24l6 8z`)
  to.add(2.2, isLit ? 'lamp' : 'sail', box(25, 13, 4, 5), box(36, 13, 4, 5))
  to.add(3, 'house', 'M-11-13l3.4-66h15.2l3.4 66z')
  to.add(3.1, 'roof', 'M-10.2-29l.8-15h18.8l.8 15z', 'M-8.6-60l.7-14h15.8l.7 14z')
  to.add(3.2, 'rose1', 'M4-13v-66h3.6l3.4 66z')
  to.add(3.3, 'stone1', box(-11, 79, 22, 2.6))
  to.add(3.3, 'lamp', box(-5.5, 82, 11, 11))
  to.add(3.4, 'roof', spire(0, 93, 15, 9))
  to.draw(3.4, 'iron', { wide: 0.9 }, line(-10, 86, 10, 86))

  return `<g transform="translate(${SKERRY.x},${-SEA + SKERRY.down})">${to.svg()}<path class="s-foam" fill="none" stroke-width="1.6" stroke-linecap="round" opacity=".7" d="M-76 2h24m12 3h36m14-2h30m10-2h22"/></g>`
}

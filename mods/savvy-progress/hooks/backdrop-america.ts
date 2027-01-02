import { SEA } from './backdrop-land'
import { bank } from './backdrop-europe'
import { n1, times } from './shore-draw'
import { box, disc, dome, line, oval, sheet, spire } from './shore-shapes'
import type { Sheet } from './shore-shapes'
import { AT, arch, block, blocks, farTown, hungDeck, mound, panes, ridge, slab, street, trees } from './shore-town'
import type { Light } from './shore-town'
import { isWhite } from './sun'
import type { Sky } from './sun'

// New York over its harbour and San Francisco over its bay (backdrop-places.ts), each with its island in the water. Px: x
// from the window's left, heights up from the water's line.

// --- New York. ---

function empireState(to: Sheet, x: number, light: Light): void {
  for (const [half, up, tall] of [[30, 0, 42], [22, 42, 62], [16, 104, 42], [11, 146, 9], [7, 155, 8]] as const) {
    slab(to, AT.body, 'stone', { x: x - half, up, wide: 2 * half, tall })
    if (tall > 20) panes(to, AT.body + 0.2, { x: x - half, up, wide: 2 * half, tall, seed: 800 + up }, light)
  }
  to.add(AT.body + 0.2, 'dome1', `M${x - 4}-163l1.4-13h5.2l1.4 13z`, box(x - 0.7, 176, 1.4, 22))
  if (light.isLit) to.add(AT.lamps, 'lamp', box(x - 11, 146, 22, 3), box(x - 7, 155, 14, 2.4))
}
function chrysler(to: Sheet, x: number, light: Light): void {
  slab(to, AT.body, 'stone', { x: x - 18, up: 0, wide: 36, tall: 74 })
  slab(to, AT.body, 'stone', { x: x - 12, up: 74, wide: 24, tall: 46 })
  panes(to, AT.body + 0.2, { x: x - 18, up: 0, wide: 36, tall: 74, seed: 820 }, light)
  panes(to, AT.body + 0.2, { x: x - 12, up: 74, wide: 24, tall: 44, seed: 826 }, light)
  // Its crown: arches one inside another, up to the needle.
  to.add(AT.body + 0.3, 'dome0', dome(x, 120, 12, 17), dome(x, 129, 8.5, 16), dome(x, 138, 5.4, 16))
  to.add(AT.body + 0.4, 'dome1', `M${x + 3}-120h9a12 17 0 0 0-9-16z`, spire(x, 150, 5, 32))
  to.draw(AT.body + 0.5, light.isLit ? 'lamp' : 'dome1', { wide: 1.2 }, `M${x - 8}-122a8 11 0 0 1 16 0`, `M${x - 5.6}-132a5.6 9 0 0 1 11 0`, `M${x - 3.4}-141a3.4 7 0 0 1 6.8 0`)
}
function oneWorldTrade(to: Sheet, x: number, light: Light): void {
  to.add(AT.body, 'dome0', `M${x - 21} 0v-20l9-158h24l9 158v20z`)
  to.add(AT.body + 0.1, 'dome1', `M${x - 21} 0v-20l21 20zM${x + 21} 0v-20l-9-158-17 178z`)
  to.draw(AT.body + 0.2, light.isLit ? 'lamp' : 'stone1', { wide: 1.4, dash: '2.4 4.6', alpha: 0.8 }, ...[-14, -8, -2, 4, 10].map(dx => `M${x + dx}-22V${-168 + Math.abs(dx)}`))
  to.add(AT.body + 0.2, 'stone0', box(x - 10, 178, 20, 3), box(x - 0.9, 181, 1.8, 34))
}
function brooklynBridge(to: Sheet, light: Light): void {
  const at = { from: 1260, near: 1356, far: 1640, to: 1760, deck: 46, tall: 116 }
  hungDeck(to, { ...at, ink: 'rose1', cable: 'stone0', every: 11 }, light)
  for (const x of [at.near, at.far]) {
    slab(to, AT.back + 0.2, 'rose', { x: x - 20, up: 0, wide: 40, tall: 112, dark: 0.3 })
    to.add(AT.back + 0.5, 'rose1', box(x - 23, 110, 46, 5), box(x - 22, 42, 44, 4))
    // Its two pointed arches, the air showing through.
    to.add(AT.back + 0.5, 'sky3', ...[-13, 3].map(dx => `M${x + dx}-48v-34q0-10 5-15 5 5 5 15v34z`))
  }
}
/** New York over its harbour: the towers of Lower Manhattan, the Empire State, the Chrysler, Brooklyn Bridge. */
export function newYork(to: Sheet, light: Light): void {
  farTown(to, { from: 0, to: 3200, tall: x => 34 + mound(x, { from: 260, to: 1290, tall: 70 }), seed: 830 })
  blocks(to, { from: 24, to: 360, tall: x => 34 + x / 9, seed: 840, wide: [18, 34] }, light)
  blocks(to, { from: 352, to: 1236, tall: x => 74 + 44 * Math.sin((x - 340) / 120) ** 2 - mound(x, { from: 980, to: 1110, tall: 62 }), seed: 860, layer: AT.back - 0.5, wide: [18, 32] }, light)
  oneWorldTrade(to, 612, light)
  for (const [x, wide, tall, stuff] of [[404, 30, 96, 'stone'], [452, 26, 118, 'rose'], [520, 34, 132, 'stone'], [560, 24, 104, 'dome'], [646, 30, 126, 'rose'], [686, 26, 92, 'stone'], [742, 34, 88, 'rose'], [800, 28, 104, 'dome'], [1194, 30, 88, 'stone']] as const)
    block(to, { x, up: 0, wide, tall, stuff, seed: x }, light)
  // Two that are known by their tops: a pyramid of green copper, a needle of concrete.
  slab(to, AT.body, 'stone', { x: 486, up: 0, wide: 22, tall: 140 })
  panes(to, AT.body + 0.2, { x: 486, up: 0, wide: 22, tall: 140, seed: 870 }, light)
  to.add(AT.body + 0.2, 'pine0', spire(497, 140, 22, 30))
  slab(to, AT.body, 'stone', { x: 884, up: 0, wide: 13, tall: 184 })
  panes(to, AT.body + 0.2, { x: 884, up: 0, wide: 13, tall: 184, seed: 880, every: 4 }, light)
  empireState(to, 956, light)
  chrysler(to, 1146, light)
  brooklynBridge(to, light)
  blocks(to, { from: 1744, to: 3200, tall: x => 52 + 22 * Math.sin(x / 160) ** 2, seed: 890, wide: [22, 44], stuffs: ['rose', 'stone', 'rose'] }, light)
  bank(to, { from: 0, to: 1264, seed: 896 })
  bank(to, { from: 1750, to: 3200, seed: 898 })
}

const LIBERTY = { x: 1040, down: 42 }
/** Where the Statue of Liberty holds her torch. */
export const TORCH = { x: LIBERTY.x + 19, up: -LIBERTY.down + 139 }
/** The Statue of Liberty on her island, near in the water. */
export function liberty(sky: Sky, isLit: boolean): string {
  const to = sheet()
  const ground = isWhite(sky) ? 'sand1' : 'pine0'
  to.add(0, 'sea2', oval(0, -5, 96, 6))
  to.add(1, 'belly', 'M-84 4q10-10 24-10h118q16 0 26 10z')
  to.add(2, ground, 'M-70-6q10-8 30-8h80q20 0 30 8z')
  to.rounds(3, 'pine1', ...[-58, -47, 46, 57].map(x => ({ x, up: 14, r: 7 })))
  // The star fort, the pedestal, and she herself in green copper.
  to.add(3, 'stone1', 'M-40-12l5-9h70l5 9z')
  to.add(4, 'stone0', 'M-35-21h40l-2-4h-34z', 'M-17-25l4-35h26l4 35z', box(-15, 60, 30, 4))
  to.add(5, 'stone1', 'M5-25l-1-35h9l4 35z', box(5, 60, 10, 4))
  to.add(5, isLit ? 'lamp' : 'dome1', ...[-7, -1.5, 4].map(x => arch(x, 42, 3, 9)))
  to.add(6, 'pine0', 'M-11-64q-1-24 4-40l3-9h9l4 11q4 18 3 38z', 'M6-106l9-22 4 1-6 26z', disc(0.6, 117, 5), box(-1.6, 108, 4.6, 6))
  to.add(7, 'pine1', 'M3-64q2-24 1-42l5-1q4 20 3 43z', 'M-10-80l-5-12 8-4 4 9z', ...[-5, -3, -0.5, 2, 4.4, 6.6].map((x, i) => `M${n1(x)}-121l${n1((i - 2.5) * 1.5)}-7 1.8 6z`))
  to.add(7, 'lamp', 'M14-128h7l-1.4 5h-4.4z', 'M17.5-139q5 6 1.6 11h-4q-2.6-6 2.4-11z')

  return `<g transform="translate(${LIBERTY.x},${-SEA + LIBERTY.down})">${to.svg()}<path class="s-foam" fill="none" stroke-width="1.6" stroke-linecap="round" opacity=".7" d="M-94 2h28m14 3h44m12-2h36m10-2h22"/></g>`
}

// --- San Francisco. ---

const GATE = { from: 1086, near: 1200, far: 1478, to: 1600, deck: 46, tall: 164 }
function goldenGate(to: Sheet, light: Light): void {
  const { near, far, tall } = GATE
  hungDeck(to, { ...GATE, ink: 'roof', cable: 'roof', every: 12 }, light)
  for (const x of [near, far]) {
    to.add(AT.back + 0.1, 'stone1', box(x - 15, 0, 30, 8))
    // Two legs that step in as they rise, and four ties between them.
    for (const [up, high, wide] of [[6, 58, 7], [64, 42, 6], [106, 32, 5], [138, 26, 4]] as const) to.add(AT.back + 0.2, 'roof', box(x - 11, up, wide, high), box(x + 11 - wide, up, wide, high))
    to.add(AT.back + 0.3, 'rose1', ...[6, 64, 106, 138].map((up, i) => box(x + 11 - 2.4, up, 2.4, [58, 42, 32, 26][i] ?? 26)))
    to.add(AT.back + 0.2, 'roof', ...[30, 62, 84, 104, 122, 138, tall - 6].map(up => box(x - 9, up, 18, 3.6)))
  }
}
const slope = (x: number): number =>
  Math.max(6, mound(x, { from: 250, to: 680, tall: 58 }) + mound(x, { from: 540, to: 1120, tall: 30 }) * 0.9)
/** San Francisco over the bay: Coit Tower on its hill, the painted houses, the Pyramid, the Golden Gate to the headlands. */
export function sanFrancisco(to: Sheet, light: Light): void {
  const { isLit } = light
  // The headlands over the strait, and Mount Tamalpais behind them.
  const marin = (x: number): number => mound(x, { from: 1500, to: 2500, tall: 96 }) + mound(x, { from: 2200, to: 3300, tall: 70 }) + 6 * Math.sin(x / 41)
  to.add(AT.haze, 'isle0', `M980 0${times(26, i => `L${980 + i * 40} ${n1(-mound(980 + i * 40, { from: 960, to: 1980, tall: 62 }) - 5 * Math.sin(i * 1.9))}`).join('')}V0z`)
  to.add(AT.hill, 'isle2', ridge(1510, 3200, x => Math.max(0, marin(x))))
  to.add(AT.hill + 0.1, 'lit2', `M1560 0${times(13, i => `L${1560 + i * 30} ${n1(-Math.max(0, marin(1560 + i * 30) - 4))}`).join('')}q-40 30-90 40t-70 40z`)
  trees(to, { from: 1600, every: 24, count: 64, seed: 905, high: x => Math.max(0, marin(x)) * 0.4, size: 9 })
  to.add(AT.hill, 'isle2', ridge(20, 1100, x => (x < 60 || x > 1070 ? 2 : slope(x))))
  // Downtown behind its hills.
  blocks(to, { from: 560, to: 1000, tall: x => 72 + mound(x, { from: 540, to: 980, tall: 56 }), seed: 910, layer: AT.back - 0.5, wide: [18, 30] }, light)
  to.add(AT.body - 0.4, 'dome0', 'M740 0v-150q0-28 17-32 17 4 17 32v150z')
  to.add(AT.body - 0.3, 'dome1', 'M757-182q17 4 17 32v150h-13z')
  panes(to, AT.body - 0.2, { x: 740, up: 0, wide: 34, tall: 156, seed: 912 }, light)
  to.add(AT.body - 0.4, 'stone0', 'M640 0l21-190 2-6 2 6 21 190z')
  to.add(AT.body - 0.3, 'stone1', 'M663-196l2 6 21 190h-19z', 'M649-118l-5 8v32l2 1z', 'M677-118l5 8v32l-2 1z')
  if (!light.isSmall) to.draw(AT.body - 0.2, isLit ? 'lamp' : 'dome1', { wide: 1.8, dash: '2.4 2.6' }, ...times(15, i => `M${n1(663 - 17 + i * 0.95)} ${-18 - i * 9}H${n1(663 + 17 - i * 0.95)}`))
  // The painted houses climb the hills in rows, each row before the one above.
  for (const [i, share] of [0.84, 0.56, 0.24].entries()) street(to, { from: 64 + i * 8, to: 1066, up: x => slope(x) * share - 2, wide: [13, 18], tall: [16, 24], seed: 920 + i * 90, gap: 0.6 }, light)
  const coit = 470
  const top = slope(coit) - 2
  trees(to, { from: coit - 66, every: 11, count: 13, seed: 916, high: x => slope(x) - 3 })
  slab(to, AT.body, 'stone', { x: coit - 9, up: top, wide: 18, tall: 56 })
  to.add(AT.body + 0.2, isLit ? 'lamp' : 'stone1', ...times(4, i => arch(coit - 7.4 + i * 4, top + 44, 2.4, 9)))
  to.add(AT.body + 0.1, 'stone0', box(coit - 10, top + 56, 20, 3))
  // The Ferry Building with its clock, at the water.
  slab(to, AT.front, 'stone', { x: 846, up: 4, wide: 150, tall: 17, dark: 0.1 })
  to.add(AT.front + 0.2, isLit ? 'lamp' : 'dome1', ...times(17, i => arch(851 + i * 8.4, 6, 4.6, 10)))
  slab(to, AT.front + 0.2, 'stone', { x: 914, up: 21, wide: 14, tall: 44 })
  to.add(AT.front + 0.4, 'lamp', disc(920, 52, 4.2))
  to.add(AT.front + 0.2, 'stone1', box(916, 65, 10, 9), box(918, 74, 6, 7), spire(921, 81, 5, 9))
  to.add(AT.front, 'stone1', box(30, 0, 1070, 4.5))
  goldenGate(to, light)
}
const ALCATRAZ = { x: 1120, down: 40 }
/** Where Alcatraz' lighthouse carries its lamp. */
export const ROCK_LAMP = { x: ALCATRAZ.x + 46, up: -ALCATRAZ.down + 92 }
/** Alcatraz: a rock in the bay with the long cell house, the water tower and the lighthouse. */
export function alcatraz(sky: Sky, isLit: boolean): string {
  const to = sheet()
  const glass = isLit ? 'lamp' : 'dome1'
  to.add(0, 'sea2', oval(0, -5, 118, 7))
  to.add(1, 'belly', 'M-112 4l9-14 14-4 9-9 22-3h96l20 8 14 4 20 2 12 16z')
  to.add(1.1, isWhite(sky) ? 'sand1' : 'pine0', 'M-90-16l12-10 20-2h96l18 8 12 4q-60-7-158 0z')
  to.add(2, 'house', box(-62, 26, 92, 22), box(-50, 48, 66, 6))
  to.add(3, 'stone1', box(-62, 26, 92, 3), box(20, 26, 10, 22))
  to.add(3, glass, ...times(13, i => box(-58 + i * 6, 34, 2.6, 8)))
  to.add(3, 'rose1', box(54, 18, 26, 12), box(-92, 14, 16, 12))
  to.draw(3, 'iron', { wide: 1.3 }, line(-82, 14, -79, 46), line(-68, 14, -71, 46), line(-82, 26, -69, 38), line(-68, 26, -81, 38))
  to.add(4, 'house', box(-83, 46, 16, 10), spire(-75, 56, 18, 6))
  to.add(4, 'house', `M40-24l2.4-54h8l2.4 54z`)
  to.add(5, 'stone1', 'M47-24v-54h3.4l2.4 54z', box(39, 78, 14, 2.6))
  to.add(5, 'lamp', box(42.4, 80.6, 7, 8))
  to.add(6, 'roof', spire(46, 88, 11, 7))

  return `<g transform="translate(${ALCATRAZ.x},${-SEA + ALCATRAZ.down})">${to.svg()}<path class="s-foam" fill="none" stroke-width="1.6" stroke-linecap="round" opacity=".7" d="M-116 2h30m12 3h52m16-2h40m14-2h46"/></g>`
}

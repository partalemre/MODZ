import { n1, times } from './shore-draw'
import { box, disc, dome, line, oval, spire } from './shore-shapes'
import type { Sheet } from './shore-shapes'
import { AT, arch, arched, block, blocks, cupola, farTown, mound, ridge, slab, street, trees } from './shore-town'
import type { Light, Stuff } from './shore-town'

// London, Paris and Berlin over their rivers (backdrop-places.ts). Each is the city as it is known, not as it lies: its
// landmarks along one bank, in the middle of the window where both computers show them. Px: x from the window's left,
// heights up from the water's line.

// The bank itself: a wall along the water, with trees over it. `gaps`: where a landmark stands at the water's edge.
export function bank(to: Sheet, { from, to: end, seed, size = 5.5, gaps = [] }: { from: number; to: number; seed: number; size?: number; gaps?: readonly (readonly [number, number])[] }): void {
  to.add(AT.front + 0.4, 'stone1', box(from, 0, end - from, 6))
  const starts = [from, ...gaps.map(gap => gap[1])]
  const ends = [...gaps.map(gap => gap[0]), end]
  starts.forEach((start, i) => {
    const wide = (ends[i] ?? end) - start
    if (wide < 20) return
    trees(to, { from: start + 9, every: 17, count: Math.floor(wide / 17), seed: seed + i, size, layer: AT.front + 0.2, high: () => 8 })
  })
}
// A row of pointed windows, or plain ones, from `x` on.
const row = (x: number, up: number, count: number, apart: number, wide: number, tall: number): string[] => times(count, i => arch(x + i * apart, up, wide, tall))
const glassOf = (light: Light): 'lamp' | 'dome1' => (light.isLit ? 'lamp' : 'dome1')

// --- London. ---

// The Palace of Westminster with the Elizabeth Tower at its near end.
function westminster(to: Sheet, x: number, light: Light): void {
  const glass = glassOf(light)
  slab(to, AT.body, 'rose', { x, up: 6, wide: 236, tall: 34, dark: 0.1 })
  to.add(AT.lit, glass, ...row(x + 6, 11, 29, 8, 3.4, 11), ...row(x + 6, 26, 29, 8, 3.4, 9))
  to.add(AT.shade, 'rose1', ...times(15, i => box(x + 1 + i * 16, 6, 2, 39)), ...times(15, i => spire(x + 2 + i * 16, 45, 4, 8)))
  to.add(AT.body - 0.1, 'dome1', `M${x + 6}-40l10-13h204l10 13z`)
  // The Victoria Tower at the far end, the lantern in the middle.
  slab(to, AT.lit, 'rose', { x: x - 10, up: 6, wide: 30, tall: 84 })
  to.add(AT.lit + 0.2, glass, ...row(x - 5, 22, 3, 8, 4, 22), ...row(x - 5, 56, 3, 8, 4, 22))
  to.add(AT.lit + 0.2, 'rose0', ...[-10, 16].flatMap(dx => [box(x + dx, 90, 4, 9), spire(x + dx + 2, 99, 5, 9)]))
  to.add(AT.lit, 'iron', box(x + 4.6, 90, 0.9, 24))
  to.add(AT.lit, 'rose0', box(x + 102, 52, 22, 20))
  to.add(AT.lit + 0.1, 'rose1', box(x + 115, 52, 9, 20))
  to.add(AT.lit + 0.1, 'dome1', spire(x + 113, 72, 22, 34))
  // The Elizabeth Tower: its shaft, its clock on two sides, the belfry and its spire.
  const at = x + 246
  slab(to, AT.front, 'rose', { x: at, up: 4, wide: 22, tall: 88 })
  to.add(AT.front + 0.2, 'rose1', ...[4, 8.4, 12.8].map(dx => box(at + dx, 14, 1, 72)))
  slab(to, AT.front + 0.3, 'stone', { x: at - 2, up: 92, wide: 26, tall: 24 })
  to.add(AT.front + 0.5, 'lamp', disc(at + 8.6, 104, 8))
  to.draw(AT.front + 0.6, 'iron', { wide: 1.3 }, `M${at + 8.6}-104v-5.5M${at + 8.6}-104l3.6 2`)
  to.add(AT.front + 0.3, 'rose0', box(at, 116, 22, 9))
  to.add(AT.front + 0.5, glass, ...row(at + 2, 117, 4, 5, 2.6, 7))
  to.add(AT.front + 0.4, 'dome1', `M${at - 2}-125h26l-7 15h-12z`, box(at + 5, 139, 12, 6), spire(at + 11, 145, 13, 27))
  to.add(AT.front + 0.5, 'dome0', `M${at - 2}-125h13l-1 15h-5z`)
}
// The Eye: its rim and its spokes, its cabins, and the legs that lean out of it.
function eye(to: Sheet, x: number, { isLit }: Light): void {
  const [up, r] = [66, 58]
  const around = (i: number, count: number, far: number): readonly [number, number] => [x + Math.cos((i / count) * 2 * Math.PI) * far, up + Math.sin((i / count) * 2 * Math.PI) * far]
  to.draw(AT.front, 'dome1', { wide: 4 }, line(x, up, x - 26, 0), line(x, up, x + 26, 0))
  to.draw(AT.front, 'stone1', { wide: 0.7, alpha: 0.8 }, ...times(16, i => line(x, up, ...around(i + 0.5, 16, r))))
  const ring = (far: number): string => `M${x - far} ${-up}a${far} ${far} 0 1 1 ${2 * far} 0a${far} ${far} 0 1 1 ${-2 * far} 0`
  to.draw(AT.front + 0.1, 'stone0', { wide: 2.4 }, ring(r))
  to.draw(AT.front + 0.1, 'stone1', { wide: 1 }, ring(r - 5))
  to.add(AT.front + 0.2, isLit ? 'lamp' : 'stone0', ...times(28, i => disc(...around(i, 28, r + 4), 2.4)), disc(x, up, 4))
}
function stPauls(to: Sheet, x: number, light: Light): void {
  const glass = glassOf(light)
  slab(to, AT.body, 'stone', { x: x - 66, up: 6, wide: 132, tall: 34, dark: 0.3 })
  to.add(AT.lit, glass, ...row(x - 60, 12, 15, 8.4, 3.4, 10), ...row(x - 60, 26, 15, 8.4, 3.4, 9))
  for (const dx of [-58, 42]) {
    slab(to, AT.lit, 'stone', { x: x + dx, up: 34, wide: 16, tall: 34 })
    to.add(AT.lit + 0.1, 'dome1', dome(x + dx + 8, 68, 7, 9), box(x + dx + 7, 76, 2, 7))
  }
  slab(to, AT.lit, 'stone', { x: x - 25, up: 40, wide: 50, tall: 9 })
  slab(to, AT.lit, 'stone', { x: x - 21, up: 49, wide: 42, tall: 17 })
  to.add(AT.lit + 0.2, 'stone1', ...times(10, i => box(x - 20 + i * 4.3, 50, 1.4, 15)))
  cupola(to, x, 66, 20, 27, AT.lit + 0.3)
  slab(to, AT.lit + 0.5, 'stone', { x: x - 4, up: 91, wide: 8, tall: 11 })
  to.add(AT.lit + 0.6, 'lamp', spire(x, 102, 6, 6), box(x - 0.7, 106, 1.4, 9), box(x - 3, 111, 6, 1.4))
}
// The City's towers: the Gherkin, the Cheesegrater, the Walkie Talkie, and the Shard over the other bank.
function cityTowers(to: Sheet, x: number, light: Light): void {
  blocks(to, { from: x - 30, to: x + 190, tall: at => 62 + mound(at, { from: x - 40, to: x + 200, tall: 34 }), seed: 310, layer: AT.back - 0.5, stuffs: ['stone', 'dome'] }, light)
  const gherkin = `M${x + 4} -6c-6-50-3-96 12-122 15 26 18 72 12 122z`
  to.add(AT.body, 'dome0', gherkin)
  to.add(AT.body + 0.1, 'dome1', `M${x + 16}-128c15 26 18 72 12 122h-10c4-44 4-90-2-122z`)
  to.draw(AT.body + 0.2, light.isLit ? 'lamp' : 'stone1', { wide: 1, alpha: 0.7 }, ...times(5, i => `M${x + 2} ${-22 - i * 17}q14-16 28-14M${x + 30} ${-22 - i * 17}q-14-16-28-14`))
  to.add(AT.body, 'dome0', `M${x + 52} 0v-150l34 150z`)
  to.add(AT.body + 0.1, 'dome1', `M${x + 52}-150l34 150h-12z`)
  to.draw(AT.body + 0.2, light.isLit ? 'lamp' : 'stone1', { wide: 1.2, dash: '2.4 3.6', alpha: 0.8 }, ...[0, 1, 2, 3].map(i => `M${x + 56 + i * 6}-6v${-128 + i * 28}`))
  to.add(AT.body, 'stone0', `M${x + 108} 0q4-60-4-112q18-9 38-3q-8 55-4 115z`)
  to.add(AT.body + 0.1, 'stone1', `M${x + 130} 0q-3-60 1-117l11 2q-8 55-4 115z`)
  to.draw(AT.body + 0.2, glassOf(light), { wide: 1.6, dash: '2.4 3.6' }, ...[0, 1, 2, 3].map(i => `M${x + 111 + i * 6}-8v-100`))
}
function shard(to: Sheet, x: number, light: Light): void {
  to.add(AT.body, 'dome0', `M${x - 30} 0l24-190 3-6 3 200z`)
  to.add(AT.body + 0.1, 'dome1', `M${x - 1}-196l5 8 24 188h-29z`)
  to.draw(AT.body + 0.2, light.isLit ? 'lamp' : 'stone1', { wide: 1.4, dash: '2.4 4.6', alpha: 0.75 }, `M${x - 20}-4l13-118`, `M${x - 12}-4l8-150`, `M${x + 6}-4l-4-150`, `M${x + 15}-4l-9-118`)
}
function towerBridge(to: Sheet, { near, far, end }: { near: number; far: number; end: number }, light: Light): void {
  const glass = glassOf(light)
  const deck = 24
  to.add(AT.front, 'dome0', box(near - 130, deck - 4, end - near + 130, 5))
  // The two chains at the sides, the walk high between the towers.
  to.draw(AT.front, 'dome0', { wide: 3.4 }, `M${near - 128}-32q66 2 ${128 - 8}-46`, `M${far + 8}-78q58 46 ${end - far - 14} 46`)
  to.draw(AT.front, 'dome0', { wide: 1, alpha: 0.8 }, ...times(8, i => line(near - 114 + i * 14, deck, near - 114 + i * 14, 32 + (i / 8) ** 2 * 40)), ...times(8, i => line(far + 18 + i * 14, deck, far + 18 + i * 14, 32 + ((8 - i) / 8) ** 2 * 40)))
  to.add(AT.front, 'dome0', box(near, 88, far - near, 4), box(near, 98, far - near, 3))
  to.draw(AT.front, 'dome0', { wide: 1 }, `M${near} -92${times(Math.round((far - near) / 12), i => `l6-6l6 6`).join('')}`)
  for (const x of [near, far]) {
    to.add(AT.front + 0.1, 'stone1', box(x - 24, 0, 48, 15))
    slab(to, AT.front + 0.2, 'stone', { x: x - 16, up: 15, wide: 32, tall: 96 })
    to.add(AT.front + 0.4, glass, arch(x - 7, 15, 14, 24), ...[46, 64, 82].flatMap(up => row(x - 9, up, 3, 7, 4, 11)))
    to.add(AT.front + 0.4, 'dome1', spire(x, 111, 26, 34))
    to.add(AT.front + 0.5, 'dome0', `M${x - 13}-111l13-34v34z`)
    for (const dx of [-16, 16]) {
      to.add(AT.front + 0.5, 'stone0', box(x + dx - 3.5, 15, 7, 101))
      to.add(AT.front + 0.6, 'stone1', box(x + dx + 0.5, 15, 3, 101))
      to.add(AT.front + 0.6, 'dome1', spire(x + dx, 116, 8, 15))
    }
    to.add(AT.front + 0.6, 'lamp', box(x - 0.8, 143, 1.6, 9))
  }
  if (light.isLit) to.add(AT.lamps, 'lamp', ...times(Math.round((end - near + 120) / 24), i => disc(near - 124 + i * 24, deck + 4, 1.5)))
}
/** London over the Thames: Westminster, the Eye, St Paul's, the City, the Shard and Tower Bridge. */
export function london(to: Sheet, light: Light): void {
  farTown(to, { from: 0, to: 3200, tall: x => 34 + 16 * Math.sin(x / 130) ** 2, seed: 300 })
  street(to, { from: 30, to: 372, up: () => 5, wide: [13, 24], tall: [20, 34], seed: 320 }, light)
  westminster(to, 398, light)
  eye(to, 752, light)
  street(to, { from: 690, to: 866, up: () => 5, wide: [13, 22], tall: [16, 26], seed: 340 }, light)
  stPauls(to, 916, light)
  cityTowers(to, 1020, light)
  towerBridge(to, { near: 1310, far: 1446, end: 1580 }, light)
  shard(to, 1640, light)
  street(to, { from: 1576, to: 1900, up: () => 5, wide: [14, 26], tall: [20, 40], seed: 360 }, light)
  blocks(to, { from: 1900, to: 3200, tall: x => 52 + 30 * Math.sin(x / 210) ** 2, seed: 380, wide: [22, 46] }, light)
  bank(to, { from: 0, to: 1200, seed: 390, gaps: [[380, 690], [800, 830]] })
  bank(to, { from: 1580, to: 3200, seed: 392 })
}

// --- Paris. ---

// The houses of Paris stand as high as one another under grey roofs.
function boulevard(to: Sheet, { from, end, seed, up = () => 5, tall = [26, 30] }: { from: number; end: number; seed: number; up?: (x: number) => number; tall?: readonly [number, number] }, light: Light): void {
  street(to, { from, to: end, up, wide: [20, 32], tall, seed, gap: 0, isRose: false, roof: 'dome1' }, light)
  // The mansard's steep foot over the eaves.
  to.add(AT.back + 0.29, 'dome0', ridge(from, end, x => up(x) + tall[1] + 5))
}
function montmartre(to: Sheet, x: number, light: Light): void {
  const high = (at: number): number => mound(at, { from: x - 250, to: x + 230, tall: 62 })
  to.add(AT.hill, 'isle2', ridge(x - 250, x + 230, high))
  trees(to, { from: x - 200, every: 13, count: 30, seed: 410, high: at => high(at) * 0.94 })
  for (const [i, share] of [0.72, 0.34].entries()) street(to, { from: x - 190 + i * 14, to: x + 176, up: at => high(at) * share, wide: [12, 20], tall: [12, 20], seed: 414 + i * 40, isRose: false, roof: 'dome1' }, light)
  // The Sacré-Cœur: white domes drawn up like eggs.
  const up = 58
  slab(to, AT.body, 'stone', { x: x - 30, up, wide: 60, tall: 24 })
  to.add(AT.body + 0.2, glassOf(light), ...[-12, -3, 6].map(dx => arch(x + dx, up, 6, 13)))
  const egg = (at: number, foot: number, r: number, tall: number): void => {
    to.add(AT.lit, 'stone0', `M${n1(at - r)} ${-foot}c0 ${n1(-tall * 0.66)} ${n1(r * 0.6)} ${n1(-tall * 0.9)} ${n1(r)} ${-tall}c${n1(r * 0.4)} ${n1(tall * 0.1)} ${n1(r)} ${n1(tall * 0.34)} ${n1(r)} ${tall}z`)
    to.add(AT.lit + 0.1, 'stone1', `M${n1(at + r * 0.2)} ${-foot}q${n1(r * 0.2)} ${n1(-tall * 0.6)} ${n1(-r * 0.2)} ${-tall}c${n1(r * 0.4)} ${n1(tall * 0.1)} ${n1(r)} ${n1(tall * 0.34)} ${n1(r)} ${tall}z`, box(at - 1, foot + tall - 1, 2, 7))
  }
  for (const dx of [-22, 22]) {
    slab(to, AT.lit, 'stone', { x: x + dx - 6, up: up + 24, wide: 12, tall: 7 })
    egg(x + dx, up + 31, 6.5, 16)
  }
  slab(to, AT.lit, 'stone', { x: x - 12, up: up + 24, wide: 24, tall: 15 })
  to.add(AT.lit + 0.2, 'dome1', ...row(x - 10, up + 27, 5, 4.2, 2, 9))
  egg(x, up + 39, 13, 35)
  slab(to, AT.body, 'stone', { x: x + 34, up, wide: 9, tall: 50 })
  egg(x + 38.5, up + 50, 5, 11)
}
function notreDame(to: Sheet, x: number, light: Light): void {
  const glass = glassOf(light)
  slab(to, AT.body, 'stone', { x: x - 20, up: 6, wide: 132, tall: 32, dark: 0.12 })
  to.add(AT.body, 'dome1', `M${x - 20}-38l6-17h118l8 17z`)
  to.add(AT.body + 0.1, glass, ...row(x + 32, 16, 9, 8.6, 4, 17))
  to.add(AT.shade, 'stone1', ...times(9, i => box(x + 29 + i * 8.6, 6, 1.8, 34)))
  for (const dx of [-22, 12]) {
    slab(to, AT.lit, 'stone', { x: x + dx, up: 6, wide: 24, tall: 74 })
    to.add(AT.lit + 0.2, 'dome1', arch(x + dx + 4, 50, 6, 24), arch(x + dx + 13, 50, 6, 24))
  }
  slab(to, AT.lit, 'stone', { x: x + 2, up: 6, wide: 10, tall: 46, dark: 0 })
  to.add(AT.lit + 0.3, glass, disc(x + 7, 42, 7), ...[-15, 3, 19].map(dx => arch(x + dx, 6, 9, 17)))
  to.add(AT.lit, 'dome1', spire(x + 62, 54, 9, 46), box(x + 61.4, 98, 1.2, 8))
}
// The gilded dome of the Invalides.
function invalides(to: Sheet, x: number, light: Light): void {
  slab(to, AT.body, 'stone', { x: x - 48, up: 6, wide: 96, tall: 24 })
  to.add(AT.body + 0.2, glassOf(light), ...row(x - 43, 12, 11, 8, 3.4, 12))
  slab(to, AT.body + 0.2, 'stone', { x: x - 17, up: 30, wide: 34, tall: 20 })
  to.add(AT.body + 0.4, 'dome1', ...row(x - 14, 33, 6, 4.9, 2.4, 13))
  to.add(AT.lit, 'lamp', dome(x, 50, 16, 25))
  to.add(AT.lit + 0.1, 'rose1', dome(x + 9, 50, 5, 16))
  slab(to, AT.lit, 'stone', { x: x - 3.5, up: 74, wide: 7, tall: 9 })
  to.add(AT.lit + 0.1, 'lamp', spire(x, 83, 6, 17))
}
/** How high the Eiffel Tower stands over the water. */
export const EIFFEL = { x: 1128, tall: 226 }
function eiffel(to: Sheet, { isLit, isSmall }: Light): void {
  const { x } = EIFFEL
  // Half its width at each height: four feet that lean together as they rise.
  const half = (up: number): number => 3 + 47 * Math.exp(-up / 46)
  const ups = [4, 24, 44, 50, 70, 92, 98, 130, 165, 205] as const
  const edgeOf = (side: 1 | -1, inner: (up: number) => number): string => ups.map(up => `L${n1(x + side * inner(up))} ${-up}`).join('')
  const inside = (up: number): number => (up < 92 ? Math.max(0, half(up) - 15 * (1 - up / 210)) : 0)
  for (const side of [-1, 1] as const) {
    const back = [...ups].reverse().map(up => `L${n1(x + side * inside(up))} ${-up}`).join('')
    to.add(AT.front + (side === 1 ? 0.1 : 0), side === -1 ? 'rose0' : 'rose1', `M${n1(x + side * half(4))}-4${edgeOf(side, half)}L${x}-205${back}z`)
  }
  // Its lattice: bars across and braces between them, which the sky shows through.
  if (!isSmall) to.draw(AT.front + 0.2, 'iron', { wide: 1, alpha: 0.55 }, ...times(20, i => 8 + i * 9).flatMap(up => [-1, 1].map(side => `M${n1(x + side * half(up))} ${-up}L${n1(x + side * inside(up + 9))} ${-up - 9}M${n1(x + side * inside(up))} ${-up}L${n1(x + side * half(up + 9))} ${-up - 9}`)))
  to.draw(AT.front + 0.1, 'rose1', { wide: 3.4 }, `M${n1(x - half(10) + 13)}-10Q${x}-64 ${n1(x + half(10) - 13)}-10`)
  to.add(AT.front + 0.3, 'rose0', box(x - half(47) - 4, 45, 2 * half(47) + 8, 5), box(x - half(95) - 3, 93, 2 * half(95) + 6, 4.4), box(x - 6, 205, 12, 4), box(x - 3.6, 209, 7.2, 8))
  to.add(AT.front + 0.4, 'rose1', box(x - half(47) - 4, 44, 2 * half(47) + 8, 1.6), box(x - half(95) - 3, 92, 2 * half(95) + 6, 1.4))
  to.add(AT.front + 0.3, 'iron', box(x - 0.7, 217, 1.4, 14))
  to.add(AT.front, 'stone1', box(x - 58, 0, 24, 8), box(x + 34, 0, 24, 8))
  if (isLit) to.draw(AT.lamps, 'lamp', { wide: 1.6, dash: '1.6 5' }, ...[-1, 1].map(side => `M${n1(x + side * half(4))}-4${edgeOf(side as 1 | -1, half)}`), `M${n1(x - half(47))}-50h${n1(2 * half(47))}M${n1(x - half(95))}-98h${n1(2 * half(95))}`)
}
/** Paris over the Seine: Montmartre, Notre-Dame, the Invalides, the Eiffel Tower and a bridge of arches. */
export function paris(to: Sheet, light: Light): void {
  farTown(to, { from: 0, to: 3200, tall: x => 28 + 8 * Math.sin(x / 170), seed: 400 })
  montmartre(to, 500, light)
  boulevard(to, { from: 20, end: 716, seed: 430 }, light)
  notreDame(to, 752, light)
  boulevard(to, { from: 868, end: 912, seed: 450 }, light)
  invalides(to, 968, light)
  eiffel(to, light)
  boulevard(to, { from: 1024, end: 1066, seed: 470 }, light)
  boulevard(to, { from: 1196, end: 1272, seed: 480 }, light)
  const far = (x: number): number => mound(x, { from: 1500, to: 2700, tall: 34 })
  to.add(AT.hill, 'isle2', ridge(1500, 2700, far))
  boulevard(to, { from: 1606, end: 3200, seed: 500 }, light)
  arched(to, { from: 1270, to: 1610, count: 5, deck: 30, stuff: 'stone' }, light)
  // The bridge's gilded pillars.
  for (const x of [1278, 1594]) {
    slab(to, AT.front + 0.3, 'stone', { x, up: 0, wide: 12, tall: 62 })
    to.add(AT.front + 0.5, 'lamp', spire(x + 6, 66, 14, 9), box(x, 62, 12, 4))
  }
  bank(to, { from: 0, to: 1274, seed: 520, gaps: [[726, 870], [1066, 1190]] })
  bank(to, { from: 1610, to: 3200, seed: 524 })
}

// --- Berlin. ---

function reichstag(to: Sheet, x: number, light: Light): void {
  const glass = glassOf(light)
  slab(to, AT.body, 'stone', { x: x - 84, up: 6, wide: 168, tall: 36, dark: 0.12 })
  to.add(AT.lit, glass, ...row(x - 76, 13, 6, 10, 4.6, 12), ...row(x + 22, 13, 6, 10, 4.6, 12), ...row(x - 76, 29, 6, 10, 4.6, 9), ...row(x + 22, 29, 6, 10, 4.6, 9))
  for (const dx of [-84, 64]) slab(to, AT.lit + 0.1, 'stone', { x: x + dx, up: 6, wide: 20, tall: 52 })
  to.add(AT.lit + 0.3, 'dome1', ...[-79, 69].flatMap(dx => row(x + dx, 14, 2, 6, 3.6, 30)))
  // Its porch of six columns, and the glass dome over the roof.
  to.add(AT.lit + 0.1, 'stone1', box(x - 22, 8, 44, 32))
  to.add(AT.lit + 0.2, 'stone0', ...times(6, i => box(x - 21 + i * 7.6, 8, 4, 30)), box(x - 24, 38, 48, 4), spire(x, 42, 50, 13))
  to.add(AT.body, 'dome0', dome(x, 42, 23, 35))
  to.draw(AT.body + 0.1, light.isLit ? 'lamp' : 'stone0', { wide: 1, alpha: 0.85 }, ...[50, 57, 64, 70].map(up => `M${n1(x - 23 * Math.sqrt(1 - ((up - 42) / 35) ** 2))} ${-up}h${n1(46 * Math.sqrt(1 - ((up - 42) / 35) ** 2))}`), ...[-12, 0, 12].map(dx => `M${x + dx}-42Q${n1(x + dx * 0.9)}-62 ${x}-77`))
}
function brandenburg(to: Sheet, x: number, { isLit }: Light): void {
  to.add(AT.body, isLit ? 'lamp' : 'rose1', box(x - 46, 8, 92, 40))
  for (const i of times(6, k => k)) slab(to, AT.lit, 'stone', { x: x - 48 + i * 17.6, up: 6, wide: 8, tall: 42 })
  slab(to, AT.lit + 0.2, 'stone', { x: x - 52, up: 48, wide: 104, tall: 9, dark: 0.1 })
  slab(to, AT.lit + 0.2, 'stone', { x: x - 46, up: 57, wide: 92, tall: 5, dark: 0.1 })
  slab(to, AT.lit + 0.2, 'stone', { x: x - 22, up: 62, wide: 44, tall: 8, dark: 0.2 })
  // The four horses and their driver.
  to.add(AT.lit + 0.4, 'dome1', ...[-13, -7, -1, 5].map(dx => `M${x + dx}-70v-6l-3-1 1-4 4-3 1 4h6l1 10h-2v-5h-5v5z`), box(x + 12, 70, 5, 12), disc(x + 14.5, 85, 2.4), box(x + 9, 78, 1, 15))
}
const FERNSEHTURM = { x: 952, tall: 216 }
/** Where Berlin's television tower carries its light. */
export const TV_TOWER = FERNSEHTURM
function tvTower(to: Sheet, { isLit }: Light): void {
  const { x } = FERNSEHTURM
  to.add(AT.body, 'stone0', `M${x - 7} 0q4-60 4-140h6q0 80 4 140z`)
  to.add(AT.body + 0.1, 'stone1', `M${x + 1} 0v-140h2q0 80 4 140z`)
  to.add(AT.body + 0.2, 'dome1', disc(x, 148, 15))
  to.add(AT.body + 0.3, 'dome0', `M${x - 15}-148a15 15 0 0 1 15-15q-5 14 2 30a15 15 0 0 1-17-15z`)
  to.add(AT.body + 0.4, isLit ? 'lamp' : 'stone0', box(x - 14, 145, 28, 3.4))
  to.add(AT.body + 0.2, 'stone0', box(x - 3, 162, 6, 14))
  // Red and white, as what flies has to see it.
  to.add(AT.body + 0.3, 'roof', ...[176, 192, 208].map((up, i) => box(x - 1.9 + i * 0.4, up, 3.8 - i * 0.8, 8)))
  to.add(AT.body + 0.3, 'stone0', ...[184, 200].map(up => box(x - 1.5, up, 3, 8)))
}
function berlinDom(to: Sheet, x: number, light: Light): void {
  slab(to, AT.body, 'stone', { x: x - 54, up: 6, wide: 108, tall: 34, dark: 0.24 })
  to.add(AT.lit, glassOf(light), arch(x - 8, 6, 16, 27), ...row(x - 46, 14, 4, 9, 5, 18), ...row(x + 14, 14, 4, 9, 5, 18))
  for (const dx of [-45, 45]) {
    slab(to, AT.lit, 'stone', { x: x + dx - 9, up: 40, wide: 18, tall: 15 })
    to.add(AT.lit + 0.1, 'pine1', dome(x + dx, 55, 9, 13), box(x + dx - 0.8, 67, 1.6, 9))
    to.add(AT.lit + 0.2, 'pine0', dome(x + dx - 3, 55, 5, 11))
  }
  slab(to, AT.lit, 'stone', { x: x - 24, up: 40, wide: 48, tall: 17 })
  to.add(AT.lit + 0.2, 'dome1', ...row(x - 21, 43, 7, 6.2, 3, 11))
  to.add(AT.lit + 0.2, 'pine1', dome(x, 57, 24, 31))
  to.add(AT.lit + 0.3, 'pine0', `M${x - 24}-57a24 31 0 0 1 24-31q-7 14-5 31z`)
  slab(to, AT.lit + 0.4, 'stone', { x: x - 4, up: 86, wide: 8, tall: 9 })
  to.add(AT.lit + 0.6, 'lamp', dome(x, 95, 4, 6), box(x - 0.8, 100, 1.6, 10), box(x - 3, 105, 6, 1.5))
}
// The bridge of two brick towers at Oberbaum, its yellow train over the arches.
function oberbaum(to: Sheet, { from, end }: { from: number; end: number }, light: Light): void {
  arched(to, { from, to: end, count: 7, deck: 26, stuff: 'rose' }, light)
  const mid = (from + end) / 2
  slab(to, AT.front, 'rose', { x: from, up: 40, wide: end - from, tall: 4, dark: 0 })
  to.add(AT.front, 'rose1', ...times(Math.floor((end - from) / 12), i => box(from + 4 + i * 12, 26, 2.6, 14)))
  to.add(AT.front + 0.1, 'lamp', box(from + 54, 45, 96, 11))
  to.add(AT.front + 0.2, 'iron', ...times(12, i => box(from + 57 + i * 7.8, 49, 5, 4)), box(from + 54, 44, 96, 1.6))
  for (const x of [mid - 34, mid + 34]) {
    slab(to, AT.front + 0.3, 'rose', { x: x - 11, up: 0, wide: 22, tall: 76 })
    to.add(AT.front + 0.5, light.isLit ? 'lamp' : 'rose1', ...row(x - 7, 54, 3, 5.4, 3, 14))
    to.add(AT.front + 0.5, 'rose0', ...[-11, -4, 3, 8].map(dx => box(x + dx, 76, 3, 5)))
    to.add(AT.front + 0.4, 'dome1', spire(x, 78, 18, 28))
  }
}
/** Berlin over the Spree: the Reichstag, the Brandenburg Gate, the television tower, the cathedral and the Oberbaum bridge. */
export function berlin(to: Sheet, light: Light): void {
  farTown(to, { from: 0, to: 3200, tall: x => 30 + 10 * Math.sin(x / 150) ** 2, seed: 600 })
  street(to, { from: 20, to: 384, up: () => 5, wide: [18, 30], tall: [24, 34], seed: 610 }, light)
  reichstag(to, 486, light)
  street(to, { from: 582, to: 664, up: () => 5, wide: [18, 26], tall: [18, 26], seed: 630 }, light)
  brandenburg(to, 728, light)
  street(to, { from: 790, to: 930, up: () => 5, wide: [18, 28], tall: [24, 36], seed: 640 }, light)
  tvTower(to, light)
  for (const [x, tall] of [[976, 62], [1002, 78]] as const) block(to, { x, up: 4, wide: 24, tall, seed: 650 + x, stuff: 'stone' satisfies Stuff }, light)
  berlinDom(to, 1104, light)
  street(to, { from: 1166, to: 1222, up: () => 5, wide: [18, 30], tall: [26, 36], seed: 660 }, light)
  oberbaum(to, { from: 1226, end: 1570 }, light)
  street(to, { from: 1570, to: 2100, up: () => 5, wide: [20, 32], tall: [26, 40], seed: 680 }, light)
  blocks(to, { from: 2100, to: 3200, tall: x => 48 + 20 * Math.sin(x / 190) ** 2, seed: 690, wide: [24, 48], stuffs: ['stone', 'rose'] }, light)
  bank(to, { from: 0, to: 1230, seed: 700, gaps: [[396, 576], [668, 786], [1046, 1162]] })
  bank(to, { from: 1570, to: 3200, seed: 706 })
  // The Spree's own beach bars would be too small to see: a few poplars stand for the Tiergarten.
  to.add(AT.trees + 0.2, 'pine1', ...times(10, i => oval(594 + i * 7.5, 24 + (i % 3) * 3, 5, 18)))
}

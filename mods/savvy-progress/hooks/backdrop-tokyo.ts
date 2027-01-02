import { bank } from './backdrop-europe'
import { n1, times } from './shore-draw'
import { box, disc, line, spire } from './shore-shapes'
import type { Sheet } from './shore-shapes'
import { AT, block, blocks, farTown, hungDeck, slab, street } from './shore-town'
import type { Light } from './shore-town'

// Tokyo over its bay (backdrop-places.ts): Fuji far behind, the Skytree, the pagoda at Asakusa, Tokyo Tower and the
// Rainbow Bridge. Px: x from the window's left, heights up from the water's line.

// Fuji: one long slope to each side, and snow down its gullies.
function fuji(to: Sheet, x: number): void {
  const [half, tall] = [400, 156]
  to.add(AT.haze - 1, 'belly', `M${x - half} 0Q${x - 130} ${-tall * 0.34} ${x - 34} ${-tall}q8 5 17 1t17 2 17-2 17-1Q${x + 130} ${-tall * 0.34} ${x + half} 0z`)
  const gullies = [[-64, 0.72], [-46, 0.56], [-34, 0.7], [-17, 0.5], [-4, 0.68], [13, 0.52], [26, 0.72], [44, 0.56], [62, 0.74]] as const
  to.add(AT.haze - 0.9, 'sail', `M${x - 34} ${-tall}q8 5 17 1t17 2 17-2 17-1L${x + 70} ${n1(-tall * 0.7)}${[...gullies].reverse().map(([dx, share]) => `L${x + dx} ${n1(-tall * share)}`).join('')}L${x - 70} ${n1(-tall * 0.7)}z`)
}
function skytree(to: Sheet, x: number, { isLit }: Light): void {
  to.add(AT.body, 'stone0', `M${x - 12} 0q7-80 7-150h10q0 70 7 150z`)
  to.add(AT.body + 0.1, 'stone1', `M${x + 1} 0q1-80 0-150h4q0 70 7 150z`)
  to.draw(AT.body + 0.2, 'stone1', { wide: 0.9, alpha: 0.8 }, ...times(14, i => `M${n1(x - 11 + i * 0.5)} ${-4 - i * 10}L${n1(x + 10 - i * 0.5)} ${-14 - i * 10}`))
  to.add(AT.body + 0.3, 'dome1', `M${x - 6}-148l-6-9v-5h24v5l-6 9z`, `M${x - 5}-180l-4-6v-4h18v4l-4 6z`)
  to.add(AT.body + 0.3, 'stone0', box(x - 4.4, 162, 8.8, 18), box(x - 2.4, 190, 4.8, 18), box(x - 1, 208, 2, 30))
  to.add(AT.body + 0.4, isLit ? 'lamp' : 'stone0', box(x - 11, 157.6, 22, 2.4), box(x - 8, 186.6, 16, 2))
}
/** Tokyo Tower's place and height. */
export const TOKYO_TOWER = { x: 962, tall: 200 }
function tokyoTower(to: Sheet, { isLit, isSmall }: Light): void {
  const { x } = TOKYO_TOWER
  const half = (up: number): number => 2.4 + 35 * Math.exp(-up / 44)
  const ups = [0, 20, 40, 62, 84, 110, 140, 168] as const
  const inside = (up: number): number => (up < 62 ? half(up) * 0.62 * (1 - up / 90) : 0)
  for (const side of [-1, 1] as const)
    to.add(AT.front + (side === 1 ? 0.1 : 0), side === -1 ? 'roof' : 'rose1', `M${n1(x + side * half(0))} 0${ups.map(up => `L${n1(x + side * half(up))} ${-up}`).join('')}L${x}-168${[...ups].reverse().map(up => `L${n1(x + side * inside(up))} ${-up}`).join('')}z`)
  // Its bands of white, and the decks.
  to.add(AT.front + 0.2, 'stone0', ...[104, 136, 166].map(up => box(x - half(up), up, 2 * half(up), 10)), box(x - 17, 60, 34, 10), box(x - 7, 124, 14, 6), box(x - 1, 168, 2, 16))
  to.add(AT.front + 0.2, 'roof', box(x - 1, 184, 2, 16))
  if (!isSmall) to.draw(AT.front + 0.2, 'iron', { wide: 1, alpha: 0.5 }, ...times(10, i => 6 + i * 9).filter(up => up < 58 || up > 72).flatMap(up => [line(x - half(up), up, x - inside(up + 9), up + 9), line(x + half(up), up, x + inside(up + 9), up + 9)]))
  to.add(AT.front + 0.3, isLit ? 'lamp' : 'dome1', box(x - 15, 63, 30, 3.4), box(x - 6, 126, 12, 2.4))
  if (isLit) to.draw(AT.lamps, 'lamp', { wide: 1.6, dash: '1.6 5' }, ...[-1, 1].map(side => `M${n1(x + side * half(0))} 0${ups.map(up => `L${n1(x + side * half(up))} ${-up}`).join('')}`))
}
// A roof that turns up at its ends.
const eaves = (x: number, up: number, half: number, top: number, tall: number): string => `M${n1(x - half)} ${n1(-up - 3)}q${n1(half * 0.5)} 1 ${n1(half - top)} ${n1(-tall + 3)}h${n1(2 * top)}q${n1(half - top - half * 0.5)} ${n1(tall - 2)} ${n1(half - top)} ${n1(tall - 3)}l-3 4h${n1(-2 * half + 6)}z`
function pagoda(to: Sheet, x: number, { isLit }: Light): void {
  const floors = [[24, 15], [21, 13], [18, 12], [15, 11], [12, 10]] as const
  let up = 8
  to.add(AT.front, 'stone1', box(x - 22, 0, 44, 8))
  floors.forEach(([half, tall], i) => {
    slab(to, AT.front, 'rose', { x: x - half * 0.56, up, wide: half * 1.12, tall })
    to.add(AT.front + 0.2, 'roof', box(x - half * 0.56, up + tall - 4, half * 1.12, 2))
    to.add(AT.front + 0.2, isLit ? 'lamp' : 'dome1', ...[-0.34, 0.02].map(dx => box(x + half * dx, up + 2, half * 0.3, tall - 8)))
    up += tall - 1
    to.add(AT.front + 0.3, 'dome1', eaves(x, up, half + 3, half * 0.42, 8))
    up += i === floors.length - 1 ? 7 : 5
  })
  to.add(AT.front + 0.3, 'iron', box(x - 0.8, up, 1.6, 26), ...times(6, i => box(x - 2.8, up + 3 + i * 3, 5.6, 1.4)))
}
// The temple's gate and hall beside it, and a great red lantern between the gate's pillars.
function temple(to: Sheet, x: number, { isLit }: Light): void {
  to.add(AT.front, 'rose0', box(x - 34, 4, 68, 24))
  to.add(AT.front + 0.1, 'rose1', box(x + 12, 4, 22, 24))
  to.add(AT.front + 0.1, isLit ? 'lamp' : 'dome1', ...times(6, i => box(x - 30 + i * 10.6, 7, 7, 15)))
  to.add(AT.front + 0.2, 'dome1', eaves(x, 28, 46, 20, 24))
  to.add(AT.front + 0.3, 'dome0', box(x - 22, 51, 44, 3.4))
}
function rainbowBridge(to: Sheet, light: Light): void {
  const at = { from: 1214, near: 1330, far: 1630, to: 1760, deck: 52, tall: 130 }
  hungDeck(to, { ...at, ink: 'stone1', cable: 'stone0', every: 12 }, light)
  to.add(AT.back, 'stone1', box(at.from, 41, at.to - at.from, 3))
  for (const x of [at.near, at.far]) {
    to.add(AT.back + 0.2, 'stone1', box(x - 20, 0, 40, 9))
    to.add(AT.back + 0.3, 'stone0', `M${x - 14}-9l3-121h6l-2 121z`, `M${x + 7}-9l-2-121h6l3 121z`, box(x - 11, 60, 22, 7), box(x - 10, 116, 20, 10))
    to.add(AT.back + 0.4, 'stone1', `M${x + 10.6}-9l-2.6-121h3l3 121z`)
  }
}
/** Tokyo over its bay. */
export function tokyo(to: Sheet, light: Light): void {
  fuji(to, 560)
  farTown(to, { from: 0, to: 3200, tall: x => 30 + 14 * Math.sin(x / 140) ** 2, seed: 950 })
  blocks(to, { from: 24, to: 300, tall: x => 52 + 22 * Math.sin(x / 90) ** 2, seed: 960, wide: [18, 32], stuffs: ['stone', 'dome'] }, light)
  skytree(to, 344, light)
  street(to, { from: 366, to: 560, up: () => 4, wide: [14, 24], tall: [16, 30], seed: 970, roof: 'dome1' }, light)
  temple(to, 616, light)
  pagoda(to, 700, light)
  street(to, { from: 740, to: 916, up: () => 4, wide: [14, 24], tall: [18, 34], seed: 984, roof: 'dome1' }, light)
  blocks(to, { from: 764, to: 920, tall: () => 70, seed: 990, layer: AT.back - 0.5, stuffs: ['stone', 'dome'] }, light)
  tokyoTower(to, light)
  blocks(to, { from: 1006, to: 1216, tall: x => 78 + 26 * Math.sin(x / 60) ** 2, seed: 1000, wide: [20, 32], stuffs: ['dome', 'stone', 'stone'] }, light)
  // The twin towers of the city's own hall.
  for (const x of [1092, 1118]) {
    block(to, { x, up: 0, wide: 18, tall: 124, seed: x, stuff: 'stone', layer: AT.body }, light)
    to.add(AT.body + 0.1, 'stone1', box(x + 5, 124, 8, 6))
  }
  block(to, { x: 1086, up: 0, wide: 56, tall: 84, seed: 1010, stuff: 'stone', layer: AT.body + 0.3 }, light)
  rainbowBridge(to, light)
  blocks(to, { from: 1744, to: 3200, tall: x => 60 + 30 * Math.sin(x / 170) ** 2, seed: 1020, wide: [22, 44], stuffs: ['stone', 'dome'] }, light)
  // The great wheel over the landfill, its rim in lights.
  to.draw(AT.front, 'stone1', { wide: 2 }, line(1960, 44, 1944, 0), line(1960, 44, 1976, 0), 'M1920-44a40 40 0 1 1 80 0a40 40 0 1 1-80 0')
  to.add(AT.front + 0.1, light.isLit ? 'lamp' : 'stone0', ...times(16, i => disc(1960 + Math.cos(i * 0.3927) * 40, 44 + Math.sin(i * 0.3927) * 40, 2.2)), spire(1960, 42, 4, 4))
  bank(to, { from: 0, to: 1232, seed: 1030, gaps: [[566, 730], [924, 1000]] })
  bank(to, { from: 1750, to: 3200, seed: 1034 })
}

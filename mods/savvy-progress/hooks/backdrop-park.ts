import { isLampLit, palm } from './backdrop-land'
import { things } from './backdrop-sea'
import { downward, n0, n1, outward, rnd, times } from './shore-draw'
import type { InkName } from './shore-ink'
import { box, disc, oval, sheet, spire } from './shore-shapes'
import type { Sheet } from './shore-shapes'
import { groundOf, isWhite } from './sun'
import type { Season, Sky, Where } from './sun'

// The park over the water, on whose lawn the message box stands and the session's crabs walk (foot-still.tsx lays the same
// lawn under them): a paved walk with its railing, lamps and benches as big as the crabs, trees that go with the season,
// and what lies on the grass. Bare in winter, in blossom in spring, full in summer, red in autumn; snow lies on all of it
// when it lies outside, and rain stands in puddles. Nothing here moves: what moves has the whole window painted again.
// Px: x from the window's left, heights up from its foot.

const WIDE = 3200
const STEP = 40

/** Where the lawn ends and the walk along the water begins. */
export const lawnY = (x: number): number => 200 + 4 * Math.sin(x / 310 + 0.6) + 1.5 * Math.sin(x / 97)
// The walk over it, and the quay's foot where the water laps.
const WALK = 13
const QUAY = 9

const edge = (up: number, isFirst = true): string => {
  const at = (i: number): number => Math.round((-lawnY(i * STEP) - up) * 10) / 10

  return `${isFirst ? 'M' : 'L'}0 ${n1(at(0))}l${times(WIDE / STEP, i => `${STEP} ${n1(at(i + 1) - at(i))}`).join(' ')}`.replace(/ -/g, '-')
}
const under = (up: number): string => `M0 0${edge(up, false)}L${WIDE} 0z`

// --- The trees. ---

type Twigs = { strokes: Map<number, string[]>; tips: { x: number; up: number; size: number }[] }
const GIRTH = [1, 0.56, 0.3, 0.16, 0.085] as const
// A bough and all that grows from it: each parts in two or three, shorter and thinner every time, and reaches for the light.
function grow(into: Twigs, at: { x: number; up: number; turn: number; long: number; depth: number; seed: number }): void {
  const { x, up, turn, long, depth, seed } = at
  const [toX, toUp] = [x + Math.sin(turn) * long, up + Math.cos(turn) * long]
  const bow = (rnd(seed, 81) - 0.5) * long * 0.28
  const way = depth < 3 ? n1 : n0
  const stroke = `M${way(x)} ${way(-up)}Q${way((x + toX) / 2 + bow)} ${way(-(up + toUp) / 2)} ${way(toX)} ${way(-toUp)}`
  into.strokes.set(depth, [...(into.strokes.get(depth) ?? []), stroke])
  if (depth >= 2) into.tips.push({ x: toX, up: toUp, size: long })
  if (depth === GIRTH.length - 1) return
  const arms = depth === 0 ? 4 : depth === 3 ? 2 : rnd(seed, 82) > 0.45 ? 3 : 2
  times(arms, i => {
    const spread = depth === 0 ? 1.25 : 0.95
    const aside = ((i + 0.5) / arms - 0.5) * 2 * spread + (rnd(seed + i, 83) - 0.5) * 0.3
    grow(into, { x: toX, up: toUp, turn: turn * 0.72 + aside, long: long * (0.62 + rnd(seed + i, 84) * 0.18), depth: depth + 1, seed: seed * 3 + i * 7 + 1 })
  })
}

// Judas trees in spring, planes the rest of the year: the crown by the season, as [share of the twigs' ends, size].
const CROWN: Record<Season, { share: number; size: number; inks: readonly [InkName, InkName, InkName] } | undefined> = {
  spring: { share: 0.95, size: 0.46, inks: ['leaf1', 'bloom', 'bloom'] },
  summer: { share: 1, size: 0.95, inks: ['leaf2', 'leaf1', 'leaf0'] },
  autumn: { share: 0.62, size: 0.7, inks: ['leaf2', 'leaf1', 'leaf0'] },
  winter: undefined,
}
type Tree = { x: number; tall: number; seed: number; lean?: number }
function leafy(to: Sheet, { x, tall, seed, lean = 0 }: Tree, sky: Sky): void {
  const twigs: Twigs = { strokes: new Map(), tips: [] }
  const up = lawnY(x) - 8
  grow(twigs, { x, up, turn: lean, long: tall * 0.34, depth: 0, seed })
  const girth = tall * 0.062
  // What shade there is under it, off to the right as every shadow here.
  to.add(17, 'sand2', oval(x + tall * 0.16, up - 3, tall * 0.3, tall * 0.035))
  to.add(20, 'wood', `M${n1(x - girth * 1.1)} ${n1(-up + 3)}q${n1(girth * 0.7)} -6 ${n1(girth * 0.65)}-22h${n1(girth * 0.9)}q0 16 ${n1(girth * 0.9)} 22z`)
  const crown = isWhite(sky) ? undefined : CROWN[sky.season ?? 'summer']
  for (const [depth, strokes] of twigs.strokes) {
    // The thinnest twigs are hidden where the tree is in full leaf.
    if (crown !== undefined && depth === GIRTH.length - 1) continue
    const wide = Math.max(1, Math.round(girth * (GIRTH[depth] ?? 0.1) * 2) / 2)
    to.draw(20, 'wood', { wide }, ...strokes)
    // Snow on the upper side of every bough that can hold it.
    if (isWhite(sky) && depth > 0 && depth < 4) to.draw(21, 'sand1', { wide: wide * 0.36 }, ...strokes.map(d => d.replace(/^M(-?[\d.]+) (-?[\d.]+)Q(-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+)$/, (_, ...p: string[]) => {
      const [a = 0, b = 0, c = 0, e = 0, f = 0, g = 0] = p.map(Number)
      const high = wide * 0.36

      return `M${n1(a)} ${n1(b - high)}Q${n1(c)} ${n1(e - high)} ${n1(f)} ${n1(g - high)}`
    })))
  }
  if (crown === undefined) {
    // A few leaves that would not fall.
    if (!isWhite(sky)) to.add(22, 'roof', ...twigs.tips.filter((_, i) => rnd(i, 85) < 0.05).map(tip => oval(tip.x, tip.up - 2, 1.6, 2.2)))

    return
  }
  const tips = twigs.tips.filter((_, i) => rnd(i, 86) < crown.share)
  crown.inks.forEach((ink, k) => {
    const shown = tips.filter((_, i) => k === 0 || i % (k + 1) === 0)
    to.rounds(22 + k, ink, ...shown.map((tip, i) => ({ x: tip.x - k * tip.size * 0.16 + (rnd(i, 87) - 0.5) * 5, up: tip.up + k * tip.size * 0.2, r: Math.max(3, tip.size * crown.size * (1 - k * 0.28)) })))
  })
}


// A cypress: a tall flame, lit down its left side.
function cypress(to: Sheet, x: number, tall: number): void {
  const up = lawnY(x) - 4
  const wide = tall * 0.13
  const flame = (w: number, t: number, dx: number): string => `M${n1(x + dx)} ${n1(-up - t)}C${n1(x + dx + w * 0.9)} ${n1(-up - t * 0.66)} ${n1(x + dx + w * 1.15)} ${n1(-up - t * 0.2)} ${n1(x + dx + w * 0.5)} ${n1(-up - 5)}h${n1(-w)}C${n1(x + dx - w * 1.15)} ${n1(-up - t * 0.2)} ${n1(x + dx - w * 0.9)} ${n1(-up - t * 0.66)} ${n1(x + dx)} ${n1(-up - t)}z`
  to.add(18, 'wood', box(x - 2, up, 4, 8))
  to.add(18, 'pine1', flame(wide, tall, 0))
  to.add(19, 'pine0', flame(wide * 0.52, tall * 0.9, -wide * 0.3))
}

// A stone pine: a bare stem that forks high and carries its flat crown like a tray.
function stonePine(to: Sheet, { x, tall, seed }: Tree, sky: Sky): void {
  const up = lawnY(x) - 6
  const reach = tall * 0.44
  const top = up + tall * 0.8
  to.draw(20, 'wood', { wide: tall * 0.042 }, `M${n1(x)} ${n1(-up)}Q${n1(x - tall * 0.05)} ${n1(-up - tall * 0.3)} ${n1(x + tall * 0.02)} ${n1(-up - tall * 0.52)}`)
  to.draw(20, 'wood', { wide: tall * 0.022 }, ...[-0.75, -0.3, 0.25, 0.7].map(k => `M${n1(x + tall * 0.02)} ${n1(-up - tall * 0.5)}Q${n1(x + k * reach * 0.35)} ${n1(-up - tall * 0.66)} ${n1(x + k * reach)} ${n1(-top)}`))
  const pads = times(9, i => {
    const k = (i / 8) * 2 - 1

    return { px: x + k * reach, pu: top + (1 - k * k) * tall * 0.1 + (rnd(seed + i, 88) - 0.5) * 6, r: tall * (0.11 + 0.05 * (1 - k * k)) }
  })
  to.add(22, 'pine1', ...pads.map(({ px, pu, r }) => oval(px, pu, r * 1.25, r * 0.62)))
  to.add(23, 'pine0', ...pads.map(({ px, pu, r }) => oval(px - r * 0.15, pu + r * 0.24, r, r * 0.38)))
  if (isWhite(sky)) to.add(24, 'sand1', ...pads.map(({ px, pu, r }) => oval(px, pu + r * 0.45, r * 0.85, r * 0.16)))
}

// A fir, taller than the rest: its skirts one over another, lit down the left side, and snow on each.
function bigFir(to: Sheet, x: number, tall: number, isSnowed: boolean): void {
  const up = lawnY(x) - 6
  to.add(17, 'sand2', oval(x + tall * 0.1, up - 2, tall * 0.22, tall * 0.03))
  to.add(18, 'wood', box(x - tall * 0.022, up, tall * 0.044, tall * 0.14))
  const skirts = 6
  times(skirts, i => {
    const foot = up + tall * (0.1 + (0.9 * i) / skirts * 0.86)
    const half = tall * 0.215 * (1 - (i / skirts) * 0.8)
    const high = (tall / skirts) * 1.45
    const layer = 19 + i * 0.1
    const fringe = times(4, k => `l${n1(-half * 0.25)} ${k % 2 === 0 ? n1(-high * 0.1) : n1(high * 0.1)}`).join('')
    to.add(layer, 'pine1', `M${n1(x)} ${n1(-foot - high)}q${n1(half * 0.3)} ${n1(high * 0.62)} ${n1(half)} ${n1(high)}${fringe}${fringe}q${n1(half * 0.7)} ${n1(-high * 0.38)} ${n1(half)} ${n1(-high)}z`)
    to.add(layer + 0.02, 'pine0', `M${n1(x)} ${n1(-foot - high)}q${n1(-half * 0.3)} ${n1(high * 0.62)} ${n1(-half)} ${n1(high)}l${n1(half * 0.55)} ${n1(-high * 0.16)}z`)
    if (isSnowed) to.add(layer + 0.03, 'sand1', `M${n1(x)} ${n1(-foot - high)}q${n1(-half * 0.3)} ${n1(high * 0.62)} ${n1(-half)} ${n1(high)}q${n1(half * 0.66)} ${n1(-high * 0.3)} ${n1(half)} ${n1(-high * 0.62)}q${n1(half * 0.24)} ${n1(high * 0.2)} ${n1(half * 0.55)} ${n1(high * 0.24)}q${n1(-half * 0.4)} ${n1(-high * 0.3)} ${n1(-half * 0.55)} ${n1(-high * 0.62)}z`)
  })
}
// A poplar, which loses its leaves: bare, it is a broom of twigs.
function poplar(to: Sheet, x: number, tall: number, sky: Sky): void {
  const up = lawnY(x) - 4
  to.draw(18, 'wood', { wide: 4 }, `M${x} ${n1(-up)}v${n1(-tall * 0.9)}`)
  to.draw(18, 'wood', { wide: 1.4 }, ...times(16, i => {
    const foot = up + tall * (0.16 + i * 0.045)
    const way = i % 2 === 0 ? 1 : -1

    return `M${x} ${n1(-foot)}q${n1(way * tall * 0.05)} ${n1(-tall * 0.06)} ${n1(way * tall * 0.055 * (1 - i / 22))} ${n1(-tall * 0.2)}`
  }))
  const crown = isWhite(sky) ? undefined : CROWN[sky.season ?? 'summer']
  if (crown === undefined) return
  const [low, , high] = sky.season === 'spring' ? (['leaf1', 'leaf0', 'leaf0'] as const) : crown.inks
  const flame = (w: number, t: number, dx: number): string => `M${n1(x + dx)} ${n1(-up - t)}C${n1(x + dx + w)} ${n1(-up - t * 0.7)} ${n1(x + dx + w * 1.1)} ${n1(-up - t * 0.34)} ${n1(x + dx + w * 0.3)} ${n1(-up - t * 0.14)}h${n1(-w * 0.6)}C${n1(x + dx - w * 1.1)} ${n1(-up - t * 0.34)} ${n1(x + dx - w)} ${n1(-up - t * 0.7)} ${n1(x + dx)} ${n1(-up - t)}z`
  to.add(19, low, flame(tall * 0.12, tall, 0))
  to.add(20, high, flame(tall * 0.06, tall * 0.92, -tall * 0.035))
}
// A clipped hedge of round bushes.
function bushes(to: Sheet, x: number, count: number, r: number, isSnowed: boolean): void {
  const all = times(count, i => ({ x: x + (i - (count - 1) / 2) * r * 1.3, up: lawnY(x) + r * 0.3, r: r * (0.86 + rnd(i + x, 89) * 0.3) }))
  to.rounds(18, 'pine1', ...all)
  to.rounds(19, 'pine0', ...all.map(one => ({ x: one.x - r * 0.2, up: one.up + r * 0.26, r: one.r * 0.62 })))
  if (isSnowed) to.add(20, 'sand1', ...all.map(one => oval(one.x - r * 0.1, one.up + r * 0.72, one.r * 0.66, r * 0.2)))
}

// The ones that frame the chat stand beside the message box on both computers (its sides are at 382 and 1406 on a
// MacBook, at 523 and 1290 on the Windows laptop); the rest wait behind the chat list and out past a narrower window.
const LEAFY: readonly Tree[] = [{ x: 312, tall: 262, seed: 3, lean: -0.05 }, { x: 1488, tall: 236, seed: 11, lean: 0.06 }, { x: 2010, tall: 290, seed: 17, lean: 0.05 }]
const SLIM = [[168, 176], [204, 138], [1590, 184], [1630, 150], [2230, 170]] as const
const PINES: readonly Tree[] = [{ x: 70, tall: 226, seed: 5 }, { x: 1790, tall: 236, seed: 7 }, { x: 2390, tall: 220, seed: 9 }, { x: 2640, tall: 240, seed: 13 }]
const LOW_SPOTS = [[70, 5, 20], [186, 4, 15], [1606, 5, 17], [1790, 5, 22], [2230, 4, 18], [2420, 6, 22]] as const

/** What grows in each place's park: `leafy` trees frame the chat in most, or stone pines, firs or palms; `slim` ones
 *  stand behind the chat list; `low` is a hedge where no tall ones are. */
type Planting = { frame: 'leafy' | 'pine' | 'fir' | 'palm'; slim: 'cypress' | 'fir' | 'poplar' | 'none'; far: 'pine' | 'fir' | 'bush' | 'palm' | 'none' }
const MILD: Planting = { frame: 'leafy', slim: 'cypress', far: 'pine' }
const TEMPERATE: Planting = { frame: 'leafy', slim: 'none', far: 'bush' }
const PLANTED: Partial<Record<Where, Planting>> = {
  ankara: { frame: 'leafy', slim: 'poplar', far: 'fir' },
  izmir: { frame: 'palm', slim: 'cypress', far: 'pine' },
  london: TEMPERATE, newyork: TEMPERATE, berlin: { ...TEMPERATE, slim: 'fir' }, paris: { ...TEMPERATE, slim: 'cypress' },
  sanfrancisco: { frame: 'pine', slim: 'cypress', far: 'bush' },
  tokyo: { frame: 'leafy', slim: 'none', far: 'pine' },
  mountain: { frame: 'fir', slim: 'fir', far: 'fir' }, north: { frame: 'fir', slim: 'fir', far: 'fir' },
  plain: { frame: 'leafy', slim: 'poplar', far: 'bush' },
  desert: { frame: 'palm', slim: 'none', far: 'palm' },
}
const plantingOf = (sky: Sky): Planting => PLANTED[sky.where ?? 'coast'] ?? MILD
function planted(to: Sheet, sky: Sky): string {
  const { frame, slim, far } = plantingOf(sky)
  const isSnowed = isWhite(sky)
  const alone: string[] = []
  const still = (x: number, tall: number, lean: number): number => alone.push(palm(x, lawnY(x) - 10, tall, lean))
  for (const [x, tall] of SLIM) {
    if (slim === 'cypress') cypress(to, x, tall)
    if (slim === 'fir') bigFir(to, x, tall * 0.94, isSnowed)
    if (slim === 'poplar') poplar(to, x, tall * 1.16, sky)
  }
  for (const tree of PINES) {
    if (far === 'pine') stonePine(to, tree, sky)
    if (far === 'fir') bigFir(to, tree.x, tree.tall, isSnowed)
    if (far === 'palm') still(tree.x, tree.tall * 0.62, tree.seed % 4 === 1 ? 0.8 : -0.6)
  }
  if (far === 'bush') for (const [x, count, r] of LOW_SPOTS) bushes(to, x, count, r, isSnowed)
  for (const tree of LEAFY) {
    if (frame === 'leafy') leafy(to, tree, sky)
    if (frame === 'pine') stonePine(to, { ...tree, tall: tree.tall * 0.86 }, sky)
    if (frame === 'fir') bigFir(to, tree.x, tree.tall * 0.95, isSnowed)
    if (frame === 'palm') still(tree.x, tree.tall * 0.72, tree.seed === 11 ? 0.7 : -0.7), still(tree.x + (tree.seed === 11 ? 62 : -66), tree.tall * 0.5, tree.seed === 11 ? -0.5 : 0.6)
  }

  return alone.join('')
}

// --- What people put there. ---

const LAMPS = [250, 566, 882, 1232, 1548, 1864, 2180, 2496] as const
const LAMP = { tall: 104 }
function lampPost(to: Sheet, x: number, sky: Sky): void {
  const up = lawnY(x) + 5
  const top = up + LAMP.tall
  to.add(26, 'iron', box(x - 5, up, 10, 4), box(x - 3.2, up + 4, 6.4, 10), box(x - 1.4, up + 14, 2.8, LAMP.tall - 14), box(x - 2.6, up + 40, 5.2, 2), box(x - 4.5, top, 9, 2), spire(x, top + 16, 15, 7), box(x - 0.7, top + 22, 1.4, 4))
  to.add(27, isLampLit(sky) ? 'lamp' : 'sky3', `M${x - 3.5} ${n1(-top - 2)}l-2.5-14h12l-2.5 14z`)
  if (isWhite(sky)) to.add(28, 'sand1', spire(x, top + 19, 10, 5))
}
function bench(to: Sheet, x: number, sky: Sky): void {
  const up = lawnY(x) + 1
  to.add(26, 'iron', ...[-24, 20].flatMap(dx => [box(x + dx, up, 3, 15), box(x + dx - 1, up, 6, 2), box(x + dx, up + 15, 2.4, 17)]))
  to.add(27, 'roof', box(x - 29, up + 13, 58, 3.4), box(x - 28, up + 20, 56, 3.2), box(x - 28, up + 25.5, 56, 3.2))
  if (isWhite(sky)) to.add(28, 'sand1', `M${x - 29} ${n1(-up - 16)}q29-9 58 0z`, `M${x - 28} ${n1(-up - 28.5)}q28-5 56 0z`)
}
const BENCHES = [700, 1110, 1690, 2100] as const

// The railing along the quay, between its stone posts.
function railing(to: Sheet, isSnowed: boolean): void {
  const at = (x: number): number => lawnY(x) + WALK - 1
  const posts = times(WIDE / 158, i => i * 158 + 92)
  to.add(12, 'stone1', ...posts.map(x => box(x - 4.5, at(x), 9, 21)))
  to.add(13, 'stone0', ...posts.flatMap(x => [box(x - 4.5, at(x), 5, 21), box(x - 6, at(x) + 21, 12, 3.4)]))
  for (const up of [5, 16.5]) to.draw(11, 'iron', { wide: 1.7 }, edge(WALK - 1 + up))
  // Its bars are one stroke as thick as they are long, in pieces.
  to.draw(11, 'iron', { wide: 11.5, dash: '1 10' }, edge(WALK - 1 + 10.75))
  if (isSnowed) to.add(14, 'sand1', ...posts.map(x => `M${x - 6.5} ${n1(-at(x) - 24)}q6.5-7 13 0z`))
}

// --- Where no town is: a fence of split rails, and stones. ---

const ROCKS = [[470, 118, 30], [1196, 142, 22], [1340, 96, 34], [226, 64, 40], [1730, 110, 36], [2120, 150, 30], [2560, 90, 44]] as const
function rocks(to: Sheet, isSnowed: boolean): void {
  for (const [x, up, r] of ROCKS) {
    to.add(9, 'sand2', oval(x + r * 0.2, up - r * 0.06, r * 1.25, r * 0.2))
    to.add(10, 'stone1', `M${x - r} ${-up}l${n1(r * 0.24)} ${n1(-r * 0.5)} ${n1(r * 0.5)} ${n1(-r * 0.3)} ${n1(r * 0.6)} ${n1(r * 0.12)} ${n1(r * 0.5)} ${n1(r * 0.34)} ${n1(r * 0.16)} ${n1(r * 0.34)}z`)
    to.add(10.1, isSnowed ? 'sand1' : 'stone0', `M${x - r} ${-up}l${n1(r * 0.24)} ${n1(-r * 0.5)} ${n1(r * 0.5)} ${n1(-r * 0.3)} ${n1(r * 0.6)} ${n1(r * 0.12)} ${n1(-r * 0.5)} ${n1(r * 0.16)} ${n1(-r * 0.36)} ${n1(r * 0.52)}z`)
  }
}
const FENCE = { every: 86, tall: 30 }
function fence(to: Sheet, isSnowed: boolean): void {
  const posts = times(WIDE / FENCE.every, i => i * FENCE.every + 30)
  const at = (x: number): number => lawnY(x) - 2
  for (const up of [12, 23]) to.draw(25, 'wood', { wide: 3.4 }, ...posts.map((x, i) => `M${x} ${n1(-at(x) - up - (i % 3))}L${x + FENCE.every} ${n1(-at(x + FENCE.every) - up + (i % 2))}`))
  to.add(25.1, 'wood', ...posts.map((x, i) => box(x - 3, at(x), 6, FENCE.tall + (i % 3) * 2)))
  to.add(25.2, isSnowed ? 'sand1' : 'roof', ...posts.map((x, i) => box(x - 3, at(x) + FENCE.tall + (i % 3) * 2 - 1, 6, isSnowed ? 4 : 1.6)))
  if (isSnowed) to.draw(25.2, 'sand1', { wide: 2.2 }, ...posts.map((x, i) => `M${x + 5} ${n1(-at(x) - 25 - (i % 3))}L${x + FENCE.every - 5} ${n1(-at(x + FENCE.every) - 25 + (i % 2))}`))
}

// --- The lawn. ---

// A piece of the park this wide is drawn once and laid along the window, over and over.
const laid = (id: string, { wide, tall }: { wide: number; tall: number }, drawn: string): string =>
  `<pattern id="${id}" width="${wide}" height="${tall}" patternUnits="userSpaceOnUse" y="${-tall}">${`<g transform="translate(0,${tall})">${drawn}</g>`}</pattern><rect y="${-tall}" width="${WIDE}" height="${tall}" fill="url(#${id})"/>`
const TURF = { wide: 1320, tall: 196 }

// What lies on the grass by the season: tufts always; flowers in spring and summer, leaves in autumn.
function lawn(sky: Sky): string {
  const to = sheet()
  const isSnowed = isWhite(sky)
  const spot = (i: number, salt: number): { x: number; up: number; near: number } => {
    const near = rnd(i, salt + 1) ** 0.8

    return { x: 12 + rnd(i, salt) * (TURF.wide - 24), up: 182 - near * 174, near }
  }
  const tuft = ({ x, up, near }: ReturnType<typeof spot>): string => {
    const t = 4 + near * 7

    return `M${n0(x)} ${n0(-up)}l${n0(-t * 0.5)} ${n0(-t * 0.7)}m${n0(t * 0.6)} ${n0(t * 0.6)}v${n0(-t)}m${n0(t * 0.3)} ${n0(t)}l${n0(t * 0.5)} ${n0(-t * 0.7)}`
  }
  // The nearer half of them in a thicker stroke.
  const tufts = (ink: InkName, count: number, salt: number): void => times(count, i => spot(i, salt)).forEach(at => to.draw(6, ink, { wide: at.near > 0.5 ? 2.6 : 1.6 }, tuft(at)))
  tufts('sand2', isSnowed ? 24 : 78, 101)
  if (!isSnowed) tufts('sand1', 54, 104)
  if (isSnowed) to.add(5, 'sand1', ...times(15, i => spot(i, 107)).map(({ x, up, near }) => oval(Math.min(TURF.wide - 140, Math.max(140, x)), up, 46 + near * 90, 4 + near * 8)))
  else if (sky.season === 'spring') {
    const beds = times(90, i => spot(i, 110))
    for (const [k, ink] of (['roof', 'lamp', 'bloom'] as const).entries()) to.add(8, ink, ...beds.filter((_, i) => i % 3 === k).map(({ x, up, near }) => `M${n1(x - 1 - near * 1.5)} ${n1(-up - 5 - near * 7)}l${n1(1 + near * 1.5)} 2 ${n1(1 + near * 1.5)}-2v${n1(3 + near * 3)}q${n1(-1 - near * 1.5)} 3 ${n1(-2 - near * 3)} 0z`))
    to.draw(7, 'leaf1', { wide: 1.2 }, ...beds.map(({ x, up, near }) => `M${n1(x)} ${n1(-up)}v${n1(-2 - near * 4)}`))
  } else if (sky.season === 'summer') to.rounds(8, 'foam', ...times(54, i => spot(i, 113)).map(({ x, up, near }) => ({ x, up, r: 1 + near * 1.3 })))
  else {
    const fallen = times(sky.season === 'autumn' ? 124 : 20, i => spot(i, 116))
    for (const [k, ink] of (['roof', 'lamp', 'leaf0'] as const).entries()) fallen.filter((_, i) => i % 3 === k).forEach(({ x, up, near }, i) => to.draw(8, ink, { wide: near > 0.5 ? 3.4 : 2.2 }, `M${n0(x)} ${n0(-up)}h${n0(1 + near * 3 * (0.5 + rnd(i, 119)))}`))
  }

  return laid('b-turf', TURF, to.svg())
}

// Water that stands on the walk and the grass while it rains, the sky in it.
function puddles(to: Sheet): void {
  const at = [[330, 166, 44], [452, 190, 34], [340, 92, 58], [600, 26, 74], [764, 207, 34], [1184, 208, 40], [1450, 156, 46], [1440, 78, 52], [1130, 22, 66], [150, 70, 80], [1760, 120, 80], [2100, 60, 90]] as const
  to.add(9, 'sand2', ...at.map(([x, up, r]) => oval(x + 2, up - 1.5, r + 4, r * 0.1 + 3)))
  to.add(9.1, 'pool', ...at.map(([x, up, r]) => oval(x, up, r, r * 0.1 + 1.5)))
  to.draw(9.2, 'foam', { wide: 1.2, alpha: 0.6 }, ...at.map(([x, up, r]) => `M${n1(x - r * 0.5)} ${n1(-up - r * 0.03)}h${n1(r * 0.4)}m${n1(r * 0.2)} 2h${n1(r * 0.22)}`))
}

// The grass nearest the eye, dark along the window's foot, under the message box.
const BLADES = { wide: 690, tall: 44 }
const near = (isSnowed: boolean): string => {
  const blades = (salt: number, tall: number): string => times(BLADES.wide / 15, i => {
    const x = 4 + i * 15 + rnd(i, salt) * 6
    const t = tall * (0.5 + rnd(i, salt + 1) * 0.6)
    const lean = (rnd(i, salt + 2) - 0.5) * t * 0.9

    return `M${n0(x - 3)} 2q${n0(1 + lean * 0.2)} ${n0(-t * 0.7)} ${n0(3 + lean)} ${n0(-t)}q${n0(-lean * 0.3)} ${n0(t * 0.5)} ${n0(4 - lean)} ${n0(t)}z`
  }).join('').replace(/ -/g, '-')

  return laid('b-blades', BLADES, isSnowed ? `<path class="f-sand2" d="${blades(121, 17)}"/>` : `<path class="f-leaf2" d="${blades(121, 30)}"/><path class="f-sand2" d="${blades(125, 20)}"/>`)
}

/** The light the lamps throw on the walk and the grass, a pool under each. */
const lampLight = (): string =>
  `${outward('b-pool', [[0, 'lamp', 0.5], [0.5, 'lamp', 0.16], [1, 'lamp', 0]])}<g fill="url(#b-pool)">${LAMPS.map(x => `<circle cx="${x}" cy="${n1(-lawnY(x) - LAMP.tall - 15)}" r="44"/><ellipse cx="${x}" cy="${n1(-lawnY(x) - 2)}" rx="96" ry="20"/>`).join('')}</g>`

// From this share of the lawn's height down it is all one colour: the crabs' scene stands there in the same (foot-still.tsx).
const EVEN = 0.1
/** The line of foam where the strait laps at the quay. */
export const quayFoam = (): string => `<path class="s-foam b-tide" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="64 22 30 40 110 26" d="${edge(WALK + QUAY + 2)}"/>`
const GROUND = (): string => `${downward('b-sand', [[0, 'sand1'], [EVEN, 'sand0'], [1, 'sand0']])}<path fill="url(#b-sand)" d="${under(0)}"/>`
const isWetUnder = (sky: Sky): boolean => sky.weather === 'rain' || sky.weather === 'storm'

/** The park, from the quay to the window's foot. */
function park(sky: Sky): string {
  const isSnowed = isWhite(sky)
  const ground = sheet()
  if (isWetUnder(sky)) puddles(ground)
  railing(ground, isSnowed)
  const stands = sheet()
  const palms = planted(stands, sky)
  for (const x of LAMPS) lampPost(stands, x, sky)
  for (const x of BENCHES) bench(stands, x, sky)
  const walk = isSnowed ? 'sand1' : 'pave'

  return [
    `<path class="f-stone1" d="${under(WALK + QUAY)}"/><path class="f-${walk}" d="${under(WALK)}"/><path class="f-sand2" d="${under(1.5)}"/>`,
    GROUND(),
    lawn(sky),
    ground.svg(),
    palms,
    stands.svg(),
    isLampLit(sky) ? lampLight() : '',
    near(isSnowed),
  ].join('')
}
// A meadow down to the water, with its fence: no town keeps it.
function meadow(sky: Sky): string {
  const isSnowed = isWhite(sky)
  const ground = sheet()
  if (isWetUnder(sky)) puddles(ground)
  rocks(ground, isSnowed)
  const stands = sheet()
  fence(stands, isSnowed)
  const palms = planted(stands, sky)
  bench(stands, 700, sky)

  return [`<path class="f-shallow" d="${under(QUAY + 5)}"/><path class="f-stone1" d="${under(QUAY)}"/><path class="f-sand2" d="${under(3)}"/>`, GROUND(), lawn(sky), ground.svg(), palms, stands.svg(), near(isSnowed)].join('')
}
// The sand of an oasis: what the wind wrote on it, stones, reeds at the water's edge, and palms.
function oasis(sky: Sky): string {
  const ground = sheet()
  ground.draw(4, 'sand2', { wide: 1.8 }, ...times(64, i => {
    const [x, up, long] = [rnd(i, 131) * 2400, 14 + rnd(i, 132) * 160, 26 + rnd(i, 133) * 60]

    return `M${n0(x)} ${n0(-up)}q${n0(long * 0.25)} -4 ${n0(long * 0.5)} 0t${n0(long * 0.5)} 0`
  }))
  rocks(ground, isWhite(sky))
  const reeds = sheet()
  for (const [k, ink] of (['pine1', 'pine0'] as const).entries()) reeds.add(k, ink, ...times(46, i => {
    const x = (i % 2 === 0 ? 560 : 1290) + Math.floor(i / 2) * 9 + rnd(i, 134 + k) * 9 - (i % 3) * 160
    const tall = 18 + rnd(i, 135 + k) * 26

    return `M${n1(x)} ${n1(-lawnY(x) - 2)}q1 ${n1(-tall * 0.6)} ${n1((rnd(i, 136 + k) - 0.5) * 14)} ${n1(-tall)}q3 ${n1(tall * 0.5)} 3.6 ${n1(tall)}z`
  }))

  return [`<path class="f-shallow" d="${under(QUAY + 5)}"/><path class="f-sand2" d="${under(4)}"/>`, GROUND(), ground.svg(), things(sky, lawnY), planted(reeds, sky), reeds.svg()].join('')
}
/** The near shore where it is no beach, from the water to the window's foot: a park, a meadow or an oasis' sand. */
export function shoreFoot(sky: Sky): string {
  const ground = groundOf(sky)

  return ground === 'meadow' ? meadow(sky) : ground === 'sand' ? oasis(sky) : park(sky)
}
/** The tree that frames the chat there, alone for the panel's little picture, its foot at (0, 0). */
export function loneTree(sky: Sky): string {
  const to = sheet()
  const tree = { x: 1488, tall: 236, seed: 11, lean: 0.06 }
  const { frame } = plantingOf(sky)
  if (frame === 'leafy') leafy(to, tree, sky)
  if (frame === 'pine') stonePine(to, tree, sky)
  if (frame === 'fir') bigFir(to, tree.x, tree.tall, isWhite(sky))

  return `<g transform="translate(${-tree.x},${n1(lawnY(tree.x) - 8)})">${frame === 'palm' ? palm(tree.x, lawnY(tree.x) - 10, 170, -0.7) : to.svg()}</g>`
}

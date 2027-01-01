import { n0, rnd, slide } from './shore-draw'
import type { InkName } from './shore-ink'
import type { Sky, Wind } from './sun'

// The clouds of the backdrop (backdrop-scene.ts): heaps of discs on a flat foot, each lit in two tones from the sun's
// side. They go by in three depths, the far ones small, pale and slow. A depth is drawn once on a tile as wide as its
// round and laid along the whole window, so it is one thing that moves, and a wide window has clouds to its end.

const ROUND = 1700
// How long a round takes at each depth in still air, in seconds, and how much sooner the wind brings them.
const PACE = [900, 520, 300] as const
const HURRY: Record<Wind, number> = { 0: 1, 1: 0.55, 2: 0.26 }

type Tones = readonly [belly: InkName, body: InkName, lit: InkName]
const NEAR: Tones = ['belly', 'cloud', 'lit']
const FAR: Tones = ['farbelly', 'farcloud', 'farlit']

// The light comes from the upper left.
const SIDE = -0.6

function heap(wide: number, seed: number, tones: Tones): string {
  const count = Math.max(6, Math.round(wide / 26))
  const crown = 0.34 + rnd(seed, 1) * 0.32
  const discs = Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count
    const r = wide * (0.07 + 0.09 * Math.exp(-(((t - crown) / 0.24) ** 2))) * (0.82 + rnd(seed + i, 2) * 0.4)

    return { x: (t - 0.5) * wide * 0.86, y: -r * (0.55 + 0.35 * Math.exp(-(((t - crown) / 0.2) ** 2))), r }
  })
  // A disc, its lower part cut off at the cloud's foot.
  const disc = (x: number, y: number, r: number): string => {
    if (y + r <= 0) return `M${n0(x - r)} ${n0(y)}a${n0(r)} ${n0(r)} 0 1 1 ${n0(2 * r)} 0a${n0(r)} ${n0(r)} 0 1 1 ${n0(-2 * r)} 0z`
    const half = Math.sqrt(Math.max(0, r * r - y * y))

    return `M${n0(x - half)} 0A${n0(r)} ${n0(r)} 0 ${y < 0 ? 1 : 0} 1 ${n0(x + half)} 0z`
  }
  const d = (grow: number, dx: number, dy: number): string => discs.map(({ x, y, r }) => disc(x + dx * r, y + dy * r, r * grow)).join('')
  const [from, to] = [discs[0]?.x ?? 0, discs.at(-1)?.x ?? 0]
  const foot = `M${n0(from)} 0h${n0(to - from)}v${n0(-wide * 0.05)}h${n0(from - to)}z`

  return `<path class="f-${tones[0]}" d="${d(1, 0, 0)}${foot}"/><path class="f-${tones[1]}" d="${d(0.88, SIDE * 0.1, -0.16)}"/><path class="f-${tones[2]}" d="${d(0.72, SIDE * 0.2, -0.4)}"/>`
}

type Cloud = readonly [x: number, y: number, wide: number]
const FAIR: readonly (readonly Cloud[])[] = [[[140, 330, 120], [640, 372, 90], [1080, 318, 150], [1400, 360, 100]], [[250, 250, 210], [1010, 196, 250], [1420, 262, 180]], [[800, 96, 330], [180, 128, 240]]]
const CLOUDY: readonly (readonly Cloud[])[] = [[[120, 330, 150], [470, 372, 120], [820, 340, 140], [1180, 318, 170], [1500, 360, 110]], [[260, 244, 260], [690, 268, 190], [1060, 200, 300], [1480, 250, 210]], [[840, 104, 400], [230, 120, 340], [1380, 90, 300]]]
// A ceiling: heaps that overlap from end to end of the round and hang from over the window's top.
const LOW: readonly (readonly Cloud[])[] = [[[150, 300, 210], [520, 332, 180], [930, 306, 230], [1350, 326, 200]], [[180, 214, 420], [560, 190, 400], [960, 226, 440], [1330, 196, 420], [1560, 214, 260]], [[260, 104, 520], [700, 86, 480], [1130, 110, 540], [1470, 84, 440]]]

const kindOf = (sky: Sky): readonly (readonly Cloud[])[] | undefined => {
  if (sky.weather === 'fog') return undefined
  if (sky.weather === undefined || sky.weather === 'clear') return FAIR

  return sky.weather === 'cloudy' ? CLOUDY : LOW
}
const TILE = 460
// The ceiling's own edge, in scallops that add up to a round.
const ROOF = { tall: 44, deep: 30, scallops: [190, 130, 250, 160, 210, 120, 240, 170, 130] }

/** The clouds under `sky`, `seconds` placing them on their round; `name` leads their classes and ids. */
export function cloudsOf(sky: Sky, seconds: number, name = 'b-c'): { css: string; svg: string } {
  const layers = kindOf(sky)
  if (layers === undefined) return { css: '', svg: '' }
  const isLow = layers === LOW
  // By night a clear sky is the stars': the big near heaps stay away.
  const shown = layers.map((layer, depth) => (sky.phase === 'night' && layers === FAIR && depth === 2 ? [] : layer))
  const css: string[] = []
  const svg = shown.map((layer, depth) => {
    if (layer.length === 0) return ''
    const id = `${name}-${depth}`
    css.push(slide(`${name}${depth}`, ROUND, Math.round((PACE[depth] ?? 300) * HURRY[sky.wind ?? 0]), seconds))
    // A heap that reaches past the tile's side is drawn at its other side too, so the round has no seam.
    const heaps = layer.flatMap(([x, y, wide], i) => {
      const shape = heap(wide, x + i, depth === 0 ? FAR : NEAR)
      const at = [x, ...(x - wide / 2 < 0 ? [x + ROUND] : []), ...(x + wide / 2 > ROUND ? [x - ROUND] : [])]

      return at.map(left => `<g transform="translate(${left},${y})">${shape}</g>`)
    })
    // The ceiling is closed over its heaps: nothing of the sky shows between them and the window's top.
    const roof = isLow && depth === 2 ? `<path class="f-belly" d="M0 0h${ROUND}v${ROOF.tall}${ROOF.scallops.map(wide => `a${wide / 2} ${ROOF.deep} 0 0 1 ${-wide} 0`).join('')}z"/>` : ''

    return `<pattern id="${id}" width="${ROUND}" height="${TILE}" patternUnits="userSpaceOnUse">${roof}${heaps.join('')}</pattern><rect class="${name}${depth}" x="${-ROUND}" width="6000" height="${TILE - 1}" fill="url(#${id})"/>`
  })

  return { css: css.join(''), svg: svg.join('') }
}

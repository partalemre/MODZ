import { n0, rnd, slide } from './shore-draw'
import type { InkName } from './shore-ink'
import type { Sky, Wind } from './sun'

// The clouds of the backdrop (backdrop-scene.ts): heaps of discs on a flat foot, each lit in two tones from the sun's
// side. The far ones, small and pale, hang still; the two nearer rows go by before them as one. Each of the two is drawn
// once on a tile as wide as its round and laid along the whole window. Only one of them moves, since everything that
// moves and is as wide as the window is a layer the computer blends anew at every frame, and scrolling then stuttered.

const ROUND = 1700
// How far the moving clouds' tiles are laid: a round past a big window.
const REACH = 3200 + ROUND
// How long a round takes in still air, in seconds, and how much sooner the wind brings the clouds.
const PACE = 420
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

  return `<path class="f-${tones[0]}" d="${d(1, 0, 0)}${foot}"/><path class="f-${tones[1]}" d="${d(0.93, SIDE * 0.06, -0.17)}"/><path class="f-${tones[2]}" d="${d(0.7, SIDE * 0.26, -0.44)}"/>`
}

type Cloud = readonly [x: number, y: number, wide: number]
const FAIR: readonly (readonly Cloud[])[] = [[[140, 330, 120], [640, 372, 90], [1080, 318, 150], [1400, 360, 100]], [[250, 250, 210], [1010, 196, 250], [1420, 262, 180]], [[800, 96, 330], [180, 128, 240]]]
const CLOUDY: readonly (readonly Cloud[])[] = [[[120, 330, 150], [470, 372, 120], [820, 340, 140], [1180, 318, 170], [1500, 360, 110]], [[260, 244, 260], [690, 268, 190], [1060, 200, 300], [1480, 250, 210]], [[840, 104, 400], [230, 120, 340], [1380, 90, 300]]]
// A ceiling: three sheets of cloud one under another, each hanging from over the window's top in long soft swells; the
// nearest is the darkest and the lowest-lying edge the palest. As [how far down, how deep its swells are, their widths].
type Deck = readonly [down: number, deep: number, swells: readonly number[]]
const LOW: readonly Deck[] = [[296, 40, [210, 130, 320, 170, 90, 260, 140, 240, 140]], [196, 48, [300, 160, 110, 260, 190, 340, 120, 220]], [88, 52, [180, 340, 130, 240, 100, 290, 160, 260]]]
// The sheets in their tones: the farthest is nearly the sky itself.
const DECKS: readonly Tones[] = [['farbelly', 'farcloud', 'farlit'], ['cloud', 'farcloud', 'cloud'], ['belly', 'cloud', 'belly']]
// A sheet with its swells, and a paler one a little lower behind it, which shows as its lit hem.
const deckOf = ([down, deep, swells]: Deck, [body, , hem]: Tones): string => {
  const hung = (by: number, aside: number): string => `M0 0h${ROUND}v${down + by}${swells.map((_, i) => swells[(i + aside) % swells.length] ?? 0).map(wide => `a${n0(wide * 0.54)} ${n0(deep * (0.4 + wide / 420))} 0 0 1 ${-wide} 0`).join('')}z`

  return `<path class="f-${hem}" opacity=".55" d="${hung(13, 2)}"/><path class="f-${body}" d="${hung(0, 0)}"/>`
}

const isFair = (sky: Sky): boolean => sky.weather === undefined || sky.weather === 'clear'
// The far row's tile, and the nearer two's, whose clouds all hang over this line: clear of the town and the trees, so
// they may go by before the land (backdrop-scene.ts).
const TALL = { far: 460, near: 290 }
/** The clouds under `sky`, `seconds` placing them on their round; `name` leads their classes and ids. */
export function cloudsOf(sky: Sky, seconds: number, name = 'b-c'): { css: string; far: string; near: string } {
  if (sky.weather === 'fog') return { css: '', far: '', near: '' }
  const isLow = !isFair(sky) && sky.weather !== 'cloudy'
  // By night a clear sky is the stars': the big near heaps stay away.
  const shown = (isFair(sky) ? FAIR : CLOUDY).map((row, depth) => (sky.phase === 'night' && isFair(sky) && depth === 2 ? [] : row))
  const rows = shown.map((row, depth) => {
    const deck = LOW[depth]
    if (isLow && deck !== undefined) return deckOf(deck, DECKS[depth] ?? NEAR)
    // A heap that reaches past the tile's side is drawn at its other side too, so the round has no seam.
    const heaps = row.flatMap(([x, y, wide], i) => {
      const shape = heap(wide, x + i, depth === 0 ? FAR : NEAR)
      const at = [x, ...(x - wide / 2 < 0 ? [x + ROUND] : []), ...(x + wide / 2 > ROUND ? [x - ROUND] : [])]

      return at.map(left => `<g transform="translate(${left},${y})">${shape}</g>`)
    })

    return heaps.join('')
  })
  const laid = (id: string, { rect, tall }: { rect: string; tall: number }, drawn: string): string => `<pattern id="${id}" width="${ROUND}" height="${tall}" patternUnits="userSpaceOnUse">${drawn.replace(/ -/g, '-')}</pattern><rect ${rect} height="${tall - 1}" fill="url(#${id})"/>`
  const [far = '', ...near] = rows

  return {
    css: slide(name, ROUND, Math.round(PACE * HURRY[sky.wind ?? 0]), seconds),
    far: laid(`${name}-far`, { rect: 'width="100%"', tall: TALL.far }, far),
    near: laid(`${name}-near`, { rect: `class="${name}" x="${-ROUND}" width="${REACH}"`, tall: TALL.near }, near.join('')),
  }
}

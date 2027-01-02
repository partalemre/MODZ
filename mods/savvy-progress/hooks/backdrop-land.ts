import { loopIn, n1, onBeat, outward, times, rnd } from './shore-draw'
import type { InkName } from './shore-ink'
import { isDullOf } from './sky-palette'
import { isWhite } from './sun'
import type { Sky } from './sun'

// The land of the shore (backdrop-scene.ts): islands on the horizon, and a cape with a lighthouse, a village and what
// grows round it. Each rises out of the sea in one flat tone, and from every crest away from the light a shaded flank
// with a broken edge. Px: x from the window's left, heights up from its foot.

/** The horizon over the window's foot. */
export const SEA = 318

// How high a ridge stands over the sea, `t` of the way along it.
const ridge = (t: number, tall: number, seed: number): number => tall * Math.sin(Math.PI * Math.max(0, Math.min(1, t))) ** 0.7 * (0.62 + 0.24 * Math.sin(t * 7 + seed) + 0.14 * Math.sin(t * 17 + seed * 2))

type Isle = { x: number; wide: number; tall: number; seed: number; shade: InkName; lit: InkName }
const POINTS = 26
function isle({ x, wide, tall, seed, shade, lit }: Isle): string {
  const points = times(POINTS + 1, i => ({ x: x + (wide * i) / POINTS, h: ridge(i / POINTS, tall, seed) }))
  const isCrest = (i: number): boolean => i > 1 && i < POINTS - 1 && (points[i]?.h ?? 0) > (points[i - 1]?.h ?? 0) && (points[i]?.h ?? 0) >= (points[i + 1]?.h ?? 0)
  const flanks = points.flatMap((top, from) => {
    if (!isCrest(from)) return []
    let end = from
    while (end < POINTS && (points[end + 1]?.h ?? 0) <= (points[end]?.h ?? 0)) end += 1
    const fall = points.slice(from, end + 1).map(p => `L${n1(p.x)} ${n1(-SEA - p.h)}`).join('')
    const edge = [1, 0.7, 0.45, 0.2].map((k, i) => `L${n1(top.x + (i % 2 === 1 ? 1 : -0.3) * wide * 0.022 * (1 + k))} ${n1(-SEA - top.h * (1 - k))}`).join('')

    return [`M${n1(top.x)} ${n1(-SEA - top.h)}${fall}L${n1((points[end]?.x ?? 0) - (end < POINTS ? wide * 0.045 : 0))} ${-SEA}${edge}z`]
  })

  return `<path class="f-${lit}" d="M${points.map(p => `${n1(p.x)} ${n1(-SEA - p.h)}`).join('L')}z"/><path class="f-${shade}" d="${flanks.join('')}"/>`
}

const FAR: readonly Isle[] = [
  { x: 160, wide: 330, tall: 62, seed: 1.2, shade: 'isle0', lit: 'lit0' },
  { x: 720, wide: 260, tall: 40, seed: 4.1, shade: 'isle0', lit: 'lit0' },
  { x: 900, wide: 460, tall: 96, seed: 2.6, shade: 'isle1', lit: 'lit1' },
  { x: 1980, wide: 420, tall: 70, seed: 3.3, shade: 'isle0', lit: 'lit0' },
  { x: 2500, wide: 360, tall: 52, seed: 0.9, shade: 'isle0', lit: 'lit0' },
]
/** The islands on the horizon. */
export const isles = (): string => FAR.map(isle).join('')

const CAPE: Isle = { x: 1130, wide: 620, tall: 128, seed: 0.4, shade: 'isle2', lit: 'lit2' }
const onCape = (x: number): number => SEA + ridge((x - CAPE.x) / CAPE.wide, CAPE.tall, CAPE.seed)

/** Whether the lamps are lit: in the dark, and whenever the weather takes the light away. */
export const isLampLit = (sky: Sky): boolean => sky.phase === 'night' || sky.phase === 'dusk' || (isDullOf(sky.weather) && sky.weather !== 'overcast')

// The village's houses as [x, px down from the ridge, width, height], each under a gabled roof.
const HOUSES = [[1184, 12, 15, 10], [1206, 14, 18, 12], [1300, 42, 15, 10], [1322, 24, 20, 13], [1346, 34, 16, 11], [1364, 22, 24, 16]] as const
// What grows round it: [x, px down from the ridge, radius].
const TREES = [[1172, 8, 5], [1230, 6, 6], [1240, 10, 4.5], [1290, 20, 6], [1312, 12, 5], [1398, 22, 7], [1410, 26, 5], [1386, 46, 5], [1268, 44, 5]] as const
const TOWER = 1262


// Smoke from the two hearths that stand highest: puffs that rise one after another, lean with the wind and thin away.
const HEARTHS = [5, 1] as const
const SMOKE = { puffs: 3, seconds: 6 }
const smoke = (): string => {
  const tops = HEARTHS.map(house => {
    const [x, down, w, h] = HOUSES[house]

    return [x + w * 0.72, -(onCape(x) - down) - h - w * 0.42] as const
  })
  const pots = tops.map(([x, y]) => `M${n1(x - 2)} ${n1(y - 2)}h4v8h-4z`).join('')
  // The puffs that are as old as each other go up as one. Told on the path how they look: where nothing moves (the
  // panel's village) the first one alone hangs over its chimney.
  const puffs = times(SMOKE.puffs, i => `<path class="b-smoke s-lit" fill="none" stroke-width="8" stroke-linecap="round" opacity="${i === 0 ? 0.6 : 0}" style="animation-delay:-${i * (SMOKE.seconds / SMOKE.puffs)}s" d="${tops.map(([x, y]) => `M${n1(x)} ${n1(y - 6)}h0`).join('')}"/>`).join('')

  return `<path class="f-wood" d="${pots}"/>${puffs}`
}

// A windmill on the cape's far shoulder, its four sails turning with the wind.
const MILL = { x: 1440, tall: 34 }
const mill = (): string => {
  const sail = 'M-1 0V-25h9v19h-7z'

  return `<g transform="translate(${MILL.x},${n1(-onCape(MILL.x) + 4)})"><path class="f-house" d="M-8 0l3-${MILL.tall}h10l3 ${MILL.tall}z"/><path class="f-roof" d="M-7-${MILL.tall}q7-12 14 0z"/><g transform="translate(0,-${MILL.tall})"><g class="b-mill">${times(4, i => `<path class="f-sail" transform="rotate(${i * 90})" d="${sail}"/>`).join('')}</g><circle class="f-wood" r="2.4"/></g></g>`
}

function village(isLit: boolean, isSpring: boolean): string {
  const at = HOUSES.map(([x, down, w, h]) => ({ x, y: -(onCape(x) - down), w, h }))
  const walls = at.map(({ x, y, w, h }) => `M${x} ${n1(y)}v${-h}h${w}v${h}z`).join('')
  const roofs = at.map(({ x, y, w, h }) => `M${x - 3} ${n1(y - h)}l${w / 2 + 3} ${n1(-w * 0.42)}l${w / 2 + 3} ${n1(w * 0.42)}z`).join('')
  const panes = at.map(({ x, y, w, h }) => `M${n1(x + w * 0.3)} ${n1(y - h + 4)}h4v5h-4z`).join('')
  const disc = (x: number, y: number, r: number): string => `M${n1(x - r)} ${n1(y)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`
  const trees = TREES.map(([x, down, r]) => ({ x, y: -(onCape(x) - down) - r * 0.6, r }))
  const crowns = trees.map(({ x, y, r }) => disc(x, y, r)).join('')
  const tops = trees.map(({ x, y, r }) => disc(x - r * 0.2, y - r * 0.25, n1Of(r * 0.66))).join('')

  return `<path class="f-leaf2" d="${crowns}"/><path class="f-${isSpring ? 'bloom' : 'leaf0'}" d="${tops}"/><path class="f-house" d="${walls}"/><path class="f-roof" d="${roofs}"/>${isLit ? `<path class="b-panes f-lamp" d="${panes}"/>` : ''}`
}
const n1Of = (v: number): number => Math.round(v * 10) / 10

const BEAM_S = 12
/** A lighthouse's lamp where `at` stands: its round of light and the beam that turns, fainter by day. */
export const lampOf = (at: { x: number; up: number }, isLit: boolean): string =>
  `<linearGradient id="b-beam" x1="1" y1="0" x2="0" y2="0"><stop class="c-lamp" offset="0" stop-opacity=".62"/><stop class="c-lamp" offset="1" stop-opacity="0"/></linearGradient>${outward('b-lamp', [[0, 'lamp', 0.9], [1, 'lamp', 0]])}<g transform="translate(${n1(at.x)},${n1(-at.up)})"${isLit ? '' : ' opacity=".55"'}><path class="b-beam" fill="url(#b-beam)" d="M0-2L-640-54V46L0 2z"/><circle r="26" fill="url(#b-lamp)"/></g>`
/** The cape with its village and its lighthouse, what moves on it after what stands still. `isWorking`: Claude is at
 *  work, and the lamp is lit at any hour. */
export function cape(sky: Sky, isWorking: boolean): { still: string; live: string } {
  const isLit = isLampLit(sky)
  const y = -(onCape(TOWER) - 3)
  const at = (dy: number): string => n1(y - dy)
  const tower = `<path class="f-house" d="M${TOWER - 9} ${at(0)}l3-52h12l3 52z"/><path class="f-roof" d="M${TOWER - 8} ${at(17)}h16l-.7-12h-14.6zM${n1(TOWER - 6.6)} ${at(41)}h13.2l-.6-11h-12zM${TOWER - 7} ${at(64)}l7-9 7 9z"/><path class="f-${isLit || isWorking ? 'lamp' : 'sky3'}" d="M${TOWER - 5} ${at(52)}v-12h10v12z"/>`
  const beam = lampOf({ x: TOWER, up: onCape(TOWER) + 55 }, isLit)

  return { still: isle(CAPE) + village(isLit, sky.season === 'spring' && !isWhite(sky)) + tower, live: mill() + smoke() + (isLit || isWorking ? beam : '') }
}

// Palms on the sand: [x, height, which way it leans, and how far].
const PALMS = [[92, 120, 0.9], [150, 92, -0.5], [330, 104, 0.7], [1392, 88, 0.6], [1446, 126, -0.8], [1660, 110, 0.7], [2080, 120, -0.6], [2150, 92, 0.7]] as const
const FRONDS = [-168, -140, -112, -74, -44, -14, 14]
/** One palm, its foot `y` over the window's. `late`: how far into its sway it starts; none, and it stands still. */
export function palm(x: number, y: number, size: number, lean: number, late?: number): string {
  const [tx, ty] = [lean * size * 0.34, -size]
  const frond = (deg: number, k: number): string => {
    const a = (deg * Math.PI) / 180
    const long = size * (0.52 + 0.08 * (k % 2))
    const [ex, ey] = [Math.cos(a) * long, Math.sin(a) * long * 0.62 + long * 0.34]
    const [mx, my] = [Math.cos(a) * long * 0.55, Math.sin(a) * long * 0.9]

    return `M0 0Q${n1(mx)} ${n1(my - size * 0.07)} ${n1(ex)} ${n1(ey)}Q${n1(mx * 0.9)} ${n1(my + size * 0.1)} 0 0z`
  }
  const tone = (ink: InkName, from: number, to: number): string => `<path class="f-${ink}" d="${FRONDS.slice(from, to).map((deg, k) => frond(deg, from + k)).join('')}"/>`

  return `<g transform="translate(${x},${n1(-y)})"><ellipse class="f-sand2" cx="${n1(size * 0.2)}" cy="5" rx="${n1(size * 0.3)}" ry="4"/><path class="s-wood" fill="none" stroke-width="${n1(size * 0.07)}" stroke-linecap="round" d="M0 4Q${n1(lean * size * 0.02)} ${n1(-size * 0.6)} ${n1(tx)} ${n1(ty)}"/><g transform="translate(${n1(tx)},${n1(ty)})"><g${late === undefined ? '' : ` class="b-palm" style="animation-delay:-${n1(late)}s"`}>${tone('leaf2', 0, 3)}${tone('leaf1', 3, 5)}${tone('leaf0', 5, 7)}</g></g></g>`
}
/** The palms, their feet in the sand whose line is `sand`. */
export const palms = (sand: (x: number) => number): string => PALMS.map(([x, size, lean], i) => palm(x, sand(x) - 10, size, lean, onBeat(rnd(i, 61) * 4))).join('')

// A quarter turn of the mill's sails shows the same picture again.
const TURN = [6, 3, 2] as const
const DRIFT = [7, 20, 34] as const
// How long a palm's sway takes and how far it goes, by the wind.
const SWAY = [{ seconds: 5, deg: 3 }, { seconds: 3, deg: 6 }, { seconds: 2, deg: 10 }] as const
/** The land's loops. */
export function landCss(sky: Sky, seconds: number): string {
  const sway = SWAY[sky.wind ?? 0] ?? SWAY[0]

  const wind = sky.wind ?? 0

  return `.b-mill{${loopIn('b-mill', TURN[wind] ?? 6, 1)}}@keyframes b-mill{to{transform:rotate(90deg)}}.b-smoke{opacity:0;${loopIn('b-smoke', SMOKE.seconds, 2)}}@keyframes b-smoke{0%{opacity:.75;transform:none}50%{opacity:.5;transform:translate(${DRIFT[wind]}px,-17px)}100%{opacity:0;transform:translate(${n1((DRIFT[wind] ?? 7) * 2.4)}px,-32px)}}
.b-palm{${loopIn('b-palm', sway.seconds, 2)}}@keyframes b-palm{50%{transform:rotate(${sway.deg}deg)}}
.b-beam{${loopIn('b-beam', BEAM_S, 4, seconds)}}@keyframes b-beam{0%,100%{transform:scaleX(1);opacity:.9}25%{transform:scaleX(.02);opacity:.5}50%{transform:scaleX(-1);opacity:.9}75%{transform:scaleX(-.02);opacity:.5}}
`
}

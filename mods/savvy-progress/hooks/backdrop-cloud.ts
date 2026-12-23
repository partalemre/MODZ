import { isDullOf } from './sky-palette'
import { rnd } from './strip-land'
import type { Sky, Wind } from './sun'
import type { Weather } from './weather'

// The clouds behind the chat (backdrop-sky.ts): each is a heap of soft puffs, light on top and shaded below, with a
// flat foot, as a fair day's are; high streaks far over them; and for a dull sky a ceiling of the same puffs in two
// depths, one moving over the other. The harder it blows the faster they go and the longer they are drawn out. A
// cloud is still inside: only its whole group moves, so a frame has a handful of things to move, whatever is in them.

export const W = 1600

// Where a puff's colour comes from: `lit` its top, `shade` its foot, `dark` a storm's (sky-palette.ts names the inks).
const puffDef = (id: string, cls: string): string =>
  `<radialGradient id="${id}"><stop class="${cls}" offset="0"/><stop class="${cls}" offset=".45" stop-opacity=".82"/><stop class="${cls}" offset=".78" stop-opacity=".28"/><stop class="${cls}" offset="1" stop-opacity="0"/></radialGradient>`
export const cloudDefs = puffDef('b-puff-lit', 'b-ct') + puffDef('b-puff-body', 'b-cloud') + puffDef('b-puff-shade', 'b-cb') + puffDef('b-puff-deck', 'b-deck') + puffDef('b-puff-dark', 'b-storm')

type Puff = { x: number; y: number; r: number; ink: 'lit' | 'body' | 'shade' | 'deck' | 'dark' }
const puffSvg = ({ x, y, r, ink }: Puff): string => `<circle cx="${Math.round(x)}" cy="${Math.round(y)}" r="${Math.round(r)}" fill="url(#b-puff-${ink})"/>`

// A cumulus `wide` across, its foot at (0, 0): shaded puffs along the foot, the body heaped over them with its two or
// three heads wherever the seed puts them, and lit tops a little to the left, where the light is in every layout.
function cumulus(wide: number, seed: number): Puff[] {
  const count = Math.max(5, Math.round(wide / 30))
  const crown = 0.3 + rnd(seed, 60) * 0.4
  const heap = Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count
    const rim = Math.sqrt(Math.sin(Math.PI * t))
    const head = Math.exp(-(((t - crown) / 0.2) ** 2))
    const r = wide * (0.075 + 0.05 * rim + 0.05 * head) * (0.75 + rnd(seed + i, 62) * 0.5)

    return { x: (t - 0.5) * wide * 0.9, y: -r * 0.7 - wide * (0.04 * rim + 0.075 * head * (0.7 + rnd(seed + i, 64) * 0.6)), r: r * 1.12 }
  })

  return [
    ...heap.map(({ x, r }): Puff => ({ x: x * 1.05, y: -r * 0.5, r: r * 1.05, ink: 'shade' })),
    ...heap.map((puff): Puff => ({ ...puff, ink: 'body' })),
    ...heap.map(({ x, y, r }): Puff => ({ x: x - r * 0.18, y: y - r * 0.32, r: r * 0.66, ink: 'lit' })),
  ]
}

// Under a dull sky's ceiling hangs scud: torn low cloud in the ceiling's own grey, long and flat, with no lit side.
const scudOf = (wide: number, seed: number, ink: 'shade' | 'dark'): Puff[] =>
  cumulus(wide, seed).filter(puff => puff.ink !== 'lit').map(puff => ({ ...puff, y: puff.y * 0.55, ink }))

/** A drifting cloud: its place as a share of the width, its foot's height, how wide it is. */
type Drift = readonly [at: number, y: number, wide: number]
// A fair day keeps three clouds, at dawn and dusk two; a cloudy one more and bigger; under a deck, low scud.
const DRIFTS: Record<'fair' | 'low' | 'cloudy' | 'scud', readonly Drift[]> = {
  fair: [[0.1, 190, 190], [0.5, 130, 240], [0.8, 250, 160]],
  low: [[0.26, 250, 230], [0.7, 180, 190]],
  cloudy: [[0.03, 180, 330], [0.27, 285, 240], [0.48, 150, 400], [0.72, 255, 300], [0.9, 140, 230]],
  scud: [[0.1, 350, 420], [0.46, 390, 520], [0.8, 340, 380]],
}

// How long a cloud takes to cross the window and come round again: slow enough to sit under words. The nearer a
// cloud hangs (the lower it is drawn), the faster it goes, so the sky has depth; the wind hurries them all.
export const CROSS_S = 240
const DEPTH = { base: 1.4, per: 520 }
const HURRY: Record<Wind, number> = { 0: 1, 1: 0.55, 2: 0.3 }
const roundOf = (y: number, wind: Wind): number => Math.round(CROSS_S * (DEPTH.base - y / DEPTH.per) * HURRY[wind])
// How far the wind draws a cloud out.
const DRAWN: Record<Wind, string> = { 0: '', 1: ' scale(1.14 .92)', 2: ' scale(1.34 .78)' }

// A cloud drifts right, leaves the window and comes back in from the left to where it is drawn: its resting place.
// The step back happens in one stroke while it is out of sight on both sides. It goes a pixel at a time: that is as
// smooth to the eye at this pace, and a cloud is painted a few times a second rather than at every frame. `seconds`: the clock, which places it
// on its own round.
type Timing = { seconds: number; name: string; wind: Wind; puffs: (wide: number, seed: number) => Puff[] }
function drift([at, y, wide]: Drift, i: number, timing: Timing): { css: string; svg: string } {
  const x = Math.round(W * at)
  // The puffs reach past the cloud's own width on each side, and the wind draws them out: all of it steps out of sight.
  const reach = Math.round(wide * 0.95)
  const width = 2 * reach
  const out = (((W - x) / (W + width)) * 100).toFixed(2)
  const name = `${timing.name}${i}`
  const stride = `animation-timing-function:steps(${W - x},end)`
  const back = `animation-timing-function:steps(${x + width},end)`
  const round = roundOf(y, timing.wind)

  return {
    css: `.${name}{animation:${name} ${round}s linear -${timing.seconds % round}s infinite}@keyframes ${name}{0%{${stride}}${out}%{transform:translateX(${W - x}px);animation-timing-function:steps(1,end)}${(Number(out) + 0.01).toFixed(2)}%{transform:translateX(${-x - width}px);${back}}}`,
    svg: `<g class="${name}"><g transform="translate(${x + reach},${y})${DRAWN[timing.wind]}">${timing.puffs(wide, i * 7 + Math.round(wide)).map(puffSvg).join('')}</g></g>`,
  }
}

const FAIR: Record<Sky['phase'], readonly Drift[]> = { night: [], day: DRIFTS.fair, dawn: DRIFTS.low, dusk: DRIFTS.low }
const BY_WEATHER: Partial<Record<Weather, readonly Drift[]>> = { clear: [], fog: [], cloudy: DRIFTS.cloudy }

/** The drifting clouds of `sky`: their css and their drawing, placed on their rounds by the clock `seconds`; `name` leads their classes. */
export function cloudsOf(sky: Sky, seconds: number, name = 'b-c'): { css: string; svg: string } {
  const { weather, wind = 0 } = sky
  const isDull = isDullOf(weather)
  const puffs = isDull ? (wide: number, seed: number) => scudOf(wide, seed, weather === 'storm' ? 'dark' : 'shade') : cumulus
  const places = (weather === undefined ? undefined : BY_WEATHER[weather]) ?? (isDull ? DRIFTS.scud : FAIR[sky.phase])
  const drawn = places.map((place, i) => drift(place, i, { seconds, name, wind, puffs }))

  return { css: drawn.map(one => one.css).join(''), svg: drawn.map(one => one.svg).join('') }
}

// High streaks of ice far over the clouds of a fair sky; they do not seem to move.
const WISPS = [[180, 90, 380, 13], [360, 112, 260, 9], [820, 66, 460, 14], [1030, 92, 340, 10], [1330, 140, 420, 13]] as const
const wispDef = '<radialGradient id="b-wisp"><stop class="b-ct" offset="0" stop-opacity=".3"/><stop class="b-ct" offset=".6" stop-opacity=".1"/><stop class="b-ct" offset="1" stop-opacity="0"/></radialGradient>'
/** The streaks high in a fair sky by day, at dawn and at dusk. */
export const wispsOf = (sky: Sky): string =>
  sky.phase === 'night' || isDullOf(sky.weather) ? '' : `${wispDef}<g transform="rotate(-4)">${WISPS.map(([x, y, w, h]) => `<ellipse cx="${x}" cy="${y + 40}" rx="${w / 2}" ry="${h}" fill="url(#b-wisp)"/>`).join('')}</g>`

// The ceiling of a dull sky: how low it hangs, how thick it is, by the weather.
const DECK: Partial<Record<Weather, { low: number; cls: string }>> = {
  overcast: { low: 230, cls: 'b-ceil' },
  fog: { low: 120, cls: 'b-ceil b-thin' },
  rain: { low: 260, cls: 'b-ceil' },
  snow: { low: 230, cls: 'b-ceil' },
  storm: { low: 310, cls: 'b-ceil b-dark' },
}
// Wider than the window by this much on each side, so its sway never shows its end.
const OVERHANG = 320
const ROWS = [{ every: 190, r: 210, up: 0.42, ink: 'deck' }, { every: 150, r: 130, up: 0.1, ink: 'shade' }] as const
// Each row sways on its own round, the nearer one faster; placed on it by the clock like the clouds.
const SWAY_S = [190, 120]

/** The ceiling a dull `weather` hangs under, its two rows swaying past each other; none for a fair sky. */
export function deckOf(weather: Weather | undefined, seconds = 0): string {
  const shape = weather === undefined ? undefined : DECK[weather]
  if (shape === undefined) return ''
  const isStorm = weather === 'storm'
  const row = ({ every, r, up, ink }: (typeof ROWS)[number], n: number): string => {
    const count = Math.ceil((W + 2 * OVERHANG) / every)
    const puffs = Array.from({ length: count }, (_, i) => {
      const size = r * (0.75 + rnd(i, 63 + n) * 0.5)

      return puffSvg({ x: -OVERHANG + (i + rnd(i, 65 + n) * 0.6) * every, y: shape.low * (1 - up) - size * 0.55 - rnd(i, 67 + n) * 40, r: size, ink: isStorm ? 'dark' : ink })
    }).join('')
    const round = SWAY_S[n] ?? 0

    return `<g class="b-sway" style="animation-duration:${round}s;animation-delay:-${seconds % round}s">${puffs}</g>`
  }

  return `<g class="${shape.cls}"><linearGradient id="b-lid" x1="0" y1="0" x2="0" y2="1"><stop class="${isStorm ? 'b-storm' : 'b-deck'}" offset="0" stop-opacity=".8"/><stop class="${isStorm ? 'b-storm' : 'b-deck'}" offset="1" stop-opacity="0"/></linearGradient><rect width="${W}" height="${shape.low}" fill="url(#b-lid)"/>${ROWS.map(row).join('')}</g>`
}

export const cloudCss = `.b-thin{opacity:.55}
.b-sway{animation:b-sway 160s steps(180,end) infinite alternate}@keyframes b-sway{to{transform:translateX(-180px)}}
`

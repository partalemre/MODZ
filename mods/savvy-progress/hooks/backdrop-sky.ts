import { downward, fromFoot, loop, loopSlow, n1, rnd, times } from './shore-draw'
import { SEA } from './backdrop-land'

// The sky of the backdrop (backdrop-scene.ts) behind everything in it: its colours from the zenith to the horizon, and by
// night the stars.

// The colours meet the sea whatever the window's height, so they are laid from the horizon up; past this much of them
// the zenith's goes on.
const TALL = 620
const BEYOND = 2600
export const wash = (): string =>
  `${downward('b-sky', [[0, 'sky0'], [0.42, 'sky1'], [0.78, 'sky2'], [1, 'sky3']])}${fromFoot(`<rect class="f-sky0" y="${-BEYOND}" width="100%" height="${BEYOND - SEA - TALL + 1}"/><rect y="${-SEA - TALL}" width="100%" height="${TALL + 1}" fill="url(#b-sky)"/>`)}`

const STARS = { count: 130, wide: 2600, tall: 440 }
// Every star is a stroke of no length, which a round cap makes a dot; the stars of a size are one path. A few bright
// ones carry a small cross of light, and these twinkle: they stand high enough to be drawn before the land, where what
// moves costs least (backdrop-scene.ts).
const SIZES = [{ width: 2, alpha: 0.5 }, { width: 2.6, alpha: 0.75 }, { width: 3.4, alpha: 0.9 }] as const
const BRIGHT = [[232, 96], [716, 70], [1180, 210], [1424, 112], [1990, 150]] as const
// Now and then a shooting star crosses the sky, for the round's last second. At rest, and with motion reduced, it is
// not seen.
const METEOR_S = 98
/** The stars of a clear night that stand still. */
export function stars(): string {
  const field = SIZES.map(({ width, alpha }, kind) => {
    const d = times(STARS.count, i => (i % SIZES.length === kind ? `M${n1(rnd(i, 3) * STARS.wide)} ${n1(rnd(i, 4) * STARS.tall)}h0` : '')).join('')

    return `<path stroke-width="${width}" opacity="${alpha}" d="${d}"/>`
  }).join('')

  return `<g class="b-star">${field}</g>`
}
/** The bright stars, which twinkle, and the shooting one, `seconds` placing it on its round. */
export const brightStars = (seconds: number): string =>
  `<g class="b-star"><path class="b-tw" stroke-width=".9" opacity=".7" d="${BRIGHT.map(([x, y]) => `M${x - 6} ${y}h12M${x} ${y - 6}v12`).join('')}"/><path class="b-meteor" style="animation-delay:-${seconds % METEOR_S}s" stroke-width="2.2" d="M560 110l46-18"/></g>`

export const skyCss = `.b-star{fill:none;stroke:#fff;stroke-linecap:round}
.b-tw{${loopSlow('b-tw', 6, 2)}}@keyframes b-tw{50%{opacity:.2}}
.b-meteor{opacity:0;${loop('b-meteor', METEOR_S)}}@keyframes b-meteor{0%,98.9%{opacity:0;transform:none;animation-timing-function:steps(1,end)}99%{opacity:.8;transform:none;animation-timing-function:linear}100%{opacity:0;transform:translate(-170px,66px)}}
`

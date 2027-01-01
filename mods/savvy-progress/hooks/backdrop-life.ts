import { loop, loopIn } from './shore-draw'
import type { InkName } from './shore-ink'
import type { Sky } from './sun'

// What flies over the shore (backdrop-scene.ts) besides the weather: gulls by day, and leaves torn loose by a strong wind,
// in autumn by any. Each moves as one group.

const isFair = (sky: Sky): boolean => sky.weather === undefined || sky.weather === 'clear' || sky.weather === 'cloudy'

// A loose flock: each bird a stroke, wings up in one drawing and down in the other, the two shown in turn.
const FLOCK = [[0, 0, 1], [-24, 11, 0.9], [-30, -9, 0.85], [-52, 20, 0.8], [-60, -2, 0.75], [-84, 9, 0.7]] as const
const wings = (up: number): string => FLOCK.map(([x, y, s]) => `M${(x - 8 * s).toFixed(1)} ${(y - up * s).toFixed(1)}Q${(x - 3 * s).toFixed(1)} ${(y - 1.5 - up * 0.4).toFixed(1)} ${x} ${y}Q${(x + 3 * s).toFixed(1)} ${(y - 1.5 - up * 0.4).toFixed(1)} ${(x + 8 * s).toFixed(1)} ${(y - up * s).toFixed(1)}`).join('')
const ROUND = 118
const birds = (seconds: number): string =>
  `<g class="b-birds s-bird" style="animation-delay:-${(seconds + 30) % ROUND}s"><path class="b-flapa" d="${wings(6)}"/><path class="b-flapb" d="${wings(-2)}"/></g>`

const LEAVES = [[0.06, 380, 7], [0.2, 620, 9], [0.34, 480, 6], [0.52, 700, 8], [0.7, 300, 7], [0.86, 560, 9]] as const
const LEAF_INKS: readonly InkName[] = ['roof', 'lamp', 'leaf1']
// A leaf crosses the window in seconds, so it moves four times in a beat (its way is in four stretches, each a round's steps).
const leaves = (): string => LEAVES.map(([late, y, seconds], i) => `<g class="b-leaf" style="${loopIn('b-leaf', seconds, 1, Math.round(late * seconds))}"><path class="f-${LEAF_INKS[i % LEAF_INKS.length] ?? 'roof'}" d="M0 ${y}q7-7 15 0q-8 6-15 0z"/></g>`).join('')

/** What flies in the picture's air under `sky`; the clock `seconds` places it on its way. */
export function flyers(sky: Sky, seconds: number): string {
  const wind = sky.wind ?? 0
  const flying = sky.phase !== 'night' && isFair(sky) && wind < 2 ? birds(seconds) : ''
  const isLeafy = sky.weather !== 'snow' && (wind === 2 || (wind === 1 && sky.season === 'autumn'))

  return flying + (isLeafy ? leaves() : '')
}

export const lifeCss = `.b-birds path{fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.b-birds{${loop('b-birds', ROUND)};transform:translate(-120px,270px)}
@keyframes b-birds{from{transform:translate(-120px,290px)}to{transform:translate(1980px,150px)}}
.b-flapa{animation:b-flap .667s steps(1,end) infinite}.b-flapb{opacity:0;animation:b-flap .667s steps(1,end) -.333s infinite}@keyframes b-flap{0%{opacity:1}50%{opacity:0}}
.b-leaf{opacity:0}@keyframes b-leaf{0%{transform:translate(-40px,0);opacity:0}25%{transform:translate(390px,-46px);opacity:.9}50%{transform:translate(820px,10px);opacity:.9}75%{transform:translate(1240px,28px);opacity:.8}100%{transform:translate(1660px,-20px);opacity:0}}
`

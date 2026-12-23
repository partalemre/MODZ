import { rnd } from './strip-land'
import type { Sky } from './sun'

// What lives in the sky and on the hills of the backdrop (backdrop-scene.ts) besides the weather: birds and, on a
// still fair day, a balloon; leaves torn loose by a strong wind; a hamlet on the middle hills whose windows light at
// dusk, a mill beside it that turns with the wind. Each moves as one group, or not at all.

const isFair = (sky: Sky): boolean => sky.weather === undefined || sky.weather === 'clear' || sky.weather === 'cloudy'

// A loose flock: each bird a stroke, wings up in one drawing and down in the other, the two shown in turn.
const FLOCK = [[0, 0, 1], [-24, 11, 0.9], [-30, -9, 0.85], [-52, 20, 0.8], [-60, -2, 0.75], [-84, 9, 0.7]] as const
const wings = (up: number): string => FLOCK.map(([x, y, s]) => `M${(x - 8 * s).toFixed(1)} ${(y - up * s).toFixed(1)}Q${(x - 3 * s).toFixed(1)} ${(y - 1.5 - up * 0.4).toFixed(1)} ${x} ${y}Q${(x + 3 * s).toFixed(1)} ${(y - 1.5 - up * 0.4).toFixed(1)} ${(x + 8 * s).toFixed(1)} ${(y - up * s).toFixed(1)}`).join('')
const ROUND = { birds: 83, balloon: 560 }
const birds = (seconds: number): string =>
  `<g class="b-birds" style="animation-delay:-${(seconds + 30) % ROUND.birds}s"><path class="b-flapa" d="${wings(6)}"/><path class="b-flapb" d="${wings(-2)}"/></g>`

const BALLOON = '<path fill="#E2725B" d="M0-46a25 25 0 0 1 25 25c0 14-13 24-19 34h-12c-6-10-19-20-19-34a25 25 0 0 1 25-25z"/><path fill="#F3D9A4" d="M0-46c7 0 11 11 11 25 0 13-5 24-8 34h-6c-3-10-8-21-8-34 0-14 4-25 11-25z"/><path stroke="#5B4636" fill="none" d="M-5 13l1 10M5 13l-1 10"/><rect x="-5" y="22" width="10" height="7" rx="1.5" fill="#7A5B45"/>'
const balloon = (seconds: number): string => `<g class="b-balloon" style="animation-delay:-${(seconds + 180) % ROUND.balloon}s"><g transform="translate(0,300)">${BALLOON}</g></g>`

const LEAVES = [[0.06, 380, 7], [0.2, 620, 9], [0.34, 480, 6.4], [0.52, 700, 8], [0.7, 300, 7.4], [0.86, 560, 8.6]] as const
const LEAF_INKS = ['#C98A4B', '#A9623F', '#D3AE5A']
const leaves = (): string => LEAVES.map(([late, y, seconds], i) => `<g class="b-leaf" style="animation-duration:${seconds}s;animation-delay:-${(late * seconds).toFixed(1)}s"><path fill="${LEAF_INKS[i % LEAF_INKS.length] ?? ''}" d="M0 ${y}q7-7 15 0q-8 6-15 0z"/></g>`).join('')

/** What flies in the picture's air under `sky`; the clock `seconds` places it on its way. */
export function flyers(sky: Sky, seconds: number): string {
  const wind = sky.wind ?? 0
  const isDay = sky.phase !== 'night'
  const flying = isDay && isFair(sky) && wind < 2 ? birds(seconds) : ''
  const floating = sky.phase === 'day' && isFair(sky) && wind === 0 ? balloon(seconds) : ''

  return flying + floating + (wind === 2 && sky.weather !== 'snow' ? leaves() : '')
}

// A hamlet: houses as [x, width, height] along the hill, each under a gabled roof, some with a chimney.
const HOUSES = [[0, 22, 15], [27, 17, 12], [49, 26, 19], [82, 18, 13], [105, 21, 15]] as const
const HAMLETS = [{ x: 610, salt: 91 }, { x: 1490, salt: 95 }, { x: 2360, salt: 99 }]
const MILL_AT = -58
const isLitAt = (sky: Sky): boolean => sky.phase === 'night' || sky.phase === 'dusk' || (!isFair(sky) && sky.weather !== 'overcast')
const TURN_S = [34, 13, 5]

/** The hamlets on the hills, `y` px up from the window's foot at `x`: dark shapes, their windows lit when it is dark. */
export function hamlets(sky: Sky, y: (x: number) => number): string {
  const lit = isLitAt(sky)
  const turn = TURN_S[sky.wind ?? 0] ?? 0

  return HAMLETS.map(({ x: at, salt }) => {
    const footOf = (x: number): number => Math.round(-y(x) + 4)
    const walls = HOUSES.map(([dx, w, h]) => `M${at + dx} ${footOf(at + dx)}v${-h}l${w / 2} ${-w * 0.42}l${w / 2} ${w * 0.42}v${h + 4}h${-w}z`).join('')
    const panes = HOUSES.flatMap(([dx, w, h], i) => [0.26, 0.62].filter((_, k) => rnd(i * 2 + k, salt) > 0.28).map(share => `M${(at + dx + w * share).toFixed(1)} ${footOf(at + dx) - h + 4}h3v4h-3z`)).join('')
    const [mx, my] = [at + MILL_AT, footOf(at + MILL_AT)]
    const mill = `<path class="b-town" d="M${mx - 7} ${my + 4}l3-34h8l3 34z"/><g transform="translate(${mx},${my - 30})"><path class="b-town b-sails" style="animation-duration:${turn}s" d="M-1.4 0V-25H4V-7H1.4V0H25V5.4H7V1.4H0V25H-4V7H-1.4V0H-25V-4H-7V-1.4z"/></g>`

    return `<path class="b-town" d="${walls}"/>${mill}${lit ? `<path class="b-panes" d="${panes}"/>` : ''}`
  }).join('')
}

export const lifeCss = `.b-birds path{fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.b-birds{animation:b-birds ${ROUND.birds}s linear infinite;transform:translate(-120px,250px)}
@keyframes b-birds{0%{transform:translate(-120px,250px)}45%{transform:translate(1720px,150px)}100%{transform:translate(1720px,150px)}}
.b-flapa{animation:b-flap .62s steps(1,end) infinite}.b-flapb{opacity:0;animation:b-flap .62s steps(1,end) -.31s infinite}@keyframes b-flap{0%{opacity:1}50%{opacity:0}}
.b-balloon{animation:b-balloon ${ROUND.balloon}s linear infinite;transform:translate(980px,0)}@keyframes b-balloon{0%{transform:translate(-60px,40px)}25%{transform:translate(400px,-20px)}50%{transform:translate(840px,30px)}75%{transform:translate(1260px,-30px)}100%{transform:translate(1680px,20px)}}
.b-leaf{opacity:0;animation:b-leaf 8s linear infinite}@keyframes b-leaf{0%{transform:translate(-40px,0);opacity:0}8%,90%{opacity:.8}30%{transform:translate(480px,-46px)}60%{transform:translate(980px,30px)}100%{transform:translate(1660px,-20px);opacity:0}}
.b-sails{animation:b-sails 34s linear infinite}@keyframes b-sails{to{transform:rotate(360deg)}}
.b-panes{fill:#FFC66B;opacity:.95}
`

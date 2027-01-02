import { SEA } from './backdrop-land'
import { lightPlace, roadWide } from './backdrop-light'
import { downward, loop, loopIn, loopSlow, n1, rnd, slide, times } from './shore-draw'
import { LETTERS, LOW, lying } from './shore-things'
import type { Low } from './shore-things'
import { isBeach } from './sun'
import type { Sky } from './sun'

// The sea and the beach of the shore (backdrop-scene.ts): swell that lengthens and quickens towards the land, the light's
// road on the water, boats, the tide coming and going on the sand, and what lies on the sand. The message box stands on
// this sand, and the crabs' own scene goes on with it (foot-still.tsx). Px up from the window's foot.

const WIDE = 3200
const STEP = 40

/** Where the sand ends and the sea begins. */
export const sandY = (x: number): number => 196 + 15 * Math.sin(x / 290 + 0.6) + 5 * Math.sin(x / 97)

// --- The water. ---

// A beach shows more of the sea than the park's quay does; each row moves by itself, so there are few.
const ROWS = { beach: 6, quay: 4 }
const PERIOD = { least: 260, more: 60 }
/** The water with its swell; the wind raises it. */
export function water(sky: Sky): { css: string; still: string; swell: string } {
  const wind = sky.weather === 'storm' ? 2 : (sky.wind ?? 0)
  const [count, apart] = isBeach(sky) ? [ROWS.beach, 3.2] : [ROWS.quay, 7.4]
  const rows = times(count, i => {
    const wide = PERIOD.least + i * PERIOD.more
    const tall = 14
    // White caps on the near rows in a strong wind.
    const ink = wind === 2 && i > 2 && i % 2 === 1 ? 'foam' : 'wave'
    const d = times(3 + wind, k => {
      const w = (10 + i * 7) * (0.6 + rnd(i * 9 + k, 7))

      return `M${n1(rnd(i * 5 + k, 8) * (wide - w))} ${n1(4 + k * (1 + i * 0.5))}q${n1(w / 2)} ${n1(-(1 + i * 0.45) * (1 + wind * 0.6))} ${n1(w)} 0`
    }).join('')

    return `<pattern id="b-w-${i}" width="${wide}" height="${tall}" patternUnits="userSpaceOnUse"><path class="s-${ink}" fill="none" stroke-width="${n1(0.9 + i * 0.22 + wind * 0.25)}" stroke-linecap="round" opacity="${n1(0.45 + i * 0.06)}" d="${d}"/></pattern><g transform="translate(0,${n1(-SEA + 3 + i * i * apart)})"><rect class="b-w${i}" x="${-wide}" width="${WIDE + 2 * wide}" height="${tall}" fill="url(#b-w-${i})"/></g>`
  })
  const hurry = [1, 0.7, 0.45][wind] ?? 1

  return {
    css: times(count, i => slide(`b-w${i}`, (i % 2 === 0 ? 1 : -1) * (PERIOD.least + i * PERIOD.more), Math.round((60 - i * 4) * hurry))).join(''),
    still: `${downward('b-sea', [[0, 'sea0'], [0.4, 'sea1'], [1, 'sea2']])}<rect y="${-SEA}" width="100%" height="${SEA}" fill="url(#b-sea)"/>`,
    swell: rows.join(''),
  }
}

const GLINTS = 30
/** The light's road on the water, in two lots that shimmer by turns. */
export function road(sky: Sky): string {
  const { x: at } = lightPlace(sky)
  const wide = roadWide(sky)
  const lot = (which: number): string =>
    times(GLINTS, i => {
      if (i % 2 !== which) return ''
      const w = wide + i * 4.2 * rnd(i, 11)
      const x = (rnd(i, 12) - 0.5) * (10 + i * 2.6)

      return `M${n1(at + x - w / 2)} ${n1(-SEA + 2 + i * 3.7)}h${n1(w)}a1.2 1.2 0 0 1 0 ${n1(1.6 + i * 0.05)}h${n1(-w)}z`
    }).join('')

  return [0, 1].map(which => `<path class="b-road f-road"${which === 0 ? '' : ' style="animation-delay:-1s"'} d="${lot(which)}"/>`).join('')
}

// --- The boats. ---

const BOATS = [{ seconds: 420, late: 190, down: 18, size: 1.15 }, { seconds: 640, late: 250, down: 5, size: 0.6 }] as const
const isOut = (sky: Sky): boolean => sky.weather !== 'storm' && !(sky.weather === 'snow' && sky.wind === 2)
/** A sailing boat (`0` the near one), `seconds` placing it on its way; none in a storm. */
export function boat(which: 0 | 1, sky: Sky, timing: { seconds: number; isLit: boolean }): string {
  if (!isOut(sky)) return ''
  const { late, down, size, seconds } = BOATS[which]

  return `<g class="b-boat${which}" style="animation-delay:-${(timing.seconds + late) % seconds}s"><g transform="translate(0,${-SEA + down}) scale(${size})"><g class="b-bob"><path class="f-roof" d="M-17 0h36l-7 9h-23z"/><path class="f-sail" d="M1-44V-4h22z"/><path class="f-cloud" d="M-2-38V-4h-15z"/>${timing.isLit ? '<circle class="f-lamp" cx="14" cy="-3" r="2.6"/>' : ''}</g></g></g>`
}

// --- The beach. ---

const line = (up: number, isFirst = true): string => times(WIDE / STEP + 1, i => `${i === 0 && isFirst ? 'M' : 'L'}${i * STEP} ${n1(-sandY(i * STEP) - up - 3 * Math.sin((i * STEP) / 61))}`).join('')
const under = (up: number): string => `M0 0${line(up, false)}L${WIDE} 0z`

// What lies on the sand, px under its line, and how far apart.
const LIES: readonly Low[] = ['pebbles', 'sprig', 'shell', 'tuft', 'star', 'ripple', 'conch', 'tuft', 'drift', 'pebbles', 'flower', 'rock', 'ripple', 'shell']
const APART = { least: 24, more: 40 }
const DOT = 1.5

/** What lies on the sand, under the line `edge`. */
export function things(sky: Sky, edge: (x: number) => number = sandY): string {
  const d = new Map<string, string[]>()
  for (let x = 20, i = 0; x < 2200; i += 1, x += APART.least + rnd(i, 21) * APART.more) {
    const thing = lying(LIES[Math.floor(rnd(i, 23) * LIES.length)] ?? 'sprig', sky)
    if (thing === undefined) continue
    const rows: readonly string[] = LOW[thing]
    const top = -edge(x) + 14 + rnd(i, 22) ** 1.4 * 150
    rows.forEach((row, y) => {
      for (const found of row.matchAll(/([a-z])\1*/g)) {
        const ink = LETTERS[found[1] ?? '']
        if (ink === undefined) continue
        const runs = d.get(ink) ?? []
        runs.push(`M${n1(Math.round(x) + found.index * DOT)} ${n1(Math.round(top) + y * DOT)}h${n1(found[0].length * DOT)}`)
        d.set(ink, runs)
      }
    })
  }

  return `<g fill="none" stroke-width="${DOT}">${[...d].map(([ink, runs]) => `<path class="s-${ink}" d="${runs.join('')}"/>`).join('')}</g>`
}

/** The beach with the tide on it; by night the foam's edge glimmers. */
export function beach(sky: Sky): string {
  const glimmer = sky.phase === 'night' && sky.weather !== 'snow' ? `<path class="b-road s-foam" fill="none" stroke-width="2.4" stroke-linecap="round" d="${times(46, i => `M${n1(rnd(i, 15) * 1700)} ${n1(-sandY(rnd(i, 15) * 1700) - 12 - rnd(i, 16) * 26)}h0`).join('')}"/>` : ''

  return `${rollers()}<g class="b-tide"><path class="f-shallow" d="${under(13)}"/><path class="s-foam" fill="none" stroke-width="3.4" stroke-linecap="round" d="${line(13)}"/><path class="s-foam" fill="none" stroke-width="1.6" stroke-dasharray="46 30 14 22" d="${line(21)}"/></g>${glimmer}<path class="f-sand2" d="${under(4)}"/>${downward('b-sand', [[0, 'sand1'], [SAND_EVEN, 'sand0'], [1, 'sand0']])}<path fill="url(#b-sand)" d="${under(0)}"/>${things(sky)}`
}
// From this share of the sand's height down it is all one colour: the message box and the crabs' scene stand there.
const SAND_EVEN = 0.16

const TIDE = { seconds: 8, by: [8, 10, 15] }
// A swell rises off the shore, rolls in as the tide turns and breaks into the foam's line just as that is highest; the
// next is half way out by then and dies there, since the water is going back.
const ROLL = { from: [74, 88, 104], up: 13 }
/** The swells on their way to the beach: a dark back and a broken crest, along the shore's own line. */
const rollers = (): string =>
  ['b-roll', 'b-roll2'].map(name => `<g class="${name}"><path class="s-wave" fill="none" stroke-width="8" opacity=".4" d="${line(ROLL.up + 5)}"/><path class="s-foam" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="120 34 60 18 190 52" d="${line(ROLL.up)}"/></g>`).join('')
/** The sea's loops. */
export function seaCss(sky: Sky, seconds: number): string {
  const wind = sky.weather === 'storm' ? 2 : (sky.wind ?? 0)
  const by = TIDE.by[wind] ?? 8
  const out = ROLL.from[wind] ?? 74

  return `.b-road{${loopIn('b-road', 2, 2, seconds)}}@keyframes b-road{50%{opacity:.25}}.b-bob{${loopIn('b-bob', 4, 2, seconds)}}@keyframes b-bob{50%{transform:translateY(-1.6px) rotate(2.4deg)}}
.b-boat0{${loop('b-boat', BOATS[0].seconds)}}.b-boat1{${loop('b-boat', BOATS[1].seconds)}}@keyframes b-boat{from{transform:translateX(-60px)}to{transform:translateX(1700px)}}
.b-tide{${loopIn('b-tide', TIDE.seconds, 2, seconds)}}@keyframes b-tide{0%,100%{transform:translateY(7px)}50%{transform:translateY(${7 - 2 * by}px)}}
.b-roll,.b-roll2{opacity:0}.b-roll{${loopSlow('b-roll', TIDE.seconds, 4, seconds)}}@keyframes b-roll{0%{opacity:0;transform:translateY(${-out}px)}25%{opacity:.35;transform:translateY(${n1(-out * 0.72)}px)}75%{opacity:.85;transform:translateY(${n1(-out * 0.2)}px)}100%{opacity:1;transform:translateY(7px)}}
.b-roll2{${loopSlow('b-roll2', TIDE.seconds, 2, seconds + TIDE.seconds / 2)}}@keyframes b-roll2{0%{opacity:0;transform:translateY(${n1(-out * 1.1)}px)}50%{opacity:.4;transform:translateY(${n1(-out * 0.7)}px)}100%{opacity:0;transform:translateY(${n1(-out * 0.45)}px)}}
`
}

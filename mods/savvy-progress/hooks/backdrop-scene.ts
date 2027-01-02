import type { CrabMood, SkyGround } from '../types'
import { changeCss, flashSvg, isFirstFlash, lightKind, TURN_S } from './backdrop-change'
import type { Was } from './backdrop-change'
import { aliveCss, swimmers, visitors } from './backdrop-alive'
import { cloudsOf } from './backdrop-cloud'
import { cape, isLampLit, isles, landCss, palms, SEA } from './backdrop-land'
import { farShore, ferry, ferryCss, maidenLamp, maidenTower, shimmer } from './backdrop-istanbul'
import { flyers, lifeCss } from './backdrop-life'
import { ARC_STEPS, lightAt, lightShift } from './backdrop-light'
import { beach, boat, road, sandY, seaCss, water } from './backdrop-sea'
import { park, quayFoam } from './backdrop-park'
import { brightStars, skyCss, stars, wash } from './backdrop-sky'
import { breathsOf, falling, fogBanks, sheetLightning, weatherCss } from './backdrop-weather'
import { atRest, BEAT, fromFoot, inkCss, rnd } from './shore-draw'
import { skyLookOf } from './sky-look'
import { isDullOf } from './sky-palette'
import { isBeach, isWhite } from './sun'
import type { Sky } from './sun'
import type { Weather } from './weather'

// The backdrop behind the whole conversation (a look's backdrop, `$.theme.set`): the crabs' own shore, in flat shapes and
// one light (shore-ink.ts). The sky by the hour and the weather outside; across the water the place one is in (Istanbul
// its own, elsewhere islands and a cape with a lighthouse); and at the window's foot the park or the beach the message box
// stands on, where the session's scene goes on in the same ground (foot-still.tsx). What the session is doing is said by the light: while a turn runs the lighthouse turns its lamp, sparks
// rise from the horizon and the horizon glows; an answered turn leaves a moss glow there, a failed one a flare glow.
// Words sit over all of it. Everything is measured in the window's own pixels, the land up from the window's foot, since
// that is where the message box is at every window size.
// A new drawing starts every loop again, so what travels is placed by the clock (`at`): made again a moment later, the
// drawing shows it where it had got to, and nothing jumps when the hour, the weather or the mood moves. When the hour's
// phase or the weather does move, the change itself is shown once (backdrop-change.ts).

/** The scene's name in `$.theme.set` (`/skin sky on`): the skins mod names it, this mod draws it. */
export const SKY_SCENE = 'modz-sky'
/** The same shore under the session's scene (`/skin world on`), seen through a thinner glass. */
export const WORLD_SCENE = 'modz-world'

// What the session's last word leaves on the horizon: the colour of live work, of a finished turn, of a failed one.
const MOOD: Partial<Record<CrabMood, string>> = { working: '#E58A5F', happy: '#6FC593', worried: '#F2727F' }

// Embers rise from the horizon while a turn runs; at rest (and with motion reduced) none is drawn. They go up
// in a few sparks together, each lot on a beat of its own.
const LOTS = 5
const PER_LOT = 4
// Their way is in this many stretches of one length (moodCss), each slower than the one before.
const RISE_PARTS = 4
const embers = (at: (share: number) => { x: string; y: number }): string =>
  Array.from({ length: LOTS }, (_, lot) => {
    const sparks = Array.from({ length: PER_LOT }, (_, k) => {
      const i = lot + k * LOTS
      const { x, y } = at((i + rnd(i, 31)) / (LOTS * PER_LOT))

      return `<circle cx="${x}" cy="${y.toFixed(0)}" r="${rnd(i, 32) > 0.6 ? 2.8 : 1.9}"/>`
    }).join('')

    const seconds = 6 + Math.floor(rnd(lot, 33) * 5)

    return `<g class="b-em" style="animation:b-em ${seconds}s steps(${(seconds * BEAT) / RISE_PARTS},end) -${Math.floor(rnd(lot, 34) * seconds)}s infinite;--b-rise:${(-150 - rnd(lot, 35) * 170).toFixed(0)}px">${sparks}</g>`
  }).join('')

const MOOD_GLOW = { ry: 150, rx: '62%' }
const moodGlow = (mood: CrabMood): string => {
  const tint = MOOD[mood]
  if (tint === undefined) return ''
  const stop = (offset: number, alpha: number): string => `<stop offset="${offset}" stop-color="${tint}" stop-opacity="${alpha}"/>`

  return `<radialGradient id="b-g-mood">${stop(0, 0.42)}${stop(0.35, 0.2)}${stop(0.7, 0.06)}${stop(1, 0)}</radialGradient><ellipse class="b-hz${mood === 'working' ? '' : ' b-in'}" cx="50%" cy="${-SEA}" rx="${MOOD_GLOW.rx}" ry="${MOOD_GLOW.ry}" fill="url(#b-g-mood)"/>`
}

const moodCss = `.b-em{fill:#E58A5F;opacity:0}
@keyframes b-em{0%{transform:translateY(0);opacity:0}25%{transform:translateY(calc(var(--b-rise)*.42));opacity:.8}50%{transform:translateY(calc(var(--b-rise)*.7));opacity:.6}75%{transform:translateY(calc(var(--b-rise)*.89));opacity:.3}100%{transform:translateY(var(--b-rise));opacity:0}}
.b-in{animation:b-in 1.4s ease-out backwards}@keyframes b-in{from{opacity:0}}
`

/**
 * `at`: the clock in ms, which only places what travels on its way; without it all starts where it is drawn.
 * `was`: the sky it is moving on from, while that change plays (backdrop.tsx keeps it for SETTLE_MS).
 * `ground`: what the look in use mixes the sky over (skins' `ground`); without it, Tidemark's.
 */
export type BackdropSpec = { sky: Sky; mood: CrabMood; at?: number; was?: Was | undefined; ground?: SkyGround | null }

/** What the drawing shows, what travels aside: while this stays the same, the drawing on screen is kept. Nothing of the
 *  window's layout is in it, so a side panel opening or closing never has it made again. */
export const backdropKey = ({ sky, mood, ground }: BackdropSpec): string => [sky.phase, Math.round(sky.at * ARC_STEPS), sky.weather ?? '', sky.wind ?? 0, sky.season ?? '', sky.where ?? '', sky.force ?? '', isWhite(sky), sky.phase === 'night' ? (sky.moon ?? '') : '', mood, skyLookOf(ground).key].join(' ')

const SECOND_MS = 1000
// How much of the light comes through each dull sky: a pale disc in fog, a brighter patch in an even ceiling, and none
// at all where it rains, snows or storms.
const THROUGH: Partial<Record<Weather, number>> = { fog: 0.5, overcast: 0.3 }
const lightOf = (sky: Sky, id: string): string => {
  const through = isDullOf(sky.weather) ? ((sky.weather === undefined ? undefined : THROUGH[sky.weather]) ?? 0) : 1

  return through === 0 ? '' : through === 1 ? lightAt(sky, id) : `<g opacity="${through}">${lightAt(sky, id)}</g>`
}

// What belongs to one sky and comes and goes with it: where a change brings each in (backdrop-change.ts).
type Airs = { stars: string; lights: string; far: string; bright: string; clouds: string; sheet: string; flies: string; breaths: string; falls: string; fog: string }
const COMES_IN: Readonly<Record<keyof Airs, string>> = { stars: 'b-new', lights: 'b-new', far: 'b-new', bright: 'b-new', clouds: 'b-cin', sheet: 'b-cin', flies: 'b-new', breaths: 'b-new', falls: 'b-fin', fog: 'b-fogin' }
type Names = { cloud: string; flash: string; fall: string }
const NOW: Names = { cloud: 'b-c', flash: 'b-g-flash', fall: 'b-f' }
const OLD: Names = { cloud: 'b-o', flash: 'b-g-wflash', fall: 'b-of' }
function airsOf(sky: Sky, seconds: number, names: Names): { css: string; airs: Airs } {
  const clouds = cloudsOf(sky, seconds, names.cloud)
  const isStarry = sky.phase === 'night' && !isDullOf(sky.weather)

  return {
    css: clouds.css,
    airs: {
      stars: isStarry ? stars() : '',
      lights: isStarry ? visitors(sky, seconds) : '',
      far: clouds.far,
      bright: isStarry ? brightStars(seconds) : '',
      clouds: clouds.near,
      sheet: sheetLightning(sky.weather, names.flash),
      flies: (sky.phase === 'night' ? '' : visitors(sky, seconds)) + flyers(sky, seconds),
      breaths: breathsOf(sky),
      falls: falling(sky, names.fall),
      fog: sky.weather === 'fog' ? fogBanks() : '',
    },
  }
}

// The air of a spec by its pieces, and the light; while the sky is changing, what was there on its way out too.
function airOf({ sky, at = 0, was }: BackdropSpec): { css: string; airs: Airs; gone: string; light: string } {
  const seconds = Math.floor(at / SECOND_MS)
  const now = airsOf(sky, seconds, NOW)
  if (was === undefined) return { ...now, gone: '', light: lightOf(sky, 'b-g-sun') }
  // A piece both skies share (the clouds through a change of hour) stays as it is: only what differs moves, which also
  // keeps the drawing short.
  const same = airsOf(was.sky, seconds, NOW).airs
  const old = airsOf(was.sky, seconds, OLD)
  const pieces = Object.keys(COMES_IN) as (keyof Airs)[]
  const gone = pieces.filter(piece => same[piece] !== now.airs[piece]).map(piece => old.airs[piece]).join('')
  const airs = Object.fromEntries(pieces.map(piece => [piece, same[piece] === now.airs[piece] || now.airs[piece] === '' ? now.airs[piece] : `<g class="${COMES_IN[piece]}">${now.airs[piece]}</g>`])) as Airs
  const [light, before] = [lightOf(sky, 'b-g-sun'), lightOf(was.sky, 'b-g-was')]
  // One light slides to its new place, or sets while the other rises; one the weather covers or frees fades.
  const isHidden = light === '' || before === ''
  const leaves = before === '' || (!isHidden && lightKind(was.sky) === lightKind(sky)) ? '' : `<g class="${isHidden ? 'b-wold' : 'b-set'}">${before}</g>`

  return {
    css: now.css + (gone === '' ? '' : old.css) + changeCss({ from: was.sky, to: sky, elapsed: (at - was.at) / SECOND_MS, shift: lightShift(was.sky, sky) }),
    airs,
    gone: (gone === '' ? '' : `<g class="b-wold">${gone}</g>`) + (isFirstFlash(was.sky, sky) ? flashSvg() : ''),
    light: `${leaves}<g class="${isHidden ? 'b-new' : 'b-lt'}">${light}</g>`,
  }
}

/** The window's backdrop under `sky` in `mood`: one drawing for light and dark windows, the same for the same spec. */
export function backdropSvg(spec: BackdropSpec): string {
  const { sky, mood, at = 0, was, ground } = spec
  const seconds = Math.floor(at / SECOND_MS)
  const isWorking = mood === 'working'
  const { css, airs, gone, light } = airOf(spec)
  const sea = water(sky)
  const sailing = { seconds, isLit: isLampLit(sky) }
  // A drawing that carries two skies has no room for what swims by: for those few seconds it stays under.
  const swims = was === undefined ? swimmers(sky, seconds) : { far: '', near: '' }
  const city = sky.where === 'istanbul'
  const isRoad = !isDullOf(sky.weather)
  const paced = isWorking ? (drawn: string): string => drawn : atRest
  const isSand = isBeach(sky)
  const headland = city ? { still: maidenTower(sky), live: maidenLamp(sky, isWorking) + ferry(sky, seconds) } : cape(sky, isWorking)
  // The order is what the drawing costs: whatever stands still before something that moves is one more layer as big as
  // the window for the computer to blend at every frame, and scrolling stuttered with many of them. So all that stands
  // still comes first, in one piece; then what moves on the water, which the near shore hides; then the near shore; and
  // last all that moves in the air, which hangs over the land's top in any window of an ordinary height.
  const still = `${wash()}${airs.stars}${airs.lights}${light}${airs.far}${fromFoot(`${moodGlow(mood)}${city ? '' : isles()}${sea.still}${city ? farShore(sky) : ''}${headland.still}`)}`
  const onWater = `${sea.swell}${isRoad ? road(sky) : ''}${city ? shimmer(sky) : ''}${swims.far}${boat(1, sky, sailing)}${headland.live}${city ? '' : boat(0, sky, sailing)}${swims.near}${airs.fog}`
  const land = fromFoot(`${onWater}${isSand ? beach(sky) + palms(sandY) : quayFoam() + park(sky)}`)
  const back = still + land
  const air = `${airs.bright}${gone}${airs.clouds}${airs.sheet}${paced(airs.flies)}${isWorking ? fromFoot(embers(share => ({ x: `${n2(share * 100)}%`, y: -SEA }))) : ''}`
  // Rain alone keeps its pace at rest: at half of it drops are seen to jump.
  const drawn = `${back}${air}${paced(airs.breaths)}${sky.weather === 'snow' ? paced(airs.falls) : airs.falls}`
  const inks = inkCss(drawn, { sky, look: skyLookOf(ground), was: was === undefined ? undefined : { sky: was.sky, seconds: TURN_S, elapsed: (at - was.at) / SECOND_MS } })
  const loops = `${skyCss}${sea.css}${seaCss(sky, seconds)}${landCss(sky, seconds)}${city ? ferryCss : ''}${lifeCss}${aliveCss(drawn)}${moodCss}${weatherCss}${css}`
  const style = `<style>:root{color-scheme:light dark}
${inks}
${paced(loops)}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
</style>`

  return `<svg xmlns="http://www.w3.org/2000/svg" class="b-root" width="100%" height="100%">${style}${drawn}</svg>`
}
const n2 = (v: number): string => v.toFixed(1)

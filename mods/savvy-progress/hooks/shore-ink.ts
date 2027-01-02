import { hexOfLch, lchOf } from './lch'
import { contrast, hexOf, kindOf, luminance, rgbOf } from './sky-palette'
import type { Scheme } from './sky-palette'
import { isBeach, isWhite } from './sun'
import type { Phase, Season, Sky } from './sun'
import type { Weather } from './weather'

// The colours of the shore behind the chat (shore-*.ts) and of the sand its crabs stand on (foot-*.tsx), written as they
// reach the eye, over the page and under the glass: one light falls on all of it, so each hour is one list. The hours
// are written for a dark window under a fair summer sky; the weather, the season and a light window move them by colour
// math. sky-look.ts turns them to the look in use, keeps words readable over them and works out what to draw.

/** `lawn`: the park's ground as `sand` is the beach's. `sky`: from the zenith to the horizon. `isle`: the land from the farthest to the cape. `sea` and `sand`: from far to
 *  near, the sand's last its shade. `leaf`: lit, plain, shaded. */
type Hour = {
  sky: [string, string, string, string]; sun: string; halo: string; lit: string; cloud: string; belly: string
  isle: [string, string, string]; isleLit: string; sea: [string, string, string]; wave: string; road: string; foam: string
  sand: [string, string, string]; lawn: [string, string, string]; leaf: [string, string, string]; house: string; roof: string; lamp: string
}
const HOURS: Record<Phase, Hour> = {
  dawn: {
    sky: ['#1f3a7c', '#45488a', '#744e78', '#85584e'], sun: '#8d6c4c', halo: '#8c6a50', lit: '#8c7478', cloud: '#6c5a86', belly: '#48487c',
    isle: ['#5a5484', '#414a78', '#2a4060'], isleLit: '#6a6470', sea: ['#6c5878', '#3e5680', '#2a5a7c'], wave: '#7c8096', road: '#8c7860', foam: '#8a848c',
    sand: ['#6c5a58', '#7a6862', '#55484c'], lawn: ['#47604a', '#587058', '#35493f'], leaf: ['#4c7468', '#335a5c', '#234450'], house: '#7c7078', roof: '#7a4048', lamp: '#8d6a3c',
  },
  day: {
    sky: ['#15437e', '#1d568f', '#2f6c98', '#4f8396'], sun: '#8d7230', halo: '#7c8478', lit: '#7488b0', cloud: '#627da4', belly: '#3f6296',
    isle: ['#2f6690', '#215a72', '#1f5a46'], isleLit: '#3b7a4c', sea: ['#135a8c', '#0e6a90', '#178286'], wave: '#3f9aa6', road: '#8d8f78', foam: '#86929a',
    sand: ['#85603c', '#926a44', '#6c4c34'], lawn: ['#3f6e38', '#4b7d40', '#2c5230'], leaf: ['#4f9150', '#2f7048', '#1f5340'], house: '#8b857c', roof: '#8a4636', lamp: '#8d6a3c',
  },
  dusk: {
    sky: ['#2a1a66', '#5a2470', '#86304e', '#8c4a22'], sun: '#8d5632', halo: '#8d4a20', lit: '#9a5650', cloud: '#793a63', belly: '#4f2a68',
    isle: ['#64305f', '#48265c', '#2e1f4c'], isleLit: '#4c3350', sea: ['#7a3448', '#4c2860', '#2c2358'], wave: '#8a4a52', road: '#8c6a3a', foam: '#8a6a78',
    sand: ['#5e3c48', '#6d4650', '#49303f'], lawn: ['#3f3a46', '#4d4650', '#2f2a3c'], leaf: ['#5a4458', '#3a3050', '#261f40'], house: '#6d5564', roof: '#5a2b40', lamp: '#8d6a3c',
  },
  night: {
    sky: ['#0b1030', '#101a48', '#182a5e', '#24406c'], sun: '#8a8a82', halo: '#3c5088', lit: '#4a5c8c', cloud: '#2c3c6c', belly: '#1c2850',
    isle: ['#1c3260', '#142650', '#0e1b3a'], isleLit: '#17304f', sea: ['#1a3564', '#10264f', '#0c2046'], wave: '#33568a', road: '#7c8290', foam: '#6c84a4',
    sand: ['#2a2f4c', '#343a5a', '#1f2440'], lawn: ['#1d3446', '#274256', '#152637'], leaf: ['#25506a', '#1a3a54', '#12283f'], house: '#3c4466', roof: '#2c2a4a', lamp: '#8d7a45',
  },
}

/** Every ink of the shore by its name in the drawing's style sheet. */
export const INK_NAMES = [
  'sky0', 'sky1', 'sky2', 'sky3', 'sun', 'halo', 'lit', 'cloud', 'belly', 'farlit', 'farcloud', 'farbelly', 'isle0', 'isle1', 'isle2', 'lit0', 'lit1', 'lit2',
  'sea0', 'sea1', 'sea2', 'wave', 'road', 'foam', 'shallow', 'sand0', 'sand1', 'sand2', 'leaf0', 'leaf1', 'leaf2', 'house', 'roof', 'sail', 'lamp', 'bloom', 'wood', 'bird', 'stone0', 'stone1', 'rose0', 'rose1', 'dome0', 'dome1', 'pine0', 'pine1', 'iron', 'pave', 'pool', 'rain', 'flake', 'fog',
] as const
export type InkName = (typeof INK_NAMES)[number]
export type Inks = Readonly<Record<InkName, string>>

// --- Moving a colour. ---

export const mix = (a: string, b: string, share: number): string => hexOf(rgbOf(a).map((v, i) => v + ((rgbOf(b)[i] ?? 0) - v) * share))
type Move = { l?: number; c?: number }
const moved = (hex: string, { l = 1, c = 1 }: Move): string => {
  const ink = lchOf(hex)

  return hexOfLch({ l: ink.l * l, c: ink.c * c, h: ink.h })
}
// `hex` on its way to another hue, as light as it was.
const towards = (hex: string, to: { c: number; h: number }, share: number): string => mix(hex, hexOfLch({ l: lchOf(hex).l, ...to }), share)

const each = <T>(inks: T, change: (hex: string) => string): T =>
  (typeof inks === 'string' ? change(inks) : Array.isArray(inks) ? inks.map(ink => each(ink, change)) : Object.fromEntries(Object.entries(inks as object).map(([name, ink]) => [name, each(ink, change)]))) as T

// --- The season, on what grows and on the sand: strongest under the day's sun, which shows colours as they are. ---

const SEEN_BY: Record<Phase, number> = { day: 1, dawn: 0.7, dusk: 0.45, night: 0.4 }
type Turn = { c: number; h: number; share: number }
// `lawn`: the park's ground; `sky` and `sea`: how deep the season's air is, a winter's paler and greyer than a summer's.
const STAYS: Turn = { c: 0, h: 0, share: 0 }
const SEASONS: Record<Season, { land: Turn; leaf: Turn; lawn: Turn; sand: Move; sky: Move; sea: Move }> = {
  spring: { land: { c: 0.11, h: 128, share: 0.55 }, leaf: { c: 0.11, h: 132, share: 0.4 }, lawn: { c: 0.1, h: 132, share: 0.5 }, sand: {}, sky: { c: 0.78 }, sea: { c: 0.85 } },
  summer: { land: STAYS, leaf: STAYS, lawn: STAYS, sand: {}, sky: { c: 0.95 }, sea: {} },
  autumn: { land: { c: 0.095, h: 62, share: 0.85 }, leaf: { c: 0.115, h: 56, share: 0.9 }, lawn: { c: 0.075, h: 104, share: 0.75 }, sand: { c: 0.9 }, sky: { c: 0.75 }, sea: { c: 0.7 } },
  winter: { land: { c: 0.03, h: 150, share: 0.7 }, leaf: { c: 0.04, h: 120, share: 0.6 }, lawn: { c: 0.042, h: 132, share: 0.85 }, sand: { c: 0.55 }, sky: { c: 0.58, l: 1.04 }, sea: { c: 0.52, l: 0.96 } },
}
function inSeason(hour: Hour, season: Season, phase: Phase): Hour {
  const { land, leaf, lawn, sand, sky, sea } = SEASONS[season]
  const by = SEEN_BY[phase]
  const grown = (hex: string, turn: Turn): string => (turn.share === 0 ? hex : towards(hex, turn, turn.share * by))

  return {
    ...hour,
    sky: each(hour.sky, hex => moved(hex, sky)),
    sea: each(hour.sea, hex => moved(hex, sea)),
    wave: moved(hour.wave, sea),
    cloud: moved(hour.cloud, sky),
    belly: moved(hour.belly, sky),
    lit: moved(hour.lit, sky),
    halo: moved(hour.halo, sky),
    sun: season === 'winter' ? mix(hour.sun, hour.lit, 0.35) : hour.sun,
    isle: [moved(hour.isle[0], sky), moved(hour.isle[1], sky), grown(hour.isle[2], land)],
    isleLit: grown(hour.isleLit, land),
    leaf: each(hour.leaf, hex => grown(hex, leaf)),
    lawn: each(hour.lawn, hex => grown(hex, lawn)),
    sand: each(hour.sand, hex => moved(hex, sand)),
  }
}

// --- The weather, on everything: a dull sky takes the colour out of the day, a storm its light too; fog lays the far
// into the sky; snow lies on whatever faces up. ---

const DULL: Partial<Record<Weather, Move>> = { overcast: { l: 0.94, c: 0.5 }, rain: { l: 0.86, c: 0.5 }, storm: { l: 0.82, c: 0.6 }, snow: { l: 0.66, c: 0.5 }, fog: { l: 1, c: 0.4 } }
const SNOWY_NIGHT: Move = { l: 0.9, c: 0.5 }
// Under a dull sky the zenith is no darker than the rest by much: the light comes through the whole ceiling.
const CEILING = 0.45
const SNOW: Record<Phase, string> = { dawn: '#8a8698', day: '#a3b2c8', dusk: '#8a7498', night: '#46557e' }
function inWeather(hour: Hour, weather: Weather | undefined, phase: Phase): Hour {
  const day = weather === undefined ? undefined : DULL[weather]
  // A night is dark already: snow takes little more of its light.
  const move = weather === 'snow' && phase === 'night' ? SNOWY_NIGHT : day
  if (move === undefined) return hour
  const dull = each(hour, hex => moved(hex, move))
  const low = dull.sky[2]
  const sky: Hour['sky'] = [mix(dull.sky[0], low, CEILING), mix(dull.sky[1], low, CEILING), low, mix(dull.sky[3], low, CEILING)]
  // Under rain the heaps are the ceiling's own, darker than the sky behind them.
  const heaps = weather === 'snow' || weather === 'fog' ? {} : { lit: mix(dull.cloud, dull.belly, 0.35), cloud: mix(dull.belly, sky[1], 0.25), belly: mix(dull.belly, '#14131a', 0.35) }
  const wet = { ...dull, ...heaps, sky, sun: hour.sun, lamp: hour.lamp }
  if (weather === 'fog') {
    // The glow at the horizon does not come through: fog is one pale air from the sea up.
    const air = mix(sky[3], sky[1], 0.55)
    const lost = (hex: string, share: number): string => mix(hex, air, share)

    return { ...wet, sky: [sky[0], sky[1], mix(sky[2], air, 0.5), air], isle: [lost(wet.isle[0], 0.75), lost(wet.isle[1], 0.6), lost(wet.isle[2], 0.35)], isleLit: lost(wet.isleLit, 0.4), sea: [lost(wet.sea[0], 0.7), lost(wet.sea[1], 0.4), wet.sea[2]] }
  }

  return wet
}

// Snow lies on whatever faces up, under any sky: the ground, the roofs, the lit side of hills and trees.
function inSnow(hour: Hour, phase: Phase): Hour {
  const lying = (hex: string, share: number): string => mix(hex, SNOW[phase], share)
  const ground = (own: Hour['sand']): Hour['sand'] => [lying(own[0], 0.78), lying(own[1], 0.92), lying(own[2], 0.55)]

  return { ...hour, sand: ground(hour.sand), lawn: ground(hour.lawn), isleLit: lying(hour.isleLit, 0.75), leaf: [lying(hour.leaf[0], 0.6), lying(hour.leaf[1], 0.2), hour.leaf[2]], roof: lying(hour.roof, 0.7) }
}

// --- How light it may be. ---

// Past a dark knee the light is laid on thinner, its hue kept: what is wide stays dark enough for dim words, and the
// order from dark to light is kept where a cut would flatten it.
const KNEE = { at: 0.04, over: 0.3 }
const LINEAR = { knee: 0.04045, low: 12.92, offset: 0.055, scale: 1.055, power: 2.4, lin: 0.0031308 }
const toLinear = (v: number): number => (v / 255 <= LINEAR.knee ? v / 255 / LINEAR.low : ((v / 255 + LINEAR.offset) / LINEAR.scale) ** LINEAR.power)
const fromLinear = (v: number): number => 255 * (v <= LINEAR.lin ? v * LINEAR.low : LINEAR.scale * v ** (1 / LINEAR.power) - LINEAR.offset)
function calm(hex: string): string {
  const light = luminance(hex)
  if (light <= KNEE.at) return hex
  const share = (KNEE.at + (light - KNEE.at) * KNEE.over) / light

  return hexOf(rgbOf(hex).map(v => fromLinear(toLinear(v) * share)))
}
// A light window shows the same hour in pastels: each ink in its order, from the darkest at `least` up.
const PASTEL = { least: 0.735, per: 0.52, from: 0.17, most: 0.955, c: 0.82 }
const pastel = (hex: string): string => {
  const ink = lchOf(hex)

  return hexOfLch({ l: Math.min(PASTEL.most, PASTEL.least + Math.max(0, ink.l - PASTEL.from) * PASTEL.per), c: ink.c * PASTEL.c, h: ink.h })
}

// The small lights, left as bright as they are written.
const LIGHTS: readonly InkName[] = ['sun', 'lamp']
// The far town stands out of its sky by being lighter, and flakes are small: as light as words over them allow.
const TOWN: readonly InkName[] = ['stone0', 'rose0', 'dome0', 'stone1', 'flake']
/** What words may be lying over by the line: kept dark enough (or light enough) for dim words too. */
const WIDE: readonly InkName[] = ['sky0', 'sky1', 'sky2', 'sky3', 'cloud', 'belly', 'farlit', 'farcloud', 'farbelly', 'isle0', 'isle1', 'isle2', 'lit0', 'lit1', 'lit2', 'sea0', 'sea1', 'sea2', 'shallow', 'sand0', 'sand1', 'sand2', 'fog', 'leaf0', 'leaf1', 'leaf2', 'pine0', 'pine1', 'pave', 'pool']

// Evergreens keep their own green the year round, and take only a little of the season's.
const PINE = { c: 0.05, h: 152, share: 0.75 }
// Blossom is pink, whatever the roofs are.
const BLOOM = { c: 0.1, h: 355, share: 0.75 }
// How much of the air lies between the eye and the far shore: its stone, its domes and its roofs.
const HAZE = 0.1
const LOST = 0.7

// `hour`: the picture as the season and the weather leave it, its ground already the place's own; `grown`: the leaves as
// they were before the season, for what is evergreen; `isLost`: in fog.
function named(hour: Hour, phase: Phase, { grown, isLost, isBeach }: { grown: Hour['leaf']; isLost: boolean; isBeach: boolean }): Inks {
  const { sky, isle, sea, sand, leaf } = hour
  const far = (hex: string): string => mix(hex, sky[2], 0.45)
  const over = (hex: string): string => mix(hex, sky[3], isLost ? LOST : HAZE)
  const stone = mix(hour.house, hour.lit, 0.25)
  const rose = mix(hour.house, hour.roof, 0.42)
  const lead = mix(hour.belly, hour.house, 0.34)
  const pine = (hex: string): string => mix(towards(hex, PINE, PINE.share), hour.belly, 0.14)
  const dark = '#14131a'

  return {
    sky0: sky[0], sky1: sky[1], sky2: sky[2], sky3: sky[3], sun: hour.sun, halo: hour.halo, lit: hour.lit, cloud: hour.cloud, belly: hour.belly,
    farlit: far(hour.lit), farcloud: far(hour.cloud), farbelly: far(hour.belly),
    isle0: isle[0], isle1: isle[1], isle2: isle[2], lit0: mix(isle[0], sky[3], 0.4), lit1: mix(isle[1], isle[0], 0.6), lit2: hour.isleLit,
    sea0: sea[0], sea1: sea[1], sea2: sea[2], wave: hour.wave, road: hour.road, foam: hour.foam, shallow: mix(sea[2], hour.foam, 0.28),
    sand0: sand[0], sand1: sand[1], sand2: sand[2], leaf0: leaf[0], leaf1: leaf[1], leaf2: leaf[2],
    house: hour.house, roof: hour.roof, sail: mix(hour.lit, '#8c8a84', 0.5), lamp: hour.lamp, bloom: towards(mix(hour.roof, hour.foam, 0.6), BLOOM, BLOOM.share), wood: isBeach ? mix(sand[2], '#14131a', 0.38) : mix(mix(mix(hour.roof, hour.lawn[2], 0.55), hour.belly, 0.4), dark, 0.45), bird: mix(hour.belly, '#14131a', 0.35),
    stone0: over(stone), stone1: over(mix(stone, hour.belly, 0.42)), rose0: over(rose), rose1: over(mix(rose, hour.belly, 0.45)), dome0: over(mix(lead, hour.lit, 0.45)), dome1: over(mix(lead, dark, 0.22)),
    pine0: pine(grown[1]), pine1: pine(grown[2]), iron: mix(mix(sand[2], hour.belly, 0.4), dark, 0.55), pave: mix(stone, sand[0], 0.5), pool: mix(sky[2], sky[3], 0.5),
    rain: mix(hour.foam, sky[3], 0.25), flake: phase === 'night' ? '#7c86a0' : '#8c9098', fog: mix(hour.lit, sky[3], 0.45),
  }
}

/** The shore's inks under `sky` in a window of `scheme`, as the eye is to see them in Tidemark's look. */
export function inksSeen(sky: Sky, scheme: Scheme): Inks {
  const weathered = inWeather(inSeason(HOURS[sky.phase], sky.season ?? 'summer', sky.phase), sky.weather, sky.phase)
  const snowed = isWhite(sky) ? inSnow(weathered, sky.phase) : weathered
  const grown = inWeather(HOURS[sky.phase], sky.weather, sky.phase).leaf
  const inks = named(isBeach(sky) ? snowed : { ...snowed, sand: snowed.lawn }, sky.phase, { grown, isLost: sky.weather === 'fog', isBeach: isBeach(sky) })

  return Object.fromEntries(INK_NAMES.map(name => [name, scheme === 'light' ? pastel(inks[name]) : LIGHTS.includes(name) || TOWN.includes(name) ? inks[name] : calm(inks[name])])) as unknown as Inks
}

// --- Words over it. ---

// Words over the shore keep these (WCAG AA for body text, 4:1 for dim words, which skins lifts for a picture); over the sun and a lamp, which are small,
// body text keeps the 3:1 of large things.
const AA = 4.5
const DIM = 4
const LARGE = 3
// A look whose own dim words are fainter on its page than that gets what its page gives, less a little.
const OWN = 0.85
const STEP = { down: 0.965, up: 1.012 }
const TRIES = 60
type Side = { page: string; text: string; dim: string }

/** `seen`, the ink of `name`, darkened (on a light page, lightened) until `side`'s words read over it. `shown`: that
 *  ink as the glass lets it through, which cannot be darker than the page's own share of it. */
export function readable(name: InkName, seen: string, side: Side, shown: (ink: string) => string): string {
  const isDark = luminance(side.page) < luminance(side.text)
  const text = Math.min(LIGHTS.includes(name) ? LARGE : AA, contrast(side.page, side.text) * OWN)
  const dim = WIDE.includes(name) ? Math.min(DIM, contrast(side.page, side.dim) * OWN) : 0
  let ink = seen
  for (let i = 0; i < TRIES && (contrast(shown(ink), side.text) < text || contrast(shown(ink), side.dim) < dim); i += 1) {
    const { l, c, h } = lchOf(ink)
    ink = hexOfLch({ l: Math.min(1, l * (isDark ? STEP.down : STEP.up)), c, h })
  }

  return ink
}

/** Whether the sky's weather leaves the sun or the moon to be seen whole. */
export const isOpen = (sky: Sky): boolean => kindOf(sky.weather) === 'clear'

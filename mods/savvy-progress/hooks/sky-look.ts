import type { SkyGround } from '../types'
import { contrast, GLASS, hexOf, PAGE, rgbOf, seenOf, TIDEMARK_BASE, washOf, WEATHER_INK } from './sky-palette'
import type { Base, Scheme, Tint, Wash, WeatherInk } from './sky-palette'
import type { Sky } from './sun'

// The sky in the colours of the look in use (skins tells its ground, `skins.ground`). sky-palette.ts holds the sky
// as drawn for Tidemark, whose page has a breath of plum; a look moves it by colour math, never by a table of its
// own, so a look the person makes gets a fitting sky too. In OKLCH: each ink keeps its lightness, so every hour keeps
// its steps; the cool inks (the blues and violets of night and the high sky) turn to the look's own hue; and every
// cool ink keeps as much colour as the look has, so noir's and mono's skies go grey; the warm glow of dawn and dusk is
// the sun's, not the look's, and keeps its colour, so the hour reads in every look. All of it is laid over the look's
// page under its glass.

const DEGREES = 180 / Math.PI
const TURN = 360
type Lch = { l: number; c: number; h: number }

// sRGB to OKLab (Björn Ottosson's matrices) and back.
const M1 = [[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]]
const M2 = [[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.7827717662, -0.808675766]]
const I1 = [[1, 0.3963377774, 0.2158037573], [1, -0.1055613458, -0.0638541728], [1, -0.0894841775, -1.291485548]]
const I2 = [[4.0767416621, -3.3077115913, 0.2309699292], [-1.2684380046, 2.6097574011, -0.3413193965], [-0.0041960863, -0.7034186147, 1.707614701]]
const times = (m: number[][], v: readonly number[]): number[] => m.map(row => row.reduce((sum, k, i) => sum + k * (v[i] ?? 0), 0))
const SRGB = { knee: 0.04045, low: 12.92, offset: 0.055, scale: 1.055, power: 2.4, lin: 0.0031308 }
const toLinear = (v: number): number => (v <= SRGB.knee ? v / SRGB.low : ((v + SRGB.offset) / SRGB.scale) ** SRGB.power)
const fromLinear = (v: number): number => (v <= SRGB.lin ? v * SRGB.low : SRGB.scale * v ** (1 / SRGB.power) - SRGB.offset)
const MAX = 255

export function lchOf(hex: string): Lch {
  const [l = 0, a = 0, b = 0] = times(M2, times(M1, rgbOf(hex).map(v => toLinear(v / MAX))).map(Math.cbrt))

  return { l, c: Math.hypot(a, b), h: (Math.atan2(b, a) * DEGREES + TURN) % TURN }
}

const hexOfLch = ({ l, c, h }: Lch): string => hexOf(times(I2, times(I1, [l, c * Math.cos(h / DEGREES), c * Math.sin(h / DEGREES)]).map(v => v ** 3)).map(v => fromLinear(v) * MAX))

// A page this colourful names the sky's hue itself; a greyer one (gruvbox's) leaves it to the muted ink, at the page's lightness.
const PAGE_CHROMA = 0.008
// Less colour than this is grey: it has no hue to turn to.
const GREY = 0.001
const character = (page: string, muted: string): { c: number; h: number } => {
  const own = lchOf(page)
  if (own.c >= PAGE_CHROMA) return own
  const ink = lchOf(muted)

  return { c: (ink.c * own.l) / Math.max(ink.l, Number.EPSILON), h: ink.h }
}
// Tidemark's page, which the inks of sky-palette.ts were chosen for.
const HOME = lchOf(PAGE.dark)
// A look may be a little more colourful than Tidemark, not much: the sky must stay a backdrop.
const MOST = 1.2
// The warm inks keep at least all their colour: dawn's and dusk's glow tells the hour in a grey look too.
const WARM_KEEP = 1

/** How a look moves the inks: the cool inks turn `turn` degrees, the inks keep `keep` of their colour. */
export type Shift = { turn: number; keep: number }
export function shiftOf(ground: SkyGround): Shift {
  const own = character(ground.dark.page, ground.muted)
  const turn = ((own.h - HOME.h + TURN * 1.5) % TURN) - TURN / 2

  return { turn: own.c < GREY ? 0 : turn, keep: Math.min(MOST, own.c / HOME.c) }
}

/** `hex` moved by `shift`: how cool it is (near Tidemark's hue) says how far it turns and how much colour it keeps. */
export function tinted(hex: string, { turn, keep }: Shift): string {
  const ink = lchOf(hex)
  const cool = Math.max(0, Math.cos((ink.h - HOME.h) / DEGREES))
  const kept = cool * keep + (1 - cool) * Math.max(keep, WARM_KEEP)

  return hexOfLch({ l: ink.l, c: ink.c * kept, h: ink.h + cool * turn })
}

// Words over the sky keep these against every layer that stands still (WCAG AA for body text, 3:1 for dim words).
const AA = 4.5
const DIM_MIN = 3
// A wash too strong for a look's words is laid thinner, a tenth at a time, until they read.
const THINNER = 0.9
const TRIES = 20

type Fit = { base: Base; side: SkyGround['dark']; scheme: Scheme }
const thinned = (wash: Wash, by: number): Wash => ({ top: [wash.top[0], wash.top[1] * by], horizon: [wash.horizon[0], wash.horizon[1] * by], haze: [wash.haze[0], wash.haze[1] * by] })
const isReadable = (wash: Wash, { base, side, scheme }: Fit): boolean =>
  [[wash.haze, wash.top], [wash.haze, wash.horizon], [wash.haze]].every(tints => {
    const seen = seenOf(tints, scheme, base)

    return contrast(seen, side.text) >= AA && contrast(seen, side.dim) >= DIM_MIN
  })

/** `wash` as strong as the look's words allow: a look the person makes may have a light page or dim words. */
export function clampWash(wash: Wash, fit: Fit): Wash {
  let by = 1
  for (let i = 0; i < TRIES && !isReadable(thinned(wash, by), fit); i += 1) by *= THINNER

  return by === 1 ? wash : thinned(wash, by)
}

/** The sky of one look: its base (page and glass), its wash for an hour, its weather's inks; `key` tells looks apart. */
export type SkyLook = Base & { key: string; wash(sky: Sky, scheme: Scheme): Wash; ink: Readonly<Record<Scheme, WeatherInk>> }

// Each ink of `inks` moved by `shift`, at its own strength; the names stay those of `inks`.
const tintAll = <T extends Readonly<Record<string, Tint>>>(inks: T, shift: Shift): T =>
  Object.fromEntries(Object.entries(inks).map(([name, [color, alpha]]): [string, Tint] => [name, [tinted(color, shift), alpha]])) as unknown as T

/** Tidemark's sky: the inks of sky-palette.ts as they are. */
export const TIDEMARK_LOOK: SkyLook = { ...TIDEMARK_BASE, key: '', wash: washOf, ink: WEATHER_INK }

const isHome = (ground: SkyGround, shift: Shift): boolean =>
  shift.turn === 0 && shift.keep === 1 && ground.dark.page === PAGE.dark && ground.light.page === PAGE.light && ground.glass === GLASS

function lookOf(ground: SkyGround): SkyLook {
  const shift = shiftOf(ground)
  // Tidemark told as a look is drawn exactly as before: no round trip through OKLCH.
  if (isHome(ground, shift)) return TIDEMARK_LOOK
  const base: Base = { page: { dark: ground.dark.page, light: ground.light.page }, glass: ground.glass }
  const washes = new Map<string, Wash>()

  return {
    ...base,
    key: JSON.stringify(ground),
    wash: (sky, scheme) => {
      const name = `${scheme} ${sky.phase} ${sky.weather ?? ''}`
      const made = washes.get(name) ?? clampWash(tintAll(washOf(sky, scheme), shift), { base, side: ground[scheme], scheme })
      washes.set(name, made)

      return made
    },
    ink: { dark: tintAll(WEATHER_INK.dark, shift), light: tintAll(WEATHER_INK.light, shift) },
  }
}

const HEX = /^#[0-9a-f]{6}$/i
const isHex = (value: unknown): value is string => typeof value === 'string' && HEX.test(value)
const isSide = (value: unknown): boolean => {
  const side = value as Record<string, unknown> | null

  return typeof side === 'object' && side !== null && isHex(side.page) && isHex(side.text) && isHex(side.dim)
}
/** Skins' `ground` as another mod reads it, or none where it is not one. */
export function groundIn(value: unknown): SkyGround | undefined {
  const ground = value as Record<string, unknown> | null
  if (typeof ground !== 'object' || ground === null || !isSide(ground.dark) || !isSide(ground.light) || !isHex(ground.muted)) return undefined

  return typeof ground.glass === 'number' && ground.glass > 0 && ground.glass < 1 ? (ground as SkyGround) : undefined
}

const looks = new Map<string, SkyLook>()

/** The sky of the look whose ground skins told; Tidemark's when it told none, or told Tidemark's own. */
export function skyLookOf(ground: SkyGround | null | undefined): SkyLook {
  if (ground === null || ground === undefined) return TIDEMARK_LOOK
  const key = JSON.stringify(ground)
  const known = looks.get(key) ?? lookOf(ground)
  looks.set(key, known)

  return known
}

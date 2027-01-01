import type { Weather } from './weather'

// What lies between a colour drawn behind the chat and the eye. The backdrop is seen through the app's glass (the page
// colour laid over it, skins' WORLD_GLASS), which leaves half of it. So a colour is chosen for what reaches the eye
// (shore-ink.ts) and drawn as what gives that under the glass (`under`); the modz panel's village and the foot scene,
// which have no glass over them, draw what reaches the eye itself (`seenOf`).

/** The Mürekkep page under the glass, as the app paints it in each scheme (skins' themes/tidemark.ts, surface-1). */
export const PAGE = { dark: '#14131a', light: '#f9f7f2' } as const
/** How much of the page the glass lays over the picture: skins' WORLD_GLASS.opacity (hooks/app-look.ts), which notes
 *  this file beside it. No test ties the two: a test may import only its own mod, and its `$.fs.read` is a stub. */
export const GLASS = 0.5
export type Scheme = keyof typeof PAGE
/** The page under the glass in each scheme and how much of it the glass lays on: Tidemark's here, a look's own
 *  from sky-look.ts. */
export type Base = { page: Readonly<Record<Scheme, string>>; glass: number }
export const TIDEMARK_BASE: Base = { page: PAGE, glass: GLASS }

/** A colour and how strongly it is laid on. */
export type Tint = readonly [color: string, alpha: number]
/** The wash of one sky: the upper corners, the band low over the hills, and the haze over the whole window under both. */
export type Wash = { top: Tint; horizon: Tint; haze: Tint }

/** The kinds of sky: a fair one, one greyed over, and a storm's, darker and bluer. */
export type Kind = 'clear' | 'dull' | 'storm'

// Weather that greys the whole sky: the sun or the moon only glimmers through, and no stars.
export const isDullOf = (weather: Weather | undefined): boolean => weather !== undefined && weather !== 'clear' && weather !== 'cloudy'

/** The kind of sky `weather` makes. */
export const kindOf = (weather: Weather | undefined): Kind => (weather === 'storm' ? 'storm' : isDullOf(weather) ? 'dull' : 'clear')

/** The inks of the weather in each scheme: cloud body, lit rim, shaded belly, the deck of a dull sky, what falls, fog. */
export type WeatherInk = Readonly<Record<'cloud' | 'rim' | 'belly' | 'deck' | 'storm' | 'drop' | 'flake' | 'fog', Tint>>
export const WEATHER_INK = {
  dark: { cloud: ['#ECE8E1', 0.42], rim: ['#F6F3EE', 0.25], belly: ['#B4AEC2', 0.34], deck: ['#9C97AA', 0.45], storm: ['#5E5A78', 0.85], drop: ['#CAD3E2', 0.7], flake: ['#F4F1EA', 0.9], fog: ['#C9C4CF', 0.42] },
  light: { cloud: ['#FFFFFF', 0.9], rim: ['#FFFFFF', 1], belly: ['#C9C3D2', 0.9], deck: ['#8D8796', 0.4], storm: ['#4A4552', 0.55], drop: ['#5F7290', 0.7], flake: ['#8D96A8', 0.9], fog: ['#BFB9C4', 0.55] },
} as const satisfies Record<Scheme, WeatherInk>

const HEX = /^#([0-9a-f]{6})$/i
export const rgbOf = (hex: string): [number, number, number] => {
  const found = HEX.exec(hex)?.[1]
  if (found === undefined) throw new Error(`sky-palette: not a #rrggbb colour: ${hex}`)
  const n = Number.parseInt(found, 16)

  return [n >> 16, (n >> 8) & 255, n & 255]
}
export const hexOf = (rgb: readonly number[]): string => `#${rgb.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`

/** `tint` laid on `under` at its alpha. */
export const over = (under: string, tint: Tint): string => {
  const a = rgbOf(under)
  const b = rgbOf(tint[0])

  return hexOf(a.map((v, i) => v + tint[1] * ((b[i] ?? 0) - v)))
}

/** What reaches the eye where `tints` are laid in turn over the page and the glass over them: what the panel paints. */
export const seenOf = (tints: Tint | readonly Tint[], scheme: Scheme, base: Base = TIDEMARK_BASE): string => {
  const layers = (typeof tints[0] === 'string' ? [tints] : tints) as readonly Tint[]
  const page = base.page[scheme]

  return over(layers.reduce(over, page), [page, base.glass])
}

/** What to draw under `glass` of `page` for `seen` to reach the eye, as near as a colour can. */
export const under = (seen: string, page: string, glass: number): string => {
  const below = rgbOf(page)

  return hexOf(rgbOf(seen).map((v, i) => (v - (below[i] ?? 0) * glass) / (1 - glass)))
}

const LINEAR = { knee: 0.04045, low: 12.92, offset: 0.055, scale: 1.055, power: 2.4 }
const channel = (v: number): number => {
  const s = v / 255

  return s <= LINEAR.knee ? s / LINEAR.low : ((s + LINEAR.offset) / LINEAR.scale) ** LINEAR.power
}
const LUMA = [0.2126, 0.7152, 0.0722] as const
/** WCAG relative luminance of `hex`. */
export const luminance = (hex: string): number => rgbOf(hex).reduce((sum, v, i) => sum + channel(v) * (LUMA[i] ?? 0), 0)
const FLARE = 0.05
/** WCAG contrast ratio of two colours. */
export const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)

  return ((hi ?? 0) + FLARE) / ((lo ?? 0) + FLARE)
}
/** How far apart two colours look, as the largest gap of one channel (0 to 255). */
export const gapOf = (a: string, b: string): number => Math.max(...rgbOf(a).map((v, i) => Math.abs(v - (rgbOf(b)[i] ?? 0))))

import type { Phase, Sky } from './sun'
import type { Weather } from './weather'

// One palette for the sky behind the chat (backdrop-sky.ts) and the window onto it in the modz panel (village.ts),
// so both show the same hour and the same weather. The backdrop is seen through the app's glass (the page colour laid
// over it, skins' WORLD_GLASS), which dims a picture to about a third: only inks lighter or more coloured than the
// page show at all. So each tint here is chosen for what reaches the eye (`through`), and the panel, which has no
// glass, draws that result itself (`seenOf`).

/** The Mürekkep page under the glass, as the app paints it in each scheme (skins' themes/tidemark.ts, surface-1). */
export const PAGE = { dark: '#14131a', light: '#f9f7f2' } as const
/** How much of the page the glass lays over the picture: skins' WORLD_GLASS.opacity (hooks/app-look.ts), which notes
 *  this file beside it. No test ties the two: a test may import only its own mod, and its `$.fs.read` is a stub. */
export const GLASS = 0.66
export type Scheme = keyof typeof PAGE
/** The page under the glass in each scheme and how much of it the glass lays on: Tidemark's here, a look's own
 *  from sky-look.ts. */
export type Base = { page: Readonly<Record<Scheme, string>>; glass: number }
export const TIDEMARK_BASE: Base = { page: PAGE, glass: GLASS }

/** A colour and how strongly it is laid on. */
export type Tint = readonly [color: string, alpha: number]
/** The wash of one sky: the upper corners, the band low over the hills, and a haze over the whole window (day only). */
export type Wash = { top: Tint; horizon: Tint; haze: Tint }

const NONE: Tint = ['#000000', 0]

// Night stays deep but not black: a blue-violet top and a faint horizon; day is the lightest, a blue-grey haze;
// dawn goes from a cool top to a warm low glow, dusk from violet to an orange band. A dull sky greys each hour.
const DARK: Record<Phase, { clear: Wash; dull: Wash }> = {
  dawn: { clear: { top: ['#5D6EA6', 0.9], horizon: ['#F2A27C', 0.7], haze: NONE }, dull: { top: ['#77788E', 0.8], horizon: ['#B39A92', 0.9], haze: NONE } },
  day: { clear: { top: ['#93AACB', 0.8], horizon: ['#CFD3DA', 0.6], haze: ['#A9B5C8', 0.32] }, dull: { top: ['#A3A2AE', 0.8], horizon: ['#B9B7C0', 0.75], haze: ['#A8A6B2', 0.2] } },
  dusk: { clear: { top: ['#7550AD', 1], horizon: ['#FF7B3A', 1], haze: NONE }, dull: { top: ['#77708C', 0.85], horizon: ['#B88878', 0.9], haze: NONE } },
  night: { clear: { top: ['#3243A0', 0.85], horizon: ['#5C5AA8', 0.8], haze: NONE }, dull: { top: ['#363A5E', 0.7], horizon: ['#4A4D70', 0.75], haze: NONE } },
}
const LIGHT: Record<Phase, { clear: Wash; dull: Wash }> = {
  dawn: { clear: { top: ['#8FA8E6', 0.8], horizon: ['#FFA27A', 0.75], haze: NONE }, dull: { top: ['#A9A9B8', 0.8], horizon: ['#C9AFA6', 0.8], haze: NONE } },
  day: { clear: { top: ['#7FB3EE', 0.9], horizon: ['#B9DAF6', 0.8], haze: ['#BBD5F0', 0.25] }, dull: { top: ['#9C9AA6', 0.8], horizon: ['#B4B2BC', 0.7], haze: ['#B4B2BC', 0.2] } },
  dusk: { clear: { top: ['#8F7FD6', 0.85], horizon: ['#FF8A4C', 0.75], haze: NONE }, dull: { top: ['#A49CB8', 0.8], horizon: ['#C9A090', 0.8], haze: NONE } },
  night: { clear: { top: ['#1E2A66', 0.8], horizon: ['#3B4A8A', 0.8], haze: NONE }, dull: { top: ['#3A3A50', 0.85], horizon: ['#55536A', 0.8], haze: NONE } },
}

// Weather that greys the whole sky: the sun or the moon only glimmers through, and no stars.
export const isDullOf = (weather: Weather | undefined): boolean => weather !== undefined && weather !== 'clear' && weather !== 'cloudy'

/** The wash of `sky` in `scheme`. */
export const washOf = (sky: Sky, scheme: Scheme): Wash => (scheme === 'dark' ? DARK : LIGHT)[sky.phase][isDullOf(sky.weather) ? 'dull' : 'clear']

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

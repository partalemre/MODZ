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
/** The wash of one sky: the upper corners, the band low over the hills, and the haze over the whole window under both. */
export type Wash = { top: Tint; horizon: Tint; haze: Tint }

type Skies = Record<Kind, Wash>
/** The kinds of sky a wash is made for: a fair one, one greyed over, and a storm's, darker and bluer. */
export type Kind = 'clear' | 'dull' | 'storm'

// The haze is the sky's middle, between its top and its horizon, so no bare page shows through as a dark stripe.
// Night is a deep blue going violet low down; day blue over a pale horizon, the lightest; dawn cool above a rose
// middle and a warm glow; dusk violet over a plum middle and an orange band. A dull sky greys each hour, snow and
// rain with it; a storm takes the light away.
const DARK: Record<Phase, Skies> = {
  dawn: { clear: { top: ['#4F69B8', 0.9], horizon: ['#FF9C80', 0.82], haze: ['#9A7FB0', 0.4] }, dull: { top: ['#6F7690', 0.8], horizon: ['#B79C92', 0.85], haze: ['#7D7C90', 0.45] }, storm: { top: ['#3B4060', 0.85], horizon: ['#83707A', 0.8], haze: ['#4A4C68', 0.5] } },
  day: { clear: { top: ['#729CCE', 0.92], horizon: ['#A9CBE8', 0.68], haze: ['#7FA6D8', 0.5] }, dull: { top: ['#8C9DB8', 0.85], horizon: ['#AEBCD0', 0.7], haze: ['#8797AE', 0.5] }, storm: { top: ['#4A5470', 0.9], horizon: ['#8A93A6', 0.7], haze: ['#566079', 0.55] } },
  dusk: { clear: { top: ['#5F4BB8', 1], horizon: ['#FF7A32', 1], haze: ['#A8508E', 0.5] }, dull: { top: ['#6D6888', 0.85], horizon: ['#BC8674', 0.9], haze: ['#756C86', 0.45] }, storm: { top: ['#3A3658', 0.9], horizon: ['#8A6268', 0.85], haze: ['#4A4360', 0.5] } },
  night: { clear: { top: ['#2A3C9C', 0.95], horizon: ['#6668C4', 0.75], haze: ['#2B3580', 0.55] }, dull: { top: ['#363C62', 0.75], horizon: ['#50567E', 0.75], haze: ['#343A5C', 0.5] }, storm: { top: ['#262A4C', 0.85], horizon: ['#454C74', 0.75], haze: ['#262B48', 0.6] } },
}
const LIGHT: Record<Phase, Skies> = {
  dawn: { clear: { top: ['#86A6EE', 0.85], horizon: ['#FFA57E', 0.8], haze: ['#F3C4C4', 0.45] }, dull: { top: ['#A5A9BC', 0.8], horizon: ['#CDB2A8', 0.8], haze: ['#BDBAC6', 0.4] }, storm: { top: ['#8288A4', 0.85], horizon: ['#B79FA0', 0.8], haze: ['#9DA0B4', 0.5] } },
  day: { clear: { top: ['#5FA6F2', 0.95], horizon: ['#CBE6FB', 0.8], haze: ['#A5D0F8', 0.5] }, dull: { top: ['#839AB8', 0.85], horizon: ['#BFCDDE', 0.8], haze: ['#AFC0D4', 0.5] }, storm: { top: ['#747C92', 0.9], horizon: ['#A5ACBA', 0.75], haze: ['#939BAC', 0.5] } },
  dusk: { clear: { top: ['#8C7BDC', 0.9], horizon: ['#FF8E52', 0.8], haze: ['#EFA5BE', 0.45] }, dull: { top: ['#A098B8', 0.8], horizon: ['#CDA090', 0.8], haze: ['#B8AEBE', 0.4] }, storm: { top: ['#7D7698', 0.85], horizon: ['#B08C8A', 0.8], haze: ['#9A92A8', 0.5] } },
  night: { clear: { top: ['#1F2E78', 0.82], horizon: ['#4A5CA6', 0.75], haze: ['#5E70B8', 0.35] }, dull: { top: ['#3A3E58', 0.8], horizon: ['#585C78', 0.75], haze: ['#70748C', 0.3] }, storm: { top: ['#2C3048', 0.8], horizon: ['#4C5070', 0.75], haze: ['#5C6080', 0.35] } },
}

// Weather that greys the whole sky: the sun or the moon only glimmers through, and no stars.
export const isDullOf = (weather: Weather | undefined): boolean => weather !== undefined && weather !== 'clear' && weather !== 'cloudy'

/** The kind of sky `weather` makes. */
export const kindOf = (weather: Weather | undefined): Kind => (weather === 'storm' ? 'storm' : isDullOf(weather) ? 'dull' : 'clear')

/** The wash of `sky` in `scheme`. */
export const washOf = (sky: Sky, scheme: Scheme): Wash => (scheme === 'dark' ? DARK : LIGHT)[sky.phase][kindOf(sky.weather)]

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

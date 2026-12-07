import type { AppGround } from './skin'

// What the sky behind the chat is mixed over, told to savvy-progress (its sky-palette.ts reads `skins.ground`): the
// page the chat sits on in each scheme and the words over it, as the app is painted (app-look.ts), the muted ink the
// sky may take its colour from when the page has none, and how much of the page the glass lays over the picture.
// The glass is thickened past its usual strength only where a white (or, on paper, black) speck in the picture
// would leave body text under 4.5:1: a lighter page or dimmer words need more veil.

export type GroundSide = { page: string; text: string; dim: string }
export type SkyGround = { dark: GroundSide; light: GroundSide; muted: string; glass: number }

const AA = 4.5
const GLASS_STEP = 0.01
const GLASS_MAX = 0.95
// What a side falls back to where a look names no anchor: the app's own page and words (look-pictures.ts, APP).
const FALLBACK = {
  dark: { page: '#1f1e1d', text: '#c3c0b6', dim: '#7d7a72' },
  light: { page: '#faf9f5', text: '#3d3d3a', dim: '#8f8c84' },
} as const

const channels = (hex: string): number[] => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16))
const LINEAR = { knee: 0.04045, low: 12.92, offset: 0.055, scale: 1.055, power: 2.4 }
const LUMA = [0.2126, 0.7152, 0.0722] as const
const FLARE = 0.05
const luminance = (hex: string): number =>
  channels(hex).reduce((sum, value, i) => {
    const s = value / 255

    return sum + (s <= LINEAR.knee ? s / LINEAR.low : ((s + LINEAR.offset) / LINEAR.scale) ** LINEAR.power) * (LUMA[i] ?? 0)
  }, 0)
const contrast = (a: string, b: string): number => {
  const [hi = 0, lo = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x)

  return (hi + FLARE) / (lo + FLARE)
}
// `share` of `page` laid over `ink`.
const veiled = (ink: string, page: string, share: number): string =>
  `#${channels(ink).map((value, i) => Math.round(value + share * ((channels(page)[i] ?? 0) - value)).toString(16).padStart(2, '0')).join('')}`

/** The least glass from `base` up that keeps `side`'s text at AA over the boldest `ink` the picture can hold. */
export function glassFor(side: GroundSide, ink: string, base: number): number {
  let glass = base
  while (glass < GLASS_MAX && contrast(veiled(ink, side.page, glass), side.text) < AA) glass += GLASS_STEP

  return Math.round(glass * 100) / 100
}

type Scheme = keyof typeof FALLBACK
/** The pages the design system resolved for the chat (`surface-1`), where known: a look names only its `surface-0`. */
export type Pages = Partial<Record<Scheme, string>>

const sideOf = (anchors: AppGround, scheme: Scheme, page: string | undefined): GroundSide => ({
  page: page ?? anchors['surface-1'] ?? anchors['surface-0'] ?? FALLBACK[scheme].page,
  text: anchors['text-primary'] ?? FALLBACK[scheme].text,
  dim: anchors['text-muted'] ?? FALLBACK[scheme].dim,
})

/** The ground of a look painted with `anchors` on `pages`, its band's `muted` ink, and the glass at least `base`. */
export function skyGroundOf(anchors: { dark: AppGround; light: AppGround }, look: { muted: string; pages: Pages }, base: number): SkyGround {
  const { muted, pages } = look
  const dark = sideOf(anchors.dark, 'dark', pages.dark)
  const light = sideOf(anchors.light, 'light', pages.light)

  return { dark, light, muted, glass: Math.max(glassFor(dark, '#ffffff', base), glassFor(light, '#000000', base)) }
}

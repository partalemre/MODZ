import type { AppGround } from './skin'

// What the sky behind the chat is mixed over, told to savvy-progress (its sky-palette.ts reads `skins.ground`): the
// page the chat sits on in each scheme and the words over it, as the app is painted (app-look.ts), the muted ink the
// sky may take its colour from when the page has none, and how much of the page the glass lays over the picture. That
// words read over the picture is the drawing's own care (savvy-progress, shore-ink.ts `readable`).

export type GroundSide = { page: string; text: string; dim: string }
export type SkyGround = { dark: GroundSide; light: GroundSide; muted: string; glass: number }

// What a side falls back to where a look names no anchor: the app's own page and words (look-pictures.ts, APP).
const FALLBACK = {
  dark: { page: '#1f1e1d', text: '#c3c0b6', dim: '#7d7a72' },
  light: { page: '#faf9f5', text: '#3d3d3a', dim: '#8f8c84' },
} as const

type Scheme = keyof typeof FALLBACK
/** The pages the design system resolved for the chat (`surface-1`), where known: a look names only its `surface-0`. */
export type Pages = Partial<Record<Scheme, string>>

const sideOf = (anchors: AppGround, scheme: Scheme, page: string | undefined): GroundSide => ({
  page: page ?? anchors['surface-1'] ?? anchors['surface-0'] ?? FALLBACK[scheme].page,
  text: anchors['text-primary'] ?? FALLBACK[scheme].text,
  dim: anchors['text-muted'] ?? FALLBACK[scheme].dim,
})

/** The ground of a look painted with `anchors` on `pages`, its band's `muted` ink, and the `glass`. */
export function skyGroundOf(anchors: { dark: AppGround; light: AppGround }, look: { muted: string; pages: Pages }, glass: number): SkyGround {
  const { muted, pages } = look

  return { dark: sideOf(anchors.dark, 'dark', pages.dark), light: sideOf(anchors.light, 'light', pages.light), muted, glass }
}

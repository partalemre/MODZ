// The hub's two small pictures on the desktop; every word of it is Text (hub-desk.tsx). The identity is the film's
// pixel grid (kit/pixels.ts): the head spells MODZ in its letters, small, and each row's mark is a glyph on the same
// grid. Each mark wears its mod's kind colour (DESIGN.md rule C), the same wherever the mod appears; amber or red
// take over while it waits or fails, and while its work runs the mark breathes.
import type { HubCard } from '../types'
import type { Drawing } from './draw'
import { pixelGlyph, pixelWord } from './kit/pixels'
import { svgDoc } from './theme'
import type { RoleName, Theme } from './theme'

// The wordmark is the panel's name, not a headline: about one line of text tall.
const MARK = { cell: 2, pitch: 2.4, gap: 4 }
const MARK_ROWS = 7
const MARK_PAD = 2
// A row's mark sits beside the name, a little under one line of text.
const ICON = { box: 16, cell: 2, pitch: 2.5 }
const ICON_PAD = 2
const ICON_PX = ICON.box + ICON_PAD * 2
// The name beside the mark is a native button about this tall on the desktop (DESIGN.md §0.6b): the mark is drawn
// as tall and centred in it, so the glyph sits on the name's line, not above it.
const NAME_PX = 28

export function hubMarkSvg(theme: Theme): Drawing & { width: number } {
  const height = Math.round(MARK_ROWS * MARK.pitch + MARK_PAD * 2)
  const mark = pixelWord('modz', { x: MARK_PAD, y: MARK_PAD, ...MARK, className: 'fg-edit' })
  const width = Math.ceil(mark.width + MARK_PAD * 2)

  return { source: svgDoc({ width, height, theme, body: mark.svg }), alt: 'modz', width, height }
}

// A state that needs the person outranks the mod's colour.
const ALARM: Partial<Record<HubCard['tone'], RoleName>> = { warn: 'warn', bad: 'danger' }

export function glyphInk(role: RoleName, card: HubCard | null): { ink: RoleName; isLive: boolean } {
  const hasNews = card !== null && (card.detail !== '' || card.live !== undefined)
  const alarm = hasNews ? ALARM[card.tone] : undefined

  return { ink: alarm ?? role, isLive: alarm === undefined && hasNews && card.tone === 'live' }
}

// The glyph sits on a faint tile of its own colour, so it reads as a small coloured object, not a grey stamp.
const TILE = { radius: 4, opacity: 0.16 }

export function hubIconSvg(spec: { icon: string; role: RoleName; card: HubCard | null; theme: Theme }): Drawing & { width: number } {
  const { ink, isLive } = glyphInk(spec.role, spec.card)
  const top = (NAME_PX - ICON.box) / 2
  const tile = `<rect x="${ICON_PAD}" y="${top}" width="${ICON.box}" height="${ICON.box}" rx="${TILE.radius}" class="fg-${ink}" opacity="${TILE.opacity}"/>`
  const body = tile + pixelGlyph(spec.icon, { x: ICON_PAD, y: top, ...ICON, className: isLive ? `fg-${ink} breathe` : `fg-${ink}` })

  return { source: svgDoc({ width: ICON_PX, height: NAME_PX, theme: spec.theme, body }), alt: '', width: ICON_PX, height: NAME_PX }
}


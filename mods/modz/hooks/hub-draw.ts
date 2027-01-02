// The hub's two small pictures on the desktop; every word of it is Text (hub-desk.tsx). The identity is the film's
// pixel grid (kit/pixels.ts): the head spells MODZ in its letters, small, and each row's mark is a glyph on the same
// grid. Each mark wears its mod's kind colour (DESIGN.md rule C), the same wherever the mod appears; amber or red
// take over while it waits or fails, and while its work runs the mark breathes.
import type { HubCard, HubMeter } from '../types'
import { pixelGlyph, pixelWord } from './kit/pixels'
import { DARK, LIGHT, MOTION_CSS, REDUCED, SCHEME } from './theme'
import type { RoleName, Theme } from './theme'

export type Drawing = { source: string; alt: string; height: number }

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

// A small picture in one ink: only that ink's colour for both schemes, not the whole palette. The hub draws a
// dozen of these on every redraw; with every colour each one carried some three thousand characters to the app.
function inkDoc(o: { width: number; height: number; theme: Theme; ink: RoleName; body: string }): string {
  const cls = `.fg-${o.ink}`
  const dark = `{fill:${DARK.roles[o.ink].fg}}`
  const css = `:root{color-scheme:${SCHEME[o.theme]}}${cls}{fill:${LIGHT.roles[o.ink].fg}}svg.t-dark ${cls}${dark}@media (prefers-color-scheme: dark){svg.t-auto ${cls}${dark}}`

  return `<svg xmlns="http://www.w3.org/2000/svg" class="t-${o.theme}" width="${o.width}" height="${o.height}" viewBox="0 0 ${o.width} ${o.height}"><style>${css}${MOTION_CSS}${REDUCED}</style>${o.body}</svg>`
}

export function hubMarkSvg(theme: Theme): Drawing & { width: number } {
  const height = Math.round(MARK_ROWS * MARK.pitch + MARK_PAD * 2)
  const mark = pixelWord('modz', { x: MARK_PAD, y: MARK_PAD, ...MARK, className: 'fg-edit' })
  const width = Math.ceil(mark.width + MARK_PAD * 2)

  return { source: inkDoc({ width, height, theme, ink: 'edit', body: mark.svg }), alt: 'modz', width, height }
}

// A plan as a short bar: one piece a step while they can be told apart, one whole bar past that. Narrower than the
// narrowest pane, so it is never scaled.
const BAR = { width: 240, height: 6, under: 4, gap: 3, pieces: 16, radius: 3, now: 0.45, rest: 0.16 }

export function progressSvg(progress: { done: number; total: number }, theme: Theme): Drawing & { width: number } {
  const { width, height, gap, pieces, radius } = BAR
  const { done, total } = progress
  const rect = (x: number, w: number, opacity: number) => `<rect x="${x.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="${height}" rx="${radius}" class="fg-plan" opacity="${opacity}"/>`
  const piece = (width + gap) / total
  const body = total <= pieces
    ? Array.from({ length: total }, (_, i) => rect(i * piece, piece - gap, i < done ? 1 : i === done ? BAR.now : BAR.rest)).join('')
    : rect(0, width, BAR.rest) + rect(0, Math.max(height, (width * done) / total), 1)

  return { source: inkDoc({ width, height: height + BAR.under, theme, ink: 'plan', body }), alt: `${done}/${total}`, width, height: height + BAR.under }
}

// An allowance as a phone's battery: what is left of it is filled. Its own ink while there is plenty, amber and red as
// the mod that measures it says.
const METER = { width: 96, height: 6, radius: 3, rest: 0.18, least: 3, box: 20 }
const METER_INK: Record<HubMeter['tone'], RoleName> = { idle: 'ok', warn: 'warn', bad: 'danger' }

export function meterSvg(meter: HubMeter, theme: Theme): Drawing & { width: number } {
  const { width, height, radius, box } = METER
  const ink = METER_INK[meter.tone]
  const y = (box - height) / 2
  const rect = (w: number, opacity: number) => `<rect x="0" y="${y}" width="${w.toFixed(1)}" height="${height}" rx="${radius}" class="fg-${ink}" opacity="${opacity}"/>`
  const full = meter.left === 0 ? '' : rect(Math.max(METER.least, (width * meter.left) / 100), 1)

  return { source: inkDoc({ width, height: box, theme, ink, body: rect(width, METER.rest) + full }), alt: '', width, height: box }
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

  return { source: inkDoc({ width: ICON_PX, height: NAME_PX, theme: spec.theme, ink, body }), alt: '', width: ICON_PX, height: NAME_PX }
}


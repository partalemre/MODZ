// The hub's two small pictures on the desktop; every word of it is Text (hub-desk.tsx). The identity is the film's
// pixel grid (kit/pixels.ts): the head spells MODZ in its letters, small, and each row's mark is a glyph on the same
// grid. Colour is state alone and lives in the mark: clay while work runs, amber while it waits, red when it fails.
import type { HubCard } from '../types'
import type { Drawing } from './draw'
import { pixelGlyph, pixelWord } from './kit/pixels'
import { svgDoc } from './theme'
import type { Theme } from './theme'

// The wordmark is the panel's name, not a headline: about one line of text tall.
const MARK = { cell: 2, pitch: 2.4, gap: 4 }
const MARK_ROWS = 7
const MARK_PAD = 2
// A row's mark sits beside the name, a little under one line of text.
const ICON = { box: 16, cell: 2, pitch: 2.5 }
const ICON_PAD = 2
const ICON_PX = ICON.box + ICON_PAD * 2

export function hubMarkSvg(theme: Theme): Drawing & { width: number } {
  const height = Math.round(MARK_ROWS * MARK.pitch + MARK_PAD * 2)
  const mark = pixelWord('modz', { x: MARK_PAD, y: MARK_PAD, ...MARK, className: 'fg-edit' })
  const width = Math.ceil(mark.width + MARK_PAD * 2)

  return { source: svgDoc({ width, height, theme, body: mark.svg }), alt: 'modz', width, height }
}

// The mark's paint: the state worth a glance, else the quiet ink.
const INK: Partial<Record<HubCard['tone'], string>> = { live: 'fg-edit', warn: 'fg-warn', bad: 'fg-danger' }

function glyphInk(card: HubCard | null): string {
  if (card === null || (card.detail === '' && card.live === undefined)) return 'f-mid'

  return INK[card.tone] ?? 'f-mid'
}

export function hubIconSvg(spec: { icon: string; card: HubCard | null; theme: Theme }): Drawing {
  const size = ICON_PX
  const body = pixelGlyph(spec.icon, { x: ICON_PAD, y: ICON_PAD, ...ICON, className: glyphInk(spec.card) })

  return { source: svgDoc({ width: size, height: size, theme: spec.theme, body }), alt: '', height: size }
}


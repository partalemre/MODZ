import { escape, groupLabel, meter, sizedFigure, svgDoc } from './svg'
import type { SvgDoc } from './svg'
import { fillOf } from './theme'
import type { Tone } from './theme'

// The allowance on the desktop: one figure a limit, laid on the pane in a grid with no box around each. Each is three
// short lines: what it is with its figure at the right, a slim meter with its pace tick, and when it refills; a fourth
// only when its pace needs saying. While a turn runs, a dot breathes before the first.

/** `refill`: when the window refills; `caption`: the range its readings span, for the picture's words alone. */
export type Tile = {
  label: string
  refill: string
  value: string
  // The word after the figure ("left"), small; '' where the value says it all.
  unit: string
  note: string
  noteTone: Tone
  tone: Tone
  arc: { percent: number; pace: number | null } | null
  caption: string
}

export type TilesSpec = { title: string; tiles: readonly Tile[]; maxWidth: number; isLive?: boolean }

// One tile's place in the grid.
type TileBox = { x: number; y: number; width: number }

const TILE = { minW: 190, maxW: 260, h: 48, notedH: 64, gap: 28, rowGap: 16, foot: 6 } as const
const BAR = { top: 22, height: 6 } as const
const LIVE = { r: 3, gap: 7 } as const
// The accent is Claude's own clay: the one hue that says "happening now".
const BREATHE_CSS = '.breathe{animation:breathe 1.8s steps(9,end) infinite}@keyframes breathe{50%{opacity:.35}}'
const COLUMN_CHOICES = [4, 2, 1] as const

function columnsFor(count: number, maxWidth: number): { cols: number; tileW: number } {
  const fits = (cols: number) => cols * TILE.minW + (cols - 1) * TILE.gap <= maxWidth
  const cols = Math.min(count, COLUMN_CHOICES.find(fits) ?? 1)
  // A window alone spans the pane, as wide as the memory card under it; side by side each keeps a readable width.
  const tileW = cols === 1 ? maxWidth : Math.min(TILE.maxW, (maxWidth - (cols - 1) * TILE.gap) / cols)

  return { cols, tileW: Math.max(TILE.minW, Math.floor(tileW)) }
}

const textAt = (spec: { x: number; y: number; cls: string; size: number; value: string; weight?: number; anchor?: 'end' }): string =>
  `<text class="${spec.cls}" x="${spec.x}" y="${spec.y}" font-size="${spec.size}" font-weight="${spec.weight ?? 500}"${spec.anchor === undefined ? '' : ` text-anchor="${spec.anchor}"`}>${escape(spec.value)}</text>`

const figureText = (tile: Pick<Tile, 'value' | 'unit'>): string => (tile.unit === '' ? tile.value : `${tile.value} ${tile.unit}`)

// A note is drawn when it warns; the even pace is told in the page's details.
const isNoted = (tile: Tile): boolean => tile.note !== '' && tile.noteTone !== 'neutral'

function tileSvg(tile: Tile, { x, y, width }: TileBox, isLive: boolean): string {
  const bar = tile.arc === null ? '' : meter({ x, y: y + BAR.top, width, height: BAR.height, percent: tile.arc.percent, tone: tile.tone, pace: tile.arc.pace })

  return [
    isLive ? `<circle class="f-edit breathe" cx="${x + LIVE.r}" cy="${y + 9}" r="${LIVE.r}"/>` : '',
    groupLabel(tile.label, { x: isLive ? x + LIVE.r * 2 + LIVE.gap : x, y: y + 13 }),
    sizedFigure({ value: tile.value, unit: tile.unit, tone: tile.tone }, { end: x + width, y: y + 14 }),
    bar,
    textAt({ x, y: y + 44, cls: 'f-lo', size: 11.5, value: tile.refill }),
    isNoted(tile) ? textAt({ x, y: y + 60, cls: fillOf(tile.noteTone, 'lo'), size: 11.5, value: tile.note }) : '',
  ].join('')
}

export function tilesSvg(spec: TilesSpec): SvgDoc {
  const { cols, tileW } = columnsFor(spec.tiles.length, spec.maxWidth)
  const rows = Math.ceil(spec.tiles.length / cols)
  const width = cols * tileW + (cols - 1) * TILE.gap
  const rowHeights = Array.from({ length: rows }, (_, row) =>
    spec.tiles.slice(row * cols, (row + 1) * cols).some(isNoted) ? TILE.notedH : TILE.h,
  )
  const rowTops = rowHeights.map((_, row) => rowHeights.slice(0, row).reduce((sum, h) => sum + h + TILE.rowGap, 0))
  const tiles = spec.tiles.map((tile, index) => tileSvg(tile, { x: (index % cols) * (tileW + TILE.gap), y: rowTops[Math.floor(index / cols)] ?? 0, width: tileW }, spec.isLive === true && index === 0))
  const alt = [spec.title, ...spec.tiles.map(tile => `${tile.label} ${figureText(tile)} · ${[tile.refill, tile.note, tile.caption].filter(part => part !== '').join(' · ')}`)].join('; ')

  return svgDoc({ width, height: (rowTops[rows - 1] ?? 0) + (rowHeights[rows - 1] ?? 0) + TILE.foot, body: tiles.join(''), alt, css: BREATHE_CSS })
}

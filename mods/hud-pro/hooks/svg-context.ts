import type { ContextView, Segment } from './breakdown'
import { compact } from './format'
import { escape, groupLabel, measure, sparkline, svgDoc } from './svg'
import type { SvgDoc } from './svg'
import { fillOf } from './theme'
import type { Tone } from './theme'
import { words } from './words'

// The context section on the desktop, on the pane with no box: its label and its size, the percent left as large as the
// allowance's figure (one heading, one number: memory.ts), one segmented bar
// of the window by category in plain ink (stepped by opacity; the free space is the bare track), a legend that
// wraps, then the last turns' fill as a sparkline beside the "~N turns left" estimate.

export type ContextCardSpec = { view: ContextView | null; turns: readonly number[]; forecast: string; meta: string; width: number; value: string; unit?: string; tone: Tone }

const PAD = 0
const LABEL_Y = 13
const BAR = { y: 26, h: 8 } as const
const LEGEND = { top: 54, row: 18, size: 11.5, swatch: 8, gap: 16, inner: 6 } as const
const SPARK = { w: 120, h: 22, gap: 12 } as const
const NOTE_SIZE = 11.5
const FOOT_H = 40
const EMPTY_H = 22
const BOTTOM_PAD = 4
// The percent's line under the label, as tall as an allowance figure's (svg-tiles.ts).
const VALUE = { y: 40, size: 24, h: 34, unit: 13, gap: 6 } as const
// Used rows step down in strength by rank; the "Other" fold is the faintest.
const USED_OPACITY = [1, 0.72, 0.5, 0.34] as const
const OTHER_OPACITY = 0.2

// The free space is the bare track; its legend swatch is edged so it reads on the light card too.
function paintOf(segment: Segment, rank: number, isSwatch = false): string {
  if (segment.kind === 'free') return isSwatch ? 'class="f-track s-strong"' : 'class="f-track"'
  if (segment.kind === 'reserve') return 'class="f-strong"'
  const opacity = segment.kind === 'other' ? OTHER_OPACITY : (USED_OPACITY[rank] ?? OTHER_OPACITY)

  return `class="f-mid" fill-opacity="${opacity}"`
}

function barSvg(view: ContextView, width: number): string {
  let x = PAD
  const parts = view.segments.map((segment, rank) => {
    const share = (segment.tokens / view.total) * width
    const drawn = `<rect ${paintOf(segment, rank)} x="${x.toFixed(1)}" y="${BAR.y}" width="${share.toFixed(1)}" height="${BAR.h}"/>`
    x += share

    return drawn
  })
  const clip = `<clipPath id="ctx-bar"><rect x="${PAD}" y="${BAR.y}" width="${width}" height="${BAR.h}" rx="${BAR.h / 2}"/></clipPath>`

  return `${clip}<g clip-path="url(#ctx-bar)"><rect class="f-track" x="${PAD}" y="${BAR.y}" width="${width}" height="${BAR.h}"/>${parts.join('')}</g>`
}

// One legend entry: swatch, label, tokens; the entries wrap to new rows within the card.
function legendSvg(view: ContextView, width: number): { body: string; rows: number } {
  let x = PAD
  let row = 0
  const body = view.segments.map((segment, rank) => {
    const label = `${segment.label} `
    const value = compact(segment.tokens)
    const itemW = LEGEND.swatch + LEGEND.inner + measure(label, LEGEND.size) + measure(value, LEGEND.size, true)
    if (x > PAD && x + itemW > PAD + width) {
      row += 1
      x = PAD
    }
    const y = LEGEND.top + row * LEGEND.row
    const swatch = `<rect ${paintOf(segment, rank, true)} x="${x + 0.5}" y="${y - LEGEND.swatch + 0.5}" width="${LEGEND.swatch - 1}" height="${LEGEND.swatch - 1}" rx="2"/>`
    const textX = x + LEGEND.swatch + LEGEND.inner
    const text = `<text x="${textX.toFixed(1)}" y="${y}" font-size="${LEGEND.size}"><tspan class="f-mid">${escape(label)}</tspan><tspan class="f-hi num">${value}</tspan></text>`
    x += itemW + LEGEND.gap

    return swatch + text
  })

  return { body: body.join(''), rows: row + 1 }
}

function footSvg(spec: ContextCardSpec, top: number): string {
  const max = Math.max(...spec.turns, 1)
  const spark = sparkline({ x: PAD, y: top, width: SPARK.w, height: SPARK.h, values: spec.turns, max, tone: 'neutral' })
  const hasSpark = spark !== ''
  const noteX = hasSpark ? PAD + SPARK.w + SPARK.gap : PAD
  const caption = spec.turns.length > 1 ? words().lastTurns(spec.turns.length) : ''
  const note = spec.forecast === '' ? '' : `<text class="f-hi" x="${noteX}" y="${top + 10}" font-size="${NOTE_SIZE}" font-weight="600">${escape(spec.forecast)}</text>`
  const captionY = spec.forecast === '' ? top + 10 : top + SPARK.h + 2

  const captionText = caption === '' ? '' : `<text class="f-lo" x="${noteX}" y="${captionY}" font-size="10.5">${escape(caption)}</text>`

  return spark + note + captionText
}

function headSvg(spec: ContextCardSpec): string {
  const value = spec.value === '' ? '' : `<text class="${fillOf(spec.tone)} num" x="${PAD}" y="${VALUE.y}" font-size="${VALUE.size}" font-weight="650">${escape(spec.value)}</text>`
  const unitX = PAD + measure(spec.value, VALUE.size, true) + VALUE.gap
  const unit = spec.value === '' || spec.unit === undefined || spec.unit === '' ? '' : `<text class="f-lo" x="${unitX.toFixed(1)}" y="${VALUE.y}" font-size="${VALUE.unit}">${escape(spec.unit)}</text>`

  return [
    groupLabel(words().contextTitle, { x: PAD, y: LABEL_Y }),
    `<text class="f-lo num" x="${spec.width - PAD}" y="${LABEL_Y}" font-size="10.5" text-anchor="end">${escape(spec.meta)}</text>`,
    value,
    unit,
  ].join('')
}

export function contextSvg(spec: ContextCardSpec): SvgDoc {
  const inner = spec.width - PAD * 2
  const dy = spec.value === '' ? 0 : VALUE.h
  const legend = spec.view === null ? null : legendSvg(spec.view, inner)
  const middle =
    spec.view === null || legend === null
      ? `<text class="f-lo" x="${PAD}" y="${BAR.y + BAR.h}" font-size="${NOTE_SIZE}">${escape(words().noBreakdown)}</text>`
      : barSvg(spec.view, inner) + legend.body
  const footTop = legend === null ? BAR.y + EMPTY_H : LEGEND.top + (legend.rows - 1) * LEGEND.row + LEGEND.row
  const hasFoot = spec.turns.length > 1 || spec.forecast !== ''
  const height = (hasFoot ? footTop + FOOT_H : footTop) + BOTTOM_PAD - LEGEND.row / 2 + dy
  const foot = hasFoot ? footSvg(spec, footTop) : ''
  const alt = [words().contextTitle, [spec.value, spec.unit ?? ''].join(' ').trim(), spec.meta, ...(spec.view?.segments.map(segment => `${segment.label} ${compact(segment.tokens)}`) ?? []), spec.forecast].filter(part => part !== '').join(' · ')

  const body = dy === 0 ? middle + foot : `<g transform="translate(0 ${dy})">${middle}${foot}</g>`

  return svgDoc({ width: spec.width, height, body: headSvg(spec) + body, alt })
}

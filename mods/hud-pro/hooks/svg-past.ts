import { compact } from './format'
import { LEVELS } from './past'
import { escape, groupLabel, measure, svgDoc } from './svg'
import type { SvgDoc } from './svg'
import { weekdays, words } from './words'
import type { HudCell, HudPast } from '../types'

// The history section on the desktop, on the pane with no box: its label and the range, four figures in two columns (active days, sessions,
// tokens, the most used model), and beside them a GitHub-style heatmap, a column per week and a row per weekday,
// Sunday on top, each day shaded in plain ink by its tokens against the range's busiest day. A column is as wide as
// its longest word measured, so no label runs into the next; where two columns do not fit they stack, and where the
// card is too narrow for figures and heatmap side by side, the heatmap goes under the figures.

const PAD = 0
const LABEL_Y = 13
const TOP = 28
const STAT = { minW: 104, gap: 16, h: 48, value: 17, label: 10.5, labelY: 34 } as const
const STAT_COLUMNS = 2
const CELL = { size: 11, gap: 3, radius: 2 } as const
const DAYS_PER_WEEK = 7
const HEAT_GAP = 16
// The weekday letters under a week's row of days.
const LETTER = { size: 10, gap: 4, descent: 3 } as const
const BOTTOM_PAD = 2
// The shade of each level above none, in ink: the busiest day is full strength.
const LEVEL_OPACITY = [0, 0.3, 0.5, 0.75, 1] as const

export type PastCardSpec = { past: HudPast; width: number }

const stride = CELL.size + CELL.gap
const weeksOf = (cells: readonly HudCell[]): number => Math.ceil(((cells[0]?.weekday ?? 0) + cells.length) / DAYS_PER_WEEK)

function statsOf(past: HudPast): Array<{ value: string; label: string }> {
  return [
    { value: `${past.activeDays}/${past.range}`, label: words().activeDays },
    { value: String(past.sessions), label: words().sessions },
    { value: compact(past.tokens), label: words().tokens },
    { value: past.model ?? '—', label: words().topModel },
  ]
}

type Grid = { columns: number; w: number }

// The figures' columns (their values drawn in the mono `num` face): each as wide as the widest value or label plus a gap; one column where two would overflow.
function gridOf(past: HudPast, width: number): Grid {
  const widest = Math.max(...statsOf(past).map(stat => Math.max(measure(stat.value, STAT.value, true), measure(stat.label, STAT.label))))
  const w = Math.max(STAT.minW, Math.ceil(widest + STAT.gap))

  return { columns: STAT_COLUMNS * w <= width ? STAT_COLUMNS : 1, w }
}

function statsSvg(past: HudPast, spec: { top: number; grid: Grid }): string {
  const { top, grid } = spec

  return statsOf(past)
    .map((stat, index) => {
      const x = PAD + (index % grid.columns) * grid.w
      const y = top + Math.floor(index / grid.columns) * STAT.h
      const value = `<text class="f-hi num" x="${x}" y="${y + STAT.value + 2}" font-size="${STAT.value}" font-weight="620">${escape(stat.value)}</text>`

      return `${value}<text class="f-lo" x="${x}" y="${y + STAT.labelY}" font-size="${STAT.label}">${escape(stat.label)}</text>`
    })
    .join('')
}

function cellSvg(cell: HudCell, at: { x: number; y: number }): string {
  const paint = cell.level === 0 ? 'class="f-track"' : `class="f-mid" fill-opacity="${LEVEL_OPACITY[Math.min(LEVELS, cell.level)]}"`
  const tip = escape(words().dayTokens(cell.day, compact(cell.tokens)))

  return `<rect ${paint} x="${at.x}" y="${at.y}" width="${CELL.size}" height="${CELL.size}" rx="${CELL.radius}"><title>${tip}</title></rect>`
}

// A heatmap's size and drawing. A week is one row of seven days, each with its weekday's letter under it; a month is
// a column per week and a row per weekday, Sunday on top.
type Heat = { w: number; h: number; draw: (origin: { x: number; y: number }) => string }

function weekHeat(cells: readonly HudCell[]): Heat {
  const letterY = CELL.size + LETTER.gap + LETTER.size
  const draw = (origin: { x: number; y: number }) =>
    cells
      .map((cell, index) => {
        const x = origin.x + index * stride
        const letter = (weekdays()[cell.weekday] ?? '').charAt(0)

        return `${cellSvg(cell, { x, y: origin.y })}<text class="f-lo" x="${x + CELL.size / 2}" y="${origin.y + letterY}" font-size="${LETTER.size}" text-anchor="middle">${escape(letter)}</text>`
      })
      .join('')

  return { w: cells.length * stride - CELL.gap, h: letterY + LETTER.descent, draw }
}

function monthHeat(cells: readonly HudCell[]): Heat {
  const first = cells[0]?.weekday ?? 0
  const draw = (origin: { x: number; y: number }) =>
    cells
      .map((cell, index) => {
        const place = first + index
        const x = origin.x + Math.floor(place / DAYS_PER_WEEK) * stride
        const y = origin.y + (place % DAYS_PER_WEEK) * stride

        return cellSvg(cell, { x, y })
      })
      .join('')

  return { w: weeksOf(cells) * stride - CELL.gap, h: DAYS_PER_WEEK * stride - CELL.gap, draw }
}

const heatOf = (cells: readonly HudCell[]): Heat => (cells.length <= DAYS_PER_WEEK ? weekHeat(cells) : monthHeat(cells))

export function pastSvg(spec: PastCardSpec): SvgDoc {
  const { past, width } = spec
  const grid = gridOf(past, width)
  const statsW = grid.columns * grid.w
  const heat = heatOf(past.cells)
  const isBeside = PAD + statsW + HEAT_GAP + heat.w + PAD <= width
  const statsH = Math.ceil(statsOf(past).length / grid.columns) * STAT.h
  const heatAt = isBeside ? { x: width - PAD - heat.w, y: TOP } : { x: PAD, y: TOP + statsH }
  const height = (isBeside ? TOP + Math.max(statsH, heat.h) : heatAt.y + heat.h) + BOTTOM_PAD
  const range = words().lastDays(past.range)
  const head = [
    groupLabel(words().pastTitle, { x: PAD, y: LABEL_Y }),
    `<text class="f-lo" x="${width - PAD}" y="${LABEL_Y}" font-size="12" text-anchor="end">${escape(range)}</text>`,
  ].join('')
  const alt = [words().pastTitle, range, ...statsOf(past).map(stat => `${stat.label} ${stat.value}`)].join(' · ')

  return svgDoc({ width, height, body: head + statsSvg(past, { top: TOP, grid }) + heat.draw(heatAt), alt })
}

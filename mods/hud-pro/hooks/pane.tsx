import type { RenderElement } from 'claude-code'

import { AHEAD_POINTS, cachePercent, compact, CONTEXT, costText, percentText, resetText, sparkText } from './format'
import { costSeries, seriesOf } from './history'
import { contextCard } from './context-card'
import type { CardView, PaneSvg } from './context-card'
import { HomeButton } from './home'
import { barTree, toneText } from './line'
import type { Ui } from './line'
import { gaugeValue, gaugeViews } from './model'
import type { Forecasts, GaugeView } from './model'
import { motion } from './pane-motion'
import { pastCard } from './past-card'
import { ordered, sectionsTree, sectionTree } from './sections'
import type { SectionsView } from './sections'
import type { PastView } from './past'
import { tilesSvg } from './svg-tiles'
import type { Tile } from './svg-tiles'
import { usageWords } from './usage-words'
import { words } from './words'
import type { HudSample, HudTurn, HudUsage } from '../types'

// `/hud full`: figures with meters and sparklines on the desktop, rows with text sparklines
// on the terminal; then the context card, the history card, and the turn's tokens under both.

// What the context card reads beyond the pane's own figures.
export type CardData = Pick<CardView, 'view' | 'turns' | 'lastCompact' | 'isCompacting' | 'compact'>

export type PaneView = {
  usage: HudUsage | null
  history: HudSample[]
  turn: HudTurn | null
  columns: number
  nowMs: number
  forecasts: Forecasts
  card: CardData
  // A turn is running: a dot breathes by the title.
  isLive: boolean
  // The last 7 or 30 days from the transcripts; null until they have been read.
  past: PastView | null
  // Pace and the other meter mods' sections, and the one a mod's command asked the pane to lead with.
  sections: SectionsView
  focus: string | null
  svg?: PaneSvg
}

// A desktop pane reports about 9 px a column (a 365 px body reads 40), wider than the reply column.
const PX_PER_COLUMN = 9
const BAR_MAX = 24
const BAR_MIN = 8
const ROW_CHROME = 48
const LABEL_WIDTH = 7
const COST_HEADROOM = 1.15

function rangeText(series: readonly number[]): string {
  if (series.length < 2) return ''

  return words().range(percentText(Math.min(...series)), percentText(Math.max(...series)))
}

// The context's free room is the card's to say (with the reserve set apart), so the tile does not say a second figure.
function noteOf(gauge: GaugeView): { note: string; noteTone: Tile['noteTone'] } {
  if (gauge.id !== CONTEXT && gauge.forecast !== '') return { note: gauge.forecast, noteTone: gauge.tone }
  if (gauge.pace !== null) {
    const ahead = Math.round(gauge.percent - gauge.pace)
    if (ahead >= AHEAD_POINTS) return { note: words().ahead(ahead), noteTone: gauge.tone }

    return { note: words().pace(percentText(gauge.pace)), noteTone: 'neutral' }
  }
  if (gauge.id === CONTEXT && gauge.tone !== 'neutral') return { note: words().timeToCompact, noteTone: gauge.tone }

  return { note: '', noteTone: 'neutral' }
}

function gaugeTile(gauge: GaugeView, view: PaneView): Tile {
  const series = seriesOf(view.history, gauge.id)
  const context = view.usage?.context ?? null
  const reset = gauge.reset === '' ? '' : resetText(gauge.reset)
  const meta = gauge.id === CONTEXT && context !== null ? `${compact(context.tokens)} / ${compact(context.window)}` : reset

  return {
    label: gauge.long,
    meta,
    value: gaugeValue(gauge),
    ...noteOf(gauge),
    tone: gauge.tone,
    // The pace tick at whole points, as its note reads it: the clock moves it every few seconds otherwise.
    arc: { percent: gauge.percent, pace: gauge.pace === null ? null : Math.round(gauge.pace) },
    series,
    seriesMax: 100,
    caption: rangeText(series),
  }
}

// A limit window means a subscription: its dollars are list-price arithmetic, not a bill.
const isSubscriber = (view: PaneView): boolean => view.usage?.gauges.some(gauge => gauge.id !== CONTEXT) === true

function costTile(usd: number, view: PaneView): Tile {
  const series = costSeries(view.history)
  const turn = view.turn
  const turnTokens = turn === null ? 0 : turn.input + turn.output

  return {
    label: words().sessionCost,
    meta: '',
    value: costText(usd),
    note: turn === null ? '' : words().lastTurnTokens({ tokens: compact(turnTokens), count: turnTokens }),
    noteTone: 'neutral',
    tone: 'neutral',
    arc: null,
    series,
    seriesMax: Math.max(...series, usd) * COST_HEADROOM,
    caption: [isSubscriber(view) ? usageWords().listPrice : '', words().thisSession, series.length < 2 ? '' : words().readings(series.length)].filter(part => part !== '').join(' · '),
  }
}

// What a tile shows without the clock: a reset's countdown, the pace tick and a pace note move with time alone,
// and redraw the tiles without the sweep a real change gets.
function stillTile(tile: Tile, gauge: GaugeView | undefined) {
  const isCountdown = gauge !== undefined && gauge.reset !== ''
  const isPaceNote = gauge !== undefined && gauge.pace !== null && tile.note !== gauge.forecast

  return { ...tile, meta: isCountdown ? '' : tile.meta, note: isPaceNote ? '' : tile.note, arc: tile.arc?.percent ?? null }
}

// The session's cost here only where no cost tile says it.
function summaryText(view: PaneView, hasCostTile: boolean): string {
  const cost = hasCostTile ? null : (view.usage?.costUsd ?? null)

  return [words().readings(view.history.length), cost === null ? '' : words().sessionAt(costText(cost))].filter(part => part !== '').join(' · ')
}

function turnText(turn: HudTurn): string {
  return words().turn({ input: compact(turn.input), output: compact(turn.output), cache: percentText(cachePercent(turn)), requests: turn.requests })
}

function terminalRow(ui: Ui, gauge: GaugeView, view: PaneView) {
  const { Box, Text } = ui
  const width = Math.max(BAR_MIN, Math.min(BAR_MAX, view.columns - ROW_CHROME))
  const series = seriesOf(view.history, gauge.id)
  // An estimate takes the range's place, so the row keeps its length.
  const forecast = gauge.id === CONTEXT ? '' : gauge.forecast
  const extras = [forecast, gauge.reset === '' ? '' : words().resetsIn(gauge.reset), forecast === '' ? rangeText(series) : ''].filter(part => part !== '')

  return (
    <Box key={`gauge-${gauge.id}`} flexDirection="row" columnGap={1}>
      <Text dimColor>{gauge.short.padEnd(LABEL_WIDTH)}</Text>
      {barTree(ui, { gauge, width })}
      {toneText(ui, { text: gaugeValue(gauge), tone: gauge.tone })}
      {extras.length > 0 && <Text dimColor>{`· ${extras.join(' · ')}`}</Text>}
      {series.length > 1 && <Text dimColor>{sparkText(series, 100)}</Text>}
    </Box>
  )
}

function cardOf(view: PaneView, gauges: readonly GaugeView[], width?: number): CardView {
  const forecast = gauges.find(gauge => gauge.id === CONTEXT)?.forecast ?? ''

  return {
    ...view.card,
    forecast,
    context: view.usage?.context ?? null,
    columns: view.columns,
    ...(width === undefined || view.svg === undefined ? {} : { width, svg: view.svg }),
  }
}

function terminalBody(ui: Ui, view: PaneView, gauges: readonly GaugeView[]) {
  const { Box, Text } = ui

  return (
    <Box flexDirection="column">
      <Box flexDirection="row" justifyContent="space-between">
        <Text bold>{words().limits}</Text>
        <Text dimColor>{summaryText(view, false)}</Text>
      </Box>
      <Box flexDirection="column" marginTop={1}>
        {gauges.map(gauge => terminalRow(ui, gauge, view))}
      </Box>
      {sectionsTree(ui, restOf(view))}
      {contextCard(ui, cardOf(view, gauges))}
      {view.past !== null && pastCard(ui, view.past)}
    </Box>
  )
}

function body(ui: Ui, view: PaneView, usage: HudUsage) {
  const { Box } = ui
  const gauges = gaugeViews(usage, view.nowMs, view.forecasts)
  if (view.svg === undefined) return terminalBody(ui, view, gauges)
  const tiles = [...gauges.map(gauge => gaugeTile(gauge, view)), ...(usage.costUsd === null ? [] : [costTile(usage.costUsd, view)])]
  const spec = { title: words().limits, meta: summaryText(view, usage.costUsd !== null), tiles, maxWidth: view.columns * PX_PER_COLUMN }
  const drawn = tilesSvg({ ...spec, isLive: view.isLive })
  const shows = { ...spec, tiles: tiles.map((tile, index) => stillTile(tile, gauges[index])) }
  const Svg = view.svg

  return (
    <Box flexDirection="column">
      <Svg key="hud-tiles" {...motion.pic('hud-tiles', drawn, { shows })} />
      {sectionsTree(ui, restOf(view))}
      {contextCard(ui, cardOf(view, gauges, drawn.width))}
      {view.past !== null && pastCard(ui, { ...view.past, width: drawn.width, svg: Svg })}
    </Box>
  )
}

const ledOf = (view: PaneView) => view.sections.sections.find(section => section.id === view.focus)

// The sections under Limits, less the one the pane leads with.
const restOf = (view: PaneView): SectionsView => ({ ...view.sections, sections: ordered(view.sections.sections).filter(section => section !== ledOf(view)) })

/** Nothing measured yet: no window, no context, no cost. */
export const isUnreadOf = (usage: HudUsage | null): boolean => usage === null || (usage.gauges.length === 0 && usage.costUsd === null)

export function paneTree(ui: Ui, view: PaneView) {
  const { Box, Text } = ui
  const usage = view.usage
  const led = ledOf(view)
  const isUnread = isUnreadOf(usage)

  return (
    <Box flexDirection="column">
      {led !== undefined && sectionTree(ui, led, view.sections.press)}
      {isUnread || usage === null ? <Text dimColor>{words().noReadings}</Text> : body(ui, view, usage)}
      {isUnread && sectionsTree(ui, restOf(view))}
      {!isUnread && view.turn !== null && view.turn.requests > 0 && (
        <Box marginTop={1}>
          <Text dimColor>{turnText(view.turn)}</Text>
        </Box>
      )}
    </Box>
  )
}

// While the MODZ hub runs, the pane opens with its way back to it.
export function withHome(ui: Ui, spec: { tree: RenderElement; goHome: () => void }) {
  const { Box } = ui

  return (
    <Box flexDirection="column">
      {HomeButton(ui, spec.goHome, words().paneTitle)}
      {spec.tree}
    </Box>
  )
}

import type { RenderElement } from 'claude-code'

import { AHEAD_POINTS, cachePercent, compact, CONTEXT, costText, percentText, sparkText } from './format'
import { seriesOf } from './history'
import { contextCard } from './context-card'
import type { CardView, PaneSvg } from './context-card'
import { detailsFold, refillsTree, rowTree, verdictLine } from './fold'
import { HomeButton } from './home'
import { barTree, toneText } from './line'
import type { Ui } from './line'
import { gaugeValue, gaugeViews } from './model'
import type { Forecasts, GaugeView } from './model'
import type { Allowance } from './pace-section'
import { pageWords } from './page-words'
import { motion } from './pane-motion'
import { pastCard } from './past-card'
import { ordered, sectionsTree, sectionTree } from './sections'
import type { SectionsView } from './sections'
import type { PastView } from './past'
import { tilesSvg } from './svg-tiles'
import type { Tile } from './svg-tiles'
import { usageWords } from './usage-words'
import { waitText, whenText } from './when'
import { words } from './words'
import type { HudSample, HudTurn, HudUsage, UsageRow } from '../types'

// The Usage view, the same on hud-pro's own pane and the hub's Usage page. It answers three questions first, each a
// block read at a glance: will the allowance last (one verdict, its meters, the pace folded under them), how full is
// this chat's memory (one heading, one true size), and what has this chat cost. The cost and what the other meter mods
// publish are one line each, the rest of what they say folded; the history last. Svg figures on the desktop, text rows on
// the terminal.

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
  // The verdict on the allowance the pace reads, and its folded details; null without an allowance.
  allowance: Allowance | null
  // The other meter mods' sections, the folds' state, and the one section a mod's command asked the pane to lead with.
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

function rangeText(series: readonly number[]): string {
  if (series.length < 2) return ''

  return words().range(percentText(Math.min(...series)), percentText(Math.max(...series)))
}

// What is left of a window: the desktop draws it, so the page and the hub's row say one number.
const WHOLE = 100
const leftOf = (used: number): number => WHOLE - Math.min(WHOLE, Math.max(0, Math.round(used)))

function noteOf(gauge: GaugeView): { note: string; noteTone: Tile['noteTone'] } {
  if (gauge.forecast !== '') return { note: gauge.forecast, noteTone: gauge.tone }
  if (gauge.pace === null) return { note: '', noteTone: 'neutral' }
  const ahead = Math.round(gauge.percent - gauge.pace)
  if (ahead >= AHEAD_POINTS) return { note: words().ahead(ahead), noteTone: gauge.tone }

  return { note: pageWords().mark(gauge.long, percentText(leftOf(gauge.pace))), noteTone: 'neutral' }
}

// When the window refills, in full words: "today 13:00 · in 3 hours".
function refillOf(gauge: GaugeView, view: PaneView): string {
  const resetsAt = view.usage?.gauges.find(each => each.id === gauge.id)?.resetsAt
  const at = resetsAt === undefined || resetsAt === null ? Number.NaN : Date.parse(resetsAt)

  return Number.isNaN(at) || at <= view.nowMs ? '' : usageWords().refill(whenText(at, view.nowMs), waitText(at - view.nowMs))
}

function gaugeTile(gauge: GaugeView, view: PaneView): Tile {
  const series = seriesOf(view.history, gauge.id)

  return {
    label: gauge.long,
    refill: refillOf(gauge, view),
    value: gauge.isReset ? gaugeValue(gauge) : percentText(leftOf(gauge.percent)),
    unit: gauge.isReset ? '' : pageWords().left,
    ...noteOf(gauge),
    tone: gauge.tone,
    // The pace tick at whole points, as its note reads it: the clock moves it every few seconds otherwise.
    arc: { percent: leftOf(gauge.percent), pace: gauge.pace === null ? null : leftOf(gauge.pace) },
    caption: rangeText(series.map(leftOf)),
  }
}

// What a tile shows without the clock: the pace tick, a pace note and the wait to the refill move with time alone, and
// redraw the tiles without the sweep a real change gets.
function stillTile(tile: Tile, gauge: GaugeView | undefined) {
  const isPaceNote = gauge !== undefined && gauge.pace !== null && tile.note !== gauge.forecast

  return { ...tile, refill: '', note: isPaceNote ? '' : tile.note, arc: tile.arc?.percent ?? null }
}

// A 5-hour or weekly allowance means a subscription: its dollars are list-price arithmetic, not a bill. A spend
// limit (a gateway's) is a bill, so it does not count.
const PLAN_WINDOWS: readonly string[] = ['five_hour', 'seven_day']
const isSubscriber = (view: PaneView): boolean => view.usage?.gauges.some(gauge => PLAN_WINDOWS.includes(gauge.id)) === true

const turnText = (turn: HudTurn): string =>
  words().turn({ input: compact(turn.input), output: compact(turn.output), cache: percentText(cachePercent(turn)), requests: turn.requests })

// The cost as one of the view's rows: the figure and what it is.
const costRow = (view: PaneView, usd: number): UsageRow => ({
  id: 'cost',
  name: pageWords().costName,
  value: costText(usd),
  hint: isSubscriber(view) ? pageWords().costHintPlan : pageWords().costHintPaid,
})

// What the last turn read and wrote, folded under the memory, whose reading it is: there whether or not a cost is.
const memoryDetails = (view: PaneView): string[] => (view.turn === null || view.turn.requests === 0 ? [] : [turnText(view.turn)])

function terminalRow(ui: Ui, gauge: GaugeView, view: PaneView) {
  const { Box, Text } = ui
  const width = Math.max(BAR_MIN, Math.min(BAR_MAX, view.columns - ROW_CHROME))
  const series = seriesOf(view.history, gauge.id)
  const extras = [gauge.forecast, gauge.forecast === '' ? rangeText(series) : ''].filter(part => part !== '')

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
  // The turns left are the memory's own estimate: said whether or not the line above the prompt has a meter for it.
  const turnsLeft = view.forecasts.turnsLeft
  const forecast = gauges.find(gauge => gauge.id === CONTEXT)?.forecast ?? (turnsLeft === null ? '' : words().turnsLeft(turnsLeft))

  return {
    ...view.card,
    forecast,
    context: view.usage?.context ?? null,
    columns: view.columns,
    ...(width === undefined || view.svg === undefined ? {} : { width, svg: view.svg }),
  }
}

// The allowance's meters: Svg tiles on the desktop, a bar a window on the terminal; nothing on an account without one.
function metersTree(ui: Ui, view: PaneView, limits: readonly GaugeView[]) {
  const { Box, Text } = ui
  if (limits.length === 0) return null
  const meta = words().readings(view.history.length)
  const Svg = view.svg
  if (Svg === undefined) {
    return (
      <Box key="hud-meters" flexDirection="column">
        <Box flexDirection="row" justifyContent="space-between">
          <Text bold>{pageWords().allowanceTitle}</Text>
          <Text dimColor>{meta}</Text>
        </Box>
        {limits.map(gauge => terminalRow(ui, gauge, view))}
      </Box>
    )
  }
  const tiles = limits.map(gauge => gaugeTile(gauge, view))
  // How many readings stand behind the figures is the terminal's detail; a picture that says "0 readings" only puzzles.
  const spec = { title: pageWords().allowanceTitle, tiles, maxWidth: view.columns * PX_PER_COLUMN }
  const shows = { ...spec, tiles: tiles.map((tile, index) => stillTile(tile, limits[index])) }

  return <Svg key="hud-tiles" {...motion.pic('hud-tiles', tilesSvg({ ...spec, isLive: view.isLive }), { shows })} />
}

function body(ui: Ui, view: PaneView, usage: HudUsage) {
  const { Box } = ui
  const gauges = gaugeViews(usage, view.nowMs, view.forecasts)
  const width = view.svg === undefined ? undefined : view.columns * PX_PER_COLUMN
  const folds = view.sections.folds
  const allowance = view.allowance
  const limits = gauges.filter(gauge => gauge.id !== CONTEXT)
  // On the desktop each meter says its own refill, and what its mark means is a detail.
  const isDrawn = view.svg !== undefined
  const marks = isDrawn ? limits.flatMap(gauge => (gauge.pace === null ? [] : [pageWords().mark(gauge.long, percentText(leftOf(gauge.pace)))])) : []

  // One rhythm: the same gap between every block, none inside one.
  return (
    <Box flexDirection="column" rowGap={1}>
      {allowance !== null && verdictLine(ui, { text: allowance.verdict, tone: allowance.tone })}
      <Box flexDirection="column">
        {metersTree(ui, view, limits)}
        {allowance !== null && refillsTree(ui, { id: 'hud-pace', resets: isDrawn ? [] : allowance.resets, details: [...allowance.details, ...marks], folds })}
      </Box>
      <Box flexDirection="column" rowGap={1}>
        {contextCard(ui, cardOf(view, gauges, width))}
        {detailsFold(ui, { id: 'hud-memory', details: memoryDetails(view), folds })}
      </Box>
      <Box flexDirection="column">
        {usage.costUsd !== null && rowTree(ui, { id: 'hud-cost', row: costRow(view, usage.costUsd), folds })}
        {sectionsTree(ui, restOf(view))}
      </Box>
      {view.past !== null && pastCard(ui, view.svg === undefined || width === undefined ? view.past : { ...view.past, width, svg: view.svg })}
    </Box>
  )
}

const ledOf = (view: PaneView) => view.sections.sections.find(section => section.id === view.focus)

// The sections under the three blocks, less the one the pane leads with.
const restOf = (view: PaneView): SectionsView => ({ ...view.sections, sections: ordered(view.sections.sections).filter(section => section !== ledOf(view)) })

/** Nothing measured yet: no window, no context, no cost. */
export const isUnreadOf = (usage: HudUsage | null): boolean => usage === null || (usage.gauges.length === 0 && usage.costUsd === null)

export function paneTree(ui: Ui, view: PaneView) {
  const { Box, Text } = ui
  const usage = view.usage
  const led = ledOf(view)
  const isUnread = isUnreadOf(usage)

  return (
    <Box flexDirection="column" rowGap={1}>
      {led !== undefined && sectionTree(ui, led, view.sections, true)}
      {isUnread || usage === null ? <Text dimColor>{words().noReadings}</Text> : body(ui, view, usage)}
      {isUnread && sectionsTree(ui, restOf(view))}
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

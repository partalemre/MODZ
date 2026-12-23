import type { ThemeKey } from 'claude-code'

import type { OutsideHelper, OutsideRun } from '../types'
import { fmtTokens } from './format'
import { helpersOf, helperText, helpersSay, liveBy, liveName, liveNow, liveWhere } from './foot-outside'
import { t } from './i18n'
import { timeOf } from './log'
import { workerModelName } from './outside'
import { OUTSIDE_PIC, outsideCrabSvg } from './outside-figure'
import type { LiveFigure } from './outside-join'
import type { LiveRun } from './outside-live'
import { picture } from './pane-motion'
import { PULSE, pulseSvg } from './pane-svg'
import { factsRow } from './sections'
import { minutesText } from './strip-crew'

// The outside workers on the Agents page, drawn as its own agents' rows are (rows.tsx): the worker's crab with its
// sign, its name and state, the task, what it does now, its numbers, and its sub-agents each on a line with how it
// stands. Under them, the jobs Dimi finished lately. Every word is native text; the terminal has a glyph per drawing.

type Ui = Record<string, any>
type HelperState = OutsideHelper['state']

// Rule A (rows.tsx): the state word alone takes a colour; a finish is no alarm and stays quiet.
const TONE: Record<LiveRun['state'], ThemeKey | undefined> = { working: 'claude', quiet: 'warning', done: undefined }
const ENDING_TONE: Record<NonNullable<OutsideRun['ending']>, ThemeKey> = { failed: 'error', cut: 'warning' }
const toneOf = (run: OutsideRun): ThemeKey | undefined => (run.ending === undefined ? TONE[run.state] : ENDING_TONE[run.ending])
const toned = (tone: ThemeKey | undefined): { color?: ThemeKey; dimColor?: boolean } => (tone === undefined ? { dimColor: true } : { color: tone })

const HELPER_GLYPH: Record<HelperState, string> = { working: '●', done: '✓', failed: '✗', cut: '–' }
const HELPER_TONE: Record<HelperState, ThemeKey | undefined> = { working: 'claude', done: undefined, failed: 'error', cut: 'warning' }

const stateWord = (run: OutsideRun): string => {
  const words = t().outside
  if (run.ending !== undefined) return words.live.dimi.endings[run.ending]
  if (run.state === 'working') return words.states.running
  if (run.state === 'quiet') return run.worker === 'dimi' ? words.live.dimi.quietShort : words.short.wait

  return words.states.done
}

const pulse = () => ({ source: pulseSvg(), alt: t().isRunning, width: PULSE, height: PULSE })

/** The sub-agents an outside worker started itself: how many work and how many are over, then a line for each with its
 *  mark, its name, type, task and steps. Null when it started none. `Svg` is there on the desktop alone. */
export function helpersTree(ui: Ui, run: LiveRun, key: string) {
  const { Box, Text } = ui
  if (helpersSay(run) === '') return null

  return (
    <Box key={key} flexDirection="column">
      <Text dimColor wrap="wrap">{helpersSay(run)}</Text>
      {helpersOf(run).map(helper => (
        <Box key={`${key}-${helper.id}`} flexDirection="row" columnGap={1}>
          <Box flexShrink={0}><Text {...toned(HELPER_TONE[helper.state])}>{HELPER_GLYPH[helper.state]}</Text></Box>
          <Box flexShrink={1} minWidth={0}>
            <Text dimColor={helper.state !== 'working'} wrap="wrap">{`${helper.name} · ${helperText(helper)}`}</Text>
          </Box>
        </Box>
      ))}
    </Box>
  )
}

function markOf(ui: Ui, run: LiveFigure, isDesktop: boolean) {
  const { Box, Text } = ui
  if (!isDesktop) return <Text {...toned(toneOf(run))}>{run.state === 'done' ? HELPER_GLYPH[run.ending ?? 'done'] : '●'}</Text>
  const isDone = run.state === 'done' && run.ending === undefined
  const pic = { source: outsideCrabSvg(run.worker, { id: run.id, isDone }), alt: liveName(run), width: OUTSIDE_PIC.w, height: OUTSIDE_PIC.h }

  return <Box flexShrink={0}>{picture(ui, { key: 'crab', at: `out-crab-${run.id}`, pic })}</Box>
}

function nameLine(ui: Ui, run: LiveFigure, isDesktop: boolean) {
  const { Box, Text } = ui
  const by = liveBy(run)

  return (
    <Box flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={1}>
      <Text bold>{liveName(run)}</Text>
      <Box flexDirection="row" alignItems="center" columnGap={1}>
        {isDesktop && run.state === 'working' ? picture(ui, { key: 'live', at: `out-live-${run.id}`, pic: pulse() }) : null}
        <Text {...toned(toneOf(run))}>{stateWord(run)}</Text>
      </Box>
      {by === '' ? null : <Text dimColor>{`· ${by}`}</Text>}
    </Box>
  )
}

// What it does this moment, why it is quiet, or what it came to.
function nowLine(ui: Ui, run: LiveFigure) {
  const { Text } = ui
  if (run.state === 'done') return run.result === undefined ? null : <Text maxLines={3} wrap="wrap">{run.result}</Text>
  if (run.state === 'quiet') return <Text dimColor wrap="wrap">{liveNow(run)}</Text>
  if (run.now === '') return null

  return <Text maxLines={2} wrap="wrap"><Text dimColor>{`${t().saysNow}: `}</Text>{run.now}</Text>
}

function factsOf(run: OutsideRun, now: number): [string, string][] {
  const s = t()
  const model = run.model === undefined ? '' : workerModelName(run.model)

  return [
    [s.time.toLocaleLowerCase(), minutesText((run.endedAt ?? now) - run.startedAt)],
    ...(run.steps ? [[s.stepsWord, String(run.steps)] as [string, string]] : []),
    ...(run.tokens ? [[s.tokensWord, fmtTokens(run.tokens)] as [string, string]] : []),
    ...(model === '' ? [] : [[s.modelWord, model] as [string, string]]),
  ]
}

function runRow(ui: Ui, run: LiveFigure, at: PageAt) {
  const { Box, Text } = ui
  const key = `${at.key}-${run.worker}-${run.id}`

  return (
    <Box key={key} flexDirection="row" columnGap={at.isDesktop ? 2 : 1}>
      {markOf(ui, run, at.isDesktop)}
      <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0}>
        {nameLine(ui, run, at.isDesktop)}
        {run.task === '' ? null : <Text wrap="wrap">{run.task}</Text>}
        {nowLine(ui, run)}
        {factsRow(ui, { key: 'facts', facts: factsOf(run, at.now) })}
        <Text dimColor wrap="wrap">{liveWhere(run)}</Text>
        {helpersTree(ui, run, `${key}-helpers`)}
      </Box>
    </Box>
  )
}

// A job that is over: how it ended as a mark, its task, what it came to, and when it ended, how long it took and in how many steps.
function recentRow(ui: Ui, run: OutsideRun, at: PageAt) {
  const { Box, Text } = ui
  const words = t().outside.live.dimi
  const isOk = run.ending === undefined
  const facts = [timeOf(run.updatedAt), minutesText(run.updatedAt - run.startedAt), ...(run.steps ? [words.steps(run.steps)] : []), ...(run.folder === '' ? [] : [run.folder])]

  return (
    <Box key={`${at.key}-past-${run.id}`} flexDirection="row" columnGap={1}>
      <Box flexShrink={0}>
        <Text {...toned(toneOf(run))}>{HELPER_GLYPH[run.ending ?? 'done']}</Text>
      </Box>
      <Box flexDirection="column" flexShrink={1} minWidth={0}>
        <Text maxLines={2} wrap="wrap">{run.task === '' ? liveName(run) : run.task}</Text>
        {run.result === undefined ? null : <Text dimColor maxLines={2} wrap="wrap">{run.result}</Text>}
        <Text wrap="wrap">
          {isOk ? null : <Text {...toned(toneOf(run))}>{`${stateWord(run)} · `}</Text>}
          <Text dimColor>{facts.join(' · ')}</Text>
        </Text>
      </Box>
    </Box>
  )
}

type PageAt = { key: string; now: number; isDesktop: boolean }

/** The outside workers at work on this machine that no courier row of this page stands for, the same runs the scene on
 *  the message box draws (foot-outside.ts), then the jobs Dimi finished lately. */
export function outsideLiveTree(ui: Ui, runs: { live?: readonly LiveFigure[]; recent?: readonly OutsideRun[] }, at: PageAt) {
  const { Box, Text } = ui
  const { live = [], recent = [] } = runs
  if (live.length === 0 && recent.length === 0) return null
  const words = t().outside.live

  return (
    <Box key={at.key} flexDirection="column" rowGap={at.isDesktop ? 2 : 1}>
      {live.length === 0 ? null : (
        <Box key="live" flexDirection="column" rowGap={1}>
          <Text dimColor weight="semibold">{words.title}</Text>
          {live.map(run => runRow(ui, run, at))}
        </Box>
      )}
      {recent.length === 0 ? null : (
        <Box key="recent" flexDirection="column" rowGap={1}>
          <Text dimColor weight="semibold">{words.dimi.recent}</Text>
          {recent.map(run => recentRow(ui, run, at))}
        </Box>
      )}
    </Box>
  )
}

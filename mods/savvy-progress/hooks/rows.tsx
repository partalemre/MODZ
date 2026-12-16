import type { ThemeKey } from 'claude-code'

import type { AgentRun, CrewKind, LimitTrack } from '../types'
import { elapsed } from './agents'
import { detailTree } from './detail'
import { findingOf, shortenPaths } from './finding'
import type { Planned } from './flow'
import { fmtTime } from './format'
import { lookOf } from './identity'
import { outsideState, outsideTree } from './outside-view'
import { outsideWords } from './outside'
import type { LiveRun } from './outside-live'
import { stuckOf } from './insight'
import type { Stuck } from './insight'
import { costText } from './pricing'
import { picture } from './pane-motion'
import { CARD_CRAB, CRAB, OUTCOME, PULSE, cardCrabSvg, crabSvg, hasModelName, modelLine, outcomeSvg, plannedLine, pulseSvg, stepsOf } from './pane-svg'
import { doneOf } from './kit/plain'
import { jobWord, plainLang, t, tradeWord } from './i18n'
import { dressOf, plannedTierOf } from './tiers'
import { tradeOfTask } from './trade'
import { toggleTree } from './toggle'
import { crewStateOf, isOpen, isWorking, kindOf } from './crew-state'
import { waitWord } from './now'
import { factsRow } from './sections'
import type { Peek } from './kit/file-peek'

// One agent as a row, the same words on both surfaces: who it is (its crab on the desktop, a glyph on the terminal)
// and its state, the task in the person's words, one sentence of what it does now or what it found, and its time
// and cost, each labelled. Every word is native text that wraps to the column; the crab and the live dot are the
// only drawings, and only the dot moves, while the agent works. "Details" opens the card under the row.

export type Ui = Record<string, any>

export type RowContext = {
  at: number
  isDesktop: boolean
  /** Room inside a card's frame: px on the desktop, cells on the terminal. */
  inner: number
  limit: LimitTrack | null
  selected?: string
  /** The agent whose task text is shown whole. */
  briefOpen?: string
  /** The agent whose report is shown whole. */
  reportOpen?: string
  /** The agent whose every step is listed. */
  logOpen?: string
  /** The plan step the page's head already names for every helper at work. */
  planSaid?: string
  /** What an open courier's worker keeps on record of its run (outside-join.ts), by the courier's id. */
  workerRuns?: Record<string, LiveRun>
  onToggle: (id: string) => void
  onBrief: (id: string) => void
  onReport: (id: string) => void
  onSend: (id: string, text: string) => void
  onStop: (id: string) => void
  onLog: (id: string) => void
  /** How a touched file opens and what its hover card holds (kit/file-ref.tsx); absent, the files are links. */
  files?: FileRefs
}

// The files part of a page: their read hover cards, the clock their age is told by, and the press that opens one.
// `cwd`: the session's folder, which decides whether a name is left to the app or opened by the mod (kit/file-side.ts).
export type FileRefs = { peeks: Record<string, Peek>; isCardless: boolean; now: number; cwd: string; editor?: string; open: (path: string) => void }

// A card's frame (the new-task form's): two cells of padding and a border on each side (DESIGN.md §4).
export const FRAME_PX = 34
export const FRAME_COLS = 4

const GLYPH: Record<string, string> = { running: '●', waiting: '◌', done: '✓', failed: '✗', ended: '–' }

// Said from the one state every surface reads (crew-state.ts).
const statusWord = (a: AgentRun, stuck: Stuck | null): string => {
  const s = t()
  if (stuck) return stuck.reason
  const crew = crewStateOf(a)
  const words: Record<CrewKind, string> = { working: s.isRunning, waiting: waitWord(crew), silent: s.isRunning, done: s.isFinished, stopped: s.aborted, failed: s.failedNow, ended: s.rowEnded.gone }
  return words[crew.kind]
}

const KIND_STATUS: Record<CrewKind, string> = { working: 'running', waiting: 'waiting', silent: 'running', done: 'done', stopped: 'failed', failed: 'failed', ended: 'ended' }

// Rule A: the state word alone takes a colour: live in Claude's accent, silent in the warning colour, a failure red. A
// finish, a wait, an end or a stop the person asked for is no alarm: it stays quiet.
export const statusProps = (a: AgentRun, stuck: Stuck | null): { color?: ThemeKey; dimColor?: boolean } => {
  if (stuck) return { color: 'warning' }
  const kind = kindOf(a)
  if (kind === 'working') return { color: 'claude' }
  return kind === 'failed' ? { color: 'error' } : { dimColor: true }
}

// Its own words before its latest step come first: they say why; else the rule-made sentence for the call.
const doingOf = (a: AgentRun): string => {
  const said = a.reason?.text.split('\n').find(line => line.trim())?.trim()
  const call = a.lastPlain ?? (a.lastTool ? [a.lastTool, a.lastTarget].filter(Boolean).join(' ') : t().starting)
  return [stepsOf(a), shortenPaths(said ?? call)].filter(Boolean).join(' · ')
}

// Its last step, said as done.
const lastStepSay = (a: AgentRun): { lead: string; text: string } =>
  ({ lead: t().saysStopped, text: a.lastPlain ? doneOf(a.lastPlain, plainLang()) : (a.lastTool ?? statusWord(a, null)) })

/** The row's one sentence: present while it runs, its result once done, its last step (said as done) after a stop. */
export function sayOf(a: AgentRun): { lead: string; text: string } {
  const s = t()
  if (isOpen(a)) return { lead: s.saysNow, text: doingOf(a) }
  if (kindOf(a) === 'done') return { lead: s.saysFound, text: findingOf(a.answer) || stepsOf(a) || s.completed }
  return lastStepSay(a)
}

// A courier's own calls only hand work over and poll: its state sentence says more. Its result stays once it has one.
const courierSay = (a: AgentRun): ReturnType<typeof sayOf> | null => (a.status === 'done' && findingOf(a.answer) ? sayOf(a) : null)

/**
 * Its model with its thinking level, its time, cost and steps, each a quiet label with its value:
 * [["model", "Opus 5.5 · orta düşünme"], ["süre", "3:28"], ["maliyet", "≈$0,08"], ["adım", "12"]]. A courier's model
 * is its outside worker's ("GPT-6.1 Sol · orta düşünme"), never its own Claude one (its open card says that). Until
 * the model is named the fact waits: "model derin düşünme" would read as a model called that.
 */
export function factsOf(a: AgentRun, at: number): [label: string, value: string][] {
  const s = t()
  const cost = costText(a)
  const model = a.outside ? (outsideWords(a, s)?.spec ?? '') : hasModelName(a) ? modelLine(a) : ''
  const facts: [string, string][] = model ? [[s.modelWord, model]] : []
  facts.push([s.time.toLocaleLowerCase(), fmtTime(elapsed(a, at))])
  if (cost) facts.push([s.cost.toLocaleLowerCase(), cost])
  if (a.toolCount) facts.push([s.stepsWord, String(a.toolCount)])
  return facts
}

/**
 * The facts as one line of words for the terminal's single cut line: "süre 3:28 · maliyet ≈$0,08 · model Opus 5.5".
 * The model goes last there, so a narrow pane cuts it rather than the time and cost.
 */
export const metaOf = (a: AgentRun, at: number): string => {
  const facts = factsOf(a, at)
  const [first, ...rest] = facts
  return (first?.[0] === t().modelWord ? [...rest, first] : facts).map(f => f.join(' ')).join(' · ')
}

// The facts in two calm lines: the model on its own (its words are long), then the numbers side by side, each a quiet
// label with its plain value; a narrow pane wraps them as whole facts, never mid-fact.
function factsTree(ui: Ui, a: AgentRun, ctx: RowContext) {
  const { Box, Text } = ui
  if (!ctx.isDesktop) return <Text dimColor wrap="truncate-end">{metaOf(a, ctx.at)}</Text>
  const facts = factsOf(a, ctx.at)
  const model = facts[0]?.[0] === t().modelWord ? facts[0] : undefined
  return (
    <Box key="facts" flexDirection="column">
      {model ? <Text wrap="wrap"><Text dimColor>{`${model[0]} `}</Text><Text>{model[1]}</Text></Text> : null}
      {factsRow(ui, { key: 'numbers', facts: model ? facts.slice(1) : facts })}
    </Box>
  )
}

// Who it is: the crab on the desktop, standing still (it is identity, not decoration); a state glyph on the terminal.
function markOf(ui: Ui, a: AgentRun, ctx: RowContext, stuck: Stuck | null) {
  const { Box, Text } = ui
  if (!ctx.isDesktop) return <Text {...statusProps(a, stuck)}>{GLYPH[KIND_STATUS[kindOf(a)]] ?? '●'}</Text>
  const crab = cardCrabSvg({ ...dressOf(a), look: lookOf(a) })
  const alt = [lookOf(a).name, tradeWord(a)].filter(Boolean).join(' · ')
  return <Box flexShrink={0}>{picture(ui, { key: 'crab', at: `crab-${a.id}`, pic: { source: crab, alt, width: CARD_CRAB.w, height: CARD_CRAB.h } })}</Box>
}

// The name and its state, the live dot while it works, and the press that opens its card at the right. The words
// may wrap under each other on a narrow pane; the press keeps its size (minWidth 0 lets the words give way).
function nameLine(ui: Ui, a: AgentRun, ctx: RowContext, stuck: Stuck | null) {
  const { Box, Text } = ui
  // A courier waiting on its worker or failed outside says so in words; the live dot beside them would contradict it.
  const tone = a.outside ? outsideWords(a, t())?.tone : undefined
  const isLive = ctx.isDesktop && isWorking(a) && !stuck && tone !== 'wait' && tone !== 'failed'
  const pulse = { source: pulseSvg(), alt: t().isRunning, width: PULSE, height: PULSE }
  return (
    <Box flexDirection="row" justifyContent="space-between" alignItems="center" columnGap={1}>
      {/* Two groups that wrap whole: "Pip · check" and "● running", never a "·" left hanging at a line's end. */}
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={1} flexShrink={1} minWidth={0}>
        <Box flexDirection="row" flexWrap="wrap" columnGap={1} minWidth={0}>
          {/* A hover on the row answers: the name underlines, its quiet job comes up to plain (rule D). */}
          <Text bold hover={{ underline: true }}>{lookOf(a).name}</Text>
          {a.outside || jobWord(a) === '' ? null : <Text dimColor hover={{ dimColor: false }}>{`· ${jobWord(a)}`}</Text>}
        </Box>
        <Box flexDirection="row" alignItems="center" columnGap={1}>
          {isLive && picture(ui, { key: 'live', at: `live-${a.id}`, pic: pulse })}
          {a.outside ? outsideState(ui, a) : <Text {...statusProps(a, stuck)}>{statusWord(a, stuck)}</Text>}
        </Box>
      </Box>
      <Box flexShrink={0}>{toggleTree(ui, { key: `open-${a.id}`, label: t().details, isOpen: ctx.selected === a.id, onPress: () => ctx.onToggle(a.id) })}</Box>
    </Box>
  )
}

// The one line of now or result. Once it has ended, a tick or a cross that arrives with it; the open card says it
// whole, so the row leaves it out while its card is open.
function sayTree(ui: Ui, a: AgentRun, ctx: RowContext) {
  const { Box, Text } = ui
  const isQuiet = stuckOf(a, ctx.at)?.isQuiet === true
  // A helper gone quiet is not doing its last step now: that step is said as done, quietly.
  const quietSay = isQuiet && (a.lastPlain || a.lastTool) ? lastStepSay(a) : null
  const say = a.outside ? courierSay(a) : isQuiet ? quietSay : sayOf(a)
  if (say === null || ctx.selected === a.id) return null
  const isEnded = !isOpen(a) || isQuiet
  const mark = ctx.isDesktop && !isOpen(a) && picture(ui, { key: 'end', at: `end-${a.id}`, pic: { source: outcomeSvg(kindOf(a) === 'done'), alt: statusWord(a, null), width: OUTCOME, height: OUTCOME } })
  const line = (
    <Text dimColor={isEnded} maxLines={ctx.isDesktop ? 2 : 1} wrap={ctx.isDesktop ? 'wrap' : 'truncate-end'}>
      {ctx.isDesktop ? say.text : `${say.lead}: ${say.text}`}
    </Text>
  )
  if (!mark) return line
  return (
    <Box key="say" flexDirection="row" alignItems="flex-start" columnGap={1}>
      <Box flexShrink={0} paddingTop={0}>{mark}</Box>
      <Box flexShrink={1} minWidth={0}>{line}</Box>
    </Box>
  )
}

// The open card sits in the words' column, under the row it belongs to.
function rowBody(ui: Ui, a: AgentRun, ctx: RowContext) {
  const { Box, Text } = ui
  const stuck = stuckOf(a, ctx.at)
  return (
    <Box key="row" flexDirection="row" columnGap={ctx.isDesktop ? 2 : 1}>
      {markOf(ui, a, ctx, stuck)}
      <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0} rowGap={0}>
        {nameLine(ui, a, ctx, stuck)}
        <Text>{a.description || a.type}</Text>
        {outsideTree(ui, a, { key: `outside-${a.id}`, isStateSaid: true, ...(ctx.files ? { links: ctx.files } : {}) })}
        {sayTree(ui, a, ctx)}
        {factsTree(ui, a, ctx)}
        {ctx.selected === a.id && detailTree(ui, a, ctx)}
      </Box>
    </Box>
  )
}

export function agentRow(ui: Ui, a: AgentRun, ctx: RowContext) {
  const { Box } = ui
  const isOpen = ctx.selected === a.id
  // The terminal frames the open card so it reads as one block; the desktop rests on spacing (DESIGN.md §0.7).
  const frame = isOpen && !ctx.isDesktop ? { borderStyle: 'round', paddingX: 1 } : {}
  const inner = isOpen && !ctx.isDesktop ? ctx.inner - FRAME_COLS : ctx.inner
  return (
    <Box key={a.id} flexDirection="column" {...frame}>
      {rowBody(ui, a, { ...ctx, inner })}
    </Box>
  )
}

export function plannedRow(ui: Ui, p: Planned, ctx: Pick<RowContext, 'isDesktop'>) {
  const { Box, Text } = ui
  const tier = plannedTierOf(p.tier)
  // A planned task waits in the costume it will work in.
  const trade = tradeOfTask({ type: '', description: p.title })
  const crab = { source: crabSvg({ ...dressOf({ type: `savvy-${tier}`, trade }), isDim: true }), alt: t().trades[trade], width: CRAB.w, height: CRAB.h }
  return (
    <Box key={`plan-${p.n}`} flexDirection="row" columnGap={ctx.isDesktop ? 2 : 1}>
      {ctx.isDesktop ? picture(ui, { key: 'crab', at: `plan-crab-${p.n}`, pic: crab }) : <Text dimColor>○</Text>}
      <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0}>
        <Text dimColor>{`${p.n}. ${p.title}`}</Text>
        {plannedLine(p) === '' ? null : <Text dimColor>{plannedLine(p)}</Text>}
      </Box>
    </Box>
  )
}

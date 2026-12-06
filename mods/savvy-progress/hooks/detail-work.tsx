import type { ThemeKey } from 'claude-code'

import type { AgentRun, ToolEvent, TouchedFile } from '../types'
import { breakable } from './finding'
import { shortPath } from './format'
import { KIND_GLYPH } from './history'
import type { Kind } from './history'
import { doneOf } from './kit/plain'
import { upper } from './lang'
import { filesMarkdown, timeOf } from './log'
import { plainLang, t } from './i18n'
import { nowOf } from './now'
import type { NowView } from './now'
import { picture } from './pane-motion'
import { PULSE, pulseSvg, stepsOf } from './pane-svg'
import type { RowContext, Ui } from './rows'
import { toggleTree } from './toggle'
import { filesShown } from './touched'
import { isOpen } from './crew-state'

// The open card's account of the work: what it does this moment, its steps as a timeline (when, what, how it came
// back), the newest first, and the files it read or changed, as links that open them.

const STEPS_SHOWN = 5
const FILES_SHOWN = 6

// Live work in Claude's accent, a finish quiet, a failure red; no colour per kind of call.
const NOW_KEY: Record<NowView['state'], ThemeKey> = { call: 'claude', thinking: 'claude', starting: 'claude', waiting: 'subtle', quiet: 'warning', done: 'subtle', failed: 'error', ended: 'subtle' }

const capital = (s: string): string => upper(s.charAt(0)) + s.slice(1)

// Words wrap to the column on the desktop; the terminal keeps one line each.
const wrapOf = (ctx: RowContext): string => (ctx.isDesktop ? 'wrap' : 'truncate-end')

/** The "now": the verb in its state's colour with its span, then its own count of steps; the call itself is the
 * newest step right under it, so it is not said here again. */
export function nowTree(ui: Ui, a: AgentRun, ctx: RowContext) {
  const { Box, Text } = ui
  const now = nowOf(a, ctx.at)
  const key = NOW_KEY[now.state]
  const steps = stepsOf(a)
  return (
    <Box key={`now-${a.id}`} flexDirection="column">
      <Text wrap={wrapOf(ctx)}>
        <Text bold color={key}>{capital(now.verb)}</Text>
        {now.span ? <Text dimColor>{` · ${now.span}`}</Text> : null}
      </Text>
      {steps ? <Text dimColor wrap={wrapOf(ctx)}>{`${t().tasks} ${steps}`}</Text> : null}
    </Box>
  )
}

// How a step came back: ✓ or ✗, … while its agent still runs, — when it never answered.
const outcomeOf = (e: ToolEvent, isLive: boolean): { glyph: string; key: ThemeKey } => {
  if (e.endAt !== undefined) return e.isError ? { glyph: '✗', key: 'error' } : { glyph: '✓', key: 'subtle' }
  return { glyph: isLive ? '…' : '—', key: 'subtle' }
}

/** `id` is the agent's; `index` the step's place in its history, the key only for a step with no call id. */
type StepContext = RowContext & { id: string; isLive: boolean; index: number }

// One step: its time of day, the agent's own words for it (else the rule-made sentence, past tense once it came
// back), how it came back.
function stepTree(ui: Ui, e: ToolEvent, ctx: StepContext) {
  const { Box, Text } = ui
  const outcome = outcomeOf(e, ctx.isLive)
  const plain = e.plain && e.endAt !== undefined ? doneOf(e.plain, plainLang()) : e.plain
  const said = e.why ?? plain ?? [e.tool, e.target].filter(Boolean).join(' ')
  const isOpen = e.endAt === undefined && ctx.isLive && ctx.isDesktop
  const pulse = { source: pulseSvg(), alt: t().isRunning, width: PULSE, height: PULSE }
  // Keyed by its call: the history keeps the newest steps only, so a place in it moves once it is full.
  const key = e.id ?? String(ctx.index)
  const end = isOpen ? picture(ui, { key: 'live', at: `live-${ctx.id}-${key}`, pic: pulse }) : <Text color={outcome.key}>{outcome.glyph}</Text>
  return (
    <Box key={`ev-${key}`} flexDirection="row" alignItems="flex-start" columnGap={1}>
      <Box flexShrink={0}><Text dimColor size="footnote">{timeOf(e.at)}</Text></Box>
      <Box flexGrow={1} flexShrink={1} minWidth={0}><Text wrap={wrapOf(ctx)}>{ctx.isDesktop ? breakable(said) : said}</Text></Box>
      <Box flexShrink={0}>{end}</Box>
    </Box>
  )
}

/** Its steps, the newest first: a handful folded, every one once opened, with how many there are beside the press. */
export function stepsTree(ui: Ui, a: AgentRun, ctx: RowContext) {
  const { Box } = ui
  const list = a.history ?? []
  const isAll = ctx.logOpen === a.id
  const first = isAll ? 0 : Math.max(0, list.length - STEPS_SHOWN)
  const isLive = isOpen(a)
  // An ended helper keeps only its newest steps: the press says how many of all it made it holds ("20/193").
  const count = list.length < a.toolCount ? `${list.length}/${a.toolCount}` : String(list.length)
  const shown = list.slice(first).map((e, i) => ({ e, index: first + i })).reverse()
  return (
    <Box key={`steps-${a.id}`} flexDirection="column" rowGap={ctx.isDesktop ? 1 : 0}>
      {shown.map(({ e, index }) => stepTree(ui, e, { ...ctx, id: a.id, isLive, index }))}
      {list.length > STEPS_SHOWN && toggleTree(ui, { key: `log-${a.id}`, label: t().logOpen, isOpen: isAll, note: isAll ? '' : count, onPress: () => ctx.onLog(a.id) })}
    </Box>
  )
}

// The terminal's file row: the glyph of what it did most to it, the path, the counts.
function fileText(ui: Ui, f: TouchedFile) {
  const { Text } = ui
  const kind: Kind = f.edits ? 'edit' : 'read'
  const counts = [f.edits ? `${KIND_GLYPH.edit}${f.edits}` : '', f.reads ? `${KIND_GLYPH.read}${f.reads}` : ''].filter(Boolean).join(' ')
  return (
    <Text key={`file-${f.path}`} wrap="truncate-middle">
      <Text dimColor>{`${KIND_GLYPH[kind]} `}</Text>
      <Text>{shortPath(f.path)}</Text>
      <Text dimColor>{`  ${counts}`}</Text>
    </Text>
  )
}

/** The files it read or changed, the changed ones first, as a list of links; none drawn when it touched none. */
export function filesTree(ui: Ui, a: AgentRun, ctx: RowContext) {
  const { Box, Text } = ui
  const all = filesShown(a.files ?? [])
  if (!all.length) return null
  const shown = all.slice(0, FILES_SHOWN)
  const more = all.length - shown.length
  const links = shown.map(f => filesMarkdown([f.path])).filter(Boolean).map(link => `- ${link}`).join('\n')
  const isLinks = ctx.isDesktop && ui.Markdown && links !== ''
  return (
    <Box key={`files-${a.id}`} flexDirection="column">
      {isLinks ? <ui.Markdown key={`file-links-${a.id}`} text={links} /> : shown.map(f => fileText(ui, f))}
      {more > 0 && <Text dimColor>{t().moreFiles(more)}</Text>}
    </Box>
  )
}

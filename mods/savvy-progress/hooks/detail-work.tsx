import { isSecret, isSecretContent } from './kit/secret'
import type { ThemeKey } from 'claude-code'

import type { AgentRun, ToolEvent, TouchedFile } from '../types'
import { breakable } from './finding'
import { shortPath } from './format'
import { KIND_GLYPH, kindOf as legacyKind } from './history'
import type { Kind } from './history'
import { stuckOf } from './insight'
import { doneOf, kindOf, kindWord } from './kit/plain'
import { upper } from './lang'
import { filesMarkdown, timeOf } from './log'
import { plainLang, t } from './i18n'
import { nowOf } from './now'
import type { NowView } from './now'
import { STEP_ICON, stepIconSvg, stepsOf } from './pane-svg'
import type { FileRefs, RowContext, Ui } from './rows'
import { toggleTree } from './toggle'
import { filesShown } from './touched'
import { isOpen } from './crew-state'
import { fileRef } from './kit/file-ref'

// The open card's account of the work: what it does this moment, its steps as a timeline (when, what, how it came
// back), the newest first, and the files it read or changed, as links that open them.

const STEPS_SHOWN = 5
const FILES_SHOWN = 6

// Rule A: live work in Claude's accent, silence in the waiting colour, a failure red, a finish plain; the kind's colour
// is on its icon, not on words.
const NOW_KEY: Partial<Record<NowView['state'], ThemeKey>> = { call: 'claude', thinking: 'claude', starting: 'claude', quiet: 'warning', failed: 'error' }

const capital = (s: string): string => upper(s.charAt(0)) + s.slice(1)

// Words wrap to the column on the desktop; the terminal keeps one line each.
const wrapOf = (ctx: RowContext): string => (ctx.isDesktop ? 'wrap' : 'truncate-end')

/** The "now": the verb in its state's colour with its span, then its own count of steps; the call itself is the
 * newest step right under it, so it is not said here again. */
export function nowTree(ui: Ui, a: AgentRun, ctx: RowContext) {
  const { Box, Text } = ui
  const now = nowOf(a, ctx.at)
  // A helper nothing was heard from for hours is not thinking: its state is its silence, in the waiting colour.
  const stuck = stuckOf(a, ctx.at)
  const quiet = stuck?.isQuiet === true ? stuck.reason : undefined
  const key = quiet === undefined ? NOW_KEY[now.state] : 'warning'
  const steps = stepsOf(a)
  return (
    <Box key={`now-${a.id}`} flexDirection="column">
      <Text wrap={wrapOf(ctx)}>
        <Text bold {...(key === undefined ? {} : { color: key })}>{capital(quiet ?? now.verb)}</Text>
        {now.span && quiet === undefined ? <Text dimColor>{` · ${now.span}`}</Text> : null}
      </Text>
      {steps ? <Text wrap={wrapOf(ctx)}><Text dimColor>{`${t().tasks} `}</Text><Text>{steps}</Text></Text> : null}
    </Box>
  )
}

// How a step came back: a green tick (done takes its colour on the tick alone), a red cross, … in Claude's accent while
// it runs, a quiet — when it never answered.
const outcomeOf = (e: ToolEvent, isLive: boolean): { glyph: string; key?: ThemeKey } => {
  if (e.endAt !== undefined) return e.isError ? { glyph: '✗', key: 'error' } : { glyph: '✓', key: 'success' }
  return isLive ? { glyph: '…', key: 'claude' } : { glyph: '—' }
}

// The terminal's stand-in for the icon: its glyph in its kind's theme colour (rule C's table).
const KIND_KEY: Partial<Record<Kind, ThemeKey>> = { read: 'suggestion', edit: 'claude', run: 'permission', agent: 'merged' }

function glyphOf(ui: Ui, tool: string) {
  const kind = legacyKind(tool)
  const key = KIND_KEY[kind]
  return <ui.Text {...(key === undefined ? { dimColor: true } : { color: key })}>{KIND_GLYPH[kind]}</ui.Text>
}

// The step's kind as its small coloured icon: an image, never a frame: the row's pulse is its one live thing, and a
// card of steps must not cost a frame each.
function kindIcon(ui: Ui, e: ToolEvent) {
  const kind = kindOf(e.tool, { command: e.target, file_path: e.path })
  return <ui.Svg key="kind" source={stepIconSvg(kind)} alt={kindWord(kind, plainLang())} width={STEP_ICON} height={STEP_ICON} />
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
  // Keyed by its call: the history keeps the newest steps only, so a place in it moves once it is full. Nothing opens
  // under it on hover: a reveal in a list moved every step below it (owner, 2026-12-07).
  const key = e.id ?? String(ctx.index)
  const icon = ctx.isDesktop && ui.Svg ? kindIcon(ui, e) : glyphOf(ui, e.tool)
  return (
    <Box key={`ev-${key}`} flexDirection="column">
      <Box flexDirection="row" alignItems="flex-start" columnGap={1}>
        <Box flexShrink={0}>{icon}</Box>
        <Box flexGrow={1} flexShrink={1} minWidth={0}><Text wrap={wrapOf(ctx)}>{ctx.isDesktop ? breakable(said) : said}</Text></Box>
        <Box flexShrink={0}><Text dimColor size="footnote">{timeOf(e.at)}</Text></Box>
        <Box flexShrink={0}><Text {...(outcome.key === undefined ? { dimColor: true } : { color: outcome.key })}>{outcome.glyph}</Text></Box>
      </Box>
      {ctx.isDesktop ? aimLines(ui, e) : null}
    </Box>
  )
}

// Under a step of the open card, always shown and quiet: the tool, what it aimed at in full, and why the agent made
// it. Nothing waits for a hover: a reveal in the list moved every step below it (owner, 2026-12-07).
const AIM_ROWS = 2
function aimLines(ui: Ui, e: ToolEvent) {
  const { Box, Text } = ui
  const aim = e.path ?? e.target
  // A step whose target or reason may hold a secret (kit/secret.ts) says nothing of either.
  if (isSecret([aim]) || isSecretContent([e.because ?? ''])) return null

  return (
    <Box key="aim" flexDirection="column">
      {aim === '' && e.tool === '' ? null : <Text dimColor maxLines={AIM_ROWS}>{`${e.tool} `}{breakable(aim)}</Text>}
      {e.because ? <Text dimColor maxLines={AIM_ROWS}>{e.because}</Text> : null}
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

// The desktop's file row: the name a press that opens it by the owner's rule (never Xcode), its card under it, what it
// did to it after the name; a path is opened only from inside the project or as Claude gave it, both absolute.
function fileRow(ui: Ui, f: TouchedFile, at: { id: string; refs: FileRefs }) {
  const counts = [f.edits ? t().fileEdits(f.edits) : '', f.reads ? t().fileReads(f.reads) : ''].filter(Boolean).join(' · ')
  const where = shortPath(f.path).replace(/[^/]*$/, '').replace(/\/$/, '')
  const after = [where, counts].filter(Boolean).join(' · ')
  return fileRef(ui, {
    path: f.path,
    key: `file-${at.id}-${f.path}`,
    cwd: at.refs.cwd,
    ...(at.refs.editor ? { editor: at.refs.editor } : {}),
    onOpen: () => at.refs.open(f.path),
    now: at.refs.now,
    isCardless: at.refs.isCardless,
    // Low in the open card, under its task and steps: the card opens upward, over what was written before it, so
    // the actions and rows written after it never cut it (kit/file-ref.tsx).
    isAbove: true,
    ...(at.refs.peeks[f.path] ? { peek: at.refs.peeks[f.path] } : {}),
    after: [after === '' ? null : <ui.Text dimColor wrap="wrap">{after}</ui.Text>],
  })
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
  const refs = ctx.isDesktop && ctx.files ? ctx.files : null
  let list = shown.map(f => fileText(ui, f))
  if (refs) list = shown.map(f => fileRow(ui, f, { id: a.id, refs }))
  else if (isLinks) list = [<ui.Markdown key={`file-links-${a.id}`} text={links} />]
  return (
    <Box key={`files-${a.id}`} flexDirection="column">
      {list}
      {more > 0 && <Text dimColor>{t().moreFiles(more)}</Text>}
    </Box>
  )
}

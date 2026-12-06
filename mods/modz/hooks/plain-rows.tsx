// The trail in the conversation: under a tool call's row, what the call is in words anyone follows, with a small
// picture of the kind of work it is; under a folded run of calls, its steps in order, each led by the agent's own
// words for it. The run's fold line already counts the work, so nothing sums it up a second time: a strip of the
// kinds in order above the steps said the same thing three times over (owner, 2026-12-05). Worked out from the
// calls themselves (plain-trail.ts): no model call, no tokens, and the engine's row stays as it is, with the trail
// beneath it.
import type { Register, RenderElement } from 'claude-code'

import { GLYPH } from './kit/icons'
import { lang, pick } from './kit/lang'
import { pinned } from './kit/pin'
import { KIND_ICON, doneOf, kindOf, plainCall, purposeOf } from './kit/plain'
import { commandFiles, resultLine } from './plain-detail'
import { peekCard } from './plain-card'
import { kindPic } from './plain-flow'
import type { IconPhase } from './plain-flow'
import { peekOf } from './plain-peek'
import { fileOf, isTold, stateOf, trailOf } from './plain-trail'
import type { Step, StepFile, StepState, ToldCall } from './plain-trail'

type On = Parameters<Register>[0]
type Options = Parameters<Register>[1]
type Ui = Record<string, any>
type Draw = { ui: Ui; isText: boolean }

const WORDS = {
  en: { failed: 'did not work', stopped: 'stopped halfway', more: (n: number) => `+${n} more ${n === 1 ? 'step' : 'steps'}` },
  tr: { failed: 'başarısız oldu', stopped: 'yarıda kesildi', more: (n: number) => `+${n} adım daha` },
}

const MARK: Record<StepState, string> = { done: '✓', live: '●', failed: '✗', stopped: '—' }
const MARK_KEY: Record<StepState, string | undefined> = { done: undefined, live: 'claude', failed: 'error', stopped: undefined }

/** How a step ended, in words where it ended badly: "✗ başarısız oldu". */
export function endOf(state: StepState): string {
  const words = pick(WORDS)
  if (state === 'failed') return `${MARK.failed} ${words.failed}`

  return state === 'stopped' ? `${MARK.stopped} ${words.stopped}` : MARK[state]
}

/** A single call's step: its sentence alone, since the engine's row above already carries the agent's words. */
export function stepOfCall(call: ToldCall): Step {
  const file = fileOf(call.input)

  const ids = call.tool_use_id === undefined ? [] : [call.tool_use_id]

  return { kind: kindOf(call.tool, call.input), text: plainCall(call.tool, call.input, lang()), note: '', count: 1, state: stateOf(call), files: file === undefined ? [] : [file], ids, call }
}

// The calls seen running, by id, and when last: a step that ends soon after it was seen running draws its tick once;
// one first seen already ended (scrolled back to, a resumed chat) is a still. Kept small: ids never come back.
const seenLive = new Map<string, number>()
const SEEN_MAX = 256
const FINISH_MS = 4_000

function phaseOf(step: Step, hasFrame: boolean): IconPhase {
  const now = Date.now()
  const ids = step.ids ?? []
  if (step.state === 'live') {
    // Taken out and put back, so the oldest sighting is the first to go.
    for (const id of ids) {
      seenLive.delete(id)
      seenLive.set(id, now)
    }
    while (seenLive.size > SEEN_MAX) seenLive.delete(seenLive.keys().next().value as string)

    return hasFrame ? 'live' : 'still'
  }
  const isJustDone = step.state === 'done' && ids.some(id => now - (seenLive.get(id) ?? Number.NEGATIVE_INFINITY) < FINISH_MS)

  return isJustDone ? 'finished' : 'still'
}

// One moving picture a row at most (`hasFrame`): many frames at once slow the app down (2026-12-06).
function iconOf(draw: Draw, step: Step, hasFrame: boolean): RenderElement {
  const { Svg, Text } = draw.ui
  if (draw.isText) return <Text dimColor>{GLYPH[KIND_ICON[step.kind]]}</Text>
  const pic = kindPic(step.kind, step.state, phaseOf(step, hasFrame))

  return <Svg source={pic.source} alt={pic.alt} width={pic.width} height={pic.height} isInteractive={pic.isInteractive} />
}

// The card a step shows on hover: only the desktop's, only for a step that stands for one call.
const cardOf = (draw: Draw, step: Step): RenderElement | null => {
  const peek = draw.isText || step.call === undefined ? null : peekOf(step.call, lang())

  return peek === null ? null : peekCard(draw.ui, peek)
}

const FILES_SHOWN = 3
const MARKDOWN_MARKS = /([\\`*_{}[\]<>#|~])/g

const hrefOf = (file: StepFile): string => `file://${encodeURI(file.path)}`
const escaped = (text: string): string => text.replace(MARKDOWN_MARKS, '\\$1')
const markdownLink = (file: StepFile): string => `[${escaped(file.name)}](<${hrefOf(file)}>)`

// The words with the step's one file pressed open where they name it; unchanged where they do not.
function linkedWords(text: string, file: StepFile | undefined): string {
  const at = file === undefined ? -1 : text.indexOf(file.name)
  if (file === undefined || at < 0) return escaped(text)

  return escaped(text.slice(0, at)) + markdownLink(file) + escaped(text.slice(at + file.name.length))
}

/**
 * A step about files as one line of markdown, each file's name a link to the file. The desktop is sent a file
 * link only inside markdown (a `Link` to a file is drawn there as plain text), so the line is written this way.
 */
export function stepMarkdown(step: Step): string {
  if (step.files.length > 1) {
    const rest = step.files.length - FILES_SHOWN

    return `${escaped(step.text)} · ${step.files.slice(0, FILES_SHOWN).map(markdownLink).join(', ')}${rest > 0 ? ` +${rest}` : ''}`
  }
  const file = step.files[0]
  const line = [step.text, step.note].filter(part => part !== '').map(part => linkedWords(part, file)).join(' · ')

  return file === undefined || line.includes('](<') ? line : `${line} · ${markdownLink(file)}`
}

// The terminal draws a link to a file in place, inside the sentence.
function named(draw: Draw, text: string, step: Step): Array<RenderElement | string> {
  const { Link } = draw.ui
  const file = step.files.length === 1 ? step.files[0] : undefined
  const at = file === undefined || !draw.isText || Link === undefined ? -1 : text.indexOf(file.name)
  if (file === undefined || at < 0) return [text]

  return [text.slice(0, at), <Link key={`file-${at}`} href={hrefOf(file)}>{file.name}</Link>, text.slice(at + file.name.length)]
}

function wordsOf(draw: Draw, step: Step, key: string, hasCard = false): RenderElement {
  const { Markdown, Text } = draw.ui
  if (!draw.isText && step.files.length > 0 && Markdown !== undefined) return <Markdown key={`${key}-words`} text={stepMarkdown(step)} />

  // The terminal keeps a step to one line. The desktop has the room to say it whole: the words wrap, never cut,
  // and what they mean sits under them, quiet, on a line of its own.
  if (draw.isText) {
    return (
      <Text wrap="truncate-end">
        <Text>{named(draw, step.text, step)}</Text>
        {step.note === '' ? null : <Text dimColor>{' · '}{named(draw, step.note, step)}</Text>}
      </Text>
    )
  }
  const { Box } = draw.ui

  return (
    <Box flexDirection="column">
      <Text hover={hasCard ? { underline: true } : undefined}>{step.text}</Text>
      {step.note === '' ? null : <Text dimColor>{step.note}</Text>}
    </Box>
  )
}

// icon · the step in the agent's words · what that means, quiet · how many calls · how it ended. The ending sits
// right after the words, not at the row's far edge, so the eye reads the step and its result together. A step that
// is over is said as done ("okudu", "read"): "okuyor ✓" read as a contradiction to the owner.
// `hasPeek`: a card for the step stands elsewhere (around the call's row), so its words still look hoverable.
type RowOpts = { hasEnd: boolean; hasFrame: boolean; card: RenderElement | null; hasPeek?: boolean }

function stepRow(draw: Draw, said: Step, key: string, opts: RowOpts): RenderElement {
  const { Box, Text } = draw.ui
  const { hasEnd, hasFrame, card, hasPeek } = opts
  const step = said.state === 'done' ? { ...said, text: doneOf(said.text, lang()) } : said
  const tail = [step.count > 1 ? `×${step.count}` : '', hasEnd ? endOf(step.state) : ''].filter(Boolean).join(' ')

  return (
    <Box key={key} flexDirection="row" alignItems={draw.isText ? 'center' : 'flex-start'} columnGap={1}>
      {iconOf(draw, step, hasFrame)}
      <Box flexShrink={1}>{wordsOf(draw, step, key, card !== null || hasPeek === true)}</Box>
      {tail === '' ? null : <Box flexShrink={0}><Text color={MARK_KEY[step.state]} dimColor={MARK_KEY[step.state] === undefined}>{tail}</Text></Box>}
      {card}
    </Box>
  )
}

// The card of a single call sits in the Box around the engine's row and our line, which its key makes one hover
// scope: resting on the call's own row shows it, even where our line is not drawn.
function under(draw: Draw, row: RenderElement, trail: RenderElement[], card: RenderElement | null = null): RenderElement {
  const { Box } = draw.ui

  return card === null ? <Box flexDirection="column">{row}{trail}</Box> : <Box key="plain-peek" flexDirection="column">{row}{trail}{card}</Box>
}

// The output's first line is raw text, not a sentence: on the desktop it wraps, kept to a few rows.
const RESULT_ROWS = 3

// One line a call, with the files it touches. A row says its ending itself, so the step adds one only when the call
// went wrong. The owner found the numbered break-down of a command and a second, quieter sentence under each step
// too crowded (2026-11-23). On the desktop the row above already shows the agent's own words for the call, so the
// line is the plain sentence instead, and nothing when that would only say the same again; the terminal's row shows
// the command, so there the agent's words lead.
function callTrail(draw: Draw, call: ToldCall): RenderElement[] {
  const { Text } = draw.ui
  const step = stepOfCall(call)
  const hasEnd = step.state === 'failed' || step.state === 'stopped'
  const why = purposeOf(call.input)
  const files = step.files.length > 0 ? step.files : commandFiles(call.input)
  const text = draw.isText && why !== '' ? why : step.text
  const isSaidAbove = !draw.isText && text === why
  const told = isSaidAbove && !hasEnd ? [] : [stepRow(draw, { ...step, text, note: '', files }, 'plain-0', { hasEnd, hasFrame: true, card: null, hasPeek: cardOf(draw, step) !== null })]
  const result = resultLine(call, lang(), { isWhole: !draw.isText })

  return [...told, ...(result === '' ? [] : [<Text key="plain-result" dimColor maxLines={draw.isText ? undefined : RESULT_ROWS}>{result}</Text>])]
}

// An agent's card stands under its call on the desktop (savvy-progress) and already says its task: only a call that
// mod drew a card for goes without our line, so without it (or for an agent it never saw) the line stays.
const isAgentCall = (tool: string): boolean => tool === 'Agent' || tool === 'Task'
const SAVVY_AGENTS = { plugin: 'savvy-progress', key: 'agents' } as const

// The Agent calls savvy-progress keeps a card for, by their tool_use_id; read only where an agent call is drawn.
async function cardedOf($: any, calls: readonly { tool: string }[]): Promise<Set<string>> {
  if (!calls.some(call => isAgentCall(call.tool))) return new Set()
  const value: unknown = (await $.state.get(SAVVY_AGENTS)).value

  return new Set((Array.isArray(value) ? value : []).flatMap(run => (typeof run?.toolUseId === 'string' ? [run.toolUseId as string] : [])))
}

const isCarded = (call: { tool: string; tool_use_id?: string }, carded: Set<string>): boolean =>
  isAgentCall(call.tool) && call.tool_use_id !== undefined && carded.has(call.tool_use_id)

function groupTrail(draw: Draw, calls: readonly (ToldCall & { tool_use_id?: string })[], carded: Set<string>): RenderElement[] {
  const { Text } = draw.ui
  const told = draw.isText ? calls : calls.filter(call => !isCarded(call, carded))
  const trail = trailOf(told, lang(), !draw.isText)
  const framed = trail.steps.findIndex(step => step.state === 'live')

  return [
    ...trail.steps.map((step, i) => stepRow(draw, step, `plain-${i}`, { hasEnd: true, hasFrame: i === framed, card: cardOf(draw, step) })),
    trail.more > 0 ? <Text key="plain-more" dimColor>{pick(WORDS).more(trail.more)}</Text> : null,
  ].filter((part): part is RenderElement => part !== null)
}

const drawOf = ($: any, e: any): Draw => {
  const ui = $.ui.resolve(e) as Ui

  return { ui, isText: e.surface === 'terminal' || !('Svg' in ui) }
}

export function wirePlainRows(on: On, options: Options): void {
  if (options.plainWords === false) return

  // A hook that fails costs its trail, never the row: the engine's own drawing stands.
  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    const row = await next(e)
    const draw = drawOf($, e)

    const isCard = !draw.isText && isCarded(e.props, await cardedOf($, [e.props]))
    const isOurs = isTold(e.props.tool) && !isCard
    const trail = isOurs ? callTrail(draw, e.props) : []
    const card = isOurs ? cardOf(draw, stepOfCall(e.props)) : null

    return trail.length === 0 && card === null ? row : pinned(e, under(draw, row, trail, card))
  }).catch(($, e, next) => next(e))

  // A run folded into one line tells its steps under it; unfolded, each row tells its own.
  on('ui.render', { component: 'ToolGroup' }, async ($, e, next) => {
    const row = await next(e)
    const draw = drawOf($, e)
    const trail = e.props.isExpanded ? [] : groupTrail(draw, e.props.calls, draw.isText ? new Set() : await cardedOf($, e.props.calls))

    return trail.length === 0 ? row : pinned(e, under(draw, row, trail))
  }).catch(($, e, next) => next(e))
}

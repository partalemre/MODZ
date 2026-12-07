// The trail in the conversation: under a tool call's row, what the call is in words anyone follows, with a small
// picture of the kind of work it is; under a folded run of calls, its steps in order, each led by the agent's own
// words for it. The run's fold line already counts the work, so nothing sums it up a second time: a strip of the
// kinds in order above the steps said the same thing three times over (owner, 2026-12-05). Worked out from the
// calls themselves (plain-trail.ts): no model call, no tokens, and the engine's row stays as it is, with the trail
// beneath it.
import type { EngineInterface, Register, RenderElement } from 'claude-code'

import { lang, pick } from './kit/lang'
import { LINK_INK } from './kit/link-kind'
import { pinned } from './kit/pin'
import { doneOf, kindOf, plainCall, purposeOf } from './kit/plain'
import { commandFiles, resultLine } from './plain-detail'
import { peekCard } from './plain-card'
import { iconOf } from './plain-icon'
import { copied, keepPeek, openOf, opener, togglePeek } from './plain-open'
import type { Open } from './plain-open'
import { peekOf } from './plain-peek'
import type { Peek } from './plain-peek'
import type { AgentFacts } from './plain-peek-agent'
import { wireInspect } from './plain-inspect'
import { noteRecent, scopeOf } from './plain-recent'
import type { Recent } from './plain-recent'
import { agentsOf, isCarded } from './plain-agents'
import { escaped, hrefOf, stepMarkdown } from './plain-links'
import { fileOf, isTold, stateOf, trailOf } from './plain-trail'
import type { Step, StepFile, StepState, ToldCall } from './plain-trail'

type On = Parameters<Register>[0]
type Options = Parameters<Register>[1]
type Ui = Record<string, any>
// `agents`: what savvy-progress keeps of each helper's run, by its call's id; `recent`: the cards the rows drawn now
// hand the modz panel's inspector (plain-recent.ts).
type Draw = { ui: Ui; isText: boolean; agents: Map<string, AgentFacts>; recent: Recent[] }
// A step's detail: its card's content, the call it is for, whether it is open, and what its presses do.
type Detail = { id: string; peek: Peek; open: Open; onToggle: () => void; onKeep: () => void; onCopy?: (press: unknown) => void }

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

export { stepMarkdown } from './plain-links'

// A step's detail card: only the desktop's, only for a step that stands for one call, with whether it is open.
async function detailOf($: EngineInterface, draw: Draw, step: Step): Promise<Detail | null> {
  const id = step.call?.tool_use_id
  if (draw.isText || step.call === undefined || id === undefined) return null
  const peek = peekOf(step.call, lang(), draw.agents.get(id))
  if (peek === null) return null
  draw.recent.push({ id, peek })
  const copy = peek.copy
  const onCopy = copy === undefined ? {} : { onCopy: (press: unknown) => void copied($, copy, press) }

  return { id, peek, open: await openOf($, id), onToggle: () => void togglePeek($, id), onKeep: () => void keepPeek($, id), ...onCopy }
}

// The open card under its row, with its controls.
function cardUnder(draw: Draw, detail: Detail): RenderElement | null {
  if (detail.open === '') return null
  const copy = detail.onCopy === undefined ? {} : { onCopy: detail.onCopy }

  return peekCard(draw.ui, detail.peek, { id: detail.id, lang: lang(), actions: { isKept: detail.open === 'kept', onKeep: detail.onKeep, ...copy } })
}

// Markdown words with the step's opener at their end, flowing as one more word.
const openerOf = (draw: Draw, detail: Detail, at: { text: string; isQuiet?: boolean }): RenderElement =>
  opener(draw.ui, { id: detail.id, ...at, open: detail.open, lang: lang(), onPress: detail.onToggle })

// The terminal draws a link to a file in place, inside the sentence, in the colour every file link wears
// (kit/link-kind.ts). The desktop's stays markdown, the only way it opens a file, and markdown takes no colour.
function named(draw: Draw, text: string, step: Step): Array<RenderElement | string> {
  const { Link, Text } = draw.ui
  const file = step.files.length === 1 ? step.files[0] : undefined
  const at = file === undefined || !draw.isText || Link === undefined ? -1 : text.indexOf(file.name)
  if (file === undefined || at < 0) return [text]

  return [text.slice(0, at), <Link key={`file-${at}`} href={hrefOf(file)}><Text color={LINK_INK.file}>{file.name}</Text></Link>, text.slice(at + file.name.length)]
}

// The step's words. On the desktop a step with a card ends in its opener, inside the same markdown, so it wraps as a
// word and the line is as wide as without it; a step about files names each as a link that opens it.
function wordsOf(draw: Draw, step: Step, at: { key: string; detail: Detail | null }): RenderElement {
  const { Box, Markdown, Text } = draw.ui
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
  const hasFiles = step.files.length > 0 && Markdown !== undefined
  if (at.detail !== null) {
    const note = step.note === '' || hasFiles ? null : <Text dimColor>{step.note}</Text>

    return <Box flexDirection="column">{openerOf(draw, at.detail, { text: hasFiles ? stepMarkdown(step) : escaped(step.text) })}{note}</Box>
  }
  if (hasFiles) return <Markdown key={`${at.key}-words`} text={stepMarkdown(step)} />

  return (
    <Box flexDirection="column">
      <Text>{step.text}</Text>
      {step.note === '' ? null : <Text dimColor>{step.note}</Text>}
    </Box>
  )
}

// icon · the step in the agent's words, its opener the last word · what that means, quiet · how many calls · how it
// ended. The ending sits right after the words, not at the row's far edge, so the eye reads the step and its result
// together. A step that is over is said as done ("okudu", "read"): "okuyor ✓" read as a contradiction to the owner.
// The line joins its card's hover group, so resting the pointer on it shows the card in the modz panel. The card,
// once pressed open, stands under the line.
type RowOpts = { key: string; hasEnd: boolean; hasFrame: boolean; detail: Detail | null }

function stepLine(draw: Draw, step: Step, opts: RowOpts): RenderElement {
  const { Box, Text } = draw.ui
  const { key, hasEnd, hasFrame, detail } = opts
  const tail = [step.count > 1 ? `×${step.count}` : '', hasEnd ? endOf(step.state) : ''].filter(Boolean).join(' ')

  return (
    <Box key={`${key}-line`} flexDirection="row" alignItems={draw.isText ? 'center' : 'flex-start'} columnGap={1} hover={detail === null ? undefined : { scope: scopeOf(detail.id) }}>
      {iconOf(draw, step, hasFrame)}
      <Box flexShrink={1}>{wordsOf(draw, step, { key, detail })}</Box>
      {tail === '' ? null : <Box flexShrink={0}><Text color={MARK_KEY[step.state]} dimColor={MARK_KEY[step.state] === undefined}>{tail}</Text></Box>}
    </Box>
  )
}

function stepRow(draw: Draw, said: Step, opts: RowOpts): RenderElement {
  const { Box } = draw.ui
  const step = said.state === 'done' ? { ...said, text: doneOf(said.text, lang()) } : said
  const card = opts.detail === null ? null : cardUnder(draw, opts.detail)

  return (
    <Box key={opts.key} flexDirection="column">
      {stepLine(draw, step, opts)}
      {card}
    </Box>
  )
}

// The engine's row and our lines under it; `scope`: the hover group of the row's one card, so the pointer anywhere on
// the row, the engine's part included, shows that card in the modz panel. A Box adds no height.
function under(draw: Draw, row: RenderElement, at: { trail: RenderElement[]; scope?: string }): RenderElement {
  const { Box } = draw.ui

  return <Box flexDirection="column" hover={at.scope === undefined ? undefined : { scope: at.scope }}>{row}{at.trail}</Box>
}

// The output's first line is raw text, not a sentence: on the desktop it wraps, kept to a few rows.
const RESULT_ROWS = 3

// One line a call, with the files it touches. A row says its ending itself, so the step adds one only when the call
// went wrong. The owner found the numbered break-down of a command and a second, quieter sentence under each step
// too crowded (2026-11-23). On the desktop the row above already shows the agent's own words for the call, so the
// line is the plain sentence instead, and nothing when that would only say the same again; the terminal's row shows
// the command, so there the agent's words lead.
async function callTrail($: EngineInterface, draw: Draw, call: ToldCall): Promise<RenderElement[]> {
  const step = stepOfCall(call)
  const hasEnd = step.state === 'failed' || step.state === 'stopped'
  const why = purposeOf(call.input)
  const files = step.files.length > 0 ? step.files : commandFiles(call.input)
  const text = draw.isText && why !== '' ? why : step.text
  const isSaidAbove = !draw.isText && text === why && !hasEnd
  const detail = await detailOf($, draw, step)
  // An open card says what came back in full; the line under the row would say it twice.
  // Its opener's line stays (it carries "kapat") where the engine's row says the step; elsewhere it gives way.
  const isShown = detail === null || detail.open === '' || isSaidAbove
  const result = isShown ? resultLine(call, lang(), { isWhole: !draw.isText }) : ''
  // Where the engine's row already says the step, our line is left out; the opener then rides on the result line,
  // and with no result line there is none (the panel's inspector still shows the card on hover).
  const told = isSaidAbove ? [] : [stepRow(draw, { ...step, text, note: '', files }, { key: 'plain-0', hasEnd, hasFrame: true, detail })]

  return [...told, ...resultRow(draw, result, isSaidAbove ? detail : null)]
}

// The output's first line under the row, with the opener at its end when the row has no line of ours to carry it, and
// the card it opens under it.
function resultRow(draw: Draw, result: string, detail: Detail | null): RenderElement[] {
  const { Box, Text } = draw.ui
  const words = result === '' ? null : <Text key="plain-result" dimColor maxLines={draw.isText ? undefined : RESULT_ROWS}>{result}</Text>
  if (detail === null) return words === null ? [] : [words]
  const card = cardUnder(draw, detail)
  if (words === null) return card === null ? [] : [card]

  // The opener ends the result line itself, a word among its words.
  return [<Box key="plain-result-row">{openerOf(draw, detail, { text: escaped(result), isQuiet: true })}</Box>, ...(card === null ? [] : [card])]
}

async function groupTrail($: EngineInterface, draw: Draw, calls: readonly (ToldCall & { tool_use_id?: string })[]): Promise<RenderElement[]> {
  const { Text } = draw.ui
  const told = draw.isText ? calls : calls.filter(call => !isCarded(call, draw.agents))
  const trail = trailOf(told, lang(), !draw.isText)
  const framed = trail.steps.findIndex(step => step.state === 'live')
  // One opener a call: a run that names a call twice gives the second no opener (each Markdown takes its own key).
  const firsts = trail.steps.map((step, i) => trail.steps.findIndex(other => other.call?.tool_use_id === step.call?.tool_use_id) === i)
  const details = await Promise.all(trail.steps.map((step, i) => (firsts[i] === true ? detailOf($, draw, step) : null)))

  return [
    ...trail.steps.map((step, i) => stepRow(draw, step, { key: `plain-${i}`, hasEnd: true, hasFrame: i === framed, detail: details[i] ?? null })),
    trail.more > 0 ? <Text key="plain-more" dimColor>{pick(WORDS).more(trail.more)}</Text> : null,
  ].filter((part): part is RenderElement => part !== null)
}

async function drawOf($: any, e: any, calls: readonly { tool: string }[]): Promise<Draw> {
  const ui = $.ui.resolve(e) as Ui
  const isText = e.surface === 'terminal' || !('Svg' in ui)

  return { ui, isText, agents: isText ? new Map() : await agentsOf($, calls), recent: [] }
}

// A helper agent's call that savvy-progress draws a card for (under the row, or as a crab on the message box) gets
// no line and no opener of ours; resting the pointer on its row still shows its card in the panel.
async function agentScope($: EngineInterface, draw: Draw, call: ToldCall): Promise<string | undefined> {
  const detail = await detailOf($, draw, stepOfCall(call))

  return detail === null ? undefined : scopeOf(detail.id)
}

export function wirePlainRows(on: On, options: Options): void {
  if (options.plainWords === false) return

  // A hook that fails costs its trail, never the row: the engine's own drawing stands.
  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    const row = await next(e)
    const draw = await drawOf($, e, [e.props])
    if (!isTold(e.props.tool)) return row
    const isCard = !draw.isText && isCarded(e.props, draw.agents)
    const trail = isCard ? [] : await callTrail($, draw, e.props)
    const scope = isCard ? await agentScope($, draw, e.props) : draw.recent.map(one => scopeOf(one.id))[0]
    noteRecent(draw.recent)

    return trail.length === 0 && scope === undefined ? row : pinned(e, under(draw, row, { trail, scope }))
  }).catch(($, e, next) => next(e))

  // A run folded into one line tells its steps under it; unfolded, each row tells its own.
  on('ui.render', { component: 'ToolGroup' }, async ($, e, next) => {
    const row = await next(e)
    if (e.props.isExpanded) return row
    const draw = await drawOf($, e, e.props.calls)
    const trail = await groupTrail($, draw, e.props.calls)
    noteRecent(draw.recent)

    return trail.length === 0 ? row : pinned(e, under(draw, row, { trail }))
  }).catch(($, e, next) => next(e))

  wireInspect(on)
}

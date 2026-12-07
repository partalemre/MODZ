import { atom, read } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { AgentRun, PlacedSpot } from '../types'
import { textKey } from './agents'
import { isWorldAsked } from './band-io'
import { isAtWork, isShortWords, sharedAt, standingAt, standingAtWords } from './crew-rows'
import { cardsOf } from './crew-view'
import { breakable } from './finding'
import { openFileOf } from './file-refs'
import type { LinkAt } from './kit/file-links'
import { outsideTree } from './outside-view'
import { pinned } from './pin'
import { agentCard } from './row-crab'
import type { AgentCard, CardLine } from './row-crab'
import { STEP_TOOL, TOOL } from './state'
import { readSessionCwd } from './kit/session-dirs'

// The `progress` and `step` calls only feed the band and the panel, which already show what they
// said; their rows ("savvy-progress:progress 2ms") were noise in the transcript. A call that went
// well draws nothing; one that failed or was cut keeps the engine's row, so trouble stays visible.

type On = Parameters<Register>[0]
type Ui = Record<string, any>

const OWN = new Set<string>([TOOL, STEP_TOOL])

// State refs live in each file that reads them: the scan follows literals, not imports.
// Not the agents list: a row reads only the helpers standing at it (hooks/crew-rows.ts), each one's card on its own.
// Moves once a minute while a helper runs: only to word how long a silent one has been silent; whether it is silent
// is its stored state's to say (crew-state.ts), the same on every surface.
const minute = atom({ plugin: 'savvy-progress', key: 'minute' } as const, 0)

// The plan step a helper serves is said under the first of a run of helpers on it, not repeated under each: the card
// above said it when it serves the same step and had no words of its own (a reason or a step note) to show instead.
// Read from the cards themselves, so a helper's every step does not rewrite the index and redraw every row.
const isSameStep = (run: AgentRun, above: AgentRun | undefined): boolean =>
  above !== undefined && above.planStep !== undefined && above.planStep.subject === run.planStep?.subject && !above.stepNote && !above.history?.at(-1)?.because

export const isOwnTool = (tool: string): boolean => OWN.has(tool)

type Call = { tool: string; isErrored: boolean; isInterrupted?: boolean }

export const isQuietCall = (call: Call): boolean => isOwnTool(call.tool) && !call.isErrored && call.isInterrupted !== true

const MARK: Record<CardLine['state'], string> = { live: '●', waiting: '◌', quiet: '◌', done: '✓', failed: '✗' }
const MARK_COLOR: Record<CardLine['state'], string | undefined> = { live: 'claude', waiting: undefined, quiet: 'warning', done: undefined, failed: 'error' }

// A line of work: its mark, its words, and "×N" when it stood for that many calls in a row. The words keep the
// text's own ink whatever the state: a whole card of dim lines was hard to read (owner, 2026-12-05). The mark says
// the state (quiet tick, accent dot, red cross) and the work under way is a little heavier than the work before.
const lineOf = (ui: Ui, line: CardLine, key: string) => {
  const { Text } = ui

  return (
    <Text key={key} weight={line.state === 'live' ? 'medium' : undefined}>
      <Text color={MARK_COLOR[line.state]} dimColor={line.state === 'done' || line.state === 'waiting'}>{`${MARK[line.state]} `}</Text>
      {breakable(line.text)}
      {line.count > 1 ? <Text dimColor>{` ×${line.count}`}</Text> : null}
    </Text>
  )
}

// One agent: the crab beside its words, which are text, so they wrap to the column and can be copied: its name with
// its model and thinking level, its task on a line of its own, its work, and why. Only the model and the reason are
// quiet. A courier adds its outside worker: the mark beside its name, then the worker's state, tokens and report.
// The crab never shrinks and the words' column may (minWidth 0), with long paths and commands given places to break:
// a running card's long step ran out of its box in the chat (seen in the app, 2026-12-06).
// `open`: a press on the report link opens it by the owner's rule (no hover card in a chat row).
const cardOf = (ui: Ui, card: AgentCard, at: { run: AgentRun; links: LinkAt }) => {
  const { run } = at
  const { Box, Svg, Text } = ui

  return (
    <Box key={`agent-${run.id}`} flexDirection="row" columnGap={1} alignItems="flex-start">
      {/* A live frame only while its crab plays its work; an ended, quiet or waiting helper's crab is a plain image. */}
      <Box flexShrink={0}><Svg source={card.crab.source} alt={card.crab.alt} width={card.crab.width} height={card.crab.height} isInteractive={card.isMoving} /></Box>
      <Box flexDirection="column" flexShrink={1} flexGrow={1} minWidth={0}>
        <Text>
          <Text weight="semibold">{card.name}</Text>
          {card.spec === '' ? null : <Text dimColor>{` · ${card.spec}`}</Text>}
        </Text>
        {card.task === '' ? null : <Text>{breakable(card.task)}</Text>}
        {card.lines.map((line, i) => lineOf(ui, line, `line-${i}`))}
        {card.why === '' ? null : <Text dimColor>{`↳ ${breakable(card.why)}`}</Text>}
        {card.result === '' ? null : <Text color={card.isFailed ? 'error' : undefined}>{card.isFailed ? `✗ ${breakable(card.result)}` : `→ ${breakable(card.result)}`}</Text>}
        {outsideTree(ui, run, { key: `outside-${run.id}`, links: at.links })}
      </Box>
    </Box>
  )
}

// The agents of a row or of a folded run, each on a card of its own: those at work first. `row` is the call the
// cards stand under, when it is one: an agent it started needs no second telling of its task.
// `spots` come at work first (crewAt); each is drawn from its own card value, read here so only its writes redraw it.
async function crewOf(ui: Ui, $: Parameters<typeof cardsOf>[0], where: { spots: readonly PlacedSpot[]; row?: string }) {
  const row = where.row ?? ''
  const [at, cwd] = await Promise.all([read($, minute), readSessionCwd($)])
  const runs = new Map((await cardsOf($, where.spots)).map(run => [run.id, run]))
  return where.spots.flatMap((spot, i) => {
    const run = runs.get(spot.id)
    if (run === undefined) return []
    const above = where.spots[i - 1]
    const isPlanSaid = isAtWork(spot) && isSameStep(run, above === undefined ? undefined : runs.get(above.id))
    const links = { cwd, open: (path: string) => void openFileOf($, path) }
    return [cardOf(ui, agentCard(run, { isPlanSaid, isTaskSaid: row !== '' && run.toolUseId === row, at, isStill: !spot.isMoving }), { run, links })]
  })
}

const nothing = (ui: Ui) => {
  const { Box } = ui
  return <Box />
}

// With the skins mod's `/skin world on` (desktop only) the helpers at work are the crabs on the message box's edge
// (foot-hook.tsx): only the others keep their cards at their rows.
// Asked only of a row with helpers: a row without one reads nothing that moves, not even the skins mod's prefs.
const cardsShown = async ($: EngineInterface, crew: PlacedSpot[]): Promise<PlacedSpot[]> =>
  crew.length > 0 && (await isWorldAsked($)) ? crew.filter(run => !isAtWork(run)) : crew

export function onTranscript(on: On): void {
  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    if (isQuietCall(e.props)) return nothing($.ui.resolve(e) as Ui)
    // Only the desktop draws pictures in a row; the engine's row stays, with the agents that stand there beneath it.
    const crew = e.surface === 'desktop' ? await cardsShown($, await standingAt($, [e.props.tool_use_id])) : []
    if (crew.length === 0) return next(e)
    const ui = $.ui.resolve(e) as Ui
    const { Box } = ui

    return pinned(e, (
      <Box flexDirection="column" rowGap={1}>
        {await next(e)}
        {await crewOf(ui, $, { spots: crew, row: e.props.tool_use_id })}
      </Box>
    ))
  })

  // The main loop's newest words, when they are the newest thing in the conversation: the helpers at work stand under them.
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.surface !== 'desktop') return next(e)
    const row = textKey(e.props.text)
    const crew = await cardsShown($, isShortWords(row) ? await sharedAt($, row) : await standingAtWords($, row))
    if (crew.length === 0) return next(e)
    const ui = $.ui.resolve(e) as Ui
    const { Box } = ui

    return pinned(e, (
      <Box flexDirection="column" rowGap={1}>
        {await next(e)}
        {await crewOf(ui, $, { spots: crew })}
      </Box>
    ))
  })

  on('ui.render', { component: 'ToolResult' }, async ($, e, next) => {
    if (!isQuietCall(e.props)) return next(e)
    return nothing($.ui.resolve(e) as Ui)
  })

  // A run made of these calls alone folds to nothing too; a run that mixes in other tools keeps
  // the engine's count line, which is not this mod's to redraw.
  on('ui.render', { component: 'ToolGroup' }, async ($, e, next) => {
    const calls = e.props.calls
    if (calls.length > 0 && calls.every(isQuietCall)) return nothing($.ui.resolve(e) as Ui)
    // A folded run hides its rows, so the agents it started stand under its fold line instead.
    const rows = calls.flatMap(call => call.tool_use_id ?? [])
    const workers = e.surface === 'desktop' ? await cardsShown($, await standingAt($, rows)) : []
    if (workers.length === 0) return next(e)
    const ui = $.ui.resolve(e) as Ui
    const { Box } = ui

    return pinned(e, (
      <Box flexDirection="column" rowGap={1}>
        {await next(e)}
        {await crewOf(ui, $, { spots: workers })}
      </Box>
    ))
  })
}

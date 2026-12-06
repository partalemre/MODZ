import { atom, read } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { AgentRun, CrewKind, CrewSpot } from '../types'
import { isNewestWords, textKey } from './agents'
import { isWorldAsked, stripIo } from './band-io'
import { cardsOf } from './crew-view'
import { breakable } from './finding'
import { outsideTree } from './outside-view'
import { pinned } from './pin'
import { agentCard } from './row-crab'
import type { AgentCard, CardLine } from './row-crab'
import { STEP_TOOL, TOOL } from './state'
import { openScene } from './strip'

// The `progress` and `step` calls only feed the band and the panel, which already show what they
// said; their rows ("savvy-progress:progress 2ms") were noise in the transcript. A call that went
// well draws nothing; one that failed or was cut keeps the engine's row, so trouble stays visible.

type On = Parameters<Register>[0]
type Ui = Record<string, any>

const OWN = new Set<string>([TOOL, STEP_TOOL])

// State refs live in each file that reads them: the scan follows literals, not imports.
// Not the agents list: which helper stands where, and each one's card on its own (hooks/crew-view.ts).
const crewIndex = atom({ plugin: 'savvy-progress', key: 'crewIndex' } as const, [])

const crewRow = atom({ plugin: 'savvy-progress', key: 'crewRow' } as const, '')
const newestRow = atom({ plugin: 'savvy-progress', key: 'newestRow' } as const, '')

// The width the open scene is drawn for: a conversation column's; a narrower one draws it smaller.
const SCENE_W = 720
// Moves once a minute while a helper runs: only to word how long a silent one has been silent; whether it is silent
// is its stored state's to say (crew-state.ts), the same on every surface.
const minute = atom({ plugin: 'savvy-progress', key: 'minute' } as const, 0)

/**
 * The agents that stand at some rows of the conversation. One at work follows the conversation: it stands at its
 * newest row (`newest`: a call's id, or the key of the main loop's latest words), so it stays beside what is
 * happening as the conversation grows; with none known, at the
 * row that set it to work (the call that started it, or a message that woke it). One that ended stays where it
 * was set to work.
 */
// The plan step a helper serves is said under the first of a run of helpers on it, not repeated under each: the card
// above said it when it serves the same step and had no words of its own (a reason or a step note) to show instead.
// Read from the cards themselves, so a helper's every step does not rewrite the index and redraw every row.
const isSameStep = (run: AgentRun, above: AgentRun | undefined): boolean =>
  above !== undefined && above.planStep !== undefined && above.planStep.subject === run.planStep?.subject && !above.stepNote && !above.history?.at(-1)?.because

type Standing = { isMain?: boolean; toolUseId?: string; status: string; kind?: CrewKind }

// Only a helper at work follows the conversation; a waiting, silent or ended one stays where it was set to work.
// An index an older build wrote has no `kind`: its status stands in until the next write.
const isAtWork = (run: Standing): boolean => (run.kind === undefined ? run.status === 'running' : run.kind === 'working')

export function crewAt<T extends Standing>(list: readonly T[], rows: readonly string[], newest: string): T[] {
  const helpers = list.filter(run => run.isMain !== true)
  const isHere = (run: T): boolean => run.toolUseId !== undefined && rows.includes(run.toolUseId)
  const atWork = helpers.filter(isAtWork)
  const following = newest === '' ? atWork.filter(isHere) : rows.includes(newest) ? atWork : []

  return [...following, ...helpers.filter(run => !isAtWork(run) && isHere(run))]
}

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
const cardOf = (ui: Ui, card: AgentCard, run: AgentRun) => {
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
        {outsideTree(ui, run, `outside-${run.id}`)}
      </Box>
    </Box>
  )
}

// The agents of a row or of a folded run, each on a card of its own: those at work first. `row` is the call the
// cards stand under, when it is one: an agent it started needs no second telling of its task.
// At most this many helpers' crabs move at once, the newest; the others stand still (each moving one is a document).
export const MOVING_MAX = 4

/** The helpers whose crabs move: the newest started of those at work. */
export const movingOf = (index: readonly CrewSpot[]): Set<string> =>
  new Set(index.filter(isAtWork).slice(-MOVING_MAX).map(spot => spot.id))

// `spots` come at work first (crewAt); each is drawn from its own card value, read here so only its writes redraw it.
async function crewOf(ui: Ui, $: Parameters<typeof cardsOf>[0], where: { spots: readonly CrewSpot[]; row?: string }) {
  const row = where.row ?? ''
  const at = await read($, minute)
  const moving = movingOf(await read($, crewIndex))
  const runs = new Map((await cardsOf($, where.spots)).map(run => [run.id, run]))
  return where.spots.flatMap((spot, i) => {
    const run = runs.get(spot.id)
    if (run === undefined) return []
    const above = where.spots[i - 1]
    const isPlanSaid = isAtWork(spot) && isSameStep(run, above === undefined ? undefined : runs.get(above.id))
    return [cardOf(ui, agentCard(run, { isPlanSaid, isTaskSaid: row !== '' && run.toolUseId === row, at, isStill: !moving.has(run.id) }), run)]
  })
}

const nothing = (ui: Ui) => {
  const { Box } = ui
  return <Box />
}

// With the skins mod's `/skin world on` (desktop only) the session's scene is in the conversation: drawn open under
// its newest row, and moving down with it. `newest` is read only then, so a closed look redraws no row when it moves.
type World = { isOn: boolean; newest: string }
const OFF: World = { isOn: false, newest: '' }

async function worldOf($: EngineInterface, surface: string): Promise<World> {
  if (surface !== 'desktop' || !(await isWorldAsked($))) return OFF
  return { isOn: true, newest: await read($, newestRow) }
}

// The helpers at work are the scene's crabs in that look: only the others keep their cards at their rows.
const cardsShown = <T extends Standing>(crew: T[], world: World): T[] => (world.isOn ? crew.filter(run => !isAtWork(run)) : crew)

async function sceneOf($: EngineInterface, ui: Ui) {
  const { Svg } = ui
  const scene = await openScene(stripIo($), SCENE_W)

  return <Svg key="savvy-world-scene" source={scene.source} alt={scene.alt} isInteractive />
}

export function onTranscript(on: On): void {
  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    if (isQuietCall(e.props)) return nothing($.ui.resolve(e) as Ui)
    // Only the desktop draws pictures in a row; the engine's row stays, with the agents that stand there beneath it.
    const world = await worldOf($, e.surface)
    const crew = e.surface === 'desktop' ? cardsShown(crewAt(await read($, crewIndex), [e.props.tool_use_id], await read($, crewRow)), world) : []
    const isSceneHere = world.isOn && e.props.tool_use_id === world.newest
    if (crew.length === 0 && !isSceneHere) return next(e)
    const ui = $.ui.resolve(e) as Ui
    const { Box } = ui

    return pinned(e, (
      <Box flexDirection="column" rowGap={1}>
        {await next(e)}
        {await crewOf(ui, $, { spots: crew, row: e.props.tool_use_id })}
        {isSceneHere ? await sceneOf($, ui) : null}
      </Box>
    ))
  })

  // The main loop's newest words, when they are the newest thing in the conversation: the helpers at work stand under them.
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    const newest = await read($, crewRow)
    const row = textKey(e.props.text)
    const world = await worldOf($, e.surface)
    const crew = e.surface === 'desktop' ? cardsShown(crewAt(await read($, crewIndex), [isNewestWords(row, newest) ? newest : row], newest), world) : []
    const isSceneHere = world.isOn && isNewestWords(row, world.newest)
    if (crew.length === 0 && !isSceneHere) return next(e)
    const ui = $.ui.resolve(e) as Ui
    const { Box } = ui

    return pinned(e, (
      <Box flexDirection="column" rowGap={1}>
        {await next(e)}
        {await crewOf(ui, $, { spots: crew })}
        {isSceneHere ? await sceneOf($, ui) : null}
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
    const world = await worldOf($, e.surface)
    const workers = e.surface === 'desktop' ? cardsShown(crewAt(await read($, crewIndex), rows, await read($, crewRow)), world) : []
    // Open, the run shows its rows and the newest of them carries the scene itself.
    const isSceneHere = world.isOn && !e.props.isExpanded && rows.includes(world.newest)
    if (workers.length === 0 && !isSceneHere) return next(e)
    const ui = $.ui.resolve(e) as Ui
    const { Box } = ui

    return pinned(e, (
      <Box flexDirection="column" rowGap={1}>
        {await next(e)}
        {await crewOf(ui, $, { spots: workers })}
        {isSceneHere ? await sceneOf($, ui) : null}
      </Box>
    ))
  })
}

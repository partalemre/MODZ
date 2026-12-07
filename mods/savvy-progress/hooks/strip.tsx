import type { AgentRun, CrabMood } from '../types'
import { fmtCost, fmtTokens } from './format'
import { t } from './i18n'
import { FIVE_HOUR, runwayOf, SEVEN_DAY, whenText } from './runway'
import type { Runway } from './runway'
import { FACT_GAP, PX_PER_CELL } from './strip-chips'
import type { Tone } from './strip-chips'
import { fitRow } from './strip-fit'
import type { Slot } from './strip-fit'
import { factsRow, PANEL, planLine, planWords } from './strip-row'
import { helpersOf, tickedOf, walkFrom, withCrew } from './strip-memory'
import { layoutOf, SCENE_H, sceneSvg } from './strip-scene'
import type { SceneSpec, Step } from './strip-scene'
import { talkOf, teamArt, teamFrom } from './strip-team'
import type { Team } from './strip-team'

export { fitRow } from './strip-fit'
import { NO_TALLY, spanText } from './strip-svg'
import type { Tally } from './strip-svg'
import { skyOf } from './sun'
import type { Place } from './sun'
import type { Weather } from './weather'
import { isWorking } from './crew-state'
import { homeKind } from './home-dress'

// The session strip above the prompt (desktop): a living scene, the plan's step in words, and a row of facts. The
// scene shows the plan as a path and the crab at work; the words say where the plan is and the session's numbers,
// each fact's name a way in to the pane that tells the rest (the plan's steps, the Usage pane, the Agents pane); the
// row ends with the way to the modz panel.

// What the strip asks of the engine; band.tsx builds it, since `$` is followed only inside the file that got it.
export type StripIo = {
  usage: () => Promise<{ cost?: { usd: number }; rateLimits: { kind: string; percentUsed: number; resetsAt?: string }[] } | undefined>
  now: () => Promise<number>
  // Where the machine is, for the scene's sunrise and sunset; undefined where it cannot be told.
  place: () => Promise<Place | undefined>
  // The weather there as last heard; undefined until it is known, or where it is not asked for.
  weather: () => Promise<Weather | undefined>
  // plan-steps' task list and whether the modz hub runs; undefined where that mod is not loaded.
  plan: () => Promise<unknown>
  isHubOn: () => Promise<boolean>
  // The Usage mod's own forecast for the window it watches (its recent pace), so both say the same moment.
  pace: () => Promise<unknown>
  // Who else works on this project, as the transceiver mod tells it; undefined where that mod is not loaded.
  team: () => Promise<unknown>
  tally: () => Promise<Partial<Tally>>
  agents: () => Promise<readonly AgentRun[]>
  mood: () => Promise<CrabMood>
  // Writes this mod's `teamShown`: the room whose teammate chip is drawn, or null.
  // Drawing is pure (the engine refuses a write made while ui.render runs), so `write` is done just after the draw.
  teamShown: { read: () => Promise<unknown>; write: (value: { roomId: string } | null) => void }
  // Writes this mod's `home`: the hub comes forward, or opens the pane the value names.
  home: (value: { at: number; pane?: string }) => Promise<unknown>
  run: (command: { command: string; args?: string }) => Promise<unknown>
  log: (text: string) => void
  onAgents: () => unknown
}

type Ui = Record<string, any>

// Measured on the desktop (2026-11-14): 93 reported columns in an 823 px slot, 8.85 px each; a hair under, so the
// strip never runs past its card.
const PX_PER_COL = PX_PER_CELL
const DEFAULT_COLS = 100
const FULL = 100
const WARN_AT = 70
const DANGER_AT = 90
// The hub's pane keys (each mod's hub.ts) and the command that opens the same pane where the hub is off.
const PLAN_PANE = 'plan'
const USAGE_PANE = 'usage'
const TEAM_PANE = 'transceiver'
const COMMAND: Readonly<Record<string, { command: string; args?: string }>> = { [PLAN_PANE]: { command: 'steps' }, [USAGE_PANE]: { command: 'hud', args: 'full' }, [TEAM_PANE]: { command: 'transceiver' } }
// The teammate fits in the room the others leave (strip-fit.ts); of them, only the 5-hour allowance, ranked the same,
// gives way to it.
const TEAM_RANK = 5
// The way to the panel is one short word now: it stays in a narrow column with the week's allowance and the cost, and
// only where even those three do not fit does it leave before them (the column is narrow when the panel is open).
const PANEL_RANK = 2.5
const MINUTE_MS = 60_000

type Facts = { cost: number; tally: Tally; all: readonly AgentRun[]; crew: AgentRun[]; mood: CrabMood; steps: Step[]; limits: Runway[]; now: number; isHubOn: boolean; team: Team | null }

// Another mod's list, read at the boundary: anything that is not a step is left out.
const stepsFrom = (value: unknown): Step[] =>
  Array.isArray(value)
    ? value.flatMap(one => {
        const step = one as { subject?: unknown; status?: unknown } | null

        return typeof step?.subject === 'string' && typeof step.status === 'string' ? [{ subject: step.subject, status: step.status }] : []
      })
    : []

/** Where the Usage mod has measured the window's recent pace, its end moment replaces the average-pace one. */
export const withPace = (limits: Runway[], pace: unknown): Runway[] => {
  const told = pace as { window?: unknown; fullAt?: unknown } | null | undefined
  if (typeof told?.window !== 'string' || (told.fullAt !== null && typeof told.fullAt !== 'number')) return limits

  const fullAt = told.fullAt as number | null
  // A run-out moment after the reset never comes: the allowance refills first (runway.ts drops it the same way).
  const isBeforeReset = (run: Runway): boolean => fullAt === null || run.resetsAt === null || fullAt < run.resetsAt

  // The Usage mod's null says no end before the reset or no basis yet, so it never says the allowance lasts.
  return limits.map(run => (run.kind === told.window && run.percent < FULL && isBeforeReset(run) ? { ...run, endsAt: fullAt, isLasting: false } : run))
}

async function factsOf(io: StripIo): Promise<Facts> {
  const usage = await io.usage().catch(() => undefined)
  const now = await io.now()
  const all = await io.agents()

  return {
    cost: usage?.cost?.usd ?? 0,
    tally: { ...NO_TALLY, ...(await io.tally()) },
    all,
    crew: all.filter(isWorking),
    mood: await io.mood(),
    steps: stepsFrom(await io.plan().catch(() => undefined)),
    limits: withPace((usage?.rateLimits ?? []).flatMap(limit => runwayOf(limit, now) ?? []), await io.pace().catch(() => undefined)),
    now,
    isHubOn: await io.isHubOn().catch(() => false),
    team: teamFrom(await io.team().catch(() => undefined)),
  }
}

type Presses = { open: (pane: string) => () => unknown; onAgents: () => unknown; onHub: (() => unknown) | null }

// Finished turns' time plus the turn under way, so the time moves while Claude works, not only after.
const busyOf = (tally: Tally, now: number): number => tally.busyMs + (tally.turnAt ? Math.max(0, now - tally.turnAt) : 0)

const limitTone = (run: Runway): Tone | undefined => {
  if (run.percent >= DANGER_AT) return 'danger'
  return run.percent >= WARN_AT || run.endsAt !== null ? 'warn' : undefined
}

function limitSlot(run: Runway, facts: Facts, presses: Presses): Slot {
  const isWeek = run.kind === SEVEN_DAY
  const tone = limitTone(run)
  const base = { id: run.kind, label: isWeek ? t().stripWeek : t().stripFive, value: t().stripUsed(Math.round(run.percent)), widest: t().stripUsed(FULL), ...(tone === undefined ? {} : { tone }) }
  // The week's allowance is what a person most needs to see; the 5-hour one ranks with the teammate.
  const rank = isWeek ? 1 : TEAM_RANK
  const press = presses.open(USAGE_PANE)
  // When it starts over; a used-up allowance or a forecast run-out keeps its note, a plain reset time goes first.
  const resets = run.resetsAt === null ? '' : t().stripResets(whenText(run.resetsAt, facts.now))
  // "%100 kullanıldı" already says it is used up: what is left to say is when it comes back.
  // On a tight row the note leaves before the fact: the percent alone still says it is used up.
  if (run.percent >= FULL) return { chip: { ...base, note: resets || t().stripFull }, rank, isNoteKept: resets === '', press }
  if (run.endsAt !== null) return { chip: { ...base, note: t().stripRunsOut(whenText(run.endsAt, facts.now)) }, rank, isNoteKept: true, press }

  return resets === '' ? { chip: base, rank, press } : { chip: { ...base, note: resets }, rank, press }
}

// The longest reading each live value can show: its fact is that wide from the start, so the row holds still.
const widest = () => ({ cost: fmtCost(8888.8), tokens: fmtTokens(888_800_000), time: spanText(3_599_000) })

// `isCrewSaid`: the band above already counts the helpers, so the time chip does not say it a second time.
function slotsOf(facts: Facts, presses: Presses, isCrewSaid: boolean): Slot[] {
  const helpers = isCrewSaid ? 0 : facts.crew.filter(a => a.isMain !== true).length
  const { tally: counted } = facts
  const usage = presses.open(USAGE_PANE)
  const windows = [SEVEN_DAY, FIVE_HOUR].flatMap(kind => facts.limits.find(run => run.kind === kind) ?? [])
  const room = widest()

  return [
    ...windows.map(run => limitSlot(run, facts, presses)),
    { chip: { id: 'cost', label: t().stripCost, value: fmtCost(facts.cost), widest: room.cost }, rank: 2, press: usage },
    { chip: { id: 'tokens', label: t().stripTokens, value: fmtTokens(counted.tokens), widest: room.tokens }, rank: 4, press: usage },
    // The working time ticks by the second: last of the facts, so its moving width shifts nothing after it.
    { chip: { id: 'time', label: t().stripTime, value: spanText(busyOf(counted, facts.now)), widest: room.time, ...(helpers > 0 ? { note: t().stripHelpers(helpers) } : {}) }, rank: 3, press: presses.onAgents },
    ...(facts.team === null ? [] : [{ chip: { id: 'team', label: '', value: '' }, rank: TEAM_RANK, press: presses.open(TEAM_PANE), art: teamArt(facts.team, facts.now) }]),
    ...(presses.onHub === null ? [] : [{ chip: { id: PANEL, label: PANEL, value: '' }, rank: PANEL_RANK, press: presses.onHub }]),
  ]
}

function pressesOf(io: StripIo, facts: Facts): Presses {
  const failed = (cause: unknown) => io.log(`a strip fact could not open its pane: ${String(cause)}`)
  // With the hub on, it opens the pane in its one panel (modz hears `home`); else the pane's own command does.
  const viaHub = (pane?: string) => async () => io.home(pane === undefined ? { at: await io.now() } : { at: await io.now(), pane }).catch(failed)
  const viaCommand = (pane: string) => () => {
    const command = COMMAND[pane]

    return command === undefined ? undefined : io.run(command).catch(failed)
  }

  return { open: facts.isHubOn ? viaHub : viaCommand, onAgents: io.onAgents, onHub: facts.isHubOn ? viaHub() : null }
}

/** The strip in words, for a surface that draws no Svg. */
function stripText(facts: Facts): string {
  const plan = planWords(facts.steps)
  const week = facts.limits.find(run => run.kind === SEVEN_DAY)

  return [
    plan === null ? '' : `${t().stripPlan}: ${plan.at}`,
    `${t().stripCost} ${fmtCost(facts.cost)}`,
    `${t().stripTokens} ${fmtTokens(facts.tally.tokens)}`,
    `${t().stripTime} ${spanText(busyOf(facts.tally, facts.now))}`,
    week === undefined ? '' : `${t().stripWeek} ${t().stripUsed(Math.round(week.percent))}`,
  ]
    .filter(Boolean)
    .join(' · ')
}

export type StripSite = { isDesktop: boolean; cols: number; isCrewSaid?: boolean }

// Said only when it changes, so the write wakes nothing on the strip's every draw.
export async function sayShown(io: StripIo, roomId: string | null): Promise<void> {
  const said = (await io.teamShown.read().catch(() => undefined)) as { roomId?: unknown } | null | undefined
  if ((said?.roomId ?? null) === roomId && said !== undefined) return
  io.teamShown.write(roomId === null ? null : { roomId })
}

// The facts the strip draws, its plan's steps with the helpers seen at work on each.
async function stripFacts(io: StripIo): Promise<Facts> {
  const seen = await factsOf(io)

  return { ...seen, steps: withCrew(seen.steps, seen.crew) }
}

// The session crab's time, cost and allowances for its card, in whole minutes like the rest of the scene.
const leadOf = (facts: Facts, spec: SceneSpec) => ({ busyMs: busyOf(facts.tally, spec.now ?? facts.now), cost: facts.cost, limits: facts.limits })

// The session's scene at `width` px from the strip's facts, the session crab's time and cost aside.
async function sceneSpecOf(io: StripIo, facts: Facts, width: number): Promise<SceneSpec> {
  const from = facts.steps.length === 0 ? undefined : walkFrom(layoutOf({ width, steps: facts.steps }).stand, facts.now)
  const sky = { ...skyOf(facts.now, await io.place().catch(() => undefined)), weather: await io.weather().catch(() => undefined) }
  // The strip is the session's own: its helpers stand on their rows of the conversation (row-crab.ts).
  const talk = facts.team === null ? {} : { talk: talkOf(facts.team, facts.now) }
  const home = homeKind(facts.all)

  return {
    width,
    crew: facts.crew.filter(a => a.isMain === true),
    ...(home === undefined ? {} : { home }),
    mood: facts.mood,
    steps: facts.steps,
    sky,
    ...(from === undefined ? {} : { from }),
    ...talk,
    helpers: helpersOf(facts.all, facts.now),
    ticked: tickedOf(facts.steps, facts.now),
    // The cards' times move in whole minutes, so the frame keeps its source between them (strip-scene.ts).
    now: Math.floor(facts.now / MINUTE_MS) * MINUTE_MS,
  }
}

/** The session's scene as facts alone, for a surface that draws them its own way (foot.ts, `/skin world on`). */
export async function sceneFacts(io: StripIo, width: number): Promise<SceneSpec> {
  const facts = await stripFacts(io)
  const spec = await sceneSpecOf(io, facts, width)

  return { ...spec, lead: leadOf(facts, spec) }
}

export async function stripOf(io: StripIo, ui: Ui, site: StripSite) {
  const facts = await stripFacts(io)
  if (!site.isDesktop) {
    await sayShown(io, null)
    const { Text } = ui

    return <Text key="savvy-strip" dimColor>{stripText(facts)}</Text>
  }
  const { Box, Svg } = ui
  // A width the surface did not say (0, NaN, Infinity) takes the default: an endless one never ends strip-land.ts's loops.
  const cols = Number.isFinite(site.cols) && site.cols > 0 ? site.cols : DEFAULT_COLS
  const width = Math.floor(cols * PX_PER_COL)
  const spec = await sceneSpecOf(io, facts, width)
  const scene = sceneSvg({ ...spec, lead: leadOf(facts, spec) })
  const presses = pressesOf(io, facts)
  // The spring between the facts and the right end takes one gap of its own.
  const row = fitRow(slotsOf(facts, presses, site.isCrewSaid === true), width - FACT_GAP)
  await sayShown(io, facts.team !== null && row.some(slot => slot.art !== undefined) ? facts.team.roomId : null)

  return (
    <Box key="savvy-strip" flexDirection="column">
      <Svg key="savvy-scene" source={scene.source} alt={scene.alt} width={width} height={SCENE_H} isInteractive />
      {planLine(ui, facts.steps, presses.open(PLAN_PANE))}
      {factsRow(ui, row)}
    </Box>
  )
}

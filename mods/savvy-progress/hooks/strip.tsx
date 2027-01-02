import type { AgentRun, CrabMood, OutsideClaim, OutsideRun } from '../types'
import { fmtCost, fmtTokens } from './format'
import { t } from './i18n'
import { runwayOf, SEVEN_DAY } from './runway'
import type { Runway } from './runway'
import { planWords } from './strip-row'
import { helpersOf, tickedOf, walkFrom, withCrew } from './strip-memory'
import { layoutOf } from './strip-scene'
import type { SceneSpec, Step } from './strip-scene'
import { talkOf, teamFrom } from './strip-team'
import type { Team } from './strip-team'
import { NO_TALLY, spanText } from './strip-svg'
import type { Tally } from './strip-svg'
import { skyNow } from './sky-now'
import type { Force, Wind } from './sun'
import type { Place } from './sun'
import type { Weather } from './weather'
import { isWorking } from './crew-state'
import { homeKind } from './home-dress'
import { joinLive } from './outside-join'
import type { Courier } from './outside-join'

// The session's facts: in words in the terminal's band above the prompt, and as the scene's plain data for the one
// on the desktop message box's edge (foot.ts). The desktop draws nothing above the prompt: the app frames anything
// there as a panel of its own, which the owner asked to go (2026-12-07).

// What the strip asks of the engine; band.tsx builds it, since `$` is followed only inside the file that got it.
export type StripIo = {
  usage: () => Promise<{ cost?: { usd: number }; rateLimits: { kind: string; percentUsed: number; resetsAt?: string }[] } | undefined>
  now: () => Promise<number>
  // Where the machine is, for the scene's sunrise and sunset; undefined where it cannot be told.
  place: () => Promise<Place | undefined>
  // The weather there as last heard; undefined until it is known, or where it is not asked for.
  weather: () => Promise<Weather | undefined>
  // How hard it blows there, heard with the weather.
  wind: () => Promise<Wind | undefined>
  /** How hard it falls and whether snow lies, as far as the weather told. */
  air?: () => Promise<{ force?: Force; isWhite?: boolean }>
  // plan-steps' task list and whether the modz hub runs; undefined where that mod is not loaded.
  plan: () => Promise<unknown>
  isHubOn: () => Promise<boolean>
  // The Usage mod's own forecast for the window it watches (its recent pace), so both say the same moment.
  pace: () => Promise<unknown>
  // Who else works on this project, as the transceiver mod tells it; undefined where that mod is not loaded.
  team: () => Promise<unknown>
  tally: () => Promise<Partial<Tally>>
  agents: () => Promise<readonly AgentRun[]>
  // The outside workers at work on this machine (outside-watch.ts), the project's folder, and the commands this chat
  // ran that started one: the scene joins them to this chat's couriers (outside-join.ts).
  outside: () => Promise<{ runs: readonly OutsideRun[]; root: string; claims: readonly OutsideClaim[]; hasLog?: boolean }>
  mood: () => Promise<CrabMood>
  // Whether a question or a permission ask of this chat's stands open.
  isAsking: () => Promise<boolean>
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

const FULL = 100
const MINUTE_MS = 60_000

// `cost` is null where the engine keeps no cost ledger or its answer failed: unknown, never a made-up $0.
type Facts = { cost: number | null; tally: Tally; all: readonly AgentRun[]; crew: AgentRun[]; mood: CrabMood; isAsking: boolean; steps: Step[]; limits: Runway[]; now: number; isHubOn: boolean; team: Team | null }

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

// The engine's own total, read at the boundary: only a real number is a cost.
const costOf = (usage: { cost?: { usd?: unknown } } | undefined): number | null => {
  const usd = usage?.cost?.usd

  return typeof usd === 'number' && Number.isFinite(usd) ? usd : null
}

async function factsOf(io: StripIo): Promise<Facts> {
  const usage = await io.usage().catch(() => undefined)
  const now = await io.now()
  const all = await io.agents()

  return {
    cost: costOf(usage),
    tally: { ...NO_TALLY, ...(await io.tally()) },
    all,
    crew: all.filter(isWorking),
    mood: await io.mood(),
    isAsking: await io.isAsking(),
    steps: stepsFrom(await io.plan().catch(() => undefined)),
    limits: withPace((usage?.rateLimits ?? []).flatMap(limit => runwayOf(limit, now) ?? []), await io.pace().catch(() => undefined)),
    now,
    isHubOn: await io.isHubOn().catch(() => false),
    team: teamFrom(await io.team().catch(() => undefined)),
  }
}

// Finished turns' time plus the turn under way, so the time moves while Claude works, not only after.
const busyOf = (tally: Tally, now: number): number => tally.busyMs + (tally.turnAt ? Math.max(0, now - tally.turnAt) : 0)

/** The strip in words, for a surface that draws no Svg. */
function stripText(facts: Facts): string {
  const plan = planWords(facts.steps)
  const week = facts.limits.find(run => run.kind === SEVEN_DAY)

  return [
    plan === null ? '' : `${t().stripPlan}: ${plan.at}`,
    // An unknown cost is left out, as the Agents page leaves out a cost it cannot price (pane-data.ts).
    facts.cost === null ? '' : `${t().stripCost} ${fmtCost(facts.cost)}`,
    `${t().stripTokens} ${fmtTokens(facts.tally.tokens)}`,
    `${t().stripTime} ${spanText(busyOf(facts.tally, facts.now))}`,
    week === undefined ? '' : `${t().stripWeek} ${t().stripUsed(Math.round(week.percent))}`,
  ]
    .filter(Boolean)
    .join(' · ')
}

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
  const sky = await skyNow(io, facts.now)
  // The strip is the session's own: its helpers stand on their rows of the conversation (row-crab.ts).
  const talk = facts.team === null ? {} : { talk: talkOf(facts.team, facts.now) }
  const home = homeKind(facts.all)
  const helpers = helpersOf(facts.all, facts.now)
  // A courier still in the scene stands for its own run: the run's words go on its card, not on a second figure.
  const couriers = helpers.flatMap(({ run }): Courier[] => (run.outside === undefined ? [] : [{ id: run.id, worker: run.outside.worker, ...(run.outside.conversationId === undefined ? {} : { conversationId: run.outside.conversationId }) }]))
  const live = await io.outside().catch(() => ({ runs: [], root: '', claims: [], hasLog: false }))

  return {
    width,
    crew: facts.crew.filter(a => a.isMain === true),
    ...(home === undefined ? {} : { home }),
    mood: facts.mood,
    isAsking: facts.isAsking,
    steps: facts.steps,
    sky,
    ...(from === undefined ? {} : { from }),
    ...talk,
    helpers,
    outside: { ...joinLive(live.runs, { claims: live.claims, couriers, root: live.root }), hasLog: live.hasLog === true },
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

/** The strip in words under the terminal's band. The desktop draws none: it frames anything above the message box. */
export async function stripOf(io: StripIo, ui: Ui) {
  const facts = await stripFacts(io)
  await sayShown(io, null)
  const { Text } = ui

  return <Text key="savvy-strip" dimColor>{stripText(facts)}</Text>
}

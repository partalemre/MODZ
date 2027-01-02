import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { AgentRun, AgentType } from '../types'
import { BUILTIN_TYPES, mergeTypes, parseAgentFile } from './agent-types'
import { crewNow, forgetCrew, isAnyBusy, isCrewBusy, noteCrew, whenBusy } from './crew-memory'
import { withStates } from './crew-state'
import { onBackdrop } from './backdrop'
import { onPlaceAndWeather } from './band-io'
import { onBand } from './band'
import { onDispatch } from './offer'
import { onEvents } from './events'
import { PHASES, TIERS } from './flow'
import { hubCardOf, isShowing } from './hub'
import { isLang, langOf, setLang, t } from './i18n'
import type { Lang } from './i18n'
import { readingOf, trackLimit } from './limit'
import { onPane } from './pane'
import { onPresence } from './presence'
import { pacer } from './rest'
import { reconcile } from './roster'
import { isSame } from './same'
import { HUB_PANE } from './state'
import { onTranscript } from './transcript'
import { setMainTranscript } from './about'
import { isCrewBehind, withoutGone, writeAgents } from './crew-view'
import { onFoot } from './foot-hook'
import { syncVillage } from './village-self'
import { homeOf } from './home-dir'
import { learnAddedFolders } from './kit/session-dirs'

// State refs live in each file that reads them: the scan follows literals, not imports.
const transcriptAtom = atom({ plugin: 'savvy-progress', key: 'transcript' } as const, '')
const minute = atom({ plugin: 'savvy-progress', key: 'minute' } as const, 0)
const limit = atom({ plugin: 'savvy-progress', key: 'limit' } as const, null)
const flow = atom({ plugin: 'savvy-progress', key: 'flow' } as const, null)
const job = atom({ plugin: 'savvy-progress', key: 'job' } as const, null)
const tasks = atom({ plugin: 'savvy-progress', key: 'tasks' } as const, [])
const types = atom({ plugin: 'savvy-progress', key: 'types' } as const, BUILTIN_TYPES)
const hub = atom({ plugin: 'savvy-progress', key: 'hub' } as const, { pane: HUB_PANE, detail: '', tone: 'idle', at: 0 })
const chats = atom({ plugin: 'savvy-progress', key: 'chats' } as const, [])

type On = Parameters<Register>[0]

const BUSY_TICK_MS = 1000
// With nothing running, the engine's roster is asked this often: an agent this mod missed still shows within seconds.
const IDLE_TICK_MS = 5000
const MINUTE_MS = 60_000
// The project's agents folder (from the working directory), and the same folder under $HOME.
const AGENTS_DIR = '.claude/agents'

const PROGRESS_SPEC = {
  name: 'progress',
  description:
    'Report /savvy-flow progress to the progress bar above the prompt and the agents panel. ' +
    'Call it after presenting the plan (title, total, tasks, phase "delegate"), each time a task is accepted (done), ' +
    'when switching phase or re-planning (tasks), and once at the end with finished: true. Fields left out keep their previous value. ' +
    'For the main session only: a call from a subagent is ignored (workers report with `step`).',
  inputSchema: {
    type: 'object',
    properties: {
      title: { type: 'string', description: 'Short name of the overall task, a few words.' },
      total: { type: 'integer', minimum: 0, description: 'Number of planned worker tasks.' },
      done: { type: 'integer', minimum: 0, description: 'Number of tasks accepted after review.' },
      phase: { type: 'string', enum: [...PHASES] },
      finished: { type: 'boolean', description: 'True once the flow is closed.' },
      tasks: {
        type: 'array',
        description:
          'The planned worker tasks in order, numbered from 1. Each title must equal the Agent tool `description` the task will be delegated with, so the panel can match runs to tasks.',
        items: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'A few words; reused verbatim as the Agent description.' },
            tier: { type: 'string', enum: [...TIERS] },
            after: { type: 'array', items: { type: 'integer' }, description: 'Numbers of the tasks this one waits for.' },
          },
          required: ['title', 'tier'],
        },
      },
    },
  },
} as const

const STEP_SPEC = {
  name: 'step',
  // Short: it is in every chat's tool list, and the worker's brief (STEP_BRIEF in events.ts) says when to call it.
  description: 'Savvy-flow workers only: report your own task steps to the agents panel, as your brief says.',
  inputSchema: {
    type: 'object',
    properties: {
      done: { type: 'integer', minimum: 0, description: 'Steps finished.' },
      total: { type: 'integer', minimum: 1, description: 'Steps planned.' },
      note: { type: 'string', description: 'The step under way, a few words.' },
    },
    required: ['done'],
  },
  // In every agent's tool list, not behind ToolSearch: workers do not go looking for it.
  isDeferred: false,
} as const

async function settingsLang($: EngineInterface): Promise<Lang | null> {
  try {
    const settings = (await $.settings.read()) as Record<string, unknown>
    return langOf(settings.language)
  } catch (error) {
    $.ui.log(`savvy-progress: settings unreadable, using the locale (${String(error)})`, { to: 'debug' })
    return null
  }
}

// The plugin's own option, then MODZ_LANG, then Claude Code's `language`, then the locale; English when none says.
// The interface language (kit/lang.ts). Spelled out: the engine admits an env read by a literal name only.
async function detectLang($: EngineInterface, option: unknown): Promise<Lang> {
  if (isLang(option)) return option
  const fromModz = langOf(await $.env.get('MODZ_LANG').catch(() => undefined))
  if (fromModz) return fromModz
  const fromSettings = await settingsLang($)
  if (fromSettings) return fromSettings
  const locale = (await $.env.get('LC_ALL')) || (await $.env.get('LC_MESSAGES')) || (await $.env.get('LANG'))
  return langOf(locale) ?? 'en'
}

// Where the 5h window and the session's dollars stood when the session started.
async function seedLimit($: EngineInterface): Promise<void> {
  try {
    const usage = await $.session.usage()
    const reading = readingOf(usage.rateLimits, usage.cost?.usd)
    const prev = await read($, limit)
    if (reading && !isSame(trackLimit(prev, reading), prev)) await update($, limit, p => trackLimit(p, reading))
  } catch (error) {
    $.ui.log(`savvy-progress: no usage yet, the 5h share waits for a measure (${String(error)})`, { to: 'debug' })
  }
}

async function scanDir($: EngineInterface, dir: string, source: string): Promise<AgentType[]> {
  const found: AgentType[] = []
  try {
    for (const entry of await $.fs.list(dir)) {
      if (!entry.name.endsWith('.md')) continue
      const type = parseAgentFile(await $.fs.read(`${dir}/${entry.name}`), source)
      if (type) found.push(type)
    }
  } catch (error) {
    $.ui.log(`savvy-progress: no agent files in ${dir} (${String(error)})`, { to: 'debug' })
  }
  return found
}

// The agent types "Yeni görev" can start from files: the project's, then the user's.
async function scanTypes($: EngineInterface): Promise<void> {
  const home = await homeOf($)
  const project = await scanDir($, AGENTS_DIR, 'project')
  const user = home ? await scanDir($, `${home}/${AGENTS_DIR}`, 'user') : []
  const found = [...project, ...user]
  const known = await read($, types)
  if (found.length && !isSame(mergeTypes(known, found), known)) await update($, types, current => mergeTypes(current, found))
}

// Folds the engine's own agent list into ours: an agent spawned before this mod loaded appears,
// one whose end event never came is closed. A failure only costs this beat, never the session.
// A timer's write runs none of this mod's own state hooks, so the hub card is brought in line here.
async function syncRoster($: EngineInterface): Promise<void> {
  try {
    const listed = await $.agent.list().catch(() => null)
    const roster = listed === null ? null : await withoutGone($, listed)
    const at = await $.clock.now()
    const prev = await crewNow($)
    // A failed read is no roster (nobody counted missing for it); the states still move on with the clock.
    const fold = (list: AgentRun[]): AgentRun[] => withStates(roster === null ? list : reconcile(list, roster, at), at)
    // A card write that failed earlier is retried here: the list itself may not move again for hours.
    if (fold(prev) === prev && !isCrewBehind()) return
    await writeAgents($, fold)
    await syncHub($)
  } catch (error) {
    $.ui.log(`savvy-progress: no agent list this beat (${String(error)})`, { to: 'debug' })
  }
}

// One look at the helpers: the roster folded in, each state brought up to the clock (a silent one crosses its
// threshold here, once), and the minute moved.
async function look($: EngineInterface): Promise<void> {
  await syncRoster($)
  // Only a working or silent loop's words say a time ("12 dk'dır ses yok"): a waiting one moves no minute.
  if (!isAnyBusy()) return
  // Only the minute is written: no draw reads a clock that moves each second (a redraw a second cost the strip).
  const at = await $.clock.now()
  const whole = Math.floor(at / MINUTE_MS) * MINUTE_MS
  if ((await read($, minute)) !== whole) await update($, minute, () => whole)
}

// A look a second while a helper works or is silent, started by the write that says so (a spawn seen here makes a run
// at once); otherwise (none, or only waiting ones) a look every few seconds, fewer once the chat is still (rest.ts).
function startBeat($: EngineInterface): void {
  let busy: { cancel: () => void } | null = null
  const tick = (): void => {
    if (!isCrewBusy()) {
      busy?.cancel()
      busy = null
    }
    void look($)
  }
  const hurry = (): void => {
    busy ??= $.clock.every(BUSY_TICK_MS, tick)
  }
  whenBusy(hurry)
  const isDue = pacer()
  $.clock.every(IDLE_TICK_MS, () => {
    if (busy === null && isDue()) tick()
  })
  // Helpers a reload found at work were written by the engine before it.
  if (isCrewBusy()) hurry()
}

// The MODZ hub's card for this mod (DESIGN.md §9): written when its words or tone moved, or always
// when `isForced` (once per session start, so the card stands from the hub's first look).
// presence.ts writes it too, after the other chats' beat.
async function syncHub($: EngineInterface, isForced = false): Promise<void> {
  const sources = { flow: await read($, flow), agents: await crewNow($), job: await read($, job), tasks: await read($, tasks) }
  const shown = hubCardOf({ ...sources, chats: await read($, chats) })
  await syncVillage($)
  if (!isForced && isShowing(await read($, hub), shown)) return
  const at = await $.clock.now()
  await update($, hub, () => ({ pane: HUB_PANE, ...shown, at }))
}

// The values the card is derived from; `now`, `panel`, `limit` and `hub` itself never move it.
// A card that failed to sync never holds up the write it follows.
function onHubSources(on: On): void {
  on('state.set', { plugin: 'savvy-progress', key: 'flow' }, async ($, e, next) => {
    const done = await next(e)
    await syncHub($)
    return done
  }).catch(($, e, next) => next(e))
  on('state.set', { plugin: 'savvy-progress', key: 'agents' }, async ($, e, next) => {
    const done = await next(e)
    // Heard inside the write itself, before its writer notes the list.
    noteCrew(e.value)
    await syncHub($)
    return done
  }).catch(($, e, next) => next(e))
  on('state.set', { plugin: 'savvy-progress', key: 'job' }, async ($, e, next) => {
    const done = await next(e)
    await syncHub($)
    return done
  }).catch(($, e, next) => next(e))
  on('state.set', { plugin: 'savvy-progress', key: 'tasks' }, async ($, e, next) => {
    const done = await next(e)
    await syncHub($)
    return done
  }).catch(($, e, next) => next(e))
}

export const register: Register = (on, options) => {
  // What the session counts as its own, for which file names the app opens in Claude (kit/file-side.ts).
  learnAddedFolders(on)
  // The transcript's path comes with the classic start, and again after /clear, a resume or a fork.
  // Kept in state as well, since a reload runs session.start again but not the classic start.
  on('classic.SessionStart', async ($, e, next) => {
    const path = typeof e.transcript_path === 'string' ? e.transcript_path : ''
    setMainTranscript(path)
    await update($, transcriptAtom, () => path)
    return next(e)
  }).catch(($, e, next) => next(e))
  on('session.start', async ($, e, next) => {
    forgetCrew()
    setLang(await detectLang($, options.language))
    setMainTranscript(await read($, transcriptAtom))
    const started = await next(e)
    await $.tool.register(PROGRESS_SPEC)
    await $.tool.register(STEP_SPEC)
    await $.command.register({
      name: 'agents-info',
      description: t().command,
    })
    startBeat($)
    // A reload (a new build of this mod) heals at once: the engine's agent list folded in, the rows' cards written.
    await syncRoster($)
    await writeAgents($, list => list)
    await seedLimit($)
    await scanTypes($)
    await syncHub($, true)
    return started
  })

  onEvents(on)
  onPane(on)
  onDispatch(on)
  onBand(on, { isCrabInBand: options.crabInBand === true })
  onBackdrop(on)
  onPlaceAndWeather(on)
  onFoot(on)
  onPresence(on)
  onHubSources(on)
  onTranscript(on)
}

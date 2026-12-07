// The world beneath the mod, shared by the test files.
import { mock } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { CommandRunInput, ConfigSetInput, ModelForkResult, On, PromptSubmitInput, RenderPropsOf, SessionStartInput, TurnCompleteInput, TurnUsage } from 'claude-code'


export const MIN = 60 * 1000
export const HOUR = 60 * MIN
export const START = 1_000_000

export const session: SessionStartInput = { surface: null, isInteractive: false, cwd: '/work' }

export const usage = (over: Partial<TurnUsage> = {}): TurnUsage => ({
  input_tokens: 2, output_tokens: 10, cache_read_input_tokens: 200000, cache_creation_input_tokens: 500, model: 'claude-fable-5-1', ...over,
})

// TurnCompleteInput is a union on `reason`; the tests only drive the answered arm.
type AnsweredTurn = Exclude<TurnCompleteInput, { reason: 'refusal' }>
let turns = 0
export const turn = (over: Partial<AnsweredTurn> = {}): TurnCompleteInput => ({
  answer: 'ok', durationMs: 1000, isAborted: false, turnId: 't' + ++turns, reason: 'answer', usage: usage(), ...over,
})

export const run = (command: 'keepwarm' | 'cache-tax', args: string): CommandRunInput => ({
  command, args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 },
})

/** One request of the main loop (or a subagent's) on `model`, run to its end. */
export async function step($: Engine, model: string, agentId?: string) {
  const stream = $.turn.step({ turnId: 'step', index: 0, model, messageCount: 1, agentId })
  let chunk = await stream.next()
  while (chunk.done !== true) chunk = await stream.next()
}

export const prompt = (text: string): PromptSubmitInput => ({ text, wait: false, origin: { kind: 'composer' } })
export const themeChange = (value: string): ConfigSetInput => ({ key: 'theme', value, previous: 'dark', provider: { plugin: 'engine', tier: 'core' }, origin: { kind: 'composer' } })

/** The account's limit readings and the session's cost, as `$.session.usage()` answers them; a test moves them by writing here. */
export type Limits = { rateLimits: Array<{ kind: string; percentUsed: number; resetsAt?: string }>; cost?: { usd: number } }

export type ForkAnswer =null | ModelForkResult | { read: number; write: number; out?: number; input?: number }

// The world beneath the mod: its store, the engine's answers, and a fork that
// replies from a script so each test decides what the cache looked like.
export function world(on: On, forkAnswers: ForkAnswer[], opts: { store?: Map<string, unknown>; commands?: string[]; live?: { tokens?: number }; sid?: string; model?: string; bandText?: string; theme?: { value: string }; noColor?: boolean; denyTheme?: boolean; writtenTheme?: string; lang?: 'en' | 'tr'; limits?: Limits } = {}) {
  if (opts.store) {
    const store = opts.store
    on('store.get', ($, e) => ({ value: store.get(e.key) }))
    on('store.set', ($, e) => { store.set(e.key, e.value); return { value: undefined } })
    on('store.delete', ($, e) => { store.delete(e.key); return { value: undefined } })
    on('store.keys', () => ({ value: [...store.keys()] }))
    // Without a store of its own a test runs the guard that holds; a fresh store warns (accuracy.test.ts).
  } else mock.store(on, { guard: 'refuse' })
  const reads = { theme: 0, env: 0 }
  // The tests read Turkish (MODZ_LANG=tr) unless one asks for English, which leaves the variable unset.
  const env: Record<string, string | undefined> = { NO_COLOR: opts.noColor ? '1' : undefined, MODZ_LANG: opts.lang === 'en' ? undefined : 'tr' }
  on('env.get', ($, e) => { if (e.name !== 'MODZ_LANG') reads.env++; return { value: env[e.name] } })
  on('config.list', () => {
    reads.theme++
    return { value: [{ key: 'theme', label: 'Theme', kind: 'choice', value: opts.theme?.value ?? 'dark', provider: { plugin: 'engine', tier: 'core' }, isLocked: false }] }
  })
  on('config.set', ($, e) => opts.denyTheme ? { deny: 'theme locked' } : { value: opts.writtenTheme ?? e.value })
  const forks: number[] = []
  const status: Array<string | undefined> = []
  const logs: string[] = []
  const entered: string[] = []
  const origins: unknown[] = []
  const fills: string[] = []
  const ran: string[] = []
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('session.id', () => ({ value: opts.sid ?? 'S1' }))
  // The model `/model` shows now, and what each request writes to the cache; a test changes them by writing here.
  const current = { model: opts.model ?? 'claude-fable-5-1', stepWrite: 500 }
  on('session.model', () => ({ value: current.model }))
  on('turn.step', async function* ($, e) {
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [], stopReason: 'end_turn', usage: usage({ model: e.model, cache_creation_input_tokens: current.stepWrite }) }
  })
  on('session.usage', () => ({ value: { startedAt: START, context: { window: 1000000, tokens: opts.live?.tokens }, rateLimits: opts.limits?.rateLimits ?? [], cost: opts.limits?.cost } }))
  on('command.register', ($, e) => ({ value: { command: e.name } }))
  on('command.list', () => ({ value: (opts.commands ?? []).map(name => ({ name, description: '', source: 'plugin' as const })) }))
  on('turn.complete', ($, e) => ({ text: e.answer }))
  on('prompt.submit', ($, e) => { entered.push(e.text); origins.push(e.origin); return { text: e.text } })
  on('prompt.fill', ($, e) => { fills.push(e.text); return { isFilled: true } })
  on('command.run', ($, e) => { ran.push(e.command); return { text: '' } })
  on('session.compact', ($, e) => ({ messages: e.messages }))
  on('classic.SessionStart', () => ({}))
  on('ui.log', ($, e) => { logs.push(e.text); return { value: undefined } })
  on('ui.status', ($, e) => { status.push(e.text); return { value: undefined } })
  on('ui.render', ($, e) => $.ui.resolve(e).Text({ children: [opts.bandText ?? ''] }))
  on('model.fork', () => {
    forks.push(forks.length)
    const a = forkAnswers.shift()
    // Older Claude Code releases returned null instead of a failure object.
    if (a === null || a === undefined) return { value: null as unknown as ModelForkResult }
    if ('isAnswered' in a) return { value: a }
    const value: ModelForkResult = { isAnswered: true, text: 'warm', usage: { input_tokens: a.input ?? 2, output_tokens: a.out ?? 1, cache_read_input_tokens: a.read, cache_creation_input_tokens: a.write } }
    return { value }
  })
  return { forks, status, logs, entered, origins, fills, ran, reads, current }
}

export const warm: ForkAnswer = { read: 200000, write: 0 }

export const bandProps: RenderPropsOf['AbovePrompt'] = {
  hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 120,
  scroll: { offset: 0, bodyRows: 10 }, view: {},
}


import { mock, test as engineTest } from 'claude-code/testing'
import { onFs } from '../../../tools/testing/on-fs'

// Each engine test boots a session; on a loaded machine (a full `modz check`) the 5 s default trips. Same budget as filetree.
const TEST_BUDGET = { timeoutMs: 20_000 }
export const test = ((name: string, a: any, b?: any) =>
  b ? engineTest(name, { ...TEST_BUDGET, ...a }, b) : engineTest(name, TEST_BUDGET, a)) as unknown as typeof engineTest

export const SURFACES = ['terminal', 'desktop'] as const
export const SECOND = 1000

export const BAND = {
  plugin: 'savvy-progress',
  component: 'AbovePrompt',
  requestId: 'band',
  viewport: { columns: 120, rows: 30 },
  props: { hasSurvey: false, isCollapsed: false, isWorking: true, maxRows: 6, bodyColumns: 110, scroll: { offset: 0, bodyRows: 6 }, view: {} },
} as const

export const PANE = {
  plugin: 'savvy-progress',
  component: 'Pane',
  requestId: 'savvy-agents',
  viewport: { columns: 140, rows: 40 },
  props: { title: 'Ajanlar', isFocused: true, bodyColumns: 52, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const

export const OTHERS = { type: 'engine', ref: 1 }

const USAGE = { input_tokens: 120_000, output_tokens: 4_000, cache_read_input_tokens: 5_000, cache_creation_input_tokens: 0 }

/** What the session around the mod saw: panes, toasts, sends, tool calls; and what it answers. */
export type World = {
  opened: string[]
  closed: string[]
  panes: { id: string }[]
  toasts: string[]
  sent: { to: string; text: string }[]
  calls: Record<string, unknown>[]
  spawns: Record<string, unknown>[]
  /** What `$.agent.list()` answers; a test may change it. */
  roster: Record<string, unknown>[]
  /** How the next model steps stop: a step mid-run calls tools; `end_turn` with none ends the turn. */
  stepStop?: string
  /** What the next model steps wrote: the main loop's words, a row of the conversation. */
  stepAnswer?: string
  /** Set: the model request fails with this message. */
  stepError?: string
  /** The plugin's store, shared as every session on the machine shares it; a test may write the others' keys. */
  store: Map<string, unknown>
  /** Each key read from the store, in order. */
  storeReads: string[]
  /** How often the engine's agent list was asked for. */
  rosterAsks: number
  /** Set: the next model requests get their reply once this settles. */
  stepWait?: Promise<void>
}

/**
 * `deny` refuses a spawn of the named agent types; `files` are folders of agent files by path,
 * each `{ name: text }`; `undelivered` refuses every send with that reason; `refuse` names tools
 * whose calls a permission hook refuses. The tests read Turkish (MODZ_LANG=tr); `lang: 'en'` leaves it unset.
 */
export type SetupOptions = {
  deny?: Record<string, string>
  files?: Record<string, Record<string, string>>
  undelivered?: string
  refuse?: string[]
  lang?: 'en' | 'tr'
  /** Where the clock starts, in ms (0 when not given). */
  now?: number
  /** What the store holds when the session starts: other sessions' heartbeats, the crab's count. */
  store?: Record<string, unknown>
  /** The session's id (`S1` when not given). */
  sid?: string
  /** `tool.check` answers `ask` for these tools: a permission dialog would open. */
  ask?: string[]
  /** What `session.usage` answers: cost and the usage allowances, in place of the 5-hour window at 20%. `cost:
   * undefined` stands for an engine that keeps no cost ledger. */
  usage?: { cost: { usd: number } | undefined; rateLimits: { kind: string; percentUsed: number; resetsAt?: string }[] }
  /** What a call gives back, where it is more than "ok": a courier's Bash output, read for its worker's state. */
  output?: (call: Record<string, unknown>) => unknown
  /** More of the environment than the language: `HOME`, where a courier's worker keeps its config. */
  env?: Record<string, string>
  /** The test answers the file system itself (folders listed with their times): no stand-in folders are set up. */
  isOwnFs?: boolean
}

// Folders are found by the end of their path, so a relative `.claude/agents` matches wherever the test runs.
function storeHooks(on: any, { store, storeReads }: World) {
  on('store.get', (_: any, e: any) => (storeReads.push(e.key), { value: store.get(e.key) }))
  on('store.set', (_: any, e: any) => (store.set(e.key, e.value), { value: undefined }))
  on('store.delete', (_: any, e: any) => (store.delete(e.key), { value: undefined }))
  on('store.keys', () => ({ value: [...store.keys()] }))
}

function fsHooks(on: any, files: Record<string, Record<string, string>>) {
  const entry = (name: string) => ({ name, kind: 'file', size: 1, mtimeMs: 1, isLink: false })
  const folder = (path: string) => Object.entries(files).find(([dir]) => path.endsWith(dir))?.[1]
  onFs(on, 'fs.list', (_: any, e: any) => ({ value: Object.keys(folder(e.path) ?? {}).map(entry) }))
  onFs(on, 'fs.read', (_: any, e: any) => {
    const cut = e.path.lastIndexOf('/')
    return { value: folder(e.path.slice(0, cut))?.[e.path.slice(cut + 1)] ?? '' }
  })
}

export async function setup($: any, on: any, opts: SetupOptions = {}) {
  const store = new Map<string, unknown>(Object.entries(opts.store ?? {}))
  const world: World = { opened: [], closed: [], panes: [], toasts: [], sent: [], calls: [], spawns: [], roster: [], store, storeReads: [], rosterAsks: 0 }
  const clock = mock.clock(on, opts.now === undefined ? undefined : { now: opts.now })
  let spawned = 0
  let created = 0
  mock.env(on, { ...(opts.lang === 'en' ? {} : { MODZ_LANG: 'tr' }), ...opts.env })
  on('settings.read', () => ({ value: {} }))
  on('command.register', () => ({ value: undefined }))
  on('tool.register', () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/w' }))
  on('ui.log', () => ({ value: undefined }))
  on('ui.panes', () => ({ value: world.panes }))
  on('ui.open', (_: any, e: any) => (world.opened.push(e.id), world.panes.push({ id: e.id }), { value: { isPlaced: true } }))
  on('ui.close', (_: any, e: any) => (world.closed.push(e.id), (world.panes = []), { value: undefined }))
  on('ui.render', () => OTHERS)
  on('agent.spawn', (_: any, e: any) => {
    world.spawns.push(e)
    const reason = opts.deny?.[e.subagentType ?? e.subagent_type]
    return reason ? { deny: reason } : { model: 'claude-opus-5-5', agentId: `a${++spawned}` }
  })
  on('tool.call', (_: any, e: any) => {
    world.calls.push(e)
    if (opts.refuse?.includes(e.tool)) return { deny: 'not allowed here' }
    return e.tool === 'TaskCreate' ? { result: { task: { id: `t${++created}`, subject: e.subject } } } : { result: opts.output?.(e) ?? 'ok' }
  })
  on('ui.toast', (_: any, e: any) => (world.toasts.push(e.text), { value: undefined }))
  on('session.send', (_: any, e: any) => {
    world.sent.push({ to: e.to, text: e.text })
    return opts.undelivered ? { isDelivered: false, reason: opts.undelivered } : { isDelivered: true }
  })
  on('agent.list', () => ((world.rosterAsks += 1), { value: world.roster }))
  on('agent.offer', () => ({ isOffered: true }))
  if (opts.isOwnFs !== true) fsHooks(on, opts.files ?? {})
  storeHooks(on, world)
  on('session.id', () => ({ value: opts.sid ?? 'S1' }))
  on('session.repo', () => ({ value: null }))
  on('turn.start', (_: any, e: any) => ({ turnId: e.turnId }))
  on('session.end', (_: any, e: any) => ({ sessionId: e.sessionId }))
  if (opts.ask) on('tool.check', (_: any, e: any) => ({ decision: opts.ask?.includes(e.tool) ? 'ask' : 'allow' }))
  on('turn.step', async function* (_: any, e: any) {
    await world.stepWait
    if (world.stepError !== undefined) throw new Error(world.stepError)
    return { turnId: e.turnId, index: e.index, answer: world.stepAnswer ?? '', toolUses: [], stopReason: world.stepStop ?? 'tool_use', usage: { ...USAGE, model: e.model } }
  })
  on('turn.complete', (_: any, e: any) => ({ text: e.answer }))
  on('prompt.submit', (_: any, e: any) => ({ text: e.text }))
  on('session.usage', () => ({ value: { startedAt: 0, context: {}, rateLimits: [{ kind: 'five_hour', percentUsed: 20, resetsAt: 'r1' }], cost: { usd: 0 }, ...opts.usage } }))
  on('session.measure', (_: any, e: any) => ({ changed: e.changed }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })
  return { clock, world }
}

export const spawn = ($: any, description: string, subagentType = 'general-purpose') =>
  $.agent.spawn({ prompt: 'do it', description, subagentType })

export async function modelStep($: any, agentId: string, effort?: string) {
  const stream = $.turn.step({ turnId: `turn-${agentId}`, index: 0, model: 'claude-opus-5-5', effort, messageCount: 1, agentId })
  let step = await stream.next()
  while (step.done !== true) step = await stream.next()
}

export const finish = ($: any, agentId: string, reason = 'answer') =>
  $.turn.complete({ answer: 'ok', durationMs: 1, isAborted: reason === 'aborted', turnId: `turn-${agentId}`, agentId, reason })

/** The 5h window at `percentUsed` after the session spent `usd`. */
export const measure = ($: any, percentUsed: number, usd: number, resetsAt = 'r1') =>
  $.session.measure({ context: {}, rateLimits: [{ kind: 'five_hour', percentUsed, resetsAt }], cost: { usd }, changed: ['rateLimits', 'cost'] })

export const tool = ($: any, input: Record<string, unknown>) => $.tool.call(input)

/** The main loop's turn: it starts on the person's text, and ends the way `reason` says. */
export const mainStart = ($: any, text: string, turnId = 'main-1') => $.turn.start({ text, turnId })

export const mainEnd = ($: any, reason = 'answer', turnId = 'main-1') =>
  $.turn.complete({ answer: 'ok', durationMs: 1, isAborted: reason === 'aborted', turnId, reason })

export const prompt = ($: any, text: string, kind = 'composer') => $.prompt.submit({ text, wait: false, origin: { kind } })

// Every word on the page in drawing order: a Text whole (its nested parts joined once), a Button's label, a
// Markdown's text. Both surfaces draw their words as these, so both are read the same way.
const said = (node: any): string => (typeof node === 'string' ? node : (node?.children ?? []).map(said).join(''))
const lines = (node: any): string[] => {
  if (!node || typeof node !== 'object') return []
  if (node.type === 'Text') return [said(node)]
  if (node.type === 'Button') return [node.props?.label ?? '']
  if (node.type === 'Markdown') return [node.props?.text ?? '']
  return (node.children ?? []).flatMap(lines)
}
export const pageText = async (ui: any): Promise<string> => lines(await ui.drawn()).join('\n')

/** The drawn node with this key, its props and children as drawn. */
export const drawnByKey = (node: any, key: string): any => {
  if (!node || typeof node !== 'object') return undefined
  if (node.props?.key === key) return node
  for (const child of node.children ?? []) {
    const found = drawnByKey(child, key)
    if (found) return found
  }
  return undefined
}

/** A toggle's state: its label never changes, the quiet text beside it does ("▸", "▾", "▸ 11"). */
export const toggleState = async (ui: any, key: string): Promise<string> => said(drawnByKey(await ui.drawn(), `${key}-row`)?.children?.[1])

export const svgOf = async (ui: any): Promise<string> => (await ui.findAll({ type: 'Svg' })).map((s: any) => `${s.props.source}\n${s.props.alt}`).join('\n')

/** Three agents at work: the case the band once showed as "0/3 · 0%". */
export async function threeRunning($: any) {
  for (const name of ['Research competitors', 'Design the graphics', 'Build the landing page']) await spawn($, name)
  await modelStep($, 'a1', 'xhigh')
  await modelStep($, 'a2', 'medium')
  await modelStep($, 'a3', 'low')
  await tool($, { tool: 'Edit', file_path: '/w/site/src/hero.tsx', old_string: 'a', new_string: 'b', agentId: 'a3' })
  await tool($, { tool: 'Grep', pattern: 'launch', agentId: 'a1' })
}

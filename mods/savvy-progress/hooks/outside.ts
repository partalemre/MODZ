import type { AgentRun, Outside, OutsideWorker } from '../types'
import type { Strings } from './strings'

// A courier is a Claude helper that hands its task to a worker outside Claude and waits for it. Its Agent description
// starts with the worker's prefix ("Sol: …", "Neon: …"); everything else is read from the courier's own Bash calls and
// their output. Commands are known by their shape, never by where the person keeps their scripts.

/** Antigravity's updateTime frozen this long while it says RUNNING: a permission prompt, or one long command. */
export const QUIET_MS = 45_000

type Seen = { command: string; output?: string; at: number }

type Kind = {
  worker: OutsideWorker
  /** The description's prefix that marks a courier for this worker. */
  prefix: string
  /** The app the person looks at when the worker needs them. */
  app: string
  isCommand: (command: string) => boolean
  read: (o: Outside, seen: Seen) => Outside
}

// `codex exec`, and `agy` (a script of any path) asked to start a conversation or read one.
const CODEX = /(?:^|[\s;&|(])(?:\S*\/)?codex\s+exec\b/
const AGY = /(?:^|[\s;&|(])(?:\S*\/)?agy\s+(?:is|new-conversation|api)\b/
const AGY_TASK = /(?:^|[\s;&|(])(?:\S*\/)?agy\s+(?:is|new-conversation)\b/
const TOKENS = /tokens used\s*:?\s*(\d[\d.,]*)/i
// shortcut: no Codex failure has been seen yet, so these words are a guess; a real failure's text should replace them.
const CODEX_FAILED = /^\s*ERROR\b|\berror:|usage limit|rate.?limit/im
// The courier writes the id plain in a reply and escaped inside a quoted JSON argument.
const CONVERSATION = /conversationId\\?"\s*:\s*\\?"([0-9a-f][0-9a-f-]{7,})/g
const RUN_STATE = /"runState"\s*:\s*"RUN_STATE_([A-Z_]+)"/g
const UPDATE_TIME = /"updateTime"\s*:\s*"([^"]+)"/g
const REPORT = /(?:^|[\s"'`(:=])(\/[^\s"'`)]+?\.md)(?=$|[\s"'`),;:]|\.(?:\s|$))/

/** The outside workers, one row each: another one is one more row. */
export const OUTSIDE: Kind[] = [
  { worker: 'chatgpt', prefix: 'Sol', app: 'Codex', isCommand: c => CODEX.test(c), read: readCodex },
  { worker: 'gemini', prefix: 'Neon', app: 'Antigravity', isCommand: c => AGY.test(c), read: readAgy },
]

const kindOf = (worker: OutsideWorker): Kind | undefined => OUTSIDE.find(k => k.worker === worker)

// A flag's value: `-o path`, `--model=pro`, quoted or not. The first one wins: flags come before the task text.
function argOf(command: string, flags: string): string | undefined {
  const m = new RegExp(`(?:^|\\s)(?:${flags})(?:=|\\s+)(?:"([^"]*)"|'([^']*)'|([^\\s;&|]+))`).exec(command)

  return m ? (m[1] ?? m[2] ?? m[3]) : undefined
}

const cdOf = (command: string): string | undefined => /(?:^|[;&]\s*)cd\s+(?:"([^"]*)"|'([^']*)'|(\S+))\s*&&/.exec(command)?.slice(1).find(Boolean)

const resolve = (path: string, dir: string | undefined): string =>
  path.startsWith('/') || !dir ? path : `${dir.replace(/\/+$/, '')}/${path.replace(/^\.\//, '')}`

const lastOf = (text: string, pattern: RegExp): string | undefined => [...text.matchAll(pattern)].at(-1)?.[1]

/** Codex's "tokens used" figure, written with the locale's thousands mark ("39.275"). */
export const tokensUsed = (output: string): number | undefined => {
  const figure = TOKENS.exec(output)?.[1]

  return figure ? Number(figure.replace(/\D/g, '')) : undefined
}

// `codex exec` runs while its Bash call is open; its output closes with "tokens used" once it finished.
function readCodex(o: Outside, { command, output, at }: Seen): Outside {
  const report = argOf(command, '-o|--output-last-message')
  const seen: Outside = {
    ...o,
    reportPath: report ? resolve(report, argOf(command, '-C|--cd') ?? cdOf(command)) : o.reportPath,
    model: argOf(command, '-m|--model') ?? o.model,
    updatedAt: at,
  }
  if (output === undefined) return { ...seen, state: 'running' }
  const tokens = tokensUsed(output)
  if (tokens !== undefined) return { ...seen, tokens, state: 'done' }

  return CODEX_FAILED.test(output) ? { ...seen, state: 'failed' } : seen
}

// What one GetConversation read says. "Across two polls": the same updateTime read again, long enough after it.
function polled(o: Outside, output: string, at: number): Outside {
  const runState = lastOf(output, RUN_STATE)
  const stamp = lastOf(output, UPDATE_TIME)
  const updated = stamp === undefined ? undefined : Date.parse(stamp)
  const updatedAt = updated !== undefined && Number.isFinite(updated) ? updated : o.updatedAt
  if (runState === 'IDLE') return { ...o, state: 'done', updatedAt }
  // shortcut: only RUNNING and IDLE have been seen; any state naming an error is read as a failure.
  if (runState && /ERROR|FAIL|CANCEL/.test(runState)) return { ...o, state: 'failed', updatedAt }
  if (runState !== 'RUNNING') return { ...o, updatedAt }
  const isFrozen = updated !== undefined && updated === o.updatedAt && at - updated >= QUIET_MS

  return { ...o, state: isFrozen ? 'maybe-waiting' : 'running', updatedAt }
}

// `agy is|new-conversation "<task>"` names the report's path in the task and answers with the conversation id;
// `agy api GetConversation` answers with runState and updateTime.
function readAgy(o: Outside, { command, output, at }: Seen): Outside {
  const isTask = AGY_TASK.test(command)
  const conversationId = lastOf(`${command}\n${output ?? ''}`, CONVERSATION) ?? o.conversationId
  const seen: Outside = {
    ...o,
    conversationId,
    reportPath: (isTask ? REPORT.exec(command)?.[1] : undefined) ?? o.reportPath,
    model: (isTask ? argOf(command, '--model') : undefined) ?? o.model,
  }
  if (output === undefined) return seen
  // A conversation with an id has started, whichever call brought the id.
  const isStarted = conversationId !== undefined && seen.state === 'starting'

  return polled(isStarted ? { ...seen, state: 'running', updatedAt: at } : seen, output, at)
}

/** A courier, by its description's prefix: its worker and its task without the prefix. */
export function outsideOf(description: string): Outside | undefined {
  for (const kind of OUTSIDE) {
    const m = new RegExp(`^\\s*${kind.prefix}\\s*:\\s*`, 'i').exec(description)
    if (m) return { worker: kind.worker, task: description.slice(m[0].length).trim() || description, state: 'starting' }
  }
  return undefined
}

// A Bash result is `{ stdout, stderr }`; a failed one may come as the error's text.
function textOf(result: unknown): string {
  if (typeof result === 'string') return result
  const r = (result ?? {}) as { stdout?: unknown; stderr?: unknown }

  return [r.stdout, r.stderr].filter(s => typeof s === 'string').join('\n')
}

type CallFacts = { call: Record<string, unknown>; at: number; result?: unknown; isClosed?: boolean }

/** A courier's Bash call, as it opens (no result yet) and as it closes: what it says about the worker. */
export function outsideCall(a: AgentRun, { call, at, result, isClosed }: CallFacts): AgentRun {
  const kind = a.outside && kindOf(a.outside.worker)
  const command = typeof call.command === 'string' ? call.command : ''
  if (!a.outside || !kind || call.tool !== 'Bash' || !kind.isCommand(command)) return a

  return { ...a, outside: kind.read(a.outside, { command, output: isClosed ? textOf(result) : undefined, at }) }
}

/**
 * The courier ended. Codex runs inside the courier's call, so it ended too. Antigravity goes on by itself: a
 * conversation last seen at work stays so (the words say the courier left), never called done unseen.
 */
export function outsideEnded(o: Outside, isAnswered: boolean): Outside {
  if (o.state === 'done' || o.state === 'failed') return o
  if (o.state === 'starting') return { ...o, state: 'failed' }
  if (o.worker === 'gemini') return o

  return { ...o, state: isAnswered ? 'done' : 'failed' }
}

/** `tone`: how the state reads at a glance (`wait`: the person may be needed, `left`: last seen at work, unwatched). */
export type OutsideView = { badge: string; app: string; state: string; tone: 'work' | 'wait' | 'left' | 'done' | 'failed'; report: string | undefined; tokens: number | undefined; model: string | undefined }

const TONE: Record<Exclude<Outside['state'], 'maybe-waiting'>, OutsideView['tone']> = { starting: 'work', running: 'work', done: 'done', failed: 'failed' }

/** What a card says about a courier's worker: its badge, its state in plain words, and its report's path. */
export function outsideWords(run: AgentRun, t: Strings): OutsideView | undefined {
  const o = run.outside
  const kind = o && kindOf(o.worker)
  if (!o || !kind) return undefined
  const words = t.outside
  const view = { badge: words.badges[o.worker], app: kind.app, report: o.reportPath, tokens: o.tokens, model: o.model }
  const isAtWork = o.state === 'running' || o.state === 'maybe-waiting'
  if (run.status !== 'running' && isAtWork) return { ...view, state: words.left(kind.app), tone: 'left' }
  if (o.state === 'maybe-waiting') return { ...view, state: words.maybeWaiting(kind.app), tone: 'wait' }

  return { ...view, state: words.states[o.state], tone: TONE[o.state] }
}

import type { AgentRun, Outside, OutsideWorker } from '../types'
import { baseName, isRootedPath } from './kit/os-path'
import type { Strings } from './strings'

// A courier is a Claude helper that hands its task to a worker outside Claude and waits for it. Its Agent description
// starting with the worker's prefix ("Sol: …", "Neon: …", "Dimi: …") only makes it a candidate; the first recognised command in
// its own Bash calls (`codex exec`, a path ending `/agy`) confirms it, and a run that ends without one is an ordinary
// helper again. Everything else is read from those calls and their output. Commands are known by their shape, never
// by where the person keeps their scripts.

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
  /** Known only on a machine that asked for it. */
  isOptIn?: true
  read: (o: Outside, seen: Seen) => Outside
}

// `codex exec`, and `agy` (a script of any path) asked to start a conversation or read one.
const CODEX = /(?:^|[\s;&|(])(?:\S*\/)?codex\s+exec\b/
const AGY = /(?:^|[\s;&|(])(?:\S*\/)?agy\s+(?:is|new-conversation|api)\b/
const AGY_TASK = /(?:^|[\s;&|(])(?:\S*\/)?agy\s+(?:is|new-conversation)\b/
// Dimi's runner, asked for a job (`isci`) or for a headless Claude Code (`claude … -p`); its path may be quoted.
const DIMI = /dimi-run\.mjs["']?\s+(?:isci\b|claude\b[^\n;&|]*?\s(?:-p|--print)\b)/
// Its one JSON answer names the record it kept; without one no worker ran at all.
const DIMI_RECORD = /"dimi_kayit"\s*:\s*\{[^}]*?"id"\s*:\s*"([\w-]+)"/
const DIMI_FAILED = /"is_error"\s*:\s*true/
const TOKENS = /tokens used\s*:?\s*(\d[\d.,]*)/i
// shortcut: no Codex failure has been seen yet, so these words are a guess; a real failure's text should replace them.
const CODEX_FAILED = /^\s*ERROR\b|\berror:|usage limit|rate.?limit/im
// The courier writes the id plain in a reply and escaped inside a quoted JSON argument.
const CONVERSATION = /conversationId\\?"\s*:\s*\\?"([0-9a-f][0-9a-f-]{7,})/g
const RUN_STATE = /"runState"\s*:\s*"RUN_STATE_([A-Z_]+)"/g
const UPDATE_TIME = /"updateTime"\s*:\s*"([^"]+)"/g
// The report is the path the task names after its report instruction ("Raporu … şu dosyaya kaydet: /p/r.md",
// "report to /p/r.md"); a path named before it (the brief to read) is not the report, and no instruction, no link.
const REPORT = /(?<![\w./-])(?:rapor|report)[^\s/]*[^/\n]{0,80}?(\/[^\s"'`)]+?\.md)(?=$|[\s"'`),;:]|\.(?:[\s"'`]|$))/i

/** The outside workers, one row each: another one is one more row. */
export const OUTSIDE: Kind[] = [
  { worker: 'chatgpt', prefix: 'Sol', app: 'Codex', isCommand: c => CODEX.test(c), read: readCodex },
  { worker: 'gemini', prefix: 'Neon', app: 'Antigravity', isCommand: c => AGY.test(c), read: readAgy },
  { worker: 'dimi', prefix: 'Dimi', app: 'Dimi', isOptIn: true, isCommand: c => DIMI.test(c), read: readDimi },
]

// Set from MODZ_DIMI_DIR (outside-watch.ts): elsewhere a "Dimi: …" helper is an ordinary one.
let isDimiOn = false
export const setDimiOn = (isOn: boolean): void => void (isDimiOn = isOn)
const known = (): Kind[] => OUTSIDE.filter(kind => kind.isOptIn !== true || isDimiOn)

const kindOf = (worker: OutsideWorker): Kind | undefined => OUTSIDE.find(k => k.worker === worker)

// A flag's value: `-o path`, `--model=pro`, quoted or not. The first one wins: flags come before the task text.
function argOf(command: string, flags: string): string | undefined {
  const m = new RegExp(`(?:^|\\s)(?:${flags})(?:=|\\s+)(?:"([^"]*)"|'([^']*)'|([^\\s;&|]+))`).exec(command)

  return m ? (m[1] ?? m[2] ?? m[3]) : undefined
}

const cdOf = (command: string): string | undefined => /(?:^|[;&]\s*)cd\s+(?:"([^"]*)"|'([^']*)'|(\S+))\s*&&/.exec(command)?.slice(1).find(Boolean)

const resolve = (path: string, dir: string | undefined): string =>
  isRootedPath(path) || !dir ? path : `${dir.replace(/\/+$/, '')}/${path.replace(/^\.\//, '')}`

const lastOf = (text: string, pattern: RegExp): string | undefined => [...text.matchAll(pattern)].at(-1)?.[1]

// Codex's own flags only: a `-p` of a command before it (`mkdir -p kanit && codex exec …`) is not its profile.
const codexPart = (command: string): string => command.slice(CODEX.exec(command)?.index ?? 0)

// `-c key=value`, the value quoted once or twice (`-c model_reasoning_effort='"medium"'`).
const configFlag = (command: string, key: string): string | undefined =>
  new RegExp(`(?:^|\\s)(?:-c|--config)\\s+["']?${key}=["']*([\\w.:-]+)`).exec(command)?.[1]

// The facts a command leaves out are read from its files once (outside-spec.ts): none are needed when it named both.
// shortcut: a `-m`/`-p`/`-c model=` written inside the quoted task is taken as Codex's own when the real flag is
// absent; a shell-word parser would tell them apart if a task ever says one.
function codexFlags(o: Outside, command: string): Outside {
  const own = codexPart(command)
  const model = argOf(own, '-m|--model') ?? configFlag(own, 'model') ?? o.model
  const effort = configFlag(own, 'model_reasoning_effort') ?? o.effort
  const isNamed = model !== undefined && effort !== undefined
  const configFrom = o.isConfigRead || isNamed ? o.configFrom : { profile: argOf(own, '-p|--profile') }

  return { ...o, model, effort, configFrom }
}

// `agy is "<title>" "<task>"`: the title is its first word; the wrapper script it ran pins the model.
const AGY_IS = /(?:^|[\s;&|(])((?:\S*\/)?agy)\s+is\s+(?:"([^"]*)"|'([^']*)'|(\S+))/

/** Codex's "tokens used" figure, written with the locale's thousands mark ("39.275"). */
export const tokensUsed = (output: string): number | undefined => {
  const figure = TOKENS.exec(output)?.[1]

  return figure ? Number(figure.replace(/\D/g, '')) : undefined
}

// `codex exec` runs while its Bash call is open; its output closes with "tokens used" once it finished.
function readCodex(o: Outside, { command, output, at }: Seen): Outside {
  const report = argOf(command, '-o|--output-last-message')
  const seen: Outside = {
    ...codexFlags(o, command),
    reportPath: report ? resolve(report, argOf(command, '-C|--cd') ?? cdOf(command)) : o.reportPath,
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
  const asked = AGY_IS.exec(command)
  const model = (isTask ? argOf(command, '--model') : undefined) ?? o.model
  // Only a script named by its path can be read: a bare `agy` could be anywhere.
  const script = asked?.[1]?.includes('/') && model === undefined && !o.isConfigRead ? { script: asked[1] } : o.configFrom
  const seen: Outside = {
    ...o,
    conversationId,
    reportPath: (isTask ? REPORT.exec(command)?.[1] : undefined) ?? o.reportPath,
    model,
    // The first title stays: the one read with its wrapper's tail is not undone when the same call closes.
    title: o.title ?? (isTask ? (argOf(command, '--title') ?? asked?.slice(2).find(w => w !== undefined)) : undefined),
    configFrom: script,
  }
  if (output === undefined) return seen
  // A conversation with an id has started, whichever call brought the id.
  const isStarted = conversationId !== undefined && seen.state === 'starting'

  return polled(isStarted ? { ...seen, state: 'running', updatedAt: at } : seen, output, at)
}

// The runner works while its Bash call is open and answers with one JSON once the job is over.
function readDimi(o: Outside, { output, at }: Seen): Outside {
  if (output === undefined) return { ...o, state: 'running', updatedAt: at }
  const conversationId = DIMI_RECORD.exec(output)?.[1]
  if (conversationId === undefined) return { ...o, state: 'failed', updatedAt: at }

  return { ...o, conversationId, state: DIMI_FAILED.test(output) ? 'failed' : 'done', updatedAt: at }
}

/** The id a worker's output names: Antigravity's conversation, Dimi's record. */
const namedIn = (worker: OutsideWorker, output: string): string | undefined =>
  worker === 'gemini' ? lastOf(output, CONVERSATION) : worker === 'dimi' ? DIMI_RECORD.exec(output)?.[1] : undefined

/** A command that starts an outside worker, by whoever runs it (the main loop too): its worker, and the Antigravity
 *  conversation or Dimi record it named, once its output is known. Undefined for any other command. */
export function launchOf(command: string, output?: unknown): { worker: OutsideWorker; conversationId?: string } | undefined {
  const kind = known().find(one => one.isCommand(command))
  if (kind === undefined) return undefined
  const conversationId = output === undefined ? undefined : namedIn(kind.worker, textOf(output))

  return { worker: kind.worker, ...(conversationId === undefined ? {} : { conversationId }) }
}

/** A courier, by its description's prefix: its worker and its task without the prefix. */
export function outsideOf(description: string): Outside | undefined {
  for (const kind of known()) {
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

// The shells a command may go through: Windows has PowerShell beside Bash.
const SHELLS: unknown[] = ['Bash', 'PowerShell']
export const isShell = (tool: unknown): boolean => SHELLS.includes(tool)
// A command sent to the background answers at once, with nothing of its own: its worker is still at work.
const isInBackground = (result: unknown): boolean => typeof (result as { backgroundTaskId?: unknown } | null | undefined)?.backgroundTaskId === 'string'

type CallFacts = { call: Record<string, unknown>; at: number; result?: unknown; isClosed?: boolean }

/** A courier's Bash call, as it opens (no result yet) and as it closes: what it says about the worker. */
export function outsideCall(a: AgentRun, { call, at, result, isClosed }: CallFacts): AgentRun {
  const kind = a.outside && kindOf(a.outside.worker)
  const command = typeof call.command === 'string' ? call.command : ''
  if (!a.outside || !kind || !isShell(call.tool) || !kind.isCommand(command)) return a

  return { ...a, outside: kind.read({ ...a.outside, isSeen: true }, { command, output: isClosed && !isInBackground(result) ? textOf(result) : undefined, at }) }
}

/**
 * The courier ended. One that never ran a recognised command was no courier: it loses `outside` (undefined). Codex
 * and Dimi run inside the courier's call, so they ended too: done unless a failure was seen or the courier failed. Antigravity
 * goes on by itself: a conversation last seen at work stays so (the words say the courier left), never called done
 * unseen; one whose command ran but never started a conversation failed to start.
 */
export function outsideEnded(o: Outside, isAnswered: boolean): Outside | undefined {
  if (o.isSeen !== true) return undefined
  if (o.state === 'done' || o.state === 'failed') return o
  if (o.state === 'starting') return { ...o, state: 'failed' }
  if (o.worker === 'gemini') return o

  return { ...o, state: isAnswered ? 'done' : 'failed' }
}

// "gpt-6.1-sol" → "GPT-6.1 Sol", "gemini-4-neon" → "Gemini 4 Neon"; an id of another shape is shown as it is.
const FAMILY: Record<string, string> = { gpt: 'GPT-', gemini: 'Gemini ' }
const WORKER_MODEL = /^(gpt|gemini)-(\d+(?:\.\d+)?)((?:-[a-z]+)*)$/i

export function workerModelName(id: string): string {
  const [, family = '', version = '', rest = ''] = WORKER_MODEL.exec(id) ?? []
  if (!family) return id
  const names = rest.split('-').filter(Boolean).map(w => `${w.charAt(0).toUpperCase()}${w.slice(1)}`)
  return [`${FAMILY[family.toLowerCase()]}${version}`, ...names].join(' ')
}

// "GPT-6.1 Sol · orta düşünme": a thinking level it has no word for is left out, never shown raw.
const specOf = (o: Outside, t: Strings): string =>
  [o.model === undefined ? '' : workerModelName(o.model), o.effort === undefined ? '' : (t.efforts[o.effort] ?? '')].filter(Boolean).join(' · ')

/** `tone`: how the state reads at a glance (`wait`: the person may be needed, `left`: last seen at work, unwatched). */
/** `report`: the file the command named as output, once the worker is done; `reportPath` before it too, where it will
 * land, and `reportLabel` says which. `spec`: its model and thinking level, worded as a Claude helper's are. `where`:
 * where it runs, in plain words, so the person knows where to look; `place` its first half, for a one-line glance. */
export type OutsideView = {
  badge: string; app: string; state: string; short: string; hint: string; tone: 'work' | 'wait' | 'left' | 'done' | 'failed'
  report: string | undefined; reportPath: string | undefined; reportName: string; reportLabel: string; tokens: number | undefined
  spec: string; where: string; place: string
}

const TONE: Record<Exclude<Outside['state'], 'maybe-waiting'>, OutsideView['tone']> = { starting: 'work', running: 'work', done: 'done', failed: 'failed' }

/** What a card says about a courier's worker: its badge, its state in plain words, and its report's path. */
export function outsideWords(run: AgentRun, t: Strings): OutsideView | undefined {
  const o = run.outside
  const kind = o && kindOf(o.worker)
  if (!o || !kind) return undefined
  const words = t.outside
  // Codex's `-o` file is its last message, not a report the worker wrote; either exists only once the work is done.
  const reportLabel = o.state !== 'done' ? words.lands : o.worker === 'chatgpt' ? words.lastMessage : words.report
  // A failed worker writes nothing: no file is promised.
  const path = o.state === 'failed' ? undefined : o.reportPath
  const report = { report: o.state === 'done' ? path : undefined, reportPath: path, reportName: path === undefined ? '' : baseName(path), reportLabel }
  const place = o.worker === 'gemini' ? words.where.agy(o.title) : o.worker === 'dimi' ? words.where.dimi : words.where.codex
  const where = o.worker === 'chatgpt' ? `${place}; ${words.where.notInApp}` : place
  const view = { badge: words.badges[o.worker], app: kind.app, ...report, tokens: o.tokens, spec: specOf(o, t), where, place }
  const isAtWork = o.state === 'running' || o.state === 'maybe-waiting'
  if (run.status !== 'running' && isAtWork) return { ...view, state: words.left(kind.app), short: words.short.left, hint: words.hint.left(kind.app), tone: 'left' }
  if (o.state === 'maybe-waiting') return { ...view, state: words.maybeWaiting(kind.app), short: words.short.wait, hint: words.hint.wait(kind.app), tone: 'wait' }

  return { ...view, state: words.states[o.state], short: words.states[o.state], hint: '', tone: TONE[o.state] }
}

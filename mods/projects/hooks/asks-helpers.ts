import type { FileRows } from './asks-awk'
import { answerLine, newClock, openTurn, tick } from './asks-clock'
import { jobsOfLine } from './asks-jobs'
import type { JobCall } from './asks-jobs'
import { addUsd, usdOf } from './prices'
import type { Usage } from './prices'
import type { HelperRun } from '../types'

// A helper's own transcript, summed: what it spent, how long it ran, what it noted down. Its `.meta.json` ties it to
// the Agent call that launched it (`toolUseId`), in its chat or, for a helper's helper, in that helper's transcript
// (`parentAgentId`). A helper that ran Sol or Neon (a courier) keeps those jobs: they are filed beside it.

const NOTES_MAX = 12
const AGENT_PREFIX = 'agent-'
const JSONL = '.jsonl'
const NOTE_FIELDS: Record<string, readonly [string, string]> = {
  mcp__ccd_turn__update_plan: ['items', 'content'],
  TodoWrite: ['todos', 'content'],
}

export type Meta = { toolUseId: string; parentAgentId: string; type: string; description: string; isFinished: boolean }
export type HelperDigest = Omit<HelperRun, 'isFinished' | 'startedAt'> & { first: string; last: string; meta: Meta; answers: Record<string, Answer>; jobs: JobCall[] }

const textOf = (value: unknown): string => (typeof value === 'string' ? value : '')

/** A meta file's fields; an unreadable or older one gives blanks. */
export function metaOf(text: string): Meta {
  let raw: Record<string, unknown> = {}
  try {
    raw = JSON.parse(text) as Record<string, unknown>
  } catch {
    // An older helper has no meta file: it is then tied to no call.
  }

  return { toolUseId: textOf(raw.toolUseId), parentAgentId: textOf(raw.parentAgentId), type: textOf(raw.agentType), description: textOf(raw.description), isFinished: raw.finished === true }
}

export const agentIdOf = (path: string): string => {
  const name = path.split('/').at(-1) ?? ''

  return name.startsWith(AGENT_PREFIX) && name.endsWith(JSONL) ? name.slice(AGENT_PREFIX.length, -JSONL.length) : name
}

function notesOf(json: string, notes: string[]): void {
  let row: { message?: { content?: { type?: string; name?: string; input?: Record<string, unknown> }[] } }
  try {
    row = JSON.parse(json)
  } catch {
    return
  }
  for (const block of row.message?.content ?? []) {
    if (block.type !== 'tool_use') continue
    const [field, key] = NOTE_FIELDS[block.name ?? ''] ?? ['', '']
    const listed = field === '' ? [block.input?.subject] : (Array.isArray(block.input?.[field]) ? (block.input?.[field] as Record<string, unknown>[]) : []).map(item => item?.[key])
    for (const one of listed) {
      const note = textOf(one).trim()
      if (note !== '' && !notes.includes(note) && notes.length < NOTES_MAX) notes.push(note)
    }
  }
}

function modelOf(usage: ReadonlyMap<string, Usage>): string {
  const counts = new Map<string, number>()
  for (const one of usage.values()) counts.set(one.model, (counts.get(one.model) ?? 0) + 1)

  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''
}

// One answer's share: tokens (fresh input + cache writes + output), cache reads, dollars, calls.
type Answer = [number, number, number | null, number]

// A helper's helper copies its parent's answers into its own file (seen 2026-12-09: 42 in one pair), so spend is kept
// by answer id and each answer counts once, in the file that wrote it first, as copies.ts does for the board.
function totals(answers: Readonly<Record<string, Answer>>): Pick<HelperDigest, 'tokens' | 'cacheRead' | 'usd' | 'tools'> {
  const sum = { tokens: 0, cacheRead: 0, usd: 0 as number | null, tools: 0 }
  for (const [tokens, cacheRead, usd, tools] of Object.values(answers)) {
    sum.tokens += tokens
    sum.cacheRead += cacheRead
    sum.usd = addUsd(sum.usd, usd)
    sum.tools += tools
  }

  return sum
}

// A call row follows its line's usage row, so it is the answer last named; calls before any answer are the file's own.
function answersOf(rows: FileRows, notes: string[], jobs: JobCall[]): { answers: Record<string, Answer>; usage: Map<string, Usage> } {
  const usage = new Map<string, Usage>()
  const calls = new Map<string, number>()
  let current = `start:${agentIdOf(rows.path)}`
  for (const event of rows.events) {
    if (event.kind === 'usage') { usage.set(event.id, event.usage); current = event.id }
    else if (event.kind === 'call' || event.kind === 'line') calls.set(current, (calls.get(current) ?? 0) + 1)
    if (event.kind === 'line') { notesOf(event.json, notes); jobs.push(...jobsOfLine(event.json)) }
  }
  const answers: Record<string, Answer> = {}
  for (const [id, one] of usage) answers[id] = [one.input + one.cacheWrite + one.output, one.cacheRead, usdOf(one), calls.get(id) ?? 0]
  for (const [id, count] of calls) if (!usage.has(id)) answers[id] = [0, 0, 0, count]

  return { answers, usage }
}

// The helper's working time, by the chat's rule (asks-clock.ts): its turns run from its prompt, or a message sent to
// it, to its turn-ending answer; waits between resumes and for its own background work count for nothing.
function workingMs(rows: FileRows): number {
  const clock = newClock()
  let ms = 0
  for (const event of rows.events) {
    // A line row shares its time with the usage row before it.
    if (event.kind === 'user' || event.kind === 'line') continue
    ms += tick(clock, event.at)
    if (event.kind === 'open') openTurn(clock)
    else if (event.kind === 'usage') answerLine(clock, event.stop)
  }

  return ms
}

/** A helper's transcript rows and meta, summed. */
export function digestHelper(rows: FileRows, meta: Meta): HelperDigest {
  const notes: string[] = []
  const jobs: JobCall[] = []
  const { answers, usage } = answersOf(rows, notes, jobs)
  const ms = workingMs(rows)

  return { id: agentIdOf(rows.path), description: meta.description, type: meta.type, model: modelOf(usage), ms, ...totals(answers), notes, first: rows.first, last: rows.last, meta, answers, jobs }
}

// A helper's helpers are folded into the helper the chat launched, so a step's figure is what it cost in all; an
// answer the chain's files share counts once, in the file written first. The top of each chain is found by parentAgentId.
export function foldChildren(helpers: readonly HelperDigest[]): HelperDigest[] {
  const byId = new Map(helpers.map(helper => [helper.id, helper]))
  const topOf = (helper: HelperDigest): HelperDigest => {
    let at = helper
    for (const seen = new Set<string>(); at.meta.parentAgentId !== '' && !seen.has(at.id); seen.add(at.id)) at = byId.get(at.meta.parentAgentId) ?? at

    return at
  }
  const chains = new Map<string, HelperDigest[]>()
  for (const helper of helpers) chains.set(topOf(helper).id, [...(chains.get(topOf(helper).id) ?? []), helper])

  return [...chains].map(([id, chain]) => {
    const top = byId.get(id) as HelperDigest
    const answers: Record<string, Answer> = {}
    for (const one of [...chain].sort((a, b) => a.first.localeCompare(b.first))) {
      for (const [key, answer] of Object.entries(one.answers)) if (!(key in answers)) answers[key] = answer
    }

    const jobs = new Map(chain.flatMap(one => one.jobs).map(job => [job.id, job]))

    return { ...top, ...totals(answers), jobs: [...jobs.values()] }
  })
}

import type { FileRows } from './asks-awk'
import { addUsd, usdOf } from './prices'
import type { Usage } from './prices'
import type { HelperRun } from '../types'

// A helper's own transcript, summed: what it spent, how long it ran, what it noted down. Its `.meta.json` ties it to
// the Agent call that launched it (`toolUseId`), in its chat or, for a helper's helper, in that helper's transcript
// (`parentAgentId`).

const NOTES_MAX = 12
const AGENT_PREFIX = 'agent-'
const JSONL = '.jsonl'
const NOTE_FIELDS: Record<string, readonly [string, string]> = {
  mcp__ccd_turn__update_plan: ['items', 'content'],
  TodoWrite: ['todos', 'content'],
}

export type Meta = { toolUseId: string; parentAgentId: string; type: string; description: string; isFinished: boolean }
export type HelperDigest = Omit<HelperRun, 'isFinished' | 'startedAt'> & { first: string; last: string; meta: Meta }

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

/** A helper's transcript rows and meta, summed. */
export function digestHelper(rows: FileRows, meta: Meta): HelperDigest {
  const usage = new Map<string, Usage>()
  const notes: string[] = []
  let tools = 0
  for (const event of rows.events) {
    if (event.kind === 'usage') usage.set(event.id, event.usage)
    else if (event.kind === 'call') tools += 1
    else if (event.kind === 'line') { tools += 1; notesOf(event.json, notes) }
  }
  let tokens = 0
  let cacheRead = 0
  let usd: number | null = 0
  for (const one of usage.values()) {
    tokens += one.input + one.cacheWrite + one.output
    cacheRead += one.cacheRead
    usd = addUsd(usd, usdOf(one))
  }
  const ms = Math.max(0, (Date.parse(rows.last) || 0) - (Date.parse(rows.first) || 0))

  return { id: agentIdOf(rows.path), description: meta.description, type: meta.type, model: modelOf(usage), ms, tokens, cacheRead, usd, tools, notes, first: rows.first, last: rows.last, meta }
}

// A helper's helpers are folded into the helper the chat launched: their spend counts there, so a step's figure is
// what it cost in all. The top of each chain is found by parentAgentId.
export function foldChildren(helpers: readonly HelperDigest[]): HelperDigest[] {
  const byId = new Map(helpers.map(helper => [helper.id, { ...helper }]))
  const topOf = (helper: HelperDigest): HelperDigest => {
    let at = helper
    for (const seen = new Set<string>(); at.meta.parentAgentId !== '' && !seen.has(at.id); seen.add(at.id)) at = byId.get(at.meta.parentAgentId) ?? at

    return at
  }
  for (const helper of helpers) {
    if (helper.meta.parentAgentId === '') continue
    const top = topOf(helper)
    const sum = byId.get(top.id)
    if (sum === undefined || sum.id === helper.id) continue
    sum.tokens += helper.tokens
    sum.cacheRead += helper.cacheRead
    sum.tools += helper.tools
    sum.usd = addUsd(sum.usd, helper.usd)
  }

  return [...byId.values()].filter(helper => helper.meta.parentAgentId === '' || topOf(helper).id === helper.id)
}

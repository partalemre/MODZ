import type { Event, FileRows } from './asks-awk'
import { userLineOf } from './asks-lines'
import type { UserLine } from './asks-lines'
import { addHelper, addWork, addWorkTime, applyListCall, emptyPlan, endTurn, helpersByStep, isListCall } from './asks-plan'
import type { PlanState, Track, TrackList } from './asks-plan'
import { plainCall } from './kit/plain'
import type { Lang } from './kit/lang'
import { plainOf } from './leftoff'
import { addUsd, usdOf } from './prices'
import type { Usage } from './prices'
import type { Ask, AskList, AskStep } from '../types'

// One chat's transcript rows into its asks: each message the owner wrote, and what the chat did until his next one.
// Kept per file stamp, so what is here is only what the file says; the chat's title, the helpers' own spend and the
// live mark are put on when the page is made (asks.ts).

const TEXT_MAX = 2000
const REPLY_MAX = 600
const ID_CHARS = 8
const HELPER_CALLS = new Set(['Agent', 'Task'])

/** An ask before its helpers are known: `helperUses` are the Agent calls it owns, by tool_use id. */
export type AskDraft = Omit<Ask, 'chatTitle' | 'helpers' | 'looseHelpers' | 'isLive'> & { helperUses: string[]; looseUses: string[] }
// `dropped`: lines that read like a request but are not his, by why (asks-lines.ts).
export type ChatDigest = { asks: AskDraft[]; dropped: Record<string, number> }

type Block = { type?: string; text?: string; id?: string; name?: string; input?: Record<string, unknown> }
type Building = { draft: AskDraft; atMs: number; usage: Map<string, Usage>; launched: string[] }
type Walk = { chat: string; lang: Lang; plan: PlanState; asks: Building[]; seen: Set<string>; lastMs: number; dropped: Record<string, number> }

const msOf = (iso: string): number => Date.parse(iso) || 0
const clip = (text: string, max: number): string => (text.length > max ? `${text.slice(0, max - 1)}…` : text)
const current = (walk: Walk): Building | undefined => walk.asks.at(-1)

function startAsk(walk: Walk, line: UserLine): void {
  const before = current(walk)
  if (before !== undefined) closeAsk(walk, before)
  const draft: AskDraft = {
    id: `${walk.chat}:${line.uuid.slice(0, ID_CHARS)}`, chat: walk.chat, at: line.at, text: clip(line.text, TEXT_MAX), images: line.images, scope: '', follows: '',
    lists: [], tools: 0, ms: 0, tokens: 0, usd: 0, reply: '', helperUses: [], looseUses: [],
  }
  walk.asks.push({ draft, atMs: msOf(line.at), usage: new Map(), launched: [] })
}

function closeAsk(walk: Walk, ask: Building): void {
  ask.draft.ms = Math.max(0, walk.lastMs - ask.atMs)
  for (const usage of ask.usage.values()) {
    ask.draft.tokens += usage.input + usage.cacheWrite + usage.output
    ask.draft.usd = addUsd(ask.draft.usd, usdOf(usage))
  }
}

function onCall(walk: Walk, block: Block, at: string): void {
  const ask = current(walk)
  const name = block.name ?? ''
  const input = block.input ?? {}
  // Lists built before his first message (a chat another chat started) are replayed too, owned by no ask, so his
  // later "go on" moves the right list.
  if (ask === undefined) {
    if (isListCall(name)) applyListCall(walk.plan, { name, input, owner: -1, atMs: msOf(at) })

    return
  }
  ask.draft.tools += 1
  if (isListCall(name)) {
    if (ask.draft.scope === '' && (input.scope === 'first_task' || input.scope === 'continuation' || input.scope === 'new_task')) ask.draft.scope = input.scope
    applyListCall(walk.plan, { name, input, owner: walk.asks.length - 1, atMs: msOf(at) })

    return
  }
  if (HELPER_CALLS.has(name) && typeof block.id === 'string') {
    addHelper(walk.plan, block.id, msOf(at))
    ask.launched.push(block.id)
  }
  addWork(walk.plan, { at, label: plainCall(name, input, walk.lang), tool: name })
}

function onLine(walk: Walk, json: string): void {
  let row: { timestamp?: string; message?: { content?: Block[] } }
  try {
    row = JSON.parse(json)
  } catch {
    return
  }
  const at = row.timestamp ?? ''
  passTime(walk, at, false)
  for (const block of Array.isArray(row.message?.content) ? row.message.content : []) {
    if (block.type === 'tool_use') onCall(walk, block, at)
    const ask = current(walk)
    if (block.type === 'text' && ask !== undefined && (block.text ?? '').trim() !== '') ask.draft.reply = clip(plainOf(block.text ?? '').replace(/\s+/g, ' ').trim(), REPLY_MAX)
  }
}

// A step's time is the chat's working time: each gap between two lines counts for the steps under way, except a gap
// that ends at a line opening a turn (his message, a notice, a scheduled run, a host line), which was a wait.
function passTime(walk: Walk, at: string, isOpening: boolean): void {
  const atMs = msOf(at)
  if (at === '' || atMs <= walk.lastMs) return
  if (!isOpening && walk.lastMs > 0) addWorkTime(walk.plan, atMs - walk.lastMs)
  walk.lastMs = atMs
}

// A turn ends at an answer that stopped for any reason but to call a tool (`end_turn` nearly always; seen on every
// assistant line of the transcripts checked 2026-12-09). The app ticks its list off then, as plan-steps does; a line
// written while the turn still runs (his message, a notice) ends nothing.
const isTurnEnd = (stop: string): boolean => stop !== '' && stop !== 'tool_use'

function onEvent(walk: Walk, event: Event): void {
  if (event.kind === 'user') {
    const line = userLineOf(event.json)
    if (line === null) return
    if (line.isHis) startAsk(walk, line)
    else if (line.isCandidate) walk.dropped[line.why] = (walk.dropped[line.why] ?? 0) + 1
    passTime(walk, line.at, line.isCandidate)

    return
  }
  if (event.kind === 'line') return onLine(walk, event.json)
  passTime(walk, event.at, false)
  if (event.kind === 'usage' && isTurnEnd(event.stop)) endTurn(walk.plan, walk.lastMs)
  const ask = current(walk)
  // An answer is written once per content block; the first block names its turn.
  if (event.kind === 'usage' && ask !== undefined && (!walk.seen.has(event.id) || ask.usage.has(event.id))) {
    walk.seen.add(event.id)
    ask.usage.set(event.id, event.usage)
  }
}

function stepOf(track: Track, ties: ReadonlyMap<Track, string[]>): AskStep {
  const isSeen = track.startedMs !== null

  return {
    subject: track.subject, status: track.status, wasSeenUnderWay: isSeen, startedAt: isSeen ? new Date(track.startedMs ?? 0).toISOString() : '',
    ms: isSeen ? track.workMs : 0,
    tools: track.tools, subs: track.subs, moreSubs: track.moreSubs, helpers: ties.get(track) ?? [],
  }
}

const listOf = (list: TrackList, ties: ReadonlyMap<Track, string[]>): AskList => ({ intro: list.intro, steps: list.steps.map(step => stepOf(step, ties)) })

// A helper is filed under the ask whose list holds the step it served, so a step's helper ids are always found in its
// own ask; one that served no step stays with the ask that launched it.
function fileHelpers(walk: Walk, ties: ReadonlyMap<Track, string[]>): void {
  const placed = new Set<string>()
  for (const list of walk.plan.lists) {
    const owner = walk.asks[list.owner]?.draft
    if (owner === undefined) continue
    owner.lists.push(listOf(list, ties))
    for (const step of list.steps) for (const id of ties.get(step) ?? []) { owner.helperUses.push(id); placed.add(id) }
  }
  for (const ask of walk.asks) {
    const loose = ask.launched.filter(id => !placed.has(id))
    ask.draft.helperUses.push(...loose)
    ask.draft.looseUses = loose
  }
}

/** A chat's asks, oldest first. A live chat's last turn ends only when its answer says so, like any other. */
export function digestChat(rows: FileRows, spec: { chat: string; lang: Lang; isLive: boolean }): ChatDigest {
  const walk: Walk = { chat: spec.chat, lang: spec.lang, plan: emptyPlan(), asks: [], seen: new Set(), lastMs: 0, dropped: {} }
  for (const event of rows.events) onEvent(walk, event)
  const last = current(walk)
  if (last !== undefined) closeAsk(walk, last)
  fileHelpers(walk, helpersByStep(walk.plan))
  // The app's rule: a message carries on the chat's current task unless its turn said first_task or new_task. The ask
  // before is itself a start or follows one, so the chain reaches the task's start.
  walk.asks.forEach((ask, index) => {
    const isStart = ask.draft.scope === 'first_task' || ask.draft.scope === 'new_task'
    if (!isStart && index > 0) ask.draft.follows = walk.asks[index - 1]?.draft.id ?? ''
  })

  return { asks: walk.asks.map(ask => ask.draft), dropped: walk.dropped }
}

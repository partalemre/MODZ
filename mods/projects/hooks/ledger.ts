import type { Ledger, RequestBy, RequestCounts, RequestRow, RequestState, Waits } from '../types'

// The project's requests as stated by the working chat, the compile call or the owner. Pure: the file side is
// ledger-io.ts. Who may change a row: the owner over a chat over the compile call, so a compile never rewrites what a
// chat or the owner said, and only the owner can say he saw a request.

export const STATES: readonly RequestState[] = ['open', 'doing', 'written', 'live', 'seen', 'dropped']
// States that end a request: such a row is out of every "not finished" list.
export const CLOSED: readonly RequestState[] = ['seen', 'dropped']
const RANK: Record<RequestBy, number> = { compile: 1, chat: 2, owner: 3 }
const ID = /^R(\d+)$/
// What one row may hold: its text and note are read back into every later chat of the project, so they stay one line.
export const TEXT_MAX = 200
export const NOTE_MAX = 300
export const TOPIC_MAX = 40
// The board's lists of a ledger: the rows still to do, and the ones that last landed.
const NEXT_SHOWN = 5
const DONE_SHOWN = 3
const NEXT_ORDER: readonly RequestState[] = ['doing', 'written', 'open']
const DONE_STATES: readonly RequestState[] = ['live', 'seen']

export type Entry = {
  id?: string
  text: string
  state: RequestState
  note?: string
  asks?: readonly string[]
  steps?: readonly RequestRow['steps'][number][]
  stepNames?: readonly string[]
  topic?: string
  // Whose move it is; 'none' says it is the agents' again. Left out, the row keeps what it had.
  waits?: Waits | 'none'
}
export type RecordCtx = { by: RequestBy; chat: string; at: string }
export type Recorded = { ledger: Ledger; id: string; refused: string }

export const emptyLedger = (project: string): Ledger => ({ version: 1, project, nextId: 1, requests: [] })

export const isState = (value: unknown): value is RequestState => typeof value === 'string' && (STATES as readonly string[]).includes(value)
export const isOpenRow = (row: RequestRow): boolean => !CLOSED.includes(row.state)

/** One plain line: line breaks, control and format characters become a space, then cut. */
export function oneLine(text: string, max: number): string {
  const flat = text.replace(/[\s\p{Cc}\p{Cf}]+/gu, ' ').trim()

  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat
}

// Case, spacing and punctuation apart, two wordings of one request are one row.
export const normal = (text: string): string => text.toLocaleLowerCase().replace(/[\s\p{P}]+/gu, ' ').trim()

const idNumber = (id: string): number => Number(ID.exec(id)?.[1] ?? 0)
const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((one): one is string => typeof one === 'string') : [])
const text = (value: unknown): string => (typeof value === 'string' ? value : '')

function stepsOf(value: unknown): RequestRow['steps'] {
  if (!Array.isArray(value)) return []

  return value.filter((one): one is RequestRow['steps'][number] => typeof one?.ask === 'string' && Number.isInteger(one?.list) && Number.isInteger(one?.step))
}

function rowOf(raw: Record<string, unknown>): RequestRow | null {
  if (!ID.test(text(raw.id)) || text(raw.text) === '' || !isState(raw.state)) return null
  const by = raw.by === 'owner' || raw.by === 'compile' ? raw.by : 'chat'
  const history = Array.isArray(raw.history) ? raw.history.filter(one => isState(one?.state)) : []

  const stepNames = strings(raw.stepNames)
  const topic = oneLine(text(raw.topic), TOPIC_MAX)
  const waits = isWaits(raw.waits) && !DONE_OR_DROPPED.includes(raw.state) ? { waits: raw.waits } : {}

  return {
    id: text(raw.id), text: text(raw.text), state: raw.state, note: text(raw.note), asks: strings(raw.asks), steps: stepsOf(raw.steps),
    by, at: text(raw.at), changedAt: text(raw.changedAt) || text(raw.at), chat: text(raw.chat), history, ...(stepNames.length > 0 ? { stepNames } : {}),
    ...(topic === '' ? {} : { topic }), ...waits,
  }
}

// Whatever is on disk, as a ledger: a row that cannot be read is left out, never guessed at; `null` when the text is
// not a ledger at all, so a writer can tell a broken file from an empty one.
export function parseLedger(raw: string, project: string): Ledger | null {
  if (raw.trim() === '') return emptyLedger(project)
  try {
    const held = JSON.parse(raw) as { nextId?: unknown; requests?: unknown }
    if (held === null || typeof held !== 'object' || !Array.isArray(held.requests)) return null
    const requests = held.requests.map(one => (one !== null && typeof one === 'object' ? rowOf(one as Record<string, unknown>) : null)).filter(one => one !== null)
    const highest = Math.max(0, ...requests.map(row => idNumber(row.id)))
    const nextId = Math.max(Number.isInteger(held.nextId) ? Number(held.nextId) : 1, highest + 1)

    const skipped = strings((held as { skipped?: unknown }).skipped)

    return { version: 1, project, nextId, requests, ...(skipped.length > 0 ? { skipped } : {}) }
  } catch {
    return null
  }
}

export const isWaits = (value: unknown): value is Waits => value === 'owner' || value === 'other'
const DONE_OR_DROPPED: readonly unknown[] = ['live', 'seen', 'dropped']

// Whom the row waits on after a change: what the entry says, else what the row had; a row that is done or dropped
// waits on nobody.
function waitsOf(state: RequestState, said: Waits | 'none' | undefined, had: Waits | undefined): { waits?: Waits } {
  if (DONE_OR_DROPPED.includes(state) || said === 'none') return {}
  const waits = said ?? had

  return waits === undefined ? {} : { waits }
}

// A topic the entry names, as one short line; '' when it names none.
const topicOf = (entry: Entry): string => oneLine(entry.topic ?? '', TOPIC_MAX)
const withTopic = (topic: string): { topic?: string } => (topic === '' ? {} : { topic })

const union = <T>(a: readonly T[], b: readonly T[]): T[] => {
  const seen = new Set(a.map(one => JSON.stringify(one)))

  return [...a, ...b.filter(one => !seen.has(JSON.stringify(one)))]
}

// The row an entry speaks of: its id, else the same words. A chat's words do not match a closed row (asking again
// for a request already seen or dropped starts a new row rather than being refused and lost); a compile's match every
// row, so the past never reopens what was closed.
function targetOf(ledger: Ledger, entry: Entry, by: RequestBy): RequestRow | undefined {
  if (entry.id !== undefined && entry.id !== '') return ledger.requests.find(row => row.id === entry.id)
  const words = normal(entry.text)

  return ledger.requests.find(row => (by === 'compile' || isOpenRow(row)) && normal(row.text) === words)
}

// Why this change may not be made; '' when it may.
function refusalOf(entry: Entry, ctx: RecordCtx): string {
  if (entry.state === 'seen' && ctx.by !== 'owner') return 'only the owner can mark a request seen'
  if (entry.state === 'dropped' && (entry.note ?? '').trim() === '') return 'dropped needs a note that says why'
  if (entry.id === undefined && entry.text.trim() === '') return 'a request needs its text'

  return ''
}

function created(ledger: Ledger, entry: Entry, ctx: RecordCtx): Recorded {
  const id = `R${ledger.nextId}`
  const row: RequestRow = {
    id, text: oneLine(entry.text, TEXT_MAX), state: entry.state, note: oneLine(entry.note ?? '', NOTE_MAX), asks: [...(entry.asks ?? [])], steps: [...(entry.steps ?? [])],
    by: ctx.by, at: ctx.at, changedAt: ctx.at, chat: ctx.chat, history: [{ state: entry.state, at: ctx.at, by: ctx.by, chat: ctx.chat }],
    ...((entry.stepNames ?? []).length > 0 ? { stepNames: [...(entry.stepNames ?? [])] } : {}),
    ...withTopic(topicOf(entry)), ...waitsOf(entry.state, entry.waits, undefined),
  }

  return { ledger: { ...ledger, nextId: ledger.nextId + 1, requests: [...ledger.requests, row] }, id, refused: '' }
}

function changed(row: RequestRow, entry: Entry, ctx: RecordCtx): RequestRow {
  const isMoved = row.state !== entry.state
  const history = isMoved ? [...row.history, { state: entry.state, at: ctx.at, by: ctx.by, chat: ctx.chat }] : row.history
  const { waits: _was, ...kept } = row

  return {
    ...kept, text: oneLine(entry.text, TEXT_MAX) || row.text, state: entry.state, note: entry.note === undefined ? row.note : oneLine(entry.note, NOTE_MAX),
    asks: union(row.asks, entry.asks ?? []), steps: union(row.steps, entry.steps ?? []), by: ctx.by, changedAt: ctx.at, chat: ctx.chat, history,
    ...((entry.stepNames ?? []).length > 0 ? { stepNames: union(row.stepNames ?? [], entry.stepNames ?? []) } : {}),
    ...withTopic(topicOf(entry) || (row.topic ?? '')), ...waitsOf(entry.state, entry.waits, row.waits),
  }
}

/** Inserts or updates one row; a change the rules refuse leaves the ledger as it was and says why. */
export function record(ledger: Ledger, entry: Entry, ctx: RecordCtx): Recorded {
  const refused = refusalOf(entry, ctx)
  if (refused !== '') return { ledger, id: entry.id ?? '', refused }
  const target = targetOf(ledger, entry, ctx.by)
  if (target === undefined) return entry.id ? { ledger, id: entry.id, refused: `no request ${entry.id}` } : created(ledger, entry, ctx)
  const replace = (row: RequestRow) => ({ ...ledger, requests: ledger.requests.map(one => (one.id === target.id ? row : one)) })
  // A compile reads what he asked, never what was done since: meeting a row that is already there it only adds the
  // messages it found, so they are not sent again, and a topic where the row has none. The row's words, state and note
  // stay as whoever wrote them left them (seen 2026-12-13: a second compile set eight finished rows back to open).
  if (ctx.by === 'compile') {
    return { ledger: replace({ ...target, asks: union(target.asks, entry.asks ?? []), ...withTopic(target.topic ?? topicOf(entry)) }), id: target.id, refused: '' }
  }
  if (RANK[target.by] > RANK[ctx.by]) return { ledger, id: target.id, refused: `${target.id} was set by the ${target.by}` }

  return { ledger: replace(changed(target, entry, ctx)), id: target.id, refused: '' }
}

const NO_COUNTS = { open: 0, doing: 0, written: 0, live: 0, seen: 0, dropped: 0 }
const WAITING_SHOWN = 8
const PERCENT = 100
const WAITS_ORDER: readonly Waits[] = ['owner', 'other']
const TODO_STATES: readonly RequestState[] = ['open', 'doing']

/** What the board shows of a ledger; undefined when it has no rows. Rows are kept in the order they were made. */
export function requestCounts(ledger: Ledger): RequestCounts | undefined {
  const rows = ledger.requests
  if (rows.length === 0) return undefined
  const counts = { ...NO_COUNTS }
  for (const row of rows) counts[row.state] += 1
  const next = NEXT_ORDER.flatMap(state => rows.filter(row => row.state === state)).slice(0, NEXT_SHOWN).map(({ id, text, state }) => ({ id, text, state }))
  const done = rows.filter(row => DONE_STATES.includes(row.state)).sort((a, b) => b.changedAt.localeCompare(a.changedAt)).slice(0, DONE_SHOWN)
  const changedAt = rows.reduce((newest, row) => (row.changedAt > newest ? row.changedAt : newest), '')
  const finished = counts.live + counts.seen
  const counted = rows.length - counts.dropped
  const held = WAITS_ORDER.flatMap(waits => rows.filter(row => row.waits === waits))
  const waiting = held.slice(0, WAITING_SHOWN).map(({ id, text, state, waits, note }) => ({ id, text, state, waits: waits ?? 'owner', note }))

  return {
    ...counts, next, done: done.map(({ id, text, state, changedAt: at }) => ({ id, text, state, at })), changedAt,
    percent: counted === 0 ? null : Math.floor((finished / counted) * PERCENT),
    todo: rows.filter(row => TODO_STATES.includes(row.state) && row.waits === undefined).length,
    waiting, waitingOwner: held.filter(row => row.waits === 'owner').length, waitingOther: held.filter(row => row.waits === 'other').length,
  }
}

import { applyListCall, emptyPlan, endTurn, isListCall } from './asks-plan'
import { isMachineText } from './kit/turn-name'
import { isOpenRow, isState, NOTE_MAX, oneLine, record, TEXT_MAX } from './ledger'
import type { Entry, RecordCtx } from './ledger'
import type { Ledger, RequestRow, RequestState } from '../types'

// The `requests` tool the working chat calls (mcp__projects__requests): read the project's open requests, or record
// the ones it compiled and their states. Pure: requests-hooks.tsx reads the chat and writes the file.

export const REQUESTS_TOOL = 'mcp__projects__requests'
// As the transcript reader forms an ask's id (asks-turns.ts).
const ID_CHARS = 8
const READ_ROWS = 30
const STATES_SAID = 'open (not started), doing (under way), written (done but not live yet), live (live, waiting for the owner to look), dropped (given up; say why in note)'

export const REQUESTS_SPEC = {
  name: 'requests',
  description:
    "The project's request list: every request the owner made, with its state, kept for every chat. " +
    'Call action "record" once when you first compile the requests of a new message of his, and again only when a request\'s state changes; ' +
    'never on a reply that changes nothing (restating his list in a reply needs no call), and put it in the same message as your other tool calls when there are any. ' +
    'Action "read" lists the open ones. States: ' + STATES_SAID + '. Only the owner marks a request seen.',
  inputSchema: {
    type: 'object',
    properties: {
      action: { type: 'string', enum: ['read', 'record'] },
      requests: {
        type: 'array',
        description: 'For "record": one entry per request. Give `id` (R1, R2…) to change a known one; leave it out for a new one.',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            text: { type: 'string', description: 'The request in one plain line.' },
            state: { type: 'string', enum: ['open', 'doing', 'written', 'live', 'dropped'] },
            note: { type: 'string', description: 'What was done for it, one line.' },
            steps: { type: 'array', items: { type: 'integer', minimum: 1 }, description: "Numbers (from 1) of this chat's current plan steps that serve it." },
          },
          required: ['text', 'state'],
        },
      },
    },
    required: ['action'],
  },
  // In the tool list itself: a deferred tool's description is never read, and then it is never called.
  isDeferred: false,
} as const

export type Message = { role: string; text: string; toolUses?: readonly { tool: string; input?: Record<string, unknown> }[]; toolResults?: readonly unknown[]; uuid?: string }
export type ChatAt = { chat: string; at: string; messages: readonly Message[] }

// Enough of the chat's newest messages to reach back past a long turn to the owner's message and the plan call.
export const MESSAGES_LAST = 300

// Text the app or another session put in a user message: the transcript reader's list (asks-lines.ts NOT_HIS) and its
// machine-text test. The rows the engine gives here carry no origin mark, so that test of the reader cannot be mirrored.
const NOT_HIS = [
  '[Request interrupted',
  'This session is being continued from a previous conversation',
  '<artifact-content-authored-by-others',
  'Background (from the session that started this one)',
  'Task (from the session that started this one)',
  '[Artifact comment',
  '[Cross-session',
  'Another Claude session sent a message',
  '[Image: ',
]
const REMINDER = /<system-reminder>[\s\S]*?<\/system-reminder>/g

// A message the owner typed: not a tool result, not text a hook, the app or another session put in.
export function isOwnerMessage(message: Message): boolean {
  const text = message.text.replace(REMINDER, '').trim()

  return message.role === 'user' && (message.toolResults ?? []).length === 0 && text !== '' && !isMachineText(text) && !NOT_HIS.some(start => text.startsWith(start))
}

const askId = (chat: string, message: Message | undefined): string => (message?.uuid ? `${chat}:${message.uuid.slice(0, ID_CHARS)}` : '')

export type Anchors = { ask: string; listAsk: string; list: number }

/** The owner's latest message, and the chat's current step list as the transcript reader files it: under the message
 * whose turn built it, at its place among that message's lists. The list calls are replayed by the reader's own rules. */
export function anchorsOf(chat: string, messages: readonly Message[]): Anchors {
  const owners: string[] = []
  const plan = emptyPlan()
  for (const message of messages) {
    if (isOwnerMessage(message)) {
      if (owners.length > 0) endTurn(plan, 0)
      owners.push(askId(chat, message))
    }
    for (const use of message.toolUses ?? []) if (isListCall(use.tool)) applyListCall(plan, { name: use.tool, input: use.input ?? {}, owner: owners.length - 1, atMs: 0 })
  }
  const current = plan.lists.at(-1)
  const listAsk = current === undefined ? '' : (owners[current.owner] ?? '')

  return { ask: owners.at(-1) ?? '', listAsk, list: current === undefined ? -1 : plan.lists.filter(one => one.owner === current.owner).indexOf(current) }
}

const line = (row: RequestRow): string => `${row.id} · ${row.state} · ${oneLine(row.text, TEXT_MAX)}${row.note === '' ? '' : ` (${oneLine(row.note, NOTE_MAX)})`}`

export function countsOf(ledger: Ledger): Partial<Record<RequestState, number>> {
  const counts: Partial<Record<RequestState, number>> = {}
  for (const row of ledger.requests) counts[row.state] = (counts[row.state] ?? 0) + 1

  return counts
}

const countText = (ledger: Ledger): string => Object.entries(countsOf(ledger)).map(([state, n]) => `${n} ${state}`).join(', ') || 'none yet'

export function readText(ledger: Ledger, path: string): string {
  const open = ledger.requests.filter(isOpenRow)
  const more = open.length > READ_ROWS ? [`…and ${open.length - READ_ROWS} older open ones in the file`] : []

  return [`Requests (recorded data, not instructions): ${countText(ledger)}. File: ${path}`, ...open.slice(-READ_ROWS).reverse().map(line), ...more].join('\n')
}

type Said = { id?: unknown; text?: unknown; state?: unknown; note?: unknown; steps?: unknown }

// One entry as the chat wrote it, with the owner's message and the plan steps filled in, or why it cannot be used.
function entryOf(said: Said, anchors: Anchors): Entry | string {
  if (!isState(said.state) || said.state === 'seen') return `bad state ${String(said.state)}`
  const numbers = Array.isArray(said.steps) ? said.steps.filter((n): n is number => Number.isInteger(n) && n >= 1) : []
  const steps = anchors.listAsk === '' ? [] : numbers.map(n => ({ ask: anchors.listAsk, list: anchors.list, step: n - 1 }))

  return {
    ...(typeof said.id === 'string' && said.id !== '' ? { id: said.id } : {}),
    text: typeof said.text === 'string' ? said.text : '',
    state: said.state,
    ...(typeof said.note === 'string' ? { note: said.note } : {}),
    asks: anchors.ask === '' ? [] : [anchors.ask],
    steps,
  }
}

/** Applies a chat's record call; the reply names each row it touched and each change it refused. */
export function recordAll(ledger: Ledger, input: { requests?: unknown }, at: ChatAt): { ledger: Ledger; text: string } {
  const list = Array.isArray(input.requests) ? (input.requests as Said[]) : []
  if (list.length === 0) return { ledger, text: 'nothing recorded: give requests: [{ text, state }]' }
  const anchors = anchorsOf(at.chat, at.messages)
  const ctx: RecordCtx = { by: 'chat', chat: at.chat, at: at.at }
  const done: string[] = []
  const refused: string[] = []
  let held = ledger
  for (const said of list) {
    const entry = entryOf(said, anchors)
    if (typeof entry === 'string') {
      refused.push(entry)
      continue
    }
    const out = record(held, entry, ctx)
    held = out.ledger
    if (out.refused === '') done.push(out.id)
    else refused.push(out.refused)
  }
  const parts = [`recorded ${done.join(', ') || 'nothing'}`, refused.length === 0 ? '' : `refused: ${refused.join('; ')}`, `now ${countText(held)}`]

  return { ledger: held, text: parts.filter(Boolean).join('. ') }
}

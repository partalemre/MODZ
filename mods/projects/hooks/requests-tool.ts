import { isOpenRow, isState, record } from './ledger'
import type { Entry, RecordCtx } from './ledger'
import type { Ledger, RequestRow, RequestState } from '../types'

// The `requests` tool the working chat calls (mcp__projects__requests): read the project's open requests, or record
// the ones it compiled and their states. Pure: requests-hooks.tsx reads the chat and writes the file.

export const REQUESTS_TOOL = 'mcp__projects__requests'
const ID_CHARS = 8
// Tools that build a chat's step list, as plan-steps and the transcript reader know them.
const LIST_TOOLS = new Set(['TodoWrite', 'TaskCreate', 'mcp__ccd_turn__update_plan'])
const STATES_SAID = 'open (not started), doing (under way), written (done but not live yet), live (live, waiting for the owner to look), dropped (given up; say why in note)'

export const REQUESTS_SPEC = {
  name: 'requests',
  description:
    "The project's request list: every request the owner made, with its state, kept for every chat. " +
    'Call it with action "record" whenever you restate his requests as a numbered list (he asks every chat to) and whenever a request\'s state changes; ' +
    'call action "read" to see the open ones first. States: ' + STATES_SAID + '. Only the owner marks a request seen.',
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

export type Message = { role: string; text: string; toolUses?: readonly { tool: string }[]; toolResults?: readonly unknown[]; uuid?: string }
export type ChatAt = { chat: string; at: string; messages: readonly Message[] }

// Enough of the chat's newest messages to reach back past a long turn to the owner's message and the plan call.
export const MESSAGES_LAST = 300

// Text the app or another session put in a user message, as the transcript reader (asks-lines.ts) knows it.
const NOT_HIS = ['<', '[', 'This session is being continued', 'Background (from', 'Task (from', 'Another Claude session']
const REMINDER = /<system-reminder>[\s\S]*?<\/system-reminder>/g

// A message the owner typed: not a tool result, not text a hook, the app or another session put in.
export function isOwnerMessage(message: Message): boolean {
  const text = message.text.replace(REMINDER, '').trim()

  return message.role === 'user' && (message.toolResults ?? []).length === 0 && text !== '' && !NOT_HIS.some(start => text.startsWith(start))
}

const askId = (chat: string, message: Message | undefined): string => (message?.uuid ? `${chat}:${message.uuid.slice(0, ID_CHARS)}` : '')

/** The owner's latest message, and the one under which the chat's newest step list was built. */
export function anchorsOf(chat: string, messages: readonly Message[]): { ask: string; listAsk: string } {
  let ask = ''
  let listAsk = ''
  let isListSeen = false
  for (let index = messages.length - 1; index >= 0 && (ask === '' || listAsk === ''); index -= 1) {
    const message = messages[index] as Message
    if (!isListSeen && (message.toolUses ?? []).some(use => LIST_TOOLS.has(use.tool))) isListSeen = true
    if (!isOwnerMessage(message)) continue
    if (ask === '') ask = askId(chat, message)
    if (isListSeen && listAsk === '') listAsk = askId(chat, message)
  }

  return { ask, listAsk }
}

const line = (row: RequestRow): string => `${row.id} · ${row.state} · ${row.text}${row.note === '' ? '' : ` (${row.note})`}`

export function countsOf(ledger: Ledger): Partial<Record<RequestState, number>> {
  const counts: Partial<Record<RequestState, number>> = {}
  for (const row of ledger.requests) counts[row.state] = (counts[row.state] ?? 0) + 1

  return counts
}

const countText = (ledger: Ledger): string => Object.entries(countsOf(ledger)).map(([state, n]) => `${n} ${state}`).join(', ') || 'none yet'

export function readText(ledger: Ledger, path: string): string {
  const open = ledger.requests.filter(isOpenRow)

  return [`Requests: ${countText(ledger)}. File: ${path}`, ...open.map(line)].join('\n')
}

type Said = { id?: unknown; text?: unknown; state?: unknown; note?: unknown; steps?: unknown }

// One entry as the chat wrote it, with the owner's message and the plan steps filled in, or why it cannot be used.
function entryOf(said: Said, anchors: { ask: string; listAsk: string }): Entry | string {
  if (!isState(said.state) || said.state === 'seen') return `bad state ${String(said.state)}`
  const numbers = Array.isArray(said.steps) ? said.steps.filter((n): n is number => Number.isInteger(n) && n >= 1) : []
  // The list is the newest the ask built (-1, read with .at()): the chat cannot name which of its lists it means.
  const steps = anchors.listAsk === '' ? [] : numbers.map(n => ({ ask: anchors.listAsk, list: -1, step: n - 1 }))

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

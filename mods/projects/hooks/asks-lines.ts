import { isMachineText } from './kit/turn-name'

// Which user lines of a transcript the owner wrote himself. Checked on real chats (2026-12-08, MODZ and
// IcerikFabrikasi): his lines carry `origin.kind: "human"` (newer) or `turnOrigin: "human"`; the app's own lines carry
// another origin (task-notification, scheduled-trigger, peer, plugin) or turnOrigin (sdk, host_synthetic, scheduled,
// task_notification, auto_continuation, system). Two kinds still pass as "human" and are taken out by their flag or
// their opening words: the summary a compacted chat starts over from, and the brief a chat started by another chat
// opens with. Older transcripts carry neither field; there the opening words alone decide.

export type UserLine = {
  uuid: string
  at: string
  text: string
  images: number
  isHis: boolean
  // A line the app or another chat wrote that reads like a request (not a tool result, not a hidden meta line):
  // counted as "dropped", so the classing can be judged.
  isCandidate: boolean
  // Why a candidate is not his, e.g. `origin task-notification` or `<create-pr-command>`; '' otherwise.
  why: string
}

type Part = { type?: string; text?: string }
type Row = {
  type?: string
  uuid?: string
  timestamp?: string
  isMeta?: boolean
  isSidechain?: boolean
  isCompactSummary?: boolean
  isVisibleInTranscriptOnly?: boolean
  origin?: { kind?: string }
  turnOrigin?: string
  message?: { content?: string | Part[] }
}

const REMINDER = /<system-reminder>[\s\S]*?<\/system-reminder>/g
const HUMAN = 'human'
// Opening words of lines the app writes that the engine marks as typed by a person, or older lines with no mark.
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

const partsOf = (content: string | Part[] | undefined): Part[] =>
  typeof content === 'string' ? [{ type: 'text', text: content }] : Array.isArray(content) ? content : []

// The person's words when they were typed in; who wrote the line is decided apart (isHis).
function wordsOf(parts: readonly Part[]): { text: string; images: number } {
  const text = parts.filter(part => part.type === 'text').map(part => part.text ?? '').join('\n').replace(REMINDER, '').replace(PASTED, '').trim()

  return { text, images: parts.filter(part => part.type === 'image').length }
}

// Who the engine says wrote the line; '' when it says the person did, or (older lines) says nothing.
function markedBy(row: Row): string {
  if (row.origin !== undefined) return row.origin.kind === HUMAN ? '' : `origin ${row.origin.kind ?? '?'}`
  if (row.turnOrigin !== undefined) return row.turnOrigin === HUMAN ? '' : `turnOrigin ${row.turnOrigin}`

  return ''
}

// A prompt an app button or a command writes opens with its own tag (`<create-pr-command>`, seen 2026-12-09 on MODZ).
const COMMAND_TAG = /^<[a-z][\w-]*-command[\s>]/
// Text he pasted is his: only the app's wrapper around it goes.
const PASTED = /<\/?pasted_content(?:\s[^>]*)?>/g

// The app's own opening words, named for the count of dropped lines; '' for words a person wrote.
function wordingOf(text: string): string {
  const tag = /^<([\w-]+)/.exec(text)?.[1]
  if (tag !== undefined && (isMachineText(text) || COMMAND_TAG.test(text))) return `<${tag}>`
  if (isMachineText(text)) return 'app notice'

  return NOT_HIS.find(start => text.startsWith(start)) ?? ''
}

// Why a line is not his, in a few words; '' when it is.
function whyNot(row: Row, text: string): string {
  if (row.isCompactSummary === true) return 'compact summary'

  return markedBy(row) || wordingOf(text)
}

/** A `U` row's line read and classed; null when it is not a user line at all. */
export function userLineOf(json: string): UserLine | null {
  let row: Row
  try {
    row = JSON.parse(json) as Row
  } catch {
    return null
  }
  if (row.type !== 'user' || row.isSidechain === true) return null
  const parts = partsOf(row.message?.content)
  if (parts.some(part => part.type === 'tool_result')) return null
  const { text, images } = wordsOf(parts)
  const isCandidate = row.isMeta !== true && row.isVisibleInTranscriptOnly !== true && (text !== '' || images > 0)
  const why = isCandidate ? whyNot(row, text) : ''

  return { uuid: row.uuid ?? '', at: row.timestamp ?? '', text, images, isHis: isCandidate && why === '', isCandidate, why }
}

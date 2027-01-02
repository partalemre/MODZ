// What came of the person's last request: their words, when Claude stopped working on it and the files it changed. The
// hub shows it while nothing runs (recent-desk.tsx), so whoever comes back reads what is new without scrolling the
// chat. Pure: no `$`, so the hooks (recent-hooks.ts), the drawing and the tests share it.
import { isMachineText, turnName } from './kit/turn-name'
import { lang, pick } from './kit/lang'
import { hubWords } from './words'

export type RecentEnd = 'answer' | 'stopped' | 'failed'

/** `askedAt`/`endedAt` in ms; `files` absolute, in the order Claude first changed them, a few at most, `more` the rest. */
export type Recent = { ask: string; askedAt: number; endedAt: number; end: RecentEnd; files: string[]; more: number }

const ASK_MAX = 140
const FILES_MAX = 4
const LIST_MAX = 200

/** The request as one line, or null for a text the app wrote itself (a helper came back, a check-in): that is no request. */
export function askOf(text: string): string | null {
  if (isMachineText(text)) return null
  const said = turnName(text, lang()).replace(/\s+/g, ' ').trim()

  return said === '' ? null : said.length > ASK_MAX ? `${said.slice(0, ASK_MAX - 1).trimEnd()}…` : said
}

/** The files the Files mod saw Claude write this turn (filetree's `turn`), absolute; nothing where it is not loaded. */
export function editedIn(turn: unknown): string[] {
  const touches = (turn as { touches?: unknown } | null | undefined)?.touches
  if (!Array.isArray(touches)) return []

  return touches.flatMap(touch => {
    const { id, role } = (touch ?? {}) as { id?: unknown; role?: unknown }

    return typeof id === 'string' && id !== '' && role !== 'read' ? [id] : []
  })
}

const ENDS: Record<string, RecentEnd> = { answer: 'answer', aborted: 'stopped' }
export const endOf = (reason: unknown): RecentEnd => ENDS[String(reason)] ?? 'failed'

/** One request under way: a turn the app starts afterwards (a helper came back) still belongs to it. */
export type Asked = { ask: string; askedAt: number; files: string[] }

export function recentOf(asked: Asked, told: { endedAt: number; end: RecentEnd }): Recent {
  const { files, ask, askedAt } = asked

  return { ask, askedAt, ...told, files: files.slice(0, FILES_MAX), more: Math.max(0, files.length - FILES_MAX) }
}

export const withFiles = (asked: Asked, files: readonly string[]): Asked => ({ ...asked, files: [...new Set([...asked.files, ...files])].slice(0, LIST_MAX) })

/** What `$.store` or `$.state` held, read back: anything malformed is no request. */
export function readRecent(value: unknown): Recent | null {
  if (typeof value !== 'object' || value === null) return null
  const { ask, askedAt, endedAt, end, files, more } = value as Partial<Record<keyof Recent, unknown>>
  const isTime = (at: unknown): at is number => typeof at === 'number' && Number.isFinite(at)
  if (typeof ask !== 'string' || ask === '' || !isTime(askedAt) || !isTime(endedAt)) return null
  const named = Array.isArray(files) ? files.filter((file): file is string => typeof file === 'string' && file !== '').slice(0, FILES_MAX) : []

  return { ask: ask.slice(0, ASK_MAX), askedAt, endedAt, end: end === 'stopped' || end === 'failed' ? end : 'answer', files: named, more: isTime(more) && more > 0 ? Math.round(more) : 0 }
}

// The requests kept across restarts, by chat: the newest few, so the store stays small.
const CHATS_MAX = 40

export function keptWith(kept: unknown, chat: string, recent: Recent): Record<string, Recent> {
  const before = typeof kept === 'object' && kept !== null ? Object.entries(kept as Record<string, unknown>) : []
  const others = before.flatMap(([id, value]) => {
    const read = id === chat ? null : readRecent(value)

    return read === null ? [] : [[id, read] as const]
  })

  return Object.fromEntries([[chat, recent] as const, ...others.sort((a, b) => b[1].endedAt - a[1].endedAt)].slice(0, CHATS_MAX))
}

// git keeps a point's time in whole seconds.
const POINT_SLACK_MS = 1_000

/** The restore point that takes the whole request back: the oldest one made since it was asked; null when none was. */
export function pointOf(view: unknown, askedAt: number): string | null {
  const entries = (view as { entries?: unknown } | null | undefined)?.entries
  if (!Array.isArray(entries)) return null
  const since = (entries as { ref?: unknown; at?: unknown }[]).filter((one): one is { ref: string; at: number } => typeof one?.ref === 'string' && typeof one.at === 'number' && one.at >= askedAt - POINT_SLACK_MS)

  return since.sort((a, b) => a.at - b.at)[0]?.ref ?? null
}

const DAYS = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  tr: ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],
}
const DAY_MS = 86_400_000
const WEEK_DAYS = 6
const two = (n: number): string => String(n).padStart(2, '0')

/** When it ended, by the clock and not "12 minutes ago": a clock time stays true without the panel being drawn again. */
export function whenText(at: number, now: number): string {
  const then = new Date(at)
  const time = `${two(then.getHours())}:${two(then.getMinutes())}`
  if (then.toDateString() === new Date(now).toDateString()) return time
  if (now - at < WEEK_DAYS * DAY_MS) return `${pick(DAYS)[then.getDay()] ?? ''} ${time}`

  return `${then.getDate()}.${two(then.getMonth() + 1)} ${time}`
}

/** The panel's sentence once Claude stopped: whose turn it is, and how the last request ended. */
export function endedLine(recent: Recent, now: number): string {
  return hubWords().recent.ended[recent.end](whenText(recent.endedAt, now))
}

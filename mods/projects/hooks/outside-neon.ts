// Antigravity's (Neon's) record of its conversations: `~/.gemini/antigravity/conversation_summaries.db`, one row per
// conversation, read with the sqlite3 tool in read-only mode. It keeps no token counts and no first message: a title, a
// one-line preview, a step count and two times. Conversations Claude started through `agy is` are titled
// `<title> (Claude verdi)` and name no workspace; the ones the owner held himself name their folders as file URIs.

export type NeonRow = {
  id: string
  title: string
  preview: string
  steps: number
  // When it last changed and when its last prompt came, as ISO times; '' when unreadable.
  modifiedAt: string
  inputAt: string
  // The folders it worked in, as paths.
  folders: string[]
  isRunning: boolean
}

export const NEON_SQL = 'SELECT conversation_id, title, preview, step_count, last_modified_time, workspace_uris, status, last_user_input_time, not_fully_idle FROM conversation_summaries'

type Raw = Record<string, unknown>

const textOf = (value: unknown): string => (typeof value === 'string' ? value : '')
// A new row carries year 1 in its times for its first seconds (measured 2026-12-13): a time that old is no time.
const datedOf = (value: unknown): string => {
  const iso = isoOf(value)

  return iso < '2000' ? '' : iso
}
// While its own command runs (a shell call, a tool) the app writes "idle" and leaves this mark set; it clears the mark
// when the run is over (measured 2026-12-13).
const isMarked = (value: unknown): boolean => value === 1 || value === true || value === '1' || value === 'true'

/** sqlite's `2026-12-12 22:40:11.242504+00:00` as an ISO time; Date.parse reads neither the space nor six digits on
 * every engine. */
export function isoOf(value: unknown): string {
  const match = /^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d:\d\d)(\.\d+)?(Z|[+-]\d\d:?\d\d)?$/.exec(textOf(value).trim())
  if (match === null) return ''
  const [, day, time, fraction = '', zone = 'Z'] = match
  const ms = Date.parse(`${day}T${time}${fraction.slice(0, 4).padEnd(fraction === '' ? 0 : 4, '0')}${zone === '+00:00' ? 'Z' : zone}`)

  return Number.isFinite(ms) ? new Date(ms).toISOString() : ''
}

function foldersOf(value: unknown): string[] {
  let uris: unknown = []
  try {
    uris = JSON.parse(textOf(value) || '[]')
  } catch {
    return []
  }

  return (Array.isArray(uris) ? uris : []).flatMap(uri => {
    const text = textOf(uri)
    if (!text.startsWith('file://')) return []
    try {
      // file:///C:/x on Windows: the drive letter keeps no leading slash.
      return [decodeURIComponent(text.slice('file://'.length)).replace(/^\/([A-Za-z]:)/, '$1').replace(/\/$/, '')]
    } catch {
      return []
    }
  })
}

/** sqlite3's `-json` output; anything else gives no rows. */
export function parseNeonRows(text: string): NeonRow[] {
  let rows: unknown = []
  try {
    rows = JSON.parse(text.trim() || '[]')
  } catch {
    return []
  }

  return (Array.isArray(rows) ? rows : []).flatMap((raw: Raw) => {
    const id = textOf(raw?.conversation_id)
    if (id === '') return []

    const inputAt = datedOf(raw.last_user_input_time)
    const modifiedAt = datedOf(raw.last_modified_time)

    return [{
      // With no time of change yet, it last moved when it was asked.
      id, title: textOf(raw.title), preview: textOf(raw.preview), steps: Number(raw.step_count) || 0, modifiedAt: modifiedAt < inputAt ? inputAt : modifiedAt,
      inputAt, folders: foldersOf(raw.workspace_uris), isRunning: /RUNNING/.test(textOf(raw.status)) || isMarked(raw.not_fully_idle),
    }]
  })
}

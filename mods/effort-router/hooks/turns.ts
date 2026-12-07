// The turns this mod keeps and the line it gives the hub. Pure.
import type { EffortMode, HubTone, RouteClass, StepEffort, TurnRow } from '../types'
import { lang } from './kit/lang'
import { turnName } from './kit/turn-name'
import { words } from './words'

// Rows the pane lists, and turns the hub line counts.
export const TURNS_KEPT = 8
export const HUB_WINDOW = 5
export const HUB_DETAIL_MAX = 40
export const SNIPPET_MAX = 40

// A key or token pasted into a prompt never reaches the judge, the pane or the state: long unbroken runs and
// NAME=value pairs are masked. Minimal on purpose; secret-guard is the full detector.
const LONG_TOKEN = /[A-Za-z0-9_\-+/=]{32,}/gu
const ASSIGNMENT = /\b([A-Z][A-Z0-9_]{2,})=\S+/gu
const MASK = '****'

export const redact = (text: string): string => text.replace(ASSIGNMENT, `$1=${MASK}`).replace(LONG_TOKEN, MASK)

const ELLIPSIS = '…'

export function snippetOf(text: string): string {
  const line = redact(turnName(text, lang()).split('\n').find(part => part.trim() !== '')?.trim() ?? '')
  const chars = [...line]

  if (chars.length <= SNIPPET_MAX) return line
  const head = chars.slice(0, SNIPPET_MAX - 1).join('')
  // Drop a word the cut would split, unless that leaves too little to read.
  const wordEnd = chars[SNIPPET_MAX - 1] === ' ' ? head.length : head.lastIndexOf(' ')
  const kept = wordEnd > SNIPPET_MAX / 2 ? head.slice(0, wordEnd) : head

  return `${kept.trimEnd()}${ELLIPSIS}`
}

// "claude-opus-5-5" reads as "Opus 5.5" and "claude-haiku-4-5-20251001" as "Haiku 4.5", as every MODZ mod names a
// model (DESIGN.md §0.1); another shape keeps its id without the "claude-" and the date.
const MODEL = /^claude-([a-z]+)-(\d+(?:-\d{1,2})?)(?:-\d{8})?$/u
// "[1m]" marks a wider context, not another model.
const CONTEXT_TAG = /\[\w+\]$/u

export function shortModel(model: string): string {
  const id = model.replace(CONTEXT_TAG, '')
  const found = MODEL.exec(id)
  if (found === null) return id.replace(/^claude-/u, '').replace(/-\d{8}$/u, '')
  const family = found[1] ?? ''

  return `${family.charAt(0).toUpperCase()}${family.slice(1)} ${(found[2] ?? '').replace('-', '.')}`
}

export function effortText(effort: StepEffort | undefined): string {
  if (effort === undefined) return '—'

  return words().level[String(effort)] ?? String(effort)
}

export const isLowered = (row: TurnRow): boolean => row.asked !== undefined && row.sent !== row.asked

export type TurnStart = { turnId: string; at: number; text: string; cls: RouteClass | null }

export function startedRow(start: TurnStart): TurnRow {
  return { turnId: start.turnId, at: start.at, snippet: snippetOf(start.text), cls: start.cls, model: '' }
}

// A new turn goes first; the list keeps the newest `TURNS_KEPT`.
export function withTurn(turns: readonly TurnRow[], row: TurnRow): TurnRow[] {
  return [row, ...turns.filter(turn => turn.turnId !== row.turnId)].slice(0, TURNS_KEPT)
}

export type StepSeen = { turnId: string; asked?: StepEffort; sent?: StepEffort; model: string }

// A turn's first step fixes what it asked for; a later one (a fallback model) updates what was sent.
export function withStep(turns: readonly TurnRow[], step: StepSeen): TurnRow[] {
  return turns.map(turn => {
    if (turn.turnId !== step.turnId) return turn
    const asked = turn.model === '' ? step.asked : turn.asked
    const row: TurnRow = { turnId: turn.turnId, at: turn.at, snippet: turn.snippet, cls: turn.cls, model: step.model }
    if (asked !== undefined) row.asked = asked
    if (step.sent !== undefined) row.sent = step.sent

    return row
  })
}

export type HubShown = { detail: string; tone: HubTone }

// "deep thinking · 3 of the last 5": the level the newest turn went at and how often the last few went at it. A
// count per level no longer fits the hub's 40 characters once each level is said in words. Nothing before a step.
export function hubOf(turns: readonly TurnRow[], mode: EffortMode): HubShown {
  if (mode === 'off') return { detail: words().off, tone: 'idle' }
  const sent = turns.filter(turn => turn.model !== '').slice(0, HUB_WINDOW)
  const latest = sent[0]
  if (latest === undefined) return { detail: '', tone: 'idle' }
  const head = effortText(latest.sent)
  const same = sent.filter(turn => effortText(turn.sent) === head).length
  const line = `${head} · ${words().sameIn(same, sent.length)}`

  return { detail: sent.length > 1 && [...line].length <= HUB_DETAIL_MAX ? line : head, tone: 'idle' }
}

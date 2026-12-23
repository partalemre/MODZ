import type { OutsideHelper } from '../types'
import { findingOf } from './finding'
import { baseName, oneLine } from './outside-live'
import type { LiveRun } from './outside-live'

// Dimi, the third worker outside Claude: a Claude Code process of its own on another model, whose runner keeps one
// small record per job, `<root>/<YYYYMMDD-HHMMSS-xxxx>/durum.json`, rewritten while the job runs. Off unless
// MODZ_DIMI_DIR names that root (outside-watch.ts): on every other machine nothing here is asked or read. This file
// only turns a record's text into a run; the field names are the record's own, in Turkish.

/** A job's folder: it begins with when the job started, so the names sort by time. */
export const DIMI_JOB = /^\d{8}-\d{6}-[\w-]+$/
export const DIMI_FILE = 'durum.json'
/** A record said to be at work but unchanged this long is quiet, and past the second one is shown no more. */
export const DIMI_QUIET_MS = 3 * 60_000
export const DIMI_GONE_MS = 10 * 60_000

const NAME_MAX = 24
const MAIN_TYPE = 'ana'
const STATES: Record<string, OutsideHelper['state']> = { calisiyor: 'working', tamam: 'done', hata: 'failed', kesildi: 'cut' }

type Raw = Record<string, unknown>
/** A record's facts as a run, its state not yet weighed against the clock. */
export type DimiRecord = Omit<LiveRun, 'state' | 'ending'> & { said: OutsideHelper['state'] }

const isRaw = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value)
const wordsOf = (value: unknown): string => (typeof value === 'string' ? value : '')
const numberOf = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0)
const saidOf = (value: unknown): OutsideHelper['state'] | undefined => (typeof value === 'string' && Object.hasOwn(STATES, value) ? STATES[value] : undefined)

// A full stop inside a word ("v1.2", "a.ts") ends no sentence: only one followed by a space or the end does.
const firstSentence = (text: string): string => /^.*?[.!?…](?=\s|$)/.exec(text.trim().split('\n')[0] ?? '')?.[0] ?? text.trim().split('\n')[0] ?? ''

// The first entry is the main agent itself. A sub-agent still said to be at work when the job itself is over was cut off with it.
function helpersOf(value: unknown, job: OutsideHelper['state']): OutsideHelper[] {
  return (Array.isArray(value) ? value : []).flatMap((raw: unknown, i): OutsideHelper[] => {
    if (i === 0 || !isRaw(raw) || raw.tip === MAIN_TYPE) return []
    const state = saidOf(raw.durum) ?? 'working'

    return [{
      id: wordsOf(raw.id) || String(i), name: oneLine(wordsOf(raw.ad), NAME_MAX), type: oneLine(wordsOf(raw.tip), NAME_MAX), task: oneLine(wordsOf(raw.aciklama)),
      steps: numberOf(raw.adim), state: state === 'working' && job !== 'working' ? 'cut' : state,
    }]
  })
}

/** A `durum.json`'s text as facts; undefined when it was caught half written or is no such record. */
export function dimiRecord(text: string): DimiRecord | undefined {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return undefined
  }
  if (!isRaw(raw)) return undefined
  const said = saidOf(raw.durum)
  const id = wordsOf(raw.id)
  const startedAt = numberOf(raw.basladi)
  const updatedAt = numberOf(raw.guncellendi)
  if (said === undefined || id === '' || startedAt === 0 || updatedAt === 0) return undefined
  const path = wordsOf(raw.klasor)
  const model = oneLine(wordsOf(raw.model), NAME_MAX * 2)
  const used = isRaw(raw.token) ? raw.token : {}
  const tokens = numberOf(used.girdi) + numberOf(used.cikti)
  const result = said === 'working' ? '' : findingOf(wordsOf(raw.sonuc))

  return {
    worker: 'dimi', id, startedBy: 'claude', task: oneLine(wordsOf(raw.etiket).trim() || firstSentence(wordsOf(raw.gorev))), now: oneLine(wordsOf(raw.son)), folder: baseName(path), path,
    startedAt, updatedAt, steps: numberOf(raw.adim), said, source: raw.kaynak === 'web' ? 'web' : 'worker', helpers: helpersOf(raw.ajanlar, said),
    ...(raw.mod === 'plan' ? { mode: 'plan' as const } : raw.mod === 'acceptEdits' ? { mode: 'edit' as const } : {}), ...(model === '' ? {} : { model }), ...(tokens === 0 ? {} : { tokens }), ...(result === '' ? {} : { result }),
  }
}

/** The record's run as it stands at `now`; undefined once it has said it works without a word for too long. */
export function dimiRun({ said, ...facts }: DimiRecord, now: number): LiveRun | undefined {
  if (said === 'failed' || said === 'cut') return { ...facts, state: 'done', ending: said }
  if (said === 'done') return { ...facts, state: 'done' }
  const still = now - facts.updatedAt
  if (still > DIMI_GONE_MS) return undefined

  return { ...facts, state: still > DIMI_QUIET_MS ? 'quiet' : 'working' }
}

/** MODZ_DIMI_DIR as a path: Windows' `%LOCALAPPDATA%` at its start filled in, '/' between folders, none at the end. */
export function dimiRoot(dir: string | undefined, localAppData: string | undefined): string {
  const path = (dir ?? '').trim().replace(/^%LOCALAPPDATA%/i, () => localAppData ?? '')

  return path.replaceAll('\\', '/').replace(/\/+$/, '')
}

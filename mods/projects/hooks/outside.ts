import type { JobCall } from './asks-jobs'
import { LIVE_MS } from './build'
import { plainOf } from './leftoff'
import { OWN_ORIGINATORS, SOL_ORIGINATOR } from './outside-codex'
import type { CodexRecord } from './outside-codex'
import type { NeonRow } from './outside-neon'
import type { ToolRecords } from './outside-read'
import type { HelperRun, OutsideChat } from '../types'

// The other tools' records joined to this mod's data. Neither store can say which project or request a job served, so
// the join starts from the Claude side: the call that started a job (asks-jobs.ts) is matched to the record it made,
// and the job is filed as a helper under the step that call served. A chat the owner held himself in another tool
// belongs to a project by the folder it worked in.

// `codex exec` writes its session_meta about 1-2 s after the call; two launches of one turn sit 7-13 s apart, so the
// nearest session after the call within this window is its own, each session matched once.
export const SOL_WINDOW_MS = 120_000
const EARLY_MS = 2000
// Antigravity's time is its conversation's last prompt: a job the owner continued later is still the same title.
const NEON_EARLY_MS = 60_000
const REPORT_MAX = 300
const TEXT_MAX = 600
const TITLE_MAX = 80
const PROMPT_HEAD = 60
const DESCRIPTION_MAX = 120

/** One page's matching: `claims` says which record each job was given, by job id ('' for none), so a record is never
 * given to two jobs; `solStarts` are the times of every Sol job the project's chats started. */
export type Matching = { records: ToolRecords; claims: Map<string, string>; solStarts: number[] }

export const newMatching = (records: ToolRecords, jobs: readonly JobCall[]): Matching =>
  ({ records, claims: new Map(), solStarts: jobs.filter(job => job.via === 'codex').map(job => msOf(job.at)) })

const msOf = (iso: string): number => Date.parse(iso) || 0
const clip = (text: string, max: number): string => (text.length > max ? `${text.slice(0, max - 1)}…` : text)
const oneLine = (text: string, max: number): string => clip(plainOf(text).replace(/\s+/g, ' ').trim(), max)
const firstLine = (text: string): string => text.split('\n').map(line => line.trim()).find(line => line !== '') ?? ''
const squeeze = (text: string): string => text.replace(/\s+/g, ' ').trim()
const trimSlash = (path: string): string => path.replace(/[\\/]+$/, '')
const expandHome = (path: string, home: string): string => (path.startsWith('~') && home !== '' ? `${home}${path.slice(1)}` : path)

/** True when `path` is `folder` or inside it. */
export function isInside(path: string, folder: string): boolean {
  const inner = trimSlash(path)
  const outer = trimSlash(folder)

  return outer !== '' && (inner === outer || inner.startsWith(`${outer}/`) || inner.startsWith(`${outer}\\`))
}

function isSamePrompt(job: JobCall, record: CodexRecord): boolean {
  const head = squeeze(job.prompt).slice(0, PROMPT_HEAD)
  const other = squeeze(record.prompt)

  return head !== '' && other !== '' && (other.startsWith(head) || head.startsWith(other.slice(0, PROMPT_HEAD)))
}

// A session started after a later job's call is that job's: a launch that never made one (it failed at once) is left
// unmatched rather than taking its successor's.
function pickSol(job: JobCall, matching: Matching, taken: ReadonlySet<string>): CodexRecord | undefined {
  const { records, solStarts } = matching
  const atMs = msOf(job.at)
  const isOwn = (startedMs: number): boolean => !solStarts.some(other => other > atMs && other <= startedMs + EARLY_MS)
  const dir = trimSlash(expandHome(job.dir, records.home))
  const score = (record: CodexRecord): [number, number, number] => [dir !== '' && trimSlash(record.cwd) === dir ? 0 : 1, isSamePrompt(job, record) ? 0 : 1, msOf(record.startedAt) - atMs]

  return records.codex
    .filter(record => record.originator === SOL_ORIGINATOR && !taken.has(record.id))
    .filter(record => { const gap = msOf(record.startedAt) - atMs; return gap >= -EARLY_MS && gap <= SOL_WINDOW_MS && isOwn(msOf(record.startedAt)) })
    .map(record => ({ record, key: score(record) }))
    .sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.key[2] - b.key[2])[0]?.record
}

function pickNeon(job: JobCall, records: ToolRecords, taken: ReadonlySet<string>): NeonRow | undefined {
  const atMs = msOf(job.at)

  return records.neon
    .filter(row => job.title !== '' && row.title === job.title && !taken.has(row.id) && msOf(row.inputAt) >= atMs - NEON_EARLY_MS)
    .sort((a, b) => Math.abs(msOf(a.inputAt) - atMs) - Math.abs(msOf(b.inputAt) - atMs))[0]
}

// What the command alone tells, for a job whose record was not found (yet).
function bare(job: JobCall, nowMs: number): HelperRun {
  return {
    id: job.id, description: job.description || job.hint, type: job.via === 'codex' ? 'sol' : 'neon', model: job.model, startedAt: job.at, ms: 0, tokens: 0, cacheRead: 0,
    usd: null, tools: 0, isFinished: nowMs - msOf(job.at) > LIVE_MS, notes: [], via: job.via,
  }
}

function solRun(job: JobCall, record: CodexRecord, nowMs: number): HelperRun {
  return {
    ...bare(job, nowMs), description: job.description || clip(firstLine(record.prompt), DESCRIPTION_MAX) || job.hint, model: record.model || job.model, startedAt: record.startedAt || job.at, ms: Math.max(0, msOf(record.last) - msOf(record.first)),
    tokens: record.tokens, cacheRead: record.cacheRead, tools: record.tools, isFinished: record.isComplete || nowMs - msOf(record.last) > LIVE_MS,
    report: oneLine(record.reply, REPORT_MAX),
  }
}

// Antigravity keeps no working time: the span from its last prompt to its last change also holds the owner looking at
// it later (75 minutes for an 8-step test on 2026-12-12), so `ms` stays 0.
function neonRun(job: JobCall, row: NeonRow, nowMs: number): HelperRun {
  const preview = row.preview.trim() === row.title.trim() ? '' : oneLine(row.preview, REPORT_MAX)

  return { ...bare(job, nowMs), startedAt: row.inputAt || job.at, steps: row.steps, isFinished: !row.isRunning, report: preview }
}

/** A job as a helper run, from the record it made when one is found. */
export function jobRun(job: JobCall, matching: Matching, nowMs: number): HelperRun {
  const { records, claims } = matching
  const taken = new Set([...claims].filter(([id]) => id !== job.id).map(([, record]) => record).filter(record => record !== ''))
  const had = claims.get(job.id)
  if (job.via === 'codex') {
    const record = had === undefined ? pickSol(job, matching, taken) : records.codex.find(one => one.id === had)
    claims.set(job.id, record?.id ?? '')

    return record === undefined ? bare(job, nowMs) : solRun(job, record, nowMs)
  }
  const row = had === undefined ? pickNeon(job, records, taken) : records.neon.find(one => one.id === had)
  claims.set(job.id, row?.id ?? '')

  return row === undefined ? bare(job, nowMs) : neonRun(job, row, nowMs)
}


// A chat's own threads (`source` subagent) are its helpers: their spend is counted in the chat they serve.
function codexChats(records: ToolRecords, folders: readonly string[]): OutsideChat[] {
  const children = new Map<string, CodexRecord[]>()
  for (const record of records.codex) if (record.source === 'subagent' && record.parent !== '') children.set(record.parent, [...(children.get(record.parent) ?? []), record])

  return records.codex
    .filter(record => OWN_ORIGINATORS.has(record.originator) && record.model !== '' && record.source !== 'subagent' && folders.some(folder => isInside(record.cwd, folder)))
    .map(record => {
      const all = [record, ...(children.get(record.id) ?? [])]

      return {
        id: `codex:${record.id}`, via: 'codex' as const, title: clip(records.titles.get(record.id) || firstLine(record.prompt), TITLE_MAX), first: record.first, last: record.last,
        model: record.model, tokens: all.reduce((sum, one) => sum + one.tokens, 0), steps: all.reduce((sum, one) => sum + one.tools, 0),
        prompt: clip(record.prompt, TEXT_MAX), reply: clip(record.reply, TEXT_MAX),
      }
    })
}

function neonChats(records: ToolRecords, folders: readonly string[]): OutsideChat[] {
  return records.neon
    .filter(row => row.folders.some(path => folders.some(folder => isInside(path, folder))))
    .map(row => ({
      id: `antigravity:${row.id}`, via: 'antigravity' as const, title: clip(row.title || firstLine(row.preview), TITLE_MAX), first: row.inputAt, last: row.modifiedAt || row.inputAt,
      model: '', tokens: null, steps: row.steps, prompt: clip(row.preview, TEXT_MAX), reply: '',
    }))
}

/** The chats the owner held himself in Codex or Antigravity inside a project's folders, newest first. */
export function outsideChats(records: ToolRecords, folders: readonly string[]): OutsideChat[] {
  return [...codexChats(records, folders), ...neonChats(records, folders)].sort((a, b) => b.last.localeCompare(a.last))
}

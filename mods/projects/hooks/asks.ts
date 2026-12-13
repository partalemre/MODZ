import { readRows } from './asks-awk'
import type { FileRows } from './asks-awk'
import { digestHelper, foldChildren, metaOf } from './asks-helpers'
import type { HelperDigest } from './asks-helpers'
import type { JobCall } from './asks-jobs'
import { digestChat } from './asks-turns'
import type { AskDraft, ChatDigest } from './asks-turns'
import { LIVE_MS } from './build'
import type { Io } from './collect'
import type { Lang } from './kit/lang'
import { jobRun, newMatching } from './outside'
import type { Matching } from './outside'
import { NO_RECORDS } from './outside-read'
import type { ToolRecords } from './outside-read'
import { isAgentFile, sessionOf } from './scan'
import type { Ask, FileSum, HelperRun } from '../types'

// A project's asks from all its chats, newest first. Each chat is read once per change of its files: the digests sit
// in memory and in `<own>/asks/<chat>.json`, so a fresh process starts warm and a refresh reads only the live chat.

export type AsksIo = Pick<Io, 'spawn' | 'read' | 'write'>
type Kept<T> = { stamp: string; digest: T }
type ChatCache = { version: number; lang: Lang; main: Kept<ChatDigest> | null; helpers: Record<string, Kept<HelperDigest>> }
// `jobs`/`matchedJobs`: the Sol and Neon jobs the chats started, and how many were found in their tool's records.
export type AsksRead = { asks: Ask[]; unreadChats: number; dropped: Record<string, number>; helpers: number; unmatched: number; jobs: number; matchedJobs: number }

// 2: app-command prompts dropped, pasted text unwrapped, follows for turns with no plan. 3: helper answers counted
// once across a chain, app turns end a turn, steps across a wait unmeasured. 4: a step's time is the chat's working
// time, a turn ends at an answer's stop_reason. 5: time counts only while a turn runs, for steps, asks and helpers.
// 6: a silent gap over the stall limit counts for nothing (2026-12-09). 7: Sol and Neon jobs started by a chat's or a
// helper's Bash calls are kept, to be filed as helpers (2026-12-13). 8: an answer's calls to an advisor model are
// counted in its tokens and price (2026-12-13).
const VERSION = 8
const JSONL = '.jsonl'
// The engine refuses a write over 4 MiB; a non-ASCII letter takes two bytes (collect.ts FILE_MAX_CHARS).
const CACHE_MAX_CHARS = 3_500_000
const memory = new Map<string, ChatCache>()

const isLiveFile = (file: FileSum, nowMs: number): boolean => nowMs - file.mtimeMs < LIVE_MS
// A live chat's last turn is read as unfinished, so the mark is part of its stamp: it is read again once it stops.
const mainStamp = (file: FileSum, nowMs: number): string => `${file.size}:${file.mtimeMs}:${isLiveFile(file, nowMs)}`
const helperStamp = (file: FileSum): string => `${file.size}:${file.mtimeMs}`
const cachePath = (own: string, chat: string): string => `${own}/asks/${chat}.json`

async function loadCache(io: AsksIo, own: string, spec: { chat: string; lang: Lang }): Promise<ChatCache> {
  const held = memory.get(spec.chat)
  if (held !== undefined && held.lang === spec.lang) return held
  const text = await io.read(cachePath(own, spec.chat)).catch(() => '')
  try {
    const parsed = JSON.parse(text) as ChatCache
    if (parsed.version === VERSION && parsed.lang === spec.lang) return parsed
  } catch {
    // No cache yet, or one from another version: the chat is read in full.
  }

  return { version: VERSION, lang: spec.lang, main: null, helpers: {} }
}

async function saveCache(io: AsksIo, own: string, spec: { chat: string; cache: ChatCache }): Promise<void> {
  memory.set(spec.chat, spec.cache)
  const text = JSON.stringify(spec.cache)
  // Over the engine's limit the chat stays cached in memory only, and a fresh process reads it again.
  if (text.length <= CACHE_MAX_CHARS) await io.write(cachePath(own, spec.chat), text).catch(() => undefined)
}

type Chat = { main: FileSum; helpers: FileSum[] }
// `tools`: the other tools' records (outside-read.ts) the Sol/Neon jobs are matched to; none read, none matched.
type ReadSpec = { own: string; lang: Lang; nowMs: number; tools?: ToolRecords }

async function helperOf(io: AsksIo, rows: FileRows): Promise<HelperDigest> {
  const meta = metaOf(await io.read(`${rows.path.slice(0, -JSONL.length)}.meta.json`).catch(() => ''))

  return digestHelper(rows, meta)
}

// Brings one chat's digests up to date; false when its own transcript could not be read.
async function refreshChat(io: AsksIo, chat: Chat, spec: ReadSpec): Promise<{ cache: ChatCache; isRead: boolean }> {
  const id = sessionOf(chat.main.path)
  const cache = await loadCache(io, spec.own, { chat: id, lang: spec.lang })
  const isMainStale = cache.main?.stamp !== mainStamp(chat.main, spec.nowMs)
  const staleHelpers = chat.helpers.filter(file => cache.helpers[file.path]?.stamp !== helperStamp(file))
  const known = new Set(chat.helpers.map(file => file.path))
  const isGone = Object.keys(cache.helpers).some(path => !known.has(path))
  if (!isMainStale && staleHelpers.length === 0 && !isGone) return { cache, isRead: true }
  const read = await readRows(io, [...(isMainStale ? [chat.main.path] : []), ...staleHelpers.map(file => file.path)])
  const byPath = new Map(read.map(rows => [rows.path, rows]))
  const helpers: ChatCache['helpers'] = {}
  for (const file of chat.helpers) {
    const rows = byPath.get(file.path)
    const kept = cache.helpers[file.path]
    if (rows !== undefined) helpers[file.path] = { stamp: helperStamp(file), digest: await helperOf(io, rows) }
    else if (kept !== undefined) helpers[file.path] = kept
  }
  const mainRows = byPath.get(chat.main.path)
  const main = mainRows === undefined ? cache.main : { stamp: mainStamp(chat.main, spec.nowMs), digest: digestChat(mainRows, { chat: id, lang: spec.lang, isLive: isLiveFile(chat.main, spec.nowMs) }) }
  const next = { ...cache, main, helpers }
  await saveCache(io, spec.own, { chat: id, cache: next })

  return { cache: next, isRead: !isMainStale || mainRows !== undefined }
}

function runOf(helper: HelperDigest, file: FileSum | undefined, nowMs: number): HelperRun {
  const { first, last: _last, meta, answers: _answers, jobs: _jobs, ...rest } = helper
  const isFinished = meta.isFinished || file === undefined || !isLiveFile(file, nowMs)

  return { ...rest, startedAt: first, isFinished }
}

type Counts = { helpers: number; unmatched: number }
type Assembly = { chat: Chat; cache: ChatCache; nowMs: number; counts: Counts; matching: Matching }

// Each Sol/Neon job as a helper run, matched to its tool's record.
const jobRuns = (jobs: readonly JobCall[], spec: Assembly): HelperRun[] => jobs.map(job => jobRun(job, spec.matching, spec.nowMs))

// The chat's drafts with their helpers put in: a helper id the chat's calls never named (an older helper with no meta
// file) is counted as unmatched and left out. A job a helper started (a courier running Sol) is filed right after it;
// one the chat started itself is filed by its own id, as a helper is by its call's.
function assemble(spec: Assembly): Ask[] {
  const drafts = spec.cache.main?.digest.asks ?? []
  const files = new Map(spec.chat.helpers.map(file => [file.path, file]))
  const byPath = Object.entries(spec.cache.helpers)
  const folded = foldChildren(byPath.map(([, kept]) => kept.digest))
  const pathOf = new Map(byPath.map(([path, kept]) => [kept.digest.id, path]))
  const byCall = new Map<string, HelperRun[]>(folded.map(helper => [helper.meta.toolUseId, [runOf(helper, files.get(pathOf.get(helper.id) ?? ''), spec.nowMs), ...jobRuns(helper.jobs, spec)]]))
  for (const run of jobRuns(spec.cache.main?.digest.jobs ?? [], spec)) byCall.set(run.id, [run])
  const used = new Set(drafts.flatMap(draft => draft.helperUses))
  spec.counts.helpers += folded.length
  spec.counts.unmatched += folded.filter(helper => !used.has(helper.meta.toolUseId)).length
  const idOf = (call: string): string[] => (byCall.get(call) ?? []).map(run => run.id)
  const isLive = isLiveFile(spec.chat.main, spec.nowMs)

  return drafts.map((draft: AskDraft, index): Ask => {
    const { helperUses, looseUses, ...rest } = draft

    return {
      ...rest,
      chatTitle: spec.chat.main.title,
      lists: draft.lists.map(list => ({ ...list, steps: list.steps.map(step => ({ ...step, helpers: step.helpers.flatMap(idOf) })) })),
      helpers: helperUses.flatMap(call => byCall.get(call) ?? []),
      looseHelpers: looseUses.flatMap(idOf),
      isLive: isLive && index === drafts.length - 1,
    }
  })
}

function chatsOf(files: readonly FileSum[]): Chat[] {
  const helpers = new Map<string, FileSum[]>()
  for (const file of files) if (isAgentFile(file.path)) helpers.set(sessionOf(file.path), [...(helpers.get(sessionOf(file.path)) ?? []), file])

  return files.filter(file => !isAgentFile(file.path)).sort((a, b) => a.first.localeCompare(b.first)).map(main => ({ main, helpers: helpers.get(sessionOf(main.path)) ?? [] }))
}

/** Every ask in these transcripts, newest first. A resumed chat copies the lines of the one it resumes: an ask is
 * kept once, in the chat that holds it first. */
export async function readAsks(io: AsksIo, spec: ReadSpec & { files: readonly FileSum[] }): Promise<AsksRead> {
  const out: AsksRead = { asks: [], unreadChats: 0, dropped: {}, helpers: 0, unmatched: 0, jobs: 0, matchedJobs: 0 }
  const seen = new Set<string>()
  const read: { chat: Chat; cache: ChatCache }[] = []
  for (const chat of chatsOf(spec.files)) {
    const { cache, isRead } = await refreshChat(io, chat, spec)
    if (!isRead) out.unreadChats += 1
    for (const [why, count] of Object.entries(cache.main?.digest.dropped ?? {})) out.dropped[why] = (out.dropped[why] ?? 0) + count
    read.push({ chat, cache })
  }
  // Every job of the project is known before any is matched: a record goes to the last job started before it.
  const jobs = read.flatMap(({ cache }) => [...(cache.main?.digest.jobs ?? []), ...Object.values(cache.helpers).flatMap(kept => kept.digest.jobs)])
  const matching = newMatching(spec.tools ?? NO_RECORDS, jobs)
  for (const { chat, cache } of read) {
    for (const ask of assemble({ chat, cache, nowMs: spec.nowMs, counts: out, matching })) {
      const key = `${ask.at}|${ask.id.split(':').at(-1)}`
      if (seen.has(key)) continue
      seen.add(key)
      out.asks.push(ask)
    }
  }
  out.asks.sort((a, b) => b.at.localeCompare(a.at))
  const filed = new Set(out.asks.flatMap(ask => ask.helpers).filter(run => run.via !== undefined).map(run => run.id))
  out.jobs = filed.size
  out.matchedJobs = [...filed].filter(id => (matching.claims.get(id) ?? '') !== '').length

  return out
}

import { expect, test } from 'claude-code/testing'

import { dayKey, EMPTY_LOG, hashOf } from '../hooks/past-log'
import { scanLog } from '../hooks/past-scan'
import { PANE, start, store, stubSession } from './stubs'

// The second review of the history read: a failed read never moves on, a rewritten file is read again, no line a
// read has not counted is dropped, helpers of an older chat are still found, two engines never roll the log back,
// a refused sh falls back to whole reads, a time zone change counts nothing twice, and an old bundle's value never
// mixes with the new one. The real sh, dd, head and awk were run by hand on the same cases (codex-repro.ts).

const HOUR_MS = 3_600_000
const DAY_MS = 86_400_000
const ROOT = '/home/me/.claude/projects'
const PROJECT = `${ROOT}/-work`
const MAIN = `${PROJECT}/s1.jsonl`
const HELPER = `${PROJECT}/s1/subagents/agent-x.jsonl`
const NOW = Date.parse('2026-10-29T12:00:00Z')
// What the reader is handed per file: start, length, check length, check hash, path.
const PER_FILE = 5
const ARGS_FROM = 5

type Disk = Record<string, { size: number; mtimeMs: number }>
type Said = (path: string, run: { start: number; check: number; hash: number }) => { rows?: string[]; end?: string }
type Run = { path: string; start: number; length: number; check: number; hash: number }

const row = (id: string, atMs: number, path = MAIN) =>
  `${path}\t${JSON.stringify({ model: 'claude-opus-5-5', id, timestamp: new Date(atMs).toISOString(), usage: { input_tokens: 5, output_tokens: 6 } })}`

function stubIo(disk: Disk, said: Said, over: { refuseSh?: boolean } = {}) {
  const runs: Run[][] = []
  const awkRuns: string[] = []
  const list = async (dir: string) => {
    const inside = Object.entries(disk).filter(([path]) => path.startsWith(`${dir}/`)).map(([path, stat]) => [path.slice(dir.length + 1), stat] as const)
    const names = new Map<string, any>()
    for (const [rest, stat] of inside) {
      const [name = '', ...deeper] = rest.split('/')
      names.set(name, deeper.length > 0 ? { name, kind: 'dir', size: 0, mtimeMs: 0 } : { name, kind: 'file', ...stat })
    }
    if (dir === ROOT) return [{ name: '-work', kind: 'dir', size: 0, mtimeMs: 0 }]
    if (names.size === 0) throw new Error(`ENOENT ${dir}`)

    return [...names.values()]
  }
  const streamOf = (text: string, code = 0) => Object.assign((async function* () { yield { stream: 'stdout', text } })(), { result: Promise.resolve({ code }) })
  const spawn = (argv: readonly string[]) => {
    if (argv[0] === 'awk') {
      const path = argv.at(-1) ?? ''
      awkRuns.push(path)
      const { rows = [] } = said(path, { start: 0, check: 0, hash: 0 })

      return streamOf([...rows, `\t${path}\t${disk[path]?.size ?? 0}\t0`].join('\n') + '\n')
    }
    if (over.refuseSh) throw new Error('spawn sh refused')
    const args = argv.slice(ARGS_FROM)
    const files: Run[] = []
    for (let index = 0; index < args.length; index += PER_FILE) {
      const [start, length, check, hash, path = ''] = args.slice(index, index + PER_FILE)
      files.push({ path, start: Number(start), length: Number(length), check: Number(check), hash: Number(hash) })
    }
    runs.push(files)
    const text = files.map(file => {
      const size = disk[file.path]?.size ?? 0
      const { rows = [], end = `${size}\t5\t${Math.min(size, 1024)}` } = said(file.path, file)

      return [...rows, `\t${file.path}\t${end}`].join('\n')
    })

    return streamOf(`${text.join('\n')}\n`)
  }

  return { io: { list, spawn }, runs, awkRuns }
}

const total = (log: { days: Record<string, { tokens: number }> }) => Object.values(log.days).reduce((sum, day) => sum + day.tokens, 0)

test('a file the reader could not read whole (gone, refused, cut short) keeps its place, and the read time stays', async () => {
  const disk: Disk = { [MAIN]: { size: 100, mtimeMs: NOW } }
  const first = await scanLog(stubIo(disk, () => ({ rows: [row('msg_a', NOW)] })).io, { root: ROOT, log: EMPTY_LOG, nowMs: NOW })
  disk[MAIN] = { size: 200, mtimeMs: NOW + HOUR_MS }
  const failed = await scanLog(stubIo(disk, () => ({ end: 'ERR' })).io, { root: ROOT, log: first, nowMs: NOW + 2 * HOUR_MS })

  expect(failed.files[MAIN]).toEqual(first.files[MAIN])
  expect(failed.at).toBe(first.at)
})

test('a file is checked against the bytes before where it stopped, and read again from the start when they differ', async () => {
  const disk: Disk = { [MAIN]: { size: 100, mtimeMs: NOW } }
  const first = await scanLog(stubIo(disk, () => ({ rows: [row('msg_a', NOW)], end: '100\t777\t100' })).io, { root: ROOT, log: EMPTY_LOG, nowMs: NOW })
  disk[MAIN] = { size: 150, mtimeMs: NOW + 60_000 }
  const rewritten = stubIo(disk, (_, run) => (run.check > 0 ? { end: '-1' } : { rows: [row('msg_b', NOW + 30_000), row('msg_c', NOW + 40_000)], end: '150\t9\t150' }))
  const second = await scanLog(rewritten.io, { root: ROOT, log: first, nowMs: NOW + 120_000 })

  expect(rewritten.runs.map(files => files.map(({ start, check, hash }) => [start, check, hash]))).toEqual([[[0, 100, 777]], [[0, 0, 0]]])
  expect(total(second)).toBe(33)
})

test('a line written into a file already read counts on its own day, however old its date', async () => {
  const disk: Disk = { [MAIN]: { size: 100, mtimeMs: NOW } }
  const first = await scanLog(stubIo(disk, () => ({ rows: [row('msg_a', NOW)] })).io, { root: ROOT, log: EMPTY_LOG, nowMs: NOW })
  disk[MAIN] = { size: 160, mtimeMs: NOW + 60_000 }
  const second = await scanLog(stubIo(disk, () => ({ rows: [row('msg_late', NOW - 16 * HOUR_MS)] })).io, { root: ROOT, log: first, nowMs: NOW + 300_000 })

  expect(total(second)).toBe(22)
  expect(second.days[dayKey(NOW - 16 * HOUR_MS)]?.tokens).toBe(11)
})

test('a new file copying replies a read already counted adds nothing: old ones by their date, recent ones by id', async () => {
  const disk: Disk = { [MAIN]: { size: 100, mtimeMs: NOW } }
  const first = await scanLog(stubIo(disk, () => ({ rows: [row('msg_old', NOW - 5 * DAY_MS), row('msg_new', NOW - 60_000)] })).io, { root: ROOT, log: EMPTY_LOG, nowMs: NOW })
  const later = await scanLog(stubIo(disk, () => ({})).io, { root: ROOT, log: { ...first, at: NOW + DAY_MS }, nowMs: NOW + DAY_MS })
  disk[`${PROJECT}/fork.jsonl`] = { size: 300, mtimeMs: NOW + DAY_MS + 60_000 }
  const forked = await scanLog(stubIo(disk, path => (path.endsWith('fork.jsonl') ? { rows: [row('msg_old', NOW - 5 * DAY_MS, path), row('msg_mine', NOW + DAY_MS + 30_000, path)] } : {})).io, { root: ROOT, log: later, nowMs: NOW + DAY_MS + HOUR_MS })

  expect(total(forked)).toBe(33)
})

test('the helper of a chat whose own file went quiet before the last read is still read', async () => {
  const disk: Disk = { [MAIN]: { size: 100, mtimeMs: NOW - 3 * HOUR_MS }, [HELPER]: { size: 50, mtimeMs: NOW - 60_000 } }
  const first = await scanLog(stubIo(disk, path => ({ rows: [row(path === MAIN ? 'msg_a' : 'msg_h1', NOW - 3 * HOUR_MS, path)] })).io, { root: ROOT, log: EMPTY_LOG, nowMs: NOW })
  disk[HELPER] = { size: 90, mtimeMs: NOW + HOUR_MS }
  const second = await scanLog(stubIo(disk, path => (path === HELPER ? { rows: [row('msg_h2', NOW + HOUR_MS, path)] } : {})).io, { root: ROOT, log: first, nowMs: NOW + 2 * HOUR_MS })

  expect(total(second)).toBe(33)
})

test('a reply already counted counts once even when a time zone change files it under another day', async () => {
  const disk: Disk = { [MAIN]: { size: 100, mtimeMs: NOW } }
  const first = await scanLog(stubIo(disk, () => ({ rows: [row('msg_z', NOW)] })).io, { root: ROOT, log: EMPTY_LOG, nowMs: NOW })
  // The same reply, as another zone files it: its id under the day before.
  const shifted = { ...first, days: { [dayKey(NOW - DAY_MS)]: { tokens: 11, cache: 0, models: { 'claude-opus-5-5': 1 }, sessions: [hashOf('s1')], seen: [hashOf('msg_z')] } } }
  disk[MAIN] = { size: 200, mtimeMs: NOW + 60_000 }
  const second = await scanLog(stubIo(disk, () => ({ rows: [row('msg_z', NOW)] })).io, { root: ROOT, log: { ...shifted, files: {} }, nowMs: NOW + 120_000 })

  expect(total(second)).toBe(11)
})

test('a refused sh falls back to reading each changed file whole with awk alone', async () => {
  const disk: Disk = { [MAIN]: { size: 100, mtimeMs: NOW } }
  const notes: string[] = []
  const { io, awkRuns } = stubIo(disk, () => ({ rows: [row('msg_a', NOW)] }), { refuseSh: true })
  const log = await scanLog({ ...io, note: (text: string) => notes.push(text) }, { root: ROOT, log: EMPTY_LOG, nowMs: NOW })

  expect(awkRuns).toEqual([MAIN])
  expect(total(log)).toBe(11)
  expect(notes.length).toBe(1)
})

// The engine beneath: the transcripts, a reader that prints `rows`, and a store another engine may write into.
function engine(on: any, spec: { now: number; onRead?: () => void }) {
  on('classic.SessionStart', () => ({}))
  on('store.delete', (_: any, e: any) => (delete store.saved[e.key], { value: undefined }))
  on('fs.list', (_: any, e: any) => ({ value: e.path === ROOT ? [{ name: '-work', kind: 'dir', size: 0, mtimeMs: 0, isLink: false }] : [{ name: 's1.jsonl', kind: 'file', size: 10, mtimeMs: spec.now, isLink: false }] }))
  on('process.spawn', async function* () {
    spec.onRead?.()
    yield { stream: 'stdout', text: `${row('msg_1', spec.now)}\n\t${MAIN}\t10\t1\t10\n` }

    return { value: { code: 0, signal: null } }
  })
}

async function openAndRead($: any, clock: any) {
  await start($, 'terminal')
  await $.classic.SessionStart({ source: 'startup', transcript_path: MAIN })
  await $.command.run({ command: 'hud', args: 'full' })
  await $.ui.mount({ ...PANE, surface: 'terminal' })
  for (let tick = 0; tick < 5; tick++) await clock.advance(1)
}

const LOG_KEY = 'hud-pro.days'
const OLD_KEY = 'hud-pro.past'

test('a newer log another engine wrote while this one read is kept, not overwritten with an older one', async ($: any, on: any) => {
  const clock = stubSession(on)
  const newer = { version: 3, at: clock.now() + DAY_MS, days: { [dayKey(clock.now())]: { tokens: 999, cache: 0, models: {}, sessions: [], seen: [] } }, files: {} }
  engine(on, { now: clock.now(), onRead: () => (store.saved[LOG_KEY] = newer) })
  await openAndRead($, clock)

  expect(store.saved[LOG_KEY]).toEqual(newer)
  expect(store.writes.filter(write => write.key === LOG_KEY || write.key === OLD_KEY)).toEqual([])
})

test('the old value is brought over once into a key of its own and removed; the old key is never written', async ($: any, on: any) => {
  const clock = stubSession(on)
  const day = dayKey(clock.now() - 3 * DAY_MS)
  store.saved[OLD_KEY] = { version: 2, at: clock.now() - HOUR_MS, days: { [day]: { tokens: 500, cache: 0, models: { 'claude-opus-5-5': 2 }, sessions: ['x'], seen: ['a', 'b'] } }, files: {} }
  engine(on, { now: clock.now() })
  await openAndRead($, clock)

  expect(store.saved[OLD_KEY]).toBeUndefined()
  expect((store.saved[LOG_KEY] as any)?.days[day]?.tokens).toBe(500)
  expect(store.writes.some(write => write.key === OLD_KEY)).toBe(false)
})

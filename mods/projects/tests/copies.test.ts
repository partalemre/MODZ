import { expect, test } from 'claude-code/testing'

import { growProjects, spent } from '../hooks/build'
import { fitIds, withIds, withoutCopies, withoutIds } from '../hooks/copies'
import { FILE_MAX_CHARS } from '../hooks/collect'
import { parseOutput, scanFiles } from '../hooks/scan'
import type { ScanEntry, ScanIo } from '../hooks/scan'
import type { FileSum } from '../types'

const NOW = Date.parse('2026-11-20T12:00:00.000Z')
const roots = new Map([['/w/app', { root: '/w/app', isGit: true, isOnDisk: true }]])
const reply = { model: 'opus', hour: '2026-11-19T10', input: 0, cacheWrite: 1000, cacheRead: 5, output: 100 }
const file = (over: Partial<FileSum>): FileSum => ({
  path: '/c/projects/x/a.jsonl', size: 1, mtimeMs: 0, cwd: '/w/app', title: '', first: '2026-11-01T10:00:00.000Z', last: '2026-11-19T10:00:00.000Z', tools: 0,
  models: { opus: { input: 0, cacheWrite: 1000, cacheRead: 5, output: 100, replies: 1 } }, hours: { '2026-11-19T10': 1100 }, ids: 'msg_one', ...over,
})

test('the last 7 days count each answer by the hour it was written, not by the chat\'s last line', () => {
  const long = file({
    models: { opus: { input: 0, cacheWrite: 9000, cacheRead: 0, output: 1000, replies: 2 } },
    hours: { '2026-11-01T10': 9000, '2026-11-19T10': 1000 },
  })
  const project = growProjects([long], { roots, nowMs: NOW }).get('/w/app')
  expect(spent(project?.tokens ?? { input: 0, cacheWrite: 0, cacheRead: 0, output: 0 })).toBe(10_000)
  expect(project?.week).toBe(1000)
})

test('an answer a resumed chat copied into its own file counts once, in the chat that wrote it', () => {
  const original = file({ ids: 'msg_one' })
  const copy = file({
    path: '/c/projects/x/b.jsonl', mtimeMs: 5, ids: 'msg_one msg_two', copied: { '/c/projects/x/a.jsonl': { msg_one: reply } },
    models: { opus: { input: 0, cacheWrite: 1500, cacheRead: 5, output: 150, replies: 2 } }, hours: { '2026-11-19T10': 1100, '2026-11-19T11': 550 },
  })
  const files = withoutCopies([copy, original])
  const project = growProjects(files, { roots, nowMs: NOW }).get('/w/app')
  expect(spent(project?.tokens ?? { input: 0, cacheWrite: 0, cacheRead: 0, output: 0 })).toBe(1650)
  expect(project?.tokens.cacheRead).toBe(5)
  expect(project?.week).toBe(1650)
  expect(files.find(one => one.path.endsWith('b.jsonl'))?.models.opus).toEqual({ input: 0, cacheWrite: 500, cacheRead: 0, output: 50, replies: 1 })
  // The engine cleared the older transcript: the copy is now the only one, and counts.
  expect(withoutCopies([copy])[0]?.models.opus?.cacheWrite).toBe(1500)
})

test('the scan output gives each answer\'s hour and short id, and a cut row is left out', () => {
  const rows = [
    'F\t/a/s.jsonl\t/w\tTitle\t2026\t2027\t3',
    'R\t/a/s.jsonl\tmsg_01ABCDEFGHJK\topus\t2026-11-19T10\t1\t2\t3\t4',
    'R\t/a/s.jsonl\tmsg_02ABCDEFGHJX\topus\t2026-11-19T11\t1\t2\t3\t4',
    'R\t/a/s.jsonl\tmsg_x\t<synthetic>\t2026-11-19T11\t9\t9\t9\t9',
    'R\t/a/s.jsonl\tcut',
  ].join('\n')
  const sum = parseOutput(rows).get('/a/s.jsonl')
  expect(sum?.models).toEqual({ opus: { input: 2, cacheWrite: 4, cacheRead: 6, output: 8, replies: 2 } })
  expect(sum?.hours).toEqual({ '2026-11-19T10': 7, '2026-11-19T11': 7 })
  expect(sum?.ids).toBe('EFGHJK EFGHJX')
})

const entry = (name: string, kind: string, size = 1): ScanEntry => ({ name, kind, size, mtimeMs: 1 })
const awkOf = (rows: Record<string, string>): ScanIo['spawn'] => argv => {
  const text = argv.slice(2).map(path => rows[path] ?? '').join('')

  return Object.assign((async function* () { yield { stream: 'stdout', text } })(), { result: Promise.resolve({ code: 0 }) })
}

test('a summary kept from before answers were dated is read again, and a copy keeps the counts it shares', async () => {
  const io: ScanIo = {
    list: async dir => (dir === '/r' ? [entry('p', 'dir')] : dir === '/r/p' ? [entry('a.jsonl', 'file'), entry('b.jsonl', 'file')] : []),
    read: async () => '',
    spawn: awkOf({
      '/r/p/a.jsonl': 'F\t/r/p/a.jsonl\t/w\t\t\t\t0\nR\t/r/p/a.jsonl\tmsg_one\topus\t2026-11-19T10\t0\t1000\t5\t100\n',
      '/r/p/b.jsonl': 'F\t/r/p/b.jsonl\t/w\t\t\t\t0\nR\t/r/p/b.jsonl\tmsg_one\topus\t2026-11-19T10\t0\t1000\t5\t100\nR\t/r/p/b.jsonl\tmsg_two\topus\t2026-11-19T11\t0\t500\t0\t50\n',
    }),
  }
  const old = { path: '/r/p/a.jsonl', size: 1, mtimeMs: 1, cwd: '/w', title: '', first: '', last: '', tools: 0, models: {} }
  const sums = await scanFiles(io, '/r', { '/r/p/a.jsonl': old })
  expect(sums['/r/p/a.jsonl']?.ids).toBe('sg_one')
  expect(sums['/r/p/b.jsonl']?.copied).toEqual({ '/r/p/a.jsonl': { sg_one: reply } })
  expect(sums['/r/p/a.jsonl']?.copied).toBeUndefined()
})

// A history half again as long as a heavy user's today: 4500 transcripts of 60 answers, three hours each.
const history = (): Record<string, FileSum> => Object.fromEntries(Array.from({ length: 4500 }, (_, index) => {
  const path = `/Users/someone/.claude/projects/-Users-someone-Projects-some-project-${index % 40}/${String(index).padStart(8, '0')}-4d64-44ae-b55f-175174532557.jsonl`
  const ids = Array.from({ length: 60 }, (_, at) => `${index}${at}`.padStart(6, 'x').slice(-6)).join(' ')
  const model = { input: 12_345, cacheWrite: 1_234_567, cacheRead: 98_765_432, output: 123_456, replies: 60 }
  const sum = file({ path, cwd: '/Users/someone/Projects/some-project', title: 'Fix the Windows reader and its tests', last: new Date(Date.UTC(2026, 0, 1) + index * 3_600_000).toISOString(), ids, models: { opus: model }, hours: { '2026-11-19T10': 1, '2026-11-19T11': 2, '2026-11-19T12': 3 } })

  return [path, sum]
}))

const bytes = (text: string): number => new TextEncoder().encode(text).length
const MIB4 = 4 * 1024 * 1024

test('a long history\'s cache is kept in two files, each under the engine\'s 4 MiB limit', () => {
  const files = history()
  expect(bytes(JSON.stringify({ files, leftOff: {} }))).toBeGreaterThan(MIB4)
  const ids = fitIds(files, FILE_MAX_CHARS)
  expect(ids.dropped).toBe(0)
  expect(bytes(ids.text)).toBeLessThan(MIB4)
  expect(bytes(JSON.stringify({ files: withoutIds(files), leftOff: {} }))).toBeLessThan(MIB4)
  // Held as text: 4,500 summaries compared one value at a time take most of a second.
  expect(JSON.stringify(withIds(withoutIds(files), JSON.parse(ids.text) as Record<string, string>)) === JSON.stringify(files)).toBe(true)
})

test('past the limit the oldest transcripts lose their ids, and are not read again for it', () => {
  const files = history()
  const ids = fitIds(files, 100_000)
  expect(ids.text.length).toBeLessThanOrEqual(100_000)
  expect(ids.dropped).toBeGreaterThan(0)
  const back = withIds(withoutIds(files), JSON.parse(ids.text) as Record<string, string>)
  const byAge = Object.values(back).sort((a, b) => Date.parse(a.last) - Date.parse(b.last))
  expect(byAge[0]?.ids).toBe('')
  expect(byAge.at(-1)?.ids).not.toBe('')
  // A summary from before hours and ids were kept stays without ids, so the scan reads it again.
  const { hours: _hours, ids: _ids, ...old } = file({})
  expect(withIds({ [old.path]: old }, {})[old.path]?.ids).toBeUndefined()
})

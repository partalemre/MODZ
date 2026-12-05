import { expect, test } from 'claude-code/testing'

import { growProjects, spent } from '../hooks/build'
import { withoutCopies } from '../hooks/copies'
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
    path: '/c/projects/x/b.jsonl', mtimeMs: 5, ids: 'msg_one msg_two', shared: { msg_one: reply },
    models: { opus: { input: 0, cacheWrite: 1500, cacheRead: 5, output: 150, replies: 2 } }, hours: { '2026-11-19T10': 1100, '2026-11-19T11': 550 },
  })
  const files = withoutCopies([copy, original])
  const project = growProjects(files, { roots, nowMs: NOW }).get('/w/app')
  expect(spent(project?.tokens ?? { input: 0, cacheWrite: 0, cacheRead: 0, output: 0 })).toBe(1650)
  expect(project?.tokens.cacheRead).toBe(5)
  expect(project?.week).toBe(1650)
  expect(files.find(one => one.path.endsWith('b.jsonl'))?.models.opus).toEqual({ input: 0, cacheWrite: 500, cacheRead: 0, output: 50, replies: 1 })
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
  expect(sum?.ids).toBe('CDEFGHJK CDEFGHJX')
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
  expect(sums['/r/p/a.jsonl']?.ids).toBe('msg_one')
  expect(sums['/r/p/b.jsonl']?.shared).toEqual({ msg_one: reply })
  expect(sums['/r/p/a.jsonl']?.shared).toEqual({ msg_one: reply })
})

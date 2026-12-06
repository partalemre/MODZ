import { expect, test } from 'claude-code/testing'

import { scanFiles } from '../hooks/scan'
import type { ScanEntry, ScanIo } from '../hooks/scan'
import { liveFiles } from '../hooks/scan-delta'

// A live transcript read on from where the last read stopped: the second read running reads it whole once more to
// learn its end, each later one only the new bytes, and the summary is the one a whole read gives. The real sh, tail,
// head and awk were checked against whole reads by hand (incremental equals whole over six growth steps); here the
// rows they print stand in for them.

const PATH = '/r/p/a.jsonl'
const row = (id: string, output: number) => `R\t${PATH}\tmsg_${id}\topus\t2026-12-06T10\t1\t10\t100\t${output}\n`
const facts = (title: string, tools: number) => `F\t${PATH}\t/w\t${title}\t2026-12-06T10:00:00.000Z\t2026-12-06T10:09:00.000Z\t${tools}\n`

function world() {
  const file = { size: 100, mtimeMs: 1 }
  const runs: string[][] = []
  let out: string | ((argv: readonly string[]) => string) = ''
  const io: ScanIo = {
    list: async dir => (dir === '/r' ? [{ name: 'p', kind: 'dir', size: 0, mtimeMs: 0 }] : dir === '/r/p' ? [{ name: 'a.jsonl', kind: 'file', ...file } as ScanEntry] : []),
    read: async () => '',
    spawn: argv => {
      runs.push([...argv])
      const text = typeof out === 'string' ? out : out(argv)

      return Object.assign((async function* () { yield { stream: 'stdout', text } })(), { result: Promise.resolve({ code: 0 }) })
    },
    live: liveFiles(),
  }
  const grow = (size: number, text: typeof out) => {
    file.size = size
    file.mtimeMs += 1
    out = text
  }

  return { io, runs, grow }
}

test('a file that keeps changing is read on from its last whole line, its answers merged by id', async () => {
  const { io, runs, grow } = world()
  grow(100, facts('first', 1) + row('aaaaaa', 5))
  const one = await scanFiles(io, '/r', {})
  expect(runs[0]?.[0]).toBe('awk')

  grow(160, `${facts('first', 1) + row('aaaaaa', 5) + row('bbbbbb', 1)}O\t${PATH}\t150\n`)
  const two = await scanFiles(io, '/r', one)
  expect(runs[1]?.slice(0, 2)).toEqual(['sh', '-c'])
  expect(runs[1]?.slice(5, 9)).toEqual(['0', '160', '0', PATH])

  // The new bytes: answer b finished (its last usage replaces the first), answer c, a custom title, one more tool.
  grow(300, `${facts('mine', 2) + row('bbbbbb', 70) + row('cccccc', 9)}O\t${PATH}\t300\n`)
  const three = await scanFiles(io, '/r', two)
  expect(runs[2]?.slice(5, 14)).toEqual(['149', '151', '1', PATH, '/w', 'first', '2026-12-06T10:00:00.000Z', '2026-12-06T10:09:00.000Z', '1'])

  const sum = three[PATH]
  expect(sum?.title).toBe('mine')
  expect(sum?.tools).toBe(2)
  expect(sum?.ids).toBe('aaaaaa bbbbbb cccccc')
  expect(sum?.models.opus).toEqual({ input: 3, cacheWrite: 30, cacheRead: 300, output: 84, replies: 3 })
})

test('a file not where the last read left it (its byte before the offset is no newline) is read whole again', async () => {
  const { io, runs, grow } = world()
  grow(100, facts('t', 0) + row('aaaaaa', 5))
  const one = await scanFiles(io, '/r', {})
  grow(120, `${facts('t', 0) + row('aaaaaa', 5)}O\t${PATH}\t120\n`)
  const two = await scanFiles(io, '/r', one)
  grow(400, argv => (argv[5] === '0' ? `${facts('t', 0) + row('dddddd', 2)}O\t${PATH}\t400\n` : `O\t${PATH}\t-1\n`))
  const three = await scanFiles(io, '/r', two)

  expect(runs.slice(-2).map(argv => argv.slice(5, 8))).toEqual([['119', '281', '1'], ['0', '400', '0']])
  expect(three[PATH]?.ids).toBe('dddddd')
})

test('without sh (a stock Windows) the files are read whole, as before', async () => {
  const { io, runs, grow } = world()
  const awkOnly = { ...io, spawn: (argv: readonly string[]) => (argv[0] === 'sh' ? (() => { throw new Error('spawn sh ENOENT') })() : io.spawn(argv)) }
  grow(100, facts('t', 0) + row('aaaaaa', 5))
  const one = await scanFiles(awkOnly, '/r', {})
  grow(160, facts('t', 0) + row('aaaaaa', 5) + row('bbbbbb', 1))
  const two = await scanFiles(awkOnly, '/r', one)

  expect(runs.map(argv => argv[0])).toEqual(['awk', 'awk'])
  expect(two[PATH]?.ids).toBe('aaaaaa bbbbbb')
})

import { expect, test } from 'claude-code/testing'

import { boardOfScript, dataScript, patchRequests, writeData } from '../hooks/board'
import { logRowsOf } from '../hooks/collect'
import { COMPILE_SYSTEM, compilePrompt, parseCompiled } from '../hooks/compile'
import type { Item } from '../hooks/compile'
import { emptyLedger, parseLedger, record, requestCounts } from '../hooks/ledger'
import type { Entry } from '../hooks/ledger'
import { ledgerPath } from '../hooks/page-key'
import { startText } from '../hooks/requests-context'
import { readText, recordAll, REQUESTS_SPEC } from '../hooks/requests-tool'
import type { Ledger, Project, Snapshot } from '../types'
import { memoryIo } from './memory-io'

// What the board holds beside each project: the ledger's counts and lists, the main line's commits; and the topic a
// request carries from the chat or the compile into every later chat.

const byChat = { by: 'chat', chat: 'c', at: 't' } as const

function ledgerOf(rows: readonly [Entry, string][]): Ledger {
  let ledger = emptyLedger('/w/app')
  for (const [entry, at] of rows) ledger = record(ledger, entry, { ...byChat, at }).ledger

  return ledger
}

test('the counts: every state, what is next (doing, written, open; oldest first) and the three newest done', () => {
  const ledger = ledgerOf([
    [{ text: 'a', state: 'open' }, '2026-12-01'], [{ text: 'b', state: 'written' }, '2026-12-02'], [{ text: 'c', state: 'doing' }, '2026-12-03'],
    [{ text: 'd', state: 'open' }, '2026-12-04'], [{ text: 'e', state: 'live' }, '2026-12-05'], [{ text: 'f', state: 'live' }, '2026-12-07'],
    [{ text: 'g', state: 'live' }, '2026-12-06'], [{ text: 'h', state: 'live' }, '2026-12-02'], [{ text: 'i', state: 'doing' }, '2026-12-08'],
    [{ text: 'j', state: 'open' }, '2026-12-09'], [{ text: 'k', state: 'dropped', note: 'no' }, '2026-12-10'],
  ])
  const counts = requestCounts(ledger)
  expect(counts).toMatchObject({ open: 3, doing: 2, written: 1, live: 4, seen: 0, dropped: 1, changedAt: '2026-12-10' })
  expect(counts?.next.map(row => row.text)).toEqual(['c', 'i', 'b', 'a', 'd'])
  expect(counts?.next[0]).toEqual({ id: 'R3', text: 'c', state: 'doing' })
  expect(counts?.done).toEqual([
    { id: 'R6', text: 'f', state: 'live', at: '2026-12-07' }, { id: 'R7', text: 'g', state: 'live', at: '2026-12-06' }, { id: 'R5', text: 'e', state: 'live', at: '2026-12-05' },
  ])
  expect(requestCounts(emptyLedger('/w'))).toBeUndefined()
})

test('a topic is one short line, kept through every later change that names none, and read back from the file', () => {
  const made = record(emptyLedger('/w'), { text: 'Dark mode', state: 'open', topic: `  Görünüm\nve ${'tema '.repeat(20)}` }, byChat).ledger
  const topic = made.requests[0]?.topic ?? ''
  expect(topic.length).toBeLessThanOrEqual(40)
  expect(topic).not.toContain('\n')
  expect(topic.startsWith('Görünüm ve tema')).toBe(true)
  const moved = record(made, { id: 'R1', text: '', state: 'doing' }, byChat).ledger
  expect(moved.requests[0]?.topic).toBe(topic)
  const renamed = record(moved, { id: 'R1', text: '', state: 'written', topic: 'Tema' }, byChat).ledger
  expect(parseLedger(JSON.stringify(renamed), '/w')?.requests[0]?.topic).toBe('Tema')
  expect(Object.keys(record(emptyLedger('/w'), { text: 'x', state: 'open' }, byChat).ledger.requests[0] ?? {})).not.toContain('topic')
})

test('a compile gives a topic only to a row it may change or one that has none; a chat\'s own topic stays', () => {
  const said = record(emptyLedger('/w'), { text: 'Film', state: 'open', topic: 'Film' }, byChat).ledger
  const bare = record(said, { text: 'Pane', state: 'open' }, byChat).ledger
  const byCompile = { by: 'compile', chat: '', at: 't2' } as const
  const first = record(bare, { id: 'R1', text: '', state: 'open', topic: 'Video', asks: ['c:1'] }, byCompile).ledger
  const second = record(first, { id: 'R2', text: '', state: 'open', topic: 'Panel', asks: ['c:2'] }, byCompile).ledger
  expect(second.requests.map(row => row.topic)).toEqual(['Film', 'Panel'])
})

test('the tool takes a topic, and every line a chat reads shows it so later chats reuse it', () => {
  const schema = REQUESTS_SPEC.inputSchema.properties.requests.items.properties
  expect(schema.topic.description).toContain('reuse a topic already in the list')
  const out = recordAll(emptyLedger('/w'), { requests: [{ text: 'Board shows the requests', state: 'doing', topic: 'Projeler sayfası' }] }, { chat: 'c', at: 't', messages: [] })
  expect(out.ledger.requests[0]?.topic).toBe('Projeler sayfası')
  expect(readText(out.ledger, '/l.json')).toContain('R1 · doing · [Projeler sayfası] Board shows the requests')
  expect(startText(out.ledger, '/l.json')).toContain('R1 · doing · [Projeler sayfası] Board shows the requests')
})

test('the compile asks for a topic, shows the listed ones, and carries the one it is given', () => {
  const rows = record(emptyLedger('/w'), { text: 'Dark mode', state: 'live', topic: 'Görünüm' }, byChat).ledger.requests
  const chunk: Item[] = [{ id: 'c:1', at: 't', text: 'x', reply: '', ids: ['c:1'], continues: '' }]
  expect(COMPILE_SYSTEM).toContain('"topic"')
  expect(compilePrompt(chunk, rows)).toContain('<rows>\nR1 · [Görünüm] Dark mode\n</rows>')
  const parsed = parseCompiled('{"requests": [{"text": "Light mode", "state": "open", "topic": " Görünüm ", "asks": ["m1"]}]}', chunk, rows)
  expect(parsed?.entries[0]?.topic).toBe('Görünüm')
})

test('the log: a pull request\'s merge by its title and number, other commits by subject, a broken record left out', () => {
  const output = [
    '1765000000\x1fMerge pull request #182 from someone/fix/requests-live\x1f\nfix(projects): the requests tool finds its project\n\nlonger body\n\x1e',
    '\n1764990000\x1fchore: tidy\x1f\x1e',
    '\nDarwin',
  ].join('')
  expect(logRowsOf(output)).toEqual([
    { at: 1_765_000_000_000, subject: 'fix(projects): the requests tool finds its project', pr: 182 },
    { at: 1_764_990_000_000, subject: 'chore: tidy', pr: null },
  ])
  expect(logRowsOf('')).toEqual([])
})

const project = (root: string): Project => ({ root, name: root.slice(1), isGit: true, isLive: false, lastAt: '', sessions: 1 }) as Project
const board = (at: number): Snapshot => ({ at, projects: [project('/w/app'), project('/w/other')], other: { folders: 0, tokens: 0 }, hidden: 0 })

test('the board written reads each ledger fresh, and one project\'s row is patched in the file on disk alone', async () => {
  const files: Record<string, string> = {}
  const io = memoryIo(files)
  const ledger = record(emptyLedger('/w/app'), { text: 'a </script> b', state: 'doing' }, byChat).ledger
  files[ledgerPath('/own', '/w/app')] = JSON.stringify(ledger)
  await writeData(io, '/own', board(5))
  const written = boardOfScript(files['/own/data.js'] ?? '')
  expect(written?.at).toBe(5)
  expect(written?.projects[0]?.requests?.doing).toBe(1)
  expect(written?.projects[0]?.requests?.next[0]?.text).toBe('a </script> b')
  expect(written?.projects[1]?.requests).toBeUndefined()
  expect(files['/own/data.js']).not.toContain('</script>')

  const next = record(ledger, { id: 'R1', text: '', state: 'live' }, byChat).ledger
  expect(await patchRequests(io, '/own', { root: '/w/app', requests: requestCounts(next) })).toBe(true)
  const patched = boardOfScript(files['/own/data.js'] ?? '')
  expect(patched?.at).toBe(5)
  expect(patched?.projects[0]?.requests).toMatchObject({ doing: 0, live: 1 })
  expect(await patchRequests(io, '/own', { root: '/w/gone', requests: undefined })).toBe(false)
  expect(boardOfScript(dataScript(board(1), 'en'))?.projects).toHaveLength(2)
  expect(boardOfScript('nonsense')).toBeNull()
})

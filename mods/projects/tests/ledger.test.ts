import { expect, test } from 'claude-code/testing'

import { emptyLedger, parseLedger, record } from '../hooks/ledger'
import type { RecordCtx } from '../hooks/ledger'
import { changeLedger, projectRootOf, readLedger } from '../hooks/ledger-io'
import type { Ledger, Project, Snapshot } from '../types'

const chat: RecordCtx = { by: 'chat', chat: 'c1', at: '2026-12-08T10:00:00.000Z' }
const owner: RecordCtx = { by: 'owner', chat: '', at: '2026-12-08T11:00:00.000Z' }
const compile: RecordCtx = { by: 'compile', chat: '', at: '2026-12-08T12:00:00.000Z' }

const one = (): Ledger => record(emptyLedger('/w/app'), { text: 'Show requests in the pane', state: 'open', asks: ['c1:aaaaaaaa'] }, chat).ledger

test('a new request gets the next id, and the same words update that row instead of adding one', () => {
  const ledger = one()
  expect(ledger.requests[0]?.id).toBe('R1')
  expect(ledger.nextId).toBe(2)
  const again = record(ledger, { text: 'show requests in the pane!', state: 'written', note: 'block drawn', asks: ['c1:bbbbbbbb'] }, chat)
  expect(again.id).toBe('R1')
  expect(again.ledger.requests).toHaveLength(1)
  expect(again.ledger.requests[0]?.asks).toEqual(['c1:aaaaaaaa', 'c1:bbbbbbbb'])
  expect(again.ledger.requests[0]?.history.map(step => step.state)).toEqual(['open', 'written'])
})

test('ids are never reused, even after a row is gone from a hand-edited file', () => {
  const two = record(one(), { text: 'Second', state: 'open' }, chat).ledger
  const cut = parseLedger(JSON.stringify({ ...two, nextId: 1, requests: two.requests.slice(0, 1) }), '/w/app')
  expect(record(cut as Ledger, { text: 'Third', state: 'open' }, chat).id).toBe('R2')
  expect(record(two, { text: 'Third', state: 'open' }, chat).id).toBe('R3')
})

test('only the owner marks a request seen', () => {
  expect(record(one(), { id: 'R1', text: '', state: 'seen' }, chat).refused).toContain('only the owner')
  const seen = record(one(), { id: 'R1', text: '', state: 'seen' }, owner)
  expect(seen.refused).toBe('')
  expect(seen.ledger.requests[0]?.text).toBe('Show requests in the pane')
  expect(seen.ledger.requests[0]?.by).toBe('owner')
})

test('dropped needs a note that says why, from anyone', () => {
  expect(record(one(), { id: 'R1', text: '', state: 'dropped' }, owner).refused).toContain('note')
  expect(record(one(), { id: 'R1', text: '', state: 'dropped', note: 'not wanted' }, chat).refused).toBe('')
})

test("the owner's word stands over a chat's, and a compile only adds the messages it found", () => {
  const seen = record(one(), { id: 'R1', text: '', state: 'seen' }, owner).ledger
  expect(record(seen, { id: 'R1', text: '', state: 'doing' }, chat).refused).toContain('owner')
  const written = record(one(), { id: 'R1', text: '', state: 'written' }, chat).ledger
  const compiled = record(written, { text: 'Show requests in the pane', state: 'open', asks: ['c2:cccccccc'] }, compile)
  expect(compiled.ledger.requests[0]?.state).toBe('written')
  expect(compiled.ledger.requests[0]?.by).toBe('chat')
  expect(compiled.ledger.requests[0]?.asks).toContain('c2:cccccccc')
})

test('asking again for a request already seen starts a new row', () => {
  const seen = record(one(), { id: 'R1', text: '', state: 'seen' }, owner).ledger
  const again = record(seen, { text: 'Show requests in the pane', state: 'open' }, chat)
  expect(again.id).toBe('R2')
})

test('an unknown id is refused, never invented', () => {
  expect(record(one(), { id: 'R9', text: 'x', state: 'open' }, chat).refused).toBe('no request R9')
})

test('a broken or blank file reads as empty, but a change refuses to write over it; only a missing file starts afresh', async () => {
  const files: Record<string, string> = { '/l.json': '{"requests": [' }
  const io = {
    read: async (path: string) => files[path] ?? '',
    write: async (path: string, text: string) => void (files[path] = text),
    exists: async (path: string) => files[path] !== undefined,
  }
  const spec = { path: '/l.json', project: '/w/app' }
  expect((await readLedger(io, '/l.json', '/w/app')).requests).toEqual([])
  await expect(changeLedger(io, spec, ledger => ({ ledger }))).rejects.toThrow('not written over')
  expect(files['/l.json']).toBe('{"requests": [')
  files['/l.json'] = ''
  await expect(changeLedger(io, spec, ledger => ({ ledger }))).rejects.toThrow('not written over')
  delete files['/l.json']
  const done = await changeLedger(io, spec, ledger => record(ledger, { text: 'A', state: 'open' }, chat))
  expect(done.id).toBe('R1')
  expect((await readLedger(io, '/l.json', '/w/app')).requests[0]?.text).toBe('A')
})

test('rows that cannot be read are left out, the rest kept', () => {
  const parsed = parseLedger(JSON.stringify({ version: 1, nextId: 3, requests: [{ id: 'R1', text: 'ok', state: 'live' }, { id: 'x', text: 'bad' }, { id: 'R2', text: 'y', state: 'nope' }] }), '/w/app')
  expect(parsed?.requests.map(row => row.id)).toEqual(['R1'])
  expect(parsed?.nextId).toBe(3)
})

test("a session in a worktree or a copy keys the board's project", async () => {
  const root = '/Users/me/Projects/MODZ'
  const io = { exists: async (path: string) => path === `${root}/.git` || path === '/Users/me/copy/.git', read: async () => '', isDir: async () => true }
  const snapshot = { projects: [{ root, also: ['/Users/me/copy'] } as unknown as Project] } as Snapshot
  expect(await projectRootOf(io, { cwd: `${root}/.claude/worktrees/project-requests/mods/projects`, home: '/Users/me', snapshot })).toBe(root)
  expect(await projectRootOf(io, { cwd: '/Users/me/copy', home: '/Users/me', snapshot })).toBe(root)
  expect(await projectRootOf(io, { cwd: '/Users/me/other', home: '/Users/me', snapshot: null })).toBe('/Users/me/other')
})

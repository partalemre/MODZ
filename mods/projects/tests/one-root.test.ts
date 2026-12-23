import { expect, test } from 'claude-code/testing'

import { boardOfScript, dataPath, dataScript, patchRequests } from '../hooks/board'
import { estimatesOf, hiddenOf } from '../hooks/collect'
import type { Io } from '../hooks/collect'
import { refreshOne } from '../hooks/fresh'
import type { FreshCtx, FreshIo } from '../hooks/fresh'
import { emptyLedger, parseLedger, record } from '../hooks/ledger'
import { adoptSpellings } from '../hooks/ledger-adopt'
import { projectRootOf } from '../hooks/ledger-io'
import { ledgerPath } from '../hooks/page-key'
import { resolveRoots, rootName } from '../hooks/roots'
import type { Ledger, Snapshot } from '../types'
import { memoryIo } from './memory-io'

// One project under one name: Windows spells its folder more than one way, and what was kept under another spelling
// must not be lost. macOS and Linux names, on which every list already on disk depends, stay as they are.

const OWN = '/own'
const ROOT = 'C:\\w\\app'
const at = (chat: string, minute: number) => ({ by: 'chat' as const, chat, at: `2026-12-08T10:0${minute}:00.000Z` })
const listOf = (project: string, rows: [string, number][]): Ledger =>
  rows.reduce((ledger, [text, minute]) => record(ledger, { text, state: 'open' }, at('c1', minute)).ledger, emptyLedger(project))

test('a Windows project and its worktree beside it are one project', async () => {
  const git: Record<string, string> = { 'C:\\w\\app-two/.git': 'gitdir: C:/w/app/.git/worktrees/app-two\n' }
  const io = {
    exists: async (path: string) => path.endsWith('.git') && (path in git || path === 'C:\\w\\app/.git'),
    isDir: async (path: string) => path === 'C:\\w\\app/.git',
    read: async (path: string) => git[path] ?? '',
  }
  const roots = await resolveRoots(['C:\\w\\app', 'C:\\w\\app-two'], new Set(), { io, home: 'C:\\Users\\me' })
  expect([...roots.values()].map(info => info.root)).toEqual([ROOT, ROOT])
  expect(await projectRootOf(io, { cwd: 'C:\\w\\app-two', home: 'C:\\Users\\me', snapshot: null })).toBe(ROOT)
  const old = { at: 1, projects: [{ root: 'C:/w/app' }] } as unknown as Snapshot
  expect(await projectRootOf(io, { cwd: 'c:\\w\\app', home: '', snapshot: old })).toBe(ROOT)
})

test('only a Windows folder is renamed', () => {
  expect(['/w/app', '/w/a\\b', '/w/app/'].map(rootName)).toEqual(['/w/app', '/w/a\\b', '/w/app/'])
  expect(['c:/w/app/', 'C:\\w\\app', 'C:/'].map(rootName)).toEqual([ROOT, ROOT, 'C:\\'])
})

test('requests kept under the other spelling join the project, once, and the old file is kept aside', async () => {
  const oldPath = ledgerPath(OWN, 'C:/w/app')
  const files: Record<string, string> = {
    [ledgerPath(OWN, ROOT)]: JSON.stringify(listOf(ROOT, [['First', 1]])),
    [oldPath]: JSON.stringify(listOf('C:/w/app', [['Second', 2], ['Third', 3]])),
  }
  const io = memoryIo(files)
  await adoptSpellings(io, OWN, ROOT)
  const held = () => parseLedger(files[ledgerPath(OWN, ROOT)] ?? '', ROOT)?.requests.map(row => `${row.id} ${row.text}`)
  expect(held()).toEqual(['R1 First', 'R2 Second', 'R3 Third'])
  const aside = Object.keys(files).find(path => path.endsWith('.moved')) ?? ''
  expect(parseLedger(files[aside] ?? '', '')?.requests.length).toBe(2)

  // A chat on an older version writes there again, the rows it knew among them.
  files[oldPath] = JSON.stringify(listOf('C:/w/app', [['Second', 2], ['Fourth', 4]]))
  await adoptSpellings(io, OWN, ROOT)
  await adoptSpellings(io, OWN, ROOT)
  expect(held()).toEqual(['R1 First', 'R2 Second', 'R3 Third', 'R4 Fourth'])
})

test('an old list that cannot be read stays as it is, and a macOS project looks for none', async () => {
  const files: Record<string, string> = { [ledgerPath(OWN, 'C:/w/app')]: '{broken' }
  const io = memoryIo(files)
  await adoptSpellings(io, OWN, ROOT)
  expect(files[ledgerPath(OWN, 'C:/w/app')]).toBe('{broken')
  const asked: string[] = []
  await adoptSpellings({ ...io, exists: async (path: string) => (asked.push(path), false) }, OWN, '/w/app')
  expect(asked).toEqual([])
})

test('an estimate and a hidden mark kept under the other spelling still count', async () => {
  const kept: Record<string, unknown> = { 'projects.estimates': { 'C:/w/app': { percent: 40 }, '/w/b': { percent: 1 } }, 'projects.hidden': ['C:/w/old', '/w/c'] }
  const io = { storeGet: async (key: string) => kept[key] } as unknown as Io
  expect((await estimatesOf(io))[ROOT]).toMatchObject({ percent: 40 })
  expect(await hiddenOf(io)).toEqual(['C:\\w\\old', '/w/c'])
})

test('a turn that changed no request neither writes the board nor takes its lock', async () => {
  const board = { at: 1, projects: [{ root: '/w/app', name: 'app' }], hidden: 0 } as unknown as Snapshot
  const files: Record<string, string> = { [dataPath(OWN)]: dataScript(board, 'en'), [ledgerPath(OWN, '/w/app')]: JSON.stringify(listOf('/w/app', [['First', 1]])) }
  const written: string[] = []
  const ran: string[] = []
  const base = memoryIo(files)
  const io = {
    ...base,
    list: async () => [],
    write: async (path: string, text: string) => (written.push(path), base.write(path, text)),
    run: async (argv: readonly string[]) => (ran.push(argv.join(' ')), base.run(argv)),
  } as unknown as FreshIo
  const ctx: FreshCtx = { paths: { own: OWN } as FreshCtx['paths'], pluginRoot: '', root: '/w/app', chat: 'c1', transcript: '', snapshot: async () => null, onBoard: async () => undefined, onCounts: async () => undefined }
  await refreshOne(io, ctx).catch(() => null)
  expect(written).toContain(dataPath(OWN))
  expect(boardOfScript(files[dataPath(OWN)] ?? '')?.projects[0]?.requests?.open).toBe(1)
  written.length = 0
  ran.length = 0
  await refreshOne(io, ctx).catch(() => null)
  expect(written).not.toContain(dataPath(OWN))
  expect(ran).toEqual([])
  expect(await patchRequests(io, OWN, { root: '/w/app', requests: boardOfScript(files[dataPath(OWN)] ?? '')?.projects[0]?.requests })).toBe(true)
  expect(written).not.toContain(dataPath(OWN))
})

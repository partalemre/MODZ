import { expect, test } from 'claude-code/testing'

import { boardOfScript, dataScript, resetPageSync, syncPages } from '../hooks/board'
import { autoCompile, BOARD_STALE_MS, COMPILE_EVERY_MS, COMPILE_RUNS_PER_DAY, compileRuns, COMPILE_QUIET_MS, PAGES_PER_READ, compileGate, compileStampPath, freshFiles, fullRead, otherPages, refreshOne, wanted } from '../hooks/fresh'
import type { FreshCtx, FreshIo } from '../hooks/fresh'
import { emptyLedger, record } from '../hooks/ledger'
import { claimed } from '../hooks/ledger-lock'
import { compileLogPath, ledgerPath, pageDataPath } from '../hooks/page-key'
import type { Ask, FileSum, Project, ProjectPage, RequestCounts, Snapshot } from '../types'
import { memoryIo } from './memory-io'

// The pages kept up to date without the pane: one project's page and board row after a ledger change or a turn's end,
// the whole board once it is ten minutes old (one reader across processes), and a compile of still chats' messages at
// most once an hour, never of this chat's.

const OWN = '/c/modz-projects'
const ROOT = '/w/app'
const MINUTE = 60_000
const DAY0 = Date.parse('2026-12-10T12:00:00.000Z')

type World = { files: Record<string, string>; dirs: Set<string>; clock: { ms: number }; listed: string[]; calls: string[]; counts: (RequestCounts | undefined)[]; boards: Snapshot[] }

const project = (root = ROOT): Project => ({ root, name: 'app', isGit: false, isLive: false, lastAt: '', sessions: 1, also: [] }) as unknown as Project
const snapshotOf = (at: number, root = ROOT): Snapshot => ({ at, projects: [project(root)], other: { folders: 0, tokens: 0 }, hidden: 0 })

function worldOf(): World {
  return { files: {}, dirs: new Set(), clock: { ms: DAY0 }, listed: [], calls: [], counts: [], boards: [] }
}

function ioOf(world: World, listing: Record<string, { name: string; kind: string; size: number; mtimeMs: number }[]> = {}): FreshIo {
  return memoryIo(world.files, {
    now: async () => world.clock.ms,
    list: async (dir: string) => (world.listed.push(dir), listing[dir] ?? []),
    spawn: () => { throw new Error('no process in this test') },
    isDir: async () => false,
    storeGet: async () => undefined,
    storeSet: async () => undefined,
    log: () => undefined,
    complete: async (request: { prompt: string }) => {
      world.calls.push(request.prompt)
      const labels = [...request.prompt.matchAll(/label="(m\d+)"/g)].map(found => found[1])

      return JSON.stringify({ requests: labels.map(label => ({ text: `Request ${label}`, state: 'open', topic: 'Pano', asks: [label] })) })
    },
  }, world.dirs) as unknown as FreshIo
}

function ctxOf(world: World, over: Partial<FreshCtx> = {}): FreshCtx {
  return {
    paths: { config: '/c', home: '/h', own: OWN }, pluginRoot: '', root: ROOT, chat: 'mine', transcript: '',
    snapshot: async () => boardOfScript(world.files[`${OWN}/data.js`] ?? ''),
    onBoard: async snapshot => void world.boards.push(snapshot),
    onCounts: async (_root, counts) => void world.counts.push(counts),
    ...over,
  }
}

function seedLedger(world: World): void {
  const ledger = record(emptyLedger(ROOT), { text: 'Show the board', state: 'doing' }, { by: 'chat', chat: 'c', at: '2026-12-09T00:00:00.000Z' }).ledger
  world.files[ledgerPath(OWN, ROOT)] = JSON.stringify(ledger)
}

test('a ledger change rewrites the project page and the board\'s row on disk, and tells the pane', async () => {
  const world = worldOf()
  seedLedger(world)
  world.files[`${OWN}/data.js`] = dataScript(snapshotOf(DAY0), 'en')
  const read = await refreshOne(ioOf(world), ctxOf(world))
  expect(read?.page.ledger.requests[0]?.text).toBe('Show the board')
  expect(world.files[pageDataPath(OWN, ROOT)]).toContain('window.PROJECT_PAGE=')
  expect(boardOfScript(world.files[`${OWN}/data.js`] ?? '')?.projects[0]?.requests?.doing).toBe(1)
  expect(world.counts.at(-1)?.next[0]?.text).toBe('Show the board')
})

test('the page takes its project from the board on disk, newer than this chat\'s, with the same requests as the row', async () => {
  const world = worldOf()
  seedLedger(world)
  world.files[`${OWN}/data.js`] = dataScript(snapshotOf(DAY0), 'en')
  const read = await refreshOne(ioOf(world), ctxOf(world, { snapshot: async () => null }))
  const row = boardOfScript(world.files[`${OWN}/data.js`] ?? '')?.projects[0]?.requests
  expect(row?.doing).toBe(1)
  expect(read?.page.project.requests).toEqual(row)
  expect(world.files[pageDataPath(OWN, ROOT)]).toContain('"requests":{"open":0,"doing":1')
})

test('a project the board does not know yet gets no page, and nothing breaks', async () => {
  const world = worldOf()
  seedLedger(world)
  expect(await refreshOne(ioOf(world), ctxOf(world))).toBeNull()
  expect(world.files[pageDataPath(OWN, ROOT)]).toBeUndefined()
})

test('the page files are copied once a process, and only those that differ', async () => {
  const world = worldOf()
  const listing = { '/plug/page': [{ name: 'project.html', kind: 'file', size: 1, mtimeMs: 1 }, { name: 'other.txt', kind: 'file', size: 1, mtimeMs: 1 }] }
  for (const name of ['index.html', 'page.css', 'words.js', 'live.js', 'page.js', 'project.html']) world.files[`/plug/page/${name}`] = `new ${name}`
  world.files[`${OWN}/index.html`] = 'new index.html'
  world.files[`${OWN}/page.js`] = 'old page.js'
  resetPageSync()
  const io = ioOf(world, listing)
  expect(await syncPages(io, { own: OWN, pluginRoot: '/plug' })).toBe(5)
  expect(world.files[`${OWN}/page.js`]).toBe('new page.js')
  expect(world.files[`${OWN}/project.html`]).toBe('new project.html')
  expect(world.files[`${OWN}/other.txt`]).toBeUndefined()
  world.files['/plug/page/page.js'] = 'newer page.js'
  expect(await syncPages(io, { own: OWN, pluginRoot: '/plug' })).toBe(0)
})

test('a chat\'s size and time are read again from its folder, and this chat\'s new transcript is added', async () => {
  const old = { path: '/c/projects/w/a.jsonl', size: 1, mtimeMs: 1, cwd: ROOT, title: 'a', first: 'f', last: 'l', tools: 1, models: {} } as FileSum
  const helper = { ...old, path: '/c/projects/w/a/subagents/agent-1.jsonl' }
  const world = worldOf()
  const listing = { '/c/projects/w': [{ name: 'a.jsonl', kind: 'file', size: 9, mtimeMs: 99 }, { name: 'b.jsonl', kind: 'file', size: 5, mtimeMs: 50 }, { name: 'a', kind: 'dir', size: 0, mtimeMs: 0 }] }
  const files = await freshFiles(ioOf(world, listing), [old, helper], '/c/projects/w/b.jsonl')
  expect(files.map(file => [file.path, file.size, file.mtimeMs])).toEqual([[old.path, 9, 99], [helper.path, 1, 1], ['/c/projects/w/b.jsonl', 5, 50]])
  expect(world.listed).toEqual(['/c/projects/w'])
})

test('the whole board is read again only once it is ten minutes old, and then written with its new time', async () => {
  const world = worldOf()
  world.files[`${OWN}/data.js`] = dataScript(snapshotOf(DAY0 - 5 * MINUTE), 'en')
  expect(await fullRead(ioOf(world), ctxOf(world))).toBeNull()
  expect(world.listed).not.toContain('/c/projects')

  world.clock.ms = DAY0 + BOARD_STALE_MS
  const read = await fullRead(ioOf(world), ctxOf(world))
  expect(read?.at).toBe(DAY0 + BOARD_STALE_MS)
  expect(world.listed).toContain('/c/projects')
  expect(boardOfScript(world.files[`${OWN}/data.js`] ?? '')?.at).toBe(DAY0 + BOARD_STALE_MS)
  expect(world.files[`${OWN}/snapshot.json`]).toContain(`"at":${DAY0 + BOARD_STALE_MS}`)
  expect(world.boards).toHaveLength(1)
  expect(world.dirs.size).toBe(0)
})

test('another process at the full read keeps this one out, until its hold is long past', async () => {
  const world = worldOf()
  const lock = `${OWN}/board-read.lock`
  world.dirs.add(lock)
  world.files[`${lock}/owner`] = `rival ${DAY0 + MINUTE}`
  expect(await fullRead(ioOf(world), ctxOf(world))).toBeNull()
  expect(world.listed).not.toContain('/c/projects')

  world.files[`${lock}/owner`] = `rival ${DAY0 - MINUTE}`
  expect((await fullRead(ioOf(world), ctxOf(world)))?.at).toBe(DAY0)
})

test('a claim neither waits nor runs while held, and runs once free', async () => {
  const world = worldOf()
  const io = ioOf(world)
  let runs = 0
  const inner = await claimed(io, '/l/x', MINUTE, async () => {
    runs += 1

    return claimed(io, '/l/x', MINUTE, async () => (runs += 1))
  })
  expect(inner).toBeNull()
  expect(runs).toBe(1)
  expect(await claimed(io, '/l/x', MINUTE, async () => 'free')).toBe('free')
})

const ask = (chat: string, n: number, at: number): Ask => ({ id: `${chat}:${n}`, chat, text: `ask ${n} of ${chat}`, at: new Date(at).toISOString(), follows: '', reply: '', isLive: false }) as Ask
const mainFile = (chat: string, mtimeMs: number): FileSum => ({ path: `/c/projects/w/${chat}.jsonl`, size: 1, mtimeMs, cwd: ROOT, title: chat, first: '', last: '', tools: 1, models: {} })
const pageOf = (asks: Ask[]): ProjectPage => ({ asks }) as ProjectPage

test('only still chats\' old messages are compiled on their own, as the compile\'s rows, with a topic', async () => {
  const world = worldOf()
  const old = DAY0 - 2 * COMPILE_QUIET_MS
  const asks = [ask('still', 1, old), ask('busy', 1, old), ask('mine', 1, old), ask('still', 2, DAY0 - MINUTE)]
  const files = [mainFile('still', DAY0 - COMPILE_QUIET_MS), mainFile('busy', DAY0 - MINUTE), mainFile('mine', old)]
  expect(await autoCompile(ioOf(world), ctxOf(world), { page: pageOf(asks), files })).toBe(1)
  expect(world.calls).toHaveLength(1)
  expect(world.calls[0]).toContain('ask 1 of still')
  for (const text of ['of busy', 'of mine', 'ask 2 of still']) expect(world.calls[0]).not.toContain(text)
  const row = JSON.parse(world.files[ledgerPath(OWN, ROOT)] ?? '{}').requests[0]
  expect(row).toMatchObject({ by: 'compile', topic: 'Pano', asks: ['still:1'] })
  expect(Number(world.files[compileStampPath(OWN, ROOT)])).toBe(DAY0)
})

test('a project is compiled at most six times in a day, and each run is logged as counts, never as words', async () => {
  const world = worldOf()
  const old = DAY0 - 2 * COMPILE_QUIET_MS
  const asks = Array.from({ length: 100 }, (_, n) => ask('still', n, old + n))
  const read = { page: pageOf(asks), files: [mainFile('still', old)] }
  const log = compileLogPath(OWN, ROOT)
  // Six runs in the last day already: the hour has passed, and still nothing is sent.
  const earlier = Array.from({ length: COMPILE_RUNS_PER_DAY }, (_, n) => ({ at: DAY0 - (n + 2) * COMPILE_EVERY_MS, calls: 2, chars: 9000, rows: 3, failed: 0 }))
  world.files[log] = JSON.stringify(earlier)
  expect(await autoCompile(ioOf(world), ctxOf(world), read)).toBe(0)
  expect(world.calls).toHaveLength(0)
  // Once the oldest of them is a day old, the next run goes out and is added to the log.
  world.clock.ms = DAY0 - (COMPILE_RUNS_PER_DAY + 1) * COMPILE_EVERY_MS + 24 * COMPILE_EVERY_MS
  await autoCompile(ioOf(world), ctxOf(world), read)
  expect(world.calls).toHaveLength(2)
  const runs = await compileRuns(ioOf(world), log)
  expect(runs).toHaveLength(COMPILE_RUNS_PER_DAY + 1)
  expect(runs.at(-1)).toMatchObject({ at: world.clock.ms, calls: 2, failed: 0 })
  expect(runs.at(-1)?.chars).toBeGreaterThan(1000)
  expect(world.files[log]).not.toContain('ask ')
  expect(await compileRuns(ioOf(world), '/nowhere.json')).toEqual([])
})

test('a compile runs at most once an hour, and at most two calls', async () => {
  const world = worldOf()
  const old = DAY0 - 2 * COMPILE_QUIET_MS
  const asks = Array.from({ length: 100 }, (_, n) => ask('still', n, old + n))
  const files = [mainFile('still', old)]
  await autoCompile(ioOf(world), ctxOf(world), { page: pageOf(asks), files })
  expect(world.calls).toHaveLength(2)

  world.clock.ms = DAY0 + COMPILE_EVERY_MS - 1
  await autoCompile(ioOf(world), ctxOf(world), { page: pageOf(asks), files })
  expect(world.calls).toHaveLength(2)
  world.clock.ms = DAY0 + COMPILE_EVERY_MS
  await autoCompile(ioOf(world), ctxOf(world), { page: pageOf(asks), files })
  expect(world.calls).toHaveLength(3)
})

test('nothing lands without a model call; no compile while another runs here, or while another process holds it', async () => {
  const world = worldOf()
  const old = DAY0 - 2 * COMPILE_QUIET_MS
  const read = { page: pageOf([ask('still', 1, old)]), files: [mainFile('still', old)] }
  const none = { ...ioOf(world), complete: undefined } as unknown as FreshIo
  expect(await autoCompile(none, ctxOf(world), read)).toBe(0)
  world.files[compileStampPath(OWN, ROOT)] = '0'
  compileGate.isBusy = true
  expect(await autoCompile(ioOf(world), ctxOf(world), read)).toBe(0)
  compileGate.isBusy = false
  world.dirs.add(`${ledgerPath(OWN, ROOT)}.compile.lock`)
  world.files[`${ledgerPath(OWN, ROOT)}.compile.lock/owner`] = `rival ${DAY0 + MINUTE}`
  expect(await autoCompile(ioOf(world), ctxOf(world), read)).toBe(0)
  expect(world.calls).toHaveLength(0)
  expect(world.files[ledgerPath(OWN, ROOT)]).toBeUndefined()
})

test('a model that fails leaves the ledger as it was and waits the hour like a working one', async () => {
  const world = worldOf()
  const old = DAY0 - 2 * COMPILE_QUIET_MS
  const io = { ...ioOf(world), complete: async () => { throw new Error('offline') } } as FreshIo
  expect(await autoCompile(io, ctxOf(world), { page: pageOf([ask('still', 1, old)]), files: [mainFile('still', old)] })).toBe(0)
  expect(world.files[ledgerPath(OWN, ROOT)]).toBeUndefined()
  expect(Number(world.files[compileStampPath(OWN, ROOT)])).toBe(DAY0)
})

test('a turn\'s end does all of it in order, and asks made while it runs are run once after', async () => {
  const world = worldOf()
  seedLedger(world)
  world.files[`${OWN}/data.js`] = dataScript(snapshotOf(DAY0 - BOARD_STALE_MS - 1), 'en')
  const io = ioOf(world)
  const ctx = ctxOf(world)
  const running = wanted(io, ctx, 'turn')
  void wanted(io, ctx, 'refresh')
  void wanted(io, ctx, 'refresh')
  await running
  // The full read found no transcripts: the board it wrote is empty, so the page waits for a board that names it.
  expect(world.boards).toHaveLength(1)
  expect(boardOfScript(world.files[`${OWN}/data.js`] ?? '')?.at).toBe(DAY0)
  expect(world.counts).toHaveLength(2)
})

test('after a full read the other projects get a page too: a few a read, the stale and missing ones, never this chat\'s', async () => {
  const world = worldOf()
  const roots = ['/w/a', '/w/b', '/w/c', '/w/d', '/w/e']
  const lastAt = new Date(DAY0 - MINUTE).toISOString()
  const snapshot: Snapshot = { at: DAY0, projects: [project(ROOT), ...roots.map(root => ({ ...project(root), lastAt }))], other: { folders: 0, tokens: 0 }, hidden: 0 }
  // /w/a already has a page newer than its last work; the rest have none.
  const io = ioOf(world, { [`${OWN}/p`]: [{ name: pageDataPath(OWN, '/w/a').split('/').pop() as string, kind: 'file', size: 1, mtimeMs: DAY0 }] })
  const out = await otherPages(io, ctxOf(world), snapshot)
  const made = out.projects.filter(one => one.pageKey !== undefined).map(one => one.root)
  expect(made).toEqual(['/w/b', '/w/c', '/w/d'])
  expect(made.length).toBe(PAGES_PER_READ)
  for (const root of made) expect(world.files[pageDataPath(OWN, root)]).toContain('window.PROJECT_PAGE=')
  expect(world.files[pageDataPath(OWN, ROOT)]).toBeUndefined()
  expect(world.files[pageDataPath(OWN, '/w/a')]).toBeUndefined()
})

test('a page that cannot be written counts toward the few a read: the next read tries it again, not three more in its place', async () => {
  const world = worldOf()
  const roots = ['/w/a', '/w/b', '/w/c', '/w/d', '/w/e']
  const lastAt = new Date(DAY0 - MINUTE).toISOString()
  const snapshot: Snapshot = { at: DAY0, projects: [project(ROOT), ...roots.map(root => ({ ...project(root), lastAt }))], other: { folders: 0, tokens: 0 }, hidden: 0 }
  const whole = ioOf(world)
  const io: FreshIo = { ...whole, write: async (path, text) => (path === pageDataPath(OWN, '/w/a') || path === pageDataPath(OWN, '/w/b') ? Promise.reject(new Error('disk full')) : whole.write(path, text)) }
  const out = await otherPages(io, ctxOf(world), snapshot)
  expect(out.projects.filter(one => one.pageKey !== undefined).map(one => one.root)).toEqual(['/w/c'])
  expect(world.files[pageDataPath(OWN, '/w/d')]).toBeUndefined()
})

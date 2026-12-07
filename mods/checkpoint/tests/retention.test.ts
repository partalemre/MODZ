import { expect, test } from 'claude-code/testing'

import type { Run } from '../hooks/git'
import { scopeOf } from '../hooks/key'
import { retire, staleRefs } from '../hooks/retire'
import { settingsOf } from '../hooks/register'
import { setLang } from '../hooks/lang'
import { sizeText, words } from '../hooks/words'
import { newFake, ok, stub } from './stubs'
import type { Fake } from './stubs'

// The retention rule: a chat that has saved no restore point for N days loses all of its points as a session
// starts; nothing goes until the owner sets N, and the chat asking never loses one.

const DAY_S = 86_400
const NOW_S = 100 * DAY_S
const NOW = NOW_S * 1000
const STORE = '/Users/x/.cache/claude-checkpoint'
const agedDays = (days: number) => NOW_S - days * DAY_S
const row = (ref: string, days: number) => `${ref}\t${agedDays(days)}`
const cutOf = (days: number) => ({ cut: NOW - days * DAY_S * 1000, session: 'sess-1' })
const lines = (fake: Fake) => fake.calls.map(call => call.argv.join(' '))
const deletes = (fake: Fake) => fake.calls.filter(call => call.argv.includes('--stdin')).flatMap(call => String(call.stdin ?? '').split('\n').filter(Boolean))

const OLD = scopeOf('/w', 'old-chat')
const LIVE = scopeOf('/w', 'live-chat')
const MINE = scopeOf('/w', 'sess-1')

test('a chat goes as a whole: one recent point keeps its old ones, and the chat asking keeps its own', () => {
  const rows = [
    { ref: `${OLD}1`, at: agedDays(30) * 1000 }, { ref: `${OLD}2`, at: agedDays(15) * 1000 },
    { ref: `${LIVE}1`, at: agedDays(40) * 1000 }, { ref: `${LIVE}2`, at: agedDays(2) * 1000 },
    { ref: `${MINE}1`, at: agedDays(60) * 1000 },
    // A point saved before points were kept by folder: its chat is the ref without the point's name.
    { ref: 'refs/checkpoints/ancient/7', at: agedDays(50) * 1000 },
  ]

  expect(staleRefs(rows, cutOf(14))).toEqual({ refs: [`${OLD}1`, `${OLD}2`, 'refs/checkpoints/ancient/7'], chats: 2 })
  // The same chat in another copy of the project (a worktree) is still the chat asking.
  expect(staleRefs([{ ref: `${scopeOf('/w/.claude/worktrees/b', 'sess-1')}1`, at: agedDays(60) * 1000 }], cutOf(14)).refs).toEqual([])
})

// A machine with one real repository at /w and this mod's own stores, each shrinking when collected.
// `broken` names a store git cannot list to the end; `busy` one a snapshot is being taken in.
function machine(rows: { repo: string[]; stores: Record<string, string[]> }, over: { isCut?: boolean; broken?: string; busy?: string } = {}) {
  const calls: { argv: string[]; stdin?: string; timeoutMs?: number }[] = []
  const collected = new Set<string>()
  const run: Run = async (argv, init) => {
    calls.push({ argv: [...argv], stdin: init?.stdin, timeoutMs: init?.timeoutMs })
    const dir = argv.find(arg => arg.startsWith('--git-dir='))?.slice('--git-dir='.length) ?? ''
    const name = dir.slice(STORE.length + 1)
    if (argv[0] === 'sh' && argv[2]?.includes('checkpoint-*')) return ok('', argv[4] === `${STORE}/${over.busy}` ? 0 : 1)
    if (argv[0] === 'sh') return ok(Object.entries(rows.stores).map(([store, list]) => [`#${STORE}/${store}`, ...list].join('\n')).join('\n'))
    // Asked by itself, a broken store answers what it had before git gave up, and says it failed.
    const isCut = over.isCut === true
    if (argv.includes('for-each-ref') && dir !== '') return { ...ok((rows.stores[name] ?? []).join('\n'), name === over.broken ? 128 : 0), isStdoutTruncated: isCut }
    if (argv.includes('for-each-ref')) return { ...ok(rows.repo.join('\n')), isStdoutTruncated: isCut }
    if (argv.includes('gc')) collected.add(dir)
    if (argv[0] === 'du') return ok(`${collected.has(String(argv[2])) ? 1024 : 3 * 1024 * 1024}\t${argv[2]}`)

    return ok()
  }
  const dropped = () => calls.filter(call => call.argv.includes('--stdin')).flatMap(call => String(call.stdin).split('\n').filter(Boolean))

  return { run, calls, dropped }
}

const AT = { bin: 'git', home: '/Users/x', repoRoot: '/w' }
const VIDEO = scopeOf('/Users/x/video', 'old-chat')
const NOTES = scopeOf('/Users/x/notes', 'live-chat')

test('with no days set nothing is listed and nothing is deleted', async () => {
  const { run, calls } = machine({ repo: [row(`${OLD}1`, 90)], stores: { 'video.git': [row(`${VIDEO}1`, 90)] } })

  expect(await retire(run, AT, { days: 0, now: NOW, session: 'sess-1' })).toEqual({ points: 0, chats: 0, kb: 0 })
  expect(calls).toEqual([])
})

test('old chats go from the repository and from the stores; only a store is collected, and its size is measured', async () => {
  const { run, calls, dropped } = machine({
    repo: [row(`${OLD}1`, 30), row(`${OLD}2`, 20), row(`${LIVE}1`, 1)],
    stores: { 'video.git': [row(`${VIDEO}1`, 21)], 'notes.git': [row(`${NOTES}1`, 3)] },
  })

  expect(await retire(run, AT, { days: 14, now: NOW, session: 'sess-1' })).toEqual({ points: 3, chats: 2, kb: 3 * 1024 * 1024 - 1024 })
  expect(dropped()).toEqual([`delete ${OLD}1`, `delete ${OLD}2`, `delete ${VIDEO}1`])
  const collects = calls.filter(call => call.argv.includes('gc'))
  // Files written in the last hour stay: another chat's snapshot may be under way in the same store.
  expect(collects.map(call => call.argv.join(' '))).toEqual([`git --git-dir=${STORE}/video.git gc --prune=1.hour.ago --quiet`])
  expect(collects[0]?.timeoutMs).toBe(600_000)
})

test('a listing cut short deletes nothing: a chat whose newest point was cut off would look unused', async () => {
  const { run, dropped } = machine({ repo: [row(`${OLD}1`, 30)], stores: { 'video.git': [row(`${VIDEO}1`, 21)] } }, { isCut: true })

  expect((await retire(run, AT, { days: 14, now: NOW, session: 'sess-1' })).points).toBe(0)
  expect(dropped()).toEqual([])
})

test('a store git cannot list to the end loses nothing: the points it did name may be a live chat\'s older ones', async () => {
  const { run, dropped } = machine({ repo: [], stores: { 'video.git': [row(`${VIDEO}1`, 21)] } }, { broken: 'video.git' })

  expect(await retire(run, { ...AT, repoRoot: null }, { days: 14, now: NOW, session: 'sess-1' })).toEqual({ points: 0, chats: 0, kb: 0 })
  expect(dropped()).toEqual([])
})

test('the chat asking keeps its own points in a store, and a clock that answers nothing deletes nothing', async () => {
  const own = scopeOf('/Users/x/video', 'sess-1')
  const { run, dropped } = machine({ repo: [], stores: { 'video.git': [row(`${own}1`, 90), row(`${VIDEO}1`, 21)] } })

  expect((await retire(run, { ...AT, repoRoot: null }, { days: 14, now: 0, session: 'sess-1' })).points).toBe(0)
  expect((await retire(run, { ...AT, repoRoot: null }, { days: 14, now: NOW, session: 'sess-1' })).points).toBe(1)
  expect(dropped()).toEqual([`delete ${VIDEO}1`])
})

test('a store is not collected while a snapshot is under way in it: the points go, the size is not said', async () => {
  const { run, calls } = machine({ repo: [], stores: { 'video.git': [row(`${VIDEO}1`, 21)] } }, { busy: 'video.git' })

  expect(await retire(run, { ...AT, repoRoot: null }, { days: 14, now: NOW, session: 'sess-1' })).toEqual({ points: 1, chats: 1, kb: 0 })
  expect(calls.some(call => call.argv.includes('gc'))).toBe(false)
})

test('the options: days off by default, 5 MB a file, and a bad value falls back', () => {
  expect(settingsOf({})).toEqual({ keepDays: 0, fileMb: 5 })
  expect(settingsOf({ keepDays: 14, maxFileMb: 0.5 })).toEqual({ keepDays: 14, fileMb: 0.5 })
  expect(settingsOf({ keepDays: -3, maxFileMb: 0 })).toEqual({ keepDays: 0, fileMb: 5 })
})

async function startAged($: any, on: any) {
  const fake = newFake({ aged: [row(`${OLD}1`, 30), row(`${OLD}2`, 20), row(`${LIVE}1`, 1)].join('\n') })
  const clock = stub(on, fake)
  await clock.advance(NOW)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })
  await clock.advance(1)

  return fake
}

test('as installed, a session start deletes no restore point and says nothing', async ($: any, on: any) => {
  const fake = await startAged($, on)

  expect(deletes(fake)).toEqual([])
  expect(lines(fake).some(line => line.includes(' gc '))).toBe(false)
  expect(fake.asked).toEqual([])
})

test('with 14 days set, a session start drops the unused chat\'s points and says so in one line', { options: { keepDays: 14 } }, async ($: any, on: any) => {
  const fake = await startAged($, on)

  expect(deletes(fake)).toEqual([`delete ${OLD}1`, `delete ${OLD}2`])
  // The person's own repository is never collected by this mod.
  expect(lines(fake).some(line => line.includes(' gc '))).toBe(false)
  expect(fake.asked).toEqual(['log:14 gündür kullanılmayan 1 sohbetin 2 geri dönüş noktası silindi'])
})

test('the line says the disk space only when it was measured', () => {
  setLang('tr')
  expect(words().retired({ points: 211, chats: 12, kb: 2_516_582, days: 14 })).toBe('14 gündür kullanılmayan 12 sohbetin 211 geri dönüş noktası silindi · 2,4 GB yer açıldı')
  setLang('en')
  expect(words().retired({ points: 1, chats: 1, kb: 0, days: 7 })).toBe('Dropped 1 restore point of 1 chat not used for 7 days')
  expect([sizeText(900), sizeText(200_000), sizeText(5_242_880)]).toEqual(['', '195 MB', '5.0 GB'])
})

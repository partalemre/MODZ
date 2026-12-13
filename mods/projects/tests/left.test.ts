import { expect, test } from 'claude-code/testing'

import { readCounts } from '../hooks/board-requests'
import { needsEstimate } from '../hooks/collect'
import { emptyLedger, parseLedger, record, requestCounts } from '../hooks/ledger'
import type { Entry, RecordCtx } from '../hooks/ledger'
import { countedPercent, leftLines } from '../hooks/format'
import { PACE_SAMPLE, paceOf, parsePace, workOf } from '../hooks/pace'
import { ledgerPath, pacePath } from '../hooks/page-key'
import { readText, recordAll, REQUESTS_SPEC } from '../hooks/requests-tool'
import type { Ask, Ledger, Project } from '../types'
import { memoryIo } from './memory-io'
import '../page/words.js'
import '../page/projects-view.js'

// What is left of a project and whose move it is: the percent counted from the ledger, the rows that wait on the
// owner or on someone else, and the working time the open rows measured to.

const chat: RecordCtx = { by: 'chat', chat: 'c1', at: '2026-12-13T10:00:00.000Z' }
const MIN = 60_000

function ledgerOf(entries: readonly Entry[]): Ledger {
  let ledger = emptyLedger('/w/app')
  for (const entry of entries) ledger = record(ledger, entry, chat).ledger

  return ledger
}

test('a row says whose move it is, keeps saying it through later changes, and stops once it is done', () => {
  const held = ledgerOf([{ text: 'Share the room', state: 'open', waits: 'other', note: 'He installs it' }, { text: 'Clear the drivers', state: 'written', waits: 'owner' }])
  expect(held.requests.map(row => row.waits)).toEqual(['other', 'owner'])
  const noted = record(held, { id: 'R1', text: '', state: 'open', note: 'Still his' }, chat).ledger
  expect(noted.requests[0]?.waits).toBe('other')
  expect(record(noted, { id: 'R1', text: '', state: 'doing', waits: 'none' }, chat).ledger.requests[0]?.waits).toBeUndefined()
  expect(record(noted, { id: 'R2', text: '', state: 'live' }, chat).ledger.requests[1]?.waits).toBeUndefined()
  expect(record(noted, { id: 'R1', text: '', state: 'dropped', note: 'no longer wanted' }, chat).ledger.requests[0]?.waits).toBeUndefined()
})

test('whose move it is survives the file, a compile pass, and is never read on a finished row', () => {
  const held = ledgerOf([{ text: 'Share the room', state: 'open', waits: 'other' }])
  const back = parseLedger(JSON.stringify(held), '/w/app') as Ledger
  expect(back.requests[0]?.waits).toBe('other')
  const compiled = record(back, { text: 'share the room', state: 'open', asks: ['c1:aaaaaaaa'] }, { by: 'compile', chat: '', at: 't' }).ledger
  expect(compiled.requests[0]?.waits).toBe('other')
  const odd = JSON.stringify({ ...held, requests: [{ ...held.requests[0], state: 'live', waits: 'owner' }, { ...held.requests[0], id: 'R2', waits: 'the moon' }] })
  expect((parseLedger(odd, '/w/app') as Ledger).requests.map(row => row.waits)).toEqual([undefined, undefined])
})

test('the percent is counted from the rows: done over all that were not dropped, rounded down', () => {
  const done = (n: number): Entry[] => Array.from({ length: n }, (_, i) => ({ text: `Done ${i}`, state: 'live' as const }))
  const counts = requestCounts(ledgerOf([...done(214), { text: 'Open', state: 'open' }, { text: 'Gone', state: 'dropped', note: 'why' }]))
  expect(counts?.percent).toBe(99)
  expect(requestCounts(ledgerOf(done(3)))?.percent).toBe(100)
  expect(requestCounts(ledgerOf([{ text: 'Gone', state: 'dropped', note: 'why' }]))?.percent).toBeNull()
  expect(requestCounts(ledgerOf([{ text: 'Open', state: 'open' }]))?.percent).toBe(0)
})

test("what is the agents' to do leaves out the rows that wait on a person, and those are listed with the owner's first", () => {
  const counts = requestCounts(ledgerOf([
    { text: 'Agent work', state: 'open' }, { text: 'Under way', state: 'doing' }, { text: 'Built', state: 'written' },
    { text: 'Friend installs', state: 'open', waits: 'other', note: 'two lines' }, { text: 'Password', state: 'written', waits: 'owner', note: 'run the script' }, { text: 'Press', state: 'doing', waits: 'owner' },
  ]))
  expect(counts?.todo).toBe(2)
  expect([counts?.waitingOwner, counts?.waitingOther]).toEqual([2, 1])
  expect(counts?.waiting?.map(row => `${row.waits} ${row.text}`)).toEqual(['owner Password', 'owner Press', 'other Friend installs'])
  expect(counts?.waiting?.[0]?.note).toBe('run the script')
})

const ask = (id: string, at: string, ms: number): Ask => ({
  id, chat: 'c1', chatTitle: '', at, text: '', images: 0, scope: '', follows: '', lists: [], helpers: [], looseHelpers: [], tools: 0, ms, tokens: 0, usd: null, reply: '', isLive: false,
})
const day = (n: number): string => `2026-11-${String(n + 1).padStart(2, '0')}T10:00:00.000Z`

test('the pace is the working time of the newest thirty finished requests, in the order they were worked on', () => {
  // Forty finished rows of 10 minutes, the newest thirty by their ask (not by row order) of 20; one open row of 9 hours.
  const order = Array.from({ length: 40 }, (_, i) => (i * 7) % 40)
  const hour = (n: number): string => new Date(Date.UTC(2026, 10, 1) + n * 3_600_000).toISOString()
  const asks = order.map(n => ask(`c1:${n}`, hour(n), (n >= 10 ? 20 : 10) * MIN))
  const ledger = ledgerOf([...order.map(n => ({ text: `Row ${n}`, state: 'live' as const, asks: [`c1:${n}`] })), { text: 'Open', state: 'open', asks: ['c1:open'] }])
  const pace = paceOf(ledger, [...asks, ask('c1:open', day(27), 540 * MIN)], 5)
  expect(pace).toEqual({ sample: PACE_SAMPLE, meanMs: 20 * MIN, medianMs: 20 * MIN, at: 5 })
})

test('a turn that served several requests is split among them, and under thirty measured nothing is said', () => {
  const shared = ledgerOf(Array.from({ length: PACE_SAMPLE }, (_, i) => ({ text: `Row ${i}`, state: 'live' as const, asks: ['c1:one', `c1:${i}`] })))
  const asks = [ask('c1:one', day(1), 30 * 10 * MIN), ...Array.from({ length: PACE_SAMPLE }, (_, i) => ask(`c1:${i}`, day(2), 5 * MIN))]
  expect(paceOf(shared, asks, 1)?.meanMs).toBe(15 * MIN)
  const few = ledgerOf(Array.from({ length: PACE_SAMPLE - 1 }, (_, i) => ({ text: `Row ${i}`, state: 'live' as const, asks: [`c1:${i}`] })))
  expect(paceOf(few, asks, 1)).toBeUndefined()
  // A finished row none of whose asks is on disk has no time to count.
  expect(paceOf(shared, asks.slice(1, 10), 1)).toBeUndefined()
})

test('the time for what is left is a span, and there is none without a pace or without work', () => {
  const pace = { sample: 30, meanMs: 22 * MIN, medianMs: 15 * MIN, at: 1 }
  expect(workOf(5, pace)).toEqual({ rows: 5, lowMs: 45 * MIN, highMs: 220 * MIN, sample: 30 })
  expect(workOf(0, pace)).toBeUndefined()
  expect(workOf(5, undefined)).toBeUndefined()
  expect(parsePace(JSON.stringify(pace))).toEqual(pace)
  for (const bad of ['', 'null', '{', JSON.stringify({ ...pace, sample: 12 }), JSON.stringify({ ...pace, meanMs: 'long' })]) expect(parsePace(bad)).toBeUndefined()
})

test('the board reads the pace its page measured and gives the open rows their span', async () => {
  const io = memoryIo({})
  const ledger = ledgerOf([{ text: 'Open one', state: 'open' }, { text: 'Open two', state: 'doing' }, { text: 'His', state: 'open', waits: 'owner' }])
  await io.write(ledgerPath('/own', '/w/app'), JSON.stringify(ledger))
  expect((await readCounts(io, '/own', '/w/app'))?.work).toBeUndefined()
  await io.write(pacePath('/own', '/w/app'), JSON.stringify({ sample: 30, meanMs: 20 * MIN, medianMs: 10 * MIN, at: 1 }))
  expect((await readCounts(io, '/own', '/w/app'))?.work).toEqual({ rows: 2, lowMs: 12 * MIN, highMs: 80 * MIN, sample: 30 })
  expect(await readCounts(io, '/own', '/w/none')).toBeUndefined()
})

test('the chat can say whose move it is through the tool, and reads it back', () => {
  expect(REQUESTS_SPEC.inputSchema.properties.requests.items.properties.waits.enum).toEqual(['owner', 'other', 'none'])
  const at = { chat: 'c1', at: '2026-12-13T10:00:00.000Z', messages: [] }
  const said = recordAll(emptyLedger('/w/app'), { requests: [{ text: 'Clear the drivers', state: 'written', waits: 'owner', note: 'run the script' }, { text: 'Odd', state: 'open', waits: 'nobody' }] }, at)
  expect(said.ledger.requests.map(row => row.waits)).toEqual(['owner', undefined])
  expect(readText(said.ledger, '/f')).toContain('R1 · written · waits on the owner · Clear the drivers')
  expect(recordAll(said.ledger, { requests: [{ id: 'R1', text: '', state: 'written', waits: 'none' }] }, at).ledger.requests[0]?.waits).toBeUndefined()
})

test('no guess is asked for where the requests are counted', () => {
  const guess = { kind: 'none', value: null, at: 0, isStale: false, basis: '' }
  expect(needsEstimate({ percent: guess } as Project)).toBe(true)
  expect(needsEstimate({ percent: guess, requests: requestCounts(ledgerOf([{ text: 'Open', state: 'open' }])) } as Project)).toBe(false)
})

test('the pane says the same: the counted percent, the agents\' share with its measured span, then whose move it is', () => {
  const counts = requestCounts(ledgerOf([
    { text: 'Done', state: 'live' }, { text: 'A', state: 'open' }, { text: 'B', state: 'doing' }, { text: 'His', state: 'written', waits: 'owner' }, { text: 'Theirs', state: 'open', waits: 'other' },
  ]))
  if (counts === undefined) throw new Error('no counts')
  expect(countedPercent(counts)).toBe('20%')
  expect(countedPercent(undefined)).toBe('')
  expect(leftLines(counts, { rows: 2, lowMs: 18 * MIN, highMs: 150 * MIN, sample: 30 })).toEqual([
    '2 left for the agents: 20 min to 2.5 h of work, from what the last finished requests measured.', '1 waiting on your move.', '1 waiting on someone else.',
  ])
  expect(leftLines(counts, { rows: 3, lowMs: 1, highMs: 2, sample: 30 })[0]).toBe('2 left for the agents. No time is given: too few finished requests were measured here.')
  expect(leftLines(requestCounts(ledgerOf([{ text: 'Done', state: 'live' }])) as never, undefined)).toEqual([])
})

const g = globalThis as unknown as Record<string, any>
const BV = g.BoardView, tr = g.BOARD_WORDS.tr, en = g.BOARD_WORDS.en
const clean = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ')
const now = Date.parse('2026-12-13T12:00:00.000Z')
const project = (name: string, requests: unknown, over: Record<string, unknown> = {}) => ({
  root: `/w/${name}`, name, isGit: true, isLive: false, lastAt: new Date(now - 3_600_000).toISOString(), sessions: 3, tokens: { input: 1, cacheWrite: 1, cacheRead: 1, output: 1 }, byModel: {}, week: 1,
  git: null, plans: [], percent: { kind: 'estimate', value: 68, at: now - 3_600_000, isStale: false, basis: 'notes' }, estimate: null, leftOff: null, chats: [], kinds: [], runs: [], requests, ...over,
})
const base = { open: 3, doing: 1, written: 2, live: 20, seen: 4, dropped: 1, next: [], done: [], changedAt: new Date(now).toISOString() }
const full = {
  ...base, percent: 80, todo: 3, waitingOwner: 2, waitingOther: 1, work: { rows: 3, lowMs: 27 * MIN, highMs: 132 * MIN, sample: 30 },
  waiting: [
    { id: 'R4', text: 'Sürücüleri kaldır', state: 'written', waits: 'owner', note: 'Betiği şifrenle çalıştır' }, { id: 'R6', text: 'Önizlemeyi kapat', state: 'open', waits: 'owner', note: '' },
    { id: 'R9', text: 'Odayı paylaş', state: 'open', waits: 'other', note: 'Alperen kuracak' },
  ],
}

test('the row leads with the counted percent and says what is left, how long it measured to, and whose move it is', () => {
  const row = clean(BV.row(project('dukkan', full), false, tr, now).html)
  expect(row).toContain('%80')
  expect(row).toContain("30 isteğin 24'ü yapıldı")
  expect(row).toContain('Ajanlara kalan 3 iş: 25 dk ile 2 saat arası çalışma')
  expect(row).toContain("2'si sende bekliyor")
  expect(row).toContain('biri başka birinde bekliyor')
  expect(clean(BV.row(project('shop', full), false, en, now).html)).toContain('3 left for the agents: 25 min to 2 h of work')
})

test('with no pace the row gives the count and no time; with nothing for the agents it says so; done, it says nothing', () => {
  const { work: _none, ...plain } = full
  const row = clean(BV.row(project('dukkan', plain), false, tr, now).html)
  expect(row).toContain('Ajanlara kalan 3 iş')
  expect(row).not.toContain('arası çalışma')
  expect(clean(BV.row(project('dukkan', { ...plain, todo: 0 }), false, tr, now).html)).toContain('Ajanlara kalan iş yok')
  expect(BV.row(project('dukkan', { ...base, open: 0, doing: 0, written: 0, percent: 100, todo: 0 }), false, tr, now).html).not.toContain('p-left')
  // A span measured for another count of rows than the board now holds is not shown.
  expect(clean(BV.row(project('dukkan', { ...full, todo: 4 }), false, tr, now).html)).not.toContain('arası çalışma')
})

test('a board written before these were counted still gets its percent from the counts', () => {
  const row = clean(BV.row(project('eski', base), false, tr, now).html)
  expect(row).toContain('%80')
  expect(row).toContain('Ajanlara kalan 4 iş')
  expect(row).not.toContain('sende bekliyor')
})

test('working times read as a person says them', () => {
  expect([4, 27, 62, 89].map(m => BV.span(m * MIN, tr))).toEqual(['5 dk', '25 dk', '60 dk', '90 dk'])
  expect([90, 132, 240, 400].map(m => BV.span(m * MIN, tr))).toEqual(['1,5 saat', '2 saat', '4 saat', '6,5 saat'])
  expect(BV.span(100 * MIN, en)).toBe('1.5 h')
})

test("the details name each held row with its next step, and the guess stays out where the requests are counted", () => {
  const detail = clean(BV.row(project('dukkan', full), true, tr, now).html)
  expect(detail).toContain('Sende: Sürücüleri kaldır Betiği şifrenle çalıştır')
  expect(detail).toContain('Başka birinde: Odayı paylaş Alperen kuracak')
  expect(detail).not.toContain('kaba tahmini')
  expect(clean(BV.row(project('liste-yok', undefined), true, tr, now).html)).toContain('kaba tahmini: %68')
})

test("the top of the board gathers what waits on him from every project, each under its project's name", () => {
  const board = { at: now, projects: [project('dukkan', full, { pageKey: 'dukkan-1' }), project('site', { ...base, waitingOwner: 9, waiting: [{ id: 'R1', text: 'Alan adını yenile', state: 'open', waits: 'owner', note: '' }] }), project('bos', undefined)] }
  const top = BV.summary(board, tr, now)
  expect(clean(top)).toContain('Senin adımını bekleyen 11 iş')
  expect(top).toContain('<a class="mine-proj" href="p/dukkan-1.html">dukkan</a>')
  expect(clean(top)).toContain('site Alan adını yenile')
  expect(clean(top)).not.toContain('Odayı paylaş')
  expect(clean(top)).toContain('8 tane daha var')
  expect(BV.summary({ at: now, projects: [project('bos', base)] }, tr, now)).not.toContain('mine-box')
})

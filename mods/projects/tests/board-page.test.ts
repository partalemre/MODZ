import { expect, test } from 'claude-code/testing'

import '../page/live.js'

type Live = { isLive: boolean }
type Board = { at: number; projects: (Live & { chats: Live[]; runs: Live[] })[] }
// A plain browser script with no exports: it hands its function to the page through the global object.
const { boardNow } = globalThis as unknown as { boardNow: (board: Board | undefined, nowMs: number) => Board }

const at = Date.parse('2026-11-20T12:00:00.000Z')
const run = { isLive: true }
const board = { at, projects: [{ isLive: true, chats: [{ isLive: true }], runs: [run] }] }

test('the board stops calling a project live once its data is older than a live mark lasts', () => {
  expect(boardNow(board, at + 60_000)).toBe(board)
  const later = boardNow(board, at + 30 * 60_000)
  expect(later.projects[0]?.isLive).toBe(false)
  expect(later.projects[0]?.chats[0]?.isLive).toBe(false)
  expect(later.projects[0]?.runs[0]?.isLive).toBe(false)
  expect(board.projects[0]?.isLive).toBe(true)
  expect(boardNow(undefined, at)).toBeUndefined()
})

import '../page/words.js'
import '../page/projects-view.js'

const g = globalThis as unknown as Record<string, any>
const BV = g.BoardView, bw = g.BOARD_WORDS.tr
const clean = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ')
const DAY = 86400000
const tokens = { input: 1000, cacheWrite: 2000, cacheRead: 90000, output: 500 }
const project = (name: string, over: Record<string, unknown> = {}) => ({
  root: `/w/${name}`, name, isGit: true, isLive: false, lastAt: new Date(at - DAY).toISOString(), sessions: 3, tokens, byModel: {}, week: 1200, git: null, plans: [],
  percent: { kind: 'none', value: null, at: 0, isStale: false, basis: '' }, estimate: null, leftOff: null, chats: [], kinds: [], runs: [], ...over,
})
const requests = {
  open: 2, doing: 1, written: 1, live: 5, seen: 1, dropped: 1, changedAt: new Date(at - DAY).toISOString(),
  next: [{ id: 'R7', text: 'Sipariş formunu bitir', state: 'doing' }, { id: 'R8', text: 'Kampanyayı yayına al', state: 'written' }],
  done: [{ id: 'R2', text: 'Menü sitesi', state: 'seen', at: new Date(at - 2 * DAY).toISOString() }],
}

test('a project row answers from its request list: how many done, what is left, what is next', () => {
  expect(BV.counts(requests)).toMatchObject({ done: 6, counted: 10, total: 11, dropped: 1 })
  const row = BV.row(project('kafe', { requests, pageKey: 'kafe-1abc' }), false, bw, at).html
  expect(clean(row)).toContain("10 isteğin 6'sı yapıldı")
  expect(clean(row)).toContain('1 sürüyor · 1 yazıldı, yayında değil · 2 eksik · 1 vazgeçildi')
  expect(clean(row)).toContain('Sırada Sipariş formunu bitir')
  expect(row).toContain('href="p/kafe-1abc.html"')
  expect((row.match(/class="b-/g) ?? []).length).toBe(4)
})

test('a project with no list says so instead of showing a number, and offers no page it does not have', () => {
  const row = BV.row(project('yeni', { leftOff: { title: 'İlk deneme', prompt: '', reply: '', recap: '', tasks: [], at: '' }, percent: { kind: 'estimate', value: 40, at: at - DAY, isStale: false, basis: '' } }), true, bw, at).html
  expect(clean(row)).toContain(bw.noList)
  expect(clean(row)).toContain('Son konu İlk deneme')
  expect(row).not.toContain('href="p/')
  expect(clean(row)).toContain(bw.noPage)
  // The model's guess is still told, as a guess, inside the detail.
  expect(clean(row)).toContain('%40')
  expect(clean(BV.row(project('yeni'), false, bw, at).html)).not.toContain('%')
})

test('the board groups projects by how lately they were worked on and sums only the ones with a list', () => {
  const board = { at, projects: [project('a', { requests }), project('b', { lastAt: new Date(at - 10 * DAY).toISOString() }), project('c', { lastAt: new Date(at - 60 * DAY).toISOString(), isLive: true })], other: { folders: 0, tokens: 0 }, hidden: 0 }
  expect(BV.list(board, new Set(), bw, at).map((b: any) => b.key)).toEqual(['h:week', '/w/a', 'h:month', '/w/b', 'h:older', '/w/c'])
  const sum = clean(BV.summary(board, bw, at))
  expect(sum).toContain('3 proje. Birinde şu an çalışılıyor.')
  expect([2, 3, 6, 9, 10].map(n => bw.summary(12, n).split('. ')[1])).toEqual(["2'sinde şu an çalışılıyor.", "3'ünde şu an çalışılıyor.", "6'sında şu an çalışılıyor.", "9'unda şu an çalışılıyor.", "10'unda şu an çalışılıyor."])
  expect(sum).toContain("10 isteğin 6'sı yapıldı, 4 tanesi eksik ya da sürüyor")
})

test('the board tells a change without the coder\'s label in front', () => {
  expect(BV.subject('chore: build the strip')).toBe('Build the strip')
  expect(BV.subject('fix(kit): name a turn')).toBe('Name a turn')
})

test('the board has every word in both languages and draws no undefined', () => {
  const keys = (o: any, k = ''): string[] => Object.entries(o).flatMap(([name, v]) => (v && typeof v === 'object' ? keys(v, `${k}${name}.`) : [`${k}${name}`]))
  expect(keys(g.BOARD_WORDS.en).sort()).toEqual(keys(g.BOARD_WORDS.tr).sort())
  const full = project('tam', { requests, pageKey: 'k', isLive: true, log: [{ at: at - DAY, subject: 'Menü eklendi', pr: 3 }], chats: [{ id: '3f2a9c1e-7b4d-4e8a-9c11-2b6f0a8d4e51', title: '', first: '', last: new Date(at).toISOString(), isLive: true, tokens: 1, tasks: [], earlier: [], recap: '' }], git: { branch: 'main', head: 'a', subject: 's', commitAt: at, dirty: 2, commits: 1 } })
  for (const w of [bw, g.BOARD_WORDS.en]) {
    const html = BV.row(full, true, w, at).html + BV.row(project('bos'), true, w, at).html
    expect(html).not.toMatch(/undefined|NaN|\bnull\b|\[object/)
  }
})

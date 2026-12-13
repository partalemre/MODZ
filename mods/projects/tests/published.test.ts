import { expect, test } from 'claude-code/testing'

import '../page/words.js'
import '../page/live.js'
import '../page/figures.js'
import '../page/project-trade.js'
import '../page/projects-view.js'

import { mask, maskDeep, publicPage, publicProject, scan, scanDeep } from '../hooks/published'

const g = globalThis as unknown as Record<string, any>
const BV = g.BoardView
const tr = g.BOARD_WORDS.tr
const clean = (html: string) => html.replace(/<svg.*?<\/svg>/g, '[figure]').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ')
const AT = Date.UTC(2026, 11, 13, 18, 0)
const MIN = 60_000
const iso = (ms: number) => new Date(ms).toISOString()
const project = (over: Record<string, unknown> = {}) => ({
  root: '/w/Shop', name: 'Shop', isLive: true, lastAt: iso(AT), sessions: 2, pageKey: 'Shop-1',
  chats: [{ id: 'c1', title: 'Checkout page', first: iso(AT - 600 * MIN), last: iso(AT), isLive: true }, { id: 'c0', title: 'Old chat', first: iso(AT - 9000 * MIN), last: iso(AT - 8000 * MIN), isLive: false }],
  runs: [{ type: 'general-purpose', description: 'Run the tests and verify', first: iso(AT - 12 * MIN), last: iso(AT), isLive: true }, { type: 'Explore', description: 'Done long ago', first: iso(AT - 90 * MIN), last: iso(AT - 80 * MIN), isLive: false }],
  outside: [{ id: 'o1', via: 'codex', title: 'Second look at the diff', first: iso(AT - 75 * MIN), last: iso(AT), isLive: true }],
  ...over,
})
const boardOf = (projects: unknown[]) => ({ at: AT, language: 'tr', projects })

test('the figures file holds a crab per job, the main agent and both outside workers', () => {
  expect(Object.keys(g.BOARD_FIGURES.trade)).toHaveLength(16)
  expect(g.BOARD_FIGURES.outside.chatgpt).toContain('<svg')
  expect(g.BOARD_FIGURES.css).toContain('prefers-reduced-motion')
})

test('agents at work are drawn while the read is fresh: who, on what, for how long; the chat agent carries no time', () => {
  const raw = boardOf([project(), project({ root: '/w/Quiet', name: 'Quiet', isLive: false, chats: [], runs: [], outside: [] })])
  const now = AT + MIN
  const html = BV.now(raw, g.boardNow(raw, now), tr, now)
  const text = clean(html)
  expect(html).toContain('class="now"')
  expect(text).toContain('Şu an çalışan ajanlar')
  expect(text).toContain("[figure] Checkout page sohbetin ana ajanı [figure]")
  expect(text).toContain("Run the tests and verify yardımcı ajan, 13 dk'dır çalışıyor")
  expect(text).toContain("Second look at the diff ChatGPT (Sol), 1 sa 16 dk'dır çalışıyor")
  for (const gone of ['Old chat', 'Done long ago', 'Quiet']) expect(text).not.toContain(gone)
  // The job picks the figure: a run that tests wears the tester's outfit, an outside worker its own.
  expect(html).toContain(g.BOARD_FIGURES.trade.test)
  expect(html).toContain(g.BOARD_FIGURES.outside.chatgpt)
})

test('once the read is old the same agents stand still under the time they were read at, and nothing says "now"', () => {
  const raw = boardOf([project()])
  const now = AT + 50 * MIN
  const html = BV.now(raw, g.boardNow(raw, now), tr, now)
  const text = clean(html)
  expect(html).toContain('class="now is-still"')
  expect(text).toContain('Son okumada (')
  expect(text).toContain('şu an çalışıp çalışmadıkları bilinmiyor')
  expect(text).toContain('yardımcı ajan, okunduğunda 12 dk olmuştu')
  expect(text).not.toContain('çalışıyor')
  expect(BV.now(boardOf([project({ chats: [], runs: [], outside: [] })]), boardOf([]), tr, now)).toBe('')
})

test('the board links to his other pages only when the page holding it names them, and only to safe addresses', () => {
  const raw = boardOf([project()])
  expect(BV.summary(raw, tr, AT)).not.toContain('top-link')
  g.BOARD_LINKS = [{ label: 'Ajan takibi', href: 'https://claude.ai/artifact/x' }, { label: 'Bad', href: 'javascript:alert(1)' }, { href: 'https://no.label' }]
  g.BOARD_PAGE_HREF = (key: string) => `#p=${key}`
  const html = BV.summary(raw, tr, AT)
  expect(html).toContain('<a class="top-link" href="https://claude.ai/artifact/x" target="_blank" rel="noopener">Ajan takibi</a>')
  expect(html).not.toContain('javascript:')
  expect(BV.row(project(), false, tr, AT).html).toContain('href="#p=Shop-1"')
  delete g.BOARD_LINKS
  delete g.BOARD_PAGE_HREF
  expect(BV.row(project(), false, tr, AT).html).toContain('href="p/Shop-1.html"')
})

const KEY = `monid_live_${'a1B2c3D4'.repeat(3)}`
const page = (key: string) => ({
  at: AT, language: 'tr', key, ledgerPath: '/w/ledger.json', project: project({ pageKey: key, leftOff: { title: 'Topic', prompt: 'my words', reply: 'its words', recap: 'what was said so far', tasks: [] } }),
  ledger: { project: '/w/Shop', requests: [{ id: 'R1', text: 'Add a cart', state: 'open', note: 'half done', asks: ['a1'] }, { id: 'R2', text: 'Add a logo', state: 'live', note: '', asks: ['a2'] }] },
  asks: [
    { id: 'a1', chat: 'c1', at: iso(AT), text: `secret ${KEY}`, reply: 'a reply', scope: 's', lists: [{ steps: 1 }], ms: 5, tokens: 6, usd: 1, chatTitle: 'Checkout page', helpers: [{ id: 'h', description: 'Run tests', notes: ['n'], report: 'what the helper said back' }] },
    { id: 'a2', chat: 'c1', at: iso(AT), text: 'older words', reply: 'r', scope: '', lists: [{ steps: 2 }], ms: 7, tokens: 8, usd: 2, chatTitle: 'Checkout page', helpers: [] },
  ],
  outside: [{ id: 'o1', via: 'codex', title: 'Second look', prompt: 'asked', reply: 'answered', isLive: true }],
})

test('a published page keeps the counts and leaves out his words: messages, replies, and the plans of finished requests', () => {
  const out = publicPage(page('Shop-1'))
  const text = JSON.stringify(out)
  for (const gone of ['secret', KEY, 'a reply', 'older words', 'my words', 'its words', 'asked', 'answered', 'what was said so far', 'what the helper said back']) expect(text).not.toContain(gone)
  expect(out.asks.map((a: any) => [a.ms, a.tokens, a.usd, a.lists.length])).toEqual([[5, 6, 1, 1], [7, 8, 2, 0]])
  expect(out.asks[0].helpers[0]).toMatchObject({ description: 'Run tests', notes: [] })
  expect(out.ledger.requests[0]).toMatchObject({ text: 'Add a cart', note: 'half done' })
})

test('a project the owner marks is published as counts only: no request, title, plan or helper is worded', () => {
  const out = publicPage(page('Private-1'), { isCounted: true })
  const text = JSON.stringify(out)
  for (const gone of ['Add a cart', 'half done', 'Checkout page', 'Second look', 'Run the tests', 'Run tests', 'steps']) expect(text).not.toContain(gone)
  expect(out.ledger.requests.map((r: any) => r.state)).toEqual(['open', 'live'])
  expect(out.asks.map((a: any) => [a.ms, a.tokens, a.helpers.length])).toEqual([[5, 6, 1], [7, 8, 0]])
  const row = publicProject(project({ pageKey: 'Private-1', requests: { open: 1, live: 1, next: [{ id: 'R1', text: 'Add a cart', state: 'open' }] }, log: [{ subject: 'x' }] }), [], { isCounted: true })
  expect(JSON.stringify(row)).not.toContain('Add a cart')
  expect(row.requests).toMatchObject({ open: 1, live: 1 })
  expect(row.log).toEqual([])
})

test('a published page counts from the request list handed to it, not from the older copy the page holds', () => {
  const fresh = { project: '/w/Shop', requests: [{ id: 'R1', text: 'Add a cart', state: 'live', note: 'done since', asks: ['a1'] }] }
  const out = publicPage(page('Shop-1'), { short: path => path.replace('/w', '~'), ledger: fresh })
  expect(out.ledger.requests).toEqual([{ id: 'R1', text: 'Add a cart', state: 'live', note: 'done since', asks: ['a1'] }])
  expect(out.ledger.project).toBe('~/Shop')
  // Its request is finished now, so its plan is no longer carried.
  expect(out.asks[0].lists).toEqual([])
})

test('whatever is shaped like a key, a token, an address or an assigned secret is masked, and the scan that gates the file finds none after', () => {
  const dirty = `a ${KEY} b ghp_${'x1'.repeat(10)} c Bearer ${'t0k'.repeat(6)} d someone@example.com e sk-ant-${'z9'.repeat(8)} f API_KEY="${'Qw3'.repeat(5)}"`
  expect(scan(dirty)).toEqual([3, 1, 1, 1])
  expect(scan(mask(dirty))).toEqual([0, 0, 0, 0])
  expect(mask(dirty)).not.toContain('example.com')
  expect(mask(dirty)).toContain('API_KEY="•••"')
  expect(scan('R27 @handle, 3 sk-learn models, see docs/a.md, token count 12, key: value')).toEqual([0, 0, 0, 0])
})

test('texts are masked wherever they sit in the data, and the names of its fields are left alone', () => {
  const data = { key: 'Shop-1aaaaaaaaaaa', tokens: 4091525, rows: [{ note: `run with token=${'ab12'.repeat(4)}`, steps: [`mail someone@example.com`] }] }
  expect(scanDeep(data)).toEqual([0, 0, 1, 1])
  const safe = maskDeep(data)
  expect(scanDeep(safe)).toEqual([0, 0, 0, 0])
  expect(safe).toMatchObject({ key: 'Shop-1aaaaaaaaaaa', tokens: 4091525, rows: [{ note: 'run with token=•••' }] })
})

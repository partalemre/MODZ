import { expect, test } from 'claude-code/testing'

import '../page/project-words.js'
import '../page/project-trade.js'
import '../page/project-model.js'
import '../page/project-view.js'
import '../page/project-detail.js'

import './fixtures/project-page.js'

// The page's scripts hand their functions over through the global object. The fixture counts back from the clock and
// stamps its file 20 s before it, so its "now" is read back from it.
const g = globalThis as unknown as Record<string, any>
const page = g.PROJECT_PAGE
const NOW = page.at + 20000
const M = g.ProjectModel, V = g.ProjectView, D = g.ProjectDetail, T = g.ProjectTrade
const W = g.PROJECT_WORDS
const tr = W.tr
const ctxOf = (over: Record<string, unknown> = {}) => ({ open: new Set<string>(), group: 'all', query: '', view: 'state', ...over })
const clean = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ')
const req = () => M.requests(page)
const item = (key: string) => [...req().stated, ...req().unlisted].find((i: any) => i.key === key)
const emptyPage = { ...page, ledger: { ...page.ledger, requests: [] } }

test('the answer counts done over what was not dropped, and says what is left', () => {
  const counts = M.counts(req().stated)
  expect(counts).toMatchObject({ total: 6, counted: 5, done: 2, doing: 1, written: 1, open: 1, dropped: 1, seen: 1 })
  const text = clean(V.answer(req(), counts, tr))
  expect(text).toContain("5 isteğin 2'si yapıldı.")
  expect(text).toContain('1 sürüyor, 1 yazıldı ama yayında değil, 1 eksik.')
  expect(text).toContain('1 istekten vazgeçildi.')
  expect(text).toContain("Yapılanların 1'i görüp onayladın.")
  expect(text).toContain(tr.restUnlisted(req().unlisted.length))
})

test('a Turkish number takes the suffix its last spoken word asks for', () => {
  expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 197, 1000].map(n => W.trOf(n))).toEqual([
    "1'i", "2'si", "3'ü", "4'ü", "5'i", "6'sı", "7'si", "8'i", "9'u", "10'u", "20'si", "30'u", "40'ı", "50'si", "60'ı", "70'i", "80'i", "90'ı", "100'ü", "197'si", "1000'i",
  ])
})

test('a follow-up belongs to the thread it continues; a message no longer on disk is counted, not dropped', () => {
  expect(item('R3').asks.length).toBe(2)
  expect(item('R3').missing).toBe(0)
  expect(item('R5').missing).toBe(1)
  expect(req().unlisted.every((i: any) => !i.asks[0].follows)).toBe(true)
})

test('a thread with no row is never read as done, even when every step is ticked', () => {
  const logo = req().unlisted.find((i: any) => i.asks[0].text.startsWith('Logoyu'))
  expect(logo.group).toBe('none')
  const row = D.row(logo, ctxOf(), tr, NOW).html
  expect(row).toContain('g-none')
  expect(row).not.toContain('g-done')
  expect(clean(row)).toContain(tr.notListed)
  expect(clean(row)).toContain(tr.planOf(2, 2))
})

test('the map has one square per request in the order he asked, and a filter dims the others', () => {
  const html = V.map(req().stated, 'all', tr, NOW)
  expect([...html.matchAll(/data-go="(R\d)"/g)].map(m => m[1])).toEqual(['R1', 'R2', 'R3', 'R5', 'R6', 'R4'])
  expect(html).toContain('g-open')
  expect(html).toContain('g-done is-seen')
  expect(html).not.toContain('is-dim')
  expect((V.map(req().stated, 'open', tr, NOW).match(/is-dim/g) ?? []).length).toBe(5)
  expect(V.map([], 'all', tr, NOW)).toBe('')
})

test('next is what is under way, then built, then missing; done lately is newest first', () => {
  expect(M.next(req().stated).map((i: any) => i.key)).toEqual(['R3', 'R6', 'R4'])
  expect(M.recent(req().stated).map((i: any) => i.key)).toEqual(['R1', 'R2'])
  const trio = clean(V.trio(page, req(), tr, NOW))
  expect(trio).toContain(tr.nowTitle)
  expect(trio).toContain('Onaysız yorumu gizle')
  expect(trio).toContain(tr.nowHelpers(1))
})

test('with no chat working, "now" says so and offers the last chat', () => {
  const later = M.pageNow(page, NOW + 10 * 60000)
  expect(later.project.isLive).toBe(false)
  expect(later.asks.some((a: any) => a.isLive)).toBe(false)
  const trio = V.trio(later, M.requests(later), tr, NOW + 10 * 60000)
  expect(clean(trio)).toContain(tr.nowNone)
  expect(trio).toContain(`claude://resume?session=${page.project.chats[0].id}`)
  expect(M.pageNow(page, NOW).asks.some((a: any) => a.isLive)).toBe(true)
})

test('a helper with no price prints no money, and a sum says when parts were left out', () => {
  const r3 = item('R3')
  const body = D.body(r3, ctxOf(), tr, NOW)
  expect(body).toContain('QR kodlarını üret')
  expect(V.money(null)).toBe('')
  expect(V.money(0.001)).toBe('<$0.01')
  expect(M.totals(r3.asks).unpriced).toBe(1)
  expect(body).toContain(tr.partPriced(1))
})

test('a step ticked in bulk says so and shows no time; a step the row named is marked', () => {
  const body = D.body(item('R2'), ctxOf(), tr, NOW)
  const steps = body.split('<li class="step').slice(1).map((s: string) => s.slice(0, s.indexOf('</li>')))
  expect(steps.length).toBe(4)
  for (const s of steps) {
    expect(s).toContain(tr.bulk)
    expect(s).not.toMatch(/\d+ (dk|sn|sa)</)
  }
  expect(steps[3]).toContain(tr.planNamed)
  expect(steps[0]).not.toContain(tr.planNamed)
  expect(body).toContain(tr.stepNotProof)
})

test('requests compiled out of one conversation share its plan and spend, and say so before showing them', () => {
  const twin = { ...page.ledger.requests[1], id: 'R7', text: 'Bağlantıyı bana ver', steps: [], asks: [page.ledger.requests[1].asks[0]] }
  const r2 = { ...page.ledger.requests[1], steps: [] }
  const both = { ...page, ledger: { ...page.ledger, requests: [...page.ledger.requests.filter((r: any) => r.id !== 'R2'), r2, twin] } }
  const stated = M.requests(both).stated
  const shared = stated.find((i: any) => i.key === 'R7')
  expect(shared.shared).toBe(1)
  expect(stated.find((i: any) => i.key === 'R2').shared).toBe(1)
  expect(stated.find((i: any) => i.key === 'R1').shared).toBe(0)
  const closed = D.body(shared, ctxOf(), tr, NOW)
  expect(closed).toContain(tr.sharedSpend(1))
  expect(closed).not.toContain('class="steps"')
  expect(closed).not.toContain('class="measured"')
  const opened = D.body(shared, ctxOf({ open: new Set(['conv:R7']) }), tr, NOW)
  expect(opened).toContain('class="steps"')
  expect(opened).toContain('class="measured"')
})

test('a redraw with new data keeps what is open, and blocks whose data did not move are the same text', () => {
  const ctx = ctxOf({ open: new Set(['R3', `step:${item('R3').asks[0].id}:1`]) })
  const first = D.list(req(), ctx, tr, NOW)
  const moved = { ...page, at: page.at + 5000, asks: page.asks.map((a: any) => (a.isLive ? { ...a, ms: a.ms + 5000, tokens: a.tokens + 900 } : a)) }
  const second = D.list(M.requests(moved), ctx, tr, NOW + 5000)
  for (const list of [first, second]) {
    const r3 = list.find((b: any) => b.key === 'R3').html
    expect(r3).toContain('is-expanded')
    expect(r3).toContain('class="subs"')
  }
  expect(first.map((b: any) => b.key)).toEqual(second.map((b: any) => b.key))
  expect(first.find((b: any) => b.key === 'R3').html).toBe(second.find((b: any) => b.key === 'R3').html)
})

test('with an empty ledger the page says no list was made, and every thread stands in his own words', () => {
  const r = M.requests(emptyPage)
  expect(r.stated.length).toBe(0)
  expect(r.unlisted.length).toBe(11)
  expect(clean(V.answer(r, M.counts(r.stated), tr))).toContain(tr.empty)
  expect(V.legend(M.counts(r.stated), 'all', tr)).toBe('')
  const blocks = D.list(r, ctxOf(), tr, NOW)
  expect(blocks[0].key).toBe('h:unlisted')
  expect(blocks.filter((b: any) => b.key.startsWith('a:')).length).toBe(11)
  expect(blocks.some((b: any) => b.html.includes('g-done'))).toBe(false)
})

test('threads a compile judged to hold no request are counted, not listed', () => {
  const chatter = page.asks.find((a: any) => a.text.startsWith('Bunu beğenmedim'))
  const r = M.requests({ ...page, ledger: { ...page.ledger, skipped: [chatter.id] } })
  expect(r.chatter).toBe(1)
  expect(r.unlisted.some((i: any) => i.asks[0].id === chatter.id)).toBe(false)
  expect(clean(D.list(r, ctxOf({ open: new Set(['sec:unlisted']) }), tr, NOW).find((b: any) => b.key === 'h:unlisted').html)).toContain(tr.chatter(1))
})

test('the list reads by state, by topic or as he asked; a state filter and a search narrow it', () => {
  const stated = req().stated
  expect(M.sections(stated, 'state').map((s: any) => s.group)).toEqual(['doing', 'written', 'open', 'done', 'dropped'])
  const topics = M.sections(stated, 'topic')
  expect(topics.at(-1).topic).toBe('')
  expect(topics.find((s: any) => s.topic === 'Menü')).toMatchObject({ done: 1, counted: 1, left: 0 })
  // A filter narrows the rows under a topic, never the topic's own share.
  const narrowed = M.sections(M.filter(stated, { group: 'dropped', query: '' }), 'topic', stated)
  expect(narrowed.map((s: any) => [s.topic, s.items.length, s.done, s.counted])).toEqual([['Menü', 1, 1, 1]])
  expect(M.sections(stated, 'time')[0].items.map((i: any) => i.key)).toEqual(['R1', 'R2', 'R3', 'R5', 'R6', 'R4'])
  expect(M.filter(stated, { group: 'open', query: '' }).map((i: any) => i.key)).toEqual(['R4'])
  expect(M.filter(stated, { group: 'all', query: 'whatsapp' }).map((i: any) => i.key)).toEqual(['R3'])
  expect(M.filter(stated, { group: 'all', query: 'kampanya' }).map((i: any) => i.key)).toEqual(['R6'])
  const blocks = D.list(req(), ctxOf({ group: 'open' }), tr, NOW)
  expect(blocks.map((b: any) => b.key)).toEqual(['h:group:open', 'R4'])
})

test('a long group shows its first rows and one press for the rest; a search shows every match', () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ ...page.ledger.requests[1], id: `R${i + 10}`, text: `Küçük iş ${i}`, asks: [] }))
  const big = M.requests({ ...page, ledger: { ...page.ledger, requests: many } })
  const blocks = D.list(big, ctxOf(), tr, NOW)
  expect(blocks.filter((b: any) => b.key.startsWith('R')).length).toBe(V.SECTION_SHOWN.done)
  expect(clean(blocks.find((b: any) => b.key === 'more:group:done').html)).toContain(tr.moreInGroup(30 - V.SECTION_SHOWN.done))
  expect(D.list(big, ctxOf({ open: new Set(['all:group:done']) }), tr, NOW).filter((b: any) => b.key.startsWith('R')).length).toBe(30)
  expect(D.list(big, ctxOf({ query: 'küçük iş' }), tr, NOW).filter((b: any) => b.key.startsWith('R')).length).toBe(30)
})

test('a Sol job with no record found says its token count is unknown, never "0 token"', () => {
  const lone = { type: 'sol', description: 'Sol: read the tests', via: 'codex', model: '', tokens: 0, ms: 0, isFinished: true }
  const drawn = D.helper(lone, W.tr)
  expect(drawn).toContain('token sayısı bilinmiyor')
  expect(drawn).not.toContain('0 token')
  expect(drawn).toContain('tabindex="0"')
})

test('a change is told without the coder\'s label in front', () => {
  expect(D.subject('fix(projects): the requests tool finds its project')).toBe('The requests tool finds its project')
  expect(D.subject('feat!: drop the old page')).toBe('Drop the old page')
  expect(D.subject('Merge pull request #12 from a/b')).toBe('Merge pull request #12 from a/b')
})

test('helpers go by the job MODZ names them; Sol and Neon stand under their own names', () => {
  expect(T.tradeOf({ type: 'Explore', description: 'Find the pane code' })).toBe('scout')
  expect(T.tradeOf({ type: 'general-purpose', description: 'Giriş yönlendirmesini düzelt' })).toBe('build')
  expect(T.tradeOf({ type: 'general-purpose', description: '' })).toBe('cook')
  expect(T.model('claude-opus-5-5')).toBe('Opus 5.5')
  expect(T.model('')).toBe('')
  const crew = M.crew(page.asks)
  expect(crew.other.map((c: any) => [c.via, c.runs, c.steps])).toEqual([['codex', 1, 14]])
  expect(crew.claude.every((c: any) => c.via === 'claude')).toBe(true)
  const html = clean(D.crew(page, tr))
  expect(html).toContain(tr.viaLong.codex)
  expect(html).toContain(tr.trades.scout)
  expect(html).not.toContain('Explore')
  const sol = D.body(item('R6'), ctxOf(), tr, NOW)
  expect(sol).toContain('via-codex')
  expect(clean(sol)).toContain('Sol Kampanya metnini yaz')
  // What it answered stands under its line: the only trace here of work done in another tool.
  expect(clean(sol)).toContain('Cevabı: Üç başlık yazdım; en kısası vitrine uygun.')
})

test('latest changes and chats in other tools are drawn when the data has them, and left out when it does not', () => {
  const log = clean(D.log(page, ctxOf(), tr, NOW))
  expect(log).toContain('Yorum kartı eklendi')
  expect(log).toContain(tr.logPr(12))
  expect(D.log({ ...page, project: { ...page.project, log: undefined } }, ctxOf(), tr, NOW)).toBe('')
  const outside = clean(D.outside(page, tr, NOW))
  expect(outside).toContain('Neon')
  expect(outside).toContain('Menü fotoğrafları')
  expect(outside).toContain(tr.noTokens)
  expect(D.outside({ ...page, outside: undefined }, tr, NOW)).toBe('')
})

test('a 2000-character message stays a short line until its request is opened', () => {
  const long = { ...page.asks[0], id: 'x:1', follows: '', isLive: false, text: 'a'.repeat(2000) }
  const r = M.requests({ ...emptyPage, asks: [long] })
  const row = D.row(r.unlisted[0], ctxOf(), tr, NOW).html
  expect(row.length).toBeLessThan(1200)
  expect(row).toContain('…')
})

test('the drawn page carries no undefined, NaN or null, in either language', () => {
  for (const w of [tr, W.en]) {
    for (const p of [page, emptyPage]) {
      const r = M.requests(p), counts = M.counts(r.stated)
      const open = new Set([...r.stated, ...r.unlisted].map((i: any) => i.key).concat(['sec:unlisted', 'all:unlisted']))
      const html = [V.header(p, w, NOW), V.answer(r, counts, w), V.map(r.stated, 'all', w, NOW), V.legend(counts, 'all', w), V.trio(p, r, w, NOW),
        ...D.list(r, ctxOf({ open }), w, NOW).map((b: any) => b.html), D.crew(p, w), D.log(p, ctxOf(), w, NOW), D.outside(p, w, NOW), D.sources(p, w)].join('')
      expect(html).not.toMatch(/undefined|NaN|\bnull\b|\[object/)
    }
  }
})

test('both languages have every word', () => {
  const keys = (o: any, at = ''): string[] => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${at}${k}.`) : [`${at}${k}`]))
  expect(keys(W.en).sort()).toEqual(keys(W.tr).sort())
})

test('the answer ends with the counted percent, what is left for the agents, and whose move the rest is', () => {
  // The fixture's five counted rows: two done, one each under way, built and missing.
  const withWaits = (waits: Record<string, string>, work?: unknown) => {
    const held = { ...page, project: { ...page.project, requests: work === undefined ? undefined : { work } }, ledger: { ...page.ledger, requests: page.ledger.requests.map((row: any) => (waits[row.state] ? { ...row, waits: waits[row.state] } : row)) } }
    const r = M.requests(held)

    return { held, r, text: clean(V.answer(r, M.counts(r.stated), tr, held)) }
  }
  const plain = withWaits({})
  expect(plain.text).toContain('%40 tamamlandı. Ajanlara kalan 2 iş.')
  expect(plain.text).not.toContain('bekliyor')
  const measured = withWaits({}, { rows: 2, lowMs: 18 * 60000, highMs: 88 * 60000, sample: 30 })
  expect(measured.text).toContain('Ajanlara kalan 2 iş: 20 dk ile 90 dk arası çalışma.')
  // A time measured for another count of rows is not said.
  expect(withWaits({ open: 'owner' }, { rows: 2, lowMs: 1, highMs: 2, sample: 30 }).text).toContain('Ajanlara kalan 1 iş. Biri senin adımını bekliyor.')
  const held = withWaits({ open: 'owner', doing: 'other', written: 'owner' })
  expect(held.text).toContain("Ajanlara kalan iş yok. 2'si senin adımını bekliyor. Biri başka birinde bekliyor.")
  const mine = held.r.stated.find((i: any) => i.row.waits === 'owner')
  expect(clean(V.rowHead(mine, ctxOf(), tr, NOW))).toContain('Sende')
  expect(V.rowHead(held.r.stated.find((i: any) => i.row.waits === 'other'), ctxOf(), tr, NOW)).toContain('waits-other')
  expect(clean(V.answer(req(), M.counts(req().stated), W.en, page))).toContain('40% done. 2 left for the agents.')
})

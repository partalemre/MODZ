import { expect, test } from 'claude-code/testing'

import '../page/project-words.js'
import '../page/project-trade.js'
import '../page/project-model.js'
import '../page/project-view.js'
import '../page/project-plan.js'
import '../page/project-detail.js'

import './fixtures/project-page.js'

// The page's scripts hand their functions over through the global object. The fixture counts back from the clock and
// stamps its file 20 s before it, so its "now" is read back from it.
const g = globalThis as unknown as Record<string, any>
const page = g.PROJECT_PAGE
const NOW = page.at + 20000
const M = g.ProjectModel, V = g.ProjectView, D = g.ProjectDetail
const W = g.PROJECT_WORDS
const tr = W.tr
const emptyCtx = () => ({ open: new Set<string>(), steps: new Set<string>(), serves: M.serves(page.ledger, page.asks), at: page.at })
const P = g.ProjectPlan, T = g.ProjectTrade
const clean = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

test('left open: stated rows not seen or dropped, then half-done plans, then asks with neither', () => {
  const lo = M.leftOpen(M.requests(page))
  expect(lo.stated.map((i: any) => i.key)).toEqual(['R4', 'R3', 'R6', 'R2'])
  // The alerjen and upload asks: no row, latest list unfinished. The live reviews thread is under way, not left open.
  expect(lo.halfDone.map((i: any) => i.asks[0].text.slice(0, 14))).toEqual(['Sipariş formun', 'Kampanya görse'])
  // "Eskisine dön" has neither a row nor a list; the logo ask has a finished list and is not left open.
  expect(lo.noPlan.map((i: any) => i.asks[0].text)).toEqual(['Bunu beğenmedim, eskisine dön.'])
})

test('a follow-up belongs to the thread it continues and is not a request of its own', () => {
  const items = M.requests(page)
  const r3 = items.find((i: any) => i.key === 'R3')
  expect(r3.asks.length).toBe(2)
  expect(items.filter((i: any) => i.kind === 'measured' && i.asks.some((a: any) => a.follows)).every((i: any) => !i.asks[0].follows)).toBe(true)
  expect(r3.missing).toBe(0)
  expect(items.find((i: any) => i.key === 'R5').missing).toBe(1)
})

test('an ask with no row reads "no evidence", never done, even when every step is ticked', () => {
  const logo = M.requests(page).find((i: any) => i.asks[0].text.startsWith('Logoyu'))
  expect(M.stateOf(logo)).toBe('none')
  const head = clean(V.head(logo, false, tr, NOW))
  expect(head).toContain('kanıt yok')
  for (const done of [tr.state.seen, tr.state.live, tr.state.written]) expect(head).not.toContain(done)
  const body = D.body(logo, emptyCtx(), tr, NOW).map((b: any) => b.html).join('')
  expect(body).toContain('chip st-none')
  expect(body).not.toContain('st-seen')
})

test('a helper with no price prints no money, and a sum says when parts were left out', () => {
  const r3 = M.requests(page).find((i: any) => i.key === 'R3')
  const qr = r3.asks[0].helpers.find((h: any) => h.usd === null)
  const key = `R3/${r3.asks[0].id}/l0/s3`
  const blocks = D.body(r3, { ...emptyCtx(), steps: new Set([key]) }, tr, NOW)
  const more = blocks.find((b: any) => b.key === `${key}/more`).html
  expect(more).toContain(qr.description)
  expect(more).not.toContain('$')
  expect(V.money(null)).toBe('')
  expect(V.money(0.001)).toBe('<$0.01')
  const totals = M.totals(r3.asks)
  expect(totals.unpriced).toBe(1)
  expect(blocks[0].html).toContain(tr.partPriced(1))
})

test('a step ticked in bulk says so and shows no time', () => {
  const r2 = M.requests(page).find((i: any) => i.key === 'R2')
  const steps = D.body(r2, emptyCtx(), tr, NOW).filter((b: any) => b.html.includes('rb-step'))
  expect(steps.length).toBe(4)
  for (const s of steps) {
    expect(s.html).toContain(tr.bulk)
    expect(s.html).not.toMatch(/\d+ (dk|sn|sa)</)
  }
  expect(steps[3].html).toContain('R2 için')
})

test('a redraw with new data keeps the open request and step open', () => {
  const ctx = { ...emptyCtx(), open: new Set(['R3']) }
  const r3 = M.requests(page).find((i: any) => i.key === 'R3')
  const stepKey = `R3/${r3.asks[0].id}/l0/s1`
  ctx.steps.add(stepKey)
  const first = D.list(M.requests(page), ctx, tr, NOW)
  const moved = { ...page, at: page.at + 5000, asks: page.asks.map((a: any) => (a.isLive ? { ...a, ms: a.ms + 5000, tokens: a.tokens + 900 } : a)) }
  const second = D.list(M.requests(moved), ctx, tr, NOW + 5000)
  for (const list of [first, second]) {
    expect(list.find((b: any) => b.key === 'R3').html).toContain('aria-expanded="true"')
    expect(list.some((b: any) => b.key === `${stepKey}/more`)).toBe(true)
  }
  // Only blocks whose data moved differ: the open request's blocks are byte for byte the same.
  const same = (k: string) => first.find((b: any) => b.key === k)?.html === second.find((b: any) => b.key === k)?.html
  expect(first.filter((b: any) => b.key.startsWith('R3')).every((b: any) => same(b.key))).toBe(true)
})

test('an old data file takes its live marks off', () => {
  expect(M.pageNow(page, NOW).asks.some((a: any) => a.isLive)).toBe(true)
  const later = M.pageNow(page, NOW + 10 * 60000)
  expect(later.project.isLive).toBe(false)
  expect(later.asks.some((a: any) => a.isLive)).toBe(false)
})

test('with an empty ledger every thread is a request in his own words, and none reads done', () => {
  const empty = { ...page, ledger: { ...page.ledger, requests: [] } }
  const items = M.requests(empty)
  expect(items.every((i: any) => i.kind === 'measured' && M.stateOf(i) === 'none')).toBe(true)
  expect(items.length).toBe(11)
  const lo = M.leftOpen(items)
  expect(lo.stated.length).toBe(0)
  expect(clean(V.leftOpen(lo, tr, NOW, false))).toContain(tr.loHalf)
})

test('filter, search and sort', () => {
  const items = M.requests(page)
  expect(M.filter(items, { kind: 'stated', state: 'all', query: '' }).length).toBe(6)
  expect(M.filter(items, { kind: 'all', state: 'none', query: '' }).every((i: any) => !i.row)).toBe(true)
  expect(M.filter(items, { kind: 'all', state: 'all', query: 'whatsapp' }).map((i: any) => i.key)).toEqual(['R3'])
  const old = M.sort(items, 'old')
  expect(Date.parse(old[0].at)).toBeLessThan(Date.parse(old.at(-1).at))
})

test('the drawn page carries no undefined, NaN or null', () => {
  const ctx = { ...emptyCtx(), open: new Set(M.requests(page).map((i: any) => i.key)) }
  for (const w of [W.tr, W.en]) {
    const html = [V.header(page, w, NOW), V.band(M.requests(page), w), V.leftOpen(M.leftOpen(M.requests(page)), w, NOW, true),
      ...D.list(M.requests(page), ctx, w, NOW).map((b: any) => b.html), D.crew(page, w), D.sources(page, w)].join('')
    expect(clean(html)).not.toMatch(/undefined|NaN|\bnull\b/)
  }
})

test('both languages have every word', () => {
  const shape = (o: any): string[] => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? shape(v).map(s => `${k}.${s}`) : [`${k}:${typeof v}`])).sort()
  expect(shape(W.en)).toEqual(shape(W.tr))
})

test('a stone is as wide as its request spent; one with nothing measured keeps the least width', () => {
  expect(M.stone(0, 1000)).toBe(M.STONE_MIN)
  expect(M.stone(1000, 1000)).toBe(M.STONE_MAX)
  expect(M.stone(500, 1000)).toBeGreaterThan(M.STONE_MIN)
  const items = M.requests(page), top = Math.max(...items.map((i: any) => i.totals.tokens))
  const biggest = items.find((i: any) => i.totals.tokens === top)
  expect(V.band(items, tr)).toContain(`width:${M.STONE_MAX.toFixed(1)}px`)
  expect(biggest.totals.tokens).toBeGreaterThan(0)
})

test('the band answers his question in one sentence and its card says who said what', () => {
  expect(V.answer(M.requests(page), tr)).toBe('11 istek: 4 tanesi kayıtta bitmemiş, 5 tanesi için hiçbir şey söylenmemiş (2 tanesinin planı yarım kalmış).')
  const r3 = M.requests(page).find((i: any) => i.key === 'R3')
  const card = clean(V.stoneCard(r3, tr))
  for (const part of ['R3', tr.state.doing, tr.by.chat, '4/6 adım işaretli', '3.2 sa', 'token', 'liste fiyatı']) expect(card).toContain(part)
  const logo = M.requests(page).find((i: any) => i.asks[0].text.startsWith('Logoyu'))
  expect(clean(V.stoneCard(logo, tr))).toContain('kanıt yok')
})

test('helpers go by the job MODZ names them, the raw type only in the hover card', () => {
  expect(T.tradeOf({ type: 'Explore', description: 'Find the pane code' })).toBe('scout')
  expect(T.tradeOf({ type: 'general-purpose', description: 'Giriş yönlendirmesini düzelt' })).toBe('build')
  expect(T.tradeOf({ type: 'general-purpose', description: '' })).toBe('cook')
  expect(T.model('claude-opus-5-5')).toBe('Opus 5.5')
  expect(T.model('')).toBe('')
  const crew = D.crew(page, tr)
  expect(clean(crew)).toContain('Keşif')
  expect(clean(crew)).not.toMatch(/general-purpose|Explore/)
  expect(crew).toContain('general-purpose')
  expect(Object.keys(tr.trades).sort()).toEqual(['build', 'cook', 'design', 'guard', 'lead', 'plan', 'radio', 'read', 'review', 'run', 'scout', 'search', 'ship', 'test', 'web', 'write'])
})

test('the plan is drawn to time: unknown times are short dashed stubs, helpers branch from their step', () => {
  const r3 = M.requests(page).find((i: any) => i.key === 'R3'), ask = r3.asks[0]
  const lay = P.layout(ask, 0, page.at)
  const total = lay.steps.reduce((sum: number, s: any) => sum + s.w, 0)
  expect(Math.round(total)).toBe(100)
  expect(lay.steps[1].w).toBeGreaterThan(lay.steps[0].w)
  expect(lay.steps[4].isTimed).toBe(false)
  expect(lay.steps[4].w).toBe(5)
  expect(lay.branches.map((b: any) => b.step)).toEqual([0, 3])
  expect(lay.branches[0].x).toBe(lay.steps[0].x)
  const html = P.draw(r3, ask, 0, emptyCtx(), tr)
  expect(html).toContain('is-stub')
  expect(clean(html)).toContain('Planlama · 14 dk · 120k token · $0.61')
  const bulk = M.requests(page).find((i: any) => i.key === 'R2')
  const alone = P.layout(bulk.asks[0], 0, page.at)
  expect(alone.steps.every((s: any) => !s.isTimed && s.w === 25)).toBe(true)
  // No step timed: the one helper is measured against itself, and the drawing says so.
  expect(alone.isAlone).toBe(true)
  expect(clean(P.draw(bulk, bulk.asks[0], 0, emptyCtx(), tr))).toContain(tr.drawAlone)
})

test('a step card and a helper card carry everything measured, and no price when there is none', () => {
  const r3 = M.requests(page).find((i: any) => i.key === 'R3'), ask = r3.asks[0]
  const qr = ask.helpers.find((h: any) => h.usd === null)
  const card = clean(P.helperCard(qr, tr))
  for (const part of ['QR kodlarını üret', 'Kod yazımı', 'general-purpose', tr.modelUnknown, '9 dk', '64k token', tr.noPrice]) expect(card).toContain(part)
  expect(card).not.toContain('$')
  const step = clean(P.stepCard(ask.lists[0].steps[0], [ask.helpers[0]], ['R3'], tr))
  for (const part of ['Formu planla', '20 dk', '1 yardımcı', 'R3']) expect(step).toContain(part)
  const going = { ...ask.lists[0].steps[0], status: 'in_progress' }
  expect(clean(P.stepCard(going, [], [], tr, false))).toContain(tr.stalled)
  expect(clean(P.stepCard(going, [], [], tr, true))).toContain(tr.status.in_progress)
})

test('a 2000-character message stays one row in the list', () => {
  const long = { ...page, ledger: { ...page.ledger, requests: [] }, asks: page.asks.map((a: any, i: number) => (i === page.asks.length - 1 ? { ...a, text: 'ş'.repeat(2000) } : a)) }
  const item = M.requests(long).find((i: any) => i.asks[0].text.length === 2000)
  const head = V.head(item, false, tr, NOW)
  expect(head).toContain('class="rtext"')
  expect((head.match(/<button/g) ?? []).length).toBe(1)
})

test('a step named with list -1 links to that ask\'s last list', () => {
  const ask = page.asks.find((a: any) => a.lists.length === 1 && a.lists[0].steps.length > 2)
  const ledger = { ...page.ledger, requests: [{ ...page.ledger.requests[0], id: 'R9', steps: [{ ask: ask.id, list: -1, step: 2 }] }] }
  expect(M.serves(ledger, page.asks).get(`${ask.id}|0|2`)).toEqual(['R9'])
  expect(M.stepAt(ask, -1, 2)).toBe(ask.lists[0].steps[2])
  expect(M.stepAt(ask, 5, 0)).toBe(null)
})

test('a thread of many short follow-ups reads as one dated list, a long one folds, plans stay in time order', () => {
  const root = page.asks.find((a: any) => a.text.startsWith('Müşteri yorumları'))
  const extra = Array.from({ length: 12 }, (_, i) => ({ ...root, id: `${root.chat}:f${i}`, follows: root.id, lists: [], helpers: [], looseHelpers: [], isLive: false,
    at: new Date(Date.parse(root.at) + (i + 1) * 60000).toISOString(), text: i === 3 ? 'u'.repeat(400) : 'Evet, düzelt' }))
  const moved = { ...page, asks: [...extra, ...page.asks] }
  const item = M.requests(moved).find((i: any) => i.asks[0].id === root.id)
  const blocks = D.body(item, { ...emptyCtx(), serves: M.serves(moved.ledger, moved.asks) }, tr, NOW)
  const follows = blocks.filter((b: any) => b.html.includes('rb-follows'))
  expect(follows.length).toBe(1)
  expect(clean(follows[0].html)).toContain(tr.followUps(12))
  expect((follows[0].html.match(/<details>/g) ?? []).length).toBe(1)
  // The root's plan, then the follow-ups, then the live follow-up's plan: the order they happened in.
  const keys = blocks.map((b: any) => b.key)
  const planOf = (id: string) => keys.indexOf(`${item.key}/${id}/l0`)
  const live = item.asks.find((a: any) => a.isLive)
  expect(planOf(root.id)).toBeLessThan(keys.indexOf(follows[0].key))
  expect(keys.indexOf(follows[0].key)).toBeLessThan(planOf(live.id))
})

test('hundreds of stones narrow so the band stays a few rows', () => {
  expect(M.stone(1000, 1000, 500)).toBeLessThan(M.STONE_MAX)
  expect(M.stone(0, 1000, 500)).toBeLessThan(M.STONE_MIN)
})

test('a plan the chat replaced folds to one line; only the newest is drawn', () => {
  const r3 = M.requests(page).find((i: any) => i.key === 'R3'), ask = r3.asks[0]
  const twice = { ...ask, lists: [ask.lists[0], ask.lists[0]] }
  const blocks = D.body({ ...r3, asks: [twice] }, emptyCtx(), tr, NOW)
  const older = blocks.find((b: any) => b.key.endsWith('/l0')).html
  expect(older).toContain('<details>')
  expect(older).not.toContain('plan-draw')
  expect(blocks.find((b: any) => b.key.endsWith('/l1')).html).toContain('plan-draw')
})

test('lengths follow time only when at least half the steps were timed; otherwise all steps are equal', () => {
  const r3 = M.requests(page).find((i: any) => i.key === 'R3')
  const prop = P.layout(r3.asks[0], 0, page.at)
  expect(prop.isEqual).toBe(false)
  expect(prop.steps[1].w).toBeGreaterThan(prop.steps[0].w)
  const allergen = M.requests(page).find((i: any) => i.asks[0].text.startsWith('Sipariş formunda'))
  const eq = P.layout(allergen.asks[0], 0, page.at)
  expect(eq.isEqual).toBe(true)
  expect(eq.steps.map((s: any) => s.w.toFixed(2))).toEqual(['33.33', '33.33', '33.33'])
  expect(eq.steps.map((s: any) => s.isTimed)).toEqual([true, false, false])
  const html = P.draw(allergen, allergen.asks[0], 0, emptyCtx(), tr)
  expect(clean(html)).toContain(tr.drawEqual)
  expect(clean(html)).toContain('11 dk')
  expect(clean(P.draw(r3, r3.asks[0], 0, emptyCtx(), tr))).not.toContain(tr.drawEqual)
})

test('an empty ledger reads as not compiled yet: calm stones, how to compile, no-record messages folded', () => {
  const empty = { ...page, ledger: { ...page.ledger, requests: [] } }
  const items = M.requests(empty)
  expect(V.answer(items, tr)).toBe('11 istek var; henüz derlenmedi. Ölçülen 4 tanesinin planı yarım kalmış.')
  const band = V.band(items, tr)
  expect(band).toContain('st-plain')
  expect(band).not.toContain('mark st-none')
  expect(clean(band)).toContain('Geçmiş istekleri derle')
  const lo = clean(V.leftOpen(M.leftOpen(items), tr, NOW, false))
  expect(lo).toContain(tr.loHalf)
  expect(lo).toContain(tr.loNoneFold(M.leftOpen(items).noPlan.length))
  expect(V.leftOpen(M.leftOpen(items), tr, NOW, false)).toContain('<details class="lo-fold">')
  expect(V.band(M.requests(page), tr)).toContain('mark st-none')
})

test('a half-done plan whose chat is live now is under way, not left open', () => {
  const lo = M.leftOpen(M.requests({ ...page, ledger: { ...page.ledger, requests: [] } }))
  expect(lo.halfDone.some((i: any) => i.isLive)).toBe(false)
  expect(lo.going.length).toBe(1)
  expect(clean(V.leftOpen(lo, tr, NOW, false))).toContain(tr.loGoing)
})

test('before any row exists a request reads "not compiled yet", not "no evidence"', () => {
  const empty = { ...page, ledger: { ...page.ledger, requests: [] } }
  const it = M.requests(empty)[0]
  const ctx = { ...emptyCtx(), open: new Set([it.key]), hasRows: false }
  const html = D.list([it], ctx, tr, NOW).map((b: any) => b.html).join('')
  expect(clean(html)).toContain(tr.notCompiled)
  expect(clean(html)).toContain(tr.noRecordYet)
  expect(html).not.toContain('chip st-none')
})

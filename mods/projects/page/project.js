// One project's page. Reads window.PROJECT_PAGE from p/<key>.js (re-read every few seconds) and draws it; a redraw
// replaces only the blocks whose text changed, so what is open, hovered, focused, scrolled and typed stays.
const pg$ = id => document.getElementById(id)
const PG_POLL_MS = 5000
const PG_TICK_MS = 60000
const PG_TIP_DELAY_MS = 180
const PG_ENTRANCE_MS = 1600
const PG_NAME = /^[A-Za-z0-9_-]{1,80}$/
const pgM = globalThis.ProjectModel, pgV = globalThis.ProjectView, pgD = globalThis.ProjectDetail

const pgParams = [new URLSearchParams(location.search), new URLSearchParams(location.hash.slice(1))]
const pgParam = name => pgParams.map(p => p.get(name)).find(Boolean) ?? ''
const pgName = PG_NAME.test(pgParam('p')) ? pgParam('p') : ''
// `open` holds everything a press opened: a request by its key, and `step:`, `old:`, `all:`, `sec:` for what is inside.
// A link can open the page on one state (`g`) or one way of listing (`v`), so a view can be kept or sent.
const pgOneOf = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback)
const ui = { open: new Set(pgParam('r').split(',').filter(Boolean)), group: pgOneOf(pgParam('g'), pgM.GROUPS, 'all'), query: pgParam('q'), view: pgOneOf(pgParam('v'), ['state', 'topic', 'time'], 'state') }
pg$('query').value = ui.query
let pgDrawnAt = null, pgEntering = '', pgHasData = false
const pgDrawn = new Map()

const pgWords = () => globalThis.PROJECT_WORDS[window.PROJECT_PAGE?.language === 'tr' || (!window.PROJECT_PAGE && navigator.language.startsWith('tr')) ? 'tr' : 'en']

// Sets a region's HTML only when it changed, keeping it as it is otherwise.
function pgSet(id, html) {
  if (pgDrawn.get(id) === html) return
  pgDrawn.set(id, html)
  pg$(id).innerHTML = html
  pg$(id).hidden = !html
}

function pgBlock(html, isEntering) {
  const t = document.createElement('template')
  t.innerHTML = html.trim()
  const fresh = t.content.firstElementChild
  fresh.pgHtml = html
  if (isEntering) fresh.classList.add('enter')
  return fresh
}
// The list is one flat run of keyed blocks: unchanged blocks stay the same nodes, the rest are swapped in place.
function pgPatch(box, items) {
  const old = new Map([...box.children].map(el => [el.dataset.key, el]))
  const heldBlock = document.activeElement?.closest?.('#list [data-key]')?.dataset.key
  const heldToggle = document.activeElement?.dataset?.toggle
  let prev = null
  for (const { key, html } of items) {
    let el = old.get(key)
    if (!el || el.pgHtml !== html) {
      const fresh = pgBlock(html, key === pgEntering)
      if (el) el.replaceWith(fresh)
      el = fresh
    }
    old.delete(key)
    const want = prev ? prev.nextElementSibling : box.firstElementChild
    if (want !== el) box.insertBefore(el, want)
    prev = el
  }
  for (const el of old.values()) el.remove()
  if (heldBlock && !box.contains(document.activeElement)) {
    const block = box.querySelector(`[data-key="${CSS.escape(heldBlock)}"]`)
    const again = (heldToggle && block?.querySelector(`[data-toggle="${CSS.escape(heldToggle)}"]`)) || block?.querySelector('button') || block
    again?.focus?.({ preventScroll: true })
  }
}

function pgTools(w, hasRows) {
  if (pg$('query').placeholder !== w.search) {
    pg$('query').placeholder = w.search
    pg$('query').setAttribute('aria-label', w.search)
    pg$('views').setAttribute('aria-label', w.viewLabel)
    pg$('legend').setAttribute('aria-label', w.requests)
    pg$('req-title').textContent = w.requests
  }
  pgSet('views', hasRows ? Object.entries(w.views).map(([k, label]) => `<button type="button" data-view="${k}" aria-pressed="${ui.view === k}">${label}</button>`).join('') : '')
}

function pgDraw() {
  const raw = window.PROJECT_PAGE
  if (!raw || !globalThis.PROJECT_WORDS) return
  const w = pgWords(), now = Date.now(), page = pgM.pageNow(raw, now)
  const req = pgM.requests(page), counts = pgM.counts(req.stated)
  document.documentElement.lang = page.language === 'tr' ? 'tr' : 'en'
  document.title = w.title(page.project.name)
  pgSet('top', pgV.header(page, w, now))
  pg$('hero').hidden = false
  pg$('main').hidden = false
  pgSet('answer', pgV.answer(req, counts, w, page))
  pgSet('map', pgV.map(req.stated, ui.group, w, now))
  pgSet('legend', pgV.legend(counts, ui.group, w))
  pgSet('trio', page.asks.length || req.stated.length ? pgV.trio(page, req, w, now) : '')
  pgTools(w, req.stated.length > 0)
  const ctx = { open: ui.open, group: ui.group, query: ui.query, view: ui.view }
  const blocks = pgD.list(req, ctx, w, now)
  const shown = pgM.filter(req.stated, ctx).length
  pg$('shown').textContent = !blocks.length ? (page.asks.length || req.stated.length ? w.noMatch : '') : req.stated.length ? w.shown(shown, req.stated.length) : ''
  pgPatch(pg$('list'), blocks)
  pgSet('crew', pgD.crew(page, w))
  pgSet('log', pgD.log(page, ctx, w, now))
  pgSet('outside', pgD.outside(page, w, now))
  pgSet('sources', pgD.sources(page, w))
  pgEntering = ''
}

function pgToggle(key) {
  if (ui.open.has(key)) ui.open.delete(key)
  else { ui.open.add(key); pgEntering = key }
  pgDraw()
}
const pgSectionOf = item => (!item.row ? 'unlisted' : ui.view === 'state' ? `group:${item.group}` : ui.view === 'topic' ? `topic:${pgM.topicOf(item)}` : 'time')
// From the map or the three columns: the request is shown (filters cleared if they hide it), opened and focused.
function pgGo(key) {
  const req = pgM.requests(window.PROJECT_PAGE)
  const item = [...req.stated, ...req.unlisted].find(i => i.key === key)
  if (!item) return
  if (!pgM.filter([item], ui).length) {
    Object.assign(ui, { group: 'all', query: '' })
    pg$('query').value = ''
  }
  if (!item.row) ui.open.add('sec:unlisted')
  ui.open.add(`all:${pgSectionOf(item)}`)
  if (!ui.open.has(key)) { ui.open.add(key); pgEntering = key }
  pgDraw()
  const head = pg$('list').querySelector(`[data-key="${CSS.escape(key)}"] button`)
  head?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  head?.focus({ preventScroll: true })
}

document.addEventListener('click', e => {
  const t = e.target.closest?.('[data-toggle],[data-go],[data-group],[data-view],[data-jump]')
  if (!t) return
  if (t.dataset.toggle) pgToggle(t.dataset.toggle)
  else if (t.dataset.go) pgGo(t.dataset.go)
  else if (t.dataset.group) { ui.group = ui.group === t.dataset.group ? 'all' : t.dataset.group; pgDraw() }
  else if (t.dataset.view) { ui.view = t.dataset.view; pgDraw() }
  else {
    Object.assign(ui, { group: 'all', view: 'state', query: '' })
    pg$('query').value = ''
    pgDraw()
    pg$('requests').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
})
pg$('query').addEventListener('input', e => { ui.query = e.target.value; pgDraw() })

let pgTipTimer = null, pgTipFor = null
function pgPlaceTip(x, y) {
  const tip = pg$('tip'), below = y + 18
  tip.style.left = `${Math.max(8, Math.min(x + 14, innerWidth - tip.offsetWidth - 8))}px`
  tip.style.top = `${below + tip.offsetHeight > innerHeight ? Math.max(8, y - tip.offsetHeight - 10) : below}px`
}
function pgTip(target, x, y, delay) {
  pgTipFor = target
  clearTimeout(pgTipTimer)
  pg$('tip').hidden = true
  if (target) pgTipTimer = setTimeout(() => { pg$('tip').innerHTML = target.dataset.tip; pg$('tip').hidden = false; pgPlaceTip(x, y) }, delay)
}
document.addEventListener('mousemove', e => {
  const t = e.target.closest?.('[data-tip]') ?? null
  if (t === pgTipFor) { if (!pg$('tip').hidden) pgPlaceTip(e.clientX, e.clientY); return }
  pgTip(t, e.clientX, e.clientY, PG_TIP_DELAY_MS)
})
// The same card for the keyboard: it stands under the thing in focus.
document.addEventListener('focusin', e => {
  const t = e.target.closest?.('[data-tip]') ?? null
  if (!t || !e.target.matches(':focus-visible')) return
  const box = t.getBoundingClientRect()
  pgTip(t, box.left, box.bottom - 12, 0)
})
document.addEventListener('focusout', () => pgTip(null, 0, 0, 0))
document.addEventListener('keydown', e => { if (e.key === 'Escape') pgTip(null, 0, 0, 0) })

// The data file calls this on every read; only a file that moved is drawn at once, the clock does the rest.
window.onProjectPage = () => {
  pgHasData = true
  if (window.PROJECT_PAGE?.at === pgDrawnAt) return
  pgDrawnAt = window.PROJECT_PAGE?.at
  pgDraw()
  setTimeout(() => document.body.classList.remove('first'), PG_ENTRANCE_MS)
}
function pgRead() {
  const next = document.createElement('script')
  next.src = `p/${pgName}.js?t=${Date.now()}`
  next.onload = () => next.remove()
  next.onerror = () => { next.remove(); if (!pgHasData) pg$('status').textContent = pgWords().noData }
  document.body.append(next)
}
if (!pgName) pg$('status').textContent = pgWords().noKey
// A page published as one file carries its data with it: there is no file beside it to read again.
else if (globalThis.PAGE_EMBEDDED) {
  window.onProjectPage()
  setInterval(() => { if (!getSelection()?.toString()) pgDraw() }, PG_TICK_MS)
} else {
  pg$('status').textContent = pgWords().loading
  pgRead()
  setInterval(pgRead, PG_POLL_MS)
  // Text being selected is left alone until it is let go.
  setInterval(() => { if (!getSelection()?.toString()) pgDraw() }, PG_TICK_MS)
}

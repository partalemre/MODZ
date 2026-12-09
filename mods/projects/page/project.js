// One project's page. Reads window.PROJECT_PAGE from p/<key>.js (re-read every few seconds) and draws it; a redraw
// replaces only the blocks whose text changed, so what is open, hovered, focused, scrolled and typed stays.
const pg$ = id => document.getElementById(id)
const PG_POLL_MS = 5000
const PG_TICK_MS = 60000
const PG_TIP_DELAY_MS = 180
const PG_ENTRANCE_MS = 1200
const PG_STAGGER_MAX = 12
const PG_NAME = /^[A-Za-z0-9_-]{1,80}$/
const pgM = globalThis.ProjectModel, pgV = globalThis.ProjectView, pgD = globalThis.ProjectDetail

const pgParams = [new URLSearchParams(location.search), new URLSearchParams(location.hash.slice(1))]
const pgParam = name => pgParams.map(p => p.get(name)).find(Boolean) ?? ''
const pgName = PG_NAME.test(pgParam('p')) ? pgParam('p') : ''
const ui = { open: new Set(pgParam('r').split(',').filter(Boolean)), steps: new Set(pgParam('s') ? [pgParam('s')] : []), kind: 'all', state: 'all', query: pgParam('q'), sort: 'new', showAll: false }
pg$('query').value = ui.query
let pgDrawnAt = null, pgEntering = '', pgHasData = false
const pgDrawn = new Map()

const pgWords = () => globalThis.PROJECT_WORDS[window.PROJECT_PAGE?.language === 'tr' ? 'tr' : 'en']

// Sets a region's HTML only when it changed, keeping it as it is otherwise.
function pgSet(id, html) {
  if (pgDrawn.get(id) === html) return
  pgDrawn.set(id, html)
  pg$(id).innerHTML = html
}

function pgBlock(html, isEntering, index) {
  const t = document.createElement('template')
  t.innerHTML = html.trim()
  const fresh = t.content.firstElementChild
  fresh.pgHtml = html
  if (isEntering) { fresh.classList.add('enter'); fresh.style.setProperty('--i', String(Math.min(index, PG_STAGGER_MAX))) }
  return fresh
}
// The list is one flat run of keyed blocks: unchanged blocks stay the same nodes, the rest are swapped in place.
function pgPatch(box, items) {
  const old = new Map([...box.children].map(el => [el.dataset.key, el]))
  const heldBlock = document.activeElement?.closest?.('#list [data-key]')?.dataset.key
  let prev = null, entered = 0
  for (const { key, html } of items) {
    let el = old.get(key)
    if (!el || el.pgHtml !== html) {
      const isEntering = !el && Boolean(pgEntering) && key.startsWith(`${pgEntering}/`)
      const fresh = pgBlock(html, isEntering, isEntering ? entered++ : 0)
      if (el) el.replaceWith(fresh)
      el = fresh
    }
    old.delete(key)
    const want = prev ? prev.nextElementSibling : box.firstElementChild
    if (want !== el) box.insertBefore(el, want)
    prev = el
  }
  for (const el of old.values()) el.remove()
  if (heldBlock && !box.contains(document.activeElement)) box.querySelector(`[data-key="${CSS.escape(heldBlock)}"] button`)?.focus({ preventScroll: true })
}

function pgTools(w, items) {
  if (pg$('query').placeholder !== w.search) {
    pg$('query').placeholder = w.search
    pg$('query').setAttribute('aria-label', w.search)
    pg$('kinds').setAttribute('aria-label', w.requests)
    pg$('state').setAttribute('aria-label', w.stateAll)
    pg$('sort-label').textContent = w.sortLabel
    pg$('sort').innerHTML = Object.entries(w.sorts).map(([k, label]) => `<option value="${k}">${label}</option>`).join('')
  }
  const kindCount = k => items.filter(i => k === 'all' || i.kind === k).length
  pgSet('kinds', [['all', w.kindAll], ['stated', w.kindStated], ['measured', w.kindMeasured]].map(([k, label]) => `<button type="button" data-kind="${k}" aria-pressed="${ui.kind === k}">${label} <span>${kindCount(k)}</span></button>`).join(''))
  const states = ['all', 'none', ...pgM.STATES].filter(s => s === 'all' || s === ui.state || items.some(i => pgM.stateOf(i) === s))
  pgSet('state', states.map(s => `<option value="${s}"${s === ui.state ? ' selected' : ''}>${s === 'all' ? w.stateAll : w.state[s]}</option>`).join(''))
  pg$('sort').value = ui.sort
}

function pgDraw() {
  const raw = window.PROJECT_PAGE
  if (!raw || !globalThis.PROJECT_WORDS) return
  const w = pgWords(), now = Date.now(), page = pgM.pageNow(raw, now)
  const items = pgM.requests(page)
  document.documentElement.lang = page.language === 'tr' ? 'tr' : 'en'
  document.title = w.title(page.project.name)
  pgSet('top', pgV.header(page, w, now))
  pgSet('band', items.length ? pgV.band(items, w) : '')
  pgSet('left-open', pgV.leftOpen(pgM.leftOpen(items), w, now, ui.showAll))
  pg$('req-title').textContent = w.requests
  pg$('req-how').textContent = w.listHow
  pgTools(w, items)
  const shown = pgM.sort(pgM.filter(items, ui), ui.sort)
  pg$('shown').textContent = shown.length ? w.shown(shown.length, items.length) : w.noMatch
  const ctx = { open: ui.open, steps: ui.steps, serves: pgM.serves(page.ledger, page.asks), at: page.at, hasRows: page.ledger.requests.length > 0 }
  pgPatch(pg$('list'), pgD.list(shown, ctx, w, now))
  pgSet('crew', pgD.crew(page, w))
  pgSet('sources', pgD.sources(page, w))
  pgEntering = ''
  const lit = pgLit
  pgLit = ''
  pgLight(lit)
}

function pgToggle(set, key) {
  if (set.has(key)) set.delete(key)
  else { set.add(key); pgEntering = key }
  pgDraw()
}
// From the band or the left-open list: the request is shown (filters cleared if they hide it), opened and focused.
function pgGo(key) {
  if (!pgM.filter(pgM.requests(window.PROJECT_PAGE), ui).some(i => i.key === key)) {
    Object.assign(ui, { kind: 'all', state: 'all', query: '' })
    pg$('query').value = ''
  }
  if (!ui.open.has(key)) { ui.open.add(key); pgEntering = key }
  pgDraw()
  const head = pg$('list').querySelector(`[data-key="${CSS.escape(key)}"] button`)
  head?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  head?.focus({ preventScroll: true })
}

document.addEventListener('click', e => {
  const t = e.target.closest?.('[data-req],[data-step],[data-go],[data-kind],[data-show-all]')
  if (!t) return
  if (t.dataset.req) pgToggle(ui.open, t.dataset.req)
  else if (t.dataset.step) pgToggle(ui.steps, t.dataset.step)
  else if (t.dataset.go) pgGo(t.dataset.go)
  else if (t.dataset.kind) { ui.kind = t.dataset.kind; pgDraw() }
  else { ui.showAll = true; pgDraw() }
})
pg$('query').addEventListener('input', e => { ui.query = e.target.value; pgDraw() })
pg$('state').addEventListener('change', e => { ui.state = e.target.value; pgDraw() })
pg$('sort').addEventListener('change', e => { ui.sort = e.target.value; pgDraw() })

let pgTipTimer = null, pgTipFor = null
function pgPlaceTip(e) {
  const tip = pg$('tip'), below = e.clientY + 18
  tip.style.left = `${Math.max(8, Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8))}px`
  tip.style.top = `${below + tip.offsetHeight > innerHeight ? Math.max(8, e.clientY - tip.offsetHeight - 10) : below}px`
}
document.addEventListener('mousemove', e => {
  const t = e.target.closest?.('[data-tip]') ?? null
  if (t === pgTipFor) { if (!pg$('tip').hidden) pgPlaceTip(e); return }
  pgTipFor = t
  clearTimeout(pgTipTimer)
  pg$('tip').hidden = true
  if (t) pgTipTimer = setTimeout(() => { pg$('tip').innerHTML = t.dataset.tip; pg$('tip').hidden = false; pgPlaceTip(e) }, PG_TIP_DELAY_MS)
})

// A step or helper lights up in the drawing and in the list at once, wherever the pointer is on it.
let pgLit = ''
function pgLight(key) {
  if (key === pgLit) return
  for (const el of document.querySelectorAll('.is-lit')) el.classList.remove('is-lit')
  pgLit = key
  if (key) for (const el of document.querySelectorAll(`[data-lit="${CSS.escape(key)}"]`)) el.classList.add('is-lit')
}
document.addEventListener('mouseover', e => pgLight(e.target.closest?.('[data-lit]')?.dataset.lit ?? ''))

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
else {
  pg$('status').textContent = pgWords().loading
  pgRead()
  setInterval(pgRead, PG_POLL_MS)
  // Text being selected is left alone until it is let go.
  setInterval(() => { if (!getSelection()?.toString()) pgDraw() }, PG_TICK_MS)
}

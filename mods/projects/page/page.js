// The board. Reads window.BOARD (data.js, re-read every 20 s) and draws one row per project; projects-view.js makes
// the text. A redraw replaces only the rows whose text changed, so hover, focus and what is open stay.
const $ = id => document.getElementById(id)
const TIP_DELAY_MS = 180
const READ_MS = 20000
// "5 min ago" and the live marks move with the clock, not only with the data: the page draws again each minute.
const TICK_MS = 60000
const bV = globalThis.BoardView
const say = () => globalThis.BOARD_WORDS[window.BOARD?.language === 'tr' || (!window.BOARD && navigator.language.startsWith('tr')) ? 'tr' : 'en']

const open = new Set(decodeURIComponent(location.hash.slice(1)).split('|').filter(Boolean))
let drawnAt = null, topHtml = ''

function block(html) {
  const t = document.createElement('template')
  t.innerHTML = html.trim()
  const fresh = t.content.firstElementChild
  fresh.boardHtml = html
  return fresh
}
// Unchanged rows stay the same nodes; the rest are swapped in place and the press that was in focus gets it back.
function patch(box, items) {
  const old = new Map([...box.children].map(el => [el.dataset.key, el]))
  const held = document.activeElement?.closest?.('#rows [data-key]')?.dataset.key
  const wasButton = document.activeElement?.tagName === 'BUTTON'
  let prev = null
  for (const { key, html } of items) {
    let el = old.get(key)
    if (!el || el.boardHtml !== html) {
      const fresh = block(html)
      if (el) el.replaceWith(fresh)
      el = fresh
    }
    old.delete(key)
    const want = prev ? prev.nextElementSibling : box.firstElementChild
    if (want !== el) box.insertBefore(el, want)
    prev = el
  }
  for (const el of old.values()) el.remove()
  if (held && !box.contains(document.activeElement)) box.querySelector(`[data-key="${CSS.escape(held)}"] ${wasButton ? 'button' : 'a'}`)?.focus({ preventScroll: true })
}

function draw() {
  const w = say(), now = Date.now(), board = boardNow(window.BOARD, now)
  if (!board) return
  document.documentElement.lang = board.language === 'tr' ? 'tr' : 'en'
  $('title').textContent = document.title = w.title
  const top = board.projects.length ? bV.summary(board, w, now, window.BOARD) : `<p class="sum">${w.empty}</p>`
  if (top !== topHtml) { topHtml = top; $('summary').innerHTML = top }
  patch($('rows'), bV.list(board, open, w, now))
  $('other').textContent = board.other?.folders ? w.other(board.other.folders) : ''
}

document.addEventListener('click', e => {
  const t = e.target.closest?.('[data-toggle]')
  if (!t) return
  const key = t.dataset.toggle
  if (open.has(key)) open.delete(key)
  else open.add(key)
  history.replaceState(null, '', `#${encodeURIComponent([...open].join('|'))}`)
  draw()
})

let tipTimer = null, tipFor = null
function placeTip(x, y) {
  const tip = $('tip'), below = y + 18
  tip.style.left = `${Math.max(8, Math.min(x + 14, innerWidth - tip.offsetWidth - 8))}px`
  tip.style.top = `${below + tip.offsetHeight > innerHeight ? Math.max(8, y - tip.offsetHeight - 10) : below}px`
}
document.addEventListener('mousemove', e => {
  const t = e.target.closest?.('[data-tip]') ?? null
  if (t === tipFor) { if (!$('tip').hidden) placeTip(e.clientX, e.clientY); return }
  tipFor = t
  clearTimeout(tipTimer)
  $('tip').hidden = true
  if (t) tipTimer = setTimeout(() => { $('tip').innerHTML = t.dataset.tip; $('tip').hidden = false; placeTip(e.clientX, e.clientY) }, TIP_DELAY_MS)
})
// The same card for the keyboard: it stands under the thing in focus.
document.addEventListener('focusin', e => {
  const t = e.target.closest?.('[data-tip]') ?? null
  if (!t || !e.target.matches(':focus-visible')) return
  const box = t.getBoundingClientRect()
  clearTimeout(tipTimer)
  tipFor = t
  $('tip').innerHTML = t.dataset.tip
  $('tip').hidden = false
  placeTip(box.left, box.bottom - 12)
})
document.addEventListener('focusout', () => { tipFor = null; $('tip').hidden = true })

// data.js calls this on every re-read; only a snapshot that moved is drawn at once, the clock does the rest.
window.onBoard = () => {
  if (!globalThis.BOARD_WORDS || window.BOARD?.at === drawnAt) return
  drawnAt = window.BOARD?.at
  draw()
}
// The one moment of motion the page makes by itself: on its first draw the bands grow to their shares.
const FIRST_MS = 1500
document.body.classList.add('first')
setTimeout(() => document.body.classList.remove('first'), FIRST_MS)
if (globalThis.BOARD_FIGURES) document.head.append(Object.assign(document.createElement('style'), { textContent: globalThis.BOARD_FIGURES.css }))
if (window.BOARD) window.onBoard()
else $('summary').innerHTML = `<p class="how">${say().loading}</p>`
// Text being selected is left alone until it is let go.
setInterval(() => { if (window.BOARD && !getSelection()?.toString()) draw() }, TICK_MS)
setInterval(() => {
  const next = document.createElement('script')
  next.src = `data.js?t=${Date.now()}`
  next.onload = next.onerror = () => next.remove()
  document.body.append(next)
}, READ_MS)

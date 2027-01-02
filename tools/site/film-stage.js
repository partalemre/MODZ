// The film's stage, in the browser: FILM (film.ts) says what stands on it and when; show(t) puts it as it is at second t.
// Nothing here moves by itself, so a frame is the same picture on any machine.
const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x))
const out = x => 1 - (1 - clamp(x)) ** 3
const inOut = x => { const at = clamp(x); return at < 0.5 ? 4 * at ** 3 : 1 - (-2 * at + 2) ** 3 / 2 }
// In over `rise` seconds from `from`, away over `fall` before `to`.
const seen = (t, { from, to, rise = 0.35, fall = 0.3 }) => Math.min(out((t - from) / rise), 1 - inOut((t - to + fall) / fall))
const $ = id => document.getElementById(id)
const { size, view, windows, sheets, lines, says, ring, camera, title, end } = FILM

/** The last entry that has begun by `t`, and the next one. */
const around = (list, t) => { const next = list.findIndex(one => one.at > t); const i = next < 0 ? list.length - 1 : Math.max(0, next - 1); return [list[i], list[i + 1]] }

function aim(t) {
  // Each stop is held until the next one's move begins; `slide` seconds bring the camera there.
  let [x, y, zoom] = [camera[0].x, camera[0].y, camera[0].zoom]
  for (const stop of camera.slice(1)) {
    const p = (stop.ease === 'out' ? out : inOut)((t - stop.at) / stop.slide)
    if (p <= 0) break
    ;[x, y, zoom] = [x + (stop.x - x) * p, y + (stop.y - y) * p, zoom * (stop.zoom / zoom) ** p]
  }
  const fit = (view.wide / size.wide) * zoom
  const [halfX, halfY] = [view.wide / fit / 2, view.tall / fit / 2]
  $('camera').style.transform = `scale(${fit}) translate(${halfX - clamp(x, halfX, size.wide - halfX)}px,${halfY - clamp(y, halfY, size.tall - halfY)}px)`
}

const pages = new Map()
async function ready() {
  const frames = [...document.querySelectorAll('iframe')]
  await Promise.all(frames.map(one => (one.contentDocument?.readyState === 'complete' && one.contentDocument.body?.childElementCount > 0 ? undefined : new Promise(done => one.addEventListener('load', done, { once: true })))))
  for (const { id } of windows) pages.set(id, $(id).contentDocument)
  const buttons = [...$(ring.sheet).contentDocument.querySelectorAll('*')].filter(one => one.textContent.trim() === ring.text)
  const box = buttons.reduce((widest, one) => { const at = one.getBoundingClientRect(); return at.height < 60 && at.width > widest.width ? at : widest }, { width: 0 })
  Object.assign($('ring').style, { left: `${$(ring.sheet).offsetLeft + box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` })
  for (const page of pages.values()) await page.fonts.ready
  await document.fonts.ready
  for (const line of pages.get(lines.window).querySelectorAll('[data-at]')) line.dataset.tall = String(line.getBoundingClientRect().height)
  for (const { id } of windows) $(id).style.display = 'none'
}

function put(t) {
  aim(t)
  for (const [i, one] of windows.entries()) {
    // A window comes over the one before it, which leaves only when it is covered.
    const until = windows[i + 1] ? windows[i + 1].from + windows[i + 1].fade : Infinity
    const isOn = t >= one.from && t < until
    const frame = $(one.id)
    frame.style.display = isOn ? 'block' : 'none'
    if (!isOn) continue
    frame.style.opacity = String(inOut((t - one.from) / one.fade))
    const page = pages.get(one.id)
    const ms = one.ms + (t - one.from) * 1000
    page.body.getBoundingClientRect()
    for (const motion of page.getAnimations()) { motion.pause(); motion.currentTime = ms }
    for (const svg of page.querySelectorAll('svg')) { svg.pauseAnimations(); svg.setCurrentTime(ms / 1000) }
    const [foot] = around(one.feet, t)
    if (one.foot !== foot) { page.querySelector('.foot').innerHTML = foot.html; one.foot = foot }
  }

  const chat = pages.get(lines.window)
  for (const line of chat.querySelectorAll('[data-at]')) {
    const p = out((t - Number(line.dataset.at)) / 0.35)
    const leaves = line.dataset.to ? inOut((t - Number(line.dataset.to)) / 0.5) : 0
    Object.assign(line.style, { height: `${p * Number(line.dataset.tall)}px`, opacity: String(p * (1 - leaves)) })
  }
  chat.querySelector('.chat').style.opacity = String(1 - inOut((t - lines.gone + 0.1) / 0.2))

  for (const one of sheets) {
    const p = seen(t, one)
    Object.assign($(one.id).style, { display: p > 0 ? 'block' : 'none', opacity: String(p), transform: one.slam ? `scale(${1 + 0.12 * (1 - p)})` : `translateX(${(1 - out((t - one.from) / 0.6)) * (one.slides ?? 0)}px)` })
  }
  const pulse = seen(t, ring)
  const press = Math.max(0, 1 - Math.abs(t - ring.press) / 0.18)
  Object.assign($('ring').style, { opacity: String(pulse), transform: `scale(${1 + 0.25 * (1 - out((t - ring.from) / 0.4)) - 0.06 * press})`, background: `rgba(255,255,255,${0.22 * press})` })

  let shade = 0
  for (const [i, one] of says.entries()) {
    const p = seen(t, one)
    shade = Math.max(shade, one.side ? 0 : p)
    Object.assign($(`say-${i}`).style, { display: p > 0 ? 'block' : 'none', opacity: String(p) })
    $(`say-${i}`).style.transform = `translateY(${(1 - out((t - one.from) / 0.5)) * 26}px)`
    for (const word of $(`say-${i}`).querySelectorAll('[data-at]')) { const q = out((t - Number(word.dataset.at)) / 0.25); Object.assign(word.style, { opacity: String(q), transform: `translateY(${(1 - q) * 20}px)` }) }
  }
  $('shade').style.opacity = String(shade)

  for (const [name, one] of [['title', title], ['sign', end]]) {
    const p = Math.min(1, 1 - inOut((t - one.to + 0.35) / 0.35))
    $(name).style.display = t >= one.from && p > 0 ? 'block' : 'none'
    $(name).style.opacity = String(p)
    for (const [i, dot] of [...$(name).querySelectorAll('rect')].entries()) { const q = out((t - one.from - i * 0.007) / 0.3); Object.assign(dot.style, { opacity: String(q), transform: `translateY(${(1 - q) * -34}px)` }) }
    for (const part of $(name).querySelectorAll('[data-at]')) { const q = out((t - Number(part.dataset.at)) / 0.45); Object.assign(part.style, { opacity: String(q), transform: `translateY(${(1 - q) * 18}px)` }) }
  }
  const typed = Math.round(clamp((t - end.typeAt) / end.typing) * end.command.length)
  $('typed').textContent = end.command.slice(0, typed)
  $('caret').style.opacity = t > end.typeAt && (typed < end.command.length || Math.floor(t * 2) % 2 === 0) ? '1' : '0'
  $('dark').style.opacity = String(0.62 * inOut((t - end.darkAt) / 1.4))
  $('black').style.opacity = String(Math.max(1 - out(t / 0.5), inOut((t - end.to) / 0.9)))
}

/** Puts the stage as at `t`, and waits until it is drawn. */
window.show = t => new Promise(done => { put(t); requestAnimationFrame(() => done(true)) })
window.isReady = ready().then(() => true)

// The project page drawn as text: every builder takes the data, what is open and the words, and returns HTML strings.
// No page in reach, so the tests read the same strings the page shows. Shared clock: `now` is always passed in.
const pvEsc = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
// A tip is HTML kept in an attribute, so its words are escaped once for the tip and once for the attribute.
const pvTip = html => `data-tip="${pvEsc(html)}"`
const PV_DAY = 86400000
const PV_STALE_MS = PV_DAY
const PV_CHAT_ID = /^[0-9a-f-]{36}$/i
const PV_TRIO_SHOWN = 5
const PV_ROW_CLIP = 220
const PV_SECTION_SHOWN = { done: 10, dropped: 5, time: 40, topic: 8, unlisted: 20 }
const pvM = globalThis.ProjectModel

function pvTok(n) {
  if (n >= 1e9) return `${+(n / 1e9).toFixed(1)}B`
  if (n >= 1e6) return `${n >= 1e8 ? Math.round(n / 1e6) : +(n / 1e6).toFixed(1)}M`
  if (n >= 1e3) return `${Math.round(n / 1e3)}k`
  return String(n)
}
// 0 means "not measured" everywhere in the contract: no length is shown for it.
function pvDur(ms, w) {
  if (!(ms > 0)) return ''
  if (ms < 60000) return `${Math.max(1, Math.round(ms / 1000))} ${w.units.s}`
  return ms < 3600000 ? `${Math.round(ms / 60000)} ${w.units.m}` : `${+(ms / 3600000).toFixed(1)} ${w.units.h}`
}
function pvAgo(ms, now, w) {
  const gap = now - ms
  if (!ms) return ''
  if (gap < 60000) return w.ago.now
  if (gap < 3600000) return w.ago.m(Math.floor(gap / 60000))
  return gap < PV_DAY ? w.ago.h(Math.floor(gap / 3600000)) : w.ago.d(Math.floor(gap / PV_DAY))
}
// null prints no money at all; a size under a cent is not shown as $0.00.
const pvMoney = usd => (usd === null || usd === undefined ? '' : usd < 0.01 ? '<$0.01' : `$${usd.toFixed(2)}`)
const pvClock = iso => (Date.parse(iso) ? new Date(iso).toTimeString().slice(0, 5) : '')
// "12 Kas", with the year only when it is not this one.
function pvDate(iso, w, now) {
  const ms = Date.parse(iso)
  if (!ms) return ''
  const d = new Date(ms), sameYear = d.getFullYear() === new Date(now).getFullYear()
  return d.toLocaleDateString(w.locale, sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' })
}
const pvClip = (text, max) => { const t = String(text ?? '').trim(); return t.length > max ? `${t.slice(0, max).trimEnd()}…` : t }
const pvChatLink = (chat, w) => (PV_CHAT_ID.test(chat) ? `<a class="chat-link" href="claude://resume?session=${chat}">${w.openChat}</a>` : '')

// The mark of a request: its shape says the state too, so it reads without colour.
const pvGlyph = (item, extra = '') => `<i class="g g-${item.group}${item.row?.state === 'seen' ? ' is-seen' : ''}${item.isLive ? ' is-live' : ''}${extra}" aria-hidden="true"></i>`
const pvStateWord = (item, w) => (item.row ? (item.row.state === 'seen' ? `${w.group.done}, ${w.seen}` : w.group[item.group]) : w.notListed)

function pvHeader(page, w, now) {
  const p = page.project
  const where = [`<span class="path">${pvEsc(p.root)}</span>`, p.git ? `<span>${pvEsc(w.branch(p.git.branch, p.git.dirty))}</span>` : '', `<span>${pvEsc(w.readAgo(pvAgo(page.at, now, w)))}</span>`]
  return `<a class="back" href="${pvEsc(globalThis.BOARD_HOME_HREF ?? 'index.html')}">${w.allProjects}</a>
    <div class="name-line"><h1>${pvEsc(p.name)}</h1>${p.isLive ? `<span class="live-tag"><i class="pulse"></i>${w.liveNow}</span>` : ''}</div>
    <p class="where">${where.filter(Boolean).join('')}</p>
    ${now - page.at > PV_STALE_MS ? `<p class="stale">${w.stale}</p>` : ''}`
}

const pvCap = text => (text ? text[0].toLocaleUpperCase() + text.slice(1) : text)

const PV_MIN = 60000
// A working time as a person says it: minutes to the nearest five under an hour and a half, half hours after.
function pvSpan(ms, w) {
  const minutes = ms / PV_MIN
  if (minutes < 90) return w.minutes(Math.max(5, Math.round(minutes / 5) * 5))
  return w.hours((Math.round(minutes / 30) / 2).toLocaleString(w.locale))
}

// What is left: the counted percent, the agents' share with the time the project's finished requests measured to
// (only while it was measured for this many rows), then what waits on him and on others.
function pvLeft(req, counts, w, page) {
  if (!counts.counted) return ''
  const held = waits => req.stated.filter(i => pvM.TODO.includes(i.group) && i.row.waits === waits).length
  const todo = req.stated.filter(i => (i.group === 'open' || i.group === 'doing') && !i.row.waits).length
  const mine = held('owner'), others = held('other'), work = page?.project?.requests?.work
  const pct = `<span tabindex="0" ${pvTip(pvEsc(w.pctTip))}>${pvEsc(w.pct(Math.floor(counts.share * 100)))}</span>`
  if (counts.done === counts.counted) return `<p class="left">${pct}</p>`
  const agents = !todo ? pvEsc(w.leftNone)
    : work && work.rows === todo ? `<span tabindex="0" ${pvTip(pvEsc(w.workTip(work.sample)))}>${pvEsc(w.leftWork(todo, pvSpan(work.lowMs, w), pvSpan(work.highMs, w)))}</span>`
    : `<span tabindex="0" ${pvTip(pvEsc(w.noWorkTip))}>${pvEsc(w.leftPlain(todo))}</span>`
  return `<p class="left">${pct} ${agents}${mine ? ` <b class="mine">${pvEsc(w.mineN(mine))}</b>` : ''}${others ? ` <span>${pvEsc(w.othersN(others))}</span>` : ''}</p>`
}

// The answer to "how much of what I asked is done", as one sentence and the lines that complete it.
function pvAnswer(req, counts, w, page) {
  if (!counts.total) return `<p class="answer">${w.empty}</p><p class="rest">${req.unlisted.length ? w.emptyHow(req.unlisted.length) : w.noAsks}</p>`
  const sentence = counts.total === 1 ? w.answerOne(counts.done)
    : !counts.counted ? w.restDropped(counts.dropped)
    : counts.done === counts.counted ? w.answerAll(counts.counted)
    : counts.done === 0 ? w.answerNone(counts.counted) : w.answer(counts.counted, counts.done)
  const todo = pvM.TODO.filter(g => counts[g]).map(g => w.rest[g](counts[g]))
  const rest = [
    todo.length ? `${pvCap(todo.join(', '))}.` : '',
    counts.dropped && counts.counted ? w.restDropped(counts.dropped) : '',
    counts.done ? (counts.seen ? w.restSeen(counts.seen) : w.restUnseen) : '',
    req.unlisted.length ? w.restUnlisted(req.unlisted.length) : '',
  ].filter(Boolean)
  return `<p class="answer">${pvEsc(sentence)}</p>${rest.length ? `<p class="rest">${rest.map(pvEsc).join(' ')}</p>` : ''}${pvLeft(req, counts, w, page)}`
}

function pvSquareTip(item, w, now) {
  const changed = pvAgo(pvM.changed(item), now, w)
  return `<b>${pvEsc(pvClip(pvM.textOf(item), 160))}</b><span>${pvEsc(pvStateWord(item, w))}${changed ? ` · ${pvEsc(changed)}` : ''}</span>`
}

// The request map: one square per request in the order he asked, so the shape of the whole project shows at once.
function pvMap(stated, group, w, now) {
  if (!stated.length) return ''
  const inOrder = [...stated].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  const squares = inOrder.map((it, i) => `<button type="button" style="--i:${i}" class="sq g g-${it.group}${it.row.state === 'seen' ? ' is-seen' : ''}${it.isLive ? ' is-live' : ''}${group !== 'all' && it.group !== group ? ' is-dim' : ''}" data-go="${pvEsc(it.key)}" aria-label="${pvEsc(`${pvClip(pvM.textOf(it), 90)} (${pvStateWord(it, w)})`)}" ${pvTip(pvSquareTip(it, w, now))}></button>`)
  return `<div class="map" role="group" aria-label="${w.mapTitle}">${squares.join('')}</div><p class="how map-how">${w.mapHow}</p>`
}

// The legend is the filter: each state with its mark, its count and what it means.
function pvLegend(counts, group, w) {
  if (!counts.total) return ''
  const chip = (key, label, n, mark, tip) => `<button type="button" class="chip${n ? '' : ' is-zero'}" data-group="${key}" aria-pressed="${group === key}"${tip ? ` ${pvTip(pvEsc(tip))}` : ''}>${mark}${label} <b>${n}</b></button>`
  return [chip('all', w.showAll, counts.total, '', ''), ...['done', 'doing', 'written', 'open', 'dropped'].map(g => chip(g, w.group[g], counts[g], `<i class="g g-${g}" aria-hidden="true"></i>`, w.groupHow[g]))].join('')
}

const pvPick = (item, body, tip = '') => `<li><button type="button" class="pick" data-go="${pvEsc(item.key)}"${tip ? ` ${pvTip(tip)}` : ''}>${pvGlyph(item)}<span>${body}</span></button></li>`

function pvNowCol(page, req, w, now) {
  const live = pvM.now(page, req.stated)
  if (!live.length) {
    const last = pvAgo(Date.parse(page.project.lastAt), now, w)
    const chat = page.project.chats?.[0]
    const lastChat = chat ? `<p class="last-chat"><span>${pvEsc(pvClip(chat.title || w.untitled, 90))}</span>${pvChatLink(chat.id, w)}</p>` : ''
    return `<p class="quiet">${w.nowNone}${last ? ` ${pvEsc(w.lastWork(last))}` : ''}</p>${lastChat}`
  }
  return `<ul class="now-list">${live.map(n => {
    const title = n.item ? pvM.textOf(n.item) : n.ask.text || n.ask.chatTitle || w.untitled
    const step = n.step ? `<span class="now-step"><b>${w.nowStep}</b> ${pvEsc(n.step.subject)} <small>${n.done + 1}/${n.total}</small></span>` : `<span class="now-step">${n.total ? pvEsc(w.planOf(n.done, n.total)) : w.nowNoStep}</span>`
    const helpers = n.running.length ? `<span class="now-helpers"><i class="pulse"></i>${pvEsc(w.nowHelpers(n.running.length))}</span>` : ''
    const head = n.item ? `<button type="button" class="pick" data-go="${pvEsc(n.item.key)}"><i class="pulse"></i><span>${pvEsc(pvClip(title, 150))}</span></button>` : `<span class="pick is-plain"><i class="pulse"></i><span>${pvEsc(pvClip(title, 150))}</span></span>`
    return `<li>${head}${step}${helpers}${pvChatLink(n.ask.chat, w)}</li>`
  }).join('')}</ul>`
}

// Three answers side by side: what is happening this minute, what comes next, what was finished last.
function pvTrio(page, req, w, now) {
  const next = pvM.next(req.stated), recent = pvM.recent(req.stated)
  const nextBody = next.length
    ? `<ul>${next.slice(0, PV_TRIO_SHOWN).map(it => pvPick(it, pvEsc(pvClip(pvM.textOf(it), 120)), pvEsc(w.group[it.group]))).join('')}</ul>${next.length > PV_TRIO_SHOWN ? `<button type="button" class="more" data-jump="todo">${w.nextMore(next.length - PV_TRIO_SHOWN)}</button>` : ''}`
    : `<p class="quiet">${w.nextNone}</p>`
  const recentBody = recent.length
    ? `<ul>${recent.slice(0, PV_TRIO_SHOWN).map(it => pvPick(it, `${pvEsc(pvClip(pvM.textOf(it), 120))} <small>${pvEsc(pvAgo(pvM.changed(it), now, w))}</small>`)).join('')}</ul>`
    : `<p class="quiet">${w.recentNone}</p>`
  return `<section aria-labelledby="t-now"><h2 id="t-now">${w.nowTitle}</h2>${pvNowCol(page, req, w, now)}</section>
    <section aria-labelledby="t-next"><h2 id="t-next">${w.nextTitle}</h2>${nextBody}</section>
    <section aria-labelledby="t-recent"><h2 id="t-recent">${w.recentTitle}</h2>${recentBody}</section>`
}

// One request's line in the list. The whole line is one button; what it opens is drawn by project-detail.js.
function pvRowHead(item, ctx, w, now) {
  const isOpen = ctx.open.has(item.key), rail = pvM.rail(item), topic = pvM.topicOf(item)
  const meta = [
    ctx.view !== 'state' || item.row?.state === 'seen' || !item.row ? `<span class="st st-${item.group}">${pvEsc(item.row?.state === 'seen' && ctx.view === 'state' ? w.seen : pvStateWord(item, w))}</span>` : '',
    topic && ctx.view !== 'topic' ? `<span class="topic">${pvEsc(topic)}</span>` : '',
    item.row?.waits && pvM.TODO.includes(item.group) ? `<span class="waits waits-${item.row.waits}">${pvEsc(item.row.waits === 'owner' ? w.onYou : w.onOther)}</span>` : '',
    !item.row && rail.total ? `<span>${pvEsc(w.planOf(rail.done, rail.total))}</span>` : '',
    `<span>${pvEsc(item.row ? pvAgo(pvM.changed(item), now, w) : pvDate(item.at, w, now))}</span>`,
    item.row ? `<span class="rid">${pvEsc(item.key)}</span>` : '',
  ].filter(Boolean)
  return `<button type="button" class="req-head" data-toggle="${pvEsc(item.key)}" aria-expanded="${isOpen}">${pvGlyph(item)}<span class="req-text">${pvEsc(pvClip(pvM.textOf(item) || w.noText, isOpen ? 2000 : PV_ROW_CLIP))}</span><span class="req-meta">${meta.join('')}</span></button>`
}

globalThis.ProjectView = {
  esc: pvEsc, tip: pvTip, tok: pvTok, dur: pvDur, ago: pvAgo, money: pvMoney, clock: pvClock, date: pvDate, clip: pvClip, chatLink: pvChatLink, glyph: pvGlyph, stateWord: pvStateWord,
  header: pvHeader, answer: pvAnswer, span: pvSpan, map: pvMap, legend: pvLegend, trio: pvTrio, rowHead: pvRowHead, SECTION_SHOWN: PV_SECTION_SHOWN,
}

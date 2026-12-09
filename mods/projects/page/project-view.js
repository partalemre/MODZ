// The project page drawn as text: every builder takes the data, what is open and the words, and returns HTML strings.
// No page in reach, so the tests read the same strings the page shows. Shared clock: `now` is always passed in.
const pvEsc = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
// A tip is HTML kept in an attribute, so its words are escaped once for the tip and once for the attribute.
const pvTip = html => `data-tip="${pvEsc(html)}"`
const PV_DAY = 86400000
const PV_CHAT_ID = /^[0-9a-f-]{36}$/i
const PV_SUBS_SHOWN = 12
const PV_LO_SHOWN = 6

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
const pvSpent = t => t.input + t.cacheWrite + t.output

function pvPercent(q, w) {
  if (q.kind === 'none' || q.value === null) return { num: '—', basis: w.noPercent }
  return { num: `${q.kind === 'estimate' ? '~' : ''}${q.value}%`, basis: q.kind === 'estimate' ? w.estBasis(q.basis) : w.tickBasis(q.basis) }
}
const pvStopped = p => p.leftOff?.recap || p.estimate?.next || p.leftOff?.title || p.leftOff?.reply || p.leftOff?.prompt || p.git?.subject || ''

function pvHeader(page, w, now) {
  const p = page.project, pc = pvPercent(p.percent, w)
  const branch = p.git ? `<span>${pvEsc(w.branch(p.git.branch, p.git.dirty))}</span>` : ''
  const fill = p.percent.value ?? 0
  const facts = [
    `<div class="fact fact-pct"><dt>${w.progress}</dt><dd><b>${pc.num}</b><span class="meter${p.isLive ? ' is-live' : ''}" style="--to:${fill / 100}"><i></i></span><small>${pvEsc(pc.basis)}</small></dd></div>`,
    `<div class="fact"><dt>${w.spent}</dt><dd><b>${pvTok(pvSpent(p.tokens))}</b><small>${pvEsc(w.weekSpent(pvTok(p.week)))}</small></dd></div>`,
    `<div class="fact"><dt>${w.chats}</dt><dd><b>${p.sessions}</b><small>${pvEsc(w.chatsHere)}</small></dd></div>`,
    `<div class="fact"><dt>${w.lastWorked}</dt><dd><b>${p.isLive ? w.live : pvEsc(pvAgo(Date.parse(p.lastAt), now, w) || '—')}</b><small>${pvEsc(w.updated(pvAgo(page.at, now, w)))}</small></dd></div>`,
  ]
  const stopped = pvStopped(p)
  return `<a class="back" href="index.html">${w.allProjects}</a>
    <div class="name-line"><h1>${pvEsc(p.name)}</h1>${p.isLive ? `<span class="live-tag"><i class="pulse"></i>${w.liveNow}</span>` : ''}</div>
    <p class="where"><span class="path">${pvEsc(p.root)}</span>${branch}</p>
    <dl class="facts">${facts.join('')}</dl>
    ${stopped ? `<p class="stopped"><b>${w.stoppedAt}</b> ${pvEsc(stopped)}</p>` : ''}`
}

// What the band's stone says on hover: his request, what was said about it and by whom, steps ticked, time, spend.
function pvStoneCard(it, w, hasRows = true) {
  const M = globalThis.ProjectModel, st = M.stateOf(it), rail = M.rail(it), t = it.totals, money = pvMoney(t.usd)
  const said = it.row ? `${w.state[st]} · ${w.by[it.row.by]}` : hasRows ? `${w.state.none} · ${w.notCompiled}` : w.notCompiled
  const facts = [rail.total ? w.stepsDone(`${rail.done}/${rail.total}`) : w.stepsDone(''), pvDur(t.ms, w), t.tokens ? `${pvTok(t.tokens)} ${w.tokensWord}` : '', money && `${money} ${w.listPriceShort}`].filter(Boolean)
  const text = M.textOf(it)
  return `<b>${it.row ? `${pvEsc(it.row.id)} · ` : ''}${pvEsc(text.length > 180 ? `${text.slice(0, 180)}…` : text)}</b><span class="n">${pvEsc(said)}</span><br>${pvEsc(facts.join(' · '))}${it.isLive ? `<br><span class="n">${pvEsc(w.underWay)}</span>` : ''}`
}

// One plain sentence that answers his question before anything is read.
function pvAnswer(items, w) {
  const a = globalThis.ProjectModel.answer(items)
  return a.hasRows ? w.answer(a.total, a.statedOpen, a.halfDone, a.unsaid) : w.answerNone(a.total, a.halfDone)
}

// The whole project in one band: a stone per request, oldest first, as wide as it spent, coloured by what was said.
function pvBand(items, w) {
  const M = globalThis.ProjectModel
  const order = [...items].sort((a, b) => (Date.parse(a.at) || 0) - (Date.parse(b.at) || 0))
  const top = Math.max(0, ...items.map(i => i.totals.tokens)), hasRows = items.some(i => i.row)
  const marks = order.map((it, i) => {
    const st = hasRows ? M.stateOf(it) : 'plain', width = M.stone(it.totals.tokens, top, items.length)
    return `<span class="mark st-${st}${it.isLive ? ' is-live' : ''}" style="width:${width.toFixed(1)}px;--i:${Math.min(i, 40)}" data-go="${pvEsc(it.key)}" ${pvTip(pvStoneCard(it, w, hasRows))}></span>`
  }).join('')
  const counts = ['none', ...M.STATES].map(st => [st, items.filter(i => M.stateOf(i) === st).length]).filter(([, n]) => n)
  const legend = !hasRows ? `<li><span class="swatch st-plain"></span>${pvEsc(w.notCompiled)} <b>${items.length}</b></li>` : counts.map(([st, n]) => `<li><span class="swatch st-${st}"></span>${pvEsc(w.state[st])} <b>${n}</b></li>`).join('')
  return `<p class="answer">${pvEsc(pvAnswer(items, w))}</p><h2 id="band-title">${w.bandTitle}</h2><p class="lead">${pvEsc(hasRows ? w.bandLead(items.length) : w.bandLeadPlain)}</p>${hasRows ? '' : `<p class="compile-how">${pvEsc(w.compileHow)}</p>`}
    <div class="band" aria-hidden="true">${marks}</div><ul class="legend">${legend}</ul>`
}

// Before any row exists "no evidence" is simply "not compiled yet", drawn calm.
function pvChip(state, w, hasRows = true) { return state === 'none' && !hasRows ? `<span class="chip st-plain">${pvEsc(w.notCompiled)}</span>` : `<span class="chip st-${state}">${pvEsc(w.state[state])}</span>` }
function pvSteps(list) { return list ? `${list.steps.length - globalThis.ProjectModel.unfinished(list)}/${list.steps.length}` : '' }

// Before anything is compiled the measured half-done plans lead; messages with neither record nor plan fold to one line.
function pvLeftOpen(lo, w, now, showAll) {
  const M = globalThis.ProjectModel, total = lo.stated.length + lo.halfDone.length + (lo.hasRows ? lo.noPlan.length : 0)
  const entry = (it, side) => `<li><button class="go" type="button" data-go="${pvEsc(it.key)}"><span class="go-text">${it.row ? `<b>${pvEsc(it.row.id)}</b> ` : ''}${pvEsc(M.textOf(it))}</span><span class="go-side">${side}</span></button></li>`
  const group = (title, how, rows) => (rows.length ? `<div class="lo-group"><h3>${title} <span class="count">${rows.length}</span></h3><p class="how">${how}</p><ul>${rows.join('')}</ul></div>` : '')
  const cap = rows => (showAll ? rows : rows.slice(0, PV_LO_SHOWN))
  const stated = cap(lo.stated).map(it => entry(it, `${pvChip(it.row.state, w)} <span>${pvEsc(pvAgo(Date.parse(it.row.changedAt), now, w))}</span>`))
  const half = cap(lo.halfDone).map(it => entry(it, `<span>${pvEsc(w.stepsDone(pvSteps(it.list)))}</span> <span>${pvEsc(pvAgo(Date.parse(it.at), now, w))}</span>`))
  const quiet = (lo.hasRows ? cap(lo.noPlan) : lo.noPlan).map(it => entry(it, `<span>${pvEsc(pvAgo(Date.parse(it.at), now, w))}</span>`))
  const going = lo.going.map(it => entry(it, `<span>${pvEsc(w.stepsDone(pvSteps(it.list)))}</span> <span class="is-live-word">${w.underWay}</span>`))
  const more = !showAll && [lo.stated, lo.halfDone, ...(lo.hasRows ? [lo.noPlan] : [])].some(g => g.length > PV_LO_SHOWN) ? `<button class="more-btn" type="button" data-show-all>${w.showAll(total)}</button>` : ''
  const none = lo.hasRows ? group(w.loNone, w.loNoneHow, quiet)
    : lo.noPlan.length ? `<details class="lo-fold"><summary>${pvEsc(w.loNoneFold(lo.noPlan.length))}</summary><p class="how">${w.loNoneHow}</p><ul>${quiet.join('')}</ul></details>` : ''
  const goingHtml = going.length ? `<div class="lo-going"><p class="mini">${w.loGoing}</p><ul>${going.join('')}</ul></div>` : ''
  const body = total ? `${group(w.loStated, w.loStatedHow, stated)}${group(w.loHalf, w.loHalfHow, half)}` : `<p class="how">${w.loEmpty}</p>`
  return `<h2 id="lo-title">${w.leftOpen} <span class="count">${total}</span></h2>${body}${goingHtml}${none}${more}`
}

function pvRail(item) {
  const { steps, more, done, total } = globalThis.ProjectModel.rail(item)
  if (!steps.length) return '<span class="rail is-empty"></span><span class="rcount"></span>'
  const dot = s => `<i class="k-${s.status}${s.status === 'completed' && !s.wasSeenUnderWay ? ' is-bulk' : ''}${s.isLive ? ' is-live' : ''}"></i>`
  return `<span class="rail">${steps.map(dot).join('')}${more ? `<em>+${more}</em>` : ''}</span><span class="rcount">${done}/${total}</span>`
}

function pvHead(item, isOpen, w, now, hasRows = true) {
  const M = globalThis.ProjectModel, st = M.stateOf(item)
  const when = item.isLive ? `<span class="is-live-word">${w.underWay}</span>` : pvEsc(pvAgo(Date.parse(item.at), now, w))
  const id = item.row ? `<span class="rid">${pvEsc(item.row.id)}</span>` : `<span class="rid is-none" title="${pvEsc(w.notCompiled)}"></span>`
  return `<div class="req${isOpen ? ' is-open' : ''}" data-key="${pvEsc(item.key)}"><button class="req-head" type="button" aria-expanded="${isOpen}" data-req="${pvEsc(item.key)}">
    ${id}<span class="rtext">${pvEsc(M.textOf(item))}</span>${pvChip(st, w, hasRows)}${pvRail(item)}<span class="rwhen">${when}</span></button></div>`
}

globalThis.ProjectView = { esc: pvEsc, tip: pvTip, tok: pvTok, dur: pvDur, ago: pvAgo, money: pvMoney, clock: pvClock, percent: pvPercent, header: pvHeader, band: pvBand, stoneCard: pvStoneCard, answer: pvAnswer, leftOpen: pvLeftOpen, head: pvHead, chip: pvChip, steps: pvSteps, PV_CHAT_ID, PV_SUBS_SHOWN }

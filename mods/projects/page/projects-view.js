// The board drawn as text: every project in one row that answers "how much of what I asked is done, what is next".
// Builders take the data, what is open, the words and the clock, and return HTML strings; no page in reach.
const bvEsc = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const bvTip = text => `data-tip="${bvEsc(bvEsc(text))}"`
const BV_DAY = 86400000
const BV_CHAT_ID = /^[0-9a-f-]{36}$/i
const BV_TODO = ['doing', 'written', 'open']
const BV_SEGMENTS = ['done', 'doing', 'written', 'open']
const BV_NEXT_SHOWN = 5
const BV_LOG_SHOWN = 5
const BV_CHATS_SHOWN = 4
const BV_STATE_GROUP = { open: 'open', doing: 'doing', written: 'written', live: 'done', seen: 'done', dropped: 'dropped' }

function bvTok(n) {
  if (n >= 1e9) return `${+(n / 1e9).toFixed(1)}B`
  if (n >= 1e6) return `${n >= 1e8 ? Math.round(n / 1e6) : +(n / 1e6).toFixed(1)}M`
  if (n >= 1e3) return `${Math.round(n / 1e3)}k`
  return String(n)
}
function bvAgo(ms, now, w) {
  const gap = now - ms
  if (!ms) return ''
  if (gap < 60000) return w.ago.now
  if (gap < 3600000) return w.ago.m(Math.floor(gap / 60000))
  return gap < BV_DAY ? w.ago.h(Math.floor(gap / 3600000)) : w.ago.d(Math.floor(gap / BV_DAY))
}
const bvClip = (text, max) => { const t = String(text ?? '').trim(); return t.length > max ? `${t.slice(0, max).trimEnd()}…` : t }
const bvSpent = t => t.input + t.cacheWrite + t.output
const bvLastMs = p => Date.parse(p.lastAt) || 0
// The folder above tells two like-named projects apart (shown only then); a `parent/name` name says it already.
const bvParent = p => (p.name.includes('/') ? '' : p.root.split('/').slice(-2, -1)[0] ?? '')

// The five numbers a row is made of. `live` and `seen` are both done; dropped requests are not work left.
function bvCounts(requests) {
  if (!requests) return null
  const done = requests.live + requests.seen, counted = done + requests.doing + requests.written + requests.open
  // A board written before these were counted has none of them: the percent is then taken from the counts it does
  // have, and whom a request waits on is unknown (nobody is named).
  const mine = requests.waitingOwner ?? 0, others = requests.waitingOther ?? 0
  return {
    done, doing: requests.doing, written: requests.written, open: requests.open, dropped: requests.dropped, counted, total: counted + requests.dropped,
    percent: requests.percent ?? (counted ? Math.floor((done / counted) * 100) : null), todo: requests.todo ?? requests.open + requests.doing, mine, others,
  }
}

const BV_MIN = 60000
// A working time as a person says it: minutes to the nearest five under an hour and a half, half hours after.
function bvSpan(ms, w) {
  const minutes = ms / BV_MIN
  if (minutes < 90) return w.minutes(Math.max(5, Math.round(minutes / 5) * 5))
  return w.hours((Math.round(minutes / 30) / 2).toLocaleString(w.locale))
}

// What is left, in one line: the agents' share with the time it measured to, then what waits on him and on others.
function bvLeft(p, c, w) {
  if (c.done === c.counted) return ''
  const work = p.requests.work
  const agents = !c.todo ? w.leftNone
    : work && work.rows === c.todo ? `<span tabindex="0" ${bvTip(w.workTip(work.sample))}>${bvEsc(w.leftWork(c.todo, bvSpan(work.lowMs, w), bvSpan(work.highMs, w)))}</span>`
    : `<span tabindex="0" ${bvTip(w.noWorkTip)}>${bvEsc(w.leftPlain(c.todo))}</span>`
  const held = [c.mine ? `<b class="mine">${bvEsc(w.mineN(c.mine))}</b>` : '', c.others ? `<span>${bvEsc(w.othersN(c.others))}</span>` : ''].filter(Boolean).join('')
  return `<p class="p-left">${agents}${held}</p>`
}

function bvAnswer(c, w) {
  if (!c.counted) return w.dropped(c.dropped)
  return c.done === c.counted ? w.answerAll(c.counted) : c.done === 0 ? w.answerNone(c.counted) : w.answer(c.counted, c.done)
}
const bvRest = (c, w) => [...BV_TODO.filter(g => c[g]).map(g => w.rest[g](c[g])), ...(c.dropped && c.counted ? [w.dropped(c.dropped)] : [])].join(' · ')

// The share of each state as one band, in the page's own state colours.
function bvBand(c, w) {
  const parts = BV_SEGMENTS.filter(g => c[g]).map(g => `<i class="b-${g}" style="flex:${c[g]}" ${bvTip(`${w.group[g]}: ${c[g]}`)}></i>`)
  return `<span class="band" aria-hidden="true">${parts.join('')}</span>`
}
const bvMark = state => `<i class="g g-${BV_STATE_GROUP[state] ?? 'none'}" aria-hidden="true"></i>`
// Where a project's own page is: a file beside the board, unless the page was told otherwise (one published as a
// single file opens it in place).
const bvPageHref = key => globalThis.BOARD_PAGE_HREF?.(key) ?? `p/${encodeURIComponent(key)}.html`
const bvPageLink = (p, text, cls) => (p.pageKey ? `<a class="${cls}" href="${bvEsc(bvPageHref(p.pageKey))}">${text}</a>` : '')

function bvProgress(p, w) {
  const c = bvCounts(p.requests)
  if (!c || !c.total) return `<div class="p-prog is-none"><p class="p-answer">${w.noList}</p><span class="band is-empty" aria-hidden="true"></span>${p.leftOff?.title ? `<p class="p-next"><b>${w.lastTopic}</b><span>${bvEsc(bvClip(p.leftOff.title, 110))}</span></p>` : ''}</div>`
  const next = p.requests.next?.[0]
  const rest = bvRest(c, w)
  const pct = c.percent === null ? '' : `<b class="pct" tabindex="0" ${bvTip(w.pctTip)}>${bvEsc(w.pct(c.percent))}</b>`
  return `<div class="p-prog"><p class="p-answer">${pct}<span>${bvEsc(bvAnswer(c, w))}</span>${rest ? `<small>${bvEsc(rest)}</small>` : ''}</p>${bvBand(c, w)}${bvLeft(p, c, w)}
    <p class="p-next"><b>${w.next}</b>${next ? `${bvMark(next.state)}<span>${bvEsc(bvClip(next.text, 130))}</span>` : `<span class="quiet">${w.nextNone}</span>`}</p></div>`
}

function bvDetail(p, w, now) {
  const r = p.requests, c = bvCounts(r)
  const list = (rows, row) => `<ul>${rows.map(row).join('')}</ul>`
  const nextCol = c?.total
    ? `<section><h3>${w.next}</h3>${r.next?.length ? list(r.next.slice(0, BV_NEXT_SHOWN), x => `<li>${bvMark(x.state)}<span>${bvEsc(bvClip(x.text, 150))}</span></li>`) : `<p class="quiet">${w.nextNone}</p>`}</section>
       <section><h3>${w.doneLately}</h3>${r.done?.length ? list(r.done, x => `<li>${bvMark(x.state)}<span>${bvEsc(bvClip(x.text, 150))} <small>${bvEsc(bvAgo(Date.parse(x.at), now, w))}</small></span></li>`) : `<p class="quiet">${w.doneNone}</p>`}</section>`
    : `<section class="wide"><h3>${w.noList}</h3><p class="how">${w.noListHow}</p></section>`
  const held = r?.waiting ?? []
  const heldRow = x => `<li class="held">${bvMark(x.state)}<span><b>${bvEsc(x.waits === 'owner' ? w.onYou : w.onOther)}</b> ${bvEsc(bvClip(x.text, 150))}${x.note ? `<small>${bvEsc(bvClip(x.note, 260))}</small>` : ''}</span></li>`
  const heldCol = held.length ? `<section class="p-held"><h3>${w.heldTitle}</h3>${list(held, heldRow)}</section>` : ''
  const log = p.log ?? []
  const logCol = `<section><h3>${w.log}</h3>${log.length ? list(log.slice(0, BV_LOG_SHOWN), x => `<li class="log"><time>${bvEsc(bvAgo(x.at, now, w))}</time><span>${bvEsc(bvClip(bvSubject(x.subject), 120))}</span></li>`) : `<p class="quiet">${w.noLog}</p>`}</section>`
  const chats = (p.chats ?? []).slice(0, BV_CHATS_SHOWN)
  const chatRow = ch => `<li class="chat">${ch.isLive ? '<i class="pulse"></i>' : ''}<span>${bvEsc(bvClip(ch.title || w.untitled, 80))} <small>${bvEsc(ch.isLive ? w.liveNow : bvAgo(Date.parse(ch.last), now, w))}</small></span>${BV_CHAT_ID.test(ch.id) ? `<a class="chat-link" href="claude://resume?session=${ch.id}">${w.openChat}</a>` : ''}</li>`
  const facts = [
    `<span tabindex="0" ${bvTip(w.spendTip)}>${bvEsc(w.spend(bvTok(p.week), bvTok(bvSpent(p.tokens))))}</span>`,
    p.git ? `<span>${bvEsc(w.branch(p.git.branch, p.git.dirty))}</span>` : '',
    !c?.counted && p.percent?.kind === 'estimate' && p.percent.value !== null ? `<span tabindex="0" ${bvTip(w.guessTip)}>${bvEsc(w.guess(p.percent.value, bvAgo(p.percent.at, now, w)))}</span>` : '',
  ].filter(Boolean)
  return `<div class="p-detail">${heldCol}<div class="p-cols">${nextCol}${logCol}</div>
    <section class="p-chats"><h3>${w.chats}</h3>${chats.length ? list(chats, chatRow) : `<p class="quiet">${w.noChats}</p>`}</section>
    <p class="p-facts">${facts.join('')}</p><p class="p-path">${bvEsc(p.root)}</p>
    ${p.pageKey ? '' : `<p class="how">${w.noPage}</p>`}</div>`
}

// One project. Its name opens its page; the row's own press opens what is known about it right here.
function bvRow(p, isOpen, w, now, isNameShared = false) {
  const when = p.isLive ? `<span class="live-tag"><i class="pulse"></i>${w.liveNow}</span>` : `<span>${bvEsc(w.worked(bvAgo(bvLastMs(p), now, w)))}</span>`
  const name = bvPageLink(p, bvEsc(p.name), 'p-link') || bvEsc(p.name)
  const html = `<article class="proj${p.isLive ? ' is-live' : ''}${isOpen ? ' is-expanded' : ''}" data-key="${bvEsc(p.root)}">
    <div class="p-row"><div class="p-id"><h3 class="p-name">${name}</h3><p class="p-sub">${when}<span>${bvEsc(w.chatsN(p.sessions))}</span>${isNameShared && bvParent(p) ? `<span>${bvEsc(bvParent(p))}</span>` : ''}</p></div>
    ${bvProgress(p, w)}
    <div class="p-acts">${bvPageLink(p, w.openPage, 'p-open')}<button type="button" class="p-more" data-toggle="${bvEsc(p.root)}" aria-expanded="${isOpen}">${w.detail}</button></div></div>
    ${isOpen ? bvDetail(p, w, now) : ''}</article>`
  return { key: p.root, html }
}

// Every block of the board in order: a quiet head per age group, then its projects.
function bvList(board, open, w, now) {
  const within = (from, to) => board.projects.filter(p => now - bvLastMs(p) >= from && now - bvLastMs(p) < to)
  const groups = [['week', within(-Infinity, 7 * BV_DAY)], ['month', within(7 * BV_DAY, 30 * BV_DAY)], ['older', within(30 * BV_DAY, Infinity)]]
  const isShared = p => board.projects.filter(q => q.name === p.name).length > 1
  return groups.filter(([, rows]) => rows.length).flatMap(([key, rows]) => [{ key: `h:${key}`, html: `<h2 class="age" data-key="h:${key}">${w[key]}</h2>` }, ...rows.map(p => bvRow(p, open.has(p.root), w, now, isShared(p)))])
}

const BV_OUTSIDE = { codex: 'chatgpt', antigravity: 'gemini' }
const BV_CREW_SHOWN = 8
// Everyone at work in a project, as the read found them: the chat's own agent, its helpers, and outside workers.
function bvCrew(p) {
  const live = list => (list ?? []).filter(one => one.isLive)
  return [
    ...live(p.chats).map(ch => ({ kind: 'main', text: ch.title, since: ch.first })),
    ...live(p.runs).map(r => ({ kind: 'helper', text: r.description, since: r.first, type: r.type })),
    ...live(p.outside).map(o => ({ kind: 'outside', text: o.title, since: o.first, via: o.via })),
  ]
}
function bvFigure(agent) {
  const figs = globalThis.BOARD_FIGURES
  if (!figs) return ''
  if (agent.kind === 'main') return figs.main
  if (agent.kind === 'outside') return figs.outside[BV_OUTSIDE[agent.via]] ?? figs.main
  return figs.trade[globalThis.ProjectTrade?.tradeOf({ type: agent.type, description: agent.text }) ?? 'cook'] ?? figs.main
}
// The agents at work, each as the figure MODZ draws for it in Claude Code. `raw` is the board as it was read and
// `board` the same with marks older than three minutes taken off: when those differ the figures stand still under
// the time they were read at, because nobody knows what they are doing now.
function bvNow(raw, board, w, now) {
  const isFresh = board.projects.some(p => p.isLive)
  const at = isFresh ? now : raw.at
  const rows = (isFresh ? board : raw).projects.map(p => ({ p, crew: bvCrew(p) })).filter(row => row.crew.length)
  if (!rows.length) return ''
  const who = agent => (agent.kind === 'main' ? w.crewMain : agent.kind === 'outside' ? w.crewOutside[agent.via] ?? agent.via : w.crewHelper)
  // A chat's start is not how long its agent has been at work, so the chat's own agent carries no time.
  const mins = agent => Math.max(1, Math.round((at - (Date.parse(agent.since) || at)) / BV_MIN))
  const card = agent => `<li class="agent">${bvFigure(agent)}<span><b>${bvEsc(bvClip(agent.text || w.untitled, 70))}</b><small>${bvEsc(who(agent))}${agent.kind === 'main' ? '' : `, ${bvEsc((isFresh ? w.crewFor : w.crewWasFor)(w.crewSpan(Math.floor(mins(agent) / 60), mins(agent) % 60)))}`}</small></span></li>`
  const proj = ({ p, crew }) => `<div class="now-proj"><h3>${bvPageLink(p, bvEsc(p.name), 'p-link') || bvEsc(p.name)}</h3><ul class="crew-row">${crew.slice(0, BV_CREW_SHOWN).map(card).join('')}${crew.length > BV_CREW_SHOWN ? `<li class="how">${bvEsc(w.crewMore(crew.length - BV_CREW_SHOWN))}</li>` : ''}</ul></div>`
  const clock = new Date(raw.at).toLocaleTimeString(w.locale, { hour: '2-digit', minute: '2-digit' })
  return `<section class="now${isFresh ? '' : ' is-still'}"><h2>${bvEsc(isFresh ? w.nowTitle : w.nowWasTitle(clock))}</h2>${isFresh ? '' : `<p class="how">${bvEsc(w.nowWasHow)}</p>`}${rows.map(proj).join('')}</section>`
}

// Other pages of his the board points to (an agent tracker, say), given by the page that holds it; none by default.
// A web link opens beside the board: a board shown inside another page's frame cannot move that frame elsewhere.
const bvLinks = () => (globalThis.BOARD_LINKS ?? []).filter(l => l?.label && /^(https:|#|[\w./-]+$)/.test(l.href ?? '')).map(l => `<a class="top-link" href="${bvEsc(l.href)}"${l.href.startsWith('https:') ? ' target="_blank" rel="noopener"' : ''}>${bvEsc(l.label)}</a>`).join('')

function bvSummary(board, w, now, raw = board) {
  const all = board.projects, live = all.filter(p => p.isLive).length
  const counts = all.map(p => bvCounts(p.requests)).filter(c => c?.counted)
  const total = counts.reduce((n, c) => n + c.counted, 0), done = counts.reduce((n, c) => n + c.done, 0)
  const mine = all.flatMap(p => (p.requests?.waiting ?? []).filter(x => x.waits === 'owner').map(x => ({ p, x })))
  const mineN = all.reduce((n, p) => n + (p.requests?.waitingOwner ?? 0), 0)
  const mineRow = ({ p, x }) => `<li>${bvMark(x.state)}<span>${bvPageLink(p, bvEsc(p.name), 'mine-proj') || `<b class="mine-proj">${bvEsc(p.name)}</b>`} ${bvEsc(bvClip(x.text, 140))}${x.note ? `<small>${bvEsc(bvClip(x.note, 260))}</small>` : ''}</span></li>`
  const mineBox = mineN ? `<section class="mine-box"><h2>${bvEsc(w.mineTitle(mineN))}</h2><ul>${mine.map(mineRow).join('')}</ul>${mineN > mine.length ? `<p class="how">${bvEsc(w.mineMore(mineN - mine.length))}</p>` : ''}</section>` : ''
  const links = bvLinks()
  return `<p class="sum">${bvEsc(w.summary(all.length, live))}${total ? ` ${bvEsc(w.allAsked(total, done, total - done))}` : ''}</p><p class="how">${bvEsc(w.readAgo(bvAgo(board.at, now, w)))}${links ? `<span class="top-links">${links}</span>` : ''}</p>${bvNow(raw, board, w, now)}${mineBox}`
}

// A change as the repository words it, without the coder's label in front ("fix(projects): ").
const bvSubject = text => { const plain = String(text ?? '').replace(/^[a-z]+(\([^)]*\))?!?:\s*/, ''); return plain.charAt(0).toUpperCase() + plain.slice(1) }

globalThis.BoardView = { subject: bvSubject, counts: bvCounts, span: bvSpan, left: bvLeft, answer: bvAnswer, rest: bvRest, row: bvRow, list: bvList, summary: bvSummary, now: bvNow, crew: bvCrew, detail: bvDetail, ago: bvAgo, tok: bvTok }

// What a request opens into, and the page's lower sections: who worked, what changed, what is not on the list yet.
// Text builders like project-view.js; no page in reach.
const pdV = globalThis.ProjectView, pdM = globalThis.ProjectModel, pdT = globalThis.ProjectTrade
const PD_ASK_CLIP = 700
const PD_LATER_CLIP = 320
const PD_LATER_MIN = 60
const PD_LATER_SHOWN = 3
const PD_HELPERS_SHOWN = 10
const PD_LOG_SHOWN = 10
const PD_TASKS_IN_TIP = 4

function pdSaid(ask, label, clip, w, now) {
  const images = ask.images ? `<span class="images">${pdV.esc(w.images(ask.images))}</span>` : ''
  return `<div class="said"><p class="said-by"><b>${label}</b><span>${pdV.esc(pdV.date(ask.at, w, now))} ${pdV.clock(ask.at)}</span>${images}${pdV.chatLink(ask.chat, w)}</p><blockquote>${pdV.esc(pdV.clip(ask.text, clip) || w.noText)}</blockquote></div>`
}

// His own words behind the request: the first message whole, then the longer ones he added; short ones are counted.
function pdWords(item, w, now) {
  if (!item.asks.length) return ''
  const [first, ...later] = item.asks
  const long = later.filter(a => a.text.trim().length >= PD_LATER_MIN).slice(-PD_LATER_SHOWN)
  const rest = later.length - long.length
  return `<section class="words">${pdSaid(first, w.asked, PD_ASK_CLIP, w, now)}${long.map(a => pdSaid(a, w.askedAgain, PD_LATER_CLIP, w, now)).join('')}${rest > 0 ? `<p class="how">${pdV.esc(w.followUps(rest))}</p>` : ''}</section>`
}

const PD_REPORT_CLIP = 220

// Antigravity keeps no token counts; a Codex job whose record was not found has none to show either.
function pdTokens(h, via, w) {
  if (h.tokens || via === 'claude') return `${pdV.tok(h.tokens)} ${w.tokensWord}`
  return via === 'antigravity' ? w.noTokens : w.tokensUnknown
}

function pdHelperTip(h, w) {
  const via = pdM.viaOf(h)
  const facts = [w.viaLong[via], pdT.model(h.model) || w.modelUnknown, pdV.dur(h.ms, w) || w.timeUnknown, pdTokens(h, via, w), h.steps ? w.stepsN(h.steps) : '', pdV.money(h.usd)]
  const notes = (h.notes ?? []).slice(0, PD_TASKS_IN_TIP).map(n => `<li>${pdV.esc(pdV.clip(n, 110))}</li>`).join('')
  return `<b>${pdV.esc(pdV.clip(h.description || h.type, 140))}</b><span>${facts.filter(Boolean).map(pdV.esc).join(' · ')}</span>${notes ? `<ul>${notes}</ul>` : ''}`
}

// A helper in one line: who (its job for a Claude helper, Sol or Neon by name), what it was asked, how long it took.
function pdHelper(h, w) {
  const via = pdM.viaOf(h), who = via === 'claude' ? w.trades[pdT.tradeOf(h)] : w.via[via]
  const size = [h.isFinished ? pdV.dur(h.ms, w) : w.stillRunning, h.tokens ? `${pdV.tok(h.tokens)} ${w.tokensWord}` : ''].filter(Boolean).join(' · ')
  // What another tool answered is the only trace of its work here: said under its line, not kept for a hover.
  const report = via !== 'claude' && h.report ? `<q>${pdV.esc(w.helperReport)} ${pdV.esc(pdV.clip(h.report, PD_REPORT_CLIP))}</q>` : ''
  return `<li class="helper via-${via}${h.isFinished ? '' : ' is-live'}" tabindex="0" ${pdV.tip(pdHelperTip(h, w))}><b>${pdV.esc(who)}</b><span>${pdV.esc(pdV.clip(h.description || h.type, 120))}</span><small>${pdV.esc(size)}</small>${report}</li>`
}

const pdStepMark = (step, isLive) => `<i class="tick tick-${step.status}${step.status === 'in_progress' && !isLive ? ' is-stalled' : ''}" aria-hidden="true"></i>`

function pdStep(ask, step, index, ctx, named, w) {
  const key = `step:${ask.id}:${index}`, isOpen = ctx.open.has(key), hasInside = step.subs.length > 0
  const state = step.status === 'in_progress' && !ask.isLive ? w.stalled : w.status[step.status]
  const length = step.status === 'completed' && !step.wasSeenUnderWay ? `<small ${pdV.tip(pdV.esc(w.bulkTip))}>${w.bulk}</small>` : `<small>${pdV.esc(pdV.dur(step.ms, w))}</small>`
  const helpers = step.helpers.map(id => ask.helpers.find(h => h.id === id)).filter(Boolean)
  const line = `${pdStepMark(step, ask.isLive)}<span class="step-text">${pdV.esc(step.subject)}<span class="vh"> (${pdV.esc(state)})</span></span>${named.has(`${ask.id}:${index}`) ? `<em ${pdV.tip(pdV.esc(w.planNamedTip))}>${w.planNamed}</em>` : ''}${length}`
  const head = hasInside ? `<button type="button" class="step-head" data-toggle="${pdV.esc(key)}" aria-expanded="${isOpen}">${line}</button>` : `<div class="step-head">${line}</div>`
  const subs = isOpen && hasInside ? `<ol class="subs">${step.subs.map(s => `<li><time>${pdV.clock(s.at)}</time>${pdV.esc(s.label)}</li>`).join('')}${step.moreSubs ? `<li class="how">${pdV.esc(w.moreSubs(step.moreSubs))}</li>` : ''}</ol>` : ''
  return `<li class="step s-${step.status}">${head}${subs}${helpers.length ? `<ul class="helpers">${helpers.map(h => pdHelper(h, w)).join('')}</ul>` : ''}</li>`
}

// The steps the row itself named as done for it, as `${ask}:${step}` of each message's newest list.
function pdNamed(item) {
  const byId = new Map(item.asks.map(a => [a.id, a]))
  return new Set((item.row?.steps ?? []).filter(s => byId.has(s.ask) && (s.list === -1 || s.list === byId.get(s.ask).lists.length - 1)).map(s => `${s.ask}:${s.step}`))
}

// The plan the chat kept: the newest list in full, earlier ones behind one press. Helpers that no step holds follow.
function pdPlan(item, ctx, w, now) {
  const withLists = item.asks.filter(a => a.lists.length)
  const named = pdNamed(item)
  const inSteps = new Set(withLists.flatMap(a => a.lists.at(-1).steps.flatMap(s => s.helpers)))
  const latest = withLists.at(-1), older = withLists.slice(0, -1).reverse()
  const steps = ask => `<ol class="steps">${ask.lists.at(-1).steps.map((s, i) => pdStep(ask, s, i, ctx, named, w)).join('')}</ol>`
  const olderKey = `old:${item.key}`, isOlderOpen = ctx.open.has(olderKey)
  const olderHtml = older.length ? `<button type="button" class="more" data-toggle="${pdV.esc(olderKey)}" aria-expanded="${isOlderOpen}">${pdV.esc(w.olderPlans(older.length))}</button>${isOlderOpen ? older.map(a => `<p class="plan-date">${pdV.esc(pdV.date(a.at, w, now))} · ${pdV.esc(pdV.clip(a.text, 90))}</p>${steps(a)}`).join('') : ''}` : ''
  const loose = item.asks.flatMap(a => a.helpers).filter(h => !inSteps.has(h.id) || !latest)
  const looseShown = loose.slice(-PD_HELPERS_SHOWN)
  const looseHtml = loose.length ? `<h4>${latest ? w.looseHelpers : w.helpers}</h4><ul class="helpers">${looseShown.map(h => pdHelper(h, w)).join('')}</ul>${loose.length > looseShown.length ? `<p class="how">${pdV.esc(w.helpersMore(loose.length - looseShown.length))}</p>` : ''}` : ''
  if (!latest) return `<section class="plan"><h4>${w.plan}</h4><p class="how">${w.noPlan}</p>${looseHtml}</section>`
  const list = latest.lists.at(-1), done = list.steps.length - pdM.unfinished(list)
  return `<section class="plan"><h4>${w.plan} <small>${pdV.esc(w.planOf(done, list.steps.length))}</small></h4>${list.intro ? `<p class="how">${pdV.esc(list.intro)}</p>` : ''}${steps(latest)}${item.row ? `<p class="how">${w.stepNotProof}</p>` : ''}${olderHtml}${looseHtml}</section>`
}

function pdMeasured(item, w, hasSharedNote) {
  const t = item.totals
  if (!item.asks.length) return ''
  const cells = [[w.took, pdV.dur(t.ms, w) || '—'], [w.spent, `${pdV.tok(t.tokens)} ${w.tokensWord}`], [w.helpers, String(t.helpers)]]
  if (t.usd !== null) cells.push([w.listPrice, pdV.money(t.usd), w.listPriceTip + (t.unpriced ? ` ${w.partPriced(t.unpriced)}.` : '')])
  return `<section class="measured"><h4>${w.measured}</h4><dl>${cells.map(([k, v, tip]) => `<div${tip ? ` tabindex="0" ${pdV.tip(pdV.esc(tip))}` : ''}><dt>${k}</dt><dd>${pdV.esc(v)}</dd></div>`).join('')}</dl>${hasSharedNote && item.shared ? `<p class="how">${pdV.esc(w.sharedSpend(item.shared))}</p>` : ''}</section>`
}

function pdHistory(row, w, now) {
  if (row.history.length < 2) return ''
  return `<section class="history"><h4>${w.history}</h4><ol>${row.history.map(h => `<li><span class="st st-${pdM.GROUP_OF[h.state]}">${w.stateWord[h.state]}</span><span>${pdV.esc(pdV.date(h.at, w, now))}</span><span>${w.by[h.by]}</span></li>`).join('')}</ol></section>`
}

// What is said about a stated request: the note, who said it and when, and whether he confirmed it.
function pdSaidAbout(item, w, now) {
  const row = item.row
  const seen = row.state === 'seen' ? `<span class="st st-done" ${pdV.tip(pdV.esc(w.seenTip))}>${w.seen}</span>` : row.state === 'live' ? `<span class="st st-wait" ${pdV.tip(pdV.esc(w.unseenTip))}>${w.unseen}</span>` : ''
  const reply = !row.note && item.asks.at(-1)?.reply ? `<p class="how">${w.lastReply}</p><blockquote class="reply">${pdV.esc(pdV.clip(item.asks.at(-1).reply, 400))}</blockquote>` : ''
  return `<section class="about"><h4>${w.whatDone}</h4><p class="note${row.note ? '' : ' is-none'}">${pdV.esc(row.note || w.noNote)}</p>${reply}
    <p class="by"><span tabindex="0" ${pdV.tip(pdV.esc(w.byTip[row.by]))}>${w.by[row.by]}</span><span>${pdV.esc(w.changed(pdV.ago(pdM.changed(item), now, w)))}</span>${seen}</p>
    ${item.missing ? `<p class="how">${pdV.esc(w.missingAsks(item.missing))}</p>` : ''}</section>`
}

function pdBody(item, ctx, w, now) {
  const left = `${item.row ? pdSaidAbout(item, w, now) : ''}${pdWords(item, w, now)}`
  // A request compiled out of a long conversation shares that conversation's plan and spend with the other requests
  // found in it; unless the working chat named steps for this one, they stay behind a press and are named as shared.
  const isShared = item.shared > 0 && !pdNamed(item).size
  const convKey = `conv:${item.key}`, isConvOpen = ctx.open.has(convKey)
  const work = item.asks.length ? `${pdPlan(item, ctx, w, now)}${pdMeasured(item, w, !isShared)}` : ''
  const conv = isShared ? `<section class="conv"><h4>${w.convTitle}</h4><p class="how">${pdV.esc(w.sharedSpend(item.shared))}</p><button type="button" class="more" data-toggle="${pdV.esc(convKey)}" aria-expanded="${isConvOpen}">${isConvOpen ? w.convHide : w.convShow}</button></section>` : ''
  const right = `${conv}${isShared && !isConvOpen ? '' : work}${item.row ? pdHistory(item.row, w, now) : ''}`
  return `<div class="req-body"><div>${left}</div><div>${right}</div></div>`
}

const pdRow = (item, ctx, w, now) => ({ key: item.key, html: `<article class="req k-${item.kind} is-${item.group}${ctx.open.has(item.key) ? ' is-expanded' : ''}" data-key="${pdV.esc(item.key)}">${pdV.rowHead(item, ctx, w, now)}${ctx.open.has(item.key) ? pdBody(item, ctx, w, now) : ''}</article>` })

function pdSectionHead(section, w) {
  if (section.kind === 'group') return `<header class="sec" data-key="h:${section.key}"><h3><i class="g g-${section.group}" aria-hidden="true"></i>${w.group[section.group]} <small>${section.items.length}</small></h3><p class="how">${w.groupHow[section.group]}</p></header>`
  if (section.kind === 'topic') {
    const share = section.counted ? section.done / section.counted : 0
    return `<header class="sec" data-key="h:${pdV.esc(section.key)}"><h3>${pdV.esc(section.topic || w.topicNone)} <small>${pdV.esc(w.topicDone(section.done, section.counted))}</small></h3><span class="bar" style="--to:${share}" aria-hidden="true"><i></i></span></header>`
  }
  return ''
}

// The list as one flat run of keyed blocks: a section's head, its requests, and a press that shows the rest of it.
function pdList(req, ctx, w, now) {
  const blocks = []
  const run = (key, items, limit) => {
    const isAll = ctx.open.has(`all:${key}`) || !limit || Boolean(ctx.query)
    const shown = isAll ? items : items.slice(0, limit)
    for (const item of shown) blocks.push(pdRow(item, ctx, w, now))
    if (shown.length < items.length) blocks.push({ key: `more:${key}`, html: `<button type="button" class="more" data-key="more:${pdV.esc(key)}" data-toggle="all:${pdV.esc(key)}">${pdV.esc(w.moreInGroup(items.length - shown.length))}</button>` })
  }
  for (const section of pdM.sections(pdM.filter(req.stated, ctx), ctx.view, req.stated)) {
    const head = pdSectionHead(section, w)
    if (head) blocks.push({ key: `h:${section.key}`, html: head })
    run(section.key, section.items, section.kind === 'group' ? pdV.SECTION_SHOWN[section.group] : pdV.SECTION_SHOWN[section.kind])
  }
  const unlisted = ctx.group === 'all' ? pdM.filter(req.unlisted, { group: 'all', query: ctx.query }) : []
  if (unlisted.length) {
    const isOpen = ctx.open.has('sec:unlisted') || !req.stated.length || Boolean(ctx.query)
    const sorted = [...unlisted].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    blocks.push({ key: 'h:unlisted', html: `<header class="sec sec-unlisted" data-key="h:unlisted"><h3><button type="button" data-toggle="sec:unlisted" aria-expanded="${isOpen}"><i class="g g-none" aria-hidden="true"></i>${pdV.esc(w.unlisted(unlisted.length))}</button></h3><p class="how">${w.unlistedHow}${req.chatter ? ` ${pdV.esc(w.chatter(req.chatter))}` : ''}</p></header>` })
    if (isOpen) run('unlisted', sorted, pdV.SECTION_SHOWN.unlisted)
  }
  return blocks
}

function pdCrewRow(g, max, name, w) {
  const models = Object.entries(g.models).sort((a, b) => b[1] - a[1]).map(([m, n]) => `${pdT.model(m)} ×${n}`).join(', ')
  const tasks = g.tasks.slice(-PD_TASKS_IN_TIP).map(t => `<li>${pdV.esc(pdV.clip(t, 100))}</li>`).join('')
  const tip = `<b>${pdV.esc(name)}</b><span>${pdV.esc([models || w.modelUnknown, pdV.money(g.usd)].filter(Boolean).join(' · '))}</span>${tasks ? `<ul>${tasks}</ul>` : ''}`
  const size = [w.runsN(g.runs), pdV.dur(g.ms, w), g.steps ? w.stepsN(g.steps) : '', g.tokens ? `${pdV.tok(g.tokens)} ${w.tokensWord}` : g.via === 'antigravity' ? w.noTokens : ''].filter(Boolean).join(' · ')
  return `<li class="crew-row via-${g.via}" tabindex="0" ${pdV.tip(tip)}><b>${pdV.esc(name)}</b><span class="bar" style="--to:${max ? g.ms / max : 0}" aria-hidden="true"><i></i></span><small>${pdV.esc(size)}</small></li>`
}

// Who did the work: Claude's helpers by job, then Sol and Neon under their own names.
function pdCrew(page, w) {
  const crew = pdM.crew(page.asks)
  const max = Math.max(0, ...crew.claude.map(g => g.ms), ...crew.other.map(g => g.ms))
  const claude = crew.claude.length ? `<ul class="crew-list">${crew.claude.map(g => pdCrewRow(g, max, w.trades[g.trade], w)).join('')}</ul>` : `<p class="quiet">${w.noCrew}</p>`
  const other = crew.other.length ? `<h3>${w.crewOther}</h3><ul class="crew-list">${crew.other.map(g => pdCrewRow(g, max, w.viaLong[g.via], w)).join('')}</ul>` : ''
  return `<h2>${w.crew}</h2><p class="how">${w.crewHow}</p>${claude}${other}<p class="how">${crew.other.length ? '' : `${w.noOther} `}${w.dotNote}</p>`
}

// What reached the main copy lately: the page's stand-in for reading the saved history himself.
function pdLog(page, ctx, w, now) {
  const log = page.project.log
  if (!log) return ''
  if (!log.length) return page.project.isGit ? `<h2>${w.log}</h2><p class="quiet">${w.noLog}</p>` : ''
  const isAll = ctx.open.has('all:log'), shown = isAll ? log : log.slice(0, PD_LOG_SHOWN)
  const rows = shown.map(r => `<li><time>${pdV.esc(pdV.ago(r.at, now, w))}</time><span>${pdV.esc(pdSubject(r.subject))}</span>${r.pr ? `<small>${pdV.esc(w.logPr(r.pr))}</small>` : ''}</li>`).join('')
  return `<h2>${w.log}</h2><p class="how">${w.logHow}</p><ol class="log-list">${rows}</ol>${shown.length < log.length ? `<button type="button" class="more" data-toggle="all:log">${pdV.esc(w.logMore(log.length - shown.length))}</button>` : ''}`
}

// Chats he opened himself in Codex or Antigravity inside this project: no Claude chat stands behind them.
function pdOutside(page, w, now) {
  const chats = page.outside ?? []
  if (!chats.length) return ''
  const row = c => {
    const size = [pdT.model(c.model), c.steps ? w.stepsN(c.steps) : '', c.tokens ? `${pdV.tok(c.tokens)} ${w.tokensWord}` : c.via === 'antigravity' ? w.noTokens : ''].filter(Boolean).join(' · ')
    return `<li class="out via-${c.via}"><p class="out-head"><b>${w.via[c.via]}</b><span>${pdV.esc(c.title || w.untitled)}</span><small>${pdV.esc([pdV.date(c.last || c.first, w, now), size].filter(Boolean).join(' · '))}</small></p>
      ${c.prompt ? `<p class="said-by"><b>${w.outsideAsked}</b></p><blockquote>${pdV.esc(pdV.clip(c.prompt, PD_LATER_CLIP))}</blockquote>` : ''}${c.reply ? `<p class="said-by"><b>${w.outsideReply}</b></p><blockquote class="reply">${pdV.esc(pdV.clip(c.reply, PD_LATER_CLIP))}</blockquote>` : ''}</li>`
  }
  return `<h2>${w.outside}</h2><p class="how">${w.outsideHow}</p><ul class="out-list">${chats.map(row).join('')}</ul>`
}

function pdSources(page, w) {
  return `<h2>${w.sources}</h2><p>${pdV.esc(w.sourceAsks(page.asks.length, page.unreadChats))}${page.cutAsks ? ` ${pdV.esc(w.cut(page.cutAsks))}` : ''} ${w.sourceTruth}</p>
    <p>${w.sourceLedger} <span class="path">${pdV.esc(page.ledgerPath)}</span></p><p>${w.sourceSeen}</p>`
}

// A change as the repository words it, without the coder's label in front ("fix(projects): ").
const pdSubject = text => { const plain = String(text ?? '').replace(/^[a-z]+(\([^)]*\))?!?:\s*/, ''); return plain.charAt(0).toLocaleUpperCase() + plain.slice(1) }

globalThis.ProjectDetail = { subject: pdSubject, helper: pdHelper, list: pdList, row: pdRow, body: pdBody, crew: pdCrew, log: pdLog, outside: pdOutside, sources: pdSources }

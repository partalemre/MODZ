// An opened request, drawn as a flat run of keyed blocks so a redraw replaces only the block whose data moved (the
// live step grows every few seconds; the rest of an open request, and the hover on it, stays put).
const pdV = () => globalThis.ProjectView
const pdEsc = text => globalThis.ProjectView.esc(text)
const pdKey = (...parts) => parts.join('/')

function pdSummary(item, w, now, ctx = {}) {
  const V = pdV(), t = globalThis.ProjectModel.totals(item.asks), row = item.row
  const money = V.money(t.usd)
  const spend = [
    V.dur(t.ms, w) && `<div><dt>${w.took}</dt><dd>${V.dur(t.ms, w)}</dd></div>`,
    `<div><dt>${w.spent}</dt><dd>${V.tok(t.tokens)} ${w.tokensWord}</dd></div>`,
    t.helpers ? `<div><dt>${w.helpers}</dt><dd>${t.helpers}</dd></div>` : '',
    money ? `<div><dt>${w.listPrice}</dt><dd>${money}${t.unpriced ? `<small>${pdEsc(w.partPriced(t.unpriced))}</small>` : ''}</dd></div>` : '',
  ].filter(Boolean).join('')
  const stated = row
    ? `<p class="said">${V.chip(row.state, w)} <span>${pdEsc(w.saidBy(w.by[row.by], V.ago(Date.parse(row.changedAt), now, w)))}</span></p>
       ${row.note ? `<p class="note">${pdEsc(row.note)}</p>` : ''}
       ${row.history.length > 1 ? `<ol class="history">${row.history.map(h => `<li>${V.chip(h.state, w)} <span>${pdEsc(new Date(h.at).toLocaleDateString())} · ${pdEsc(w.by[h.by])}</span></li>`).join('')}</ol>` : ''}
       ${item.missing ? `<p class="warn">${pdEsc(w.missingAsks(item.missing))}</p>` : ''}`
    : `<p class="said">${V.chip('none', w, ctx.hasRows !== false)} <span>${ctx.hasRows === false ? w.noRecordYet : w.noRecord}</span></p>`
  return `<div class="rb rb-sum" data-key="${pdEsc(pdKey(item.key, 'sum'))}">${stated}<p class="measured-note">${w.measuredBelow}</p><dl class="spend">${spend}</dl></div>`
}

function pdAsk(item, ask, w, now) {
  const V = pdV()
  const link = V.PV_CHAT_ID.test(ask.chat) ? `<a class="open-chat" href="claude://resume?session=${ask.chat}">${w.openChat}</a>` : ''
  const meta = [V.ago(Date.parse(ask.at), now, w), ask.chatTitle || w.untitled, ask.images ? w.images(ask.images) : '', ask.isLive ? w.underWay : V.dur(ask.ms, w)].filter(Boolean)
  return `<div class="rb rb-ask${ask.follows ? ' is-follow' : ''}" data-key="${pdEsc(pdKey(item.key, ask.id))}">
    <p class="ask-label">${ask.follows ? w.followUp : w.yourWords}</p><blockquote>${pdEsc(ask.text) || `<em>${w.noText}</em>`}</blockquote>
    <p class="ask-meta">${pdEsc(meta.join(' · '))} ${link}</p>
    ${ask.reply ? `<details class="reply"><summary>${w.lastReply}</summary><p>${pdEsc(ask.reply)}</p></details>` : ''}
    ${ask.lists.length ? '' : `<p class="how">${w.noList}</p>`}</div>`
}

function pdListHead(item, ask, li, ctx, w) {
  const list = ask.lists[li], isOld = li < ask.lists.length - 1
  const label = isOld ? w.olderPlan : ask.lists.length > 1 ? w.newestPlan : w.plan
  return `<div class="rb rb-list" data-key="${pdEsc(pdKey(item.key, ask.id, `l${li}`))}"><p><b>${label}</b> <span>${pdEsc(w.stepsDone(pdV().steps(list)))}</span></p>${list.intro ? `<p class="how">${pdEsc(list.intro)}</p>` : ''}
    ${list.steps.length ? globalThis.ProjectPlan.draw(item, ask, li, ctx, w) : ''}</div>`
}

function pdStep(item, ask, li, si, ctx, w) {
  const V = pdV(), step = ask.lists[li].steps[si], key = pdKey(item.key, ask.id, `l${li}`, `s${si}`)
  const helpers = step.helpers.map(id => ask.helpers.find(h => h.id === id)).filter(Boolean)
  const isOpen = ctx.steps.has(key), serves = ctx.serves.get(`${ask.id}|${li}|${si}`) ?? []
  const isBulk = step.status === 'completed' && !step.wasSeenUnderWay
  const side = isBulk ? `<span class="bulk">${w.bulk}</span>` : [V.dur(step.ms, w), helpers.length ? w.helpersN(helpers.length) : ''].filter(Boolean).map(pdEsc).join(' · ')
  const tags = serves.map(id => `<span class="serves${id === item.key ? ' is-here' : ''}">${pdEsc(w.serves(id))}</span>`).join('')
  const last = si === ask.lists[li].steps.length - 1 ? ' is-last' : ''
  const live = step.status === 'in_progress' && ask.isLive ? ' is-live' : ''
  const head = `<div class="rb rb-step${last}${live}" data-key="${pdEsc(key)}"><button class="step k-${step.status}${isBulk ? ' is-bulk' : ''}" type="button" aria-expanded="${isOpen}" data-step="${pdEsc(key)}" data-lit="${pdEsc(key)}" ${V.tip(globalThis.ProjectPlan.stepCard(step, helpers, serves, w, ask.isLive))}>
    <span class="num">${si + 1}</span><span class="stxt">${pdEsc(step.subject)}</span>${tags}<span class="sside">${side}</span></button></div>`
  return isOpen ? [{ key, html: head }, { key: pdKey(key, 'more'), html: pdStepMore(key, step, helpers, w, last) }] : [{ key, html: head }]
}

function pdHelper(h, w, lit) {
  const V = pdV(), T = globalThis.ProjectTrade, money = V.money(h.usd)
  const facts = [T.model(h.model) || w.modelUnknown, V.dur(h.ms, w) || w.timeUnknown, `${V.tok(h.tokens)} ${w.tokensWord}`, money && `${money} ${w.listPriceShort}`, h.isFinished ? '' : w.stillRunning].filter(Boolean)
  const notes = h.notes.length ? `<ol class="notes">${h.notes.map(n => `<li>${pdEsc(n)}</li>`).join('')}</ol>` : ''
  return `<li class="helper"${lit ? ` data-lit="${pdEsc(lit)}"` : ''} ${V.tip(globalThis.ProjectPlan.helperCard(h, w))}><p class="h-name"><span class="trade">${pdEsc(w.trades[T.tradeOf(h)])}</span> ${pdEsc(h.description || h.type)}</p><p class="h-facts">${pdEsc(facts.join(' · '))}</p>${notes}</li>`
}

function pdStepMore(key, step, helpers, w, last) {
  const V = pdV()
  const subs = step.subs.length
    ? `<p class="mini">${w.whatHappened}</p><ol class="subs">${step.subs.slice(0, V.PV_SUBS_SHOWN).map(s => `<li><time>${V.clock(s.at)}</time><span>${pdEsc(s.label)}</span></li>`).join('')}${step.moreSubs ? `<li class="how">${pdEsc(w.moreSubs(step.moreSubs))}</li>` : ''}</ol>`
    : `<p class="how">${step.wasSeenUnderWay ? w.noSubs : w.bulkHow}</p>`
  const crew = helpers.length ? `<p class="mini">${w.whoHelped}</p><ul class="helpers">${helpers.map(h => pdHelper(h, w, `${key}/h:${h.id}`)).join('')}</ul>` : ''
  return `<div class="rb rb-more${last}" data-key="${pdEsc(pdKey(key, 'more'))}">${subs}${crew}</div>`
}

function pdLoose(item, ask, w) {
  const helpers = ask.looseHelpers.map(id => ask.helpers.find(h => h.id === id)).filter(Boolean)
  if (!helpers.length) return []
  return [{ key: pdKey(item.key, ask.id, 'loose'), html: `<div class="rb rb-loose" data-key="${pdEsc(pdKey(item.key, ask.id, 'loose'))}"><p class="mini">${w.looseHelpers}</p><ul class="helpers">${helpers.map(h => pdHelper(h, w)).join('')}</ul></div>` }]
}

// A plan the chat later replaced folds to one line; opened, it lists its steps without the drawing.
function pdOlderList(item, ask, li, w) {
  const V = pdV(), list = ask.lists[li], key = pdKey(item.key, ask.id, `l${li}`)
  const rows = list.steps.map((s, si) => `<li class="k-${s.status}${s.status === 'completed' && !s.wasSeenUnderWay ? ' is-bulk' : ''}"><span class="num">${si + 1}</span><span>${pdEsc(s.subject)}</span><span class="sside">${pdEsc(s.wasSeenUnderWay ? V.dur(s.ms, w) : s.status === 'completed' ? w.bulk : w.status[s.status])}</span></li>`).join('')
  return { key, html: `<div class="rb rb-older" data-key="${pdEsc(key)}"><details><summary>${pdEsc(w.olderPlanFold(li + 1, w.stepsDone(V.steps(list))))}</summary><ol class="older">${rows}</ol></details></div>` }
}

// Short follow-ups with no plan of their own ("Evet, düzelt") sit together as one dated list; a long one folds.
const PD_FOLD_AT = 160
function pdFollows(item, asks, w, now) {
  const V = pdV(), key = pdKey(item.key, `f:${asks[0].id}`)
  const line = a => {
    const text = a.text || w.noText, when = `<time>${pdEsc(V.ago(Date.parse(a.at), now, w))}</time>`
    const body = text.length > PD_FOLD_AT ? `<details><summary>${pdEsc(text.slice(0, PD_FOLD_AT))}…</summary><p>${pdEsc(text)}</p></details>` : `<span>${pdEsc(text)}</span>`
    return `<li>${when}${body}</li>`
  }
  return { key, html: `<div class="rb rb-follows" data-key="${pdEsc(key)}"><p class="ask-label">${pdEsc(w.followUps(asks.length))}</p><ol class="follows">${asks.map(line).join('')}</ol></div>` }
}

// The thread in time order: each message that built a plan in full, with its plans; quiet follow-ups grouped.
function pdBody(item, ctx, w, now) {
  const blocks = [{ key: pdKey(item.key, 'sum'), html: pdSummary(item, w, now, ctx) }]
  let quiet = []
  const flush = () => { if (quiet.length) blocks.push(pdFollows(item, quiet, w, now)); quiet = [] }
  for (const ask of item.asks) {
    if (ask.follows && !ask.lists.length && !ask.helpers.length) { quiet.push(ask); continue }
    flush()
    blocks.push({ key: pdKey(item.key, ask.id), html: pdAsk(item, ask, w, now) })
    ask.lists.forEach((list, li) => {
      if (li < ask.lists.length - 1) { blocks.push(pdOlderList(item, ask, li, w)); return }
      blocks.push({ key: pdKey(item.key, ask.id, `l${li}`), html: pdListHead(item, ask, li, ctx, w) })
      list.steps.forEach((_, si) => blocks.push(...pdStep(item, ask, li, si, ctx, w)))
    })
    blocks.push(...pdLoose(item, ask, w))
  }
  flush()
  return blocks
}

// The list as one flat run: each request's row, and under an open one its blocks.
function pdList(items, ctx, w, now) {
  return items.flatMap(it => {
    const isOpen = ctx.open.has(it.key)
    return [{ key: it.key, html: pdV().head(it, isOpen, w, now, ctx.hasRows !== false) }, ...(isOpen ? pdBody(it, ctx, w, now) : [])]
  })
}

function pdCrew(page, w) {
  const V = pdV(), T = globalThis.ProjectTrade, groups = globalThis.ProjectModel.crew(page.asks)
  if (!groups.length) return `<h2>${w.crew}</h2><p class="how">${w.noCrew}</p>`
  const topMs = Math.max(1, ...groups.map(g => g.ms)), topTok = Math.max(1, ...groups.map(g => g.tokens))
  const bar = (n, top, text, cls) => `<span class="cbar ${cls}"><i style="--to:${(n / top).toFixed(4)}"></i><em>${text}</em></span>`
  const modelsOf = g => { const all = Object.entries(g.models).sort((a, b) => b[1] - a[1]); return all.map(([m, n]) => `${T.model(m) || w.modelUnknown}${all.length > 1 ? ` ×${n}` : ''}`).join(', ') }
  const rows = groups.map(g => {
    const tip = `<b>${pdEsc(w.trades[g.trade])} · ${pdEsc(modelsOf(g))}</b><span class="n">${pdEsc(g.types.join(', '))}</span><br>${g.tasks.slice(0, 5).map(t => `· ${pdEsc(t)}`).join('<br>')}`
    return `<li class="crow" ${V.tip(tip)}><p class="cwho"><b>${pdEsc(w.trades[g.trade])}</b><span>${pdEsc(w.runsN(g.runs))} · ${pdEsc(modelsOf(g))}${V.money(g.usd) ? ` · ${V.money(g.usd)}` : ''}</span></p>
      ${bar(g.ms, topMs, pdEsc(V.dur(g.ms, w) || w.timeUnknown), 'is-time')}${bar(g.tokens, topTok, `${V.tok(g.tokens)} ${w.tokensWord}`, 'is-tok')}</li>`
  }).join('')
  return `<h2>${w.crew}</h2><p class="how">${w.crewHow}</p><p class="ckey"><span class="is-time">${w.took}</span><span class="is-tok">${w.spent}</span></p><ul class="crew">${rows}</ul>`
}

function pdSources(page, w) {
  return `<h2>${w.sources}</h2><p>${pdEsc(w.sourceAsks(page.asks.length))}${page.unreadChats ? ` ${pdEsc(w.unread(page.unreadChats))}` : ''}</p>
    <p>${pdEsc(w.sourceLedger)} <code>${pdEsc(page.ledgerPath)}</code></p><p>${pdEsc(w.sourceMoney)}</p>`
}

globalThis.ProjectDetail = { body: pdBody, list: pdList, crew: pdCrew, sources: pdSources }

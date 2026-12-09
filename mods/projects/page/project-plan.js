// A plan list drawn as a line: each step as long as its measured time, each helper a branch leaving the line at its
// step, as long as its own time on the same scale. Steps or helpers with no measured time get a short dashed stub.
const PP_STUB = 5
const PP_STUB_TOTAL = 50
const PP_MIN = 60000
const PP_ALONE = 45
const ppV = () => globalThis.ProjectView
const ppEsc = text => globalThis.ProjectView.esc(text)

// The time a step is drawn with: done and seen under way, its own; under way in a live chat, up to the data's moment
// (whole minutes, so the drawing moves once a minute at most); otherwise unknown.
function ppStepMs(step, ask, pageAt) {
  if (step.status === 'completed') return step.wasSeenUnderWay && step.ms > 0 ? step.ms : 0
  if (step.status === 'in_progress' && ask.isLive && Date.parse(step.startedAt)) return Math.max(PP_MIN, Math.floor((pageAt - Date.parse(step.startedAt)) / PP_MIN) * PP_MIN)
  return 0
}

// Positions in percent of the line's width. Stubs take PP_STUB each (at most PP_STUB_TOTAL together); timed steps
// share the rest by their time, and helpers use that same scale.
function ppLayout(ask, li, pageAt) {
  const steps = ask.lists[li].steps, times = steps.map(s => ppStepMs(s, ask, pageAt))
  // Lengths follow time only when at least half the steps were timed; otherwise one long known step would look like
  // most of the work, so every step is drawn the same length.
  const timed = times.filter(t => t > 0).length, isEqual = timed * 2 < steps.length
  const stubs = steps.length - timed, sum = isEqual ? 0 : times.reduce((a, t) => a + t, 0)
  const stubW = sum ? Math.min(PP_STUB, PP_STUB_TOTAL / Math.max(1, stubs)) : 100 / steps.length
  const scale = sum ? (100 - stubW * stubs) / sum : 0
  // With no step timed the line has no time scale: branches are then measured against the longest of them alone.
  const longest = Math.max(0, ...steps.flatMap(s => s.helpers.map(id => ask.helpers.find(h => h.id === id)?.ms ?? 0)))
  const twigScale = scale || (longest ? PP_ALONE / longest : 0)
  let x = 0
  const drawn = steps.map((s, i) => {
    const one = { x, w: times[i] && scale ? times[i] * scale : stubW, ms: times[i], isTimed: times[i] > 0 }
    x += one.w
    return one
  })
  const branches = []
  steps.forEach((s, i) => s.helpers.forEach(id => {
    const h = ask.helpers.find(one => one.id === id)
    if (!h) return
    const want = h.ms > 0 && twigScale ? h.ms * twigScale : PP_STUB
    const room = 100 - drawn[i].x
    branches.push({ helper: h, step: i, lane: branches.length, x: drawn[i].x, w: Math.min(want, room), isTimed: h.ms > 0 && twigScale > 0, isCut: want > room })
  }))
  return { steps: drawn, branches, isAlone: !scale && longest > 0, isEqual }
}

function ppStepCard(step, helpers, serves, w, isLive = false) {
  const V = ppV(), time = step.wasSeenUnderWay ? V.dur(step.ms, w) : ''
  const facts = [step.status === 'in_progress' && !isLive ? w.stalled : w.status[step.status], step.wasSeenUnderWay ? time || w.timeUnknown : w.bulk, step.tools ? w.calls(step.tools) : '', helpers.length ? w.helpersN(helpers.length) : ''].filter(Boolean)
  const said = serves.length ? `<br>${ppEsc(w.servesSaid(serves.join(', ')))}` : ''
  return `<b>${ppEsc(step.subject)}</b><span class="n">${ppEsc(facts.join(' · '))}</span>${said}<br>${ppEsc(w.clickSubs)}`
}

function ppHelperCard(h, w) {
  const V = ppV(), T = globalThis.ProjectTrade, money = V.money(h.usd)
  const facts = [
    `${w.trades[T.tradeOf(h)]} (${h.type})`, T.model(h.model) || w.modelUnknown, V.dur(h.ms, w) || w.timeUnknown,
    `${V.tok(h.tokens)} ${w.tokensWord}`, money ? `${money} ${w.listPriceShort}` : w.noPrice, h.isFinished ? '' : w.stillRunning,
  ].filter(Boolean)
  const notes = h.notes.slice(0, 4).map(n => `· ${ppEsc(n)}`).join('<br>')
  return `<b>${ppEsc(h.description || h.type)}</b><span class="n">${ppEsc(facts.join(' · '))}</span>${notes ? `<br>${notes}` : ''}`
}

// The label a branch carries: who, how long, how much, at what price.
function ppBranchLabel(h, w) {
  const V = ppV(), T = globalThis.ProjectTrade
  return [w.trades[T.tradeOf(h)], V.dur(h.ms, w) || w.timeUnknown, `${V.tok(h.tokens)} ${w.tokensWord}`, V.money(h.usd)].filter(Boolean).join(' · ')
}

function ppDraw(item, ask, li, ctx, w) {
  const steps = ask.lists[li].steps, { steps: drawn, branches, isAlone, isEqual } = ppLayout(ask, li, ctx.at)
  const keyOf = si => `${item.key}/${ask.id}/l${li}/s${si}`
  const segs = drawn.map((d, si) => {
    const s = steps[si], helpers = s.helpers.map(id => ask.helpers.find(h => h.id === id)).filter(Boolean)
    const serves = ctx.serves.get(`${ask.id}|${li}|${si}`) ?? []
    const cls = `pseg k-${s.status}${d.isTimed ? '' : ' is-stub'}${s.status === 'in_progress' && ask.isLive ? ' is-live' : ''}${serves.includes(item.key) ? ' is-here' : ''}`
    return `<span class="${cls}" data-step="${ppEsc(keyOf(si))}" data-lit="${ppEsc(keyOf(si))}" style="left:${d.x.toFixed(3)}%;width:${d.w.toFixed(3)}%;--i:${si}" ${ppV().tip(ppStepCard(s, helpers, serves, w, ask.isLive))}><i class="line"></i><i class="knot"></i><b class="num">${si + 1}</b>${isEqual && d.isTimed ? `<em class="t">${ppEsc(ppV().dur(d.ms, w))}</em>` : ''}</span>`
  }).join('')
  const twigs = branches.map(b => {
    const cls = `branch${b.isTimed ? '' : ' is-stub'}${b.isCut ? ' is-cut' : ''}${b.x > 55 ? ' is-right' : ''}${b.helper.isFinished ? '' : ' is-running'}`
    return `<span class="${cls}" data-lit="${ppEsc(`${keyOf(b.step)}/h:${b.helper.id}`)}" style="left:${b.x.toFixed(3)}%;width:${b.w.toFixed(3)}%;--lane:${b.lane};--i:${b.step}" ${ppV().tip(ppHelperCard(b.helper, w))}><i class="drop"></i><i class="bar"></i><span class="blabel">${ppEsc(ppBranchLabel(b.helper, w))}</span></span>`
  }).join('')
  const hasStub = drawn.some(d => !d.isTimed), hasHere = steps.some((_, si) => (ctx.serves.get(`${ask.id}|${li}|${si}`) ?? []).includes(item.key))
  return `<div class="plan-draw" aria-hidden="true" style="--lanes:${branches.length}"><div class="track">${segs}${twigs}</div></div><p class="draw-key">${isEqual ? w.drawEqual : hasStub ? w.drawKey : w.drawKeyTimed}${isAlone && branches.length ? ` ${w.drawAlone}` : ''}${hasHere ? ` ${w.drawHere}` : ''}</p>`
}

globalThis.ProjectPlan = { layout: ppLayout, stepMs: ppStepMs, draw: ppDraw, stepCard: ppStepCard, helperCard: ppHelperCard, branchLabel: ppBranchLabel }

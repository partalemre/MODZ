// The project page's rules, with no page in reach: what is a request, what was left open, what adds up. A plain script
// (a page on disk may not load modules); it hands its functions over through the global object, as live.js does.
const PM_LIVE_MS = 180000
const PM_DONE = new Set(['seen', 'dropped'])
const PM_STATE_ORDER = ['open', 'doing', 'written', 'live', 'seen', 'dropped']
const PM_RAIL_MAX = 24

// A file older than a live mark lasts says nothing about now: its live marks come off (build.ts LIVE_MS, live.js).
function pmPageNow(page, nowMs) {
  if (!page || nowMs - page.at < PM_LIVE_MS) return page
  return { ...page, project: { ...page.project, isLive: false }, asks: page.asks.map(a => ({ ...a, isLive: false })) }
}

// A message and the ones that continue it (`follows`) are one thread, keyed by the first; oldest first.
function pmThreads(asks) {
  const byId = new Map(asks.map(a => [a.id, a]))
  const rootOf = ask => {
    const seen = new Set()
    let at = ask
    while (at.follows && byId.has(at.follows) && !seen.has(at.id)) { seen.add(at.id); at = byId.get(at.follows) }
    return at.id
  }
  const threads = new Map()
  for (const ask of [...asks].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    const root = rootOf(ask)
    if (!threads.has(root)) threads.set(root, [])
    threads.get(root).push(ask)
  }
  return { byId, threads, rootOf }
}

const pmLatestList = asks => [...asks].reverse().find(a => a.lists.length)?.lists.at(-1) ?? null
const pmUnfinished = list => (list ? list.steps.filter(s => s.status !== 'completed').length : 0)
const pmTime = text => Date.parse(text) || 0

// Requests in the order they were first asked: stated rows with the threads of the asks they compile, then every
// thread no row names, in his own words. A row may name an ask no longer on this disk; it is counted, not dropped.
function pmRequests(page) {
  const { byId, threads, rootOf } = pmThreads(page.asks)
  const taken = new Set()
  const stated = page.ledger.requests.map(row => {
    const roots = [...new Set(row.asks.filter(id => byId.has(id)).map(id => rootOf(byId.get(id))))]
    roots.forEach(r => taken.add(r))
    const asks = roots.flatMap(r => threads.get(r)).sort((a, b) => pmTime(a.at) - pmTime(b.at))
    const missing = row.asks.filter(id => !byId.has(id)).length
    return { key: row.id, kind: 'stated', row, asks, missing, at: asks[0]?.at || row.at }
  })
  const measured = [...threads].filter(([root]) => !taken.has(root)).map(([root, asks]) => ({ key: `a:${root}`, kind: 'measured', row: null, asks, missing: 0, at: asks[0].at }))
  return [...stated, ...measured].map(item => ({ ...item, isLive: item.asks.some(a => a.isLive), list: pmLatestList(item.asks), totals: pmTotals(item.asks) }))
}

// His question, "was anything left open?", answered in three groups. A thread that is still under way is not left
// open: it shows as under way in the list. A follow-up belongs to the thread it continues and is not counted twice.
function pmLeftOpen(items) {
  const byState = row => PM_STATE_ORDER.indexOf(row.state)
  const stated = items.filter(i => i.kind === 'stated' && !PM_DONE.has(i.row.state)).sort((a, b) => byState(a.row) - byState(b.row) || pmTime(a.at) - pmTime(b.at))
  const quiet = items.filter(i => i.kind === 'measured' && !i.isLive)
  const going = items.filter(i => i.kind === 'measured' && i.isLive && pmUnfinished(i.list) > 0)
  return { stated, halfDone: quiet.filter(i => pmUnfinished(i.list) > 0), noPlan: quiet.filter(i => !i.list), going, hasRows: items.some(i => i.row) }
}

// "This step serves R2": the steps a row names, by ask, list and step index. A list of -1 means that ask's last list.
function pmServes(ledger, asks = []) {
  const byId = new Map(asks.map(a => [a.id, a])), map = new Map()
  for (const row of ledger.requests) for (const s of row.steps) {
    const list = s.list < 0 ? (byId.get(s.ask)?.lists.length ?? 0) + s.list : s.list
    const key = `${s.ask}|${list}|${s.step}`
    map.set(key, [...(map.get(key) ?? []), row.id])
  }
  return map
}
const pmStepAt = (ask, list, step) => ask?.lists.at(list)?.steps[step] ?? null

// Measured spend of a request. Money only adds what has a price; `unpriced` says how many parts had none.
function pmTotals(asks) {
  const parts = asks.flatMap(a => [{ usd: a.usd, tokens: a.tokens }, ...a.helpers.map(h => ({ usd: h.usd, tokens: h.tokens }))])
  const priced = parts.filter(p => p.usd !== null)
  return {
    ms: asks.reduce((sum, a) => sum + a.ms, 0),
    tokens: parts.reduce((sum, p) => sum + p.tokens, 0),
    usd: priced.length ? priced.reduce((sum, p) => sum + p.usd, 0) : null,
    unpriced: parts.length - priced.length,
    helpers: asks.reduce((sum, a) => sum + a.helpers.length, 0),
  }
}

// The steps a request's plan shows in its row: the newest list of each message, at most PM_RAIL_MAX.
function pmRail(item) {
  const steps = item.asks.flatMap(a => (a.lists.at(-1)?.steps ?? []).map(s => ({ ...s, isLive: a.isLive })))
  return { steps: steps.slice(0, PM_RAIL_MAX), more: Math.max(0, steps.length - PM_RAIL_MAX), done: steps.filter(s => s.status === 'completed').length, total: steps.length }
}

const pmStateOf = item => item.row?.state ?? 'none'
const pmText = item => item.row?.text || item.asks[0]?.text || ''

function pmFilter(items, f) {
  const q = (f.query || '').trim().toLocaleLowerCase()
  return items.filter(i => (f.kind === 'all' || i.kind === f.kind) && (f.state === 'all' || pmStateOf(i) === f.state)
    && (!q || [pmText(i), i.key, ...i.asks.map(a => a.text), i.row?.note ?? ''].some(t => t.toLocaleLowerCase().includes(q))))
}
const PM_SORTS = {
  new: (a, b) => pmTime(b.at) - pmTime(a.at),
  old: (a, b) => pmTime(a.at) - pmTime(b.at),
  cost: (a, b) => b.totals.tokens - a.totals.tokens,
  state: (a, b) => (PM_STATE_ORDER.indexOf(pmStateOf(a)) + 1 || 99) - (PM_STATE_ORDER.indexOf(pmStateOf(b)) + 1 || 99) || pmTime(b.at) - pmTime(a.at),
}
const pmSort = (items, by) => [...items].sort(PM_SORTS[by] ?? PM_SORTS.new)

// Who did the work: every helper of the project by its job (the name MODZ gives it); `models` counts runs per model.
function pmCrew(asks) {
  const groups = new Map()
  for (const h of asks.flatMap(a => a.helpers)) {
    const trade = globalThis.ProjectTrade.tradeOf(h), key = trade
    const g = groups.get(key) ?? { trade, models: {}, runs: 0, ms: 0, tokens: 0, usd: null, unpriced: 0, types: [], tasks: [] }
    g.runs += 1; g.ms += h.ms; g.tokens += h.tokens
    g.models[h.model] = (g.models[h.model] ?? 0) + 1
    if (h.usd === null) g.unpriced += 1
    else g.usd = (g.usd ?? 0) + h.usd
    if (!g.types.includes(h.type)) g.types.push(h.type)
    if (h.description) g.tasks.push(h.description)
    groups.set(key, g)
  }
  return [...groups.values()].sort((a, b) => b.tokens - a.tokens)
}

// A stone in the band is as wide as its request spent, against the project's largest; nothing measured, the least.
// Past PM_STONE_MANY requests the widest stone narrows, so hundreds of them still fit a few rows.
const PM_STONE_MIN = 10
const PM_STONE_MAX = 120
const PM_STONE_MANY = 100
const PM_STONE_MANY_MAX = 40
const PM_STONE_MANY_MIN = 6
function pmStone(tokens, top, count = 0) {
  const [min, max] = count > PM_STONE_MANY ? [PM_STONE_MANY_MIN, PM_STONE_MANY_MAX] : [PM_STONE_MIN, PM_STONE_MAX]
  return tokens > 0 && top > 0 ? min + (max - min) * (tokens / top) : min
}

// The counts that answer "was anything left open?" in one sentence.
function pmAnswer(items) {
  const lo = pmLeftOpen(items)
  return { total: items.length, statedOpen: lo.stated.length, halfDone: lo.halfDone.length, unsaid: items.filter(i => !i.row).length, hasRows: lo.hasRows }
}

globalThis.ProjectModel = {
  LIVE_MS: PM_LIVE_MS, STATES: PM_STATE_ORDER, pageNow: pmPageNow, threads: pmThreads, requests: pmRequests, leftOpen: pmLeftOpen,
  serves: pmServes, stepAt: pmStepAt, totals: pmTotals, rail: pmRail, stateOf: pmStateOf, textOf: pmText,
  filter: pmFilter, sort: pmSort, crew: pmCrew, stone: pmStone, answer: pmAnswer, STONE_MIN: PM_STONE_MIN, STONE_MAX: PM_STONE_MAX, unfinished: pmUnfinished,
}

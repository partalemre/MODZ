// The project page's rules, with no page in reach: what is a request, which group it stands in, what adds up. A plain
// script (a page on disk may not load modules); it hands its functions over through the global object, as live.js does.
const PM_LIVE_MS = 180000
const PM_STATES = ['open', 'doing', 'written', 'live', 'seen', 'dropped']
// What the owner reads: five groups. `live` and `seen` are both done; `seen` adds that he confirmed it.
const PM_GROUPS = ['doing', 'written', 'open', 'done', 'dropped']
const PM_GROUP_OF = { open: 'open', doing: 'doing', written: 'written', live: 'done', seen: 'done', dropped: 'dropped' }
const PM_TODO = ['doing', 'written', 'open']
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

// Measured spend of a request. Money only adds what has a price; `unpriced` says how many parts had none.
function pmTotals(asks) {
  const parts = asks.flatMap(a => [{ usd: a.usd, tokens: a.tokens }, ...a.helpers.map(h => ({ usd: h.usd, tokens: h.tokens }))])
  const priced = parts.filter(p => p.usd !== null && p.usd !== undefined)
  return {
    ms: asks.reduce((sum, a) => sum + a.ms, 0),
    tokens: parts.reduce((sum, p) => sum + (p.tokens || 0), 0),
    usd: priced.length ? priced.reduce((sum, p) => sum + p.usd, 0) : null,
    unpriced: parts.length - priced.length,
    helpers: asks.reduce((sum, a) => sum + a.helpers.length, 0),
  }
}

// The requests of a page. A stated row carries the whole threads of the messages it names, oldest first; one long
// thread often holds several requests, so `shared` counts the other rows measured from the same messages (their time
// and spend cannot be told apart). A row may name a message no longer on this disk; it is counted, not dropped.
// Threads no row touches are `unlisted`, in his own words; one a compile judged to hold no request is `chatter` and
// only counted.
function pmRequests(page) {
  const { byId, threads, rootOf } = pmThreads(page.asks)
  const skipped = new Set(page.ledger.skipped ?? [])
  const users = new Map()
  const stated = page.ledger.requests.map(row => {
    const roots = [...new Set(row.asks.filter(id => byId.has(id)).map(id => rootOf(byId.get(id))))]
    roots.forEach(r => users.set(r, (users.get(r) ?? 0) + 1))
    const asks = roots.flatMap(r => threads.get(r)).sort((a, b) => pmTime(a.at) - pmTime(b.at))
    return { key: row.id, kind: 'stated', row, roots, asks, missing: row.asks.filter(id => !byId.has(id)).length, at: asks[0]?.at || row.at }
  })
  const loose = [...threads].filter(([root]) => !users.has(root)).map(([root, asks]) => ({ key: `a:${root}`, kind: 'measured', row: null, roots: [root], asks, missing: 0, at: asks[0].at }))
  const isChatter = item => item.asks.every(a => skipped.has(a.id))
  const finish = item => ({
    ...item, isLive: item.asks.some(a => a.isLive), list: pmLatestList(item.asks), totals: pmTotals(item.asks), group: item.row ? PM_GROUP_OF[item.row.state] : 'none',
    shared: item.row ? Math.max(0, ...item.roots.map(r => users.get(r) ?? 1)) - 1 : 0,
  })
  return {
    stated: stated.map(finish),
    unlisted: loose.filter(item => !isChatter(item)).map(finish),
    chatter: loose.filter(isChatter).length,
  }
}

// The counts every answer on the page is made of. Dropped requests are out of the share: they are not work left.
function pmCounts(stated) {
  const by = Object.fromEntries(PM_GROUPS.map(g => [g, stated.filter(i => i.group === g).length]))
  const counted = stated.length - by.dropped
  return { ...by, total: stated.length, counted, seen: stated.filter(i => i.row.state === 'seen').length, share: counted ? by.done / counted : 0 }
}

const pmChanged = item => pmTime(item.row?.changedAt) || pmTime(item.at)
const pmByAsked = (a, b) => pmTime(a.at) - pmTime(b.at)

// "What is next": under way first, then built but not released, then missing; oldest first within each.
function pmNext(stated) {
  return PM_TODO.flatMap(group => stated.filter(i => i.group === group).sort(pmByAsked))
}
const pmRecent = stated => stated.filter(i => i.group === 'done').sort((a, b) => pmChanged(b) - pmChanged(a))

// What is being worked on this minute: each live message with the step under way and the helpers still running.
function pmNow(page, stated) {
  return page.asks.filter(a => a.isLive).map(ask => {
    const list = ask.lists.at(-1) ?? null
    return {
      ask, item: stated.find(i => i.asks.some(a => a.id === ask.id)) ?? null,
      step: list?.steps.find(s => s.status === 'in_progress') ?? null,
      done: list ? list.steps.length - pmUnfinished(list) : 0, total: list?.steps.length ?? 0,
      running: ask.helpers.filter(h => !h.isFinished),
    }
  })
}

const pmText = item => item.row?.text || item.asks[0]?.text || ''
const pmTopic = item => (item.row?.topic || '').trim()

function pmFilter(items, f) {
  const q = (f.query || '').trim().toLocaleLowerCase()
  return items.filter(i => (f.group === 'all' || i.group === f.group)
    && (!q || [pmText(i), i.key, pmTopic(i), i.row?.note ?? '', ...i.asks.map(a => a.text)].some(t => t.toLocaleLowerCase().includes(q))))
}

// The list in sections. By state: his questions in order (what is under way, what is missing, what is done). By
// topic: the parts of the product, the ones with work left first. By time: one run, as he asked.
// `all`: every request, so a topic's share is of the whole topic, not of what a filter left of it.
function pmSections(items, view, all = items) {
  if (view === 'time') return [{ key: 'time', kind: 'time', items: [...items].sort(pmByAsked) }]
  if (view === 'topic') {
    const topics = new Map()
    for (const item of items) topics.set(pmTopic(item), [...(topics.get(pmTopic(item)) ?? []), item])
    const whole = topic => all.filter(i => pmTopic(i) === topic)
    return [...topics].map(([topic, list]) => ({
      key: `topic:${topic}`, kind: 'topic', topic, items: [...list].sort((a, b) => PM_GROUPS.indexOf(a.group) - PM_GROUPS.indexOf(b.group) || pmChanged(b) - pmChanged(a)),
      done: whole(topic).filter(i => i.group === 'done').length, counted: whole(topic).filter(i => i.group !== 'dropped').length, left: whole(topic).filter(i => PM_TODO.includes(i.group)).length,
    })).sort((a, b) => (a.topic === '') - (b.topic === '') || b.left - a.left || b.items.length - a.items.length)
  }
  return PM_GROUPS.map(group => ({
    key: `group:${group}`, kind: 'group', group,
    items: items.filter(i => i.group === group).sort(group === 'done' || group === 'dropped' ? (a, b) => pmChanged(b) - pmChanged(a) : pmByAsked),
  })).filter(section => section.items.length)
}

// The steps a request's plan shows in its row: the newest list of each message, at most PM_RAIL_MAX.
function pmRail(item) {
  const steps = item.asks.flatMap(a => (a.lists.at(-1)?.steps ?? []).map(s => ({ ...s, isLive: a.isLive })))
  return { steps: steps.slice(0, PM_RAIL_MAX), more: Math.max(0, steps.length - PM_RAIL_MAX), done: steps.filter(s => s.status === 'completed').length, total: steps.length }
}

const pmViaOf = helper => helper.via || 'claude'

// Who did the work: Claude's helpers by their job (the name MODZ gives its crabs), then Sol and Neon as themselves.
// `models` counts runs per model.
function pmCrew(asks) {
  const groups = new Map()
  for (const h of asks.flatMap(a => a.helpers)) {
    const via = pmViaOf(h), trade = via === 'claude' ? globalThis.ProjectTrade.tradeOf(h) : via
    const g = groups.get(trade) ?? { trade, via, models: {}, runs: 0, ms: 0, tokens: 0, steps: 0, usd: null, unpriced: 0, tasks: [] }
    g.runs += 1; g.ms += h.ms || 0; g.tokens += h.tokens || 0; g.steps += h.steps || 0
    if (h.model) g.models[h.model] = (g.models[h.model] ?? 0) + 1
    if (h.usd === null || h.usd === undefined) g.unpriced += 1
    else g.usd = (g.usd ?? 0) + h.usd
    if (h.description) g.tasks.push(h.description)
    groups.set(trade, g)
  }
  const all = [...groups.values()]
  return { claude: all.filter(g => g.via === 'claude').sort((a, b) => b.ms - a.ms || b.tokens - a.tokens), other: all.filter(g => g.via !== 'claude').sort((a, b) => b.runs - a.runs) }
}

globalThis.ProjectModel = {
  LIVE_MS: PM_LIVE_MS, STATES: PM_STATES, GROUPS: PM_GROUPS, GROUP_OF: PM_GROUP_OF, TODO: PM_TODO,
  pageNow: pmPageNow, threads: pmThreads, requests: pmRequests, counts: pmCounts, next: pmNext, recent: pmRecent, now: pmNow,
  totals: pmTotals, rail: pmRail, textOf: pmText, topicOf: pmTopic, filter: pmFilter, sections: pmSections, crew: pmCrew, viaOf: pmViaOf,
  unfinished: pmUnfinished, changed: pmChanged,
}

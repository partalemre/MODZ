import { expect, mock, test } from 'claude-code/testing'

import type { Project, Snapshot } from '../types'
import { onFs } from '../../../tools/testing/on-fs'

const TURKISH = /[çğıöşüİ]/
const COUNTS = { open: 14, doing: 4, written: 4, live: 150, seen: 47, dropped: 3, next: [{ id: 'R9', text: 'Export button', state: 'doing' as const }], done: [], changedAt: '' }

const project = (over: Partial<Project>): Project => ({
  root: '/w/app', name: 'app', isGit: true, isLive: false, lastAt: '2026-11-04T10:00:00.000Z', sessions: 3,
  chats: [{ id: '0b8e13f9-283a-45cc-bd75-c920612e4ed8', title: 'Docs chat', first: '', last: '2026-11-04T10:00:00.000Z', isLive: false, tokens: 9, recap: 'Half the docs.', earlier: [[{ subject: 'Old step', status: 'completed' }]], tasks: [{ subject: 'Draft docs', status: 'completed' }, { subject: 'Proofread docs', status: 'in_progress' }] }],
  tokens: { input: 10, cacheWrite: 1_200_000, cacheRead: 9_000_000, output: 40_000 },
  byModel: { opus: { input: 10, cacheWrite: 1_200_000, cacheRead: 9_000_000, output: 40_000 } },
  week: 500_000,
  git: { branch: 'main', head: 'abc', subject: 'feat: ship it', commitAt: 0, dirty: 2, commits: 9 },
  plans: [{ path: 'docs/plans/a.md', mtimeMs: 0, title: 'Ship plan', done: 1, total: 2, steps: [{ title: 'First step', isDone: true }, { title: 'Second step', isDone: false }] }],
  percent: { kind: 'estimate', value: 72, at: 0, isStale: true, basis: 'commits and notes' },
  estimate: { percent: 72, done: 'Core done', next: 'Write the docs', basis: 'commits and notes', at: 0, head: 'old' },
  leftOff: { title: 'Ship', prompt: 'finish the docs', reply: 'working on it', recap: 'Docs are half done.', tasks: [{ subject: 'Write docs', status: 'in_progress' }], at: '' },
  kinds: [{ type: 'Explore', runs: 2, tokens: 3000, tools: 5, ms: 90_000 }],
  runs: [{ type: 'Explore', description: 'Look around', tokens: 1500, tools: 2, first: '2026-11-04T09:00:00.000Z', last: '2026-11-04T09:01:00.000Z', isLive: false }],
  requests: COUNTS,
  log: [{ at: Date.parse('2026-11-03T10:00:00.000Z'), subject: 'Add the export button', pr: 12 }],
  ...over,
})

const NO_NUMBER = { kind: 'none', value: null, at: 0, isStale: false, basis: '' } as const
const manyPlans = Array.from({ length: 7 }, (_, index) => ({ path: `p${index}.md`, mtimeMs: 0, title: `Plan number ${index + 1}`, done: 0, total: 3, steps: [] }))
const long = project({ root: '/w/long', name: 'long', requests: undefined, plans: manyPlans, percent: NO_NUMBER, estimate: null, leftOff: { title: '', prompt: 'ok', reply: '', recap: `${'word '.repeat(120)}the very last words`, tasks: [{ subject: 'Open task', status: 'pending' }], at: '' } })

const SNAPSHOT: Snapshot = {
  at: 1,
  projects: [project({}), project({ root: '/w/bare', name: 'bare', plans: [], percent: NO_NUMBER, estimate: null, leftOff: null, kinds: [], runs: [], requests: undefined, log: undefined }), long],
  other: { folders: 4, tokens: 2_000_000 },
  hidden: 0,
}

const paneOf = (surface: 'desktop' | 'terminal') => ({
  plugin: 'projects', component: 'Pane', requestId: 'projects', surface, viewport: { columns: 160, rows: 40 },
  props: { title: 'Projects', isFocused: false, bodyColumns: 56, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
}) as const

// Stands for the MODZ hub: it says it runs.
const hub = {
  name: 'modz',
  register(on: any) {
    on('command.run', { command: 'hub-on' }, async ($: any) => {
      await $.state.set({ plugin: 'modz', key: 'isOn' }, true)

      return {}
    })
  },
}

const ran: string[] = []

async function setup($: any, on: any, disk: Snapshot = SNAPSHOT, env: Record<string, string> = {}) {
  mock.clock(on)
  mock.env(on, env)
  for (const name of ['command.register', 'ui.log', 'ui.status']) on(name, () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/w' }))
  on('ui.render', () => ({ type: 'engine', ref: 1 }))
  on('classic.SessionStart', () => ({}))
  on('process.run', (_: any, e: any) => { ran.push((e.argv ?? []).join(' ')); return { value: { exitCode: 0, stdout: 'Darwin', stderr: '' } } })
  // The last snapshot on disk: what a session draws before its first read.
  onFs(on, 'fs.read', (_: any, e: any) => ({ value: String(e.path).endsWith('snapshot.json') ? JSON.stringify(disk) : '' }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })
  await $.classic.SessionStart({ transcript_path: '/c/projects/x/s.jsonl' })
}

for (const surface of ['terminal', 'desktop'] as const) {
  test(`${surface}: the list says how much of what was asked is done and what is next, never the guessed percent`, async ($: any, on: any) => {
    await setup($, on)
    const pane = await $.ui.mount(paneOf(surface))
    const drawn = JSON.stringify(await pane.drawn())
    expect(drawn).not.toMatch(TURKISH)
    expect(drawn).toContain(surface === 'desktop' ? '>197/219<' : '197 of 219 requests done')
    expect(drawn).toContain('Next: Export button')
    expect(drawn).toContain('Open the full page')
    for (const gone of ['72%', 'Estimate the missing percents', 'model call']) expect(drawn).not.toContain(gone)
  })

  test(`${surface}: one project answers first, then its page, what is next, its changes and chats; the rest waits in Details`, async ($: any, on: any) => {
    await setup($, on)
    const pane = await $.ui.mount(paneOf(surface))
    await pane.press({ key: 'row:/w/app:b' })
    // No press relies on a blank label: a blank one is a 28 px box at the row's edge in the app (kit/press.tsx).
    for (const b of await pane.findAll({ type: 'Button' })) expect(String(b.props.label)).not.toMatch(/^[\sㅤ⠀]*$/)
    const drawn = JSON.stringify(await pane.drawn())
    expect(drawn).not.toMatch(TURKISH)
    const order = ['197 of 219 requests are done.', '4 under way · 4 built, not released · 14 missing · 3 dropped', 'Open the project page', 'Export button', 'Add the export button', 'Docs chat', 'Details']
    const at = order.map(part => drawn.indexOf(part))
    expect(at.every(index => index >= 0)).toBe(true)
    expect([...at].sort((x, y) => x - y)).toEqual(at)
    for (const folded of ['72%', 'Docs are half done.', 'Ship plan', 'Reused (cache)', 'Proofread docs', 'Hide from the list']) expect(drawn).not.toContain(folded)
    await pane.press({ key: 'chat:0b8e13f9-283a-45cc-bd75-c920612e4ed8:b' })
    await pane.drawn()
    expect(ran).toContain('open claude://resume?session=0b8e13f9-283a-45cc-bd75-c920612e4ed8')
    await pane.press({ key: 'fold:details' })
    const details = JSON.stringify(await pane.drawn())
    for (const part of ['Docs are half done.', 'on main, 2 not saved yet', 'Ship plan', '1/2', '1.2M', 'Explore', 'Look around', 'Reused (cache)', 'Hide from the list']) expect(details).toContain(part)
    // Its requests are counted: no guessed percent stands beside the measured one, and none is asked for.
    for (const guess of ['72%', "Claude's estimate", 'Estimate again']) expect(details).not.toContain(guess)
    await pane.press({ key: 'fold:details' })
    expect(JSON.stringify(await pane.drawn())).not.toContain('Look around')
  })

  test(`${surface}: a project with no request list says so and offers the compile in one plain sentence`, async ($: any, on: any) => {
    await setup($, on)
    const pane = await $.ui.mount(paneOf(surface))
    await pane.press({ key: 'row:/w/bare:b' })
    const drawn = JSON.stringify(await pane.drawn())
    for (const part of ['No request list has been made for this project yet.', 'Compile past requests', 'haiku']) expect(drawn).toContain(part)
    expect(drawn).not.toContain('Latest changes')
  })

  test(`${surface}: one project has one way back, not two`, { plugins: [hub] }, async ($: any, on: any) => {
    await setup($, on)
    await $.command.run({ command: 'hub-on', args: '' })
    const pane = await $.ui.mount(paneOf(surface))
    expect(JSON.stringify(await pane.drawn())).toContain('‹ modz')
    await pane.press({ key: 'row:/w/app:b' })
    const drawn = JSON.stringify(await pane.drawn())
    expect(drawn).toContain('‹ Projects')
    expect(drawn).not.toContain('‹ modz')
  })

  test(`${surface}: a long stop note folds, opens whole, and folds again; the next project starts folded`, async ($: any, on: any) => {
    await setup($, on)
    const pane = await $.ui.mount(paneOf(surface))
    await pane.press({ key: 'row:/w/long:b' })
    await pane.press({ key: 'fold:details' })
    const end = 'the very last words'
    expect(JSON.stringify(await pane.drawn())).not.toContain(end)
    await pane.press({ key: 'fold:story' })
    expect(JSON.stringify(await pane.drawn())).toContain(end)
    await pane.press({ key: 'fold:story' })
    expect(JSON.stringify(await pane.drawn())).not.toContain(end)
    await pane.press({ key: 'fold:story' })
    await pane.press({ key: 'back' })
    await pane.press({ key: 'row:/w/long:b' })
    expect(JSON.stringify(await pane.drawn())).not.toContain(end)
  })

  test(`${surface}: only the first plans show until asked`, async ($: any, on: any) => {
    await setup($, on)
    const pane = await $.ui.mount(paneOf(surface))
    await pane.press({ key: 'row:/w/long:b' })
    await pane.press({ key: 'fold:details' })
    expect(JSON.stringify(await pane.drawn())).not.toContain('Plan number 6')
    await pane.press({ key: 'fold:plans' })
    expect(JSON.stringify(await pane.drawn())).toContain('Plan number 6')
  })

  test(`${surface}: no estimate yet: the fold says the number honestly and offers Estimate`, async ($: any, on: any) => {
    await setup($, on)
    const pane = await $.ui.mount(paneOf(surface))
    await pane.press({ key: 'row:/w/long:b' })
    await pane.press({ key: 'fold:details' })
    const drawn = JSON.stringify(await pane.drawn())
    expect(drawn).toContain('No number yet')
    expect(drawn).toContain('No ticked plan to count')
    expect((await pane.find({ key: 'one' }) as any)?.props.label).toBe('Estimate')
  })
}

test('in Turkish the answer and the head take the right suffixes', async ($: any, on: any) => {
  await setup($, on, SNAPSHOT, { MODZ_LANG: 'tr' })
  const pane = await $.ui.mount(paneOf('desktop'))
  const list = JSON.stringify(await pane.drawn())
  expect(list).toContain('"children":["3 proje"]')
  expect(list).toContain('Tam sayfayı aç')
  expect(list).toContain('Sırada: Export button')
  await pane.press({ key: 'row:/w/app:b' })
  const drawn = JSON.stringify(await pane.drawn())
  for (const part of ["219 isteğin 197'si yapıldı.", '4 sürüyor · 4 yazıldı, yayında değil · 14 eksik · 3 vazgeçildi', 'Proje sayfasını aç', 'Sırada', 'Son değişiklikler', 'Son sohbetler', 'Ayrıntı']) expect(drawn).toContain(part)
})

test('the count sits on the head line as words: no drawing there with nothing to press', async ($: any, on: any) => {
  await setup($, on)
  const pane = await $.ui.mount(paneOf('desktop'))
  const drawn = JSON.stringify(await pane.drawn())
  expect(drawn).toContain('"children":["3 projects"]')
  expect(drawn).not.toContain('3 projects</text>')
})

test('a desktop row is a single button, so it never lights by halves', async ($: any, on: any) => {
  await setup($, on)
  const pane = await $.ui.mount(paneOf('desktop'))
  const keys: string[] = []
  const walk = (node: any) => {
    if (node?.type === 'Button' && String(node.props?.key).startsWith('row:')) keys.push(node.props.key)
    for (const child of node?.children ?? []) walk(child)
  }
  walk(await pane.drawn())
  expect(keys).toEqual(['row:/w/app:b', 'row:/w/bare:b', 'row:/w/long:b'])
})

test('Estimate shows the model\'s failure instead of passing in silence', async ($: any, on: any) => {
  onFs(on, 'fs.list', () => ({ value: [] }))
  onFs(on, 'fs.write', () => ({ value: undefined }))
  on('model.complete', () => ({ value: { isAnswered: false, reason: 'api-error', status: null, error: 'authentication_failed', usage: {} } }))
  await setup($, on)
  const pane = await $.ui.mount(paneOf('desktop'))
  await pane.press({ key: 'row:/w/bare:b' })
  await pane.press({ key: 'fold:details' })
  await pane.press({ key: 'one' })
  expect(JSON.stringify(await pane.drawn())).toContain('Could not estimate: bare (sign-in refused)')
  expect(JSON.stringify(await pane.drawn())).not.toContain('authentication_failed')
})

test('the language is known when the start hook writes the hub line, even if it runs first', async ($: any, on: any) => {
  mock.clock(on)
  mock.env(on, { MODZ_LANG: 'tr' })
  on('ui.render', () => ({ type: 'engine', ref: 1 }))
  on('classic.SessionStart', () => ({}))
  on('process.run', () => ({ value: { exitCode: 0, stdout: 'Darwin', stderr: '' } }))
  onFs(on, 'fs.read', (_: any, e: any) => ({ value: String(e.path).endsWith('snapshot.json') ? JSON.stringify(SNAPSHOT) : '' }))
  await $.classic.SessionStart({ transcript_path: '/c/projects/x/s.jsonl' })
  const pane = await $.ui.mount(paneOf('desktop'))
  expect(JSON.stringify(await pane.drawn())).toContain('3 proje')
})

test('USERPROFILE names the home folder where HOME is not set', async ($: any, on: any) => {
  mock.clock(on)
  mock.env(on, { USERPROFILE: 'C:\\Users\\me', OS: 'Windows_NT' })
  on('ui.render', () => ({ type: 'engine', ref: 1 }))
  on('classic.SessionStart', () => ({}))
  const windows: Snapshot = { ...SNAPSHOT, projects: [project({ root: 'C:\\Users\\me\\code\\app' })] }
  onFs(on, 'fs.read', (_: any, e: any) => ({ value: String(e.path).endsWith('snapshot.json') ? JSON.stringify(windows) : '' }))
  await $.classic.SessionStart({ transcript_path: 'C:\\Users\\me\\.claude\\projects\\x\\s.jsonl' })
  const pane = await $.ui.mount(paneOf('terminal'))
  await pane.press({ key: 'row:C:\\Users\\me\\code\\app:b' })
  expect(JSON.stringify(await pane.drawn())).toContain('~\\\\code\\\\app')
})

test('a person with no snapshot yet still gets a hub row: the pane is what does the first read', async ($: any, on: any) => {
  mock.clock(on)
  mock.env(on, {})
  for (const name of ['command.register', 'ui.log', 'ui.status']) on(name, () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/w' }))
  on('classic.SessionStart', () => ({}))
  on('process.run', () => ({ value: { exitCode: 0, stdout: 'Darwin', stderr: '' } }))
  onFs(on, 'fs.read', () => ({ value: '' }))
  const cards: unknown[] = []
  on('state.set', { plugin: 'projects', key: 'hub' }, (_: any, e: any, next: any) => (cards.push(e.value), next(e)))
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/w' })
  await $.classic.SessionStart({ transcript_path: '/c/projects/x/s.jsonl' })

  expect(cards).toEqual([expect.objectContaining({ pane: 'projects' })])
})

for (const surface of ['terminal', 'desktop'] as const) {
  test(`${surface}: a project with no request list still shows Claude's estimate in Details, with a way to ask again`, async ($: any, on: any) => {
    const guessed = project({ root: '/w/guess', name: 'guess', requests: undefined })
    await setup($, on, { ...SNAPSHOT, projects: [guessed] })
    const pane = await $.ui.mount(paneOf(surface))
    await pane.press({ key: 'row:/w/guess:b' })
    await pane.press({ key: 'fold:details' })
    const details = JSON.stringify(await pane.drawn())
    for (const part of ['~72%', "Claude's estimate", 'New saved versions since']) expect(details).toContain(part)
    expect(((await pane.find({ key: 'one-again' })) as any)?.props.label).toBe('Estimate again')
  })
}

// A desktop that wakes its engine on a press plays the press again only onto a button whose label did not change
// (kit/press.tsx): every count and age stands beside its button, never in its label. Two worlds, the same labels.
const morePlans = Array.from({ length: 9 }, (_, index) => ({ ...manyPlans[0]!, path: `q${index}.md` }))
const liveChat = { ...project({}).chats![0]!, isLive: true, tasks: [] }
const WORLDS = [
  { name: 'fewer', snapshot: { ...SNAPSHOT, hidden: 2 }, counts: ['2 hidden', ''] },
  { name: 'more', snapshot: { ...SNAPSHOT, hidden: 5, projects: [project({ chats: [liveChat] }), { ...long, plans: morePlans }] }, counts: ['5 hidden', 'being worked on now'] },
]

for (const world of WORLDS) {
  test(`desktop, ${world.name}: the buttons keep their labels whatever the counts and ages beside them`, async ($: any, on: any) => {
    await setup($, on, world.snapshot)
    const pane = await $.ui.mount(paneOf('desktop'))
    const labelOf = async (key: string) => ((await pane.find({ key })) as any)?.props.label
    const [hidden, chat] = world.counts as [string, string]
    expect(await labelOf('board')).toBe('Open the full page')
    expect(await labelOf('shown')).toBe('Show hidden')
    expect(JSON.stringify(await pane.drawn())).toContain(hidden)

    await pane.press({ key: 'row:/w/app:b' })
    expect(await labelOf('chat:0b8e13f9-283a-45cc-bd75-c920612e4ed8:b')).toBe('Docs chat')
    expect(await labelOf('fold:details')).toBe('Details')
    if (world.name === 'more') expect(JSON.stringify(await pane.drawn())).toContain(chat)
    await pane.press({ key: 'fold:details' })
    expect(await labelOf('one-again')).toBeUndefined()
    expect(await labelOf('fold:details')).toBe('Details')

    await pane.press({ key: 'back' })
    await pane.press({ key: 'row:/w/long:b' })
    await pane.press({ key: 'fold:details' })
    expect(await labelOf('fold:plans')).toBe('All plans')
    expect(await labelOf('one')).toBe('Estimate')
    expect(await labelOf('one-again')).toBeUndefined()
  })
}

test('a list longer than the pane shows says how many more the full page has', async ($: any, on: any) => {
  const many = Array.from({ length: 43 }, (_, index) => project({ root: `/w/p${index}`, name: `p${index}` }))
  await setup($, on, { ...SNAPSHOT, projects: many })
  const pane = await $.ui.mount(paneOf('desktop'))

  expect(JSON.stringify(await pane.drawn())).toContain('3 more projects on the full page')
})

type Row = { id: string; text: string; state: string; changedAt?: string }
const ledgerOf = (rows: readonly Row[]) => ({
  version: 1, project: '/w/app', nextId: rows.length + 1,
  requests: rows.map(row => ({ note: '', asks: [], steps: [], by: 'chat', at: 't0', changedAt: 't0', chat: 'c', history: [], ...row })),
})

// A chat in /w/app whose project has a request list on disk; every write is kept so a test can read it back.
async function withLedger($: any, on: any, ledger: ReturnType<typeof ledgerOf>, isStartHeard = true) {
  const written: Record<string, string> = {}
  const clock = mock.clock(on)
  mock.env(on, {})
  for (const name of ['command.register', 'ui.log', 'ui.status', 'tool.register']) on(name, () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/w/app' }))
  on('ui.render', () => ({ type: 'engine', ref: 1 }))
  on('classic.SessionStart', () => ({}))
  on('process.run', () => ({ value: { exitCode: 0, stdout: 'Darwin', stderr: '' } }))
  onFs(on, 'fs.write', (_: any, e: any) => {
    written[String(e.path)] = String(e.text)

    return { value: undefined }
  })
  // The ledger is written beside itself and moved into place.
  onFs(on, 'fs.rename', (_: any, e: any) => {
    written[String(e.to)] = written[String(e.from)] ?? ''
    delete written[String(e.from)]

    return { value: undefined }
  })
  onFs(on, 'fs.exists', (_: any, e: any) => ({ value: String(e.path).endsWith('.json') && String(e.path).includes('/ledger/') }))
  on('session.id', () => ({ value: 'chat9' }))
  on('session.messages', () => ({ value: [{ role: 'user', text: 'add the export button', toolUses: [], uuid: '33333333-cccc' }] }))
  on('classic.UserPromptSubmit', () => ({}))
  onFs(on, 'fs.read', (_: any, e: any) => {
    const path = String(e.path)
    if (written[path] !== undefined) return { value: written[path] }

    return { value: path.endsWith('snapshot.json') ? JSON.stringify(SNAPSHOT) : path.includes('/ledger/') ? JSON.stringify(ledger) : '' }
  })
  // A chat already running when the mod loaded says where it is only when asked.
  on('session.cwd', () => ({ value: '/w/app' }))
  on('session.info', () => ({ value: { transcriptPath: '/c/projects/x/s.jsonl' } }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w/app' })
  const started = isStartHeard ? await $.classic.SessionStart({ transcript_path: '/c/projects/x/s.jsonl', cwd: '/w/app' }) : {}

  return { written, clock, started }
}

const savedLedger = (written: Record<string, string>) => JSON.parse(Object.entries(written).find(([path]) => path.includes('/ledger/') && path.endsWith('.json'))?.[1] ?? '{}')

test("a project's requests show by state, and the owner's two answers write his word to the ledger", async ($: any, on: any) => {
  const ledger = ledgerOf([
    { id: 'R1', text: 'Show the requests', state: 'written', changedAt: 't1' },
    { id: 'R2', text: 'Old wish', state: 'seen' },
    { id: 'R3', text: 'Export to PDF', state: 'live', changedAt: 't2' },
  ])
  // The ledger's lock waits on the clock for a rival's claim to land: each change moves it on.
  const LOCK_SETTLE = 1000
  const { written, clock, started } = await withLedger($, on, ledger)
  expect(JSON.stringify(started)).toContain('R1 · written · Show the requests')
  const pane = await $.ui.mount(paneOf('desktop'))
  await pane.press({ key: 'row:/w/app:b' })
  const drawn = JSON.stringify(await pane.drawn())
  for (const part of ['2 of 3 requests are done.', '1 built, not released', 'Waiting for your look', 'Export to PDF', 'Saw it', 'Next', 'Show the requests', 'Drop', 'Open the project page']) expect(drawn).toContain(part)
  expect(drawn).not.toContain('Old wish')
  await pane.press({ key: 'req:R3:seen' })
  await clock.advance(LOCK_SETTLE)
  await pane.drawn()
  expect(savedLedger(written).requests[2]).toMatchObject({ id: 'R3', state: 'seen', by: 'owner' })
  const after = JSON.stringify(await pane.drawn())
  expect(after).not.toContain('Saw it')
  expect(after).not.toContain('Waiting for your look')
  await pane.press({ key: 'fold:details' })
  expect(JSON.stringify(await pane.drawn())).toContain('Compile past requests')
  // The owner's answer reaches the chat at its next prompt, once.
  expect(JSON.stringify(await $.classic.UserPromptSubmit({ prompt: 'go on', cwd: '/w/app' }))).toContain('changed since this chat last looked')
  expect(JSON.stringify(await $.classic.UserPromptSubmit({ prompt: 'go on', cwd: '/w/app' }))).not.toContain('changed since')
  await pane.press({ key: 'req:R1:drop' })
  await clock.advance(LOCK_SETTLE)
  await pane.drawn()
  expect(savedLedger(written).requests[0]).toMatchObject({ id: 'R1', state: 'dropped', by: 'owner' })
  await $.classic.UserPromptSubmit({ prompt: 'go on', cwd: '/w/app' })
  const call = $.tool.call({ tool: 'mcp__projects__requests', tool_use_id: 'r1', action: 'record', requests: [{ text: 'Export button', state: 'doing' }] })
  await clock.advance(LOCK_SETTLE)
  const out = await call
  expect(JSON.stringify(out)).toContain('recorded R4')
  expect(Object.keys(written).filter(path => path.includes('/ledger/') && path.endsWith('.json'))).toHaveLength(1)
  expect(savedLedger(written).requests.at(-1)).toMatchObject({ id: 'R4', by: 'chat', chat: 'chat9', asks: [] })
  expect(JSON.stringify(await $.classic.UserPromptSubmit({ prompt: 'go on', cwd: '/w/app' }))).not.toContain('changed since')
})

test('at most five requests wait for his look in the pane; the rest are counted toward the project page', async ($: any, on: any) => {
  const rows = Array.from({ length: 7 }, (_, index) => ({ id: `R${index + 1}`, text: `Done thing ${index + 1}`, state: 'live', changedAt: `t${index}` }))
  const LOCK_SETTLE = 1000
  const { clock } = await withLedger($, on, ledgerOf([...rows, ...Array.from({ length: 8 }, (_, index) => ({ id: `R${index + 8}`, text: `Missing thing ${index + 1}`, state: 'open' }))]))
  const pane = await $.ui.mount(paneOf('desktop'))
  await pane.press({ key: 'row:/w/app:b' })
  const seen = (await pane.findAll({ type: 'Button' })).filter((b: any) => String(b.props.key).endsWith(':seen'))
  expect(seen.map((b: any) => b.props.key)).toEqual(['req:R7:seen', 'req:R6:seen', 'req:R5:seen', 'req:R4:seen', 'req:R3:seen'])
  expect(seen.every((b: any) => b.props.label === 'Saw it')).toBe(true)
  const drawn = JSON.stringify(await pane.drawn())
  expect(drawn).toContain('2 more wait behind these; each Saw it brings the next one up')
  expect(drawn).not.toContain('Done thing 1"')
  expect(drawn).toContain('Missing thing 6')
  expect(drawn).not.toContain('Missing thing 7')
  expect(drawn).toContain('2 more"')
  // A press answers the first one: the next waiting request comes up in its place and one fewer waits behind.
  await pane.press({ key: 'req:R7:seen' })
  await clock.advance(LOCK_SETTLE)
  await pane.drawn()
  const after = (await pane.findAll({ type: 'Button' })).filter((b: any) => String(b.props.key).endsWith(':seen'))
  expect(after.map((b: any) => b.props.key)).toEqual(['req:R6:seen', 'req:R5:seen', 'req:R4:seen', 'req:R3:seen', 'req:R2:seen'])
  expect(JSON.stringify(await pane.drawn())).toContain('1 more wait behind these')
})

// The real case is the second: the mod was built again under a running chat, which never tells the new load its start.
for (const isStartHeard of [true, false]) test(`a project left open by an earlier load of the mod shows its requests with no press (chat's start ${isStartHeard ? 'heard' : 'never heard'})`, async ($: any, on: any) => {
  const LOCK_SETTLE = 1000
  // The app hands the kept choice back, and no state.set is heard for it. Another project than the chat's own, whose
  // list the chat's start reads anyway.
  on('state.get', { plugin: 'projects', key: 'selected' }, () => ({ value: { value: '/w/bare', version: 1 } }))
  const { clock } = await withLedger($, on, ledgerOf([{ id: 'R1', text: 'Export to PDF', state: 'live', changedAt: 't1' }, { id: 'R2', text: 'Dark mode', state: 'open' }]), isStartHeard)
  const pane = await $.ui.mount(paneOf('desktop'))
  await clock.advance(LOCK_SETTLE)
  const drawn = JSON.stringify(await pane.drawn())
  expect(drawn).toContain('Export to PDF')
  expect(drawn).toContain('Saw it')
  expect(drawn).not.toContain('No request list has been made')
})

test('a pane drawn by a load of the mod that never heard the chat start still knows its folders: the full page opens', async ($: any, on: any) => {
  const LOCK_SETTLE = 1000
  const { clock, written } = await withLedger($, on, ledgerOf([{ id: 'R1', text: 'Export to PDF', state: 'open' }]), false)
  const pane = await $.ui.mount(paneOf('desktop'))
  await clock.advance(LOCK_SETTLE)
  // The saved list is drawn, not the first-read notice.
  expect(JSON.stringify(await pane.drawn())).toContain('3 projects')
  await pane.press({ key: 'board' })
  await clock.advance(LOCK_SETTLE)
  expect(Object.keys(written).some(path => path.endsWith('/data.js'))).toBe(true)
})

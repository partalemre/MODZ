// Dimi's records (outside-dimi.ts) from text to the scene's card, the Agents pane and the courier that started one.
// The sample is a made-up record in the runner's own shape.
import { expect } from 'claude-code/testing'

import type { AgentRun, OutsideHelper } from '../types'
import { setLang } from '../hooks/i18n'
import { footOf } from '../hooks/foot'
import { OPEN_AGENTS, OPEN_LOG, enrichedLines, helpersSay, liveLines } from '../hooks/foot-outside'
import { launchOf, outsideCall, outsideEnded, outsideOf, setDimiOn } from '../hooks/outside'
import { dimiRecord, dimiRoot, dimiRun } from '../hooks/outside-dimi'
import { outsideRects } from '../hooks/outside-figure'
import { heldRuns, joinLive } from '../hooks/outside-join'
import type { LiveFigure } from '../hooks/outside-join'
import type { LiveRun } from '../hooks/outside-live'
import type { SceneSpec } from '../hooks/strip-scene'
import { seated } from './foot-seat'
import { PANE, SECOND, finish, pageText, setup, spawn, test, tool } from './fixtures'
import { onFs } from '../../../tools/testing/on-fs'

const MINUTE = 60 * SECOND
const STARTED = 1_800_000_000_000
const UPDATED = STARTED + 12 * SECOND
const ID = '20270105-101500-ab12'
const RECORD = {
  surum: 1, id: ID, gorev: 'Proje klasöründeki test dosyalarını say ve özetle.', etiket: 'test sayımı', klasor: 'C:\\Users\\ornek\\proje', mod: 'plan', model: 'ornek-model',
  basladi: STARTED, guncellendi: UPDATED, bitti: 0, durum: 'calisiyor', tur: 0, sureMs: 0, token: { girdi: 9000, cikti: 700, onbellek: 40000 }, adim: 7, hataAdim: 0, reddedilen: 0,
  ajanlar: [
    { id: 'ana', ad: 'Ana ajan', tip: 'ana', aciklama: '', durum: 'calisiyor', adim: 3, hata: 0, basladi: STARTED, bitti: 0, son: 'Agent: Explore: testleri say' },
    { id: 'call_01', ad: 'Alt ajan 1', tip: 'Explore', aciklama: 'Test dosyalarını say', durum: 'calisiyor', adim: 4, hata: 0, basladi: STARTED + 4000, bitti: 0, son: 'Glob: **/*.test.ts' },
  ],
  son: 'Alt ajan 1 · Glob: **/*.test.ts', sonuc: '',
}
const textOf = (o: Record<string, unknown> = {}): string => JSON.stringify({ ...RECORD, ...o })
const runOf = (o: Record<string, unknown> = {}, now = UPDATED + SECOND): LiveRun | undefined => {
  const record = dimiRecord(textOf(o))

  return record && dimiRun(record, now)
}
const figure = (o: Partial<LiveFigure> = {}): LiveFigure => ({ ...runOf()!, origin: 'chat', isThisProject: true, ...o })
const wordsOf = (lines: { label?: string; text: string }[]): string => lines.map(one => `${one.label ?? ''} ${one.text}`).join('\n')

test('record: a job at work, every field in its place, its own main agent left out of the sub-agents', () => {
  expect(runOf()).toEqual({
    worker: 'dimi', id: ID, startedBy: 'claude', task: 'test sayımı', now: 'Alt ajan 1 · Glob: **/*.test.ts', folder: 'proje', path: 'C:\\Users\\ornek\\proje',
    startedAt: STARTED, updatedAt: UPDATED, state: 'working', model: 'ornek-model', tokens: 9700, steps: 7, source: 'worker', mode: 'plan',
    helpers: [{ id: 'call_01', name: 'Alt ajan 1', type: 'Explore', task: 'Test dosyalarını say', steps: 4, state: 'working' }],
  })
})

test('record: without a label the task is its first sentence; a dot inside a name ends none', () => {
  expect(runOf({ etiket: '', gorev: 'a.test.ts dosyasını oku. Sonra özetle.' })?.task).toBe('a.test.ts dosyasını oku.')
  expect(runOf({ etiket: undefined, gorev: 'testleri say\nsonra özetle' })?.task).toBe('testleri say')
  expect(runOf({ kaynak: 'web' })?.source).toBe('web')
  expect(runOf({ mod: 'acceptEdits' })?.mode).toBe('edit')
})

test('record: finished, failed and cut each end as themselves; a sub-agent left at work was cut with its job', () => {
  expect(runOf({ durum: 'tamam' })).toMatchObject({ state: 'done' })
  expect(runOf({ durum: 'tamam' })?.ending).toBeUndefined()
  expect(runOf({ durum: 'hata' })).toMatchObject({ state: 'done', ending: 'failed' })
  expect(runOf({ durum: 'kesildi' })).toMatchObject({ state: 'done', ending: 'cut', helpers: [{ state: 'cut' }] })
})

test('record: quiet after 3 minutes without a word, not shown after 10', () => {
  expect(runOf({}, UPDATED + 3 * MINUTE)?.state).toBe('working')
  expect(runOf({}, UPDATED + 3 * MINUTE + 1)?.state).toBe('quiet')
  expect(runOf({}, UPDATED + 10 * MINUTE)?.state).toBe('quiet')
  expect(runOf({}, UPDATED + 10 * MINUTE + 1)).toBeUndefined()
})

test('record: half written, or no such record, is nothing', () => {
  expect(dimiRecord(textOf().slice(0, 200))).toBeUndefined()
  for (const text of ['', 'null', '[]', '{}', textOf({ id: 5 }), textOf({ durum: 'constructor' }), textOf({ guncellendi: 'dün' })]) expect(dimiRecord(text)).toBeUndefined()
  expect(runOf({ ajanlar: [null, 5, { tip: 'Plan' }], token: null })).toMatchObject({ helpers: [{ type: 'Plan', steps: 0 }] })
})

test('root: the named folder in either slash, Windows\' own variable filled in', () => {
  expect(dimiRoot('%LOCALAPPDATA%\\dimi\\isci\\', 'C:\\Users\\ornek\\AppData\\Local')).toBe('C:/Users/ornek/AppData/Local/dimi/isci')
  expect(dimiRoot('/d/isci/', undefined)).toBe('/d/isci')
  expect(dimiRoot(undefined, 'C:\\x')).toBe('')
})

test('held: one that ended keeps its ending for 20 seconds; one only gone or silent is never called done', () => {
  const working = runOf()!
  const failed = runOf({ durum: 'hata' })!
  expect(heldRuns([working], [failed], UPDATED)).toEqual([{ ...failed, endedAt: UPDATED }])
  expect(heldRuns([working], [], UPDATED)).toEqual([])
  // Over before this chat first looked: not news.
  expect(heldRuns([], [failed], UPDATED)).toEqual([])
})

test('command: Dimi\'s runner by its job or its headless form, and only where Dimi is turned on', () => {
  const isci = 'node "C:/araclar/dimi-run.mjs" isci "testleri say"'
  setDimiOn(false)
  expect(launchOf(isci)).toBeUndefined()
  expect(outsideOf('Dimi: testleri say')).toBeUndefined()
  setDimiOn(true)
  expect(launchOf(isci)).toEqual({ worker: 'dimi' })
  expect(launchOf('node /x/dimi-run.mjs claude --model m -p "say"')).toEqual({ worker: 'dimi' })
  for (const other of ['node /x/dimi-run.mjs claude', 'node /x/dimi-run.mjs durum', 'cat dimi-run.mjs', 'node /x/dimi-run.mjs claude; ls -p']) expect(launchOf(other)).toBeUndefined()
  expect(launchOf(isci, { stdout: ANSWER, stderr: '' })).toEqual({ worker: 'dimi', conversationId: ID })
  expect(outsideOf('Dimi: testleri say')).toEqual({ worker: 'dimi', task: 'testleri say', state: 'starting' })
})

const ANSWER = JSON.stringify({ type: 'result', is_error: false, result: 'id: "yok" {3 test}', dimi_kayit: { klasor: 'C:/k', id: ID } })
const COMMAND = 'node /x/dimi-run.mjs isci "testleri say"'
const courier = (): AgentRun => ({ id: 'c1', agentId: 'c1', type: 'general-purpose', description: 'testleri say', model: '', status: 'running', startedAt: STARTED, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 0, round: 1, toolCount: 0, outside: { worker: 'dimi', task: 'testleri say', state: 'starting' } })
const called = (o: { result?: unknown; isClosed?: boolean; tool?: string } = {}) => outsideCall(courier(), { call: { tool: o.tool ?? 'Bash', command: COMMAND }, at: 1, ...o }).outside!

test('courier: at work while its call is open; its answer names the record; an answer without one is a failure', () => {
  expect(called()).toMatchObject({ state: 'running', isSeen: true })
  expect(called({ isClosed: true, result: { stdout: ANSWER, stderr: '' } })).toMatchObject({ state: 'done', conversationId: ID })
  expect(called({ isClosed: true, result: { stdout: ANSWER.replace('"is_error":false', '"is_error":true'), stderr: '' } })).toMatchObject({ state: 'failed', conversationId: ID })
  expect(called({ isClosed: true, result: { stdout: '', stderr: 'proxy kapalı' } }).state).toBe('failed')
  // Sent to the background it has only begun; PowerShell is Windows' other shell.
  expect(called({ isClosed: true, result: { stdout: '', stderr: '', backgroundTaskId: 'b1' } }).state).toBe('running')
  expect(called({ tool: 'PowerShell' }).state).toBe('running')
  expect(outsideEnded(called(), true)?.state).toBe('done')
  expect(outsideEnded(called(), false)?.state).toBe('failed')
})

test('join: the courier stands for its run, by its record once named and by when it began before that', () => {
  const run = runOf()!
  const at = { root: 'c:/users/ornek/proje', claims: [{ worker: 'dimi' as const, at: STARTED - SECOND, by: 'c1' }], couriers: [{ id: 'c1', worker: 'dimi' as const }] }
  expect(joinLive([run], at)).toMatchObject({ figures: [], enrich: { c1: { id: ID } } })
  expect(joinLive([run], { ...at, claims: [], couriers: [{ id: 'c1', worker: 'dimi', conversationId: ID }] }).figures).toEqual([])
  // A Sol courier never stands for it; the folder is this project's whichever way Windows writes it.
  expect(joinLive([run], { ...at, claims: [], couriers: [{ id: 'c1', worker: 'chatgpt' }] }).figures).toMatchObject([{ origin: 'chat', isThisProject: true }])
})

const helper = (n: number, state: OutsideHelper['state'] = 'working'): OutsideHelper => ({ id: `h${n}`, name: `Alt ajan ${n}`, type: 'Explore', task: 'Test dosyalarını say', steps: n, state })

test('card: its one name, its sub-agents, where it runs and what it may do; the log line only while a mod shows one', () => {
  setLang('tr')
  const lines = liveLines(figure(), { now: UPDATED, more: 0 })
  expect(lines[0]).toMatchObject({ text: 'Dimi', meta: 'ornek-model', isBold: true })
  const text = wordsOf(lines)
  for (const word of ['test sayımı', 'Glob: **/*.test.ts', '1 alt ajan çalışıyor', 'Alt ajan 1 Explore · Test dosyalarını say · 4 adım', 'komut satırında', 'yalnız okuyor']) expect(text).toContain(word)
  expect(lines.filter(one => one.action !== undefined).map(one => one.action)).toEqual([OPEN_AGENTS])
  expect(liveLines(figure(), { now: UPDATED, more: 0, hasLog: true }).slice(-2).map(one => one.action)).toEqual([OPEN_LOG, OPEN_AGENTS])
  expect(wordsOf(liveLines(figure({ source: 'web' }), { now: UPDATED, more: 0 }))).toContain('tarayıcıdaki Dimi ajanı')
  expect(wordsOf(liveLines(figure({ source: 'web' }), { now: UPDATED, more: 0 }))).not.toContain('Claude sohbeti')
})

test('card: an error and a cut say so, never "finished"; silence speaks of no permission', () => {
  for (const [lang, failed, cut, done] of [['tr', 'hatayla bitti', 'yarıda kesildi', 'işini bitirdi'], ['en', 'ended with an error', 'cut off', 'finished its work'], ['ru', 'с ошибкой', 'прерван', 'закончил работу']] as const) {
    setLang(lang)
    expect(wordsOf(liveLines(figure({ state: 'done', ending: 'failed' }), { now: UPDATED, more: 0 }))).toContain(failed)
    expect(wordsOf(liveLines(figure({ state: 'done', ending: 'cut' }), { now: UPDATED, more: 0 }))).toContain(cut)
    expect(wordsOf(liveLines(figure({ state: 'done', ending: 'cut' }), { now: UPDATED, more: 0 }))).not.toContain(done)
    expect(wordsOf(liveLines(figure({ state: 'done' }), { now: UPDATED, more: 0 }))).toContain(done)
  }
  setLang('tr')
  expect(wordsOf(liveLines(figure({ state: 'quiet' }), { now: UPDATED, more: 0 }))).not.toContain('izin')
})

test('sub-agents: counted by whether they work, those at work first, past three only counted on the card', () => {
  setLang('tr')
  const run = figure({ helpers: [helper(1, 'done'), helper(2, 'failed'), helper(3), helper(4), helper(5)] })
  expect(helpersSay(run)).toBe('3 alt ajan çalışıyor, 2 bitti')
  expect(helpersSay(figure({ helpers: [helper(1, 'done')] }))).toBe('1 alt ajan bitti')
  expect(helpersSay(figure({ helpers: [] }))).toBe('')
  const lines = liveLines(run, { now: UPDATED, more: 0 })
  expect(lines.filter(one => one.label?.startsWith('Alt ajan')).map(one => one.label)).toEqual(['Alt ajan 3', 'Alt ajan 4', 'Alt ajan 5'])
  expect(wordsOf(lines)).toContain('ve 2 alt ajan daha')
  const doing = [{ label: 'Şu an', text: 'komut' }]
  expect(wordsOf(enrichedLines(doing, { run, hasLog: true }))).toContain('3 alt ajan çalışıyor')
})

const scene = (one: LiveFigure): SceneSpec => ({
  width: 1200, crew: [], mood: 'working', steps: [], sky: { phase: 'day', at: 0.4 }, helpers: [], now: UPDATED, lead: { busyMs: MINUTE, cost: 1 }, outside: { figures: [one], enrich: {}, more: 2, hasLog: true },
})

test('scene: its figure counts the sub-agents at work on a tag, and its longest card stays whole with both presses', () => {
  setLang('tr')
  const tagged = outsideRects('dimi', { id: ID, isDone: false, helpers: 3 })
  expect(tagged.length).toBeGreaterThan(outsideRects('dimi', { id: ID, isDone: false, helpers: 0 }).length)
  expect(outsideRects('dimi', { id: ID, isDone: false, helpers: 40 })).toEqual(outsideRects('dimi', { id: ID, isDone: false, helpers: 9 }))
  const long = 'Paneldeki sohbet şeridinin açılmama ve yavaşlık sorununun kök nedenini iki motorda ölçerek bul, sonra düzelt'
  for (const cols of [30, 89, 122]) {
    const foot = footOf(scene(figure({ task: long, now: long, helpers: [1, 2, 3, 4, 5].map(n => helper(n)) })), cols)
    const seat = seated({ ...foot, only: 'lead' })
    seat.draw()
    seat.surface.state = { ...seat.surface.state, hover: `c:x-dimi-${ID}`, pinned: `c:x-dimi-${ID}` }
    const drawn = seat.draw()
    const card = drawn.slice(drawn.indexOf('"key":"card"'))
    const at = (name: string): number => Number(new RegExp(`"${name}":(-?[\\d.]+)`).exec(card)?.[1])
    const rows = [...card.matchAll(/"maxLines":(\d+)/g)].reduce((sum, found) => sum + Number(found[1]), 0)
    const height = JSON.parse(drawn).props.height as number
    expect(at('bottom') + rows + 2).toBeLessThanOrEqual(height)
    // Pressed row by row, the card answers with the log on one row and the panel on the next.
    const posts: unknown[] = []
    for (let y = 0; y < height; y++) {
      const before = seat.kept.posted.length
      seat.surface.state = { ...seat.surface.state, hover: `c:x-dimi-${ID}`, pinned: `c:x-dimi-${ID}` }
      seat.point({ type: 'down', button: 'left', x: at('left') + 2, y, fine: { x: at('left') + 2.5, y: y + 0.5 } })
      posts.push(...seat.kept.posted.slice(before).map(post => (post as { action: string }).action))
    }
    expect(posts).toEqual([OPEN_LOG, OPEN_AGENTS])
  }
})

// ── The watcher on its 5 s beat, on a machine of the test's own ──

const ROOT = '/d/isci'
// The engine reads only keys written out, so each has its own command.
const READER = {
  name: 'reader',
  register(on: any) {
    on('command.run', { command: 'read-live' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'outsideLive' })).value ?? null) }))
    on('command.run', { command: 'read-claims' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'outsideClaims' })).value ?? null) }))
    on('command.run', { command: 'read-agents' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'agents' })).value ?? null) }))
  },
}
const READS = { outsideLive: 'read-live', outsideClaims: 'read-claims', agents: 'read-agents' }
const stateOf = async ($: any, key: keyof typeof READS) => JSON.parse((await $.command.run({ command: READS[key], args: '' })).text ?? 'null')
type Disk = { jobs: Record<string, { text: string; mtimeMs: number }>; isThere: boolean; asked: string[] }

async function machine($: any, on: any, o: { disk: Disk; env?: Record<string, string> }) {
  const { disk } = o
  onFs(on, 'fs.list', (_: any, e: any) => {
    disk.asked.push(`list ${e.path}`)
    return { value: e.path === ROOT ? Object.keys(disk.jobs).map(name => ({ name, kind: 'dir', size: 0, mtimeMs: 0, isLink: false })) : [] }
  })
  const jobAt = (path: string) => disk.jobs[path.slice(ROOT.length + 1).split('/')[0] ?? '']
  onFs(on, 'fs.stat', (_: any, e: any) => {
    disk.asked.push(`stat ${e.path}`)
    if (e.path === ROOT && disk.isThere) return { value: { kind: 'dir', size: 0, mtimeMs: 1, isLink: false } }
    const job = e.path.endsWith('/durum.json') ? jobAt(e.path) : undefined
    if (job === undefined) throw new Error('ENOENT')
    return { value: { kind: 'file', size: job.text.length, mtimeMs: job.mtimeMs, isLink: false } }
  })
  onFs(on, 'fs.read', (_: any, e: any) => {
    disk.asked.push(`read ${e.path}`)
    return { value: jobAt(e.path)?.text ?? '' }
  })
  on('process.run', (_: any, e: any) => {
    disk.asked.push(`run ${e.argv[0]}`)
    return { value: { exitCode: 1, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  // No HOME, as Windows may have it.
  const { clock } = await setup($, on, { now: UPDATED, env: o.env ?? { MODZ_DIMI_DIR: ROOT }, isOwnFs: true, output: call => (String(call.command).includes('dimi-run.mjs') ? { stdout: ANSWER, stderr: '' } : undefined) })

  return { beat: (ms = 5 * SECOND) => clock.advance(ms) }
}
const WITH_READER = { plugins: [READER] }
const jobOf = (o: Record<string, unknown> = {}, mtimeMs = UPDATED) => ({ text: textOf(o), mtimeMs })

test('watch: a job at work shows on the scene\'s list and the pane, then ends with its error and leaves', WITH_READER, async ($, on) => {
  const disk: Disk = { jobs: { [ID]: jobOf() }, isThere: true, asked: [] }
  const { beat } = await machine($, on, { disk })
  await beat()
  expect((await stateOf($, 'outsideLive')).runs).toMatchObject([{ worker: 'dimi', id: ID, state: 'working', task: 'test sayımı' }])
  const first = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const page = await pageText(first)
  await first.unmount()
  for (const word of ['Dimi', 'test sayımı', '1 alt ajan çalışıyor', 'Alt ajan 1 · Explore · Test dosyalarını say · 4 adım']) expect(page).toContain(word)
  // Unchanged, the record is not read again.
  await beat()
  expect(disk.asked.filter(one => one.startsWith('read') && one.includes(ID))).toHaveLength(1)
  disk.jobs[ID] = jobOf({ durum: 'hata', guncellendi: UPDATED + 11 * SECOND }, UPDATED + 11 * SECOND)
  await beat()
  expect((await stateOf($, 'outsideLive')).runs).toMatchObject([{ state: 'done', ending: 'failed' }])
  expect(await pageText(await $.ui.mount({ ...PANE, surface: 'desktop' }))).toContain('hatayla bitti')
  await beat(25 * SECOND)
  expect((await stateOf($, 'outsideLive')).runs).toEqual([])
  expect(disk.asked.filter(one => /^run (head|tail|find|grep|sqlite3)/.test(one))).toEqual([])
})

// The hub and the skins mod as this one sees them: the cards the hub lists, the world look, and what is asked of the hub.
const HUB = {
  name: 'modz',
  register(on: any) {
    const asked: unknown[] = []
    on('command.run', { command: 'list-card' }, async ($: any, e: any) => ($.state.set({ plugin: 'modz', key: 'cards' }, { guest: { pane: e.args, detail: '', tone: 'off', at: 0 } }), {}))
    on('state.set', { plugin: 'savvy-progress', key: 'home' }, (_: any, e: any, next: any) => (asked.push(e.value), next(e)))
    on('command.run', { command: 'asked' }, () => ({ text: JSON.stringify(asked) }))
  },
}
const SKINS = {
  name: 'skins',
  register(on: any) {
    on('command.run', { command: 'world' }, async ($: any) => ($.state.set({ plugin: 'skins', key: 'prefs' }, { world: true }), {}))
  },
}
const FOOT = { plugin: 'savvy-progress', surface: 'desktop' as const, component: 'BesidePrompt' as const, requestId: 'beside', props: { maxColumns: 2, floatColumns: 97, floatRows: 14, isWorking: true, view: {} } }

test('scene: the run stands on the message box; the log line is there only while a mod lists a pane named dimi, and its press asks the hub for it', { plugins: [READER, HUB, SKINS] }, async ($: any, on: any) => {
  const { beat } = await machine($, on, { disk: { jobs: { [ID]: jobOf() }, isThere: true, asked: [] } })
  await $.command.run({ command: 'world', args: '' })
  await beat()
  const scout = await $.ui.mount({ ...FOOT, requestId: 'scout' } as never)
  await scout.post({ screen: { cell: 8.4, scale: 2 } }, { in: 'savvy-foot-probe' })
  await scout.unmount()
  const lead = async () => {
    const foot = await $.ui.mount(FOOT as never)
    const drawn = JSON.stringify(((await foot.findAll({ type: 'Client' })) as any[]).find(one => one.props.props?.only === 'lead').props.props)

    return { foot, drawn }
  }
  await $.command.run({ command: 'list-card', args: 'notes' })
  const bare = await lead()
  expect(bare.drawn).toContain('test sayımı')
  expect(bare.drawn).not.toContain(OPEN_LOG)
  await bare.foot.unmount()
  await $.command.run({ command: 'list-card', args: 'dimi' })
  const listed = await lead()
  expect(listed.drawn).toContain(OPEN_LOG)
  await listed.foot.post({ action: 'no-such' }, { in: 'savvy-foot' })
  await listed.foot.post({ action: OPEN_LOG }, { in: 'savvy-foot' })
  expect(JSON.parse((await $.command.run({ command: 'asked', args: '' })).text ?? '')).toMatchObject([{ pane: 'dimi' }])
})

test('pane: the jobs finished lately are listed with what they came to, the newest first, one still shown not twice', WITH_READER, async ($, on) => {
  const old = (name: string, o: Record<string, unknown>, ago: number) => [name, jobOf({ id: name, durum: 'tamam', guncellendi: UPDATED - ago, basladi: UPDATED - ago - 4 * MINUTE, ...o }, UPDATED - ago)] as const
  const jobs = Object.fromEntries([
    old('20270105-080000-aa01', { etiket: 'menü metinleri', sonuc: '## Sonuç\n\nÜç metin düzeltildi. Testler geçiyor.' }, 2 * 60 * MINUTE),
    old('20270105-090000-aa02', { etiket: 'liman taraması', durum: 'hata', sonuc: '' }, 60 * MINUTE),
    old('20270103-090000-aa03', { etiket: 'geçen günkü iş' }, 40 * 60 * MINUTE),
  ])
  const disk: Disk = { jobs: { ...jobs, [ID]: jobOf() }, isThere: true, asked: [] }
  const { beat } = await machine($, on, { disk })
  await beat()
  const pageNow = async () => {
    const drawn = await $.ui.mount({ ...PANE, surface: 'desktop' })
    const text = await pageText(drawn)
    await drawn.unmount()

    return text
  }
  const page = await pageNow()
  expect(page).toContain("Dimi'nin son işleri")
  expect(page.indexOf('liman taraması')).toBeLessThan(page.indexOf('menü metinleri'))
  expect(page).toContain('Üç metin düzeltildi.')
  expect(page).not.toContain('geçen günkü iş')
  expect((await stateOf($, 'outsideLive')).runs).toHaveLength(1)
  // The one at work ends: first in its own row, then, once that leaves, at the head of the list.
  disk.jobs[ID] = jobOf({ durum: 'tamam', sonuc: 'Kırk iki test dosyası var.', guncellendi: UPDATED + 8 * SECOND }, UPDATED + 8 * SECOND)
  await beat()
  expect((await pageNow()).split('Kırk iki test dosyası var.')).toHaveLength(2)
  await beat(25 * SECOND)
  const after = await pageNow()
  expect(after.split('Kırk iki test dosyası var.')).toHaveLength(2)
  expect(after.indexOf('test sayımı')).toBeLessThan(after.indexOf('liman taraması'))
})

test('watch: a record caught half written leaves the one read before, and is read again at the next look', WITH_READER, async ($, on) => {
  const disk: Disk = { jobs: { [ID]: jobOf() }, isThere: true, asked: [] }
  const { beat } = await machine($, on, { disk })
  await beat()
  disk.jobs[ID] = { text: textOf({ son: 'Read: a.ts' }).slice(0, 300), mtimeMs: UPDATED + 6 * SECOND }
  await beat()
  expect((await stateOf($, 'outsideLive')).runs).toMatchObject([{ state: 'working', now: 'Alt ajan 1 · Glob: **/*.test.ts' }])
  disk.jobs[ID] = { text: textOf({ son: 'Read: a.ts' }), mtimeMs: UPDATED + 6 * SECOND }
  await beat()
  expect((await stateOf($, 'outsideLive')).runs).toMatchObject([{ now: 'Read: a.ts' }])
})

test('watch: a silent job turns quiet after 3 minutes and is gone after 10, never called done', WITH_READER, async ($, on) => {
  const disk: Disk = { jobs: { [ID]: jobOf() }, isThere: true, asked: [] }
  const { beat } = await machine($, on, { disk })
  await beat()
  await beat(3 * MINUTE)
  expect((await stateOf($, 'outsideLive')).runs).toMatchObject([{ state: 'quiet' }])
  await beat(7 * MINUTE)
  expect((await stateOf($, 'outsideLive')).runs).toEqual([])
})

test('watch: a job over is looked at once a minute, one at work and one too new for its record at every look', WITH_READER, async ($, on) => {
  const OVER = '20270104-090000-cd34'
  const BARE = '20270105-101600-ef56'
  const disk: Disk = { jobs: { [ID]: jobOf(), [OVER]: jobOf({ id: OVER, durum: 'tamam' }), [BARE]: jobOf({ id: BARE, durum: 'tamam' }, 0) }, isThere: true, asked: [] }
  const { beat } = await machine($, on, { disk })
  await beat()
  const looksAt = (job: string) => disk.asked.filter(one => one === `stat ${ROOT}/${job}/durum.json`).length
  disk.asked.length = 0
  await beat(30 * SECOND)
  // The third one's record is years old: settled without ever being read.
  expect([looksAt(ID), looksAt(OVER), looksAt(BARE)]).toEqual([6, 0, 0])
  await beat(30 * SECOND)
  expect([looksAt(ID), looksAt(OVER), looksAt(BARE)]).toEqual([12, 1, 1])
})

test('watch: no folder costs one stat a look; not named in the environment, Dimi costs nothing at all', WITH_READER, async ($, on) => {
  const disk: Disk = { jobs: {}, isThere: false, asked: [] }
  const { beat } = await machine($, on, { disk })
  disk.asked.length = 0
  await beat()
  expect(disk.asked.filter(one => one.includes(ROOT))).toEqual([`stat ${ROOT}`])
  expect((await stateOf($, 'outsideLive'))?.runs ?? []).toEqual([])
})

test('watch: MODZ_DIMI_DIR unset, the folder is never looked at and a "Dimi: …" helper is an ordinary one', WITH_READER, async ($, on) => {
  const disk: Disk = { jobs: { [ID]: jobOf() }, isThere: true, asked: [] }
  const { beat } = await machine($, on, { disk, env: { LOCALAPPDATA: 'C:/x' } })
  await beat()
  expect(disk.asked.filter(one => one.includes(ROOT))).toEqual([])
  expect((await stateOf($, 'outsideLive'))?.runs ?? []).toEqual([])
  await spawn($, 'Dimi: testleri say')
  const [run] = await stateOf($, 'agents')
  expect(run.outside).toBeUndefined()
  expect(run.description).toBe('Dimi: testleri say')
})

test('flow: a Dimi courier is known from the first second, and its answer ties it to the record', WITH_READER, async ($, on) => {
  const disk: Disk = { jobs: { [ID]: jobOf() }, isThere: true, asked: [] }
  await machine($, on, { disk })
  await spawn($, 'Dimi: testleri say')
  await tool($, { tool: 'Bash', command: COMMAND, agentId: 'a1' })
  const [run] = await stateOf($, 'agents')
  expect(run.description).toBe('testleri say')
  expect(run.outside).toMatchObject({ worker: 'dimi', state: 'done', conversationId: ID })
  expect(await stateOf($, 'outsideClaims')).toMatchObject([{ worker: 'dimi', by: 'a1', conversationId: ID }])
  await finish($, 'a1')
  expect((await stateOf($, 'agents'))[0].outside.state).toBe('done')
})

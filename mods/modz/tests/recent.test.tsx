// "Your last request" on the hub (hooks/recent.ts, recent-hooks.ts, recent-desk.tsx): whoever comes back reads what
// came of it, opens its files, sends Claude on, or takes it back; and the allowances beside it.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { cardOf } from '../hooks/hub'
import { setLang } from '../hooks/kit/lang'
import { askOf, editedIn, endOf, endedLine, keptWith, pointOf, readRecent, recentOf, whenText, withFiles } from '../hooks/recent'
import { stubWorld } from './world'

const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', surface: 'desktop', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 40 } } as const
const DAY = 86_400_000
const recent = (over = {}) => ({ ask: 'Fix it', askedAt: 1, endedAt: 2, end: 'answer' as const, files: [], more: 0, ...over })

test('the request is one line of the person\'s own words; what the app writes itself is no request', () => {
  setLang(undefined)
  expect(askOf('Fix the\n\n  sign-in page ')).toBe('Fix the sign-in page')
  expect(askOf('   ')).toBeNull()
  expect(askOf('<task-notification><summary>Agent "x" finished</summary></task-notification>')).toBeNull()
  expect(askOf('a '.repeat(200))?.length).toBeLessThanOrEqual(140)
})

test('the files written count, the ones only read do not; a follow-up turn adds to the same request', () => {
  const turn = { touches: [{ id: '/w/a.ts', role: 'edit' }, { id: '/w/b.ts', role: 'read' }, { id: '/w/c.ts', role: 'commit' }, {}, null] }
  expect(editedIn(turn)).toEqual(['/w/a.ts', '/w/c.ts'])
  expect(editedIn(undefined)).toEqual([])

  const asked = withFiles({ ask: 'x', askedAt: 1, files: ['/w/a.ts'] }, ['/w/a.ts', '/w/1', '/w/2', '/w/3', '/w/4'])
  expect(recentOf(asked, { endedAt: 9, end: 'answer' })).toMatchObject({ files: ['/w/a.ts', '/w/1', '/w/2', '/w/3'], more: 1, endedAt: 9 })
})

test('what the store held is read back whole, or not at all', () => {
  expect(readRecent(recent({ files: ['/w/a.ts', 7] }))).toMatchObject({ files: ['/w/a.ts'] })
  for (const wrong of [null, 'x', {}, { ask: '', askedAt: 1, endedAt: 2 }, { ask: 'x', askedAt: 'soon', endedAt: 2 }]) expect(readRecent(wrong)).toBeNull()
})

test('the store keeps the newest forty chats', () => {
  const old = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`c${i}`, recent({ endedAt: i })]))
  const kept = keptWith(old, 'now', recent({ endedAt: 100 }))

  expect(Object.keys(kept)).toHaveLength(40)
  expect(kept.now).toBeDefined()
  expect(kept.c59).toBeDefined()
  expect(kept.c0).toBeUndefined()
})

test('the whole request is taken back from the oldest point made since it was asked', () => {
  const entries = [{ ref: 'new', at: 9_000 }, { ref: 'first', at: 5_000 }, { ref: 'before', at: 1_000 }]
  expect(pointOf({ entries }, 5_600)).toBe('first')
  expect(pointOf({ entries }, 50_000)).toBeNull()
  expect(pointOf(undefined, 1)).toBeNull()
})

test('the end is told by the clock: the hour today, the day with it before that', () => {
  setLang(undefined)
  const noon = new Date(2026, 11, 14, 12, 5).getTime()
  expect(whenText(noon, noon + 60_000)).toBe('12:05')
  expect(whenText(noon, noon + DAY)).toBe('Monday 12:05')
  expect(whenText(noon, noon + 20 * DAY)).toBe('14.12 12:05')
  expect(endOf('aborted')).toBe('stopped')
  expect(endOf('error')).toBe('failed')
  expect(endedLine(recent({ endedAt: noon, end: 'stopped' }), noon)).toBe('You stopped it halfway · 12:05')
})

test('a card brings its allowances and its offer whole, and nothing malformed', () => {
  const read = (more: object) => cardOf({ pane: 'usage', detail: '', tone: 'idle', at: 1, ...more })
  expect(read({ meters: [{ label: 'Week', left: 69.6, tone: 'idle' }, { label: '', left: 1 }, { label: 'x', left: 'y' }, { label: 'Day', left: 140, tone: 'odd' }] })?.meters).toEqual([{ label: 'Week', left: 70, tone: 'idle' }, { label: 'Day', left: 100, tone: 'idle' }])
  expect(read({ meters: 'x' })?.meters).toBeUndefined()
  expect(read({ ask: { label: 'Fix', text: 'Fix it' } })?.ask).toEqual({ label: 'Fix', text: 'Fix it' })
  expect(read({ ask: { label: 'Fix' } })?.ask).toBeUndefined()
  expect(read({ ask: { label: 'Sum', act: 'compact', note: 'Full', isBusy: 'yes' } })?.ask).toEqual({ label: 'Sum', act: 'compact', note: 'Full' })
})

// The mods whose word the hub reads here, each writing its own; a test plugin holds no outside names.
const filetree = { name: 'filetree', register(on: any) {
  on('command.run', { command: 'wrote' }, async ($: any, e: any) => {
    await $.state.set({ plugin: 'filetree', key: 'turn' }, { isRunning: false, hasRun: true, touches: [{ id: '/work/a.ts', role: 'edit', at: 1 }], sha: '', committed: 0, costs: {} })

    return { text: '' }
  })
} }
const checkpoint = { name: 'checkpoint', register(on: any) {
  on('command.run', { command: 'points' }, async ($: any) => {
    await $.state.set({ plugin: 'checkpoint', key: 'view' }, { entries: [{ ref: 'r1', commit: 'c', at: 1_000, label: 'x' }], status: null, isBusy: false, pending: null })

    return { text: '' }
  })
} }
const testBadge = { name: 'test-badge', register(on: any) {
  on('command.run', { command: 'fell' }, async ($: any) => {
    await $.state.set({ plugin: 'test-badge', key: 'hub' }, { pane: 'tests', detail: '41/42', tone: 'bad', at: 1, ask: { label: 'Claude düzeltsin', text: 'Düşen testi düzelt' } })

    return { text: '' }
  })
} }
const planSteps = { name: 'plan-steps', register(on: any) {
  on('command.run', { command: 'planned' }, async ($: any) => {
    await $.state.set({ plugin: 'plan-steps', key: 'hub' }, { pane: 'plan', detail: '3/6', tone: 'idle', at: 1, progress: { done: 3, total: 6 } })
    return { text: '' }
  })
} }
const savvy = { name: 'savvy-progress', register(on: any) {
  on('command.run', { command: 'turn' }, async ($: any, e: any) => {
    await $.state.set({ plugin: 'savvy-progress', key: 'self' }, { isWorking: e.args === 'on', asks: [] })

    return { text: '' }
  })
} }

const hudPro = { name: 'hud-pro', register(on: any) {
  on('command.run', { command: 'memory' }, async ($: any, e: any) => {
    const ask = e.args === 'busy' ? { label: 'Özetleniyor…', act: 'compact', isBusy: true } : { label: 'Şimdi özetle', act: 'compact', note: 'Sohbetin hafızası doluyor.' }
    await $.state.set({ plugin: 'hud-pro', key: 'hub' }, { pane: 'usage', detail: '', tone: 'idle', at: 1, meters: [{ label: 'Sohbet hafızası', left: 24, tone: 'warn' }], ask })

    return { text: '' }
  })
} }

const textOf = (node: any): string => (typeof node === 'string' ? node : (node?.children ?? []).map(textOf).join(''))
const shown = async (ui: any) => (await ui.findAll({ type: 'Text' })).map(textOf)

// What a turn came to is kept after the turn has ended, without holding it: give that work its turns.
const settle = async ($: any) => {
  for (let turn = 0; turn < 40; turn++) await $.command.run({ command: 'wait', args: '' })
}

async function atWork($: any, on: any) {
  const sent: string[] = []
  const acts: any[] = []
  const store: Record<string, unknown> = { isIntroSeen: true }
  on('store.get', (_: unknown, e: { key: string }) => ({ value: store[e.key] }))
  on('store.set', (_: unknown, e: { key: string; value: unknown }) => {
    store[e.key] = e.value

    return { value: undefined }
  })
  on('session.id', () => ({ value: 'chat-1' }))
  on('session.cwd', () => ({ value: '/work' }))
  on('prompt.submit', (_: unknown, e: { text: string }) => {
    sent.push(e.text)

    return { text: e.text }
  })
  on('turn.complete', (_: unknown, e: { answer: string }) => ({ text: e.answer }))
  on('state.set', { plugin: 'modz', key: 'act' }, (_: unknown, e: any, next: any) => {
    acts.push(e.value)

    return next(e)
  })
  stubWorld(on)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })

  return { sent, acts, store }
}

const PLUGINS = { timeoutMs: 20_000, plugins: [filetree, checkpoint, testBadge, planSteps, savvy] }

test('once Claude stops, the hub says what was asked and which files came of it, and offers to take it back', PLUGINS, async ($: any, on: any) => {
  const { acts, store } = await atWork($, on)
  const ui = await $.ui.mount(PANE)
  expect(await shown(ui)).toContain('Claude hazır')

  await $.prompt.submit({ text: 'Giriş sayfasını düzelt' })
  await $.command.run({ command: 'wrote', args: '' })
  await $.command.run({ command: 'points', args: '' })
  await $.turn.complete({ turnId: 't', reason: 'answer', answer: 'Bitti.' })
  await settle($)

  const seen = await shown(ui)
  for (const line of ['Sıra sende', 'Son isteğin', 'Giriş sayfasını düzelt', '1 dosya değişti']) expect(seen).toContain(line)
  expect((store.recent as any)['chat-1']).toMatchObject({ ask: 'Giriş sayfasını düzelt', files: ['/work/a.ts'] })

  await ui.press({ key: 'recent-undo' })
  expect(acts).toEqual([{ page: 'checkpoints', action: 'undo', arg: 'r1', at: expect.any(Number) }])
  expect(await ui.find({ key: 'modz-home' })).toBeDefined()
})

test('while a turn runs the last request steps aside, and a failing test is not offered for fixing', PLUGINS, async ($: any, on: any) => {
  const { sent } = await atWork($, on)
  await $.prompt.submit({ text: 'Giriş sayfasını düzelt' })
  await $.turn.complete({ turnId: 't', reason: 'answer', answer: 'Bitti.' })
  await settle($)
  await $.command.run({ command: 'fell', args: '' })
  await $.command.run({ command: 'turn', args: 'on' })
  const ui = await $.ui.mount(PANE)
  expect(await shown(ui)).not.toContain('Son isteğin')
  expect(await ui.find({ key: 'ask-tests' })).toBeUndefined()

  await $.command.run({ command: 'turn', args: 'off' })
  expect(await shown(ui)).toContain('Son isteğin')
  await ui.press({ key: 'ask-tests' })
  expect(sent.at(-1)).toBe('Düşen testi düzelt')
})

test('a plan left halfway is sent on with one press, and only while Claude rests', PLUGINS, async ($: any, on: any) => {
  const { sent } = await atWork($, on)
  await $.command.run({ command: 'planned', args: '' })
  await $.command.run({ command: 'turn', args: 'on' })
  const ui = await $.ui.mount(PANE)
  expect(await ui.find({ key: 'carry-on' })).toBeUndefined()

  await $.command.run({ command: 'turn', args: 'off' })
  await ui.press({ key: 'carry-on' })
  expect(sent).toEqual(['Plana kaldığın yerden devam et.'])
})

test('a filling memory offers a summary under its bar, without an alarm; the press goes back to its mod', { timeoutMs: 20_000, plugins: [hudPro, savvy] }, async ($: any, on: any) => {
  const { acts, sent } = await atWork($, on)
  await $.command.run({ command: 'turn', args: 'off' })
  await $.command.run({ command: 'memory', args: '' })
  const ui = await $.ui.mount(PANE)
  const words = await shown(ui)
  expect(words).toContain('Sohbetin hafızası doluyor.')
  expect(words).toContain('Claude hazır')
  expect(words).not.toContain('Seni bekleyenler')

  await ui.press({ key: 'ask-usage' })
  expect(acts).toEqual([{ page: 'usage', action: 'compact', at: expect.any(Number) }])
  expect(sent).toEqual([])

  await $.command.run({ command: 'memory', args: 'busy' })
  expect(await ui.find({ key: 'ask-usage' })).toBeUndefined()
  expect(await shown(ui)).toContain('Özetleniyor…')

  await $.command.run({ command: 'memory', args: '' })
  await $.command.run({ command: 'turn', args: 'on' })
  expect(await ui.find({ key: 'ask-usage' })).toBeUndefined()
})

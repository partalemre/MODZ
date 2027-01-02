// The hub's "Now" area: what fails, waits or runs is read on the hub itself, without opening a mod's pane.
import { expect, mock } from 'claude-code/testing'
import { test } from './budget'

import { cardOf, rowsOf, withHosted } from '../hooks/hub'
import { elapsedText, nowOf } from '../hooks/now'
import { setLang } from '../hooks/kit/lang'
import type { HubCard } from '../types'
import { stubWorld } from './world'
import { isFirstRun } from '../hooks/first-run'
import type { HubView } from '../hooks/hub-pane'

const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50 } } as const
const MINUTE = 60_000
const START = 10 * MINUTE

// Stand-ins for the mods that report to the hub; each spells its own state reference, as the engine requires.
const reporters = [
  {
    name: 'savvy-progress',
    register(on: any) {
      on('command.run', { command: 'agents' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'savvy-progress', key: 'hub' }, JSON.parse(e.args))

        return next(e)
      })
    },
  },
  {
    name: 'plan-steps',
    register(on: any) {
      on('command.run', { command: 'plan' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'plan-steps', key: 'hub' }, JSON.parse(e.args))

        return next(e)
      })
    },
  },
  {
    name: 'test-badge',
    register(on: any) {
      on('command.run', { command: 'tests' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'test-badge', key: 'hub' }, JSON.parse(e.args))

        return next(e)
      })
    },
  },
  {
    name: 'hud-pro',
    register(on: any) {
      on('command.run', { command: 'usage' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'hud-pro', key: 'hub' }, JSON.parse(e.args))

        return next(e)
      })
      // As hud-pro says it once its Usage pane hosts the other meter mods.
      on('command.run', { command: 'host' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'hud-pro', key: 'host' }, true)

        return next(e)
      })
    },
  },
  {
    name: 'effort-router',
    register(on: any) {
      on('command.run', { command: 'effort' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'effort-router', key: 'hub' }, JSON.parse(e.args))

        return next(e)
      })
    },
  },
]

const agents = (since: number): HubCard => ({
  pane: 'agents', detail: '5 ajan', tone: 'live', at: 1,
  live: { lines: [{ label: 'auth akışını incele', since, value: '$0,31' }, { label: 'testleri yaz', since }, { label: 'hub dosyasını böl', since }], more: 2 },
})
const plan: HubCard = { pane: 'plan', detail: '3/9 adım', tone: 'live', at: 1, live: { lines: [{ label: 'register dosyasını böl' }] } }
const tests: HubCard = { pane: 'tests', detail: '41/42 geçti', tone: 'bad', at: 1 }
const usage: HubCard = { pane: 'usage', detail: '5 saat %44 · 7 gün %17', tone: 'idle', at: 1 }

const say = ($: any, command: string, card: HubCard) => $.command.run({ command, args: JSON.stringify(card) })

async function busyHub($: any, on: any, surface: 'desktop' | 'terminal') {
  stubWorld(on, { hasOwnClock: true })
  const clock = mock.clock(on, { now: START })
  await $.session.start({ surface, isInteractive: true, cwd: '/work' })
  await say($, 'agents', agents(START - 4 * MINUTE))
  await say($, 'plan', plan)
  await say($, 'tests', tests)
  await say($, 'usage', usage)

  return { clock, ui: await $.ui.mount({ ...PANE, surface }) }
}

// Every Text as a person reads it, nested parts joined: "auth akışını incele · 4 dk · $0,31".
const textOf = (node: any): string => (node.children ?? []).map((child: any) => (typeof child === 'string' ? child : textOf(child))).join('')
const texts = async (ui: any): Promise<string[]> => (await ui.findAll({ type: 'Text' })).map(textOf)

test('a card keeps its live lines when they are well formed, four at most, and drops the rest', () => {
  const lines = [{ label: 'a', since: 5, value: '$1' }, { label: '' }, 'x', { label: 'b', since: 'soon' }, { label: 'c' }, { label: 'd' }, { label: 'e' }]
  const card = cardOf({ pane: 'agents', detail: '', tone: 'live', at: 1, live: { lines, more: 2 } })

  expect(card?.live).toEqual({ lines: [{ label: 'a', since: 5, value: '$1' }, { label: 'b' }, { label: 'c' }, { label: 'd' }], more: 2 })
  expect(cardOf({ pane: 'agents', detail: '', tone: 'live', at: 1, live: { lines: [] } })?.live).toBeUndefined()
  expect(cardOf({ pane: 'agents', detail: '', tone: 'live', at: 1, live: 'busy' })?.live).toBeUndefined()
})

test('a running time is told as short as a glance needs', () => {
  setLang(undefined)

  expect([4_000, 47_000, 4 * MINUTE + 30_000, 65 * MINUTE].map(elapsedText)).toEqual(['now', '40s', '4m', '1h 05m'])
})

test('what needs the person leads, then the plan step, then the agents; the usage and a quiet row stay below', () => {
  setLang(undefined)
  const held: HubCard = { pane: 'checkpoints', detail: 'snapshot failed', tone: 'warn', at: 1 }
  const quiet: HubCard = { pane: 'skins', detail: 'tidemark', tone: 'idle', at: 1 }
  const rows = rowsOf({ 'savvy-progress': agents(START - 4 * MINUTE), 'test-badge': tests, checkpoint: held, 'hud-pro': usage, skins: quiet, 'plan-steps': plan }, () => 'listed')
  const now = nowOf(rows, START)

  expect(now.map(item => [item.row.entry.pane, item.needsYou])).toEqual([['tests', true], ['checkpoints', true], ['plan', false], ['agents', false]])
  expect(now[3]?.lines).toEqual([{ label: 'auth akışını incele', value: '4m · $0,31' }, { label: 'testleri yaz', value: '4m' }, { label: 'hub dosyasını böl', value: '4m' }])
  expect(now[3]?.more).toBe(2)
  expect(now[2]?.lines).toEqual([{ label: 'register dosyasını böl', value: '' }])
})

test('desktop: the top answers in Text: what needs the person, then the plan step and each running agent', { timeoutMs: 20_000, plugins: reporters }, async ($: any, on: any) => {
  const { ui } = await busyHub($, on, 'desktop')
  const seen = await texts(ui)

  for (const line of ['register dosyasını böl', 'auth akışını incele · 4 dk · $0,31', 'testleri yaz · 4 dk', '+2 tane daha', '41/42 geçti']) expect(seen).toContain(line)
  const order = ['1 şey seni bekliyor', 'Seni bekleyenler', '41/42 geçti', 'Şu an', 'register dosyasını böl', 'auth akışını incele · 4 dk · $0,31'].map(line => seen.indexOf(line))
  expect([...order].sort((a, b) => a - b)).toEqual(order)
})

const LIFTED = { Testler: 'tests', Ajanlar: 'agents', Plan: 'plan' }

for (const surface of ['desktop', 'terminal'] as const) {
  test(`${surface}: a row lifted into "Şu an" is that row, moved: no name is drawn twice, and it keeps its own press`, { timeoutMs: 20_000, plugins: reporters }, async ($: any, on: any) => {
    const { ui } = await busyHub($, on, surface)
    const names = surface === 'desktop'
      ? (await ui.findAll({ type: 'Button' })).map((button: any) => String(button.props.label))
      : (await ui.findAll({ type: 'Text' })).map((text: any) => String(text.children?.[0]))

    for (const [title, pane] of Object.entries(LIFTED)) {
      expect(names.filter((name: string) => name === title)).toHaveLength(1)
      expect(await ui.findAll({ type: 'Button', key: `open-${pane}` })).toHaveLength(1)
    }
  })
}

test('a section whose every row stands in "Şu an" has no heading left', { timeoutMs: 20_000, plugins: reporters }, async ($: any, on: any) => {
  // Sections are named to somebody new to the panel: the first-time card is still up.
  on('store.get', () => ({ value: undefined }))
  stubWorld(on, { enabled: ['modz', 'test-badge'] })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  await say($, 'tests', { pane: 'tests', detail: '42/42 geçti', tone: 'ok', at: 1 })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await texts(ui)).toContain('Güvence')

  await say($, 'tests', tests)
  const seen = await texts(ui)
  expect(seen).not.toContain('Güvence')
  expect(seen).toContain('41/42 geçti')
})

test('a meter mod hosted in the Usage pane has no row of its own, card or no card', { timeoutMs: 20_000, plugins: reporters }, async ($: any, on: any) => {
  const effort: HubCard = { pane: 'effort', detail: 'orta · Opus 5.5', tone: 'idle', at: 1 }
  const listed = () => 'listed' as const
  expect(rowsOf({}, withHosted(listed, false)).map(row => row.entry.pane)).toContain('effort')
  expect(rowsOf({}, withHosted(listed, true)).map(row => row.entry.pane)).not.toContain('effort')
  expect(rowsOf({ 'effort-router': effort }, withHosted(listed, true)).map(row => row.entry.pane)).not.toContain('effort')
  expect(rowsOf({}, withHosted(listed, true)).map(row => row.entry.pane)).toContain('usage')

  stubWorld(on)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  await say($, 'effort', effort)
  await say($, 'usage', usage)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ key: 'open-effort' })).toBeDefined()

  await $.command.run({ command: 'host', args: '' })
  expect(await ui.find({ key: 'open-effort' })).toBeUndefined()
  expect(await ui.find({ key: 'open-usage' })).toBeDefined()
})

test('desktop: a press on a lifted row\'s name opens its page; a running line is text to read, not a press', { timeoutMs: 20_000, plugins: reporters }, async ($: any, on: any) => {
  const staged: unknown[] = []
  on('state.set', { plugin: 'modz', key: 'stage' }, (_: unknown, e: any, next: any) => {
    staged.push(e.value?.pane)

    return next(e)
  })
  const { ui } = await busyHub($, on, 'desktop')
  expect(await ui.find({ key: 'now-open-agents-1' })).toBeUndefined()

  await ui.press({ key: 'open-agents' })
  await ui.press({ key: 'modz-home' })
  await ui.press({ key: 'open-plan' })

  // The Agents and Plan pages are drawn by the hub in its own pane (hooks/pages/).
  expect(staged.slice(-3)).toEqual(['agents', 'modz', 'plan'])
})

test('terminal: the same lines are read as text under "Şu an"', { timeoutMs: 20_000, plugins: reporters }, async ($: any, on: any) => {
  const { ui } = await busyHub($, on, 'terminal')

  for (const text of [/^Şu an$/, /auth akışını incele/, /4 dk · \$0,31/, /\+2 tane daha/, /register dosyasını böl/]) expect(await ui.find({ type: 'Text', text })).toBeDefined()
  expect(await ui.findAll({ type: 'Text', text: /41\/42 geçti/ })).toHaveLength(1)
})

// The hub's beat (hooks/cards.ts).
const BEAT_MS = 10_000

test('a running time moves on the hub\'s own beat, one write of its own per beat; with none running nothing is drawn again', { timeoutMs: 20_000, options: { openOnStart: true }, plugins: reporters }, async ($: any, on: any) => {
  const { seen } = stubWorld(on, { hasOwnClock: true })
  const clock = mock.clock(on, { now: START })
  let writes = 0
  on('state.set', (_: unknown, e: any, next: any) => {
    writes++

    return next(e)
  })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  await say($, 'usage', usage)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const [quietDraws, quietWrites] = [seen.draws, writes]
  await clock.advance(2 * MINUTE)
  expect([seen.draws, writes]).toEqual([quietDraws, quietWrites])

  await say($, 'agents', agents(START + 2 * MINUTE))
  expect(await texts(ui)).toContain('testleri yaz · şimdi')
  const [busyDraws, busyWrites] = [seen.draws, writes]
  await clock.advance(3 * MINUTE)

  expect(seen.draws).toBeGreaterThan(busyDraws)
  expect(await texts(ui)).toContain('testleri yaz · 3 dk')
  // The beat writes the hub's own value, so only the hub redraws; no other state moves.
  expect(writes - busyWrites).toBe((3 * MINUTE) / BEAT_MS)

  // Behind a mod's pane the hub tells nothing, so the beat draws nothing.
  // The hub's own upkeep rows wait in a folded section.
  await ui.press({ key: 'fold-upkeep' })
  await ui.press({ key: 'open-modz-mods' })
  const awayDraws = seen.draws
  await clock.advance(2 * MINUTE)
  expect(seen.draws).toBe(awayDraws)
  await $.command.run({ command: 'modz', args: '' })

  // The agents are done: the card comes without lines and the beat stops.
  await say($, 'agents', { pane: 'agents', detail: '', tone: 'idle', at: 2 })
  expect(await texts(ui)).not.toContain('testleri yaz · 3 dk')
  const restDraws = seen.draws
  await clock.advance(2 * MINUTE)
  expect(seen.draws).toBe(restDraws)
})

test('with only the hub installed it says so and leads to the install lines', { timeoutMs: 20_000 }, async ($: any, on: any) => {
  const world = stubWorld(on, { enabled: ['modz'] })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })

  expect(await ui.find({ type: 'Text', text: /Şimdilik yalnız bu panel kurulu/ })).toBeDefined()
  // A real button that says where it leads, the same label on every draw.
  expect((await ui.find({ key: 'add-mods' }))?.props).toMatchObject({ label: 'Kurulacak modları gör', variant: 'primary' })
  await ui.press({ key: 'add-mods' })
  expect(world.up).toEqual(['modz'])
})

test('on first run the welcome comes first and no "calm" line stands above it', { timeoutMs: 30_000 }, async ($: any, on: any) => {
  stubWorld(on, { enabled: ['modz'] })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  for (const surface of ['desktop', 'terminal']) {
    const seen = await texts(await $.ui.mount({ ...PANE, surface }))
    const welcome = seen.findIndex(line => line.startsWith('Şimdilik yalnız bu panel kurulu'))

    expect(welcome).toBeGreaterThan(-1)
    expect(seen.some(line => /^(Sakin|Claude hazır)/.test(line))).toBe(false)
    expect(seen.slice(0, welcome).filter(line => line !== 'modz' && line !== '')).toEqual([])
  }
})

test('an idle hub with a mod installed says Claude is ready', { timeoutMs: 20_000 }, async ($: any, on: any) => {
  stubWorld(on, { enabled: ['modz', 'test-badge'] })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const seen = await texts(await $.ui.mount({ ...PANE, surface: 'desktop' }))

  expect(seen).toContain('Claude hazır')
  expect(seen).toContain('▸')
})

test('the hub\'s own upkeep rows do not hide the first-run line', () => {
  const view = (panes: string[]) => ({ isEditing: false, hidden: [], rows: panes.map(pane => ({ entry: { pane } })) }) as unknown as HubView

  expect(isFirstRun(view(['modz-mods', 'modz-updates', 'modz-weight']))).toBe(true)
  expect(isFirstRun(view(['modz-mods', 'tests']))).toBe(false)
})

test('desktop: with nothing running but a row waiting, no "calm" line contradicts it', { timeoutMs: 20_000, plugins: reporters }, async ($: any, on: any) => {
  stubWorld(on, { enabled: ['modz', 'test-badge'] })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  await say($, 'tests', tests)
  const seen = await texts(await $.ui.mount({ ...PANE, surface: 'desktop' }))

  expect(seen).toContain('Seni bekleyenler')
  expect(seen).not.toContain('Claude hazır')
  expect(seen).not.toContain('Şu an')
})

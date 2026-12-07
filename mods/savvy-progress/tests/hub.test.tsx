import { expect } from 'claude-code/testing'
import type { CommandRunInput } from 'claude-code'

import { HEARTBEAT_MS, SCAN_MS } from '../hooks/chats'
import { hubDetailOf, isOwnOpen } from '../hooks/hub'
import type { JobView } from '../hooks/job'
import { setLang } from '../hooks/i18n'
import { test, SECOND, finish, prompt, setup, spawn, tool } from './fixtures'

// The MODZ data path (DESIGN.md §9): the hub card this mod keeps, and the hub's open request.

const TASKS = [1, 2, 3, 4].map(n => ({ title: `Task ${n}`, tier: 'medium' }))

// A stand-in for the MODZ hub: it reads this mod's card and writes the open request, as the hub does.
const HUB_STAND_IN = {
  name: 'modz',
  register(on: any) {
    on('command.run', { command: 'hub-card' }, async ($: any) => {
      const read = await $.state.get({ plugin: 'savvy-progress', key: 'hub' })
      return { text: JSON.stringify(read) }
    })
    on('command.run', { command: 'hub-open' }, async ($: any, e: any) => {
      await $.state.set({ plugin: 'modz', key: 'open' }, { pane: e.args, at: Date.now() })
      return { text: 'ok' }
    })
    on('command.run', { command: 'hub-on' }, async ($: any) => {
      await $.state.set({ plugin: 'modz', key: 'isOn' }, true)
      return { text: 'ok' }
    })
    on('command.run', { command: 'hub-stage' }, async ($: any, e: any) => {
      await $.state.set({ plugin: 'modz', key: 'stage' }, { pane: e.args, at: Date.now() })
      return { text: 'ok' }
    })
  },
}
const WITH_HUB = { plugins: [HUB_STAND_IN] }

const reading = async ($: any) => JSON.parse((await $.command.run({ command: 'hub-card', args: '' })).text)
const card = async ($: any) => (await reading($)).value
const openFromHub = ($: any, pane: string) => $.command.run({ command: 'hub-open', args: pane })
const stageFromHub = ($: any, pane: string) => $.command.run({ command: 'hub-stage', args: pane })

// A slash command as the person types it.
const run = (command: string, args = ''): CommandRunInput => ({ command, args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } })

test('the card stands from session start: idle, nothing to say', WITH_HUB, async ($, on) => {
  await setup($, on)
  expect(await card($)).toMatchObject({ pane: 'agents', detail: '', tone: 'idle' })
})

test('the card lists the running agents for the hub: each one\'s task and start, a few shown and the rest counted', WITH_HUB, async ($, on) => {
  await setup($, on)
  for (const task of ['Task 1', 'Task 2', 'Task 3', 'Task 4', 'Task 5']) await spawn($, task)
  const live = (await card($)).live

  // The newest first: what was handed out last is what the person asks about.
  expect(live.lines.map((line: any) => line.label)).toEqual(['Task 5', 'Task 4', 'Task 3'])
  expect(live.lines.every((line: any) => typeof line.since === 'number' && line.value === undefined)).toBe(true)
  expect(live.more).toBe(2)

  for (const id of ['a1', 'a2', 'a3']) await finish($, id)
  expect((await card($)).live).toEqual({ lines: [expect.objectContaining({ label: 'Task 5' }), expect.objectContaining({ label: 'Task 4' })] })
  for (const id of ['a4', 'a5']) await finish($, id)
  expect((await card($)).live).toBeUndefined()
})

test('an agent the engine\'s own list says is done leaves the card on the first beat past its own latest event', WITH_HUB, async ($, on) => {
  const { world, clock } = await setup($, on)
  await spawn($, 'Task 1')
  expect((await card($)).live.lines).toHaveLength(1)
  world.roster.push({ id: 'a1', type: 'general-purpose', description: 'Task 1', status: 'completed' })
  await clock.advance(3 * SECOND)

  expect((await card($)).live).toBeUndefined()
})

test('a running clock alone never rewrites the card: it is written when its words change', WITH_HUB, async ($, on) => {
  const { clock } = await setup($, on)
  await spawn($, 'Task 1')
  const { at } = await card($)
  await clock.advance(30 * SECOND)

  expect((await card($)).at).toBe(at)
})

test('a reported flow reads "Görevler 3/4 · 2 ajan" while two agents run, then how many helpers ended and the last one', WITH_HUB, async ($, on) => {
  await setup($, on)
  await tool($, { tool: 'mcp__savvy-progress__progress', title: 'Launch kit', tasks: TASKS, phase: 'delegate' })
  await spawn($, 'Task 3')
  await spawn($, 'Task 4')
  await tool($, { tool: 'mcp__savvy-progress__progress', done: 2 })
  expect(await card($)).toMatchObject({ detail: 'Görevler 2/4 · 2 yardımcı ajan çalışıyor', tone: 'live' })
  await finish($, 'a1')
  await tool($, { tool: 'mcp__savvy-progress__progress', done: 3 })
  expect(await card($)).toMatchObject({ detail: 'Görevler 3/4 · 1 yardımcı ajan çalışıyor', tone: 'live' })
  await finish($, 'a2')
  await tool($, { tool: 'mcp__savvy-progress__progress', done: 4, finished: true })
  expect(await card($)).toMatchObject({ detail: '2 yardımcı bitti · sonuncusu: Task 4', tone: 'ok' })
})

test('a job that ended with a failure turns the card amber', WITH_HUB, async ($, on) => {
  await setup($, on)
  await spawn($, 'One')
  await finish($, 'a1', 'error')
  expect(await card($)).toMatchObject({ detail: '1 başarısız · sonuncusu: One', tone: 'warn' })
})

test('the card is not written again while what it says holds', WITH_HUB, async ($, on) => {
  const { clock } = await setup($, on)
  await spawn($, 'One')
  const before = await reading($)
  await clock.advance(5 * SECOND)
  await tool($, { tool: 'Read', file_path: '/w/a.ts', agentId: 'a1' })
  const after = await reading($)
  expect(after.version).toBe(before.version)
  expect(after.value).toEqual(before.value)
})

test("the hub's open request opens the Ajanlar pane, and only for its own key", WITH_HUB, async ($, on) => {
  const { world } = await setup($, on)
  await openFromHub($, 'files')
  expect(world.opened).toEqual([])
  await openFromHub($, 'agents')
  await openFromHub($, 'agents')
  // Open, never toggle: a second request leaves it open.
  expect(world.opened).toEqual(['savvy-agents', 'savvy-agents'])
  expect(world.closed).toEqual([])
})

test('with the hub on the opened pane reports itself shown, and steps aside when another pane takes the panel', WITH_HUB, async ($, on) => {
  const shown: unknown[] = []
  on('state.set', { plugin: 'savvy-progress', key: 'shown' }, (_: any, e: any, next: any) => (shown.push(e.value?.pane), next(e)))
  const { world } = await setup($, on)
  await openFromHub($, 'agents')
  // The hub is off: nothing to step aside for.
  expect(shown).toEqual([])
  await $.command.run(run('hub-on'))
  await openFromHub($, 'agents')
  expect(shown).toEqual(['agents'])
  await stageFromHub($, 'agents')
  expect(world.closed).toEqual([])
  await stageFromHub($, 'files')
  expect(world.closed).toEqual(['savvy-agents'])
})

const backOnDesktop = async ($: any, world: any) => {
  // The app restarted: the session resumes with no panes up.
  world.panes = []
  world.opened.length = 0
  await $.session.attach({ surface: 'desktop', clientId: 'desktop:default' })
}

test('a desktop that comes back gets the pane again only if it was open when the session stopped', WITH_HUB, async ($, on) => {
  on('session.attach', (_: any, e: any) => ({ clientId: e.clientId }))
  const { world, clock } = await setup($, on)
  await $.command.run(run('hub-on'))
  await $.session.attach({ surface: 'desktop', clientId: 'desktop:default' })
  await openFromHub($, 'agents')
  await clock.advance(SCAN_MS)
  // The hub writes the stage back to itself on every start, so the stage must not decide.
  world.panes = []
  await backOnDesktop($, world)
  expect(world.opened).toEqual(['savvy-agents'])

  // Moved on, or the tab's cross: the watch sees it gone and the pane stays closed next time.
  await stageFromHub($, 'files')
  await clock.advance(SCAN_MS)
  await backOnDesktop($, world)
  expect(world.opened).toEqual([])
})

const waitingElsewhere = (at: number) => ({ project: 'shop', title: 'Fix checkout', state: 'waiting', since: 0, at })

test('a chat elsewhere adds itself to the card while it waits or works, and leaves once idle', WITH_HUB, async ($, on) => {
  const { world, clock } = await setup($, on, { store: { 'sessions/S2': waitingElsewhere(0) } })
  expect(await card($)).toMatchObject({ detail: '1 sohbet bekliyor', tone: 'idle' })
  world.store.set('sessions/S2', { ...waitingElsewhere(HEARTBEAT_MS), state: 'working' })
  await clock.advance(HEARTBEAT_MS)
  expect(await card($)).toMatchObject({ detail: '1 sohbet çalışıyor', tone: 'live' })
  world.store.set('sessions/S2', { ...waitingElsewhere(2 * HEARTBEAT_MS), state: 'idle' })
  await clock.advance(HEARTBEAT_MS)
  expect(await card($)).toMatchObject({ detail: '', tone: 'idle' })
})

test('beside a job the waiting chats keep their words, every part said once and whole (the hub wraps it)', WITH_HUB, async ($, on) => {
  await setup($, on, { store: { 'sessions/S2': waitingElsewhere(0), 'sessions/S3': waitingElsewhere(0) } })
  await tool($, { tool: 'mcp__savvy-progress__progress', title: 'Launch kit', tasks: TASKS, phase: 'delegate' })
  await spawn($, 'Task 3')
  await spawn($, 'Task 4')
  await tool($, { tool: 'mcp__savvy-progress__progress', done: 2 })
  const { detail } = await card($)
  expect(detail).toBe('Görevler 2/4 · 2 yardımcı ajan çalışıyor · 2 sohbet bekliyor')
})

test('only a request naming "agents" is ours', () => {
  expect(isOwnOpen({ pane: 'agents', at: 1 })).toBe(true)
  expect(isOwnOpen({ pane: 'progress', at: 1 })).toBe(false)
  expect(isOwnOpen(undefined)).toBe(false)
  expect(isOwnOpen('agents')).toBe(false)
})

test('agents on their own say each number once, with its verb: running, done, failed', () => {
  setLang('tr')
  const view = { source: 'agents', isFinished: false, label: "3 yardımcı ajandan 1'i çalışıyor, 1'i bitti, 1'i başarısız", done: 2, failed: 1, active: 1 } as unknown as JobView
  expect(hubDetailOf(view, 1)).toBe('1 yardımcı ajan çalışıyor · 1 bitti · 1 başarısız')
  expect(hubDetailOf({ ...view, failed: 0 }, 1)).toBe('1 yardımcı ajan çalışıyor · 2 bitti')
  expect(hubDetailOf({ ...view, done: 0, failed: 0, active: 3 }, 3)).toBe('3 yardımcı ajan çalışıyor')
})

// One model request of the main loop: no agentId names it, so the chat itself is at work.
async function mainStep($: any) {
  const stream = $.turn.step({ turnId: 'main-1', index: 0, model: 'claude-opus-5-5', messageCount: 1 })
  let step = await stream.next()
  while (step.done !== true) step = await stream.next()
}

test('the Agents row speaks of the helpers, never of this chat\'s own command, while they work and once all are done', WITH_HUB, async ($, on) => {
  const { clock } = await setup($, on)
  await prompt($, 'Fix the login bug')
  await mainStep($)
  await tool($, { tool: 'Bash', command: 'cd /w && npm test' })
  await spawn($, 'Survey the tests')
  await clock.advance(SECOND)
  await spawn($, 'Fix the header')
  const working = await card($)
  // How many work, then each one's task, the newest first; the chat's own "Testleri çalıştırıyor" is not here.
  expect(working.detail).toMatch(/^2 yardımcı ajan çalışıyor/)
  expect(working.live.lines.map((line: any) => line.label)).toEqual(['Fix the header', 'Survey the tests'])

  await clock.advance(SECOND)
  await finish($, 'a2')
  await clock.advance(SECOND)
  await finish($, 'a1')
  const ended = await card($)
  expect(ended.detail).toMatch(/^2 yardımcı bitti · sonuncusu: Survey the tests/)
  expect(ended.live).toBeUndefined()
  expect(JSON.stringify(ended)).not.toContain('Testleri')
})

test('a report that says done while a helper still works counts no helper as ended', WITH_HUB, async ($, on) => {
  await setup($, on)
  await tool($, { tool: 'mcp__savvy-progress__progress', title: 'Launch kit', tasks: TASKS, phase: 'delegate' })
  await spawn($, 'Task 3')
  await tool($, { tool: 'mcp__savvy-progress__progress', done: 4, finished: true })
  expect((await card($)).detail).not.toContain('yardımcı bitti')
})

test('a helper that failed is counted apart, and a row with none ended says no "0 bitti"', () => {
  setLang('tr')
  const view = { source: 'agents', isFinished: true, label: 'Bitti · 1 başarısız', done: 2, failed: 1, active: 0 } as unknown as JobView
  const helper = (id: string, status: string, description: string, endedAt: number) =>
    ({ id, type: 'general-purpose', description, status, startedAt: 0, endedAt, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 1, round: 1, toolCount: 1 }) as any
  const crew = [helper('a1', 'done', 'Read the logs', 5), helper('a2', 'failed', 'Fix the build', 9)]
  expect(hubDetailOf(view, 0, {}, crew)).toBe('1 yardımcı bitti · 1 başarısız · sonuncusu: Fix the build')
  expect(hubDetailOf(view, 0, {}, [crew[1]])).toBe('1 başarısız · sonuncusu: Fix the build')
  // No helper known: the band's own words, as before.
  expect(hubDetailOf(view, 0)).toBe('Bitti · 1 başarısız')
})

// The hub must draw at once when the panel opens (the owner: "at the speed of light"). In a busy hooks worker every
// await waits its turn, so the first draw reads side by side and never waits on the catalog's twenty files again; the
// catalog is read anew as the hub comes forward, and a changed one redraws it.
import { expect, mock } from 'claude-code/testing'
import { test } from './budget'

import { marketSoon } from '../hooks/market'
import type { Disk } from '../hooks/market'
import { stubWorld } from './world'

declare const setTimeout: (work: () => void, ms: number) => unknown
const SLOW_MS = 50
const HALF_HOUR_MS = 30 * 60_000
const pause = (ms: number) => new Promise<void>(done => setTimeout(done, ms))
const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', surface: 'desktop', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50 } } as const
const FOOTER = { plugin: 'modz', component: 'SessionMode', surface: 'desktop', viewport: { columns: 100, rows: 40 }, props: { modes: [] } } as const

test("the village's four reads all start before any of them answers", async ($: any, on: any) => {
  stubWorld(on)
  const order: string[] = []
  on('state.get', { plugin: 'skins', key: 'prefs' }, () => ({ value: { value: { world: true }, version: 1 } }))
  for (const [plugin, key] of [['savvy-progress', 'self'], ['savvy-progress', 'village'], ['savvy-progress', 'chats'], ['plan-steps', 'tasks']]) {
    on('state.get', { plugin, key }, async () => {
      order.push('asked')
      await pause(SLOW_MS)
      order.push('answered')

      return { value: { value: undefined, version: 1 } }
    })
  }
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount(PANE)
  expect(await ui.find({ type: 'Svg', props: { height: 72 } })).toBeDefined()
  // One after another they would alternate; side by side every ask comes first.
  expect(order.slice(0, 4)).toEqual(['asked', 'asked', 'asked', 'asked'])
})

// A catalog read that takes `ms`, counting the reads that started and the ones that ended.
function slowDisk(ms: number): Disk & { started: number; ended: number } {
  const disk = {
    started: 0,
    ended: 0,
    root: '/nowhere',
    env: { home: async () => undefined, userProfile: async () => undefined, configDir: async () => undefined },
    cwd: async () => '/work',
    settings: async () => ({}),
    realPath: async (path: string) => path,
    read: async () => {
      disk.started += 1
      await pause(ms)
      disk.ended += 1
      throw new Error('no catalog here')
    },
    exists: async () => false,
    write: async () => undefined,
    log: () => undefined,
  }

  return disk as Disk & { started: number; ended: number }
}

test('a stale catalog is handed back before any new read ends, and is read anew behind it', async () => {
  const disk = slowDisk(SLOW_MS)
  const at = 1_000_000_000
  const first = await marketSoon(disk, at)
  const { started, ended } = disk
  await marketSoon(disk, at + HALF_HOUR_MS)
  await pause(SLOW_MS * 3)
  // An open hub is redrawn all day long; the same catalog is not read again for each of those.
  expect(disk.started).toBe(started)
  const again = await marketSoon(disk, at + HALF_HOUR_MS + 1)
  expect(again).toBe(first)
  expect(disk.ended).toBe(ended)
  // The new reading reaches the files a few awaits later.
  await pause(SLOW_MS * 3)
  expect(disk.started).toBeGreaterThan(started)
})

test('the hub coming forward reads the catalog anew, and a changed one reaches the next draw', async ($: any, on: any) => {
  const enabled = ['modz', 'skins']
  stubWorld(on, { enabled, hasOwnClock: true })
  const clock = mock.clock(on)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const hub = await $.ui.mount(PANE)
  expect(await hub.find({ key: 'open-agents' })).toBeUndefined()
  await hub.unmount()
  enabled.push('savvy-progress')
  const footer = await $.ui.mount(FOOTER)
  await footer.press({ key: 'modz-panel' })
  await clock.settle()
  await pause(SLOW_MS)
  expect(await (await $.ui.mount(PANE)).find({ key: 'open-agents' })).toBeDefined()
})

// Stands for hud-pro: asks the hub for its Usage page.
const usageAsker = {
  name: 'hud-pro',
  register(on: any) {
    on('command.run', { command: 'ask-usage' }, async ($: any) => (await $.state.set({ plugin: 'hud-pro', key: 'home' }, { pane: 'usage', at: 2 }), {}))
  },
}

test("the Usage page's reads all start before any of them answers", { plugins: [usageAsker] }, async ($: any, on: any) => {
  stubWorld(on, { hasOwnClock: true })
  const clock = mock.clock(on, { now: 60_000 })
  const order: string[] = []
  for (const key of ['usage', 'history', 'past', 'focus']) {
    on('state.get', { plugin: 'hud-pro', key }, async () => {
      order.push('asked')
      await pause(SLOW_MS)
      order.push('answered')

      return { value: { value: undefined, version: 1 } }
    })
  }
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  await $.command.run({ command: 'ask-usage', args: '' })
  await clock.advance(1)
  order.splice(0)
  const ui = await $.ui.mount(PANE)

  expect(await ui.find({ key: 'modz-home' })).toBeDefined()
  // Eighteen reads one after another made a busy worker wait eighteen turns; side by side every ask comes first.
  expect(order.slice(0, 4)).toEqual(['asked', 'asked', 'asked', 'asked'])
})

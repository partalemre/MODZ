// The hub must draw at once when the panel opens (the owner: "at the speed of light"). In a busy hooks worker every
// await waits its turn, so the first draw reads side by side and never waits on the catalog's twenty files again.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { marketSoon } from '../hooks/market'
import type { Disk } from '../hooks/market'
import { stubWorld } from './world'

const SLOW_MS = 300
declare const setTimeout: (work: () => void, ms: number) => unknown
const pause = (ms: number) => new Promise<void>(done => setTimeout(done, ms))
const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', surface: 'desktop', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50 } } as const

test("the village's four reads go side by side: the hub draws in about one read's time, not four", async ($: any, on: any) => {
  stubWorld(on)
  on('state.get', { plugin: 'skins', key: 'prefs' }, () => ({ value: { value: { world: true }, version: 1 } }))
  for (const [plugin, key] of [['savvy-progress', 'self'], ['savvy-progress', 'agents'], ['savvy-progress', 'chats'], ['plan-steps', 'tasks']]) {
    on('state.get', { plugin, key }, async () => {
      await pause(SLOW_MS)

      return { value: { value: undefined, version: 1 } }
    })
  }
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const started = Date.now()
  const ui = await $.ui.mount(PANE)
  const took = Date.now() - started
  expect(await ui.find({ type: 'Svg', props: { height: 72 } })).toBeDefined()
  // One after another they would take four reads' time at the least.
  expect(took).toBeLessThan(SLOW_MS * 3)
})

// A catalog read that takes `ms` and counts itself.
function slowDisk(ms: number): Disk & { reads: number } {
  const disk = {
    reads: 0,
    root: '/nowhere',
    env: { home: async () => undefined, userProfile: async () => undefined, configDir: async () => undefined },
    cwd: async () => '/work',
    settings: async () => ({}),
    realPath: async (path: string) => path,
    read: async () => {
      disk.reads += 1
      await pause(ms)
      throw new Error('no catalog here')
    },
    exists: async () => false,
    write: async () => undefined,
    log: () => undefined,
  }

  return disk as Disk & { reads: number }
}

test('a stale catalog is handed back at once and read anew behind it', async () => {
  const disk = slowDisk(SLOW_MS)
  const at = 1_000_000_000
  const first = await marketSoon(disk, at)
  const readsBefore = disk.reads
  const started = Date.now()
  const again = await marketSoon(disk, at + 16_000)
  expect(Date.now() - started).toBeLessThan(SLOW_MS / 2)
  expect(again).toBe(first)
  // The new reading reaches the files a few awaits later.
  await pause(SLOW_MS / 3)
  expect(disk.reads).toBeGreaterThan(readsBefore)
})

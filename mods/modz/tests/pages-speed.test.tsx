// The Tests and Restore points pages draw at once when they open: in a busy hooks worker every await waits its turn,
// so each page asks for everything it shows side by side (DESIGN.md §9 "Hızlı açılış").
import { expect, mock } from 'claude-code/testing'
import { test } from './budget'

import { stubWorld } from './world'

declare const setTimeout: (work: () => void, ms: number) => unknown
const SLOW_MS = 30
const pause = (ms: number) => new Promise<void>(done => setTimeout(done, ms))
const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', surface: 'desktop', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50 } } as const

// Stand-ins for test-badge and checkpoint: each asks the hub for its page. Spelled out: the engine reads literal refs.
const ASKERS = {
  tests: { name: 'test-badge', register(on: any) { on('command.run', { command: 'ask' }, async ($: any) => (await $.state.set({ plugin: 'test-badge', key: 'home' }, { pane: 'tests', at: 2 }), {})) } },
  checkpoints: { name: 'checkpoint', register(on: any) { on('command.run', { command: 'ask' }, async ($: any) => (await $.state.set({ plugin: 'checkpoint', key: 'home' }, { pane: 'checkpoints', at: 2 }), {})) } },
}
const KEYS = { tests: { plugin: 'test-badge', keys: ['badge', 'filter', 'theme', 'ci', 'commands'] }, checkpoints: { plugin: 'checkpoint', keys: ['view', 'meta', 'theme'] } }

for (const page of ['tests', 'checkpoints'] as const) {
  test(`the ${page} page asks for all it shows before any answer comes`, { timeoutMs: 20_000, plugins: [ASKERS[page]] }, async ($: any, on: any) => {
    stubWorld(on, { hasOwnClock: true })
    const clock = mock.clock(on, { now: 60_000 })
    const order: string[] = []
    const { plugin, keys } = KEYS[page]
    for (const key of keys) {
      on('state.get', { plugin, key }, async () => {
        order.push('asked')
        await pause(SLOW_MS)
        order.push('answered')

        return { value: { value: undefined, version: 1 } }
      })
    }
    await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
    await $.command.run({ command: 'ask', args: '' })
    await clock.advance(1)
    order.length = 0
    const ui = await $.ui.mount(PANE)

    expect(await ui.find({ key: 'modz-home' })).toBeDefined()
    // One after another they would alternate; side by side every ask comes first.
    expect(order.slice(0, keys.length)).toEqual(keys.map(() => 'asked'))
  })
}

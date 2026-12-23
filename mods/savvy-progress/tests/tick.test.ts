import { expect } from 'claude-code/testing'

import { SECOND, finish, modelStep, setup, spawn, test } from './fixtures'

// The beat that folds the engine's agent list in: a look a second only while a helper is at work.

test('idle, the beat looks every 5 seconds; the write that starts a helper turns it to every second, its end back', async ($: any, on: any) => {
  const { clock, world } = await setup($, on)
  const asksIn = async (ms: number) => {
    const before = world.rosterAsks
    await clock.advance(ms)
    return world.rosterAsks - before
  }
  expect(await asksIn(30 * SECOND)).toBe(6)
  await spawn($, 'Work')
  await modelStep($, 'a1')
  expect(await asksIn(10 * SECOND)).toBe(10)
  await finish($, 'a1')
  await clock.advance(5 * SECOND)
  expect(await asksIn(30 * SECOND)).toBe(6)
})

const LISTENER = {
  name: 'listener',
  register(on: any) {
    let reads = 0
    on('state.get', { plugin: 'savvy-progress', key: 'agents' }, (_: any, e: any, next: any) => ((reads += 1), next(e)))
    on('command.run', { command: 'reads' }, () => ({ text: String(reads) }))
  },
}

test('an idle chat reads the whole agents list out of the store once at most, however long it stands', { plugins: [LISTENER] }, async ($: any, on: any) => {
  const { clock } = await setup($, on)
  await spawn($, 'Work')
  await finish($, 'a1')
  const reads = async () => Number((await $.command.run({ command: 'reads', args: '' })).text)
  const before = await reads()
  await clock.advance(120 * SECOND)
  expect((await reads()) - before).toBe(0)
})

import { expect } from 'claude-code/testing'

import { HEARTBEAT_MS, READ_MS, SCAN_MS } from '../hooks/chats'
import { CALM_LOOKS, REST_EVERY, pacer, stir } from '../hooks/rest'
import { test, setup } from './fixtures'

const made = (due: () => boolean, looks: number): number => Array.from({ length: looks }, due).filter(Boolean).length

test('a still chat looks every time for five minutes, then once in half a minute, until something happens', () => {
  const due = pacer()
  expect(made(due, CALM_LOOKS)).toBe(CALM_LOOKS)
  expect(made(due, 10 * REST_EVERY)).toBe(10)
  stir()
  expect(made(due, CALM_LOOKS)).toBe(CALM_LOOKS)
})

test('what is on screen or at work keeps every look', () => {
  let isShown = true
  const due = pacer(() => isShown)
  expect(made(due, 5 * CALM_LOOKS)).toBe(5 * CALM_LOOKS)
  isShown = false
  expect(made(due, 2 * CALM_LOOKS)).toBeLessThan(2 * CALM_LOOKS)
})

const READER = {
  name: 'reader',
  register(on: any) {
    on('command.run', { command: 'read-agents' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'agents' })).value ?? []) }))
  },
}

test('at rest a helper only the engine knows still shows within half a minute', { plugins: [READER] }, async ($, on) => {
  const { world, clock } = await setup($, on)
  const ids = async () => JSON.parse((await $.command.run({ command: 'read-agents', args: '' } as never)).text as string).map((one: any) => one.id)
  await clock.advance((CALM_LOOKS + REST_EVERY) * SCAN_MS)
  world.roster.push({ id: 'x1', type: 'general-purpose', description: 'Elsewhere', status: 'running' })
  await clock.advance(REST_EVERY * SCAN_MS)
  expect(await ids()).toEqual(['x1'])
})

test('a chat at rest keeps its heartbeat and its reading of the others', async ($, on) => {
  const { world, clock } = await setup($, on, { store: { 'sessions/S2': { project: 'shop', title: 'Fix', state: 'idle', since: 0, at: 60 * 60_000 } } })
  await clock.advance((CALM_LOOKS + REST_EVERY) * SCAN_MS)
  world.storeReads.length = 0
  await clock.advance(READ_MS.idle + HEARTBEAT_MS)
  expect(world.storeReads).toContain('sessions/S2')
})

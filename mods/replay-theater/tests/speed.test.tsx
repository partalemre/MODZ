// The pane must come up at once (the owner: "at the speed of light"). In a busy hooks worker every await waits its
// turn, so the pane reads what it draws side by side: one round of reads, never one after another.
import { expect, test } from 'claude-code/testing'

import { newWorld, paneOf, plannedTurn, replayCommand, setup } from './fixtures'

declare const setTimeout: (work: () => void, ms: number) => unknown
declare const console: { log: (text: string) => void }
const SLOW_MS = 20
const pause = (ms: number) => new Promise<void>(done => setTimeout(done, ms))

test('desktop: the replay pane reads what it draws in one round', async ($: any, on: any) => {
  const seen = { isOn: false, asked: 0, rounds: 0, isWaiting: false }
  on('state.get', async (_: any, e: any, next: any) => {
    if (!seen.isOn) return next(e)
    seen.asked += 1
    if (!seen.isWaiting) seen.rounds += 1
    seen.isWaiting = true
    await pause(SLOW_MS)
    seen.isWaiting = false

    return next(e)
  })
  const world = newWorld()
  const clock = await setup($, on, world)
  await plannedTurn($, world)
  await replayCommand($, clock, '')
  seen.isOn = true
  const started = Date.now()
  const pane = await $.ui.mount(paneOf('desktop'))
  const tree = JSON.stringify(await pane.drawn())
  console.log(`@@SPEED@@replay reads=${seen.asked} rounds=${seen.rounds} ms=${Date.now() - started} chars=${tree.length}`)

  expect(seen.asked).toBeGreaterThan(1)
  expect(seen.rounds).toBe(1)
})

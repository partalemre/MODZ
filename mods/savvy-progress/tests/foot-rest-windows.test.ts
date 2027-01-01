// On Windows the hook draws every beat of the scene itself. A chat left alone costs less and less; the first thing that
// happens in it is drawn at once, and the beats are back at their pace.
import { expect } from 'claude-code/testing'

import { test } from './fixtures'
import { sceneOn } from './foot-fall'

const MINUTE = 60_000

test('rest: the beats thin out while nothing happens, and work after a long rest is drawn at once at its own pace', async () => {
  const scene = sceneOn('windows', 1_000_000)
  await scene.drawn()
  const first = await scene.pass(2 * MINUTE)
  const then = await scene.pass(8 * MINUTE)
  const last = await scene.pass(30 * MINUTE)
  expect([first, then, last]).toEqual([50, 40, 6])

  // The plan's first step starts: drawn with no time passed, whatever beat the rest had asked for.
  await scene.write('plan-steps', 'tasks', [{ subject: 'Draw the shore', status: 'in_progress' }])
  expect(await scene.pass(0)).toBe(1)
  // Lively again: as often as in the first minutes, not at the long rest's pace.
  expect(await scene.pass(MINUTE)).toBeGreaterThan(20)
  await scene.write('savvy-progress', 'crab', { mood: 'working', since: scene.clock.now })
  expect(await scene.pass(0)).toBe(1)
  expect(await scene.pass(MINUTE)).toBeGreaterThan(90)
})

test('rest: what happens between two beats that move the facts last read is drawn at once too', async () => {
  const scene = sceneOn('windows', 9_000_000)
  await scene.drawn()
  for (let beat = 0; beat < 5; beat += 1) {
    expect([beat, await scene.pass(2400)]).toEqual([beat, 1])
    await scene.write('plan-steps', 'tasks', [{ subject: `Step ${beat}`, status: 'pending' }])
    expect([beat, await scene.pass(0)]).toEqual([beat, 1])
  }
})

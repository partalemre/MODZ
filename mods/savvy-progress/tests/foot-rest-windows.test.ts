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
  // With a plan the session's crab walks to its place first.
  await scene.write('plan-steps', 'tasks', [{ subject: 'Step', status: 'pending' }])
  expect(await scene.pass(0)).toBe(1)
  const walk = await scene.pass(3600)
  expect([walk > 3, walk < 18]).toEqual([true, true])
  for (let beat = 0; beat < 5; beat += 1) {
    expect([beat, await scene.pass(2400)]).toEqual([beat, 1])
    await scene.write('plan-steps', 'tasks', [{ subject: `Step ${beat}`, status: 'pending' }])
    expect([beat, await scene.pass(0)]).toEqual([beat, 1])
  }
})

test('walk: with no Client the hook draws the way in short beats, and is back at its own pace once the crab is there', async () => {
  const plan = (at: number) => [0, 1, 2, 3].map(i => ({ subject: `Step ${i}`, status: i < at ? 'completed' : i === at ? 'in_progress' : 'pending' }))
  const scene = sceneOn('windows', 50_000_000)
  await scene.write('plan-steps', 'tasks', plan(0))
  await scene.drawn()
  await scene.pass(6000)
  await scene.write('plan-steps', 'tasks', plan(1))
  const walking = await scene.pass(2000)
  expect([walking > 6, walking < 14]).toEqual([true, true])
  await scene.pass(3000)
  expect(await scene.pass(6000)).toBeLessThan(12)
})

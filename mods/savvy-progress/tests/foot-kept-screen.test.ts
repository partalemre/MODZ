// A Windows laptop whose scout Client came once: the next session draws for that screen from its first drawing on,
// with no Client at all. Before, it was drawn for 100 % until the scout came, and for good where it never did.
import { expect } from 'claude-code/testing'

import { screenScale } from '../hooks/foot-grain'
import { test } from './fixtures'
import { sceneOn } from './foot-fall'

test('screen: the one a session before was told of is drawn for at once, and a newly told one is kept', async () => {
  const kept: Record<string, unknown> = { 'foot-screen': { cell: 7.15, scale: 1.25 } }
  const scene = sceneOn('windows', 1_000_000, kept)
  await scene.drawn()
  expect(screenScale()).toBe(1.25)

  await scene.alive()
  await scene.drawn()
  expect(screenScale()).toBe(2)
  expect(kept['foot-screen']).toEqual({ cell: 7.15, scale: 2 })
})

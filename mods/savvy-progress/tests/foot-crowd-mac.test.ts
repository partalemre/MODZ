import { expect } from 'claude-code/testing'

import { test } from './fixtures'
import { crowdDrawn } from './foot-crowd'

test('crowd: where Clients move the scene it is told of the helpers every other second, not at each of their writes', async () => {
  expect(await crowdDrawn('macos')).toBeLessThan(25)
})

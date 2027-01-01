import { expect } from 'claude-code/testing'

import { test } from './fixtures'
import { crowdDrawn } from './foot-crowd'

test('crowd: where the hook moves the scene the helpers\' writes add no drawing to its beats', async () => {
  expect(await crowdDrawn('windows')).toBeLessThan(60)
})

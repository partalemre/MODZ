import { expect, test } from 'claude-code/testing'

import { costumeFor, crab, lookAt } from '../hooks/crabs'

// Rule G: no crab in the film is a bare shell. One with no job of its own wears the everyday outfit.
const BEANIE = '#F2727F'
const DUNGAREES = '#2464A0'
const MUG = '#6B3E1F'

test('a crab with no job of its own wears the everyday beanie, dungarees and mug', () => {
  for (const costume of ['other', 'no-such-costume']) {
    const drawn = crab(0, 0, { costume, look: lookAt(0), scale: 1 })
    for (const colour of [BEANIE, DUNGAREES, MUG]) expect(drawn).toContain(`fill="${colour}"`)
  }
})

test('every costume the ranking hands out is dressed', () => {
  const bareRects = 10
  for (let rank = 0; rank < 6; rank++) {
    const drawn = crab(0, 0, { costume: costumeFor('general-purpose', rank), look: lookAt(rank), scale: 1 })
    expect(drawn.split('<rect').length - 1).toBeGreaterThan(bareRects)
  }
})

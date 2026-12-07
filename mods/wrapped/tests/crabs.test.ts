import { expect, test } from 'claude-code/testing'

import { costumeFor, crab, lookAt } from '../hooks/crabs'
import { agentCrab } from '../hooks/film-parts'
import { parseOutput } from '../hooks/scan'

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

// Every agent is its model family's creature, as beside the chat; a model of no known family is the plain crab.
const AT = { x: 0, y: 0, scale: 1, step: 0 }
const FAMILIES = ['fable', 'mythos', 'opus', 'sonnet', 'haiku'] as const

test('an agent is drawn as the creature its model names, under the same costume', () => {
  const plain = agentCrab({ type: 'general-purpose' }, 0, AT)
  const drawn = FAMILIES.map(kind => agentCrab({ type: 'general-purpose', model: `claude-${kind}-5` }, 0, AT))
  FAMILIES.forEach((kind, k) => expect(drawn[k]).toBe(crab(0, 0, { costume: costumeFor('general-purpose', 0), look: { ...lookAt(0), kind }, scale: 1, step: 0 })))
  expect(new Set([plain, ...drawn]).size).toBe(FAMILIES.length + 1)
})

test('a model of no known family, or none read, is the plain crab', () => {
  const plain = agentCrab({ type: 'general-purpose' }, 0, AT)
  expect(agentCrab({ type: 'general-purpose', model: 'gpt-5' }, 0, AT)).toBe(plain)
  expect(agentCrab(undefined, 0, AT)).toBe(agentCrab({ type: 'agent' }, 0, AT))
})

test("awk's agent lines carry the model their runs used most; an older line reads without one", () => {
  const raw = parseOutput(['G\tExplore\t1\t0\t5\tclaude-haiku-4-5', 'G\tplan\t1\t0\t5', 'B\tExplore\t1\t5\tlook\tclaude-haiku-4-5'].join('\n'))
  expect(raw.agents.map(agent => agent.model)).toEqual(['claude-haiku-4-5', undefined])
  expect(raw.hardest?.model).toBe('claude-haiku-4-5')
})

import { expect } from 'claude-code/testing'

import { hubLiveOf } from '../hooks/hub'
import { villageSelfOf } from '../hooks/village-self'
import { test } from './fixtures'

// What the MODZ hub reads of this chat must hold still while helpers work: the hub is drawn again whenever a value it
// read is written, and the rows under the pointer flickered when that happened many times a second (2026-12-07).

const run = (more: Record<string, unknown>) =>
  ({ id: 'h1', type: 'general-purpose', description: 'Testleri çalıştır', model: 'claude-opus-5-5', status: 'running', startedAt: 1, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 1, round: 1, toolCount: 1, ...more }) as any

test('the village sees a helper by its name and task, the same while its cost, tokens and steps move', () => {
  const early = villageSelfOf([run({})])
  const later = villageSelfOf([run({ costUsd: 4.37, tokens: 90_000, steps: 40, toolCount: 61, contextTokens: 5_000 })])

  expect(early.helpers).toHaveLength(1)
  expect(early.helpers[0]?.title).toBe('Testleri çalıştır')
  expect(Object.keys(early.helpers[0] ?? {}).sort()).toEqual(['name', 'title'])
  expect(later).toEqual(early)
  expect(villageSelfOf([run({ status: 'done', endedAt: 9 })]).helpers).toEqual([])
})

test("the hub's line carries a cost in whole dollars, from the first one: cents move nothing", () => {
  const valueAt = (costUsd: number) => hubLiveOf([run({ costUsd })], true)?.lines[0]?.value

  expect(valueAt(0.4)).toBeUndefined()
  expect(valueAt(0.99)).toBeUndefined()
  expect(valueAt(1)).toBe('≈$1')
  expect(valueAt(6.24)).toBe('≈$6')
  expect(valueAt(6.99)).toBe(valueAt(6.01))
})

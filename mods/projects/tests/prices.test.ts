import { expect, test } from 'claude-code/testing'

import { usdOf } from '../hooks/prices'

// A million tokens of each kind, every write kept for an hour: input + write + read + output at list price, with
// input half the 1h write. A new release joins this list, and the test fails until prices.ts has its row.
const MILLION = 1e6
const CURRENT: [model: string, usd: number][] = [
  ['claude-fable-5-2', 64.2],
  ['claude-opus-5-6', 32.2],
  ['claude-opus-5-5', 32.2],
  ['claude-sonnet-5-6', 16.1],
  ['claude-sonnet-5-5', 16.1],
]
const all = (model: string) => usdOf({ model, input: MILLION, cacheWrite: MILLION, write1h: MILLION, cacheRead: MILLION, output: MILLION })

test('every model in use is priced from its own row', () => {
  for (const [model, usd] of CURRENT) expect([model, Math.round((all(model) ?? 0) * 100) / 100]).toEqual([model, usd])
})

test('a release the table does not list has no price', () => {
  expect(all('claude-opus-5-9')).toBe(null)
})

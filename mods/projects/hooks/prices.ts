// List prices for the project page's dollar sizes. Copied from mods/cache-tax/hooks/core.ts (PRICES, LONG_PRICES,
// priceOf), the repo's only price table; a mod cannot import another's hooks. Keep the two in step.

// $ per million tokens, [cache read, 1h cache write (2× input), output]. Matched exactly by family and version, so a
// release not listed has no price rather than a neighbour's.
type Price = [number, number, number]

const OPUS_4_5: Price = [0.5, 10, 25]
const OPUS_4: Price = [1.5, 30, 75]
const SONNET_4: Price = [0.3, 6, 15]
const PRICES: Record<string, Price> = {
  'fable-5-2': [0.2, 16, 40],
  'mythos-5-2': [0.2, 16, 40],
  'fable-5-1': [0.25, 20, 50],
  'mythos-5-1': [0.25, 20, 50],
  'fable-5': [1, 20, 50],
  'mythos-5': [1, 20, 50],
  'opus-5-6': [0.2, 8, 20],
  'opus-5-5': [0.2, 8, 20],
  'opus-5': [0.5, 10, 25],
  'sonnet-5-6': [0.1, 4, 10],
  'sonnet-5-5': [0.1, 4, 10],
  'sonnet-5': [0.2, 4, 10],
  'haiku-5-5': [0.01, 0.2, 0.5],
  'opus-4-8': OPUS_4_5,
  'opus-4-7': OPUS_4_5,
  'opus-4-6': OPUS_4_5,
  'opus-4-5': OPUS_4_5,
  'opus-4-1': OPUS_4,
  'opus-4-0': OPUS_4,
  'opus-4': OPUS_4,
  'sonnet-4-6': SONNET_4,
  'sonnet-4-5': SONNET_4,
  'sonnet-4-0': SONNET_4,
  'sonnet-4': SONNET_4,
  'haiku-4-5': [0.1, 2, 5],
  'haiku-3-5': [0.08, 1.6, 4],
}
const FAMILY_VERSION = /(fable|mythos|opus|sonnet|haiku)-(\d{1,2}(?:-\d{1,2})?)(?!\d)/
const LONG_PROMPT_TOKENS = 100000
const LONG_PRICES: Array<[string, number, number, number]> = [['haiku-5-5', 0.05, 1, 2.5]]

const MILLION = 1e6
// Input is half the 1h write price; a 5-minute write is 1.25× input (published multipliers).
const INPUT_SHARE = 0.5
const SHORT_WRITE_SHARE = 0.625

function priceOf(model: string, promptTokens: number): Price | null {
  const m = model.toLowerCase().replace(/[\s.]+/g, '-')
  const found = FAMILY_VERSION.exec(m)
  const key = found ? `${found[1]}-${found[2]}` : m.includes('3-5-haiku') ? 'haiku-3-5' : ''
  const long = promptTokens > LONG_PROMPT_TOKENS ? LONG_PRICES.find(([family]) => family === key) : undefined

  return long ? [long[1], long[2], long[3]] : PRICES[key] ?? null
}

/** One answer's usage as the transcript gives it; `write1h` is the part of `cacheWrite` kept for an hour. */
export type Usage = { model: string; input: number; cacheWrite: number; write1h: number; cacheRead: number; output: number }

/** One answer's list-price dollars; null when its model has no known price. */
export function usdOf(usage: Usage): number | null {
  const price = priceOf(usage.model, usage.input + usage.cacheWrite + usage.cacheRead)
  if (price === null) return null
  const [read, write1h, output] = price
  const write5m = Math.max(0, usage.cacheWrite - usage.write1h)

  return (usage.input * write1h * INPUT_SHARE + usage.write1h * write1h + write5m * write1h * SHORT_WRITE_SHARE + usage.cacheRead * read + usage.output * output) / MILLION
}

/** A sum of dollars that stays unknown once one part is. */
export const addUsd = (a: number | null, b: number | null): number | null => (a === null || b === null ? null : a + b)

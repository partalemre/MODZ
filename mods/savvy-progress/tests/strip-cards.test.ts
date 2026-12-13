import { expect } from 'claude-code/testing'
import { test, BAND, pageText, setup } from './fixtures'

import type { AgentRun } from '../types'
import { setLang } from '../hooks/i18n'
import { fmtTokens } from '../hooks/format'
import { roughCost } from '../hooks/strip-crew'
import { helpersOf, tickedOf } from '../hooks/strip-memory'
import { SCENE_H, leadCard, sceneSvg } from '../hooks/strip-scene'
import type { SceneSpec } from '../hooks/strip-scene'

// The strip's scene with its helpers and hover cards: its source holds still while only per-call words, tokens or
// seconds change (the frame reloads on every change), it stays under the engine's size cap, and every card stays
// inside the scene's box.

const NOW = 10 * 3_600_000
const MINUTE = 60_000
const SOURCE_MAX = 131_072
const COLS = { narrow: 60, wide: 140 }
const PX_PER_COL = 8.8

const run = (o: Partial<AgentRun> & { id: string }): AgentRun =>
  ({ type: 'general-purpose', description: 'Run the tests on both engines', model: 'claude-opus-5-5', status: 'running', startedAt: NOW - 12 * MINUTE, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0.42, steps: 1, round: 1, toolCount: 1, lastKind: 'read', ...o }) as AgentRun

const steps = (n: number, at: number) => Array.from({ length: n }, (_, i) => ({ subject: `Step ${i + 1} with a fairly long description of what it does`, status: i < at ? 'completed' : i === at ? 'in_progress' : 'pending' }))

function spec(cols: number, more: Partial<SceneSpec> = {}): SceneSpec {
  const plan = steps(8, 5)
  const step = { subject: plan[5]?.subject ?? '', at: 6, of: 8 }
  const helpers = ['a1', 'a2', 'a3'].map((id, i) => ({ run: run({ id, look: i + 1, planStep: step }), motion: '' as const }))

  return { width: Math.floor(cols * PX_PER_COL), crew: [run({ id: 'main', isMain: true })], mood: 'working', steps: plan, sky: { phase: 'day', at: 0.5 }, helpers, lead: { busyMs: 37 * MINUTE, cost: 4.2, limits: [{ kind: 'seven_day', percent: 70, resetsAt: NOW + 30 * MINUTE * 60, endsAt: NOW + 20 * MINUTE * 60 }] }, now: NOW, ...more }
}

test('the scene keeps its source when only per-call words, tokens or seconds change', () => {
  setLang('en')
  const one = spec(COLS.wide)
  const busy = { ...one, crew: [run({ id: 'main', isMain: true, lastPlain: 'Reading strip.tsx', tokens: 999 })], lead: { ...one.lead, busyMs: 37 * MINUTE + 41_000, cost: 4.21 } }
  expect(sceneSvg(busy).source).toBe(sceneSvg(one).source)
})

test('the busiest scene stays under the engine cap', () => {
  setLang('tr')
  const many = Array.from({ length: 9 }, (_, i) => ({ run: run({ id: `h${i}`, look: i, description: 'x '.repeat(200) }), motion: '' as const }))
  const source = sceneSvg(spec(COLS.wide, { steps: steps(24, 12), helpers: many, sky: { phase: 'night', at: 0.4, weather: 'storm' } })).source
  expect(source.length < SOURCE_MAX).toBe(true)
})

test('every card stays inside the scene, at 60 and at 140 columns', () => {
  setLang('tr')
  for (const cols of [COLS.narrow, COLS.wide]) {
    const width = Math.floor(cols * PX_PER_COL)
    const source = sceneSvg(spec(cols)).source
    const cards = [...source.matchAll(/class="cd cd-[\w-]+" transform="translate\(([\d.-]+),([\d.-]+)\)"><rect class="cbg" width="(\d+)" height="(\d+)"/g)]
    expect(cards.length > 8).toBe(true)
    for (const [, x, y, w, h] of cards) {
      expect(Number(x) >= 0 && Number(x) + Number(w) <= width).toBe(true)
      expect(Number(y) >= 0 && Number(y) + Number(h) <= SCENE_H).toBe(true)
    }
  }
})

test('a helper hops in when it starts and leaves once it ends; the old ones are gone', () => {
  const fresh = run({ id: 'n', startedAt: NOW - 500 })
  const ended = run({ id: 'e', status: 'done', endedAt: NOW - 1000 })
  const long = run({ id: 'o', status: 'done', endedAt: NOW - 10 * MINUTE })
  expect(helpersOf([fresh, ended, long, run({ id: 'w' }), run({ id: 'm', isMain: true })], NOW).map(h => [h.run.id, h.motion])).toEqual([
    ['n', 'arrive'],
    ['e', 'leave'],
    ['w', ''],
  ])
})

test('a step ticks once when it is seen done, never when it was done before the strip looked', () => {
  const plan = [{ subject: 'tick-a', status: 'completed' }, { subject: 'tick-b', status: 'in_progress' }]
  expect(tickedOf(plan, NOW)).toEqual([])
  const moved = [{ subject: 'tick-a', status: 'completed' }, { subject: 'tick-b', status: 'completed' }]
  expect(tickedOf(moved, NOW + 100)).toEqual([1])
  expect(tickedOf(moved, NOW + 10_000)).toEqual([])
})

test('a leaving helper the person stopped says stopped, one that ended on an error says failed', () => {
  setLang('tr')
  const leaving = (o: Partial<AgentRun>) => ({ run: run({ id: 'x', status: 'failed', endedAt: NOW - 1000, ...o }), motion: 'leave' as const })
  const failed = sceneSvg(spec(COLS.wide, { helpers: [leaving({})] })).source
  const stopped = sceneSvg(spec(COLS.wide, { helpers: [leaving({ endReason: 'aborted' })] })).source
  expect(failed.includes('başarısız, ayrılıyor')).toBe(true)
  expect(stopped.includes('durduruldu, ayrılıyor')).toBe(true)
  expect(stopped.includes('başarısız')).toBe(false)
})

test("a helper's card names only a known model and says a cost only for a priced one, never $0.00 while it spends", () => {
  setLang('en')
  const said = (o: Partial<AgentRun>) => sceneSvg(spec(COLS.wide, { helpers: [{ run: run({ id: 'x', ...o }), motion: '' }] })).source
  expect(said({ model: 'inherit' }).includes('inherit')).toBe(false)
  expect(said({ model: '' }).includes(' · —')).toBe(false)
  expect(said({ model: 'some-unpriced-model', costUsd: 0 }).includes('$0.00')).toBe(false)
  expect(roughCost(0.04)).toBe('<$0.10')
  // The card is Svg text: the sign is escaped, never raw markup.
  expect(said({ costUsd: 0.04 }).includes('&lt;$0.10')).toBe(true)
  expect(said({ costUsd: 0.04 }).includes('<$')).toBe(false)
  expect(roughCost(0)).toBe('$0.00')
  expect(fmtTokens(999_500)).toBe('1.0M')
  expect(fmtTokens(999_400)).toBe('999k')
})

// Ledger R135: an engine with no cost ledger (or a failed usage answer) gave "$0" on a friend's computer.
test("the session crab's card says a cost the engine measured, a real zero too, and leaves out one it did not", () => {
  setLang('en')
  const said = (cost: number | null) => leadCard(spec(COLS.wide, { lead: { busyMs: 37 * MINUTE, cost } })).map(line => `${line.label ?? ''} ${line.text}`).join('\n')
  expect(said(4.2)).toContain('Cost $4.20')
  expect(said(0)).toContain('Cost $0.00')
  expect(said(null)).not.toContain('Cost')
  expect(said(null)).not.toContain('$')
})

test("the terminal's strip leaves the cost out when the engine keeps no cost ledger, and says a measured zero", async ($: any, on: any) => {
  const rateLimits = [{ kind: 'seven_day', percentUsed: 30 }]
  await setup($, on, { usage: { cost: undefined, rateLimits } })
  const unknown = await pageText(await $.ui.mount({ ...BAND, surface: 'terminal' }))
  expect(unknown).toContain('token')
  expect(unknown).not.toContain('maliyet')
  expect(unknown).not.toContain('$0')
})

test("the terminal's strip says $0 when the engine measured nothing spent yet", async ($: any, on: any) => {
  await setup($, on, { usage: { cost: { usd: 0 }, rateLimits: [] } })
  expect(await pageText(await $.ui.mount({ ...BAND, surface: 'terminal' }))).toMatch(/maliyet \$0/)
})

import { expect, test } from 'claude-code/testing'

import { contextView } from '../hooks/breakdown'
import { setLang } from '../hooks/lang'
import { memoryOf } from '../hooks/memory'
import { measure } from '../hooks/svg'
import { contextSvg } from '../hooks/svg-context'
import { BAND, PANE, USAGE, start, stubSession } from './stubs'
import { INPUT, MADE } from './usage-fixture'

// The chat's memory says one figure everywhere: /context's own tokens, window and percent once a breakdown is read,
// the tokens alone before; the line above the prompt reads the same percent as the page.

const PX_PER_COLUMN = 9
const CATEGORIES = [
  { name: 'Messages', tokens: 268_800, kind: 'used' },
  { name: 'MCP tools', tokens: 34_700, kind: 'used' },
  { name: 'System tools', tokens: 16_700, kind: 'used' },
  { name: 'System prompt', tokens: 12_600, kind: 'used' },
  { name: 'Skills', tokens: 30_300, kind: 'used' },
  { name: 'Free space', tokens: 303_900, kind: 'free' },
  { name: 'Autocompact buffer', tokens: 33_000, kind: 'buffer' },
].map(row => ({ ...row, color: 'inactive', isDeferred: false }))
const BREAKDOWN = { categories: CATEGORIES, totalTokens: 363_098, rawMaxTokens: 700_000, percentage: 52, isAutoCompactEnabled: false }

test('the figures are /context\'s own: its tokens, window and percent, not the categories summed', () => {
  setLang('tr')
  const memory = memoryOf({ view: contextView(BREAKDOWN as any), context: null })
  expect(memory).toEqual({ tokens: 363_098, window: 700_000, percent: 52 })
})

test('a window of 0 falls back to the bar\'s whole; a window under the count says past 100, as /context does', () => {
  const zero = memoryOf({ view: contextView({ ...BREAKDOWN, rawMaxTokens: 0, percentage: undefined } as any), context: null })
  expect(zero?.window).toBe(700_000)
  expect(zero?.percent).toBe(52)
  const over = memoryOf({ view: contextView({ ...BREAKDOWN, rawMaxTokens: 300_000, percentage: 121 } as any), context: null })
  expect(over).toMatchObject({ window: 300_000, percent: 121 })
})

test('a breakdown read a while ago does not hold the figure back: the newer count stands over its window', () => {
  // Seen on 2026-12-07: the hub's row said 74% from an old breakdown while the page, reading a fresh one, said 92%.
  const stale = contextView({ ...BREAKDOWN, totalTokens: 518_000, percentage: 74 } as any)
  expect(memoryOf({ view: stale, context: { tokens: 643_800, window: 1_000_000 } })).toEqual({ tokens: 643_800, window: 700_000, percent: 92 })
  // After a summary the count falls, and so does the figure.
  expect(memoryOf({ view: stale, context: { tokens: 140_000, window: 1_000_000 } })?.percent).toBe(20)
})

test('before any breakdown the tokens alone are said, with no percent and no size', () => {
  expect(memoryOf({ view: null, context: { tokens: 363_100, window: 1_000_000 } })).toEqual({ tokens: 363_100, window: null, percent: null })
})

const owner = (breakdown: unknown) => ({ ...USAGE, context: { window: 1_000_000, tokens: 363_100, percent: 36, ...(breakdown === null ? {} : { breakdown }) } })

for (const surface of ['desktop', 'terminal'] as const) {
  test(`${surface}: the page and the line above the prompt say one size (the desktop's page what is left of it), never the 1M or its 36%`, async ($, on) => {
    stubSession(on, owner({ ...BREAKDOWN, gridRows: [], model: 'claude-fable-5-2', memoryFiles: [], mcpTools: [], agents: [], maxTokens: 700_000, autocompactSource: 'env', apiUsage: null }))
    await start($, surface)
    const page = JSON.stringify(await (await $.ui.mount({ ...PANE, surface })).drawn())
    const band = JSON.stringify(await (await $.ui.mount({ ...BAND, surface: 'terminal' })).drawn())

    expect(page).toContain('363,1k / 700k')
    expect(page).toContain(surface === 'desktop' ? '%48' : '%52')
    for (const drawn of [page, band]) {
      expect(drawn).not.toContain('1M')
      expect(drawn).not.toContain('%36')
    }
    expect(band).toContain('%52')
  })

  test(`${surface}: with no breakdown the memory says its tokens alone, and the line above the prompt no percent`, async ($, on) => {
    stubSession(on, owner(null))
    await start($, surface)
    const page = JSON.stringify(await (await $.ui.mount({ ...PANE, surface })).drawn())
    const band = JSON.stringify(await (await $.ui.mount({ ...BAND, surface: 'terminal' })).drawn())

    expect(page).toContain('363,1k')
    expect(page).not.toContain('1M')
    expect(page).not.toContain('%36')
    expect(band).not.toContain('%36')
  })
}

// The legend's entries, each with where it starts and its words, as svg-context.ts lays them.
function legendOf(source: string) {
  return [...source.matchAll(/<text x="([\d.]+)" y="([\d.]+)" font-size="([\d.]+)"><tspan class="f-mid">([^<]*)<\/tspan><tspan class="f-hi num">([^<]*)<\/tspan>/g)].map(match => ({
    x: Number(match[1]), y: Number(match[2]), size: Number(match[3]), label: match[4] ?? '', value: match[5] ?? '',
  }))
}

for (const lang of ['tr', 'en'] as const) {
  for (const columns of [34, 50, 80]) {
    test(`memory legend at ${columns} columns (${lang}): no entry runs past the edge or into the next`, () => {
      setLang(lang)
      const width = columns * PX_PER_COLUMN
      const view = contextView(BREAKDOWN as any)
      const source = contextSvg({ view, turns: [], forecast: '', meta: '363,1k / 700k', width, value: '%52', tone: 'neutral' }).source
      const entries = legendOf(source)
      expect(entries.length).toBe(view?.segments.length)
      for (const entry of entries) {
        const right = entry.x + measure(entry.label, entry.size) + measure(entry.value, entry.size, true)
        expect(right).toBeLessThanOrEqual(width)
        for (const next of entries.filter(other => other.y === entry.y && other.x > entry.x)) expect(right).toBeLessThanOrEqual(next.x)
      }
    })
  }
}

// The hub's preview data (modz tests/usage-fixture.ts) is made from this; it must still be what the function makes.
for (const lang of ['tr', 'en'] as const) {
  test(`the preview fixture is this mod's own memory view, field by field (${lang})`, () => {
    setLang(lang)
    expect(contextView(INPUT as any)).toEqual(MADE[lang] as any)
  })
}

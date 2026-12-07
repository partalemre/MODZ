import { expect, test } from 'claude-code/testing'

import { setLang } from '../hooks/lang'
import { allowanceOf } from '../hooks/pace-section'
import { isSection } from '../hooks/sections'
import { measure } from '../hooks/svg'
import { pastSvg } from '../hooks/svg-past'
import { MS_PER_HOUR, PANE, USAGE, start, stubSession } from './stubs'

// The Usage view's redesign: one verdict under the allowance, one true size for the memory, folds whose button never
// changes its label, rows another mod publishes with commands to copy, and a history whose labels never run together.

const PX_PER_COLUMN = 9
const RESET = new Date(94 * MS_PER_HOUR).toISOString()
const week = (percent: number) => ({ id: 'seven_day', label: 'week', percent, resetsAt: RESET })

test('the verdict says the allowance lasts, or in the warning tone when it runs out first, or that it is used up', () => {
  setLang('tr')
  const lasts = allowanceOf({ pace: { gauge: week(10), readings: 9, perHour: 0.1, fullAt: null }, shares: [], nowMs: 0 })
  expect(lasts?.verdict).toMatch(/^Bu hızla haftalık hak yenilenene kadar yetiyor \(.+\)$/)
  expect(lasts?.tone).toBe('neutral')
  const short = allowanceOf({ pace: { gauge: week(80), readings: 9, perHour: 2, fullAt: 10 * MS_PER_HOUR }, shares: [], nowMs: 0 })
  expect(short?.verdict).toMatch(/^Bu hızla haftalık hak yetmeyecek: yaklaşık .+ biter \(yenilenme .+\)$/)
  expect(short?.tone).toBe('warn')
  expect(allowanceOf({ pace: { gauge: week(100), readings: 9, perHour: 2, fullAt: null }, shares: [], nowMs: 0 })).toMatchObject({ tone: 'danger', verdict: expect.stringMatching(/^Haftalık hak doldu; yenilenme /) })
  setLang('en')
  expect(allowanceOf({ pace: { gauge: week(10), readings: 9, perHour: 0.1, fullAt: null }, shares: [], nowMs: 0 })?.verdict).toMatch(/^At this pace the weekly allowance lasts until it refills \(/)
  expect(allowanceOf({ pace: null, shares: [], nowMs: 0 })).toBeNull()
  // A full window whose reset has passed kept the week before's reading: no red "used up" on it.
  const refilled = allowanceOf({ pace: { gauge: week(100), readings: 0, perHour: null, fullAt: null }, shares: [], nowMs: 95 * MS_PER_HOUR })
  expect(refilled?.tone).toBe('neutral')
  expect(refilled?.verdict).not.toMatch(/used up/)
})

// The owner's chat: a long-window model (1M) whose chat works in a 700k compaction window, 363.1k of it used.
const BIG = {
  ...USAGE,
  context: {
    window: 1_000_000,
    tokens: 363_100,
    percent: 36,
    breakdown: {
      categories: [
        { name: 'Messages', tokens: 268_800, color: 'purple', isDeferred: false, kind: 'used' },
        { name: 'MCP tools', tokens: 34_700, color: 'permission', isDeferred: false, kind: 'used' },
        { name: 'System tools', tokens: 16_700, color: 'inactive', isDeferred: false, kind: 'used' },
        { name: 'System prompt', tokens: 12_600, color: 'promptBorder', isDeferred: false, kind: 'used' },
        { name: 'Skills', tokens: 30_300, color: 'warning', isDeferred: false, kind: 'used' },
        { name: 'Free space', tokens: 303_900, color: 'promptBorder', isDeferred: false, kind: 'free' },
        { name: 'Autocompact buffer', tokens: 33_000, color: 'inactive', isDeferred: false, kind: 'buffer' },
      ],
      totalTokens: 363_100,
      maxTokens: 700_000,
      rawMaxTokens: 700_000,
      autocompactSource: 'env',
      percentage: 52,
      gridRows: [],
      model: 'claude-fable-5-2',
      memoryFiles: [],
      mcpTools: [],
      agents: [],
      isAutoCompactEnabled: true,
      apiUsage: null,
    },
  },
}

for (const surface of ['desktop', 'terminal'] as const) {
  test(`${surface}: the memory says one size, the chat's own 700k, and its percent of it; never the model's 1M`, async ($, on) => {
    stubSession(on, BIG)
    await start($, surface)
    const ui = await $.ui.mount({ ...PANE, surface })
    const drawn = JSON.stringify(await ui.drawn())

    expect(drawn).toContain('363,1k / 700k')
    expect(drawn).toContain('%52')
    expect(drawn).not.toContain('1M')
    expect(drawn).not.toContain('%36')
  })

  test(`${surface}: a fold's button keeps its label; open or shut is the text beside it`, async ($, on) => {
    stubSession(on, USAGE)
    await start($, surface)
    const ui = await $.ui.mount({ ...PANE, surface })
    const labelOf = async () => ((await ui.find({ type: 'Button', key: 'fold-pace' })) as any)?.props.label
    const markOf = async () => (await ui.findAll({ type: 'Text', text: /^[▸▾]$/ })).map((found: any) => found.text)

    expect(await labelOf()).toBe('Ayrıntılar')
    expect(await markOf()).toEqual(['▸'])
    await ui.press({ key: 'fold-pace' })
    expect(await labelOf()).toBe('Ayrıntılar')
    expect(await markOf()).toEqual(['▾'])
    await ui.press({ key: 'fold-pace' })
    expect(await markOf()).toEqual(['▸'])
  })
}

const ROWS = {
  id: 'budget', title: 'Oturum bütçesi', tone: 'neutral', at: 1, lines: ['eski satır'],
  rows: [{ id: 'budget', name: 'Bütçe', value: 'yok', hint: 'Bu sohbete bir harcama sınırı koyar.', details: ['ayrıntı'], commands: [{ text: '/budget 20%', says: '20 puan ayır' }] }],
}
const ROWS_MOD = {
  name: 'session-budget',
  register(on: any) {
    // Spelled inside: a stand-in's module is compiled on its own.
    const section = {
      id: 'budget', title: 'Oturum bütçesi', tone: 'neutral', at: 1, lines: ['eski satır'],
      rows: [{ id: 'budget', name: 'Bütçe', value: 'yok', hint: 'Bu sohbete bir harcama sınırı koyar.', details: ['ayrıntı'], commands: [{ text: '/budget 20%', says: '20 puan ayır' }] }],
    }
    on('command.run', { command: 'sb-rows' }, async ($: any) => (await $.state.set({ plugin: 'session-budget', key: 'section' }, section), {}))
  },
}

test('a section\'s rows are checked before they are drawn', () => {
  expect(isSection(ROWS)).toBe(true)
  expect(isSection({ ...ROWS, rows: [{ ...ROWS.rows[0], value: 3 }] })).toBe(false)
  expect(isSection({ ...ROWS, rows: [{ ...ROWS.rows[0], commands: [{ text: '/x' }] }] })).toBe(false)
  expect(isSection({ ...ROWS, rows: [{ ...ROWS.rows[0], tone: 'loud' }] })).toBe(false)
})

test('a row says its name, state and use; its fold opens the details and a command with a Copy button', { plugins: [ROWS_MOD] } as any, async ($: any, on: any) => {
  stubSession(on, USAGE)
  const copied: unknown[] = []
  on('ui.copy', (_: any, e: any) => (copied.push(e.text), { value: { isCopied: true } }))
  await start($, 'desktop')
  await $.command.run({ command: 'sb-rows', args: '' })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })

  expect(await ui.find({ type: 'Text', text: 'yok' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'Bu sohbete bir harcama sınırı koyar.' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'eski satır' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: '/budget 20%' })).toBeUndefined()
  await ui.press({ key: 'fold-budget' })
  expect(await ui.find({ type: 'Text', text: 'ayrıntı' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '/budget 20%' })).toBeDefined()
  expect(((await ui.find({ type: 'Button', key: 'copy-budget-0' })) as any)?.props.label).toBe('Kopyala')
  await ui.press({ key: 'copy-budget-0' })
  expect(copied).toEqual(['/budget 20%'])
})

// The figures' texts in the history drawing, with where each starts and how wide it is.
function textsOf(source: string) {
  return [...source.matchAll(/<text class="(f-hi num|f-lo)" x="([\d.]+)" y="([\d.]+)" font-size="([\d.]+)"[^>]*>([^<]*)<\/text>/g)].map(match => ({
    x: Number(match[2]), y: Number(match[3]), size: Number(match[4]), text: match[5] ?? '', isMono: match[1] === 'f-hi num',
  }))
}

// The heatmap's day cells, each a square of this many px.
const CELL_PX = 11

function cellsOf(source: string) {
  return [...source.matchAll(/<rect class="f-(?:track|mid)"[^>]* x="([\d.]+)" y="([\d.]+)"/g)].map(match => ({ x: Number(match[1]), y: Number(match[2]) }))
}

const PAST = (range: 7 | 30, model: string) => ({
  range, activeDays: range, sessions: 209, tokens: 25_600_000, cache: 8_800_000, model,
  cells: Array.from({ length: range }, (_, index) => ({ day: `d${index}`, weekday: index % 7, tokens: index * 1000, level: index % 5 })),
})

for (const lang of ['tr', 'en'] as const) {
  for (const columns of [34, 50, 80]) {
    for (const range of [7, 30] as const) {
      test(`history at ${columns} columns, ${range} days (${lang}): no figure or label runs into the next one`, () => {
        setLang(lang)
        const width = columns * PX_PER_COLUMN
        const source = pastSvg({ past: PAST(range, 'Opus 5.5'), width }).source
        const texts = textsOf(source).filter(text => text.y > 20)
        const cells = cellsOf(source)
        expect(cells.length).toBe(range)
        for (const text of texts) {
          const top = text.y - text.size
          const beside = cells.filter(cell => cell.x > text.x && cell.y < text.y && cell.y + CELL_PX > top)
          for (const cell of beside) expect(text.x + measure(text.text, text.size, text.isMono)).toBeLessThanOrEqual(cell.x)
          const right = text.x + measure(text.text, text.size, text.isMono)
          const blocking = texts.filter(other => other !== text && Math.abs(other.y - text.y) < 1 && other.x > text.x)
          for (const other of blocking) expect(right).toBeLessThanOrEqual(other.x)
          expect(right).toBeLessThanOrEqual(width)
        }
      })
    }
  }
}

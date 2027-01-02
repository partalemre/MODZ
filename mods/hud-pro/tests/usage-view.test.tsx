import { expect, test } from 'claude-code/testing'

import { setLang } from '../hooks/lang'
import { isSection, rowsOf } from '../hooks/sections'
import { measure } from '../hooks/svg'
import { pastSvg } from '../hooks/svg-past'
import { MS_PER_HOUR, PANE, USAGE, start, stubSession } from './stubs'

// The Usage view's redesign: one verdict under the allowance, one true size for the memory, folds whose button never
// changes its label, rows another mod publishes with commands to copy, and a history whose labels never run together.

const PX_PER_COLUMN = 9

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
    expect(drawn).toContain(surface === 'desktop' ? '%48' : '%52')
    expect(drawn).not.toContain('1M')
    expect(drawn).not.toContain('%36')
  })

  test(`${surface}: the Turkish page names every memory row in Turkish and no countdown in tight units`, async ($, on) => {
    const rows = BIG.context.breakdown.categories.map((row: any) => (row.name === 'System tools' ? { ...row, name: 'MCP server instructions' } : row))
    stubSession(on, { ...BIG, context: { ...BIG.context, breakdown: { ...BIG.context.breakdown, categories: rows } } })
    await start($, surface)
    const ui = await $.ui.mount({ ...PANE, surface })
    const drawn = JSON.stringify(await ui.drawn())

    expect(drawn).toContain('Araç sunucusu yönergeleri (MCP)')
    expect(drawn).not.toContain('MCP server instructions')
    if (surface === 'desktop') expect(drawn).not.toMatch(/\d(g|sa|dk)\b/)
  })

  test(`${surface}: a fold's button keeps its label; open or shut is the text beside it`, async ($, on) => {
    stubSession(on, USAGE)
    await start($, surface)
    const ui = await $.ui.mount({ ...PANE, surface })
    // The cost's row has a fold of its own: the mark asked about is the allowance's, the page's first.
    const labelOf = async () => ((await ui.find({ type: 'Button', key: 'fold-hud-pace' })) as any)?.props.label
    const markOf = async () => (await ui.findAll({ type: 'Text', text: /^[+−]$/ })).map((found: any) => found.text)

    expect(await labelOf()).toBe('Ayrıntılar')
    expect((await markOf())[0]).toBe('+')
    await ui.press({ key: 'fold-hud-pace' })
    expect(await labelOf()).toBe('Ayrıntılar')
    expect((await markOf())[0]).toBe('−')
    await ui.press({ key: 'fold-hud-pace' })
    expect((await markOf())[0]).toBe('+')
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

test('a bad row is left out, never the section: with none left its old lines are drawn', () => {
  const good = ROWS.rows[0]
  expect(isSection(ROWS)).toBe(true)
  for (const bad of [{ ...good, value: 3 }, { ...good, name: '' }, { ...good, id: ' ' }, { ...good, commands: [{ text: '/x' }] }, { ...good, tone: 'loud' }]) {
    expect(isSection({ ...ROWS, rows: [bad, { ...good, id: 'brake' }] })).toBe(true)
    expect(rowsOf({ ...ROWS, rows: [bad, { ...good, id: 'brake' }] } as any).map(row => row.id)).toEqual(['brake'])
    expect(rowsOf({ ...ROWS, rows: [bad] } as any)).toEqual([])
  }
  // An old-shape section, with no rows at all, is drawn as before.
  expect(isSection({ id: 'effort', title: 'Effort', tone: 'neutral', at: 1, lines: ['Mode: Route'] })).toBe(true)
})

test('a row is one line, its name and state; its fold opens what it is for, the details and a command with a Copy button', { plugins: [ROWS_MOD] } as any, async ($: any, on: any) => {
  stubSession(on, USAGE)
  const copied: unknown[] = []
  on('ui.copy', (_: any, e: any) => (copied.push(e.text), { value: { isCopied: true } }))
  await start($, 'desktop')
  await $.command.run({ command: 'sb-rows', args: '' })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })

  expect(await ui.find({ type: 'Text', text: 'yok' })).toBeDefined()
  expect(((await ui.find({ type: 'Button', key: 'fold-budget' })) as any)?.props.label).toBe('Bütçe')
  expect(await ui.find({ type: 'Text', text: 'Bu sohbete bir harcama sınırı koyar.' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: 'eski satır' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: '/budget 20%' })).toBeUndefined()
  await ui.press({ key: 'fold-budget' })
  expect(await ui.find({ type: 'Text', text: 'Bu sohbete bir harcama sınırı koyar.' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'ayrıntı' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '/budget 20%' })).toBeDefined()
  expect(((await ui.find({ type: 'Button', key: 'copy-budget-0' })) as any)?.props.label).toBe('Kopyala')
  await ui.press({ key: 'copy-budget-0' })
  expect(copied).toEqual(['/budget 20%'])
})

// The figures' texts in the history drawing, with where each starts and how wide it is.
function textsOf(source: string) {
  // A centred text (a weekday's letter) starts half its width left of its x.
  return [...source.matchAll(/<text class="(f-hi num|f-lo)" x="([\d.]+)" y="([\d.]+)" font-size="([\d.]+)"([^>]*)>([^<]*)<\/text>/g)].map(match => {
    const text = match[6] ?? ''
    const size = Number(match[4])
    const isMono = match[1] === 'f-hi num'
    const isCentred = (match[5] ?? '').includes('text-anchor="middle"')

    return { x: Number(match[2]) - (isCentred ? measure(text, size, isMono) / 2 : 0), y: Number(match[3]), size, text, isMono }
  })
}

// The heatmap's day cells, each a square of this many px.
const CELL_PX = 11

function cellsOf(source: string) {
  return [...source.matchAll(/<rect class="f-(?:track|mid)"[^>]* x="([\d.]+)" y="([\d.]+)"/g)].map(match => ({ x: Number(match[1]), y: Number(match[2]) }))
}

const PAST = (range: 7 | 30, model: string, tokens = 25_600_000) => ({
  range, activeDays: range, sessions: 209, tokens, cache: 8_800_000, model,
  cells: Array.from({ length: range }, (_, index) => ({ day: `d${index}`, weekday: index % 7, tokens: index * 1000, level: index % 5 })),
})

for (const lang of ['tr', 'en'] as const) {
  for (const columns of [34, 50, 80]) {
    for (const [range, tokens] of [[7, 25_600_000], [30, 25_600_000], [30, 10_200_000_000]] as const) {
      test(`history at ${columns} columns, ${range} days, ${tokens} tokens (${lang}): no figure or label runs into the next one`, () => {
        setLang(lang)
        const width = columns * PX_PER_COLUMN
        const source = pastSvg({ past: PAST(range, 'Opus 5.5', tokens), width }).source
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

// Stands for a meter mod whose section has a bad row beside a good one, and a button of its own.
const MIXED_MOD = {
  name: 'cache-tax',
  register(on: any) {
    const section = {
      id: 'cache', title: 'Ucuz devam süresi', tone: 'neutral', at: 1, lines: ['eski satır'],
      rows: [{ id: 'cache', name: '', value: 'x', hint: 'y' }, { id: 'cache', name: 'Ucuz devam süresi', value: 'hazır', hint: 'Bir saat hazır tutar.', commands: [{ text: '/keepwarm', says: 'Hazır tut' }] }],
      actions: [{ id: 'status', label: 'Durumu göster' }],
    }
    on('command.run', { command: 'ct-rows' }, async ($: any) => (await $.state.set({ plugin: 'cache-tax', key: 'section' }, section), {}))
  },
}

test('terminal: a bad row is left out, the good one drawn, the section\'s button in its fold, and Copy works', { plugins: [MIXED_MOD] } as any, async ($: any, on: any) => {
  stubSession(on, USAGE)
  const copied: unknown[] = []
  on('ui.copy', (_: any, e: any) => (copied.push(e.text), { value: { isCopied: true } }))
  await start($, 'terminal')
  await $.command.run({ command: 'ct-rows', args: '' })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })

  expect(await ui.find({ type: 'Text', text: 'hazır' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^x$/ })).toBeUndefined()
  expect(await ui.find({ type: 'Button', key: 'usage-cache-status' })).toBeUndefined()
  await ui.press({ key: 'fold-cache' })
  expect(((await ui.find({ type: 'Button', key: 'usage-cache-status' })) as any)?.props.label).toBe('Durumu göster')
  await ui.press({ key: 'copy-cache-0' })
  expect(copied).toEqual(['/keepwarm'])
})

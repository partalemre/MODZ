// The Görünüm pane as a person uses it: ready looks as pictures applied by one press, the background as one choice
// of three, and "Özelleştir" opening the detailed groups. Every button's label is the same on every draw; the state
// is said in a Text beside it. And a failed call said in a word, not by colour alone.
import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { groundOf } from '../hooks/look-pictures'
import { SKINS } from '../hooks/themes'

const SURFACES = ['terminal', 'desktop'] as const
type Surface = (typeof SURFACES)[number]

const SITE = { plugin: 'skins', viewport: { columns: 100, rows: 30 } } as const
const USUAL_COLUMNS = 50
const NARROW_COLUMNS = 34
const WIDE_COLUMNS = 80
// Eight ready looks and "Kapalı"; three backgrounds.
const LOOK_TILES = 9
const BACKDROP_TILES = 3

const pane = (surface: Surface, columns = USUAL_COLUMNS) =>
  ({
    ...SITE,
    surface,
    component: 'Pane',
    requestId: 'skins-settings',
    props: { title: 'Görünüm', isFocused: true, bodyColumns: columns, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
  }) as const

function stubEngine(on: On): { opened: string[] } {
  const opened: string[] = []
  const store: Record<string, unknown> = {}
  mock.clock(on, { now: 10_000 })
  on('session.cwd', () => ({ value: '/work' }))
  on('env.get', ($, e) => ({ value: e.name === 'MODZ_LANG' ? 'tr' : undefined }))
  on('store.get', ($, e) => ({ value: store[e.key] }))
  on('store.set', ($, e) => {
    store[e.key] = e.value

    return { value: undefined }
  })
  on('ui.toast', () => ({ value: undefined }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.open', ($, e) => {
    opened.push(e.id)

    return { value: { isPlaced: true } }
  })
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000, percent: 42 }, rateLimits: [] } }))
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['stock row'] }))
  on('config.list', () => ({ value: [] }))
  on('session.start', () => ({ cwd: '/work' }))
  on('command.register', () => ({ value: { command: 'skin' } }))
  on('tool.register', () => ({ value: { tool: 'mcp__skins__design' } }))

  return { opened }
}

// The session start reads MODZ_LANG: these tests read Turkish.
const begin = ($: Engine, surface: Surface) => $.session.start({ surface, isInteractive: true, cwd: '/work' })
const list = async ($: Engine) =>
  String((await $.command.run({ command: 'skin', args: 'list', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 100 } })).text)

type Node = { type?: string; props?: Record<string, unknown>; children?: readonly unknown[] }
type Mounted = { find: (q: { key: string }) => Promise<unknown>; drawn: () => Promise<unknown>; press: (q: { key: string }) => Promise<unknown>; unmount: () => Promise<void> }

function nodes(tree: unknown): Node[] {
  if (typeof tree !== 'object' || tree === null) return []
  const node = tree as Node

  return [node, ...(node.children ?? []).flatMap(nodes)]
}

const textOf = (node: unknown): string => String((node as { text?: string } | undefined)?.text)
const labelOf = async (ui: Mounted, key: string) => ((await ui.find({ key })) as Node | undefined)?.props?.label
// The words beside an option's button: its row's text after the label.
const stateOf = async (ui: Mounted, key: string) => {
  const row = (await ui.find({ key: `row-${key}` })) as { text?: string } | undefined
  const label = String(((nodes(row).find(node => node.type === 'Button'))?.props?.label) ?? '')

  return row?.text?.slice(label.length)
}
// Whether a choice reads as the one in use: its name at full strength; in the terminal also the tick beside it.
async function isTicked(ui: Mounted, key: string): Promise<boolean> {
  const tile = (await ui.find({ key: `tile-${key}` })) as Node & { text?: string } | undefined
  const button = nodes(tile).find(node => node.type === 'Button')
  const hasPicture = nodes(tile).some(node => node.type === 'Svg')

  return button?.props?.dimColor === false && (hasPicture || tile?.text?.endsWith('✓') === true)
}

// Every button's label by its key, as drawn.
async function labels(ui: Mounted): Promise<Map<string, unknown>> {
  return new Map(nodes(await ui.drawn()).filter(node => node.type === 'Button').map(node => [String(node.props?.key), node.props?.label]))
}

// A press leaves every button that stays drawn with the label it had.
async function expectSameLabels(ui: Mounted, press: () => Promise<unknown>) {
  const before = await labels(ui)
  await press()
  const after = await labels(ui)
  for (const [key, label] of after) if (before.has(key)) expect(label, key).toBe(before.get(key))
}

const svgSources = async (ui: Mounted) => nodes(await ui.drawn()).filter(node => node.type === 'Svg').map(node => String(node.props?.source))

for (const surface of SURFACES) {
  test(`${surface}: one press on a ready look applies it; the tick beside it moves, the labels stay`, async ($, on) => {
    stubEngine(on)
    await begin($, surface)
    const ui = await $.ui.mount(pane(surface))

    expect(await labelOf(ui, 'skin-tidemark')).toBe('tidemark')
    expect(await isTicked(ui, 'skin-tidemark')).toBe(true)
    expect(((await ui.find({ key: 'skin-dracula' })) as Node | undefined)?.props?.dimColor).toBe(true)

    await expectSameLabels(ui, () => ui.press({ key: 'skin-dracula' }))
    expect(await list($)).toContain('● dracula')
    expect(await isTicked(ui, 'skin-dracula')).toBe(true)
    expect(await isTicked(ui, 'skin-tidemark')).toBe(false)
    expect(await labelOf(ui, 'skin-dracula')).toBe('dracula')
  })

  test(`${surface}: Kapalı turns the look off; a switch says its state beside a label that never changes`, async ($, on) => {
    const world = stubEngine(on)
    await begin($, surface)
    const ui = await $.ui.mount(pane(surface))
    if (surface === 'desktop') await ui.press({ key: 'customise' })

    expect(await labelOf(ui, 'toggle-band')).toBe('Kullanım satırı')
    expect(await stateOf(ui, 'band')).toBe('Kapalı')
    await expectSameLabels(ui, () => ui.press({ key: 'toggle-band' }))
    expect(await stateOf(ui, 'band')).toBe('Açık')
    await expectSameLabels(ui, () => ui.press({ key: 'scene' }))
    expect(await labelOf(ui, 'scene')).toBe('Sahne')
    expect(await stateOf(ui, 'scene')).toBe('Honu Lagoon')

    await expectSameLabels(ui, () => ui.press({ key: 'skin-off' }))
    expect(await labelOf(ui, 'skin-off')).toBe('Kapalı')
    expect(await list($)).toContain('● off')
    const row = await $.ui.mount({ ...SITE, surface, component: 'ToolUse', requestId: 'tu1', props: { tool_use_id: 'tu1', tool: 'Bash', input: { command: 'ls' }, isRunning: false, isErrored: false, isInterrupted: false } })
    expect(await row.find({ type: 'Text', text: 'stock row' })).toBeDefined()

    await ui.press({ key: 'gallery' })
    expect(world.opened).toContain('skins-gallery')
  })

  test(`${surface}: the background is one choice of three, written as the two stored switches`, async ($, on) => {
    stubEngine(on)
    await begin($, surface)
    const ui = await $.ui.mount(pane(surface))

    expect(await isTicked(ui, 'backdrop-none')).toBe(true)
    await expectSameLabels(ui, () => ui.press({ key: 'backdrop-world' }))
    expect(await list($)).toContain('sky off · world on')
    expect(await isTicked(ui, 'backdrop-world')).toBe(true)
    await ui.press({ key: 'backdrop-sky' })
    expect(await list($)).toContain('sky on · world off')
    await ui.press({ key: 'backdrop-none' })
    expect(await list($)).toContain('sky off · world off')
    expect(await labelOf(ui, 'backdrop-sky')).toBe('Gökyüzü')
  })
}

test('desktop: shut, the page is the pictures and one "Özelleştir"; no key boxes, no blank labels', async ($, on) => {
  stubEngine(on)
  await begin($, 'desktop')
  const ui = await $.ui.mount(pane('desktop'))
  const drawn = nodes(await ui.drawn())
  const buttons = drawn.filter(node => node.type === 'Button')

  expect(drawn.filter(node => node.type === 'Svg')).toHaveLength(LOOK_TILES + BACKDROP_TILES)
  // The page's height, held: five rows of looks, one of backgrounds, and nothing under "Özelleştir".
  const rows = drawn.filter(node => /^row-(22|14)-/.test(String(node.props?.key)))
  expect(rows.filter(node => String(node.props?.key).startsWith('row-22-'))).toHaveLength(5)
  expect(rows.filter(node => String(node.props?.key).startsWith('row-14-'))).toHaveLength(1)
  expect(await ui.find({ key: 'customise-body' })).toBeUndefined()
  // Each look, each background and "Özelleştir": nothing else asks for a press while it is shut.
  expect(buttons.map(node => node.props?.key)).toHaveLength(LOOK_TILES + BACKDROP_TILES + 1)
  expect(buttons.filter(node => node.props?.hotkey !== undefined)).toHaveLength(0)
  expect(buttons.filter(node => String(node.props?.label ?? '').trim() === '')).toHaveLength(0)
  expect(await ui.find({ key: 'toggle-links' })).toBeUndefined()
  expect(textOf(await ui.find({ key: 'customise-row' }))).toContain('▸')

  await expectSameLabels(ui, () => ui.press({ key: 'customise' }))
  expect(await labelOf(ui, 'customise')).toBe('Özelleştir')
  expect(textOf(await ui.find({ key: 'customise-row' }))).toContain('▾')
  expect(await labelOf(ui, 'toggle-links')).toBe('Renkli bağlantılar')
  // The terminal's own options stay there; the desktop says where.
  expect(await ui.find({ key: 'toggle-rail' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /terminalde işe yarar/ })).toBeDefined()
})

test('desktop: two looks a row at 50 columns, one at 34; the three backgrounds in one row, then one a row', async ($, on) => {
  stubEngine(on)
  await begin($, 'desktop')
  const tilesIn = async (ui: Mounted, key: string) => ((await ui.find({ key })) as Node | undefined)?.children?.length
  const usual = await $.ui.mount(pane('desktop', USUAL_COLUMNS))
  expect(await tilesIn(usual, 'row-22-0')).toBe(2)
  expect(await tilesIn(usual, 'row-14-0')).toBe(3)
  await usual.unmount()
  const narrow = await $.ui.mount(pane('desktop', NARROW_COLUMNS))
  expect(await tilesIn(narrow, 'row-22-0')).toBe(1)
  expect(await tilesIn(narrow, 'row-14-0')).toBe(1)
})

test('desktop: the pictures keep their very sources across a width change, and entered as the pane opened', async ($, on) => {
  stubEngine(on)
  await begin($, 'desktop')
  const drawAt = async (columns: number) => {
    const ui = await $.ui.mount(pane('desktop', columns))
    const sources = await svgSources(ui)
    await ui.unmount()

    return sources
  }
  const first = await drawAt(USUAL_COLUMNS)
  await drawAt(WIDE_COLUMNS)
  const again = await drawAt(USUAL_COLUMNS)

  expect(again).toEqual(first)
  expect(first.some(source => source.includes('m-in'))).toBe(true)
})

test('terminal: every group is drawn open with its shortcuts; no pictures', async ($, on) => {
  stubEngine(on)
  await begin($, 'terminal')
  const ui = await $.ui.mount(pane('terminal'))

  expect(await ui.find({ key: 'customise' })).toBeUndefined()
  expect(((await ui.find({ key: 'skin-tidemark' })) as Node | undefined)?.props?.hotkey).toBe('1')
  expect(((await ui.find({ key: 'toggle-rail' })) as Node | undefined)?.props?.hotkey).toBe('r')
  expect(((await ui.find({ key: 'backdrop-world' })) as Node | undefined)?.props?.hotkey).toBe('d')
  expect(((await ui.find({ key: 'backdrop-none' })) as Node | undefined)?.props?.hotkey).toBe('p')
  expect(await labelOf(ui, 'icons')).toBe('İkonlar')
  expect(await stateOf(ui, 'icons')).toBe('Simgeler')
  await expectSameLabels(ui, () => ui.press({ key: 'icons' }))
  expect(await stateOf(ui, 'icons')).toBe('Düz harfler')
})

test('a failed call says so in a word on the desktop, where the row has no status glyph', async ($, on) => {
  stubEngine(on)
  const failed = { tool_use_id: 'tu2', tool: 'Bash', input: { command: 'pnpm build' }, isRunning: false, isErrored: true, isInterrupted: false }
  const desktop = await $.ui.mount({ ...SITE, surface: 'desktop', component: 'ToolUse', requestId: 'tu2', props: failed })
  // The word follows the sentence, before the tool's own name and command.
  expect(await desktop.find({ type: 'Text', text: / {2}· error {3}Bash · pnpm build/ })).toBeDefined()

  const stopped = await $.ui.mount({ ...SITE, surface: 'desktop', component: 'ToolUse', requestId: 'tu3', props: { ...failed, tool_use_id: 'tu3', isErrored: false, isInterrupted: true } })
  expect(await stopped.find({ type: 'Text', text: /· stopped/ })).toBeDefined()
})

test('each colour is a named swatch; painted, it can go back to its default', async ($, on) => {
  stubEngine(on)
  await begin($, 'desktop')
  const ui = await $.ui.mount(pane('desktop'))
  await ui.press({ key: 'customise' })

  expect(await labelOf(ui, 'paint-user')).toBe('Vurgu')
  expect(await labelOf(ui, 'paint-zebra')).toBe('Çizgili satır')
  const drawn = JSON.stringify(await ui.drawn())
  for (const raw of ['(user)', '#rrggbb', 'Yanıt çizgisi', 'Parıltı']) expect(drawn).not.toContain(raw)
  const field = (await ui.find({ key: 'hex' })) as Node | undefined
  expect(field?.props?.placeholder).toBe('örn. #E58A5F')
  expect(field?.props?.label).toBe('Renk kodu')
  expect(field?.props?.submitLabel).toBe('Boya')
  expect(await ui.find({ key: 'reset-color' })).toBeUndefined()

  await ui.press({ key: 'paint-err' })
  expect(await ui.find({ type: 'Text', text: /Hata: #f2727f/ })).toBeDefined()
  await (ui as unknown as { input: (q: object) => Promise<unknown> }).input({ key: 'hex', text: '#ff0000' })
  expect(await list($)).toContain('● my-tidemark')
  expect(await ui.find({ type: 'Text', text: /Hata: #ff0000/ })).toBeDefined()
  expect(await labelOf(ui, 'hex'), 'the field keeps its label').toBe('Renk kodu')

  await expectSameLabels(ui, () => ui.press({ key: 'reset-color' }))
  expect(await ui.find({ type: 'Text', text: /Hata: #f2727f/ })).toBeDefined()
  expect(await ui.find({ key: 'reset-color' })).toBeUndefined()
})

test('an option says in one line what it changes only where its name does not', async ($, on) => {
  stubEngine(on)
  await begin($, 'desktop')
  const ui = await $.ui.mount(pane('desktop'))
  await ui.press({ key: 'customise' })
  for (const word of ['links', 'tables', 'clip', 'band', 'scene', 'icons', 'app', 'weather']) {
    expect(JSON.stringify(await ui.find({ key: `option-${word}` }))).toMatch(/"Text"/)
  }
  expect(await ui.find({ type: 'Text', text: 'Resim olarak çizilir: kart halindeki tablo seçilip kopyalanamaz' })).toBeDefined()
})

test('desktop: a look\u2019s picture is drawn in its real colours, on the page the chat really has', async ($, on) => {
  stubEngine(on)
  await begin($, 'desktop')
  const dracula = SKINS.find(skin => skin.name === 'dracula')
  if (dracula === undefined) throw new Error('dracula is a built-in look')
  const pictureOf = async () => {
    const ui = await $.ui.mount(pane('desktop'))
    const tile = await ui.find({ key: 'tile-skin-dracula' })
    await ui.unmount()

    return String(nodes(tile).find(node => node.type === 'Svg')?.props?.source)
  }
  const shut = await pictureOf()
  // Its accent, its command mark, and its links in the colour a file link takes (link-rows.tsx).
  for (const hex of [dracula.palette.user, dracula.palette.run, dracula.palette.write]) expect(shut).toContain(hex)
  expect(shut, 'the app keeps its own page while the look does not paint it').not.toContain(groundOf(dracula, false))

  await $.command.run({ command: 'skin', args: 'app on', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 100 } })
  expect(await pictureOf()).toContain(groundOf(dracula, false))
})

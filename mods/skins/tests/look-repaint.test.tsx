// A press on the Görünüm page changes the window in the same act: a ready look, a background or a colour reaches
// `$.theme.set` before the press settles, with the new colours, and the chat's rows are drawn again. Before, a press's
// write reached none of the mod's own `state.set` hooks, so the window changed only at the next turn's start. And
// "Özelleştir" opens with one drawing of the page, no repaint of the app and no picture built again.
import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

type Look = { colors?: { dark?: unknown }; backdrop?: { scene?: string; glass?: { opacity?: number } } }
type World = { looks: Look[]; draws: number; redraws: number }

const PANE = {
  plugin: 'skins',
  viewport: { columns: 100, rows: 30 },
  surface: 'desktop',
  component: 'Pane',
  requestId: 'skins-settings',
  props: { title: 'Görünüm', isFocused: true, bodyColumns: 50, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

function stubEngine(on: On, prefs: Record<string, unknown>): World {
  const world: World = { looks: [], draws: 0, redraws: 0 }
  const store: Record<string, unknown> = { prefs }
  mock.clock(on, { now: 10_000 })
  on('session.cwd', () => ({ value: '/work' }))
  on('session.id', () => ({ value: 's1' }))
  on('env.get', ($, e) => ({ value: e.name === 'MODZ_LANG' ? 'tr' : undefined }))
  on('store.get', ($, e) => ({ value: store[e.key] }))
  on('store.set', ($, e) => {
    store[e.key] = e.value

    return { value: undefined }
  })
  on('ui.toast', () => ({ value: undefined }))
  on('ui.log', () => ({ value: undefined }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000, percent: 42 }, rateLimits: [] } }))
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['stock row'] }))
  on('config.list', () => ({ value: [] }))
  on('session.start', () => ({ cwd: '/work' }))
  on('command.register', () => ({ value: { command: 'skin' } }))
  on('tool.register', () => ({ value: { tool: 'mcp__skins__design' } }))
  // The page reads the weather answer once per drawing, and nothing in these tests writes it: the count of drawings.
  on('state.get', { plugin: 'skins', key: 'weather' }, ($, e, next) => {
    world.draws += 1

    return next(e)
  })
  // Every row of the chat is drawn again when the look changes.
  on('ui.invalidate' as never, (() => {
    world.redraws += 1

    return { value: undefined }
  }) as never)
  on('theme.set' as never, (($: unknown, e: Look) => {
    world.looks.push(e)

    return { value: { isDrawn: true } }
  }) as never)

  return world
}

const labelOf = (look: Look | undefined) => (look?.colors as { label?: string } | undefined)?.label

const begin = ($: Engine) => $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })

test('a ready look pressed on the page paints the window in the same act, with its own colours', async ($, on) => {
  const world = stubEngine(on, { skin: 'tidemark', app: true, world: true })
  await begin($)
  const ui = await $.ui.mount(PANE)
  const before = world.looks.at(-1)
  const redraws = world.redraws

  await ui.press({ key: 'skin-nord' })

  const after = world.looks.at(-1)
  expect(labelOf(after)).toBe('Nord')
  expect(after?.backdrop?.scene).toBe('modz-world')
  expect(JSON.stringify(after?.colors)).not.toBe(JSON.stringify(before?.colors))
  expect(world.redraws).toBeGreaterThan(redraws)
})

test('a colour typed on the page paints the window in the same act', async ($, on) => {
  const world = stubEngine(on, { skin: 'nord', app: true })
  await begin($)
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'customise' })
  // The code's field is drawn once a colour was pressed.
  await ui.press({ key: 'paint-user' })
  const before = JSON.stringify(world.looks.at(-1)?.colors)

  await ui.input({ key: 'hex', text: '#ff00aa' })

  expect(JSON.stringify(world.looks.at(-1)?.colors)).not.toBe(before)
})

test('with the app look off a ready look pressed changes the chat, and the window keeps its own colours', async ($, on) => {
  const world = stubEngine(on, { skin: 'tidemark', sky: true })
  await begin($)
  const ui = await $.ui.mount(PANE)
  const redraws = world.redraws

  await ui.press({ key: 'skin-dracula' })

  expect(world.redraws).toBeGreaterThan(redraws)
  expect(world.looks.at(-1)?.colors).toBeUndefined()
  expect(world.looks.at(-1)?.backdrop?.scene).toBe('modz-sky')
})

test('a background pressed on the page paints the window in the same act, the look kept', { timeoutMs: 20_000 }, async ($, on) => {
  const world = stubEngine(on, { skin: 'nord', app: true })
  await begin($)
  const ui = await $.ui.mount(PANE)

  await ui.press({ key: 'backdrop-sky' })
  expect(world.looks.at(-1)?.backdrop?.scene).toBe('modz-sky')
  expect(world.looks.at(-1)?.colors).toBeDefined()
  await ui.press({ key: 'backdrop-world' })
  expect(world.looks.at(-1)?.backdrop?.scene).toBe('modz-world')
  await ui.press({ key: 'backdrop-none' })
  expect(world.looks.at(-1)?.backdrop).toBeUndefined()
  expect(world.looks.at(-1)?.colors).toBeDefined()
})

test('"Özelleştir" opens and shuts with one drawing each, no repaint of the app and no picture built again', async ($, on) => {
  const world = stubEngine(on, { skin: 'tidemark', app: true, world: true })
  await begin($)
  const ui = await $.ui.mount(PANE)
  const pictures = async () => (await ui.findAll({ type: 'Svg' })).map(svg => JSON.stringify((svg as { props?: unknown }).props))
  const shut = await pictures()

  for (const isOpening of [true, false]) {
    const draws = world.draws
    const looks = world.looks.length
    await ui.press({ key: 'customise' })
    expect(world.draws - draws, isOpening ? 'open' : 'shut').toBe(1)
    expect(world.looks.length).toBe(looks)
    expect((await pictures()).slice(0, shut.length)).toEqual(shut)
  }
})

test('a colour swatch pressed draws the page once and leaves the app as it is', async ($, on) => {
  const world = stubEngine(on, { skin: 'tidemark', app: true })
  await begin($)
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'customise' })

  const draws = world.draws
  const looks = world.looks.length
  await ui.press({ key: 'paint-ok' })

  expect(world.draws - draws).toBe(1)
  expect(world.looks.length).toBe(looks)
})

test('every look keeps the glass of its backdrop: the drawing itself keeps words reading', { timeoutMs: 20_000 }, async ($, on) => {
  const world = stubEngine(on, { skin: 'tidemark', app: true, world: true })
  await begin($)
  const ui = await $.ui.mount(PANE)
  expect(world.looks.at(-1)?.backdrop?.glass?.opacity).toBe(0.5)

  await ui.press({ key: 'skin-tokyo-night' })
  expect(world.looks.at(-1)?.backdrop?.glass?.opacity).toBe(0.5)
  await ui.press({ key: 'backdrop-sky' })
  expect(world.looks.at(-1)?.backdrop?.glass?.opacity).toBe(0.78)
})

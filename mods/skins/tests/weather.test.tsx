// The real-weather answer as a person gives it: a switch under Özelleştir › Yer ve hava in the Görünüm pane, pointed
// at once for the machine by a toast, kept in the store for every later session, and changed by a press or
// /skin weather on|off. savvy-progress reads it as `{ plugin: 'skins', key: 'weather' }`.
import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { isNudgeDue, parseWeather, weatherWord } from '../hooks/weather-pref'

const SITE = { plugin: 'skins', viewport: { columns: 100, rows: 30 } } as const
const PANE = {
  ...SITE,
  surface: 'desktop',
  component: 'Pane',
  requestId: 'skins-settings',
  props: { title: 'Görünüm', isFocused: true, bodyColumns: 62, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

type World = { store: Record<string, unknown>; toasts: string[]; shared?: unknown }

function stubEngine(on: On, world: World): void {
  mock.clock(on, { now: 10_000 })
  on('session.cwd', () => ({ value: '/work' }))
  on('env.get', ($, e) => ({ value: e.name === 'MODZ_LANG' ? 'tr' : undefined }))
  on('store.get', ($, e) => ({ value: world.store[e.key] }))
  on('store.set', ($, e) => {
    world.store[e.key] = e.value

    return { value: undefined }
  })
  on('state.set', { plugin: 'skins', key: 'weather' }, ($, e, next) => {
    world.shared = e.value

    return next(e)
  })
  on('session.surfaces', () => ({ value: ['desktop'] }) as never)
  on('ui.toast', ($, e) => {
    world.toasts.push(String(e.text))

    return { value: undefined }
  })
  on('ui.close', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['stock row'] }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000, percent: 42 }, rateLimits: [] } }))
  on('config.list', () => ({ value: [] }))
  on('session.start', () => ({ cwd: '/work' }))
  on('command.register', () => ({ value: { command: 'skin' } }))
  on('tool.register', () => ({ value: { tool: 'mcp__skins__design' } }))
}

const begin = ($: Engine) => $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
const skin = ($: Engine, args: string) => $.command.run({ command: 'skin', args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 100 } })
const labelOf = async (ui: { find: (q: object) => Promise<unknown> }, key: string) => (await ui.find({ key })) === undefined ? undefined : String(((await ui.find({ key })) as { props?: { label?: unknown } }).props?.label)

// The words beside an option's button: its row's text after the label.
const stateOf = async (ui: { find: (q: object) => Promise<unknown> }, key: string) => {
  const row = (await ui.find({ key: `row-${key}` })) as { text?: string } | undefined
  const label = (await labelOf(ui, `toggle-${key}`)) ?? ''

  return row?.text?.slice(label.length)
}

test('never answered: Özelleştir › Yer ve hava says so, says what leaves the machine, and one press answers for good', async ($, on) => {
  const world: World = { store: {}, toasts: [] }
  stubEngine(on, world)
  await begin($)
  const ui = await $.ui.mount(PANE)

  expect(await labelOf(ui, 'toggle-weather'), 'shut away under Özelleştir').toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /Open-Meteo/ }), 'no question heads the page').toBeUndefined()
  await ui.press({ key: 'customise' })
  expect(await ui.find({ type: 'Text', text: /o yerin konumu \(bir kasaba genişliğine yuvarlanmış\) Open-Meteo/ })).toBeDefined()
  expect(await stateOf(ui, 'weather'), 'never answered reads as off').toBe('Kapalı')
  expect(world.store.weather, 'nothing is stored before the first press').toBeUndefined()
  await ui.press({ key: 'toggle-weather' })

  expect(world.store.weather).toBe('on')
  expect(world.shared).toBe('on')
  expect(await labelOf(ui, 'toggle-weather')).toBe('Gerçek hava')
  expect(await stateOf(ui, 'weather')).toBe('Açık')
  await ui.press({ key: 'toggle-weather' })
  expect(world.store.weather).toBe('off')
  expect(await labelOf(ui, 'toggle-weather'), 'the label never changes').toBe('Gerçek hava')
  expect(await stateOf(ui, 'weather')).toBe('Kapalı')
})

test('a no is an answer too: kept, and a later session neither asks nor points at the question', async ($, on) => {
  const world: World = { store: { weather: 'off' }, toasts: [] }
  stubEngine(on, world)
  await begin($)
  const ui = await $.ui.mount(PANE)

  await ui.press({ key: 'customise' })
  expect(await stateOf(ui, 'weather')).toBe('Kapalı')
  expect(world.shared).toBe('off')
  expect(world.toasts.filter(text => text.includes('gerçek havayı'))).toHaveLength(0)
})

test('unanswered, the first session looked at points at the question, once for the machine', async ($, on) => {
  const world: World = { store: {}, toasts: [] }
  stubEngine(on, world)
  await begin($)
  await begin($)

  expect(world.toasts.filter(text => text.includes('/skin weather on|off'))).toHaveLength(1)
  expect(world.store.weatherNudged).toBe(true)
  expect(world.shared).toBe('unasked')
})

test('/skin weather on|off answers from the prompt; anything else says how to write it', async ($, on) => {
  const world: World = { store: {}, toasts: [] }
  stubEngine(on, world)
  await begin($)

  await skin($, 'weather on')
  expect([world.store.weather, world.shared, world.toasts.at(-1)]).toEqual(['on', 'on', 'hava açık: gökyüzü gerçek havayı izliyor'])
  await skin($, 'weather off')
  expect([world.store.weather, world.shared]).toEqual(['off', 'off'])
  expect((await skin($, 'weather maybe')).text).toBe('şöyle yazılır: /skin weather on|off')
})

test('the stored answer is read strictly; the nudge needs an unanswered question and someone looking', () => {
  expect(['on', 'off', 'yes', true, undefined].map(parseWeather)).toEqual(['on', 'off', 'unasked', 'unasked', 'unasked'])
  expect(['weather on', ' Weather OFF ', 'weather', 'weather on now', 'world on'].map(weatherWord)).toEqual([true, false, 'usage', 'usage', undefined])
  expect(isNudgeDue('unasked', { isNudged: false, surfaces: ['desktop'] })).toBe(true)
  expect(isNudgeDue('unasked', { isNudged: false, surfaces: [] }), 'a -p run or a scheduled task has no one to read it').toBe(false)
  expect(isNudgeDue('unasked', { isNudged: true, surfaces: ['desktop'] })).toBe(false)
  expect(isNudgeDue('off', { isNudged: false, surfaces: ['desktop'] })).toBe(false)
})

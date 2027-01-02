// The place the shore behind the chat is drawn for, as a person sets it: a city's name typed under Özelleştir › Yer ve
// hava, or /skin place. savvy-progress reads the answer as `{ plugin: 'skins', key: 'place' }`. A city it draws a skyline
// for is known without asking; only another name goes to Open-Meteo's list of places, and only when it is typed.
import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { cityHere, parsePlace, placeIn, placeUrl, placeWord } from '../hooks/place-pref'

const PANE = {
  plugin: 'skins',
  viewport: { columns: 100, rows: 30 },
  surface: 'desktop',
  component: 'Pane',
  requestId: 'skins-settings',
  props: { title: 'Görünüm', isFocused: true, bodyColumns: 62, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const
const MADRID = { name: 'Madrid', latitude: 40.4165, longitude: -3.70256, country: 'İspanya', country_code: 'ES', admin1: 'Madrid' }

type World = { store: Record<string, unknown>; toasts: string[]; urls: string[]; shared?: unknown; isOffline?: boolean }
const worldOf = (store: Record<string, unknown> = {}): World => ({ store, toasts: [], urls: [] })

function stubEngine(on: On, world: World): void {
  mock.clock(on, { now: 10_000 })
  on('session.cwd', () => ({ value: '/work' }))
  on('env.get', ($, e) => ({ value: e.name === 'MODZ_LANG' ? 'tr' : undefined }))
  on('store.get', ($, e) => ({ value: world.store[e.key] }))
  on('store.set', ($, e) => {
    world.store[e.key] = e.value

    return { value: undefined }
  })
  on('state.set', { plugin: 'skins', key: 'place' }, ($, e, next) => {
    world.shared = e.value

    return next(e)
  })
  on('http.fetch', ($, e) => {
    world.urls.push(String(e.url))
    if (world.isOffline === true) throw new Error('no network')

    return { value: { status: 200, ok: true, headers: {}, text: JSON.stringify(String(e.url).includes('name=Madrid') ? { results: [MADRID] } : {}) } } as never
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
const stateOf = async (ui: { find: (q: object) => Promise<unknown> }) => ((await ui.find({ key: 'row-place' })) as { text?: string } | undefined)?.text?.slice('Yer'.length)

test('on the Look page: automatic until a city is typed; the field is there only while it is asked for', async ($, on) => {
  const world = worldOf()
  stubEngine(on, world)
  await begin($)
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'customise' })

  expect(await stateOf(ui)).toMatch(/^Otomatik/)
  expect(await ui.find({ key: 'city' }), 'a drawn field pulls the page to itself').toBeUndefined()
  await ui.press({ key: 'place' })
  await ui.input({ key: 'city', text: 'izmir' })

  expect(world.store.place).toEqual({ name: 'İzmir', lat: 38.42, lon: 27.14 })
  expect(world.shared).toEqual(world.store.place)
  expect([world.toasts.at(-1), world.urls]).toEqual(['yer: İzmir', []])
  expect(await stateOf(ui)).toMatch(/^İzmir/)
  expect(await ui.find({ key: 'city' }), 'found: the field is put away').toBeUndefined()

  await ui.press({ key: 'place-auto' })
  expect([world.store.place, world.shared]).toEqual([null, null])
  expect(await stateOf(ui)).toMatch(/^Otomatik/)
})

test('/skin place <city> looks another city up by its name alone; auto goes back', async ($, on) => {
  const world = worldOf()
  stubEngine(on, world)
  await begin($)

  await skin($, 'place Madrid')
  expect(world.urls).toEqual(['https://geocoding-api.open-meteo.com/v1/search?name=Madrid&count=10&language=tr&format=json'])
  expect(world.shared).toEqual({ name: 'Madrid, İspanya', lat: 40.4165, lon: -3.70256 })
  await skin($, 'place auto')
  expect(world.shared).toBeNull()
  expect((await skin($, 'place')).text).toBe('şöyle yazılır: /skin place <şehir> ya da /skin place auto')
})

test('a city nobody knows, or no network, leaves the place as it was and says so', async ($, on) => {
  const kept = { name: 'Paris', lat: 48.86, lon: 2.35 }
  const world = worldOf({ place: kept })
  stubEngine(on, world)
  await begin($)
  expect(world.shared, 'put back at every start').toEqual(kept)

  await skin($, 'place Qwxz')
  expect(world.toasts.at(-1)).toBe('“Qwxz” adında bir yer bulunamadı; yer değişmedi')
  world.isOffline = true
  await skin($, 'place Madrid')
  expect(world.toasts.at(-1)).toBe('şehir aranamadı: bağlantı yok; yer değişmedi')
  expect(world.store.place).toEqual(kept)
})

test('what is kept and what is answered are read strictly', () => {
  expect([parsePlace({ name: 'A', lat: 1, lon: 2 }), parsePlace({ name: '', lat: 1, lon: 2 }), parsePlace({ name: 'A', lat: 91, lon: 2 }), parsePlace('A'), parsePlace(undefined)]).toEqual([{ name: 'A', lat: 1, lon: 2 }, null, null, null, null])
  const answer = JSON.stringify({ results: [{ name: 'Paris', latitude: 48.85, longitude: 2.35, country: 'France', admin1: 'Île-de-France' }, { name: 'Paris', latitude: 33.66, longitude: -95.55, country: 'United States', admin1: 'Texas' }] })
  expect([placeIn(answer, '')?.lat, placeIn(answer, 'texas')?.lat, placeIn(answer, 'Ile-de-France')?.lat, placeIn(answer, 'Peru')]).toEqual([48.85, 33.66, 48.85, null])
  expect([placeIn('not json', ''), placeIn('null', ''), placeIn('{"results":3}', ''), placeIn('{"results":[{"name":"X"}]}', '')]).toEqual([null, null, null, null])
  expect(placeUrl('Köln & co', 'en')).toContain('name=K%C3%B6ln%20%26%20co&')
})

test('the word after /skin: a city as it was typed, auto, or how to write it', () => {
  expect(['place New York', ' PLACE  İzmir ', 'place auto', 'place Otomatik', 'place', 'places x', 'world on'].map(placeWord)).toEqual(['New York', 'İzmir', null, null, 'usage', undefined, undefined])
  expect([cityHere('tr', 'Europe/Istanbul'), cityHere('en', 'Europe/Istanbul'), cityHere('tr', 'Europe/Madrid'), cityHere('en', 'Etc/UTC')]).toEqual(['İstanbul', 'Istanbul', 'Madrid', undefined])
})

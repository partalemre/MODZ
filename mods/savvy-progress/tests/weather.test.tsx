// The real weather behind the chat: asked for only once the person said yes in the skins mod (or MODZ_WEATHER=on,
// which wins either way), with the place found from the time zone's city by name where the system has no table
// of zones (Windows), kept so it is looked up once, and nothing at all sent before the yes.
import { expect } from 'claude-code/testing'

import { SETTLE_MS } from '../hooks/backdrop-change'
import { WORLD_SCENE } from '../hooks/backdrop-scene'
import { cityOfZone, isWeatherOn, placeOfGeocode, windOfText } from '../hooks/weather'
import { setup, test } from './fixtures'

const ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone
const BACKDROP = { plugin: 'savvy-progress', component: 'Backdrop', viewport: { columns: 140, rows: 40 }, surface: 'desktop', props: { scene: WORLD_SCENE, plugin: 'skins', glass: false } } as const
const RAIN = 63
// A falling drop, not the style rule every drawing carries for one.
const DROP = '<path class="b-drop '

test('the person answers; MODZ_WEATHER on or off wins over the answer either way', () => {
  expect([isWeatherOn(undefined, 'on'), isWeatherOn(undefined, 'off'), isWeatherOn(undefined, 'unasked'), isWeatherOn(undefined, undefined)]).toEqual([true, false, false, false])
  expect([isWeatherOn('off', 'on'), isWeatherOn('on', 'off'), isWeatherOn('yes', 'off'), isWeatherOn('', 'on')]).toEqual([false, true, false, true])
})

test("a zone's city is its last part, spaced; a zone with no city has none", () => {
  expect(['Europe/Istanbul', 'America/Argentina/Buenos_Aires', 'America/Port-au-Prince', 'UTC', 'Etc/GMT+3', 'Europe/<x>'].map(cityOfZone)).toEqual(['Istanbul', 'Buenos Aires', 'Port-au-Prince', undefined, undefined, undefined])
})

test("the geocoder's answer is read strictly: only a place in the same zone, with a real latitude and longitude", () => {
  const answer = (results: unknown) => JSON.stringify({ results })
  const istanbul = { latitude: 41.01, longitude: 28.95, timezone: 'Europe/Istanbul' }
  const namesake = { latitude: 39.6, longitude: -84.2, timezone: 'America/New_York' }

  expect(placeOfGeocode(answer([namesake, istanbul]), 'Europe/Istanbul')).toEqual({ lat: 41.01, lon: 28.95 })
  expect(placeOfGeocode(answer([namesake]), 'Europe/Istanbul')).toBeUndefined()
  expect(placeOfGeocode(answer([{ ...istanbul, latitude: 120 }]), 'Europe/Istanbul')).toBeUndefined()
  expect(placeOfGeocode(answer([{ ...istanbul, longitude: '28' }]), 'Europe/Istanbul')).toBeUndefined()
  expect([placeOfGeocode('not json', 'Europe/Istanbul'), placeOfGeocode('null', 'Europe/Istanbul'), placeOfGeocode('{"results":3}', 'Europe/Istanbul')]).toEqual([undefined, undefined, undefined])
})

type Seen = { urls: string[] }

// Stands for the skins mod: only an owner writes its value, here the person's answer.
const SKINS = {
  name: 'skins',
  register(on: any) {
    on('command.run', { command: 'answer' }, async ($: any, e: any) => {
      await $.state.set({ plugin: 'skins', key: 'weather' }, e.args)
      return {}
    })
    on('command.run', { command: 'place' }, async ($: any, e: any) => {
      await $.state.set({ plugin: 'skins', key: 'place' }, JSON.parse(e.args))
      return {}
    })
  },
}
const WITH_SKINS = { plugins: [SKINS] }

// A machine whose table of zones has no row for its zone (the fixtures read every unknown file as empty), as on
// Windows, which has no table at all. Open-Meteo answers the geocoder and the forecast.
async function windows($: any, on: any, opts: { env?: Record<string, string> } = {}): Promise<Seen & { store: Map<string, unknown>; clock: { advance(ms: number): Promise<void> } }> {
  const seen: Seen = { urls: [] }
  on('http.fetch', (_: any, e: { url: string }) => {
    seen.urls.push(e.url)
    const text = e.url.includes('geocoding') ? JSON.stringify({ results: [{ latitude: 41.01384, longitude: 28.94966, timezone: ZONE }] }) : JSON.stringify({ current: { weather_code: RAIN } })

    return { value: { status: 200, ok: true, headers: {}, text } }
  })

  const { world, clock } = await setup($, on, { env: opts.env ?? {} })

  return { urls: seen.urls, store: world.store, clock }
}

const answer = ($: any, value: string) => $.command.run({ command: 'answer', args: value } as never)
const sourceOf = async ($: any): Promise<string> => String((await (await $.ui.mount(BACKDROP)).find({ type: 'Svg' }))?.props?.source)
// The ask runs on a timer of its own: a tick of the clock lets it run.
const settle = (clock: { advance(ms: number): Promise<void> }) => clock.advance(1)

// The answer and the forecast come in the background: drawn again until the drawing shows what is looked for.
async function drawnUntil($: any, seen: { clock: { advance(ms: number): Promise<void> } }, isDone: (source: string) => boolean): Promise<string> {
  let source = await sourceOf($)
  for (let i = 0; i < 40 && !isDone(source); i += 1) {
    await settle(seen.clock)
    source = await sourceOf($)
  }

  return source
}

test('unanswered, nothing leaves the machine: no geocoder, no forecast, the sky by the hour alone', async ($: any, on: any) => {
  const seen = await windows($, on)
  await sourceOf($)
  await settle(seen.clock)

  expect(seen.urls).toEqual([])
})

test('a yes on Windows: the city is looked up by name once and kept, the forecast follows at once, a no takes it away', WITH_SKINS, async ($: any, on: any) => {
  const seen = await windows($, on)
  await sourceOf($)
  await answer($, 'on')
  const rainy = await drawnUntil($, seen, source => source.includes(DROP))

  expect(rainy).toContain(DROP)
  // The rain came in as a change: it thickens once, then the drawing is made again without the change.
  expect(rainy).toContain('class="b-fin"')
  await seen.clock.advance(SETTLE_MS)
  expect(await sourceOf($)).not.toContain('class="b-fin"')
  expect(seen.urls[0]).toContain(`geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityOfZone(ZONE) ?? '')}`)
  expect(seen.urls.some(url => url.includes('latitude=41.0&longitude=28.9'))).toBe(true)
  expect(seen.store.get(`place:${ZONE}`)).toBe('41.01384,28.94966')

  await answer($, 'off')
  // The rain thins away over the change, and is gone once it has played.
  expect(await drawnUntil($, seen, source => source.includes('class="b-wold"'))).toContain(DROP)
  await seen.clock.advance(SETTLE_MS)
  expect(await sourceOf($)).not.toContain(DROP)
  // Asked again: the city's place is the one kept, not looked up a second time.
  await answer($, 'on')
  await drawnUntil($, seen, source => source.includes(DROP))
  expect(seen.urls.filter(url => url.includes('geocoding'))).toHaveLength(1)
})

test('MODZ_WEATHER=off wins over a yes: nothing is asked for', WITH_SKINS, async ($: any, on: any) => {
  const seen = await windows($, on, { env: { MODZ_WEATHER: 'off' } })
  await answer($, 'on')
  await sourceOf($)
  await settle(seen.clock)

  expect(seen.urls).toEqual([])
})

test('a place the person types moves the shore at once, and its weather is asked for there; cleared, all goes back', WITH_SKINS, async ($: any, on: any) => {
  const seen = await windows($, on)
  const choose = (place: unknown) => $.command.run({ command: 'place', args: JSON.stringify(place) } as never)
  // The first of the dunes.
  const DUNE = 'class="f-sand1" d="M-210 0Q'
  await answer($, 'on')
  await drawnUntil($, seen, source => source.includes(DROP))
  await choose({ name: 'Cairo', lat: 30.04, lon: 31.24 })
  expect(await drawnUntil($, seen, source => source.includes(DUNE))).toContain(DUNE)
  for (let i = 0; i < 40 && !seen.urls.some(url => url.includes('latitude=30.0&longitude=31.2')); i += 1) await settle(seen.clock)
  expect(seen.urls.some(url => url.includes('latitude=30.0&longitude=31.2'))).toBe(true)
  // The place is known: no name is looked up for it.
  expect(seen.urls.filter(url => url.includes('geocoding'))).toHaveLength(1)

  await choose(null)
  expect(await drawnUntil($, seen, source => !source.includes(DUNE))).not.toContain(DUNE)
})

test('with the weather off a typed place still moves the shore, and nothing leaves the machine', WITH_SKINS, async ($: any, on: any) => {
  const seen = await windows($, on)
  const before = await sourceOf($)
  await $.command.run({ command: 'place', args: JSON.stringify({ name: 'Paris', lat: 48.86, lon: 2.35 }) } as never)

  expect(await drawnUntil($, seen, source => source !== before)).not.toBe(before)
  expect(seen.urls).toEqual([])
})

test('weather: the wind is read from the same answer, in three strengths, and never guessed', () => {
  const said = (speed: unknown) => windOfText(JSON.stringify({ current: { weather_code: 0, wind_speed_10m: speed } }))
  expect([0, 19, 20, 38, 39, 90].map(said)).toEqual([0, 0, 1, 1, 2, 2])
  expect([undefined, 'strong', -3, null].map(said)).toEqual([undefined, undefined, undefined, undefined])
  expect([windOfText('not json'), windOfText('null'), windOfText('{}')]).toEqual([undefined, undefined, undefined])
})

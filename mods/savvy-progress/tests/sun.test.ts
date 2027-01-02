import { expect } from 'claude-code/testing'

import { sceneSvg } from '../hooks/strip-scene'
import { isWhite, moonOf, placeFromText, placeOfZone, skyOf, sunTimes } from '../hooks/sun'
import { airOfText, weatherOfText, weatherUrl } from '../hooks/weather'
import type { Weather } from '../hooks/weather'
import { cityNamed } from '../hooks/cities'
import { placeKnown, seasonOf, whereOf } from '../hooks/where'
import { test } from './fixtures'

const MINUTE = 60_000
const ISTANBUL = { lat: 41.0167, lon: 28.9667 }
const at = (iso: string): number => Date.parse(iso)
const isNear = (value: number | undefined, want: number): boolean => value !== undefined && Math.abs(value - want) < 0.001

test('sun: at the equator on the equinox the day runs about six to six', async () => {
  const times = sunTimes(at('2026-03-20T12:00:00Z'), { lat: 0, lon: 0 })
  if (typeof times === 'string') throw new Error('the equator has a sunrise')
  expect(Math.abs(times.rise - at('2026-03-20T06:00:00Z'))).toBeLessThan(15 * MINUTE)
  expect(Math.abs(times.set - at('2026-03-20T18:00:00Z'))).toBeLessThan(15 * MINUTE)
})

test('sun: Istanbul has a longer day in June than in December; the far north has none in December', async () => {
  const span = (iso: string): number => {
    const times = sunTimes(at(iso), ISTANBUL)

    return typeof times === 'string' ? 0 : times.set - times.rise
  }
  expect(span('2026-06-21T09:00:00Z')).toBeGreaterThan(span('2026-12-21T09:00:00Z') + 5 * 60 * MINUTE)
  expect(sunTimes(at('2026-12-21T09:00:00Z'), { lat: 78, lon: 15 })).toBe('night')
  expect(sunTimes(at('2026-06-21T09:00:00Z'), { lat: 78, lon: 15 })).toBe('day')
})

test('sun: the sky follows the place, and the sun crosses it from left to right', async () => {
  // 14 November in Istanbul (UTC+3): the sun is up from about 07:45 to 17:45.
  expect(skyOf(at('2026-11-14T01:00:00Z'), ISTANBUL).phase).toBe('night')
  expect(skyOf(at('2026-11-14T05:00:00Z'), ISTANBUL)).toEqual({ phase: 'dawn', at: expect.any(Number) })
  const noon = skyOf(at('2026-11-14T09:45:00Z'), ISTANBUL)
  expect(noon.phase).toBe('day')
  expect(Math.abs(noon.at - 0.5)).toBeLessThan(0.05)
  expect(skyOf(at('2026-11-14T14:30:00Z'), ISTANBUL).phase).toBe('dusk')
  expect(skyOf(at('2026-11-14T13:00:00Z'), ISTANBUL).at).toBeGreaterThan(noon.at)
  // The same moment is the middle of the day half a world away.
  expect(skyOf(at('2026-11-14T01:00:00Z'), { lat: 35.68, lon: 139.69 }).phase).toBe('day')
})

test('sun: a place is read from the zone table and from "lat,lon"', async () => {
  const place = placeOfZone('# comment\nTR\t+4101+02858\tEurope/Istanbul\nUS\t+404251-0740023\tAmerica/New_York\tEastern', 'Europe/Istanbul')
  expect(isNear(place?.lat, 41.0167)).toBe(true)
  expect(isNear(place?.lon, 28.9667)).toBe(true)
  expect(isNear(placeOfZone('US\t+404251-0740023\tAmerica/New_York\tEastern', 'America/New_York')?.lon, -74.0064)).toBe(true)
  expect(placeOfZone('', 'Europe/Istanbul')).toBeUndefined()
  expect(placeFromText('41.01, 28.97')).toEqual({ lat: 41.01, lon: 28.97 })
  expect(placeFromText(undefined)).toBeUndefined()
  expect(placeFromText('nowhere')).toBeUndefined()
})

test('sun: the scene draws the sun further right as the day goes on', async () => {
  const sunX = (dayPart: number): number => {
    const { source } = sceneSvg({ width: 800, crew: [], mood: 'sleeping', steps: [], sky: { phase: 'day', at: dayPart } })

    return Number(/<circle cx="([\d.]+)" cy="\d+" r="6"/.exec(source)?.[1])
  }
  expect(sunX(0.2)).toBeLessThan(sunX(0.5))
  expect(sunX(0.5)).toBeLessThan(sunX(0.9))
})

test('weather: Open-Meteo codes become what the scene draws; anything else is no weather', async () => {
  const kind = (code: unknown) => weatherOfText(JSON.stringify({ current: { weather_code: code } }))
  expect([0, 1, 2, 3, 48, 63, 75, 81, 86, 99].map(kind)).toEqual(['clear', 'clear', 'cloudy', 'overcast', 'fog', 'rain', 'snow', 'rain', 'snow', 'storm'])
  expect([kind(-1), kind(120), kind('63'), weatherOfText('not json'), weatherOfText('null'), weatherOfText('{}')]).toEqual([undefined, undefined, undefined, undefined, undefined, undefined])
})

test('weather: how hard it falls and whether snow lies come with it; what is not said is not made up', async () => {
  const air = (current: unknown) => airOfText(JSON.stringify({ current }))
  expect([51, 61, 63, 65, 71, 75, 82].map(code => air({ weather_code: code }).force)).toEqual([0, 0, 1, 2, 0, 2, 2])
  expect([air({ weather_code: 0, snow_depth: 0.2 }).isWhite, air({ weather_code: 73, snow_depth: 0 }).isWhite, air({ weather_code: 73 }).isWhite, airOfText('not json').isWhite]).toEqual([true, false, undefined, undefined])
  expect([isWhite({ weather: 'snow' }), isWhite({ weather: 'snow', isWhite: false }), isWhite({ weather: 'clear', isWhite: true }), isWhite({})]).toEqual([true, false, true, false])
})

test('sun: a place has its own kind of shore; the tropics are warm the year round', async () => {
  expect([{ lat: 41.01, lon: 28.97 }, { lat: 41.1, lon: 29.1 }, { lat: 39.9, lon: 32.9 }, { lat: 1.3, lon: 103.8 }, { lat: 69.6, lon: 18.9 }, undefined].map(whereOf)).toEqual(['istanbul', 'istanbul', 'ankara', 'tropic', 'north', 'coast'])
  expect([seasonOf(at('2027-01-02T12:00:00Z'), ISTANBUL), seasonOf(at('2027-01-02T12:00:00Z'), { lat: 1.3, lon: 103.8 }), seasonOf(at('2027-01-02T12:00:00Z'), { lat: -33.9, lon: 151.2 })]).toEqual(['winter', 'summer', 'summer'])
  // Known without a table of zones and without asking anyone, which Windows has not.
  expect(whereOf(placeKnown('Europe/Istanbul'))).toBe('istanbul')
  expect(['America/New_York', 'GB', 'Asia/Tokyo'].map(zone => whereOf(placeKnown(zone)))).toEqual(['newyork', 'london', 'tokyo'])
  expect([placeKnown('Europe/Madrid'), placeKnown('Etc/UTC')]).toEqual([undefined, undefined])
})

test('sun: a place with no skyline of its own is drawn as the land it lies in, wherever on earth it is', () => {
  const PLACES = {
    coast: { Barcelona: [41.39, 2.17], Sydney: [-33.87, 151.21], Antalya: [36.89, 30.7], Trabzon: [41.0, 39.72] },
    plain: { Warsaw: [52.23, 21.01], Chicago: [41.6, -88.5], Budapest: [47.5, 19.04] },
    mountain: { Innsbruck: [47.27, 11.39], Kathmandu: [27.72, 85.32], Erzurum: [39.9, 41.27] },
    desert: { Cairo: [30.04, 31.24], Riyadh: [24.71, 46.68], Phoenix: [33.45, -112.07] },
    north: { Tromso: [69.65, 18.96], Reykjavik: [64.15, -21.94] },
    tropic: { Singapore: [1.35, 103.82], Honolulu: [21.31, -157.86] },
  } as const
  const found = Object.fromEntries(Object.values(PLACES).flatMap(cities => Object.entries(cities).map(([name, [lat, lon]]) => [name, whereOf({ lat, lon })])))
  const want = Object.fromEntries(Object.entries(PLACES).flatMap(([where, cities]) => Object.keys(cities).map(name => [name, where])))
  expect(found).toEqual(want)
  // It never snows on the dunes by the calendar alone.
  expect([seasonOf(at('2027-01-02T12:00:00Z'), { lat: 30.04, lon: 31.24 }), seasonOf(at('2027-01-02T12:00:00Z'), { lat: 47.27, lon: 11.39 })]).toEqual(['summer', 'winter'])
})

test('sun: a city with a skyline is known by its name in English and in Turkish, however it is typed', () => {
  expect(['istanbul', 'İSTANBUL', ' Londra ', 'new  york', 'NYC', 'Izmir', 'izmir', 'İzmir'].map(name => cityNamed(name)?.name)).toEqual(['Istanbul', 'Istanbul', 'London', 'New York', 'New York', 'Izmir', 'Izmir', 'Izmir'])
  expect([cityNamed('Paris, Texas'), cityNamed(''), cityNamed('Lon')]).toEqual([undefined, undefined, undefined])
})

test('weather: only a rounded place is sent', async () => {
  expect(weatherUrl({ lat: 41.016666, lon: 28.966666 })).toBe('https://api.open-meteo.com/v1/forecast?latitude=41.0&longitude=29.0&current=weather_code,wind_speed_10m,snow_depth')
})

test('weather: rain falls in the scene, a clear sky has no clouds, no weather draws the fair sky', async () => {
  const drawn = (weather?: Weather): string => sceneSvg({ width: 800, crew: [], mood: 'sleeping', steps: [], sky: { phase: 'day', at: 0.5, weather } }).source
  const count = (source: string, cls: string): number => source.split(`class="${cls}"`).length - 1
  expect(count(drawn('rain'), 'drop')).toBeGreaterThan(40)
  expect(count(drawn('snow'), 'flake')).toBeGreaterThan(40)
  expect(count(drawn('storm'), 'bolt')).toBe(1)
  expect(count(drawn('fog'), 'fog')).toBe(1)
  expect(count(drawn('clear'), 'cloud')).toBe(0)
  expect(count(drawn(), 'drop') + count(drawn(), 'veil')).toBe(0)
  expect(count(drawn('overcast'), 'veil')).toBe(1)
})

test('moon: new on the days of two solar eclipses, full on the full moon before Christmas 2026, half a week between', () => {
  expect([at('2024-04-08T18:20:00Z'), at('2026-08-12T17:40:00Z')].map(moonOf)).toEqual([0, 0])
  expect(moonOf(at('2026-12-24T01:28:00Z'))).toBe(4)
  expect([moonOf(at('2026-12-17T06:00:00Z')), moonOf(at('2026-12-31T06:00:00Z'))]).toEqual([2, 6])
  // Before the new moon it counts from, too.
  expect(moonOf(at('1999-12-22T17:30:00Z'))).toBe(4)
})

test('season: by the month, and half a year on south of the equator', () => {
  const months = ['01', '04', '07', '10', '12'].map(month => at(`2026-${month}-15T12:00:00Z`))
  expect(months.map(now => seasonOf(now, ISTANBUL))).toEqual(['winter', 'spring', 'summer', 'autumn', 'winter'])
  expect(months.map(now => seasonOf(now, { lat: -33.9, lon: 18.4 }))).toEqual(['summer', 'autumn', 'winter', 'spring', 'summer'])
  expect(seasonOf(months[0] ?? 0, undefined)).toBe('winter')
})

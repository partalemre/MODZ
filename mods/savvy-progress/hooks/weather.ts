import type { Force, Place, Wind } from './sun'

// The weather over the strip's scene, asked of Open-Meteo (free, no key, no account). Only the place rounded to
// a tenth of a degree (about a town's width) leaves the machine, and only once the person said yes (the skins
// mod's one question, `skins.weather`) or MODZ_WEATHER=on: off by default.

/** What the sky is doing, as the scene draws it. */
export type Weather = 'clear' | 'cloudy' | 'overcast' | 'fog' | 'rain' | 'snow' | 'storm'

// Open-Meteo works the present weather out anew each quarter of an hour; a question that got no answer is asked again sooner.
export const WEATHER_EVERY_MS = 15 * 60_000
export const WEATHER_AGAIN_MS = 3 * 60_000

export const weatherUrl = (place: Place): string =>
  `https://api.open-meteo.com/v1/forecast?latitude=${place.lat.toFixed(1)}&longitude=${place.lon.toFixed(1)}&current=weather_code,wind_speed_10m,snow_depth`

// The WMO weather codes Open-Meteo answers with, by where each kind starts.
const KINDS: readonly [from: number, kind: Weather][] = [
  [0, 'clear'],
  [2, 'cloudy'],
  [3, 'overcast'],
  [45, 'fog'],
  [51, 'rain'],
  [71, 'snow'],
  [80, 'rain'],
  [85, 'snow'],
  [95, 'storm'],
]
const CODE_MAX = 99

type Current = { weather_code?: unknown; wind_speed_10m?: unknown; snow_depth?: unknown }
function currentOf(text: string): Current | undefined {
  try {
    return (JSON.parse(text) as { current?: Current } | null)?.current
  } catch {
    return undefined
  }
}

// Where a breeze that moves small trees starts, and a strong wind that sways whole ones (Beaufort 4 and 6), in km/h.
const WIND_FROM = { breeze: 20, strong: 39 }

/** How hard it blows by Open-Meteo's answer `text` (km/h ten metres up), or undefined when it does not say. */
export function windOfText(text: string): Wind | undefined {
  const speed = currentOf(text)?.wind_speed_10m
  if (typeof speed !== 'number' || !(speed >= 0)) return undefined
  if (speed >= WIND_FROM.strong) return 2

  return speed >= WIND_FROM.breeze ? 1 : 0
}

/** The weather in Open-Meteo's answer `text`, or undefined when it is not one. */
export function weatherOfText(text: string): Weather | undefined {
  const code = currentOf(text)?.weather_code
  if (typeof code !== 'number' || !(code >= 0 && code <= CODE_MAX)) return undefined

  return KINDS.findLast(([from]) => code >= from)?.[1]
}

// The codes of what falls lightly and of what pours; the rest fall plainly (rain 51 to 67 and 80 to 82, snow 71 to 77 and
// 85 to 86, thunder 95 to 99).
const LIGHT: readonly number[] = [51, 53, 56, 61, 66, 71, 77, 80, 85]
const HEAVY: readonly number[] = [65, 67, 75, 82, 86, 96, 99]
// Snow this deep, in metres, hides the ground.
const WHITE_FROM = 0.01

/** What else the answer `text` says of the air: how hard it falls, and whether snow lies on the ground, each only if told. */
export function airOfText(text: string): { force?: Force; isWhite?: boolean } {
  const { weather_code: code, snow_depth: deep } = currentOf(text) ?? {}

  return {
    ...(typeof code === 'number' && code >= 51 ? { force: LIGHT.includes(code) ? 0 : HEAVY.includes(code) ? 2 : 1 } : {}),
    ...(typeof deep === 'number' && deep >= 0 ? { isWhite: deep >= WHITE_FROM } : {}),
  }
}

/** Whether to ask for the weather: MODZ_WEATHER `on` or `off` wins; else the person's answer to the skins mod's question. */
export const isWeatherOn = (env: string | undefined, answer: unknown): boolean => (env === 'on' || env === 'off' ? env === 'on' : answer === 'on')

/**
 * The city a time zone is named after, as a geocoder takes it: `Europe/Istanbul` → `Istanbul`,
 * `America/Argentina/Buenos_Aires` → `Buenos Aires`. None for a zone with no city (`UTC`, `Etc/GMT+3`).
 */
export function cityOfZone(zone: string): string | undefined {
  const parts = zone.split('/')
  const city = parts.at(-1)?.replaceAll('_', ' ').trim()
  if (parts.length < 2 || parts[0] === 'Etc' || city === undefined || !/^[\p{L} .'-]+$/u.test(city)) return undefined

  return city
}

// Where no table of zones is on disk (Windows), the zone's city is looked up by name: the city's name leaves the
// machine, which says no more than the time zone itself.
export const geocodeUrl = (city: string): string => `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=10&format=json`

const isLat = (value: unknown): value is number => typeof value === 'number' && Math.abs(value) <= 90
const isLon = (value: unknown): value is number => typeof value === 'number' && Math.abs(value) <= 180

/** The place in Open-Meteo's geocoding answer `text` that lies in time zone `zone`: a namesake elsewhere is not it. */
export function placeOfGeocode(text: string, zone: string): Place | undefined {
  let results: unknown
  try {
    results = (JSON.parse(text) as { results?: unknown } | null)?.results
  } catch {
    return undefined
  }
  if (!Array.isArray(results)) return undefined
  const found = (results as { latitude?: unknown; longitude?: unknown; timezone?: unknown }[]).find(one => one?.timezone === zone && isLat(one.latitude) && isLon(one.longitude))

  return found === undefined ? undefined : { lat: found.latitude as number, lon: found.longitude as number }
}

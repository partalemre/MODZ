import type { Place } from './sun'

// The weather over the strip's scene, asked of Open-Meteo (free, no key, no account). Only the place rounded to
// a tenth of a degree (about a town's width) leaves the machine, and only once the person said yes (the skins
// mod's one question, `skins.weather`) or MODZ_WEATHER=on: off by default.

/** What the sky is doing, as the scene draws it. */
export type Weather = 'clear' | 'cloudy' | 'overcast' | 'fog' | 'rain' | 'snow' | 'storm'

export const WEATHER_EVERY_MS = 30 * 60_000

export const weatherUrl = (place: Place): string =>
  `https://api.open-meteo.com/v1/forecast?latitude=${place.lat.toFixed(1)}&longitude=${place.lon.toFixed(1)}&current=weather_code`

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

/** The weather in Open-Meteo's answer `text`, or undefined when it is not one. */
export function weatherOfText(text: string): Weather | undefined {
  let code: unknown
  try {
    code = (JSON.parse(text) as { current?: { weather_code?: unknown } } | null)?.current?.weather_code
  } catch {
    return undefined
  }
  if (typeof code !== 'number' || !(code >= 0 && code <= CODE_MAX)) return undefined

  return KINDS.findLast(([from]) => code >= from)?.[1]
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

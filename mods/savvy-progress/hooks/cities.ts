import type { Place, Where } from './sun'

// The cities whose skylines are drawn (backdrop-places.ts): where each one is, so a place is known for one of them without
// asking anybody, and what it is called, so that typing its name is enough (the skins mod's place setting).

/** A shore that is a city's own. */
export type Town = Exclude<Where, 'tropic' | 'north' | 'desert' | 'mountain' | 'plain' | 'coast'>
/** `zone`: the time zone named after it, by which it is known where the system keeps no table of zones (Windows); `km`:
 *  how far from its middle it is still itself; `also`: other names it is typed by. */
export type City = Place & { km: number; name: string; tr?: string; zone?: string; also?: readonly string[] }
export const CITIES: Readonly<Record<Town, City>> = {
  istanbul: { lat: 41.02, lon: 28.97, km: 70, name: 'Istanbul', tr: 'İstanbul', zone: 'Europe/Istanbul' },
  ankara: { lat: 39.92, lon: 32.85, km: 45, name: 'Ankara' },
  izmir: { lat: 38.42, lon: 27.14, km: 45, name: 'Izmir', tr: 'İzmir' },
  london: { lat: 51.51, lon: -0.13, km: 45, name: 'London', tr: 'Londra', zone: 'Europe/London' },
  paris: { lat: 48.86, lon: 2.35, km: 40, name: 'Paris', zone: 'Europe/Paris' },
  berlin: { lat: 52.52, lon: 13.4, km: 40, name: 'Berlin', zone: 'Europe/Berlin' },
  newyork: { lat: 40.71, lon: -74.01, km: 45, name: 'New York', zone: 'America/New_York', also: ['nyc', 'new york city'] },
  sanfrancisco: { lat: 37.77, lon: -122.42, km: 60, name: 'San Francisco', also: ['sf'] },
  tokyo: { lat: 35.68, lon: 139.75, km: 50, name: 'Tokyo', zone: 'Asia/Tokyo', also: ['tokio'] },
}

/** A name as it is compared: no capitals, no accents, the dotless ı an i. */
export const plainName = (text: string): string =>
  text.normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i').toLowerCase().replace(/\s+/g, ' ').trim()

/** The city `text` names, in English or in Turkish. */
export const cityNamed = (text: string): City | undefined =>
  Object.values(CITIES).find(({ name, tr, also = [] }) => [name, tr ?? name, ...also].some(known => plainName(known) === plainName(text)))

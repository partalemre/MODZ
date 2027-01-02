// Where the person is, as they typed it: the shore behind the chat, its sun and its weather (savvy-progress draws them) go by
// it. Kept in this mod's store for every folder and session. Nothing typed means automatic, the city of the system's time
// zone, which is right for many people and wrong for anyone in another city of the same zone.

/** A place the person chose; null is automatic. */
export type PlaceAnswer = { name: string; lat: number; lon: number } | null

/** The store's key, and the state's: savvy-progress reads `{ plugin: 'skins', key: 'place' }`. */
export const PLACE_KEY = 'place'

const isWithin = (value: unknown, most: number): value is number => typeof value === 'number' && Math.abs(value) <= most
export function parsePlace(raw: unknown): PlaceAnswer {
  const { name, lat, lon } = (raw ?? {}) as Record<string, unknown>

  return typeof name === 'string' && name !== '' && isWithin(lat, 90) && isWithin(lon, 180) ? { name, lat, lon } : null
}

// The engine's reach, bound in register.tsx. `lookUp`: the text at an address.
export type PlaceHost = {
  storeSet(key: string, value: unknown): Promise<void>
  setPlace(place: PlaceAnswer): Promise<unknown>
  lookUp(url: string): Promise<string>
}

/** Only the typed name is sent, and only for a city this mod does not know by itself. */
export const placeUrl = (city: string, lang: string): string =>
  `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=10&language=${lang}&format=json`

// A name as it is compared: no capitals, no accents.
const bare = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

type Found = { name?: unknown; latitude?: unknown; longitude?: unknown; country?: unknown; country_code?: unknown; admin1?: unknown }
/** The place in Open-Meteo's answer `text`: the first, or with `region` ("Paris, Texas") the first that lies in it. */
export function placeIn(text: string, region: string): PlaceAnswer {
  let results: unknown
  try {
    results = (JSON.parse(text) as { results?: unknown } | null)?.results
  } catch {
    return null
  }
  const all = Array.isArray(results) ? (results as Found[]) : []
  const inRegion = ({ country, country_code: code, admin1 }: Found): boolean =>
    region === '' || [country, code, admin1].some(part => typeof part === 'string' && bare(part) === bare(region))
  const found = all.find(one => parsePlace({ name: one.name, lat: one.latitude, lon: one.longitude }) !== null && inRegion(one))

  return found === undefined ? null : parsePlace({ name: [found.name, found.country].filter(part => typeof part === 'string' && part !== '').join(', '), lat: found.latitude, lon: found.longitude })
}

export async function keepPlace(host: PlaceHost, place: PlaceAnswer): Promise<void> {
  await host.storeSet(PLACE_KEY, place)
  await host.setPlace(place)
}

const AUTO = ['auto', 'otomatik']
/** `/skin place <city>`: the city as typed, null for `auto`; 'usage' for the word alone; undefined for other words. */
export function placeWord(args: string): string | null | 'usage' | undefined {
  const [, head = '', city = ''] = /^\s*(\S+)\s*(.*?)\s*$/s.exec(args) ?? []
  if (head.toLowerCase() !== PLACE_KEY) return undefined

  return city === '' ? 'usage' : AUTO.includes(city.toLowerCase()) ? null : city
}

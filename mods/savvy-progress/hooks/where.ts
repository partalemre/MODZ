import { CITIES } from './cities'
import type { City, Town } from './cities'
import { landAt } from './lands'
import { TROPIC } from './sun'
import type { Place, Season, Where } from './sun'

// Which shore a place is drawn as (backdrop-places.ts): a city with a skyline of its own, or else the kind of land it
// lies in; and what season it is there. Worked out on this machine: nothing is asked of anybody.

const ALIASES: Readonly<Record<string, Town>> = { 'Asia/Istanbul': 'istanbul', Turkey: 'istanbul', GB: 'london', Japan: 'tokyo', 'US/Eastern': 'newyork' }
const KM_PER_DEGREE = 111.2
const kmTo = (place: Place, city: Place): number =>
  Math.hypot(place.lat - city.lat, (place.lon - city.lon) * Math.cos((city.lat * Math.PI) / 180)) * KM_PER_DEGREE

// Past this far north (or south) the land is fjords and the lights an ordinary sight.
const POLAR = 60
const LANDS = { c: 'coast', d: 'desert', m: 'mountain', p: 'plain' } as const
/** What `place` is drawn as; nowhere known is a coast. */
export function whereOf(place: Place | undefined): Where {
  if (place === undefined) return 'coast'
  const town = (Object.entries(CITIES) as [Town, City][]).find(([, city]) => kmTo(place, city) <= city.km)?.[0]
  if (town !== undefined) return town
  const far = Math.abs(place.lat)
  if (far >= POLAR) return 'north'
  const land = LANDS[landAt(place) ?? 'c']

  return land === 'coast' && far < TROPIC ? 'tropic' : land
}

/** The city of `zone` where this mod knows it by itself: nothing has to be looked up. */
export function placeKnown(zone: string): Place | undefined {
  const city = CITIES[ALIASES[zone] ?? 'istanbul']
  const found = ALIASES[zone] === undefined ? Object.values(CITIES).find(one => one.zone === zone) : city

  return found === undefined ? undefined : { lat: found.lat, lon: found.lon }
}

// A quarter each from March on; south of the equator the year runs half a turn ahead. In the tropics it is always summer,
// and so it is in a desert as far from them as Cairo or Phoenix.
const SEASONS: readonly Season[] = ['winter', 'spring', 'summer', 'autumn']
const WARM_DESERT = 35
export function seasonOf(now: number, place: Place | undefined): Season {
  const far = Math.abs(place?.lat ?? 45)
  if (far < TROPIC || (far < WARM_DESERT && whereOf(place) === 'desert')) return 'summer'
  const quarter = Math.floor(((new Date(now).getMonth() + 1) % 12) / 3)

  return SEASONS[(quarter + ((place?.lat ?? 0) < 0 ? 2 : 0)) % SEASONS.length] ?? 'summer'
}

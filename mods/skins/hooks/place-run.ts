// Setting the place, from the Look page or from `/skin place`: what is done, and the one line said about it. The cities
// known without asking are savvy-progress' own, which draws them.
import { cityNamed } from '../../savvy-progress/hooks/cities'
import { cityOfZone } from '../../savvy-progress/hooks/weather'
import { lang } from './lang'
import { keepPlace, placeIn, placeUrl } from './place-pref'
import type { PlaceAnswer, PlaceHost } from './place-pref'
import { say } from './words'

/** The place `asked` names: one of the drawn cities without asking anybody, else by Open-Meteo's list of places. */
async function findPlace(host: Pick<PlaceHost, 'lookUp'>, asked: string, lang: string): Promise<PlaceAnswer> {
  const known = cityNamed(asked)
  if (known !== undefined) return { name: nameIn(known, lang), lat: known.lat, lon: known.lon }
  const [city = '', ...region] = asked.split(',').map(part => part.trim())

  return city === '' ? null : placeIn(await host.lookUp(placeUrl(city, lang)), region.join(' '))
}
const nameIn = ({ name, tr }: { name: string; tr?: string }, lang: string): string => (lang === 'tr' ? (tr ?? name) : name)

/** The city gone by while nothing is chosen: the one the time zone is named after. */
export function cityHere(lang: string, zone = Intl.DateTimeFormat().resolvedOptions().timeZone): string | undefined {
  const city = cityOfZone(zone)
  const known = city === undefined ? undefined : cityNamed(city)

  return known === undefined ? city : nameIn(known, lang)
}

/** Moves the shore to `asked`, or with null back to the time zone's city. A city not found changes nothing. */
export async function runPlace(host: PlaceHost, asked: string | null): Promise<{ isDone: boolean; text: string }> {
  const words = say()
  if (asked === null) {
    await keepPlace(host, null)

    return { isDone: true, text: words.placeAuto(cityHere(lang())) }
  }

  try {
    const place = await findPlace(host, asked, lang())
    if (place === null) return { isDone: false, text: words.placeUnknown(asked) }
    await keepPlace(host, place)

    return { isDone: true, text: words.placeSet(place.name) }
  } catch {
    return { isDone: false, text: words.placeUnreached }
  }
}

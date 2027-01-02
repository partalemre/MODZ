// Setting the place, from the Look page or from `/skin place`: what is done, and the one line said about it.
import { lang } from './lang'
import { cityHere, findPlace, keepPlace } from './place-pref'
import type { PlaceHost } from './place-pref'
import { say } from './words'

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

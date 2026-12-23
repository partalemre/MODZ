import type { StripIo } from './strip'
import { moonOf, seasonOf, skyOf } from './sun'
import type { Sky } from './sun'

/** The whole sky at `now`: the sun's place and the moon's phase and the season worked out here, the weather and the
 *  wind as last heard, where the person asked for them. */
export async function skyNow(io: Pick<StripIo, 'place' | 'weather' | 'wind'>, now: number): Promise<Sky> {
  const place = await io.place().catch(() => undefined)
  const wind = await io.wind().catch(() => undefined)

  return { ...skyOf(now, place), season: seasonOf(now, place), moon: moonOf(now), weather: await io.weather().catch(() => undefined), ...(wind === undefined ? {} : { wind }) }
}

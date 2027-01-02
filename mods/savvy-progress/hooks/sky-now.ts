import type { StripIo } from './strip'
import { moonOf, skyOf } from './sun'
import type { Sky } from './sun'
import { seasonOf, whereOf } from './where'

/** The whole sky at `now`: the sun's place, the moon's phase, the season and what kind of place it is worked out here;
 *  the weather, the wind and the rest as last heard, where the person asked for them. */
export async function skyNow(io: Pick<StripIo, 'place' | 'weather' | 'wind' | 'air'>, now: number): Promise<Sky> {
  const place = await io.place().catch(() => undefined)
  const wind = await io.wind().catch(() => undefined)
  const weather = await io.weather().catch(() => undefined)
  const { force, isWhite } = (await io.air?.().catch(() => undefined)) ?? {}

  return {
    ...skyOf(now, place),
    season: seasonOf(now, place),
    moon: moonOf(now),
    where: whereOf(place),
    weather,
    ...(wind === undefined ? {} : { wind }),
    ...(force === undefined ? {} : { force }),
    ...(isWhite === undefined ? {} : { isWhite }),
  }
}

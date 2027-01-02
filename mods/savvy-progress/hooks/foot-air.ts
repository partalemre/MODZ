// The sky's part in the foot scene, as few plain facts: night or not, the season, what falls, how hard it blows and how
// the light falls. hooks/foot.ts fills it from the strip's sky; the scene's drawers (foot-near.tsx, foot-far.tsx,
// foot-life.tsx) go by it, and their colours are the shore's own (foot-ground.ts). Coarse on purpose: a Client is told
// again only when one of these really changes.
import { kindOf } from './sky-palette'
import { groundOf, isWhite } from './sun'
import type { Force, Phase, Season, Sky, Where, Wind } from './sun'
import type { Weather } from './weather'

/** `isWhite`: snow lies on the ground; `where`: told only where the ground is no park (sun.ts, groundOf). `lean`: how far to the side a shadow falls, in shares of what casts it; 0 under a dull sky, which casts none. */
export type Air = { isNight: boolean; season: Season; wind: Wind; lean: number; weather?: Weather; force?: Force; isWhite?: boolean; where?: Where }

const NIGHT: readonly string[] = ['night', 'dusk']
const LEAN: Record<Phase, number> = { dawn: 1, day: 0.4, dusk: 1, night: 0.6 }

export const airOf = (sky: Sky): Air => ({
  isNight: NIGHT.includes(sky.phase),
  season: sky.season ?? 'summer',
  wind: sky.wind ?? 0,
  lean: kindOf(sky.weather) === 'clear' ? LEAN[sky.phase] : 0,
  ...(sky.weather === undefined ? {} : { weather: sky.weather }),
  ...(sky.force === undefined ? {} : { force: sky.force }),
  ...(isWhite(sky) || sky.weather === 'snow' ? { isWhite: isWhite(sky) } : {}),
  ...(sky.where === undefined || groundOf(sky) === 'park' ? {} : { where: sky.where }),
})

/** Whether drops or flakes come down over the scene. */
export const isWet = (air: Air): boolean => air.weather === 'rain' || air.weather === 'storm'
export const isSnowy = (air: Air): boolean => air.weather === 'snow'

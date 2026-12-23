// The sky's part in the foot scene, as few plain facts: night or not, the season's colours, what falls and how hard it
// blows. hooks/foot.ts fills it from the strip's sky; the scene's Clients (foot-near.tsx, foot-far.tsx, foot-life.tsx)
// draw by it. Coarse on purpose: a Client is told again only when one of these really changes.
import type { Season, Sky, Wind } from './sun'
import type { Weather } from './weather'

export type Air = { isNight: boolean; season: Season; wind: Wind; weather?: Weather }

const NIGHT: readonly string[] = ['night', 'dusk']

export const airOf = (sky: Sky): Air => ({
  isNight: NIGHT.includes(sky.phase),
  season: sky.season ?? 'summer',
  wind: sky.wind ?? 0,
  ...(sky.weather === undefined ? {} : { weather: sky.weather }),
})

/** Whether drops or flakes come down over the scene. */
export const isWet = (air: Air): boolean => air.weather === 'rain' || air.weather === 'storm'
export const isSnowy = (air: Air): boolean => air.weather === 'snow'

type Leaves = { l: string; m: string; d: string }
// The trees' inks by season, quiet beside the plan's gold and violet: green in spring and summer, russet in autumn,
// and the blue-grey green of what keeps its leaves in winter. `far`: the row up the ground, which has lost its light.
const LEAVES: Record<Season, { near: Leaves; far: Leaves }> = {
  spring: { near: { l: '#8FB98A', m: '#5F9470', d: '#40705A' }, far: { l: '#47705F', m: '#47705F', d: '#385A50' } },
  summer: { near: { l: '#74A67C', m: '#4C8463', d: '#356650' }, far: { l: '#3F6A5A', m: '#3F6A5A', d: '#32564B' } },
  autumn: { near: { l: '#D09A62', m: '#A9704B', d: '#7C4F3E' }, far: { l: '#7A5A4C', m: '#7A5A4C', d: '#624941' } },
  winter: { near: { l: '#7C9C98', m: '#567A7A', d: '#3E5E63' }, far: { l: '#46646A', m: '#46646A', d: '#38525A' } },
}
const SNOW = '#E9EEF6'
const BARK = { near: { t: '#7A5B45', s: '#57412F' }, far: { t: '#5C4A3F', s: '#5C4A3F' } }

// By night what stands on the ground loses most of its light, so only lamps, windows and the plan's road shine.
const NIGHT_MIX = { over: [24, 27, 50], share: 0.42 }
const dimmed = (hex: string): string => `#${[1, 3, 5].map((at, i) => Math.round(Number.parseInt(hex.slice(at, at + 2), 16) * (1 - NIGHT_MIX.share) + (NIGHT_MIX.over[i] ?? 0) * NIGHT_MIX.share).toString(16).padStart(2, '0')).join('')}`

/** An ink as the hour shows it. */
export const lit = (hex: string, air: Air): string => (air.isNight ? dimmed(hex) : hex)

/** The letters of a tree's sprite as inks: `l` lit leaves, `m` leaves, `d` shaded leaves, `t` bark, `s` its shade. In
 *  snow the lit side of every tree is white. */
export function treeInks(air: Air, row: 'near' | 'far'): Record<string, string> {
  const leaves = LEAVES[air.season][row]
  const inks = { ...leaves, ...BARK[row], ...(isSnowy(air) ? { l: SNOW } : {}) }

  return Object.fromEntries(Object.entries(inks).map(([key, hex]) => [key, lit(hex, air)]))
}

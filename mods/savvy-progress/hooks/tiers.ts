import { effortTierOf, savvyTierOf, TIER_MODEL } from './dress'
import type { Who } from './dress'
import { t } from './i18n'

export { colorOf, dressOf, savvyTierOf, TIER_COLOR, TIER_MODEL, tierOf } from './dress'
export type { Dress } from './dress'

// The coloured word before the model: the tier when one is known, else the agent type.
/** "orta düşünme" for the engine's `medium`; a word the table lacks stays as it is. */
export const effortWord = (effort = ''): string => t().efforts[effort] ?? effort

// A savvy tier is the agent's own name for itself; without one the thinking level is said in words.
export const tierWordOf = (a: Who): string => savvyTierOf(a.type) ?? (effortTierOf(a.effort) ? effortWord(a.effort) : a.type)

export const plannedTierOf = (tier: string): string => (Object.hasOwn(TIER_MODEL, tier) ? tier : 'other')

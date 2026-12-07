import type { Family } from './species'

// The two types the creatures beside this file read. species.ts and crab-parts.ts here are byte-identical copies of
// savvy-progress' own (hooks/), since a mod's tests cannot reach another mod's files: copy them again when those
// change, so an agent is the same creature on every page.

export type Eyes = 'dot' | 'tall' | 'wide' | 'wink'

/** `kind`: the creature it is, by its model's family; absent, the crab as it always was. */
export type Look = { shell: string; eyes: Eyes; name: string; kind?: Family }

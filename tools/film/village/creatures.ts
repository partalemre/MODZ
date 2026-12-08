// Writes the villagers as boxes of colour from the mods' own drawing code, so the film's 3D creatures are the
// same ones the app draws: savvy-progress's species (by model family) in its job outfits.
// Run: bun tools/film/village/creatures.ts   → tools/film/out/creatures.json (not committed)
import { crabRects } from '../../../mods/savvy-progress/hooks/crabs'
import type { CrabMood } from '../../../mods/savvy-progress/hooks/crabs'
import type { Eyes } from '../../../mods/savvy-progress/hooks/looks'
import type { Family } from '../../../mods/savvy-progress/hooks/species'

type Villager = { family: Family; costume: string; shell: string; eyes: Eyes }

// Who lives in the village: the lead, and a helper for each job the film shows.
const CAST: Record<string, Villager> = {
  lead: { family: 'fable', costume: 'lead', shell: '#D97757', eyes: 'dot' },
  hero: { family: 'fable', costume: 'other', shell: '#D97757', eyes: 'dot' },
  tester: { family: 'haiku', costume: 'test', shell: '#4FA3C7', eyes: 'tall' },
  reviewer: { family: 'opus', costume: 'review', shell: '#6BB26F', eyes: 'wide' },
  writer: { family: 'sonnet', costume: 'write', shell: '#B07CC6', eyes: 'dot' },
  guard: { family: 'opus', costume: 'guard', shell: '#7C93B8', eyes: 'tall' },
  builder: { family: 'sonnet', costume: 'careful', shell: '#E07A9A', eyes: 'wink' },
  runner: { family: 'haiku', costume: 'light', shell: '#6BB26F', eyes: 'dot' },
  scout: { family: 'sonnet', costume: 'explore', shell: '#4DB6A0', eyes: 'wide' },
  shipper: { family: 'opus', costume: 'ship', shell: '#D97757', eyes: 'tall' },
  designer: { family: 'fable', costume: 'design', shell: '#E07A9A', eyes: 'dot' },
  reader: { family: 'haiku', costume: 'read', shell: '#B8977A', eyes: 'wide' },
  cook: { family: 'sonnet', costume: 'medium', shell: '#4FA3C7', eyes: 'dot' },
  radio: { family: 'haiku', costume: 'radio', shell: '#B07CC6', eyes: 'tall' },
  planner: { family: 'mythos', costume: 'plan', shell: '#D97757', eyes: 'wide' },
  web: { family: 'fable', costume: 'fable', shell: '#4FA3C7', eyes: 'dot' },
  searcher: { family: 'opus', costume: 'heavy', shell: '#E07A9A', eyes: 'dot' },
}
const MOODS: (CrabMood | undefined)[] = [undefined, 'happy', 'worried', 'sleeping']

const out: Record<string, unknown> = {}
for (const [id, v] of Object.entries(CAST))
  for (const mood of MOODS)
    out[mood ? `${id}-${mood}` : id] = crabRects({ costume: v.costume, look: { shell: v.shell, eyes: v.eyes, name: '', kind: v.family }, mood })

await Bun.write(`${import.meta.dir}/../out/creatures.json`, JSON.stringify(out))
console.log(`creatures: ${Object.keys(out).length} sprites`)

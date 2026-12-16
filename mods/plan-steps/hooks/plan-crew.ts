import type { CrabOptions } from './creatures/crabs'
import { dressOf } from './creatures/dress'
import { drawnLookOf, lookAt } from './creatures/looks'
import type { LookSource } from './creatures/looks'
import { familyOf } from './creatures/species'
import type { Family } from './creatures/species'

// Who the Plan page's crabs are and what they wear, from savvy-progress' published `agents`, as that mod dresses them
// in its scene and the hub's village (hooks/home-dress.ts homeDress, tiers.ts dressOf, identity.ts lookOf): the
// session's crab in its work's outfit while its loop works and the everyday one at rest, each helper in its job's
// outfit, shell and eyes, as its model's creature. Without that mod, the plain crabs in the everyday outfit.

export type Dress = Pick<CrabOptions, 'costume' | 'accent' | 'look'>
/** `lead`: the session's crab; `byKey`: a helper's, by its Agent call's tool_use_id (the plan's agent `key`). */
export type Crew = { lead: Dress; byKey: Record<string, Dress> }

type Run = { id: string; type: string; isMain?: unknown; toolUseId?: unknown; model?: unknown; effort?: unknown; trade?: unknown; look?: unknown; outside?: { worker?: unknown }; crew?: { kind?: unknown } }

const textOf = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined)

// Another mod's value: a run is read only for the fields the drawing takes, each checked.
function sourceOf(run: Run): LookSource {
  const worker = run.outside?.worker
  const look = typeof run.look === 'number' ? run.look : undefined

  return { id: run.id, look, model: textOf(run.model), outside: worker === 'chatgpt' || worker === 'gemini' || worker === 'dimi' ? { worker } : undefined }
}

const dressedAs = (run: Run): Dress => ({ ...dressOf({ type: run.type, effort: textOf(run.effort), trade: textOf(run.trade) }), look: drawnLookOf(sourceOf(run)) })

/** The session crab at rest: the everyday outfit on the brand's shell, as its model family's creature (homeDress). */
export const restingDress = (kind: Family | undefined): Dress => ({ costume: 'other', look: { ...lookAt(0), kind } })

/** A helper savvy-progress has no record of: the plain crab in the shell its place gives (the session's is slot 0). */
export const plainHelper = (k: number): Dress => ({ costume: 'other', look: lookAt(k + 1) })

export const NO_CREW: Crew = { lead: restingDress(undefined), byKey: {} }

export function crewOfAgents(agents: unknown): Crew {
  // A record with no type is still its worker's courier: it keeps that worker's shell, as the page's words name it.
  const runs = (Array.isArray(agents) ? agents : []).filter(run => typeof run?.id === 'string').map((run): Run => ({ ...run, type: typeof run.type === 'string' ? run.type : '' }))
  const main = runs.find(run => run.isMain === true)
  // At work as savvy-progress last wrote it (crew-view.ts writes `crew` with each list); no word of it reads as at rest.
  const isAtWork = main?.crew?.kind === 'working'
  // Keyed by another mod's ids: no prototype, so no id can stand for one of an object's own names.
  const byKey: Record<string, Dress> = Object.create(null)
  for (const run of runs) if (run.isMain !== true && typeof run.toolUseId === 'string') byKey[run.toolUseId] = dressedAs(run)

  return { lead: main !== undefined && isAtWork ? dressedAs(main) : restingDress(familyOf(textOf(main?.model))), byKey }
}

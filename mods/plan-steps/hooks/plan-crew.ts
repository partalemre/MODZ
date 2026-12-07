import { familyOf } from './creatures/species'
import type { Family } from './creatures/species'

// Which creature each of the Plan page's crabs is, from savvy-progress' published `agents`, as that mod decides it
// (hooks/home-dress.ts homeKind, hooks/identity.ts lookOf): the session's by its own loop's model, a helper by its
// own, a courier none (it wears its outside worker's colour). Without that mod, or a model of no known family, the
// plain crab as before.

/** `lead`: the session's creature; `byKey`: a helper's, by its Agent call's tool_use_id (the plan's agent `key`). */
export type Crew = { lead?: Family; byKey: Record<string, Family> }

type Run = { model?: unknown; isMain?: unknown; toolUseId?: unknown; outside?: unknown }

const kindOf = (run: Run): Family | undefined => (typeof run.model === 'string' ? familyOf(run.model) : undefined)

export function crewOfAgents(agents: unknown): Crew {
  const runs = (Array.isArray(agents) ? agents : []).filter((run): run is Run => typeof run === 'object' && run !== null)
  const main = runs.find(run => run.isMain === true)
  const byKey: Record<string, Family> = {}
  for (const run of runs) {
    const kind = kindOf(run)
    if (run.isMain !== true && run.outside === undefined && typeof run.toolUseId === 'string' && kind !== undefined) byKey[run.toolUseId] = kind
  }

  return { lead: main === undefined ? undefined : kindOf(main), byKey }
}

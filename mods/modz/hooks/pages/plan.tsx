// The Plan page, drawn by the hub from what plan-steps keeps, with plan-steps' own pure drawing (pages/index.tsx).
import type { EngineInterface, RenderElement } from 'claude-code'

import { resolvePlan } from '../../../plan-steps/hooks/match'
import { planPane } from '../../../plan-steps/hooks/pane'
import { crewOfAgents } from '../../../plan-steps/hooks/plan-crew'
import { outsideOfAgents } from '../../../plan-steps/hooks/plan-page'
import { touchedOf } from './plan-touch'
import type { PageSite } from './site'

// State refs live in each file that reads them: the engine follows literals, not imports.
const PLAN_TASKS = { plugin: 'plan-steps', key: 'tasks' } as const
const PLAN_DOC = { plugin: 'plan-steps', key: 'doc' } as const
const PLAN_TRACKS = { plugin: 'plan-steps', key: 'tracks' } as const
// plan-steps' card for the hub: its tone says whether the plan is under way (live) or gone quiet.
const PLAN_HUB = { plugin: 'plan-steps', key: 'hub' } as const
// The couriers savvy-progress recognised, so a helper handing work to ChatGPT or Gemini is named so here too.
const SAVVY_AGENTS = { plugin: 'savvy-progress', key: 'agents' } as const

type Ui = Record<string, any>

export async function planPage($: EngineInterface, ui: Ui, site: PageSite): Promise<RenderElement> {
  // plan-steps' own shapes, taken from its functions: its types file would bring its view of every mod's state.
  // Side by side: in a busy hooks worker every await waits its turn, and the page opens on this draw.
  const [tasks, doc, tracks, agents, card, now] = await Promise.all([
    $.state.get(PLAN_TASKS), $.state.get(PLAN_DOC), $.state.get(PLAN_TRACKS), $.state.get(SAVVY_AGENTS), $.state.get(PLAN_HUB), $.clock.now(),
  ])
  const plan = resolvePlan((tasks.value ?? []) as Parameters<typeof resolvePlan>[0], (doc.value ?? null) as Parameters<typeof resolvePlan>[1])
  const view = { plan, tracks: (tracks.value ?? {}) as Parameters<typeof planPane>[1]['tracks'], now, theme: 'auto' as const, touchedAt: touchedOf(card.value, now), outside: outsideOfAgents(agents.value), crew: crewOfAgents(agents.value) }

  return planPane(ui, view, site)
}

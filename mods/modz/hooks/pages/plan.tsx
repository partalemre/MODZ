// The Plan page, drawn by the hub from what plan-steps keeps, with plan-steps' own pure drawing (pages/index.tsx).
import type { EngineInterface, RenderElement } from 'claude-code'

import { resolvePlan } from '../../../plan-steps/hooks/match'
import { planPane } from '../../../plan-steps/hooks/pane'
import { crewOfAgents } from '../../../plan-steps/hooks/plan-crew'
import { outsideOfAgents } from '../../../plan-steps/hooks/plan-page'
import { touchedOf } from './plan-touch'
import { skyOf } from '../../../savvy-progress/hooks/sun'
import { skyIn } from '../village'
import { FOOT_Y, shoreOf } from '../village-shore'
import type { PageSite } from './site'

// State refs live in each file that reads them: the engine follows literals, not imports.
const PLAN_TASKS = { plugin: 'plan-steps', key: 'tasks' } as const
const PLAN_DOC = { plugin: 'plan-steps', key: 'doc' } as const
const PLAN_TRACKS = { plugin: 'plan-steps', key: 'tracks' } as const
// plan-steps' card for the hub: its tone says whether the plan is under way (live) or gone quiet.
const PLAN_HUB = { plugin: 'plan-steps', key: 'hub' } as const
// The couriers savvy-progress recognised, so a helper handing work to ChatGPT or Gemini is named so here too.
const SAVVY_AGENTS = { plugin: 'savvy-progress', key: 'agents' } as const

// With the shore behind the chat (`/skin world on`), the plan's journey goes along that same shore.
const SKIN_PREFS = { plugin: 'skins', key: 'prefs' } as const
const SKIN_GROUND = { plugin: 'skins', key: 'ground' } as const
const SAVVY_SKY = { plugin: 'savvy-progress', key: 'sky' } as const
const SHORE_H = 84
const PALMS_END = 36

type Ui = Record<string, any>
type SceneAt = NonNullable<Parameters<typeof planPane>[1]['scene']>

// A mod that is not loaded has no value to read: the plain land then.
const valueOf = (read: Promise<{ value: unknown }>): Promise<unknown> => read.then(got => got.value, () => undefined)
async function sceneOf($: EngineInterface, site: PageSite): Promise<SceneAt | undefined> {
  if (site.surface !== 'desktop') return undefined
  const prefs = await valueOf($.state.get(SKIN_PREFS))
  if ((prefs as { world?: unknown } | undefined)?.world !== true) return undefined
  const [told, ground, now] = await Promise.all([valueOf($.state.get(SAVVY_SKY)), valueOf($.state.get(SKIN_GROUND)), $.clock.now()])
  const sky = skyIn(told) ?? skyOf(now, undefined)

  return (width, isLive) => ({ ...shoreOf({ width, height: SHORE_H, sky, ground, isWorking: isLive, isPath: true }), height: SHORE_H, foot: FOOT_Y, end: PALMS_END })
}

export async function planPage($: EngineInterface, ui: Ui, site: PageSite): Promise<RenderElement> {
  // plan-steps' own shapes, taken from its functions: its types file would bring its view of every mod's state.
  // Side by side: in a busy hooks worker every await waits its turn, and the page opens on this draw.
  const [tasks, doc, tracks, agents, card, now, scene] = await Promise.all([
    $.state.get(PLAN_TASKS), $.state.get(PLAN_DOC), $.state.get(PLAN_TRACKS), $.state.get(SAVVY_AGENTS), $.state.get(PLAN_HUB), $.clock.now(), sceneOf($, site),
  ])
  const plan = resolvePlan((tasks.value ?? []) as Parameters<typeof resolvePlan>[0], (doc.value ?? null) as Parameters<typeof resolvePlan>[1])
  const view = { plan, tracks: (tracks.value ?? {}) as Parameters<typeof planPane>[1]['tracks'], now, theme: 'auto' as const, touchedAt: touchedOf(card.value, now), outside: outsideOfAgents(agents.value), crew: crewOfAgents(agents.value), ...(scene === undefined ? {} : { scene }) }

  return planPane(ui, view, site)
}

// The Agents page, drawn by the hub from what savvy-progress keeps, with savvy-progress' own pure drawing
// (pages/index.tsx). Its presses are handed to savvy-progress through `modz.act` (savvy-progress/hooks/page-act.ts).
import type { EngineInterface, RenderElement } from 'claude-code'

import { BUILTIN_TYPES } from '../../../savvy-progress/hooks/agent-types'
import { langOf, setLang } from '../../../savvy-progress/hooks/i18n'
import { restingCrab } from '../../../savvy-progress/hooks/mood'
import { pageHandlers } from '../../../savvy-progress/hooks/page-act'
import { paneDataOf } from '../../../savvy-progress/hooks/pane-data'
import { agentsTree, layoutOf } from '../../../savvy-progress/hooks/pane-tree'
import { touchedPaths } from '../../../savvy-progress/hooks/touched'
import { pageFileRefs, readFileRefs } from './file-refs'
import type { PageAct, PageSite } from './site'

// State refs live in each file that reads them: the engine follows literals, not imports.
const AGENTS = { plugin: 'savvy-progress', key: 'agents' } as const
const FLOW = { plugin: 'savvy-progress', key: 'flow' } as const
const PANEL = { plugin: 'savvy-progress', key: 'panel' } as const
const LIMIT = { plugin: 'savvy-progress', key: 'limit' } as const
const TYPES = { plugin: 'savvy-progress', key: 'types' } as const
const CRAB = { plugin: 'savvy-progress', key: 'crab' } as const
const CHATS = { plugin: 'savvy-progress', key: 'chats' } as const
const GONE = { plugin: 'savvy-progress', key: 'crewGone' } as const
const OUTSIDE = { plugin: 'savvy-progress', key: 'outsidePane' } as const
const CLAIMS = { plugin: 'savvy-progress', key: 'outsideClaims' } as const

type Ui = Record<string, any>
// savvy-progress' own shapes, taken from its functions: its types file would bring its view of every mod's state.
type Kept = Parameters<typeof paneDataOf>[0]

// savvy-progress' words in the hub's copy of its code speak the hub's language (MODZ_LANG), as the hub's own do.
async function speakHubLang($: EngineInterface): Promise<void> {
  setLang(langOf(await $.env.get('MODZ_LANG').catch(() => undefined)) ?? 'en')
}

export async function agentsPage($: EngineInterface, ui: Ui, site: PageSite, act: PageAct): Promise<RenderElement> {
  // Side by side: in a busy hooks worker every await waits its turn, and the page opens on this draw.
  const [, list, flow, panel, limit, types, crab, chats, gone, now, refs, outside, claims] = await Promise.all([
    speakHubLang($), $.state.get(AGENTS), $.state.get(FLOW), $.state.get(PANEL), $.state.get(LIMIT), $.state.get(TYPES),
    $.state.get(CRAB), $.state.get(CHATS), $.state.get(GONE), $.clock.now(), readFileRefs($), $.state.get(OUTSIDE), $.state.get(CLAIMS),
  ])
  const live = (outside.value ?? { runs: [], root: '' }) as { runs: NonNullable<Kept['outside']>['runs']; root: string; recent?: NonNullable<Kept['outside']>['recent'] }
  const kept: Kept = {
    list: (list.value ?? []) as Kept['list'],
    flow: (flow.value ?? null) as Kept['flow'],
    // The hub's own clock: savvy-progress moves its `now` only while agents run.
    now,
    panel: (panel.value ?? {}) as Kept['panel'],
    limit: (limit.value ?? null) as Kept['limit'],
    types: (types.value ?? BUILTIN_TYPES) as Kept['types'],
    crab: (crab.value ?? restingCrab(0)) as Kept['crab'],
    chats: (chats.value ?? []) as Kept['chats'],
    // Helpers dropped from a long list: still in the chat's total, as on savvy-progress' own page.
    gone: (gone.value ?? undefined) as Kept['gone'],
    // ChatGPT and Antigravity at work on this machine: the card on the scene sends the person here to read them.
    outside: { runs: live.runs, root: live.root, claims: (claims.value ?? []) as NonNullable<Kept['outside']>['claims'], ...(live.recent ? { recent: live.recent } : {}) },
  }
  const isDesktop = site.surface === 'desktop' && 'Svg' in ui

  const d = paneDataOf(kept)
  // The open agent's files open by the owner's rule and preview on hover, read by the hub itself (file-refs.ts).
  const files = isDesktop ? pageFileRefs($, refs, touchedPaths(d)) : undefined
  return agentsTree(ui, { d, layout: layoutOf(isDesktop, site.columns), on: { ...pageHandlers(act), ...(files ? { files } : {}) } })
}

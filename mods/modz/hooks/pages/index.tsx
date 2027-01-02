// The mods' pages the hub draws in its own pane (DESIGN.md §9). A pane's drawing is asked only of the plugin that
// opened it (measured on engine 2.1.330), so a mod cannot draw into the hub's pane: the hub draws the page itself,
// from the state the mod keeps, with the mod's own pure drawing code. One pane means no second tab, no stand-in and
// no swap: the stage names the page, and the drawing redraws by itself when what it reads changes. A press on a
// page is handed to its mod through `modz.act` (site.ts). One file a page; HUB_DRAWN lists them.
import type { EngineInterface, RenderElement } from 'claude-code'

import { HomeButton } from '../kit/home'
import { paneWords } from '../words'
import { agentsPage } from './agents'
import { checkpointsPage } from './checkpoints'
import { filesPage } from './files'
import { planPage } from './plan'
import { testsPage } from './tests'
import { usagePage } from './usage'
import type { PageAct, PageSite } from './site'

type Ui = Record<string, any>

// The pages the hub draws; any other row still asks its mod for a pane of its own.
export const HUB_DRAWN: readonly string[] = ['plan', 'agents', 'checkpoints', 'files', 'tests', 'usage']

// The engine follows `$` only into functions it can name, so each page is called by name here, one case a page.
async function pageOf($: EngineInterface, o: { page: string; ui: Ui; site: PageSite; act: PageAct }): Promise<RenderElement | null> {
  switch (o.page) {
    case 'plan':
      return planPage($, o.ui, o.site)
    case 'agents':
      return agentsPage($, o.ui, o.site, o.act)
    case 'checkpoints':
      return checkpointsPage($, o.ui, o.site, o.act)
    case 'files':
      return filesPage($, o.ui, o.site, o.act)
    case 'tests':
      return testsPage($, o.ui, o.site, o.act)
    case 'usage':
      return usagePage($, o.ui, o.site, o.act)
    default:
      return null
  }
}

const BEAT = { plugin: 'modz', key: 'beat' } as const
const ACT = { plugin: 'modz', key: 'act' } as const

// The header above the page ("‹ modz" and the page's name) and the space under it.
const HOME_ROWS = 2
// The page stands one step in on the desktop, as the hub's own rows do; the plan's drawing keeps its own margin.
const PAGE_PAD = 1
const DEFAULT_ROWS = 24

/** The page the stage names, under the way back to the hub. */
export async function pageTree($: EngineInterface, e: { props: any; viewport?: { rows?: number } }, o: { page: string; ui: Ui; columns: number; surface: string; onHome: () => void }): Promise<RenderElement> {
  const rows = e.props.scroll?.bodyRows || e.viewport?.rows || DEFAULT_ROWS
  const pad = o.surface === 'desktop' && o.page !== 'plan' ? PAGE_PAD : 0
  const site = { columns: o.columns - pad * 2, rows: Math.max(rows - HOME_ROWS, 1), surface: o.surface }
  const act: PageAct = (action, arg) =>
    void $.state.set(ACT, { page: o.page, action, ...(arg === undefined ? {} : { arg }), at: Date.now() })
      .catch(cause => $.ui.log(`modz: the ${o.page} page's ${action} could not be handed on: ${String(cause)}`, { to: 'debug' }))
  // The beat is read so the hub's beat (cards.ts) moves the page's running times too; beside the page's own reads.
  const [, page] = await Promise.all([$.state.get(BEAT), pageOf($, { page: o.page, ui: o.ui, site, act })])
  const { Box } = o.ui

  return (
    <Box flexDirection="column" rowGap={1}>
      {HomeButton(o.ui, o.onHome, paneWords(o.page).title)}
      <Box flexDirection="column" paddingX={pad}>{page}</Box>
    </Box>
  )
}

// The Tests page, drawn by the hub from what test-badge keeps, with test-badge's own pure drawing (pages/index.tsx).
// Its presses are handed to test-badge through `modz.act` (test-badge/hooks/page-act.ts).
import type { EngineInterface, RenderElement } from 'claude-code'

import { setLang } from '../../../test-badge/hooks/lang'
import { EMPTY } from '../../../test-badge/hooks/limits'
import { failuresOf } from '../../../test-badge/hooks/parse'
import { AUTO } from '../../../test-badge/hooks/tidemark'
import { failingPaths, paneTree } from '../../../test-badge/hooks/view'
import { setLang as setCardLang } from '../../../test-badge/hooks/kit/lang'
import { pageFileRefs, readFileRefs } from './file-refs'
import { lang } from '../kit/lang'
import type { PageAct, PageSite } from './site'

// State refs live in each file that reads them: the engine follows literals, not imports.
const BADGE = { plugin: 'test-badge', key: 'badge' } as const
const FILTER = { plugin: 'test-badge', key: 'filter' } as const
const THEME = { plugin: 'test-badge', key: 'theme' } as const
const CI = { plugin: 'test-badge', key: 'ci' } as const
const COMMANDS = { plugin: 'test-badge', key: 'commands' } as const

type Ui = Record<string, any>
// test-badge's own shapes, taken from its functions: its types file would bring its view of every mod's state.
type View = Parameters<typeof paneTree>[1]

export async function testsPage($: EngineInterface, ui: Ui, site: PageSite, act: PageAct): Promise<RenderElement> {
  // test-badge's words read its own language value, which only its own session.start sets: the hub's is the same setting.
  setLang(lang())
  // Side by side: in a busy hooks worker every await waits its turn, and this is the page's first draw (DESIGN.md §9).
  setCardLang(lang())
  const [badgeSet, filter, theme, ci, commands, now, refs] = await Promise.all([$.state.get(BADGE), $.state.get(FILTER), $.state.get(THEME), $.state.get(CI), $.state.get(COMMANDS), $.clock.now(), readFileRefs($)])
  const badge = (badgeSet.value ?? EMPTY) as View['badge']
  // A failure is named by its place in the list test-badge keeps, with the surface its copy fallback needs.
  const view: View = {
    badge,
    now,
    columns: site.columns,
    filter: (filter.value ?? 'all') as View['filter'],
    theme: (theme.value ?? AUTO) as View['theme'],
    isRich: site.surface !== 'terminal',
    onOpen: failure => act('open', JSON.stringify([failuresOf(badge).indexOf(failure), site.surface])),
    onRerun: () => act('rerun'),
    onFilter: next => act('filter', next),
    ci: (ci.value ?? null) as View['ci'],
    commands: (commands.value ?? null) as View['commands'],
  }
  // The failing files' cards, read by the hub itself (file-refs.ts); their buttons open them at the line.
  if (site.surface !== 'terminal') view.files = pageFileRefs($, refs, failingPaths(badge))

  return paneTree(ui, view) as RenderElement
}

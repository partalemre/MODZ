// The Restore points page, drawn by the hub from what checkpoint keeps, with checkpoint's own pure drawing (pages/index.tsx).
import type { EngineInterface, RenderElement } from 'claude-code'

import { setLang } from '../../../checkpoint/hooks/lang'
import { setLang as setCardLang } from '../../../checkpoint/hooks/kit/lang'
import { paneTree, undoPaths } from '../../../checkpoint/hooks/pane'
import { pageFileRefs, readFileRefs } from './file-refs'
import { AUTO } from '../../../checkpoint/hooks/tidemark'
import { lang } from '../kit/lang'
import type { PageAct, PageSite } from './site'

// State refs live in each file that reads them: the engine follows literals, not imports.
const CP_VIEW = { plugin: 'checkpoint', key: 'view' } as const
const CP_META = { plugin: 'checkpoint', key: 'meta' } as const
const CP_THEME = { plugin: 'checkpoint', key: 'theme' } as const

type Ui = Record<string, any>
// checkpoint's own shapes, taken from its functions: its types file would bring its view of every mod's state.
type View = Parameters<typeof paneTree>[1]
type Opts = Parameters<typeof paneTree>[2]

const EMPTY_VIEW: View = { entries: [], status: null, isBusy: false, pending: null }

export async function checkpointsPage($: EngineInterface, ui: Ui, site: PageSite, act: PageAct): Promise<RenderElement> {
  // checkpoint's words read its own language value, which only its own session.start sets: the hub's is the same setting.
  setLang(lang())
  setCardLang(lang())
  // Side by side: in a busy hooks worker every await waits its turn, and this is the page's first draw (DESIGN.md §9).
  const [viewSet, metaSet, themeSet, now, refs] = await Promise.all([$.state.get(CP_VIEW), $.state.get(CP_META), $.state.get(CP_THEME), $.clock.now(), readFileRefs($)])
  const view = (viewSet.value ?? EMPTY_VIEW) as View
  const meta = (metaSet.value ?? {}) as Opts['meta']
  const theme = (themeSet.value ?? AUTO) as Opts['look']['theme']
  // A press names its checkpoint by ref; checkpoint finds it in what it keeps (hooks/register.tsx).
  const actions: Opts['actions'] = {
    onUndo: entry => act('undo', entry.ref),
    onConfirm: () => act('confirm'),
    onCancel: () => act('cancel'),
  }
  const look = { theme, columns: site.columns, isRich: site.surface !== 'terminal' }

  // The undo's files open by the owner's rule and preview on hover, read by the hub itself (file-refs.ts).
  const files = look.isRich ? pageFileRefs($, refs, undoPaths(view.pending)) : undefined
  return paneTree(ui, view, { now, meta, look, actions, ...(files ? { files } : {}) }) as RenderElement
}

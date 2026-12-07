// The Files page, drawn by the hub from what filetree keeps, with filetree's own pure drawing (pages/index.tsx).
// Its tree rows are filetree's `Client` (a copy at hooks/rows.tsx: a module path names a file of this plugin), so
// their posts, the pane's wheel and its focus reach the hub; they are handed on to filetree like any press.
import type { EngineInterface, Register, RenderElement } from 'claude-code'

import { drawDesktop, motion } from '../../../filetree/hooks/desktop'
import { hoverAnswer } from '../../../filetree/hooks/desk-hover'
import { setLang as setFilesKitLang } from '../../../filetree/hooks/kit/lang'
import { setLang as setFilesLang } from '../../../filetree/hooks/lang'
import { sceneFrom } from '../../../filetree/hooks/scene'
import { isPageTaller } from '../../../filetree/hooks/keys'
import { mem as filesMem } from '../../../filetree/hooks/session'
import { drawTerminal } from '../../../filetree/hooks/terminal'
import { toolLabels, type FilesActs, type ToolKey } from '../../../filetree/hooks/toolbar'
import { emptyTree } from '../../../filetree/hooks/tree'
import { NO_TURN } from '../../../filetree/hooks/turn'
import { isPreviewOff, type Peek } from '../../../filetree/hooks/kit/file-peek'
import { lang } from '../kit/lang'
import { HUB_PANE, paneOf } from '../kit/stage'
import { learnAddedFolders, readSessionCwd } from '../kit/session-dirs'
import type { PageAct, PageSite } from './site'
import { pageEditor, pageHoverPeek } from './file-refs'

// State refs live in each file that reads them: the engine follows literals, not imports.
const TREE = { plugin: 'filetree', key: 'tree' } as const
const THEME = { plugin: 'filetree', key: 'theme' } as const
const ACTIVITY = { plugin: 'filetree', key: 'activity' } as const
const TURN = { plugin: 'filetree', key: 'turn' } as const
const READS = { plugin: 'filetree', key: 'reads' } as const
const LOOK = { plugin: 'filetree', key: 'look' } as const
const FEEL = { plugin: 'filetree', key: 'feel' } as const
const PEEKS = { plugin: 'filetree', key: 'peeks' } as const
const STAGE = { plugin: 'modz', key: 'stage' } as const
const ACT = { plugin: 'modz', key: 'act' } as const

const PAGE = 'files'
// filetree's own pane keeps the tree at least this wide.
const MIN_WIDTH = 24
const FEEL_DEFAULT = { glyphs: 'auto', noNerd: false, pointer: true, followClaude: true, follow: true }

// The stage write that turned the hub to this page, and whether its tree had loaded: a new write, or the tree that
// filetree loads only once the page is up, means the page opened anew, so its cards enter as they do in filetree's
// own pane (filetree/hooks/desktop.tsx `opening`), which opens once its tree is there.
const shown = { at: -1, isLoaded: false }

type Ui = Record<string, any>
// filetree's own shapes, taken from its functions: its types file would bring its view of every mod's state.
type Parts = Parameters<typeof sceneFrom>[0]

export async function filesPage($: EngineInterface, ui: Ui, site: PageSite, act: PageAct): Promise<RenderElement> {
  // filetree's words read their own copy of the language, which only this hub's setting reaches here.
  setFilesLang(lang())
  setFilesKitLang(lang())
  // Side by side: in a busy hooks worker every await waits its turn, and the page opens on this draw.
  const [tree, theme, activity, turn, reads, look, feel, staged, now, peeks, preview, cwd] = await Promise.all([
    $.state.get(TREE), $.state.get(THEME), $.state.get(ACTIVITY), $.state.get(TURN), $.state.get(READS), $.state.get(LOOK), $.state.get(FEEL), $.state.get(STAGE), $.clock.now(),
    $.state.get(PEEKS), $.env.get('MODZ_PREVIEW'), readSessionCwd($),
  ])
  const t = { ...emptyTree(''), ...(tree.value as Partial<Parts['t']> | undefined) }
  const parts = {
    theme: theme.value as Parts['theme'],
    activities: (activity.value ?? []) as Parts['activities'],
    turn: { ...NO_TURN, ...(turn.value as Partial<Parts['turn']> | undefined) },
    readTotal: reads.value as Parts['readTotal'],
    look: look.value as Parts['look'],
    feel: { ...FEEL_DEFAULT, ...(feel.value as Partial<Parts['feel']> | undefined) },
  }
  const stagedAt = (staged.value as { at?: unknown } | undefined)?.at
  const at = typeof stagedAt === 'number' ? stagedAt : -1
  const isLoaded = t.nodes.length > 0
  if (at !== shown.at || isLoaded !== shown.isLoaded) motion.reset()
  Object.assign(shown, { at, isLoaded })
  const s = sceneFrom({ ...parts, t, now, cwd })
  const tool = Object.fromEntries(Object.keys(toolLabels()).map(key => [key, () => act(key)])) as Record<ToolKey, () => void>
  // Sizes are asked for by filetree after each press (filetree/hooks/hubact.ts): a drawing writes nothing.
  const acts: FilesActs = { tool, find: v => act('find', v), jump: v => act('jump', v), sizes: () => undefined, open: path => act('open', path) }
  const room = { width: Math.max(MIN_WIDTH, site.columns), bodyRows: site.rows }
  // The hover cards filetree read for the files it lists (filetree/hooks/peeks.ts); MODZ_PREVIEW=off draws none.
  const editor = pageEditor()
  const frame = { s, room, home: null, peeks: (peeks.value ?? {}) as Record<string, Peek>, isCardless: isPreviewOff(preview), ...(editor ? { editor } : {}) }

  return site.surface === 'desktop' ? drawDesktop(ui as Parameters<typeof drawDesktop>[0], frame, acts) : drawTerminal(ui as Parameters<typeof drawTerminal>[0], frame, acts)
}

async function isFilesUp($: EngineInterface): Promise<boolean> {
  return paneOf((await $.state.get(STAGE)).value) === PAGE
}

// What the page's rows, wheel and focus did, handed to filetree with the window this hub drew (filetree's `view`).
async function handOn($: EngineInterface, action: string, sent: Record<string, unknown>): Promise<void> {
  await $.state.set(ACT, { page: PAGE, action, arg: JSON.stringify({ ...sent, view: filesMem.view }), at: Date.now() })
}

export function wireFilesPage(on: Parameters<Register>[0]): void {
  // What the session counts as its own, for which file names the app opens in Claude (kit/file-side.ts).
  learnAddedFolders(on)
  on('ui.message', async ($, e, next) => {
    if (e.requestId !== HUB_PANE || e.element !== 'rows' || !(await isFilesUp($))) return next(e)
    // A hover is answered here, to the tree alone: nothing written, so neither this page nor filetree redraws.
    const hover = (e.data as { hover?: unknown } | null)?.hover
    if (typeof hover === 'string') return hoverAnswer(hover, { read: () => pageHoverPeek($, hover), now: await $.clock.now() })
    await handOn($, 'rows', { data: e.data, surface: e.surface })

    return {}
  })
  on('ui.scroll', { component: 'Pane', requestId: HUB_PANE }, async ($, e, next) => {
    // A page taller than the panel (the desktop's, drawn whole) is the panel's to scroll; the terminal's window of
    // rows is filetree's. Read from the event itself.
    if (isPageTaller(e) || !(await isFilesUp($))) return next(e)
    await handOn($, 'scroll', { by: e.by })

    return {}
  })
  on('ui.focus', { component: 'Pane', requestId: HUB_PANE }, async ($, e, next) => {
    const done = await next(e)
    if (await isFilesUp($)) await handOn($, 'focus', {})

    return done
  })
}

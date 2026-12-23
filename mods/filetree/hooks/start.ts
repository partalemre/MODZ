import { unlit } from './flash'
import { type Host, patch } from './host'
import { loadTheme } from './look'
import { cwdOf, inApp, openFromHub, reset, saveFeel, showPane } from './pane'
import { finePointerOk, fontState } from './platform'
import { mem } from './session'
import { shortPath } from './listing'
import { catchUp, isLit } from './quiet'
import { quickStatus } from './gitread'
import { resolve } from './shell'
import { syncHub } from './turn'
import { words } from './words'

const THEME_POLL_MS = 2000
// The terminal docks a pane beside the transcript only this wide.
const MIN_COLUMNS = 110
// A Nerd Font glyph the font check looks for.
const NERD_CHARSET = 'f04eb'

// After a restart: nothing is lit any more, and git work that was running then never finished.
async function settleTree(h: Host): Promise<void> {
  const t = await h.tree()
  if (t.flashOn) await patch(h, unlit)
  await h.setActivities(cur => cur.map(a => (a.state === 'running' ? { ...a, state: 'failed', label: words().cutShort(a.kind) } : a)))
  const cwd = await cwdOf(h)
  if (!t.root || t.nodes.length === 0 || (mem.follow && t.root !== cwd)) await reset(h, cwd)
  else await showPane(h, false)
  await syncHub(h)
}

// The first look at the pane: fonts, theme and its poll, then the tree. Before it the session pays for none of them.
async function prepareLook(h: Host): Promise<boolean> {
  if (mem.isLooked) return false
  mem.isLooked = true
  const env = mem.look
  mem.pointer = await finePointerOk(h)
  try {
    const remote = await env.isRemote()
    mem.noNerd = !remote && (env.isWindows || (await fontState(h, NERD_CHARSET)) !== 'ok')
  } catch {
    mem.noNerd = true
  }
  await loadTheme(h)
  mem.themePoll?.cancel()
  mem.themePoll = mem.themeMtime ? h.every(THEME_POLL_MS, () => void isLit(h).then(lit => (lit ? loadTheme(h) : undefined))) : null
  return true
}

// A pane drawn before anything opened it (one the app kept open across a restart) starts here.
export async function startPane(h: Host): Promise<void> {
  if (await prepareLook(h)) await settleTree(h)
}

/** The pane was drawn: the first look, or what changed since the last one. */
export async function drawnAgain(h: Host): Promise<void> {
  mem.isKeptTab = !(await h.isPaneOpen())
  if (!mem.isLooked) await startPane(h)
  else await catchUp(h)
}

// A cleared, resumed or forked session: the tree comes back where it was, or to the working folder it follows.
export async function resumePane(h: Host): Promise<void> {
  if (!mem.isLooked) return
  if (!(await isLit(h))) return quickStatus(h)
  await loadTheme(h)
  const root = mem.follow || !mem.lastRoot ? await cwdOf(h) : mem.lastRoot
  const t = await h.tree()
  if (t.root !== root || t.nodes.length === 0) await reset(h, root)
}

export async function openByCommand(h: Host, e: { args?: string; presentation: { isFullscreen?: boolean; columns: number } }): Promise<string> {
  const isApp = await inApp(h)
  const w = words()
  if (!isApp && !e.presentation.isFullscreen) return w.needsFullscreen
  if (!isApp && e.presentation.columns < MIN_COLUMNS) return w.needsColumns(MIN_COLUMNS)
  await prepareLook(h)
  mem.noDock = false
  const arg = (e.args ?? '').trim()
  const cwd = await cwdOf(h)
  mem.follow = !arg
  const root = arg ? resolve(cwd, arg, mem.home) : cwd
  await reset(h, root, true)
  return w.opened(shortPath(root), mem.follow)
}

// The hub turned to this mod's page in its own pane: the first look, and the tree, with no pane of this mod's.
export async function showInHub(h: Host): Promise<void> {
  mem.noDock = false
  if (await prepareLook(h)) await settleTree(h)
  else if ((await h.tree()).nodes.length === 0) await reset(h, await cwdOf(h))
  else await catchUp(h)
  await saveFeel(h)
}

// The MODZ main panel's open request: the first one is the first look.
export async function openForHub(h: Host): Promise<void> {
  await prepareLook(h)
  await openFromHub(h)
}

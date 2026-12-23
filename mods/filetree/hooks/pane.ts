import type { FileNode } from '../types'
import { cancelFlash } from './flash'
import { HUB_PANE } from './hub'
import { detectRepo, refreshGit } from './gitread'
import { type Host, patch } from './host'
import { ancestorsOf, posix, emptyTree, inside } from './tree'
import { loadDirs, openDirs, revealPaths } from './listing'
import { openFile } from './platform'
import { dropIndex } from './search'
import { mem } from './session'
import { feelNow } from './scene'
import { forgetSizes } from './sizes'
import { words } from './words'

const SYNC_MS = 2_000

export async function cwdOf(h: Host): Promise<string> {
  return posix(await h.cwd())
}

// What the drawing reads from module memory, kept in state for the hub's page (start.ts, hubact.ts); written only
// when it changed, and never from this mod's own drawing, which may start the first look.
export async function saveFeel(h: Host): Promise<void> {
  const feel = feelNow()
  if (JSON.stringify(await h.feel()) !== JSON.stringify(feel)) await h.setFeel(feel)
}

// Calm: the pane opens when the person asks; on its own the mod only retitles an open pane,
// so only an asked-for open takes the MODZ panel. A hub that draws this page is asked for it instead.
export async function showPane(h: Host, isAsked: boolean): Promise<void> {
  if (isAsked && (await h.isHubDrawing())) await h.goHome(HUB_PANE)
  else if (isAsked) {
    if ((await h.openPane(true)).isPlaced) await h.reportShown()
  } else if (!mem.noDock && (await h.isPaneOpen())) await h.openPane(false)
}

export async function inApp(h: Host): Promise<boolean> {
  try {
    return (await h.surfaces()).some(s => s !== 'terminal')
  } catch {
    return false
  }
}

export async function reset(h: Host, root: string, focus = false): Promise<void> {
  const prev = await h.tree()
  cancelFlash()
  mem.lastRoot = root
  // All of it is read below.
  mem.isStale = false
  mem.held = []
  dropIndex()
  forgetSizes()
  await h.putTree(() => ({ ...emptyTree(root), showHidden: prev.showHidden, showTools: prev.showTools, showSize: prev.root ? prev.showSize : mem.sizeDefault }))
  await showPane(h, focus)
  await loadDirs(h, [root])
  await detectRepo(h)
  await refreshGit(h)
}

// A request from the MODZ main panel: opens (or brings forward) the pane, never closes it.
export async function openFromHub(h: Host): Promise<void> {
  mem.noDock = false
  const t = await h.tree()
  if (!t.root || t.nodes.length === 0) await reset(h, await cwdOf(h), true)
  else await showPane(h, true)
}

export async function followCwd(h: Host): Promise<boolean> {
  if (!mem.follow) return false
  const cwd = await cwdOf(h)
  const t = await h.tree()
  if (t.root === cwd) return false
  await reset(h, cwd)
  return true
}

export async function sync(h: Host, force = false): Promise<void> {
  const now = await h.now()
  if (!force && now - mem.lastSync < SYNC_MS) return
  mem.lastSync = now
  dropIndex()
  const t = await h.tree()
  if (!t.root) return
  await loadDirs(h, [t.root, ...openDirs(t)])
  if (t.top) await refreshGit(h)
}

export async function copyPath(h: Host, id: string, how: { isAbsolute: boolean; surface?: string }): Promise<void> {
  const t = await h.tree()
  const text = !how.isAbsolute && id !== t.root && inside(t.root, id) ? id.slice(t.root.endsWith('/') ? t.root.length : t.root.length + 1) : id
  const done = await h.copy({ text, ...(how.surface ? { surface: how.surface as 'terminal' } : {}) })
  h.toast(done.isCopied ? words().copied(text) : words().notCopied)
}

/** Folds or unfolds the folder `id` of the tree (a press on its row's link). */
export async function foldAt(h: Host, id: string): Promise<void> {
  const n = (await h.tree()).nodes.find(x => x.id === id && x.kind === 'dir')
  if (n) await toggle(h, n)
}

export async function toggle(h: Host, n: FileNode): Promise<void> {
  if (n.kind === 'dir' && !(await h.tree()).expanded.includes(n.id)) await loadDirs(h, [n.id])
  else if (n.kind !== 'dir') {
    mem.freshPick = n.id
    mem.freshPickAt = await h.now()
  }
  await patch(h, t => {
    const open = new Set(t.expanded)
    if (n.kind === 'dir') open.has(n.id) ? open.delete(n.id) : open.add(n.id)
    return { expanded: [...open], cursor: n.id, selected: n.kind === 'dir' ? t.selected : n.id }
  })
}

export async function openNode(h: Host, n: FileNode): Promise<void> {
  if (n.kind === 'dir') {
    mem.follow = false
    await reset(h, n.id)
  } else await openFile(h, n.id)
}

// One press: a folder folds or unfolds, a file is picked and opens (the owner, 2026-12-07: no double press).
// Making a folder the root stays Ctrl- or Shift-click, never by accident.
export async function press(h: Host, n: FileNode): Promise<void> {
  await toggle(h, n)
  if (n.kind !== 'dir') await openNode(h, n)
}

export async function reveal(h: Host, paths: string[]): Promise<void> {
  if (await followCwd(h)) return
  await revealPaths(h, paths)
  await patch(h, cur => {
    const open = new Set(cur.expanded)
    for (const p of paths) for (const a of ancestorsOf(p, cur.root)) open.add(a)
    return { expanded: [...open], cursor: paths[paths.length - 1] ?? cur.cursor, scroll: null }
  })
}

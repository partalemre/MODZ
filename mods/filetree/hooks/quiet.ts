// While nobody sees the tree (its pane closed, the hub on another page) the mod keeps no tree up to date: git and
// folder lists cost processes on every command. What the turn did is held, and read in one go when the tree is next
// drawn; the hub's line lives meanwhile on one counted `git status` a turn (gitread.ts), as before the first look.
import { detectRepo, quickStatus } from './gitread'
import { finishGit, type Job, outcomes, proven, taskEnds } from './gitjobs'
import type { Host } from './host'
import { followCwd, sync } from './pane'
import { scheduleScan, touched } from './scan'
import { mem } from './session'
import { staleSizes } from './sizes'
import { noteTouches } from './turn'

async function isSeen(h: Host): Promise<boolean> {
  return mem.isKeptTab || (await h.isPaneOpen()) || (!mem.isHubClosed && (await h.isHubOnPage()) && (await h.isHubDrawing()))
}

/** Whether the tree is on screen and is to be kept up to date now; from the first "no" on it is stale. */
export async function isLit(h: Host): Promise<boolean> {
  if (!mem.isLooked) return false
  if (await isSeen(h)) return true
  if (!mem.isStale) {
    const t = await h.tree()
    mem.quick = { hasRepo: Boolean(t.top), changed: (t.counts[t.root] ?? [0, 0, 0]).reduce((a, b) => a + b, 0) }
    mem.isStale = true
  }

  return false
}

/** A command's files and git work: lit in a tree on screen, else held for the next look in this turn. */
export async function scanOrHold(h: Host, job: Job): Promise<void> {
  if (await isLit(h)) scheduleScan(h, job)
  else mem.held.push(job)
}

/** The session's folder changed. */
export async function cwdMoved(h: Host): Promise<void> {
  if (await isLit(h)) await followCwd(h)
  else await quickStatus(h)
}

/** Git's index or HEAD moved. Unseen, and between turns, only the hub's line has to know: a turn's end counts anyway. */
export async function gitMoved(h: Host): Promise<void> {
  if (await isLit(h)) await sync(h, true)
  else if (!(await h.turn()).isRunning) await quickStatus(h)
}

/** The tree is drawn again: what changed while nobody saw it is read now. */
export async function catchUp(h: Host): Promise<void> {
  if (!mem.isStale) return
  mem.isStale = false
  const jobs = mem.held
  mem.held = []
  if (await followCwd(h)) return
  if (!(await h.tree()).top) await detectRepo(h)
  // A scan after a command that wrote reads git and the open folders itself, against the tree as it was last seen.
  if (jobs.every(job => job.readOnly)) {
    await staleSizes(h)
    await sync(h, true)
  }
  for (const job of jobs) scheduleScan(h, job)
}

// A file Claude read: lit in a tree on screen, only counted for the hub's line otherwise.
export async function readTouched(h: Host, path: string): Promise<void> {
  if (!(await isLit(h))) await noteTouches(h, [path], 'read')
  else if (mem.showReads) await touched(h, [path], { tone: 'purple', isShown: true })
}

// Background commands Claude started end in a task notification: their git work and files settle then.
export async function settleBackground(h: Host, text: string): Promise<void> {
  if (mem.background.size === 0 || !text.includes('<task-notification>')) return
  for (const [id, status] of taskEnds(text)) {
    const task = mem.background.get(id)
    if (!task) continue
    mem.background.delete(id)
    const ok = status === 'completed'
    const results = task.p ? await outcomes(h, task.p, { ok, op: undefined, text: '' }) : []
    if (task.p) await finishGit(h, task.p, results)
    if (mem.showReads) mem.queuedReads.push(...task.reads)
    await scanOrHold(h, { ...task.job, actions: proven(task.p, results) })
  }
}

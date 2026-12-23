import { read } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import { apply, madeSince, numstat, plan, prune, snapshot, takenWith } from './git'
import { keepListed, markUndone, pendingOf } from './meta'
import { clip, targetOf } from './pane'
import { failed, metaAtom, refName, repoOf, runnerOf, saveMeta, setView, viewAtom, writeHub } from './state'
import { turn } from './turn'
import { words } from './words'
import type { RestorePlan, Scoped } from './git'
import type { CheckpointEntry, CheckpointView, PendingUndo } from '../types'

// An undo in two steps: what it would change is put before the person, and only their yes restores the files.

type Planned = { changes: RestorePlan; index: string | null; pending: PendingUndo | null }

/** What going back to `entry` would change now, counted for the person; pending is null when nothing would. */
async function planned($: EngineInterface, repo: Scoped, entry: CheckpointEntry): Promise<Planned> {
  const run = runnerOf($)
  const changes = await plan(run, repo, entry.commit)
  const taken = await takenWith(run, repo, entry.commit)
  const isIndexMoved = taken.index !== null && taken.index !== changes.index
  if (changes.restore.length + changes.remove.length === 0 && !isIndexMoved) return { changes, index: taken.index, pending: null }
  const stats = await numstat(run, repo, { tree: changes.tree, commit: entry.commit })
  const own = (await read($, metaAtom))[entry.ref]
  const turnOf = own?.turn ?? null
  const commits = await madeSince(run, repo, taken.head ?? null)

  const pending = pendingOf(entry, { changes, stats, turn: turnOf, commits, isIndexMoved })
  return { changes, index: taken.index, pending: { ...pending, root: repo.root, ...(own?.big === undefined ? {} : { big: own.big }) } }
}

// The same files, lines and staging area as the card the person said yes to.
const isSamePlan = (a: PendingUndo, b: PendingUndo): boolean =>
  JSON.stringify([a.restore, a.remove, a.added, a.removed, a.isIndexMoved, a.files]) === JSON.stringify([b.restore, b.remove, b.added, b.removed, b.isIndexMoved, b.files])

// Step one of an undo: work out what it would change and put that before the person in the pane.
export async function ask($: EngineInterface, entry: CheckpointEntry): Promise<void> {
  if ((await read($, viewAtom)).isBusy) return
  await setView($, { isBusy: true, pending: null, status: { text: words().checking, tone: 'busy' } })
  let change: Partial<CheckpointView> = { status: failed() }
  try {
    await turn.saved
    const repo = await repoOf($)
    const pending = repo === null ? undefined : (await planned($, repo, entry)).pending
    if (pending === undefined) change = { status: { text: words().noRepo, tone: 'error' } }
    else if (pending === null) change = { status: { text: words().alreadyThere, tone: 'info' } }
    else change = { status: null, pending }
  } catch (error) {
    $.ui.log(`checkpoint: undo check failed (${error instanceof Error ? error.message : 'unknown'})`, { to: 'debug' })
  }
  await setView($, { isBusy: false, ...change })
}

// Step two, on the confirm button: the plan is made again, and done only if it is still the one the person saw.
async function restore($: EngineInterface, shown: PendingUndo): Promise<Partial<CheckpointView>> {
  const repo = await repoOf($)
  if (repo === null) return { status: { text: words().noRepo, tone: 'error' } }
  const { entry } = shown
  const { changes, index, pending } = await planned($, repo, entry)
  if (pending === null) return { status: { text: words().alreadyThere, tone: 'info' } }
  if (!isSamePlan(shown, pending)) return { status: { text: words().planChanged, tone: 'info' }, pending }
  const run = runnerOf($)
  const safety = await refName($)
  const label = `${words().safetyPrefix}${clip(entry.label)}`
  const { commit } = await snapshot(run, repo, { ref: safety, label })
  const safetyRef = `${repo.scope}${safety}`
  try {
    await apply(run, repo, { commit: entry.commit, plan: changes, index })
  } catch (error) {
    // Some files may be back already; the state before the undo is saved, and Redo is how to get it back.
    $.ui.log(`checkpoint: undo stopped halfway (${error instanceof Error ? error.message : 'unknown'})`, { to: 'debug' })

    return { status: { text: words().failedHalfway, tone: 'error', redo: { ref: safetyRef, commit, at: await $.clock.now(), label } } }
  }
  const entries = await prune(run, repo)
  await saveMeta($, meta => keepListed(markUndone(meta, { entries, target: entry, safetyRef }), entries))
  await setView($, { entries })
  await writeHub($, entries)
  const number = (await read($, metaAtom))[entry.ref]?.turn
  const redo = entries.find(item => item.ref === safetyRef) ?? { ref: safetyRef, commit, at: await $.clock.now(), label }
  const total = changes.restore.length + changes.remove.length

  return { status: { text: words().restored(total, targetOf(number, entry.label)), tone: 'success', redo } }
}

export async function confirm($: EngineInterface): Promise<void> {
  const view = await read($, viewAtom)
  if (view.isBusy || view.pending === null) return
  await setView($, { isBusy: true, status: { text: words().undoing, tone: 'busy' } })
  let change: Partial<CheckpointView> = { status: failed() }
  try {
    await turn.saved
    change = await restore($, view.pending)
  } catch (error) {
    $.ui.log(`checkpoint: undo failed (${error instanceof Error ? error.message : 'unknown'})`, { to: 'debug' })
  }
  await setView($, { isBusy: false, pending: null, ...change })
}

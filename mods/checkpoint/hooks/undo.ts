import { read } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import { apply, madeSince, numstat, plan, prune, snapshot, takenWith } from './git'
import { keepListed, markUndone, pendingOf } from './meta'
import { clip, targetOf } from './pane'
import { failed, metaAtom, refName, repoOf, runnerOf, saveMeta, setView, viewAtom, writeHub } from './state'
import { words } from './words'
import type { CheckpointEntry, CheckpointStatus, CheckpointView } from '../types'

// An undo in two steps: what it would change is put before the person, and only their yes restores the files.

// Step one of an undo: work out what it would change and put that before the person in the pane.
export async function ask($: EngineInterface, entry: CheckpointEntry): Promise<void> {
  if ((await read($, viewAtom)).isBusy) return
  await setView($, { isBusy: true, pending: null, status: { text: words().checking, tone: 'busy' } })
  let change: Partial<CheckpointView> = { status: failed() }
  try {
    const repo = await repoOf($)
    const changes = repo === null ? null : await plan(runnerOf($), repo, entry.commit)
    const taken = repo === null ? null : await takenWith(runnerOf($), repo, entry.commit)
    const isIndexMoved = taken !== null && taken.index !== null && taken.index !== changes?.index
    if (repo === null || changes === null) change = { status: { text: words().noRepo, tone: 'error' } }
    else if (changes.restore.length + changes.remove.length === 0 && !isIndexMoved) change = { status: { text: words().alreadyThere, tone: 'info' } }
    else {
      const stats = await numstat(runnerOf($), repo, { tree: changes.tree, commit: entry.commit })
      const turnOf = (await read($, metaAtom))[entry.ref]?.turn ?? null
      const commits = await madeSince(runnerOf($), repo, taken?.head ?? null)
      change = { status: null, pending: pendingOf(entry, { changes, stats, turn: turnOf, commits, isIndexMoved }) }
    }
  } catch (error) {
    $.ui.log(`checkpoint: undo check failed (${error instanceof Error ? error.message : 'unknown'})`, { to: 'debug' })
  }
  await setView($, { isBusy: false, ...change })
}

// Step two, on the confirm button: the plan is made again (files may have changed since), a safety snapshot first.
async function restore($: EngineInterface, entry: CheckpointEntry): Promise<CheckpointStatus> {
  const repo = await repoOf($)
  if (repo === null) return { text: words().noRepo, tone: 'error' }
  const run = runnerOf($)
  const changes = await plan(run, repo, entry.commit)
  const { index } = await takenWith(run, repo, entry.commit)
  const total = changes.restore.length + changes.remove.length
  if (total === 0 && (index === null || index === changes.index)) return { text: words().alreadyThere, tone: 'info' }
  const safety = await refName($)
  const label = `${words().safetyPrefix}${clip(entry.label)}`
  const commit = await snapshot(run, repo, { ref: safety, label })
  await apply(run, repo, { commit: entry.commit, plan: changes, index })
  const entries = await prune(run, repo)
  const safetyRef = `${repo.scope}${safety}`
  await saveMeta($, meta => keepListed(markUndone(meta, { entries, target: entry, safetyRef }), entries))
  await setView($, { entries })
  await writeHub($, entries)
  const number = (await read($, metaAtom))[entry.ref]?.turn

  const redo = entries.find(item => item.ref === safetyRef) ?? { ref: safetyRef, commit, at: await $.clock.now(), label }

  return { text: words().restored(total, targetOf(number, entry.label)), tone: 'success', redo }
}

export async function confirm($: EngineInterface): Promise<void> {
  const view = await read($, viewAtom)
  if (view.isBusy || view.pending === null) return
  await setView($, { isBusy: true, status: { text: words().undoing, tone: 'busy' } })
  let status = failed()
  try {
    status = await restore($, view.pending.entry)
  } catch (error) {
    $.ui.log(`checkpoint: undo failed (${error instanceof Error ? error.message : 'unknown'})`, { to: 'debug' })
  }
  await setView($, { isBusy: false, pending: null, status })
}

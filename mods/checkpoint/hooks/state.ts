import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import { gitBinary, list, locate, prune, snapshot } from './git'
import type { Repo, Run, Scoped } from './git'
import { HUB_PANE, hubOf } from './hub'
import { scopeOf } from './key'
import { keepListed } from './meta'
import type { MetaMap } from './meta'
import { AUTO } from './tidemark'
import { turn } from './turn'
import { words } from './words'
import type { CheckpointEntry, CheckpointStatus, CheckpointView, HubCard } from '../types'

// What the pane, the hub card and the undo share for this session: the view, the turn notes, the repository.

export const META_KEY = 'checkpoint.meta'
const GIT_TIMEOUT_MS = 60_000
const EMPTY_VIEW: CheckpointView = { entries: [], status: null, isBusy: false, pending: null }
export const failed = (): CheckpointStatus => ({ text: words().failed, tone: 'error' })

export const viewAtom = atom({ plugin: 'checkpoint', key: 'view' } as const, EMPTY_VIEW)
export const enabledAtom = atom({ plugin: 'checkpoint', key: 'isEnabled' } as const, true)
export const metaAtom = atom({ plugin: 'checkpoint', key: 'meta' } as const, {} as MetaMap)
const HUB = { plugin: 'checkpoint', key: 'hub' } as const
export const themeAtom = atom({ plugin: 'checkpoint', key: 'theme' } as const, AUTO)

const tools = { git: undefined as string | null | undefined }

export function runnerOf($: EngineInterface): Run {
  return (argv, init) => $.process.run(argv, { timeoutMs: GIT_TIMEOUT_MS, ...init })
}

// A folder's repository does not move during a session, so rev-parse runs once per cwd.
const repos = new Map<string, Repo>()

// Scoped to this session in this work tree: another worktree's or session's checkpoints are never listed or undone.
export async function repoOf($: EngineInterface, isProbeOnly = false): Promise<Scoped | null> {
  const cwd = await $.session.cwd()
  let repo = repos.get(cwd) ?? null
  if (repo === null) {
    const home = (await $.env.get('HOME')) || (await $.env.get('USERPROFILE')) || ''
    tools.git ??= await gitBinary(runnerOf($), cwd)
    if (tools.git === null) return null
    repo = await locate(runnerOf($), { cwd, home, bin: tools.git, isProbeOnly })
    if (repo !== null) repos.set(cwd, repo)
  }

  return repo === null ? null : { ...repo, scope: scopeOf(repo.root, await $.session.id()) }
}

// The main panel's card (DESIGN.md §9), written only when what it shows changes so the panel does not redraw for nothing.
export async function writeHub($: EngineInterface, entries: CheckpointEntry[]): Promise<void> {
  const now = await $.clock.now()
  const shown = hubOf(entries)
  const { value } = await $.state.get(HUB)
  if (value !== undefined && value.detail === shown.detail && value.tone === shown.tone) return
  const card: HubCard = { pane: HUB_PANE, ...shown, at: now }
  await $.state.set(HUB, card)
}

// The main panel's card at session start: the checkpoints already there, read without making a shadow repo.
export async function greetHub($: EngineInterface): Promise<void> {
  try {
    const repo = await repoOf($, true)
    await writeHub($, repo === null ? [] : await list(runnerOf($), repo))
  } catch (error) {
    $.ui.log(`checkpoint: could not count checkpoints (${error instanceof Error ? error.message : 'unknown'})`, { to: 'debug' })
  }
}

export const refName = async ($: EngineInterface): Promise<string> => String(await $.clock.now())

export async function setView($: EngineInterface, change: Partial<CheckpointView>): Promise<void> {
  await update($, viewAtom, view => ({ ...view, ...change }))
}

export async function saveMeta($: EngineInterface, change: (meta: MetaMap) => MetaMap): Promise<void> {
  await update($, metaAtom, meta => change(meta ?? {}))
  await $.store.set(META_KEY, await read($, metaAtom))
}

// The turn's checkpoint ref, or null when none was taken.
export async function take($: EngineInterface, label: string): Promise<string | null> {
  try {
    const repo = await repoOf($)
    if (repo === null) {
      $.ui.log('checkpoint: no working git, or folder too broad for a shadow copy; skipped', { to: 'debug' })

      return null
    }
    const ref = await refName($)
    await snapshot(runnerOf($), repo, { ref, label })
    const full = `${repo.scope}${ref}`
    const entries = await prune(runnerOf($), repo)
    const number = turn.number
    await saveMeta($, meta => ({ ...keepListed(meta, entries), [full]: { turn: number } }))
    await setView($, { entries })
    await writeHub($, entries)

    return full
  } catch (error) {
    $.ui.log(`checkpoint: snapshot failed (${error instanceof Error ? error.message : 'unknown'})`, { to: 'debug' })

    return null
  }
}

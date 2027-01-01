import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import { plainDisk } from './disk'
import type { Disk } from './disk'
import { PRUNE_SLACK, gitBinary, limits, list, locate, pointAt, prune, storeTree } from './git'
import type { Repo, Run, Scoped, Stored } from './git'
import { HUB_PANE, hubOf } from './hub'
import { scopeOf } from './key'
import { homeFrom, isInside, isWindowsPath, slashed } from './kit/os-path'
import { keepListed } from './meta'
import type { MetaMap } from './meta'
import { AUTO } from './tidemark'
import { words } from './words'
import type { CheckpointEntry, CheckpointStatus, CheckpointView, HubCard } from '../types'

// What the pane, the hub card and the undo share for this session: the view, the turn notes, the repository.

export const META_KEY = 'checkpoint.meta'
const GIT_TIMEOUT_MS = 60_000
// How many of the files left out for their size a point keeps by name.
const BIG_NAMED = 3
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

// The chat's own folder. Inside a helper agent's hook `$.session.cwd()` answers the helper's (its separate copy of
// the project), so the folder is read on the chat's own events only and kept: the list, the count and every
// snapshot stay with it while a helper works elsewhere.
const chat = { cwd: null as string | null }

// A read that fails keeps the folder known so far: a snapshot never waits on it.
export async function noteFolder($: EngineInterface): Promise<void> {
  chat.cwd = await $.session.cwd().catch(() => chat.cwd)
}

// A folder's project: its repository's root, or null outside one. Asked once per folder.
const roots = new Map<string, string | null>()

async function rootOf($: EngineInterface, cwd: string): Promise<string | null> {
  if (!roots.has(cwd)) {
    const bin = await gitOf($, cwd)
    const found = bin === null ? null : await runnerOf($)([bin, 'rev-parse', '--show-toplevel'], { cwd }).catch(() => null)
    roots.set(cwd, found?.exitCode === 0 ? (found.stdout.trim().split('\n')[0] ?? null) : null)
  }

  return roots.get(cwd) ?? null
}

/**
 * A helper agent's call made in another project than the chat's (its own separate copy, a worktree): its files are
 * not the chat's, so it takes no restore point. A subfolder of the chat's project is still the chat's.
 */
export async function isHelperAway($: EngineInterface, e: object): Promise<boolean> {
  const mine = chat.cwd
  if ((e as { agentId?: unknown }).agentId === undefined || mine === null) return false
  const theirs = await $.session.cwd()
  if (theirs === mine) return false
  const [myRoot, theirRoot] = [await rootOf($, mine), await rootOf($, theirs)]
  if (theirRoot === null) return !isInside(theirs, myRoot ?? mine)

  return theirRoot !== myRoot
}

export const homeOf = ($: EngineInterface): Promise<string> => homeFrom(name => (name === 'HOME' ? $.env.get('HOME') : $.env.get('USERPROFILE')))

/** How files in `root` are handled where there are no Unix tools; undefined elsewhere. */
export function diskFor($: EngineInterface, root: string): Disk | undefined {
  if (!isWindowsPath(root)) return undefined

  return plainDisk({
    copy: (from, to) => $.fs.copy(from, to),
    remove: path => $.fs.remove(path),
    write: (path, text) => $.fs.write(path, text),
    read: path => $.fs.read(path),
    stat: path => $.fs.stat(path),
    list: path => $.fs.list(path),
    run: runnerOf($),
    now: () => $.clock.now(),
    sleep: ms => $.clock.sleep(ms),
  }, slashed(root))
}

/** The git that works on this machine, looked for once; null when none does. */
export async function gitOf($: EngineInterface, cwd: string): Promise<string | null> {
  tools.git ??= await gitBinary(runnerOf($), cwd)

  return tools.git
}

// Scoped to this session in this work tree: another worktree's or session's checkpoints are never listed or undone.
export async function repoOf($: EngineInterface, isProbeOnly = false): Promise<Scoped | null> {
  const cwd = chat.cwd ?? (await $.session.cwd())
  let repo = repos.get(cwd) ?? null
  if (repo === null) {
    const home = await homeOf($)
    const bin = await gitOf($, cwd)
    if (bin === null) return null
    repo = await locate(runnerOf($), { cwd, home, bin, isProbeOnly, diskAt: root => diskFor($, root) })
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
// The start does not wait for this, so a first turn's own count may be on the card by then: that one is newer and stays.
export async function greetHub($: EngineInterface): Promise<void> {
  const writtenAt = async () => (await $.state.get(HUB)).value?.at
  try {
    const before = await writtenAt()
    const repo = await repoOf($, true)
    const entries = repo === null ? [] : await list(runnerOf($), repo)
    if ((await writtenAt()) === before) await writeHub($, entries)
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

// One failure is told: the next ones would say the same, and each is in the debug log.
const told = { isFailed: false }

function reportFailed($: EngineInterface, error: unknown): null {
  $.ui.log(`checkpoint: snapshot failed (${error instanceof Error ? error.message : 'unknown'})`, { to: 'debug' })
  if (!told.isFailed) $.ui.toast(words().notSaved)
  told.isFailed = true

  return null
}

type Kept = { repo: Scoped; ref: string; stored: Stored }

async function store($: EngineInterface): Promise<Kept | null> {
  const repo = await repoOf($)
  if (repo === null) {
    $.ui.log('checkpoint: no working git, or folder too broad for a shadow copy; skipped', { to: 'debug' })

    return null
  }
  const ref = await refName($)

  return { repo, ref, stored: await storeTree(runnerOf($), repo) }
}

async function nameAndShow($: EngineInterface, kept: Kept, spec: { label: string; number: number }): Promise<string> {
  const { repo, ref, stored } = kept
  const { big } = stored
  await pointAt(runnerOf($), repo, { ref, label: spec.label, stored })
  const full = `${repo.scope}${ref}`
  const left = big.length === 0 ? {} : { big: { count: big.length, names: big.slice(0, BIG_NAMED), mb: limits.fileMb } }
  // The point stands from here on: a list that will not redraw is no reason to say it was not saved.
  try {
    const entries = await prune(runnerOf($), repo, PRUNE_SLACK)
    await saveMeta($, meta => ({ ...keepListed(meta, entries), [full]: { turn: spec.number, ...left } }))
    await setView($, { entries })
    await writeHub($, entries)
  } catch (error) {
    $.ui.log(`checkpoint: the point is saved, its list is not (${error instanceof Error ? error.message : 'unknown'})`, { to: 'debug' })
  }

  return full
}

/**
 * Takes the turn's restore point. `stored` settles once everything an undo needs is in git's store, which is all a
 * write has to wait for; `saved` once the point is named and listed, with its ref, or null when none was taken.
 */
export function take($: EngineInterface, spec: { label: string; number: number }): { stored: Promise<void>; saved: Promise<string | null> } {
  const kept = store($).catch(error => reportFailed($, error))

  return {
    stored: kept.then(() => undefined),
    saved: kept.then(point => (point === null ? null : nameAndShow($, point, spec))).catch(error => reportFailed($, error)),
  }
}

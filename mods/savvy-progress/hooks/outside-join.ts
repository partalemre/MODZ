import type { OutsideClaim, OutsideWorker } from '../types'
import type { LiveRun } from './outside-live'

// The outside runs read from disk (outside-live.ts), held a short while once they end, and joined to this chat: which
// of them this chat started (a courier helper's command, or its own Bash call), which one a courier already stands for
// in the scene (that figure then says what the run does now, and no second figure is drawn), and which the scene
// draws, this project's first.

/** A run seen finishing stays in its done look this long, then leaves (as a helper's "bitti" does, but long enough to
 *  be noticed by someone who looked away). */
export const LIVE_DONE_MS = 20_000
/** Outside figures drawn at most; the others are counted on the last one's card. */
export const LIVE_SHOWN_MAX = 2
/** Commands this chat ran that started an outside worker, kept this many. */
export const CLAIMS_MAX = 12

/** A command this chat ran that started an outside worker: when, by which loop (`main`, or a helper's agentId), and
 *  the Antigravity conversation or Dimi record its output named. */
export type Claim = OutsideClaim
/** A courier helper drawn in the scene now: its id, its worker, and the conversation its command started, if known. */
export type Courier = { id: string; worker: OutsideWorker; conversationId?: string }
/** Who started a run, as its card says it: this chat, another Claude chat, or the person himself. */
export type LiveOrigin = 'here' | 'chat' | 'owner'
export type LiveFigure = LiveRun & { origin: LiveOrigin; isThisProject: boolean }
/** `enrich`: the run each courier stands for, by the courier's id. `more`: runs at work not drawn. `hasLog`: a mod
 *  that shows Dimi's step log is in the hub, so its card can open it. */
export type LiveJoin = { figures: LiveFigure[]; enrich: Record<string, LiveRun>; more: number; hasLog?: boolean }

/** Last list plus what was read now: the runs at work, and the ones seen finishing, kept LIVE_DONE_MS in their done
 *  look. A run that was at work and is simply not found any more (its record went still for too long) ends too. */
export function heldRuns(prev: readonly LiveRun[], seen: readonly LiveRun[], now: number): LiveRun[] {
  const found = new Map(seen.map(run => [`${run.worker}:${run.id}`, run]))
  const kept = prev.flatMap((old): LiveRun[] => {
    const key = `${old.worker}:${old.id}`
    const run = found.get(key)
    found.delete(key)
    // Dimi's record says itself how a job ended: one only gone or silent is shown no more, never called done.
    if (run === undefined && old.worker === 'dimi' && old.state !== 'done') return []
    // At work again (a new turn of the same chat) it is no longer done.
    if (run !== undefined && run.state !== 'done') return [run]
    const endedAt = old.endedAt ?? now
    if (now - endedAt >= LIVE_DONE_MS) return []

    return [{ ...(run ?? old), state: 'done', endedAt }]
  })

  return [...kept, ...[...found.values()].filter(run => run.state !== 'done')]
}

// A `codex exec` this chat ran started the Sol session that began within this window around it.
const CLAIM_EARLY_MS = 5000
const CLAIM_LATE_MS = 90_000

/** Whether a worker's command names what it started in its output: Antigravity its conversation, Dimi its record. */
export const isNamedByOutput = (worker: OutsideWorker): boolean => worker !== 'chatgpt'

// The claim that started a run: Antigravity's and Dimi's by the id their command's output named, Codex's by a command
// run just before a Sol session began. A command still running (or sent to the background) has named nothing yet: its
// run is the one begun within the same window, by a claim that names none. Each claim is taken once.
function claimOf(run: LiveRun, claims: readonly Claim[], taken: Set<Claim>): Claim | undefined {
  const free = claims.filter(claim => claim.worker === run.worker && !taken.has(claim))
  const named = isNamedByOutput(run.worker) ? free.find(claim => claim.conversationId === run.id) : undefined
  if (named !== undefined) return named
  if (run.startedBy !== 'claude') return undefined
  const unnamed = isNamedByOutput(run.worker) ? free.filter(claim => claim.conversationId === undefined) : free
  const near = unnamed.filter(claim => run.startedAt >= claim.at - CLAIM_EARLY_MS && run.startedAt <= claim.at + CLAIM_LATE_MS)

  return near.sort((one, two) => Math.abs(run.startedAt - one.at) - Math.abs(run.startedAt - two.at))[0]
}

// Windows writes one folder in more ways than one (`C:\\proje`, `c:/proje`): told apart by neither slash nor case there.
const DRIVE = /^[a-z]:[\\/]/i
const placeOf = (path: string): string => (DRIVE.test(path) ? path.replaceAll('\\', '/').toLowerCase() : path).replace(/\/+$/, '')
const isInside = (path: string, root: string): boolean => root !== '' && path !== '' && (placeOf(path) === placeOf(root) || placeOf(path).startsWith(`${placeOf(root)}/`))

/** Joins the runs to this chat: each courier still drawn gets its run's words, every other run is a figure of its own,
 *  this project's first, then those at work before those done, the newest first; LIVE_SHOWN_MAX are drawn. */
export function joinLive(runs: readonly LiveRun[], at: { claims: readonly Claim[]; couriers: readonly Courier[]; root: string; max?: number }): LiveJoin {
  const taken = new Set<Claim>()
  const enrich: Record<string, LiveRun> = {}
  const figures: LiveFigure[] = []
  for (const run of runs) {
    const claim = claimOf(run, at.claims, taken)
    if (claim !== undefined) taken.add(claim)
    const courier = at.couriers.find(one => one.worker === run.worker && (one.id === claim?.by || (isNamedByOutput(run.worker) && one.conversationId === run.id)))
    if (courier !== undefined) {
      enrich[courier.id] = run
      continue
    }
    const origin: LiveOrigin = claim !== undefined ? 'here' : run.startedBy === 'claude' ? 'chat' : 'owner'
    figures.push({ ...run, origin, isThisProject: isInside(run.path, at.root) })
  }
  const rank = (one: LiveFigure): number => (one.isThisProject ? 0 : 2) + (one.state === 'done' ? 1 : 0)
  const sorted = figures.sort((one, two) => rank(one) - rank(two) || two.updatedAt - one.updatedAt)
  const max = at.max ?? LIVE_SHOWN_MAX

  return { figures: sorted.slice(0, max), enrich, more: Math.max(0, sorted.length - max) }
}

/** The claim a command makes, if it starts an outside worker (`isCommand` from outside.ts's OUTSIDE). */
export const claimsWith = (claims: readonly Claim[], claim: Claim): Claim[] => [...claims, claim].slice(-CLAIMS_MAX)

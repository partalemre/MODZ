import type { EngineInterface, ProcessRunResult } from 'claude-code'

import { checksOf, prPollOf } from './ci-parse'
import type { PrPoll } from './ci-parse'
import { CI_SHARE_MS, GH_TIMEOUT_MS } from './limits'
import type { CiCheck, CiWatch } from '../types'

// One look at a PR: a single `gh` for its state, its talk and its checks. Chats open on the same PR share the look
// through the store, so a second one within half a minute starts no process at all.

export type Look = { checks: CiCheck[] | null; pr: PrPoll | null }
type Kept = Look & { at: number }

const LOOKS_KEY = 'ci-looks'
const GH_ENV = { GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1', NO_COLOR: '1' }
export const LOOK_FIELDS = 'state,title,reviews,comments,statusCheckRollup'

// A command that cannot start (no gh, no git) or overruns is no answer: the watch stays quiet.
export async function run($: EngineInterface, argv: string[], cwd: string): Promise<ProcessRunResult | null> {
  return $.process.run(argv, { cwd, env: GH_ENV, timeoutMs: GH_TIMEOUT_MS }).catch(() => null)
}

export const lookOf = (stdout: string): Look => ({ checks: checksOf(stdout), pr: prPollOf(stdout) })

async function keptLooks($: EngineInterface, now: number): Promise<Record<string, Kept>> {
  const kept = await $.store.get(LOOKS_KEY).catch(() => undefined)
  if (typeof kept !== 'object' || kept === null) return {}

  return Object.fromEntries(Object.entries(kept as Record<string, Kept>).filter(([, look]) => look.at <= now && now - look.at < CI_SHARE_MS))
}

/** Leaves a look for the other chats on this PR; those gone stale go with the same write. */
export async function shareLook($: EngineInterface, url: string, look: Look): Promise<void> {
  if (look.pr === null) return
  const at = await $.clock.now()
  // Sharing only saves work: a chat that finds nothing asks for itself.
  await $.store.set(LOOKS_KEY, { ...(await keptLooks($, at)), [url]: { ...look, at } }).catch(() => undefined)
}

/** The PR as it is now: another chat's look where one is fresh enough, else asked for. */
export async function lookAt($: EngineInterface, watch: CiWatch, cwd: string): Promise<Look> {
  const shared = (await keptLooks($, await $.clock.now()))[watch.url]
  // After a push only what was seen since counts: an older look is of the last commit.
  if (shared !== undefined && (!watch.isFreshRun || shared.at > watch.startedAt)) return { checks: shared.checks, pr: shared.pr }
  const out = await run($, ['gh', 'pr', 'view', String(watch.number), '--json', LOOK_FIELDS], cwd)
  if (out === null || out.exitCode !== 0) return { checks: null, pr: null }
  const look = lookOf(out.stdout)
  await shareLook($, watch.url, look)

  return look
}

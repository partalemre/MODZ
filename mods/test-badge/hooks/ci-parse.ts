import type { CiCheck, CiCheckState } from '../types'

// Reading what the shell tools and `gh` print: which commands start a watch, the PR a `gh pr create` made,
// and gh's JSON for a PR and its checks. Everything here is untrusted text, checked field by field.

export type PrRef = { number: number; url: string }
export type PrInfo = PrRef & { title: string; state: PrState }
export type PrState = 'open' | 'merged' | 'closed'
export type PrPoll = { title: string; state: PrState; talk: number }

const PR_URL = /https:\/\/[^\s/]+\/[^\s/]+\/[^\s/]+\/pull\/(\d+)/
const PR_CREATE = /(^|[\s;&|(])gh\s+pr\s+create\b/
const GIT_PUSH = /(^|[\s;&|(])git\s+(?:-C\s+\S+\s+)?push\b/
const STATES: Record<string, PrState> = { OPEN: 'open', MERGED: 'merged', CLOSED: 'closed' }
// GitHub's outcomes as `gh pr checks` sorts them, any other still running; a cancelled check did not pass, so it reads as failed.
const OUTCOMES: Record<string, CiCheckState> = {
  SUCCESS: 'pass', SKIPPED: 'skipped', NEUTRAL: 'skipped',
  FAILURE: 'fail', ERROR: 'fail', TIMED_OUT: 'fail', ACTION_REQUIRED: 'fail', CANCELLED: 'fail',
}
const MAX_NAME = 120

export const isPrCreate = (command: string): boolean => PR_CREATE.test(command)
export const isGitPush = (command: string): boolean => GIT_PUSH.test(command)

// The last PR link in the output: gh prints the new PR's URL last, after any warnings that may hold others.
export function prRefOf(output: string): PrRef | null {
  const found = output.split('\n').map(line => PR_URL.exec(line)).filter((match): match is RegExpExecArray => match !== null)
  const last = found.at(-1)
  if (last === undefined) return null

  return { number: Number(last[1]), url: last[0] }
}

function jsonOf(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    // gh printed no JSON (an error, a "no checks reported" line): the caller reads it as no answer.
    return null
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const countOf = (value: unknown): number => (Array.isArray(value) ? value.length : 0)

// `gh pr view --json number,url,headRefName,state,title`.
export function prInfoOf(text: string): PrInfo | null {
  const json = jsonOf(text)
  if (!isRecord(json) || typeof json.number !== 'number' || typeof json.url !== 'string') return null
  const state = STATES[String(json.state)]
  if (state === undefined) return null

  return { number: json.number, url: json.url, title: typeof json.title === 'string' ? json.title : '', state }
}

// `gh pr view <n> --json state,title,reviews,comments`: the state, and how many reviews and comments, never their text.
export function prPollOf(text: string): PrPoll | null {
  const json = jsonOf(text)
  if (!isRecord(json)) return null
  const state = STATES[String(json.state)]
  if (state === undefined) return null

  return { title: typeof json.title === 'string' ? json.title : '', state, talk: countOf(json.reviews) + countOf(json.comments) }
}

type Reported = { key: string; startedAt: string; check: CiCheck }

// A check run (an Actions job, an app's check) or a commit status, which name the same things differently.
function reportedOf(item: unknown): Reported | null {
  if (!isRecord(item)) return null
  const isRun = typeof item.name === 'string'
  const name = isRun ? item.name : item.context
  if (typeof name !== 'string') return null
  const runOutcome = item.status === 'COMPLETED' ? item.conclusion : item.status
  const url = isRun ? item.detailsUrl : item.targetUrl
  const link = typeof url === 'string' && url.startsWith('https://') ? url : null
  const check = { name: name.slice(0, MAX_NAME), state: OUTCOMES[String(isRun ? runOutcome : item.state)] ?? 'pending', link }

  return { key: `${String(item.workflowName ?? '')}/${name}`, startedAt: String(item.startedAt ?? ''), check }
}

// The checks of `gh pr view <n> --json statusCheckRollup`; null when gh gave none (before any check reports). A check
// run again is listed beside its earlier run: the one started last counts.
export function checksOf(text: string): CiCheck[] | null {
  const json = jsonOf(text)
  if (!isRecord(json) || !Array.isArray(json.statusCheckRollup) || json.statusCheckRollup.length === 0) return null
  const latest = new Map<string, Reported>()
  for (const item of json.statusCheckRollup.map(reportedOf)) {
    if (item === null) continue
    const known = latest.get(item.key)
    // ISO times: the later one sorts after.
    if (known === undefined || item.startedAt >= known.startedAt) latest.set(item.key, item)
  }

  return [...latest.values()].map(item => item.check)
}

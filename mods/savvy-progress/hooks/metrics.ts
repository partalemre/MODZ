import type { AgentRun, LimitTrack } from '../types'
import { ctxOf, elapsed } from './agents'
import { fmtTime, fmtTokens } from './format'
import { t } from './i18n'
import { shareNumber, shareOf } from './limit'
import { costText } from './pricing'

// What an agent used, as one line of text on both surfaces: its time, its context, its tokens, its ≈$ and, once the
// session has a rate for it, its ≈share of the 5h limit.

export const limitShareOf = (a: AgentRun, limit: LimitTrack | null): number | null => shareOf(a.costUsd, limit)

export type MetricsFacts = { limit: LimitTrack | null; at: number }

/** What it used, each with its word: its time, its context, its tokens, its ≈$ and its ≈share of the 5h limit. */
export const metricsLine = (a: AgentRun, facts: MetricsFacts): string => {
  const s = t()
  // A model with no price has no cost to show, and so no share of the limit either.
  const cost = costText(a)
  const share = cost === '' ? null : limitShareOf(a, facts.limit)
  return [
    `${s.time.toLocaleLowerCase()} ${fmtTime(elapsed(a, facts.at))}`,
    `${s.context} ${s.pct(ctxOf(a))}`,
    `${fmtTokens(a.tokens)} ${s.tokensWord}`,
    cost && `${s.cost.toLocaleLowerCase()} ${cost}`,
    share === null ? '' : s.agentShare(`≈${s.pct(shareNumber(share))}`),
  ]
    .filter(Boolean)
    .join(' · ')
}

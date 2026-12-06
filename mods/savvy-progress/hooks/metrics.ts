import type { AgentRun, LimitTrack } from '../types'
import { ctxOf } from './agents'
import { fmtTokens } from './format'
import { t } from './i18n'
import { shareNumber, shareOf } from './limit'
import { costText } from './pricing'

// What an agent used beyond the time and cost its row already says, as one line of text on both surfaces: its
// context, its tokens and, once the session has a rate for it, its ≈share of the 5h limit.

export const limitShareOf = (a: AgentRun, limit: LimitTrack | null): number | null => shareOf(a.costUsd, limit)

export type MetricsFacts = { limit: LimitTrack | null; at: number }

/** What else it used, each with its word: its context, its tokens and its ≈share of the 5h limit. */
export const metricsLine = (a: AgentRun, facts: MetricsFacts): string => {
  const s = t()
  // A model with no price has no cost to show, and so no share of the limit either.
  const cost = costText(a)
  const share = cost === '' ? null : limitShareOf(a, facts.limit)
  return [
    `${s.context} ${s.pct(ctxOf(a))}`,
    `${fmtTokens(a.tokens)} ${s.tokensWord}`,
    share === null ? '' : s.agentShare(`≈${s.pct(shareNumber(share))}`),
  ]
    .filter(Boolean)
    .join(' · ')
}

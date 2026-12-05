// Why an estimate failed, as a kind the person can read; the model's own words go only to the debug log.

export type FailKind = 'busy' | 'limit' | 'timeout' | 'network' | 'refused' | 'empty' | 'unknown'

// Claude Code's names for API errors (ModelApiError), grouped by what the person can do about them.
const BUSY = new Set(['overloaded', 'server_error'])
const LIMIT = new Set(['rate_limit', 'billing_error'])
const REFUSED = new Set(['authentication_failed', 'oauth_org_not_allowed', 'account_on_hold', 'verification_required', 'cloud_credential_error'])

type Unanswered = { reason: string; status?: number | null; error?: string }

export function failKindOf(reply: Unanswered): FailKind {
  if (reply.reason === 'aborted') return 'timeout'
  if (reply.reason === 'empty-reply') return 'empty'
  const error = reply.error ?? ''
  if (BUSY.has(error)) return 'busy'
  if (LIMIT.has(error)) return 'limit'
  if (REFUSED.has(error)) return 'refused'
  // No response at all: a dropped connection or a provider's own timeout.
  if (reply.reason === 'api-error' && reply.status === null) return 'network'

  return 'unknown'
}

export class EstimateFailure extends Error {
  constructor(readonly kind: FailKind, raw: string) {
    super(raw)
  }
}

export const kindOfError = (error: unknown): FailKind => (error instanceof EstimateFailure ? error.kind : 'unknown')

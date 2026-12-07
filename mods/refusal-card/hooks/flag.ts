// What the card knows of a flagged turn, and the /feedback line it offers. Pure: no `$`.
import { lang } from './kit/lang'
import { turnName } from './kit/turn-name'

export type Flag = { request: string; category: string | null; explanation: string | null }

// How much of the request the card and the report quote: enough to recognise it, short enough for one line.
const QUOTE_CHARS = 240

/** The request on one line, cut at QUOTE_CHARS with an ellipsis. */
export function excerpt(text: string): string {
  const line = text.replace(/\s+/g, ' ').trim()

  return line.length > QUOTE_CHARS ? `${line.slice(0, QUOTE_CHARS - 1)}…` : line
}

/** The report the button puts in the prompt box: `/feedback` first, so Enter opens Claude Code's own form. */
export function feedbackLine(flag: Flag): string {
  // A turn the app started goes in by its plain name, never its markup.
  const quoted = excerpt(turnName(flag.request, lang()))
  const parts = [
    '/feedback False positive: the safeguards flagged a normal request and the turn stopped.',
    quoted === '' ? '' : `Request: "${quoted}"`,
    flag.category === null ? '' : `Category: ${flag.category}.`,
  ]

  return parts.filter(part => part !== '').join(' ')
}

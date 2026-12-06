// What Claude is told when Blast Radius keeps a command from running: why, what it would have done, what to do next.

import type { Decision, Held } from './hold'
import { words } from './words'

export const WHY: Record<Exclude<Decision, 'proceed' | 'cancel' | 'error'>, string> = {
  timeout: 'no answer within 10 minutes',
  interrupted: 'the turn was interrupted',
}
const ERROR_CHARS = 160

// A check that broke can't say the command is harmless, so it stays refused; the words say so and what to do.
export const brokeWhy = (reason: string | undefined): string =>
  `it could not finish checking what the command would change (${(reason ?? 'unknown reason').slice(0, ERROR_CHARS)}), so it kept it from running to be safe; nothing was changed. Tell the user what you wanted to run and why, so they can run it themselves or ask you to try again`

export const refusal = (why: string, summary: string): { deny: string } => ({
  deny: `Blast Radius held this command and did not run it: ${why}. It would have: ${summary}. Do not retry it unless the user asks you to.`,
})

export function whyOf(mine: Held): string {
  if (mine.decision === 'cancel') return words().cancelWhy
  if (mine.decision === null || mine.decision === 'proceed' || mine.decision === 'error') return brokeWhy(mine.error)

  return WHY[mine.decision]
}

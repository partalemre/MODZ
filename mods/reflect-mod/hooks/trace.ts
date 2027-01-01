// Why the last few prompts that passed the word filter found no rule: the exits that used to be silent leave a
// line here, so a quiet stretch can be told apart (the model said no, the prompt came from elsewhere, a failure).
// Never the prompt's words: only when, why, and the model's score or the prompt's origin.

import type { Io } from './learn'

export type Why = 'model-no' | 'low-score' | 'no-answer' | 'unreadable' | 'not-typed-here' | 'error' | 'already-saved' | 'skipped-before' | 'paused'
export type Decision = { at: number; why: Why; score?: number; kind?: string }

const KEY = 'decisions'
const MAX_DECISIONS = 10

export async function decisions(io: Io): Promise<Decision[]> {
  const got = await io.get(KEY)
  return Array.isArray(got) ? (got as Decision[]) : []
}

export async function noteDecision(io: Io, d: Omit<Decision, 'at'>) {
  await io.set(KEY, [...(await decisions(io)), { at: await io.now(), ...d }].slice(-MAX_DECISIONS))
}

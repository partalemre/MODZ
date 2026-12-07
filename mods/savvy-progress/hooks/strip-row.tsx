import { t } from './i18n'
import type { Step } from './strip-scene'

// The plan in words for the terminal's strip (strip.tsx).

/** Where the plan is ("Adım 2/6") and the step's own words; every step done, how many there were. */
export function planWords(steps: readonly Step[]): { at: string; subject: string } | null {
  if (steps.length === 0) return null
  const live = steps.findIndex(step => step.status === 'in_progress')
  const index = live === -1 ? steps.findIndex(step => step.status !== 'completed') : live
  const current = steps[index]
  if (current === undefined) return { at: t().stripPlanDone(steps.length), subject: '' }

  return { at: t().stripPlanAt(index + 1, steps.length), subject: current.subject }
}

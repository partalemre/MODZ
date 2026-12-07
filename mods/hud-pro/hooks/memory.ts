import type { ContextView } from './breakdown'
import { PERCENT } from './format'
import type { HudContext } from '../types'

// The chat's memory as one figure. The engine reports two sizes: the model's whole window (`context.window`, 1M on a
// long-window model) and the window the chat really works in, which /context and the app's own meter measure against
// (the breakdown's `rawMaxTokens`, smaller when a compaction window is set: 700k). The breakdown's is the true one; the
// model's is shown only while no breakdown has been read, and then without a percent, which would be of the wrong whole.

export type Memory = { tokens: number; window: number | null; percent: number | null }

export function memoryOf(spec: { view: ContextView | null; context: HudContext | null }): Memory | null {
  const { view, context } = spec
  if (view !== null) {
    // A view kept from before `window` was read sizes by its bar.
    const window = view.window ?? view.total

    return { tokens: view.usedTokens, window, percent: Math.round((view.usedTokens / window) * PERCENT) }
  }

  return context === null ? null : { tokens: context.tokens, window: null, percent: null }
}

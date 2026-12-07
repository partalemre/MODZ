import type { ContextView } from './breakdown'
import { CONTEXT, labelOf, PERCENT } from './format'
import type { HudContext, HudUsage } from '../types'

// The chat's memory as one figure, everywhere it shows (the Usage view, the line above the prompt, its "summarize"
// offer). The engine reports two sizes: the model's whole window (`context.window`, 1M on a long-window model) and
// the window the chat really works in, which /context and the app's own meter measure against (the breakdown's
// `rawMaxTokens`, smaller when a compaction window is set: 700k). The breakdown's is the true one, with its own
// `percentage`; while none has been read the tokens alone are said, never a percent of the wrong whole.

export type Memory = { tokens: number; window: number | null; percent: number | null }

export function memoryOf(spec: { view: ContextView | null; context: HudContext | null }): Memory | null {
  const { view, context } = spec
  if (view !== null) {
    // A view kept by an older copy of this mod has no window of its own: its bar's whole stands in.
    const window = view.window ?? view.total

    // A breakdown is read only while the page is up, so its count goes stale; the engine's own count comes with
    // every measure. The newer count over the breakdown's window keeps the hub's row and the page on one figure.
    if (context !== null && context.tokens !== view.usedTokens) return { tokens: context.tokens, window, percent: Math.round((context.tokens / window) * PERCENT) }

    return { tokens: view.usedTokens, window, percent: view.percent ?? Math.round((view.usedTokens / window) * PERCENT) }
  }

  return context === null ? null : { tokens: context.tokens, window: null, percent: null }
}

/** The reading with its memory meter on the breakdown's figures, or without one while no breakdown is known. */
export function withMemory(usage: HudUsage, view: ContextView | null): HudUsage {
  const limits = usage.gauges.filter(gauge => gauge.id !== CONTEXT)
  const memory = memoryOf({ view, context: usage.context })
  if (view === null || memory === null || memory.percent === null || memory.window === null) return { ...usage, gauges: limits }
  const gauge = { id: CONTEXT, label: labelOf(CONTEXT), percent: memory.percent, resetsAt: null }

  return { ...usage, gauges: [...limits, gauge], context: { tokens: memory.tokens, window: memory.window } }
}

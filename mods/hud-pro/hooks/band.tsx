import { CONTEXT, CONTEXT_WARN } from './format'
import { lineTree } from './line'
import type { Ui } from './line'
import { gaugeViews } from './model'
import type { Forecasts, GaugeView } from './model'
import { words } from './words'
import type { HudUsage } from '../types'

// The HUD's row of the terminal's band: the line and, once the context is full enough for it to pay, a small
// "Compact" button beside it. The desktop draws no band (draw-hook.tsx).

export type BandInput = {
  usage: HudUsage
  columns: number
  nowMs: number
  forecasts: Forecasts
  // False while a turn runs or a compaction is under way: the button hides then.
  canCompact: boolean
  compact: () => void
  // The `band: alerts` option: only a window or the context that needs a look; no cost, no button.
  isAlertsOnly?: boolean
}

const needsLook = (gauge: GaugeView): boolean => gauge.tone !== 'neutral' || gauge.alert !== ''

function shownGauges(input: BandInput): GaugeView[] {
  const gauges = gaugeViews(input.usage, input.nowMs, input.forecasts)
  if (input.isAlertsOnly !== true) return gauges
  return gauges.filter(needsLook)
}

const shownCost = (input: BandInput): number | null => (input.isAlertsOnly === true ? null : input.usage.costUsd)

export const COMPACT_HOTKEY = 's'

export function bandRow(ui: Ui, input: BandInput) {
  const { Box, Button } = ui
  const context = input.usage.gauges.find(gauge => gauge.id === CONTEXT)
  const showsCompact = input.canCompact && input.isAlertsOnly !== true && context !== undefined && context.percent >= CONTEXT_WARN
  const line = lineTree(ui, { gauges: shownGauges(input), costUsd: shownCost(input), columns: input.columns })
  if (line === null && !showsCompact) return null

  return (
    <Box key="hud-pro-row" flexDirection="row" alignItems="center" columnGap={2}>
      {line}
      {showsCompact && (
        <Button key="compact" label={words().compact} hotkey={COMPACT_HOTKEY} onPress={input.compact} plain />
      )}
    </Box>
  )
}

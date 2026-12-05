import { t } from './i18n'
import { CHIP_H, FACT_GAP_CELLS, PX_PER_CELL, valueText, valueW } from './strip-chips'
import type { Tone } from './strip-chips'
import { drawingOf } from './strip-fit'
import type { Slot } from './strip-fit'
import type { Step } from './strip-scene'

// The strip's words under its scene (strip.tsx): the plan's line and the row of facts, as the app's own text and
// plain buttons. Every button's label is the same on every draw; what changes is the Text beside it.

type Ui = Record<string, any>

// The way to the modz panel's id among the row's facts (strip.tsx).
export const PANEL = 'modz'

/** Where the plan is ("Adım 2/6") and the step's own words; every step done, how many there were. */
export function planWords(steps: readonly Step[]): { at: string; subject: string } | null {
  if (steps.length === 0) return null
  const live = steps.findIndex(step => step.status === 'in_progress')
  const index = live === -1 ? steps.findIndex(step => step.status !== 'completed') : live
  const current = steps[index]
  if (current === undefined) return { at: t().stripPlanDone(steps.length), subject: '' }

  return { at: t().stripPlanAt(index + 1, steps.length), subject: current.subject }
}

const INK: Readonly<Record<Tone, string>> = { ok: 'success', warn: 'warning', danger: 'error' }
const cellsOf = (px: number): number => Math.ceil(px / PX_PER_CELL)

// A fact: its name a plain button that never changes, its live value the Text beside it, in a box as wide as the
// value's widest reading. The teammate is a picture under a button of fixed blank cells, as before (kit/press.tsx).
function factOf(ui: Ui, slot: Slot) {
  const { Box, Button, Svg, Text } = ui
  const { id, label, tone } = slot.chip
  const drawing = drawingOf(slot)
  if (drawing !== undefined) {
    return (
      <Box key={`savvy-chip-${id}`} flexShrink={0}>
        <Svg key={`savvy-chip-pic-${id}`} source={drawing.source} alt={drawing.alt} width={drawing.width} height={CHIP_H} />
        <Box position="absolute" top={0} bottom={0} left={0} right={0} flexDirection="row" alignItems="center" justifyContent="center">
          <Button key={`savvy-chip-press-${id}`} label={BLANK.repeat(TEAM_CELLS)} plain onPress={slot.press} />
        </Box>
      </Box>
    )
  }

  return (
    <Box key={`savvy-chip-${id}`} flexDirection="row" alignItems="center" flexShrink={0}>
      <Button key={`savvy-chip-press-${id}`} label={label} plain dimColor onPress={slot.press} />
      <Box minWidth={cellsOf(valueW(slot.chip))} flexShrink={0}>
        <Text tabular {...(tone === undefined ? {} : { color: INK[tone] })}>{valueText(slot.chip)}</Text>
      </Box>
    </Box>
  )
}

// A blank that a button paints as nothing at any weight (kit/press.tsx), and how many the teammate's button carries:
// a fixed count, never its drawn width, so a press replayed on a woken engine finds the same label.
const BLANK = 'ㅤ'
const TEAM_CELLS = 3

// The plan in words under the scene: where it is, then the step's own words, wrapping to the column, never cut.
export function planLine(ui: Ui, steps: readonly Step[], onPress: () => unknown) {
  const plan = planWords(steps)
  if (plan === null) return null
  const { Box, Button, Text } = ui

  return (
    <Box key="savvy-plan" flexDirection="row" alignItems="center">
      <Button key="savvy-chip-press-plan" label={t().stripPlan} plain dimColor onPress={onPress} />
      <Box flexGrow={1} flexShrink={1} minWidth={0}>
        <Text>
          <Text weight="semibold" {...(plan.subject === '' ? { color: INK.ok } : {})}>{plan.at}</Text>
          {plan.subject === '' ? '' : ` · ${plan.subject}`}
        </Text>
      </Box>
    </Box>
  )
}

// The facts at the row's left, the teammate and the way to the panel at its right end; a spring between them.
export function factsRow(ui: Ui, row: readonly Slot[]) {
  const { Box, Button } = ui
  const panel = row.find(slot => slot.chip.id === PANEL)
  const left = row.filter(slot => slot !== panel && slot.art === undefined)
  const right = row.filter(slot => slot.art !== undefined)

  return (
    <Box key="savvy-facts" flexDirection="row" alignItems="center" columnGap={FACT_GAP_CELLS}>
      {left.map(slot => factOf(ui, slot))}
      <Box key="savvy-facts-spring" flexGrow={1} />
      {right.map(slot => factOf(ui, slot))}
      {panel === undefined ? null : <Button key="savvy-panel" label={panel.chip.label} plain onPress={panel.press} />}
    </Box>
  )
}

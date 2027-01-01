// The top of the hub on the desktop: the panel's one sentence (lead.ts) with the plan's bar under it, and, the first
// time the panel is opened, a short card saying what the panel is for.
import type { HubView } from './hub-pane'
import { progressSvg } from './hub-draw'
import { isFirstRun } from './first-run'
import { hubWords } from './words'

// The resolved element table of the surface that draws the pane.
type Ui = Record<string, any>

// On first run nothing can run yet: the welcome (first-run.tsx) says what there is instead.
export function leadArea(ui: Ui, view: HubView) {
  const { Box, Svg, Text } = ui
  if (view.isEditing || isFirstRun(view)) return null
  const { title, line, isAlarm, isLineAlarm, progress } = view.lead
  const bar = progress === null ? null : progressSvg(progress, view.theme)

  return (
    <Box key="lead" flexDirection="column">
      <Text key="lead-title" size="heading" weight="semibold" color={isAlarm ? 'warning' : undefined}>{title}</Text>
      {line === '' ? null : <Text key="lead-line" dimColor={!isLineAlarm} color={isLineAlarm ? 'warning' : undefined}>{line}</Text>}
      {progress === null || bar === null ? null : (
        <Box key="lead-plan" flexDirection="column" paddingTop={1}>
          <Svg key="lead-bar" source={bar.source} alt={bar.alt} width={bar.width} height={bar.height} />
          <Text key="lead-steps">{hubWords().lead.steps(progress.done, progress.total)}</Text>
        </Box>
      )}
    </Box>
  )
}

const UNDO_PANE = 'checkpoints'

// Shown until the person says so once (kept in `$.store`). The line on undoing stands only where that row does.
export function introCard(ui: Ui, view: HubView) {
  const { Box, Button, Text } = ui
  if (!view.isIntroDue || view.isEditing || isFirstRun(view)) return null
  const words = hubWords().intro
  const lines = view.rows.some(row => row.entry.pane === UNDO_PANE) ? [...words.lines, words.undo] : words.lines

  return (
    <Box key="intro" flexDirection="column" rowGap={1} borderStyle="round" borderColor="subtle" paddingX={2} paddingY={1}>
      <Text key="intro-title" bold>{words.title}</Text>
      {lines.map((line, i) => <Text key={`intro-${i}`}>{line}</Text>)}
      <Box flexDirection="row">
        <Button key="intro-done" label={words.done} variant="secondary" onPress={() => view.actions.onIntroSeen()} />
      </Box>
    </Box>
  )
}

// The hub with no mod but itself installed (its own upkeep rows do not count): drawn first, above the rows, a welcome
// says so and hands over the one line that brings the core set; a second press leads to the mods one by one.
import { copyLine } from './guide'
import type { Install } from './guide'
import { MODS_PANE, SIDE_PANES } from './hub'
import type { HubView } from './hub-pane'
import { hubWords } from './words'

// The resolved element table of the surface that draws the pane.
type Ui = Record<string, any>

export const isFirstRun = (view: HubView): boolean => !view.isEditing && view.hidden.length === 0 && view.rows.every(row => row.entry.pane === MODS_PANE || SIDE_PANES.includes(row.entry.pane))

function starterWelcome(ui: Ui, view: HubView, starter: Install) {
  const { Box, Button, Text } = ui
  const words = hubWords().starter
  const isTerminal = view.surface === 'terminal'

  return (
    <Box key="first-run" flexDirection="column" rowGap={1}>
      <Text key="first-run-title" bold>{words.title}</Text>
      <Text key="first-run-line">{words.line}</Text>
      <Text key="first-run-how">{isTerminal ? words.terminal : words.desktop}</Text>
      <Text key="first-run-command" dimColor>{isTerminal ? starter.command : starter.shell}</Text>
      <Box flexDirection="row" flexWrap="wrap" columnGap={1} alignItems="center">
        <Button key="copy-starter" label={words.copy} variant="primary" onPress={(press: unknown) => view.actions.onCopy(copyLine(starter, view.surface), press)} />
        <Button key="add-mods" label={words.oneByOne} plain dimColor onPress={() => view.actions.onOpen(MODS_PANE)} />
      </Box>
    </Box>
  )
}

export function firstRun(ui: Ui, view: HubView) {
  const { Box, Button, Text } = ui
  if (!isFirstRun(view)) return null
  if (view.starter !== null) return starterWelcome(ui, view, view.starter)
  const words = hubWords()

  return (
    <Box key="first-run" flexDirection="column" rowGap={1}>
      <Text>{words.firstRun}</Text>
      <Box flexDirection="row">
        <Button key="add-mods" label={words.addMods} variant="primary" onPress={() => view.actions.onOpen(MODS_PANE)} />
      </Box>
    </Box>
  )
}

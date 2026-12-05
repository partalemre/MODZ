// The hub with no mod but itself installed (its own upkeep rows do not count) (hub-pane.tsx and hub-desk.tsx draw it under the one row): a sentence
// says so, and one press leads to the catalog's install lines.
import { MODS_PANE, SIDE_PANES } from './hub'
import type { HubView } from './hub-pane'
import { hubWords } from './words'

// The resolved element table of the surface that draws the pane.
type Ui = Record<string, any>

export const isFirstRun = (view: HubView): boolean => !view.isEditing && view.hidden.length === 0 && view.rows.every(row => row.entry.pane === MODS_PANE || SIDE_PANES.includes(row.entry.pane))

export function firstRun(ui: Ui, view: HubView) {
  const { Box, Button, Text } = ui
  if (!isFirstRun(view)) return null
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

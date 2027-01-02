// The hub's side panes as plain lines on both surfaces, so a name or a line can be selected and copied: the
// Updates page here, Tool connections (links-pane.tsx) and Unused add-ons (weight-pane.tsx), each under the way back.
import type { Updates } from '../types'
import { HomeButton } from './kit/home'
import { UPDATES_PANE } from './hub'
import { updateCommands } from './updates'
import { linkWords, updateWords } from './upkeep-words'
import { paneWords } from './words'

// The resolved element table of the surface that draws the pane.
type Ui = Record<string, any>

// The way back with the page's name beside it, as every page of the hub heads itself (pages/index.tsx).
export function headed(ui: Ui, tree: unknown, o: { pane: string; onHome: () => void }) {
  const { Box } = ui

  return (
    <Box flexDirection="column" rowGap={1}>
      {HomeButton(ui, o.onHome, paneWords(o.pane).title)}
      {/* One step in, under the words of the way back and where the hub's own rows stand. */}
      <Box flexDirection="column" paddingX={1}>{tree}</Box>
    </Box>
  )
}

// `updates` is null until the first look; `isFailed`, the last press could not change the setting.
export type UpdatesView = {
  updates: Updates | null
  isFailed: boolean
  onHome: () => void
  onCheck: () => void
  onAuto: (isOn: boolean) => void
  onCopy: (text: string, press: unknown) => unknown
}

function updatesBody(ui: Ui, view: UpdatesView, updates: Updates) {
  const { Box, Button, Text } = ui
  const say = updateWords()
  if (!updates.isInstalled) return [<Text key="local">{say.local}</Text>]
  const commands = updateCommands(updates.market, updates.mods)

  return [
    updates.hasNew ? <Text key="state" bold color="warning">{say.fresh}</Text> : <Text key="state" color="success">{say.current}</Text>,
    <Box key="auto" flexDirection="column" rowGap={1}>
      <Text>{updates.isAuto ? say.autoOn : say.autoOff}</Text>
      <Box flexDirection="row">
        {/* One button per state, each with its own key, so a key's label never changes between draws. */}
        {updates.isAuto
          ? <Button key="updates-auto-off" label={say.turnOff} variant="secondary" onPress={() => view.onAuto(false)} />
          : <Button key="updates-auto-on" label={say.turnOn} variant="primary" onPress={() => view.onAuto(true)} />}
      </Box>
      {view.isFailed ? <Text color="error">{say.failed}</Text> : null}
    </Box>,
    updates.hasNew ? (
      <Box key="hand" flexDirection="column">
        <Text dimColor>{say.byHand}</Text>
        <Box flexDirection="row" columnGap={1} alignItems="center">
          <Button key="updates-copy" label={say.copy} variant="secondary" onPress={(press: unknown) => view.onCopy(commands, press)} />
          <Text>{commands}</Text>
        </Box>
      </Box>
    ) : null,
  ].filter(one => one !== null)
}

export function updatesTree(ui: Ui, view: UpdatesView) {
  const { Box, Button, Text } = ui
  const say = updateWords()

  return headed(ui, (
    <Box flexDirection="column" rowGap={1}>
      <Text dimColor>{say.lead}</Text>
      {view.updates === null ? [<Text key="unread">{linkWords().unread}</Text>] : updatesBody(ui, view, view.updates)}
      <Box flexDirection="row">
        <Button key="updates-check" label={say.check} plain dimColor onPress={view.onCheck} />
      </Box>
    </Box>
  ), { pane: UPDATES_PANE, onHome: view.onHome })
}

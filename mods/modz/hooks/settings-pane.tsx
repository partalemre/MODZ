// The Settings page: the mods' choices from settings.ts in three short lists. On or off is a word and one button; a few
// values stand in a row, the one in use ticked.
import { SETTINGS_PANE } from './hub'
import { isPicked, settingWords } from './settings'
import type { Setting, SettingGroup, Value } from './settings'
import { headed } from './upkeep-pane'

// The resolved element table of the surface that draws the pane.
type Ui = Record<string, any>

/** `failed`: the setting whose last press could not be saved. */
export type SettingsView = { groups: SettingGroup[]; failed: string | null; onHome: () => void; onSet: (key: string, value: Value) => void }

// One button per state, each with its own key, so a key's label never changes between draws.
function switchOf(ui: Ui, view: SettingsView, one: Setting) {
  const { Button } = ui
  const say = settingWords()

  return one.isOn
    ? <Button key={`set-off-${one.key}`} label={say.turnOff} variant="secondary" onPress={() => view.onSet(one.key, one.off)} />
    : <Button key={`set-on-${one.key}`} label={say.turnOn} variant="secondary" onPress={() => view.onSet(one.key, one.on)} />
}

function choicesOf(ui: Ui, view: SettingsView, one: Setting) {
  const { Box, Button, Text } = ui

  return (
    <Box key="choices" flexDirection="row" flexWrap="wrap" columnGap={1} alignItems="center">
      {one.other === null ? null : <Box key="other" paddingX={1}><Text bold>{`✓ ${one.other}`}</Text></Box>}
      {one.choices.map(choice =>
        isPicked(one.value, choice.value) || one.isLocked
          ? (
            <Box key={`is-${one.key}-${choice.value}`} paddingX={1}>
              <Text bold={isPicked(one.value, choice.value)} dimColor={!isPicked(one.value, choice.value)}>{`${isPicked(one.value, choice.value) ? '✓ ' : ''}${choice.label}`}</Text>
            </Box>
          )
          : <Button key={`set-${one.key}-${choice.value}`} label={choice.label} plain dimColor onPress={() => view.onSet(one.key, choice.value)} />)}
    </Box>
  )
}

function settingRow(ui: Ui, view: SettingsView, one: Setting) {
  const { Box, Text } = ui
  const say = settingWords()
  const isSwitch = one.choices.length === 0

  return (
    <Box key={one.key} flexDirection="column">
      <Box flexDirection="row" alignItems="center" columnGap={1}>
        {/* The name and what it does read as one; the state and its button stand beside both, never between them. */}
        <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0}>
          <Text bold>{one.title}</Text>
          <Text dimColor>{one.hint}</Text>
        </Box>
        {isSwitch ? <Box flexShrink={0}><Text dimColor={!one.isOn}>{one.isOn ? say.on : say.off}</Text></Box> : null}
        {isSwitch && !one.isLocked ? <Box flexShrink={0}>{switchOf(ui, view, one)}</Box> : null}
      </Box>
      {isSwitch ? null : choicesOf(ui, view, one)}
      {one.isLocked ? <Text dimColor>{say.locked}</Text> : null}
      {view.failed === one.key ? <Text color="error">{say.failed}</Text> : null}
    </Box>
  )
}

export function settingsTree(ui: Ui, view: SettingsView) {
  const { Box, Text } = ui
  const say = settingWords()

  return headed(ui, (
    <Box flexDirection="column" rowGap={1}>
      <Text dimColor>{view.groups.length === 0 ? say.unread : say.lead}</Text>
      {view.groups.map(group => (
        <Box key={`group-${group.key}`} flexDirection="column" rowGap={1} marginTop={1}>
          <Text bold dimColor>{group.title}</Text>
          {group.settings.map(one => settingRow(ui, view, one))}
        </Box>
      ))}
      <Text dimColor>{say.elsewhere}</Text>
    </Box>
  ), { pane: SETTINGS_PANE, onHome: view.onHome })
}

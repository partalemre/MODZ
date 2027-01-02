import type { RenderChildren } from 'claude-code'

import type { SkinSlot } from '../types'
import { TOGGLES } from './command'
import type { ToggleWord } from './command'
import { SLOTS } from './custom'
import type { Look } from './look'
import { sceneNamed } from './scenes'
import type { PaneUi, Parts } from './settings'
import { lang } from './lang'
import { cityHere } from './place-pref'
import { pageWords } from './settings-words'
import { say } from './words'

// What "Customise" opens: short groups, each option one line with its plain name as a button whose label never
// changes, its state at the right in a Text, and a quiet line under it only where the name does not say enough.

// Shortcuts are the terminal's: the desktop draws no key boxes.
export const hotkeyOf = (look: Look, key: string | undefined): { hotkey?: string } => (look.surface === 'terminal' && key !== undefined ? { hotkey: key } : {})

export function heading(ui: PaneUi, head: { title: string; hint?: string }) {
  const { Box, Text } = ui

  return (
    <Box key={`heading-${head.title}`} flexDirection="row" flexWrap="wrap" columnGap={2}>
      <Text dimColor bold>{head.title}</Text>
      {head.hint === undefined ? null : <Text dimColor>{head.hint}</Text>}
    </Box>
  )
}

// `button`: the press's own key, `toggle-<key>` unless named (the icons and the scene keep theirs).
type Option = { key: string; button?: string; name: string; state: string; isOn: boolean; hint?: string; hotkey?: string; onPress: () => void }

function option({ look, ui }: Parts, o: Option) {
  const { Box, Button, Text } = ui

  return (
    <Box key={`option-${o.key}`} flexDirection="column">
      <Box key={`row-${o.key}`} flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={2}>
        <Button key={o.button ?? `toggle-${o.key}`} label={o.name} plain {...hotkeyOf(look, o.hotkey)} onPress={o.onPress} />
        <Text dimColor={!o.isOn}>{o.state}</Text>
      </Box>
      {o.hint === undefined ? null : <Text dimColor>{o.hint}</Text>}
    </Box>
  )
}

function group(parts: Parts, title: string, body: RenderChildren[]) {
  const { Box } = parts.ui

  return (
    <Box key={`group-${title}`} flexDirection="column" rowGap={1}>
      {heading(parts.ui, { title })}
      {body}
    </Box>
  )
}

const onOff = (isOn: boolean): string => (isOn ? pageWords().on : pageWords().off)

// The switches this page draws; the sky and the world are the background's one choice of three.
type Switch = Exclude<ToggleWord, 'sky' | 'world'>

function toggle(parts: Parts, word: Switch, o: { hotkey: string; hasHint?: boolean }) {
  const words = pageWords()
  const isOn = parts.look.prefs[TOGGLES[word]]
  const hints: Partial<Record<Switch, string>> = words.hints
  const hint = o.hasHint === true ? hints[word] : undefined

  return option(parts, { key: word, name: words.names[word], state: onOff(isOn), isOn, hint, hotkey: o.hotkey, onPress: () => parts.actions.toggle(word) })
}

function chat(parts: Parts) {
  const { look, ui, actions } = parts
  const words = pageWords()
  const scene = look.prefs.scene

  return group(parts, words.chat, [
    toggle(parts, 'links', { hotkey: 'l', hasHint: true }),
    toggle(parts, 'tables', { hotkey: 't', hasHint: true }),
    toggle(parts, 'clip', { hotkey: 'c', hasHint: true }),
    toggle(parts, 'band', { hotkey: 'b', hasHint: true }),
    option(parts, { key: 'scene', button: 'scene', name: words.names.scene, state: sceneNamed(scene)?.label ?? words.off, isOn: scene !== 'off', hint: words.hints.scene, hotkey: 'w', onPress: actions.scene }),
    // Pressing on walks every scene before "off": a scene on gets its own way out.
    scene === 'off' ? null : <ui.Button key="scene-off" label={words.sceneOff} plain dimColor onPress={actions.sceneOff} />,
    // The desktop draws the turn's done mark from these too (rows.tsx), so the icons are not the terminal's alone.
    option(parts, { key: 'icons', button: 'icons', name: words.names.icons, state: words.iconStyles[look.prefs.icons], isOn: true, hint: words.hints.icons, hotkey: 'i', onPress: actions.icons }),
  ])
}

// Where the shore stands: the time zone's city until a name is typed. The field is drawn only while it is asked for (see
// SettingsModel.isTyping), and the way back to automatic only while there is a way to go.
function place({ look, ui, model, actions }: Parts) {
  const { Box, Button, Input, Text } = ui
  const words = pageWords()
  const here = cityHere(lang())
  const state = model.place?.name ?? (here === undefined ? words.placeAuto : `${words.placeAuto} · ${here}`)

  return (
    <Box key="option-place" flexDirection="column" alignItems="flex-start" rowGap={model.isPlacing ? 1 : 0}>
      <Box key="row-place" flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={2}>
        <Button key="place" label={words.names.place} plain {...hotkeyOf(look, 'y')} onPress={() => actions.placing(!model.isPlacing)} />
        <Text dimColor={model.place === null}>{state}</Text>
        {model.place === null ? null : <Button key="place-auto" label={words.placeBack} plain dimColor onPress={() => actions.place(null)} />}
      </Box>
      <Text dimColor>{model.isPlacing ? words.hints.placing : words.hints.place}</Text>
      {model.isPlacing ? <Input key="city" label={words.city} placeholder={words.cityExample} value="" submitLabel={words.placeGo} onSubmit={(value: string) => actions.place(value.trim())} /> : null}
    </Box>
  )
}

function weather(parts: Parts) {
  const words = pageWords()
  const answer = parts.model.weather
  // Never answered keeps the weather off and reads as off; the first press turns it on (weather-pref.ts).
  const state = onOff(answer === 'on')

  return group(parts, words.weather, [
    place(parts),
    option(parts, { key: 'weather', name: words.names.weather, state, isOn: answer === 'on', hint: words.hints.weather, hotkey: 'h', onPress: () => parts.actions.weather(answer !== 'on') }),
  ])
}

// A colour's square. On the desktop a hairline in the app's quiet ink rings it, so a colour as dark as the panel
// (a table header, a striped row) still shows its place; the terminal draws the square alone.
function square({ look, ui }: Parts, hex: string) {
  const { Box, Text } = ui
  const fill = <Text backgroundColor={hex}>{'  '}</Text>

  return look.surface === 'terminal' ? fill : <Box borderStyle="single" borderColor="subtle">{fill}</Box>
}

// The paintable things as named swatches, the one being painted at full strength.
function swatches(parts: Parts) {
  const { look, ui, model, actions } = parts
  const { Box, Button } = ui

  return (
    <Box key="swatches" flexDirection="row" flexWrap="wrap" columnGap={2} rowGap={look.surface === 'terminal' ? 0 : 1}>
      {SLOTS.map(slot => (
        <Box key={`swatch-${slot}`} flexDirection="row" columnGap={1} alignItems="center" width={SWATCH_COLUMNS}>
          {square(parts, look.skin.palette[slot])}
          <Button key={`paint-${slot}`} label={say().slots[slot]} plain dimColor={slot !== model.editing} onPress={() => actions.edit(slot)} />
        </Box>
      ))}
    </Box>
  )
}

// The swatches, then the colour being painted, its code and the field to type a new one.
function colors(parts: Parts) {
  const { look, ui, model, actions } = parts
  const { Box, Button, Input, Text } = ui
  const { palette } = look.skin
  const words = pageWords()
  const name = (slot: SkinSlot) => say().slots[slot]
  const isChanged = model.changed.includes(model.editing)

  return group(parts, words.colors, [
    <Text key="colors-hint" dimColor>{words.colorsHint}</Text>,
    swatches(parts),
    <Box key="paint-row" flexDirection="column" alignItems="flex-start" rowGap={1}>
      <Box key="color-now" flexDirection="row" columnGap={1} alignItems="center">
        {square(parts, palette[model.editing])}
        <Text>{words.colorNow(name(model.editing), palette[model.editing])}</Text>
        {isChanged ? <Text dimColor>{`· ${words.colorChanged}`}</Text> : null}
      </Box>
      {look.surface === 'terminal' || model.isTyping ? <Input key="hex" label={words.colorCode} placeholder={words.colorExample} value="" submitLabel={words.paint} onSubmit={(value: string) => actions.paint(value.trim())} /> : null}
      {isChanged ? <Button key="reset-color" label={words.reset} plain dimColor onPress={actions.reset} /> : null}
    </Box>,
    <Box key="ask" flexDirection="row" flexWrap="wrap" columnGap={2} alignItems="center">
      <Text dimColor>
        {words.askClaude}
        <Text>{words.askExample}</Text>
      </Text>
      <Button key="gallery" label={words.openGallery} plain dimColor {...hotkeyOf(look, 'g')} onPress={actions.gallery} />
    </Box>,
  ])
}

// Two swatches a row at 50 columns: the longest name ("Tablo başlığı") and its square fit in this.
const SWATCH_COLUMNS = 18

// The options only the terminal draws; the desktop says where they are instead.
function terminal(parts: Parts) {
  const words = pageWords()
  const { look, ui } = parts
  if (look.surface !== 'terminal') return <ui.Text key="terminal-elsewhere" dimColor>{words.terminalElsewhere}</ui.Text>

  return group(parts, words.terminal, [
    toggle(parts, 'rail', { hotkey: 'r' }),
    toggle(parts, 'shimmer', { hotkey: 's' }),
  ])
}

export function customise(parts: Parts) {
  const { Box } = parts.ui
  const words = pageWords()

  return (
    <Box key="customise-body" flexDirection="column" rowGap={2}>
      {chat(parts)}
      {group(parts, words.app, [toggle(parts, 'app', { hotkey: 'a', hasHint: true })])}
      {weather(parts)}
      {colors(parts)}
      {terminal(parts)}
    </Box>
  )
}

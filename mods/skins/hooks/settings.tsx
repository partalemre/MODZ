import type { ElementTable, RenderElement } from 'claude-code'

import type { SkinSlot } from '../types'
import type { ToggleWord } from './command'
import { SLOTS } from './custom'
import type { Table } from './markdown'
import type { Look } from './look'
import { HomeButton } from './home'
import { footerRow, promptRow } from './rows'
import { tableRows } from './row-table'
import { groupRow, toolRow } from './row-tool'
import { sceneNamed } from './scenes'
import type { WeatherAnswer } from './weather-pref'
import { say } from './words'

export type PaneUi = Pick<ElementTable<'terminal' | 'desktop'>, 'Box' | 'Text' | 'Markdown' | 'Button' | 'Input' | 'Select'>

export type SettingsModel = {
  names: readonly string[]
  editing: SkinSlot
  width: number
  // Each skin's own accent, success and failure colours, for the dots on its button.
  swatches: Readonly<Record<string, readonly string[]>>
  // The real-weather answer (weather-pref.ts): asked at the pane's top while 'unasked'.
  weather: WeatherAnswer
}

export type SettingsActions = {
  pick: (name: string) => void
  toggle: (word: ToggleWord) => void
  icons: () => void
  scene: () => void
  sceneOff: () => void
  edit: (slot: SkinSlot) => void
  paint: (hex: string) => void
  gallery: () => void
  weather: (isOn: boolean) => void
}

// A slot's plain name alone: the person picks and paints here, so the key /skin and the design tool take stays out.
const slotLabel = (slot: SkinSlot): string => say().slots[slot]

const SWATCH_SLOTS: readonly SkinSlot[] = ['user', 'ok', 'err']

// The dots a skin's button carries: its accent, then its success and failure colours.
export function swatchesOf(skins: readonly { name: string; palette: Readonly<Record<SkinSlot, string>> }[]): Record<string, string[]> {
  return Object.fromEntries(skins.map(skin => [skin.name, SWATCH_SLOTS.map(slot => skin.palette[slot])]))
}

// Built when drawn, so the table speaks the language set at session.start.
const sample = (): Table => ({
  kind: 'table',
  header: say().sampleHeader,
  align: ['left', 'right', 'left'],
  rows: [
    ['/chat', '60', say().minute],
    ['/upload', '10', say().minute],
    ['/search', '120', say().minute],
  ],
})

const done = { isRunning: false, isErrored: false, isInterrupted: false }

// A turn as the skin would draw it, built from the same rows the transcript uses.
function preview(look: Look, width: number) {
  const { Box } = look.ui
  const word = look.skin.done[0] ?? 'Done'

  return (
    <Box flexDirection="column" borderStyle="round" borderColor={look.skin.palette.muted} paddingX={1}>
      {promptRow(look, say().samplePrompt)}
      {toolRow(look, { call: { tool: 'Bash', input: { command: 'pnpm test' }, ...done }, kind: 'run', target: 'pnpm test', meta: { ms: 2140 } })}
      {toolRow(look, {
        call: { tool: 'Edit', input: { file_path: '/work/src/server.ts' }, ...done },
        kind: 'write',
        target: 'src/server.ts',
        meta: { ms: 380, added: 18, removed: 3 },
      })}
      {look.svg === undefined
        ? groupRow(look, [
            { tool: 'Read', input: {}, ...done },
            { tool: 'Read', input: {}, ...done },
            { tool: 'Grep', input: {}, ...done },
          ])
        : null}
      {tableRows(look, sample(), { maxWidth: Math.max(20, width - 4) })}
      {footerRow(look, { word, durationMs: 41_000, stats: { tools: 6, added: 18, removed: 3 } })}
    </Box>
  )
}

const OFF = 'off'
const HOTKEYS = 9

// Each part of the pane opens with a label in sentence case (and a quiet hint beside it), so a narrow side
// panel wraps the buttons under it instead of beside a label. The labels are the pane's own ink, not the skin's:
// only the previews and swatches show a skin's palette.
function section(look: Look, head: { title: string; hint?: string }, body: RenderElement) {
  const { Box, Text } = look.ui

  return (
    <Box key={`section-${head.title}`} flexDirection="column">
      <Box flexDirection="row" columnGap={2}>
        <Text dimColor bold>{head.title}</Text>
        {head.hint === undefined ? null : <Text dimColor>{head.hint}</Text>}
      </Box>
      {body}
    </Box>
  )
}

// `home` is given only while the MODZ hub runs: the pane then opens with the way back to it.
type Parts = { look: Look; ui: PaneUi; model: SettingsModel; actions: SettingsActions; home?: () => void }

// The skin in use is the one at full strength with a check; the rest are quiet until pointed at. Every row is
// the same plain button, so the hotkey chips line up and no grey pill sits in the list (owner, 2026-11-17). Its colour
// dots sit beside the button, not in it: the desktop engine takes a Button's label as its one string and
// refuses a Text inside, which left the whole pane undrawn there.
function skinButton(parts: Parts, name: string, i: number) {
  const { Box, Button, Text } = parts.ui
  const isOn = name === parts.look.prefs.skin
  const dots = (parts.model.swatches[name] ?? []).map((hex, k) => <Text key={`dot-${k}`} color={hex}>●</Text>)
  const look = { plain: true as const, dimColor: !isOn }
  const hotkey = i < HOTKEYS ? { hotkey: String(i + 1) } : {}

  return (
    <Box key={`skin-swatch-${name}`} flexDirection="row" columnGap={1} alignItems="center">
      <Box flexDirection="row">{dots}</Box>
      <Button key={`skin-${name}`} label={`${name}${isOn ? ' ✓' : ''}`} {...look} {...hotkey} onPress={() => parts.actions.pick(name)} />
    </Box>
  )
}

function skinButtons(parts: Parts) {
  const { Box, Button, Text } = parts.ui
  const isOff = parts.look.prefs.skin === OFF

  return (
    <Box flexDirection="column" alignItems="flex-start">
      {parts.model.names.map((name, i) => skinButton(parts, name, i))}
      {/* Hollow dots hold the swatches' place, so its hotkey chip stands under the others'. */}
      <Box key="skin-swatch-off" flexDirection="row" columnGap={1} alignItems="center">
        <Text dimColor>○○○</Text>
        <Button key="skin-off" label={isOff ? `${say().off} ✓` : say().off} hotkey="0" plain dimColor={!isOff} onPress={() => parts.actions.pick(OFF)} />
      </Box>
    </Box>
  )
}

// One option: its button, then a quiet line saying what it changes, so no option is a bare name.
function option(ui: PaneUi, o: { key: string; hint: string }, button: RenderElement) {
  const { Box, Text } = ui

  return (
    <Box key={`option-${o.key}`} flexDirection="column" alignItems="flex-start">
      {button}
      <Text dimColor>{o.hint}</Text>
    </Box>
  )
}

// A toggle says on or off by its dot and its strength; the label is one string, as the desktop requires.
function optionButtons({ look, ui, model, actions }: Parts) {
  const { Box, Button } = ui
  const { prefs } = look
  // What each toggle reads as in the pane; /skin keeps the English words.
  const { toggles, toggleHints } = say()
  const toggle = (word: ToggleWord, hotkey: string, on: boolean) =>
    option(ui, { key: word, hint: toggleHints[word] }, <Button key={`toggle-${word}`} label={`${on ? '●' : '○'} ${toggles[word]}`} hotkey={hotkey} plain dimColor={!on} onPress={() => actions.toggle(word)} />)

  return (
    <Box flexDirection="column" alignItems="flex-start" rowGap={1}>
      {toggle('rail', 'r', prefs.rail)}
      {toggle('tables', 't', prefs.tables)}
      {toggle('links', 'l', prefs.links)}
      {toggle('shimmer', 's', prefs.shimmer)}
      {toggle('band', 'b', prefs.band)}
      {toggle('clip', 'c', prefs.clipOutput)}
      {toggle('app', 'a', prefs.app)}
      {toggle('sky', 'k', prefs.sky)}
      {toggle('world', 'd', prefs.world)}
      {model.weather === 'unasked' ? null : option(ui, { key: 'weather', hint: say().weatherHint }, <Button key="toggle-weather" label={`${model.weather === 'on' ? '●' : '○'} ${say().weatherToggle}`} hotkey="h" plain dimColor={model.weather !== 'on'} onPress={() => actions.weather(model.weather !== 'on')} />)}
      {option(ui, { key: 'icons', hint: say().iconsHint }, <Button key="icons" label={say().icons(prefs.icons)} hotkey="i" plain onPress={() => actions.icons()} />)}
      {option(ui, { key: 'scene', hint: say().sceneHint }, <Button key="scene" label={say().scene(sceneNamed(prefs.scene)?.label ?? say().off)} hotkey="w" plain dimColor={prefs.scene === 'off'} onPress={() => actions.scene()} />)}
      {/* Cycling to "off" walks every scene first: a scene on gets its own way out. */}
      {prefs.scene === 'off' ? null : <Button key="scene-off" label={say().sceneOff} plain onPress={() => actions.sceneOff()} />}
    </Box>
  )
}

// Asked once, at the pane's top, until answered: what it does, what leaves the machine, and one press for each answer.
function weatherQuestion({ look, ui, actions }: Parts) {
  const { Box, Button, Text } = ui

  return section(
    look,
    { title: say().weatherTitle },
    <Box flexDirection="column" alignItems="flex-start">
      <Text key="weather-ask">{say().weatherAsk}</Text>
      <Text key="weather-sends" dimColor>{say().weatherSends}</Text>
      <Box key="weather-answers" flexDirection="row" flexWrap="wrap" columnGap={2} marginTop={1}>
        {/* Two real alternatives: both grey pills (DESIGN §0.6), neither pushed as the way to go. */}
        <Button key="weather-yes" label={say().weatherYes} hotkey="y" variant="secondary" onPress={() => actions.weather(true)} />
        <Button key="weather-no" label={say().weatherNo} hotkey="n" variant="secondary" onPress={() => actions.weather(false)} />
      </Box>
    </Box>,
  )
}

// The swatches wrap as whole "■ name" pairs; the slot picker and the hex field wrap under
// each other when the panel is too narrow for both.
function colorControls({ look, ui, model, actions }: Parts) {
  const { Box, Text, Input, Select } = ui
  const { palette } = look.skin

  return (
    <Box flexDirection="column">
      <Box flexDirection="row" flexWrap="wrap" columnGap={2}>
        {SLOTS.map(slot => (
          <Text key={`swatch-${slot}`}>
            <Text backgroundColor={palette[slot]}>{'  '}</Text>
            <Text dimColor={slot !== model.editing} bold={slot === model.editing}>
              {` ${slotLabel(slot)}`}
            </Text>
          </Text>
        ))}
      </Box>
      <Box flexDirection="row" flexWrap="wrap" columnGap={2} rowGap={1} marginTop={1}>
        <Select
          key="slot"
          label={say().color}
          value={model.editing}
          options={SLOTS.map(slot => ({ value: slot, label: slotLabel(slot) }))}
          onSelect={(value: string) => actions.edit(value as SkinSlot)}
        />
        <Input
          key="hex"
          label={palette[model.editing]}
          placeholder={say().colorExample}
          value=""
          submitLabel={say().paint}
          onSubmit={(value: string) => actions.paint(value.trim())}
        />
      </Box>
    </Box>
  )
}

export function settingsPane(parts: Parts) {
  const { look, ui, model, actions, home } = parts
  const { Box, Button, Text } = ui
  const count = model.names.length

  return (
    <Box flexDirection="column" rowGap={1}>
      {home === undefined ? null : HomeButton(ui, home, say().settingsTitle)}
      {model.weather === 'unasked' ? weatherQuestion(parts) : null}
      {section(look, { title: say().theme, hint: say().skins(count) }, skinButtons(parts))}
      {preview(look, model.width)}
      {section(look, { title: say().options }, optionButtons(parts))}
      {section(look, { title: say().colors, hint: say().colorsHint }, colorControls(parts))}
      <Box flexDirection="row" flexWrap="wrap" columnGap={2} alignItems="center">
        <Text dimColor>
          {say().askClaude}
          <Text>{say().askExample}</Text>
        </Text>
        <Button key="gallery" label={say().openGallery} hotkey="g" plain onPress={() => actions.gallery()} />
      </Box>
    </Box>
  )
}

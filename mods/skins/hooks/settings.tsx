import type { ElementTable, RenderElement } from 'claude-code'

import type { SkinSlot } from '../types'
import type { ToggleWord } from './command'
import { HomeButton } from './home'
import type { Look } from './look'
import { BACKDROP_PICTURE, backdropPicture, LOOK_PICTURE, lookPicture, offPicture } from './look-pictures'
import type { Backdrop } from './look-pictures'
import { customise, heading, hotkeyOf } from './settings-custom'
import { pageWords } from './settings-words'
import type { Palette } from './skin'
import type { WeatherAnswer } from './weather-pref'
import { say } from './words'

export type PaneUi = Pick<ElementTable<'terminal' | 'desktop'>, 'Box' | 'Text' | 'Markdown' | 'Button' | 'Input' | 'Select'>

// One ready look: its name, its colours on the panel's background, and the page it paints the app with.
export type LookCard = { name: string; palette: Palette; ground: string }

export type SettingsModel = {
  looks: readonly LookCard[]
  editing: SkinSlot
  width: number
  // The real-weather answer (weather-pref.ts).
  weather: WeatherAnswer
  // Whether "Customise" is open; the terminal draws every group open, its shortcuts live.
  isOpen: boolean
  isLight: boolean
  // The colours the look in use changed from its base: those can go back to default.
  changed: readonly SkinSlot[]
}

export type SettingsActions = {
  pick: (name: string) => void
  toggle: (word: ToggleWord) => void
  icons: () => void
  scene: () => void
  sceneOff: () => void
  edit: (slot: SkinSlot) => void
  paint: (hex: string) => void
  reset: () => void
  gallery: () => void
  weather: (isOn: boolean) => void
  backdrop: (kind: Backdrop) => void
  fold: (isOpen: boolean) => void
}

// `home` is given only while the MODZ hub runs: the pane then opens with the way back to it.
export type Parts = { look: Look; ui: PaneUi; model: SettingsModel; actions: SettingsActions; home?: () => void }

const OFF = 'off'
const HOTKEYS = 9
// The columns a picture takes (its pixels over about 7.2 px a column), to count the tiles a row holds. The tile
// itself is as wide as its picture: a width in columns would be read at another cell size on another surface.
const LOOK_COLUMNS = 22
const BACKDROP_COLUMNS = 14
const GAP = 2
const BACKDROPS: readonly Backdrop[] = ['none', 'sky', 'world']
// `k` and `d` were the sky's and the world's switches; `p` (plain) takes both away.
const BACKDROP_KEYS: Readonly<Record<Backdrop, string>> = { none: 'p', sky: 'k', world: 'd' }

// How many tiles stand in one row of a panel `width` columns wide.
export const perRow = (width: number, columns: number): number => Math.max(1, Math.floor((width + GAP) / (columns + GAP)))

const chunk = <T,>(items: readonly T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size))

type Pic = { source: string; alt: string; width: number; height: number }
type Choice = { key: string; label: string; isOn: boolean; hotkey?: string; picture: Pic; dots?: RenderElement; onPress: () => void }

// A pictured choice: the picture, then its name as a real button whose label never changes; the tick beside it.
function choice({ look, ui }: Parts, c: Choice) {
  const { Box, Button, Text } = ui
  const Svg = look.svg

  return (
    <Box key={`tile-${c.key}`} flexDirection="column">
      {Svg === undefined ? null : <Svg source={c.picture.source} alt={c.picture.alt} width={c.picture.width} height={c.picture.height} />}
      <Box flexDirection="row" columnGap={1} alignItems="center">
        {Svg === undefined ? c.dots : null}
        <Button key={c.key} label={c.label} plain dimColor={!c.isOn} {...hotkeyOf(look, c.hotkey)} onPress={c.onPress} />
        {c.isOn ? <Text>{pageWords().inUse}</Text> : null}
      </Box>
    </Box>
  )
}

// Tiles in rows of as many as the panel holds; the terminal, with no pictures, lists them one a line.
function grid(parts: Parts, tiles: { columns: number; items: RenderElement[] }) {
  const { Box } = parts.ui
  const size = parts.look.svg === undefined ? 1 : perRow(parts.model.width, tiles.columns)

  return (
    <Box flexDirection="column" rowGap={parts.look.svg === undefined ? 0 : 1}>
      {chunk(tiles.items, size).map((row, i) => (
        <Box key={`row-${tiles.columns}-${i}`} flexDirection="row" flexWrap="wrap" columnGap={GAP}>{row}</Box>
      ))}
    </Box>
  )
}

const dotsOf = (ui: PaneUi, palette: Palette | undefined) =>
  palette === undefined
    ? <ui.Text dimColor>○○○</ui.Text>
    : <ui.Box flexDirection="row">{[palette.user, palette.ok, palette.err].map((hex, k) => <ui.Text key={`dot-${k}`} color={hex}>●</ui.Text>)}</ui.Box>

function presets(parts: Parts) {
  const { look, model, actions } = parts
  const { isLight } = model
  const words = pageWords()
  const isUsed = (name: string) => look.prefs.skin === name
  const tiles = model.looks.map((card, i) => choice(parts, {
    key: `skin-${card.name}`,
    label: card.name,
    isOn: isUsed(card.name),
    hotkey: i < HOTKEYS ? String(i + 1) : undefined,
    picture: { source: lookPicture({ palette: card.palette, ground: card.ground, isLinked: look.prefs.links, isOn: isUsed(card.name), isLight }), alt: words.lookAlt(card.name), ...LOOK_PICTURE },
    dots: dotsOf(parts.ui, card.palette),
    onPress: () => actions.pick(card.name),
  }))
  const off = choice(parts, {
    key: 'skin-off',
    label: say().off,
    isOn: isUsed(OFF),
    hotkey: '0',
    picture: { source: offPicture({ isOn: isUsed(OFF), isLight }), alt: words.lookAlt(say().off), ...LOOK_PICTURE },
    dots: dotsOf(parts.ui, undefined),
    onPress: () => actions.pick(OFF),
  })

  return grid(parts, { columns: LOOK_COLUMNS, items: [...tiles, off] })
}

// The one background in use: the world wins over the sky, as the app paints it (app-look.ts).
export function backdropOf(prefs: { sky: boolean; world: boolean }): Backdrop {
  if (prefs.world) return 'world'

  return prefs.sky ? 'sky' : 'none'
}

function backdrops(parts: Parts) {
  const { look, model, actions } = parts
  const words = pageWords()
  const now = backdropOf(look.prefs)
  const accent = model.looks.find(card => card.name === look.prefs.skin)?.palette.user ?? look.skin.palette.user
  const tiles = BACKDROPS.map(kind => choice(parts, {
    key: `backdrop-${kind}`,
    label: words.backdrops[kind],
    isOn: now === kind,
    hotkey: BACKDROP_KEYS[kind],
    picture: { source: backdropPicture(kind, { isOn: now === kind, isLight: model.isLight, accent }), alt: words.backdropAlt[kind], ...BACKDROP_PICTURE },
    onPress: () => actions.backdrop(kind),
  }))

  return grid(parts, { columns: BACKDROP_COLUMNS, items: tiles })
}

// "Customise": a fixed label, its open or shut state in the Text beside it (DESIGN.md §0.5b).
function foldRow({ ui, model, actions }: Parts) {
  const { Box, Button, Text } = ui
  const words = pageWords()

  return (
    <Box key="customise-row" flexDirection="row" flexWrap="wrap" columnGap={1} alignItems="center">
      <Button key="customise" label={words.customise} plain onPress={() => actions.fold(!model.isOpen)} />
      <Text dimColor>{model.isOpen ? words.customiseOpen : words.customiseShut}</Text>
    </Box>
  )
}

export function settingsPane(parts: Parts) {
  const { ui, home, look, model } = parts
  const { Box } = ui
  const words = pageWords()
  const isTerminal = look.surface === 'terminal'

  return (
    <Box flexDirection="column" rowGap={1}>
      {home === undefined ? null : HomeButton(ui, home, say().settingsTitle)}
      <Box key="presets" flexDirection="column" rowGap={1}>
        {heading(ui, { title: words.presets, hint: words.presetsHint })}
        {presets(parts)}
      </Box>
      <Box key="backdrop" flexDirection="column" rowGap={1}>
        {heading(ui, { title: words.backdrop, hint: words.backdropHint })}
        {backdrops(parts)}
      </Box>
      {isTerminal ? null : foldRow(parts)}
      {isTerminal || model.isOpen ? customise(parts) : null}
    </Box>
  )
}

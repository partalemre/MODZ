import type { ElementTable, RenderElement } from 'claude-code'

import type { SkinSlot } from '../types'
import type { ToggleWord } from './command'
import { HomeButton } from './home'
import type { Look } from './look'
import { BACKDROP_PICTURE, backdropPicture, LOOK_PICTURE, lookPicture, offPicture } from './look-pictures'
import type { BackdropChoice } from './look-pictures'
import { customise, heading, hotkeyOf } from './settings-custom'
import { pageWords } from './settings-words'
import type { Palette } from './skin'
import type { WeatherAnswer } from './weather-pref'
import type { PlaceAnswer } from './place-pref'
import { say } from './words'

export type PaneUi = Pick<ElementTable<'terminal' | 'desktop'>, 'Box' | 'Text' | 'Markdown' | 'Button' | 'Input' | 'Select'>

// One ready look: its name, its colours on the panel's background, and the page it paints the app with.
export type LookCard = { name: string; palette: Palette; ground: string }

export type SettingsModel = {
  looks: readonly LookCard[]
  editing: SkinSlot
  // Whether a colour was pressed and its code is awaited. The desktop draws the code's field only then: the app
  // brings a drawn field into view at every redraw, which threw the open page to its foot and held it there.
  isTyping: boolean
  width: number
  // The real-weather answer (weather-pref.ts).
  weather: WeatherAnswer
  // The place they chose (place-pref.ts), and whether its field is open.
  place: PlaceAnswer
  isPlacing: boolean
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
  // A city's name, or null for automatic; `placing` opens and shuts the field it is typed in.
  place: (city: string | null) => Promise<void> | undefined
  placing: (isOpen: boolean) => void
  backdrop: (kind: BackdropChoice) => void
  fold: (isOpen: boolean) => void
}

// `home` is given only while the MODZ hub runs: the pane then opens with the way back to it.
export type Parts = { look: Look; ui: PaneUi; model: SettingsModel; actions: SettingsActions; home?: () => void }

const OFF = 'off'
const HOTKEYS = 9
// A desktop panel reports about 9 px a column (a 365 px one reads 40), wider than the reply column's cell: counted at
// that one's size, one look stood in each row and half the panel was empty. A tile is as wide as its picture: a width
// in columns would be read at another cell size on another surface; its columns only count the tiles a row holds.
const PX_PER_COLUMN = 9
const LOOK_COLUMNS = Math.ceil(LOOK_PICTURE.width / PX_PER_COLUMN)
const BACKDROP_COLUMNS = Math.ceil(BACKDROP_PICTURE.width / PX_PER_COLUMN)
const GAP = 2
const BACKDROPS: readonly BackdropChoice[] = ['none', 'sky', 'world']
// `k` and `d` were the sky's and the world's switches; `p` (plain) takes both away.
const BACKDROP_KEYS: Readonly<Record<BackdropChoice, string>> = { none: 'p', sky: 'k', world: 'd' }

// How many tiles stand in one row of a panel `width` columns wide.
export const perRow = (width: number, columns: number): number => Math.max(1, Math.floor((width + GAP) / (columns + GAP)))

const chunk = <T,>(items: readonly T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size))

type Pic = { source: string; alt: string; width: number; height: number }
type Choice = { key: string; label: string; isOn: boolean; hotkey?: string; picture: Pic; dots?: RenderElement; onPress: () => void }

// A pictured choice on the desktop: a picture cannot take a press there (only a Button with a real label can, and
// never taller than about 28 px), so the picture stands over its name drawn as a real control, stretched to the
// picture's width and joined to it: one card whose bottom bar is pressed. The one in use: its picture's ring and
// tick, its name at full strength. The terminal has no pictures: the dots and the name, the tick beside it.
function choice({ look, ui }: Parts, c: Choice) {
  const { Box, Button, Text } = ui
  const Svg = look.svg
  const button = <Button key={c.key} label={c.label} {...(Svg === undefined ? { plain: true } : { variant: 'secondary' })} dimColor={!c.isOn} {...hotkeyOf(look, c.hotkey)} onPress={c.onPress} />

  if (Svg !== undefined) {
    return (
      <Box key={`tile-${c.key}`} flexDirection="column" alignItems="stretch">
        <Svg source={c.picture.source} alt={c.picture.alt} width={c.picture.width} height={c.picture.height} />
        {button}
      </Box>
    )
  }

  return (
    <Box key={`tile-${c.key}`} flexDirection="row" columnGap={1} alignItems="center">
      {c.dots}
      {button}
      {c.isOn ? <Text>{pageWords().inUse}</Text> : null}
    </Box>
  )
}

// Tiles in rows of as many as the panel holds; the terminal, with no pictures, lists them one a line. `isWhole`: all
// in one row or one a row, never a row with one left over (three backgrounds as two and one read as unequal).
function grid(parts: Parts, tiles: { columns: number; items: RenderElement[]; isWhole?: boolean }) {
  const { Box } = parts.ui
  const fits = parts.look.svg === undefined ? 1 : perRow(parts.model.width, tiles.columns)
  const size = tiles.isWhole === true && fits < tiles.items.length ? 1 : fits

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
    picture: { source: lookPicture({ palette: card.palette, ground: card.ground, isLinked: look.prefs.links, isPainted: look.prefs.app, isOn: isUsed(card.name), isLight }), alt: words.lookAlt(card.name), ...LOOK_PICTURE },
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
export function chosenBackdrop(prefs: { sky: boolean; world: boolean }): BackdropChoice {
  if (prefs.world) return 'world'

  return prefs.sky ? 'sky' : 'none'
}

function backdrops(parts: Parts) {
  const { look, model, actions } = parts
  const words = pageWords()
  const now = chosenBackdrop(look.prefs)
  const accent = model.looks.find(card => card.name === look.prefs.skin)?.palette.user ?? look.skin.palette.user
  const tiles = BACKDROPS.map(kind => choice(parts, {
    key: `backdrop-${kind}`,
    label: words.backdrops[kind],
    isOn: now === kind,
    hotkey: BACKDROP_KEYS[kind],
    picture: { source: backdropPicture(kind, { isOn: now === kind, isLight: model.isLight, accent }), alt: words.backdropAlt[kind], ...BACKDROP_PICTURE },
    onPress: () => actions.backdrop(kind),
  }))

  return grid(parts, { columns: BACKDROP_COLUMNS, items: tiles, isWhole: true })
}

// "Customise": a fixed label, its open or shut state in the Text beside it (DESIGN.md §0.5b).
function foldRow({ ui, model, actions }: Parts) {
  const { Box, Button, Text } = ui
  const words = pageWords()

  return (
    <Box key="customise-row" flexDirection="column" alignItems="flex-start">
      <Box flexDirection="row" columnGap={1} alignItems="center">
        <Button key="customise" label={words.customise} plain onPress={() => actions.fold(!model.isOpen)} />
        <Text dimColor>{model.isOpen ? words.customiseOpen : words.customiseShut}</Text>
      </Box>
      {model.isOpen ? null : <Text dimColor>{words.customiseWhat}</Text>}
    </Box>
  )
}

export function settingsPane(parts: Parts) {
  const { ui, home, look, model } = parts
  const { Box } = ui
  const words = pageWords()
  const isTerminal = look.surface === 'terminal'
  const looks = (
    <Box key="presets" flexDirection="column" rowGap={1}>
      {heading(ui, { title: words.presets, hint: words.presetsHint })}
      {presets(parts)}
    </Box>
  )
  // What stands behind the chat changes the window most, so on the desktop it comes first; a terminal cannot show it.
  const backdrop = (
    <Box key="backdrop" flexDirection="column" rowGap={1}>
      {heading(ui, { title: words.backdrop, hint: isTerminal ? words.backdropHint : words.backdropNeeds })}
      {backdrops(parts)}
    </Box>
  )

  return (
    <Box flexDirection="column" rowGap={1}>
      {home === undefined ? null : HomeButton(ui, home, say().settingsTitle)}
      {isTerminal ? [looks, backdrop] : [backdrop, looks]}
      {isTerminal ? null : foldRow(parts)}
      {isTerminal || model.isOpen ? customise(parts) : null}
    </Box>
  )
}

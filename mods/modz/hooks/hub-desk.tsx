// The hub on the desktop. Every word is Text in the app's own font, wrapping to the column and selectable; the
// pictures are the small wordmark, each row's pixel mark and, with `/skin world on`, the village under the wordmark
// (village.ts). A row's name is a plain native Button with a label that never changes (a woken engine replays a press
// only on the same label), its key `open-<pane>`; under it the mod's own value, whole, or while it has none the
// row's one-line description, dim. The top answers "what is happening now?" (now.ts).
import type { HubTone } from '../types'
import type { HubRow } from './hub'
import { FOLDED_SECTION } from './hub'
import type { Group, HubView } from './hub-pane'
import { editBar, groupsOf, nowRows, rowControls } from './hub-pane'
import { hubIconSvg, hubMarkSvg } from './hub-draw'
import { paneMotion } from './kit/moving'
import { firstRun, isFirstRun } from './first-run'
import type { NowLine, NowRow } from './now'
import type { Counts, VillageRow } from './village'
import { hubWords } from './words'

// The resolved element table of the surface that draws the pane.
type Ui = Record<string, any>

// The words are plain unless something fails or waits; the mark carries the rest of the state.
const TONE_COLOR: Partial<Record<HubTone, string>> = { bad: 'error', warn: 'warning' }

function valueText(ui: Ui, opts: { key: string; tone: HubTone; text: string }) {
  const { Text } = ui
  const color = TONE_COLOR[opts.tone]

  return color === undefined ? <Text key={opts.key}>{opts.text}</Text> : <Text key={opts.key} color={color}>{opts.text}</Text>
}

// The name, pressed to open the mod's pane; under the pointer it lights as the app lights any button. No hover style
// of the row's own: a row with live values is redrawn many times a second while helpers work, and a style the surface
// applies after each drawing blinked there (the owner saw the rows flicker, 2026-12-07). While customizing it is only
// a name, so a press meant for Up or Hide never opens a pane.
function nameLine(ui: Ui, view: HubView, row: HubRow) {
  const { Box, Button, Text } = ui
  const { pane, title, badge } = row.entry
  const name = view.isEditing
    ? <Text bold>{title}</Text>
    : <Button key={`open-${pane}`} label={title} plain onPress={() => view.actions.onOpen(pane)} />

  return (
    <Box flexDirection="row" flexWrap="wrap" columnGap={1} alignItems="center">
      {name}
      {badge === null ? null : <Text dimColor>{badge.toLocaleLowerCase()}</Text>}
    </Box>
  )
}

// The app draws a plain button's label about 6 px inside its box: a cell brings the words under the name in line with it.
const NAME_INSET = 1

// One row: its mark, then a column of the name and what is under it; while customizing, Up and Hide at the right.
function rowBox(ui: Ui, view: HubView, opts: { row: HubRow; under: unknown[]; controls?: unknown }) {
  const { Box, Svg } = ui
  const { row } = opts
  const pane = row.entry.pane
  const icon = hubIconSvg({ icon: row.entry.icon, role: row.entry.role, card: row.card, theme: view.theme })

  return (
    <Box key={`row-${pane}`} flexDirection="row" columnGap={1} alignItems="flex-start">
      <Svg key={`icon-${pane}`} source={icon.source} alt={icon.alt} width={icon.width} height={icon.height} />
      <Box flexDirection="column" flexGrow={1} flexShrink={1}>
        {nameLine(ui, view, row)}
        <Box key={`under-${pane}`} flexDirection="column" paddingLeft={view.isEditing ? 0 : NAME_INSET}>{opts.under}</Box>
      </Box>
      {opts.controls ?? null}
    </Box>
  )
}

// A listed row: the mod's value when it has one, else what the row is for. One line under the name, not two: the
// value already says what it measures ("5-hour allowance 44% used"), so the description would only repeat the title.
function listedRow(ui: Ui, view: HubView, opts: { row: HubRow; panes: string[] | null }) {
  const { Text } = ui
  const { row } = opts
  const pane = row.entry.pane
  const card = row.card
  // A mod with nothing to report yet may send its own description: that is a hint, not news.
  const hasNews = card !== null && card.detail !== '' && card.detail !== row.entry.hint
  const value = hasNews ? valueText(ui, { key: `value-${pane}`, tone: card.tone, text: card.detail }) : null
  const hint = value !== null || row.entry.hint === '' ? null : <Text key={`hint-${pane}`} dimColor>{row.entry.hint}</Text>
  const controls = view.isEditing ? rowControls(ui, view, opts) : undefined

  return rowBox(ui, view, { row, under: [hint, value], controls })
}

// A running line: what runs, then how long and what it cost, quieter.
function lineText(ui: Ui, opts: { key: string; line: NowLine }) {
  const { Text } = ui
  const { line } = opts

  return <Text key={opts.key}>{line.label}{line.value === '' ? '' : <Text dimColor>{` · ${line.value}`}</Text>}</Text>
}

// A row lifted to the top: the mod's value, then what it has running, one line each.
function nowRow(ui: Ui, view: HubView, item: NowRow) {
  const { Text } = ui
  const { row } = item
  const pane = row.entry.pane
  const card = row.card
  const value = card === null || card.detail === '' ? null : valueText(ui, { key: `value-${pane}`, tone: card.tone, text: card.detail })
  const lines = item.lines.map((line, i) => lineText(ui, { key: `now-${pane}-${i}`, line }))
  const more = item.more > 0 ? [<Text key={`now-${pane}-more`} dimColor>{hubWords().more(item.more)}</Text>] : []

  return rowBox(ui, view, { row, under: [value, ...lines, ...more] })
}

function heading(ui: Ui, opts: { key: string; text: string }) {
  const { Text } = ui

  return <Text key={opts.key} bold dimColor>{opts.text}</Text>
}

// The top: what runs, then what needs the person under its own heading; with nothing, one quiet sentence says so.
// On first run nothing can run yet: the welcome (first-run.tsx) says what there is instead.
function nowArea(ui: Ui, view: HubView) {
  const { Box, Text } = ui
  const words = hubWords()
  const now = nowRows(view)
  if (view.isEditing || isFirstRun(view)) return null
  const running = now.filter(item => !item.needsYou)
  const waiting = now.filter(item => item.needsYou)
  // "Calm" only when nothing at all is going on: above a row that waits for the person it would contradict it.
  const calm = now.length === 0 ? [<Text key="calm" dimColor>{`${words.idleTitle}. ${words.idleLine}`}</Text>] : []

  return [
    running.length === 0 && waiting.length > 0 ? null : (
      <Box key="now" flexDirection="column" rowGap={1}>
        {heading(ui, { key: 'eyebrow-now', text: words.now })}
        {calm}
        {running.map(item => nowRow(ui, view, item))}
      </Box>
    ),
    waiting.length === 0 ? null : (
      <Box key="needs-you" flexDirection="column" rowGap={1}>
        {heading(ui, { key: 'eyebrow-needs-you', text: words.attention })}
        {waiting.map(item => nowRow(ui, view, item))}
      </Box>
    ),
  ]
}

// The folded section's heading is its own button: one label whether open or shut, the state said beside it.
function foldHeading(ui: Ui, view: HubView, group: Group) {
  const { Box, Button, Text } = ui
  // While customizing the section is held open: a fold press would do nothing, so it is a plain heading then.
  if (view.isEditing) return heading(ui, { key: `eyebrow-${group.key}`, text: group.label })
  const isOpen = view.isUpkeepOpen

  return (
    <Box key={`fold-row-${group.key}`} flexDirection="row" columnGap={1} alignItems="center">
      <Button key={`fold-${group.key}`} label={group.label} plain dimColor onPress={() => view.actions.onFold(!view.isUpkeepOpen)} />
      <Text dimColor>{isOpen ? '▾' : hubWords().folded(group.rows.map(row => row.entry.title))}</Text>
    </Box>
  )
}

function section(ui: Ui, view: HubView, group: Group) {
  const { Box } = ui
  const panes = group.isHiddenGroup ? null : group.rows.map(row => row.entry.pane)
  const isFolded = group.key === FOLDED_SECTION
  const isShut = isFolded && !view.isUpkeepOpen && !view.isEditing
  const head = isFolded ? foldHeading(ui, view, group) : heading(ui, { key: `eyebrow-${group.key}`, text: group.label })

  return (
    <Box key={`section-${group.key}`} flexDirection="column" rowGap={1}>
      {head}
      {isShut ? null : group.rows.map(row => listedRow(ui, view, { row, panes }))}
    </Box>
  )
}

// Where "See the chats" goes: the Agents page lists the other chats, the waiting ones on top, in one press. The
// Projects panel opens on its list of projects and the hub cannot pick this one there. No Agents row, no button.
const CHATS_PANE = 'agents'

// The village, and under it one line counting its chats in words, the waiting part in the waiting colour. The counts
// sit beside the button, never in its label: a press replays only on the same label (DESIGN.md §0.5b).
function villageLine(ui: Ui, view: HubView, counts: Counts | null) {
  const { Box, Button, Text } = ui
  if (counts === null) return null
  const words = hubWords().village
  const hasChatsPage = view.rows.some(row => row.entry.pane === CHATS_PANE)

  return (
    <Box key="village-line" flexDirection="row" flexWrap="wrap" columnGap={1} alignItems="center">
      <Text>
        {words.chats(counts.chats)}
        {counts.working > 0 ? <Text dimColor>{` · ${words.working(counts.working)}`}</Text> : ''}
        {counts.waiting > 0 ? <Text color="warning">{` · ${words.waiting(counts.waiting)}`}</Text> : ''}
      </Text>
      {hasChatsPage ? <Button key="village-chats" label={words.seeChats} plain dimColor onPress={() => view.actions.onOpen(CHATS_PANE)} /> : null}
    </Box>
  )
}

// A few lines for each crab of the village, so the picture never has to be hovered to be read: its number in its tag's
// colour and its chat's name, then what that chat is doing (in the waiting colour when it waits on the person), then
// each helper at work there and what it does.
function villageRow(ui: Ui, row: VillageRow, i: number) {
  const { Box, Text } = ui
  const words = hubWords().village
  const more = row.more > 0 ? [<Text key={`village-more-${i}`} dimColor>{`  ${words.moreHelpers(row.more)}`}</Text>] : []

  return (
    <Box key={`village-row-${i}`} flexDirection="column">
      <Text key={`village-name-${i}`} maxLines={2}>
        {row.tag > 0 ? <Text bold color={row.color}>{`${row.tag} `}</Text> : ''}
        <Text bold>{row.title}</Text>
        {row.isMain ? <Text dimColor>{` · ${words.thisChatTag}`}</Text> : ''}
      </Text>
      <Text key={`village-said-${i}`} maxLines={2} dimColor={!row.isWaiting} color={row.isWaiting ? 'warning' : undefined}>{row.said}</Text>
      {row.helpers.map((line, k) => <Text key={`village-helper-${i}-${k}`} maxLines={2} dimColor>{`  ${line}`}</Text>)}
      {more}
    </Box>
  )
}

const villageRows = (ui: Ui, rows: readonly VillageRow[]) => rows.map((row, i) => villageRow(ui, row, i))

function villageArea(ui: Ui, view: HubView) {
  const { Box, Svg } = ui
  const village = view.village
  if (!village) return null

  return (
    <Box key="village-area" flexDirection="column">
      <Svg key="village" source={village.source} alt={village.alt} width={village.width} height={village.height} isInteractive />
      {/* A blank line between chats only: a chat alone keeps the picture and its count together. */}
      {village.rows.length > 0 ? <Box key="village-rows" flexDirection="column" rowGap={1}>{villageRows(ui, village.rows)}</Box> : null}
      {villageLine(ui, view, village.counts)}
    </Box>
  )
}

// The wordmark enters as the hub is drawn and keeps its frame on every redraw, so the desktop never rebuilds it
// (kit/moving.ts); the village keeps its own while its facts stand. The row icons are still pictures beside their buttons.
const motion = paneMotion()

export function desktopTree(ui: Ui, view: HubView) {
  const { Box, Svg, Text } = ui
  const mark = hubMarkSvg(view.theme)

  return (
    <Box flexDirection="column" rowGap={2} paddingX={1}>
      <Box key="head" flexDirection="row" flexWrap="wrap" columnGap={2} alignItems="center">
        <Svg key="head" {...motion.pic('hub-mark', mark)} />
        {view.meta === '' ? null : <Text dimColor>{view.meta}</Text>}
      </Box>
      {villageArea(ui, view)}
      {nowArea(ui, view)}
      {firstRun(ui, view)}
      {groupsOf(view).map(group => section(ui, view, group))}
      {editBar(ui, view)}
    </Box>
  )
}

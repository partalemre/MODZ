// The hub on the desktop. Every word is Text in the app's own font, wrapping to the column and selectable; the
// pictures are the small wordmark, each row's pixel mark and, with `/skin world on`, the village under the wordmark
// (village.ts). A row's name is a plain native Button with a label that never changes (a woken engine replays a press
// only on the same label), its key `open-<pane>`; under it the mod's own value, whole, or while it has none the
// row's one-line description, dim. The top says in one sentence whether anything is asked of the person (lead.ts), then
// what that is and what runs (now.ts).
import { chatLink } from '../../projects/hooks/chats'
import type { HubTone } from '../types'
import type { HubRow } from './hub'
import { FOLDED_SECTION } from './hub'
import type { Group, HubView } from './hub-pane'
import { editBar, groupsOf, nowRows, rowControls } from './hub-pane'
import { hubIconSvg, hubMarkSvg, meterSvg } from './hub-draw'
import { paneMotion } from './kit/moving'
import { firstRun } from './first-run'
import { introCard, leadArea } from './lead-desk'
import { recentArea } from './recent-desk'
import type { NowLine, NowRow } from './now'
import type { Counts, VillageRow } from './village'
import { cut } from './plain-peek-util'
import { hubWords } from './words'

// The resolved element table of the surface that draws the pane.
type Ui = Record<string, any>

// The words are plain unless something fails or waits; the mark carries the rest of the state.
const TONE_COLOR: Partial<Record<HubTone, string>> = { bad: 'error', warn: 'warning' }

// As wide as "%100 kaldı" reads, so the bars end on one edge.
const METER_CELLS = 9
const METER_COLUMNS = 36

function valueText(ui: Ui, opts: { key: string; tone: HubTone; text: string; isQuiet?: boolean }) {
  const { Text } = ui
  const color = TONE_COLOR[opts.tone]
  if (color === undefined && opts.isQuiet) return <Text key={opts.key} dimColor>{opts.text}</Text>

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

// A row once the person knows the panel: its mark, its name and, at the right edge, the mod's value, as a phone's
// settings list reads. What a page is for is said under its name only while the first-time card stands (listedRow). A
// value too long for the line beside the name goes under it, whole.
const LINE_SPARE = 5

function shortRow(ui: Ui, view: HubView, row: HubRow) {
  const { Box, Svg, Text } = ui
  const { pane, title, hint } = row.entry
  const card = row.card
  const value = card === null || card.detail === hint ? '' : card.detail
  if (title.length + value.length > view.columns - LINE_SPARE) return rowBox(ui, view, { row, under: [valueText(ui, { key: `value-${pane}`, tone: card?.tone ?? 'idle', text: value, isQuiet: true })] })
  const icon = hubIconSvg({ icon: row.entry.icon, role: row.entry.role, card, theme: view.theme })

  return (
    <Box key={`row-${pane}`} flexDirection="row" columnGap={1} alignItems="center">
      <Svg key={`icon-${pane}`} source={icon.source} alt={icon.alt} width={icon.width} height={icon.height} />
      {nameLine(ui, view, row)}
      <Box flexGrow={1} />
      {value === '' ? null : <Text key={`value-${pane}`} dimColor maxLines={1}>{value}</Text>}
    </Box>
  )
}

// What the mod offers to do about its row: why, then the button; not while a turn runs, when Claude may be at it already.
// Under way, its words alone.
function askLines(ui: Ui, view: HubView, row: HubRow) {
  const { Box, Button, Text } = ui
  const { pane } = row.entry
  const ask = row.card?.ask
  if (ask === undefined || view.isWorking) return []
  if (ask.isBusy) return [<Text key={`ask-busy-${pane}`} dimColor>{ask.label}</Text>]
  const press = () => (ask.text === undefined ? view.actions.onAct(pane, ask.act ?? '') : view.actions.onAsk(ask.text))

  return [
    ask.note === undefined ? null : <Box key={`ask-note-${pane}`} paddingTop={1}><Text>{ask.note}</Text></Box>,
    <Box key={`ask-row-${pane}`} flexDirection="row" paddingTop={1}><Button key={`ask-${pane}`} label={ask.label} variant="secondary" onPress={press} /></Box>,
  ]
}

// The allowances, high on the page: how much is left is asked many times a day. The row's own page has the rest.
const meteredRow = (view: HubView): HubRow | null => (view.isEditing ? null : (view.rows.find(row => row.card?.meters !== undefined && !nowRows(view).some(item => item.row.entry.pane === row.entry.pane)) ?? null))

function meterArea(ui: Ui, view: HubView) {
  const { Box, Svg, Text } = ui
  const row = meteredRow(view)
  if (row === null) return null
  // A pane narrower than the app opens it has room for the name and the number alone.
  const hasBars = view.columns >= METER_COLUMNS
  const meters = (row.card?.meters ?? []).map((meter, i) => {
    const bar = meterSvg(meter, view.theme)

    return (
      <Box key={`meter-${i}`} flexDirection="row" columnGap={1} alignItems="center">
        <Text dimColor>{meter.label}</Text>
        <Box flexGrow={1} />
        {hasBars ? <Svg key={`meter-bar-${i}`} source={bar.source} alt={bar.alt} width={bar.width} height={bar.height} /> : null}
        <Box width={METER_CELLS} flexShrink={0} flexDirection="row" justifyContent="flex-end"><Text color={TONE_COLOR[meter.tone]}>{hubWords().left(meter.left)}</Text></Box>
      </Box>
    )
  })

  return <Box key="meters" flexDirection="column">{rowBox(ui, view, { row, under: [...meters, ...askLines(ui, view, row)] })}</Box>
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
  // The plan's count stands at the top beside its bar: the row then says only the step under way.
  const isToldAbove = card !== null && card.progress !== undefined && !item.needsYou && item.lines.length > 0
  const value = card === null || card.detail === '' || isToldAbove ? null : valueText(ui, { key: `value-${pane}`, tone: card.tone, text: card.detail })
  const lines = item.lines.map((line, i) => lineText(ui, { key: `now-${pane}-${i}`, line }))
  const more = item.more > 0 ? [<Text key={`now-${pane}-more`} dimColor>{hubWords().more(item.more)}</Text>] : []

  return rowBox(ui, view, { row, under: [value, ...lines, ...more, ...(item.needsYou ? askLines(ui, view, row) : [])] })
}

function heading(ui: Ui, opts: { key: string; text: string }) {
  const { Text } = ui

  return <Text key={opts.key} bold dimColor>{opts.text}</Text>
}

// Under the panel's sentence (lead-desk.tsx): what needs the person, then what runs, each under its own heading.
function nowArea(ui: Ui, view: HubView) {
  const { Box } = ui
  const words = hubWords()
  const now = nowRows(view)
  const running = now.filter(item => !item.needsYou)
  const waiting = now.filter(item => item.needsYou)

  return [
    waiting.length === 0 ? null : (
      <Box key="needs-you" flexDirection="column" rowGap={1}>
        {heading(ui, { key: 'eyebrow-needs-you', text: words.attention })}
        {waiting.map(item => nowRow(ui, view, item))}
      </Box>
    ),
    running.length === 0 ? null : (
      <Box key="now" flexDirection="column" rowGap={1}>
        {heading(ui, { key: 'eyebrow-now', text: words.now })}
        {running.map(item => nowRow(ui, view, item))}
      </Box>
    ),
  ]
}

// The hub's own upkeep, folded, and "Customize" at the other end of the line: one label whether open or shut, the state
// said beside it. While customizing the section is held open, so a fold press would do nothing: a plain heading then.
function upkeepArea(ui: Ui, view: HubView, group: Group | undefined) {
  const { Box, Button, Text } = ui
  if (view.isEditing || group === undefined) return editBar(ui, view)

  return (
    <Box key={`section-${group.key}`} flexDirection="column">
      <Box key={`fold-row-${group.key}`} flexDirection="row" alignItems="center">
        <Button key={`fold-${group.key}`} label={group.label} plain dimColor onPress={() => view.actions.onFold(!view.isUpkeepOpen)} />
        <Text dimColor>{view.isUpkeepOpen ? '▾' : '▸'}</Text>
        <Box flexGrow={1} />
        <Button key="customize" label={hubWords().customize} plain dimColor onPress={() => view.actions.onEdit(true)} />
      </Box>
      {view.isUpkeepOpen ? group.rows.map(row => listedRow(ui, view, { row, panes: null })) : null}
    </Box>
  )
}

// While the person is new to the panel or arranges it, each section has its name and each row says what it is for;
// after that the names alone, the sections told apart by the space between them.
function section(ui: Ui, view: HubView, group: Group) {
  const { Box } = ui
  const panes = group.isHiddenGroup ? null : group.rows.map(row => row.entry.pane)
  const isSpelled = view.isEditing || view.isIntroDue

  return (
    <Box key={`section-${group.key}`} flexDirection="column" rowGap={isSpelled ? 1 : 0}>
      {isSpelled ? heading(ui, { key: `eyebrow-${group.key}`, text: group.label }) : null}
      {group.rows.map(row => (isSpelled ? listedRow(ui, view, { row, panes }) : shortRow(ui, view, row)))}
    </Box>
  )
}

// Where "See the chats" goes: the Agents page lists the other chats, the waiting ones on top, in one press. The
// Projects panel opens on its list of projects and the hub cannot pick this one there. No Agents row, no button.
const CHATS_PANE = 'agents'

// The village, and under it one line counting its chats in words, the waiting part in the waiting colour; where each
// chat is listed by name (`isListed`) the count would only say it again. The counts
// sit beside the button, never in its label: a press replays only on the same label (DESIGN.md §0.5b).
function villageLine(ui: Ui, view: HubView, counts: Counts | null, isListed: boolean) {
  const { Box, Button, Text } = ui
  if (counts === null) return null
  const words = hubWords().village
  const hasChatsPage = view.rows.some(row => row.entry.pane === CHATS_PANE)
  if (isListed && !hasChatsPage) return null

  return (
    <Box key="village-line" flexDirection="row" flexWrap="wrap" columnGap={1} alignItems="center">
      {isListed ? null : (
        <Text>
          {words.chats(counts.chats)}
          {counts.working > 0 ? <Text dimColor>{` · ${words.working(counts.working)}`}</Text> : ''}
          {counts.waiting > 0 ? <Text color="warning">{` · ${words.waiting(counts.waiting)}`}</Text> : ''}
        </Text>
      )}
      {hasChatsPage ? <Button key="village-chats" label={words.seeChats} plain dimColor onPress={() => view.actions.onOpen(CHATS_PANE)} /> : null}
    </Box>
  )
}

// A plain button centres a name that wraps, so a chat's is cut to its line; the crab's card has it whole. What is left
// for the number, the button's inset and the pane's own edges.
const CHAT_NAME_ROOM = 6

// A few lines for each crab of the village, so the picture never has to be hovered to be read: its number in its tag's
// colour and its chat's name, then what that chat is doing (in the waiting colour when it waits on the person), then
// each helper at work there and what it does. Another chat's name opens that chat, where the app has a link to it.
function villageRow(ui: Ui, view: HubView, row: VillageRow, i: number) {
  const { Box, Button, Text } = ui
  const words = hubWords().village
  const link = row.id === undefined ? null : chatLink(row.id)
  const more = row.more > 0 ? [<Text key={`village-more-${i}`} dimColor>{`  ${words.moreHelpers(row.more)}`}</Text>] : []

  return (
    <Box key={`village-row-${i}`} flexDirection="column">
      {link === null ? (
        <Text key={`village-name-${i}`} maxLines={2}>
          {row.tag > 0 ? <Text bold color={row.color}>{`${row.tag} `}</Text> : ''}
          <Text bold>{row.title}</Text>
          {row.isMain ? <Text dimColor>{` · ${words.thisChatTag}`}</Text> : ''}
        </Text>
      ) : (
        <Box key={`village-name-${i}`} flexDirection="row" alignItems="center">
          {/* No space after the number: the app's plain button brings its own. */}
          {row.tag > 0 ? <Text bold color={row.color}>{`${row.tag}`}</Text> : null}
          <Button key={`village-open-${i}`} label={cut(row.title, view.columns - CHAT_NAME_ROOM)} plain onPress={() => view.actions.onOpenChat(link)} />
        </Box>
      )}
      <Text key={`village-said-${i}`} maxLines={2} dimColor={!row.isWaiting} color={row.isWaiting ? 'warning' : undefined}>{row.said}</Text>
      {row.helpers.map((line, k) => <Text key={`village-helper-${i}-${k}`} maxLines={2} dimColor>{`  ${line}`}</Text>)}
      {more}
    </Box>
  )
}

const villageRows = (ui: Ui, view: HubView, rows: readonly VillageRow[]) => rows.map((row, i) => villageRow(ui, view, row, i))

function villageArea(ui: Ui, view: HubView) {
  const { Box, Svg } = ui
  const village = view.village
  if (!village) return null

  return (
    <Box key="village-area" flexDirection="column">
      <Svg key="village" source={village.source} alt={village.alt} width={village.width} height={village.height} isInteractive />
      {/* A blank line between chats only: a chat alone keeps the picture and its count together. */}
      {village.rows.length > 0 ? <Box key="village-rows" flexDirection="column" rowGap={1}>{villageRows(ui, view, village.rows)}</Box> : null}
      {villageLine(ui, view, village.counts, village.rows.length >= (village.counts?.chats ?? 0))}
    </Box>
  )
}

// The wordmark enters as the hub is drawn and keeps its frame on every redraw, so the desktop never rebuilds it
// (kit/moving.ts); the village keeps its own while its facts stand. The row icons are still pictures beside their buttons.
const motion = paneMotion()

export function desktopTree(ui: Ui, view: HubView) {
  const { Box, Svg, Text } = ui
  const mark = hubMarkSvg(view.theme)
  const metered = meteredRow(view)?.entry.pane
  const groups = groupsOf(view)
  const isFolded = (group: Group) => group.key === FOLDED_SECTION && !view.isEditing
  const listed = groups.filter(group => !isFolded(group)).map(group => ({ ...group, rows: group.rows.filter(row => row.entry.pane !== metered) })).filter(group => group.rows.length > 0)

  return (
    <Box flexDirection="column" rowGap={2} paddingX={1}>
      <Box key="head" flexDirection="row" flexWrap="wrap" columnGap={2} alignItems="center">
        <Svg key="head" {...motion.pic('hub-mark', mark)} />
        {view.meta === '' ? null : <Text dimColor>{view.meta}</Text>}
      </Box>
      {introCard(ui, view)}
      {leadArea(ui, view)}
      {villageArea(ui, view)}
      {nowArea(ui, view)}
      {recentArea(ui, view)}
      {firstRun(ui, view)}
      {meterArea(ui, view)}
      {listed.map(group => section(ui, view, group))}
      {upkeepArea(ui, view, groups.find(isFolded))}
    </Box>
  )
}

// The MODZ hub pane: what runs now, then each section's rows; pressing a row's name asks the owning mod to open its
// pane. The desktop's tree is hub-desk.tsx; this file holds what both surfaces share and the terminal's tree.
// "Customize" adds Up and Hide buttons to each row, and lists the hidden rows with Show. The catalog ("Mods") is a
// pane of its own (register.tsx); the hub's own upkeep rows sit in one folded section.
import type { Focus, HubRow, Section } from './hub'
import { FOLDED_SECTION, SECTIONS } from './hub'
import { desktopTree } from './hub-desk'
import { firstRun, isFirstRun } from './first-run'
import type { Install } from './guide'
import { GLYPH } from './kit/icons'
import type { Lead } from './lead'
import type { NowRow } from './now'
import type { PageFileRefs } from './pages/file-refs'
import type { Recent } from './recent'
import { detailText, glyphColor, nowTerminal } from './now-pane'
import type { Theme } from './theme'
import type { Banner } from './village'
import { hubWords } from './words'

// The resolved element table of the surface that draws the pane.
type Ui = Record<string, any>

// What a press asks of the hub; register.tsx writes each one where it is kept.
export type HubActions = {
  onOpen: (pane: string) => unknown
  onEdit: (isEditing: boolean) => unknown
  onMove: (opts: { pane: string; panes: string[] }) => unknown
  onHide: (opts: { pane: string; isHidden: boolean }) => unknown
  onReset: () => unknown
  onFold: (isOpen: boolean) => unknown
  onIntroSeen: () => unknown
  onCopy: (text: string, press: unknown) => unknown
  // Sends Claude a request the person pressed for, as their own words.
  onAsk: (text: string) => unknown
  // Hands a press back to the mod whose row it stands on, as a press on its page is.
  onAct: (pane: string, action: string) => unknown
  // Opens the restore points at the one that takes back what was asked at `askedAt`; the yes is given there.
  onUndoLast: (askedAt: number) => unknown
  // Brings another chat forward in the desktop app, by that app's own link to it.
  onOpenChat: (link: string) => unknown
}

export type HubView = {
  rows: HubRow[]
  hidden: HubRow[]
  focus: Focus | null
  // What fails, waits or runs now, drawn above the sections (now.ts); empty while nothing does.
  now: NowRow[]
  // The panel's one sentence (lead.ts), and whether its first-time card is still to be read (lead-desk.tsx).
  lead: Lead
  isIntroDue: boolean
  // The line that brings the core set (guide.ts), for the first-run welcome; null when there is nothing to offer.
  starter: Install | null
  meta: string
  // What came of the person's last request (recent.ts), while nothing runs; with the presses that open its files.
  recent?: Recent | null
  files?: PageFileRefs
  isWorking?: boolean
  surface: string
  columns: number
  theme: Theme
  isEditing: boolean
  // Whether the person opened the folded upkeep section.
  isUpkeepOpen: boolean
  actions: HubActions
  // The village (village.ts) under the wordmark: only with the world asked for, on the desktop.
  village?: Banner | null
}

const inSection = (rows: HubRow[], section: Section) => rows.filter(row => row.entry.section === section)

// While customizing, a row's "Up" (not on a section's first row) and "Hide"; a hidden row offers "Show".
export function rowControls(ui: Ui, view: HubView, opts: { row: HubRow; panes: string[] | null }) {
  const { Box, Button } = ui
  const { row, panes } = opts
  const pane = row.entry.pane
  const words = hubWords()
  const edge = (controls: unknown) => <Box flexDirection="row" columnGap={1} flexShrink={0}>{controls}</Box>
  if (panes === null) return edge(<Button key={`show-${pane}`} label={words.show} variant="secondary" onPress={() => view.actions.onHide({ pane, isHidden: false })} />)
  const up = panes.indexOf(pane) > 0 ? [<Button key={`up-${pane}`} label={words.up} variant="secondary" onPress={() => view.actions.onMove({ pane, panes })} />] : []

  return edge([...up, <Button key={`hide-${pane}`} label={words.hide} variant="secondary" onPress={() => view.actions.onHide({ pane, isHidden: true })} />])
}

// Under the rows: "Customize", quiet; while customizing, "Done" and "Reset" with a line saying what they do.
export function editBar(ui: Ui, view: HubView) {
  const { Box, Button, Text } = ui
  const words = hubWords()
  if (!view.isEditing) {
    return (
      <Box key="edit" flexDirection="row" alignItems="center" columnGap={2}>
        <Box flexGrow={1} />
        <Button key="customize" label={words.customize} plain dimColor onPress={() => view.actions.onEdit(true)} />
      </Box>
    )
  }

  return (
    <Box key="edit" flexDirection="column" rowGap={1}>
      <Text key="edit-line" dimColor>{words.editLine}</Text>
      <Box key="edit-buttons" flexDirection="row" columnGap={1}>
        <Button key="customize-done" label={words.done} variant="primary" onPress={() => view.actions.onEdit(false)} />
        <Button key="customize-reset" label={words.reset} variant="secondary" onPress={() => view.actions.onReset()} />
      </Box>
    </Box>
  )
}

// The area is left out while customizing. A row lifted into it is that row, moved: it is not drawn in its section too.
export const nowRows = (view: HubView): NowRow[] => (view.isEditing ? [] : view.now)

function sectionRows(view: HubView): HubRow[] {
  const lifted = new Set(nowRows(view).map(item => item.row.entry.pane))

  return view.rows.filter(row => !lifted.has(row.entry.pane))
}

export type Group = { key: string; label: string; rows: HubRow[]; isHiddenGroup: boolean }

// The sections that still have rows (one whose rows all stand in "Now" has no heading either), and while
// customizing the hidden rows as one more group at the end.
export function groupsOf(view: HubView): Group[] {
  const words = hubWords()
  const rows = sectionRows(view)
  const sections = SECTIONS.map(section => ({ key: section, label: words.sections[section], rows: inSection(rows, section), isHiddenGroup: false }))
  const hidden = view.isEditing && view.hidden.length > 0 ? [{ key: 'hidden', label: words.hidden, rows: view.hidden, isHiddenGroup: true }] : []

  return [...sections, ...hidden].filter(group => group.rows.length > 0)
}

// The terminal keeps a button per row: "Open" with its digit, or the customizing buttons.
function terminalButtons(ui: Ui, view: HubView, opts: { row: HubRow; panes: string[] | null }) {
  const { Button } = ui
  const { row, panes } = opts
  const pane = row.entry.pane
  const words = hubWords()
  if (panes === null) return <Button key={`show-${pane}`} label={words.show} variant="secondary" onPress={() => view.actions.onHide({ pane, isHidden: false })} />
  if (!view.isEditing) {
    const hotkey = row.hotkey === null ? {} : { hotkey: row.hotkey }

    return <Button key={`open-${pane}`} label={words.open} variant="secondary" {...hotkey} onPress={() => view.actions.onOpen(pane)} />
  }
  const up = panes.indexOf(pane) > 0 ? [<Button key={`up-${pane}`} label={words.up} variant="secondary" onPress={() => view.actions.onMove({ pane, panes })} />] : []

  return [...up, <Button key={`hide-${pane}`} label={words.hide} variant="secondary" onPress={() => view.actions.onHide({ pane, isHidden: true })} />]
}

function terminalRow(ui: Ui, view: HubView, opts: { row: HubRow; panes: string[] | null }) {
  const { Box, Text } = ui
  const { row } = opts
  const card = row.card
  const hasDetail = card !== null && card.detail !== ''

  return (
    <Box key={`row-${row.entry.pane}`} flexDirection="row" columnGap={1}>
      <Text color={glyphColor(row)}>{GLYPH[row.entry.icon]}</Text>
      <Text bold>{row.entry.title}</Text>
      {row.entry.badge === null ? null : <Text color="permission">{row.entry.badge}</Text>}
      {hasDetail ? detailText(ui, card.tone, card.detail) : <Text dimColor wrap="truncate">{row.entry.hint}</Text>}
      <Box flexGrow={1} />
      {terminalButtons(ui, view, opts)}
    </Box>
  )
}

// The folded section's heading: a button whose label is the section's name, open or shut.
function terminalFold(ui: Ui, view: HubView, group: Group) {
  const { Box, Button, Text } = ui
  // While customizing the section is held open: a fold press would do nothing, so it is a plain heading then.
  if (view.isEditing) return <Text bold dimColor>{group.label}</Text>
  const isOpen = view.isUpkeepOpen

  return (
    <Box flexDirection="row" columnGap={1}>
      <Button key={`fold-${group.key}`} label={group.label} plain dimColor onPress={() => view.actions.onFold(!view.isUpkeepOpen)} />
      <Text dimColor>{isOpen ? '▾' : hubWords().folded(group.rows.map(row => row.entry.title))}</Text>
    </Box>
  )
}

function terminalTree(ui: Ui, view: HubView) {
  const { Box, Button, Text } = ui
  // The area below the head says what leads; the head says it only while there is no area, and keeps its button.
  const now = nowRows(view)
  const focus = view.focus
  const said = now.length > 0 ? null : focus
  const words = hubWords()

  return (
    <Box flexDirection="column" rowGap={1}>
      <Box flexDirection="row" columnGap={2}>
        <Text color="claude" bold>modz</Text>
        {focus === null && !isFirstRun(view) ? <Text dimColor>{words.idleTitle}</Text> : null}
        {said === null ? null : <Text dimColor>{`${words.now} · ${said.row.entry.title}`}</Text>}
        {said === null ? null : detailText(ui, said.tone, said.row.card?.detail ?? '')}
        <Box flexGrow={1} />
        <Text dimColor>{view.meta}</Text>
      </Box>
      {focus === null || view.isEditing ? null : <Button key={`open-focus-${focus.row.entry.pane}`} label={words.openPane(focus.row.entry.title)} variant="primary" onPress={() => view.actions.onOpen(focus.row.entry.pane)} />}
      {nowTerminal(ui, now, row => terminalButtons(ui, view, { row, panes: [] }))}
      {firstRun(ui, view)}
      {groupsOf(view).map(group => {
        const panes = group.isHiddenGroup ? null : group.rows.map(row => row.entry.pane)
        const isShut = group.key === FOLDED_SECTION && !view.isUpkeepOpen && !view.isEditing

        return (
          <Box key={`section-${group.key}`} flexDirection="column">
            {group.key === FOLDED_SECTION ? terminalFold(ui, view, group) : <Text bold dimColor>{group.label}</Text>}
            {isShut ? null : group.rows.map(row => terminalRow(ui, view, { row, panes }))}
          </Box>
        )
      })}
      {editBar(ui, view)}
    </Box>
  )
}

export function hubTree(ui: Ui, view: HubView) {
  return view.surface === 'desktop' && 'Svg' in ui ? desktopTree(ui, view) : terminalTree(ui, view)
}

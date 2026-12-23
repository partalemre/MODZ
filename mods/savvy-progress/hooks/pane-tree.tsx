import { listedChats } from './chats'
import { outsideLiveTree } from './outside-rows'
import { headStepOf } from './pane-data'
import { isSilent } from './insight'
import { crewTree, quietTree, waitingTree } from './chats-tree'
import { draftTree } from './dispatch'
import { t } from './i18n'
import { FRAME_COLS, FRAME_PX, agentRow, plannedRow } from './rows'
import type { RowContext, Ui } from './rows'
import { attentionTree, emptyTree, headTree, sectionHead } from './sections'
import type { Layout, PaneView } from './sections'
import { CARD_ROOM } from './kit/file-ref'

// The Agents page as a pure drawing: the head that says who works and what is done, the attention line, the form
// while it is open, then the running, finished and planned agents as rows, with the other chats. Finished agents
// stay in view: what they found is half of what the page is for. This mod's own pane draws it (pane.tsx), and so
// does the MODZ hub in its one pane (modz/hooks/pages/agents.tsx): no `$` and no state ref here.

const MIN_W = 240
const MAX_W = 900
// A desktop pane reports about 9 px a column (kit `PANE_PX_PER_CELL`).
const PX_PER_COL = 9

// The rows drawn at most: a long crew costs a line saying how many more, never a pane too heavy to draw.
const ROWS_MAX = 12

function listTree(ui: Ui, view: PaneView) {
  const { Box, Text } = ui
  const { d, layout, on } = view
  const s = t()
  // The desktop's rows have no frame: they take the pane's whole width.
  const ctx: RowContext = { ...on, at: d.at, isDesktop: layout.isDesktop, inner: layout.isDesktop ? layout.W : layout.inner, limit: d.limit, selected: d.panel.selected, briefOpen: d.panel.briefOpen, reportOpen: d.panel.reportOpen, logOpen: d.panel.logOpen, planSaid: headStepOf(d)?.subject, ...(d.workerRuns ? { workerRuns: d.workerRuns } : {}) }
  // Helpers gone quiet are not at work: their own group under the running ones, so "Çalışıyor" says only the truth.
  const quiet = d.running.filter(a => isSilent(a, d.at))
  const running = d.running.filter(a => !isSilent(a, d.at)).slice(0, ROWS_MAX)
  const silent = quiet.slice(0, ROWS_MAX - running.length)
  const finished = d.finished.slice(0, ROWS_MAX - running.length - silent.length)
  const planned = d.planned.slice(0, ROWS_MAX - running.length - silent.length - finished.length)
  const drawn = running.length + silent.length + finished.length + planned.length
  const more = d.running.length + d.finished.length + d.planned.length - drawn
  const gap = layout.isDesktop ? 2 : 1
  const group = (id: string, label: string, rows: unknown[]) =>
    rows.length > 0 && (
      <Box key={`g-${id}`} flexDirection="column" rowGap={gap}>
        {sectionHead(ui, label)}
        {rows}
      </Box>
    )
  return (
    <Box key="list" flexDirection="column" rowGap={gap + 1}>
      {group('running', s.running, running.map(a => agentRow(ui, a, ctx)))}
      {group('silent', s.silentGroup, silent.map(a => agentRow(ui, a, ctx)))}
      {group('finished', s.finished, finished.map(a => agentRow(ui, a, ctx)))}
      {group('planned', s.planned, planned.map(p => plannedRow(ui, p, ctx)))}
      {more > 0 && <Text key="more" dimColor>{s.moreAgents(more)}</Text>}
    </Box>
  )
}

function paneTree(ui: Ui, view: PaneView) {
  const { Box } = ui
  const { d, layout, on } = view
  const isDrafting = d.panel.draft?.isOpen === true
  const form = isDrafting && draftTree(ui, { draft: d.panel.draft, types: d.types, layout }, on)
  if (d.list.length === 0 && d.planned.length === 0) {
    return <Box flexDirection="column" rowGap={2}>{isDrafting ? form : emptyTree(ui, view)}</Box>
  }
  return (
    <Box flexDirection="column" rowGap={layout.isDesktop ? 2 : 1}>
      {headTree(ui, view)}
      {attentionTree(ui, view)}
      {form}
      {listTree(ui, view)}
    </Box>
  )
}

/** The whole page, below any way home. Who else on this machine waits on the person comes first; the quiet rest folds at the foot. */
export function agentsTree(ui: Ui, view: PaneView) {
  const { Box, Text } = ui
  const { d, layout, on } = view
  const listed = listedChats(d.chats)
  const quiet = quietTree(ui, { chats: listed.chats, layout, isOpen: d.panel.isChatsOpen === true, onToggle: on.onChats })
  // Fixed room at the foot for the tallest file card (kit/file-ref.tsx), so one is never cut off and nothing moves.
  return (
    <Box flexDirection="column" rowGap={1} paddingBottom={on.files ? CARD_ROOM : 0}>
      {waitingTree(ui, d.chats, layout)}
      {paneTree(ui, view)}
      {outsideLiveTree(ui, { live: d.outside, recent: d.recent }, { key: 'outside-live', now: d.at, isDesktop: layout.isDesktop })}
      {crewTree(ui, listed.chats, layout)}
      {quiet}
      {listed.more > 0 && <Text key="chats-more" dimColor>{t().chats.more(listed.more)}</Text>}
    </Box>
  )
}

/** The pane's room: the desktop in px (a card's inside less its frame), the terminal in cells. */
export const layoutOf = (isDesktop: boolean, columns: number): Layout => {
  if (!isDesktop) return { isDesktop, W: 0, inner: columns, cols: columns }
  const W = Math.max(MIN_W, Math.min(MAX_W, columns * PX_PER_COL))
  return { isDesktop, W, inner: W - FRAME_PX, cols: columns - FRAME_COLS }
}

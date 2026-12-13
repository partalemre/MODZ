import { answerText, countedPercent, leftLines, restText, tallyOf } from './format'
import type { Tally } from './format'
import { requestCounts } from './ledger'
import { bandPic, markPic } from './svg-detail'
import { busyText, flush, groupLabel, rowWidth } from './view'
import type { PaneView, Ui } from './view'
import { words } from './words'
import type { Ledger, Project, RequestCounts, RequestRow, RequestState } from '../types'

// A project's requests, read in the owner's four questions: how much of what he asked is done (one sentence and a
// band), what waits for his look (his one answer nobody else can give), and what comes next. The data and the presses
// come from requests-hooks.tsx, which fills `requestsHeld`; the block only draws.

export type RequestActs = { see: (root: string, id: string) => void; drop: (root: string, id: string) => void; openPage: (root: string) => void; compile: (root: string) => void; load: (root: string) => void }
// Filled by requests-hooks.tsx: each project's ledger as last read, and the presses (they need the engine).
// `uncompiled`: how many of the owner's messages a compile would still send, by root; absent until known.
export const requestsHeld = { ledgers: new Map<string, Ledger>(), uncompiled: new Map<string, number>(), acts: null as RequestActs | null }

const WAITING_SHOWN = 5
const NEXT_SHOWN = 6
const TEXT_ROWS = 3
const NEXT_ORDER: readonly RequestState[] = ['doing', 'written', 'open']
const TEXT_MARK: Partial<Record<RequestState, { glyph: string; color: string }>> = {
  live: { glyph: '■', color: 'success' }, doing: { glyph: '■', color: 'claude' }, written: { glyph: '■', color: 'permission' }, open: { glyph: '□', color: 'warning' },
}

// The ledger as last read, when it holds rows; an empty or unread one leaves the board's counts to speak.
function ledgerOf(project: Project): Ledger | null {
  const ledger = requestsHeld.ledgers.get(project.root)

  return ledger === undefined || ledger.requests.length === 0 ? null : ledger
}

// The ledger as read now when the pane has it (a press shows at once), else the board's counts.
function countsFor(project: Project): RequestCounts | undefined {
  const ledger = ledgerOf(project)

  return ledger === null ? project.requests : requestCounts(ledger)
}

export const tallyFor = (project: Project): Tally | null => tallyOf(countsFor(project))

// A request in one row: its state mark, its words, and the row's one button at its end.
function requestRow(ui: Ui, view: PaneView, spec: { row: Pick<RequestRow, 'id' | 'text' | 'state'>; button: unknown }) {
  const { Box, Svg, Text } = ui
  const { row } = spec
  const key = `req:${row.id}`
  const mark = TEXT_MARK[row.state]
  const lead = view.isText
    ? <Text key="mark" color={mark?.color} dimColor={mark === undefined}>{mark?.glyph ?? '·'}</Text>
    : <Svg key="mark" {...view.motion.pic(`mark:${row.state}`, markPic(row.state))} />

  return (
    <Box key={key} flexDirection="row" columnGap={1} alignItems="center">
      {lead}
      <Box key="words" flexDirection="row" flexGrow={1} flexShrink={1} minWidth={0}><Text maxLines={TEXT_ROWS}>{row.text}</Text></Box>
      {spec.button as never}
    </Box>
  )
}

const section = (ui: Ui, view: PaneView, spec: { key: string; title: string }, children: readonly unknown[]) => {
  const { Box } = ui

  return (
    <Box key={spec.key} flexDirection="column" gap={1}>
      {groupLabel(ui, view, spec.title)}
      <Box key="body" flexDirection="column" alignItems="stretch">{children as never}</Box>
    </Box>
  )
}

// Compile past requests: the button, or what it is doing, and what it costs.
export function compileControl(ui: Ui, view: PaneView, root: string) {
  const { acts } = requestsHeld
  const { Box, Button, Text } = ui
  const say = words()
  if (acts === null) return null
  const left = requestsHeld.uncompiled.get(root)
  const button = left === 0
    ? <Text key="req-none" dimColor>{say.compileNone}</Text>
    : flush(ui, 'req-compile-row', <Button key="req-compile" label={say.compileRequests} variant="secondary" onPress={() => acts.compile(root)} />)

  return (
    <Box key="req-compile-box" flexDirection="column" alignItems="flex-start">
      {view.busy === null ? button : <Text key="req-busy" dimColor>{busyText(view.busy)}</Text>}
      {left === undefined || left === 0 ? null : <Text key="req-cost" dimColor>{say.compilePending(left)}</Text>}
    </Box>
  )
}

// The answer: one bold sentence, the rest of the counts quiet, the band across the row. No list: say so, and the way to
// make one.
export function answerBlock(ui: Ui, view: PaneView, project: Project) {
  const { Box, Svg, Text } = ui
  const say = words()
  const tally = tallyFor(project)
  if (tally === null) {
    return (
      <Box key="answer" flexDirection="column" gap={1} alignItems="flex-start">
        <Text key="sentence" bold>{say.noList}</Text>
        <Text key="how" dimColor>{say.noListHow}</Text>
        {compileControl(ui, view, project.root)}
      </Box>
    )
  }
  const rest = restText(tally)
  const width = rowWidth(view.columns)
  const counts = countsFor(project)
  const percent = countedPercent(counts)
  // The time was measured by the project's page for the board's rows: it is said only while the count is still that.
  const left = counts === undefined ? [] : leftLines(counts, project.requests?.work)

  return (
    <Box key="answer" flexDirection="column" gap={1}>
      <Box key="words" flexDirection="column">
        <Text key="sentence" bold>{percent === '' ? answerText(tally) : `${percent}  ${answerText(tally)}`}</Text>
        {rest === '' ? null : <Text key="rest" dimColor>{rest}</Text>}
      </Box>
      {left.length === 0 ? null : <Box key="left" flexDirection="column">{left.map((line, index) => <Text key={`left:${index}`} dimColor={index === 0} color={index === 1 && (counts?.waitingOwner ?? 0) > 0 ? 'warning' : undefined}>{line}</Text>)}</Box>}
      {view.isText || tally.counted === 0 ? null : <Svg key="band" {...view.motion.pic(`band:${project.root}`, bandPic(tally, width))} />}
    </Box>
  )
}

export function pageButton(ui: Ui, root: string) {
  const { Button } = ui
  const { acts } = requestsHeld
  if (acts === null) return null

  return flush(ui, 'req-page-row', <Button key="req-page" label={words().openPage} variant="secondary" onPress={() => acts.openPage(root)} />)
}

// Done, by the chat's word, and waiting for the owner's: only he marks a request seen. Newest first.
export function waitingBlock(ui: Ui, view: PaneView, project: Project) {
  const { Button, Text } = ui
  const say = words()
  const { acts } = requestsHeld
  const live = (ledgerOf(project)?.requests ?? []).filter(row => row.state === 'live').sort((a, b) => b.changedAt.localeCompare(a.changedAt))
  if (live.length === 0 || acts === null) return null
  const rows = live.slice(0, WAITING_SHOWN).map(row => requestRow(ui, view, {
    row,
    button: <Button key={`req:${row.id}:seen`} label={say.sawIt} variant="secondary" onPress={() => acts.see(project.root, row.id)} />,
  }))
  const more = live.length > WAITING_SHOWN ? <Text key="more" dimColor>{say.moreOnPage(live.length - WAITING_SHOWN)}</Text> : null

  return section(ui, view, { key: 'waiting', title: say.waiting }, [<Text key="how" dimColor>{say.waitingHow}</Text>, ...rows, more])
}

// What comes next: under way, then built but not released, then missing; oldest first within each, as the pages order it.
export function nextBlock(ui: Ui, view: PaneView, project: Project) {
  const { Button, Text } = ui
  const say = words()
  const { acts } = requestsHeld
  const ledger = ledgerOf(project)
  const rows = ledger === null
    ? project.requests?.next ?? []
    : NEXT_ORDER.flatMap(state => ledger.requests.filter(row => row.state === state))
  if (rows.length === 0) return null
  const shown = rows.slice(0, NEXT_SHOWN).map(row => requestRow(ui, view, {
    row,
    button: acts === null || ledger === null ? null : <Button key={`req:${row.id}:drop`} label={say.dropRequest} plain dimColor onPress={() => acts.drop(project.root, row.id)} />,
  }))
  // The board's copy holds only the first few; the ledger knows them all.
  const total = ledger === null ? (project.requests?.doing ?? 0) + (project.requests?.written ?? 0) + (project.requests?.open ?? 0) : rows.length
  const more = total > shown.length ? <Text key="more" dimColor>{say.moreN(total - shown.length)}</Text> : null

  return section(ui, view, { key: 'next', title: say.nextTitle }, [...shown, more])
}

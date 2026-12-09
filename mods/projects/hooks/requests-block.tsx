import { isOpenRow } from './ledger'
import { countsOf } from './requests-tool'
import { busyText, flush, groupLabel } from './view'
import type { PaneView, Ui } from './view'
import { words } from './words'
import type { Ledger, Project, RequestRow, RequestState } from '../types'

// A project's requests as stated: counts by state in plain words, the newest unfinished ones with the owner's two
// answers, and the ways to the full page and to the compile. The data and the presses come from requests-hooks.tsx,
// which fills `requestsHeld`; the block only draws.

export type RequestActs = { see: (root: string, id: string) => void; drop: (root: string, id: string) => void; openPage: (root: string) => void; compile: (root: string) => void }
// Filled by requests-hooks.tsx: each project's ledger as last read, and the presses (they need the engine).
// `uncompiled`: how many of the owner's messages a compile would still send, by root; absent until known.
export const requestsHeld = { ledgers: new Map<string, Ledger>(), uncompiled: new Map<string, number>(), acts: null as RequestActs | null }

const ROWS_SHOWN = 6
const ORDER: readonly RequestState[] = ['open', 'doing', 'written', 'live', 'seen', 'dropped']

function countLine(ledger: Ledger): string {
  const counts = countsOf(ledger)
  const say = words().requestState

  return ORDER.filter(state => (counts[state] ?? 0) > 0).map(state => `${counts[state]} ${say[state]}`).join(' · ')
}

function rowBox(ui: Ui, row: RequestRow, spec: { root: string; acts: RequestActs | null }) {
  const { root, acts } = spec
  const { Box, Button, Text } = ui
  const say = words()
  const key = `req:${row.id}`

  return (
    <Box key={key} flexDirection="column" alignItems="flex-start">
      <Text key="text">{row.id} · {row.text} <Text dimColor>· {say.requestState[row.state]}</Text></Text>
      {row.note === '' ? null : <Text key="note" dimColor>{row.note}</Text>}
      {acts === null ? null : (
        <Box key="answers" flexDirection="row" gap={1}>
          <Button key={`${key}:seen`} label={say.sawIt} plain dimColor onPress={() => acts.see(root, row.id)} />
          <Button key={`${key}:drop`} label={say.dropRequest} plain dimColor onPress={() => acts.drop(root, row.id)} />
        </Box>
      )}
    </Box>
  )
}

function controls(ui: Ui, view: PaneView, root: string) {
  const { acts } = requestsHeld
  const { Box, Button, Text } = ui
  const say = words()
  if (acts === null) return null
  const left = requestsHeld.uncompiled.get(root)
  const button = left === 0
    ? <Text key="req-none" dimColor>{say.compileNone}</Text>
    : flush(ui, 'req-compile-row', <Button key="req-compile" label={say.compileRequests} plain dimColor onPress={() => acts.compile(root)} />)
  const compile = view.busy === null ? button : <Text key="req-busy" dimColor>{busyText(view.busy)}</Text>

  return (
    <Box key="req-controls" flexDirection="column" alignItems="flex-start">
      {flush(ui, 'req-page-row', <Button key="req-page" label={say.openRequests} plain onPress={() => acts.openPage(root)} />)}
      {compile}
      {left === 0 ? null : <Text key="req-cost" dimColor>{left === undefined ? say.compileCost : say.compilePending(left)}</Text>}
    </Box>
  )
}

export function requestsBlock(ui: Ui, view: PaneView, project: Project) {
  const { Box, Text } = ui
  const say = words()
  const held = requestsHeld
  const ledger = held.ledgers.get(project.root) ?? null
  const rows = ledger?.requests ?? []
  const open = rows.filter(isOpenRow).slice(-ROWS_SHOWN).reverse()
  const body = ledger === null || rows.length === 0
    ? [<Text key="none" dimColor>{say.noRequests}</Text>]
    : [
        <Box key="sum" flexDirection="column">
          <Text key="line">{countLine(ledger)}</Text>
          <Text key="how" dimColor>{say.requestsHow}</Text>
        </Box>,
        <Box key="rows" flexDirection="column" gap={1} alignItems="flex-start">{open.map(row => rowBox(ui, row, { root: project.root, acts: held.acts }))}</Box>,
      ]

  return (
    <Box key="requests" flexDirection="column" gap={1}>
      {groupLabel(ui, view, say.requests(rows.length))}
      <Box key="body" flexDirection="column" gap={1} alignItems="flex-start">{[...body, controls(ui, view, project.root)]}</Box>
    </Box>
  )
}

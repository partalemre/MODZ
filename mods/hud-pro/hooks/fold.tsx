import type { Ui } from './line'
import { pageWords } from './page-words'
import { terminalColor } from './theme'
import type { UsageRow, UsageTone } from '../types'

// The Usage view's rows and folds. A row is its name (plain text, on the page's one left edge) with its state as a
// value, a dim line of what it is for, and, when it has more to say, a fold: a "Details" button whose label never
// changes between draws (DESIGN §0.5b), its open/shut mark as text right after it, and inside the details and, each
// on its own line, a command to copy.

export type Folds = {
  // The pane's width in columns: a row's value stands beside its name only where both fit.
  columns: number
  open: readonly string[]
  fold: (id: string) => void
  copy: (text: string, press: unknown) => void
}

// The marks read as plain text at the text's own size; neither has an emoji form.
const OPEN = '−'
const SHUT = '+'
// What a row's first line takes besides its name and value: the gap between them.
const ROW_CHROME = 4

const toned = (ui: Ui, spec: { text: string; tone?: UsageTone; bold?: boolean }) => {
  const { Text } = ui
  const color = terminalColor(spec.tone ?? 'neutral')

  return color === undefined ? <Text bold={spec.bold === true} wrap="wrap">{spec.text}</Text> : <Text bold={spec.bold === true} color={color} wrap="wrap">{spec.text}</Text>
}

/** A fold's button (plain and dim, its label fixed) and the open/shut mark right after it, as text. */
export function foldHead(ui: Ui, spec: { id: string; folds: Folds }) {
  const { Box, Button, Text } = ui
  const isOpen = spec.folds.open.includes(spec.id)

  return (
    <Box key={`fold-row-${spec.id}`} flexDirection="row" alignItems="center">
      <Button key={`fold-${spec.id}`} label={pageWords().details} plain dimColor onPress={() => spec.folds.fold(spec.id)} />
      <Text dimColor>{isOpen ? OPEN : SHUT}</Text>
    </Box>
  )
}

function commandsTree(ui: Ui, spec: { id: string; row: UsageRow; folds: Folds }) {
  const { Box, Button, Text } = ui
  const commands = spec.row.commands ?? []
  if (commands.length === 0) return null

  return (
    <Box key={`commands-${spec.id}`} flexDirection="column" rowGap={1}>
      <Text dimColor wrap="wrap">{pageWords().toChange}</Text>
      {commands.map((command, index) => (
        <Box key={`command-${spec.id}-${index}`} flexDirection="column">
          <Text dimColor wrap="wrap">{command.says}</Text>
          <Box flexDirection="row" columnGap={1} alignItems="center">
            <Button key={`copy-${spec.id}-${index}`} label={pageWords().copy} variant="secondary" onPress={(press: unknown) => spec.folds.copy(command.text, press)} />
            <Text>{command.text}</Text>
          </Box>
        </Box>
      ))}
    </Box>
  )
}

/** A fold of plain lines under its "Details" button: the details show only while it is open. */
export function detailsFold(ui: Ui, spec: { id: string; details: readonly string[]; folds: Folds; row?: UsageRow }) {
  const { Box, Text } = ui
  const hasCommands = (spec.row?.commands ?? []).length > 0
  if (spec.details.length === 0 && !hasCommands) return null
  const isOpen = spec.folds.open.includes(spec.id)

  return (
    <Box key={`details-${spec.id}`} flexDirection="column" rowGap={1}>
      {foldHead(ui, { id: spec.id, folds: spec.folds })}
      {isOpen && spec.details.length > 0 && (
        <Box flexDirection="column">
          {spec.details.map((line, index) => <Text key={`detail-${spec.id}-${index}`} dimColor wrap="wrap">{line}</Text>)}
        </Box>
      )}
      {isOpen && spec.row !== undefined && commandsTree(ui, { id: spec.id, row: spec.row, folds: spec.folds })}
    </Box>
  )
}

/** One row; `id` is its fold's, unique on the page (sections.tsx prefixes a mod's rows with its section). */
export function rowTree(ui: Ui, spec: { id: string; row: UsageRow; folds: Folds }) {
  const { Box, Text } = ui
  const { row, folds } = spec
  const name = <Text bold>{row.name}</Text>
  const value = toned(ui, { text: row.value, tone: row.tone, bold: true })
  // A long value under its name reads better in a narrow pane than one squeezed to the right edge in three lines.
  const isBeside = row.name.length + row.value.length + ROW_CHROME <= folds.columns

  return (
    <Box key={`row-${spec.id}`} flexDirection="column">
      {isBeside ? (
        <Box flexDirection="row" justifyContent="space-between" columnGap={2}>
          {name}
          {value}
        </Box>
      ) : (
        <Box flexDirection="column">
          {name}
          {value}
        </Box>
      )}
      {row.note !== undefined && row.note !== '' && <Text wrap="wrap">{row.note}</Text>}
      <Text dimColor wrap="wrap">{row.hint}</Text>
      {detailsFold(ui, { id: spec.id, details: row.details ?? [], folds, row })}
    </Box>
  )
}

/** The allowance's verdict, one sentence in its tone: the page's answer, so it stands over the meters it is read from. */
export const verdictLine = (ui: Ui, spec: { text: string; tone: UsageTone }) => toned(ui, { ...spec, bold: true })

/** When each window refills, and the details of the pace folded under it. */
export function refillsTree(ui: Ui, spec: { id: string; resets: readonly string[]; details: readonly string[]; folds: Folds }) {
  const { Box, Text } = ui

  return (
    <Box key={`refills-${spec.id}`} flexDirection="column">
      {spec.resets.map((line, index) => <Text key={`reset-${spec.id}-${index}`} dimColor wrap="wrap">{line}</Text>)}
      {detailsFold(ui, { id: spec.id, details: spec.details, folds: spec.folds })}
    </Box>
  )
}

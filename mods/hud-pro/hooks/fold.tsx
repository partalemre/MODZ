import type { Ui } from './line'
import { pageWords } from './page-words'
import { terminalColor } from './theme'
import type { UsageRow, UsageTone } from '../types'

// The Usage view's rows: one line each, the name and its state as a value, then a dim line of what it is for. A row
// with more to say folds it: its name is a button whose label never changes between draws (DESIGN §0.5b), the fold's
// state is the ▸/▾ beside it, and inside are the details and, each on its own line, a command to copy.

export type Folds = {
  // The pane's width in columns: a row's value stands beside its name only where both fit.
  columns: number
  open: readonly string[]
  fold: (id: string) => void
  copy: (text: string, press: unknown) => void
}

const OPEN = '▾'
const SHUT = '▸'
// What a row's line takes besides its name and value: the button's inset, the mark and the gaps.
const ROW_CHROME = 10

const toned = (ui: Ui, spec: { text: string; tone?: UsageTone; bold?: boolean }) => {
  const { Text } = ui
  const color = terminalColor(spec.tone ?? 'neutral')

  return color === undefined ? <Text bold={spec.bold === true} wrap="wrap">{spec.text}</Text> : <Text bold={spec.bold === true} color={color} wrap="wrap">{spec.text}</Text>
}

/** A fold's heading: the button (plain, its label fixed) and the open/shut mark as text beside it. */
export function foldHead(ui: Ui, spec: { id: string; name: string; folds: Folds; isDim?: boolean }) {
  const { Box, Button, Text } = ui
  const isOpen = spec.folds.open.includes(spec.id)
  const look = spec.isDim === true ? { plain: true, dimColor: true } : { plain: true }

  return (
    <Box key={`fold-row-${spec.id}`} flexDirection="row" columnGap={1} alignItems="center">
      <Button key={`fold-${spec.id}`} label={spec.name} {...look} onPress={() => spec.folds.fold(spec.id)} />
      <Text dimColor>{isOpen ? OPEN : SHUT}</Text>
    </Box>
  )
}

function commandsTree(ui: Ui, row: UsageRow, folds: Folds) {
  const { Box, Button, Text } = ui
  const commands = row.commands ?? []
  if (commands.length === 0) return null

  return (
    <Box key={`commands-${row.id}`} flexDirection="column" marginTop={1}>
      <Text dimColor wrap="wrap">{pageWords().toChange}</Text>
      {commands.map((command, index) => (
        <Box key={`command-${row.id}-${index}`} flexDirection="column" marginTop={1}>
          <Text dimColor wrap="wrap">{command.says}</Text>
          <Box flexDirection="row" columnGap={1} alignItems="center">
            <Button key={`copy-${row.id}-${index}`} label={pageWords().copy} variant="secondary" onPress={(press: unknown) => folds.copy(command.text, press)} />
            <Text>{command.text}</Text>
          </Box>
        </Box>
      ))}
    </Box>
  )
}

const hasFold = (row: UsageRow): boolean => (row.details ?? []).length > 0 || (row.commands ?? []).length > 0

export function rowTree(ui: Ui, row: UsageRow, folds: Folds) {
  const { Box, Text } = ui
  const isOpen = hasFold(row) && folds.open.includes(row.id)
  const name = hasFold(row) ? foldHead(ui, { id: row.id, name: row.name, folds }) : <Text bold>{row.name}</Text>
  const value = toned(ui, { text: row.value, tone: row.tone, bold: true })
  // A long value under its name reads better in a narrow pane than one squeezed to the right edge in three lines.
  const isBeside = row.name.length + row.value.length + ROW_CHROME <= folds.columns

  return (
    <Box key={`row-${row.id}`} flexDirection="column" marginTop={1}>
      {isBeside ? (
        <Box flexDirection="row" justifyContent="space-between" alignItems="center" columnGap={2}>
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
      {isOpen && (row.details ?? []).length > 0 && (
        <Box key={`details-${row.id}`} flexDirection="column" marginTop={1}>
          {(row.details ?? []).map((line, index) => <Text key={`detail-${row.id}-${index}`} dimColor wrap="wrap">{line}</Text>)}
        </Box>
      )}
      {isOpen && commandsTree(ui, row, folds)}
    </Box>
  )
}

/** A block's verdict: one sentence in its tone, the details folded under a fixed "Details" button. */
export function verdictTree(ui: Ui, spec: { id: string; text: string; tone: UsageTone; details: readonly string[]; folds: Folds }) {
  const { Box, Text } = ui
  const isOpen = spec.folds.open.includes(spec.id)

  return (
    <Box key={`verdict-${spec.id}`} flexDirection="column">
      {toned(ui, { text: spec.text, tone: spec.tone })}
      {spec.details.length > 0 && foldHead(ui, { id: spec.id, name: pageWords().details, folds: spec.folds, isDim: true })}
      {isOpen && spec.details.map((line, index) => <Text key={`detail-${spec.id}-${index}`} dimColor wrap="wrap">{line}</Text>)}
    </Box>
  )
}

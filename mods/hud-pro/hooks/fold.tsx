import type { Ui } from './line'
import { pageWords } from './page-words'
import { terminalColor } from './theme'
import type { UsageRow, UsageTone } from '../types'

// The Usage view's rows and folds. A shut row is one line: its name, which is the fold's button and never changes
// between draws (DESIGN §0.5b), its open/shut mark as text right after it, and its state as a value. Open, it says what
// it is for, its details and, each on its own line, a command to copy. A row that warns says why while shut too.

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
// What a row's first line takes besides its name and value: the mark and the gap between them.
const ROW_CHROME = 4

const toned = (ui: Ui, spec: { text: string; tone?: UsageTone; bold?: boolean }) => {
  const { Text } = ui
  const color = terminalColor(spec.tone ?? 'neutral')

  return color === undefined ? <Text bold={spec.bold === true} wrap="wrap">{spec.text}</Text> : <Text bold={spec.bold === true} color={color} wrap="wrap">{spec.text}</Text>
}

/** A fold's button (plain, its label fixed: "Details", dim, unless it is a row's name) and the open/shut mark right after it, as text. */
export function foldHead(ui: Ui, spec: { id: string; folds: Folds; name?: string }) {
  const { Box, Button, Text } = ui
  const isOpen = spec.folds.open.includes(spec.id)

  return (
    <Box key={`fold-row-${spec.id}`} flexDirection="row" alignItems="center">
      <Button key={`fold-${spec.id}`} label={spec.name ?? pageWords().details} plain dimColor={spec.name === undefined} onPress={() => spec.folds.fold(spec.id)} />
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

const dimLines = (ui: Ui, id: string, lines: readonly string[]) => {
  const { Box, Text } = ui

  return lines.length === 0 ? null : <Box flexDirection="column">{lines.map((line, index) => <Text key={`detail-${id}-${index}`} dimColor wrap="wrap">{line}</Text>)}</Box>
}

/** A fold of plain lines under its "Details" button: the details show only while it is open. */
export function detailsFold(ui: Ui, spec: { id: string; details: readonly string[]; folds: Folds }) {
  const { Box } = ui
  if (spec.details.length === 0) return null
  const isOpen = spec.folds.open.includes(spec.id)

  return (
    <Box key={`details-${spec.id}`} flexDirection="column" rowGap={1}>
      {foldHead(ui, { id: spec.id, folds: spec.folds })}
      {isOpen && dimLines(ui, spec.id, spec.details)}
    </Box>
  )
}

/** Whether a row shows all it has: its fold is open, or a command led the page with its section. */
export const isRowOpen = (spec: { id: string; folds: Folds; isLed?: boolean }): boolean => spec.isLed === true || spec.folds.open.includes(spec.id)

/** One row; `id` is its fold's, unique on the page (sections.tsx prefixes a mod's rows with its section). The row a
 *  command led with has no fold: it stands open. */
export function rowTree(ui: Ui, spec: { id: string; row: UsageRow; folds: Folds; isLed?: boolean }) {
  const { Box, Text } = ui
  const { id, row, folds } = spec
  const isOpen = isRowOpen(spec)
  const name = spec.isLed === true ? <Text bold>{row.name}</Text> : foldHead(ui, { id, folds, name: row.name })
  const value = toned(ui, { text: row.value, tone: row.tone, bold: true })
  // A long value under its name reads better in a narrow pane than one squeezed to the right edge in three lines.
  const isBeside = row.name.length + row.value.length + ROW_CHROME <= folds.columns
  const hasNote = row.note !== undefined && row.note !== '' && (isOpen || (row.tone ?? 'neutral') !== 'neutral')

  return (
    <Box key={`row-${id}`} flexDirection="column">
      <Box flexDirection={isBeside ? 'row' : 'column'} {...(isBeside ? { justifyContent: 'space-between', alignItems: 'center', columnGap: 2 } : {})}>
        {name}
        {value}
      </Box>
      {hasNote && <Text wrap="wrap">{row.note}</Text>}
      {isOpen && (
        <Box flexDirection="column" rowGap={1} marginBottom={1}>
          <Text dimColor wrap="wrap">{row.hint}</Text>
          {dimLines(ui, id, row.details ?? [])}
          {commandsTree(ui, { id, row, folds })}
        </Box>
      )}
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

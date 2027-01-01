import { isRowOpen, rowTree } from './fold'
import type { Folds } from './fold'
import type { Ui } from './line'
import { terminalColor } from './theme'
import type { UsageRow, UsageSection } from '../types'

// The Usage pane's sections below the allowance, the memory and the cost: whatever session-budget, cache-tax and
// effort-router publish. The same Box/Text tree on both surfaces: a section's rows (fold.tsx) when it gives any that
// are well formed, else its title in its tone and its lines; its buttons after the lines, or with the rows once one is open.

export type SectionsView = { sections: readonly UsageSection[]; press: (section: string, action: string) => void; folds: Folds }

// The order the pane lists them in, whatever order they reported in; a section this mod does not know goes last.
const ORDER = ['budget', 'cache', 'effort']

const rankOf = (section: UsageSection): number => {
  const rank = ORDER.indexOf(section.id)

  return rank === -1 ? ORDER.length : rank
}

const TONES: readonly unknown[] = ['neutral', 'warn', 'danger']
const isText = (value: unknown): value is string => typeof value === 'string'
const isNamed = (value: unknown): value is string => isText(value) && value.trim() !== ''
const isTexts = (value: unknown): boolean => value === undefined || (Array.isArray(value) && value.every(isText))

// A row drawn as another mod gave it: an id and a name (a fold's button and its key need both), its state, its use.
function isRow(value: unknown): value is UsageRow {
  if (typeof value !== 'object' || value === null) return false
  const row = value as Partial<Record<keyof UsageRow, unknown>>
  const commands = row.commands ?? []
  const isCommand = (command: unknown) => typeof command === 'object' && command !== null && isNamed((command as { text?: unknown }).text) && isText((command as { says?: unknown }).says)
  const hasTone = row.tone === undefined || TONES.includes(row.tone)

  return isNamed(row.id) && isNamed(row.name) && isText(row.value) && isText(row.hint) && hasTone && (row.note === undefined || isText(row.note)) && isTexts(row.details) && Array.isArray(commands) && commands.every(isCommand)
}

/** The rows of a section that are well formed: one bad row is left out, never the section with it. */
export const rowsOf = (section: UsageSection): UsageRow[] => (Array.isArray(section.rows) ? section.rows.filter(isRow) : [])

// Another mod's value, checked before it is drawn: a title, lines of text, a known tone, and buttons with labels.
// Its rows are checked one by one when drawn (rowsOf), so an odd row cannot hide the section's lines.
export function isSection(value: unknown): value is UsageSection {
  if (typeof value !== 'object' || value === null) return false
  const section = value as Partial<Record<keyof UsageSection, unknown>>
  const actions = section.actions ?? []
  const isAction = (action: unknown) => typeof action === 'object' && action !== null && isText((action as { id?: unknown }).id) && isNamed((action as { label?: unknown }).label)

  return isNamed(section.id) && isText(section.title) && Array.isArray(section.lines) && section.lines.every(isText) && TONES.includes(section.tone) && Array.isArray(actions) && actions.every(isAction)
}

export const ordered = (sections: readonly UsageSection[]): UsageSection[] => [...sections].sort((a, b) => rankOf(a) - rankOf(b))

function actionsRow(ui: Ui, section: UsageSection, press: SectionsView['press']) {
  const { Box, Button } = ui
  const actions = section.actions ?? []
  if (actions.length === 0) return null

  return (
    <Box key={`usage-${section.id}-actions`} flexDirection="row" columnGap={1}>
      {actions.map(action => (
        <Button
          key={`usage-${section.id}-${action.id}`}
          label={action.label}
          variant={action.isOn === true ? 'primary' : 'secondary'}
          onPress={() => press(section.id, action.id)}
        />
      ))}
    </Box>
  )
}

// A row's fold is keyed by its section, so another mod's "pace" or "cost" row can never open with this mod's own.
export const foldIdOf = (section: UsageSection, row: UsageRow): string => (row.id === section.id ? section.id : `${section.id}-${row.id}`)

function linesTree(ui: Ui, section: UsageSection) {
  const { Box, Text } = ui
  const color = terminalColor(section.tone)

  return (
    <Box flexDirection="column">
      {color === undefined ? <Text bold>{section.title}</Text> : <Text bold color={color}>{section.title}</Text>}
      {section.lines.map((line, index) => (
        <Text key={`usage-${section.id}-${index}`} dimColor={section.isEmpty === true || index > 0} wrap="wrap">
          {line}
        </Text>
      ))}
    </Box>
  )
}

export function sectionTree(ui: Ui, section: UsageSection, view: Pick<SectionsView, 'press' | 'folds'>, isLed = false) {
  const { Box } = ui
  const rows = rowsOf(section).map(row => ({ id: foldIdOf(section, row), row, folds: view.folds, isLed }))
  const hasActions = rows.length === 0 || rows.some(isRowOpen)

  return (
    <Box key={`usage-${section.id}`} flexDirection="column">
      {rows.length === 0 ? linesTree(ui, section) : rows.map(row => rowTree(ui, row))}
      {hasActions && actionsRow(ui, section, view.press)}
    </Box>
  )
}

export function sectionsTree(ui: Ui, view: SectionsView) {
  const { Box } = ui

  return <Box flexDirection="column">{ordered(view.sections).map(section => sectionTree(ui, section, view))}</Box>
}

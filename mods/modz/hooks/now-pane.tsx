// The hub's "Now" area on the terminal (now.ts): a mod's own row, moved up from its section (the same keys, so it is
// the same row to a press), then its live lines as text under it; what needs the person follows under its own
// heading. The desktop draws the area in hub-desk.tsx.
import type { HubTone } from '../types'
import type { HubRow } from './hub'
import { GLYPH } from './kit/icons'
import type { NowLine, NowRow } from './now'
import { hubWords } from './words'

// The resolved element table of the surface that draws the pane.
type Ui = Record<string, any>

// A mod's lines, the last saying how many more it has than the lines show.
const linesOf = (item: NowRow): NowLine[] => (item.more > 0 ? [...item.lines, { label: hubWords().more(item.more), value: '' }] : item.lines)

// The words plain unless failing; the glyph lit only for live, warn or bad.
export const GLYPH_COLOR: Partial<Record<HubTone, string>> = { live: 'claude', warn: 'warning', bad: 'error' }

export function detailText(ui: Ui, tone: HubTone, detail: string) {
  const { Text } = ui

  return tone === 'bad' ? <Text color="error" wrap="truncate">{detail}</Text> : <Text dimColor wrap="truncate">{detail}</Text>
}

function terminalGroup(ui: Ui, item: NowRow, button: (row: HubRow) => unknown) {
  const { Box, Text } = ui
  const { entry, card } = item.row
  const tone = card?.tone ?? 'idle'
  const color = GLYPH_COLOR[tone]

  return (
    <Box key={`row-${entry.pane}`} flexDirection="column">
      <Box flexDirection="row" columnGap={1}>
        {color === undefined ? <Text dimColor>{GLYPH[entry.icon]}</Text> : <Text color={color}>{GLYPH[entry.icon]}</Text>}
        <Text bold>{entry.title}</Text>
        {detailText(ui, tone, card?.detail ?? '')}
        <Box flexGrow={1} />
        {button(item.row)}
      </Box>
      {linesOf(item).map((line, i) => (
        <Box key={`now-${entry.pane}-${i}`} flexDirection="row" columnGap={1} paddingLeft={2}>
          <Text wrap="truncate">{line.label}</Text>
          <Box flexGrow={1} />
          <Text dimColor>{line.value}</Text>
        </Box>
      ))}
    </Box>
  )
}

// `button`: the row's own "Open" with its digit, as the hub's rows have it.
export function nowTerminal(ui: Ui, now: NowRow[], button: (row: HubRow) => unknown) {
  if (now.length === 0) return null
  const { Box, Text } = ui
  const running = now.filter(item => !item.needsYou)
  const waiting = now.filter(item => item.needsYou)

  return [
    running.length === 0 ? null : (
      <Box key="now" flexDirection="column">
        <Text bold dimColor>{hubWords().now}</Text>
        {running.map(item => terminalGroup(ui, item, button))}
      </Box>
    ),
    waiting.length === 0 ? null : (
      <Box key="needs-you" flexDirection="column">
        <Text bold dimColor>{hubWords().attention}</Text>
        {waiting.map(item => terminalGroup(ui, item, button))}
      </Box>
    ),
  ]
}

// The hub's "Now" area on the terminal (now.ts): a mod's own row, moved up from its section (the same keys, so it is
// the same row to a press), then its live lines as text under it; what needs the person stands first under its own
// heading. The desktop draws the area in hub-desk.tsx.
import type { HubTone } from '../types'
import type { HubRow } from './hub'
import { GLYPH } from './kit/icons'
import type { RoleName } from './theme'
import type { NowLine, NowRow } from './now'
import { hubWords } from './words'

// The resolved element table of the surface that draws the pane.
type Ui = Record<string, any>

// A mod's lines, the last saying how many more it has than the lines show.
const linesOf = (item: NowRow): NowLine[] => (item.more > 0 ? [...item.lines, { label: hubWords().more(item.more), value: '' }] : item.lines)

// The words plain unless failing. The glyph wears its mod's kind colour (rule C), as the desktop's mark does;
// amber or red take over while the mod waits or fails.
const ROLE_KEY: Record<RoleName, string> = {
  read: 'suggestion', edit: 'claude', run: 'permission', search: 'suggestion', ok: 'success', warn: 'warning', danger: 'error', plan: 'merged',
}
const ALARM_KEY: Partial<Record<HubTone, string>> = { warn: 'warning', bad: 'error' }

export function glyphColor(row: HubRow): string {
  const card = row.card
  const alarm = card === null || card.detail === '' ? undefined : ALARM_KEY[card.tone]

  return alarm ?? ROLE_KEY[row.entry.role]
}

export function detailText(ui: Ui, tone: HubTone, detail: string) {
  const { Text } = ui

  return tone === 'bad' ? <Text color="error" wrap="truncate">{detail}</Text> : <Text dimColor wrap="truncate">{detail}</Text>
}

function terminalGroup(ui: Ui, item: NowRow, button: (row: HubRow) => unknown) {
  const { Box, Text } = ui
  const { entry, card } = item.row
  const tone = card?.tone ?? 'idle'

  return (
    <Box key={`row-${entry.pane}`} flexDirection="column">
      <Box flexDirection="row" columnGap={1}>
        <Text color={glyphColor(item.row)}>{GLYPH[entry.icon]}</Text>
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
    waiting.length === 0 ? null : (
      <Box key="needs-you" flexDirection="column">
        <Text bold dimColor>{hubWords().attention}</Text>
        {waiting.map(item => terminalGroup(ui, item, button))}
      </Box>
    ),
    running.length === 0 ? null : (
      <Box key="now" flexDirection="column">
        <Text bold dimColor>{hubWords().now}</Text>
        {running.map(item => terminalGroup(ui, item, button))}
      </Box>
    ),
  ]
}

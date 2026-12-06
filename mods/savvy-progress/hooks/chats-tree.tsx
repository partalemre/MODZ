import type { OtherAgent, OtherChat } from '../types'
import { crewedOf, quietOf, waitingOf } from './chats'
import { fmtCost } from './format'
import { t } from './i18n'
import type { Ui } from './rows'
import { sectionHead } from './sections'
import type { Layout } from './sections'
import { toggleTree } from './toggle'

// The other chats on this machine, in the Agents pane, as native text on both surfaces. Those waiting on the person
// come at the very top, and only while one waits; the rest wait folded under one row at the foot, there only when
// there are any, so the pane stays calm.

/** The card names this many waiting chats; the rest are "+2 more". */
export const MAX_WAITING_ROWS = 3
const MINUTES_PER_HOUR = 60

/** "3 min", "1 h"; nothing under a minute, so a fresh wait reads "waiting". */
export const spanOf = (minutes: number): string => {
  const s = t()
  if (minutes >= MINUTES_PER_HOUR) return s.hours(Math.floor(minutes / MINUTES_PER_HOUR))
  return minutes >= 1 ? s.minutes(minutes) : ''
}

// A long title wraps on the desktop; the terminal keeps one line a chat.
const wrapOf = (layout: Layout): string => (layout.isDesktop ? 'wrap' : 'truncate-end')

/** The waiting chats, or nothing while no other chat waits. */
export function waitingTree(ui: Ui, chats: OtherChat[], layout: Layout) {
  const { Box, Text } = ui
  const s = t().chats
  const waiting = waitingOf(chats)
  if (!waiting.length) return null
  const shown = waiting.slice(0, MAX_WAITING_ROWS)
  const rest = waiting.length - shown.length
  return (
    <Box key="chats-waiting" flexDirection="column">
      {sectionHead(ui, s.waitingTitle)}
      {shown.map(chat => (
        <Text key={`wait-${chat.id}`} wrap={wrapOf(layout)}>
          <Text bold>{chat.project}</Text>
          <Text dimColor>{` · ${chat.title || s.untitled} · `}</Text>
          <Text color="warning">{s.waiting(spanOf(chat.minutes))}</Text>
        </Text>
      ))}
      {rest > 0 && <Text dimColor>{s.more(rest)}</Text>}
    </Box>
  )
}

const agentLine = (agent: OtherAgent): string =>
  [agent.name, agent.title, spanOf(agent.minutes), agent.costUsd > 0 ? `≈${fmtCost(agent.costUsd)}` : ''].filter(Boolean).join(' · ')

/** The agents running in the other chats, under their chat; nothing when none. Read-only: each answers to its own session. */
export function crewTree(ui: Ui, chats: OtherChat[], layout: Layout) {
  const { Box, Text } = ui
  const s = t().chats
  const crewed = crewedOf(chats)
  if (!crewed.length) return null
  return (
    <Box key="chats-crew" flexDirection="column">
      {sectionHead(ui, s.agentsTitle)}
      {crewed.map(chat => (
        <Box key={`crew-${chat.id}`} flexDirection="column">
          <Text wrap={wrapOf(layout)}><Text bold>{chat.project}</Text><Text dimColor>{` · ${chat.title || s.untitled}`}</Text></Text>
          {chat.agents?.map(agent => <Text key={`crew-${chat.id}-${agent.id}`} dimColor wrap={wrapOf(layout)}>{`  ${agentLine(agent)}`}</Text>)}
        </Box>
      ))}
    </Box>
  )
}

export type QuietView = { chats: OtherChat[]; layout: Layout; isOpen: boolean; onToggle: () => void }

/**
 * The working and idle chats under "Other chats"; nothing when none. The working ones always show, as the desktop
 * hands work to side sessions rather than agents; the idle ones stay folded until the person opens the row.
 */
export function quietTree(ui: Ui, view: QuietView) {
  const { Box, Text } = ui
  const s = t().chats
  // A chat with agents already stands above, with them.
  const quiet = quietOf(view.chats).filter(chat => !chat.agents?.length)
  if (!quiet.length) return null
  const shown = view.isOpen ? quiet : quiet.filter(chat => chat.state === 'working')
  return (
    <Box key="chats-quiet" flexDirection="column">
      {toggleTree(ui, { key: 'chats', label: s.title, isOpen: view.isOpen, note: String(quiet.length), onPress: view.onToggle })}
      {shown.map(chat => (
        <Text key={`chat-${chat.id}`} wrap={wrapOf(view.layout)}>
          <Text bold>{chat.project}</Text>
          <Text dimColor>{` · ${chat.title || s.untitled} · ${chat.state === 'working' ? spanOf(chat.minutes) || s.states.working : s.states.idle}`}</Text>
        </Text>
      ))}
    </Box>
  )
}

import { agoText } from './format'
import { groupLabel } from './view'
import type { PaneView, Ui } from './view'
import { words } from './words'
import type { Chat, Project } from '../types'

// The project's latest chats, one line each: the title opens the chat, when it last worked stands beside it. Their
// step lists stay in the chats themselves: here they made a wall of text.

const CHATS_SHOWN = 4

function chatRow(ui: Ui, view: PaneView, chat: Chat) {
  const { Box, Button, Text } = ui
  const say = words()
  const key = `chat:${chat.id}`
  // The age sits in a Text: a desktop replays a press after waking only onto a button whose label did not change.
  return (
    <Box key={key} flexDirection="row" columnGap={1} alignItems="center">
      <Box key="title" flexDirection="row" flexShrink={1} minWidth={0}>
        <Button key={`${key}:b`} label={chat.title || say.untitled} plain onPress={() => view.acts.openChat(chat.id)} />
      </Box>
      {chat.isLive
        ? <Text key="when" color="claude">{say.liveNow}</Text>
        : <Text key="when" dimColor>{agoText(Date.parse(chat.last) || 0, view.nowMs)}</Text>}
    </Box>
  )
}

export function chatsBlock(ui: Ui, view: PaneView, project: Project) {
  const { Box } = ui
  const chats = (project.chats ?? []).slice(0, CHATS_SHOWN)
  if (chats.length === 0) return null

  return (
    <Box key="chats" flexDirection="column" gap={1}>
      {groupLabel(ui, view, words().latestChats)}
      <Box key="body" flexDirection="column" alignItems="flex-start">{chats.map(chat => chatRow(ui, view, chat))}</Box>
    </Box>
  )
}

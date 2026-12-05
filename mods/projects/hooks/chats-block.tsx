import { chatTotals, openSteps } from './chats'
import { agoText } from './format'
import { flush, groupLabel } from './view'
import type { PaneView, Ui } from './view'
import { words } from './words'
import type { Chat, Project, TaskItem } from '../types'

// A project's chats in one place: what their step lists add up to, the steps still open across them, and each chat
// with its own lists. Counts only what the chats ticked; nothing here feeds the project percent.

const CHATS_SHOWN = 6
const OPEN_SHOWN = 8
const FOLD = { chats: 'chats', open: 'chats-open' }
export const chatKey = (chat: Chat): string => `chat:${chat.id}`

const mark = (status: string): string => (status === 'completed' ? '✓' : status === 'in_progress' ? '●' : '○')
const titleOf = (chat: Chat): string => chat.title || words().untitled

// One label whether open or shut (a desktop replays a press after waking only onto an unchanged label); the state is
// the arrow beside it, as in detail.tsx.
const fold = (ui: Ui, view: PaneView, spec: { name: string; label: string }) => {
  const { Box, Button, Text } = ui
  const isOpen = view.unfolded.includes(spec.name)

  return flush(
    ui,
    `fold:${spec.name}:row`,
    <Box flexDirection="row" columnGap={1} alignItems="center">
      <Button key={`fold:${spec.name}`} label={spec.label} plain dimColor onPress={() => view.acts.toggleFold(spec.name)} />
      <Text dimColor>{isOpen ? '▾' : '▸'}</Text>
    </Box>,
  )
}

const stepLines = (ui: Ui, key: string, tasks: readonly TaskItem[]) => {
  const { Text } = ui

  return tasks.map((task, index) => <Text key={`${key}:${index}`} dimColor={task.status === 'completed'}>{mark(task.status)} {task.subject}</Text>)
}

function chatRow(ui: Ui, view: PaneView, chat: Chat) {
  const { Box, Button, Text } = ui
  const say = words()
  const key = chatKey(chat)
  const isOpen = view.openPlan === key
  const done = chat.tasks.filter(task => task.status === 'completed').length
  const count = chat.tasks.length > 0 ? `${done}/${chat.tasks.length}` : say.noSteps
  const age = chat.isLive ? say.live : agoText(Date.parse(chat.last) || 0, view.nowMs)
  // The title opens the chat itself; "Steps" unfolds them here, its arrow beside it. The count, age and arrow sit in
  // Texts: a desktop replays a press after waking only onto a button whose label did not change (kit/press.tsx).
  return (
    <Box key={key} flexDirection="column" alignItems="flex-start">
      <Box key={`${key}:row`} flexDirection="row" gap={1} alignItems="center">
        <Button key={`${key}:b`} label={titleOf(chat)} plain onPress={() => view.acts.openChat(chat.id)} />
        <Text key={`${key}:meta`} dimColor>{`${count} · ${age}`}</Text>
        <Button key={`${key}:steps`} label={say.steps} plain dimColor onPress={() => view.acts.togglePlan(key)} />
        <Text key={`${key}:arrow`} dimColor>{isOpen ? '▾' : '▸'}</Text>
      </Box>
      {isOpen ? chat.earlier.map((list, index) => (
        <Box key={`${key}:e${index}`} flexDirection="column">
          <Text key="label" dimColor>{say.earlierList}</Text>
          {stepLines(ui, `${key}:e${index}`, list)}
        </Box>
      )) : null}
      {isOpen ? stepLines(ui, `${key}:now`, chat.tasks) : null}
      {isOpen && chat.recap !== '' ? <Text key={`${key}:recap`} dimColor>{chat.recap}</Text> : null}
    </Box>
  )
}

function openBlock(ui: Ui, view: PaneView, chats: readonly Chat[]) {
  const { Box, Text } = ui
  const say = words()
  const open = openSteps(chats)
  if (open.length === 0) return null
  const isAll = view.unfolded.includes(FOLD.open)
  const shown = isAll ? open : open.slice(0, OPEN_SHOWN)

  return (
    <Box key="open" flexDirection="column" alignItems="flex-start">
      <Text key="label" bold>{say.openSteps(open.length)}</Text>
      {shown.map((step, index) => (
        <Text key={`o${index}`} color={step.isUnderWay ? 'claude' : undefined}>
          {step.isUnderWay ? '●' : '○'} {step.subject} <Text dimColor>· {titleOf(step.chat)} · {step.isUnderWay ? say.underWay : say.leftOpen}</Text>
        </Text>
      ))}
      {open.length > OPEN_SHOWN ? fold(ui, view, { name: FOLD.open, label: say.allOpen }) : null}
    </Box>
  )
}

export function chatsBlock(ui: Ui, view: PaneView, project: Project) {
  const { Box, Text } = ui
  const say = words()
  const chats = project.chats ?? []
  const totals = chatTotals(chats)
  const isAll = view.unfolded.includes(FOLD.chats)
  const shown = isAll ? chats : chats.slice(0, CHATS_SHOWN)
  const body = chats.length === 0
    ? [<Text key="none" dimColor>{say.noChats}</Text>]
    : [
        <Box key="sum" flexDirection="column">
          <Text key="line">{say.chatsSum(totals.chats, totals.done, totals.steps)}</Text>
          <Text key="how" dimColor>{say.chatsHow}</Text>
          <Text key="press" dimColor>{say.chatsPress}</Text>
        </Box>,
        openBlock(ui, view, chats),
        <Box key="rows" flexDirection="column" alignItems="flex-start">{shown.map(chat => chatRow(ui, view, chat))}</Box>,
        chats.length > CHATS_SHOWN ? fold(ui, view, { name: FOLD.chats, label: say.allChats }) : null,
      ]

  return (
    <Box key="chats" flexDirection="column" gap={1}>
      {groupLabel(ui, view, say.chats(chats.length))}
      <Box key="body" flexDirection="column" gap={1} alignItems="flex-start">{body}</Box>
    </Box>
  )
}

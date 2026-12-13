import { chatsBlock } from './chats-block'
import { agoText, shortPath } from './format'
import { moreBlock } from './more-block'
import { answerBlock, nextBlock, pageButton, waitingBlock } from './requests-block'
import { headerPic } from './svg-detail'
import { flush, FOLD, foldButton, groupLabel, rowWidth } from './view'
import type { PaneView, Ui } from './view'
import { words } from './words'
import type { Project } from '../types'

// One project, in the owner's four questions: what he asked and how much is done (the answer), what waits for his
// look, what comes next; then what changed lately and the latest chats. Everything else sits in one fold, shut.
// Words stay plain Text so they wrap and can be selected; the drawings are for state and alignment.

const LOG_SHOWN = 5

function headBlock(ui: Ui, view: PaneView, project: Project) {
  const { Box, Svg, Text } = ui
  const path = shortPath(project.root, view.homeDir)
  if (!view.isText) return <Svg key="head" {...view.motion.pic(`head:${project.root}`, headerPic(project, { width: rowWidth(view.columns), path }))} />

  return (
    <Box key="head" flexDirection="column">
      <Text bold>{project.name}{project.isLive ? <Text color="claude">{` · ${words().liveNow}`}</Text> : ''}</Text>
      <Text dimColor>{path}</Text>
    </Box>
  )
}

// The latest work that reached the main copy, newest first; left out when the history could not be read.
function logBlock(ui: Ui, view: PaneView, project: Project) {
  const { Box, Text } = ui
  const log = project.log ?? []
  if (log.length === 0) return null

  return (
    <Box key="log" flexDirection="column" gap={1}>
      {groupLabel(ui, view, words().log)}
      <Box key="body" flexDirection="column">
        {log.slice(0, LOG_SHOWN).map((row, index) => <Text key={`l${index}`} maxLines={2}><Text dimColor>{agoText(row.at, view.nowMs)} · </Text>{row.subject}</Text>)}
      </Box>
    </Box>
  )
}

export function detailPane(ui: Ui, view: PaneView, project: Project) {
  const { Box, Text, Button } = ui
  const say = words()
  const isOpen = view.unfolded.includes(FOLD.details)

  return (
    <Box flexDirection="column" gap={3} alignItems="stretch">
      {view.error === '' ? null : <Text key="err" color="error">{view.error}</Text>}
      <Box key="top" flexDirection="column" gap={1}>
        {flush(ui, 'back-row', <Button key="back" label={say.back} plain dimColor onPress={() => view.acts.select('')} />)}
        {headBlock(ui, view, project)}
      </Box>
      {answerBlock(ui, view, project)}
      {pageButton(ui, project.root)}
      {waitingBlock(ui, view, project)}
      {nextBlock(ui, view, project)}
      {logBlock(ui, view, project)}
      {chatsBlock(ui, view, project)}
      <Box key="fold" flexDirection="column" gap={2}>
        {foldButton(ui, view, { name: FOLD.details, label: say.detailFold })}
        {isOpen ? moreBlock(ui, view, project) : null}
      </Box>
    </Box>
  )
}

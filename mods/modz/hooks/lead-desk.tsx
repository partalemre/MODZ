// The top of the hub on the desktop: the panel's one sentence (lead.ts) with the plan's bar under it, and, the first
// time the panel is opened, a short card saying what the panel is for.
import { chatLink } from '../../projects/hooks/chats'
import type { HubView } from './hub-pane'
import { progressSvg } from './hub-draw'
import { isFirstRun } from './first-run'
import { cut } from './plain-peek-util'
import { hubWords } from './words'

// The resolved element table of the surface that draws the pane.
type Ui = Record<string, any>

const CHAT_NAME_MAX = 28

// "Another chat waits for you" with the way there: the first one that waits and that the app has a link to. The rest
// are opened by their names under the village.
function waitingChat(ui: Ui, view: HubView) {
  const { Box, Button } = ui
  const row = view.village?.rows.find(each => each.isWaiting && each.id !== undefined && chatLink(each.id) !== null)
  const link = row?.id === undefined ? null : chatLink(row.id)
  if (row === undefined || link === null) return null

  return <Box key="lead-chat" flexDirection="row" paddingTop={1} paddingBottom={view.lead.progress === null ? 0 : 1}><Button key="open-waiting-chat" label={hubWords().lead.openChat(cut(row.title, CHAT_NAME_MAX))} variant="secondary" onPress={() => view.actions.onOpenChat(link)} /></Box>
}

// On first run nothing can run yet: the welcome (first-run.tsx) says what there is instead.
export function leadArea(ui: Ui, view: HubView) {
  const { Box, Button, Svg, Text } = ui
  if (view.isEditing || isFirstRun(view)) return null
  const { title, line, isAlarm, isLineAlarm, progress, canCarryOn } = view.lead
  const words = hubWords().lead
  const bar = progress === null ? null : progressSvg(progress, view.theme)

  return (
    <Box key="lead" flexDirection="column">
      <Text key="lead-title" size="heading" weight="semibold" color={isAlarm ? 'warning' : undefined}>{title}</Text>
      {line === '' ? null : <Text key="lead-line" dimColor={!isLineAlarm} color={isLineAlarm ? 'warning' : undefined}>{line}</Text>}
      {isLineAlarm ? waitingChat(ui, view) : null}
      {progress === null || bar === null ? null : (
        <Box key="lead-plan" flexDirection="column" paddingTop={1}>
          <Svg key="lead-bar" source={bar.source} alt={bar.alt} width={bar.width} height={bar.height} />
          <Text key="lead-steps">{words.steps(progress.done, progress.total)}</Text>
        </Box>
      )}
      {canCarryOn ? <Box key="lead-carry-on" flexDirection="row" paddingTop={1}><Button key="carry-on" label={words.carryOn} variant={view.isIntroDue ? 'secondary' : 'primary'} onPress={() => view.actions.onAsk(words.carryOnText)} /></Box> : null}
    </Box>
  )
}

const UNDO_PANE = 'checkpoints'
const LOOK_PANE = 'skins'

// Shown until the person says so once (kept in `$.store`). The line on undoing stands only where that row does, and the
// one on the shore only where Look is installed and no village shows that the shore is on already.
export function introCard(ui: Ui, view: HubView) {
  const { Box, Button, Text } = ui
  if (!view.isIntroDue || view.isEditing || isFirstRun(view)) return null
  const words = hubWords().intro
  const has = (pane: string) => view.rows.some(row => row.entry.pane === pane)
  const canPickView = has(LOOK_PANE) && !view.village
  const lines = [...words.lines, ...(has(UNDO_PANE) ? [words.undo] : []), ...(canPickView ? [words.view] : [])]

  return (
    <Box key="intro" flexDirection="column" rowGap={1} borderStyle="round" borderColor="subtle" paddingX={2} paddingY={1}>
      <Text key="intro-title" bold>{words.title}</Text>
      {lines.map((line, i) => <Text key={`intro-${i}`}>{line}</Text>)}
      <Box flexDirection="row" flexWrap="wrap" columnGap={1}>
        {canPickView ? <Button key="intro-view" label={words.pickView} variant="primary" onPress={() => view.actions.onOpen(LOOK_PANE)} /> : null}
        <Button key="intro-done" label={words.done} variant="secondary" onPress={() => view.actions.onIntroSeen()} />
      </Box>
    </Box>
  )
}

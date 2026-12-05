import type { AgentRun } from '../types'
import { aboutTree } from './about'
import { conversationTree } from './conversation'
import { filesTree, historyTree, nowTree } from './detail-work'
import { t } from './i18n'
import { lookOf } from './identity'
import { metricsLine } from './metrics'
import { outsideWords } from './outside'
import { modelLine } from './pane-svg'
import type { RowContext, Ui } from './rows'

// The open card reads from the top as a conversation (the task, its answers, the follow-ups), the field to ask it
// more and its stop while it runs, then its work: what it does this moment, its latest calls, the files it touched;
// then three short lines (why it runs, where its record is, whether it learns) and what it used (time, tokens, ≈$).

// The room a card needs to set the message field and the stop button side by side.
const SIDE_BY_SIDE_PX = 480

// Its model and thinking level, then what it used (time, tokens, ≈$), each with its word, as one line of text.
function metricsTree(ui: Ui, a: AgentRun, ctx: RowContext) {
  const { Text } = ui
  const line = [modelLine(a), metricsLine(a, { limit: ctx.limit, at: ctx.at })].filter(Boolean).join(' · ')
  return <Text dimColor wrap={ctx.isDesktop ? 'wrap' : 'truncate-end'}>{line}</Text>
}

// Any agent can be asked more: a finished one picks the conversation up again. Only a running one
// can be stopped. The desktop sets the field and the stop side by side; the terminal stacks them.
// The field is left out where a surface has none.
function actionsTree(ui: Ui, a: AgentRun, ctx: RowContext) {
  const { Box, Button, Input } = ui
  // The session's own loop is talked to in the chat itself and stopped there.
  if (a.isMain === true) return null
  const s = t()
  const name = lookOf(a).name
  const isRunning = a.status === 'running'
  // A courier's messages reach the Claude helper, never ChatGPT or Gemini, and only after its long call ends: no field.
  const field = a.outside === undefined && Input && (
    <Input key={`send-${a.id}`} label={s.message} placeholder={isRunning ? s.messageTo(name) : s.followUp(name)} value="" submitLabel={s.send} onSubmit={(text: string) => ctx.onSend(a.id, text)} />
  )
  if (!isRunning) return field ? <Box key={`actions-${a.id}`} flexDirection="column">{field}</Box> : null
  const button = <Button key={`stop-${a.id}`} variant="secondary" label={s.stopWho(name)} onPress={() => ctx.onStop(a.id)} />
  const stop = stopWithNote(ui, a, button)
  // A narrow card stacks them, so neither the field nor the button has to wrap.
  if (!ctx.isDesktop || ctx.inner < SIDE_BY_SIDE_PX) {
    return (
      <Box key={`actions-${a.id}`} flexDirection="column" rowGap={ctx.isDesktop ? 1 : 0}>
        {field}
        <Box flexDirection="row" justifyContent={ctx.isDesktop ? 'flex-end' : 'flex-start'}>{stop}</Box>
      </Box>
    )
  }
  return (
    <Box key={`actions-${a.id}`} flexDirection="row" alignItems="center" columnGap={1}>
      {field && <Box flexDirection="column" flexGrow={1} flexShrink={1}>{field}</Box>}
      {stop}
    </Box>
  )
}

// A worker that goes on by itself (Antigravity) outlives its courier: the stop says only the courier ends.
function stopWithNote(ui: Ui, a: AgentRun, button: unknown) {
  const { Box, Text } = ui
  const view = a.outside?.worker === 'gemini' ? outsideWords(a, t()) : undefined
  if (view === undefined) return button
  return (
    <Box flexDirection="column" alignItems="flex-end" flexShrink={1}>
      {button}
      <Text dimColor>{t().outside.stopNote(view.app)}</Text>
    </Box>
  )
}

// A courier's card says where its work runs and on which model it was asked for (its state is on the row above).
function outsideAbout(ui: Ui, a: AgentRun) {
  const { Text } = ui
  const view = outsideWords(a, t())
  return view === undefined ? null : <Text key={`runs-in-${a.id}`} dimColor>{t().outside.runsIn(view.app, view.model)}</Text>
}

export function detailTree(ui: Ui, a: AgentRun, ctx: RowContext) {
  const { Box } = ui
  // An agent that only answered has no work to show: no empty "now" box, no empty history.
  const hasWork = (a.history?.length ?? 0) > 0
  return (
    <Box key={`detail-${a.id}`} flexDirection="column" rowGap={1} marginTop={1}>
      {outsideAbout(ui, a)}
      {conversationTree(ui, a, ctx)}
      {actionsTree(ui, a, ctx)}
      {hasWork && nowTree(ui, a, ctx)}
      {hasWork && historyTree(ui, a, ctx)}
      {filesTree(ui, a, ctx)}
      {aboutTree(ui, a)}
      {metricsTree(ui, a, ctx)}
    </Box>
  )
}

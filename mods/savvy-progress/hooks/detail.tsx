import type { AgentRun } from '../types'
import { aboutTree } from './about'
import { answersTree, briefTree, sectionTree } from './conversation'
import { filesTree, nowTree, stepsTree } from './detail-work'
import { t } from './i18n'
import { lookOf } from './identity'
import { metricsLine } from './metrics'
import { outsideWords } from './outside'
import { helpersTree } from './outside-view'
import { modelLine } from './pane-svg'
import type { RowContext, Ui } from './rows'
import { isOpen, kindOf } from './crew-state'

// The open card reads from the top in sections, each a quiet heading with air between them: the task, what came back
// (what it does now while it runs, its report once done, how it ended after a stop), its steps as a timeline, the
// files it touched, then the field to ask it more and its stop. A quiet foot says why it runs, where its record is,
// and what else it used. No section repeats another or the row above (its time and cost are on the row).

// The room a card needs to set the message field and the stop button side by side.
const SIDE_BY_SIDE_PX = 480

// What else it used, each with its word, as one line of text (its model and thinking level are on the row above). A
// courier's row names only its outside worker, so its own Claude model is said here.
function metricsTree(ui: Ui, a: AgentRun, ctx: RowContext) {
  const { Text } = ui
  const helper = a.outside && modelLine(a) !== '' ? t().outside.helperModel(modelLine(a)) : ''
  const line = [helper, metricsLine(a, { limit: ctx.limit, at: ctx.at })].filter(Boolean).join(' · ')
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
  const isRunning = isOpen(a)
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

// A courier's state is its worker's, said on its row (outside-view.tsx); the Claude helper's own "thinking" would
// contradict it.
const isNowShown = (a: AgentRun): boolean => (a.history?.length ?? 0) > 0 && a.outside === undefined && (a.status !== 'done' || !a.answer)

// "Şimdi": what it does this moment (or that it went quiet, or how it ended), and how far along it is.
function nowSection(ui: Ui, a: AgentRun, ctx: RowContext) {
  if (!isNowShown(a)) return null
  return sectionTree(ui, { key: `now-box-${a.id}`, title: isOpen(a) ? t().saysNow : t().saysEnded, body: nowTree(ui, a, ctx) })
}

// The sub-agents a courier's worker started itself, as its own record lists them.
function workerTree(ui: Ui, a: AgentRun, ctx: RowContext) {
  const run = ctx.workerRuns?.[a.id]

  return run === undefined ? null : helpersTree(ui, run, `worker-${a.id}`)
}

// What came back, under its own heading: what it last said while it runs, the result once done, how it ended.
function resultTree(ui: Ui, a: AgentRun, ctx: RowContext) {
  const { Box } = ui
  const s = t()
  const answers = answersTree(ui, a, { ...ctx, isNowShown: isNowShown(a) })
  if (answers.length === 0) return null
  const title = isOpen(a) ? s.lastSaid : kindOf(a) === 'done' ? s.saysFound : s.saysEnded
  return sectionTree(ui, { key: `result-${a.id}`, title, body: <Box flexDirection="column" rowGap={1}>{answers}</Box> })
}

// The quiet foot: why it runs, where its record is, whether it learns, and what else it used.
function footTree(ui: Ui, a: AgentRun, ctx: RowContext) {
  const { Box } = ui
  return (
    <Box key={`foot-${a.id}`} flexDirection="column" rowGap={0}>
      {aboutTree(ui, a, { ...(ctx.planSaid === undefined ? {} : { planSaid: ctx.planSaid }), ...(ctx.files ? { links: ctx.files } : {}) })}
      {metricsTree(ui, a, ctx)}
    </Box>
  )
}

export function detailTree(ui: Ui, a: AgentRun, ctx: RowContext) {
  const { Box } = ui
  const s = t()
  const files = filesTree(ui, a, ctx)
  // An agent that only answered has no steps to show: no empty timeline.
  const hasWork = (a.history?.length ?? 0) > 0
  const isDone = kindOf(a) === 'done'
  return (
    <Box key={`detail-${a.id}`} flexDirection="column" rowGap={ctx.isDesktop ? 2 : 1} marginTop={1}>
      {/* The order a person asks in: what now and how far, then what it was asked, what it did, what it said. A
          finished helper's result is the point of it, so it comes first. */}
      {nowSection(ui, a, ctx)}
      {workerTree(ui, a, ctx)}
      {isDone && resultTree(ui, a, ctx)}
      {briefTree(ui, a, ctx)}
      {hasWork && sectionTree(ui, { key: `steps-box-${a.id}`, title: s.history, body: stepsTree(ui, a, ctx) })}
      {!isDone && resultTree(ui, a, ctx)}
      {files && sectionTree(ui, { key: `files-box-${a.id}`, title: s.files, body: files })}
      {actionsTree(ui, a, ctx)}
      {footTree(ui, a, ctx)}
    </Box>
  )
}

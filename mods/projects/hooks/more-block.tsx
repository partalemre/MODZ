import { spent } from './build'
import { agoText, foldText, isFaded, percentText, shortPath, spanText, tokensText } from './format'
import { compileControl, tallyFor } from './requests-block'
import { planMeterPic, statsPic } from './svg-detail'
import { busyText, flush, FOLD, foldButton, groupLabel, rowWidth } from './view'
import type { PaneView, Ui } from './view'
import { words } from './words'
import type { PlanRow, Project } from '../types'

// The detail's one fold, "Details": everything the four questions do not need. Where it stopped, its plans, the
// guessed percent with its basis, usage and helper agents, a fresh compile, other copies, and hiding the project.

const MAX_RUNS = 8
const PLANS_SHOWN = 5
const STORY_LINES = 4
// A pane's text runs about this many characters to a reported column: enough to fold near a line's end at any width.
const CHARS_PER_COLUMN = 1.2

const section = (ui: Ui, view: PaneView, spec: { key: string; title: string }, children: unknown) => {
  const { Box } = ui

  return (
    <Box key={spec.key} flexDirection="column" gap={1}>
      {groupLabel(ui, view, spec.title)}
      <Box key="body" flexDirection="column" gap={1} alignItems="flex-start">{children as never}</Box>
    </Box>
  )
}

const taskMark = (status: string): string => (status === 'completed' ? '✓' : status === 'in_progress' ? '●' : '○')

function leftOffBlock(ui: Ui, view: PaneView, project: Project) {
  const { Box, Text } = ui
  const say = words()
  const left = project.leftOff
  const tasks = left?.tasks ?? []
  const done = tasks.filter(task => task.status === 'completed').length
  const isOpen = view.unfolded.includes(FOLD.story)
  const line = Math.round(view.columns * CHARS_PER_COLUMN)
  const story = foldText(left?.recap || left?.reply || '', line * STORY_LINES)
  const asked = foldText(left?.prompt ?? '', line)
  const running = tasks.filter(task => task.status === 'in_progress')
  const canFold = story.isCut || asked.isCut || running.length < tasks.length
  const age = project.isLive ? say.liveNow : agoText(Date.parse(project.lastAt) || 0, view.nowMs)
  const shownTasks = isOpen ? tasks : running

  return section(ui, view, { key: 'left', title: say.leftOff }, [
    <Text key="when" dimColor>{age}{project.git === null ? '' : ` · ${say.branch(project.git.branch, project.git.dirty)}`}</Text>,
    story.text === '' ? null : <Text key="story">{isOpen ? (left?.recap || left?.reply) : story.text}</Text>,
    <Box key="traces" flexDirection="column">
      {asked.text === '' ? null : <Text key="asked" dimColor>{say.lastAsked}: {isOpen ? left?.prompt : asked.text}</Text>}
      {project.git === null ? null : <Text key="commit" dimColor>{say.lastCommit}: {project.git.subject}</Text>}
      {tasks.length === 0 ? null : <Text key="tasks" dimColor>{say.taskList(done, tasks.length)}</Text>}
      {shownTasks.map((task, index) => <Text key={`task${index}`} dimColor={task.status !== 'in_progress'}>{taskMark(task.status)} {task.subject}</Text>)}
    </Box>,
    canFold ? foldButton(ui, view, { name: FOLD.story, label: say.fullText }) : null,
  ])
}

function planRow(ui: Ui, view: PaneView, plan: PlanRow) {
  const { Box, Button, Svg, Text } = ui
  const say = words()
  const isOpen = view.openPlan === plan.path
  const press = () => view.acts.togglePlan(plan.path)
  const count = plan.done > 0 ? `${plan.done}/${plan.total}` : say.unmarked(plan.total)
  // The plan's own title is its button (it never changes); open or shut is the arrow, the count and meter beside it.
  const meter = view.isText || plan.done === 0 ? null : <Svg key={`${plan.path}:m`} {...view.motion.pic(`${plan.path}:m`, planMeterPic(plan))} />

  return (
    <Box key={plan.path} flexDirection="column" alignItems="flex-start">
      <Box key={`${plan.path}:row`} flexDirection="row" columnGap={1} alignItems="center">
        <Text dimColor>{isOpen ? '▾' : '▸'}</Text>
        <Box flexDirection="row" flexShrink={1}><Button key={`${plan.path}:b`} label={plan.title} plain onPress={press} /></Box>
        {meter}
        <Text dimColor>{count}</Text>
      </Box>
      {isOpen ? plan.steps.map((step, index) => <Text key={`${plan.path}:${index}`} dimColor={step.isDone}>{plan.done > 0 ? (step.isDone ? '✓ ' : '○ ') : '· '}{step.title}</Text>) : null}
    </Box>
  )
}

function plansBlock(ui: Ui, view: PaneView, project: Project) {
  const { Box, Text } = ui
  const say = words()
  const { plans } = project
  if (plans.length === 0) return section(ui, view, { key: 'plans', title: say.plans(0) }, <Text key="none" dimColor>{say.noPlans}</Text>)
  const isAll = view.unfolded.includes(FOLD.plans)
  const shown = isAll ? plans : plans.slice(0, PLANS_SHOWN)

  return section(ui, view, { key: 'plans', title: say.plans(plans.length) }, [
    <Box key="rows" flexDirection="column" alignItems="flex-start">{shown.map(plan => planRow(ui, view, plan))}</Box>,
    plans.length > PLANS_SHOWN ? foldButton(ui, view, { name: FOLD.plans, label: say.allPlans }) : null,
  ])
}

function estimateControl(ui: Ui, view: PaneView, project: Project) {
  const { Button, Text } = ui
  const say = words()
  if (view.busy !== null) return <Text key="busy" dimColor>{busyText(view.busy)}</Text>
  const press = () => view.acts.estimateOne(project.root)
  // Two labels, two keys: a desktop replays a press after waking only onto a button of that key whose label did not
  // change (kit/press.tsx).
  if (project.percent.value === null) return flush(ui, 'one-row', <Button key="one" label={say.estimate} variant="secondary" onPress={press} />)

  return flush(ui, 'one-row', <Button key="one-again" label={say.estimateAgain} plain dimColor onPress={press} />)
}

// The model's guess, never the headline: its number, what it rests on, and how to make a new one.
function guessBlock(ui: Ui, view: PaneView, project: Project) {
  const { Text } = ui
  const say = words()
  const { percent } = project
  const basis = percent.kind === 'estimate'
    ? say.basisEstimate(agoText(percent.at, view.nowMs), percent.basis)
    : percent.kind === 'ticks' ? say.basisTicks(percent.basis) : say.noneHow

  return section(ui, view, { key: 'guess', title: say.guessTitle }, [
    <Text key="number">{percent.value === null ? say.none : percentText(percent)}</Text>,
    <Text key="basis" dimColor>{basis}</Text>,
    percent.kind === 'estimate' ? <Text key="how" dimColor>{say.guessHow}</Text> : null,
    isFaded(percent, view.nowMs) ? <Text key="stale" color="warning">{percent.isStale ? say.basisStale : say.basisOld}</Text> : null,
    estimateControl(ui, view, project),
  ])
}

function usageBlock(ui: Ui, view: PaneView, project: Project) {
  const { Box, Svg, Text } = ui
  const say = words()
  const stats = [
    { label: say.spent, value: tokensText(spent(project.tokens)) },
    { label: say.week, value: tokensText(project.week) },
    { label: say.sessions, value: String(project.sessions) },
    { label: say.agentRuns, value: String(project.kinds.reduce((sum, kind) => sum + kind.runs, 0)) },
  ]
  const models = Object.entries(project.byModel).sort((a, b) => spent(b[1]) - spent(a[1]))
  const line = (label: string, value: string) => <Text key={label}><Text dimColor>{label}: </Text>{value}</Text>

  return section(ui, view, { key: 'usage', title: say.usage }, [
    view.isText
      ? <Text key="stats">{stats.map(stat => `${stat.label} ${stat.value}`).join(' · ')}</Text>
      : <Svg key="stats" {...view.motion.pic(`stats:${project.root}`, statsPic(stats, rowWidth(view.columns)))} />,
    <Box key="tokens" flexDirection="column">
      {line(say.output, tokensText(project.tokens.output))}
      {line(say.cacheReads, tokensText(project.tokens.cacheRead))}
      {models.map(([model, sum]) => line(model, tokensText(spent(sum))))}
    </Box>,
    project.kinds.length === 0 ? <Text key="none" dimColor>{say.noAgents}</Text> : (
      <Box key="kinds" flexDirection="column">
        {project.kinds.map(kind => <Text key={kind.type}>{kind.type} <Text dimColor>{say.agentLine(kind.runs, tokensText(kind.tokens), spanText(kind.ms))}</Text></Text>)}
      </Box>
    ),
    project.runs.length === 0 ? null : (
      <Box key="runs" flexDirection="column">
        <Text dimColor>{say.recent}</Text>
        {project.runs.slice(0, MAX_RUNS).map((run, index) => <Text key={`r${index}`} color={run.isLive ? 'claude' : undefined} dimColor={!run.isLive}>{run.isLive ? '● ' : ''}{run.description || run.type} · {tokensText(run.tokens)}</Text>)}
      </Box>
    ),
  ])
}

export function moreBlock(ui: Ui, view: PaneView, project: Project) {
  const { Box, Button, Text } = ui
  const say = words()
  // With no list the compile stands under the answer already; with one, a fresh compile is a detail.
  const hasList = tallyFor(project) !== null

  return (
    <Box key="more" flexDirection="column" gap={3} alignItems="stretch">
      {leftOffBlock(ui, view, project)}
      {plansBlock(ui, view, project)}
      {hasList ? null : guessBlock(ui, view, project)}
      {usageBlock(ui, view, project)}
      {hasList ? compileControl(ui, view, project.root) : null}
      {(project.also ?? []).map(root => <Text key={`also:${root}`} dimColor>{say.alsoAt(shortPath(root, view.homeDir))}</Text>)}
      {flush(ui, 'hide-row', <Button key="hide" label={say.hide} plain dimColor onPress={() => view.acts.hide(project.root)} />)}
    </Box>
  )
}

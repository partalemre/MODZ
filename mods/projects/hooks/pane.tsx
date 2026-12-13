import { detailPane } from './detail'
import { agoText, isAllDone, tallyOf, tokensText } from './format'
import { dotPic, progressPic, stoppedAt } from './svg-rows'
import { busyText, flush } from './view'
import type { PaneView, Ui } from './view'
import { words } from './words'
import type { Project } from '../types'

// The pane: the list, or one project (detail.tsx). Each row answers at a glance how much of what the owner asked is
// done and what comes next. A surface without Svg gets the same facts as text and its own buttons.

const MAX_ROWS = 40

// The way back, the count as words, and the one clear way to the full page.
function listHead(ui: Ui, view: PaneView) {
  const { Box, Button, Text } = ui
  const say = words()
  const projects = view.snapshot?.projects ?? []
  const live = projects.filter(project => project.isLive).length
  const text = view.busy?.label === 'estimate' ? busyText(view.busy) : say.listHead(projects.length, live)

  return (
    <Box flexDirection="column" gap={1} key="head">
      <Box key="line" flexDirection="column">
        {view.home as never}
        <Text>{text}</Text>
      </Box>
      {flush(ui, 'board-row', <Button key="board" label={say.openBoard} variant="secondary" onPress={view.acts.openBoard} />)}
    </Box>
  )
}

// One quiet line under the name: what comes next, or that all is done, or where it stopped and when.
export function rowLine(project: Project, nowMs: number): string {
  const say = words()
  const next = project.requests?.next[0]
  if (next !== undefined) return say.rowNext(next.text)
  const tally = tallyOf(project.requests)
  if (tally !== null && isAllDone(tally)) return say.allDone
  const stopped = stoppedAt(project)
  if (stopped === '') return ''
  const when = project.isLive ? say.liveNow : agoText(Date.parse(project.lastAt) || 0, nowMs)

  return `${when} · ${stopped}`
}

// The row's facts as words, for a surface without drawings.
function factsText(project: Project, nowMs: number): string {
  const tally = tallyOf(project.requests)
  if (tally === null) return project.isLive ? words().liveNow : agoText(Date.parse(project.lastAt) || 0, nowMs)

  return words().rowAlt(tally.done, tally.counted)
}

const LINE_ROWS = 2

function rowOf(ui: Ui, view: PaneView, project: Project) {
  const { Svg, Button, Box, Text } = ui
  const key = `row:${project.root}`
  const press = () => view.acts.select(project.root)
  const line = rowLine(project, view.nowMs)
  const quiet = line === '' ? null : <Text key="line" dimColor maxLines={LINE_ROWS}>{line}</Text>
  if (view.isText) {
    return (
      <Box key={key} flexDirection="column">
        <Box flexDirection="row" columnGap={1}>
          <Button key={`${key}:b`} label={project.name} plain onPress={press} />
          <Text key="facts" dimColor>{factsText(project, view.nowMs)}</Text>
        </Box>
        {quiet}
      </Box>
    )
  }

  // The project's own name is its button: it is what the row opens, and it never changes on a redraw. The quiet line
  // is always shown: a hover reveal in the list moved every row below it (owner, 2026-12-07).
  return (
    <Box key={key} flexDirection="column">
      <Box flexDirection="row" columnGap={1} alignItems="center">
        <Svg key={`${key}:dot`} {...budgeted(view.motion.pic(`${key}:dot`, dotPic(project)), project)} />
        <Box flexDirection="row" flexGrow={1} flexShrink={1} minWidth={0}><Button key={`${key}:b`} label={project.name} plain onPress={press} /></Box>
        <Svg key={`${key}:s`} {...budgeted(view.motion.pic(`${key}:s`, progressPic(project, view.nowMs)), project)} />
      </Box>
      {quiet}
    </Box>
  )
}

// A frame only for a project at work; a resting row is an image, its entrance still plays (the drawing budget).
function budgeted<T extends { isInteractive: true }>(pic: T, project: Project): Omit<T, 'isInteractive'> {
  if (project.isLive) return pic
  const { isInteractive: _frame, ...still } = pic

  return still
}

export function listPane(ui: Ui, view: PaneView) {
  const { Box, Text, Button } = ui
  const say = words()
  const snapshot = view.snapshot
  if (snapshot === null) {
    return (
      <Box flexDirection="column" gap={1}>
        {view.home as never}
        <Text>{say.scanning}</Text>
        <Text dimColor>{view.error === '' ? say.scanningFirst : view.error}</Text>
      </Box>
    )
  }
  const projects = snapshot.projects

  return (
    <Box flexDirection="column" gap={1}>
      {listHead(ui, view)}
      {view.error === '' ? null : <Text key="err" color="error">{view.error}</Text>}
      {projects.length === 0 ? <Text key="none" dimColor>{say.empty}</Text> : null}
      <Box key="rows" flexDirection="column" gap={1}>{projects.slice(0, MAX_ROWS).map(project => rowOf(ui, view, project))}</Box>
      {projects.length > MAX_ROWS ? <Text key="more" dimColor>{say.moreRows(projects.length - MAX_ROWS)}</Text> : null}
      {snapshot.other.folders > 0 ? <Text key="other" dimColor>{say.other(snapshot.other.folders, tokensText(snapshot.other.tokens))}</Text> : null}
      {snapshot.hidden > 0 ? (
        <Box key="shown-row" flexDirection="row" gap={1} alignItems="center">
          <Button key="shown" label={say.showHidden} plain dimColor onPress={view.acts.showHidden} />
          <Text key="shown-count" dimColor>{say.hiddenCount(snapshot.hidden)}</Text>
        </Box>
      ) : null}
    </Box>
  )
}

export function paneTree(ui: Ui, view: PaneView) {
  const project = view.snapshot?.projects.find(one => one.root === view.selected)

  return project === undefined ? listPane(ui, view) : detailPane(ui, view, project)
}

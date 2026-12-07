
import { detailPane } from './detail'
import { spent } from './build'
import { agoText, percentText, tokensText } from './format'
import { WIDE_ROW, dotPic, factsPic, headPic, mapPic, stoppedAt } from './svg-rows'
import { busyText, rowWidth } from './view'
import type { PaneView, Ui } from './view'
import { words } from './words'
import type { Project } from '../types'

// The pane: the list, or one project (detail.tsx). A surface without Svg gets the same facts as text and its own buttons.

const MAX_ROWS = 40

// The way back and the page's name, then the count ending where the rows do. The name made the way back too wide
// to sit over the count's left end, as it did when it was "‹ modz" alone.
function headLine(ui: Ui, view: PaneView, text: string) {
  const { Box, Text, Svg } = ui
  if (view.isText) return <Box key="line" flexDirection="column">{view.home as never}<Text dimColor>{text}</Text></Box>

  return (
    <Box key="line" flexDirection="column" alignSelf="flex-start">
      {view.home as never}
      <Svg key="count" {...headPic(text, rowWidth(view.columns))} />
    </Box>
  )
}

function listHead(ui: Ui, view: PaneView) {
  const { Box, Button, Text } = ui
  const say = words()
  const projects = view.snapshot?.projects ?? []
  const live = projects.filter(project => project.isLive).length
  const text = view.busy?.label === 'estimate' ? busyText(view.busy) : say.hubDetail(projects.length, live)

  return (
    <Box flexDirection="column" gap={1} key="head">
      {headLine(ui, view, text)}
      <Box flexDirection="row" flexWrap="wrap" alignItems="center">
        {view.missing > 0 && view.busy === null ? <Button key="estimate" label={say.estimateAll} plain onPress={view.acts.estimate} /> : null}
        {view.missing > 0 && view.busy === null ? <Text key="estimate-cost" dimColor>{say.estimateCost(view.missing)}</Text> : null}
        <Button key="board" label={say.openBoard} plain onPress={view.acts.openBoard} />
      </Box>
    </Box>
  )
}

function rowOf(ui: Ui, view: PaneView, project: Project, width: number) {
  const { Svg, Button, Box, Text } = ui
  const key = `row:${project.root}`
  const press = () => view.acts.select(project.root)
  if (view.isText) {
    return (
      <Box key={key} flexDirection="column">
        <Button key={`${key}:b`} label={`${percentText(project.percent).padStart(5)}  ${project.name}`} plain onPress={press} />
        <Text dimColor>{`       ${tokensText(spent(project.tokens))} · ${stoppedAt(project).slice(0, 60)}`}</Text>
      </Box>
    )
  }

  // The project's own name is its button: it is what the row opens, and it never changes on a redraw. Hovering the
  // row opens where it stopped under it (rule E); the row says its facts without it. The keyed column is the hover's
  // anchor, so the card sits below the row instead of beside its facts.
  return (
    <Box key={key} flexDirection="column">
      <Box flexDirection="row" columnGap={1} alignItems="center">
        <Svg key={`${key}:dot`} {...budgeted(view.motion.pic(`${key}:dot`, dotPic(project)), project)} />
        <Box flexDirection="row" flexGrow={1} flexShrink={1}><Button key={`${key}:b`} label={project.name} plain onPress={press} /></Box>
        <Svg key={`${key}:s`} {...budgeted(view.motion.pic(`${key}:s`, factsPic(project, { isWide: width >= WIDE_ROW, nowMs: view.nowMs })), project)} />
      </Box>
      {peekOf(ui, project, view.nowMs)}
    </Box>
  )
}

// A frame only for a project at work; a resting row is an image, its entrance still plays (the drawing budget).
function budgeted<T extends { isInteractive: true }>(pic: T, project: Project): Omit<T, 'isInteractive'> {
  if (project.isLive) return pic
  const { isInteractive: _frame, ...still } = pic

  return still
}

const PEEK_CELLS = 76

// Where the project stopped and when, built at draw time: no hook runs on hover. In the flow, not floating: a floating
// card has no ground of its own and its words sat on the rows below it (seen in the app, 2026-12-06).
function peekOf(ui: Ui, project: Project, nowMs: number) {
  const { Box, Text } = ui
  const stopped = stoppedAt(project)
  if (stopped === '') return null
  const when = project.isLive ? words().live : agoText(Date.parse(project.lastAt) || 0, nowMs)

  return (
    <Box display="none" hover={{ display: 'flex' }} flexDirection="column" borderStyle="round" borderDimColor paddingX={1}>
      <Text dimColor>{when}</Text>
      <Text>{stopped.slice(0, PEEK_CELLS)}</Text>
    </Box>
  )
}

export function listPane(ui: Ui, view: PaneView) {
  const { Box, Text, Svg, Button } = ui
  const say = words()
  const width = rowWidth(view.columns)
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
      {!view.isText && projects.length > 1 ? <Svg key="map" {...view.motion.pic('map', mapPic(projects, width))} /> : null}
      <Box key="rows" flexDirection="column">{projects.slice(0, MAX_ROWS).map(project => rowOf(ui, view, project, width))}</Box>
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

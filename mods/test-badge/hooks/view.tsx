import { ciPart } from './ci-view'
import { failuresOf, isFailing } from './parse'
import { picture } from './pane-pic'
import { fileHeadSvg, localPartSvg, tailHeadSvg, verdictSvg } from './pane-svg'
import { durationText, failureCount, failureId, groupsOf, runMeta, spanOf, suiteTag } from './summary'
import { svgWidth } from './svg'
import type { Theme } from './tidemark'
import type { Peek } from './kit/file-peek'
import { CARD_ROOM, footOf, withPreview } from './kit/file-ref'
import { fileLink, fileSide } from './kit/file-side'
import { ActionRow } from './kit/press'
import { chipRow, rerunRow, textPane, unplacedOf } from './view-text'
import type { CheckName } from './view-text'
import { localRowsOf, verdictOf } from './verdict'
import type { PaneState } from './verdict'
import type { Commands } from './detect'
import { words } from './words'
import type { CheckOutcome, CiWatch, Failure, SuiteFilter, TestBadge } from '../types'

// The resolved element table of the surface that draws the tree.
type Ui = Record<string, any>

export type PaneView = {
  badge: TestBadge
  now: number
  columns: number
  filter: SuiteFilter
  theme: Theme
  isRich: boolean
  onOpen: (failure: Failure) => void
  onRerun: () => void
  onFilter: (filter: SuiteFilter) => void
  // The CI watch's last state, or null while no PR is watched.
  ci: CiWatch | null
  // What this project would run; null until it was looked for.
  commands: Commands | null
  // The failing files' hover cards (kit/file-ref.tsx), by absolute path; absent, the heads draw no card.
  files?: { peeks: Record<string, Peek>; isCardless: boolean; cwd: string; editor?: string }
}

/** The absolute paths of the files the failures name: what the page's hover cards are read for. */
export const failingPaths = (badge: TestBadge): string[] =>
  [...new Set(failuresOf(badge).flatMap(failure => (failure.file === null ? [] : [absoluteOf(badge, failure.file)])))]

const absoluteOf = (badge: TestBadge, file: string): string => (/^([A-Za-z]:)?\//.test(file) || badge.root === null ? file : `${badge.root}/${file}`)

// Whether a failing file is the app's to open in Claude (inside the session) rather than the line jump's (outside).
function isInside(view: PaneView, path: string): boolean {
  if (!view.files) return false
  const real = view.files.peeks[path]?.realPath
  return fileSide(path, { cwd: view.files.cwd, ...(real ? { realPath: real } : {}) }) === 'inside'
}

// Columns a failure row is indented by under its file.
const ROW_INDENT = 2
const WIDTH = { min: 300, max: 880 }

// One failure: its place and the test's name beside "Open where it failed" (said once per row, each row naming its
// own test), its suite and time, then the error, wrapped. One with no file to open has no button.
function failureRow(ui: Ui, view: PaneView, failure: Failure) {
  const { Box, Text } = ui
  const meta = [suiteTag(failure.suite), durationText(failure.durationMs)].filter(part => part !== '').join(' · ')
  // One paragraph, so a long name wraps as words do, its place leading in mono.
  const head = [
    <Text key="name">
      <Text mono dimColor size="footnote">{`${spanOf(failure)}  `}</Text>
      <Text weight="semibold">{failure.name}</Text>
    </Text>,
  ]
  const body = [
    meta === '' ? null : <Text key="meta" dimColor size="footnote">{meta}</Text>,
    failure.message === '' ? null : <Text key="message" mono dimColor size="footnote">{failure.message}</Text>,
  ]
  const id = failureId(failure)
  if (failure.file !== null && isInside(view, absoluteOf(view.badge, failure.file))) {
    // Inside the session the app opens the file in Claude: a plain link, no press of the mod's (no line jump yet).
    const link = <ui.Markdown key={`tb-open-${id}`} text={fileLink(words().openFileAt(failure.line ?? 1), absoluteOf(view.badge, failure.file))} />
    return <Box key={`tb-press-${id}`} flexDirection="column"><Box flexDirection="row" columnGap={1} flexWrap="wrap">{head}</Box>{link}{body}</Box>
  }
  if (failure.file === null) return <Box key={`tb-press-${id}`} flexDirection="column"><Box flexDirection="row" columnGap={1} flexWrap="wrap">{head}</Box>{body}</Box>

  return ActionRow(ui, { box: `tb-press-${id}`, key: `tb-open-${id}`, label: words().openAt, head, body, onPress: () => view.onOpen(failure) })
}

function groupTree(ui: Ui, view: PaneView, group: { file: string | null; failures: Failure[] }) {
  const { Box } = ui
  const head = fileHeadSvg({ width: svgWidth(view.columns, WIDTH), mode: view.theme.mode }, { file: group.file, count: failureCount(group.failures) })

  const pic = picture(ui, head, `tb-head-${group.file ?? '-'}`)
  const path = group.file === null ? '' : absoluteOf(view.badge, group.file)
  const peek = view.files?.peeks[path]
  // The file's card floats under its head on hover; its failures' buttons open it at the line.
  // One shape whether or not its card was read yet: the keyed box is always there, the card inside it once it is.
  const foot = path === '' ? undefined : footOf(path, { isInside: isInside(view, path), ...(view.files?.editor ? { editor: view.files.editor } : {}) })
  // Under the verdict and this computer's run: its card opens upward, over what was written before it, so the
  // failures written after it never cut it (kit/file-ref.tsx).
  const card = { ...(peek ? { peek } : {}), isCardless: view.files?.isCardless !== false, isAbove: true, ...(foot ? { foot } : {}) }
  const shown = withPreview(ui, { key: `tb-peek-${group.file ?? '-'}`, now: view.now, ...card, children: pic })
  return (
    <Box key={`tb-file-${group.file ?? '-'}`} flexDirection="column">
      {shown}
      {group.failures.map(failure => (
        <Box key={`tb-row-${failureId(failure)}`} flexDirection="column" paddingLeft={ROW_INDENT} paddingBottom={1}>
          {failureRow(ui, view, failure)}
        </Box>
      ))}
    </Box>
  )
}

function tailTree(ui: Ui, view: PaneView, spec: { name: CheckName; outcome: CheckOutcome | null }) {
  const { Box, Text } = ui
  const unplaced = unplacedOf(spec)
  if (unplaced === null) return null
  const drawing = tailHeadSvg({ width: svgWidth(view.columns, WIDTH), mode: view.theme.mode }, unplaced.title)

  return (
    <Box key={`tb-tail-${spec.name}`} flexDirection="column">
      {picture(ui, drawing, `tb-tail-head-${spec.name}`)}
      {unplaced.lines.map((line, index) => <Text key={`tb-tail-${spec.name}-${index}`} dimColor wrap="wrap">{`   ${line}`}</Text>)}
    </Box>
  )
}

function failuresTree(ui: Ui, view: PaneView) {
  const { Box } = ui
  if (!isFailing(view.badge)) return null

  return (
    <Box flexDirection="column" rowGap={1}>
      {chipRow(ui, view)}
      {groupsOf(view.badge, view.filter).map(group => groupTree(ui, view, group))}
      {view.filter === 'all' && tailTree(ui, view, { name: 'tests', outcome: view.badge.tests })}
      {view.filter === 'all' && tailTree(ui, view, { name: 'lint', outcome: view.badge.lint })}
    </Box>
  )
}

// How many passed, where the runner counted them and a run is not still going.
function meterOf({ tests, ...badge }: PaneView['badge']): { passed: number; total: number } | null {
  if (badge.isRunning || tests === null || tests.total === null || tests.passed === null || tests.total === 0) return null

  return { passed: tests.passed, total: tests.total }
}

function localPart(ui: Ui, view: PaneView, state: PaneState) {
  const frame = { width: svgWidth(view.columns, WIDTH), mode: view.theme.mode }
  const says = words().local
  const rows = localRowsOf(state)
  const part = { title: says.title, meta: runMeta(view.badge, view.now), isLive: view.badge.isRunning, rows, meter: meterOf(view.badge), note: rows.length === 0 ? says.none : says.when }

  // The age ("12 dk önce") ticks on; only what the run says is a change worth a sweep.
  return picture(ui, localPartSvg(frame, part), 'tb-local', { shows: { frame, part: { ...part, meta: view.badge.finishedAt } } })
}

export function paneTree(ui: Ui, view: PaneView) {
  const { Box } = ui
  if (!view.isRich) return textPane(ui, view)
  const state: PaneState = { badge: view.badge, ci: view.ci, commands: view.commands }
  const frame = { width: svgWidth(view.columns, WIDTH), mode: view.theme.mode }

  return (
    // Fixed room at the foot for the tallest file card, so one under the last heading is never cut off.
    <Box flexDirection="column" rowGap={1} paddingBottom={view.files ? CARD_ROOM : 0}>
      {picture(ui, verdictSvg(frame, verdictOf(state)), 'tb-verdict')}
      {localPart(ui, view, state)}
      {failuresTree(ui, view)}
      {rerunRow(ui, view)}
      {ciPart(ui, view)}
    </Box>
  )
}

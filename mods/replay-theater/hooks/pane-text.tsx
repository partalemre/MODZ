import { countChanges } from './diff'
import { isTurnName } from './kit/turn-name'
import type { Ui } from './facts'
import { motion } from './pane-motion'
import { baseName, doingOf, folderOf, pendingSvg, totals } from './pane-svg'
import type { PaneModel } from './pane-svg'
import type { ReplayStep } from '../types'
import { words } from './words'
import type { StepFiles } from './buttons'
import { fileRef } from './kit/file-ref'
import { isRootedPath } from './kit/os-path'

// The replay's words on the desktop: native text that wraps to the column and can be selected, never an Svg line cut
// to "…" (DESIGN.md §10.5). Above the list of edits: what the turn did and what was asked; above the change: which
// edit, what it did and why. The only drawings near them are the list itself and the loading bar.

// The person's words quoted in italics; a turn the app started is named plainly, as no one said it.
function askLine(ui: Ui, ask: string) {
  const { Text } = ui
  if (ask === '') return null

  return isTurnName(ask) ? <Text key="rt-ask">{ask}</Text> : <Text key="rt-ask" italic>{`“${ask}”`}</Text>
}

/** "4 edits in 4 files", its line counts and age, and the prompt that started the turn, quoted whole. */
export function headTree(ui: Ui, model: PaneModel) {
  const { Box, Text } = ui
  const w = words()
  const sum = totals(model.steps)
  const facts = [`${w.linesAdded(sum.add)}, ${w.removedCount(sum.del)}`, model.age ?? ''].filter(Boolean).join(' · ')
  const ask = model.ask ?? ''

  return (
    <Box key="rt-head" flexDirection="column">
      <Text size="heading" weight="semibold">{w.editsInFiles(model.steps.length, sum.files)}</Text>
      <Text dimColor>{facts}</Text>
      {askLine(ui, ask)}
    </Box>
  )
}

// Claude's own line on the edit, its loading bar while it comes, or nothing.
function noteOf(ui: Ui, model: PaneModel, step: ReplayStep) {
  const { Svg, Text } = ui
  if (step.said !== undefined) return <Text key="rt-said">{step.said}</Text>
  if (model.explain !== 'pending') return null
  const bar = pendingSvg(model.width, model.theme)

  return <Svg key="rt-pending" {...motion.pic('rt-pending', { source: bar.source, alt: words().explaining, width: model.width, height: bar.height })} />
}

/** The edit's file as an absolute path: a step keeps it relative to the session's folder. */
export const stepPath = (file: string, cwd: string): string => (isRootedPath(file) ? file : `${cwd.replace(/[\\/]$/, '')}/${file}`)

// The file's name: a press that opens it with its hover card where the page gives a way (the desktop), else words.
function fileName(ui: Ui, step: ReplayStep, files: StepFiles | undefined) {
  if (files === undefined) return <ui.Text size="heading" weight="semibold">{baseName(step.file)}</ui.Text>
  const path = stepPath(step.file, files.cwd)
  const peek = files.peeks[path]
  // Under the turn's overview: its card opens upward, over what was written before it, so the diff and the buttons
  // written after it never cut it (kit/file-ref.tsx).
  return fileRef(ui, { path, key: 'rt-file', cwd: files.cwd, ...(files.editor ? { editor: files.editor } : {}), onOpen: () => files.open(path), now: files.now, isCardless: files.isCardless, isAbove: true, ...(peek ? { peek } : {}) })
}

/** "Edit 2 / 4" with its counts, the file, what was done and where, Claude's line on it and the plan step it served. */
export function stepTree(ui: Ui, model: PaneModel, at: { step: ReplayStep; files?: StepFiles }) {
  const { step } = at
  const { Box, Text } = ui
  const w = words()
  const { add, del } = countChanges(step.diff)
  // The sentence names the file and the line above shows it: only its folder is added, the tool's own name last.
  const meta = [doingOf(step), folderOf(step.file) || w.projectRoot, step.note, step.tool].filter(Boolean).join(' · ')

  return (
    <Box key="rt-step" flexDirection="column" rowGap={1}>
      <Box flexDirection="column">
        <Box flexDirection="row" justifyContent="space-between" columnGap={2}>
          <Text dimColor weight="semibold">{w.editNumber(model.index + 1, model.steps.length)}</Text>
          <Text>
            <Text color="success">{`+${add}`}</Text>
            <Text color="error">{`  −${del}`}</Text>
          </Text>
        </Box>
        {fileName(ui, step, at.files)}
        <Text dimColor>{meta}</Text>
      </Box>
      {noteOf(ui, model, step)}
      {step.plan === undefined ? null : (
        <Text key="rt-plan">
          <Text bold>{w.planStep(step.plan.index, step.plan.total)}</Text>
          {step.plan.title === '' ? null : <Text dimColor>{` · ${step.plan.title}`}</Text>}
        </Text>
      )}
    </Box>
  )
}

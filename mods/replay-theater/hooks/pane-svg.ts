import { countChanges } from './diff'
import { plainCall } from './kit/plain'
import { doneOf } from './kit/plain-done'
import { lang } from './lang'
import type { ReplayExplain, ReplayStep } from '../types'
import { escape, fit, measure } from './ui/svg'
import { DOT_CSS, stepDot, stepRail } from './ui/steps'
import { svgDoc } from './ui/theme'
import type { Theme } from './ui/theme'
import { words } from './words'

// `ask` is the prompt that started the turn and `age` how long ago it ended ("3m ago"); '' when unknown.
// byCommands: Bash calls of the turn that may have changed files, which no step shows.
export type PaneModel = { steps: ReplayStep[]; index: number; explain: ReplayExplain; theme: Theme; width: number; ask?: string; age?: string; byCommands?: number }

const ROW = 32
const ROWS_MAX = 8
// The list's first row sits this far down, so the live step's tint is not cut at the frame's top.
const LIST_TOP = 2
const DOT_X = 16
const NAME_X = 38
const COUNT_SIZE = 11.5
const CSS = `${DOT_CSS}.row-on{fill:var(--track)}`
const SHIMMER_CSS = '.shimmer{animation:sh 1.4s steps(7,end) infinite}@keyframes sh{50%{opacity:.45}}'
const SHIMMER = { h: 10, share: 0.55 } as const

export const baseName = (file: string): string => file.split('/').pop() ?? file
export const folderOf = (file: string): string => (file.includes('/') ? file.slice(0, file.lastIndexOf('/')) : '')

export function totals(steps: ReplayStep[]): { add: number; del: number; files: number } {
  const counts = steps.map(step => countChanges(step.diff))

  return {
    add: counts.reduce((sum, c) => sum + c.add, 0),
    del: counts.reduce((sum, c) => sum + c.del, 0),
    files: new Set(steps.map(step => step.file)).size,
  }
}

export function windowOf(total: number, current: number): { start: number; end: number } {
  if (total <= ROWS_MAX) return { start: 0, end: total }
  const start = Math.max(0, Math.min(current - 2, total - ROWS_MAX))

  return { start, end: start + ROWS_MAX }
}

function counts(step: ReplayStep, right: number, cy: number): { svg: string; width: number } {
  const { add, del } = countChanges(step.diff)
  const minus = `−${del}`
  const plus = `+${add}`
  const plusEnd = right - measure(minus, COUNT_SIZE, true) - 8
  const svg = `<text x="${plusEnd}" y="${cy + 4}" text-anchor="end" class="mono micro f-ok">${plus}</text><text x="${right}" y="${cy + 4}" text-anchor="end" class="mono micro f-danger">${minus}</text>`

  return { svg, width: right - plusEnd + measure(plus, COUNT_SIZE, true) }
}

function stateOf(k: number, index: number): 'current' | 'done' | 'next' {
  if (k === index) return 'current'

  return k < index ? 'done' : 'next'
}

function row(model: PaneModel, k: number, cy: number): string {
  const step = model.steps[k] as ReplayStep
  const state = stateOf(k, model.index)
  const right = counts(step, model.width - 10, cy)
  const room = model.width - NAME_X - right.width - 14
  const name = fit(baseName(step.file), room, 13)
  const nameCls = state === 'current' ? 'title hi' : 'label mid'
  const folder = folderOf(step.file)
  const folderRoom = room - measure(name, 13) - 10
  const dim = folder === '' || folderRoom < 24 ? '' : `<tspan dx="8" class="label lo">${escape(fit(folder, folderRoom, 12))}</tspan>`
  const label = `<text x="${NAME_X}" y="${cy + 4.5}"><tspan class="${nameCls}">${escape(name)}</tspan>${dim}</text>`

  return `${stepDot({ cx: DOT_X, cy, n: k + 1, state })}${label}${right.svg}`
}

// Every edit of the turn as a numbered circle on a rail: the words about the turn are native text above it (pane.tsx).
export function overviewSvg(model: PaneModel): { source: string; height: number } {
  const shown = windowOf(model.steps.length, model.index)
  const centers = Array.from({ length: shown.end - shown.start }, (_, n) => LIST_TOP + n * ROW + ROW / 2)
  const rails = centers.slice(1).map((cy, n) => stepRail(DOT_X, centers[n] as number, cy))
  const rows = centers.map((cy, n) => row(model, shown.start + n, cy))
  const at = model.index - shown.start
  const tint = at >= 0 && at < centers.length ? `<rect x="0" y="${(centers[at] as number) - 15}" width="${model.width}" height="30" rx="8" class="row-on"/>` : ''
  const more = moreLines(model.steps.length, shown, LIST_TOP + centers.length * ROW)
  const height = LIST_TOP + centers.length * ROW + more.height + 4

  return { source: svgDoc({ width: model.width, height, theme: model.theme }, [tint, ...rails, ...rows, more.svg].join(''), CSS), height }
}

function moreLines(total: number, shown: { start: number; end: number }, top: number): { svg: string; height: number } {
  const w = words()
  const parts = [shown.start > 0 ? w.earlier(shown.start) : '', shown.end < total ? w.moreEdits(total - shown.end) : ''].filter(Boolean)
  if (parts.length === 0) return { svg: '', height: 0 }

  return { svg: `<text x="${NAME_X}" y="${top + 14}" class="micro lo">${parts.join(' · ')}</text>`, height: 20 }
}

// While Claude's words on the edit are still coming: the loading bar of DESIGN.md §4, still when motion is reduced.
export function pendingSvg(width: number, theme: PaneModel['theme']): { source: string; height: number } {
  const bar = `<rect x="0" y="0" width="${Math.round(width * SHIMMER.share)}" height="${SHIMMER.h}" rx="${SHIMMER.h / 2}" fill="var(--track)" class="shimmer"/>`

  return { source: svgDoc({ width, height: SHIMMER.h, theme }, bar, SHIMMER_CSS), height: SHIMMER.h }
}

// What the step did in plain words, said as done (it is a replay), with the tool's own name kept last for whoever wants it.
export const doingOf = (step: ReplayStep): string => doneOf(plainCall(step.tool, { file_path: step.file, notebook_path: step.file }, lang()), lang())

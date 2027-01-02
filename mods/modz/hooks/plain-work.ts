// How a step icon moves while its work goes on (rule D): the cells that show the work are named by an attribute, and
// the style plays them. Every move is in whole cells or whole pixels, stepped, so the icon stays sharp in motion, and
// every rule leaves the cells at rest as the still picture shows them: under reduced motion the icon is that still.
import type { Work } from './plain-glyphs'

export type Motion = Work | 'tick'

type At = { row: number; col: number; index: number; isTone: boolean }
// `cellAttrs` names moving cells of the picture; `lit`: the picture's tone cells drawn again at the full colour, each
// named for its turn, laid over it.
export type Moving = { cellAttrs?: (at: At) => string; overlay?: string; lit?: (at: At) => string }

const LOOP_S: Record<Motion, number> = {
  scan: 1.4, write: 1.6, caret: 1, sweep: 1.6, spin: 1.4, ticks: 1.6, list: 1.6, twinkle: 1.6, breathe: 1.8, tick: 1.1,
}
// The tick draws itself in the first part of its one pass (about 320 ms of 1.1 s), then holds.
const TICK_SPAN = 0.3
const TONE = 0.45
const BREATHE_LOW = 0.45
const PCT = 100
const EPS = 0.01

const pct = (share: number): string => `${Math.round(share * PCT * PCT) / PCT}%`
const cls = (name: string): string => ` class="${name}"`

type Cell = { row: number; col: number; isTone: boolean }

function cellsOf(grid: readonly string[]): Cell[] {
  return grid.flatMap((line, row) => [...line].flatMap((c, col) => (c === 'X' || c === 'o' ? [{ row, col, isTone: c === 'o' }] : [])))
}

// Which cells take part in a work, and the order each one plays in (its rank among the distinct places).
type Cast = { isIn: (cell: Cell) => boolean; place: (cell: Cell) => number }

function castOf(work: Motion, grid: readonly string[]): Cast | null {
  const all = cellsOf(grid)
  const lowest = Math.max(...all.filter(cell => !cell.isTone).map(cell => cell.row))
  const tones = all.filter(cell => cell.isTone)
  const lastRow = grid.length - 1
  if (work === 'write') return { isIn: c => c.isTone && c.row === lastRow, place: c => c.col }
  if (work === 'caret') return { isIn: c => !c.isTone && c.row === lowest && c.col >= grid[lowest]!.indexOf('X', 2), place: () => 0 }
  if (work === 'spin') return { isIn: c => c.isTone, place: c => c.col }
  if (work === 'ticks' || work === 'tick') return { isIn: c => !c.isTone, place: c => c.col }
  if (work === 'list') return { isIn: c => c.isTone, place: c => c.row }
  if (work === 'twinkle') return { isIn: c => c.isTone, place: c => tones.findIndex(t => t.row === c.row && t.col === c.col) }

  return null
}

function ranks(work: Motion, grid: readonly string[]): { cast: Cast; order: number[] } | null {
  const cast = castOf(work, grid)
  if (cast === null) return null
  const order = [...new Set(cellsOf(grid).filter(cast.isIn).map(cast.place))].sort((a, b) => a - b)

  return { cast, order }
}

// A light runs down the page, a row at a time.
const SCAN_BAR = '<rect x="1" y="1" width="14" height="2" class="k w-scan" fill-opacity=".5"/>'

/** The attributes and overlay that put a work on a grid's cells. */
export function workOf(work: Motion, grid: readonly string[]): Moving {
  if (work === 'scan') return { overlay: SCAN_BAR }
  if (work === 'sweep') return { cellAttrs: () => cls('w-sw') }
  if (work === 'breathe') return { cellAttrs: () => cls('w-br') }
  const ranked = ranks(work, grid)
  if (ranked === null) return {}
  const { cast, order } = ranked
  const named = (at: At): string => (cast.isIn(at) ? cls(`w-${work}${order.indexOf(cast.place(at))}`) : '')
  if (work === 'spin' || work === 'list' || work === 'twinkle') return { lit: at => named({ ...at, isTone: true }) }

  return { cellAttrs: at => (cast.isIn(at) ? cls(`w-${work}${order.indexOf(cast.place(at))}`) : '') }
}

// Hidden until its turn, then shown for the rest of the pass.
function revealRule(name: string, at: number, seconds: number, isLoop: boolean): string {
  return `.${name}{animation:${name} ${seconds}s steps(1,end) ${isLoop ? 'infinite' : 'both'}}@keyframes ${name}{0%,${pct(at)}{opacity:0}${pct(at + EPS / PCT)},100%{opacity:1}}`
}

// A lit copy of a tone cell, unseen at rest, shown at the full colour while its turn lasts: opacity only, so the frame
// stays cheap to draw (2026-12-06), and the still picture is the rest state.
function litRule(name: string, from: number, to: number, seconds: number): string {
  const head = from === 0 ? '' : `0%,${pct(from)}{opacity:0}`
  const lit = `${from === 0 ? '0%' : pct(from + EPS / PCT)},${pct(to)}{opacity:1}`

  return `.${name}{opacity:0;animation:${name} ${seconds}s steps(1,end) infinite}@keyframes ${name}{${head}${lit}${pct(to + EPS / PCT)},100%{opacity:0}}`
}

const FIXED: Partial<Record<Motion, (s: number) => string>> = {
  scan: s => `.w-scan{animation:w-scan ${s}s steps(6,end) infinite}@keyframes w-scan{from{transform:translateY(0)}to{transform:translateY(12px)}}`,
  sweep: s => `.w-sw{animation:w-sw ${s}s steps(1,end) infinite}@keyframes w-sw{0%{transform:translate(-1px,0)}25%{transform:translate(0,-1px)}50%{transform:translate(1px,0)}75%{transform:translate(0,1px)}}`,
  breathe: s => `.w-br{animation:w-br ${s}s steps(${Math.round(s * 5)},end) infinite}@keyframes w-br{50%{opacity:${BREATHE_LOW}}}`,
  caret: s => `.w-caret0{animation:w-caret0 ${s}s steps(1,end) infinite}@keyframes w-caret0{50%{opacity:0}}`,
}

/** The style a work needs on a grid: only the rules for the cells it names. */
export function workCss(work: Motion, grid: readonly string[]): string {
  const seconds = LOOP_S[work]
  const fixed = FIXED[work]
  if (fixed !== undefined) return fixed(seconds)
  const ranked = ranks(work, grid)
  if (ranked === null) return ''
  const n = ranked.order.length
  const isLit = work === 'spin' || work === 'list' || work === 'twinkle'

  return ranked.order.map((_, i) => {
    const name = `w-${work}${i}`
    if (isLit) return litRule(name, i / n, (i + 1) / n, seconds)
    const span = work === 'tick' ? TICK_SPAN : 1

    return revealRule(name, ((i + 1) / (n + 1)) * span, seconds, work !== 'tick')
  }).join('')
}

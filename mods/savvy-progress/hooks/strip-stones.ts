import { t } from './i18n'
import { cardSvg, hoverPair } from './strip-card'
import type { Box, CardLine } from './strip-card'
import { groundLine, groundY } from './strip-land'
import type { Layout, Step } from './strip-scene'

// The plan as a path of stones in the scene's ground: a done step a small tick (drawn once, the moment it is seen
// done), the step under way a ring, the rest an empty stone; under a stone, a square per helper that worked on it.
// Hovering a stone opens its card: which step, how it stands, its words, and who worked on it.

// The plan's path runs this far under the ground's surface, so the crab stands over its stone, not on it.
export const PATH_LIFT = 8
// Room past each end of the path for half a crab and its bubble (strip-scene.ts).
export const EDGE = 36
// Past this many steps the stones would touch: the path alone tells how far the plan is.
const STONES_MAX = 24
const PIPS = { shown: 4, size: 3, step: 4.5, y: 7.5 }
const HIT = { half: 12, min: 5 }
const SUBJECT_LINES = 3

export const isDone = (step: Step): boolean => step.status === 'completed'

type Mark = { isCurrent: boolean; isTicked: boolean; isLive: boolean }

// The step under way pulses only while the session's crab works on it; idle, it is a still ring.
const markOf = (step: Step, mark: Mark): string => {
  if (isDone(step)) return `<circle class="b-ok" r="5"/><path class="i-ok${mark.isTicked ? ' tk' : ''}" d="M-2.5 .1l1.7 1.8 3.3-3.6" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`
  if (mark.isCurrent) return `<circle class="i-run${mark.isLive ? ' now' : ''}" r="5.5" fill="none" stroke-width="1.5"/><circle class="f-run" r="2.6"/>`

  return '<circle class="card i-m" r="3" stroke-width="1.2"/>'
}

const stoneY = (x: number): number => groundY(x) + PATH_LIFT

function stone(step: Step, i: number, lay: Layout, track: Track): string {
  const x = lay.at[i] ?? lay.x0
  const crew = (step.crew ?? []).slice(0, PIPS.shown)
  // One small square per helper that worked on the step, in its shell's colour, under the stone.
  const pips = crew.map((a, k) => `<rect x="${((k - (crew.length - 1) / 2) * PIPS.step - PIPS.size / 2).toFixed(1)}" y="${PIPS.y}" width="${PIPS.size}" height="${PIPS.size}" rx=".6" fill="${a.shell}"/>`).join('')

  return `<g transform="translate(${x.toFixed(1)},${stoneY(x).toFixed(1)})">${markOf(step, { isCurrent: i === lay.standIndex && step.status === 'in_progress', isTicked: track.ticked.includes(i), isLive: track.isLive })}${pips}</g>`
}

function stateOf(step: Step, i: number, lay: Pick<Layout, 'standIndex'>): { text: string; tone?: string } {
  const card = t().stripCard
  if (isDone(step)) return { text: card.done, tone: 'f-ok' }

  return i === lay.standIndex && step.status === 'in_progress' ? { text: card.now, tone: 'f-run' } : { text: card.next }
}

/** A plan step's card: its place and state, its words, who worked on it. */
export function stoneLines(step: Step, i: number, lay: Pick<Layout, 'at' | 'standIndex'>): CardLine[] {
  const state = stateOf(step, i, lay)
  const names = (step.crew ?? []).map(a => a.name)
  const isWorked = isDone(step) || state.tone === 'f-run'
  const by = names.length > 0 ? names.join(', ') : isWorked ? 'Claude' : ''

  return [
    { text: `${t().stripPlanAt(i + 1, lay.at.length)} · ${state.text}`, isBold: true, ...(state.tone === undefined ? {} : { tone: state.tone }) },
    { text: step.subject, max: SUBJECT_LINES },
    ...(by === '' ? [] : [{ label: t().stripCard.by, text: by, max: 2 }]),
  ]
}

/** Each stone's hover pair, for the scene's top layer. */
export function stoneHovers(steps: readonly Step[], lay: Layout, box: Box): string {
  if (steps.length > STONES_MAX) return ''
  const gap = steps.length < 2 ? HIT.half * 2 : ((lay.at[1] ?? 0) - (lay.at[0] ?? 0)) / 2
  const half = Math.max(HIT.min, Math.min(HIT.half, gap))

  return steps
    .map((step, i) => {
      const x = lay.at[i] ?? lay.x0
      const target = { x, y: stoneY(x), halfW: half, halfH: HIT.half }

      return hoverPair(target, cardSvg(`s${i + 1}`, stoneLines(step, i, lay), target, box))
    })
    .join('')
}

// The flag at the path's end; it turns green once every step is done.
const goal = (x: number, isReached: boolean): string =>
  `<g transform="translate(${x.toFixed(1)},${groundY(x).toFixed(1)})" shape-rendering="crispEdges"><rect class="m" x="0" y="-17" width="1.5" height="17"/><g class="wave"><rect class="${isReached ? 'f-ok' : 'm'}" x="1.5" y="-17" width="8" height="5.5"/></g></g>`

/** `ticked`: the steps just seen done, whose tick draws itself; `isLive`: the session's crab is at work. */
export type Track = { ticked: readonly number[]; isLive: boolean }

/** The path, its stones and the flag. */
export function trackSvg(steps: readonly Step[], lay: Layout, track: Track): string {
  if (steps.length === 0) return ''
  const line = (cls: string, to: number, more = '') => `<path class="${cls}" d="${groundLine(lay.x0, to, PATH_LIFT)}" fill="none" stroke-width="2" stroke-linecap="round"${more}/>`
  const isReached = steps.every(isDone)
  const stones = steps.length > STONES_MAX ? '' : steps.map((step, i) => stone(step, i, lay, track)).join('')

  return line('i-m', lay.x1, ' opacity=".4"') + (isReached || lay.standIndex > 0 ? line('i-ok', isReached ? lay.x1 : lay.stand) : '') + stones + goal(lay.x1 + EDGE + 2, isReached)
}

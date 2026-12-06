import { isWorking } from './crew-state'
import { crabRects } from './crabs'
import { FOOT_CELL, FOOT_SAMPLE } from './foot-client'
import type { FootLine, FootProps, FootStep, FootThing } from './foot-client'
import { lookOf } from './identity'
import type { CardLine } from './strip-card'
import { linesOf } from './strip-crew'
import { riseAt, thingsAt } from './strip-land'
import { layoutOf, leadCard, leadDress } from './strip-scene'
import type { SceneSpec } from './strip-scene'
import { isDone, stoneLines } from './strip-stones'
import { dressOf } from './tiers'

// The session's scene on the message box's top edge (`/skin world on`, desktop): the plan's steps along the edge, the
// session crab at its step, the helpers beside it. Built here as plain data; hooks/foot-client.tsx draws it in cells,
// moves it and opens the cards, with no redraw of this mod's.

/** More steps than this draw no dots: the crabs stand at the plan's place along a bare edge. */
export const FOOT_STEPS_MAX = 24
/** The helpers drawn beside the session crab, the newest; the others are named in the Agents pane. */
export const FOOT_HELPERS_MAX = 6

// The inks of what grows on the ground (strip-land.ts names them by class): a colour of the page's own where the
// strip uses a wash of white or black, so they sit on the backdrop in light and in dark.
const INK: Record<string, string> = { tuft: '#5FA86A', rock: 'subtle', stem: 'inactive', 'f-plan': '#E07BC0', 'f-warn': '#E9B949', 'f-danger': '#F2727F' }

// The strip's own land across the scene's width: the ground's shape sampled along it, and what grows on it.
function landOf(wide: number): { rise: number[]; things: FootThing[] } {
  const rise = Array.from({ length: Math.ceil(wide / FOOT_SAMPLE) + 1 }, (_, i) => Math.round(riseAt(i * FOOT_SAMPLE) * 2) / 2)
  const things = thingsAt(wide).map(thing => ({ x: Math.round(thing.x), isFront: thing.isFront, boxes: thing.boxes.map(([cls, ...box]) => [INK[cls] ?? 'subtle', ...box] as FootThing['boxes'][number]) }))

  return { rise, things }
}

const plain = (lines: readonly CardLine[]): FootLine[] => lines.map(({ text, label, isBold }) => ({ text, ...(label === undefined ? {} : { label }), ...(isBold ? { isBold } : {}) }))

export function footOf(spec: SceneSpec, cols: number): FootProps {
  const lay = layoutOf(spec)
  const now = spec.now ?? 0
  const steps = spec.steps.length > FOOT_STEPS_MAX ? [] : spec.steps
  const main = spec.crew.find(a => a.isMain === true)

  return {
    cols,
    ...landOf(cols * FOOT_CELL.w),
    steps: steps.map((step, i): FootStep => ({ state: isDone(step) ? 'done' : i === lay.standIndex && step.status === 'in_progress' ? 'now' : 'next', lines: plain(stoneLines(step, i, lay)) })),
    stand: spec.steps.length === 0 ? -1 : lay.standIndex / Math.max(1, spec.steps.length - 1),
    lead: { id: 'lead', rects: crabRects(leadDress(spec)), lines: plain(leadCard(spec)), isMoving: main !== undefined, isNew: false, isLeaving: false },
    helpers: (spec.helpers ?? []).slice(-FOOT_HELPERS_MAX).map(helper => ({
      id: helper.run.id,
      rects: crabRects({ ...dressOf(helper.run), look: lookOf(helper.run) }),
      lines: plain(linesOf(helper, now)),
      isMoving: isWorking(helper.run) && helper.motion !== 'leave',
      isNew: helper.motion === 'arrive',
      isLeaving: helper.motion === 'leave',
    })),
  }
}

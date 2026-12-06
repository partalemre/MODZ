import { isWorking } from './crew-state'
import { crabRects } from './crabs'
import type { CrabRect } from './crabs'
import { lookOf } from './identity'
import type { CardLine } from './strip-card'
import { linesOf } from './strip-crew'
import { layoutOf, leadCard, leadDress } from './strip-scene'
import type { SceneSpec } from './strip-scene'
import { isDone, stoneLines } from './strip-stones'
import { dressOf } from './tiers'

// The session's scene on the message box's top edge (`/skin world on`, desktop): the plan's steps along the edge, the
// session crab at its step, the helpers beside it. Built here as plain data; hooks/foot-client.tsx draws it in cells,
// moves it and opens the cards, with no redraw of this mod's.

export type FootLine = { text: string; label?: string; isBold?: boolean }
export type FootStep = { state: 'done' | 'now' | 'next'; lines: FootLine[] }
/** `isMoving`: at work, so its legs step; `isNew`: just started, so it drops in; `isLeaving`: just ended, drawn dim. */
export type FootCrab = { id: string; rects: CrabRect[]; lines: FootLine[]; isMoving: boolean; isNew: boolean; isLeaving: boolean }
export type FootProps = { cols: number; steps: FootStep[]; stand: number; lead: FootCrab; helpers: FootCrab[] }

/** More steps than this draw no dots: the crabs stand at the plan's place along a bare edge. */
export const FOOT_STEPS_MAX = 24
/** The helpers drawn beside the session crab, the newest; the others are named in the Agents pane. */
export const FOOT_HELPERS_MAX = 6

const plain = (lines: readonly CardLine[]): FootLine[] => lines.map(({ text, label, isBold }) => ({ text, ...(label === undefined ? {} : { label }), ...(isBold ? { isBold } : {}) }))

export function footOf(spec: SceneSpec, cols: number): FootProps {
  const lay = layoutOf(spec)
  const now = spec.now ?? 0
  const steps = spec.steps.length > FOOT_STEPS_MAX ? [] : spec.steps
  const main = spec.crew.find(a => a.isMain === true)

  return {
    cols,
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

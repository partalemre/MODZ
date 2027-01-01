// The hour's light on the crabs (hooks/foot-hook.tsx): a crab keeps its own colours, moved a little to the shore's, and
// throws a shadow on the sand, so it stands on the beach behind the chat and not on a strip of its own.
import type { FootProps, FootRect } from './foot-client'
import type { Air } from './foot-air'
import { ink } from './foot-ink'
import { FOOT_ROWS, GROUND, crabGround } from './foot-lay'
import type { Laid } from './foot-lay'
import { mix } from './shore-ink'
import type { Inks } from './shore-ink'
import type { Phase } from './sun'

type Ui = Record<string, any>

// How much of a crab's colour the hour takes: least by day, most by night, never so much that one is mistaken for another.
const TAKES: Record<Phase, number> = { day: 0.05, dawn: 0.12, dusk: 0.15, night: 0.2 }
const SOLID = /^#[0-9a-f]{6}$/i

/** The scene's facts with every crab in the light of `phase`. */
export function inLight(props: FootProps, phase: Phase, inks: Inks): FootProps {
  const lit = (rects: readonly FootRect[]): FootRect[] => rects.map(([x, y, w, h, c, part]): FootRect => [x, y, w, h, SOLID.test(c) ? mix(c, inks.sand2, TAKES[phase]) : c, part])
  const own = <T extends FootProps['lead']>(crab: T): T => ({ ...crab, rects: lit(crab.rects) })

  return { ...props, lead: own(props.lead), helpers: props.helpers.map(own) }
}

// A shadow on the sand: strips from the feet up, each farther to the side the light falls to and fainter. The sun and
// the moon keep to the window's left (backdrop-light.ts), so every shadow falls to the right.
const STRIPS = [{ alpha: 0.38, by: 0 }, { alpha: 0.28, by: 0.2 }, { alpha: 0.16, by: 0.44 }] as const
const SHADOW = { tall: 2.5, wide: 0.86, thins: 0.2 }

/** One crab's shadow, with its middle at `x`. */
export const shadowOf = (ui: Ui, { lean }: Pick<Air, 'lean'>, at: { key: string; x: number; half: number; rows: number }) =>
  STRIPS.slice(0, lean === 0 ? 1 : STRIPS.length).map(({ alpha, by }, k) => {
    const reach = at.half * (SHADOW.wide - k * SHADOW.thins)

    return ink(ui, at.rows, { key: `${at.key}${k}`, x: at.x - reach + at.half * 2 * by * lean, lift: GROUND + 1 + k * SHADOW.tall, w: reach * 2, h: SHADOW.tall, c: `rgba(0,0,0,${alpha})` })
  })

/** The shadows of the crabs, one after another. `off`: how far from its place each is, null for one that is drawn on
 *  its way by its own Client, shadow and all. */
export const shadows = (ui: Ui, scene: { laid: Laid; cols: number; air: Air }, off: readonly (number | null)[] = []) =>
  crabGround(scene.laid, scene.cols).flatMap(({ x, half }, i) => (off[i] === null ? [] : shadowOf(ui, scene.air, { key: `cast${i}`, x: x + (off[i] ?? 0), half, rows: FOOT_ROWS.rest })))

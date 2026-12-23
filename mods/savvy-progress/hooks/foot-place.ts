// Where the foot scene's landmarks stand (a windmill, a cabin, a pond with a duck) and what they look like. Every still
// or living Client of the scene works the same places out from the same facts, so the mill's sails turn on its tower
// and nothing grows in the pond. A place too full for one of them simply goes without it.
import { cellWidth } from './foot-grain'
import { FLAG, crabGround, flagWide, layout } from './foot-lay'
import type { Laid } from './foot-lay'
import { meets, seeded, spriteBoxes } from './foot-sprite'

type Span = [from: number, to: number]

/** Clear of the scene's ends by this, in points. */
export const EDGE = 12
// Each plan's mark is kept clear this far to each side, so no leaf ever touches one.
const MARK_CLEAR = 15

/** Where nothing grows, in points along the scene: under each crab from side to side, at each of the plan's marks,
 *  and at the flag. */
export function clearOf(laid: Laid, cols: number): Span[] {
  const lay = layout(laid, cols)

  return [
    ...crabGround(laid, cols).map((at): Span => [at.x - at.half, at.x + at.half]),
    ...(laid.count === undefined ? [] : [[lay.flag - FLAG.clear, lay.flag + flagWide(laid.count)] as Span]),
    ...lay.steps.map((x): Span => [x - MARK_CLEAR, x + MARK_CLEAR]),
  ]
}

const sprite = (rows: readonly string[]) => (inks: Record<string, string>) => ({ boxes: spriteBoxes(rows, inks), tall: rows.length, wide: rows[0]?.length ?? 0 })

/** The windmill: its tower's sprite; its sails turn about `hub` pixels over its foot, `arm` squares long (hooks/foot-life.tsx). */
export const MILL = {
  half: 19, lift: 4, dot: 1.5, hub: 10.5, arm: 4,
  sprite: sprite(['....rr....', '...rrrq...', '..rrrrqq..', '..wwwwvv..', '..wwwwvv..', '..wyywvv..', '..wyywvv..', '..wwwwvv..', '..wwwwvv..', '.wwwwwvvv.', '.wwwddvvv.', '.wwwddvvv.', '.wwwddvvv.']),
}
/** The cabin: a pitched roof, a lit window by night and a chimney whose smoke rises from `flue`. */
export const CABIN = {
  half: 14, lift: 3, dot: 1.5, flue: { x: 6, lift: 18 },
  sprite: sprite(['............qq..', '......rr....qq..', '....rrrrrr..qq..', '..rrrrrrrrrrqq..', 'rrrrrrrrrrrrrrrr', '.wwwwwwwwwwwwvv.', '.wyywwddwwyywvv.', '.wyywwddwwyywvv.', '.wwwwwddwwwwwvv.', '.wwwwwddwwwwwvv.']),
}
export const POND = { half: 24 }

export type Landmarks = { mill?: number; cabin?: number; pond?: number }
const TRIES = 24

/** Where each landmark stands: the first of its seeded tries that is clear of the crabs, the plan and the others. */
export function landmarks(laid: Laid, cols: number): Landmarks {
  const wide = cols * cellWidth()
  const taken = clearOf(laid, cols)
  const found: Landmarks = {}
  for (const [i, [name, half]] of ([['mill', MILL.half], ['pond', POND.half], ['cabin', CABIN.half]] as const).entries()) {
    const x = Array.from({ length: TRIES }, (_, k) => EDGE + half + seeded(k, 41 + i) * (wide - 2 * (EDGE + half))).find(at => at - half >= EDGE && !meets(at, half, taken))
    if (x === undefined) continue
    found[name] = x
    taken.push([x - half, x + half])
  }

  return found
}

/** The landmarks' own ground, where nothing else grows. */
export const landmarkSpans = (at: Landmarks): Span[] =>
  ([[at.mill, MILL.half], [at.pond, POND.half], [at.cabin, CABIN.half]] as const).flatMap(([x, half]): Span[] => (x === undefined ? [] : [[x - half, x + half]]))

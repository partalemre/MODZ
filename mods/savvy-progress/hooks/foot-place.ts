// Where the foot scene's landmarks stand (a parasol or a beached boat, a campfire, a sandcastle with a gull about it) and
// what they look like. Every drawer of the scene works the same places out from the same facts, so the flames burn on
// their wood and nothing grows in the castle. A place too full for one of them simply goes without it.
import type { Air } from './foot-air'
import { cellWidth, dotOf } from './foot-grain'
import { FLAG, STUD, crabGround, flagWide, isStudded, layout } from './foot-lay'
import type { Laid } from './foot-lay'
import { meets, seeded } from './foot-sprite'
import { BIG } from './shore-things'
import { groundOf, isWhite } from './sun'
import type { Ground } from './sun'
import type { Big } from './shore-things'

type Span = [from: number, to: number]

/** Clear of the scene's ends by this, in points. */
export const EDGE = 12
// Each plan's mark is kept clear this far to each side, so no leaf ever touches one: a badge, and a stud with its rim.
const MARK_CLEAR = 15
const STUD_CLEAR = STUD.w / 2 + 3

/** Where nothing grows, in points along the scene: under each crab from side to side, at each of the plan's marks,
 *  and at the flag. `isBehind`: for what stands up the sand, behind the road. A stud is so low that such a thing is
 *  seen over it, and a long plan's studs stand so close that, kept clear of, they left the whole beach bare. */
export function clearOf(laid: Laid, cols: number, isBehind = false): Span[] {
  const lay = layout(laid, cols)
  const isLow = isStudded(laid)
  const clear = isLow ? STUD_CLEAR : MARK_CLEAR

  return [
    ...crabGround(laid, cols).map((at): Span => [at.x - at.half, at.x + at.half]),
    ...(laid.count === undefined ? [] : [[lay.flag - FLAG.clear, lay.flag + flagWide(laid.count)] as Span]),
    ...(isLow && isBehind ? [] : lay.steps.map((x): Span => [x - clear, x + clear])),
  ]
}

/** How far to each side a landmark reaches, how far up the sand it stands and the points a pixel of it takes. */
export const MARKS = {
  shade: { half: 26, lift: 6, dot: 2 },
  castle: { half: 24, lift: 4, dot: 2 },
  fire: { half: 18, lift: 4, dot: 2 },
} as const
export type Mark = keyof typeof MARKS
export type Landmarks = Partial<Record<Mark, number>>

const WARM: readonly Air['season'][] = ['spring', 'summer']
// The park's own: a cat, a simit seller's cart with the gulls about it, a chestnut roaster's brazier; a sheep and a tent
// by its fire in a meadow, a camel in the desert.
const OWN: Readonly<Record<Exclude<Ground, 'beach'>, Readonly<Record<Mark, Big>>>> = {
  park: { shade: 'cat', castle: 'cart', fire: 'brazier' },
  meadow: { shade: 'sheep', castle: 'tent', fire: 'fire' },
  sand: { shade: 'camel', castle: 'tent', fire: 'fire' },
}
/** What stands at a landmark's place: on a beach a parasol under a warm dry sky, else a boat drawn up, a sandcastle and a
 *  campfire; elsewhere the place's own; in snow a crab of snow. */
export function standing(mark: Mark, air: Air): Big {
  const ground = groundOf(air)
  if (mark === 'castle' && isWhite(air)) return 'snowcrab'
  if (ground !== 'beach') return OWN[ground][mark]

  return mark === 'shade' ? (WARM.includes(air.season) && !isWhite(air) ? 'umbrella' : 'boat') : mark
}

/** Over the box's edge, how high a fire's wood or its brazier reaches: the flames burn from there (hooks/foot-life.tsx). */
export const hearth = (air: Air): number => MARKS.fire.lift + (BIG[standing('fire', air)].length - 1) * dotOf(MARKS.fire.dot)

const TRIES = 24
// In the order they are placed, each with its own tries.
const PLACED = [['shade', 41], ['castle', 42], ['fire', 43]] as const

/** Where each landmark stands: the first of its seeded tries that is clear of the crabs, the plan and the others. */
export function landmarks(laid: Laid, cols: number): Landmarks {
  const wide = cols * cellWidth()
  const taken = clearOf(laid, cols, true)
  const found: Landmarks = {}
  for (const [name, salt] of PLACED) {
    const { half } = MARKS[name]
    const x = Array.from({ length: TRIES }, (_, k) => EDGE + half + seeded(k, salt) * (wide - 2 * (EDGE + half))).find(at => at - half >= EDGE && !meets(at, half, taken))
    if (x === undefined) continue
    found[name] = x
    taken.push([x - half, x + half])
  }

  return found
}

/** The landmarks' own ground, where nothing else grows. */
export const landmarkSpans = (at: Landmarks): Span[] =>
  (Object.entries(at) as [Mark, number][]).map(([name, x]): Span => [x - MARKS[name].half, x + MARKS[name].half])

import type { CrabMood } from '../types'
import { crab } from './crabs'
import { restingDress } from './home-dress'
import type { Family } from './species'

import { lookAt } from './identity'
import { FONT } from './theme'

// The home crab's drawn part: the crab in its mood, a nap's two z's over its shoulder. It stands still: the page's
// only loop is the live dot of work under way.

/** What the empty pane draws of the home crab. */
/** `kind`: the session's model family, once known: the home crab is that creature, as in the session's scene. */
export type HomeMark = { mood: CrabMood; kind?: Family }

/** The home crab is the first look: clay, dot eyes, Pip. */
export const HOME_LOOK = lookAt(0)

// The z's sit past the crab's right claw, relative to its 30-cell grid; never smaller than legible.
const SNOOZE = { x1: 27, y1: 6, x2: 30, y2: 2.6, size1: 4.8, size2: 3.5, min1: 9, min2: 7 } as const

const snoozeSvg = (x: number, y: number, scale: number): string => {
  const big = Math.max(SNOOZE.min1, SNOOZE.size1 * scale)
  const small = Math.max(SNOOZE.min2, SNOOZE.size2 * scale)
  const z = (zx: number, zy: number, size: number) =>
    `<text class="m" x="${x + zx * scale}" y="${y + zy * scale}" font-family="${FONT}" font-size="${size}" font-weight="700">z</text>`
  return z(SNOOZE.x1, SNOOZE.y1, big) + z(SNOOZE.x2, SNOOZE.y2, small)
}

/** The home crab at (x, y) in its mood. */
export const homeCrab = (x: number, y: number, opts: { home: HomeMark; scale: number }): string => {
  const { mood } = opts.home
  const body = crab(x, y, { ...restingDress(opts.home.kind), mood, scale: opts.scale })
  return mood === 'sleeping' ? body + snoozeSvg(x, y, opts.scale) : body
}

/** The terminal's crab: a face for each mood. */
export const FACES: Record<CrabMood, string> = { sleeping: '(-_-) zz', working: '(•_•)', happy: '(^_^)', worried: '(°_°;)' }

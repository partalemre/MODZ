import type { ClientModule, ClientSurface } from 'claude-code'

import { isWet } from './foot-air'
import type { Air } from './foot-air'
import { dotOf } from './foot-grain'
import { grovesOf, lettersIn, thing } from './foot-grove'
import { ink } from './foot-ink'
import { FOOT_ROWS } from './foot-lay'
import type { LaidFacts } from './foot-lay'
import { MARKS, landmarks, standing } from './foot-place'
import type { Mark } from './foot-place'
import { spriteBoxes } from './foot-sprite'
import { BIG } from './shore-things'
import type { Inks } from './shore-ink'

// The sand up behind the foot scene's crabs (hooks/foot-hook.tsx): the small things that lie there and the landmarks, a
// parasol or a boat, a sandcastle, a campfire with its light on the sand. Still: no clock, no pointer. What moves about
// them (the flames, the gull) is hooks/foot-life.tsx's.

/** `inks`: the shore's, as the eye sees them over the backdrop's glass (foot-ground.ts). */
export type GroundProps = { cols: number; laid: LaidFacts; air: Air; inks: Inks }

type Ui = Record<string, any>
const ROWS = FOOT_ROWS.rest

/** A campfire burns from dusk on, in any weather but the wet. */
export const isBurning = (air: Air): boolean => air.isNight && !isWet(air)

// The fire's light on the sand about it: one round within another, each in strips a few points tall.
const GLOW = { rounds: [42, 26], strip: 4, flat: 0.7, c: 'rgba(229,150,84,0.16)' }
const glow = (ui: Ui, x: number) =>
  GLOW.rounds.flatMap((reach, i) =>
    Array.from({ length: Math.floor((reach * GLOW.flat) / GLOW.strip) }, (_, k) => {
      const half = Math.round(reach * Math.sqrt(1 - ((k + 0.5) / ((reach * GLOW.flat) / GLOW.strip)) ** 2))

      return ink(ui, ROWS, { key: `glow${i}${k}`, x: x - half, lift: 1 + k * GLOW.strip, w: half * 2, h: GLOW.strip, c: GLOW.c })
    }),
  )

const Far: ClientModule<GroundProps, undefined> = (props, surface: ClientSurface<undefined>) => {
  const ui = surface.elements as Ui
  const { Box } = ui
  const places = landmarks(props.laid, props.cols)
  const letters = lettersIn(props.inks)
  const mark = (name: Mark) => {
    const x = places[name]
    if (x === undefined) return null
    const rows: readonly string[] = BIG[standing(name, props.air)]

    return thing(ui, { key: name, x, lift: MARKS[name].lift, dot: dotOf(MARKS[name].dot), boxes: spriteBoxes(rows, letters), tall: rows.length, wide: rows[0]?.length ?? 0 })
  }

  return (
    <Box width={props.cols} height={ROWS}>
      {places.fire === undefined || !isBurning(props.air) ? null : glow(ui, places.fire)}
      {grovesOf(ui, props, 'far')}
      {grovesOf(ui, props, 'mid')}
      {mark('shade')}
      {mark('castle')}
      {mark('fire')}
    </Box>
  )
}

export default Far

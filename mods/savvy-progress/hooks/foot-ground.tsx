import type { SkyGround } from '../types'
import { SHADE } from './backdrop-scene'
import { SHARE } from './backdrop-weather'
import { FOOT_CELL as CELL, cells } from './foot-ink'
import { skyLookOf } from './sky-look'
import { isDullOf, rgbOf, seenOf } from './sky-palette'
import type { Scheme, Tint } from './sky-palette'
import type { Sky } from './sun'

// The foot scene's own ground (hooks/foot-hook.tsx). The scene floats over the end of the conversation, and what it
// does not paint lets the words through: scrolled up, lines of text ran through the trees and the crabs. So the scene
// paints the ground behind itself in the colour the window's backdrop shows there, and the words pass under it.

type Ui = Record<string, any>

const BLACK = '#000000'

/**
 * The colour the world's backdrop shows at the window's foot (backdrop-scene.ts, worldSvg), in the order it is laid:
 * the wash's haze and its horizon band, which is at full strength that low; a dull sky's veil; the three ranges of
 * hills, each over the last; snow lying on the near one; and the look's glass over it all. Not counted, since they
 * move and are faint there: the glow of the session's mood, fog, and what falls.
 */
export function groundSeen(sky: Sky, scheme: Scheme, ground: SkyGround | null | undefined): string {
  const look = skyLookOf(ground)
  const { haze, horizon } = look.wash(sky, scheme)
  const shade = SHADE[scheme]
  const flake = look.ink[scheme].flake
  const veil: Tint[] = isDullOf(sky.weather) ? [[BLACK, shade.veil]] : []
  const snow: Tint[] = sky.weather === 'snow' ? [[flake[0], flake[1] * SHARE.snowfield]] : []

  return seenOf([haze, horizon, ...veil, [BLACK, shade.far], [BLACK, shade.mid], [BLACK, shade.near], ...snow], scheme, look)
}

// Points over the message box's edge, a row being FOOT_CELL.h of them. Painted whole up to the figures' shoulders;
// over that the ground thins out a point at a time, so it has no upper edge to draw a line across the conversation
// and a colour a shade off the backdrop's draws no box. Higher still nothing is painted: with the chat at its end the
// conversation's last row stands 58 pt over the edge (seen in the app while a turn ran, 2026-12-13), inside the
// scene's four rows, and must stay as crisp as any other.
const SOLID_PT = 47
const FADE_PT = 11

// Slow at both ends: the first steps are next to nothing and the last meet the painted rows.
const eased = (share: number): number => share * share * (3 - 2 * share)

/** The ground as boxes for a scene `rows` high and `cols` wide, to be laid under everything else of the scene. */
export function groundCover(ui: Ui, colour: string, room: { cols: number; rows: number }) {
  const { Box } = ui
  const [red, green, blue] = rgbOf(colour)
  const solid = SOLID_PT / CELL.h
  const step = 1 / CELL.h
  const top = room.rows - solid - FADE_PT * step

  return [
    ...Array.from({ length: FADE_PT }, (_, i) => (
      <Box key={`ground-${i}`} position="absolute" left={0} top={cells(top + i * step)} width={room.cols} height={cells(step)} backgroundColor={`rgba(${red},${green},${blue},${cells(eased((i + 1) / (FADE_PT + 1)))})`} />
    )),
    <Box key="ground" position="absolute" left={0} top={cells(room.rows - solid)} width={room.cols} height={cells(solid)} backgroundColor={colour} />,
  ]
}

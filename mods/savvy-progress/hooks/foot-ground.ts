import type { SkyGround } from '../types'
import { SHADE } from './backdrop-scene'
import { SHARE } from './backdrop-weather'
import { skyLookOf } from './sky-look'
import { isDullOf, seenOf } from './sky-palette'
import type { Scheme, Tint } from './sky-palette'
import type { Sky } from './sun'

// The foot scene's own ground (hooks/foot-hook.tsx). The scene floats over the end of the conversation, and what it
// does not paint lets the words through: scrolled up, lines of text ran through the trees and the crabs. So the scene's
// land (foot-still.tsx) is solid, in the colour the window's backdrop shows there, and the words pass behind it. It ends
// at the hills' own line and fades out at both ends: a block of that colour stood out as a dark box (2026-12-24).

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

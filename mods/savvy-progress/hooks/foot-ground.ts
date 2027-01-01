import type { SkyGround } from '../types'
import { hexOfLch, lchOf } from './lch'
import { INK_NAMES } from './shore-ink'
import type { InkName, Inks } from './shore-ink'
import { skyLookOf } from './sky-look'
import { seenOf } from './sky-palette'
import type { Scheme } from './sky-palette'
import type { Sky } from './sun'

// The foot scene's own inks (hooks/foot-hook.tsx). The scene floats over the end of the conversation, and what it does not
// paint lets the words through: scrolled up, lines of text ran through the crabs. So the scene's sand (foot-still.tsx) is
// solid, and the words pass behind it. It is the beach of the window's backdrop going on: the same inks, as the glass over
// the backdrop lets them through, so no edge shows where the one ends and the other begins (the owner asked for one
// picture, 2027-01-01).

// What stands on the sand here is as near as the crabs are, and no words lie over it: it keeps more light and colour
// than the same thing far down the beach, half the way to the crabs' own.
const NEAR = { l: 1.3, c: 1.25, most: 0.78 }
// The sand itself is the backdrop's; its lit side is what a castle is built of.
const SAND: readonly InkName[] = ['sand0', 'sand2', 'wood']
const nearer = (hex: string): string => {
  const { l, c, h } = lchOf(hex)

  return hexOfLch({ l: Math.max(l, Math.min(NEAR.most, l * NEAR.l)), c: c * NEAR.c, h })
}

/** The shore's inks under `sky` as they reach the eye over the backdrop's glass, for what is drawn over that glass. */
export function groundSeen(sky: Sky, scheme: Scheme, ground: SkyGround | null | undefined): Inks {
  const look = skyLookOf(ground)
  const inks = look.inks(sky, scheme)
  const seen = (name: InkName): string => seenOf([inks[name], 1], scheme, look)

  return Object.fromEntries(INK_NAMES.map(name => [name, scheme === 'light' || SAND.includes(name) ? seen(name) : nearer(seen(name))])) as unknown as Inks
}

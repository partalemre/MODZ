import type { InkName } from './shore-ink'
import type { Season } from './sun'
import type { Weather } from './weather'

// The small things that lie and grow on the sand, as pixel pictures: the foot scene stands them round the crabs
// (foot-near.tsx, foot-far.tsx) and the backdrop lies them along the whole beach (backdrop-sea.ts), the same pictures in
// the same inks, so the sand the crabs walk on and the sand behind the chat are one.

/** The letters of a picture as inks; `.` is no pixel. */
export const LETTERS: Readonly<Record<string, InkName>> = {
  l: 'leaf0', m: 'leaf1', d: 'leaf2', s: 'sand0', t: 'sand1', u: 'sand2', w: 'foam', h: 'house', r: 'roof', p: 'bloom', k: 'wood', b: 'belly', c: 'cloud', i: 'lit', y: 'lamp', a: 'shallow',
}

export const LOW = {
  tuft: ['....l....', '.l..l..m.', '.l..lm.m.', 'dl.lmm.md', '.lmlmdmd.', '..lmmdd..', '...mdd...'],
  sprig: ['..l..', 'l.l.m', 'lmlmd', '.mdd.'],
  shell: ['..w..', '.wpw.', 'wpwpw', '.www.'],
  conch: ['....ww', '.wwwpw', 'wwpppw', '.ww...'],
  star: ['..r..', '.rrr.', 'rrrrr', '.r.r.'],
  pebbles: ['.cc....', 'cccb.c.', 'bbbbccb'],
  rock: ['....cccc....', '..ccccccb...', '.ccccccbbb..', '.cccccbbbbcb', 'cccccbbbbbbb'],
  drift: ['.........kk.', 'kk...kkkkk..', '.kkkkkkkk...', 'uukkkuuuuuu.'],
  flower: ['.p...', 'pyp.p', '.p.pyp', '.l..p', '.ll.l', '..ll.'],
  ripple: ['uuuuuuuuuuu'],
} as const
export type Low = keyof typeof LOW

export const BIG = {
  umbrella: [
    '............r............', '........hhhrrrhhh........', '.....rrhhhhrrrhhhhrr.....', '...hrrrhhhhrrrhhhhrrrh...', '..hhrrrhhhhrrrhhhhrrrhh..', '.hhhrrrhhhhrrrhhhhrrrhhh.', 'hhhrrrhhhhrrrrrhhhhrrrhhh',
    'h.hr.rrh.hhr.rrhh.hrr.r.h', '............k............', '............k............', '............k............', '............k............', '............k............', '............k............', '............k............', '............k............', 'uuuu........k....uuuuuu..',
  ],
  castle: [
    '.......k.......', '.......krr.....', '.......kr......', '.....t.t.t.....', '.....ttttt.....', 't.t..tttuu..t.t', 'ttt..ttkuu..ttt', 'ttu.t.tkuut.ttu', 'ttutttttttttttu', 'ttuttttkkkttttu', 'tttttttkkkttuuu', 'ttttttukkkuttuuu',
  ],
  boat: [
    'w......................w', 'rw....................wr', 'rrwwwwwwwwwwwwwwwwwwwwrr', '.rrrrrrrrrrrrrrrrrrrrrr.', '.hhhhhhhhhhhhhhhhhhhhhh.', '..rrrrrrrrrrrrrrrrrrrr..', '...rrrrrrrrrrrrrrrrrr...', 'uuuuuuuuuuuuuuuuuuuuuuuu',
  ],
  fire: ['....k......k....', '.kkkkk....kkkk..', '...kkkkkkkkk....', 'cb..kkkkkkk..cb.', 'bbcbbkcbkcbbcbbc'],
  snowcrab: [
    '...k.......k...', '...w.......w...', '...wwwwwwwww...', '..wwwwwwwwwww..', '..wwkwwwwwkww..', 'w.wwkwwwwwkww.w', 'wwwwwwwwwwwwwww', 'w.wwwkkkkkwww.w', '..wwwwwwwwwww..', '...rrrrrrrrr...', '...wwwwwwrww...', '..wwwwwwwrwww..', '..wwwwwwwwwww..',
  ],
  lantern: ['.kkk.', 'kkkkk', 'khyhk', 'kyyyk', 'khyhk', 'kkkkk', '..k..', '..k..', '..k..', '..k..', '..k..', '..k..', '.uku.'],
} as const
export type Big = keyof typeof BIG

// Snow lies over the small things: what shows through it.
const SNOWED: readonly Low[] = ['tuft', 'rock', 'drift', 'sprig']
const WARM: readonly (Season | undefined)[] = ['spring', 'summer', undefined]
/** What lies there under `sky`, or what stands in for it where the season or the snow has none. */
export function lying(thing: Low, sky: { weather?: Weather | undefined; season?: Season | undefined }): Low | undefined {
  if (sky.weather === 'snow') return SNOWED.includes(thing) ? thing : undefined

  return thing === 'flower' && !WARM.includes(sky.season) ? 'sprig' : thing
}

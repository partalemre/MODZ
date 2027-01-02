import type { InkName } from './shore-ink'
import { groundOf, isWhite } from './sun'
import type { Season, Where } from './sun'
import type { Weather } from './weather'

// The small things that lie and grow on the sand, as pixel pictures: the foot scene stands them round the crabs
// (foot-near.tsx, foot-far.tsx) and the backdrop lies them along the whole beach (backdrop-sea.ts), the same pictures in
// the same inks, so the sand the crabs walk on and the sand behind the chat are one.

/** The letters of a picture as inks; `.` is no pixel. */
export const LETTERS: Readonly<Record<string, InkName>> = {
  l: 'leaf0', m: 'leaf1', d: 'leaf2', s: 'sand0', t: 'sand1', u: 'sand2', w: 'foam', h: 'house', r: 'roof', p: 'bloom', k: 'wood', b: 'stone1', c: 'stone0', i: 'lit', y: 'lamp', a: 'shallow', x: 'iron', g: 'pool',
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
  // What the park has in their place.
  tulip: ['.r.r.', '.rrr.', '.rrr.', '..m..', 'm.m.m', '.mmm.'],
  daisy: ['.w...', 'wyw.w', '.w.wyw', '.m..w', '.mm.m', '..mm.'],
  leaves: ['...y....', '.ry..r..', 'rrr.yrl.', '.r.yyll.'],
  cone: ['..k..', '.kuk.', 'kukuk', '.kuk.', '..k..'],
  twig: ['.......k..', 'k..kkkkk..', '.kkk...kk.', 'kk.......k'],
  blades: ['u...u.....u', '.u.u.u...u.', '.uuuuuu.uu.'],
  puddle: ['..ggggggg...', 'gggwwwgggggg', '.ggggggwwgg.'],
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
  // The park's: a simit seller's cart, a cat that has sat down, a chestnut roaster's brazier.
  cart: [
    '.rrrrrrrrrrrrrrrrrrrrrr.', 'rrrhhhrrrhhhrrrhhhrrrhhh', 'rrrhhhrrrhhhrrrhhhrrrhhh', '.r..h..r..h..r..h..r..h.', '..k..................k..', '..k..................k..', '..kiiiiiiiiiiiiiiiiiik..', '..kiyyyiyyyiyyyiyyyiik..', '..kiyiyiyiyiyiyiyiyiik..', '..kiyyyiyyyiyyyiyyyiik..',
    '.kkkkkkkkkkkkkkkkkkkkkk.', '.rrrrrrrrrrrrrrrrrrrrrr.', '.rryrrryrrryrrryrrryrrr.', '.rrrrrrrrrrrrrrrrrrrrrr.', '...xxx............xxx...', '..x.x.x..........x.x.x..', '..xxxxx..........xxxxx..', '..x.x.x..........x.x.x..', 'uuuxxxuuuuuuuuuuuuxxxuuu',
  ],
  cat: ['..r...r.......', '..rr.rr.......', '..rrrrr.......', '..rkrkr.......', '..rrwrr.....r.', '...www......rr', '...rwrrr.....r', '..rwwwrrrr..rr', '..rwwwryrrrrr.', '..rwwrrryrrr..', '..rwwrrrrrr...', '.wwrwwrrrww...', 'uuuuuuuuuuuuu.'],
  // A meadow's: a sheep at its grass, a tent; and the desert's camel, lying down.
  sheep: ['..............', '....cccccc....', '..cciicciicc..', '.ciicciicciicx', '.ccicciiccicxx', '.ciicciicciixkx', '.cciicciiccc.xx', '..cccccccccc..', '...x.x..x.x...', '...x.x..x.x...', 'uuuuuuuuuuuuuu'],
  tent: [
    '..........kk..........', '..........rr..........', '.........rrrr.........', '........rrrrhh........', '.......rrrrhhhh.......', '......rrrrrhhhhh......', '.....rrrrrkkhhhhh.....', '....rrrrrrkykhhhhh....', '...rrrrrrkkykkhhhhh...', '..rrrrrrrkyyykhhhhhh..', '.rrrrrrrkkyyykkhhhhhh.', 'rrrrrrrrkyyyyykhhhhhhh',
    'kuuuuuuuuuuuuuuuuuuuuk',
  ],
  camel: [
    '..................kk....', '.................tttt...', '.................tktttt.', '.........tt......ttttttt', '........tttt.....ttt.kk.', '.......tttttt....ttt....', '......tttttttt..tttt....', '....rrryrryrrrttttt.....', '...trryyryyrrttttt......', '..ttrrryrryrrtttt.......', '.tttttttttttttttt.......', '.tkttttttttttttt........', '.k.ttttttttttttttt......', '..tttuuuttttuuutttt.....', 'uuuuuuuuuuuuuuuuuuuuuuu.',
  ],
  brazier: ['...rk.rk.rkrk...', '..rkrkrkrkrkrk..', '.xxxxxxxxxxxxxx.', '..kkkkkkkkkkkk..', '..kyykkyykkyyk..', '..kkkkkkkkkkkk..', '...xx......xx...', '...x........x...', 'uuxxuuuuuuuuxxuu'],
} as const
export type Big = keyof typeof BIG

// Snow lies over the small things: what shows through it.
const SNOWED: readonly Low[] = ['tuft', 'rock', 'drift', 'sprig', 'twig']
const WARM: readonly (Season | undefined)[] = ['spring', 'summer', undefined]
// What the park has where the beach has something the sea left.
const IN_SEASON: Readonly<Record<Season, readonly [Low, Low]>> = { spring: ['tulip', 'daisy'], summer: ['daisy', 'flower'], autumn: ['leaves', 'cone'], winter: ['cone', 'sprig'] }
const IN_PARK: Partial<Record<Low, (season: Season) => Low>> = {
  shell: season => IN_SEASON[season][0],
  star: season => IN_SEASON[season][0],
  conch: season => IN_SEASON[season][1],
  drift: () => 'twig',
  ripple: () => 'blades',
}
// A desert has neither shells nor grass.
const IN_SAND: Partial<Record<Low, Low>> = { shell: 'pebbles', star: 'rock', conch: 'pebbles', drift: 'twig', flower: 'sprig' }
type Under = { weather?: Weather | undefined; season?: Season | undefined; where?: Where; isWhite?: boolean }
/** What lies there under `sky`, or what stands in for it where the place, the season or the snow has none. */
export function lying(thing: Low, sky: Under): Low | undefined {
  const isWet = sky.weather === 'rain' || sky.weather === 'storm'
  const ground = groundOf(sky)
  const own = ground === 'beach' ? thing : ground === 'sand' ? (IN_SAND[thing] ?? thing) : isWet && thing === 'ripple' ? 'puddle' : (IN_PARK[thing]?.(sky.season ?? 'summer') ?? thing)
  if (isWhite(sky)) return SNOWED.includes(own) ? own : undefined

  return own === 'flower' && !WARM.includes(sky.season) ? 'sprig' : own
}

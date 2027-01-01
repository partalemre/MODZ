// What each crab of the foot scene is at, told at a glance by one small picture over its head: a book for reading, a
// glass for searching, a pencil, a prompt, a flask for a check, a globe, a letter. The outfit says an agent's job and
// stands still; this says what it does this moment. A few signs are no work at all: a tick or a cross for how the last
// thing went, sleep, and the one that asks something of the person, in amber and bigger than any other. Drawn by the
// crab's own Client and, where none runs, by the hook (foot-still.tsx).
import type { WorkKind } from '../types'
import { dotOf, snap } from './foot-grain'
import { ink } from './foot-ink'
import { spriteBoxes } from './foot-sprite'
import type { SpriteBox } from './foot-sprite'

/** A crab's sign: the kind of work under way, or `ok`/`bad` how it went, `ask` it waits on the person, `sleep`. */
export type Sign = WorkKind | 'ok' | 'bad' | 'ask' | 'sleep'

type Ui = Record<string, any>

// The light theme's role inks (theme.ts): the sign's paper is light in every window.
const TIDE = '#23629C'
const KILN = '#C2582C'
const IRIS = '#6243C4'
const LAGOON = '#10696E'
const MOSS = '#1F7A45'
const ORCHID = '#A2317B'
const FLARE = '#C0263B'
const WOOD = '#8A5A2B'
/** `paper`: what the picture stands on; `rim` keeps it apart from the sand, whatever the hour; `amber`: the person's turn. */
export const SIGN_INK = { paper: '#F4EFE3', rim: '#17162A', amber: '#F2B632', dark: '#1B1830' }

// Each picture in its two frames, nine pixels wide and seven tall; one that does not move has one.
const MAP: Record<string, string> = { b: TIDE, o: KILN, v: IRIS, l: LAGOON, g: MOSS, p: ORCHID, r: FLARE, w: WOOD, a: '#E0A326', k: SIGN_INK.dark, s: '#9AA3AE', t: '#F0C9A0', z: SIGN_INK.paper }
const PICTURES: Record<Sign, readonly (readonly string[])[]> = {
  read: [
    ['.........', 'bbbb.bbbb', 'b..bbb..b', 'b.sbbbs.b', 'b..bbb..b', 'bbbbbbbbb', '....b....'],
    ['.....bb..', 'bbbbb.bbb', 'b..bb.b.b', 'b.sbbbs.b', 'b..bbb..b', 'bbbbbbbbb', '....b....'],
  ],
  search: [
    ['.lll.....', 'l...l....', 'l.s.l....', 'l...l....', '.lll.....', '....ll...', '.....ll..'],
    ['...lll...', '..l...l..', '..l.s.l..', '..l...l..', '...lll...', '......ll.', '.......ll'],
  ],
  edit: [
    ['.....oo..', '....oooo.', '...oooo..', '..oooo...', '..too....', '..kt.....', 'bb.......'],
    ['.......oo', '......ooo', '.....ooo.', '....ooo..', '....to...', '....k....', 'bbbb.....'],
  ],
  run: [
    ['.........', 'vv.......', '.vv......', '..vv.....', '.vv......', 'vv..vvvv.', '.........'],
    ['.........', 'vv.......', '.vv......', '..vv.....', '.vv......', 'vv.......', '.........'],
  ],
  test: [
    ['..kkkkk..', '...k.k...', '...k.k...', '..k...k..', '.kgggggk.', 'kgggagggk', '.kkkkkkk.'],
    ['..kkkkk..', '...k.k...', '...k.k...', '..kg..k..', '.kggaggk.', 'kgagggggk', '.kkkkkkk.'],
  ],
  save: [
    ['.........', '.wwwwwww.', 'wwwwwwwww', 'kkkkakkkk', 'wwwwawwww', 'wwwwwwwww', 'kkkkkkkkk'],
    ['.wwwwwww.', 'wwwwwwwww', 'k.a.a.a.k', 'kkkkakkkk', 'wwwwawwww', 'wwwwwwwww', 'kkkkkkkkk'],
  ],
  web: [
    ['..bbbbb..', '.bbggbbb.', 'bgggbbbgb', 'bbggbbggb', 'bbbgbbbgb', '.bbbbgbb.', '..bbbbb..'],
    ['..bbbbb..', '.bbbbggb.', 'bgbbgggbb', 'bggbbggbb', 'bgbbbbgbb', '.bgbbbbb.', '..bbbbb..'],
  ],
  message: [
    ['.........', 'ppppppppp', 'pp.....pp', 'p.pp.pp.p', 'p...p...p', 'p.......p', 'ppppppppp'],
    ['ppppppppp', 'pp.....pp', 'p.pp.pp.p', 'p...p...p', 'p.......p', 'ppppppppp', '.........'],
  ],
  agent: [
    ['oo.....oo', 'o.......o', 'oo.ooo.oo', '..okoko..', '.ooooooo.', '..ooooo..', '..o...o..'],
    ['.........', 'oo.....oo', 'oo.ooo.oo', 'o.okoko.o', '.ooooooo.', '..ooooo..', '.o.....o.'],
  ],
  wait: [
    ['.wwwwwww.', '..kaaak..', '...kak...', '....k....', '...k.k...', '..k.a.k..', '.wwwwwww.'],
    ['.wwwwwww.', '..k...k..', '...kak...', '....a....', '...kak...', '..kaaak..', '.wwwwwww.'],
  ],
  other: [
    ['.........', 'vv.......', 'vv.vv....', '...vv.vv.', '......vv.', '.........', '.........'],
    ['.........', '......vv.', '...vv.vv.', 'vv.vv....', 'vv.......', '.........', '.........'],
  ],
  ok: [['.........', '.......gg', '......ggg', 'gg...ggg.', 'ggg.ggg..', '.ggggg...', '..ggg....']],
  bad: [['.rr...rr.', '.rrr.rrr.', '..rrrrr..', '...rrr...', '..rrrrr..', '.rrr.rrr.', '.rr...rr.']],
  // A sleeper's breath, without paper: two letters going up.
  sleep: [
    ['......zzz', '.......z.', '......zzz', 'zzz......', '.z.......', 'zzz......', '.........'],
    ['.....zzz.', '......z..', '.....zzz.', '.........', '.zzz.....', '..z......', '.zzz.....'],
  ],
  ask: [['..kkkkk..', '.kkk.kkk.', '.....kkk.', '....kkk..', '...kkk...', '.........', '...kkk...']],
}
const WIDE = 9
const TALL = 7
const pictureOf = (sign: Sign, isUp: boolean): SpriteBox[] => {
  const frames = PICTURES[sign]

  return spriteBoxes(frames[isUp ? 0 : frames.length - 1] ?? [], MAP)
}

// A pixel of a picture: a helper's sign is smaller, the one that asks the person bigger.
const DOT = { lead: 1.5, helper: 1.3, ask: 2 }
// Paper past the picture, in points, and the rim round it.
const PADS = { lead: { x: 4, y: 2.5 }, helper: { x: 2.5, y: 1.5 } }
const RIM = 1

/** How big a crab's sign is on this screen, in points, its rim included. */
export function signSize(sign: Sign, isLead: boolean): { w: number; h: number; dot: number; pad: { x: number; y: number } } {
  const dot = dotOf(sign === 'ask' ? DOT.ask : isLead ? DOT.lead : DOT.helper)
  const pad = isLead ? PADS.lead : PADS.helper

  return { w: WIDE * dot + 2 * (pad.x + RIM), h: TALL * dot + 2 * (pad.y + RIM), dot, pad }
}

/** A sign's boxes in a region `rows` tall, its lower left corner at (`x`, `lift`); `tail`: where its little bubble
 *  towards the crab goes, in points from that corner. `isPlain`: its paper is cut square, in half the boxes: a full
 *  scene has little room to spare (foot-still.tsx). */
export function signBoxes(ui: Ui, at: { key: string; sign: Sign; isLead: boolean; isPlain: boolean; isUp: boolean; rows: number; x: number; lift: number; tail: { x: number; lift: number } }) {
  const { w, h, dot, pad } = signSize(at.sign, at.isLead)
  const [x, lift] = [snap(at.x), snap(at.lift)]
  const box = (name: string, dx: number, dy: number, bw: number, bh: number, c: string) => ink(ui, at.rows, { key: `${at.key}${name}`, x: x + dx, lift: lift + dy, w: bw, h: bh, c })
  const left = RIM + pad.x
  const foot = RIM + pad.y
  const drawn = pictureOf(at.sign, at.isUp).map(([px, py, pw, ph, c], i) => box(`p${i}`, left + px * dot, foot + (TALL - py - ph) * dot, pw * dot, ph * dot, c))
  if (at.sign === 'sleep') return drawn
  const face = at.sign === 'ask' ? SIGN_INK.amber : SIGN_INK.paper
  const tail = [box('t', at.tail.x - 2.5, at.tail.lift - 1, 5, 4, SIGN_INK.rim), box('u', at.tail.x - 1.5, at.tail.lift, 3, 3, face)] as const
  if (at.isPlain) return [tail[0], box('1', 0, 0, w, h, SIGN_INK.rim), box('3', RIM, RIM, w - 2 * RIM, h - 2 * RIM, face), ...drawn]
  const cut = 2

  return [
    tail[0],
    box('1', cut, 0, w - 2 * cut, h, SIGN_INK.rim),
    box('2', 0, cut, w, h - 2 * cut, SIGN_INK.rim),
    box('3', cut, RIM, w - 2 * cut, h - 2 * RIM, face),
    box('4', RIM, cut, w - 2 * RIM, h - 2 * cut, face),
    tail[1],
    ...drawn,
  ]
}

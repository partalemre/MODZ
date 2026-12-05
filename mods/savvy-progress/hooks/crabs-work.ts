import { INK, crabBody, stamp } from './crab-parts'
import type { Costume, Fill } from './crab-parts'

// The costumes that say a job the first six do not: each a hat or a head of its own outline, one thing held, and
// one small motion while the agent works. Read at 28 px, so every piece is a block of colour, never a line.

const WHITE = '#F4F3EE'
const SHADE = '#D2D1C8'
// The rim of a white thing, so it keeps its outline on a light card.
const EDGE = '#B4B2A6'
const WOOD = '#A0703F'
const STEEL = { s: '#9AA1AB', h: '#D5DAE0', d: '#6E757F' }
const GOWN = '#2B2A33'
const BAND = '#70747D'

/** The accent each costume wears when its agent's tier says none. */
export const WORK_COLOR: Record<string, string> = {
  read: '#7F77DD', write: '#7F77DD', test: '#1D9E75', ship: '#D85A30', radio: '#378ADD', lead: '#2F4A7A',
  plan: '#BA7517', review: '#BA7517', design: '#378ADD', guard: '#3F6FB5',
}

// The scholar's cap, shared by the one who reads and the one who writes: a flat board, a tassel in the accent.
const mortarboard = (f: Fill, t: string): void => {
  stamp(f, { x: 4, y: 3, rows: ['..........kk..........', '.....hhhhhhhhhhhh.....', 'kkkkkkkkkkkkkkkkkkkkkk', '....kkkkkkkkkkkkkk....', '......dddddddddd......', '.....dddddddddddd.....', '....dddddddddddddd....'], map: { k: '#3D3B52', h: '#6A6890', d: '#2F2D40' } })
  f([5, 6, 1, 2], t)
  f([4, 8, 3, 2], t)
}

export const WORK_COSTUMES: Record<string, Costume> = {
  // Read: scholar with an open book; a page turns.
  read: (f, t, look) => {
    crabBody(f, {}, look)
    mortarboard(f, t)
    stamp(f, { x: 23, y: 8, rows: ['ttttttt', 'twwtggt', 'twgtggt', 'twwtggt', 'twgtggt', 'ttttttt'], map: { t, w: WHITE, g: EDGE } })
    stamp(f, { x: 27, y: 9, rows: ['ww', 'gw', 'ww', 'gw'], map: { w: WHITE, g: EDGE }, cls: 'pg' })
  },
  // Write: the same cap, a quill at work and the sheet it fills.
  write: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'it' }, look)
    mortarboard(f, t)
    stamp(f, { x: 23, y: 0, rows: ['.....ww', '....www', '...wwwg', '...wwg.', '..wwg..', '..wg...', '.wg....', '.g.....', 'k......', 'k......'], map: { w: WHITE, g: EDGE, k: INK }, cls: 'it' })
    stamp(f, { x: 0, y: 8, rows: ['ggggg', 'gwwwg', 'gwtwg', 'gwwwg', 'gwtwg', 'ggggg'], map: { w: WHITE, g: EDGE, t } })
  },
  // Test: wild white hair, goggles pushed up, a lab coat; the flask fizzes.
  test: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'it' }, look)
    stamp(f, { x: 5, y: 3, rows: ['...o..oo...o..oo..o.', '.owwwwwwwwwwwwwwwwo.', 'owwwowwwwwwwwwwowwwo', 'owwwwwwwwwwwwwwwwwwo', 'owowwwwwwwwwwwwwwowo', 'owowwwwwwwwwwwwwwowo', 'oo................oo', 'o..................o'], map: { w: WHITE, o: EDGE } })
    stamp(f, { x: 7, y: 6, rows: ['.ffffff..ffffff.', 'kfccccfkkfccccfk', 'kfccccfkkfccccfk', '.ffffff..ffffff.'], map: { f: '#5B6470', c: '#A9D6F5', k: INK } })
    f([7, 18, 16, 4], WHITE); f([7, 18, 1, 4], EDGE); f([22, 18, 1, 4], EDGE)
    f([14, 18, 2, 3], t)
    stamp(f, { x: 23, y: 3, rows: ['..gg..', '..gg..', '..gg..', '.gllg.', 'gllllg', 'gllllg', 'gggggg'], map: { g: '#B7C6D4', l: t }, cls: 'it' })
    f([25, 1, 1, 1], t, 'bub')
    f([27, 0, 1, 1], t, 'bub')
  },
  // Ship: the work as a taped parcel, carried on the head.
  ship: (f, t, look) => {
    crabBody(f, { front: -4 }, look)
    stamp(f, { x: 7, y: 1, rows: ['dddddddttddddddd', 'bbbbbbbttbbbbbbb', 'bbbbbbbttbbbbbbb', 'bwwwwbbttbbbbbbb', 'bwggwbbttbbbbbbb', 'bwwwwbbttbbbbbbb', 'bbbbbbbttbbbbbbb', 'bbbbbbbttbbbbbbb', 'dddddddddddddddd'], map: { b: '#D2A56C', d: '#A87B45', t, w: WHITE, g: SHADE }, cls: 'box' })
  },
  // Radio: a headset and an aerial that pulses while word goes out.
  radio: (f, t, look) => {
    crabBody(f, {}, look)
    stamp(f, { x: 5, y: 6, rows: ['.....kkkkkkkkkk.....', '...kkk........kkk...', '..kk............kk..', '.kk..............kk.', 'ttk..............ktt', 'ttk..............ktt', 'ttk..............ktt', 'ttk..............ktt'], map: { k: BAND, t } })
    f([7, 14, 1, 2], BAND); f([8, 16, 2, 1], BAND); f([10, 15, 2, 2], t)
    f([20, 2, 1, 4], '#8E929A'); f([19, 0, 3, 2], t, 'ant')
    stamp(f, { x: 23, y: 0, rows: ['s...', '.s..', '.s.s', 's..s', '...s'], map: { s: t }, cls: 'sig' })
  },
  // Lead: a captain's cap and a megaphone, for the one who sets others to work.
  lead: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'it' }, look)
    stamp(f, { x: 5, y: 3, rows: ['....wwwwwwwwwwww....', '..wwwwwwwwwwwwwwww..', '.wwwwwwwwwwwwwwwwww.', '.wwwwwwwwyywwwwwwww.', '..nnnnnnnyynnnnnnn..', '..nnnnnnnnnnnnnnnn..', 'kkkkkkkkkkkkkkkkkkkk'], map: { w: WHITE, n: t, y: '#F5C542', k: INK } })
    stamp(f, { x: 21, y: 3, rows: ['.....ww', '...rrww', '.rrrrww', 'krrrrww', 'krrrrww', '.rrrrww', '...rrww', '.....ww'], map: { r: '#D8433B', w: WHITE, k: INK }, cls: 'it' })
    stamp(f, { x: 28, y: 4, rows: ['s.', '.s', '.s', '.s', '.s', 's.'], map: { s: '#D8433B' }, cls: 'sig' })
  },
  // Plan: a flat cap and the drawing the work will follow.
  plan: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'it' }, look)
    stamp(f, { x: 5, y: 5, rows: ['......gggggggggg....', '....gggggggggggggg..', '...ggghggghggghgggg.', '..ggggggggggggggggg.', 'dddddddddddddddd....'], map: { g: '#8B8F98', h: '#B4B8C0', d: '#5E626B' } })
    f([14, 4, 2, 1], t)
    stamp(f, { x: 21, y: 2, rows: ['bbbbbbbbb', 'bwwwwwbwb', 'bwbbbwbwb', 'bwbbbwwwb', 'bwwwwwbbb', 'bbbbbbbwb', 'bbwwwwwwb', 'bbbbbbbbb'], map: { b: '#2F6FD0', w: '#CFE3FF' }, cls: 'it' })
  },
  // Review: a judge's wig and gown; the gavel falls.
  review: (f, t, look) => {
    crabBody(f, {}, look)
    stamp(f, { x: 4, y: 4, rows: ['......oooooooooo......', '....oowwgwwgwwgwoo....', '...owgwwwgwwwwgwwgo...', '..owwwwwwwwwwwwwwwwo..', '..ogwwwwwwwwwwwwwwgo..', '.owwwwwwwwwwwwwwwwwwo.', '.ogw..............wgo.', '.oww..............wwo.', '.ogw..............wgo.', '.ooo..............ooo.'], map: { w: WHITE, g: SHADE, o: EDGE } })
    f([7, 19, 16, 3], GOWN)
    f([13, 18, 4, 2], WHITE); f([14, 20, 2, 1], WHITE)
    f([27, 8, 1, 7], WOOD, 'it')
    stamp(f, { x: 25, y: 5, rows: ['ddtdd', 'ddtdd', 'ddtdd'], map: { d: '#5A3519', t }, cls: 'it' })
  },
  // Design: a painter's beret, a loaded brush and a palette.
  design: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'it' }, look)
    stamp(f, { x: 5, y: 2, rows: ['.........d..........', '.........d..........', '.....rrrrrrrr.......', '..rrrrrrrrrrrrrr....', '.rrrrhhrrrrrrrrrrr..', 'rrrrrrrrrrrrrrrrrrr.', 'rrrrrrrrrrrrrrrrrr..', '..dddddddddddddddd..'], map: { r: '#C8455A', h: '#E57A8B', d: '#8E2C3D' } })
    stamp(f, { x: 23, y: 0, rows: ['....tt.', '...ttt.', '...ss..', '...h...', '..hh...', '..h....', '.hh....', '.h.....', '.h.....', '.h.....'], map: { t, s: '#C9CCD2', h: WOOD }, cls: 'it' })
    stamp(f, { x: 0, y: 9, rows: ['.pppp.', 'pypprp', 'pp..pp', 'pbpptp', '.pppp.'], map: { p: '#D9B382', y: '#F5C542', r: '#D8433B', b: '#378ADD', t } })
  },
  // Guard: a plumed helmet and a shield held out front.
  guard: (f, t, look) => {
    crabBody(f, {}, look)
    stamp(f, { x: 6, y: 0, rows: ['........rrr.......', '.......rrrrr......', '.......rrrrrrr....', '....ssssrrrsss....', '..sshsssssssssss..', '.sshssssssssssssd.', '.sssssssssssssssd.', '.sssssssssssssssd.', '.sssssssssssssssd.', '.yyyyyyyyyyyyyyyy.', 'ss..............sd', 'ss..............sd', 'ss..............sd', 's................d'], map: { ...STEEL, r: t, y: '#F5C542' } })
    stamp(f, { x: 0, y: 10, rows: ['ddddddd', 'dtttttd', 'dtwwwtd', 'dtwwwtd', 'dttwttd', 'dttwttd', '.dtttd.', '..dtd..', '...d...'], map: { d: STEEL.d, t, w: WHITE }, cls: 'sh' })
  },
}

// Each costume's one motion, on top of the walk every crab has; the keyframes it borrows are crabs.ts's.
export const WORK_CSS = `.c-read:is(.run,.act) .pg{transform-origin:0 50%;animation:leaf 1s ease-in-out infinite}
@keyframes leaf{40%,60%{transform:scaleX(.15)}}
.c-write:is(.run,.act) .it{transform-origin:15% 100%;animation:pen .5s ease-in-out infinite}
@keyframes pen{50%{transform:rotate(-9deg)}}
.c-test:is(.run,.act) .it{transform-origin:50% 100%;animation:pen 1s ease-in-out infinite}
.c-test:is(.run,.act) .bub{animation:fizz 1s ease-out infinite}
@keyframes fizz{0%{opacity:0;transform:translateY(2px)}40%{opacity:1}100%{opacity:0;transform:translateY(-2px)}}
.c-ship:is(.run,.act) .box{animation:float 1s ease-in-out infinite}
.c-radio:is(.run,.act) .ant{animation:blink 1s steps(1) infinite}
:is(.c-radio,.c-lead):is(.run,.act) .sig{animation:blink .5s steps(1) infinite -.25s}
:is(.c-lead,.c-plan):is(.run,.act) .it{transform-origin:0 100%;animation:tilt 1s ease-in-out infinite}
.c-review:is(.run,.act) .it{transform-origin:50% 100%;animation:fence .5s ease-in-out infinite}
.c-design:is(.run,.act) .it{transform-origin:15% 100%;animation:fence .5s ease-in-out infinite}
.c-guard:is(.run,.act) .sh{animation:float 1s ease-in-out infinite}
`

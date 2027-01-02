import { AMBER, EDGE, FLARE, INK, IRIS, KILN, MOSS, ORCHID, STEEL, TIDE, WHITE, WOOD, crabBody, stamp } from './crab-parts'
import type { Costume, Fill } from './crab-parts'

// The outfits of the jobs the first six do not say: each a hat, one thing worn on the body and one thing held, in the
// colour of its kind of work, and one small motion while the agent works. Read at 28 px, so every piece is a block of
// colour, never a line.

const CLAY_RIM = '#8A5F30'

/** The accent each outfit wears on its one small piece (a tassel, a badge, a band) when its agent's tier says none. */
export const WORK_COLOR: Record<string, string> = {
  read: AMBER.m, write: AMBER.m, test: MOSS.d, ship: AMBER.m, radio: AMBER.m, lead: AMBER.m,
  plan: AMBER.m, review: AMBER.m, design: AMBER.m, guard: AMBER.d,
}

const mortarboard = (f: Fill, t: string): void => {
  stamp(f, { x: 4, y: 3, rows: ['..........hh..........', '.....hhhhhhhhhhhh.....', 'kkkkkkkkkkkkkkkkkkkkkk', '....kkkkkkkkkkkkkk....', '......dddddddddd......', '.....dddddddddddd.....', '....dddddddddddddd....'], map: { k: TIDE.d, h: TIDE.m, d: '#17426B' } })
  f([5, 6, 1, 2], t)
  f([4, 8, 3, 2], t)
}

export const WORK_COSTUMES: Record<string, Costume> = {
  // Read: a scholar in a mortarboard and a sweater vest, an open book; a page turns.
  read: (f, t, look) => {
    crabBody(f, {}, look)
    mortarboard(f, t)
    stamp(f, { x: 7, y: 15, rows: ['mmmm........mmmm', 'mmmmm......mmmmm', 'mmmmmm....mmmmmm', 'mmmmmmm..mmmmmmm', 'mmmmmmmmmmmmmmmm', 'mdmdmdmdmdmdmdmd', 'dddddddddddddddd'], map: { m: TIDE.m, d: TIDE.d } })
    stamp(f, { x: 23, y: 8, rows: ['ttttttt', 'twwtggt', 'twgtggt', 'twwtggt', 'twgtggt', 'ttttttt'], map: { t: TIDE.d, w: WHITE, g: EDGE } })
    stamp(f, { x: 27, y: 9, rows: ['ww', 'gw', 'ww', 'gw'], map: { w: WHITE, g: EDGE }, cls: 'pg' })
  },
  // Write: a reporter's hat with a press card and a long scarf, a quill at work and the sheet it fills.
  write: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'it' }, look)
    stamp(f, { x: 4, y: 3, rows: ['......kkkkkkkkkk......', '.....kkkkllkkkkkk.....', '.....kkkkkkkkwwwk.....', '.....bbbbbbbbwtwb.....', 'kkkkkkkkkkkkkkkkkkkkkk', '.dddddddddddddddddddd.'], map: { k: KILN.d, l: '#C8673F', b: KILN.m, d: '#6E2C12', w: WHITE, t } })
    stamp(f, { x: 7, y: 15, rows: ['dwwddwwddwwddwwd', 'dwwddwwddwwddwwd', '..dd............', '..ww............', '..dd............', '..ww............', '..mm............'], map: { m: KILN.m, d: KILN.d, w: WHITE } })
    stamp(f, { x: 23, y: 0, rows: ['.....ww', '....www', '...wwwg', '...wwg.', '..wwg..', '..wg...', '.wg....', '.g.....', 'k......', 'k......'], map: { w: WHITE, g: KILN.d, k: INK }, cls: 'it' })
    stamp(f, { x: 0, y: 7, rows: ['ggggg', 'gwwwg', 'gwtwg', 'gwwwg', 'gwtwg', 'gwwwg', 'ggggg'], map: { w: WHITE, g: EDGE, t: KILN.d } })
  },
  // Test: wild white hair, goggles pushed up, a lab coat with a green collar; the flask fizzes.
  test: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'it' }, look)
    stamp(f, { x: 5, y: 3, rows: ['...o..oo...o..oo..o.', '.owwwwwwwwwwwwwwwwo.', 'owwwowwwwwwwwwwowwwo', 'owwwwwwwwwwwwwwwwwwo', 'owowwwwwwwwwwwwwwowo', 'owowwwwwwwwwwwwwwowo', 'oo................oo', 'o..................o'], map: { w: WHITE, o: EDGE } })
    stamp(f, { x: 7, y: 6, rows: ['.ffffff..ffffff.', 'kfccccfkkfccccfk', 'kfccccfkkfccccfk', '.ffffff..ffffff.'], map: { f: MOSS.d, c: '#A9D6F5', k: INK } })
    stamp(f, { x: 7, y: 15, rows: ['wwmm........mmww', 'wwwmm......mmwww', 'wwwwwmmmmmmwwwww', 'ewwwwwwwwwwttwwe', 'ewwwwwwwwwwttwwe', 'ewwwwwwwwwwwwwwe', 'eeeeeeeeeeeeeeee'], map: { w: WHITE, e: EDGE, m: MOSS.m, t } })
    stamp(f, { x: 23, y: 3, rows: ['..gg..', '..gg..', '..gg..', '.gllg.', 'gllllg', 'gllllg', 'gggggg'], map: { g: '#B7C6D4', l: MOSS.m }, cls: 'it' })
    f([25, 1, 1, 1], MOSS.m, 'bub')
    f([27, 0, 1, 1], MOSS.m, 'bub')
  },
  // Ship: a courier's brown cap and a satchel, the parcel carried out the door.
  ship: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'box' }, look)
    stamp(f, { x: 6, y: 4, rows: ['.....mmmmmmmm.....', '...mmmmmmmmmmmm...', '..mmmmmttmmmmmmm..', '..mmmmmttmmmmmmm..', '..mmmmmmmmmmmmmm..', 'dddddddddddddddddd'], map: { m: WOOD.m, d: WOOD.d, t } })
    stamp(f, { x: 9, y: 15, rows: ['..........ss', '........ss..', '......ss....', '....ss......', '..ss........', 'ss..........'], map: { s: WOOD.d } })
    stamp(f, { x: 6, y: 18, rows: ['aaaaaa', 'bbbbbb', 'bbbbbb', 'dddddd'], map: { a: AMBER.m, b: WOOD.m, d: WOOD.d } })
    stamp(f, { x: 22, y: 5, rows: ['bbbtbbb', 'bbbtbbb', 'ttttttt', 'bbbtbbb', 'bbbtbbb', 'ddddddd'], map: { b: '#C8955A', d: CLAY_RIM, t: AMBER.m }, cls: 'box' })
  },
  // Radio: headphones, a lanyard with a pass, and a walkie-talkie whose light and waves pulse while word goes out.
  radio: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'it' }, look)
    stamp(f, { x: 5, y: 5, rows: ['.....kkkkkkkkkk.....', '...kkk........kkk...', '..kk............kk..', '.kk..............kk.', 'ttk..............ktt', 'ttk..............ktt', 'ttk..............ktt', 'ttk..............ktt'], map: { k: IRIS.d, t: IRIS.m } })
    f([7, 13, 1, 2], IRIS.d); f([8, 15, 2, 1], IRIS.d)
    stamp(f, { x: 9, y: 15, rows: ['.k........k.', '..k......k..', '...k....k...', '...wwwwww...', '...wttttw...', '...wwwwww...'], map: { k: IRIS.d, w: WHITE, t } })
    stamp(f, { x: 23, y: 2, rows: ['a....', 'a....', 'dddd.', 'dlld.', 'dddd.', 'dssd.', 'dssd.', 'dddd.'], map: { a: STEEL.s, d: IRIS.d, s: IRIS.m, l: '#CFE9FF' }, cls: 'it' })
    f([24, 5, 2, 1], '#CFE9FF', 'ant')
    stamp(f, { x: 26, y: 0, rows: ['s...', '.s..', '.s.s', 's..s', '...s'], map: { s: IRIS.m }, cls: 'sig' })
  },
  // Lead: a captain's cap and a buttoned jacket, a megaphone for the one who sets others to work.
  lead: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'it' }, look)
    stamp(f, { x: 5, y: 3, rows: ['....wwwwwwwwwwww....', '..wwwwwwwwwwwwwwww..', '.wwwwwwwwwwwwwwwwww.', '.eeeeeeeeyyeeeeeeee.', '..nnnnnnnyynnnnnnn..', '..nnnnnnnnnnnnnnnn..', 'kkkkkkkkkkkkkkkkkkkk'], map: { w: WHITE, e: EDGE, n: ORCHID.d, y: t, k: '#5E1A45' } })
    stamp(f, { x: 7, y: 15, rows: ['mmmmmmwwwwmmmmmm', 'mmmmmmmwwmmmmmmm', 'mmmmammmmmmammmm', 'mmmmmmmmmmmmmmmm', 'mmmmammmmmmammmm', 'mmmmmmmmmmmmmmmm', 'dddddddddddddddd'], map: { m: ORCHID.m, d: ORCHID.d, w: WHITE, a: AMBER.m } })
    stamp(f, { x: 21, y: 3, rows: ['.....rr', '...wwrr', '.wwwwrr', 'kwwwwrr', 'kwwwwrr', '.wwwwrr', '...wwrr', '.....rr'], map: { r: ORCHID.d, w: WHITE, k: INK }, cls: 'it' })
    stamp(f, { x: 28, y: 4, rows: ['s.', '.s', '.s', '.s', '.s', 's.'], map: { s: ORCHID.m }, cls: 'sig' })
  },
  // Plan: a flat cap and a waistcoat, and the blueprint the work will follow.
  plan: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'it' }, look)
    stamp(f, { x: 5, y: 5, rows: ['......gggggggggg....', '....gggggggggggggg..', '...ggghggghggghgggg.', '..ggggggggggggggggg.', 'dddddddddddddddd....'], map: { g: ORCHID.m, h: '#F2B3DE', d: ORCHID.d } })
    f([14, 4, 2, 1], t)
    stamp(f, { x: 7, y: 15, rows: ['dddd........dddd', 'dddda......adddd', 'ddddd......ddddd', 'dddda......adddd', 'dddddd....dddddd', 'dddddd....dddddd', '.ddddd....ddddd.'], map: { d: ORCHID.d, a: ORCHID.m } })
    stamp(f, { x: 21, y: 2, rows: ['bbbbbbbbb', 'bwwwwwbwb', 'bwbbbwbwb', 'bwbbbwwwb', 'bwwwwwbbb', 'bbbbbbbwb', 'bbwwwwwwb', 'bbbbbbbbb'], map: { b: TIDE.d, w: '#CFE3FF' }, cls: 'it' })
  },
  // Review: a judge's wig and scarlet robe with white bands; the gavel falls.
  review: (f, t, look) => {
    crabBody(f, {}, look)
    stamp(f, { x: 4, y: 4, rows: ['......oooooooooo......', '....oowwgwwgwwgwoo....', '...owgwwwgwwwwgwwgo...', '..owwwwwwwwwwwwwwwwo..', '..ogwwwwwwwwwwwwwwgo..', '.owwwwwwwwwwwwwwwwwwo.', '.ogw..............wgo.', '.oww..............wwo.', '.ogw..............wgo.', '.ooo..............ooo.'], map: { w: WHITE, g: '#D2D1C8', o: EDGE } })
    stamp(f, { x: 7, y: 15, rows: ['mmmmmwwwwwwmmmmm', 'mmmmmmwwwwmmmmmm', 'mmmmmmwmmwmmmmmm', 'mmmmmmwmmwmmmmmm', 'mmmmmmmmmmmmmmmm', 'mmmmmmmmmmmmmmmm', 'dddddddddddddddd'], map: { m: FLARE.d, d: '#8A1626', w: WHITE } })
    f([27, 8, 1, 7], WOOD.m, 'it')
    stamp(f, { x: 25, y: 5, rows: ['ddtdd', 'ddtdd', 'ddtdd'], map: { d: WOOD.d, t }, cls: 'it' })
  },
  // Design: a painter's red beret, a smock spotted with paint, a loaded brush and a palette.
  design: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'it' }, look)
    stamp(f, { x: 5, y: 2, rows: ['.........d..........', '.........d..........', '.....rrrrrrrr.......', '..rrrrrrrrrrrrrr....', '.rrrrhhrrrrrrrrrrr..', 'rrrrrrrrrrrrrrrrrrr.', 'rrrrrrrrrrrrrrrrrr..', '..dddddddddddddddd..'], map: { r: FLARE.m, h: '#F8B3BA', d: FLARE.d } })
    stamp(f, { x: 7, y: 15, rows: ['eeeeeeeeeeeeeeee', 'ewwwwwwwwwwwwwwe', 'ewwbbwwwwwwwwwwe', 'ewwwwwwwwyywwwwe', 'ewrrwwwwwwwwwwwe', 'ewwwwwwwwwggwwwe', 'eeeeeeeeeeeeeeee'], map: { e: EDGE, w: WHITE, b: TIDE.m, y: AMBER.m, r: FLARE.m, g: MOSS.m } })
    stamp(f, { x: 23, y: 0, rows: ['....tt.', '...ttt.', '...ss..', '...h...', '..hh...', '..h....', '.hh....', '.h.....', '.h.....', '.h.....'], map: { t, s: STEEL.h, h: WOOD.m }, cls: 'it' })
    stamp(f, { x: 0, y: 8, rows: ['.pppp.', 'pypprp', 'pp..pp', 'pbppgp', '.pppp.'], map: { p: '#D9B382', y: AMBER.m, r: FLARE.m, b: TIDE.m, g: MOSS.m } })
  },
  // Guard: a plumed helmet, a coat of mail (links two pixels wide, so the smallest crab's do not blur) with a belt, and a shield held out front.
  guard: (f, t, look) => {
    crabBody(f, {}, look)
    stamp(f, { x: 6, y: 0, rows: ['........rrr.......', '.......rrrrr......', '.......rrrrrrr....', '....ssssrrrsss....', '..sshsssssssssss..', '.sshssssssssssssd.', '.sssssssssssssssd.', '.sssssssssssssssd.', '.sssssssssssssssd.', '.yyyyyyyyyyyyyyyy.', 'ss..............sd', 'ss..............sd', 'ss..............sd', 's................d'], map: { ...STEEL, r: FLARE.m, y: AMBER.m } })
    stamp(f, { x: 7, y: 15, rows: ['ssssssssssssssss', 'sshhsshhsshhsshh', 'ssssssssssssssss', 'hhsshhsshhsshhss', 'ssssssssssssssss', 'yyyyyyyttyyyyyyy', 'dddddddddddddddd'], map: { ...STEEL, y: WOOD.d, t } })
    stamp(f, { x: 0, y: 10, rows: ['ddddddd', 'dtttttd', 'dtwwwtd', 'dtwwwtd', 'dttwttd', 'dttwttd', '.dtttd.', '..dtd..', '...d...'], map: { d: STEEL.d, t: FLARE.m, w: WHITE }, cls: 'sh' })
  },
}

// Each outfit's one motion, on top of the walk every crab has; the keyframes it borrows are crabs.ts's.
export const WORK_CSS = `.c-read:is(.run,.act) .pg{transform-origin:0 50%;animation:leaf 1s steps(4,end) infinite}
@keyframes leaf{40%,60%{transform:scaleX(.15)}}
.c-write:is(.run,.act) .it{transform-origin:15% 100%;animation:pen .5s steps(2,end) infinite}
@keyframes pen{50%{transform:rotate(-9deg)}}
.c-test:is(.run,.act) .it{transform-origin:50% 100%;animation:pen 1s steps(5,end) infinite}
.c-test:is(.run,.act) .bub{animation:fizz 1s steps(5,end) infinite}
@keyframes fizz{0%{opacity:0;transform:translateY(2px)}40%{opacity:1}100%{opacity:0;transform:translateY(-2px)}}
.c-ship:is(.run,.act) .box{animation:float 1s steps(5,end) infinite}
.c-radio:is(.run,.act) .ant{animation:blink 1s steps(1) infinite}
:is(.c-radio,.c-lead):is(.run,.act) .sig{animation:blink .5s steps(1) infinite -.25s}
:is(.c-lead,.c-plan):is(.run,.act) .it{transform-origin:0 100%;animation:tilt 1s steps(2,end) infinite}
.c-review:is(.run,.act) .it{transform-origin:50% 100%;animation:fence .5s steps(2,end) infinite}
.c-design:is(.run,.act) .it{transform-origin:15% 100%;animation:fence .5s steps(2,end) infinite}
.c-guard:is(.run,.act) .sh{animation:float 1s steps(5,end) infinite}
`

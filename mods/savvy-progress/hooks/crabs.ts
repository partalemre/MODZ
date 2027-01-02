import { AMBER, EDGE, FLARE, INK, KILN, IRIS, LAGOON, STEEL, TIDE, WHITE, WOOD, crabBody, stamp } from './crab-parts'
import type { Box, Costume, Fill, Worn } from './crab-parts'
import { WORK_COLOR, WORK_COSTUMES, WORK_CSS } from './crabs-work'
import { lookAt } from './looks'
import type { Look } from './looks'

// Pixel Clawd from DockCrab (Clawdy): a 24×18 crab on a 30×28 grid, one outfit per job (hooks/trade.ts names them;
// crabs-work.ts draws the rest). Every outfit is a hat, one thing worn on the body and one thing held, so a crab is
// never bare: one with no job yet wears the everyday outfit (`other`). The body wears the agent's own shell colour.

// Pure CSS, run by the compositor: no redraws. Periods divide one second, so the
// once-a-second redraw of a running row restarts them in phase. A crab that walks (`run`) steps and bobs; one at
// work where it stands (`act`) keeps its feet still. Either way its costume's prop moves: the job shows in the hands.
export const CRAB_CSS = `<style>
.run .la{animation:st .5s steps(1) infinite}.run .lb{animation:st .5s steps(1) infinite -.25s}
.run .bd{animation:bob .5s steps(1) infinite -.125s}
:is(.run,.act) g{transform-box:fill-box}
:is(.run,.act) .bk{animation:st 1s steps(1) infinite -.5s}
@keyframes st{50%{transform:translateY(-1px)}}@keyframes bob{50%{transform:translateY(1px)}}
.c-fable:is(.run,.act){animation:float 1s steps(5,end) infinite}
.c-fable.run .la,.c-fable.run .lb,.c-fable.run .bd{animation:none}
.c-fable:is(.run,.act) .ant{animation:blink 1s steps(1) infinite}
.c-fable:is(.run,.act) .star{animation:blink .5s steps(1) infinite -.25s}
@keyframes float{50%{transform:translateY(-2px)}}@keyframes blink{50%{opacity:.15}}
.c-heavy:is(.run,.act) .it{animation:scan 1s steps(1) infinite}
.c-heavy:is(.run,.act) .gl{animation:blink 1s steps(1) infinite -.5s}
@keyframes scan{25%{transform:translate(-1px,1px)}50%{transform:translate(-2px,2px)}75%{transform:translate(-1px,1px)}}
.c-careful:is(.run,.act) .it{transform-origin:50% 100%;animation:twist .5s steps(2,end) infinite}
@keyframes twist{50%{transform:rotate(-30deg)}}
.c-medium:is(.run,.act) .pan{transform-origin:0 50%;animation:tilt 1s steps(2,end) infinite}
.c-medium:is(.run,.act) .egg{animation:flip 1s steps(3,end) infinite}
@keyframes tilt{20%,40%{transform:rotate(-12deg)}}@keyframes flip{30%{transform:translateY(-5px) scaleY(-1)}60%{transform:translateY(0)}}
.c-light.run .la{animation-duration:.25s}.c-light.run .lb{animation-duration:.25s;animation-delay:-.125s}
.c-light:is(.run,.act) .flag{transform-origin:0 50%;animation:wave .25s steps(1) infinite}
@keyframes wave{50%{transform:skewY(-12deg) scaleX(.85)}}
.c-explore:is(.run,.act) .it{transform-origin:50% 100%;animation:fence .5s steps(2,end) infinite}
@keyframes fence{50%{transform:rotate(25deg)}}
.c-other:is(.run,.act) .it{animation:float 1s steps(5,end) infinite}
${WORK_CSS}@media (prefers-reduced-motion: reduce){.run,.run g,.act,.act g{animation:none!important}}
</style>`

// The everyday outfit, for a crab with no job yet: a red knit beanie, denim dungarees and a mug of coffee.
const everyday: Costume = (f, t, look) => {
  crabBody(f, { front: -4, cls: 'it' }, look)
  stamp(f, { x: 7, y: 2, rows: ['.......ww.......', '......wwww......', '....mmmmmmmm....', '..mmdmmdmmdmmd..', '.mmdmmdmmdmmdmm.', 'mmdmmdmmdmmdmmdm', 'mmmmmmmmmmmmmmmm', 'cccccccccccccccc', 'eeeeeeeeeeeeeeee'], map: { m: FLARE.m, d: FLARE.d, w: WHITE, c: WHITE, e: EDGE } })
  stamp(f, { x: 7, y: 14, rows: ['.ss..........ss.', '.ss..........ss.', '..ss........ss..', '...dddddddddd...', '...dlllttllld...', 'dddddddddddddddd', 'dddddddddddddddd', 'llllllllllllllll'], map: { s: TIDE.d, d: TIDE.d, l: TIDE.m, t } })
  stamp(f, { x: 23, y: 4, rows: ['.kkkk.', 'ekkkke', 'wwwwee', 'wkkw.e', 'wwwwee', 'eeee..'], map: { k: '#6B3E1F', w: WHITE, e: EDGE }, cls: 'it' })
}

const COSTUMES: Record<string, Costume> = {
  // Fable · web: an astronaut in a glass dome, out where the pages are; holds a ringed planet, the antenna blinks.
  fable: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'it' }, look)
    f([6, 8, 18, 14], 'rgba(169,214,245,.28)')
    stamp(f, { x: 7, y: 17, rows: ['llllllwwwwllllll', 'ddddddwttwdddddd'], map: { l: LAGOON.m, d: LAGOON.d, w: WHITE, t } })
    f([6, 7, 18, 1], '#E6E8EE'); f([5, 8, 1, 14], '#E6E8EE'); f([24, 8, 1, 14], '#E6E8EE'); f([6, 22, 18, 1], '#C9CCD2')
    f([8, 9, 2, 1], '#fff'); f([8, 10, 1, 2], '#fff')
    f([14, 4, 2, 3], '#C9CCD2'); f([13, 2, 4, 2], LAGOON.m, 'ant')
    stamp(f, { x: 24, y: 4, rows: ['..ll..', '.llll.', 'aaaaaa', '.lddl.', '..dd..'], map: { l: LAGOON.m, d: LAGOON.d, a: AMBER.m }, cls: 'it' })
    f([28, 0, 1, 3], AMBER.m, 'star'); f([27, 1, 3, 1], AMBER.m, 'star')
  },
  // Heavy · search: a detective in a deerstalker and cape; the magnifier sweeps and glints.
  heavy: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'it' }, look)
    stamp(f, { x: 6, y: 3, rows: ['......bbbbbb......', '....bbcbbcbbbb....', '...bbbbbbbbbbbb...', '..bcbbcbbcbbcbbb..', '.bbbbbbbbbbbbbbbb.', 'dddddddddddddddddd'], map: { b: LAGOON.m, c: LAGOON.d, d: LAGOON.d } })
    f([6, 9, 18, 1], t)
    stamp(f, { x: 7, y: 15, rows: ['dddddddddddddddd', 'dmmmmmmmmmmmmmmd', 'dmmmmmmmmmmmmmmd', '.dddddddddddddd.'], map: { m: LAGOON.d, d: '#0B4A4D' } })
    stamp(f, { x: 22, y: 0, rows: ['.aaaa.', 'agggga', 'agggga', 'agggga', 'agggga', '.aaaa.'], map: { a: AMBER.m, g: 'rgba(169,214,245,.75)' }, cls: 'it' })
    f([24, 6, 2, 4], WOOD.d, 'it'); f([23, 1, 1, 2], '#fff', 'gl')
  },
  // Careful · build: a builder in an orange hard hat and a striped work vest; the wrench turns a bolt.
  careful: (f, t, look) => {
    crabBody(f, {}, look)
    stamp(f, { x: 6, y: 2, rows: ['......mmmmmm......', '....mmmmmllmmmm...', '...mmmmmllmmmmm...', '..mmmmmmllmmmmmmm.', '..mmmmmmmmmmmmmmm.', '.mmmmmmmmmmmmmmmmm', 'dddddddddddddddddd', 'dddddddddddddddddd'], map: { m: KILN.m, l: '#F6C2A6', d: KILN.d } })
    f([10, 6, 3, 2], t)
    stamp(f, { x: 7, y: 15, rows: ['mmmm........mmmm', 'mmmm........mmmm', 'wwww........wwww', 'mmmm........mmmm', 'mmmmm......mmmmm', 'wwwww......wwwww', 'ddddd......ddddd'], map: { m: KILN.d, w: WHITE, d: '#6E2C12' } })
    stamp(f, { x: 3, y: 7, rows: ['h..h', 'hhhh', '.ss.', '.ss.', '.ss.', '.ss.', '.dd.'], map: { h: STEEL.h, s: STEEL.s, d: STEEL.d }, cls: 'it' })
  },
  // Medium · cook: a chef in a toque, a white jacket and a neckerchief; tosses the omelette.
  medium: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'pan' }, look)
    stamp(f, { x: 6, y: 0, rows: ['........lll.......', '.......lllll......', '.wwwwgwwwwwwgwwwww', 'wwwwwwwwwwwwwwwwww', 'wwwwwwwwwwwwwwwwww', 'wwwwwgwwwwwggwwwww', '.wwwwgwwwwwggwwwww', '.bbbbbbbbbbbbbbbb.', '.eeeeeeeeeeeeeeee.'], map: { w: WHITE, l: '#FBFAF6', g: '#D2D1C8', b: '#E4E2DA', e: EDGE } })
    stamp(f, { x: 7, y: 15, rows: ['tttttttttttttttt', 'ewwwwwttttwwwwwe', 'ewwwwwwttwwwwwwe', 'ewwkwwwwwwwwkwwe', 'ewwwwwwwwwwwwwwe', 'ewwkwwwwwwwwkwwe', 'eeeeeeeeeeeeeeee'], map: { t, w: WHITE, e: EDGE, k: STEEL.d } })
    f([22, 8, 7, 2], '#4A4A48', 'pan'); f([22, 8, 7, 1], '#77777A', 'pan'); f([26, 10, 1, 1], '#4A4A48', 'pan'); f([24, 7, 3, 1], '#F5B731', 'egg')
  },
  // Light · run: a racer in a helmet and a numbered bib; runs at double pace, the checkered flag flutters.
  light: (f, t, look) => {
    crabBody(f, { front: -4 }, look)
    stamp(f, { x: 6, y: 4, rows: ['....rrrrrrrrrr....', '..rrrrrrwwrrrrrr..', '.rrrrrrrwwrrrrrrr.', '.rrrrrrrwwrrrrrrr.', '.rrrrrrrwwrrrrrrr.', '.dddddddddddddddd.', '.kkkkkkkkkkkkkkkkr'], map: { r: IRIS.m, w: WHITE, d: IRIS.d, k: INK } })
    f([7, 15, 2, 7], IRIS.m); f([21, 15, 2, 7], IRIS.m)
    stamp(f, { x: 11, y: 15, rows: ['eeeeeeee', 'ewwwkwwe', 'ewwkkwwe', 'ewwwkwwe', 'ewwwkwwe', 'eeeeeeee'], map: { e: EDGE, w: WHITE, k: t } })
    f([25, 0, 1, 10], STEEL.s)
    stamp(f, { x: 26, y: 0, rows: ['wkwk', 'kwkw', 'wkwk', 'kwkw'], map: { w: '#F8F6F1', k: INK }, cls: 'flag' })
  },
  // Explore · scout: a pirate in a tricorn, an eyepatch and a striped shirt with a sash; the cutlass fences.
  explore: (f, t, look) => {
    crabBody(f, {}, look)
    stamp(f, { x: 5, y: 3, rows: ['.kk..............kk.', '.kkk....kkkk....kkk.', '..kkkkkkkwwkkkkkkk..', '..kkkkkkkkkkkkkkkk..', '.gggggggggggggggggg.'], map: { k: LAGOON.d, w: WHITE, g: AMBER.m } })
    f([8, 10, 14, 1], INK); f([18, 11, 4, 3], INK)
    stamp(f, { x: 7, y: 15, rows: ['wwwwwwwwwwwwwwww', 'llllllllllllllll', 'wwwwwwwwwwwwwwww', 'tttttttttttttttt', 'tttttttttttttttt', 'ttwwwwwwwwwwwwww', 'tt..............'], map: { w: WHITE, l: LAGOON.m, t } })
    f([27, 5, 1, 9], STEEL.h, 'it'); f([28, 6, 1, 8], STEEL.d, 'it'); f([26, 14, 4, 1], AMBER.m, 'it')
  },
  other: everyday,
  // A teammate, a person and no agent: a knit cap with a bobble and a scarf, a look no agent's job wears.
  mate: (f, _t, look) => {
    crabBody(f, {}, look)
    stamp(f, { x: 7, y: 3, rows: ['.......ww.......', '......wwww......', '....bbbbbbbb....', '..bbbbbbbbbbbb..', '.bbbbbbbbbbbbbb.', '.bbbbbbbbbbbbbb.', 'rrrrrrrrrrrrrrrr'], map: { w: WHITE, b: '#3E8E7E', r: '#2E6B5F' } })
    stamp(f, { x: 7, y: 15, rows: ['bbbbbbbbbbbbbbbb', 'rrrrrrrrrrrrrrrr', '..bb............', '..rr............', '..ww............'], map: { b: '#3E8E7E', r: '#2E6B5F', w: WHITE } })
  },
}

// The same moods as types/index.d.ts names: the contract file may import nothing, and the copies of this file
// (bin/creature-sync) none of this mod's types. A mood added there and not here fails tsc where it is drawn.
export type CrabMood = 'sleeping' | 'working' | 'happy' | 'worried'

// Every crab's face in a mood: shut while it sleeps, arched when happy, lowered with a sweat drop when worried;
// working keeps its own eyes. The outfit stays on whatever the mood.
const FACES: Record<CrabMood, Box[] | undefined> = {
  sleeping: [[9, 13, 2, 1], [19, 13, 2, 1]],
  working: undefined,
  happy: [[9, 12, 2, 1], [8, 13, 1, 1], [11, 13, 1, 1], [19, 12, 2, 1], [18, 13, 1, 1], [21, 13, 1, 1]],
  worried: [[9, 13, 2, 2], [19, 13, 2, 2]],
}
const SWEAT = TIDE.m

const CRAB_SCALE = 1.1

// Body and props nest inside `bd` so a prop rides the bob and adds its own motion;
// legs stay outside it and step on their own.
// `accent`: the tier's colour, on the one small piece of the outfit that takes it (a band, a badge).
// `isBusy`: at work without walking, so only what it holds moves.
export type CrabOptions = { costume: string; look?: Look; accent?: string; isDim?: boolean; isWalking?: boolean; isBusy?: boolean; scale?: number; mood?: CrabMood }

/** The outfit drawn for a costume key: its own, or the everyday one for a key no outfit has (never a bare shell). */
export const outfitOf = (costume: string): Costume => COSTUMES[costume] ?? WORK_COSTUMES[costume] ?? everyday

const ACCENT: Record<string, string> = { fable: LAGOON.d, heavy: AMBER.m, careful: AMBER.m, medium: '#D8433B', light: IRIS.d, explore: '#D8433B', other: AMBER.m }

// A colour's boxes share one path unless something of another colour was drawn over them since: then the new box
// starts a path of its own, so what is painted later still lies on top.
type Layer = { c: string; boxes: Box[] }
const overlaps = (a: Box, b: Box): boolean => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]

function addBox(layers: Layer[], box: Box, c: string): void {
  const at = layers.findLastIndex(l => l.c === c)
  const isCovered = at < 0 || layers.slice(at + 1).some(l => l.boxes.some(b => overlaps(b, box)))
  if (isCovered) layers.push({ c, boxes: [box] })
  else layers[at]?.boxes.push(box)
}

// Paints the crab `opts` names with `f`, box by box, and answers the outfit it wore.
function paint(opts: CrabOptions, f: Fill): string {
  const isKnown = Object.hasOwn(COSTUMES, opts.costume) || Object.hasOwn(WORK_COSTUMES, opts.costume)
  const key = isKnown ? opts.costume : 'other'
  const worn: Worn = { ...(opts.look ?? lookAt(0)), face: opts.mood && FACES[opts.mood] }
  outfitOf(key)(f, opts.accent ?? ACCENT[key] ?? WORK_COLOR[key] ?? KILN.m, worn)
  // The drop sits between the eyes: every outfit keeps that spot free, and both claws may be holding something.
  if (opts.mood === 'worried') { f([13, 10, 1, 1], SWEAT); f([12, 11, 2, 2], SWEAT) }

  return key
}

/** One box of a crab on its 30×28 grid: where, how big, its colour and its group (`bd`, the legs `la`/`lb`, a prop). */
export type CrabRect = [x: number, y: number, w: number, h: number, c: string, cls: string]

/** The same crab as boxes of colour, in painting order, for a surface that draws in cells (foot-client.tsx). */
export function crabRects(opts: CrabOptions): CrabRect[] {
  const rects: CrabRect[] = []
  paint(opts, (box, c, cls = 'bd') => void rects.push([...box, c, cls]))

  return rects
}

export const crab = (x: number, y: number, opts: CrabOptions): string => {
  // One path per colour per group: a scene holds nine crabs, and its source must stay small (the app caps it).
  const groups = new Map<string, Layer[]>([['bd', []]])
  const f: Fill = (box, c, cls = 'bd') => {
    const layers = groups.get(cls) ?? []
    groups.set(cls, layers)
    addBox(layers, box, c)
  }
  const key = paint(opts, f)
  const drawn = (cls: string) => (groups.get(cls) ?? []).map(l => `<path fill="${l.c}" d="${l.boxes.map(([bx, by, w, h]) => `M${bx} ${by}h${w}v${h}h-${w}z`).join('')}"/>`).join('')
  const group = (cls: string) => `<g class="${cls}">${drawn(cls)}</g>`
  const props = [...groups.keys()].filter(k => k !== 'bd' && k !== 'la' && k !== 'lb' && k !== 'bk')
  // What a creature carries behind it lies under its outfit, as it was painted.
  const body = `<g class="bd">${groups.has('bk') ? group('bk') : ''}${drawn('bd')}${props.map(group).join('')}</g>`
  const walk = opts.isWalking ? ' run' : opts.isBusy ? ' act' : ''
  return `<g transform="translate(${x},${y}) scale(${opts.scale ?? CRAB_SCALE})" opacity="${opts.isDim ? 0.45 : 1}" shape-rendering="crispEdges"><g class="c-${key}${walk}">${body}${group('la')}${group('lb')}</g></g>`
}

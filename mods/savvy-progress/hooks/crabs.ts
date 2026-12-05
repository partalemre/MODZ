import type { CrabMood } from '../types'
import { INK, crabBody, stamp } from './crab-parts'
import type { Box, Costume, Fill } from './crab-parts'
import { WORK_COLOR, WORK_COSTUMES, WORK_CSS } from './crabs-work'
import { lookAt } from './identity'
import type { Look } from './identity'
import { colorOf } from './tiers'

// Pixel Clawd from DockCrab (Clawdy): a 24×18 crab on a 30×28 grid, one costume per job (hooks/trade.ts names
// them; crabs-work.ts draws the rest). The body wears the agent's own shell colour (clay by default); the tier's
// colour lives in the costume's accent.

// Pure CSS, run by the compositor: no redraws. Periods divide one second, so the
// once-a-second redraw of a running row restarts them in phase. A crab that walks (`run`) steps and bobs; one at
// work where it stands (`act`) keeps its feet still. Either way its costume's prop moves: the job shows in the hands.
export const CRAB_CSS = `<style>
.run .la{animation:st .5s steps(1) infinite}.run .lb{animation:st .5s steps(1) infinite -.25s}
.run .bd{animation:bob .5s steps(1) infinite -.125s}
:is(.run,.act) g{transform-box:fill-box}
@keyframes st{50%{transform:translateY(-1px)}}@keyframes bob{50%{transform:translateY(1px)}}
.c-fable:is(.run,.act){animation:float 1s ease-in-out infinite}
.c-fable.run .la,.c-fable.run .lb,.c-fable.run .bd{animation:none}
.c-fable:is(.run,.act) .ant{animation:blink 1s steps(1) infinite}
.c-fable:is(.run,.act) .star{animation:blink .5s steps(1) infinite -.25s}
@keyframes float{50%{transform:translateY(-2px)}}@keyframes blink{50%{opacity:.15}}
.c-heavy:is(.run,.act) .it{animation:scan 1s steps(1) infinite}
.c-heavy:is(.run,.act) .gl{animation:blink 1s steps(1) infinite -.5s}
@keyframes scan{25%{transform:translate(-1px,1px)}50%{transform:translate(-2px,2px)}75%{transform:translate(-1px,1px)}}
.c-careful:is(.run,.act) .it{transform-origin:100% 100%;animation:twist .5s ease-in-out infinite}
@keyframes twist{50%{transform:rotate(-35deg)}}
.c-medium:is(.run,.act) .pan{transform-origin:0 50%;animation:tilt 1s ease-in-out infinite}
.c-medium:is(.run,.act) .egg{animation:flip 1s ease-in-out infinite}
@keyframes tilt{20%,40%{transform:rotate(-12deg)}}@keyframes flip{30%{transform:translateY(-5px) scaleY(-1)}60%{transform:translateY(0)}}
.c-light.run .la{animation-duration:.25s}.c-light.run .lb{animation-duration:.25s;animation-delay:-.125s}
.c-light:is(.run,.act) .flag{transform-origin:0 50%;animation:wave .25s steps(1) infinite}
@keyframes wave{50%{transform:skewY(-12deg) scaleX(.85)}}
.c-explore:is(.run,.act) .it{transform-origin:50% 100%;animation:fence .5s ease-in-out infinite}
@keyframes fence{50%{transform:rotate(25deg)}}
${WORK_CSS}@media (prefers-reduced-motion: reduce){.run,.run g,.act,.act g{animation:none!important}}
</style>`

const COSTUMES: Record<string, Costume> = {
  // Fable: astronaut in a glass dome; floats instead of walking, the antenna and the star blink.
  fable: (f, t, look) => {
    crabBody(f, {}, look)
    f([6, 7, 18, 1], '#E6E8EE'); f([5, 8, 1, 14], '#E6E8EE'); f([24, 8, 1, 14], '#E6E8EE'); f([6, 22, 18, 1], '#C9CCD2')
    f([6, 8, 18, 14], 'rgba(169,214,245,.32)'); f([8, 9, 2, 1], '#fff'); f([8, 10, 1, 2], '#fff')
    f([14, 4, 2, 3], '#C9CCD2'); f([14, 2, 2, 2], t, 'ant'); f([13, 18, 4, 2], t)
    f([27, 3, 1, 3], '#F5C542', 'star'); f([26, 4, 3, 1], '#F5C542', 'star')
  },
  // Heavy: detective with a deerstalker; the magnifier sweeps and glints.
  heavy: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'it' }, look)
    stamp(f, { x: 6, y: 3, rows: ['......bbbbbb......', '....bbcbbcbbbb....', '...bbbbbbbbbbbb...', '..bcbbcbbcbbcbbb..', '.bbbbbbbbbbbbbbbb.', 'dddddddddddddddddd'], map: { b: '#7A4A26', c: '#A0703F', d: '#5A3519' } })
    f([6, 9, 18, 1], t)
    stamp(f, { x: 23, y: 1, rows: ['.kkk.', 'k...k', 'k...k', 'k...k', '.kkk.'], map: { k: '#3A3A3C' }, cls: 'it' })
    f([24, 2, 3, 3], 'rgba(169,214,245,.7)', 'it'); f([25, 6, 1, 4], '#7A4A26', 'it'); f([24, 2, 1, 1], '#fff', 'gl')
  },
  // Careful: engineer in a hard hat; the wrench turns a bolt.
  careful: (f, t, look) => {
    crabBody(f, {}, look)
    stamp(f, { x: 6, y: 4, rows: ['.....yyyyyyyy.....', '...yyyyyhhyyyyy...', '..yyyyyyhhyyyyyy..', '..yyyyyyhhyyyyyy..', '.yyyyyyyhhyyyyyyy.', 'dddddddddddddddddd'], map: { y: '#F5C542', h: '#FBE08A', d: '#C99A1E' } })
    f([13, 5, 4, 2], t)
    stamp(f, { x: 0, y: 10, rows: ['.s.s', 'sss.', '.s..', '.s..'], map: { s: '#8E929A' }, cls: 'it' })
  },
  // Medium: chef, the toque traced from DockCrab's Sprites.chefHat; tosses the omelette.
  medium: (f, t, look) => {
    crabBody(f, { front: -4, cls: 'pan' }, look)
    stamp(f, { x: 6, y: 0, rows: ['........lll.......', '.......lllll......', '.wwwwgwwwwwwgwwwww', 'wwwwwwwwwwwwwwwwww', 'wwwwwwwwwwwwwwwwww', 'wwwwwgwwwwwggwwwww', '.wwwwgwwwwwggwwwww', '.dddbbbbbbbbbbbbb.', '.dddbbbbbbbbbbbbb.', '.dddbbbbbbbbbbbbb.'], map: { w: '#F4F3EE', l: '#F7F6F2', g: '#D2D1C8', b: t, d: '#B45F43' } })
    f([22, 8, 7, 2], '#4A4A48', 'pan'); f([26, 10, 1, 1], '#4A4A48', 'pan'); f([24, 7, 3, 1], '#F5B731', 'egg')
  },
  // Light: racer in a helmet; runs at double pace, the checkered flag flutters.
  light: (f, t, look) => {
    crabBody(f, { front: -4 }, look)
    stamp(f, { x: 6, y: 5, rows: ['....rrrrrrrrrr....', '..rrrrrrwwrrrrrr..', '.rrrrrrrwwrrrrrrr.', '.rrrrrrrwwrrrrrrr.', '.rrrrrrrwwrrrrrrr.', '.kkkkkkkkkkkkkkkkr'], map: { r: t, w: '#F8F6F1', k: INK } })
    f([25, 1, 1, 9], '#8E929A')
    stamp(f, { x: 26, y: 1, rows: ['wkwk', 'kwkw', 'wkwk'], map: { w: '#F8F6F1', k: INK }, cls: 'flag' })
  },
  // Explore: pirate scouting the code; the cutlass fences.
  explore: (f, _t, look) => {
    crabBody(f, {}, look)
    stamp(f, { x: 5, y: 3, rows: ['.kk..............kk.', '.kkk....kkkk....kkk.', '..kkkkkkkwwkkkkkkk..', '..kkkkkkkkkkkkkkkk..', '.gggggggggggggggggg.'], map: { k: '#55514C', w: '#F8F6F1', g: '#F5C542' } })
    f([7, 11, 11, 1], INK); f([18, 11, 4, 3], INK)
    f([27, 6, 1, 9], '#C9CCD2', 'it'); f([26, 15, 3, 1], '#7A4A26', 'it')
  },
  other: (f, _t, look) => crabBody(f, {}, look),
  // A teammate, a person and no agent: a knit cap with a bobble, a hat no agent's tier wears.
  mate: (f, _t, look) => {
    crabBody(f, {}, look)
    stamp(f, { x: 7, y: 3, rows: ['.......ww.......', '......wwww......', '....bbbbbbbb....', '..bbbbbbbbbbbb..', '.bbbbbbbbbbbbbb.', '.bbbbbbbbbbbbbb.', 'rrrrrrrrrrrrrrrr'], map: { w: '#F4F3EE', b: '#3E8E7E', r: '#2E6B5F' } })
  },
}

// The home crab's faces: shut while it sleeps, arched with a claw up when happy, lowered with a
// sweat drop when worried; working keeps its own eyes. Only the Agents pane's own crab has moods.
const FACES: Record<CrabMood, Box[] | undefined> = {
  sleeping: [[9, 13, 2, 1], [19, 13, 2, 1]],
  working: undefined,
  happy: [[9, 12, 2, 1], [8, 13, 1, 1], [11, 13, 1, 1], [19, 12, 2, 1], [18, 13, 1, 1], [21, 13, 1, 1]],
  worried: [[9, 13, 2, 2], [19, 13, 2, 2]],
}
const SWEAT = '#7FB6E8'
const HAPPY_CLAW = -4

const moodBody = (f: Fill, look: Look, mood: CrabMood): void => {
  crabBody(f, { front: mood === 'happy' ? HAPPY_CLAW : undefined, face: FACES[mood] }, look)
  if (mood !== 'worried') return
  f([4, 8, 1, 1], SWEAT)
  f([3, 9, 3, 2], SWEAT)
}

const CRAB_SCALE = 1.1

// Body and props nest inside `bd` so a prop rides the bob and adds its own motion;
// legs stay outside it and step on their own.
// `accent`: the tier's colour on a costume that says the job; without one a costume wears its own.
// `isBusy`: at work without walking, so only what it holds moves.
export type CrabOptions = { costume: string; look?: Look; accent?: string; isDim?: boolean; isWalking?: boolean; isBusy?: boolean; scale?: number; mood?: CrabMood }

export const crab = (x: number, y: number, opts: CrabOptions): string => {
  const groups = new Map<string, string[]>([['bd', []]])
  const f: Fill = ([cx, cy, w, h], c, cls = 'bd') => {
    if (!groups.has(cls)) groups.set(cls, [])
    groups.get(cls)?.push(`<rect x="${cx}" y="${cy}" width="${w}" height="${h}" fill="${c}"/>`)
  }
  const look = opts.look ?? lookAt(0)
  const draw = COSTUMES[opts.costume] ?? WORK_COSTUMES[opts.costume] ?? ((g: Fill, _t: string, l: Look) => crabBody(g, {}, l))
  const mood = opts.mood
  if (mood) moodBody(f, look, mood)
  else draw(f, opts.accent ?? WORK_COLOR[opts.costume] ?? colorOf(opts.costume), look)
  const group = (cls: string) => `<g class="${cls}">${(groups.get(cls) ?? []).join('')}</g>`
  const props = [...groups.keys()].filter(k => k !== 'bd' && k !== 'la' && k !== 'lb')
  const body = `<g class="bd">${(groups.get('bd') ?? []).join('')}${props.map(group).join('')}</g>`
  const walk = opts.isWalking ? ' run' : opts.isBusy ? ' act' : ''
  return `<g transform="translate(${x},${y}) scale(${opts.scale ?? CRAB_SCALE})" opacity="${opts.isDim ? 0.45 : 1}" shape-rendering="crispEdges"><g class="c-${opts.costume}${walk}">${body}${group('la')}${group('lb')}</g></g>`
}

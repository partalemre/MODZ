import { CRAB_GRID, crabSvg, groundLine, groundY, LAND, LAND_CSS, landSvg } from './plan-land'
import type { Family } from './creatures/species'
import { svgDoc } from './ui/theme'
import type { Theme } from './ui/theme'

// The picture at the top of the Plan page: the plan as a path of stones over a small land, as in the strip above
// the prompt. Done stones are lit with their tick, the step under way rings softly, the steps to come wait dim, and
// the session's crab stands at the step under way with its helpers beside it, their legs at work while they run.
// Only a change moves anything, once: a stone that just finished pops in and draws its tick, then the crab walks
// over the ground to the next stone while the lit path grows under it; a helper who just arrived hops in. The source
// stays byte-identical while nothing changes, so the frame is kept and its few loops run on (DESIGN.md §5).

export type HeroStep = { title: string; isDone: boolean }
/** A helper on the step under way: its task, the outside worker it was handed to, if any, and its creature (plan-crew.ts). */
export type HeroHelper = { task: string; outside: 'chatgpt' | 'gemini' | null; kind?: Family }
/** `stand`: the step under way (or the next one to do); `steps.length` once every step is done; `lead`: the session's creature. */
export type HeroSpec = { width: number; steps: HeroStep[]; stand: number; isLive: boolean; lead?: Family; helpers: HeroHelper[]; theme: Theme; alt: string; tip: (at: number, title: string) => string }
/** What moves on this draw: where the crab walks in from, the stones just done, the helpers just come. */
export type Cues = { from?: number; fresh: number[]; arrived: number }

const PAD = 12
const EDGE = 22
const GOAL_INSET = 12
const GOAL_ROOM = 22
const LIFT = 7
// Closer than this the stones would touch: the path alone tells how far the plan is.
const MIN_GAP = 13
const CRAB_SCALE = 1.2
const HELPER = { scale: 0.7, gap: 17, behind: 27, shown: 3 } as const
const CLAY = '#D97757'
// Claude helpers in the strip's shells (savvy-progress identity.ts), outside workers in their own makers' colours.
const SHELLS = ['#4FA3C7', '#6BB26F', '#B07CC6'] as const
// The same shells as the strip and the Agents page give them (savvy-progress identity.ts OUTSIDE_SHELL).
const OUTSIDE = { chatgpt: '#10A37F', gemini: '#5B8DEF' } as const
const WALK = { delay: 0.55, min: 1.1, max: 2.8, perPx: 1 / 180, stride: 0.3, samples: 8 } as const
const HOP_DELAY = 0.2
const HOP_STAGGER = 0.12
const SCHEME = '<style>:root{color-scheme:light dark}</style>'

type Lay = { x0: number; x1: number; goal: number; at: (i: number) => number; standX: number; hasStones: boolean }

export function layOf(spec: Pick<HeroSpec, 'width' | 'steps' | 'stand'>): Lay {
  const n = spec.steps.length
  const x0 = PAD + EDGE
  const goal = spec.width - PAD - GOAL_INSET
  const x1 = Math.max(x0, goal - GOAL_ROOM)
  const at = (i: number) => (n <= 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (n - 1))
  const standX = spec.stand >= n ? goal - EDGE : at(spec.stand)

  return { x0, x1, goal, at, standX, hasStones: n <= 1 || (x1 - x0) / (n - 1) >= MIN_GAP }
}

const f1 = (n: number): string => n.toFixed(1)
const xml = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const onPath = (x: number): string => `translate(${f1(x)},${f1(groundY(x) + LIFT)})`

const CHECK = 'M-2.3 .2L-.7 1.8L2.4-1.5'

function stoneSvg(spec: HeroSpec, i: number, o: { lay: Lay; cues: Cues }): string {
  const step = spec.steps[i] as HeroStep
  const isFresh = o.cues.fresh.includes(i)
  const tip = `<title>${xml(spec.tip(i + 1, step.title))}</title><circle r="10" fill="transparent"/>`
  let mark = '<circle r="3.6" fill="none" stroke="var(--line2)" stroke-width="1.4"/>'
  if (step.isDone) mark = `<g${isFresh ? ' class="pop"' : ''}><circle r="5" class="f-ok"/><path d="${CHECK}"${isFresh ? ' class="tk" pathLength="1"' : ''} fill="none" stroke="var(--on)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g>`
  // Clay only while the work is known to run (DESIGN.md §0.1); a quiet or unknown plan's stone is grey.
  else if (i === spec.stand && spec.isLive) mark = '<circle r="5.5" fill="none" stroke="var(--edit)" stroke-width="1.2" class="ring"/><circle r="5" fill="none" stroke="var(--edit)" stroke-width="1.6"/><circle r="2.3" class="f-edit"/>'
  else if (i === spec.stand) mark = '<circle r="5" fill="none" stroke="var(--lo)" stroke-width="1.6"/><circle r="2.3" fill="var(--lo)"/>'

  return `<g transform="${onPath(o.lay.at(i))}"><g class="st">${tip}${mark}</g></g>`
}

// The path's dim way ahead, the lit stretch walked, and the stretch just walked growing under the crab. Masked
// around each stone, so no line runs through a mark and nothing paints the panel's own colour.
function pathSvg(spec: HeroSpec, o: { lay: Lay; cues: Cues; walk: number }): string {
  const { lay, cues } = o
  const isReached = spec.stand >= spec.steps.length
  const end = isReached ? lay.goal : lay.standX
  const holes = lay.hasStones ? spec.steps.map((_, i) => `<circle cx="${f1(lay.at(i))}" cy="${f1(groundY(lay.at(i)) + LIFT)}" r="7.5" fill="#000"/>`).join('') : ''
  const mask = `<mask id="gaps" maskUnits="userSpaceOnUse"><rect width="${spec.width}" height="${LAND.h}" fill="#fff"/>${holes}</mask>`
  const way = `<path d="${groundLine(lay.x0, lay.goal, LIFT)}" fill="none" stroke="var(--line2)" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="1.5 4.5"/>`
  const fromX = cues.from === undefined ? end : cues.from >= spec.steps.length ? lay.goal : lay.at(cues.from)
  const settled = Math.min(fromX, end)
  const walked = settled > lay.x0 ? `<path d="${groundLine(lay.x0, settled, LIFT)}" fill="none" class="lit" stroke-width="2.2" stroke-linecap="round"/>` : ''
  const grows = end > settled ? `<path d="${groundLine(settled, end, LIFT)}" pathLength="1" fill="none" class="lit grow" stroke-width="2.2" stroke-linecap="round" style="animation-duration:${o.walk.toFixed(2)}s"/>` : ''

  return `<defs>${mask}</defs><g mask="url(#gaps)">${way}${walked}${grows}</g>`
}

// The flag at the path's end: grey on the way, green once every step is done.
const goalSvg = (x: number, isReached: boolean): string =>
  `<g transform="translate(${f1(x)},${f1(groundY(x))})" shape-rendering="crispEdges"><rect fill="var(--lo)" x="0" y="-17" width="1.5" height="17"/><rect class="${isReached ? 'f-ok' : 'flag'}" x="1.5" y="-17" width="8" height="5.5"/></g>`

const eased = (f: number): number => f * f * (3 - 2 * f)

// The walk as keyframes: the crab follows the land's rise and fall, slow at both ends (strip-motion.ts).
function walkCss(fromX: number, home: number, seconds: number): string {
  const frames = Array.from({ length: WALK.samples + 1 }, (_, k) => {
    const x = fromX + (home - fromX) * eased(k / WALK.samples)

    return `${f1((100 * k) / WALK.samples)}%{transform:translate(${f1(x - home)}px,${f1(groundY(x) - groundY(home))}px)}`
  }).join('')
  const strides = Math.max(1, Math.round(seconds / WALK.stride))

  return `.walkin{animation:walkin ${seconds.toFixed(2)}s linear ${WALK.delay}s both}@keyframes walkin{${frames}}`
    + `.walkin .la{animation:st ${WALK.stride}s steps(1) ${WALK.delay}s ${strides}}.walkin .lb{animation:st ${WALK.stride}s steps(1) ${(WALK.delay + WALK.stride / 2).toFixed(2)}s ${strides}}`
}

const standing = (x: number, scale: number, inner: string): string =>
  `<g transform="translate(${f1(x - (CRAB_GRID.w * scale) / 2)},${f1(groundY(x) + 1)}) scale(${scale})">${inner}</g>`

// Helpers stand behind the crab, facing the way it goes. After a walk they hop in once it has arrived: they work on
// the new step, not the old one.
function helpersSvg(spec: HeroSpec, lay: Lay, o: { cues: Cues; walk: number }): string {
  const { cues } = o
  const after = cues.from === undefined ? HOP_DELAY : WALK.delay + o.walk
  const shown = spec.helpers.slice(0, HELPER.shown)
  const isRoomLeft = lay.standX - HELPER.behind - shown.length * HELPER.gap > PAD
  return shown.map((helper, k) => {
    const x = isRoomLeft ? lay.standX - HELPER.behind - k * HELPER.gap : lay.standX + HELPER.behind + k * HELPER.gap
    const shell = helper.outside === null ? SHELLS[k % SHELLS.length] as string : OUTSIDE[helper.outside]
    const isNew = cues.from !== undefined || k >= shown.length - cues.arrived
    const body = `<g class="wk">${crabSvg(shell, { kind: helper.kind })}</g>`
    const hop = `<g class="hop" style="animation-delay:${(after + k * HOP_STAGGER).toFixed(2)}s">${body}</g>`

    return `<g class="st"><title>${xml(helper.task)}</title>${standing(x, HELPER.scale, isNew ? hop : body)}</g>`
  }).join('')
}

function leadSvg(spec: HeroSpec, lay: Lay, o: { cues: Cues; walk: number }): string {
  const isReached = spec.stand >= spec.steps.length
  const crab = crabSvg(CLAY, { face: isReached ? 'happy' : 'awake', kind: spec.lead })
  const breath = spec.isLive && !isReached ? `<g class="br">${crab}</g>` : crab
  const inner = o.cues.from === undefined ? breath : `<g class="walkin">${breath}</g>`

  return standing(lay.standX, CRAB_SCALE, inner)
}

const CSS = [
  LAND_CSS,
  '.lit{stroke:var(--ok);opacity:.85}.flag{fill:var(--lo);opacity:.6}',
  '.st{transform-box:fill-box;transform-origin:center;transition:transform .18s cubic-bezier(.2,.8,.2,1)}.st:hover{transform:scale(1.3)}',
  '.ring{transform-box:fill-box;transform-origin:center;animation:ring 2.4s cubic-bezier(.2,.7,.3,1) infinite}@keyframes ring{0%{opacity:.75;transform:scale(.8)}70%,100%{opacity:0;transform:scale(2)}}',
  '.br{animation:br 2.8s ease-in-out infinite}@keyframes br{50%{transform:translateY(-1px)}}',
  '.wk .la{animation:st .5s steps(1) infinite}.wk .lb{animation:st .5s steps(1) -.25s infinite}@keyframes st{50%{transform:translateY(-1px)}}',
  '.pop{transform-box:fill-box;transform-origin:center;animation:pop .45s cubic-bezier(.3,1.5,.5,1) both}@keyframes pop{from{transform:scale(.3);opacity:0}}',
  '.tk{stroke-dasharray:1;animation:tk .35s cubic-bezier(.2,.8,.2,1) .3s both}@keyframes tk{from{stroke-dashoffset:1}}',
  `.grow{stroke-dasharray:1;animation:grow 1s cubic-bezier(.45,0,.25,1) ${WALK.delay}s both}@keyframes grow{from{stroke-dashoffset:1}}`,
  '.hop{animation:hop .5s cubic-bezier(.3,1.4,.5,1) both}@keyframes hop{from{transform:translateY(-12px);opacity:0}}',
].join('')

/** The picture, its words for a reader that cannot see it, and its height. */
export function heroSvg(spec: HeroSpec, cues: Cues): { source: string; alt: string; width: number; height: number } {
  const lay = layOf(spec)
  const fromX = cues.from === undefined ? lay.standX : cues.from >= spec.steps.length ? lay.goal - EDGE : lay.at(cues.from)
  const walk = Math.min(WALK.max, WALK.min + Math.abs(lay.standX - fromX) * WALK.perPx)
  const stones = lay.hasStones ? spec.steps.map((_, i) => stoneSvg(spec, i, { lay, cues })).join('') : ''
  const css = CSS + (cues.from === undefined ? '' : walkCss(fromX, lay.standX, walk))
  const body = SCHEME + landSvg(spec.width) + pathSvg(spec, { lay, cues, walk }) + goalSvg(lay.goal, spec.stand >= spec.steps.length) + stones + helpersSvg(spec, lay, { cues, walk }) + leadSvg(spec, lay, { cues, walk })

  return { source: svgDoc({ width: spec.width, height: LAND.h, theme: spec.theme }, body, css), alt: spec.alt, width: spec.width, height: LAND.h }
}

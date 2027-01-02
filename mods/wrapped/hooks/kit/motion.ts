// MODZ kit — motion for interactive Svgs (DESIGN.md §5). On the desktop an interactive Svg is a frame the surface
// keeps while its source stays the same and rebuilds when it changes, and a pane remounts whole when it opens. So a
// drawing's source is fixed per what it shows (stable.ts): its first draw since the pane opened enters, a later
// change of what it shows flashes once, and an unchanged drawing keeps its frame, its loops running on undisturbed.
// Classes carry an `m-` prefix so they never meet a drawing's own (the kit's `shimmer` skeleton is another loop).

// Where a drawing is in its life: first drawn since the pane opened, or redrawn because what it shows changed (an
// unchanged one is never redrawn: its source is reused). `still`: redrawn for a ticking clock alone, so no sweep.
export type Phase = 'enter' | 'change' | 'still'

// Its place in the opening cascade, top to bottom.
export type Cue = { phase: Phase; order: number }

const STAGGER_MS = 45
const EASE = 'cubic-bezier(.2,.8,.2,1)'
// The flash and the hover wash are an alpha ink like every neutral (DESIGN.md §2): white on dark, black on light.
const INK = (cls: string): string => `.${cls}{fill:#fff}@media (prefers-color-scheme: light){.${cls}{fill:#000}}`

// Each rule by the class it styles, so a drawing carries only the ones it uses. Every keyframe is `from`-only or
// returns to the rest pose, so under reduced motion (animation:none) the still is the finished picture.
const RULES: Record<string, string> = {
  // Change, once: a new row or step rises 4 px into place (200 ms).
  'm-in': `.m-in{animation:m-in .2s ${EASE} both}@keyframes m-in{from{opacity:0;transform:translateY(4px)}}`,
  'm-fade': `.m-fade{animation:m-fade .5s ${EASE} both}@keyframes m-fade{from{opacity:0}}`,
  'm-grow': `.m-grow{transform-box:fill-box;transform-origin:left center;animation:m-grow .7s ${EASE} both}@keyframes m-grow{from{transform:scaleX(0)}}`,
  'm-px': `.m-px{transform-box:fill-box;transform-origin:center;animation:m-px .34s ${EASE} both}@keyframes m-px{from{opacity:0;transform:translateY(-10px) scale(.6)}}`,
  // Change, once: a count that changed pops (320 ms).
  'm-pop': `.m-pop{transform-box:fill-box;transform-origin:center;animation:m-pop .32s ${EASE}}@keyframes m-pop{40%{transform:scale(1.14)}}`,
  // Rests unseen and shows only while its animation runs, so under reduced motion it never appears.
  'm-flash': `${INK('m-flash')}.m-flash{opacity:0;animation:m-flash 1.6s ease-out both}@keyframes m-flash{from{opacity:.14}to{opacity:0}}`,
  // A changed meter's fill slides from the width it had (changes.ts sets --m-from, the old width over the new).
  'm-from': `.m-from{transform-box:fill-box;transform-origin:left center;animation:m-from .32s ${EASE} both}@keyframes m-from{from{transform:scaleX(var(--m-from))}}`,
  // Change, once: a done tick draws its stroke (pathLength 1, 320 ms). At rest it is whole.
  'm-draw': `.m-draw{stroke-dasharray:1;animation:m-draw .32s ${EASE} .12s both}@keyframes m-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}`,
  // A loop steps: it changes its picture about ten times a second, never at every frame (DESIGN.md §5).
  // Live, loops (≤ 2 s), one per row, only while the work runs. Waiting: a slow breath (Amber by the caller).
  'm-breathe': '.m-breathe{animation:m-breathe 1.8s steps(9,end) infinite}@keyframes m-breathe{50%{opacity:.4}}',
  'm-ring': '.m-ring{transform-box:fill-box;transform-origin:center;animation:m-ring 1.8s steps(18,end) infinite}@keyframes m-ring{from{opacity:.55;transform:scale(1)}to{opacity:0;transform:scale(2.8)}}',
  // Reading: a light line scans down the page by --m-scan (the page's height), resting at the top.
  'm-scan': `.m-scan{animation:m-scan 1.6s steps(4,end) infinite}@keyframes m-scan{0%{opacity:0}20%,70%{opacity:1}to{opacity:0;transform:translateY(var(--m-scan,8px))}}`,
  // Editing: the pencil's line writes itself again and again (pathLength 1), whole at rest.
  'm-write': `.m-write{stroke-dasharray:1;animation:m-write 1.4s steps(8,end) infinite}@keyframes m-write{from{stroke-dashoffset:1}60%,to{stroke-dashoffset:0}}`,
  // Running: the caret blinks.
  'm-caret': '.m-caret{animation:m-caret 1s steps(1) infinite}@keyframes m-caret{50%{opacity:0}}',
  // Searching: the lens sweeps a few degrees each way about its own centre.
  'm-sweep': '.m-sweep{transform-box:fill-box;transform-origin:center;animation:m-sweep 1.6s steps(5,end) infinite}@keyframes m-sweep{25%{transform:rotate(-14deg)}75%{transform:rotate(14deg)}}',
  // Testing: the group's ticks appear one by one, then clear and start again; all shown at rest.
  'm-ticks': `.m-ticks>*{animation:m-ticks 1.8s steps(3,end) infinite}.m-ticks>:nth-child(2){animation-delay:.288s}.m-ticks>:nth-child(3){animation-delay:.576s}@keyframes m-ticks{0%,8%{opacity:0;transform:translateY(2px)}24%,84%{opacity:1;transform:none}to{opacity:0}}`,
  // Hover inside the frame (120 ms): a row's wash comes up and its tile lifts (a press stays on the native button).
  'm-wash': `${INK('m-wash')}.m-wash{opacity:0;transition:opacity .12s ${EASE}}svg:hover .m-wash{opacity:.06}`,
  'm-tile': `.m-tile{transform-box:fill-box;transform-origin:center;transition:transform .12s ${EASE}}svg:hover .m-tile{transform:translateY(-1px) scale(1.06)}`,
}

// The loop that plays each kind of live work (rule D), by its role. Done and failed things are still.
export const LIVE_LOOP = { read: 'm-scan', edit: 'm-write', run: 'm-caret', search: 'm-sweep', ok: 'm-ticks', warn: 'm-breathe', plan: 'm-breathe' } as const

const REDUCED = '@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}'

// The motion rules `body` uses and does not carry yet (a kit drawing brings its own through svgStyle), with reduced
// motion last so it wins.
export function motionRules(body: string): string {
  const isNew = (name: string): boolean => !body.includes(`@keyframes ${name}{`) && !body.includes(`.${name}{`)

  return Object.keys(RULES).filter(name => new RegExp(`\\b${name}\\b`).test(body) && isNew(name)).map(name => RULES[name]).join('')
}

export function motionCss(body: string): string {
  const rules = motionRules(body)

  return rules === '' ? '' : `${rules}${REDUCED}`
}

// Every motion rule, for a drawing that assembles its own style.
export const MOTION_CSS = Object.values(RULES).join('')

export const isEntering = (cue: Cue): boolean => cue.phase === 'enter'

// Wraps `body` in the entrance, delayed by its place in the cascade; drawn as is when it changed later.
export function entering(body: string, cue: Cue, kind: 'in' | 'fade' = 'in'): string {
  if (!isEntering(cue)) return body

  return `<g class="m-${kind}" style="animation-delay:${cue.order * STAGGER_MS}ms">${body}</g>`
}

// The delay of the n-th piece inside one drawing that is entering, after its own cascade place.
export const delayOf = (cue: Cue, step: number): string => `animation-delay:${cue.order * STAGGER_MS + step}ms`

// An alpha ink under the whole drawing that fades once: what it shows just changed. Quieter than a beam.
export const FLASH = '<rect x="0" y="0" width="100%" height="100%" rx="10" class="m-flash"/>'

// The hover wash under a row's drawing.
export const WASH = '<rect x="0" y="0" width="100%" height="100%" rx="10" class="m-wash"/>'

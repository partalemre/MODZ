import { groundY } from './strip-land'

// The strip scene's motion, CSS only. Every moving thing says what is happening (rule D): the crab walking to its new
// step when the plan moves on, its breath and bubble while it works, the step under way while the crab works on it, a
// helper arriving and leaving, a tick drawing itself once. The land, the sky and the weather stand still: no
// decoration loops. Live loops stay within 2 s and start and end at their rest pose, so a frame drawn again picks up
// without a jump. A reduced-motion setting stills all of it (theme.ts).

const SAMPLES = 8

const eased = (f: number): number => f * f * (3 - 2 * f)

type Way = { fromX: number; toX: number; home: number; t0: number; t1: number }

// A walk over the ground as keyframes between two percents of a loop: the crab follows the land's rise and fall,
// slow at both ends. Offsets are from `home`, where the crab is drawn.
const wayFrames = (way: Way): string =>
  Array.from({ length: SAMPLES + 1 }, (_, k) => {
    const x = way.fromX + (way.toX - way.fromX) * eased(k / SAMPLES)
    const at = way.t0 + ((way.t1 - way.t0) * k) / SAMPLES

    return `${at.toFixed(1)}%{transform:translate(${(x - way.home).toFixed(1)}px,${(groundY(x) - groundY(way.home)).toFixed(1)}px)}`
  }).join('')

const WALK_S = { min: 1.2, max: 3.2, perPx: 1 / 200 }

/** The one walk from where the crab stood to where it stands now, and how long it takes. */
export const walkInCss = (fromX: number, home: number): string => {
  const seconds = Math.min(WALK_S.max, WALK_S.min + Math.abs(home - fromX) * WALK_S.perPx)

  return `<style>.walkin{animation:walkin ${seconds.toFixed(2)}s linear both}@keyframes walkin{${wayFrames({ fromX, toX: home, home, t0: 0, t1: 100 })}}</style>`
}

// A resting crab breathes and dozes a few times, then holds still: a chat at rest is most of the open windows, and a
// loop in each kept the app repainting them all (measured 2026-12-06: renderer and GPU busy with every chat idle).
const REST_LOOPS = 3

// What plays once: a helper's arrival and leaving, and a step's tick.
const ONCE = `
.arr{animation:arr .7s cubic-bezier(.2,.8,.2,1) both}@keyframes arr{from{transform:translateY(9px);opacity:0}}
.lv{animation:lv .9s cubic-bezier(.4,0,1,1) .6s both}@keyframes lv{to{transform:translateY(8px);opacity:0}}
.tk{stroke-dasharray:8;animation:tk .6s cubic-bezier(.2,.8,.2,1) .2s both}@keyframes tk{from{stroke-dashoffset:8}}
`

// The open scene's arrival (`/skin world on`): a new helper falls in from above the scene's top edge, as if out of
// the chat over it, and settles on landing. Once, like the closed scene's rise.
const FALL_PX = 96
export const DROP_CSS = `<style>.fallin{animation:fallin 1.5s both}@keyframes fallin{0%{transform:translateY(-${FALL_PX}px);animation-timing-function:cubic-bezier(.45,0,.9,.6)}56%{transform:translateY(0);animation-timing-function:ease-out}70%{transform:translateY(-7px);animation-timing-function:ease-in}82%{transform:translateY(0);animation-timing-function:ease-out}91%{transform:translateY(-2px)}100%{transform:translateY(0)}}</style>`

export const SCENE_CSS = `<style>${ONCE}
.br{animation:br 2.8s ease-in-out infinite}.sl{animation:br 4.6s ease-in-out ${REST_LOOPS}}
@keyframes br{50%{transform:translateY(-1.5px)}}
.lift{transition:transform .2s cubic-bezier(.2,.8,.2,1)}.who:hover .lift{transform:translateY(-4px)}
.now{transform-box:fill-box;transform-origin:center;animation:now 1.8s ease-in-out infinite}
@keyframes now{50%{transform:scale(1.35);opacity:.5}}
.d1,.d2,.d3{animation:dot 1.6s ease-in-out infinite}.d2{animation-delay:.2s}.d3{animation-delay:.4s}
@keyframes dot{0%,60%,100%{transform:translateY(0);opacity:.6}30%{transform:translateY(-2.5px);opacity:1}}
.car{animation:car 1.1s steps(1) infinite}@keyframes car{50%{opacity:0}}
.ty1{animation:ty1 2s steps(1) infinite}.ty2{animation:ty2 2s steps(1) infinite}.ty3{animation:ty3 2s steps(1) infinite}
@keyframes ty1{0%,92%{opacity:1}93%,100%{opacity:0}}
@keyframes ty2{0%,24%{opacity:0}25%,92%{opacity:1}93%,100%{opacity:0}}
@keyframes ty3{0%,49%{opacity:0}50%,92%{opacity:1}93%,100%{opacity:0}}
.chk{stroke-dasharray:14;animation:chk .7s cubic-bezier(.2,.8,.2,1) both}@keyframes chk{from{stroke-dashoffset:14}}
.zz{animation:zz 3.4s ease-in ${REST_LOOPS} both}.zz2{animation-delay:-1.7s}
@keyframes zz{0%{transform:translate(0,2px);opacity:0}25%{opacity:.9}100%{transform:translate(5px,-8px);opacity:0}}
</style>`

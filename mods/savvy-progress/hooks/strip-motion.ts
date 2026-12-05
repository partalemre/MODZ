import { groundY } from './strip-land'

// The strip scene's motion, CSS only. What says something moves once or while it lasts (DESIGN.md §5): the crab
// walking to its new step when the plan moves on, the hills passing it, its breath and bubble while it works, the
// step under way, a helper arriving and leaving, a tick drawing itself, the weather. Around them a quiet ambience. Every loop starts and ends at its rest pose, so a frame drawn again
// picks up without a jump. A reduced-motion setting stills all of it (theme.ts).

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

// While the crab walks, the hills shift a few px the other way, the far ones least: the land seems to pass it by.
const PARALLAX = { far: 3, near: 7, seconds: 2.4 }

/** The hills' shift for a walk in direction `dir` (1 right, -1 left); none when it stands still. */
export const parallaxCss = (dir: number): string =>
  dir === 0
    ? ''
    : `<style>.pf{animation:pf ${PARALLAX.seconds}s cubic-bezier(.4,0,.2,1) both}.pn{animation:pn ${PARALLAX.seconds}s cubic-bezier(.4,0,.2,1) both}@keyframes pf{from{transform:translateX(${dir * PARALLAX.far}px)}}@keyframes pn{from{transform:translateX(${dir * PARALLAX.near}px)}}</style>`

// Quiet ambience (DESIGN.md §5, the strip's scene only): small, slow, starting at rest, so a frame that reloads
// picks up without a visible jump. A helper's arrival and leaving, and a step's tick, play once.
const AMBIENT = `
.tw{animation:tw 5s ease-in-out infinite}.tw2{animation-delay:-2.1s}.tw3{animation-delay:-3.7s}@keyframes tw{50%{opacity:.35}}
.dr{animation:dr 38s ease-in-out infinite alternate}.dr2{animation-duration:52s}@keyframes dr{to{transform:translateX(9px)}}
.gl{transform-box:fill-box;transform-origin:center;animation:gl 7s ease-in-out infinite}@keyframes gl{50%{transform:scale(1.12);opacity:.8}}
.sw{transform-box:fill-box;transform-origin:50% 100%;animation:sw 4.6s ease-in-out infinite}.sw2{animation-delay:-1.9s}@keyframes sw{50%{transform:skewX(-6deg)}}
.fl{animation:fl 9s ease-in-out infinite}@keyframes fl{50%{transform:translate(6px,-2px)}}
.arr{animation:arr .7s cubic-bezier(.2,.8,.2,1) both}@keyframes arr{from{transform:translateY(9px);opacity:0}}
.lv{animation:lv .9s cubic-bezier(.4,0,1,1) .6s both}@keyframes lv{to{transform:translateY(8px);opacity:0}}
.tk{stroke-dasharray:8;animation:tk .6s cubic-bezier(.2,.8,.2,1) .2s both}@keyframes tk{from{stroke-dashoffset:8}}
`

export const SCENE_CSS = `<style>${AMBIENT}
.br{animation:br 2.8s ease-in-out infinite}.sl{animation:br 4.6s ease-in-out infinite}
@keyframes br{50%{transform:translateY(-1.5px)}}
.lift{transition:transform .2s cubic-bezier(.2,.8,.2,1)}.who:hover .lift{transform:translateY(-4px)}
.now{transform-box:fill-box;transform-origin:center;animation:now 2.2s ease-in-out infinite}
@keyframes now{50%{transform:scale(1.35);opacity:.5}}
.d1,.d2,.d3{animation:dot 1.6s ease-in-out infinite}.d2{animation-delay:.2s}.d3{animation-delay:.4s}
@keyframes dot{0%,60%,100%{transform:translateY(0);opacity:.6}30%{transform:translateY(-2.5px);opacity:1}}
.car{animation:car 1.1s steps(1) infinite}@keyframes car{50%{opacity:0}}
.ty1{animation:ty1 2.4s steps(1) infinite}.ty2{animation:ty2 2.4s steps(1) infinite}.ty3{animation:ty3 2.4s steps(1) infinite}
@keyframes ty1{0%,92%{opacity:1}93%,100%{opacity:0}}
@keyframes ty2{0%,24%{opacity:0}25%,92%{opacity:1}93%,100%{opacity:0}}
@keyframes ty3{0%,49%{opacity:0}50%,92%{opacity:1}93%,100%{opacity:0}}
.chk{stroke-dasharray:14;animation:chk .7s cubic-bezier(.2,.8,.2,1) both}@keyframes chk{from{stroke-dashoffset:14}}
.zz{animation:zz 3.4s ease-in infinite}.zz2{animation-delay:-1.7s}
@keyframes zz{0%{transform:translate(0,2px);opacity:0}25%{opacity:.9}100%{transform:translate(5px,-8px);opacity:0}}
.drop{animation:drop .7s linear infinite}.flake{animation:flake 4.5s linear infinite}
@keyframes drop{from{transform:translate(4px,-14px);opacity:0}20%,80%{opacity:.8}to{transform:translate(-4px,14px);opacity:0}}
@keyframes flake{from{transform:translate(-3px,-12px);opacity:0}20%,80%{opacity:.9}to{transform:translate(4px,12px);opacity:0}}
.bolt{animation:bolt 11s steps(1) infinite}@keyframes bolt{0%,100%{opacity:0}90%{opacity:.16}91%{opacity:0}93%{opacity:.1}94%{opacity:0}}
.wave{transform-box:fill-box;transform-origin:0 50%;animation:wave 2.4s ease-in-out infinite}
@keyframes wave{50%{transform:skewY(-9deg) scaleX(.88)}}
</style>`

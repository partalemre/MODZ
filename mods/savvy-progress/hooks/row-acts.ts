import type { WorkKind } from '../types'
import { THOUGHT } from './strip-thought'

// How each kind of work looks on an agent's row (row-crab.ts): the picture in the crab's thought bubble and the
// crab's own small move. All CSS, each loop starting and ending at rest, and capped by `.once` at two turns: the
// motion says what the agent is doing when it starts, then the crab rests (DESIGN.md §5).

const stroke = (cls: string, d: string, width = 1.3): string => `<path class="${cls}" d="${d}" fill="none" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`

// The bubble pictures the strip does not have, in its language.
const MORE: Record<Exclude<WorkKind, 'read' | 'edit' | 'run' | 'agent' | 'other'>, string> = {
  search: `<g class="swp"><circle class="i-read" cx="10.5" cy="6.8" r="3.2" fill="none" stroke-width="1.4"/>${stroke('i-read', 'M12.9 9.2l2.6 2.6', 1.6)}</g>`,
  test: [4.5, 9.5, 14.5].map((x, i) => stroke(`i-ok ty${i + 1}`, `M${x} 7.6l1.6 1.6 3-3.4`, 1.5)).join(''),
  save: '<path class="f-warn dropin" d="M9 2.8h6v9.6l-3-2.4-3 2.4z"/>',
  web: `<circle class="i-read" cx="12" cy="7.5" r="4.6" fill="none" stroke-width="1.2"/>${stroke('i-read', 'M7.4 7.5h9.2', 1)}<ellipse class="i-read spin" cx="12" cy="7.5" rx="2.2" ry="4.6" fill="none" stroke-width="1"/>`,
  message: `${stroke('i-plan trail', 'M3.2 6h2M2.6 9h2.6', 1)}<g class="fly"><rect class="i-plan" x="7" y="4" width="10" height="7" rx="1" fill="none" stroke-width="1.2"/>${stroke('i-plan', 'M7.5 4.6l4.5 3.6 4.5-3.6', 1.2)}</g>`,
  wait: `<circle class="i-m" cx="12" cy="7.5" r="4.6" fill="none" stroke-width="1.2"/>${stroke('i-m hand', 'M12 7.5V4.4')}`,
}

/** The thought bubble's picture for a kind of work. */
export const thoughtOf = (kind: WorkKind): string => (kind === 'read' || kind === 'edit' || kind === 'run' || kind === 'agent' || kind === 'other' ? THOUGHT[kind] : MORE[kind])

export const ROW_CSS = `<style>
.swp{animation:swp 1.8s steps(9,end) infinite}@keyframes swp{0%,100%{transform:translateX(-2.5px)}50%{transform:translateX(3px)}}
.dropin{animation:dropin 1.8s steps(6,end) infinite}@keyframes dropin{0%{transform:translateY(-5px);opacity:0}35%,100%{transform:translateY(0);opacity:1}}
.spin{transform-box:fill-box;transform-origin:center;animation:spin 2.2s steps(11,end) infinite}@keyframes spin{50%{transform:scaleX(.15)}}
.fly{animation:fly 1.8s steps(4,end) infinite}@keyframes fly{0%{transform:translateX(-3px);opacity:0}20%{opacity:1}70%{transform:translateX(2px);opacity:1}100%{transform:translateX(8px);opacity:0}}
.trail{animation:trail 1.8s steps(4,end) infinite}@keyframes trail{0%,55%{opacity:0}75%{opacity:.9}100%{opacity:0}}
.hand{transform-box:fill-box;transform-origin:50% 100%;animation:hand 4s steps(12) infinite}@keyframes hand{to{transform:rotate(360deg)}}
.mv-read,.mv-web{animation:hops 3.4s steps(4,end) infinite}.mv-search{animation:hops 1.7s steps(2,end) infinite}
.mv-edit,.mv-run,.mv-test,.mv-save{animation:hops 1.3s steps(2,end) infinite}.mv-agent,.mv-other{animation:hops 4.2s steps(5,end) infinite}
@keyframes hops{0%,100%{transform:translate(0,0)}12%{transform:translate(2.5px,-5px)}25%{transform:translate(5px,0)}37%{transform:translate(7.5px,-5px)}50%{transform:translate(10px,0)}62%{transform:translate(7.5px,-5px)}75%{transform:translate(5px,0)}87%{transform:translate(2.5px,-5px)}}
.mv-message{animation:nod 2s steps(3,end) infinite}@keyframes nod{0%,30%,100%{transform:translateY(0)}12%{transform:translateY(-5px)}}
.wig{transform-box:fill-box;transform-origin:50% 100%}.who:hover .wig{animation:wig .45s ease-in-out 2}
@keyframes wig{25%{transform:rotate(-7deg)}75%{transform:rotate(7deg)}}
.born{transform-box:fill-box;transform-origin:50% 100%;animation:born .5s cubic-bezier(.3,1.5,.5,1) both}
@keyframes born{from{transform:scale(0);opacity:0}}
.hop{animation:hop .5s ease-out both}@keyframes hop{40%{transform:translateY(-5px)}}
.once,.once *{animation-iteration-count:2!important}
</style>`

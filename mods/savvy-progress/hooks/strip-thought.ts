import type { Kind } from './history'

// The crabs' thought bubbles (the strip's scene and the conversation's rows): a small picture of the kind of work,
// each a short loop that starts and ends at rest, in a bubble up and to the left of the crab.

export const THOUGHT: Record<Kind, string> = {
  other: [7, 12, 17].map((cx, i) => `<circle class="s d${i + 1}" cx="${cx}" cy="7.5" r="1.6"/>`).join(''),
  read: `<rect class="i-read" x="7" y="2.5" width="10" height="10" rx="1.5" fill="none" stroke-width="1.2"/>${[5, 7.5, 10].map((y, i) => `<rect class="f-read ty${i + 1}" x="9.5" y="${y}" width="5" height="1"/>`).join('')}`,
  edit: [5.5, 10.25, 15].map((x, i) => `<rect class="f-edit ty${i + 1}" x="${x}" y="5.5" width="3.5" height="4" rx=".8"/>`).join(''),
  run: '<polyline class="i-run" points="6.5,4.5 10,7.5 6.5,10.5" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><rect class="f-run car" x="12.5" y="9" width="5.5" height="1.6"/>',
  agent: [6, 11, 16].map((x, i) => `<rect class="f-plan d${i + 1}" x="${x}" y="6" width="3" height="3"/>`).join(''),
}
export const HAPPY = '<path class="i-ok chk" d="M7.5 7.8l3 3 6-6.2" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
export const WORRIED = '<rect class="f-warn live" x="11" y="3" width="2" height="6" rx="1"/><rect class="f-warn live" x="11" y="10.4" width="2" height="2" rx="1"/>'
export const BUBBLE = { x: -19, y: -45, w: 24, h: 15 }

// A thought bubble up and to the left of the crab, where no costume holds a prop.
export const bubble = (inner: string): string =>
  `<g transform="translate(${BUBBLE.x},${BUBBLE.y})"><rect class="card ln" x=".5" y=".5" width="${BUBBLE.w - 1}" height="${BUBBLE.h - 1}" rx="7" stroke-width="1"/><circle class="card ln" cx="21" cy="17.5" r="1.8" stroke-width="1"/><circle class="card ln" cx="24.5" cy="21" r="1.1" stroke-width="1"/>${inner}</g>`


// A helper's bubble: straight over its head, its tail pointing down, so crabs side by side keep their own bubbles.
export const overhead = (inner: string, top: number): string =>
  `<g transform="translate(${-BUBBLE.w / 2},${top - BUBBLE.h - 6})"><rect class="card ln" x=".5" y=".5" width="${BUBBLE.w - 1}" height="${BUBBLE.h - 1}" rx="7" stroke-width="1"/><circle class="card ln" cx="${BUBBLE.w / 2}" cy="${BUBBLE.h + 2.2}" r="1.5" stroke-width="1"/>${inner}</g>`

// The small picture at the head of a step's line: the kind of work it is, in that kind's own colour (rule C,
// 2026-12-06: the grey stamps read as lifeless). A step under way plays its own work; a step that has just ended draws
// a tick once; a step that ended before is a still. The source is a pure function of (kind, state, phase), so a row
// redrawn without a change keeps a byte-identical picture and nothing replays (rule D).
import { lang } from './kit/lang'
import { kindWord } from './kit/plain'
import type { Kind } from './kit/plain'
import { pixelGrid } from './kit/pixels'
import { escapeXml } from './kit/svg-core'
import type { SvgPic } from './kit/svg-core'
import { STEP_GLYPHS, TICK } from './plain-glyphs'
import type { Work } from './plain-glyphs'
import { workCss, workOf } from './plain-work'
import type { StepState } from './plain-trail'

export const ICON = 16

// still: ended before this process saw it run, or a second live step in one row (one frame a row). live: under way,
// in a frame. finished: just ended after it was seen running; an image, never a frame.
export type IconPhase = 'still' | 'live' | 'finished'

export type StepPic = SvgPic & { isInteractive?: true }

type Hue = readonly [dark: string, light: string]

const TIDE: Hue = ['#7FB6E8', '#2464A0']
const KILN: Hue = ['#E58A5F', '#A94A26']
const IRIS: Hue = ['#B19CF3', '#6243C4']
const LAGOON: Hue = ['#5CC8C2', '#12757A']
const MOSS: Hue = ['#6FC593', '#1F6E43']
const ORCHID: Hue = ['#E07BC0', '#A8337F']
const AMBER: Hue = ['#E9B949', '#8A6000']
const FLARE: Hue = ['#F2727F', '#C0263A']
// Rule B: a quiet ink is white or black with alpha, so it takes the hue of whatever ground is behind it.
const QUIET: Hue = ['rgba(255,255,255,.52)', 'rgba(0,0,0,.52)']

// Every kind its colour; the table is whole, so a new kind cannot fall back to grey unnoticed.
export const KIND_HUE: Record<Kind, Hue> = {
  read: TIDE, edit: KILN, run: IRIS, search: LAGOON, web: LAGOON, service: LAGOON, test: MOSS, save: MOSS,
  agent: ORCHID, plan: ORCHID, wait: AMBER, ask: AMBER, delete: FLARE, github: IRIS, install: IRIS,
}

/** The colour a step's picture wears: its kind's, Flare when it failed, the quiet ink when it was stopped. */
export function hueOf(kind: Kind, state: StepState): Hue {
  if (state === 'failed') return FLARE
  if (state === 'stopped') return QUIET

  return KIND_HUE[kind]
}

// The softer of the two tones, as a share of the colour.
const TONE = 0.45
const CELLS = { cell: 2, pitch: 2 }
const REDUCED = '@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}'

function styleOf(hue: Hue, extra: string): string {
  const vars = (h: Hue, at: 0 | 1) => `--c:${h[at]};--ok:${MOSS[at]}`

  return [
    ':root{color-scheme:light dark}',
    `svg{${vars(hue, 0)}}@media (prefers-color-scheme: light){svg{${vars(hue, 1)}}}`,
    `.k{fill:var(--c)}.t{fill:var(--c);fill-opacity:${TONE}}.ok{fill:var(--ok)}`,
    extra,
    REDUCED,
  ].join('')
}

function svgOf(body: string, css: string, alt: string): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${ICON}" height="${ICON}" viewBox="0 0 ${ICON} ${ICON}"`,
    ` role="img" aria-label="${escapeXml(alt)}"><style>${css}</style>${body}</svg>`,
  ].join('')
}

const glyphBody = (kind: Kind, work?: Work): string => {
  const grid = STEP_GLYPHS[kind].grid
  const moving = work === undefined ? undefined : workOf(work, grid)

  const picture = pixelGrid(grid, { x: 0, y: 0, box: ICON, ...CELLS, className: 'k', toneClass: 't', cellAttrs: moving?.cellAttrs })
  // The tone cells again, as full-colour cells, for a work that lights them in turn.
  const lit = moving?.lit === undefined ? '' : pixelGrid(grid.map(line => line.replace(/X/g, '.').replace(/o/g, 'X')), { x: 0, y: 0, box: ICON, ...CELLS, className: 'k', cellAttrs: moving.lit })

  return picture + lit + (moving?.overlay ?? '')
}

// A finished step: its picture steps back while a tick draws itself over it, then the tick goes and the picture is
// whole again. At rest (and under reduced motion) the tick is hidden: the still and the last frame are one picture.
const TICK_CSS = [
  '.w-back{animation:w-back 1.1s cubic-bezier(.2,.8,.2,1) both}@keyframes w-back{15%,70%{opacity:.18}}',
  '.w-tick{opacity:0;animation:w-tick 1.1s linear both}@keyframes w-tick{0%,75%{opacity:1}100%{opacity:0}}',
].join('')

function finishedBody(kind: Kind): { body: string; css: string } {
  const tick = workOf('tick', TICK)
  const mark = pixelGrid(TICK, { x: 0, y: 0, box: ICON, ...CELLS, className: 'ok', cellAttrs: tick.cellAttrs })

  return { body: `<g class="w-back">${glyphBody(kind)}</g><g class="w-tick">${mark}</g>`, css: TICK_CSS + workCss('tick', TICK) }
}

// A new step comes in once: up 4 px and in, 200 ms (rule D).
const ENTER_CSS = '.w-in{animation:w-in .2s cubic-bezier(.2,.8,.2,1) both}@keyframes w-in{from{opacity:0;transform:translateY(4px)}}'

function liveBody(kind: Kind): { body: string; css: string } {
  const { work, grid } = STEP_GLYPHS[kind]

  return { body: `<g class="w-in">${glyphBody(kind, work)}</g>`, css: ENTER_CSS + workCss(work, grid) }
}

/** One kind's icon for the head of a step's line, in its state and phase. */
export function kindPic(kind: Kind, state: StepState, phase: IconPhase = 'still'): StepPic {
  const alt = kindWord(kind, lang())
  const moving = phase === 'live' && state === 'live' ? liveBody(kind) : phase === 'finished' && state === 'done' ? finishedBody(kind) : undefined
  const body = moving?.body ?? glyphBody(kind)
  const source = svgOf(body, styleOf(hueOf(kind, state), moving?.css ?? ''), alt)
  const pic = { source, width: ICON, height: ICON, alt }

  // Only live work gets a frame of its own: many frames at once slow the app down (2026-12-06), so an ended step is an
  // image even while its tick plays (where the app plays an image's motion; elsewhere it is the still).
  return phase === 'live' && state === 'live' ? { ...pic, isInteractive: true } : pic
}

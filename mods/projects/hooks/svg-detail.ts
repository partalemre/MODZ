import { bandOf, meterOf, SEGMENT_PAINT } from './svg-rows'
import { outlineEl, rectEl, sans, textEl, toPic } from './kit/svg-core'
import type { SvgPic } from './kit/svg-core'
import { fitText } from './kit/svg-metrics'
import { fitPath, SEGMENTS } from './format'
import type { Tally } from './format'
import { words } from './words'
import type { PlanRow, Project, RequestState } from '../types'

// The project page's drawings: its head, the request band, a request's state mark, a plan's meter, the quiet stats.
// Colour says a request's state, as in the list. The words that must wrap and be selectable stay plain Text.

const NAME_Y = 16
const PATH_Y = 35
const HEAD_H = 42
const LIVE_R = 3
const LIVE_GAP = 12
const SEP = ' · '

// The name, and under it where the project is; "being worked on now" leads that line in the accent while it is.
export function headerPic(project: Project, spec: { width: number; path: string }): SvgPic {
  const { width, path } = spec
  const say = words()
  const left = project.isLive ? LIVE_GAP : 0
  const liveW = project.isLive ? sans(12)(`${say.liveNow}${SEP}`) : 0
  const body = [
    project.isLive ? `<circle cx="${LIVE_R}" cy="${NAME_Y - 5}" r="${LIVE_R}" class="f-edit breathe"/>` : '',
    textEl({ x: left, y: NAME_Y, text: fitText(project.name, width - left, sans(16, 600)), size: 16, weight: 600, paint: 'hi' }),
    project.isLive ? textEl({ x: 0, y: PATH_Y, text: `${say.liveNow}${SEP}`, size: 12, paint: 'edit' }) : '',
    textEl({ x: liveW, y: PATH_Y, text: fitPath(path, width - liveW, sans(12)), size: 12, paint: 'lo' }),
  ].join('')

  return toPic({ body, width, height: HEAD_H, alt: `${project.name}${project.isLive ? `, ${say.liveNow}` : ''}, ${path}` })
}

const BAND_PIC_H = 12
const BAND_H = 8

// The four states as one band across the row: the answer sentence above it says the same in words.
export function bandPic(tally: Tally, width: number): SvgPic {
  const say = words()
  const alt = SEGMENTS.filter(segment => tally[segment] > 0).map(segment => `${say.group[segment]} ${tally[segment]}`).join(', ')

  return toPic({ body: bandOf(tally, { x: 0, y: (BAND_PIC_H - BAND_H) / 2, width, height: BAND_H }), width, height: BAND_PIC_H, alt })
}

const MARK_W = 10
const MARK_H = 20
const MARK = 8
const MARK_Y = 6
const STATE_SEGMENT: Partial<Record<RequestState, keyof typeof SEGMENT_PAINT>> = { live: 'done', seen: 'done', doing: 'doing', written: 'written', open: 'open' }

// A request's state as a small square beside its text: filled in its colour, hollow Amber while missing, dim if dropped.
export function markPic(state: RequestState): SvgPic {
  const segment = STATE_SEGMENT[state]
  const box = { x: 0, y: MARK_Y, width: MARK, height: MARK, radius: 2 }
  const body = segment === undefined
    ? outlineEl({ ...box, paint: 'lo' })
    : segment === 'open' ? rectEl({ ...box, paint: 'warn-tint' }) + outlineEl({ ...box, paint: 'warn' }) : rectEl({ ...box, paint: SEGMENT_PAINT[segment] })

  return toPic({ body, width: MARK_W, height: MARK_H, alt: segment === undefined ? '' : words().group[segment] })
}

const PLAN_H = 28
const PLAN_Y = 18
const PLAN_METER_W = 36
const PLAN_METER_H = 4

// A ticked plan's meter, beside its count. An unticked plan draws none: agents rarely tick boxes, so its empty ones say
// nothing about how far it is.
export function planMeterPic(plan: PlanRow): SvgPic {
  const body = meterOf(plan.done / Math.max(1, plan.total), { x: 0, y: PLAN_Y - 8, width: PLAN_METER_W, height: PLAN_METER_H, paint: plan.done === plan.total ? 'ok' : 'mid' })

  return toPic({ body, width: PLAN_METER_W, height: PLAN_H, alt: `${plan.done}/${plan.total}` })
}

const STAT_H = 40
const STAT_LABEL_Y = 12
const STAT_VALUE_Y = 33
const STAT_SIZE = 15

// A small quiet row of figures in even columns, nothing around them.
export function statsPic(stats: readonly { label: string; value: string }[], width: number): SvgPic {
  const cell = width / Math.max(1, stats.length)
  const body = stats.map((stat, index) => [
    textEl({ x: index * cell, y: STAT_LABEL_Y, text: fitText(stat.label, cell - 8, sans(12)), size: 12, paint: 'lo' }),
    textEl({ x: index * cell, y: STAT_VALUE_Y, text: stat.value, size: STAT_SIZE, weight: 600, paint: 'hi', isMono: true }),
  ].join('')).join('')

  return toPic({ body, width, height: STAT_H, alt: stats.map(stat => `${stat.label} ${stat.value}`).join(', ') })
}

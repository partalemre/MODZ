import { agoShortText, isAllDone, SEGMENTS, tallyOf } from './format'
import type { Segment, Tally } from './format'
import { mono, num, outlineEl, rectEl, textEl, toPic } from './kit/svg-core'
import type { SvgPic } from './kit/svg-core'
import { words } from './words'
import type { Project } from '../types'

// The list's drawings. Colour says a request's state, the same everywhere (the pages too): done Moss, under way Kiln,
// built but not released Iris, missing Amber and hollow. The guessed percent is drawn nowhere in the list.

// One control tall, level with the row's button.
const ROW_H = 28
const TEXT_Y = 18
const DOT_R = 3
const RING_W = 1.25
const MID_Y = 14
const BAND_W = 64
const BAND_H = 4
const COUNT_GAP = 8
// "9999/9999" in the row's mono figures: every row's count ends on the same line, so rows read straight down.
const COUNT_W = mono(12)('9999/9999')
const SEGMENT_GAP = 1.5
const SEGMENT_MIN = 2

export const SEGMENT_PAINT: Record<Segment, string> = { done: 'ok', doing: 'edit', written: 'run', open: 'warn' }

export const stoppedAt = (project: Project): string => {
  const left = project.leftOff

  return left?.recap || project.estimate?.next || left?.title || left?.prompt || project.git?.subject || ''
}

// A small meter: a track and its fill, the fill never less than a dot while anything is done.
export function meterOf(ratio: number, spec: { x: number; y: number; width: number; height: number; paint: string }): string {
  const { x, y, width, height, paint } = spec
  const radius = height / 2
  const track = rectEl({ x, y, width, height, radius, paint: 'track' })

  return ratio <= 0 ? track : track + rectEl({ x, y, width: Math.max(height, width * ratio), height, radius, paint })
}

// Each part's width by its count; a part never thinner than a mark, the widest giving back what the small ones took.
function widthsOf(parts: readonly { count: number }[], room: number, total: number): number[] {
  const widths = parts.map(part => Math.max(SEGMENT_MIN, (room * part.count) / total))
  const over = widths.reduce((sum, width) => sum + width, 0) - room
  const widest = widths.indexOf(Math.max(...widths))
  if (over > 0 && widest >= 0) widths[widest] = Math.max(SEGMENT_MIN, (widths[widest] ?? 0) - over)

  return widths
}

// The four states as one band: done, under way, written, missing. Missing is hollow, as on the pages.
export function bandOf(tally: Tally, spec: { x: number; y: number; width: number; height: number }): string {
  const parts = SEGMENTS.map(segment => ({ segment, count: tally[segment] })).filter(part => part.count > 0)
  if (parts.length === 0) return rectEl({ ...spec, radius: spec.height / 2, paint: 'track' })
  const widths = widthsOf(parts, spec.width - SEGMENT_GAP * (parts.length - 1), tally.counted)
  const radius = Math.min(2, spec.height / 2)
  let x = spec.x

  return parts.map((part, index) => {
    const box = { x, y: spec.y, width: widths[index] ?? 0, height: spec.height, radius }
    x += box.width + SEGMENT_GAP
    if (part.segment !== 'open') return rectEl({ ...box, paint: SEGMENT_PAINT[part.segment] })

    return rectEl({ ...box, paint: 'warn-tint' }) + outlineEl({ ...box, paint: 'warn' })
  }).join('')
}

// A row's mark: the accent breathing while worked on, Moss once every request is done, a hollow ring with no list.
function dotOf(project: Project): string {
  const at = `cx="${DOT_R}" cy="${MID_Y}"`
  const tally = tallyOf(project.requests)
  if (project.isLive) return `<circle ${at} r="${DOT_R}" class="f-edit breathe"/>`
  if (tally === null) return `<circle ${at} r="${num(DOT_R - RING_W / 2)}" fill="none" class="s-lo" stroke-width="${RING_W}"/>`

  return `<circle ${at} r="${DOT_R}" class="${isAllDone(tally) ? 'f-ok' : 'f-lo'}"/>`
}

export function dotPic(project: Project): SvgPic {
  return toPic({ body: dotOf(project), width: DOT_R * 2, height: ROW_H, alt: project.isLive ? words().liveNow : '' })
}

// A row's facts at its right: "197/219" and the band when the project has a request list, else when it was last worked
// on. Always the same width, so the counts and bands of every row stand in one column. The name is the row's button.
export function progressPic(project: Project, nowMs: number): SvgPic {
  const say = words()
  const tally = tallyOf(project.requests)
  const width = COUNT_W + COUNT_GAP + BAND_W
  if (tally === null) {
    const age = agoShortText(Date.parse(project.lastAt) || 0, nowMs)

    return toPic({ body: textEl({ x: width, y: TEXT_Y, text: age, size: 12, paint: 'lo', anchor: 'end' }), width, height: ROW_H, alt: age })
  }
  const count = `${tally.done}/${tally.counted}`
  const body = [
    textEl({ x: COUNT_W, y: TEXT_Y, text: count, size: 12, weight: 500, paint: isAllDone(tally) ? 'ok' : 'hi', anchor: 'end', isMono: true }),
    bandOf(tally, { x: COUNT_W + COUNT_GAP, y: MID_Y - BAND_H / 2, width: BAND_W, height: BAND_H }),
  ].join('')

  return toPic({ body, width, height: ROW_H, alt: say.rowAlt(tally.done, tally.counted) })
}

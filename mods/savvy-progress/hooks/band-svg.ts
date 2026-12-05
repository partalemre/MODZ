import type { CrabMood } from '../types'
import { crab } from './crabs'
import { HOME_LOOK } from './mood-svg'
import { meterSvg } from './meter'
import type { JobView } from './job'
import { paneSvg } from './theme'

// The desktop band's two small pictures (band.tsx says the words as Text): the job's meter, one segment per task,
// and the home crab while it sits in the row.
export const BAND_H = 26
// The meter's own drawing: a thin track centred in a box shorter than the crab's, so the two never read as one.
export const METER = { w: 96, h: 6, boxH: 10 } as const
const CRAB = { w: 24, y: 2, scale: 0.8 } as const

export type BandDrawing = { source: string; width: number; height: number }

export const bandMeterSvg = (view: JobView): BandDrawing => ({
  source: paneSvg(METER.w, METER.boxH, meterSvg(view, { x: 0, y: (METER.boxH - METER.h) / 2, w: METER.w, h: METER.h })),
  width: METER.w,
  height: METER.boxH,
})

// The row's crab only with `crabInBand` on and the session idle: the home crab's face. The working crabs walk
// the session strip beneath (strip-scene.ts), so the row draws none of its own.
export const bandCrabSvg = (mood: CrabMood): BandDrawing => ({
  source: paneSvg(CRAB.w, BAND_H, crab(0, CRAB.y, { costume: 'other', look: HOME_LOOK, mood, scale: CRAB.scale })),
  width: CRAB.w,
  height: BAND_H,
})

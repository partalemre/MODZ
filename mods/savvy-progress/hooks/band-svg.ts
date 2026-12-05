import type { CrabMood } from '../types'
import { crab } from './crabs'
import { HOME_LOOK } from './mood-svg'
import { paneSvg } from './theme'

// The desktop band's one small picture (band.tsx says the words as Text): the home crab while it sits in the row.
export const BAND_H = 26
const CRAB = { w: 24, y: 2, scale: 0.8 } as const

export type BandDrawing = { source: string; width: number; height: number }

// The row's crab only with `crabInBand` on and the session idle: the home crab's face. The working crabs walk
// the session strip beneath (strip-scene.ts), so the row draws none of its own.
export const bandCrabSvg = (mood: CrabMood): BandDrawing => ({
  source: paneSvg(CRAB.w, BAND_H, crab(0, CRAB.y, { costume: 'other', look: HOME_LOOK, mood, scale: CRAB.scale })),
  width: CRAB.w,
  height: BAND_H,
})

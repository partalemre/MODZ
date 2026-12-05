import { pixelWord } from './kit/pixels'
import { CHIP_H } from './strip-chips'
import { paneSvg } from './theme'

// The strip's end mark: MODZ's own pixel wordmark (kit/pixels.ts), drawn beside the plain button that opens the modz
// panel (strip-row.tsx). An Svg cannot be pressed on the desktop, so the words of the button carry the press; the mark
// only says whose panel it opens. Whole-pixel cells keep it sharp, and it wears the quiet ink: colour is for state.

// The way to the modz panel's id among the row's facts (strip.tsx).
export const PANEL = 'modz'

// Two-pixel cells set edge to edge: at one pixel the letters read as a faint dot screen. The tall `d` is about as tall
// as the words beside it.
const CELL = { cell: 2, pitch: 2, gap: 2 }
const ROWS = 7
const TOP = (CHIP_H - ROWS * CELL.pitch) / 2

const word = pixelWord('modz', { x: 0, y: TOP, ...CELL, className: 'm' })

/** The mark's width, so the row can tell whether the way to the panel fits. */
export const BRAND_W = word.width

export const brandSvg: string = paneSvg(BRAND_W, CHIP_H, word.svg)

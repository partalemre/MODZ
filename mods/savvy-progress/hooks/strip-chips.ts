import { textWidth } from './format'

// The strip's facts (cost, tokens, the allowances, the working time), each said in words: its name is a plain native
// button whose label never changes, so a press survives a sleeping engine (kit/press.tsx), and its live value is a
// Text beside it. The app lays the words out itself; they are measured here only to tell which facts fit the row.

// The teammate drawing's height: one control tall, as the buttons beside it (strip-team.ts).
export const CHIP_H = 28
// The desktop's body type, and a little room, as the measure runs short of what the app draws.
const TYPE_PX = 14
const SLACK = 1.08
// A plain button's padding in the band, both sides together (kit/press.tsx).
const BUTTON_PAD = 28
// The space between two facts, in the row's own cells (strip.tsx), and in px.
export const FACT_GAP_CELLS = 2
export const PX_PER_CELL = 8.8
export const FACT_GAP = FACT_GAP_CELLS * PX_PER_CELL

export type Tone = 'ok' | 'warn' | 'danger'

// The way to the modz panel: its id among the row's facts, and its label, the same word in every language and on every
// draw (strip.tsx, strip-row.tsx).
export const PANEL = 'modz'

/** `note` follows the value after a dot and gives way when the row is tight; `widest` is the longest reading. */
export type Chip = { id: string; label: string; value: string; widest?: string; note?: string; tone?: Tone }

const wordsW = (s: string): number => Math.ceil(textWidth(s, TYPE_PX) * SLACK)

/** The width of a plain button that says `label`. */
export const buttonW = (label: string): number => wordsW(label) + BUTTON_PAD

/** What the value's Text says: the value, then its note. */
export const valueText = (chip: Chip): string => [chip.value, chip.note ?? ''].filter(Boolean).join(' · ')

/** The value's room: its widest reading, so a live number never moves the facts after it. */
export const valueW = (chip: Chip): number => Math.max(wordsW(valueText(chip)), wordsW(valueText({ ...chip, value: chip.widest ?? chip.value })))

/** The fact's width in the row: its name's button and its value. */
export const chipWidth = (chip: Chip): number => buttonW(chip.label) + valueW(chip)

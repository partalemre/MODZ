import { ARC_STEPS, lightAt, lookOf, washStops } from './backdrop-sky'
import type { Frame } from './backdrop-sky'
import type { Sky } from './sun'

// Where the world (backdrop-scene.ts, worldSvg) lays its wash and its light: in the window's own pixels, not the
// picture's. The land stands a fixed height over the window's foot, the message box over it, so the horizon's glow is
// a band measured up from the foot, and the sun and the moon cross the chat column well over the hills, never behind
// the message box. The modz panel covers the window's right side while it is open: the light keeps left of it.

/** How wide the chat pane is, in cells (savvy-progress hears it beside the prompt as `floatColumns`). */
export type Room = { cols?: number | undefined }

// A layer measured up from the window's bottom edge: its own origin is that edge's left end, y grows downward.
export const fromFoot = (inner: string): string => `<svg x="0" y="100%" width="100%" height="1" overflow="visible">${inner}</svg>`

// The top's colour fades out this far down the window: the middle, where the words are, keeps the page.
const TOP_FADE = 0.32
// The horizon's band, px up from the foot: nothing at `top`, its full colour from `peak` down, just over the far
// hills' highest crest (341 px), so the ranges stand dark against it.
const BAND = { top: 560, peak: 350 }
// The light's way, px from the foot to its middle: its lowest is clear of the far crest (341 px) by its own size, its
// highest at noon low enough that a 650 pt window still shows the whole sun under its title bar. The Backdrop ask
// carries no promised height (engine 2.1.335 types: `viewport` is "absent where no surface has measured").
const UP = { low: 346, high: 520 }
// The chat column in the window's px, measured in the desktop at 1512 × 949 pt: the side list ends near 243 pt and a
// cell of the chat is 8.4 pt wide, so with the modz panel open (97 cells) the chat ends at 1058 pt, where the panel
// starts. Not told the width yet, it takes the open panel's. Where the chat starts is not known (the side list may be
// hidden, dragged, or the window split), so the light's way ends where a chat starting at the window's left edge
// would end: it can only fall short of the column's end, never pass under the panel.
const COLUMN = { left: 243, cell: 8.4, margin: 70, cols: 97 }
// The shortest way the light takes, in px, however narrow the chat.
const MIN_WAY = 160
// The width is kept in steps this coarse, so dragging the window's edge redraws the backdrop now and then, not per cell.
export const COLS_STEP = 4
const MIN_COLS = 40

/** `cols` cells kept to the step below it, the smallest kept at MIN_COLS: what the backdrop keeps of the chat's width. */
export const colsKept = (cols: number): number => Math.max(MIN_COLS, Math.floor(cols / COLS_STEP) * COLS_STEP)

const columnOf = (room: Room | undefined): { from: number; to: number } => {
  const cols = colsKept(room?.cols !== undefined && room.cols > 0 ? room.cols : COLUMN.cols)

  const to = cols * COLUMN.cell - COLUMN.margin

  return { from: Math.max(COLUMN.margin, Math.min(COLUMN.left + COLUMN.margin, to - MIN_WAY)), to }
}

/** Where the light stands: its middle in px from the window's left edge and up from its foot. */
export function worldLightPlace(sky: Sky, room: Room | undefined): { x: number; up: number } {
  const at = Math.round(sky.at * ARC_STEPS) / ARC_STEPS
  const [r] = lookOf(sky)
  const { from, to } = columnOf(room)

  return { x: Math.round(from + at * (to - from)), up: Math.round(UP.low + r + (UP.high - UP.low) * Math.sin(Math.PI * at)) }
}

/** The world's frame for a chat pane `room`: `name` says how wide a column the light crosses, part of the drawing's key. */
export function worldFrame(room: Room | undefined): Frame & { name: string } {
  const { to } = columnOf(room)

  return {
    name: `to${to}`,
    wash: (id, name) =>
      `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${washStops(name, [[0, '0'], [TOP_FADE, '0z']])}</linearGradient><rect width="100%" height="100%" fill="url(#${id})"/><rect class="${name}h" width="100%" height="100%"/>` +
      fromFoot(`<linearGradient id="${id}-hz" gradientUnits="userSpaceOnUse" x1="0" y1="${-BAND.top}" x2="0" y2="${-BAND.peak}">${washStops(name, [[0, '1z'], [0.5, '1q'], [1, '1']])}</linearGradient><rect y="${-BAND.top}" width="100%" height="${BAND.top}" fill="url(#${id}-hz)"/>`),
    light: (sky, id) => {
      const { x, up } = worldLightPlace(sky, room)

      return fromFoot(`<svg x="${x}" y="${-up}" width="1" height="1" overflow="visible">${lightAt(sky, id, { x: 0, y: 0 })}</svg>`)
    },
    shift: (from, to) => {
      const [a, b] = [worldLightPlace(from, room), worldLightPlace(to, room)]

      return { x: b.x - a.x, y: a.up - b.up }
    },
  }
}

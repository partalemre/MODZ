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
// The light's way, px from the foot to its middle: its lowest is clear of the far crest by its own size, its highest
// at noon over the chat's upper part (seen at 949 pt tall; a window under about 650 pt crops the noon sun).
const UP = { low: 352, high: 640 }
// The chat column as a share of the window's width, measured in the desktop at 1512 × 949 pt: the side list ends near
// 243 pt; with the modz panel open the chat ends at 1058 pt (97 cells), without it at the window's edge (144 cells).
// The light keeps a margin inside both. Fewer cells than WIDE_COLS: the panel is open (or the window is narrow).
const COLUMN = { from: 0.22, narrow: 0.64, wide: 0.9 }
const WIDE_COLS = 130
// Px a share of the width is taken to be while the light slides from one step to the next (the window measured).
const NOMINAL_W = 1512

type Way = { name: 'wide' | 'narrow'; to: number }
const wayOf = (room: Room | undefined): Way => ((room?.cols ?? 0) >= WIDE_COLS ? { name: 'wide', to: COLUMN.wide } : { name: 'narrow', to: COLUMN.narrow })

/** Where the light stands: its middle as a share of the window's width and px up from the foot. */
export function worldLightPlace(sky: Sky, room: Room | undefined): { share: number; up: number } {
  const at = Math.round(sky.at * ARC_STEPS) / ARC_STEPS
  const [r] = lookOf(sky)

  return { share: COLUMN.from + at * (wayOf(room).to - COLUMN.from), up: Math.round(UP.low + r + (UP.high - UP.low) * Math.sin(Math.PI * at)) }
}

const pct = (share: number): string => `${(share * 100).toFixed(1)}%`

/** The world's frame for a chat pane `room`: `name` says which way the light takes, part of the drawing's key. */
export function worldFrame(room: Room | undefined): Frame & { name: string } {
  return {
    name: wayOf(room).name,
    wash: (id, name) =>
      `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${washStops(name, [[0, '0'], [TOP_FADE, '0z']])}</linearGradient><rect width="100%" height="100%" fill="url(#${id})"/><rect class="${name}h" width="100%" height="100%"/>` +
      fromFoot(`<linearGradient id="${id}-hz" gradientUnits="userSpaceOnUse" x1="0" y1="${-BAND.top}" x2="0" y2="${-BAND.peak}">${washStops(name, [[0, '1z'], [0.5, '1q'], [1, '1']])}</linearGradient><rect y="${-BAND.top}" width="100%" height="${BAND.top}" fill="url(#${id}-hz)"/>`),
    light: (sky, id) => {
      const { share, up } = worldLightPlace(sky, room)

      return fromFoot(`<svg x="${pct(share)}" y="${-up}" width="1" height="1" overflow="visible">${lightAt(sky, id, { x: 0, y: 0 })}</svg>`)
    },
    shift: (from, to) => {
      const [a, b] = [worldLightPlace(from, room), worldLightPlace(to, room)]

      return { x: Math.round((b.share - a.share) * NOMINAL_W), y: a.up - b.up }
    },
  }
}

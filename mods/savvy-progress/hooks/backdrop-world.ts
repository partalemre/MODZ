import { washStops, WINDOW_LIGHT } from './backdrop-sky'
import type { Frame } from './backdrop-sky'

// Where the world (backdrop-scene.ts, worldSvg) lays its wash: in the window's own pixels, not the picture's. The
// land stands a fixed height over the window's foot, the message box over it, so the horizon's glow is a band
// measured up from the foot. The sun and the moon go where the sky's do (backdrop-sky.ts, WINDOW_LIGHT).

// A layer measured up from the window's bottom edge: its own origin is that edge's left end, y grows downward.
export const fromFoot = (inner: string): string => `<svg x="0" y="100%" width="100%" height="1" overflow="visible">${inner}</svg>`

// The top's colour fades out this far down the window: the middle, where the words are, keeps the page.
const TOP_FADE = 0.32
// The horizon's band, px up from the foot: nothing at `top`, its full colour from `peak` down, just over the far
// hills' highest crest (341 px), so the ranges stand dark against it.
const BAND = { top: 560, peak: 350 }

/** The world's frame: the wash in the window's pixels, the light where the sky's is (`WINDOW_LIGHT`). */
export const WORLD_FRAME: Frame = {
  wash: (id, name) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${washStops(name, [[0, '0'], [TOP_FADE, '0z']])}</linearGradient><rect width="100%" height="100%" fill="url(#${id})"/><rect class="${name}h" width="100%" height="100%"/>` +
    fromFoot(`<linearGradient id="${id}-hz" gradientUnits="userSpaceOnUse" x1="0" y1="${-BAND.top}" x2="0" y2="${-BAND.peak}">${washStops(name, [[0, '1z'], [0.5, '1q'], [1, '1']])}</linearGradient><rect y="${-BAND.top}" width="100%" height="${BAND.top}" fill="url(#${id}-hz)"/>`),
  ...WINDOW_LIGHT,
}

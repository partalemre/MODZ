import { paneMotion } from './kit/moving'

// The pane's drawings on the desktop (kit/moving.ts), its lists' too: reset as the pane opens, so they cascade in.
export const motion = paneMotion()

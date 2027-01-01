import { covering } from '../../../mods/savvy-progress/hooks/foot-sprite'
import type { Paint, Spot } from './kit'

/** A painted picture as few boxes (foot-sprite.ts), `dot` points a pixel. */
export const boxes = (p: Paint, left: number, lift: number, dot = p.k): Spot[] =>
  covering(p.cells).map(([x, y, w, h, c]) => ({ x: left + x * dot, lift: lift + (p.h - y - h) * dot, w: w * dot, h: h * dot, c }))

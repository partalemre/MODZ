import { n0, n1 } from './shore-draw'
import type { InkName } from './shore-ink'

// What the places of the backdrop are built of (backdrop-istanbul.ts, backdrop-park.ts): a few plain shapes as path
// data, gathered by layer and ink, so a whole town is a dozen paths and not a thousand. Px: x from the left, `up` from
// the picture's own ground.

/** An upright box: `x` its left, `up` its foot. */
export const box = (x: number, up: number, wide: number, tall: number): string => `M${n1(x)} ${n1(-up)}v${n1(-tall)}h${n1(wide)}v${n1(tall)}z`
/** A dome `tall` high on a foot of `2r`, its middle at `x`. */
export const dome = (x: number, up: number, r: number, tall: number): string => `M${n1(x - r)} ${n1(-up)}a${n1(r)} ${n1(tall)} 0 0 1 ${n1(2 * r)} 0z`
/** A cone or a gable: its foot `wide` about `x`. */
export const spire = (x: number, up: number, wide: number, tall: number): string => `M${n1(x - wide / 2)} ${n1(-up)}l${n1(wide / 2)} ${n1(-tall)}l${n1(wide / 2)} ${n1(tall)}z`
/** A round of radius `r` about (x, up). */
export const disc = (x: number, up: number, r: number): string => `M${n1(x - r)} ${n1(-up)}a${n1(r)} ${n1(r)} 0 1 1 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 1 ${n1(-2 * r)} 0z`
/** A flat round, `rx` by `ry`. */
export const oval = (x: number, up: number, rx: number, ry: number): string => `M${n1(x - rx)} ${n1(-up)}a${n1(rx)} ${n1(ry)} 0 1 1 ${n1(2 * rx)} 0a${n1(rx)} ${n1(ry)} 0 1 1 ${n1(-2 * rx)} 0z`
/** A straight stroke. */
export const line = (x: number, up: number, toX: number, toUp: number): string => `M${n1(x)} ${n1(-up)}L${n1(toX)} ${n1(-toUp)}`

/** A path as short as it can be written: the engine takes a drawing of so many characters and no more. */
const short = (d: string): string => d.replace(/ -/g, '-').replace(/(^|[^\d.])0\./g, '$1.')

/** `dash`: the stroke in pieces, as [piece, gap, ...]; such a stroke ends square, so a row of windows is one line. */
type Stroke = { wide: number; alpha?: number; dash?: string }
/** A round of a crown or a hedge: its middle and its radius. */
export type Round = { x: number; up: number; r: number }
// Rounds of nearly one size are drawn in one: a stroke of no length with round ends, a quarter as long to write as a disc.
const sizeOf = (r: number): number => (r < 4 ? Math.max(2, Math.round(r) * 2) : r < 10 ? Math.round(r / 1.5) * 3 : Math.round(r / 3) * 6)
/** Shapes gathered by layer (drawn in their order) and ink. */
export type Sheet = { add(layer: number, ink: InkName, ...shapes: string[]): void; draw(layer: number, ink: InkName, stroke: Stroke, ...strokes: string[]): void; rounds(layer: number, ink: InkName, ...list: Round[]): void; svg(): string }
export function sheet(): Sheet {
  const held = new Map<string, { layer: number; open: string; d: string[] }>()
  const hold = (layer: number, key: string, open: string, d: readonly string[]): void => {
    const kept = held.get(key) ?? { layer, open, d: [] }
    kept.d.push(...d)
    held.set(key, kept)
  }

  const draw: Sheet['draw'] = (layer, ink, { wide, alpha, dash }, ...strokes) =>
    hold(layer, `${layer} ${ink} ${n1(wide)} ${alpha} ${dash}`, `<path class="s-${ink}" fill="none" stroke-width="${n1(wide)}"${dash === undefined ? ' stroke-linecap="round"' : ` stroke-dasharray="${dash}"`}${alpha === undefined ? '' : ` opacity="${alpha}"`}`, strokes)

  return {
    add: (layer, ink, ...shapes) => hold(layer, `${layer} ${ink}`, `<path class="f-${ink}"`, shapes),
    draw,
    rounds: (layer, ink, ...list) => {
      for (const { x, up, r } of list) draw(layer, ink, { wide: sizeOf(r) }, `M${n0(x)} ${n0(-up)}h0`)
    },
    svg: () => [...held.values()].sort((a, b) => a.layer - b.layer).map(({ open, d }) => (d.length === 0 ? '' : `${open} d="${short(d.join(''))}"/>`)).join(''),
  }
}

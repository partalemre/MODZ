// Pixel art for the foot scene's growth (hooks/foot-grove.tsx, foot-far.tsx, foot-life.tsx): a sprite is rows of
// letters, one per pixel, each a colour by a map; it is drawn as few boxes as paint the same picture, since a Client's
// tree has a size it may not pass. Loaded as each module's own import (hooks/foot-ink.tsx says why that holds).

/** A box of a sprite, in its pixels from its top-left: where, how big, its colour. */
export type SpriteBox = [x: number, y: number, w: number, h: number, c: string]

/** The fewest boxes found for a sprite: each run of one colour along a row, carried down while the rows under it hold
 *  the same run. A `.` (or a letter the map has no colour for) is no pixel. */
export function spriteBoxes(rows: readonly string[], map: Readonly<Record<string, string>>): SpriteBox[] {
  const boxes: SpriteBox[] = []
  rows.forEach((row, y) => {
    // Runs of one colour, not one letter: two letters a map paints alike are one box.
    const inks = [...row].map(ch => map[ch])
    for (let x = 0; x < inks.length; ) {
      const c = inks[x]
      let w = 1
      while (inks[x + w] === c && c !== undefined) w++
      const above = boxes.find(([bx, by, bw, bh, bc]) => bx === x && bw === w && by + bh === y && bc === c)
      if (c !== undefined && above === undefined) boxes.push([x, y, w, 1, c])
      else if (above !== undefined) above[3] += 1
      x += w
    }
  })

  return boxes
}

/** The same number each time for a place and a salt, between 0 and 1: the growth stands where it did at every draw. */
export const seeded = (i: number, salt: number): number => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453

  return v - Math.floor(v)
}

/** Whether a stretch [x - half, x + half] of the scene meets any of `spans` (each [from, to], in points). */
export const meets = (x: number, half: number, spans: readonly (readonly [number, number])[]): boolean =>
  spans.some(([from, to]) => x + half > from && x - half < to)

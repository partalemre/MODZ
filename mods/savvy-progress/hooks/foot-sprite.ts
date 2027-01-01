// Pixel art for the foot scene's growth (hooks/foot-grove.tsx, foot-far.tsx, foot-life.tsx): a sprite is rows of
// letters, one per pixel, each a colour by a map; it is drawn as few boxes as paint the same picture, since a Client's
// tree has a size it may not pass. Loaded as each module's own import (hooks/foot-ink.tsx says why that holds).

/** A box of a sprite, in its pixels from its top-left: where, how big, its colour. */
export type SpriteBox = [x: number, y: number, w: number, h: number, c: string]

type Grid = readonly (readonly (string | undefined)[])[]
const SOLID = /^#[0-9a-f]{6}$/i

// The box over (x, y) as big as it grows on what `may` holds, a flag for each pixel: one way first, then the other,
// then the first again.
function grown(may: Uint8Array, wide: number, tall: number, from: { x: number; y: number; isWideFirst: boolean }): [x: number, y: number, w: number, h: number] {
  let [left, top, right, foot] = [from.x, from.y, from.x, from.y]
  const isRow = (y: number): boolean => {
    if (y < 0 || y >= tall) return false
    for (let x = left; x <= right; x++) if (may[y * wide + x] !== 1) return false

    return true
  }
  const isColumn = (x: number): boolean => {
    if (x < 0 || x >= wide) return false
    for (let y = top; y <= foot; y++) if (may[y * wide + x] !== 1) return false

    return true
  }
  const across = (): void => {
    while (isColumn(right + 1)) right += 1
    while (isColumn(left - 1)) left -= 1
  }
  if (from.isWideFirst) across()
  while (isRow(foot + 1)) foot += 1
  while (isRow(top - 1)) top -= 1
  across()

  return [left, top, right - left + 1, foot - top + 1]
}

// The boxes of one colour without those the others of it already paint: `todo`, the colour's own pixels.
function needed(boxes: readonly SpriteBox[], todo: readonly number[], wide: number): SpriteBox[] {
  const own = boxes.map(([x, y, w, h]) => todo.filter(at => at % wide >= x && at % wide < x + w && at >= y * wide && at < (y + h) * wide))
  const times = new Map<number, number>()
  for (const at of own.flat()) times.set(at, (times.get(at) ?? 0) + 1)

  return boxes.filter((_, i) => {
    const mine = own[i] ?? []
    if (mine.some(at => times.get(at) === 1)) return true
    for (const at of mine) times.set(at, (times.get(at) ?? 0) - 1)

    return false
  })
}

/** Few boxes that paint a grid of pixels when drawn in their order: the colour with the most pixels first, its boxes
 *  running on under the pixels of the colours still to come. A see-through colour never lies over or under another. */
export function covering(grid: Grid): SpriteBox[] {
  const [tall, wide] = [grid.length, Math.max(0, ...grid.map(row => row.length))]
  const sizes = new Map<string, number>()
  for (const row of grid) for (const c of row) if (c !== undefined) sizes.set(c, (sizes.get(c) ?? 0) + 1)
  const order = [...sizes].sort(([a, m], [b, n]) => n - m || (a < b ? -1 : 1)).map(([c]) => c)
  const boxes: SpriteBox[] = []
  // The pixels a box may lie on: this colour's own, and those of the solid colours still to come.
  const rest = new Set(order)
  for (const c of order) {
    rest.delete(c)
    const isSolid = SOLID.test(c)
    const may = new Uint8Array(wide * tall)
    const todo: number[] = []
    grid.forEach((row, y) =>
      row.forEach((under, x) => {
        if (under === c) todo.push(y * wide + x)
        if (under === c || (isSolid && under !== undefined && rest.has(under) && SOLID.test(under))) may[y * wide + x] = 1
      }),
    )
    const done = new Uint8Array(wide * tall)
    const own: SpriteBox[] = []
    for (const at of todo) {
      if (done[at] === 1) continue
      const from = { x: at % wide, y: Math.floor(at / wide) }
      const [one, two] = [grown(may, wide, tall, { ...from, isWideFirst: true }), grown(may, wide, tall, { ...from, isWideFirst: false })]
      const [x, y, w, h] = one[2] * one[3] >= two[2] * two[3] ? one : two
      for (let row = y; row < y + h; row++) {
        done.fill(1, row * wide + x, row * wide + x + w)
        if (!isSolid) may.fill(0, row * wide + x, row * wide + x + w)
      }
      own.push([x, y, w, h, c])
    }
    boxes.push(...needed(own, todo, wide))
  }

  return boxes
}

// The sprites already worked out: the same few are drawn again at every frame.
const KEPT_MOST = 400
const kept = new Map<string, SpriteBox[]>()

/** A sprite as few boxes, to be drawn in their order. A `.` (or a letter the map has no colour for) is no pixel. */
export function spriteBoxes(rows: readonly string[], map: Readonly<Record<string, string>>): SpriteBox[] {
  const key = `${rows.join('/')} ${JSON.stringify(map)}`
  const known = kept.get(key)
  if (known !== undefined) return known
  const boxes = covering(rows.map(row => [...row].map(ch => map[ch])))
  if (kept.size >= KEPT_MOST) kept.clear()
  kept.set(key, boxes)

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

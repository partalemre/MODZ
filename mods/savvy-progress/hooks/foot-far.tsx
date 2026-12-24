import type { ClientModule, ClientSurface } from 'claude-code'

import { isSnowy, lit, treeInks } from './foot-air'
import type { Air } from './foot-air'
import { cellWidth, dotOf } from './foot-grain'
import { ink } from './foot-ink'
import { FOOT_ROWS } from './foot-lay'
import type { LaidFacts } from './foot-lay'
import { CABIN, MILL, landmarks } from './foot-place'
import { grovesOf, thing } from './foot-grove'
import { seeded, spriteBoxes } from './foot-sprite'

// The far ground behind the foot scene (hooks/foot-hook.tsx): two ranges of hills, the nearer the darker, a few pines
// on the nearer one, and up the ground a windmill, a cabin and the farther row of trees. A client module only for the
// room (a drawn tree has a size it may not pass) and for the screen, whose pixels it can ask. Still: no clock, no
// pointer. What moves about these things (the mill's sails, the cabin's smoke) is hooks/foot-life.tsx's.

export type GroundProps = { cols: number; laid: LaidFacts; air: Air }

type Ui = Record<string, any>

const ROWS = FOOT_ROWS.rest
const SAMPLE = 8
// Each range: its height over the box's edge in points, as a base and waves of [height, length, start].
export const RANGES = [
  { key: 'f', base: 31, waves: [[7, 140, 2.4], [3, 60, 0.9]], c: 'rgba(255,255,255,0.045)' },
  { key: 'n', base: 24, waves: [[5, 90, 0.2], [2.5, 38, 2]], c: 'rgba(0,0,0,0.26)' },
] as const
type Range = (typeof RANGES)[number]

/** How high a range stands over the box's edge at `x`, in points. */
export const waveOf = (range: Range, x: number): number => range.waves.reduce<number>((sum, [tall, long, at]) => sum + tall * Math.sin(x / long + at), range.base)

// One range as boxes from the edge up to its line: a stretch of one height is one box.
function hills(ui: Ui, range: Range, wide: number) {
  const runs: { x: number; w: number; h: number }[] = []
  for (let x = 0; x < wide; x += SAMPLE) {
    const h = Math.round(waveOf(range, x))
    const last = runs.at(-1)
    if (last !== undefined && last.h === h) last.w += SAMPLE
    else runs.push({ x, w: SAMPLE, h })
  }

  return runs.map((run, i) => ink(ui, ROWS, { key: `${range.key}${i}`, x: run.x, w: Math.min(run.w, wide - run.x), lift: 0, h: run.h, c: range.c }))
}

// The far trees stand along the nearer range, each where a seeded number puts it: dark silhouettes a point a pixel,
// smaller and dimmer than the grove's in front of them (foot-grove.tsx). `p` a pixel of the tree.
const FAR_TREES = { gap: 64, c: 'rgba(0,0,0,0.34)', sink: 1, dot: 1 }
const FAR_SHAPES = [
  ['...p...', '..ppp..', '...p...', '..ppp..', '.ppppp.', '..ppp..', '.ppppp.', 'ppppppp', '...p...', '...p...'],
  ['..ppp..', '.ppppp.', 'ppppppp', 'ppppppp', 'ppppppp', '.ppppp.', '...p...', '...p...'],
  ['..p..', '.ppp.', '..p..', '.ppp.', 'ppppp', '..p..'],
].map(rows => ({ boxes: spriteBoxes(rows, { p: FAR_TREES.c }), tall: rows.length, wide: rows[0]?.length ?? 0 }))

// The same trees at every draw: each stands where its number puts it, its foot just under the range's line.
function pines(ui: Ui, wide: number) {
  const at: { x: number; i: number }[] = []
  for (let x = seeded(1, 21) * FAR_TREES.gap, i = 0; x < wide - FAR_TREES.gap / 4; i++) {
    at.push({ x, i })
    // Now a clump, now a stretch of bare hill.
    x += FAR_TREES.gap * (seeded(i, 22) < 0.3 ? 0.25 + seeded(i, 23) * 0.2 : 0.7 + seeded(i, 24) * 1.1)
  }

  return at.flatMap(({ x, i }) => {
    const shape = FAR_SHAPES[Math.floor(seeded(i, 25) * FAR_SHAPES.length)]

    return shape === undefined ? [] : thing(ui, { key: `e${i}`, x, lift: Math.round(waveOf(RANGES[1], x)) - FAR_TREES.sink, dot: dotOf(FAR_TREES.dot), ...shape })
  })
}

// The mill's tower and the cabin, a pixel art of their own; the cabin's window is lit once the sun is down.
const STONE = { w: '#A79C92', v: '#857A74', r: '#8C5A50', q: '#6E463F', d: '#4C3B36', p: '#8A8F99' }
const buildingInks = (air: Air): Record<string, string> => ({
  ...Object.fromEntries(Object.entries(STONE).map(([key, hex]) => [key, lit(isSnowy(air) && key === 'r' ? '#E9EEF6' : hex, air)])),
  y: air.isNight ? '#FFD27A' : lit('#5C6B80', air),
})

const Far: ClientModule<GroundProps, undefined> = (props, surface: ClientSurface<undefined>) => {
  const ui = surface.elements as Ui
  const { Box } = ui
  const wide = props.cols * cellWidth()
  const places = landmarks(props.laid, props.cols)
  const inks = buildingInks(props.air)

  return (
    <Box width={props.cols} height={ROWS}>
      {RANGES.map(range => hills(ui, range, wide))}
      {pines(ui, wide)}
      {grovesOf(ui, props, { row: 'far', inks: treeInks(props.air, 'far') })}
      {places.mill === undefined ? null : thing(ui, { key: 'mill', x: places.mill, lift: MILL.lift, dot: dotOf(MILL.dot), ...MILL.sprite(inks) })}
      {places.cabin === undefined ? null : thing(ui, { key: 'cabin', x: places.cabin, lift: CABIN.lift, dot: dotOf(CABIN.dot), ...CABIN.sprite(inks) })}
    </Box>
  )
}

export default Far

import type { ClientModule, ClientSurface } from 'claude-code'

import { FOOT_CELL as CELL, cells } from './foot-ink'
import { seeded, spriteBoxes } from './foot-sprite'

// The far air behind the foot scene (hooks/foot-hook.tsx): two ranges of hills, the nearer the darker, and a few
// trees on the nearer one, so the ground the crabs stand on has a distance behind it. A client module only for the
// room: a drawn tree has a size it may not pass, and the ground is most of the hook's. It keeps no clock and hears
// no pointer; its inks are light and shade, not colours, so they sit on any sky.

export type FarProps = { cols: number }

type Ui = Record<string, any>

const ROWS = 4
const SAMPLE = 8
// Each range: its height over the box's edge in points, as a base and waves of [height, length, start].
const RANGES = [
  { key: 'f', base: 31, waves: [[7, 140, 2.4], [3, 60, 0.9]], c: 'rgba(255,255,255,0.045)' },
  { key: 'n', base: 24, waves: [[5, 90, 0.2], [2.5, 38, 2]], c: 'rgba(0,0,0,0.26)' },
] as const
type Range = (typeof RANGES)[number]
// The hills' own paint, not on half points: they are soft shapes far off, not crisp ones.
function ink(ui: Ui, box: { key: string; x: number; lift: number; w: number; h: number; c: string }) {
  const { Box } = ui

  return <Box key={box.key} position="absolute" left={cells(box.x / CELL.w)} top={cells(ROWS - (box.lift + box.h) / CELL.h)} width={cells(box.w / CELL.w)} height={cells(box.h / CELL.h)} backgroundColor={box.c} />
}

const waveOf = (range: Range, x: number): number => range.waves.reduce<number>((sum, [tall, long, at]) => sum + tall * Math.sin(x / long + at), range.base)

// One range as boxes from the edge up to its line: a stretch of one height is one box.
function hills(ui: Ui, range: Range, wide: number) {
  const runs: { x: number; w: number; h: number }[] = []
  for (let x = 0; x < wide; x += SAMPLE) {
    const h = Math.round(waveOf(range, x))
    const last = runs.at(-1)
    if (last !== undefined && last.h === h) last.w += SAMPLE
    else runs.push({ x, w: SAMPLE, h })
  }

  return runs.map((run, i) => ink(ui, { key: `${range.key}${i}`, x: run.x, w: run.w, lift: 0, h: run.h, c: range.c }))
}

// The far trees stand along the nearer range, each where a seeded number puts it: dark silhouettes a point a pixel,
// smaller and dimmer than the grove's in front of them (foot-grove.tsx). `p` a pixel of the tree.
const FAR_TREES = { gap: 52, c: 'rgba(0,0,0,0.34)', sink: 1 }
const FAR_SHAPES = [
  ['...p...', '..ppp..', '...p...', '..ppp..', '.ppppp.', '..ppp..', '.ppppp.', 'ppppppp', '...p...', '...p...'],
  ['..ppp..', '.ppppp.', 'ppppppp', 'ppppppp', 'ppppppp', '.ppppp.', '...p...', '...p...'],
  ['..p..', '.ppp.', '..p..', '.ppp.', 'ppppp', '..p..'],
  ['....p....', '...ppp...', '..ppppp..', '...ppp...', '..ppppp..', '.ppppppp.', '..ppppp..', '.ppppppp.', 'ppppppppp', '....p....', '....p....'],
].map(rows => spriteBoxes(rows, { p: FAR_TREES.c }))

// The same trees at every draw: each stands where its number puts it, its foot just under the range's line.
function pines(ui: Ui, wide: number) {
  const at: { x: number; i: number }[] = []
  for (let x = seeded(1, 21) * FAR_TREES.gap, i = 0; x < wide - FAR_TREES.gap / 4; i++) {
    at.push({ x, i })
    // Now a clump, now a stretch of bare hill.
    x += FAR_TREES.gap * (seeded(i, 22) < 0.3 ? 0.25 + seeded(i, 23) * 0.2 : 0.7 + seeded(i, 24) * 1.1)
  }

  return at.map(({ x, i }) => {
    const shape = FAR_SHAPES[Math.floor(seeded(i, 25) * FAR_SHAPES.length)] ?? []
    const tall = Math.max(...shape.map(([, y, , h]) => y + h))
    const wideOf = Math.max(...shape.map(([bx, , w]) => bx + w))
    const foot = Math.round(waveOf(RANGES[1], x)) - FAR_TREES.sink

    return shape.map(([bx, y, w, h, c], k) => ink(ui, { key: `e${i}-${k}`, x: Math.round(x - wideOf / 2) + bx, w, lift: foot + tall - y - h, h, c }))
  })
}

const Far: ClientModule<FarProps, undefined> = (props, surface: ClientSurface<undefined>) => {
  const ui = surface.elements as Ui
  const { Box } = ui
  const wide = props.cols * CELL.w

  return (
    <Box width={props.cols} height={ROWS}>
      {RANGES.map(range => hills(ui, range, wide))}
      {pines(ui, wide)}
    </Box>
  )
}

export default Far

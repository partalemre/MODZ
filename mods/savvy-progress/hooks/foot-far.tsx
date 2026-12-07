import type { ClientModule, ClientSurface } from 'claude-code'

// The far air behind the foot scene (hooks/foot-hook.tsx): two ranges of hills, the nearer the darker, and a few
// pines on the nearer one, so the ground the crabs stand on has a distance behind it. A client module only for the
// room: a drawn tree has a size it may not pass, and the ground is most of the hook's. It keeps no clock and hears
// no pointer; its inks are light and shade, not colours, so they sit on any sky.

export type FarProps = { cols: number }

type Ui = Record<string, any>

// The same measures as the scene's (hooks/foot-client.tsx): a client module imports nothing of the mod's.
const CELL = { w: 8.4, h: 17 }
const ROWS = 4
const SAMPLE = 8
// Each range: its height over the box's edge in points, as a base and waves of [height, length, start].
const RANGES = [
  { key: 'f', base: 31, waves: [[7, 140, 2.4], [3, 60, 0.9]], c: 'rgba(255,255,255,0.045)' },
  { key: 'n', base: 24, waves: [[5, 90, 0.2], [2.5, 38, 2]], c: 'rgba(0,0,0,0.26)' },
] as const
type Range = (typeof RANGES)[number]
// A pine every so many points along the nearer range, three tiers of [width, height] narrowing upward.
const PINES = { every: 96, from: 40, sway: 31, c: 'rgba(0,0,0,0.34)', tiers: [[8, 3], [5.6, 3], [3, 3]] } as const

const cells = (n: number): number => Math.round(n * 1000) / 1000

function ink(ui: Ui, box: { key: string; x: number; lift: number; w: number; h: number; c: string }) {
  const { Box } = ui

  return <Box key={box.key} position="absolute" left={cells(box.x / CELL.w)} top={cells(ROWS - (box.lift + box.h) / CELL.h)} width={cells(box.w / CELL.w)} height={cells(box.h / CELL.h)} backgroundColor={box.c} />
}

const waveOf = (range: Range, x: number): number => range.waves.reduce((sum, [tall, long, at]) => sum + tall * Math.sin(x / long + at), range.base)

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

// The same trees at every draw: each stands where its number puts it, its foot just under the range's line.
function pines(ui: Ui, wide: number) {
  return Array.from({ length: Math.floor(wide / PINES.every) }, (_, i) => {
    const x = PINES.from + i * PINES.every + PINES.sway * Math.sin(i * 2.7)
    const foot = waveOf(RANGES[1], x) - 1
    let lift = foot

    return PINES.tiers.map(([w, h], k) => {
      const tier = ink(ui, { key: `e${i}-${k}`, x: x - w / 2, w, lift, h, c: PINES.c })
      lift += h

      return tier
    })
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

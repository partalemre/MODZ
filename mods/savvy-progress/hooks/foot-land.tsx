// The scene's still ground for the hook's own tree (hooks/foot-hook.tsx), under every crab: the turf on the box's
// edge, lit where the plan has walked, and the plan's marks on its path. Drawn by the hook, not a Client: a Client's
// tree has a size it may not pass, and this is most of the scene's boxes. The marks are here so the crabs stand over
// them; the session crab's Client draws an unseen pad over each, so the pointer on a mark still opens its card.
import { FOOT_ROWS } from './foot-client'
import { FOOT_CELL, INK, cells, half, ink } from './foot-ink'
import { FOOT_SAMPLE, layout, pathAt, spots } from './foot-lay'
import type { FootProps } from './foot-client'

type Ui = Record<string, any>
type Place = { x: number; lift: number }

// The marks are set in type, which the surface draws crisp at any size where a circle of boxes shows its steps: each
// glyph with where its middle lies in its cell, in points from the cell's left and bottom (measured in the app,
// 2026-12-07).
const GLYPH = {
  disc: { ch: '⬤', cx: 8.75, cy: 7 },
  tick: { ch: '✓', cx: 4.75, cy: 8.5 },
  dot: { ch: '●', cx: 4.5, cy: 8.5 },
} as const

// One glyph with its middle at a place.
function glyph(ui: Ui, rows: number, at: Place & { key: string; of: keyof typeof GLYPH; c: string }) {
  const { Box, Text } = ui
  const { ch, cx, cy } = GLYPH[at.of]
  // The glyph's cell on half points, as every box of the scene.
  const [x, lift] = [half(at.x - cx), half(at.lift - cy)]

  return (
    <Box key={at.key} position="absolute" left={cells(x / FOOT_CELL.w)} top={cells(rows - lift / FOOT_CELL.h - 1)} width={2} height={1}>
      <Text color={at.c}>{ch}</Text>
    </Box>
  )
}

// A plan of more steps than this sets its marks as plain dots (the step under way keeps its ring), so they do not
// crowd the path.
const MARKS_FULL_MAX = 12

// The plan's marks along the path: a ticked disc for a step done, a ring for the one under way, a dot for one to come.
// A disc is about fourteen points across: its middle stands this far over the flat path, so it sits on the box's edge.
const MARK_UP = 7

function marks(ui: Ui, props: FootProps, room: { cols: number; rows: number }) {
  const lay = layout(props, room.cols)
  const isPlain = props.steps.length > MARKS_FULL_MAX

  return props.steps.flatMap((step, i) => {
    const at = { x: lay.steps[i] ?? 0, lift: pathAt(props, lay.steps[i] ?? 0) + MARK_UP }
    const set = (part: string, of: keyof typeof GLYPH, c: string) => glyph(ui, room.rows, { ...at, key: `m${i}${part}`, of, c })
    // The crab stands on the step under way, so its mark is a dot in the work's ink, not a disc hidden under it.
    if (step.state === 'now') return [set('', 'dot', INK.run)]
    if (step.state === 'next') return [set('', 'dot', 'inactive')]

    return isPlain ? [set('', 'dot', INK.ok)] : [set('', 'disc', INK.okDeep), set('t', 'tick', INK.ok)]
  })
}

// How far along the scene the plan has walked, in points: the place of the last step done or under way.
const walkedTo = (props: FootProps, lay: { from: number; steps: number[] }): number => lay.steps[props.steps.findLastIndex(step => step.state !== 'next')] ?? lay.from

// The ground's top along the scene as runs of one height, `fine` points apart in height: a stretch is one box.
function runsOf(props: FootProps, span: { to: number; walked: number }, fine: number) {
  const runs: { x: number; w: number; lift: number; isWalked: boolean }[] = []
  for (let x = 0; x < span.to; x += FOOT_SAMPLE) {
    const next = { lift: Math.round(pathAt(props, x) / fine) * fine, isWalked: x < span.walked }
    const last = runs.at(-1)
    if (last !== undefined && last.lift === next.lift && last.isWalked === next.isWalked) last.w += FOOT_SAMPLE
    else runs.push({ x, w: FOOT_SAMPLE, ...next })
  }

  return runs
}

// The turf the crabs stand on, a point high on the box's edge: bright green where the plan has walked, a quiet green
// ahead of it. The path is flat, so the crabs can be as big as the room over the box allows (2026-12-07).
const TURF = { h: 1, walked: INK.ok, ahead: 'rgba(120,150,135,0.55)' }

/**
 * The land under the crabs, for the hook's own tree: the turf along the box's edge, lit where the plan has walked, and
 * the plan's marks on it. The far hills behind it are hooks/foot-far.tsx's.
 */
export function land(ui: Ui, props: FootProps, cols: number) {
  const rows = FOOT_ROWS.rest
  const span = { to: cols * FOOT_CELL.w, walked: walkedTo(props, layout(props, cols)) }

  return [
    ...runsOf(props, span, TURF.h).map((run, i) => ink(ui, rows, { key: `p${i}`, x: run.x, w: run.w, lift: run.lift, h: TURF.h, c: run.isWalked ? TURF.walked : TURF.ahead })),
    ...marks(ui, props, { cols, rows }),
  ]
}

// The flag's cloth reaches this far right of its pole, in points (foot-life.tsx).
const FLAG_REACH = 16

/** Where nothing grows, in points along the scene: under each crab, from side to side, and at the flag. */
export const clearOf = (props: FootProps, cols: number): [number, number][] => [
  ...spots(props, cols).crabs.map((at): [number, number] => [at.x - at.half, at.x + at.half]),
  [layout(props, cols).flag, layout(props, cols).flag + FLAG_REACH],
]

/** What the life on the ground is laid out by (foot-life.tsx): how far the plan has walked, where the flag stands,
 *  where the steps' marks are, which nothing grows over, and where the crabs stand, where nothing grows either. */
export function lifeFacts(props: FootProps, cols: number): { walked: number; flag: number; marks: number[]; clear: [number, number][]; isAllDone: boolean } {
  const lay = layout(props, cols)

  return { walked: walkedTo(props, lay), flag: lay.flag, marks: lay.steps.map(Math.round), clear: clearOf(props, cols), isAllDone: props.steps.length > 0 && props.steps.every(step => step.state === 'done') }
}


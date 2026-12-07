// The scene's still ground for the hook's own tree (hooks/foot-hook.tsx), under every crab: the land filled to its
// top and lit where the plan has walked, and the plan's marks on its path. Drawn by the hook, not a Client: a Client's
// tree has a size it may not pass, and this is most of the scene's boxes. The marks are here so the crabs stand over
// them; the session crab's Client draws an unseen pad over each, so the pointer on a mark still opens its card.
import { FOOT_CELL, FOOT_ROWS, FOOT_SAMPLE, INK, INSET, cells, ink, layout, pathAt } from './foot-client'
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

  return (
    <Box key={at.key} position="absolute" left={cells((at.x - cx) / FOOT_CELL.w)} top={cells(rows - (at.lift - cy) / FOOT_CELL.h - 1)} width={2} height={1}>
      <Text color={at.c}>{ch}</Text>
    </Box>
  )
}

// A plan of more steps than this sets its marks as plain dots (the step under way keeps its ring), so they do not
// crowd the path.
const MARKS_FULL_MAX = 12

// The plan's marks along the path: a ticked disc for a step done, a ring for the one under way, a dot for one to come.
// A disc is wider than the path is high over the box's edge: its middle stands this far over the path, so it stays on the land.
const MARK_UP = 2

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

// The turf under the path where the plan has walked: two bands of green, each this far under the top and this thick.
// The walked ground is lit from its top edge down: a thin bright lip, then its light sinking into the soil in steps,
// so the edge reads as grass in light and not as a thick line. Ahead of the plan the same, quieter.
const GLOW = {
  walked: { lip: 1.3, c: '111,197,147', top: 0.42, deep: 6, steps: 3 },
  ahead: { lip: 0.8, c: '120,150,135', top: 0.14, deep: 2.5, steps: 1 },
} as const
// The fill and its light follow the ground to a point, the lip to half a point: a stretch of one height is one box.
const GROUND_STEP = { fill: 1, glow: 1, lip: 0.5 }

// The light of one run's top edge sinking into the soil: `glow.steps` rows, each fainter than the one over it.
function lit(ui: Ui, rows: number, run: { x: number; w: number; lift: number; isWalked: boolean }, key: string) {
  const glow = run.isWalked ? GLOW.walked : GLOW.ahead
  const row = glow.deep / glow.steps

  return Array.from({ length: glow.steps }, (_, k) => {
    const lift = run.lift - (k + 1) * row

    return lift < 0 ? [] : [ink(ui, rows, { key: `${key}-${k}`, x: run.x, w: run.w, lift, h: row, c: `rgba(${glow.c},${cells(glow.top * (1 - k / glow.steps))})` })]
  })
}

/**
 * The land under the crabs, for the hook's own tree: the ground filled up to its top, lit along its edge where the
 * plan has walked and quieter ahead of it, the plan's marks on it. The far hills behind it are hooks/foot-far.tsx's.
 */
export function land(ui: Ui, props: FootProps, cols: number) {
  const rows = FOOT_ROWS.rest
  const span = { to: cols * FOOT_CELL.w, walked: walkedTo(props, layout(props, cols)) }

  return [
    ...runsOf(props, span, GROUND_STEP.fill).map((run, i) => ink(ui, rows, { key: `q${i}`, x: run.x, w: run.w, lift: 0, h: run.lift, c: 'inverseText' })),
    ...runsOf(props, span, GROUND_STEP.glow).map((run, i) => lit(ui, rows, run, run.isWalked ? `t${i}` : `u${i}`)),
    ...runsOf(props, span, GROUND_STEP.lip).map((run, i) => {
      const glow = run.isWalked ? GLOW.walked : GLOW.ahead

      return ink(ui, rows, { key: `p${i}`, x: run.x, w: run.w, lift: run.lift - glow.lip, h: glow.lip, c: run.isWalked ? INK.ok : `rgba(${glow.c},0.55)` })
    }),
    ...marks(ui, props, { cols, rows }),
  ]
}

/** What the life on the ground is laid out by (foot-life.tsx): how far the plan has walked, where the flag stands
 *  and where the steps' marks are, which nothing grows over. */
export function lifeFacts(props: FootProps, cols: number): { walked: number; flag: number; marks: number[]; isAllDone: boolean } {
  const lay = layout(props, cols)

  return { walked: walkedTo(props, lay), flag: lay.to + INSET.flag, marks: lay.steps.map(Math.round), isAllDone: props.steps.length > 0 && props.steps.every(step => step.state === 'done') }
}


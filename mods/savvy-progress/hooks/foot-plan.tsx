import type { ClientModule, ClientSurface } from 'claude-code'

import { FOOT_CELL, cellWidth, dotOf, screenScale, snap } from './foot-grain'
import { cells, ink } from './foot-ink'
import { CROWD, FLAG, FOOT_ROWS, GROUND, crabGround, flagWide, layout } from './foot-lay'
import type { LaidFacts } from './foot-lay'
import { spriteBoxes } from './foot-sprite'

// The plan on the foot scene (hooks/foot-hook.tsx): a road along the box's edge, gold as far as the work has come, a
// round badge for each step, and at its end a flag with the count on it ("4/7"). The owner could not tell the steps
// from the trees while both were green (2026-12-23), so nothing here is: a step done is a gold badge with a tick, one
// to come a dark badge with its number, the one under way a violet stretch of road under the session crab. Each badge
// has a dark rim, so it stands out from whatever is behind it, and it is drawn over the helpers' feet: no crab but the
// session's own, which stands on its step, ever hides one.

export type PlanProps = { cols: number; laid: LaidFacts; isAllDone: boolean }

type Ui = Record<string, any>
const ROWS = FOOT_ROWS.rest

/** The plan's inks: `gold` done, `violet` under way, `rim` and `face` the badges' own dark, `pale` what is to come. */
export const PLAN_INK = { gold: '#F2C14E', goldDeep: '#8A6118', violet: '#B19CF3', rim: '#17162A', face: '#3A3856', pale: '#E9E6F5', road: '#8E8AA6', dark: '#1B1830' }

// A badge is drawn on a grid of its own: `o` its rim, `f` its face, and in it a tick or the step's number.
const BADGE = { rows: ['..ooooo..', '.offfffo.', 'offfffffo', 'offfffffo', 'offfffffo', 'offfffffo', 'offfffffo', '.offfffo.', '..ooooo..'], size: 1.5 }
const TICK = ['....x', '...xx', 'x.xx.', 'xxx..', '.x...']
const DIGITS = ['xxx x.x x.x x.x xxx', '.x. xx. .x. .x. xxx', 'xxx ..x xxx x.. xxx', 'xxx ..x .xx ..x xxx', 'x.x x.x xxx ..x ..x', 'xxx x.. xxx ..x xxx', 'xxx x.. xxx x.x xxx', 'xxx ..x ..x .x. .x.', 'xxx x.x xxx x.x xxx', 'xxx x.x xxx ..x xxx'].map(rows => rows.split(' '))
// A plan of more steps than this sets its steps as plain studs on the road, so the badges do not crowd it; fewer with
// a crowd of helpers on it.
export const BADGES_MAX = 12
const BADGES_CROWD = 7
const isStudded = ({ steps, helpers }: LaidFacts): boolean => steps.length > (helpers.length >= CROWD ? BADGES_CROWD : BADGES_MAX)
const STUD = { w: 5, h: 6 }
const ROAD = { h: 3 }

const numberRows = (n: number): string[] => {
  const digits = String(n).split('').map(digit => DIGITS[Number(digit)] ?? [])

  return (digits[0] ?? []).map((_, y) => digits.map(rows => rows[y] ?? '').join('.'))
}

// The badge's rows with a mark's rows set in its middle, drawn in the ink `x`.
export function badgeRows(mark: readonly string[]): string[] {
  const wide = mark[0]?.length ?? 0
  // A number of two figures widens the badge by the pixels it needs.
  const more = Math.max(0, wide - 5)
  const stretched = BADGE.rows.map(row => `${row.slice(0, 4)}${(row[4] ?? '').repeat(1 + more)}${row.slice(5)}`)
  const [left, top] = [Math.floor(((stretched[0]?.length ?? 0) - wide) / 2), Math.floor((stretched.length - mark.length) / 2)]

  return stretched.map((row, y) => [...row].map((ch, x) => (mark[y - top]?.[x - left] === 'x' ? 'x' : ch)).join(''))
}

const TICKED = spriteBoxes(badgeRows(TICK), { o: PLAN_INK.rim, f: PLAN_INK.gold, x: PLAN_INK.dark })

function badge(ui: Ui, at: { key: string; x: number; boxes: ReturnType<typeof spriteBoxes>; wide: number }) {
  const dot = dotOf(BADGE.size)
  const left = snap(at.x - (at.wide * dot) / 2)

  return at.boxes.map(([x, y, w, h, c], k) => ink(ui, ROWS, { key: `${at.key}-${k}`, x: left + x * dot, lift: (BADGE.rows.length - y - h) * dot, w: w * dot, h: h * dot, c }))
}

function step(ui: Ui, props: PlanProps, at: { i: number; x: number }) {
  const state = props.laid.steps[at.i]
  const key = `m${at.i}`
  if (isStudded(props.laid)) {
    const c = state === 'done' ? PLAN_INK.gold : state === 'now' ? PLAN_INK.violet : PLAN_INK.pale

    return [ink(ui, ROWS, { key: `${key}o`, x: at.x - STUD.w / 2 - 1, lift: 0, w: STUD.w + 2, h: STUD.h + 1, c: PLAN_INK.rim }), ink(ui, ROWS, { key, x: at.x - STUD.w / 2, lift: 0, w: STUD.w, h: STUD.h, c })]
  }
  // The step under way is the violet stretch the session crab stands on: a badge there would only show between its legs.
  if (state === 'now') return []
  if (state === 'done') return badge(ui, { key, x: at.x, boxes: TICKED, wide: BADGE.rows[0]?.length ?? 0 })
  const rows = badgeRows(numberRows(at.i + 1))
  const inks = { o: PLAN_INK.pale, f: PLAN_INK.face, x: PLAN_INK.pale }

  return badge(ui, { key, x: at.x, boxes: spriteBoxes(rows, inks), wide: rows[0]?.length ?? 0 })
}

// The road: gold up to the session crab, quiet past it, and violet under the crab, a little wider than it stands.
const STAND_PAST = 7
function road(ui: Ui, props: PlanProps) {
  const lay = layout(props.laid, props.cols)
  const lead = crabGround(props.laid, props.cols)[0]
  if (lead === undefined) return []
  const wide = props.cols * cellWidth()
  const end = Math.max(lay.flag + FLAG.pole, lay.to)
  const [from, to] = [Math.max(0, lead.x - lead.half - STAND_PAST), Math.min(wide, lead.x + lead.half + STAND_PAST)]
  const walked = props.isAllDone ? end : lead.x
  const line = (key: string, x: number, until: number, lift: number, h: number, c: string) => (until <= x ? null : ink(ui, ROWS, { key, x, lift, w: until - x, h, c }))

  return [
    line('road-rim', 0, end, 0, ROAD.h + 1, PLAN_INK.rim),
    line('road', 0, end, 0, ROAD.h, PLAN_INK.road),
    line('walked', 0, walked, 0, ROAD.h, PLAN_INK.gold),
    ...(props.isAllDone ? [] : [line('stand-rim', from - 1, to + 1, 0, ROAD.h + 2, PLAN_INK.rim), line('stand', from, to, 0, ROAD.h + 1, PLAN_INK.violet)]),
  ]
}

// The flag past the last step, the plan's count set in type on its cloth: violet on the way, gold once all is done.
function flag(ui: Ui, props: PlanProps, count: string) {
  const { Box, Text } = ui
  const { flag: x } = layout(props.laid, props.cols)
  const scale = screenScale()
  const cloth = { x: snap(x + FLAG.pole, scale), lift: snap(GROUND + FLAG.tall - FOOT_CELL.h, scale), w: flagWide(count) - FLAG.pole, h: FOOT_CELL.h }

  return [
    ink(ui, ROWS, { key: 'pole', x, lift: 0, w: FLAG.pole, h: GROUND + FLAG.tall + 2, c: PLAN_INK.pale }),
    ink(ui, ROWS, { key: 'cloth-rim', x: cloth.x, lift: cloth.lift - 1, w: cloth.w + 1, h: cloth.h + 2, c: PLAN_INK.rim }),
    ink(ui, ROWS, { key: 'cloth', ...cloth, c: props.isAllDone ? PLAN_INK.gold : PLAN_INK.violet }),
    <Box key="count" position="absolute" left={cells(cloth.x / cellWidth() + FLAG.air / 2)} top={cells(ROWS - (cloth.lift + cloth.h) / FOOT_CELL.h)} width={count.length} height={1}>
      <Text bold color={PLAN_INK.dark}>{count}</Text>
    </Box>,
  ]
}

const Plan: ClientModule<PlanProps, undefined> = (props, surface: ClientSurface<undefined>) => {
  const ui = surface.elements as Ui
  const { Box } = ui
  const { count } = props.laid

  return (
    <Box width={props.cols} height={ROWS}>
      {count === undefined ? null : road(ui, props)}
      {layout(props.laid, props.cols).steps.map((x, i) => step(ui, props, { i, x }))}
      {count === undefined ? null : flag(ui, props, count)}
    </Box>
  )
}

export default Plan

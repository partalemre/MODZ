import type { AgentRun, CrabMood } from '../types'
import type { LiveJoin } from './outside-join'
import { crab } from './crabs'
import type { CrabOptions } from './crabs'
import { t, tradeWord } from './i18n'
import { lookOf } from './identity'
import { restingDress } from './home-dress'
import type { Family } from './species'
import { ROW_CSS, thoughtOf } from './row-acts'
import { CARD_CSS, CARD_DEFS, cardSvg, hopCss, hoverPair } from './strip-card'
import type { CardLine } from './strip-card'
import { crewSvg, minutesText, roughCost } from './strip-crew'
import type { Helper } from './strip-crew'
import { groundY, landOf, SCENE_H } from './strip-land'
import { mateSvg, mateX, ownBubble, ownRoom } from './strip-mate'
import { SCENE_CSS, walkInCss } from './strip-motion'
import { EDGE, isDone, stoneHovers, trackSvg } from './strip-stones'
import type { Talk } from './strip-team'
import { bubble, HAPPY, THOUGHT, WORRIED } from './strip-thought'
import type { Sky } from './sun'
import { SEVEN_DAY, whenText } from './runway'
import type { Runway } from './runway'
import { paneSvg } from './theme'
import { dressOf } from './tiers'
import { IS_HANDS_ON } from './work-kind'

// The strip's scene: a small world (strip-land.ts) with the plan as a path of stones in its ground (strip-stones.ts),
// the session's crab at the step under way and its helpers by the steps they work on (strip-crew.ts). Nothing dashes
// about: crabs work in place (a bubble says what kind of work) and the session's crab walks one stretch over the
// hills when the plan moves on. Hovering a stone or a crab opens a card that says it in words (strip-card.ts). The
// scene is drawn in a frame (an interactive Svg), which reloads when its source changes: nothing that ticks by the
// second is drawn here, and the cards' times and costs move in whole minutes and tenths of a dollar.

export { SCENE_H } from './strip-land'
export { THOUGHT, bubble } from './strip-thought'
const PAD = 14
const GRID = { w: 30, feet: 26 }
const LEAD_SCALE = 1.3
const LEAD_W = GRID.w * LEAD_SCALE
const LEAD_HIT = { halfW: 20, halfH: 22 }
const SCHEME = '<style>:root{color-scheme:light dark}</style>'

/** `crew`: the helper agents seen at work on the step. */
export type Step = { subject: string; status: string; crew?: readonly { name: string; shell: string }[] }

/**
 * `from`: where the crab stood before the plan moved on; it walks in from there. `talk`: a teammate on the project.
 * `helpers`: the helper agents to draw. `ticked`: steps just seen done. `lead`: the session's time and cost for the
 * crab's card with its allowances' forecasts (runway.ts), and `now` on the minute for the helpers' cards.
 */
export type SceneSpec = {
  width: number
  crew: readonly AgentRun[]
  mood: CrabMood
  /** A question or a permission ask of this chat's stands open: it waits on the person. */
  isAsking?: boolean
  steps: readonly Step[]
  sky: Sky
  from?: number
  talk?: Talk
  helpers?: readonly Helper[]
  ticked?: readonly number[]
  lead?: { busyMs: number; cost: number | null; limits?: readonly Runway[] }
  now?: number
  /** The session's model family, known from its loop's first request on: its crab is that creature at rest too. */
  home?: Family
  /** The outside workers at work on this machine, joined to this chat (outside-join.ts). */
  outside?: LiveJoin
}

export type Layout = { x0: number; x1: number; at: number[]; stand: number; standIndex: number }

// The step the crab stands at: the one under way, else the first not done, else the last.
const standIndexOf = (steps: readonly Step[]): number => {
  const current = steps.findIndex(step => step.status === 'in_progress')
  if (current >= 0) return current
  const next = steps.findIndex(step => !isDone(step))

  return next >= 0 ? next : steps.length - 1
}

export function layoutOf(spec: Pick<SceneSpec, 'width' | 'steps'>): Layout {
  const x0 = PAD + EDGE
  const x1 = Math.max(x0, spec.width - PAD - EDGE)
  const last = spec.steps.length - 1
  const at = spec.steps.map((_, i) => (last <= 0 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / last))
  const standIndex = standIndexOf(spec.steps)

  return { x0, x1, at, stand: Math.round(at[standIndex] ?? (x0 + x1) / 2), standIndex }
}

const SNOOZE = [
  { x: 34, y: -31, size: 9 },
  { x: 39, y: -37, size: 7 },
].map(z => `<text class="m" x="${z.x}" y="${z.y}" font-size="${z.size}" font-weight="700" font-family="sans-serif">z</text>`).join('')

// An idle session draws still pictures: its bubbles lose their loops and once-only strokes, so the only motion left
// while nothing works is the crab's very slow breath (rule D; the owner's Mac must not spend on an idle strip).
const still = (inner: string): string => inner.replace(/ (d[123]|live|chk)(?=")/g, '')

const RESTING: Record<CrabMood, string> = { sleeping: SNOOZE, working: bubble(still(THOUGHT.other)), happy: bubble(still(HAPPY)), worried: bubble(still(WORRIED)) }

type Lead = { body: string; extra: string; doing: string; breath: string }

/** What the session's own crab wears: its work's costume while it works, the everyday one with its mood's face at rest. */
export function leadDress(spec: Pick<SceneSpec, 'crew' | 'mood' | 'home'>): CrabOptions {
  const main = spec.crew.find(a => a.isMain === true)

  return main === undefined ? { ...restingDress(spec.home), mood: spec.mood } : { ...dressOf(main), look: lookOf(main) }
}

// The session's own crab: at work in its costume (its bubble the kind of work), or resting in its mood.
function leadOf(spec: SceneSpec, isWalkingIn: boolean): Lead {
  const main = spec.crew.find(a => a.isMain === true)
  if (main === undefined) {
    const body = crab(0, -GRID.feet * LEAD_SCALE, { ...leadDress(spec), isWalking: isWalkingIn, scale: LEAD_SCALE })

    return { body, extra: RESTING[spec.mood], doing: t().stripResting[spec.mood], breath: 'sl' }
  }
  const kind = main.lastKind ?? 'other'
  const body = crab(0, -GRID.feet * LEAD_SCALE, { ...leadDress(spec), isWalking: IS_HANDS_ON[kind] || isWalkingIn, isBusy: true, scale: LEAD_SCALE })

  return { body, extra: bubble(thoughtOf(kind)), doing: t().rowDoing[kind], breath: IS_HANDS_ON[kind] ? '' : 'br' }
}

const FULL = 100
// The run-out moment moves a little with each reading: said to the quarter hour ("civarı"), so the card's words, and
// the frame's source with them, change only now and then.
const QUARTER_MS = 15 * 60_000

// "Bu hızla": the allowance that runs out first at the pace so far, by the clock (a moment, so nothing counts down),
// else which one's pace lasts until its reset; with neither measured the card says nothing of it.
function paceLines(limits: readonly Runway[], now: number): CardLine[] {
  const pace = t().stripPace
  const nameOf = (run: Runway): string => (run.kind === SEVEN_DAY ? t().stripWeek : t().stripFive)
  const first = limits.flatMap(run => (run.endsAt === null ? [] : [{ run, at: run.endsAt }])).sort((one, two) => one.at - two.at)[0]
  if (first !== undefined) {
    const at = Math.round(first.at / QUARTER_MS) * QUARTER_MS
    const text = first.run.percent >= FULL ? pace.full(nameOf(first.run)) : pace.ends(nameOf(first.run), whenText(at, now))

    return [{ label: pace.label, text }]
  }
  const lasting = limits.find(run => run.isLasting === true)

  return lasting === undefined ? [] : [{ label: pace.label, text: pace.lasts(nameOf(lasting)) }]
}

function leadLines(spec: SceneSpec, lay: Layout, doing: string): CardLine[] {
  const card = t().stripCard
  const step = spec.steps[lay.standIndex]
  const pace = spec.lead === undefined ? [] : paceLines(spec.lead.limits ?? [], spec.now ?? 0)
  // With the pace line the plan's step keeps to one line, so the card stays six lines tall and inside the scene.
  const planMax = pace.length > 0 ? 1 : 2
  const plan = step === undefined ? [] : [{ label: t().stripPlan, text: `${t().stripPlanAt(lay.standIndex + 1, spec.steps.length)}: ${step.subject}`, max: planMax }]
  // A cost the engine did not measure gets no line, never "$0": the helpers' cards leave an unpriced one out the same way.
  const cost = spec.lead === undefined || spec.lead.cost === null ? [] : [{ label: card.cost, text: roughCost(spec.lead.cost) }]
  const lead = spec.lead === undefined ? [] : [{ label: card.time, text: minutesText(spec.lead.busyMs) }, ...cost, ...pace]

  return [{ text: card.main, isBold: true }, { label: card.doing, text: doing }, ...plan, ...lead]
}

/** The session crab's card, for a surface that draws it apart from this scene (foot.ts). */
export const leadCard = (spec: SceneSpec): CardLine[] => leadLines(spec, layoutOf(spec), spec.isAsking === true ? t().stripAsks : leadOf(spec, false).doing)

// Feet on the ground at `x`, the drawing `w` wide.
const standing = (x: number, w: number, body: string): string => `<g transform="translate(${(x - w / 2).toFixed(1)},${(groundY(x) + 1).toFixed(1)})">${body}</g>`

// The owner's own line starts this far into his crab, right of its thought bubble.
const OWN_FROM = 22

// Each motion gets its own group: a CSS transform would replace a group's own `transform` attribute.
function leadSvg(spec: SceneSpec, lay: Layout, mate: number | undefined): { svg: string; hover: string } {
  const isWalkingIn = spec.from !== undefined && Math.round(spec.from) !== lay.stand
  const lead = leadOf(spec, isWalkingIn)
  const mine = spec.talk?.mine ?? null
  const room = ownRoom({ from: lay.stand - LEAD_W / 2 + OWN_FROM, mate, width: spec.width })
  const own = mine === null ? '' : ownBubble(mine, { from: OWN_FROM, top: -GRID.feet * LEAD_SCALE, maxW: room })
  const who = `<g class="lift lift-lead"><g class="${lead.breath}">${lead.body}</g>${lead.extra}${own}</g>`
  const walk = isWalkingIn && spec.from !== undefined ? `${walkInCss(spec.from, lay.stand)}<g class="walkin">${who}</g>` : who
  const target = { x: lay.stand, y: groundY(lay.stand) - LEAD_HIT.halfH, ...LEAD_HIT }
  const hover = hoverPair(target, cardSvg('lead', leadLines(spec, lay, lead.doing), target, { width: spec.width, height: SCENE_H }))

  return { svg: standing(lay.stand, LEAD_W, walk), hover }
}

function altOf(spec: SceneSpec): string {
  const done = spec.steps.filter(isDone).length
  const plan = spec.steps.length === 0 ? '' : `${t().stripPlan} ${done}/${spec.steps.length}`
  const names = [...spec.crew, ...(spec.helpers ?? []).map(h => h.run)].map(a => [lookOf(a).name, tradeWord(a)].filter(Boolean).join(' · ')).join(', ')

  return [plan, names === '' ? `${t().mainName} · ${t().stripResting[spec.mood]}` : names].filter(Boolean).join(' · ')
}

/** The scene at `width` px, and what it says in words. */
export function sceneSvg(spec: SceneSpec): { source: string; alt: string } {
  const { markup, mateAlt } = inner(spec)

  return { source: paneSvg(spec.width, SCENE_H, markup), alt: [altOf(spec), mateAlt].filter(Boolean).join(' · ') }
}

function inner(spec: SceneSpec): { markup: string; mateAlt: string } {
  const lay = layoutOf(spec)
  const box = { width: spec.width, height: SCENE_H }
  const land = landOf(spec.width, spec.sky)
  const x = spec.talk === undefined ? undefined : mateX(lay)
  const mate = spec.talk === undefined || x === undefined ? undefined : mateSvg({ talk: spec.talk, x, stand: lay.stand, width: spec.width })
  const crew = crewSvg({ box, at: lay.at, standIndex: lay.standIndex, stand: lay.stand, steps: spec.steps, helpers: spec.helpers ?? [], now: spec.now ?? 0 })
  const lead = leadSvg(spec, lay, x)
  // Hit areas and cards go last, over everything: stones, then helpers, then the session's crab on top.
  const top = stoneHovers(spec.steps, lay, box) + crew.hovers + lead.hover
  const body = `<defs>${CARD_DEFS}</defs>${land.open}${land.back}${trackSvg(spec.steps, lay, { ticked: spec.ticked ?? [], isLive: spec.crew.some(a => a.isMain === true) })}${mate?.svg ?? ''}${crew.svg}${lead.svg}${land.front}${top}${land.close}`

  return { markup: SCHEME + SCENE_CSS + ROW_CSS + CARD_CSS + hopCss(['lead', ...crew.keys]) + body, mateAlt: mate?.alt ?? '' }
}

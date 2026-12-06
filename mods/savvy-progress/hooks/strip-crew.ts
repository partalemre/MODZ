import type { AgentRun, CrewKind } from '../types'
import { crab } from './crabs'
import { fmtCost, modelName } from './format'
import { jobWord, t } from './i18n'
import { lookOf } from './identity'
import { outsideWords } from './outside'
import { hasModelName } from './pane-svg'
import { isPriced } from './pricing'
import { thoughtOf } from './row-acts'
import { cardSvg, hoverPair } from './strip-card'
import type { Box, CardLine, Target } from './strip-card'
import { groundY } from './strip-land'
import type { Step } from './strip-scene'
import { HAPPY, overhead, WORRIED } from './strip-thought'
import { dressOf, effortWord } from './tiers'
import { IS_HANDS_ON } from './work-kind'
import { crewStateOf, isWorking, kindOf } from './crew-state'
import { stuckOf } from './insight'
import { waitWord } from './now'

// The helper agents in the strip's scene: each crab, in its costume, stands by the stone of the step it was sent out
// for, beside the session's own crab when that is the step under way. A helper that just started hops up out of the
// grass once; one that just ended shows how it went and sinks away once. Nothing walks about: a helper at work only
// steps in place for hands-on work, its bubble saying what kind. Hovering a crab opens its card.

const SCALE = 0.9
const FEET = 26
const W = 30 * SCALE
const SPACE = 4
// Helpers at the session crab's own step stand clear of it: on its right past its body, on its left past the
// thought bubble it carries up there (strip-thought.ts).
const CLEAR = { right: 28, left: 41 }
// Past this many the scene would crowd; the newest are shown.
const SHOWN = 6
const HIT = { halfW: 15, halfH: 20 }
const CARD = { task: 2, doing: 1 }

/** A helper as the scene draws it; `motion`: it just arrived, or it just ended and is leaving. */
export type Helper = { run: AgentRun; motion: 'arrive' | 'leave' | '' }
/** `isOpen`: drawn open in the conversation (`/skin world on`): a new helper drops in from above. */
export type CrewSpec = { box: Box; at: readonly number[]; standIndex: number; stand: number; steps: readonly Step[]; helpers: readonly Helper[]; now: number; isOpen?: boolean }

// The stone of the step a helper was sent out for, by its words first (the plan may have been rewritten), else its
// place; without either it keeps the session's crab company.
function stepOf(run: AgentRun, spec: CrewSpec): number {
  const step = run.planStep
  if (step === undefined) return spec.standIndex
  const bySubject = spec.steps.findIndex(s => s.subject === step.subject)
  if (bySubject >= 0) return bySubject

  return step.at >= 1 && step.at <= spec.steps.length ? step.at - 1 : spec.standIndex
}

// Places beside a stone: clear of the session's crab at its own step (right first, then left), else centred on it.
const offsetOf = (k: number, isLeadThere: boolean): number => {
  const side = k % 2 === 0 ? 1 : -1
  const rank = Math.floor(k / 2)
  if (isLeadThere) return side * ((side > 0 ? CLEAR.right : CLEAR.left) + SPACE + W / 2 + rank * (W + SPACE))
  const fan = Math.ceil(k / 2)

  return k === 0 ? 0 : (k % 2 === 1 ? 1 : -1) * fan * (W + SPACE)
}

/** Where each shown helper stands, in scene px. */
export function placesOf(spec: CrewSpec): { helper: Helper; x: number }[] {
  const shown = spec.helpers.slice(-SHOWN)
  const counts = new Map<number, number>()

  return shown.map(helper => {
    const index = spec.steps.length === 0 ? -1 : stepOf(helper.run, spec)
    const k = counts.get(index) ?? 0
    counts.set(index, k + 1)
    const base = index < 0 ? spec.stand : (spec.at[index] ?? spec.stand)
    const x = base + offsetOf(k, index < 0 || index === spec.standIndex)

    return { helper, x: Math.min(Math.max(W / 2 + SPACE, x), spec.box.width - W / 2 - SPACE) }
  })
}

const isLeaving = (h: Helper): boolean => h.motion === 'leave'

function bubbleOf(h: Helper): string {
  if (isLeaving(h)) return overhead(kindOf(h.run) === 'failed' || kindOf(h.run) === 'stopped' ? WORRIED : HAPPY, -FEET * SCALE)
  const words = outsideWords(h.run, t())

  return overhead(thoughtOf(words === undefined ? (h.run.lastKind ?? 'other') : 'message'), -FEET * SCALE)
}

// A whole number of minutes, so the card's words change once a minute, not with every second.
export function minutesText(ms: number): string {
  const minutes = Math.max(1, Math.floor(ms / 60_000))
  const hours = Math.floor(minutes / 60)

  return hours > 0 ? `${t().hours(hours)} ${t().minutes(minutes % 60)}` : t().minutes(minutes)
}

// Cost in tenths of a dollar: a helper's cost grows with every answer, the card's words only now and then.
// Under a tenth it is "<$0.10", never "$0.00" for a helper that is spending.
const TENTHS = 10
export const roughCost = (usd: number): string => {
  const rounded = Math.round(usd * TENTHS) / TENTHS
  return usd > 0 && rounded === 0 ? `<${fmtCost(1 / TENTHS)}` : fmtCost(rounded)
}

// A helper in the scene that is not at work says why: what it waits on, or how long it has been silent.
const restOf = (run: AgentRun, now: number): string | undefined => {
  const crew = crewStateOf(run)
  if (crew.kind === 'waiting') return waitWord(crew)
  return stuckOf(run, now)?.reason
}

function linesOf(h: Helper, now: number): CardLine[] {
  const { run } = h
  const words = outsideWords(run, t())
  const card = t().stripCard
  // The name with its model and thinking level; an outside worker's are its own ("ChatGPT · GPT-6.1 Sol · orta düşünme").
  const spec = words === undefined ? [hasModelName(run) ? modelName(run.model) : '', run.effort === undefined ? '' : effortWord(run.effort)] : [words.spec]
  const head = [lookOf(run).name, ...spec].filter(Boolean).join(' · ')
  // One the person stopped did not fail (pane-data.ts counts them apart too).
  const ends: Partial<Record<CrewKind, string>> = { stopped: card.stopped, failed: card.failed, ended: card.gone }
  const leaving = ends[kindOf(run)] ?? card.ended
  const doing = isLeaving(h) ? leaving : (words?.state ?? restOf(run, now) ?? t().rowDoing[run.lastKind ?? 'other'])

  // The job has a line of its own under the name: beside the model and effort it would be cut off.
  const job = words === undefined ? jobWord(run) : ''

  return [
    { text: head, isBold: true },
    ...(job === '' ? [] : [{ text: job }]),
    // An outside worker says where it runs, so the person knows where to look for it.
    ...(words === undefined ? [] : [{ label: card.where, text: words.place }]),
    // With a job or a where line the task gets one line, so the card (at most six lines) stays inside the scene.
    { label: card.task, text: run.outside?.task ?? run.description, max: job === '' && words === undefined ? CARD.task : 1 },
    { label: card.doing, text: doing, max: CARD.doing },
    { label: card.time, text: minutesText((run.endedAt ?? now) - run.startedAt) },
    // A model with no price has no cost to say (pricing.ts).
    ...(isPriced(run.model) ? [{ label: card.cost, text: roughCost(run.costUsd) }] : []),
  ]
}

const MOTION = { arrive: 'arr', leave: 'lv', '': '' } as const
const OPEN_MOTION = { ...MOTION, arrive: 'fallin' } as const

/** The helpers' crabs, and their hover pairs for the scene's top layer. */
export function crewSvg(spec: CrewSpec): { svg: string; hovers: string; keys: string[] } {
  let svg = ''
  let hovers = ''
  const keys: string[] = []
  const isOpen = spec.isOpen === true
  const motion = isOpen ? OPEN_MOTION : MOTION
  for (const { helper, x } of placesOf(spec)) {
    const { run } = helper
    const isAtWork = isWorking(run) && !isLeaving(helper)
    const body = crab(-W / 2, -FEET * SCALE, { ...dressOf(run), look: lookOf(run), isWalking: isAtWork && IS_HANDS_ON[run.lastKind ?? 'other'], isBusy: isAtWork, scale: SCALE })
    const breath = isAtWork && !IS_HANDS_ON[run.lastKind ?? 'other'] ? 'br' : ''
    const y = groundY(x) + 1
    // The card's key names the crab too, so the crab under the pointer can answer it (strip-card.ts `hopCss`).
    const key = `h${run.id.replace(/[^\w-]/g, '')}`
    keys.push(key)
    svg += `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><g class="${motion[helper.motion]}"><g class="lift lift-${key}"><g class="${breath}">${body}</g>${bubbleOf(helper)}</g></g></g>`
    const target: Target = { x, y: y - HIT.halfH, ...HIT }
    hovers += hoverPair(target, cardSvg(key, linesOf(helper, spec.now), target, spec.box))
  }

  return { svg, hovers, keys }
}

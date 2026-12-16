import type { AgentRun } from '../types'
import { isWorking } from './crew-state'
import { crabRects } from './crabs'
import { modelName } from './format'
import { FOOT_CELL, FOOT_SAMPLE } from './foot-client'
import { enrichedLines, outsideCrabs } from './foot-outside'
import type { FootLine, FootProps, FootRect, FootStep } from './foot-client'
import { jobWord, t } from './i18n'
import { lookOf } from './identity'
import { hasModelName } from './pane-svg'
import { LEAD_SIZE, sizeOf } from './species'
import type { CardLine } from './strip-card'
import { linesOf } from './strip-crew'
import { riseAt } from './strip-land'
import { layoutOf, leadCard, leadDress } from './strip-scene'
import type { SceneSpec } from './strip-scene'
import { isDone, stoneLines } from './strip-stones'
import { dressOf, effortWord } from './tiers'

// The session's scene on the message box's top edge (`/skin world on`, desktop): the plan's steps along the edge, the
// session crab at its step, the helpers beside it. Built here as plain data; hooks/foot-client.tsx draws it in cells,
// moves it and opens the cards, with no redraw of this mod's.

/** More steps than this draw no dots: the crabs stand at the plan's place along a bare edge. */
export const FOOT_STEPS_MAX = 24
/** The helpers drawn beside the session crab, the newest; the others are named in the Agents pane. An outside worker's
 *  figure (foot-outside.ts) takes one of these places, so the scene's trees stay as small. */
export const FOOT_HELPERS_MAX = 5
// The sky's phases in which fireflies are out on the ground; in the others, butterflies.
const NIGHT: readonly string[] = ['night', 'dusk']

// The strip's own land across the scene's width: the ground's shape sampled along it, and what grows on it.
// A crab's boxes joined into as few as paint the same picture: a Client's drawn tree may be 100000 characters at most,
// and a crab is most of the scene's boxes. The body and its outfit are covered whole and painted first; each moving
// part (the legs, what it holds, what it carries behind it) keeps the pixels where it lies on top, so one that shifts
// a pixel as the crab works bares the body under it and not the ground.
const BODY = 'bd'
// A pixel's key: its row and column, with room for one drawn a little off the grid.
const SPAN = 64
const OFF = 8

// Each pixel a box paints, by its key.
function* pixelsOf([x, y, wide, tall]: FootRect): Generator<number> {
  for (let row = y; row < y + tall; row++) for (let col = x; col < x + wide; col++) yield (row + OFF) * SPAN + col + OFF
}

// The fewest boxes found for a part's pixels, each pixel in the colour painted last: a run along the row, then down
// for as long as the rows under it match.
function covered(top: Map<number, string>, part: string): FootRect[] {
  const boxes: FootRect[] = []
  for (const key of [...top.keys()].sort((one, two) => one - two)) {
    const c = top.get(key)
    if (c === undefined) continue
    let wide = 1
    while (top.get(key + wide) === c) wide++
    let tall = 1
    while (Array.from({ length: wide }, (_, i) => top.get(key + tall * SPAN + i)).every(under => under === c)) tall++
    for (let row = 0; row < tall; row++) for (let col = 0; col < wide; col++) top.delete(key + row * SPAN + col)
    boxes.push([(key % SPAN) - OFF, Math.floor(key / SPAN) - OFF, wide, tall, c, part])
  }

  return boxes
}

const RGBA = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/
const HEX = /^#[0-9a-f]{6}$/i

/** A see-through ink laid over a solid one, as the Svg crab shows it: the astronaut's glass over its face. A box in
 *  cells has one colour, so the glass is mixed into the pixels under it; over nothing it stays see-through. */
export function over(c: string, under: string | undefined): string {
  const glass = RGBA.exec(c)
  if (glass === null || under === undefined || !HEX.test(under)) return c
  const alpha = Number(glass[4])
  const part = (i: number): string => {
    const below = Number.parseInt(under.slice(1 + i * 2, 3 + i * 2), 16)

    return Math.round(Number(glass[i + 1]) * alpha + below * (1 - alpha)).toString(16).padStart(2, '0')
  }

  return `#${part(0)}${part(1)}${part(2)}`
}

/** A crab's boxes as few boxes that paint the same picture: the body first, then each moving part. */
export function merged(rects: readonly FootRect[]): FootRect[] {
  const owner = new Map<number, string>()
  // Each part's pixels in the colour they show, see-through inks mixed with what was painted under them.
  const seen = new Map<number, string>()
  const inks = new Map<string, Map<number, string>>()
  for (const rect of rects) {
    const mine = inks.get(rect[5]) ?? new Map<number, string>()
    inks.set(rect[5], mine)
    for (const key of pixelsOf(rect)) {
      const c = over(rect[4], seen.get(key))
      seen.set(key, c)
      mine.set(key, c)
      owner.set(key, rect[5])
    }
  }

  return [...new Set([BODY, ...rects.map(rect => rect[5])])].flatMap(part => {
    const top = new Map([...(inks.get(part) ?? [])].filter(([key]) => part === BODY || owner.get(key) === part))

    return covered(top, part)
  })
}

// The strip's land, lower: here the tallest crab on the highest ground must stay under the conversation's last line
// (FOOT_CEIL in foot-client.tsx), so the waves rise about six points, not twelve.
const FOOT_RISE = 0
const riseOf = (wide: number): number[] => Array.from({ length: Math.ceil(wide / FOOT_SAMPLE) + 1 }, (_, i) => Math.round(riseAt(i * FOOT_SAMPLE) * FOOT_RISE * 2) / 2)

// Who a card is about, for its hierarchy: the name the head line starts with, its model and thinking level, its job,
// and what it is doing right now in its own words (the latest call in plain words), else the card's word for it.
type Who = { name: string; run?: AgentRun; isLive: boolean }

const metaOf = (run: AgentRun | undefined): string =>
  run === undefined ? '' : [hasModelName(run) ? modelName(run.model) : '', run.effort === undefined ? '' : effortWord(run.effort)].filter(Boolean).join(' · ')

// The strip's card lines (shared with its Svg card) told apart for the foot's card: the name bold and its model quiet
// after it, the job in its colour, what it does now led by a live dot and said as its latest step.
function plain(lines: readonly CardLine[], who: Who = { name: '', isLive: false }): FootLine[] {
  const card = t().stripCard
  const job = who.run === undefined ? '' : jobWord(who.run)
  const generic = who.run === undefined ? '' : t().rowDoing[who.run.lastKind ?? 'other']

  return lines.map(({ text, label, isBold }): FootLine => {
    if (isBold === true) {
      const meta = text.startsWith(`${who.name} · `) ? text.slice(who.name.length + 3) : metaOf(who.run)

      return { text: text.startsWith(`${who.name} · `) ? who.name : text, isBold, ...(meta === '' ? {} : { meta }) }
    }
    if (label === undefined) return text === job ? { text, tone: 'suggestion' } : { text }
    if (label !== card.doing || !who.isLive) return { text, label }

    return { text: text === generic || text === '' ? (who.run?.lastPlain || text) : text, label, isLive: true }
  })
}

export function footOf(spec: SceneSpec, cols: number): FootProps {
  const lay = layoutOf(spec)
  const now = spec.now ?? 0
  const steps = spec.steps.length > FOOT_STEPS_MAX ? [] : spec.steps
  const main = spec.crew.find(a => a.isMain === true)
  const outside = outsideCrabs(spec.outside, now)
  const shown = spec.helpers ?? []
  const enrich = spec.outside?.enrich ?? {}

  return {
    cols,
    rise: riseOf(cols * FOOT_CELL.w),
    isNight: NIGHT.includes(spec.sky.phase),
    isLively: spec.mood === 'working',
    steps: steps.map((step, i): FootStep => ({ state: isDone(step) ? 'done' : i === lay.standIndex && step.status === 'in_progress' ? 'now' : 'next', lines: plain(stoneLines(step, i, lay)) })),
    stand: spec.steps.length === 0 ? -1 : lay.standIndex / Math.max(1, spec.steps.length - 1),
    lead: { id: 'lead', size: LEAD_SIZE, rects: merged(crabRects(leadDress(spec))), lines: plain(leadCard(spec), { name: t().stripCard.main, run: main, isLive: main !== undefined }), isMoving: main !== undefined, isNew: false, isLeaving: false, landsIn: 0 },
    helpers: [...shown.slice(Math.max(0, shown.length - (FOOT_HELPERS_MAX - outside.length))).map(helper => ({
      id: helper.run.id,
      size: sizeOf(helper.run),
      rects: merged(crabRects({ ...dressOf(helper.run), look: lookOf(helper.run) })),
      lines: enrichedLines(plain(linesOf(helper, now), { name: lookOf(helper.run).name, run: helper.run, isLive: isWorking(helper.run) && helper.motion !== 'leave' }), { run: enrich[helper.run.id], hasLog: spec.outside?.hasLog === true }),
      isMoving: isWorking(helper.run) && helper.motion !== 'leave',
      isNew: helper.motion === 'arrive',
      isLeaving: helper.motion === 'leave',
      landsIn: 0,
    })), ...outside.map(crab => ({ ...crab, rects: merged(crab.rects) }))],
  }
}

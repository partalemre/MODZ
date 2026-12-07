import type { AgentRun, CrewState, ToolEvent, WorkKind } from '../types'
import { crewStateOf } from './crew-state'
import { stuckOf } from './insight'
import { waitWord } from './now'
import { crab } from './crabs'
import { plainLang, t, tradeWord } from './i18n'
import { lookOf } from './identity'
import { outsideWords } from './outside'
import { modelLine } from './pane-svg'
import { doneOf } from './kit/plain'
import { ROW_CSS, thoughtOf } from './row-acts'
import { SCENE_CSS } from './strip-motion'
import { bubble } from './strip-thought'
import { prunedCss, stylesOf } from './css-prune'
import { paneSvg } from './theme'
import { dressOf } from './tiers'

// A helper agent on its own row of the conversation, under the call that set it to work. One card per agent, in
// parts a person reads as text (transcript.tsx draws them as Text, so they wrap and can be copied): who it is and
// which model thinks how hard for it, what it was asked, what it does now or did, and once it ended, what it found
// (the first sentences of its report). Only
// the crab is a picture, and the picture changes only when the agent's state does (a new kind of work, an end), so
// its one short motion plays once per change and never loops (DESIGN.md §5).

const GRID = { feet: 26 }
const CRAB = { w: 66, h: 44, x: 24, feetPad: 3 }
const THOUGHT_DROP = 7
// The report's first sentences: one when it is already long, two at most.
const REPORT = { sentences: 2, enough: 120 }
const CODE_WORD = /^[\w-]*$/

// From the one state every surface reads (crew-state.ts): `quiet` is silent, `waiting` waits on something it names;
// neither is ever drawn as live.
export type LineState = 'live' | 'waiting' | 'quiet' | 'done' | 'failed'

/** One piece of work on the card: its words, how many calls in a row it stood for, and how it went. */
export type CardLine = { text: string; count: number; state: LineState }

/** The card's words and its crab. `spec` is its model and thinking level; `task` is empty where the row above already says it. */
/** `isMoving`: its crab plays its work, so it is drawn as a live frame; every other card is a still image. */
export type AgentCard = { name: string; spec: string; task: string; lines: CardLine[]; why: string; result: string; isFailed: boolean; isMoving: boolean; crab: CrabPic }

export type CrabPic = { source: string; alt: string; width: number; height: number }

const wordsOf = (event: ToolEvent): string => event.why || event.plain || event.tool

/** Calls in a row that say the same thing are one line with a count ("×2"), oldest first. */
export function mergedLines(history: readonly ToolEvent[]): Array<{ text: string; count: number; isError: boolean }> {
  const lines: Array<{ text: string; count: number; isError: boolean }> = []
  for (const event of history) {
    const text = wordsOf(event)
    const last = lines.at(-1)
    if (last?.text === text) Object.assign(last, { count: last.count + 1, isError: last.isError || event.isError === true })
    else lines.push({ text, count: 1, isError: event.isError === true })
  }

  return lines
}

// At work: the work before (said as done) and the work now. Ended: only the last work, said as done, and only when
// there is no report to say what came of it.
const restLine = (crew: CrewState, quiet: string): CardLine | undefined => {
  if (crew.kind === 'waiting') return { text: waitWord(crew), count: 1, state: 'waiting' }
  return crew.kind === 'silent' && quiet !== '' ? { text: quiet, count: 1, state: 'quiet' } : undefined
}

// Silent or waiting, its last word is old news: the line says what is known instead, never "thinking".
function linesOf(run: AgentRun, hasResult: boolean, quiet: string): CardLine[] {
  const crew = crewStateOf(run)
  const isOpen = crew.kind === 'working' || crew.kind === 'silent' || crew.kind === 'waiting'
  const lines = workLines(run, hasResult, isOpen)
  const now = restLine(crew, quiet)
  if (now === undefined) return lines
  return [...(lines.at(-1)?.state === 'live' ? lines.slice(0, -1) : lines), now]
}

function workLines(run: AgentRun, hasResult: boolean, isOpen: boolean): CardLine[] {
  const merged = mergedLines(run.history ?? [])
  const done = (line: (typeof merged)[number]): CardLine => ({ text: doneOf(line.text, plainLang()), count: line.count, state: line.isError ? 'failed' : 'done' })
  if (!isOpen) return hasResult ? [] : merged.slice(-1).map(done)
  const now = merged.at(-1)
  if (now === undefined) return [{ text: run.lastPlain || t().rowDoing[run.lastKind ?? 'other'], count: 1, state: 'live' }]
  const before = merged.at(-2)

  return [...(before === undefined ? [] : [done(before)]), { text: now.text, count: now.count, state: 'live' }]
}

// Why it is doing this: the sentence it wrote before the call, else its own note on its step, else its part of the
// plan, said once for a run of helpers on the same step (`isPlanSaid`: the row above already said it).
function whyOf(run: AgentRun, isPlanSaid: boolean): string {
  if (crewStateOf(run).kind !== 'working') return ''
  const because = run.history?.at(-1)?.because
  if (because) return because
  if (run.stepNote) return run.stepTotal ? `${t().rowStep(run.stepDone ?? 0, run.stepTotal)}: ${run.stepNote}` : run.stepNote

  return run.planStep === undefined || isPlanSaid ? '' : t().rowPlan(run.planStep.at, run.planStep.of, run.planStep.subject)
}

// A report in markdown, as prose: no headings, emphasis, code marks, link targets, table bars or list bullets. Only
// paired marks go, so a name like MAX_RUNS or "3 * 4" keeps its own. A list item or a table row ends a sentence: it
// is marked with ITEM where its line began.
const ITEM = '\u241E'
const prose = (text: string): string =>
  text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s*\|?[\s:|-]*-[\s:|-]*\|?\s*$/gm, '')
    // A numbered item written in bold ("**1. Why**") is an item too, not a "1." sentence: its opening mark goes first.
    .replace(/^(\s*)\*\*(?=\d+[.)]\s)/gm, '$1')
    .replace(/^\s*([-*+]|\d+[.)]|\|)\s+|^\s*\|/gm, ITEM)
    .replace(/^\s*(#+|>)\s*/gm, '')
    .replace(/\*\*|`/g, '')
    .replace(/(?<!\w)__(?=\S)(.+?)(?<=\S)__(?![\w.])/g, '$1')
    .replace(/(?<![\w*])\*(?=\S)|(?<=\S)\*(?![\w*])/g, '')
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/**
 * The first sentences of a report: one when it is already long, two at most. A sentence ends at . ! ? followed by
 * a space, so a file name ("row-crab.ts") or a version ("2.1.335") never splits one; a list item is a sentence too.
 */
export function firstSentences(report: string): string {
  const sentences = prose(report).split(new RegExp(`(?<=[.!?…])\\s+|\\s*${ITEM}\\s*`, 'u')).filter(Boolean)
  let said = ''
  for (const sentence of sentences.slice(0, REPORT.sentences)) {
    if (said.length >= REPORT.enough) break
    said = said === '' ? sentence : `${said} ${sentence}`
  }

  return said
}

function resultOf(run: AgentRun): string {
  const kind = crewStateOf(run).kind
  // One that answered and waits on its own work has its answer to show already.
  if (kind === 'done') return run.answer ? firstSentences(run.answer) : t().rowEnded.done
  if (kind === 'waiting' && run.status === 'done') return run.answer ? firstSentences(run.answer) : ''
  if (kind === 'ended') return t().rowEnded.gone
  // The person's stop is no failure (the Agents page counts them apart). A code word ("error", "max_turns") is the
  // engine's, not the person's: only a sentence is said after "failed".
  if (kind === 'stopped') return t().rowEnded.stopped
  if (kind !== 'failed') return ''
  const reason = CODE_WORD.test(run.endReason ?? '') ? '' : run.endReason

  return reason ? `${t().rowEnded.failed}: ${reason}` : t().rowEnded.failed
}

// `thought` empty: no bubble, for a crab at rest.
type Stand = { thought: string; kind?: WorkKind; arrival: string }

// The crab with its bubble. `arrival` is how it got there (born, a hop to new work); `kind` its small move while it
// works. Each motion has a group of its own: a CSS transform would replace a group's own. `once` caps every loop
// inside at two turns, so the crab comes to rest after showing what it does.
function crabAt(run: AgentRun, stand: Stand): string {
  const isWalking = stand.kind === 'edit' || stand.kind === 'run' || stand.kind === 'test' || stand.kind === 'save'
  const body = crab(0, -GRID.feet, { ...dressOf(run), look: lookOf(run), isWalking, isBusy: stand.kind !== undefined })
  const thought = stand.thought === '' ? '' : `<g transform="translate(0,${THOUGHT_DROP})">${bubble(stand.thought)}</g>`
  const who = `<g class="lift"><g class="wig"><g class="${isWalking || stand.kind === undefined ? '' : 'br'}">${body}</g></g>${thought}</g>`
  const moving = `<g class="once${stand.kind === undefined ? '' : ` mv-${stand.kind}`}">${who}</g>`

  return `<g transform="translate(${CRAB.x},${CRAB.h - CRAB.feetPad})"><g class="${stand.arrival}">${moving}</g></g>`
}

/**
 * The crab alone, drawn from the agent's state and nothing else: its look, the kind of work, and whether it is at
 * work, new, or ended. Words never go in, so the frame is redrawn (and its motion played) only when that changes.
 */
export type Pose = { quiet?: string; isStill?: boolean }

// The card's whole drawing with only the styles its own markup uses (css-prune.ts); the same drawing is cut once.
const SOURCES = new Map<string, string>()
const SOURCES_MAX = 64

function sourceOf(body: string): string {
  const known = SOURCES.get(body)
  if (known !== undefined) return known
  const css = prunedCss(stylesOf(paneSvg(CRAB.w, CRAB.h, SCENE_CSS + ROW_CSS)), body)
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${CRAB.w}" height="${CRAB.h}" viewBox="0 0 ${CRAB.w} ${CRAB.h}"><style>${css}</style>${body}</svg>`
  if (SOURCES.size >= SOURCES_MAX) SOURCES.delete(SOURCES.keys().next().value ?? '')
  SOURCES.set(body, source)
  return source
}

/** `pose.quiet`: how long it has been silent; `pose.isStill`: at work, but one of too many to all move at once. */
// What the crab's picture says it is doing, for a reader that cannot see it.
const saidOf = (crew: CrewState, kind: WorkKind, quiet: string): string => {
  const ended = t().rowEnded
  const words: Record<CrewState['kind'], string> = { working: t().rowDoing[kind], waiting: waitWord(crew), silent: quiet || t().rowDoing[kind], done: ended.done, stopped: ended.stopped, failed: ended.failed, ended: ended.gone }
  return words[crew.kind]
}

export function crabPic(run: AgentRun, pose: Pose = {}): CrabPic {
  const quiet = pose.quiet ?? ''
  const crew = crewStateOf(run)
  const isAtWork = crew.kind === 'working' && pose.isStill !== true
  const kind = run.lastKind ?? 'other'
  const isNew = (run.history ?? []).length <= 1
  const stand: Stand = isAtWork ? { thought: thoughtOf(kind), kind, arrival: isNew ? 'born' : 'hop' } : { thought: '', arrival: '' }
  const body = `<g class="who"><rect width="${CRAB.w}" height="${CRAB.h}" fill="transparent"/>${crabAt(run, stand)}</g>`
  const said = saidOf(crew, kind, quiet)

  return { source: sourceOf(body), alt: [lookOf(run).name, tradeWord(run), said].filter(Boolean).join(' · '), width: CRAB.w, height: CRAB.h }
}

/**
 * An agent's card. `isTaskSaid`: the row above is the call that started it, which already says its task. `at`: the
 * clock, only to word how long a silent helper has been silent; whether it is silent is its stored state's to say.
 */
export function agentCard(run: AgentRun, opts: { isPlanSaid?: boolean; isTaskSaid?: boolean; at?: number; isStill?: boolean } = {}): AgentCard {
  const result = resultOf(run)
  const quiet = (opts.at === undefined ? null : stuckOf(run, opts.at))?.reason ?? ''

  return {
    name: lookOf(run).name,
    // A courier's own Claude model is not its outside worker's: the worker's model and thinking level stand here.
    spec: run.outside ? (outsideWords(run, t())?.spec ?? '') : modelLine(run),
    task: opts.isTaskSaid === true ? '' : run.description,
    lines: linesOf(run, result !== '' && run.status === 'done' && run.answer !== undefined, quiet),
    why: whyOf(run, opts.isPlanSaid === true),
    result,
    isFailed: crewStateOf(run).kind === 'failed' || crewStateOf(run).kind === 'stopped',
    isMoving: crewStateOf(run).kind === 'working' && opts.isStill !== true,
    crab: crabPic(run, { quiet, isStill: opts.isStill }),
  }
}

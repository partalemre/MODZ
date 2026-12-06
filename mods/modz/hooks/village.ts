// The village: with the world asked for (`/skin world on`, desktop), the top of the hub is a strip of the same land
// the session's strip stands on, one crab per chat of this project. Each stands along it as far as its plan has got
// (no plan: at the start), walks while its chat works and stands while it rests; hovering a crab says its chat, its
// state and its step in words. savvy-progress' own pure drawing is used, as on the Agents page (pages/agents.tsx).
// Nothing here ticks: the clock comes in whole minutes, so the same facts give the same source and the app keeps its
// frame. The land's sway and twinkle are left out, so a resting village is a still picture (rule D).
import { crab } from '../../savvy-progress/hooks/crabs'
import type { CrabOptions } from '../../savvy-progress/hooks/crabs'
import { isWorking } from '../../savvy-progress/hooks/crew-state'
import { lookAt, lookOf } from '../../savvy-progress/hooks/identity'
import { CARD_CSS, CARD_DEFS, cardSvg, hopCss, hoverPair } from '../../savvy-progress/hooks/strip-card'
import type { CardLine } from '../../savvy-progress/hooks/strip-card'
import { groundY, landOf } from '../../savvy-progress/hooks/strip-land'
import { skyOf } from '../../savvy-progress/hooks/sun'
import { FONT, paneSvg } from '../../savvy-progress/hooks/theme'
import { dressOf } from '../../savvy-progress/hooks/tiers'
import { hubWords } from './words'

export type ChatState = 'working' | 'waiting' | 'idle'
/** What a chat's crab wears: this chat's as on its strip, another chat's everyday outfit in its own colours (rule G). */
export type Dress = Pick<CrabOptions, 'costume' | 'accent' | 'look'>
/** `step`: the plan's step under way, counted from 1, when the chat has a plan. */
export type VillageChat = { id: string; title: string; state: ChatState; done: number; total: number; step: { at: number; subject: string } | null; isMain: boolean; dress: Dress }
export type VillageFacts = { width: number; now: number; chats: readonly VillageChat[] }
export type Banner = { source: string; alt: string; width: number; height: number }
/** savvy-progress' and plan-steps' values as the hub reads them: anything not in their shape is left out. */
export type Kept = { self: unknown; agents: unknown; chats: unknown; tasks: unknown }

export const BANNER_H = 72
// The land is drawn for the strip's 120 px; the banner shows the band from just above the hills to the ground's fade.
const TOP = 38
const MAX_CRABS = 6
const PAD = 14
const CRAB = { w: 30, feet: 26, scale: 1 }
const GAP = CRAB.w + 2
const HIT = { halfW: 16, halfH: 15 }
// "+N" sits in the sky at the top right, over the crabs' heads.
const MORE = { size: 11, top: 17 }
const RADIUS = 10
const STATES: readonly ChatState[] = ['working', 'waiting', 'idle']
const SCHEME = '<style>:root{color-scheme:light dark}</style>'
// As the catalog pane measures it (pane.tsx): about 9 px a column; the hub's tree pads one column on each side.
const PX_PER_COLUMN = 9
const PADDING_COLUMNS = 2
const WIDTH = { min: 320, max: 900 }

/** The banner's width in px for a pane `columns` wide. */
export const villageWidth = (columns: number): number => Math.max(WIDTH.min, Math.min(WIDTH.max, (columns - PADDING_COLUMNS) * PX_PER_COLUMN))

type Obj = Record<string, unknown>
const objOf = (value: unknown): Obj | null => (typeof value === 'object' && value !== null ? (value as Obj) : null)
const textOf = (value: unknown): string => (typeof value === 'string' ? value : '')
const listOf = (value: unknown): Obj[] => (Array.isArray(value) ? value.flatMap(one => objOf(one) ?? []) as Obj[] : [])

// The plan as plan-steps keeps it: how many steps are done, and the one the chat stands at (as the strip counts it).
function planOf(tasks: unknown): Pick<VillageChat, 'done' | 'total' | 'step'> {
  const steps = listOf(tasks).filter(step => typeof step.subject === 'string' && typeof step.status === 'string')
  const done = steps.filter(step => step.status === 'completed').length
  const current = steps.findIndex(step => step.status === 'in_progress')
  const at = current >= 0 ? current : steps.findIndex(step => step.status !== 'completed')
  const index = at >= 0 ? at : steps.length - 1
  const step = steps[index]

  return { done, total: steps.length, step: step === undefined ? null : { at: index + 1, subject: textOf(step.subject) } }
}

// savvy-progress' run as its own functions take it; its types file would bring its view of every mod's state.
type Run = Parameters<typeof isWorking>[0] & Parameters<typeof dressOf>[0]

// This chat's state as savvy-progress tells the others, else whether its own loop is at work.
function stateOf(self: Obj | null, main: Run | undefined): ChatState {
  if (Array.isArray(self?.asks) && self.asks.length > 0) return 'waiting'
  const isAtWork = self === null ? main !== undefined && isWorking(main) : self.isWorking === true

  return isAtWork ? 'working' : 'idle'
}

// This chat, dressed as its strip dresses it: its loop's job and look, or the resting crab's (strip-scene `leadDress`).
function mainOf(kept: Kept): VillageChat {
  const self = objOf(kept.self)
  const main = listOf(kept.agents).find(run => run.isMain === true) as Run | undefined
  const dress = main === undefined ? { costume: 'other', look: lookAt(0) } : { ...dressOf(main), look: lookOf(main) }

  return { id: main?.id ?? 'main', title: textOf(self?.title) || hubWords().village.thisChat, state: stateOf(self, main), ...planOf(kept.tasks), isMain: true, dress }
}

/** The chats to draw, this one first; the others of this project as savvy-progress keeps them, with no plan of theirs. */
export function chatsOf(kept: Kept): VillageChat[] {
  const project = textOf(objOf(kept.self)?.project)
  const others = listOf(kept.chats).filter(chat => typeof chat.id === 'string' && STATES.includes(chat.state as ChatState) && (project === '' || chat.project === project))

  return [mainOf(kept), ...others.map(chat => ({ id: textOf(chat.id), title: textOf(chat.title) || hubWords().village.otherChat, state: chat.state as ChatState, done: 0, total: 0, step: null, isMain: false, dress: { costume: 'other', look: lookOf({ id: textOf(chat.id) }) } }))]
}

/**
 * Each crab's x, in the order given: as far along `x0`..`x1` as its plan has got, then nudged apart so no two stand on
 * one another (chats with no plan all start together). Ties keep their order, so this chat stands leftmost.
 */
export function placesOf(progress: readonly number[], span: { x0: number; x1: number }): number[] {
  const order = progress.map((share, i) => ({ i, x: span.x0 + (span.x1 - span.x0) * Math.min(1, Math.max(0, share)) }))
  order.sort((a, b) => a.x - b.x || a.i - b.i)
  order.forEach((one, k) => (one.x = Math.max(one.x, (order[k - 1]?.x ?? -Infinity) + GAP)))
  for (let k = order.length - 1; k >= 0; k -= 1) {
    const one = order[k]
    if (one !== undefined) one.x = Math.max(span.x0, Math.min(one.x, (order[k + 1]?.x ?? span.x1 + GAP) - GAP))
  }

  return progress.map((_, i) => order.find(one => one.i === i)?.x ?? span.x0)
}

const shareOf = (chat: VillageChat): number => (chat.total === 0 ? 0 : chat.done / chat.total)

function cardLines(chat: VillageChat): CardLine[] {
  const words = hubWords().village
  const step = chat.step === null ? [] : [{ text: words.step(chat.step.at, chat.total, chat.step.subject) }]

  return [{ text: chat.title, isBold: true }, { text: words.states[chat.state] }, ...step]
}

type Drawn = { body: string; hover: string }

// One crab standing on the ground at `x`, drawn in the land's coordinates; its hit area and card in the banner's.
function crabAt(chat: VillageChat, opts: { x: number; key: string; width: number }): Drawn {
  const { x, key } = opts
  const body = crab(0, -CRAB.feet, { ...chat.dress, isWalking: chat.state === 'working', scale: CRAB.scale })
  const foot = groundY(x) + 1
  const target = { x, y: foot - TOP - HIT.halfH, ...HIT }
  const card = cardSvg(key, cardLines(chat), target, { width: opts.width, height: BANNER_H })

  return { body: `<g transform="translate(${(x - CRAB.w / 2).toFixed(1)},${foot.toFixed(1)})"><g class="lift lift-${key}">${body}</g></g>`, hover: hoverPair(target, card) }
}

const moreText = (more: number, width: number): string =>
  more <= 0 ? '' : `<text class="m" x="${width - PAD}" y="${MORE.top}" text-anchor="end" font-family="${FONT}" font-size="${MORE.size}" font-weight="600">+${more}</text>`

function altOf(chats: readonly VillageChat[], more: number): string {
  const words = hubWords().village
  const said = chats.map(chat => `${chat.title}: ${words.states[chat.state]}`).join(', ')

  return [words.alt, said, more > 0 ? `+${more}` : ''].filter(Boolean).join(' · ')
}

/** The banner at `width` px for these facts: the same facts give the very same source. */
export function villageSvg(facts: VillageFacts): Banner {
  const { width } = facts
  const shown = facts.chats.slice(0, MAX_CRABS)
  const more = facts.chats.length - shown.length
  const span = { x0: PAD + CRAB.w / 2, x1: width - PAD - CRAB.w / 2 }
  const xs = placesOf(shown.map(shareOf), span)
  const drawn = shown.map((chat, i) => crabAt(chat, { x: xs[i] ?? span.x0, key: `v${i}`, width }))
  const land = landOf(width, skyOf(facts.now, undefined))
  // Others first, this chat last: its crab and its hit area lie on top.
  const order = [...drawn.slice(1), ...drawn.slice(0, 1)]
  const world = `<g transform="translate(0,${-TOP})">${land.open}${land.back}${order.map(one => one.body).join('')}${land.front}${land.close}</g>`
  const clip = `<clipPath id="vw"><rect width="${width}" height="${BANNER_H}" rx="${RADIUS}"/></clipPath>`
  const keys = drawn.map((_, i) => `v${i}`)
  // One group holds the crabs and their hit areas: a hovered area lifts its crab (hopCss) only inside a shared group.
  const body = `${SCHEME}${CARD_CSS}${hopCss(keys)}<defs>${CARD_DEFS}${clip}</defs><g><g clip-path="url(#vw)">${world}${moreText(more, width)}</g>${order.map(one => one.hover).join('')}</g>`

  return { source: paneSvg(width, BANNER_H, body), alt: altOf(shown, more), width, height: BANNER_H }
}

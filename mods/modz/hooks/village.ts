// The village: with the world asked for (`/skin world on`, desktop), the top of the hub is a small view of the shore
// behind the chat (village-shore.ts), one crab per chat of this project. Each stands along it as far as its plan has got
// (no plan: at the start), walks while its chat works and stands while it rests; hovering a crab says its chat, its
// state and its step in words. savvy-progress' own pure drawing is used, as on the Agents page (pages/agents.tsx).
// Nothing here ticks: the clock comes in whole minutes, so the same facts give the same source and the app keeps its
// frame, and a resting village is a still picture (rule D).
import { chatLink } from '../../projects/hooks/chats'
import { planIn, sharedPlanOf } from '../../savvy-progress/hooks/chats'
import { crab } from '../../savvy-progress/hooks/crabs'
import type { CrabOptions } from '../../savvy-progress/hooks/crabs'
import { textWidth } from '../../savvy-progress/hooks/format'
import { dressIn, restingDress } from '../../savvy-progress/hooks/home-dress'
import { CARD_CSS, CARD_DEFS, cardSvg, hopCss, hoverPair } from '../../savvy-progress/hooks/strip-card'
import type { CardLine } from '../../savvy-progress/hooks/strip-card'
import { skyOf, WHERES } from '../../savvy-progress/hooks/sun'
import type { Force, Season, Sky, Where } from '../../savvy-progress/hooks/sun'
import { FONT, paneSvg } from '../../savvy-progress/hooks/theme'
import { elapsedText } from './now'
import { FOOT_Y, shoreOf } from './village-shore'
import { hubWords } from './words'

export type ChatState = 'working' | 'waiting' | 'idle'
/** What a chat's crab wears: this chat's as on its strip, another chat's everyday outfit in its own colours (rule G). */
export type Dress = Pick<CrabOptions, 'costume' | 'accent' | 'look'>
/** A helper agent at work in a chat: its name and what it was sent to do. */
export type Helper = { name: string; title: string }
/** `step`: the plan's step under way, counted from 1, when the chat has a plan; `minutes`: how long in `state`, when
 *  told; `helpers`: its helper agents at work. */
export type VillageChat = { id: string; title: string; state: ChatState; minutes: number | null; done: number; total: number; step: { at: number; subject: string } | null; isMain: boolean; dress: Dress; helpers: Helper[] }
/** `sky`: the sky the backdrop behind the chat shows now (savvy-progress' `sky`), so the banner is a window onto it;
 *  `ground`: skins' `ground`, the look that sky is coloured for, as read (checked here). */
export type VillageFacts = { width: number; now: number; chats: readonly VillageChat[]; sky?: Sky | undefined; ground?: unknown }
export type Counts = { chats: number; working: number; waiting: number }
/** One chat's lines under the banner: the number its crab carries (0: none, a chat alone), in that tag's colour, its
 *  name (`isMain`: followed by a quiet "this chat"), what it is doing, and one line per helper, the rest in `more`.
 *  `link`: what opens another chat in the app; none for this chat, open already, or where the app has no link to it. */
export type VillageRow = { tag: number; color: string; title: string; isMain: boolean; said: string; isWaiting: boolean; helpers: string[]; more: number; link: string | null }
/** `counts`: what the line under the banner says (`countsOf`); `rows`: one line for each crab drawn, none for a chat alone. */
export type Banner = { source: string; alt: string; width: number; height: number; counts: Counts | null; rows: VillageRow[] }
/** savvy-progress' and plan-steps' values as the hub reads them: anything not in their shape is left out. */
export type Kept = { self: unknown; crew: unknown; chats: unknown; tasks: unknown }

export const BANNER_H = 72
const MAX_CRABS = 6
const PAD = 14
const CRAB = { w: 30, feet: 26, scale: 1 }
const GAP = CRAB.w + 2
const HIT = { halfW: 16, halfH: 15 }
// "+N" sits on a small plate at the top right, over the crabs' heads and the palms.
const MORE = { size: 11, top: 8, h: 16, room: 26 }
const RADIUS = 10
// Each crab carries a numbered tag over its head, and the line under the banner that says whose it is starts with
// the same number in the same colour: bright enough for a dark sky, dark enough under the number for a light one.
const TAGS = ['#E58A5F', '#7FB6E8', '#6FC593', '#B19CF3', '#E9B949', '#E07BC0']
const TAG = { w: 12, h: 10, over: 3, size: 8.5, ink: '#1F1E1D' }
// Helper lines under a chat's row at most; the rest are counted.
const ROW_HELPERS_MAX = 3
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
const MINUTE_MS = 60_000
// Whole minutes, or none where the value is not a time (a heartbeat older than the field).
const minutesOf = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : null)

// A plan as a chat tells the others (savvy-progress' heartbeat), or none: the crab then stands at the start.
function placedBy(plan: ReturnType<typeof planIn>): Pick<VillageChat, 'done' | 'total' | 'step'> {
  return plan === undefined ? { done: 0, total: 0, step: null } : { done: plan.done, total: plan.total, step: { at: plan.at, subject: plan.step } }
}

// This chat's key among the village's crabs.
const MAIN_ID = 'main'

// This chat's state as savvy-progress tells the others.
function stateOf(self: Obj | null): ChatState {
  if (Array.isArray(self?.asks) && self.asks.length > 0) return 'waiting'

  return self?.isWorking === true ? 'working' : 'idle'
}

// This chat, dressed as its own scene dresses it and with its helpers at work, as savvy-progress keeps them for the
// village (`village`, written only when it changes): the hub reads no list that moves with every tool call.
function mainOf(kept: Kept, now: number): VillageChat {
  const self = objOf(kept.self)
  const crew = objOf(kept.crew)
  const title = textOf(self?.title)
  const since = self?.since
  const minutes = typeof since === 'number' ? minutesOf((now - since) / MINUTE_MS) : null
  const helpers = listOf(crew?.helpers).map(one => ({ name: textOf(one.name), title: textOf(one.title) }))

  return { id: MAIN_ID, title, state: stateOf(self), minutes, ...placedBy(sharedPlanOf(kept.tasks)), isMain: true, dress: dressIn(crew?.dress, title) ?? restingDress(undefined), helpers }
}

// Another chat as its heartbeat says it, its plan and its crab's dress included: the crab is drawn as that chat's own
// scene draws it. A session older than those fields says none: its crab is the resting one.
const otherOf = (chat: Obj): VillageChat => ({
  id: textOf(chat.id),
  title: textOf(chat.title) || hubWords().village.otherChat,
  state: chat.state as ChatState,
  minutes: minutesOf(chat.minutes),
  ...placedBy(planIn(chat.plan)),
  isMain: false,
  dress: dressIn(chat.dress, textOf(chat.title)) ?? restingDress(undefined),
  helpers: listOf(chat.agents).map(agent => ({ name: textOf(agent.name), title: textOf(agent.title) })),
})

const PHASES: readonly unknown[] = ['dawn', 'day', 'dusk', 'night']
const WEATHERS: readonly unknown[] = ['clear', 'cloudy', 'overcast', 'fog', 'rain', 'snow', 'storm']
const SEASONS: readonly unknown[] = ['spring', 'summer', 'autumn', 'winter']
const FORCES: readonly unknown[] = [0, 1, 2]
const isMoon = (value: unknown): boolean => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < 8

/** The backdrop's sky as savvy-progress keeps it (`sky`), or none where the value is not one. */
export function skyIn(value: unknown): Sky | undefined {
  const sky = objOf(value)
  const at = sky?.at
  if (sky === null || !PHASES.includes(sky.phase) || typeof at !== 'number' || !(at >= 0 && at <= 1)) return undefined
  if (sky.weather !== undefined && !WEATHERS.includes(sky.weather)) return undefined

  // What else it says is taken where it is known: a version that says less, or more, still has its hour and its weather.
  return {
    phase: sky.phase as Sky['phase'],
    at,
    ...(sky.weather === undefined ? {} : { weather: sky.weather as Sky['weather'] }),
    ...(SEASONS.includes(sky.season) ? { season: sky.season as Season } : {}),
    ...((WHERES as readonly unknown[]).includes(sky.where) ? { where: sky.where as Where } : {}),
    ...(FORCES.includes(sky.force) ? { force: sky.force as Force } : {}),
    ...(isMoon(sky.moon) ? { moon: sky.moon as number } : {}),
    ...(typeof sky.isWhite === 'boolean' ? { isWhite: sky.isWhite } : {}),
  }
}

/** The chats to draw, this one first; the others of this project as savvy-progress keeps them, waiting ones first. */
export function chatsOf(kept: Kept, now: number): VillageChat[] {
  const project = textOf(objOf(kept.self)?.project)
  const others = listOf(kept.chats).filter(chat => typeof chat.id === 'string' && STATES.includes(chat.state as ChatState) && (project === '' || chat.project === project))

  return [mainOf(kept, now), ...others.map(otherOf)]
}

/** What the line under the banner counts, over every chat (the hidden "+N" too); none for this chat alone. */
export function countsOf(chats: readonly VillageChat[]): Counts | null {
  if (chats.length < 2) return null

  return { chats: chats.length, working: chats.filter(chat => chat.state === 'working').length, waiting: chats.filter(chat => chat.state === 'waiting').length }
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

// What the chat is doing and for how long, on one line: a fourth line would not fit the banner's height.
const stateLine = (chat: VillageChat): string =>
  chat.minutes === null ? hubWords().village.states[chat.state] : `${hubWords().village.states[chat.state]} · ${elapsedText(chat.minutes * MINUTE_MS)}`

// This chat is called what it is, with its first words beside it when it has any.
const nameOf = (chat: VillageChat): string => {
  const words = hubWords().village
  if (!chat.isMain) return chat.title

  return chat.title === '' ? words.thisChat : words.thisChatNamed(chat.title)
}

/** A chat's lines under the banner: its name, what it is doing and for how long with its step, its helpers at work. */
export function rowOf(chat: VillageChat, tag: number): VillageRow {
  const words = hubWords().village
  const step = chat.step === null ? [] : [words.step(chat.step.at, chat.total, chat.step.subject)]
  const helpers = chat.helpers.slice(0, ROW_HELPERS_MAX).map(helper => words.helperLine(helper.name, helper.title))
  // This chat with no name yet is called what it is, and then needs no "this chat" after it.
  const isUnnamed = chat.isMain && chat.title === ''
  const title = isUnnamed ? words.thisChat : chat.title

  return { tag, color: tag > 0 ? TAGS[(tag - 1) % TAGS.length] ?? '' : '', title, isMain: chat.isMain && !isUnnamed, said: [stateLine(chat), ...step].join(' · '), isWaiting: chat.state === 'waiting', helpers, more: chat.helpers.length - helpers.length, link: chat.isMain ? null : chatLink(chat.id) }
}

// Rows say whose crab is whose, and who helps each chat: a chat alone gets its row only for its helpers, untagged.
function rowsOf(shown: readonly VillageChat[]): VillageRow[] {
  const isCrowd = shown.length > 1
  if (!isCrowd && shown.every(chat => chat.helpers.length === 0)) return []

  return shown.map((chat, i) => rowOf(chat, isCrowd ? i + 1 : 0))
}

// The numbered tag over a crab's head, in the crab's own coordinates.
const tagMark = (tag: number): string => {
  const top = -CRAB.feet - TAG.over - TAG.h

  return `<g transform="translate(${CRAB.w / 2},${top})"><rect x="${-TAG.w / 2}" width="${TAG.w}" height="${TAG.h}" rx="3" fill="${TAGS[(tag - 1) % TAGS.length]}"/><text y="${TAG.h - 2.2}" text-anchor="middle" font-family="${FONT}" font-size="${TAG.size}" font-weight="700" fill="${TAG.ink}">${tag}</text></g>`
}

// A chat that waits says so first, in the waiting colour: it is what the person can do something about.
function cardLines(chat: VillageChat): CardLine[] {
  const words = hubWords().village
  const step = chat.step === null ? [] : [{ text: words.step(chat.step.at, chat.total, chat.step.subject) }]
  const title = nameOf(chat)
  const head = chat.state === 'waiting' ? [{ text: stateLine(chat), isBold: true, tone: 'f-warn' }, { text: title }] : [{ text: title, isBold: true }, { text: stateLine(chat) }]

  return [...head, ...step]
}

// A small speech balloon with "!" over a waiting crab's head, in the crab's own coordinates. It holds still: waiting is
// a state, not work going on (rule D), and the balloon alone, not a pulse, is what draws the eye.
// Filled in the waiting colour with the "!" cut out in the card's ground, so it reads over light and dark skies alike.
const waitMark = (lift: number): string => `<g class="wait" transform="translate(${CRAB.w / 2},${-CRAB.feet - 3 - lift})"><path class="f-warn" d="M-6.5 -15.5h13a3.5 3.5 0 0 1 3.5 3.5v6a3.5 3.5 0 0 1-3.5 3.5h-4l-2.5 2.5l-2.5-2.5h-4a3.5 3.5 0 0 1-3.5-3.5v-6a3.5 3.5 0 0 1 3.5-3.5z"/><rect class="cbg" style="stroke:none" x="-1.1" y="-13.4" width="2.2" height="6" rx="1.1"/><circle class="cbg" style="stroke:none" cx="0" cy="-4.9" r="1.2"/></g>`

type Drawn = { body: string; hover: string }

// One crab standing on the ground at `x`, its shadow on the sand, and its hit area and card.
function crabAt(chat: VillageChat, opts: { x: number; key: string; width: number; tag: number }): Drawn {
  const { x, key } = opts
  // A tag over the head only where there is more than one crab to tell apart (`tag` 0: none); a balloon goes over it.
  const tagged = opts.tag > 0 ? tagMark(opts.tag) : ''
  const mark = tagged + (chat.state === 'waiting' ? waitMark(opts.tag > 0 ? TAG.h + TAG.over : 0) : '')
  const body = crab(0, -CRAB.feet, { ...chat.dress, isWalking: chat.state === 'working', scale: CRAB.scale }) + mark
  const target = { x, y: FOOT_Y - HIT.halfH, ...HIT }
  const card = cardSvg(key, cardLines(chat), target, { width: opts.width, height: BANNER_H })

  return { body: `<g transform="translate(${(x - CRAB.w / 2).toFixed(1)},${FOOT_Y.toFixed(1)})"><g class="lift lift-${key}">${body}</g></g>`, hover: hoverPair(target, card) }
}

const moreText = (more: number, width: number): string => {
  if (more <= 0) return ''
  const text = `+${more}`
  const w = Math.ceil(textWidth(text, MORE.size)) + 10

  return `<rect class="cbg" x="${width - 8 - w}" y="${MORE.top}" width="${w}" height="${MORE.h}" rx="5"/><text class="ct" x="${width - 8 - w / 2}" y="${MORE.top + 12}" text-anchor="middle" font-family="${FONT}" font-size="${MORE.size}" font-weight="600">${text}</text>`
}

function altOf(chats: readonly VillageChat[], more: number): string {
  const words = hubWords().village
  const said = chats.map(chat => `${nameOf(chat)}: ${words.states[chat.state]}`).join(', ')

  return [words.alt, said, more > 0 ? `+${more}` : ''].filter(Boolean).join(' · ')
}

// The markup fills whatever frame the app gives it, scaled by its viewBox. With a fixed width wider than the pane the
// app shrank the frame, and in the real app (2026-12-07) each crab's hover then lay about 40 pt right of the crab.
// Scaled inside the svg itself, the drawing and its hover areas can never part.
const fitted = (source: string, width: number): string => source.replace(` width="${width}" height="${BANNER_H}" `, ' width="100%" ')

/** The banner at `width` px for these facts: the same facts give the very same source. */
export function villageSvg(facts: VillageFacts): Banner {
  const { width } = facts
  const shown = facts.chats.slice(0, MAX_CRABS)
  const more = facts.chats.length - shown.length
  // With "+N" said, its corner is kept clear: a crab far along (and its balloon) would stand under it.
  const span = { x0: PAD + CRAB.w / 2, x1: width - PAD - CRAB.w / 2 - (more > 0 ? MORE.room : 0) }
  const xs = placesOf(shown.map(shareOf), span)
  const isCrowd = shown.length > 1
  const drawn = shown.map((chat, i) => crabAt(chat, { x: xs[i] ?? span.x0, key: `v${i}`, width, tag: isCrowd ? i + 1 : 0 }))
  const sky = facts.sky ?? skyOf(facts.now, undefined)
  const shore = shoreOf({ width, height: BANNER_H, sky, ground: facts.ground, isWorking: facts.chats.some(chat => chat.state === 'working') })
  // Under the crabs, which hop when pointed at: a shadow stays on the sand.
  const shadows = `<g class="b-root">${xs.map(x => `<ellipse class="f-sand2" cx="${x.toFixed(1)}" cy="${FOOT_Y}" rx="13" ry="2"/>`).join('')}</g>`
  // Others first, this chat last: its crab and its hit area lie on top.
  const order = [...drawn.slice(1), ...drawn.slice(0, 1)]
  const world = `${shore.back}${shadows}${order.map(one => one.body).join('')}${shore.front}`
  const clip = `<clipPath id="vw"><rect width="${width}" height="${BANNER_H}" rx="${RADIUS}"/></clipPath>`
  const keys = drawn.map((_, i) => `v${i}`)
  // One group holds the crabs and their hit areas: a hovered area lifts its crab (hopCss) only inside a shared group.
  const body = `${SCHEME}${CARD_CSS}${hopCss(keys)}<defs>${CARD_DEFS}${clip}</defs><g><g clip-path="url(#vw)">${world}${moreText(more, width)}</g>${order.map(one => one.hover).join('')}</g>`

  return { source: fitted(paneSvg(width, BANNER_H, body), width), alt: altOf(shown, more), width, height: BANNER_H, counts: countsOf(facts.chats), rows: rowsOf(shown) }
}

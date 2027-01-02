// The hub's model: which panes it lists, how a mod's reported card reads, and what leads the head.
// Pure: no `$`, so the tests and both surfaces share it.
import type { HubAsk, HubCard, HubLine, HubLive, HubMeter, HubProgress, HubTone } from '../types'
import type { Market } from './catalog'
import { ICON_NAMES } from './kit/icons'
import type { IconName } from './kit/icons'
import { arrange, EMPTY_LAYOUT, isHidden } from './layout'
import type { HubLayout } from './layout'
import type { RoleName } from './theme'
import { badgeWord, paneWords } from './words'
import type { Section } from './words'

export type { Section }

// `badge` is a short word beside the title ("Beta"); `isGuest` marks a row a mod the hub does not know named itself.
export type HubEntry = {
  pane: string
  mod: string
  title: string
  icon: IconName
  role: RoleName
  section: Section
  hint: string
  badge: string | null
  isGuest: boolean
}

export const SECTIONS: Section[] = ['work', 'safety', 'meter', 'upkeep']

// The section drawn folded until the person opens it: the hub's own upkeep, seldom needed.
export const FOLDED_SECTION: Section = 'upkeep'

// The catalog is this mod's own second pane, a tab beside the hub.
export const MODS_PANE = 'modz-mods'

// The hub's own side panes: connections to outside tools, and what is installed but unused. Each fills its row with
// a card the hub writes itself, kept under the pane's own id (upkeep.tsx).
export const LINKS_PANE = 'modz-links'
export const WEIGHT_PANE = 'modz-weight'
export const UPDATES_PANE = 'modz-updates'
export const SETTINGS_PANE = 'modz-settings'
export const SIDE_PANES: readonly string[] = [LINKS_PANE, WEIGHT_PANE, UPDATES_PANE, SETTINGS_PANE]

// A blank pane of the hub's that stands in while a person's click on the hub holds the panel (register.tsx: openPane).
export const HOLD_PANE = 'modz-hold'

type EntryBase = Omit<HubEntry, 'title' | 'hint' | 'badge' | 'isGuest'> & { isBeta?: true }

// Daily things first: the work, then what keeps it safe, then usage and settings; the hub's own upkeep last, folded.
const BASES: EntryBase[] = [
  { pane: 'plan', mod: 'plan-steps', icon: 'list', role: 'plan', section: 'work' },
  { pane: 'agents', mod: 'savvy-progress', icon: 'sparkle', role: 'plan', section: 'work' },
  { pane: 'files', mod: 'filetree', icon: 'folder', role: 'read', section: 'work' },
  { pane: 'replay', mod: 'replay-theater', icon: 'rewind', role: 'plan', section: 'work' },
  { pane: 'transceiver', mod: 'transceiver', icon: 'bell', role: 'read', section: 'work', isBeta: true },
  { pane: 'tests', mod: 'test-badge', icon: 'check', role: 'ok', section: 'safety' },
  { pane: 'checkpoints', mod: 'checkpoint', icon: 'bookmark', role: 'ok', section: 'safety' },
  { pane: 'usage', mod: 'hud-pro', icon: 'gauge', role: 'warn', section: 'meter' },
  { pane: 'effort', mod: 'effort-router', icon: 'bolt', role: 'run', section: 'meter' },
  { pane: 'handoff', mod: 'handoff', icon: 'flag', role: 'plan', section: 'meter' },
  { pane: 'skins', mod: 'skins', icon: 'eye', role: 'edit', section: 'meter' },
  { pane: SETTINGS_PANE, mod: 'modz', icon: 'sliders', role: 'read', section: 'meter' },
  { pane: MODS_PANE, mod: 'modz', icon: 'cube', role: 'edit', section: 'upkeep' },
  { pane: LINKS_PANE, mod: LINKS_PANE, icon: 'plug', role: 'read', section: 'upkeep' },
  { pane: WEIGHT_PANE, mod: WEIGHT_PANE, icon: 'trash', role: 'warn', section: 'upkeep' },
  { pane: UPDATES_PANE, mod: UPDATES_PANE, icon: 'layers', role: 'ok', section: 'upkeep' },
]

// The hub's own rows with their title and hint in the interface language, read when drawn.
export const entries = (): HubEntry[] =>
  BASES.map(({ isBeta, ...base }) => ({ ...base, ...paneWords(base.pane), badge: isBeta ? badgeWord() : null, isGuest: false }))

const KNOWN_MODS = new Set(BASES.map(base => base.mod))

// A row for a mod the hub does not list, from what its own card says: a new mod shows up without a change here.
function guestEntry(mod: string, card: HubCard): HubEntry {
  const icon = ICON_NAMES.includes(card.icon as IconName) ? (card.icon as IconName) : 'cube'
  const section = SECTIONS.includes(card.section as Section) ? (card.section as Section) : 'work'

  return { pane: card.pane, mod, title: card.title ?? mod, hint: card.hint ?? '', icon, role: 'edit', section, badge: card.badge ?? null, isGuest: true }
}

export const modsTitle = (): string => paneWords(MODS_PANE).title

const TONES: HubTone[] = ['idle', 'live', 'ok', 'warn', 'bad']
// Words are drawn whole and wrap (DESIGN.md §10.5); the cap only keeps a runaway card from filling the pane.
const DETAIL_MAX = 200
const TITLE_MAX = 32
const BADGE_MAX = 12
// What `$.ui.open` admits as a pane id, so a row's keys stay well formed.
const PANE_ID = /^[\w-]{1,64}$/

const textOf = (value: unknown, max: number): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value.trim().slice(0, max) : undefined

// How many live lines a card may bring, and how long a line's value may be.
const LINES_MAX = 4
const VALUE_MAX = 16

function lineOf(value: unknown): HubLine | null {
  if (typeof value !== 'object' || value === null) return null
  const line = value as Partial<Record<keyof HubLine, unknown>>
  const label = textOf(line.label, DETAIL_MAX)
  if (label === undefined) return null
  const short = textOf(line.value, VALUE_MAX)

  return { label, ...(typeof line.since === 'number' && Number.isFinite(line.since) ? { since: line.since } : {}), ...(short === undefined ? {} : { value: short }) }
}

// A card's live lines as the hub draws them: the well-formed ones, a few at most; none leaves the card without.
function liveOf(value: unknown): HubLive | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const live = value as { lines?: unknown; more?: unknown }
  const lines = (Array.isArray(live.lines) ? live.lines : []).map(lineOf).filter((line): line is HubLine => line !== null).slice(0, LINES_MAX)
  if (lines.length === 0) return undefined

  return typeof live.more === 'number' && Number.isInteger(live.more) && live.more > 0 ? { lines, more: live.more } : { lines }
}

// How far a plan has got, or nothing when the numbers cannot be steps of one.
function progressOf(value: unknown): HubProgress | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const { done, total } = value as { done?: unknown; total?: unknown }
  const isCount = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0

  return isCount(done) && isCount(total) && total > 0 && done <= total ? { done, total } : undefined
}

const METERS_MAX = 3
const METER_TONES: HubMeter['tone'][] = ['idle', 'warn', 'bad']

// The allowances a card brings: the well-formed ones, whole percents; none leaves the card without.
function metersOf(value: unknown): HubMeter[] | undefined {
  const meters = (Array.isArray(value) ? value : []).flatMap((one): HubMeter[] => {
    const { label, left, tone } = (one ?? {}) as Partial<Record<keyof HubMeter, unknown>>
    const name = textOf(label, TITLE_MAX)
    if (name === undefined || typeof left !== 'number' || !Number.isFinite(left)) return []

    return [{ label: name, left: Math.round(Math.min(100, Math.max(0, left))), tone: METER_TONES.includes(tone as HubMeter['tone']) ? (tone as HubMeter['tone']) : 'idle' }]
  })

  return meters.length === 0 ? undefined : meters.slice(0, METERS_MAX)
}

function requestOf(value: unknown): HubAsk | undefined {
  const { label, text, act, note, isBusy } = (value ?? {}) as Partial<Record<keyof HubAsk, unknown>>
  const [named, said, asked, why] = [textOf(label, TITLE_MAX), textOf(text, DETAIL_MAX), textOf(act, TITLE_MAX), textOf(note, DETAIL_MAX)]
  if (named === undefined || (said === undefined && asked === undefined)) return undefined

  return { label: named, ...(said === undefined ? { act: asked } : { text: said }), ...(why === undefined ? {} : { note: why }), ...(isBusy === true ? { isBusy: true as const } : {}) }
}

// A card as another mod wrote it: anything malformed is dropped rather than drawn; a row's own words are kept short.
export function cardOf(value: unknown): HubCard | null {
  if (typeof value !== 'object' || value === null) return null
  const card = value as Partial<Record<keyof HubCard, unknown>>
  if (typeof card.pane !== 'string' || !PANE_ID.test(card.pane) || typeof card.detail !== 'string' || !TONES.includes(card.tone as HubTone)) return null
  const own = {
    title: textOf(card.title, TITLE_MAX),
    hint: textOf(card.hint, DETAIL_MAX),
    icon: textOf(card.icon, TITLE_MAX),
    section: SECTIONS.includes(card.section as Section) ? (card.section as Section) : undefined,
    badge: textOf(card.badge, BADGE_MAX),
    live: liveOf(card.live),
    progress: progressOf(card.progress),
    meters: metersOf(card.meters),
    ask: requestOf(card.ask),
    isBandOnly: card.isBandOnly === true ? (true as const) : undefined,
  }
  const named = Object.fromEntries(Object.entries(own).filter(([, v]) => v !== undefined))

  return { pane: card.pane, detail: card.detail.slice(0, DETAIL_MAX), tone: card.tone as HubTone, at: Number(card.at) || 0, ...named }
}

export const ROLE_OF_TONE: Record<HubTone, RoleName | null> = { idle: null, live: 'run', ok: 'ok', warn: 'warn', bad: 'danger' }

const RANK: Record<HubTone, number> = { bad: 4, warn: 3, live: 2, ok: 1, idle: 0 }

export type HubRow = { entry: HubEntry; card: HubCard | null; hotkey: string | null }

// What the catalog says of a mod: on (or not said), switched off, or not listed at all.
export type Presence = 'listed' | 'off' | 'unlisted'

export function presenceOf(market: Market): (mod: string) => Presence {
  const listed = new Map(market.mods.map(mod => [mod.name, mod.isEnabled]))

  return name => {
    const isEnabled = listed.get(name)
    if (isEnabled === false) return 'off'

    // A mod nobody says is on (a marketplace install lists every mod, installed or not) shows once it reports.
    return isEnabled === true ? 'listed' : 'unlisted'
  }
}

// The meter mods hud-pro's Usage pane hosts while it runs: each draws its section there and has no row of its own.
const HOSTED_IN_USAGE = new Set(['session-budget', 'cache-tax', 'effort-router'])

// hud-pro says it hosts under `{ plugin: 'hud-pro', key: 'host' }`; a hosted mod then reads as switched off to the
// rows, whether or not a card of its own is still around.
export const withHosted = (presence: (mod: string) => Presence, isHosting: boolean) => (mod: string): Presence =>
  isHosting && HOSTED_IN_USAGE.has(mod) ? 'off' : presence(mod)

// A mod with no pane has nothing to open, so its row is there only while it has something to say.
const isSilentBand = (card: HubCard): boolean => card.isBandOnly === true && card.detail === ''

// The terminal's row hotkeys: the digits in keyboard order, so a tenth row still gets one.
export const HOTKEYS = '1234567890'

// A pane belongs to one mod, so only that mod's own card fills its row: a card left behind by a
// removed mod (or another mod claiming the pane) is never drawn. The catalog is always offered; a
// mod the catalog does not list (Transceiver, a mod from elsewhere, or an unreadable catalog) shows once it
// reports, and a mod the hub does not know at all gets a row of its own from its card.
function candidates(cards: Record<string, HubCard>, presence: (mod: string) => Presence): Array<Omit<HubRow, 'hotkey'>> {
  const own = (entry: HubEntry) => {
    const card = cards[entry.mod]

    return card !== undefined && card.pane === entry.pane ? card : null
  }
  const known = entries().filter(entry => {
    const state = presence(entry.mod)

    return entry.pane === MODS_PANE || state === 'listed' || (state === 'unlisted' && own(entry) !== null)
  })
  const taken = new Set(entries().map(entry => entry.pane))
  // Two unknown mods naming one pane would draw two rows with one press key; the first keeps it.
  const guests: HubEntry[] = []
  for (const [mod, card] of Object.entries(cards)) {
    if (mod === 'modz' || KNOWN_MODS.has(mod) || presence(mod) === 'off' || taken.has(card.pane) || isSilentBand(card)) continue
    taken.add(card.pane)
    guests.push(guestEntry(mod, card))
  }

  return [...known, ...guests].map(entry => ({ entry, card: own(entry) }))
}

const panedOf = <T extends { entry: HubEntry }>(rows: T[]) => rows.map(row => ({ ...row, pane: row.entry.pane }))

// The rows the hub draws, in the person's order with the rows they hid left out; the digits follow what is drawn.
export function rowsOf(cards: Record<string, HubCard>, presence: (mod: string) => Presence, layout: HubLayout = EMPTY_LAYOUT): HubRow[] {
  const shown = arrange(panedOf(candidates(cards, presence)), layout).filter(row => !isHidden(layout, row.pane))

  return shown.map(({ entry, card }, i) => ({ entry, card, hotkey: HOTKEYS[i] ?? null }))
}

// The rows with the one whose mod did not put its pane up saying so, in the failing tone, in place of its own line.
export function withUnanswered(rows: HubRow[], pane: string | null, detail: string): HubRow[] {
  return rows.map(row => (row.entry.pane === pane ? { ...row, card: { pane: row.entry.pane, detail, tone: 'bad', at: 0 } } : row))
}

// The rows the person hid, offered back while they customize the hub.
export function hiddenRowsOf(cards: Record<string, HubCard>, presence: (mod: string) => Presence, layout: HubLayout): HubRow[] {
  return candidates(cards, presence)
    .filter(row => isHidden(layout, row.entry.pane))
    .map(({ entry, card }) => ({ entry, card, hotkey: null }))
}

export type Focus = { row: HubRow; tone: HubTone }

// What leads the head: the most pressing card (a failure, then a warning, then live work), newest first.
export function focusOf(rows: HubRow[]): Focus | null {
  const ranked = rows
    .filter(row => row.card !== null && row.card.detail !== '' && RANK[row.card.tone] >= RANK.live)
    .sort((a, b) => RANK[b.card!.tone] - RANK[a.card!.tone] || b.card!.at - a.card!.at)
  const top = ranked[0]

  return top === undefined || top.card === null ? null : { row: top, tone: top.card.tone }
}

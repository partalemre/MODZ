// What the hub draws, put together from what register.tsx read. Pure: no `$`, so both draws and the tests share it.
import type { HubCard } from '../types'
import type { Market } from './catalog'
import { starterOf } from './guide'
import { FOLDED_SECTION, HOTKEYS, focusOf, hiddenRowsOf, presenceOf, rowsOf, withHosted, withUnanswered } from './hub'
import { groupsOf, nowRows } from './hub-pane'
import type { HubView } from './hub-pane'
import type { HubRow } from './hub'
import type { HubLayout } from './layout'
import { leadOf, turnOf } from './lead'
import { nowOf } from './now'
import type { PageFileRefs } from './pages/file-refs'
import { endedLine } from './recent'
import type { Recent } from './recent'
import { hubWords } from './words'

// `unanswered`: the pane of a row whose mod did not put it up; `now`: the time the running lines are told against;
// `isUsageHosting`: hud-pro's Usage pane hosts the other meter mods, which then have no row (hub.ts withHosted);
// `self`: what savvy-progress says of this chat (lead.ts turnOf); `isIntroDue`: the first-time card was never read;
// `recent`: what came of the person's last request, `files`: its files' cards and the press that opens one.
export type Parts = { market: Market; cards: Record<string, HubCard>; layout: HubLayout; isEditing: boolean; unanswered: string | null; now: number; isUsageHosting: boolean; hasUpdate?: boolean; isUpkeepOpen?: boolean; self?: unknown; isIntroDue?: boolean; recent?: Recent | null; files?: PageFileRefs }

// Where and how it is drawn, and what its presses do.
export type Frame = Pick<HubView, 'surface' | 'columns' | 'theme' | 'actions' | 'village'>

const PLAN_PANE = 'plan'

// The head says something only when it matters: a catalog that could not be read, or a new version out.
function metaOf(market: Market, hasUpdate: boolean): string {
  if (market.mods.length === 0) return hubWords().unreadable

  return hasUpdate ? hubWords().updateReady : ''
}

// The rows the catalog and the mods' cards give, in the person's arrangement, with what leads lifted to "Now".
export function viewOf(parts: Parts, frame: Frame): HubView {
  const presence = withHosted(presenceOf(parts.market), parts.isUsageHosting)
  const rows = withUnanswered(rowsOf(parts.cards, presence, parts.layout), parts.unanswered, hubWords().noAnswer)
  const hidden = hiddenRowsOf(parts.cards, presence, parts.layout)

  const now = nowOf(rows, parts.now)
  const plan = rows.find(row => row.entry.pane === PLAN_PANE)?.card ?? null

  const turn = turnOf(parts.self)
  const isWorking = turn?.isWorking === true
  const recent = isWorking ? null : (parts.recent ?? null)
  const ended = recent === null ? '' : endedLine(recent, parts.now)

  const view = { recent, ...(parts.files ? { files: parts.files } : {}), isWorking, rows, hidden, focus: focusOf(rows), now, lead: leadOf({ now, plan, turn, elsewhere: frame.village?.counts?.waiting ?? 0, ended }), isIntroDue: parts.isIntroDue === true, starter: starterOf(parts.market), meta: metaOf(parts.market, parts.hasUpdate === true), isEditing: parts.isEditing, isUpkeepOpen: parts.isUpkeepOpen === true, ...frame }

  return withDigits(view)
}

// The terminal's digits follow what is drawn, top to bottom: the rows lifted to "Now", then each section's rows, a
// folded section's rows taking none (they are not drawn, so their digit would do nothing).
function withDigits(view: HubView): HubView {
  const isShut = (key: string) => key === FOLDED_SECTION && !view.isUpkeepOpen && !view.isEditing
  const order = [...nowRows(view).map(item => item.row), ...groupsOf(view).filter(group => !group.isHiddenGroup && !isShut(group.key)).flatMap(group => group.rows)].map(row => row.entry.pane)
  const digit = (row: HubRow): HubRow => ({ ...row, hotkey: HOTKEYS[order.indexOf(row.entry.pane)] ?? null })

  return { ...view, rows: view.rows.map(digit), now: view.now.map(item => ({ ...item, row: digit(item.row) })) }
}

// The hub when its drawing threw: the same rows under the same keys, in the catalog's own order and as plain
// elements, so every row stays pressable (its press handle goes by its key) and the way to each pane is kept.
export function plainViewOf(parts: Pick<Parts, 'market' | 'cards' | 'isUsageHosting'>, frame: Frame): HubView {
  const rows = rowsOf(parts.cards, withHosted(presenceOf(parts.market), parts.isUsageHosting))

  return { rows, hidden: [], focus: null, now: [], lead: leadOf({ now: [], plan: null, turn: null }), isIntroDue: false, starter: null, meta: hubWords().plain, isEditing: false, isUpkeepOpen: true, ...frame, surface: 'plain', theme: 'auto' }
}

// The hub's own panes in the one panel (DESIGN.md §9): the hub, its catalog and its two side panes take turns, the
// one asked for shown and the rest closed. Apart from register.tsx so upkeep.tsx can lead back to the hub too.
import { atom, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import { diskOf } from './disk'
import type { Drawing } from './draw'
import { MODS_PANE, SIDE_PANES } from './hub'
import { HUB_PANE, paneOf } from './kit/stage'
import { isSame } from './kit/same'
import { stableDrawings } from './kit/stable'
import { keepMarket, keptMarket, marketOf } from './market'
import { catalogWords, paneWords } from './words'

const TITLE = 'modz'

// The tab's words after the app's own "Plugin" and page icon (which a mod cannot change): the hub's name, and the
// page in view beside it. An open of the open pane only retitles it, never a second tab (PaneOpenArgs.id).
export const titleOf = (pane: string | null): string => (pane === null || pane === HUB_PANE ? TITLE : `${TITLE} · ${paneWords(pane).title}`)
// State refs live in each file that reads them: the engine follows literals, not imports.
const STAGE = { plugin: 'modz', key: 'stage' } as const

// Moved to redraw the hub (cards.ts reads it the same way).
const beatAtom = atom({ plugin: 'modz', key: 'beat' } as const, 0)

// The hub draws the catalog it kept at once (market.ts marketSoon); as it comes forward the catalog is read anew, after
// the open, and a changed one redraws it. Not from a draw: there the engine refuses the write.
function freshMarket($: EngineInterface): void {
  const before = keptMarket()
  $.clock.after(0, () =>
    void marketOf(diskOf($))
      .then(async market => {
        keepMarket(market)
        if (before !== null && !isSame(market, before)) await update($, beatAtom, n => n + 1)
      })
      .catch(cause => $.ui.log(`modz: the catalog could not be read anew: ${String(cause)}`, { to: 'debug' })))
}

// The hub's and the catalog's drawings, kept per what they show (stable.ts); forgotten when the pane opens again.
export const hubDrawings = stableDrawings<Drawing>()
export const catalogDrawings = stableDrawings<Drawing>()

// Whether this engine has put a pane of the hub's in the panel. A draw asked for the hub before that is a tab the
// desktop kept from before the engine restarted (register.tsx: paneHooks).
export const hubKept = { isHeld: false }

// A pane that will not close is logged, never thrown: the one being shown is already up.
export const closeQuietly = ($: EngineInterface, id: string) =>
  $.ui.close({ id }).catch(cause => $.ui.log(`modz: ${id} could not be closed: ${String(cause)}`, { to: 'debug' }))

// A page that takes the pane starts at its top. The pane keeps its window where the last page left it, so a page
// opened from a row low on the hub began halfway down, its way back out of sight (seen 2026-12-07). An engine
// with no `$.ui.scroll`, or one that refuses, leaves the window where it is.
export const toTop = ($: EngineInterface): Promise<unknown> =>
  Promise.resolve().then(() => $.ui.scroll({ in: HUB_PANE, to: 'start' })).catch(() => undefined)

// Puts one of the hub's own pages (the hub, its catalog, a side page) in the one pane: the stage names it first, so
// the pane's first draw is already the right page, then the pane comes up. Nothing else opens, so the panel never
// lists two panes; a separate pane of the hub's own still up (a tab kept from an older engine) closes.
// The footer's panel button opens it without the keyboard (footer.tsx): the composer keeps it.
export async function show($: EngineInterface, pane: string, isFocused = true): Promise<void> {
  hubKept.isHeld = true
  if (pane === HUB_PANE) hubDrawings.reset()
  if (pane === MODS_PANE) catalogDrawings.reset()
  // Written only when it moves: a kept tab is reopened from a timer a draw started, where a write is denied, and
  // there the stage already says the hub (or nothing, which draws the hub).
  const staged = paneOf((await $.state.get(STAGE)).value)
  const isMoved = staged !== pane && !(pane === HUB_PANE && staged === null)
  if (isMoved) await $.state.set(STAGE, { pane, at: Date.now() })
  await $.ui.open(isFocused ? { id: HUB_PANE, title: titleOf(pane), focus: true } : { id: HUB_PANE, title: titleOf(pane) })
  if (isMoved) await toTop($)
  // A pane that cannot be listed has none to close.
  const up = new Set((await $.ui.panes().catch(() => [])).map(each => each.id))
  for (const own of [MODS_PANE, ...SIDE_PANES]) if (up.has(own)) await closeQuietly($, own)
  if (pane === HUB_PANE) freshMarket($)
}

export const openHub = ($: EngineInterface) => show($, HUB_PANE)

// A line onto the clipboard of the surface that was pressed; a toast says whether it took.
export async function copy($: EngineInterface, text: string, press: unknown): Promise<void> {
  const surface = (press as { surface?: 'desktop' | 'terminal' } | undefined)?.surface
  const words = catalogWords()
  try {
    $.ui.toast((await $.ui.copy(surface === undefined ? { text } : { text, surface })).isCopied ? words.copied : words.notCopied)
  } catch (cause) {
    $.ui.log(`modz: the line could not be copied: ${String(cause)}`, { to: 'debug' })
  }
}

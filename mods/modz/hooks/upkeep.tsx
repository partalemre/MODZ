// The hub's two side panes, read where `$` is: Connections (which outside tools answer) and Dead weight (what is
// installed and unused). Each keeps its row's card under its own pane id in the hub's cards, as a mod's would be.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { HubCard, Links, Updates, Weights } from '../types'
import { LINKS_PANE, SETTINGS_PANE, UPDATES_PANE, WEIGHT_PANE } from './hub'
import { setLang } from './kit/lang'
import { pinned } from './kit/pin'
import { HUB_PANE } from './kit/stage'
import { isSame } from './kit/same'
import { hasLinks, knownNames, linksCard, linksOf } from './links'
import { linksTree } from './links-pane'
import { diskOf } from './disk'
import { setAutoUpdate, updatesOf } from './market'
import { copy, openHub } from './own-panes'
import { settingsOf } from './settings'
import type { Value } from './settings'
import { settingsTree } from './settings-pane'
import { updatesCard } from './updates'
import { updatesTree } from './upkeep-pane'
import { weightTree } from './weight-pane'
import { hubWords } from './words'
import { weightCard, weightsOf } from './weight'

// State refs live in each file that reads them: the engine follows literals, not imports.
const cardsAtom = atom({ plugin: 'modz', key: 'cards' } as const, {} as Record<string, HubCard>)
const linksAtom = atom({ plugin: 'modz', key: 'links' } as const, null as Links | null)
const weightsAtom = atom({ plugin: 'modz', key: 'weights' } as const, null as Weights | null)
const updatesAtom = atom({ plugin: 'modz', key: 'updates' } as const, null as Updates | null)
// The folds the person opened on these pages; written only by a press, so the pages read a still value.
const foldsAtom = atom({ plugin: 'modz', key: 'upkeepFolds' } as const, [] as string[])

// GitHub is asked once a session and on the person's press, never on each fill.
const UPDATE_CHECK_MS = 10_000
const TOAST_MS = 12_000
let isHeadAsked = false
let isAutoFailed = false

const FILL_GAP_MS = 60_000
const LISTING_GAP_MS = 5_000
let filledAt = 0
// A query no tool matches: the reply still names the servers that failed, and nothing is loaded for the model.
const NO_MATCH = 'zzqqxxjj'
// The desktop's own list of connectors, the one place a claude.ai connector's id meets its name. Absent on the
// terminal, where the ids stay unnamed.
const CONNECTORS = { server: 'ccd_connectors', tool: 'session_connectors_status' } as const

type On = Parameters<Register>[0]

const log = ($: EngineInterface, what: string) => (cause: unknown) => $.ui.log(`modz: ${what} failed: ${String(cause)}`, { to: 'debug' })

// Claude Code's own folder and its `.claude.json`, which sits inside a named config folder and beside the default one.
async function placesOf($: EngineInterface): Promise<{ dir: string; json: string } | null> {
  const named = await $.env.get('CLAUDE_CONFIG_DIR').catch(() => undefined)
  if (named) return { dir: named, json: `${named}/.claude.json` }
  const home = (await $.env.get('HOME').catch(() => undefined)) || (await $.env.get('USERPROFILE').catch(() => undefined))

  return home ? { dir: `${home}/.claude`, json: `${home}/.claude.json` } : null
}

async function jsonAt($: EngineInterface, path: string | undefined): Promise<unknown> {
  if (path === undefined) return undefined
  try {
    return JSON.parse(String(await $.fs.read(path)))
  } catch {
    return undefined
  }
}

// The context as /context breaks it down, estimated locally: no request is sent.
async function breakdownOf($: EngineInterface) {
  return (await $.session.usage({ breakdown: 'summary' }).catch(() => undefined))?.context.breakdown
}
type Breakdown = Awaited<ReturnType<typeof breakdownOf>>

// A row's card, kept only when its words changed: a fresh `at` alone would redraw the hub.
async function keepCard($: EngineInterface, card: HubCard): Promise<void> {
  const kept = (await read($, cardsAtom))[card.pane]
  if (kept?.detail === card.detail && kept.tone === card.tone) return
  await update($, cardsAtom, cards => ({ ...cards, [card.pane]: card }))
}

// How long the page waits for the tool search and the desktop's connector list before it draws without them.
export const CONNECTORS_WAIT_MS = 4_000

// The answer, or undefined when it is refused or has not come in time; a late answer is dropped.
function inTime<T>($: EngineInterface, ask: () => Promise<T>): Promise<T | undefined> {
  return new Promise(resolve => {
    let timer: { cancel: () => void } | null = null
    const done = (value: T | undefined) => {
      timer?.cancel()
      resolve(value)
    }
    try {
      timer = $.clock.after(CONNECTORS_WAIT_MS, () => resolve(undefined))
    } catch {
      timer = null
    }
    ask().then(done, () => done(undefined))
  })
}

type Asked = { search: unknown; connectors: unknown }

// A refresh that did not ask keeps the broken ones the last ask found, unless a server came back with tools since.
export function carried(kept: Links | null, servers: readonly string[]): unknown {
  const back = new Set(servers)
  const failed = (kept?.failed ?? []).filter(one => !back.has(one.name)).map(one => ({ name: one.name, error: one.error }))

  return { result: { failed_mcp_servers: failed } }
}

async function linksNow($: EngineInterface, asked: Asked | null, breakdown: Breakdown): Promise<void> {
  const places = await placesOf($)
  const tools = breakdown?.mcpTools ?? []
  const servers = tools.map(tool => tool.serverName)
  const now = await $.clock.now().catch(() => Date.now())
  const kept = await read($, linksAtom)
  const authCache = await jsonAt($, places === null ? undefined : `${places.dir}/mcp-needs-auth-cache.json`)
  const search = asked === null ? carried(kept, servers) : asked.search
  const links = linksOf({ servers, tools, authCache, search, connectors: asked?.connectors, known: knownNames(kept), now })
  // A session with no outside tool at all gets no row, and nothing is written for it.
  if (isSame(kept, links) || (!hasLinks(links) && kept === null)) return
  // An ask that wrote while this quiet refresh ran has the newer answer.
  if (asked === null && !isSame(await read($, linksAtom), kept)) return
  await update($, linksAtom, () => links)
  await keepCard($, linksCard(links, now))
}

// The ask now under way: a second press, or a quiet refresh, waits for it instead of asking again.
let asking: Promise<void> | null = null

// The quiet refresh: what the breakdown and the disk say. A real ask under way has the newer answer coming.
const refreshLinks = ($: EngineInterface, breakdown: Breakdown): Promise<void> => asking ?? linksNow($, null, breakdown)

// Also asks the engine which servers failed and the desktop what its connectors are called. Those are
// real calls other mods' hooks see, so they are made only when the person opens the pane or presses "Look again".
function askLinks($: EngineInterface): Promise<void> {
  if (asking !== null) return asking
  const ask = async () => {
    const [search, connectors] = await Promise.all([
      inTime($, () => $.tool.call({ tool: 'ToolSearch', query: NO_MATCH, max_results: 1 })),
      inTime($, () => $.mcp.call(CONNECTORS.server, CONNECTORS.tool, {})),
    ])
    await linksNow($, { search, connectors }, await breakdownOf($))
  }
  asking = ask().finally(() => {
    asking = null
  })

  return asking
}

// False when there was nothing to weigh by yet.
async function refreshWeights($: EngineInterface, breakdown: Breakdown): Promise<boolean> {
  // No skill listed yet: nothing would come of reading `.claude.json`, often a megabyte and more.
  if ((breakdown?.skills?.skillFrontmatter ?? []).length === 0) return false
  const config = (await jsonAt($, (await placesOf($))?.json)) as { skillUsage?: unknown } | undefined
  const enabled = (await $.settings.read().catch(() => ({} as Record<string, unknown>))).enabledPlugins
  const now = await $.clock.now().catch(() => Date.now())
  const weights = weightsOf({
    skills: breakdown?.skills?.skillFrontmatter ?? [],
    usage: config?.skillUsage,
    enabled: typeof enabled === 'object' && enabled !== null ? (enabled as Record<string, unknown>) : {},
    now,
  })
  // Use counts that could not be read leave the row out: there is nothing true to say on it.
  if (weights === null) return false
  if (isSame(await read($, weightsAtom), weights)) return true
  await update($, weightsAtom, () => weights)
  await keepCard($, weightCard(weights, now))

  return true
}

async function refreshUpdates($: EngineInterface, isAsking: boolean): Promise<void> {
  const kept = await read($, updatesAtom)
  const isAskingNow = isAsking || !isHeadAsked
  isHeadAsked = true
  const run = isAskingNow ? (argv: string[]) => $.process.run(argv, { timeoutMs: UPDATE_CHECK_MS }) : undefined
  const updates = await updatesOf(diskOf($), { run, hadNew: kept?.hasNew === true })
  // A copy loaded in place (a checkout) is always current: no row, nothing written.
  if (!updates.isInstalled || isSame(kept, updates)) return
  await update($, updatesAtom, () => updates)
  await keepCard($, updatesCard(updates, await $.clock.now().catch(() => Date.now())))
  // With automatic updates on there is nothing to fetch, so no toast sends the person to the Updates pane.
  if (updates.hasNew && !updates.isAuto && kept?.hasNew !== true) $.ui.toast(hubWords().updateToast, { timeoutMs: TOAST_MS })
}

async function setAuto($: EngineInterface, isOn: boolean): Promise<void> {
  isAutoFailed = !(await setAutoUpdate(diskOf($), isOn))
  await refreshUpdates($, false)
  await $.ui.invalidate('ui.render')
}

// What was picked on the Settings page since it opened, and the press that could not be saved.
const picked = new Map<string, Value>()
let unsaved: string | null = null

// Claude Code writes the choice where its own settings screen would, in the person's settings file.
async function setChoice($: EngineInterface, key: string, value: Value): Promise<void> {
  try {
    const answer = await $.config.set({ key, value })
    if (answer.deny !== undefined) throw new Error(answer.deny)
    picked.set(key, value)
    unsaved = null
  } catch (cause) {
    unsaved = key
    log($, `setting ${key}`)(cause)
  }
  await $.ui.invalidate('ui.render')
}

async function settingsPage($: EngineInterface, e: any) {
  const onHome = () => void openHub($).catch(log($, 'opening the hub'))
  const onSet = (key: string, value: Value) => void setChoice($, key, value).catch(log($, 'redrawing the settings'))
  const rows = await $.config.list().catch(() => [])

  return pinned(e, settingsTree($.ui.resolve(e), { groups: settingsOf(rows, picked), failed: unsaved, onHome, onSet }))
}

// One of the hub's own panes was put in the panel: what it shows is read anew.
export function refreshSide($: EngineInterface, pane: string): void {
  if (pane === HUB_PANE) fillSideRows($)
  if (pane === LINKS_PANE) void askLinks($).catch(log($, 'reading the connections'))
  if (pane === WEIGHT_PANE) void breakdownOf($).then(breakdown => refreshWeights($, breakdown)).catch(log($, 'weighing the plugins'))
  if (pane === UPDATES_PANE) void refreshUpdates($, false).catch(log($, 'reading the updates'))
  if (pane === SETTINGS_PANE) {
    picked.clear()
    unsaved = null
  }
}

// Both rows read anew, a minute apart at most: as the session starts, when a mod reports and when the hub comes
// forward. No timer, so a quiet session reads nothing; never from a drawing, where the engine refuses a write.
// A mod can report before session.start has read the language, so it is read here too.
async function fill($: EngineInterface): Promise<void> {
  setLang(await $.env.get('MODZ_LANG').catch(() => undefined))
  // Counted once for both rows: the count walks every tool and skill.
  const breakdown = await breakdownOf($)
  await refreshLinks($, breakdown)
  await refreshUpdates($, false).catch(log($, 'reading the updates'))
  // A session still listing its skills is weighed a few seconds on, not a minute: at a start every mod reports in the
  // same moment, and each report had both files read again.
  if (!(await refreshWeights($, breakdown))) filledAt = Date.now() - FILL_GAP_MS + LISTING_GAP_MS
}

export function fillSideRows($: EngineInterface): void {
  const now = Date.now()
  if (now - filledAt < FILL_GAP_MS) return
  filledAt = now
  void fill($).catch(log($, 'filling the side rows'))
}

// A fold opened or shut by a press on one of these pages.
const folder = ($: EngineInterface) => (key: string, isOpen: boolean) =>
  void update($, foldsAtom, open => [...open.filter(one => one !== key), ...(isOpen ? [key] : [])]).catch(log($, 'folding'))

async function linksPage($: EngineInterface, e: any) {
  const onHome = () => void openHub($).catch(log($, 'opening the hub'))
  const onCheck = () => void askLinks($).catch(log($, 'reading the connections'))
  const view = { links: await read($, linksAtom), open: await read($, foldsAtom), onHome, onCheck, onFold: folder($) }

  return pinned(e, linksTree($.ui.resolve(e), view))
}

async function weightPage($: EngineInterface, e: any) {
  const onHome = () => void openHub($).catch(log($, 'opening the hub'))
  const now = await $.clock.now().catch(() => Date.now())
  const onCopy = (text: string, press: unknown) => copy($, text, press)
  const view = { weights: await read($, weightsAtom), now, open: await read($, foldsAtom), onHome, onCopy, onFold: folder($) }

  return pinned(e, weightTree($.ui.resolve(e), view))
}

async function updatesPage($: EngineInterface, e: any) {
  const onHome = () => void openHub($).catch(log($, 'opening the hub'))
  const onCheck = () => void refreshUpdates($, true).catch(log($, 'reading the updates'))
  const onAuto = (isOn: boolean) => void setAuto($, isOn).catch(log($, 'setting auto-update'))
  const view = { updates: await read($, updatesAtom), isFailed: isAutoFailed, onHome, onCheck, onAuto, onCopy: (text: string, press: unknown) => copy($, text, press) }

  return pinned(e, updatesTree($.ui.resolve(e), view))
}

/** A side page in the hub's one pane (register.tsx), by the pane id the stage names; null for any other. */
export async function sidePage($: EngineInterface, e: any, page: string) {
  if (page === LINKS_PANE) return linksPage($, e)
  if (page === WEIGHT_PANE) return weightPage($, e)
  if (page === UPDATES_PANE) return updatesPage($, e)
  if (page === SETTINGS_PANE) return settingsPage($, e)

  return null
}

// A side page's own pane is opened no more (own-panes.ts: show); a tab an older engine left still draws.
export function wireUpkeep(on: On): void {
  on('ui.render', { component: 'Pane', requestId: LINKS_PANE }, ($, e) => linksPage($, e))
  on('ui.render', { component: 'Pane', requestId: WEIGHT_PANE }, ($, e) => weightPage($, e))
  on('ui.render', { component: 'Pane', requestId: UPDATES_PANE }, ($, e) => updatesPage($, e))
}

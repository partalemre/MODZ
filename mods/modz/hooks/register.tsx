// MODZ: the one pane that opens by itself (DESIGN.md §9). It lists every mod's pane with the mod's own live line,
// and asks the owning mod to open its pane when a row is pressed. The hub, its catalog ("Modlar") and every mod's
// pane take turns in one panel (kit/stage.ts): whichever opens last is shown, the rest close, never piling up as tabs.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { HubCard, Updates } from '../types'
import { wireCards } from './cards'
import { drawFell, drawnWhole, fallenPage } from './faults'
import { footerTree, lastFooter } from './footer'
import { checkFacts, checkText } from './check'
import { openLink } from '../../projects/hooks/board'
import { platformFrom } from '../../projects/hooks/platform'
import { helpText } from './guide'
import { HOLD_PANE, MODS_PANE, SIDE_PANES } from './hub'
import { hubTree } from './hub-pane'
import type { HubActions, HubView } from './hub-pane'
import { keepMarket, marketOf, marketSoon } from './market'
import { wireLanguageKeeper } from './language-keeper'
import { OWN_PANES, wireLife } from './life'
import { EMPTY_LAYOUT, moveUp, setHidden } from './layout'
import type { HubLayout } from './layout'
import { HUB_PANE, paneOf } from './kit/stage'
import { pinned } from './kit/pin'
import { closeQuietly, copy, hubKept, openHub, show, titleOf, toTop } from './own-panes'
import { modzTree } from './pane'
import { wireFilesPage } from './pages/files'
import { HUB_DRAWN, pageTree } from './pages/index'
import { wirePlainRows } from './plain-rows'
import { wirePressLog } from './press-log'
import { pageFileRefs, readFileRefs } from './pages/file-refs'
import { pointOf } from './recent'
import type { Recent } from './recent'
import { wireRecent } from './recent-hooks'
import { noteAnswer, openPane, showHub, stepAside } from './swap'
import type { Swap } from './swap'
import { themeOf } from './theme'
import { diskOf } from './disk'
import { refreshSide, sidePage, wireUpkeep } from './upkeep'
import type { Theme } from './theme'
import { plainViewOf, viewOf } from './view'
import type { Frame, Parts } from './view'
import { chatsOf, skyIn, villageSvg, villageWidth } from './village'
import type { Banner } from './village'
import { hubWords, paneWords } from './words'

const PANE = HUB_PANE
const TITLE = 'modz'
// commands/modz.md as the engine names it: the plugin, then the file.
const MENU_COMMAND = 'modz:modz'

const OPEN = { plugin: 'modz', key: 'open' } as const
const STAGE = { plugin: 'modz', key: 'stage' } as const
const cardsAtom = atom({ plugin: 'modz', key: 'cards' } as const, {} as Record<string, HubCard>)
// The person's arrangement, mirrored from `$.store` (kept across sessions) so a change redraws the hub.
const layoutAtom = atom({ plugin: 'modz', key: 'layout' } as const, EMPTY_LAYOUT)
const editingAtom = atom({ plugin: 'modz', key: 'isEditing' } as const, false)
const upkeepAtom = atom({ plugin: 'modz', key: 'isUpkeepOpen' } as const, false)
const beatAtom = atom({ plugin: 'modz', key: 'beat' } as const, 0)
const updatesAtom = atom({ plugin: 'modz', key: 'updates' } as const, null as Updates | null)
// The pane of a row whose mod did not put it up when asked (openPane's watchdog); the row says so until pressed again.
const unansweredAtom = atom({ plugin: 'modz', key: 'unanswered' } as const, null as string | null)
// The first-time card, mirrored from `$.store` the same way; not due until the store has said so.
const introAtom = atom({ plugin: 'modz', key: 'isIntroDue' } as const, false)
// What came of the person's last request (recent-hooks.ts).
const recentAtom = atom({ plugin: 'modz', key: 'recent' } as const, null as Recent | null)
const CP_VIEW = { plugin: 'checkpoint', key: 'view' } as const
const ACT = { plugin: 'modz', key: 'act' } as const
const UNDO_PAGE = 'checkpoints'
const LAYOUT_KEY = 'layout'
const INTRO_KEY = 'isIntroSeen'
const DEFAULT_COLUMNS = 80

// The drawings follow the app they are drawn in (light or dark, as the Svg's own media query sees it). Claude
// Code's `theme` setting is the terminal's: unset it reads `dark`, which pinned the pane dark in a light app.
// Only `MODZ_THEME` pins a palette.
async function themeNow($: EngineInterface): Promise<Theme> {
  return themeOf(await $.env.get('MODZ_THEME').catch(() => undefined))
}

// What swap.ts moves the panel through; built here, where `$` is.
const swapOf = ($: EngineInterface): Swap => ({
  panes: () => $.ui.panes(),
  // A side pane reads what it shows anew each time it opens.
  show: (pane, isFocused) => show($, pane, isFocused).then(() => refreshSide($, pane)),
  hold: () => $.ui.open({ id: HOLD_PANE, title: TITLE }),
  close: id => closeQuietly($, id),
  stage: { read: async () => (await $.state.get(STAGE)).value, write: pane => $.state.set(STAGE, { pane, at: Date.now() }) },
  ask: pane => $.state.set(OPEN, { pane, at: Date.now() }).catch(cause => $.ui.log(`modz: asking for ${pane} failed: ${String(cause)}`, { to: 'debug' })),
  unanswered: { read: () => read($, unansweredAtom), write: pane => update($, unansweredAtom, () => pane) },
  later: (ms, work) => $.clock.after(ms, work),
  log: text => $.ui.log(`modz: ${text}`, { to: 'debug' }),
})

async function introSeen($: EngineInterface): Promise<void> {
  await update($, introAtom, () => false)
  await $.store.set(INTRO_KEY, true)
}

async function saveLayout($: EngineInterface, change: (layout: HubLayout) => HubLayout): Promise<void> {
  const next = change(await read($, layoutAtom))
  await update($, layoutAtom, () => next)
  await $.store.set(LAYOUT_KEY, next)
}

// A page the hub draws itself (pages.tsx): the stage names it and the one pane comes up; the hub's other panes go,
// and a mod pane still open closes on the stage write (kit/stage.ts), so the panel never holds two.
async function showPage($: EngineInterface, page: string): Promise<void> {
  hubKept.isHeld = true
  await $.state.set(STAGE, { pane: page, at: Date.now() })
  await $.ui.open({ id: PANE, title: titleOf(page), focus: true })
  await toTop($)
  const up = new Set((await $.ui.panes().catch(() => [])).map(each => each.id))
  for (const own of OWN_PANES) if (own !== PANE && up.has(own)) await closeQuietly($, own)
}

// A mod with no pane answers on its card above the prompt: the press says where, and nothing is asked to open.
async function openOrPoint($: EngineInterface, pane: string): Promise<void> {
  const [mod, card] = Object.entries(await read($, cardsAtom)).find(([, each]) => each.pane === pane && each.isBandOnly === true) ?? []
  if (HUB_DRAWN.includes(pane)) return showPage($, pane)
  if (card === undefined) return openPane(swapOf($), pane)
  $.ui.toast(hubWords().inBand(card.title ?? String(mod)))
}

// The restore points, asked to take back what came of the last request: the page shows what would change and waits for
// the yes, as its own button does. With no point of that request the page opens as it is.
async function undoLast($: EngineInterface, askedAt: number): Promise<void> {
  const ref = pointOf(await valueOf($.state.get(CP_VIEW)), askedAt)
  await openOrPoint($, UNDO_PAGE)
  if (ref !== null) await $.state.set(ACT, { page: UNDO_PAGE, action: 'undo', arg: ref, at: Date.now() })
}

// The app's own link to a chat, handed to the system as the Projects page does. A link that goes nowhere says so: the
// person pressed a name and would otherwise wait for a window that never comes.
async function openChatLink($: EngineInterface, link: string): Promise<void> {
  const platform = await platformFrom({
    os: () => $.env.get('OS'),
    told: async () => (await $.session.info()).platform,
    uname: async () => (await $.process.run(['uname', '-s'], { timeoutMs: 3000 })).stdout,
  })
  const ran = { exitCode: 1 }
  const run = async (argv: readonly string[], timeoutMs: number) => Object.assign(ran, await $.process.run(argv, { timeoutMs }))
  await openLink({ run }, { link, platform }).catch(() => undefined)
  if (ran.exitCode !== 0) $.ui.toast(hubWords().village.notOpened)
}

// Each press of the hub, written where it is kept; a failed write is logged, never thrown into the drawing.
// The press waits for the work, so the panel has swapped by the time it settles.
function actionsOf($: EngineInterface): HubActions {
  const run = (what: string, work: () => Promise<unknown>) =>
    work().catch(cause => $.ui.log(`modz: ${what} failed: ${String(cause)}`, { to: 'debug' }))

  return {
    onOpen: pane => run(`opening ${pane}`, () => openOrPoint($, pane)),
    onEdit: isEditing => run('customizing', () => update($, editingAtom, () => isEditing)),
    onMove: opts => run('moving a row', () => saveLayout($, layout => moveUp(layout, opts))),
    onHide: opts => run('hiding a row', () => saveLayout($, layout => setHidden(layout, opts))),
    onReset: () => run('resetting the hub', () => saveLayout($, () => EMPTY_LAYOUT)),
    onFold: isOpen => run('folding upkeep', () => update($, upkeepAtom, () => isOpen)),
    onIntroSeen: () => run('putting the first-time card away', () => introSeen($)),
    onCopy: (text, press) => run('copying a line', () => copy($, text, press)),
    onAsk: text => run('asking Claude', () => $.prompt.submit({ text, asUser: true })),
    onAct: (page, action) => run(`handing ${action} to ${page}`, () => $.state.set(ACT, { page, action, at: Date.now() })),
    onUndoLast: askedAt => run('taking the last request back', () => undoLast($, askedAt)),
    onOpenChat: link => run('opening a chat', () => openChatLink($, link)),
  }
}

type Site = { surface: string; columns: number }

const MINUTE_MS = 60_000

// Another mod's value, or nothing where that mod is not loaded. The refs stay literal: the engine follows them.
const valueOf = (read: Promise<{ value: unknown }>): Promise<unknown> => read.then(got => got.value, () => undefined)

// The village (village.ts) only with `/skin world on` and on the desktop: elsewhere nothing more is read, so the hub
// draws and redraws as it always has. A failure costs the banner alone. Whole minutes keep the frame's source still.
async function villageOf($: EngineInterface, site: Site): Promise<Banner | null> {
  if (site.surface !== 'desktop') return null
  const prefs = await valueOf($.state.get({ plugin: 'skins', key: 'prefs' }))
  if ((prefs as { world?: unknown } | undefined)?.world !== true) return null
  try {
    // Side by side: under a busy hooks worker every await waits its turn, so reads in a row add up while the pane is blank.
    const [self, crew, chats, tasks, clock, sky, ground] = await Promise.all([valueOf($.state.get({ plugin: 'savvy-progress', key: 'self' })), valueOf($.state.get({ plugin: 'savvy-progress', key: 'village' })),
      valueOf($.state.get({ plugin: 'savvy-progress', key: 'chats' })), valueOf($.state.get({ plugin: 'plan-steps', key: 'tasks' })), $.clock.now(), valueOf($.state.get({ plugin: 'savvy-progress', key: 'sky' })),
      valueOf($.state.get({ plugin: 'skins', key: 'ground' }))])
    const kept = { self, crew, chats, tasks }
    const now = Math.floor(clock / MINUTE_MS) * MINUTE_MS

    return villageSvg({ width: villageWidth(site.columns), now, chats: chatsOf(kept, now), sky: skyIn(sky), ground }) // the backdrop's sky in its look's colours; none yet: the hour's own
  } catch (cause) {
    $.ui.log(`modz: the village could not be drawn: ${String(cause)}`, { to: 'debug' })

    return null
  }
}

async function frameOf($: EngineInterface, site: Site): Promise<Frame> {
  const [theme, village] = await Promise.all([themeNow($), villageOf($, site)])

  return { ...site, theme, actions: actionsOf($), village }
}

// What the hub is drawn from (view.ts), read where `$` is. A clock that cannot be read costs the running times
// their exactness, never the hub.
async function partsOf($: EngineInterface): Promise<Parts> {
  // Side by side, each atom still read so it redraws the hub (the beat, cards.ts, for that alone); hud-pro says when
  // its Usage pane hosts the other meter mods.
  const [, cards, layout, isEditing, host, market, unanswered, now, updates, isUpkeepOpen, self, isIntroDue, recent] = await Promise.all([read($, beatAtom), read($, cardsAtom), read($, layoutAtom), read($, editingAtom),
    $.state.get({ plugin: 'hud-pro', key: 'host' }).catch(() => ({ value: false })), marketSoon(diskOf($)), read($, unansweredAtom), $.clock.now().catch(() => Date.now()), read($, updatesAtom), read($, upkeepAtom),
    valueOf($.state.get({ plugin: 'savvy-progress', key: 'self' })), read($, introAtom), read($, recentAtom)])
  // Its files open on a press and show a card under the pointer: read only while there are some to name.
  const files = recent !== null && recent.files.length > 0 ? pageFileRefs($, await readFileRefs($), recent.files) : undefined

  return { market, cards, layout, isEditing, unanswered, now, isUsageHosting: host.value === true, hasUpdate: updates?.hasNew === true, isUpkeepOpen, self, isIntroDue, recent, ...(files ? { files } : {}) }
}

// The hub's facts and its frame (theme, village) side by side: one round of waiting, not two.
async function hubDrawn($: EngineInterface, e: any, toView: (parts: Parts, frame: Frame) => HubView) {
  const columns = e.props.bodyColumns || e.viewport?.columns || DEFAULT_COLUMNS
  const [parts, frame] = await Promise.all([partsOf($), frameOf($, { surface: e.surface, columns })])

  return pinned(e, hubTree($.ui.resolve(e), toView(parts, frame)))
}

type On = Parameters<Register>[0]

// Who holds the one panel: a mod's way home, a mod's pane taking it, and /modz.
function stageHooks(on: On): void {
  // A mod's "MODZ" button: the hub comes forward, and opens again if it was closed. Any mod may ask.
  // The hub comes back once the mod's write has settled: inside it, the mod's own hooks hear nothing (re-entry),
  // so its pane would miss the stage and stay behind as a tab.
  on('state.set', { key: 'home' }, async ($, e, next) => {
    const done = await next(e)
    const from: string = e.plugin
    if (from !== 'modz') {
      // A value that names a pane asks for that mod's pane, as a press on its row here would.
      const pane = paneOf(e.value)
      const go = () => (pane === null ? openHub($) : openOrPoint($, pane))
      $.clock.after(0, () => void go().catch(cause => $.ui.log(`modz: the hub could not come back: ${String(cause)}`, { to: 'debug' })))
    }

    return done
  }).catch(($, e, next) => next(e))

  // A mod's pane is open: it takes the panel. Said inside the hub's own open request, the engine runs only the
  // `.catch` (re-entry, where `$` is closed), which notes the pane for `openPane` to act on once its write settles.
  on('state.set', { key: 'shown' }, async ($, e, next) => {
    const done = await next(e)
    const from: string = e.plugin
    const pane = paneOf(e.value)
    if (from !== 'modz' && pane !== null) await stepAside(swapOf($), pane)

    return done
  }).catch(($, e, next) => {
    const from: string = e.plugin
    const kind: string = next.error.kind // an older engine still reports 're-entry'; its types no longer list it
    if (kind === 're-entry' && from !== 'modz') noteAnswer(paneOf(e.value))

    return next(e)
  })

  // `/modz help`: the one index of every installed mod's commands and options, as text; `/modz` opens the hub.
  // The same command is also a file (commands/modz.md, listed as `modz:modz`): the menu a person sees before a chat
  // starts is asked for with hooks off, where a command registered here does not exist. Picked from there it runs
  // here like `/modz`, with no turn of the model; once the chat runs, the menu shows only `/modz`.
  for (const command of ['modz', MENU_COMMAND]) {
    on('command.run', { command }, async ($, e) => {
      const arg = e.args.trim().toLowerCase()
      if (arg === 'help') return { text: helpText(await marketOf(diskOf($)), await $.command.list().catch(() => [])) }
      if (arg === 'check') {
        const market = await marketOf(diskOf($)).catch(() => ({ mods: [] as { name: string; isEnabled: boolean | null }[] }))

        return { text: checkText(await checkFacts($, market.mods.filter(mod => mod.isEnabled === true).map(mod => mod.name))) }
      }
      await openHub($)

      return { text: hubWords().opened }
    })
  }
  on('command.describe', { command: MENU_COMMAND }, (_$, e, next) => next({ ...e, isHidden: true }))
}

// The desktop keeps the hub's tab across an engine restart, and the new engine has no such pane: the tab would stay
// blank. So the hub opens again, once per module and after the draw, when the panel is empty. `hubKept` is module
// memory, so a reload (a rebuilt bundle) forgets it, and `$.ui.panes()` lists only the hub's own panes: the stage,
// kept by the engine, says a mod's pane holds the panel, and then the hub stays away.
async function reopenKept($: EngineInterface): Promise<void> {
  const staged = paneOf((await $.state.get(STAGE)).value)
  if (staged !== null && !OWN_PANES.includes(staged)) return
  if ((await $.ui.panes()).length === 0) await show($, PANE, false)
}

const homeOf = ($: EngineInterface) => () => void openHub($).catch(cause => $.ui.log(`modz: the hub could not come back: ${String(cause)}`, { to: 'debug' }))

// What the panel shows now: the page the stage names, or the hub.
async function stagedTree($: EngineInterface, e: any, staged: string | null) {
  if (staged === MODS_PANE) return catalogPage($, e)
  const side = staged !== null && SIDE_PANES.includes(staged) ? await sidePage($, e, staged) : null
  if (side !== null) return side
  if (staged !== null && HUB_DRAWN.includes(staged))
    return pinned(e, await pageTree($, e, { page: staged, ui: $.ui.resolve(e), columns: e.props.bodyColumns || DEFAULT_COLUMNS, surface: e.surface, onHome: homeOf($) }))
  if (!hubKept.isHeld) {
    hubKept.isHeld = true
    $.clock.after(0, () => void reopenKept($).catch(cause => $.ui.log(`modz: the kept hub tab could not be opened: ${String(cause)}`, { to: 'debug' })))
  }

  return hubDrawn($, e, viewOf)
}

function paneHooks(on: On): void {
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const tree = await stagedTree($, e, paneOf((await $.state.get(STAGE)).value))
    drawnWhole()

    return tree
  }).catch(async ($, e, next) => {
    // The drawing threw or ran out of time. The engine would draw nothing and drop every row's press, so the tree
    // the desktop still shows would go dead. A page that fell says so, with the way back; the hub keeps its plain
    // rows, and says so too if even those cannot be drawn. Each is drawn again by itself soon after (faults.tsx).
    const kind: string = next.error.kind // an older engine still reports 're-entry'; its types no longer list it
    if (kind === 're-entry') return next(e)
    const staged = await $.state.get(STAGE).then(got => paneOf(got.value), () => null)
    const page = staged !== null && (OWN_PANES.includes(staged) || HUB_DRAWN.includes(staged)) && staged !== PANE ? staged : null
    const reason = String(next.error.message ?? next.error.kind)
    $.ui.log(`modz: the ${page ?? 'hub'} fell back to its plain view: ${reason}`, { to: 'debug' })
    await drawFell($, page ?? 'hub', reason)
    if (page !== null) return pinned(e, await fallenPage($, $.ui.resolve(e), { title: paneWords(page).title, onHome: homeOf($) }))
    try {
      return await hubDrawn($, e, plainViewOf)
    } catch (cause) {
      await drawFell($, 'hub-plain', String(cause))

      return pinned(e, await fallenPage($, $.ui.resolve(e), { onHome: null }))
    }
  })

  on('ui.render', { component: 'Pane', requestId: HOLD_PANE }, async ($, e) => {
    const { Box } = $.ui.resolve(e)

    return <Box />
  })

  // The catalog is drawn in the hub's pane now (show); a tab an older engine left still draws.
  on('ui.render', { component: 'Pane', requestId: MODS_PANE }, ($, e) => catalogPage($, e))
}

async function catalogPage($: EngineInterface, e: any) {
  const ui = $.ui.resolve(e)
  const onHome = () => void openHub($).catch(cause => $.ui.log(`modz: the hub could not be opened: ${String(cause)}`, { to: 'debug' }))
  const [market, commands] = await Promise.all([marketOf(diskOf($)), $.command.list().catch(() => [])])
  keepMarket(market)

  return pinned(e, modzTree(ui, { market, commands, surface: e.surface, onHome, onCopy: (text, press) => copy($, text, press) }))
}

// The footer with `modes` for the labels, its button's press bound to this draw's `$`.
function footerOf($: EngineInterface, e: any, modes: readonly string[]) {
  const onPress = () => showHub(swapOf($)).catch(cause => $.ui.log(`modz: the footer's panel button failed: ${String(cause)}`, { to: 'debug' }))

  return pinned(e, footerTree($.ui.resolve(e), { modes, onPress }))
}

// The desktop only: the terminal keeps its footer as the engine draws it, and /modz.
function footerHooks(on: On): void {
  on('ui.render', { component: 'SessionMode' }, async ($, e, next) => {
    // Always drawn on the desktop: the one way to the panel that never depends on another mod, a strip or a survey.
    if (e.surface !== 'desktop') return next(e)
    const tree = footerOf($, e, e.props.modes)
    lastFooter.modes = e.props.modes

    return tree
  }).catch(($, e, next) => {
    // A draw that threw or ran out of time (a busy worker: many agents, many state writes) would leave the engine's
    // labels without the panel button, and the button seemed to vanish: the last labels drawn keep it. Before any
    // whole draw this session, the app's own mode labels stay, never an empty footer.
    const kind: string = next.error.kind // an older engine still reports 're-entry'; its types no longer list it
    if (kind === 're-entry' || e.surface !== 'desktop' || lastFooter.modes === null) return next(e)
    void drawFell($, 'footer', String(next.error.message ?? next.error.kind))
    try {
      return footerOf($, e, lastFooter.modes)
    } catch (cause) {
      $.ui.log(`modz: the footer's last labels could not be drawn either: ${String(cause)}`, { to: 'debug' })
      return next(e)
    }
  })
}

export const register: Register = (on, options) => {
  wireLife(on, options)
  stageHooks(on)
  wireCards(on)
  wireRecent(on)
  wireUpkeep(on)
  paneHooks(on)
  wireFilesPage(on)
  footerHooks(on)
  wireLanguageKeeper(on, options)
  wirePlainRows(on, options)
  wirePressLog(on)
}

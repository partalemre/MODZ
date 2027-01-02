// The hub's life: closed until asked for (up at the start with `openOnStart`), and back when a desktop returns.
import { atom, update } from 'claude-code'
import type { Register } from 'claude-code'

import { lastFooter } from './footer'
import { MODS_PANE, SIDE_PANES } from './hub'
import { setLang } from './kit/lang'
import { HUB_PANE, paneOf } from './kit/stage'
import { EMPTY_LAYOUT, layoutOf } from './layout'
import { keepUpdated } from './market'
import { hubDrawings, hubKept, show, titleOf } from './own-panes'
import { HUB_DRAWN } from './pages/index'
import { noteEngineUp } from './press-log'
import { recallRecent } from './recent-hooks'
import { fillSideRows } from './upkeep'
import { diskOf } from './disk'
import { hubWords } from './words'

const PANE = HUB_PANE
export const OWN_PANES: readonly string[] = [PANE, MODS_PANE, ...SIDE_PANES]

// State refs and atoms live in each file that uses them: the engine follows literals, not imports.
const STAGE = { plugin: 'modz', key: 'stage' } as const
const ON = { plugin: 'modz', key: 'isOn' } as const
const DRAWN = { plugin: 'modz', key: 'drawn' } as const
// The person's arrangement, mirrored from `$.store` (kept across sessions) so a change redraws the hub.
const layoutAtom = atom({ plugin: 'modz', key: 'layout' } as const, EMPTY_LAYOUT)
// Whether the hub's first-time card is still to be read (lead-desk.tsx), from `$.store` in the same way.
const introAtom = atom({ plugin: 'modz', key: 'isIntroDue' } as const, false)
const LAYOUT_KEY = 'layout'
const INTRO_KEY = 'isIntroSeen'

type On = Parameters<Register>[0]
type Options = Parameters<Register>[1]

export function wireLife(on: On, options: Options): void {
  on('session.start', async ($, e, next) => {
    // The interface language (kit/lang.ts). Spelled out: the engine admits an env read by a literal name only.
    setLang(await $.env.get('MODZ_LANG').catch(() => undefined))
    // A new session's footer is its own: nothing of the last one's stands in for a draw that fails.
    lastFooter.modes = null
    const started = await next(e)
    await noteEngineUp($)
    // A store that cannot be read counts the card as read: better never shown than shown at every start.
    const [layout, isIntroSeen] = await Promise.all([$.store.get(LAYOUT_KEY).catch(() => undefined), $.store.get(INTRO_KEY).catch(() => true)])
    await update($, layoutAtom, () => layoutOf(layout))
    if (isIntroSeen !== true) await update($, introAtom, () => true)
    await $.state.set(ON, true)
    // The pages this hub draws in its own pane: their mods then ask for them here rather than open a pane.
    await $.state.set(DRAWN, HUB_DRAWN)
    await $.command.register({ name: 'modz', description: hubWords().command })
    fillSideRows($)
    void recallRecent($).catch(cause => $.ui.log(`modz: the last request could not be read: ${String(cause)}`, { to: 'debug' }))
    if (options.openOnStart === true) {
      hubDrawings.reset()
      hubKept.isHeld = true
      const staged = paneOf((await $.state.get(STAGE)).value)
      await $.ui.open({ id: PANE, title: titleOf(staged !== null && HUB_DRAWN.includes(staged) ? staged : null) })
    }
    if (options.keepUpdated === true) {
      void keepUpdated(diskOf($)).catch(cause => $.ui.log(`modz: auto-update could not be turned on: ${String(cause)}`, { to: 'debug' }))
    }

    return started
  })

  // A desktop that comes back (the app restarted, a session resumed) gets no session.start, and its panes are gone:
  // with `openOnStart` the hub comes back too, without the keyboard, unless one of its own panes is already up (a hub
  // the person opened comes back through its kept tab, register.tsx paneHooks). A client that only left
  // and came back (the same session, the panes kept) finds a mod's pane still holding the panel: that stays.
  on('session.attach', async ($, e, next) => {
    const done = await next(e)
    const isDesktop = e.surface === 'desktop'
    const staged = paneOf((await $.state.get(STAGE)).value)
    const isModStaged = staged !== null && !OWN_PANES.includes(staged)
    if (isDesktop && options.openOnStart === true && !isModStaged && (await $.ui.panes()).length === 0) await show($, PANE, false)
    // A desktop that comes back may still show a tree from before: drawn again, its rows carry presses this engine holds.
    if (isDesktop) $.ui.invalidate('ui.render')

    return done
  }).catch(($, e, next) => next(e))
}

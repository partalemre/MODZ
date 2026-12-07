// When the app is painted from the prefs (app-look.ts says how). A theme is display only and there is one for the
// session: any mod's `$.theme.clear` takes it, and a mod that unloads takes its own. On 2026-12-07 the owner's window
// stood in the app's own grey from before 17:14 until the same prefs were written again at 17:20, with `app` and
// `world` both on; what took the look was not isolated. So the look is put back wherever it can have gone, not only
// where the prefs are written.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, On } from 'claude-code'

import type { Prefs } from '../types'
import { forgetActive } from './active-cache'
import { type AppTheme, appColors, appPainter, groundOfSkin } from './app-look'
import type { SkyGround } from './sky-ground'
import { DEFAULT_PREFS } from './command'
import { resolveSkin } from './custom'
import { say } from './words'

const prefsAtom = atom({ plugin: 'skins', key: 'prefs' } as const, DEFAULT_PREFS)
const customAtom = atom({ plugin: 'skins', key: 'custom' } as const, {})
// What the sky behind the chat is mixed over (sky-ground.ts); null while the app keeps its own colours.
const groundAtom = atom({ plugin: 'skins', key: 'ground' } as const, null as SkyGround | null)

const painter = appPainter()

// `isAsked`: the person changed the prefs just now, so a skin that does not fit is said; a repaint stays silent.
async function paint($: EngineInterface, prefs: Prefs, isAsked: boolean): Promise<void> {
  // The types this is checked against (Claude Code 2.1.296) have no `$.theme`; on such an engine the call throws.
  const theme: AppTheme = {
    // @ts-ignore -- no `theme` on $ in the 2.1.296 types
    set: look => $.theme.set(look),
    // @ts-ignore -- as above
    clear: () => $.theme.clear(),
  }
  const skin = prefs.app ? resolveSkin(prefs.skin, await read($, customAtom)) : undefined
  const colors = skin === undefined ? undefined : appColors(skin)
  const ground = skin !== undefined && colors !== undefined ? groundOfSkin(skin, colors) : null

  try {
    // Told before the look is set, so the sky is drawn anew in the look's colours in the same act; written only when
    // it changed, since the look is put back at every turn's start and a write has the sky drawn again.
    if (JSON.stringify(await read($, groundAtom)) !== JSON.stringify(ground)) await update($, groundAtom, () => ground)
    const isFit = await painter.paint(theme, { skin, isSky: prefs.sky, isWorld: prefs.world, ground })
    if (!isFit && isAsked) $.ui.toast(say().appUnfit(prefs.skin))
  } catch (error) {
    $.ui.log(`skins: app colours not set: ${String(error)}`, { to: 'debug' })
  }
}

/**
 * What this mod's `state.set` hooks do for a write, done by hand after a press in the Görünüm pane: a write made in
 * a press reaches none of them (measured on 2.1.335, in the test engine: the cached skin was not forgotten and the
 * app was not painted, so the window changed only at the next turn's start). Where an engine runs them too, the
 * same look is set twice, which changes nothing on screen.
 */
export async function afterPress($: EngineInterface): Promise<void> {
  forgetActive($)
  await paint($, await read($, prefsAtom), true)
}

/** Puts the look back from the prefs as they stand; register.tsx calls it at each turn's start (one hook an event). */
export const repaint = async ($: EngineInterface): Promise<void> => paint($, await read($, prefsAtom), false)

export function onAppLook(on: On): void {
  // Every way the prefs change (the load, /skin, the pane, the design tool, unpin) writes them.
  on('state.set', { plugin: 'skins', key: 'prefs' }, async ($, e, next) => {
    const done = await next(e)
    await paint($, e.value as Prefs, true)

    return done
  })

  // A summary of the chat writes no prefs, and neither does another mod clearing the session's one theme (a show
  // that ends, a preview that closes): paint again after each. Register.tsx paints at each session start and turn
  // start. Setting the same look twice changed nothing on screen (two steady spots, six frames a second).
  on('session.compact', async ($, e, next) => {
    const done = await next(e)
    await repaint($)

    return done
  })
  // @ts-ignore -- no `theme.clear` event in the 2.1.296 types
  on('theme.clear', async ($: EngineInterface, e: unknown, next: (e: unknown) => Promise<unknown>) => {
    const done = await next(e)
    const prefs = await read($, prefsAtom)
    // This mod's own clear comes with prefs that ask for no look: painting then would clear again.
    if (prefs.app || prefs.sky || prefs.world) await paint($, prefs, false)

    return done
  })
}

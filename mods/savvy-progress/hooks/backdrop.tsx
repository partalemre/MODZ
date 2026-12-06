import { atom, read, update } from 'claude-code'
import type { EngineInterface, On } from 'claude-code'

import { stripIo } from './band-io'
import { backdropKey, backdropSvg, SKY_SCENE, WORLD_SCENE, worldSvg } from './backdrop-scene'
import type { BackdropSpec } from './backdrop-scene'
import { t } from './i18n'
import { restingCrab } from './mood'
import { skyOf } from './sun'

// The backdrop behind the conversation (backdrop-scene.ts), drawn where the skins mod's look names this mod's scene
// (`/skin sky on`, in its one `$.theme.set`), or the world, the sky with land at the window's foot, under the open
// session strip (`/skin world on`). Any other backdrop is left to whoever set it.

// State refs live in each file that reads them: the scan follows literals, not imports. Reading them is what has
// the drawing made again: `crab` when the session starts or ends a turn, `skyStep` when the sun has moved on.
const crab = atom({ plugin: 'savvy-progress', key: 'crab' } as const, restingCrab(0))
const skyStep = atom({ plugin: 'savvy-progress', key: 'skyStep' } as const, '')

type Ui = Record<string, any>

/** The mod whose look names this scene: every mod's hook hears every backdrop. */
const PAINTER = 'skins'
// How often an idle session looks whether the sun has moved a step: the sky follows the hour with no turn running.
const LOOK_MS = 5 * 60_000

const specOf = async ($: EngineInterface): Promise<BackdropSpec> => {
  const io = stripIo($)
  const at = await io.now()

  return { sky: { ...skyOf(at, await io.place().catch(() => undefined)), weather: await io.weather().catch(() => undefined) }, mood: (await read($, crab)).mood, at }
}

// The drawing last made: kept while what it shows is the same, so the app keeps its frame and the loops go on.
let drawn: { key: string; source: string } | undefined
let isWatching = false

// Started with the first drawing, so a session with no sky behind it runs no clock for one.
function watch($: EngineInterface): void {
  if (isWatching) return
  isWatching = true
  $.clock.every(LOOK_MS, () => {
    void (async () => {
      const key = backdropKey(await specOf($))
      if (key !== (await read($, skyStep))) await update($, skyStep, () => key)
    })().catch((cause: unknown) => $.ui.log(`savvy-progress: the sky did not look at the hour: ${String(cause)}`, { to: 'debug' }))
  })
}

export function onBackdrop(on: On): void {
  // `as never`: the types this is checked against (Claude Code 2.1.296) name no Backdrop.
  on('ui.render', { component: 'Backdrop' } as never, async ($, e, next) => {
    const ui = $.ui.resolve(e) as Ui
    const asked = e.props as { scene?: unknown; plugin?: unknown }
    const isWorld = asked.scene === WORLD_SCENE
    if ((asked.scene !== SKY_SCENE && !isWorld) || asked.plugin !== PAINTER || !('Svg' in ui)) return next(e)
    const { Svg } = ui
    watch($)
    await read($, skyStep)
    const spec = await specOf($)
    // The scene's name leads the key: the sky and the world show the same facts in different drawings.
    const key = `${String(asked.scene)} ${backdropKey(spec)}`
    if (drawn?.key !== key) drawn = { key, source: isWorld ? worldSvg(spec) : backdropSvg(spec) }

    return <Svg source={drawn.source} alt={t().backdropAlt} isInteractive />
  }).catch(($, e, next) => next(e))
}

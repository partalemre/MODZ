import { atom, read, update } from 'claude-code'
import type { EngineInterface, On } from 'claude-code'

import { stripIo } from './band-io'
import { isMoved, SETTLE_MS } from './backdrop-change'
import type { Was } from './backdrop-change'
import { backdropKey, backdropSvg, SKY_SCENE, WORLD_SCENE, worldSvg } from './backdrop-scene'
import { ARC_STEPS } from './backdrop-sky'
import { colsKept } from './backdrop-world'
import type { BackdropSpec } from './backdrop-scene'
import { t } from './i18n'
import { restingCrab } from './mood'
import { skyOf } from './sun'
import type { Sky } from './sun'

// The backdrop behind the conversation (backdrop-scene.ts), drawn where the skins mod's look names this mod's scene
// (`/skin sky on`, in its one `$.theme.set`), or the world, the sky with land at the window's foot, under the open
// session strip (`/skin world on`). Any other backdrop is left to whoever set it.

// State refs live in each file that reads them: the scan follows literals, not imports. Reading them is what has
// the drawing made again: `crab` when the session starts or ends a turn, `skyStep` when the sun has moved on.
const crab = atom({ plugin: 'savvy-progress', key: 'crab' } as const, restingCrab(0))
const skyStep = atom({ plugin: 'savvy-progress', key: 'skyStep' } as const, '')
// The chat pane's width in cells, as the app tells it beside the prompt (`floatColumns`): the world keeps its sun and
// moon over the column the side panel leaves in view (backdrop-world.ts). Written only when it changes.
const room = atom({ plugin: 'savvy-progress', key: 'room' } as const, 0)
// The sky the backdrop shows (its phase, the sun's step, the weather), for the modz panel's village to show the same
// one. Written only when it changes: a couple of times an hour.
const shownSky = atom({ plugin: 'savvy-progress', key: 'sky' } as const, null as Sky | null)

type Ui = Record<string, any>

/** The mod whose look names this scene: every mod's hook hears every backdrop. */
const PAINTER = 'skins'
// How often an idle session looks whether the sun has moved a step: the sky follows the hour with no turn running.
const LOOK_MS = 5 * 60_000

// `isWorld`: the world, whose light keeps over the chat column, reads the chat's width; the sky alone does not.
const specOf = async ($: EngineInterface, isWorld = false): Promise<BackdropSpec> => {
  const io = stripIo($)
  const at = await io.now()
  const sky = { ...skyOf(at, await io.place().catch(() => undefined)), weather: await io.weather().catch(() => undefined) }

  return { sky, mood: (await read($, crab)).mood, at, ...(isWorld ? { room: { cols: await read($, room) } } : {}) }
}

// The drawing last made: kept while what it shows is the same, so the app keeps its frame and the loops go on.
let drawn: { key: string; source: string; sky: Sky } | undefined
// The sky last drawn before the hour or the weather moved on, and when: the change plays from it for SETTLE_MS.
let was: Was | undefined
let isWatching = false

// Once a change has played, the drawing is made again without it, so a window that shows it anew (a reload,
// another chat) does not play it twice. `skyStep` is what the drawing reads; any new value has it drawn again.
function settleLater($: EngineInterface): void {
  $.clock.after(SETTLE_MS, () => void update($, skyStep, step => `${step} settled`).catch((cause: unknown) => $.ui.log(`savvy-progress: the sky did not settle: ${String(cause)}`, { to: 'debug' })))
}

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

// A drawing may not write state (it reads and answers): what it has to keep is written from the clock, at once after.
function later($: EngineInterface, failure: string, write: () => Promise<void>): void {
  $.clock.after(0, () => void write().catch((cause: unknown) => $.ui.log(`savvy-progress: ${failure}: ${String(cause)}`, { to: 'debug' })))
}

// The width last kept, and the one waiting to be: a window being dragged sends a burst of widths, and only the last,
// once none has come for SETTLE_ROOM_MS, is written (each write draws the backdrop again).
let heard: number | undefined
const pending = { wanted: undefined as number | undefined, turn: 0 }
const SETTLE_ROOM_MS = 500

// Kept only if no other width came since: `heard` moves once the write went through, so a refused one is tried again.
async function keepRoom($: EngineInterface, kept: number, turn: number): Promise<void> {
  if (turn !== pending.turn) return
  try {
    if ((await read($, room)) !== kept) await update($, room, () => kept)
    heard = kept
  } finally {
    if (turn === pending.turn) pending.wanted = undefined
  }
}

// A width heard: back to the one kept calls off the one waiting; a new one waits its turn.
function hearCols($: EngineInterface, cols: number): void {
  const kept = colsKept(cols)
  if (kept === (pending.wanted ?? heard)) return
  pending.turn += 1
  if (kept === heard) {
    pending.wanted = undefined
    return
  }
  pending.wanted = kept
  const turn = pending.turn
  $.clock.after(SETTLE_ROOM_MS, () => void keepRoom($, kept, turn).catch((cause: unknown) => $.ui.log(`savvy-progress: the chat's width was not kept: ${String(cause)}`, { to: 'debug' })))
}

// What the village is told: the sky as drawn, the sun's place in the backdrop's own steps.
const toldOf = (sky: Sky): Sky => ({ phase: sky.phase, at: Math.round(sky.at * ARC_STEPS) / ARC_STEPS, ...(sky.weather === undefined ? {} : { weather: sky.weather }) })

async function tell($: EngineInterface, sky: Sky): Promise<void> {
  const told = toldOf(sky)
  if (JSON.stringify(await read($, shownSky)) !== JSON.stringify(told)) await update($, shownSky, () => told)
}

// Hears the chat pane's width where the app asks what stands beside the prompt, and passes the ask on untouched:
// registered before the foot scene's hook (register.tsx), so it hears every ask whatever that hook answers.
function hearRoom(on: On): void {
  on('ui.render', { component: 'BesidePrompt' } as never, async ($, e, next) => {
    const cols = (e.props as { floatColumns?: unknown }).floatColumns
    if (e.surface === 'desktop' && typeof cols === 'number' && cols > 0) hearCols($, cols)

    return next(e)
  }).catch(($, e, next) => next(e))
}

export function onBackdrop(on: On): void {
  hearRoom(on)
  // `as never`: the types this is checked against (Claude Code 2.1.296) name no Backdrop.
  on('ui.render', { component: 'Backdrop' } as never, async ($, e, next) => {
    const ui = $.ui.resolve(e) as Ui
    const asked = e.props as { scene?: unknown; plugin?: unknown }
    const isWorld = asked.scene === WORLD_SCENE
    if ((asked.scene !== SKY_SCENE && !isWorld) || asked.plugin !== PAINTER || !('Svg' in ui)) return next(e)
    const { Svg } = ui
    watch($)
    await read($, skyStep)
    const spec = await specOf($, isWorld)
    const now = spec.at ?? 0
    // The first drawing of a run has nothing to move on from; later ones show the hour or the weather moving.
    if (drawn !== undefined && isMoved(drawn.sky, spec.sky)) {
      was = { sky: drawn.sky, at: now }
      settleLater($)
    }
    const moving = was !== undefined && now - was.at < SETTLE_MS ? was : undefined
    // The scene's name leads the key: the sky and the world show the same facts in different drawings.
    const key = `${String(asked.scene)} ${backdropKey(spec)}${moving === undefined ? '' : ` moving ${moving.at}`}`
    if (drawn?.key !== key) {
      const shown = { ...spec, was: moving }
      drawn = { key, sky: spec.sky, source: isWorld ? worldSvg(shown) : backdropSvg(shown) }
      later($, 'the panel was not told the sky', () => tell($, spec.sky))
    }

    return <Svg source={drawn.source} alt={t().backdropAlt} isInteractive />
  }).catch(($, e, next) => next(e))
}

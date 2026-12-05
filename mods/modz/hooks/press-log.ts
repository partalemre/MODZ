// A record of every press that reaches the engine, kept on this machine. A press a desktop drops before it sends
// (the engine asleep, a button whose label changed, a press still waiting) leaves no line anywhere, so "nothing
// happens when I click" could not be told from "the click arrived and its work failed". With this file it can:
// a click with no line here never left the app.
import type { EngineInterface, Register } from 'claude-code'

import { diskOf } from './disk'
import { homeOf } from './market'

type On = Parameters<Register>[0]

const KEPT = 300
// A key may carry a person's words (an idea's text, a note's path): only its start is kept.
const KEY_MAX = 48
const ID_SHOWN = 8
// A failure's message is kept to its start, as a key is.
const ERROR_MAX = 200
const FILE = 'modz-presses.log'
// Lines not yet on disk: the engine's start waits here for the first press, so a session nobody clicks in writes nothing.
const waiting: string[] = []

// A test engine has no clock of its own.
const nowOf = ($: EngineInterface): Promise<number> => $.clock.now().catch(() => Date.now())

const stamp = (ms: number): string => new Date(ms).toISOString()

// One file for every session, the newest lines only, so it never grows; none when the machine names no home.
async function fileOf($: EngineInterface): Promise<string | undefined> {
  const disk = diskOf($)
  const dir = (await disk.env.configDir().catch(() => undefined)) ?? (await homeOf(disk).then(home => (home === undefined ? undefined : `${home}/.claude`)))

  return dir === undefined ? undefined : `${dir}/${FILE}`
}

// shortcut: read, add, write; two sessions writing at the same moment can lose a line. Upgrade to one file per
// session with a sweep of old ones if a lost line ever hides a press.
async function flush($: EngineInterface): Promise<void> {
  const path = await fileOf($)
  if (path === undefined || waiting.length === 0) return
  const id = (await $.session.id().catch(() => '')).slice(0, ID_SHOWN)
  const fresh = waiting.splice(0).map(line => `${line} #${id}`)
  const kept = (await $.fs.read(path).catch(() => '')).split('\n').filter(Boolean)
  await $.fs.write(path, `${[...kept, ...fresh].slice(-KEPT).join('\n')}\n`)
}

const quiet = ($: EngineInterface) => (cause: unknown) => $.ui.log(`modz: the press record could not be written: ${String(cause)}`, { to: 'debug' })

// When the engine came up: a press right after this line was one that woke it. Called from the hub's own
// `session.start` hook, since a module may hook that event once.
export const noteEngineUp = async ($: EngineInterface): Promise<void> => {
  waiting.push(`${stamp(await nowOf($))} engine up`)
}

export function wirePressLog(on: On): void {
  // Every plugin's presses, with how long the handler took and whether it failed.
  on('ui.press', { plugin: '*' }, async ($, e, next) => {
    const at = await nowOf($)
    const line = (end: string) => {
      waiting.push(`${stamp(at)} ${e.plugin} ${e.element.slice(0, KEY_MAX)} @${e.component} ${end}`)

      return flush($).catch(quiet($))
    }
    try {
      const pressed = await next(e)
      void line(`ok ${(await nowOf($)) - at}ms`)

      return pressed
    } catch (cause) {
      void line(`failed: ${String(cause).slice(0, ERROR_MAX)}`)
      throw cause
    }
  })
}

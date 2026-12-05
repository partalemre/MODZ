// A record of every press that reaches the engine, kept on this machine. A press a desktop drops before it sends
// (the engine asleep, a button whose label changed, a press still waiting) leaves no line anywhere, so "nothing
// happens when I click" could not be told from "the click arrived and its work failed". With this file it can:
// a click with no line here never left the app. One file per session, the newest lines only.
import type { EngineInterface, Register } from 'claude-code'

import { diskOf } from './disk'
import { homeOf } from './market'

type On = Parameters<Register>[0]

const KEPT = 200
const lines: string[] = []
let file: Promise<string | undefined> | undefined

const stamp = (ms: number): string => new Date(ms).toISOString()

async function fileOf($: EngineInterface): Promise<string | undefined> {
  const disk = diskOf($)
  const dir = (await disk.env.configDir().catch(() => undefined)) ?? `${await homeOf(disk)}/.claude`
  const id = await $.session.id().catch(() => undefined)

  return id === undefined ? undefined : `${dir}/modz-presses/${id}.log`
}

async function note($: EngineInterface, line: string): Promise<void> {
  lines.push(line)
  if (lines.length > KEPT) lines.splice(0, lines.length - KEPT)
  file ??= fileOf($)
  const path = await file
  if (path !== undefined) await $.fs.write(path, `${lines.join('\n')}\n`)
}

const quiet = ($: EngineInterface) => (cause: unknown) => $.ui.log(`modz: the press record could not be written: ${String(cause)}`, { to: 'debug' })

// When the engine came up: a press right after this line was one that woke it. Called from register.tsx's own
// session.start, since the engine refuses a second unmatched hook on one event and then loads none of the module.
export const noteEngineUp = async ($: EngineInterface): Promise<void> => note($, `${stamp(await $.clock.now())} engine up`).catch(quiet($))

export function wirePressLog(on: On): void {
  // Every plugin's presses, with how long the handler took and whether it failed.
  on('ui.press', { plugin: '*' }, async ($, e, next) => {
    const at = await $.clock.now()
    const line = (end: string) => note($, `${stamp(at)} ${e.plugin} ${e.element} @${e.component} ${end}`).catch(quiet($))
    try {
      const pressed = await next(e)
      void line(`ok ${(await $.clock.now()) - at}ms`)

      return pressed
    } catch (cause) {
      void line(`failed: ${String(cause).slice(0, 200)}`)
      throw cause
    }
  })
}

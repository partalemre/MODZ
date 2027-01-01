// A drawing of the panel that throws or runs out of time. It is never left blank and never left as it fell: what
// failed is written down (press-log.ts, so `/modz check` can still say it after the app was quit), a plain page with a
// way back and a "try again" stands in, and the panel is drawn again by itself a little later.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, RenderElement } from 'claude-code'

import { HomeButton } from './kit/home'
import { noteFault } from './press-log'
import { hubWords } from './words'

type Ui = Record<string, any>

// The hub's own beat (cards.ts): every page reads it, so moving it draws the panel anew.
const beatAtom = atom({ plugin: 'modz', key: 'beat' } as const, 0)
const SECOND = 1_000
// After each failed draw in a row the next try waits longer, and past the last one the panel waits for the person or
// for something it shows to change: a drawing that can never work must not keep the computer busy.
const WAITS = [3 * SECOND, 15 * SECOND, 60 * SECOND]
// A failing panel may be asked for many times a minute: one line of record each minute is enough.
const NOTED_EVERY = 60 * SECOND

const fallen = { tries: 0, isWaiting: false, notedAt: new Map<string, number>() }

/** The wait before the next try, or null when there were enough of them. */
export const waitAfter = (tries: number): number | null => WAITS[tries] ?? null

/** The panel was drawn whole: the next failure starts from the shortest wait. */
export const drawnWhole = (): void => {
  fallen.tries = 0
}

const drawAgain = ($: EngineInterface): Promise<unknown> =>
  update($, beatAtom, n => n + 1).catch(cause => $.ui.log(`modz: the panel could not be drawn again: ${String(cause)}`, { to: 'debug' }))

/** Writes a failed draw down and has the panel drawn again later. `what` is the page that failed. */
export async function drawFell($: EngineInterface, what: string, reason: string): Promise<void> {
  const now = await $.clock.now().catch(() => Date.now())
  const last = fallen.notedAt.get(what)
  if (last === undefined || now - last >= NOTED_EVERY) {
    fallen.notedAt.set(what, now)
    // Not from the draw itself: there the engine refuses a write.
    $.clock.after(0, () => noteFault($, { at: now, what, reason }))
  }
  const wait = waitAfter(fallen.tries)
  if (fallen.isWaiting || wait === null) return
  fallen.isWaiting = true
  fallen.tries += 1
  $.clock.after(wait, () => {
    fallen.isWaiting = false
    void drawAgain($)
  })
}

/** What stands in for a page that could not be drawn. It reads nothing that could fail it in turn. */
export async function fallenPage($: EngineInterface, ui: Ui, page: { title?: string; onHome: (() => void) | null }): Promise<RenderElement> {
  // Read so that the beat draws this page again too.
  await read($, beatAtom).catch(() => 0)
  const { Box, Text, Button } = ui
  const words = hubWords().fallen

  return (
    <Box flexDirection="column" rowGap={1}>
      {page.onHome === null ? null : HomeButton(ui, page.onHome, page.title)}
      <Text>{words.said}</Text>
      <Text dimColor>{words.next}</Text>
      <Button key="modz-draw-again" label={words.again} variant="secondary" onPress={() => drawAgain($)} />
    </Box>
  )
}

// An experiment, off unless MODZ_PEEK=dock: the detail card shown by hover WITHOUT moving the chat. A row and its card
// share a hover group (`scope`); the card is drawn hidden, placed out of the flow, in the band over the message box,
// and the group reveals it there while the pointer rests on the row. The desktop draws such a placed card in that band
// as a floating card over the chat (renderer read, 2026-12-06). The cell beside the message box was the first choice
// (it floats with no frame of the app's), but the engine refuses any hover there ("draws only Box, Text and Client,
// with no hover", 2.1.335). The band's anchor is a row of no height; whether the app still draws its own frame
// around it is unseen. The newest rows' cards are kept in one value the band reads. If the app refuses this, nothing
// else depends on it: the rows keep their press-to-open card.
import type { EngineInterface, Register, RenderElement } from 'claude-code'

import { lang } from './kit/lang'
import { peekCard } from './plain-card'
import type { Peek } from './plain-peek'

type On = Parameters<Register>[0]
type Ui = Record<string, any>
export type Docked = { id: string; peek: Peek }

const DOCK_MAX = 8
const SCOPE_MAX = 64
// How wide the cards float, in cells, within the band's own width.
const PLACE = { widest: 80, narrowest: 30 }

let asked: Promise<boolean> | undefined
/** Whether the person turned the dock on (`MODZ_PEEK=dock`); read once a load. */
export function isDockOn($: EngineInterface): Promise<boolean> {
  asked ??= $.env.get('MODZ_PEEK').then(value => value === 'dock', () => false)

  return asked
}

/** The hover group a row and its docked card share. */
export const scopeOf = (id: string): string => `peek-${id}`.slice(0, SCOPE_MAX)

const isDockList = (value: unknown): value is Docked[] => Array.isArray(value) && value.every(one => typeof one?.id === 'string' && typeof one?.peek === 'object')

/** Keeps the rows' newest cards for the cell: written after the draw (a draw may not write), only when it changes. */
export function dockNote($: EngineInterface, entries: readonly Docked[]): void {
  if (entries.length === 0) return
  $.clock.after(0, async () => {
    const { value } = await $.state.get({ plugin: 'modz', key: 'dock' })
    const kept = isDockList(value) ? value : []
    const fresh = new Set(entries.map(one => one.id))
    const next = [...kept.filter(one => !fresh.has(one.id)), ...entries].slice(-DOCK_MAX)
    if (JSON.stringify(next) !== JSON.stringify(kept)) await $.state.set({ plugin: 'modz', key: 'dock' }, next)
  })
}

// One hidden card, shown while its row is under the pointer; on the window's ground, as it floats over the chat.
function docked(ui: Ui, one: Docked, width: number): RenderElement {
  const { Box } = ui

  return (
    <Box position="absolute" bottom={0} right={0} width={width} display="none" hover={{ scope: scopeOf(one.id), display: 'flex' }} backgroundColor="inverseText">
      {peekCard(ui, one.peek, { id: one.id, lang: lang() })}
    </Box>
  )
}

export function wireDock(on: On): void {
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const under = await next(e)
    if (e.surface !== 'desktop' || e.props.hasSurvey || !(await isDockOn($))) return under
    const { value } = await $.state.get({ plugin: 'modz', key: 'dock' })
    const list = isDockList(value) ? value : []
    if (list.length === 0) return under
    const ui = $.ui.resolve(e) as Ui
    const { Box } = ui
    const room = (e.props as { maxColumns?: number }).maxColumns ?? PLACE.widest
    const width = Math.max(PLACE.narrowest, Math.min(PLACE.widest, Math.floor(room)))

    return (
      <Box flexDirection="column">
        {under}
        <Box height={0} width="100%">
          {list.map(one => docked(ui, one, width))}
        </Box>
      </Box>
    )
  }).catch(($, e, next) => next(e))
}

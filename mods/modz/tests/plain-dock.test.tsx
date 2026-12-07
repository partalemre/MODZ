// The experimental hover dock (MODZ_PEEK=dock): a row and its card share a hover group, and the card waits hidden,
// placed out of the flow, in the band over the message box. Off by default: then no row names a group and the band
// is left to whoever draws it.
import { expect, mock } from 'claude-code/testing'
import { test } from './budget'

import { stubWorld } from './world'

const ROW = { type: 'Text', props: {}, children: ['engine row'] }
const SITE = { plugin: 'modz', viewport: { columns: 100, rows: 40 } } as const
const BAND = { ...SITE, surface: 'desktop' as const, component: 'AbovePrompt', requestId: 'band', props: { hasSurvey: false, isWorking: false, maxRows: 20, maxColumns: 95 } }
const props = { tool_use_id: 'dock-a', tool: 'Edit', input: { file_path: '/w/index.js', old_string: 'a = 1', new_string: 'a = 2' }, isRunning: false, isErrored: false, isInterrupted: false }

const all = (node: any, is: (node: any) => boolean): any[] => [...(is(node) ? [node] : []), ...(node?.children ?? []).flatMap((child: any) => all(child, is))]
const scoped = (node: any) => all(node, one => typeof one?.hover?.scope === 'string')

async function start($: any, on: any, env: Record<string, string>) {
  const clock = mock.clock(on, { now: 1_000 })
  stubWorld(on, { hasOwnClock: true, env })
  on('ui.render', () => ROW)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/w' })

  return clock
}

test('dock on: the row joins its card`s group, and the band over the message box holds the card hidden in it, placed out of the flow', async ($, on) => {
  const clock = await start($, on, { MODZ_LANG: 'tr', MODZ_PEEK: 'dock' })
  const row = await $.ui.mount({ ...SITE, surface: 'desktop', component: 'ToolUse', requestId: 'dock-a', props })
  expect(scoped(await row.drawn()).map(one => one.hover.scope)).toEqual(['peek-dock-a'])
  await clock.advance(10)
  const cell = await $.ui.mount(BAND as never)
  const cards = all(await cell.drawn(), one => one?.props?.display === 'none')
  expect(cards).toHaveLength(1)
  expect(cards[0].hover).toEqual({ scope: 'peek-dock-a', display: 'flex' })
  expect(cards[0].props.position).toBe('absolute')
  // Box and Text alone there: no code block, no button.
  expect(all(cards[0], one => one?.type === 'Markdown' || one?.type === 'Button')).toEqual([])
})

test('dock off (the default): no row names a group and the band is the engine`s', async ($, on) => {
  await start($, on, { MODZ_LANG: 'tr' })
  const row = await $.ui.mount({ ...SITE, surface: 'desktop', component: 'ToolUse', requestId: 'dock-b', props: { ...props, tool_use_id: 'dock-b' } })
  expect(scoped(await row.drawn())).toEqual([])
  const cell = await $.ui.mount(BAND as never)
  expect(all(await cell.drawn(), one => one?.props?.display === 'none')).toEqual([])
})

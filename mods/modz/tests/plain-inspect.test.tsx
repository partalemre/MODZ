// The panel's inspector: resting the pointer on a chat row shows its card floating at the foot of the modz panel's
// front page. The row and its card share a hover group; the panel reads one still value, written only when it changes.
import { expect, mock } from 'claude-code/testing'
import { test } from './budget'

import { withRecent } from '../hooks/plain-recent'
import { peekOf } from '../hooks/plain-peek'
import { stubWorld } from './world'

const ROW = { type: 'Text', props: {}, children: ['engine row'] }
const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', surface: 'desktop', props: {}, viewport: { columns: 60, rows: 40 } } as const
const edit = (id: string) => ({ tool_use_id: id, tool: 'Edit', input: { file_path: '/w/index.js', old_string: 'a = 1', new_string: 'a = 2' }, isRunning: false, isErrored: false, isInterrupted: false })
const all = (node: any, is: (node: any) => boolean): any[] => [...(is(node) ? [node] : []), ...(node?.children ?? []).flatMap((child: any) => all(child, is))]

test('a chat row`s card waits hidden at the foot of the panel, in the row`s hover group, under a picture that draws in', async ($: any, on: any) => {
  const clock = mock.clock(on, { now: 1_000 })
  stubWorld(on, { hasOwnClock: true, env: { MODZ_LANG: 'tr' } })
  on('session.attach', (_: unknown, e: any) => ({ clientId: e.clientId }))
  on('ui.render', { component: 'ToolUse' }, () => ROW)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/w' })
  const row = await $.ui.mount({ plugin: 'modz', viewport: { columns: 100, rows: 40 }, surface: 'desktop', component: 'ToolUse', requestId: 'insp-a', props: edit('insp-a') })
  expect(all(await row.drawn(), node => node?.hover?.scope === 'peek-insp-a').length).toBeGreaterThan(0)
  await clock.advance(10)
  const hub = await $.ui.mount(PANE)
  const anchor = all(await hub.drawn(), node => node?.props?.key === 'peek-inspector')[0]
  const cards = all(anchor, node => node?.props?.display === 'none')
  expect(cards).toHaveLength(1)
  expect(cards[0].hover).toEqual({ scope: 'peek-insp-a', display: 'flex' })
  expect(cards[0].props.position).toBe('absolute')
  const pic = all(cards[0], node => node?.type === 'Svg')[0]
  expect(pic.props.isInteractive).toBe(true)
  expect(pic.props.source).toContain('prefers-reduced-motion')
})

test('the list keeps the newest eight and is the same value when nothing changed, so the panel is not redrawn for it', () => {
  const peek = peekOf({ tool: 'Bash', input: { command: 'ls' }, output: 'a' }, 'tr')!
  const one = (id: string) => ({ id, peek })
  const kept = Array.from({ length: 8 }, (_, i) => one(`c${i}`))
  expect(withRecent(kept, [one('c9')]).map(entry => entry.id)).toEqual(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c9'])
  expect(withRecent(kept, [one('c7')])).toEqual(kept)
})

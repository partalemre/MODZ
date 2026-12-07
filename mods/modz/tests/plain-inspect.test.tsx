// The panel's inspector: resting the pointer on a chat row shows its card floating at the foot of the modz panel's
// front page. The cards live in the mod's memory and reach the inspector's own Client by its asking: new cards
// write no state and redraw no page (a page redraw resets hover there, the flicker of PR #154).
import { expect, mock } from 'claude-code/testing'
import { test } from './budget'

import { stubWorld } from './world'

const ROW = { type: 'Text', props: {}, children: ['engine row'] }
const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', surface: 'desktop', props: {}, viewport: { columns: 60, rows: 40 } } as const
const call = (id: string, more: Record<string, unknown> = {}) => ({ tool_use_id: id, tool: 'Bash', input: { command: `echo ${id}`, description: `Adım ${id}` }, isRunning: false, isErrored: false, isInterrupted: false, output: { stdout: id }, ...more })
const all = (node: any, is: (node: any) => boolean): any[] => [...(is(node) ? [node] : []), ...(node?.children ?? []).flatMap((child: any) => all(child, is))]

async function start($: any, on: any) {
  const clock = mock.clock(on, { now: 1_000 })
  const { seen } = stubWorld(on, { hasOwnClock: true, env: { MODZ_LANG: 'tr' } })
  const writes: string[] = []
  on('state.set', (_: unknown, e: any, next: any) => (writes.push(`${e.plugin}.${e.key}`), next(e)))
  on('session.attach', (_: unknown, e: any) => ({ clientId: e.clientId }))
  on('ui.render', { component: 'ToolUse' }, () => ROW)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/w' })

  return { clock, seen, writes }
}
const row = ($: any, props: ReturnType<typeof call>) => $.ui.mount({ plugin: 'modz', viewport: { columns: 100, rows: 40 }, surface: 'desktop', component: 'ToolUse', requestId: props.tool_use_id, props })

test('a row`s card waits hidden in the inspector`s Client at the panel`s foot, in the row`s hover group', async ($: any, on: any) => {
  await start($, on)
  const one = await row($, call('insp-a'))
  expect(all(await one.drawn(), node => node?.hover?.scope === 'peek-insp-a').length).toBeGreaterThan(0)
  const hub = await $.ui.mount(PANE)
  const client = all(await hub.drawn(), node => node?.type === 'Client')[0]
  expect(client.props.module).toBe('hooks/plain-inspect-client.tsx')
  const inside: any = await hub.drawn({ in: 'peek-inspector' })
  const hidden = all(inside, node => node?.props?.display === 'none')
  expect(hidden).toHaveLength(1)
  expect(hidden[0].hover).toEqual({ scope: 'peek-insp-a', display: 'flex' })
  // The card is no wider than the desktop draws a floating card in a panel (360 px).
  expect(client.props.props.width).toBeLessThanOrEqual(48)
})

test('twenty tool calls, each started and ended, write no state and draw the page no more; the Client is handed them', async ($: any, on: any) => {
  const { clock, seen, writes } = await start($, on)
  const hub = await $.ui.mount(PANE)
  const [draws, wrote] = [seen.draws, writes.length]
  for (let i = 0; i < 20; i++) {
    const id = `burst-${i}`
    const live = await row($, call(id, { isRunning: true, output: undefined }))
    await live.unmount()
    const done = await row($, call(id))
    await done.unmount()
    await clock.advance(100)
  }
  expect(seen.draws - draws).toBe(0)
  expect(writes.slice(wrote).filter(name => name.startsWith('modz.'))).toEqual([])
  // The Client asks; it is handed the newest cards, at most 24, and the page is still not drawn again.
  await hub.post({ version: -1, columns: 60 }, { in: 'peek-inspector' })
  await hub.post({ version: -1, columns: 60 }, { in: 'peek-inspector' })
  expect(seen.draws - draws).toBe(0)
  expect(writes.slice(wrote).filter(name => name.startsWith('modz.'))).toEqual([])
  const inside: any = await hub.drawn({ in: 'peek-inspector' })
  const scopes = all(inside, node => node?.props?.display === 'none').map(node => node.hover.scope)
  expect(scopes).toHaveLength(20)
  expect(scopes.at(-1)).toBe('peek-burst-19')
  expect(JSON.stringify(inside).length).toBeLessThan(100_000)
})

test('the inspector keeps the newest 24 cards, each where it first stood, and its tree stays under a Client`s limit', async ($: any, on: any) => {
  const { clock } = await start($, on)
  const long = { stdout: Array.from({ length: 40 }, (_, k) => `line ${k} ${'x'.repeat(70)}`).join('\n') }
  for (let i = 0; i < 30; i++) await (await row($, call(`many-${i}`, { output: long }))).unmount()
  // A card drawn again stays where it was in the list.
  await (await row($, call('many-10', { output: long }))).unmount()
  await clock.advance(10)
  const hub = await $.ui.mount(PANE)
  const inside: any = await hub.drawn({ in: 'peek-inspector' })
  const scopes = all(inside, node => node?.props?.display === 'none').map(node => node.hover.scope)
  expect(scopes).toHaveLength(24)
  expect(scopes[0]).toBe('peek-many-6')
  expect(scopes.at(-1)).toBe('peek-many-29')
  expect(JSON.stringify(inside).length).toBeLessThan(100_000)
})

test('24 cards each at their bounds still fit a Client: the oldest go first, the props and tree under 100000', async ($: any, on: any) => {
  const { clock } = await start($, on)
  const wide = (k: number) => Array.from({ length: 80 }, (_, n) => `${k}-${n} ${'é'.repeat(180)}`).join('\n')
  for (let i = 0; i < 24; i++) {
    const edit = { tool_use_id: `big-${i}`, tool: 'Edit', input: { file_path: `/w/src/deep/${'d'.repeat(60)}/f${i}.ts`, old_string: wide(i), new_string: wide(i + 1) }, isRunning: false, isErrored: false, isInterrupted: false }
    await (await row($, (i % 2 === 0 ? edit : call(`big-${i}`, { output: { stdout: wide(i), stderr: wide(i) } })) as ReturnType<typeof call>)).unmount()
  }
  await clock.advance(10)
  const hub = await $.ui.mount(PANE)
  const client = all(await hub.drawn(), node => node?.type === 'Client')[0]
  const inside: any = await hub.drawn({ in: 'peek-inspector' })
  const sizes = { props: JSON.stringify(client.props.props).length, tree: JSON.stringify(inside).length, cards: client.props.props.cards.length }
  expect(sizes.props).toBeLessThan(100_000)
  expect(sizes.tree).toBeLessThan(100_000)
  expect(client.props.props.cards.at(-1).scope).toBe('peek-big-23')
})

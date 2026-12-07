import { expect, test } from 'claude-code/testing'

import { newFake, paneOf, stub } from './stubs'

// A desktop clicks the tree it last painted. Every redraw keeps each button's press handle, so a click
// on an earlier tree still lands.

const PANE = paneOf('desktop')

function handlesOf(node: any, out: Record<string, number> = {}): Record<string, number> {
  if (node === null || typeof node !== 'object') return out
  if (node.press !== undefined && typeof node.props?.key === 'string') out[`${node.type}:${node.props.key}`] = node.press.handle
  for (const child of node.children ?? []) handlesOf(child, out)

  return out
}

test('a pane redraw keeps every button’s press handle', async ($: any, on: any) => {
  stub(on, newFake({ refs: 'refs/checkpoints/s/1\tc1\t100\tfix login', diff: 'M\0a.ts\0' }))
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/w' })
  await $.command.run({ command: 'checkpoints', args: '' })
  const pane = await $.ui.mount(PANE)
  const before = handlesOf(await pane.drawn())
  await pane.redraw({ ...PANE.props, isFocused: !PANE.props.isFocused })

  expect(Object.keys(before).length).toBeGreaterThan(0)
  expect(handlesOf(await pane.drawn())).toEqual(before)
  // The rail's mark keeps its columns beside a long prompt, so every row's words start at the same place.
  for (const mark of await pane.findAll({ key: 'mark' })) expect(mark.props.flexShrink).toBe(0)
  // No press relies on a blank label: a blank one is a 28 px box at the row's edge in the app (kit/press.tsx).
  for (const b of await pane.findAll({ type: 'Button' })) expect(String(b.props.label)).not.toMatch(/^[\s\u3164\u2800]*$/)
  await pane.press({ key: 'cp-undo-refs/checkpoints/s/1' })
  expect(await pane.find({ key: 'cp-confirm' })).toBeDefined()
})

test('desktop: the undo card names its files as links; one inside the session is the app\'s to open in Claude', async ($: any, on: any) => {
  const fake = newFake({ refs: 'refs/checkpoints/s/1\tc1\t100\tfix login', diff: 'M\0src/a.ts\0' })
  stub(on, fake)
  on('fs.stat', (_: any, e: any) => {
    if (e.path !== '/w/src/a.ts') throw new Error(`ENOENT ${e.path}`)
    return { value: { kind: 'file', size: 1, mtimeMs: 1, isLink: false } }
  })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/w' })
  await $.command.run({ command: 'checkpoints', args: '' })
  const pane = await $.ui.mount(PANE)
  await pane.press({ key: 'cp-undo-refs/checkpoints/s/1' })
  const name = (await pane.find({ key: 'cp-file-src/a.ts' })) as any
  expect(name?.type).toBe('Markdown')
  expect(name?.props.text).toBe('[a.ts](<file:///w/src/a.ts>)')
  // The app opens it in Claude's own file pane: the mod takes no press, so it never opens twice.
  expect(name?.props.pressableLinks).toBeUndefined()
  expect(fake.calls.some(call => call.argv.at(-1) === '/w/src/a.ts')).toBe(false)
})

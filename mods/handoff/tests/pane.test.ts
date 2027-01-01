import { expect, test } from 'claude-code/testing'

import { MINUTE, buttonsOf, modz, newWorld, nextChat, paneOf, said, start, stub, takeNote } from './stubs'

// The Handoff pane: empty, with a note (preview, age, handing on), toggled, deleted; the way back to MODZ.

function handlesOf(node: any, out: Record<string, number> = {}): Record<string, number> {
  if (node === null || typeof node !== 'object') return out
  if (node.press !== undefined && typeof node.props?.key === 'string') out[`${node.type}:${node.props.key}`] = node.press.handle
  for (const child of node.children ?? []) handlesOf(child, out)

  return out
}

for (const surface of ['terminal', 'desktop'] as const) {
  test(`${surface}: with no note the pane offers to write one`, async ($: any, on: any) => {
    const world = newWorld()
    stub(on, world)
    await start($, surface)
    const pane = await $.ui.mount(paneOf(surface))

    expect(buttonsOf(await pane.drawn())).toEqual(['handoff-write-now'])
    await pane.press({ key: 'handoff-write-now' })
    expect(Object.keys(world.files)).toHaveLength(1)
    expect(buttonsOf(await pane.drawn())).toEqual(['handoff-turn-off', 'handoff-write-now', 'handoff-delete'])
  })

  test(`${surface}: a note shows its preview and its state; the toggle and delete work`, async ($: any, on: any) => {
    const world = newWorld({ messages: [said('user', 'fix login')] })
    const clock = stub(on, world)
    await start($, surface)
    await $.command.run({ command: 'handoff', args: '' })
    await clock.advance(12 * MINUTE)
    const pane = await $.ui.mount(paneOf(surface))

    expect((await pane.find({ type: 'Markdown' }))).toBeDefined()
    expect(await pane.find({ type: 'Button', text: "Don't hand it on" })).toBeDefined()
    await pane.press({ key: 'handoff-turn-off' })
    expect(((await pane.find({ key: 'handoff-turn-on' })) as any)?.props.label).toBe('Hand it to the next chat')
    expect(await pane.find({ key: 'handoff-turn-off' })).toBeUndefined()

    const [path] = Object.keys(world.files)
    await pane.press({ key: 'handoff-delete' })
    expect(world.files[path!]).toBeUndefined()
    expect(world.argv.some(argv => argv[0] === 'rm')).toBe(false)
    expect(world.store['latest:/w']).toBeUndefined()
    expect(buttonsOf(await pane.drawn())).toEqual(['handoff-write-now'])
  })

  test(`${surface}: with the hub on "‹ modz" comes first and writes home; a hub press opens the pane`, { plugins: [modz] }, async ($: any, on: any) => {
    const world = newWorld()
    stub(on, world)
    await start($, surface)
    await $.command.run({ command: 'modz-open', args: 'handoff' })
    expect(world.opened).toEqual(['handoff'])
    await $.command.run({ command: 'hub-on', args: '' })
    const pane = await $.ui.mount(paneOf(surface))

    expect(buttonsOf(await pane.drawn())[0]).toBe('modz-home')
    // The page's name stands beside the way back as Text; the button's own label never changes.
    expect(await pane.find({ type: 'Text', text: /^(Sonraki sohbete not|Note for the next chat)$/ })).toBeDefined()
    expect((await pane.find({ key: 'modz-home' }))?.props?.label).toBe('‹ modz')
    await pane.press({ key: 'modz-home' })
    const heard = JSON.parse((await $.command.run({ command: 'hub-heard', args: '' })).text)
    expect(typeof heard[0].at).toBe('number')
  })

  test(`${surface}: a redraw keeps every button's press handle`, async ($: any, on: any) => {
    stub(on, newWorld())
    await start($, surface)
    await $.command.run({ command: 'handoff', args: '' })
    const pane = await $.ui.mount(paneOf(surface))
    const before = handlesOf(await pane.drawn())
    await pane.redraw({ ...paneOf(surface).props, isFocused: false })

    expect(Object.keys(before).length).toBeGreaterThan(0)
    expect(handlesOf(await pane.drawn())).toEqual(before)
  })
}

test('desktop: the empty card says its whole sentence as words, and only the latest note is framed', async ($: any, on: any) => {
  stub(on, newWorld())
  await start($, 'desktop')
  const pane = await $.ui.mount(paneOf('desktop', 34))
  const framed = (await pane.findAll({ type: 'Box' })).filter((box: any) => box.props?.borderStyle !== undefined)

  // A drawing would cut the sentence with "…" in a narrow pane; Text wraps it whole.
  expect(await pane.find({ type: 'Text', text: /^No note yet\..*continue from it\.$/ })).toBeDefined()
  expect(framed).toHaveLength(1)
  // No heading over an empty list.
  expect(await pane.find({ type: 'Text', text: 'Older notes' })).toBeUndefined()
})

test('a note a later chat took says so, and offers no toggle', async ($: any, on: any) => {
  const world = newWorld()
  stub(on, world)
  await start($, 'terminal')
  await $.command.run({ command: 'handoff', args: '' })
  await nextChat($, world, 's2')
  await takeNote($)
  const pane = await $.ui.mount(paneOf('terminal'))

  expect(await pane.find({ text: /A later chat already took it in/ })).toBeDefined()
  expect(buttonsOf(await pane.drawn())).toEqual(['handoff-write-now', 'handoff-delete'])
})

test('with the hub on the opened pane reports itself shown, and steps aside when another pane takes the panel', { plugins: [modz] }, async ($: any, on: any) => {
  const shown: unknown[] = []
  const closed: unknown[] = []
  on('state.set', { plugin: 'handoff', key: 'shown' }, (_: any, e: any, next: any) => (shown.push(e.value?.pane), next(e)))
  on('ui.close', (_: any, e: any) => (closed.push(e.id), { value: undefined }))
  stub(on, newWorld())
  await start($, 'desktop')
  await $.command.run({ command: 'handoff', args: 'show' })
  // The hub is off: nothing to step aside for.
  expect(shown).toEqual([])
  await $.command.run({ command: 'hub-on', args: '' })
  await $.command.run({ command: 'modz-open', args: 'handoff' })
  expect(shown).toEqual(['handoff'])
  await $.command.run({ command: 'modz-stage', args: 'handoff' })
  expect(closed).toEqual([])
  await $.command.run({ command: 'modz-stage', args: 'usage' })
  expect(closed).toEqual(['handoff'])
})

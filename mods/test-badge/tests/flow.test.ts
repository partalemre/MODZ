import { expect, test } from 'claude-code/testing'

import { ESLINT_FAIL, bandOf, done, editAndRun, newWorld, paneOf, result, setup } from './world'

const SURFACES = ['terminal', 'desktop'] as const

// Every Svg alt in a drawn tree: what the desktop's pictures say.
function alts(tree: any): string[] {
  if (tree === null || typeof tree !== 'object') return []
  if (Array.isArray(tree)) return tree.flatMap(alts)
  const own = tree.type === 'Svg' ? [String(tree.props?.alt ?? '')] : []

  return [...own, ...alts(tree.children ?? tree.props?.children ?? [])]
}

const shown = async (ui: any, surface: string): Promise<string> =>
  [...(surface === 'desktop' ? alts(await ui.drawn()) : []), ...(await ui.findAll({ type: 'Text' })).map((t: any) => t.text)].join('\n')

// The failure rows' open buttons, in the order they are drawn.
// A failure's "open" is a Button, or on the desktop for a file inside the session a link the app opens in Claude.
const openKeys = async (pane: any): Promise<string[]> =>
  [...(await pane.findAll({ type: 'Button' })), ...(await pane.findAll({ type: 'Markdown' }))].map((b: any) => String(b.props.key ?? b.key ?? '')).filter((key: string) => key.startsWith('tb-open-'))

test('a turn that edited source runs tests then lint, niced, 5s after it ends', async ($: any, on: any) => {
  const world = newWorld()
  const clock = await setup($, on, world)

  await $.tool.call({ tool: 'Edit', file_path: '/w/src/a.ts', old_string: 'a', new_string: 'b' })
  await $.turn.complete(done('t1'))
  await clock.advance(4_000)
  expect(world.runs).toEqual([])
  await clock.advance(1_500)
  expect(world.runs).toEqual([
    ['nice', '-n', '10', 'npm', 'run', '--silent', 'test'],
    ['nice', '-n', '10', 'npm', 'run', '--silent', 'lint'],
  ])
  expect(world.statuses.at(-1)).toBe('testler 41/42 · yazım kuralları: 2 hata · az önce')
})

test('the status line holds a failure only: a green run clears it', async ($: any, on: any) => {
  const world = newWorld({ outs: { test: ' Tests  42 passed (42)', lint: '' }, code: 0 })
  await editAndRun($, await setup($, on, world))

  expect(world.statuses.filter(text => text !== undefined)).toEqual([])
})

for (const surface of SURFACES) {
  test(`${surface}: one band line above the others, Ayrıntı opens the pane grouped by file`, async ($: any, on: any) => {
    const world = newWorld()
    await editAndRun($, await setup($, on, world))

    const band = await $.ui.mount(bandOf(surface))
    expect(await shown(band, surface)).toMatch(/✕ 1\/42 başarısız[\s\S]*yazım kuralları: 2 hata[\s\S]*az önce/)
    // The other plugins' lines stay last.
    const shownChildren = (await band.drawn() as any).children
    expect(shownChildren.at(-1)).toEqual({ type: 'engine', ref: 1 })
    await band.press({ key: 'tb-details' })
    expect(world.opened).toEqual(['test-badge'])

    const pane = await $.ui.mount(paneOf(surface))
    const text = await shown(pane, surface)
    expect(text).toContain('1 test başarısız')
    expect(text).toContain('src/auth/login.test.ts')
    expect(text).toContain('src/api/user.ts')
    expect(text).toMatch(/AssertionError: expected 200 to be 401/)
    expect((await pane.find({ key: 'tb-filter-lint' }))?.text).toBe('Yazım kuralları')
    // The count stands beside the filter, out of its label: a press replays only onto an unchanged label.
    expect(JSON.stringify(await pane.find({ key: 'tb-chip-lint' }))).toMatch(/"Yazım kuralları"[\s\S]*"2"/)
    expect(await pane.find({ key: 'tb-filter-e2e' })).toBeUndefined()
    expect(await pane.find({ key: 'tb-filter-typecheck' })).toBeUndefined()
    const all = await openKeys(pane)
    expect(all.length).toBeGreaterThan(1)
    // No press relies on a blank label: a blank one is a 28 px box at the row's edge in the app (kit/press.tsx).
    for (const b of await pane.findAll({ type: 'Button' })) expect(String(b.props.label)).not.toMatch(/^[\s\u3164\u2800]*$/)
    await pane.press({ key: 'tb-filter-lint' })
    // A row's key is its failure's, not its place: the lint rows left keep the keys they had in the full list.
    const lint = await openKeys(pane)
    expect(lint.length).toBeGreaterThan(0)
    expect(lint.length).toBeLessThan(all.length)
    expect(lint.every(key => all.includes(key))).toBe(true)
  })

  test(`${surface}: the shared notice gives way to a live reflect notice, and an expired one does not hold the line`, async ($: any, on: any) => {
    const world = newWorld()
    const reflect = { notice: { id: 1, priority: 2, expiresAt: 0 } as object | null }
    on('state.get', { plugin: 'reflect' }, () => ({ value: { value: reflect.notice, version: 1 } }))
    const clock = await setup($, on, world)
    await editAndRun($, clock)

    reflect.notice = { id: 1, priority: 2, expiresAt: clock.now() + 60_000 }
    const band = await $.ui.mount(bandOf(surface))
    expect(await band.find({ key: 'tb-details' })).toBeUndefined()
    reflect.notice = { id: 1, priority: 2, expiresAt: clock.now() - 1 }
    await band.redraw()
    expect(await band.find({ key: 'tb-details' })).toBeDefined()
    await band.press({ key: 'tb-dismiss' })
    expect(await band.find({ key: 'tb-details' })).toBeUndefined()
  })

  test(`${surface}: the shared notice gives way to a handoff card`, async ($: any, on: any) => {
    const world = newWorld()
    on('state.get', { plugin: 'handoff' }, () => ({ value: { value: { priority: 3, expiresAt: 0 }, version: 1 } }))
    await editAndRun($, await setup($, on, world))
    const band = await $.ui.mount(bandOf(surface))
    expect(await band.find({ key: 'tb-details' })).toBeUndefined()
  })

  test(`${surface}: a failing file's head floats its first lines on hover on the desktop, not on the terminal`, async ($: any, on: any) => {
    const world = newWorld()
    world.existing.push('/w/src/api/user.ts')
    world.texts['/w/src/api/user.ts'] = 'export function user() {}\n'
    const clock = await setup($, on, world)
    await editAndRun($, clock)
    const pane = await $.ui.mount(paneOf(surface))
    await clock.advance(1_000)
    const drawn = JSON.stringify(await pane.drawn())
    if (surface === 'terminal') {
      expect(drawn).not.toContain('export function user')
      return
    }
    expect(drawn).toContain('export function user() {}')
    expect(drawn).toContain('"position":"absolute"')
  })

  test(`${surface}: on a Mac a failure row opens at its line through the editor's own tool, never Xcode`, async ($: any, on: any) => {
    const world = newWorld()
    world.uname = 'Darwin'
    world.existing.push('/w/src/api/user.ts', '/Applications/Antigravity.app', '/Applications/Xcode.app')
    await editAndRun($, await setup($, on, world))
    const pane = await $.ui.mount(paneOf(surface))
    // On the desktop a file inside the session is a link the app opens in Claude: no line jump of the mod's.
    if (surface === 'desktop') return expect((await pane.findAll({ type: 'Button' })).some((b: any) => String(b.props.key).startsWith('tb-open-'))).toBe(false)

    await pane.press({ key: (await openKeys(pane))[1] })
    expect(world.runs.at(-1)).toEqual(['code', '-g', '/w/src/api/user.ts:3'])
  })

  test(`${surface}: a failure row opens the file at its line; with no opener it copies file:line`, async ($: any, on: any) => {
    const world = newWorld()
    await editAndRun($, await setup($, on, world))
    const pane = await $.ui.mount(paneOf(surface))
    // On the desktop a file inside the session is a link the app opens in Claude: nothing of the mod's to press.
    if (surface === 'desktop') return expect((await pane.findAll({ type: 'Button' })).some((b: any) => String(b.props.key).startsWith('tb-open-'))).toBe(false)

    const keys = await openKeys(pane)
    await pane.press({ key: keys[1] })
    expect(world.runs.at(-1)).toEqual(['code', '-g', '/w/src/api/user.ts:3'])
    world.canOpen = false
    await pane.press({ key: keys[2] })
    expect(world.copied).toEqual(['src/api/user.ts:9'])
    expect(world.toasts).toEqual(['Açılamadı, kopyalandı: src/api/user.ts:9'])
  })

  test(`${surface}: a green run shows ✓ and no Ayrıntı; the pane says all passed`, async ($: any, on: any) => {
    const world = newWorld({ outs: { test: ' Tests  42 passed (42)', lint: '' }, code: 0 })
    await editAndRun($, await setup($, on, world))

    const band = await $.ui.mount(bandOf(surface))
    expect(await shown(band, surface)).toMatch(/✓ 42\/42 geçti[\s\S]*yazım kuralları tamam/)
    expect(await band.find({ key: 'tb-details' })).toBeUndefined()
    const pane = await $.ui.mount(paneOf(surface))
    expect(await shown(pane, surface)).toMatch(/Bu bilgisayarda tüm testler geçti[\s\S]*42 test geçti/)
  })
}

for (const surface of SURFACES) {
  test(`${surface}: lint errors alone read Amber, not Flare, from the headline down`, async ($: any, on: any) => {
    const world = newWorld({ outs: { test: ' Tests  42 passed (42)', lint: ESLINT_FAIL }, code: 0, lintCode: 1 })
    await editAndRun($, await setup($, on, world))

    const pane = await $.ui.mount(paneOf(surface))
    expect(await shown(pane, surface)).toMatch(/2 yazım kuralı sorunu[\s\S]*42 test geçti/)
    expect(await pane.find({ key: 'tb-filter-unit' })).toBeUndefined()
    if (surface === 'terminal') {
      expect((await pane.find({ type: 'Text', text: /BU BİLGİSAYARDA/ }))).toBeUndefined()
      // The section title is strong (bold, the default ink), not a second grey (rule A).
      expect((await pane.find({ type: 'Text', text: 'Bu bilgisayarda' }))?.props).toMatchObject({ bold: true })
      expect((await pane.find({ type: 'Text', text: 'Bu bilgisayarda' }))?.props?.dimColor).toBeUndefined()
      expect((await pane.find({ type: 'Text', text: /yazım kuralı sorunu/ }))?.props?.color).toBe('warning')

      return
    }
    const header = String((await pane.find({ type: 'Svg' }))?.props?.source ?? '')
    expect(header).toContain('var(--amber)')
    expect(header).not.toContain('var(--flare)')
  })
}

for (const surface of SURFACES) {
  test(`${surface}: a test command that fails with every test passed says "testler başarısız", never "0 başarısız"`, async ($: any, on: any) => {
    const world = newWorld({ outs: { test: ' Tests  42 passed (42)\nERROR: Coverage for lines (71%) does not meet threshold (80%)', lint: '' }, code: 1, lintCode: 0 })
    await editAndRun($, await setup($, on, world))

    const band = await $.ui.mount(bandOf(surface))
    expect(await shown(band, surface)).toMatch(/✕ testler başarısız/)
    const text = await shown(await $.ui.mount(paneOf(surface)), surface)
    expect(text).toMatch(/Testler başarısız[\s\S]*başarısız · 42 geçti/)
    expect(text).not.toContain('0 başarısız')
  })
}

test('an unreadable failure shows the output tail in the pane', async ($: any, on: any) => {
  const world = newWorld({ outs: { test: 'boom\nsegfault in worker 3', lint: '' } })
  world.code = 2
  await editAndRun($, await setup($, on, world))
  const pane = await $.ui.mount(paneOf('desktop'))
  expect(await shown(pane, 'desktop')).toContain('testler başarısız; hatanın yeri okunamadı')
  expect(await pane.find({ type: 'Text', text: /segfault in worker 3/ })).toBeDefined()
})

test('while a run goes the band shows the running pill, and the result replaces it in place', async ($: any, on: any) => {
  let release = () => {}
  const world = newWorld()
  world.hold = new Promise<void>(resolve => { release = resolve })
  await editAndRun($, await setup($, on, world))
  const band = await $.ui.mount(bandOf('terminal'))
  expect(await band.find({ type: 'Text', text: '● test çalışıyor' })).toBeDefined()
  expect(await band.find({ key: 'tb-dismiss' })).toBeUndefined()
  world.hold = undefined
  release()
  await band.redraw()
  expect(await band.find({ type: 'Text', text: '✕ 1/42' })).toBeDefined()
})

test('docs-only turns, subagent turn ends and the off switch never run anything', async ($: any, on: any) => {
  const world = newWorld()
  const clock = await setup($, on, world)

  await $.tool.call({ tool: 'Write', file_path: '/w/README.md', content: 'x' })
  await $.turn.complete(done('t1'))
  await $.tool.call({ tool: 'Write', file_path: '/w/a.py', content: 'x' })
  await $.turn.complete(done('t2', 'agent-1'))
  expect(await $.command.run({ command: 'test-badge', args: 'off' })).toMatchObject({ text: 'test-badge kapalı' })
  await $.turn.complete(done('t3'))
  await clock.advance(10_000)

  expect(world.runs).toEqual([])
})

test('quick turns are debounced into one run, and a run asked for mid-run waits its turn', async ($: any, on: any) => {
  let release = () => {}
  const world = newWorld({ outs: { test: '# pass 1\n# fail 0', lint: '' }, code: 0 })
  world.hold = new Promise<void>(resolve => { release = resolve })
  const clock = await setup($, on, world)

  for (const id of ['t1', 't2']) {
    await $.tool.call({ tool: 'Edit', file_path: '/w/a.ts', old_string: 'a', new_string: 'b' })
    await $.turn.complete(done(id))
    await clock.advance(2_000)
  }
  await clock.advance(5_000)
  expect(world.runs).toHaveLength(1)

  await $.command.run({ command: 'test-badge', args: 'run' })
  expect(world.runs).toHaveLength(1)
  world.hold = undefined
  release()
  await clock.advance(1)
  expect(world.runs).toHaveLength(4)
})

test('/test-badge details opens the pane', async ($: any, on: any) => {
  const world = newWorld()
  await setup($, on, world)
  expect(await $.command.run({ command: 'test-badge', args: 'details' })).toMatchObject({ text: 'test-badge: ayrıntılar açıldı' })
  expect(world.opened).toEqual(['test-badge'])
})

test('the 15 s refresh tells the status line only when its words change', async ($: any, on: any) => {
  const world = newWorld()
  const clock = await setup($, on, world)
  await editAndRun($, clock)
  await clock.advance(60_000)
  const sent = world.statuses.length
  // Two refreshes land inside the same minute: the words change once, so they are sent once.
  await clock.advance(30_000)

  expect(world.statuses.slice(sent)).toEqual(['testler 41/42 · yazım kuralları: 2 hata · 1 dk önce'])
})

test('desktop: a failing file inside the session is a link the app opens in Claude; the mod takes no press', async ($: any, on: any) => {
  const world = newWorld()
  world.surface = 'desktop'
  await editAndRun($, await setup($, on, world))
  const pane = await $.ui.mount(paneOf('desktop'))
  const links = (await pane.findAll({ type: 'Markdown' })).filter((m: any) => String(m.props.key).startsWith('tb-open-')) as any[]
  expect(links.length).toBeGreaterThan(0)
  expect(links[0].props.text).toMatch(/\]\(<file:\/\/\/w\//)
  expect(links.every(link => link.props.pressableLinks === undefined)).toBe(true)
})

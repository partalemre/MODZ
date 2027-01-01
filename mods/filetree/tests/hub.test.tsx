import { expect, test } from 'claude-code/testing'

import { opens, world } from './world'
import type { World } from './world'

// The MODZ main panel's data path (DESIGN.md §9) and commits judged in the repo they ran in.

// Stands for the MODZ main panel: it writes open requests and reads the card, as `modz` does.
const modz = {
  name: 'modz',
  register(on: any) {
    on('command.run', { command: 'modz-open' }, async ($: any, e: any) => {
      await $.state.set({ plugin: 'modz', key: 'open' }, { pane: e.args, at: 1 })

      return {}
    })
    on('command.run', { command: 'modz-on' }, async ($: any) => {
      await $.state.set({ plugin: 'modz', key: 'isOn' }, true)

      return {}
    })
    on('command.run', { command: 'modz-stage' }, async ($: any, e: any) => {
      await $.state.set({ plugin: 'modz', key: 'stage' }, { pane: e.args, at: 1 })

      return {}
    })
    on('command.run', { command: 'modz-hub' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'filetree', key: 'hub' })).value ?? null) }))
  },
}
const hub = async ($: any) => JSON.parse((await $.command.run({ command: 'modz-hub', args: '' } as any)).text)

const props = { title: 'Dosyalar', isFocused: false, bodyColumns: 50, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } as any
const texts = async (ui: any) => JSON.stringify(await ui.drawn()) + JSON.stringify(await ui.drawn({ in: 'rows' }).catch(() => ''))
const SEED = 'P=/Users/k/playground; mkdir -p $P && cd $P && git init -q -b main\ngit add -A && git commit -qm "chore: seed" && bun test | tail -4'

for (const surface of ['terminal', 'desktop'] as const) {
  test(`${surface}: a commit in another repo is a success there, not a failure here`, { timeoutMs: 20_000 }, async ($, on) => {
    const root = '/Users/k/MODZ'
    const w: World = { root, files: ['a.ts'], status: '## main\0 M a.ts\0', heads: { [root]: ['1111111aaaa'], '/Users/k/playground': ['', '2222222bbbb'] } }
    const clock = world(on, w)
    await $.session.start({ cwd: root, surface, isInteractive: true })
    await clock.settle()
    const ui = await $.ui.mount({ plugin: 'filetree', surface, component: 'Pane', requestId: 'filetree', props })
    await $.tool.call({ tool: 'Bash', command: SEED } as any)
    await clock.settle()
    const shown = await texts(ui)
    expect(shown).toContain('yeni sürüm kaydedildi · playground')
    expect(shown).not.toContain('Olmadı:')
    expect(shown).not.toContain('sürüm kaydedilmedi')
    expect(shown).not.toContain('yeni sürüm olarak kaydetti')
    await ui.unmount()
  })

  test(`${surface}: a commit git refused says why`, { timeoutMs: 20_000 }, async ($, on) => {
    const root = '/Users/k/MODZ'
    const w: World = {
      root, files: ['a.ts'], status: '## main\0', heads: { [root]: ['1111111aaaa'] },
      tool: () => ({ isError: true, result: 'Exit code 1', text: 'On branch main\nnothing to commit, working tree clean' }),
    }
    const clock = world(on, w)
    await $.session.start({ cwd: root, surface, isInteractive: true })
    await clock.settle()
    const ui = await $.ui.mount({ plugin: 'filetree', surface, component: 'Pane', requestId: 'filetree', props })
    await $.tool.call({ tool: 'Bash', command: 'git commit -m x' } as any)
    await clock.settle()
    expect(await texts(ui)).toContain('kaydedilmedi: kaydedilecek değişiklik yok')
    await ui.unmount()
  })
}

test('hub card: written at start, live during a turn, then what git leaves', { timeoutMs: 20_000, plugins: [modz] } as any, async ($: any, on: any) => {
  const root = '/Users/k/MODZ'
  const w: World = { root, files: ['a.ts', 'b.ts'], status: '## main\0 M a.ts\0?? b.ts\0', heads: { [root]: ['1111111aaaa'] } }
  const clock = world(on, w)
  await $.session.start({ cwd: root, surface: 'desktop', isInteractive: true })
  await clock.settle()
  expect(await hub($)).toMatchObject({ pane: 'files', detail: 'son kayıttan beri 2 dosya değişti', tone: 'idle' })
  await $.turn.start({ text: 'go', turnId: 't1' })
  await $.tool.call({ tool: 'Read', file_path: `${root}/a.ts` } as any)
  await clock.settle()
  expect(await hub($)).toMatchObject({ detail: 'bu turda 1 dosya okundu', tone: 'live' })
  w.status = '## main\0'
  await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })
  await $.tool.call({ tool: 'Bash', command: 'touch c' } as any)
  await clock.settle()
  expect(await hub($)).toMatchObject({ detail: 'hepsi kayıtlı', tone: 'ok' })
})

test('modz.open with pane "files" opens the pane titled Dosyalar; another pane key does not', { timeoutMs: 20_000, plugins: [modz] } as any, async ($: any, on: any) => {
  const root = '/Users/k/MODZ'
  const clock = world(on, { root, files: ['a.ts'], status: '## main\0', heads: { [root]: ['1111111aaaa'] } })
  await $.session.start({ cwd: root, surface: 'desktop', isInteractive: true })
  await clock.settle()
  const before = opens.length
  await $.command.run({ command: 'modz-open', args: 'agents' })
  await clock.settle()
  expect(opens.length).toBe(before)
  await $.command.run({ command: 'modz-open', args: 'files' })
  await clock.settle()
  expect(opens.slice(before).some(o => o.id === 'filetree' && o.title === 'Dosyalar' && o.focus === true)).toBe(true)
})

test('with the hub on an opened Files pane reports itself shown, and steps aside when another pane takes the panel', { timeoutMs: 20_000, plugins: [modz] } as any, async ($: any, on: any) => {
  const root = '/Users/k/MODZ'
  const clock = world(on, { root, files: ['a.ts'], status: '## main\0', heads: { [root]: ['1111111aaaa'] } })
  const shown: unknown[] = []
  const closed: unknown[] = []
  on('state.set', { plugin: 'filetree', key: 'shown' }, (_: any, e: any, next: any) => (shown.push(e.value?.pane), next(e)))
  on('ui.close', (_: any, e: any) => (closed.push(e.id), { value: undefined }))
  await $.session.start({ cwd: root, surface: 'desktop', isInteractive: true })
  await clock.settle()
  await $.command.run({ command: 'modz-open', args: 'files' })
  await clock.settle()
  // The hub is off: nothing to step aside for.
  expect(shown).toEqual([])
  await $.command.run({ command: 'modz-on', args: '' })
  await $.command.run({ command: 'modz-open', args: 'files' })
  await clock.settle()
  expect(shown).toEqual(['files'])
  await $.command.run({ command: 'modz-stage', args: 'files' })
  expect(closed).toEqual([])
  await $.command.run({ command: 'modz-stage', args: 'agents' })
  expect(closed).toEqual(['filetree'])
})

test('desktop toolbar: the tree header holds one control, Diğer seçenekler, which opens the rest; hidden folders stay hidden until asked', { timeoutMs: 20_000 }, async ($, on) => {
  const root = '/Users/k/MODZ'
  const clock = world(on, { root, files: ['.env', 'a.ts'], status: '## main\0', heads: { [root]: ['1111111aaaa'] } })
  await $.session.start({ cwd: root, surface: 'desktop', isInteractive: true })
  await clock.settle()
  const ui = await $.ui.mount({ plugin: 'filetree', surface: 'desktop', component: 'Pane', requestId: 'filetree', props })
  await clock.settle()
  const shown = await texts(ui)
  expect(shown).toContain('Diğer seçenekler')
  for (const label of ['Klasörleri kapat', 'Gizli dosyalar', 'Yenile', 'Boyutlar', 'Üst klasör', 'Projeye dön', 'gizli dosya ve klasörler gösteriliyor']) expect(shown).not.toContain(label)
  // No heading over an empty list.
  expect(shown).not.toContain("Claude'un bu turda dokundukları")
  expect(shown).not.toContain('.env')
  await ui.press({ key: 'more' })
  await clock.settle()
  await ui.press({ key: 'hidden' })
  await clock.settle()
  expect(await texts(ui)).toContain('.env')
  expect(await texts(ui)).toContain('gizli dosya ve klasörler gösteriliyor')
  const open = await texts(ui)
  for (const label of ['Klasörleri kapat', 'Gizli dosyalar', 'Yenile', 'Boyutlar', 'Üst klasör', 'Projeye dön', 'Diğer seçenekler']) expect(open).toContain(label)
  // The desktop is pointed at: no keyboard legend.
  expect(open).not.toContain('Ağaç seçiliyken')
  await ui.unmount()
})

test('hub card: after a turn that committed, the commit and a clean tree', { timeoutMs: 20_000, plugins: [modz] } as any, async ($: any, on: any) => {
  const root = '/Users/k/MODZ'
  const w: World = { root, files: ['a.ts'], status: '## main\0 M a.ts\0', heads: { [root]: ['1111111aaaa', '2222222bbbb'] } }
  const clock = world(on, w)
  await $.session.start({ cwd: root, surface: 'desktop', isInteractive: true })
  await clock.settle()
  await $.turn.start({ text: 'commit it', turnId: 't1' })
  w.status = '## main\0'
  await $.tool.call({ tool: 'Bash', command: 'git commit -am "fix: a"' } as any)
  await clock.settle()
  await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })
  await clock.settle()
  expect(await hub($)).toMatchObject({ detail: 'son değişiklikler kaydedildi', tone: 'ok' })
})

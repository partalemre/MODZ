import { expect, test } from 'claude-code/testing'

import { doneOf, plainCall } from '../hooks/kit/plain'
import { modzRow } from './modz-beneath'
import { runSkin, start, stubEngine } from './world'
import { onFs } from '../../../tools/testing/on-fs'

// The desktop tool row says what the call does before what tool it used: the owner could not read rows that led
// with "Bash" or "Read" in a colour of their own.

const SITE = { plugin: 'skins', viewport: { columns: 100, rows: 30 } } as const
const call = (tool: string, input: unknown, state: object = {}) => ({ tool_use_id: 'tu1', tool, input, isRunning: false, isErrored: false, isInterrupted: false, ...state })
const toolUse = (props: ReturnType<typeof call>, surface: 'terminal' | 'desktop') => ({ ...SITE, surface, component: 'ToolUse', requestId: props.tool_use_id, props }) as const

type Node = { type?: string; props?: Record<string, unknown>; children?: readonly unknown[] }
const textsOf = (node: unknown): string[] => {
  const el = node as Node
  if (typeof node === 'string') return [node]

  return (el?.children ?? []).flatMap(textsOf)
}

test('the desktop row leads with the plain sentence, in the person’s language, said as done', async ($, on) => {
  stubEngine(on)
  await start($)
  const ui = await $.ui.mount(toolUse(call('Bash', { command: 'pnpm test' }), 'desktop'))
  const texts = textsOf(await ui.drawn())
  const sentence = doneOf(plainCall('Bash', { command: 'pnpm test' }, 'tr'), 'tr')
  expect(texts[0]).toBe(sentence)
  // The tool's own name stays behind it, quiet, for whoever wants it.
  expect(texts.join('')).toContain('Bash · pnpm test')
})

test('the agent’s own description leads when it wrote one', async ($, on) => {
  stubEngine(on)
  await start($)
  const ui = await $.ui.mount(toolUse(call('Bash', { command: 'pnpm test', description: 'Run the hub tests' }), 'desktop'))
  expect(textsOf(await ui.drawn())[0]).toBe('Run the hub tests')
})

test('the tool name is no longer a word of its own in a colour of its kind', async ($, on) => {
  stubEngine(on)
  await start($)
  const ui = await $.ui.mount(toolUse(call('Read', { file_path: '/work/a.ts' }), 'desktop'))
  const texts = textsOf(await ui.drawn())
  expect(texts).not.toContain('Read')
  expect(texts.join('')).toContain('Read · a.ts')
})

const MODZ_BENEATH = {
  name: 'modz',
  register(hook: any) {
    // An inline plugin reaches nothing outside its hooks: the test hands it the drawing with the call.
    hook('ui.render', { component: 'ToolUse' }, async (_$: unknown, e: any) => e.props.modzDrawn ?? { type: 'engine', ref: 7 })
  },
}

// Every piece of text, a markdown line as its text with each link reduced to its name.
const wordsOf = (node: unknown): string[] => {
  const el = node as Node
  if (typeof node === 'string') return [node]
  if (el?.type === 'Markdown') return [String(el.props?.text).replace(/\\(.)/g, '$1').replace(/\[([^\]]*)\]\(<[^>]*>\)/g, '$1').replace(/\*\*/g, '')]

  return (el?.children ?? []).flatMap(wordsOf)
}
// The links as the markdown writes them (`](<file://…>)`), not the list of which a press belongs to.
const linksOf = (node: unknown): string[] => [...JSON.stringify(node).matchAll(/\]\(<(file:\/\/[^>)]+)>\)/g)].map(m => m[1] ?? '')
const count = (texts: string[], words: string): number => texts.filter(text => text.includes(words)).length

async function drawnRow($: any, props: ReturnType<typeof call>, surface: 'terminal' | 'desktop' = 'desktop', beneath = modzRow(props.tool_use_id)) {
  const ui = await $.ui.mount(toolUse({ ...props, modzDrawn: beneath } as typeof props, surface))
  const drawn = await ui.drawn()
  await ui.unmount()

  return drawn
}

test('under the desktop row, modz’s line that says the row’s words goes; its output line stays', { plugins: [MODZ_BENEATH] }, async ($, on) => {
  stubEngine(on)
  await start($)
  const words = wordsOf(await drawnRow($, { ...call('Bash', { command: 'pnpm test --filter hub' }), tool_use_id: 'plain' }))
  expect(count(words, 'Testleri çalıştırdı')).toBe(1)
  expect(words).toContain('12 passed')
})

test('a call on a file keeps the link to the file, with its sentence said once', { plugins: [MODZ_BENEATH] }, async ($, on) => {
  stubEngine(on)
  await start($)
  for (const [id, input, sentence] of [
    ['read', { file_path: '/work/src/app.ts' }, 'app.ts dosyasını okudu'],
    ['edit', { file_path: '/work/apps/hub/src/server.ts', old_string: 'a', new_string: 'b' }, 'server.ts dosyasını değiştirdi'],
  ] as const) {
    const drawn = await drawnRow($, { ...call(id === 'read' ? 'Read' : 'Edit', input), tool_use_id: id })
    expect(linksOf(drawn)).toHaveLength(1)
    expect(count(wordsOf(drawn), sentence)).toBe(1)
  }
  const shell = await drawnRow($, { ...call('Bash', { command: 'cat /work/src/a.ts /work/src/b.ts' }), tool_use_id: 'shelltwo' })
  expect(linksOf(shell)).toEqual(['file:///work/src/a.ts', 'file:///work/src/b.ts'])
  expect(count(wordsOf(shell), 'Bir dosyayı okudu: b.ts')).toBe(1)
})

test('a described call shows the agent’s words and the plain sentence, once each', { plugins: [MODZ_BENEATH] }, async ($, on) => {
  stubEngine(on)
  await start($)
  const words = wordsOf(await drawnRow($, { ...call('Bash', { command: 'git push --force', description: 'Push the fix' }), tool_use_id: 'described' }))
  expect(count(words, 'Push the fix')).toBe(1)
  expect(count(words, 'Ortak kopyanın üzerine kendi kayıtlarını yazdı')).toBe(1)

  const read = await drawnRow($, { ...call('Read', { file_path: '/work/src/app.ts', description: 'Look at the app entry' }), tool_use_id: 'describedread' })
  expect(count(wordsOf(read), 'Look at the app entry')).toBe(1)
  expect(count(wordsOf(read), 'app.ts dosyasını okudu')).toBe(1)
  expect(linksOf(read)).toHaveLength(1)
})

test('a failed call says its sentence once, and that it failed', { plugins: [MODZ_BENEATH] }, async ($, on) => {
  stubEngine(on)
  await start($)
  const words = wordsOf(await drawnRow($, { ...call('Bash', { command: 'pnpm build' }, { isErrored: true }), tool_use_id: 'failed' }))
  expect(count(words, 'Projeyi derliyor')).toBe(1)
  expect(words.join(' ')).toMatch(/hata|başarısız/)
})

test('only modz’s own line may go: another mod’s part or an output line in the row’s words stays', { plugins: [MODZ_BENEATH] }, async ($, on) => {
  stubEngine(on)
  await start($)
  const said = (text: string) => ({ type: 'Box', props: { flexDirection: 'column' }, children: [{ type: 'Text', props: {}, children: [text] }] })
  const card = said('Review the hub tests: a helper is on it')
  const output = { type: 'Text', props: { dimColor: true }, children: ['Review the hub tests · 3 found'] }
  const beneath = { type: 'Box', props: { flexDirection: 'column' }, children: [{ type: 'engine', ref: 7 }, card, output] }
  const words = wordsOf(await drawnRow($, { ...call('Bash', { command: 'pnpm test', description: 'Review the hub tests' }), tool_use_id: 'other' }, 'desktop', beneath))
  expect(words).toContain('Review the hub tests: a helper is on it')
  expect(words).toContain('Review the hub tests · 3 found')
})

test('the terminal row, and any row with no skin on, keep modz’s drawing as it is', { plugins: [MODZ_BENEATH] }, async ($, on) => {
  stubEngine(on)
  await start($)
  // The terminal draws text alone: modz's line there is a Text under the engine's row.
  const line = { type: 'Box', props: { flexDirection: 'column' }, children: [{ type: 'engine', ref: 7 }, { type: 'Box', props: { key: 'plain-0' }, children: [{ type: 'Text', props: {}, children: ['Testleri çalıştırdı'] }] }] }
  const terminal = await drawnRow($, { ...call('Bash', { command: 'pnpm test --filter hub' }), tool_use_id: 'plain' }, 'terminal', line)
  expect(wordsOf(terminal)).toContain('Testleri çalıştırdı')

  await runSkin($, 'off')
  const bare = (await drawnRow($, { ...call('Read', { file_path: '/work/src/app.ts' }), tool_use_id: 'read' })) as Node
  const { part: _part, ...tree } = bare as Node & { part?: unknown }
  expect(tree).toEqual(modzRow('read'))
})

// modz's hover card and coloured icon (2026-12-06): the skin's row says the sentence once, wears modz's icon, and
// carries the card in the flow under it, both in one keyed Box, so resting on the row shows the changed place.
test('a skinned edit row carries modz’s hover card and its coloured icon, the sentence said once', { plugins: [MODZ_BENEATH] }, async ($, on) => {
  stubEngine(on)
  await start($)
  const drawn: any = await drawnRow($, { ...call('Edit', { file_path: '/work/src/index.js', old_string: 'const a = 1', new_string: 'const a = 2' }), tool_use_id: 'peek' })
  const anchor = (drawn.children as any[]).find(child => child?.props?.key === 'plain-peek')
  const cards = (anchor.children as any[]).filter(child => child?.props?.display === 'none')
  expect(cards).toHaveLength(1)
  expect(cards[0].props.key).toBeUndefined()
  expect(cards[0].hover).toEqual({ display: 'flex' })
  expect(wordsOf(cards[0])).toEqual(['/work/src/index.js · 1 satır değişti', '- const a = 1', '+ const a = 2'])
  const hide = (node: any): any => (node?.props?.display === 'none' ? null : node?.children ? { ...node, children: node.children.map(hide).filter((c: any) => c !== null) } : node)
  const shown = hide(drawn)
  expect(count(wordsOf(shown), 'index.js dosyasını değiştirdi')).toBe(1)
  expect(linksOf(shown)).toEqual(['file:///work/src/index.js'])
  // Inside the session (/work): the app opens it in Claude's own file pane, so the mod takes no press.
  expect(JSON.stringify(shown)).not.toContain('pressableLinks')
  expect(JSON.stringify(shown)).toContain('--c:#E58A5F')
})

// A file outside the session: the app would show an empty tab, so the mod takes the press and the editor rule opens it.
test('a tool row\'s link to a file outside the session is the mod\'s press and reaches the editor rule', { plugins: [MODZ_BENEATH] }, async ($, on) => {
  stubEngine(on)
  const runs: string[] = []
  const there = ['/elsewhere/notes.js', '/Applications/Cursor.app']
  onFs(on, 'fs.stat', (_$: any, e: any) => {
    if (!there.includes(e.path)) throw new Error(`ENOENT ${e.path}`)
    return { value: { kind: e.path.endsWith('.app') ? 'dir' : 'file', size: 1, mtimeMs: 1, isLink: false } }
  })
  on('process.run', ((_$: any, e: any) => {
    runs.push(e.argv.join(' '))
    if (e.argv[0] === 'uname') return { value: { exitCode: 0, stdout: 'Darwin\n', stderr: '' } }
    if (e.argv[0] === 'open' || e.argv[0] === '/usr/libexec/PlistBuddy') return { value: { exitCode: 0, stdout: e.argv[2] === 'Print :CFBundleIdentifier' ? 'com.todesktop.cursor\n' : '', stderr: '' } }
    // Nothing else runs here (the theme's appearance probe among them), as in the other tests.
    throw new Error(`no ${e.argv[0]} here`)
  }) as any)
  await start($)
  const beneath = JSON.parse(JSON.stringify(modzRow('peek')).replaceAll('/work/src/index.js', '/elsewhere/notes.js').replaceAll('[index.js]', '[notes.js]'))
  const props = { ...call('Edit', { file_path: '/elsewhere/notes.js', old_string: 'a', new_string: 'b' }), tool_use_id: 'peek', modzDrawn: beneath }
  const ui = await $.ui.mount(toolUse(props as any, 'desktop'))
  const link = (await ui.findAll({ type: 'Markdown' })).find((m: any) => m.props.pressableLinks !== undefined) as any
  expect(link?.props.pressableLinks).toEqual(['file:///elsewhere/notes.js'])
  await ui.press({ key: link.props.key, link: { href: 'file:///elsewhere/notes.js' } } as any)
  expect(runs).toContain('open -a Cursor -- /elsewhere/notes.js')
  await ui.unmount()
})

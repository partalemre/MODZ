import { expect, test } from 'claude-code/testing'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

// Draws the desktop pane in the states the video walks through, for bin/preview.
// Each tree is logged as @@TREE@@<theme>-<state>@@<json>, the rows Client spliced in.

type Files = Record<string, [string, 'file' | 'dir', number?][]>
type Git = { status: string; numstat: string; heads: string[]; committed: string }
const NOW = 1_800_000_000_000
const DAY = 86_400_000
// The model requests' sizes and transcript a read-cost preview lines up, and the ids its reads got.
const steps = { prompts: [] as number[], messages: [] as unknown[], ids: {} as Record<string, string> }

function world(on: any, opts: { root: string; dirs: Files; git: Git | null; theme: string }) {
  const { root, dirs, git, theme } = opts
  on('session.start', (_$: any, e: any) => ({ cwd: e.cwd }))
  on('session.cwd', () => ({ value: root }))
  on('session.id', () => ({ value: 'preview' }))
  on('command.register', () => ({ value: undefined }))
  on('config.list', () => ({ value: [{ key: 'theme', label: 'Tema', kind: 'choice', value: theme, provider: { kind: 'engine' }, isLocked: false }] }))
  // The preview keeps drawing the Turkish interface the owner uses.
  const env: Record<string, string> = { HOME: '/Users/k', MODZ_LANG: 'tr' }
  on('env.get', (_$: any, e: any) => ({ value: env[e.name] }))
  on('clock.now', () => ({ value: NOW }))
  // A few lines of each file, so a hover card shows what a person would see.
  on('fs.read', (_$: any, e: any) => ({ value: `// ${String(e.path).split('/').pop()}\nexport function retry(times = 3) {\n  return fetch(url, { retry: times })\n}\n` }))
  on('fs.list', (_$: any, e: any) => {
    const kids = dirs[e.path]
    if (!kids) throw new Error(`ENOENT ${e.path}`)
    return { value: kids.map(([name, kind, age]) => ({ name, kind, size: 2048 + name.length * 911, mtimeMs: NOW - (age ?? 0), isLink: false })) }
  })
  on('fs.stat', (_$: any, e: any) => {
    const p: string = e.path
    const parent = p.slice(0, p.lastIndexOf('/'))
    const hit = dirs[p] ? 'dir' : dirs[parent]?.find(([n]) => n === p.slice(parent.length + 1))?.[1]
    if (!hit) throw new Error(`ENOENT ${p}`)
    return { value: { kind: hit, size: 1, mtimeMs: NOW, isLink: false } }
  })
  on('process.run', (_$: any, e: any) => {
    const argv: string[] = [...e.argv]
    const ok = (stdout: string, exitCode = 0) => ({ value: { exitCode, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } })
    if (argv[0] === 'uname') return ok('Darwin\n')
    if (argv[0] !== 'git') return ok('')
    if (!git) return ok('', 128)
    const verb = argv.slice(4).find(a => !a.startsWith('-'))
    if (verb === 'rev-parse' && argv.at(-1) === 'HEAD') return ok(`${git.heads.length > 1 ? git.heads.shift() : git.heads[0]}\n`)
    if (verb === 'rev-parse') return ok(`\n${root}\n`)
    if (verb === 'status') return ok(git.status)
    if (verb === 'diff') return ok(git.numstat)
    if (verb === 'diff-tree') return ok(git.committed)
    return ok('')
  })
  on('tool.call', (_$: any, e: any) => {
    steps.ids[e.file_path ?? ''] = e.tool_use_id
    return { result: { stdout: '', stderr: '' } }
  })
  on('turn.start', (_$: any, e: any) => ({ turnId: e.turnId }))
  on('turn.complete', (_$: any, e: any) => ({ text: e.answer }))
  on('turn.step', async function* (_$: any, e: any) {
    const prompt = steps.prompts.shift() ?? 0
    const usage = { input_tokens: 2, cache_read_input_tokens: prompt - 2, cache_creation_input_tokens: 0, output_tokens: 50, model: 'claude-test' }
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [], stopReason: 'tool_use', usage }
  })
  on('session.messages', () => ({ value: steps.messages }))
}

// The desktop's right panel at ≈261, 365 and 560 px (bin/preview --width each, 9 px a column).
const SIZES = [['slim', 29], ['narrow', 40], ['wide', 62]] as const
const paneProps = (bodyColumns: number) => ({ title: 'Dosyalar', isFocused: false, bodyColumns, placement: 'dock', scroll: { offset: 0, bodyRows: 64 }, view: {} }) as any

async function snap(ui: any, label: string) {
  const tree = (await ui.drawn()) as any
  const rows = await ui.drawn({ in: 'rows' })
  // The renderer reads `height` as 8px units; a one-cell row is a text line, so it drops it.
  const line = (node: any): any => {
    if (!node || typeof node !== 'object') return node
    const { height, ...props } = node.props ?? {}
    return { ...node, props: height === 1 ? props : node.props, children: (node.children ?? []).map(line) }
  }
  const swap = (node: any): any => {
    if (!node || typeof node !== 'object') return node
    if (node.type === 'Client') return line(rows)
    return { ...node, children: (node.children ?? []).map(swap) }
  }
  console.log('@@TREE@@' + label + '@@' + JSON.stringify(swap(tree)))
}

const turn = (id: string) => ({ text: 'go', turnId: id }) as any
const done = (id: string) => ({ answer: '', durationMs: 1, isAborted: false, turnId: id, reason: 'answer' }) as any

function weather(): { root: string; dirs: Files; git: Git } {
  const root = '/Users/k/weather-app'
  return {
    root,
    dirs: {
      [root]: [['.git', 'dir'], ['docs', 'dir'], ['src', 'dir'], ['tests', 'dir'], ['.gitignore', 'file', 9 * DAY], ['package.json', 'file', 2 * DAY], ['README.md', 'file', 40 * DAY]],
      [`${root}/src`]: [['api', 'dir'], ['index.js', 'file', 3 * DAY]],
      [`${root}/src/api`]: [['client.js', 'file', 3 * DAY]],
      [`${root}/tests`]: [['client.test.js', 'file', 3_600_000]],
      [`${root}/docs`]: [['setup.md', 'file', 20 * DAY]],
    },
    git: { status: '## main...origin/main\0', numstat: '', heads: ['a1c9e42f00'], committed: '' },
  }
}

for (const theme of ['dark', 'light'] as const) for (const [size, cols] of SIZES) {
  test(`preview ${theme} ${size}: reading, editing, committed`, { timeoutMs: 30_000 }, async ($, on) => {
    const w = weather()
    world(on, { ...w, theme })
    await $.session.start({ cwd: w.root, surface: 'desktop', isInteractive: true })
    const ui = await $.ui.mount({ plugin: 'filetree', surface: 'desktop', component: 'Pane', requestId: 'filetree', props: paneProps(cols) })
    await snap(ui, `${size}-${theme}-0-fresh`)
    await ($ as any).turn.start(turn('t1'))
    await $.tool.call({ tool: 'Read', file_path: `${w.root}/tests/client.test.js` } as any)
    await snap(ui, `${size}-${theme}-1-reading`)
    w.git.status = '## main...origin/main\0 M src/api/client.js\0'
    w.git.numstat = '1\t1\tsrc/api/client.js\0'
    await $.tool.call({ tool: 'Edit', file_path: `${w.root}/src/api/client.js`, old_string: 'a', new_string: 'b' } as any)
    await snap(ui, `${size}-${theme}-2-editing`)
    w.git.heads = ['a1c9e42f00', 'b7d2e91c3a']
    w.git.status = '## main...origin/main [ahead 1]\0'
    w.git.numstat = ''
    w.git.committed = 'src/api/client.js\0tests/client.test.js\0'
    await $.tool.call({ tool: 'Bash', command: 'git commit -am "Fix client retry"' } as any)
    await ($ as any).turn.complete(done('t1'))
    await snap(ui, `${size}-${theme}-3-committed`)
    expect(JSON.stringify(await ui.drawn())).toContain('yeni sürüm olarak kaydetti')
    w.git.status = '## main...origin/main\0 M src/index.js\0?? docs/setup.md\0'
    w.git.numstat = '4\t2\tsrc/index.js\0'
    await ($ as any).turn.start(turn('t3'))
    await $.tool.call({ tool: 'Bash', command: 'git commit -m "nothing staged"' } as any)
    await ($ as any).turn.complete(done('t3'))
    await ui.press({ key: 'more' })
    await snap(ui, `${size}-${theme}-6-tools-open`)
    expect(JSON.stringify(await ui.drawn())).toContain('yeni sürüm kaydedilmedi')
    await ui.unmount()
  })

  test(`preview ${theme} ${size}: a folder outside git`, { timeoutMs: 30_000 }, async ($, on) => {
    const root = '/Users/k/tax-return-2026'
    const dirs: Files = {
      [root]: [['bank-statements', 'dir'], ['receipts', 'dir'], ['deductions.csv', 'file', 2 * DAY], ['income.csv', 'file', 6 * DAY], ['notes.md', 'file', 5 * DAY], ['tax-return.docx', 'file', 30 * DAY]],
      [`${root}/receipts`]: [['desk-chair.pdf', 'file', 36 * DAY], ['laptop.pdf', 'file', 58 * DAY], ['phone-bill.pdf', 'file', 9 * DAY]],
      [`${root}/bank-statements`]: [['2026-08.pdf', 'file', 40 * DAY]],
    }
    world(on, { root, dirs, git: null, theme })
    await $.session.start({ cwd: root, surface: 'desktop', isInteractive: true })
    const ui = await $.ui.mount({ plugin: 'filetree', surface: 'desktop', component: 'Pane', requestId: 'filetree', props: paneProps(cols) })
    await ($ as any).turn.start(turn('t2'))
    for (const f of ['desk-chair.pdf', 'laptop.pdf', 'phone-bill.pdf']) await $.tool.call({ tool: 'Read', file_path: `${root}/receipts/${f}` } as any)
    await snap(ui, `${size}-${theme}-4-nongit-reading`)
    await $.tool.call({ tool: 'Edit', file_path: `${root}/deductions.csv`, old_string: 'a', new_string: 'b' } as any)
    await ($ as any).turn.complete(done('t2'))
    await snap(ui, `${size}-${theme}-5-nongit-done`)
    expect(JSON.stringify(await ui.drawn())).toContain('düzenledi')
    await ui.unmount()
  })
}

// One request after reads: the transcript holds their results (`chars` of text each), then the request runs.
async function readStep($: any, at: { turnId: string; index: number; reads: [string, number][] }) {
  const ids = at.reads.map(([path]) => steps.ids[path] ?? '')
  steps.messages = [
    { role: 'assistant', content: ids.map(id => ({ type: 'tool_use', id, name: 'Read', input: {} })) },
    { role: 'user', content: at.reads.map(([, chars], i) => ({ type: 'tool_result', tool_use_id: ids[i], content: 'x'.repeat(chars) })) },
  ]
  for await (const _ of $.turn.step({ turnId: at.turnId, index: at.index, model: 'claude-test', messageCount: 1 })) void _
}

for (const theme of ['dark', 'light'] as const) for (const [size, cols] of SIZES) {
  test(`preview ${theme} ${size}: what each read put into context`, { timeoutMs: 30_000 }, async ($, on) => {
    const w = weather()
    world(on, { ...w, theme })
    await $.session.start({ cwd: w.root, surface: 'desktop', isInteractive: true })
    const ui = await $.ui.mount({ plugin: 'filetree', surface: 'desktop', component: 'Pane', requestId: 'filetree', props: paneProps(cols) })
    const path = (rel: string) => `${w.root}/${rel}`
    // An earlier turn read package.json: 862 tokens, measured.
    steps.prompts = [18_000, 18_912, 19_000, 32_371, 34_642]
    await ($ as any).turn.start(turn('t0'))
    await readStep($, { turnId: 't0', index: 0, reads: [] })
    await $.tool.call({ tool: 'Read', file_path: path('package.json') } as any)
    await readStep($, { turnId: 't0', index: 1, reads: [[path('package.json'), 400]] })
    await ($ as any).turn.complete(done('t0'))
    // This turn: client.js alone (13,321, measured), then two tests side by side sharing 2,221.
    await ($ as any).turn.start(turn('t1'))
    await readStep($, { turnId: 't1', index: 0, reads: [] })
    await $.tool.call({ tool: 'Read', file_path: path('src/api/client.js') } as any)
    await readStep($, { turnId: 't1', index: 1, reads: [[path('src/api/client.js'), 9_000]] })
    for (const rel of ['tests/client.test.js', 'docs/setup.md']) await $.tool.call({ tool: 'Read', file_path: path(rel) } as any)
    await readStep($, { turnId: 't1', index: 2, reads: [[path('tests/client.test.js'), 600], [path('docs/setup.md'), 300]] })
    w.git.status = '## main...origin/main\0 M src/api/client.js\0'
    w.git.numstat = '3\t1\tsrc/api/client.js\0'
    await $.tool.call({ tool: 'Edit', file_path: path('src/api/client.js'), old_string: 'a', new_string: 'b' } as any)
    await ($ as any).turn.complete(done('t1'))
    await snap(ui, `${size}-${theme}-7-read-costs`)
    expect(JSON.stringify(await ui.drawn())).toContain('13.321')
    await ui.unmount()
  })
}

// With activity "reads" a commit lights nothing in the tree, but the turn and the MODZ main panel still count it.
test('activity reads: a commit is still counted for the turn', { timeoutMs: 30_000, options: { activity: 'reads' } } as any, async ($: any, on: any) => {
  const w = weather()
  world(on, { ...w, theme: 'dark' })
  await $.session.start({ cwd: w.root, surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ plugin: 'filetree', surface: 'desktop', component: 'Pane', requestId: 'filetree', props: paneProps(62) })
  await $.turn.start(turn('t1'))
  w.git.heads = ['a1c9e42f00', 'b7d2e91c3a']
  w.git.committed = 'src/api/client.js\0tests/client.test.js\0'
  await $.tool.call({ tool: 'Bash', command: 'git commit -am "Fix client retry"' } as any)
  await $.turn.complete(done('t1'))
  expect(JSON.stringify(await ui.drawn())).toContain('2 dosyayı yeni sürüm olarak kaydetti')
})

// Round 3 of the Files page (2026-12-07): a tree row's hover card, a search, a long tree.
for (const theme of ['dark', 'light'] as const) {
  test(`preview ${theme}: round 3, hover card, search and a long tree`, { timeoutMs: 30_000 }, async ($, on) => {
    const w = weather()
    w.dirs[`${w.root}/src/api`] = Array.from({ length: 48 }, (_, i) => [`endpoint-${String(i).padStart(2, '0')}.js`, 'file', i * DAY] as [string, 'file', number])
    world(on, { ...w, theme })
    await $.session.start({ cwd: w.root, surface: 'desktop', isInteractive: true })
    const ui = await $.ui.mount({ plugin: 'filetree', surface: 'desktop', component: 'Pane', requestId: 'filetree', props: paneProps(40) })
    await ($ as any).turn.start(turn('t1'))
    for (const rel of ['tests/client.test.js', 'README.md']) await $.tool.call({ tool: 'Read', file_path: `${w.root}/${rel}` } as any)
    w.git.status = '## main...origin/main\0 M src/index.js\0'
    await $.tool.call({ tool: 'Edit', file_path: `${w.root}/src/index.js`, old_string: 'a', new_string: 'b' } as any)
    await ($ as any).turn.complete(done('t1'))
    const tree = ((await ui.find({ key: 'rows' })) as any)?.props.props
    const y = tree.rows.findIndex((row: any) => row.id === `${w.root}/package.json`)
    await ui.pointer({ type: 'move', x: 4, y, in: 'rows' })
    await ui.advance(500)
    await snap(ui, `r3-${theme}-1-hover`)
    await ui.pointer({ type: 'leave', x: 0, y: 0, in: 'rows' })
    await ui.input({ key: 'q', text: 'client', kind: 'change' })
    await snap(ui, `r3-${theme}-2-search`)
    await ui.input({ key: 'q', text: '', kind: 'change' })
    await ui.press({ key: 'collapse' })
    for (const dir of ['src', 'src/api']) await ui.post({ press: `${w.root}/${dir}` }, { in: 'rows' })
    await snap(ui, `r3-${theme}-3-long-tree`)
    expect(JSON.stringify(await ui.drawn({ in: 'rows' }))).toContain('endpoint-47.js')
    await ui.unmount()
  })
}

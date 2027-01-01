import { expect, mock, test } from 'claude-code/testing'

import { dropStale, gitBinary, list, locate, parseNameStatus, parseNumstat, prune, snapshot, writeTree } from '../hooks/git'
import { keyOf } from '../hooks/key'
import { markUndone, pendingOf } from '../hooks/meta'
import { setLang } from '../hooks/lang'
import { diffstatSvg } from '../hooks/pane-svg'
import type { Run } from '../hooks/git'
import { fakeFor, listed, newFake, ok, paneOf, stub } from './stubs'
import type { Fake } from './stubs'

const runOf = (fake: Fake): Run => async (argv, init) => fakeFor(fake)([...argv], init as never)
const lines = (fake: Fake) => fake.calls.map(call => call.argv.join(' '))
// Each snapshot's own index file in the git dir, so two at once never share one.
const PRIVATE_INDEX = /^\/w\/\.git\/checkpoint-[a-z0-9]+\.index$/

test('a snapshot goes through a private index and a checkpoint ref, never the real index or branch', async () => {
  const fake = newFake({ big: './assets/video.mp4\n' })
  const run = runOf(fake)
  const repo = await locate(run, { cwd: '/w/sub', home: '/Users/x', bin: 'git' })
  expect(repo).toEqual({ root: '/w', gitDir: '/w/.git', isShadow: false, bin: 'git' })

  await snapshot(run, { ...repo!, scope: 'refs/checkpoints/k/s1/' }, { ref: '100', label: 'fix the bug' })
  const add = fake.calls.find(call => call.argv[1] === 'add')!
  expect(add.env.GIT_INDEX_FILE).toMatch(PRIVATE_INDEX)
  expect(add.argv).toContain(':(exclude,literal)assets/video.mp4')
  // Sizes are checked only on what git would add (untracked, not ignored), never by a walk of the whole tree.
  expect(lines(fake)).toContain('git ls-files -o --exclude-standard -z')
  expect(lines(fake)).toContain('find ./assets/video.mp4 -maxdepth 0 -type f -size +5120k -print')
  expect(fake.calls.find(call => call.argv[1] === 'write-tree')!.env.GIT_INDEX_FILE).toBe(add.env.GIT_INDEX_FILE)
  // The staging area rides along as a second parent, named by a trailer.
  expect(lines(fake)).toContain('git commit-tree tree1 -p head1 -p commit1 -m fix the bug -m Checkpoint-Head: head1\nCheckpoint-Index: tree1')
  expect(lines(fake)).toContain('git update-ref refs/checkpoints/k/s1/100 commit1')
  const touchesBranch = lines(fake).some(line => /git (checkout|reset|stash|commit |branch|switch)/.test(line))
  expect(touchesBranch).toBe(false)
})

test('two snapshots at once never share a private index: removing it under the other would save an empty tree', async () => {
  const fake = newFake()
  const run = runOf(fake)
  const repo = (await locate(run, { cwd: '/w', home: '/Users/x', bin: 'git' }))!
  await Promise.all([writeTree(run, repo), writeTree(run, repo)])

  const indexes = new Set(fake.calls.map(call => call.env.GIT_INDEX_FILE).filter(Boolean))
  expect(indexes.size).toBe(2)
  const removed = fake.calls.filter(call => call.argv[0] === 'rm').map(call => call.argv[2])
  expect(removed.every(path => indexes.has(path))).toBe(true)
})

test('a snapshot that fails still removes its private index, so failures leave no copies in .git', async () => {
  const fake = newFake()
  const failing: Run = async (argv, init) => (argv.includes('add') ? ok('', 128) : fakeFor(fake)([...argv], init as never))
  const repo = (await locate(runOf(fake), { cwd: '/w', home: '/Users/x', bin: 'git' }))!
  const index = (await writeTree(failing, repo).catch(() => null), fake.calls.find(call => call.argv[0] === 'cp')!.argv[2])

  expect(fake.calls.filter(call => call.argv.join(' ') === `rm -f ${index}`)).toHaveLength(1)
})

test('a folder that is not a repo gets a shadow repo, but never the home folder', async () => {
  const fake = newFake({ isRepo: false })
  const run = runOf(fake)
  const repo = await locate(run, { cwd: '/Users/x/notes', home: '/Users/x', bin: 'git' })
  expect(repo).toEqual({ root: '/Users/x/notes', gitDir: `/Users/x/.cache/claude-checkpoint/${keyOf('/Users/x/notes')}.git`, isShadow: true, bin: 'git' })
  expect(lines(fake).some(line => line.startsWith('git init -q --bare'))).toBe(true)

  expect(await locate(run, { cwd: '/Users/x', home: '/Users/x', bin: 'git' })).toBeNull()
  for (const broad of ['Downloads', 'Desktop', 'Documents']) expect(await locate(run, { cwd: `/Users/x/${broad}`, home: '/Users/x', bin: 'git' })).toBeNull()
  // A project inside one of them is still a project.
  expect(await locate(run, { cwd: '/Users/x/Desktop/site', home: '/Users/x', bin: 'git' })).not.toBeNull()
})

test('shadow stores no session wrote for 30 days are dropped at session start, and nothing else', async ($: any, on: any) => {
  const fake = newFake({ isRepo: false })
  stub(on, fake)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })
  const sweeps = lines(fake).filter(line => line.startsWith('find /Users/x/.cache/claude-checkpoint '))

  expect(sweeps).toEqual(['find /Users/x/.cache/claude-checkpoint -mindepth 1 -maxdepth 1 -type d -name *.git -mtime +30 -exec rm -rf {} +'])
  const none = newFake()
  await dropStale(runOf(none), '')
  expect(none.calls).toEqual([])
})

test('only the newest 30 checkpoint refs are kept; a shadow repo is also asked to gc', async () => {
  const refs = Array.from({ length: 33 }, (_, i) => `refs/checkpoints/s/${i}\tc${i}\t${1000 - i}\tturn ${i}`).join('\n')
  const fake = newFake({ refs })
  const run = runOf(fake)
  const repo = { root: '/w', gitDir: '/w/.git', isShadow: false, bin: 'git', scope: 'refs/checkpoints/s/' }

  expect((await list(run, repo))[0]).toEqual({ ref: 'refs/checkpoints/s/0', commit: 'c0', at: 1_000_000, label: 'turn 0' })
  expect(await prune(run, repo)).toHaveLength(30)
  const stdin = fake.calls.find(call => call.argv.includes('--stdin'))!.stdin
  expect(stdin).toBe('delete refs/checkpoints/s/30\ndelete refs/checkpoints/s/31\ndelete refs/checkpoints/s/32\n')
  expect(lines(fake).some(line => line.includes(' gc '))).toBe(false)

  await prune(run, { ...repo, gitDir: '/c/w.git', isShadow: true })
  expect(lines(fake).at(-1)).toBe('git --git-dir=/c/w.git --work-tree=/w gc --auto --quiet')
})

test('a broken git (the macOS Xcode-license shim) falls back to the Command Line Tools git', async () => {
  const tried: string[] = []
  const run: Run = async argv => {
    tried.push(argv[0] ?? '')

    return ok('', argv[0] === 'git' ? 69 : 0)
  }
  expect(await gitBinary(run, '/w')).toBe('/Library/Developer/CommandLineTools/usr/bin/git')
  expect(tried).toEqual(['git', '/Library/Developer/CommandLineTools/usr/bin/git'])
})

test('a diff splits into files to restore and files made since', () => {
  expect(parseNameStatus('M\0a.ts\0A\0new.ts\0D\0gone.ts\0')).toEqual({ restore: ['a.ts', 'gone.ts'], remove: ['new.ts'] })
})

const PROMPT = { context: [], wait: false, origin: { kind: 'composer' } }
// The turns' checkpoints, not the staging-area commits that ride along with them.
const commits = (fake: Fake) => lines(fake).filter(line => line.startsWith('git commit-tree') && !line.includes('checkpoint index'))
const SURFACES = ['terminal', 'desktop'] as const

test('the first write of a turn takes one snapshot; later writes and other tools do not', async ($: any, on: any) => {
  const fake = newFake()
  stub(on, fake)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })

  await $.tool.call({ tool: 'Write', file_path: '/w/a.ts', content: 'x' })
  expect(commits(fake)).toHaveLength(0)
  await $.prompt.submit({ text: 'add a feature\nmore', ...PROMPT })
  await $.tool.call({ tool: 'Read', file_path: '/w/a.ts' })
  await $.tool.call({ tool: 'Edit', file_path: '/w/a.ts', old_string: 'x', new_string: 'y' })
  await $.tool.call({ tool: 'Write', file_path: '/w/b.ts', content: 'z' })
  await listed($)
  expect(commits(fake)).toEqual(['git commit-tree tree1 -p head1 -p commit1 -m add a feature -m Checkpoint-Head: head1\nCheckpoint-Index: tree1'])
})

// One request of the chat's, or of a helper's, read to its end: the pieces that came through.
const USAGE = { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }
async function announce($: any, agentId?: string) {
  const seen: any[] = []
  for await (const chunk of $.turn.step({ turnId: 't1', index: 0, model: 'claude-test', messageCount: 1, ...(agentId === undefined ? {} : { agentId }) })) seen.push(chunk)

  return seen
}
const answers = (on: any, tool: () => string) =>
  on('turn.step', async function* (_: any, e: any) {
    yield { kind: 'tool', index: 0, id: 'call-1', name: tool() }
    yield { kind: 'input', index: 0, json: '{"file_path":"/w/a.ts"}' }

    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [], stopReason: 'tool_use', usage: { ...USAGE, model: e.model } }
  })

test('a request that names a file tool begins the turn\'s snapshot, the write finds it taken, and the request passes untouched', async ($: any, on: any) => {
  const fake = newFake()
  let tool = 'Read'
  const clock = stub(on, fake)
  answers(on, () => tool)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })
  await $.prompt.submit({ text: 'add a feature', ...PROMPT })
  await announce($)
  await listed($)
  expect(commits(fake)).toHaveLength(0)
  tool = 'Edit'
  await announce($, 'helper-1')
  await listed($)
  expect(commits(fake)).toHaveLength(0)
  expect((await announce($)).map(chunk => [chunk.kind, chunk.name ?? chunk.json])).toEqual([['tool', 'Edit'], ['input', '{"file_path":"/w/a.ts"}']])
  await clock.settle()
  expect(commits(fake)).toHaveLength(1)
  await $.tool.call({ tool: 'Edit', file_path: '/w/a.ts', old_string: 'x', new_string: 'y' })
  await announce($)
  await listed($)
  expect(commits(fake)).toHaveLength(1)
})

test('with snapshots off a request that names a file tool takes none', async ($: any, on: any) => {
  const fake = newFake()
  stub(on, fake)
  answers(on, () => 'Write')
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })
  await $.command.run({ command: 'checkpoint', args: 'off' })
  await $.prompt.submit({ text: 'add a feature', ...PROMPT })
  await announce($)
  await $.tool.call({ tool: 'Write', file_path: '/w/a.ts', content: 'x' })
  await listed($)
  expect(commits(fake)).toHaveLength(0)
})

test('the repository is looked up once per folder, not again on every snapshot', async ($: any, on: any) => {
  const fake = newFake()
  stub(on, fake)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })
  for (const text of ['one', 'two']) {
    await $.prompt.submit({ text, ...PROMPT })
    await $.tool.call({ tool: 'Write', file_path: '/w/a.ts', content: text })
  }
  await listed($)
  expect(commits(fake)).toHaveLength(2)
  expect(lines(fake).filter(line => line.startsWith('git rev-parse --show-toplevel')).length).toBeLessThanOrEqual(1)
})

test('zero tokens: the prompt, tool results and commands reach the model untouched, and no row is appended', async ($: any, on: any) => {
  const fake = newFake()
  // mock.session is newer than the shared _types this tsconfig reads.
  const session = (mock as any).session(on)
  const seen: any[] = []
  stub(on, fake, { seen })
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })

  const prompt = { text: 'fix it', ...PROMPT }
  expect(await $.prompt.submit(prompt)).toEqual({ text: 'fix it' })
  const write = { tool: 'Write', file_path: '/w/a.ts', content: 'x' }
  expect(await $.tool.call(write)).toMatchObject({ result: 'written' })
  expect(seen).toEqual([expect.objectContaining(prompt), expect.objectContaining(write)])
  expect(seen[0].context).toEqual([])
  for (const args of ['', 'off']) {
    const out = await $.command.run({ command: args === '' ? 'checkpoints' : 'checkpoint', args })
    expect(out?.text).toBeUndefined()
    expect(out?.context).toBeUndefined()
  }
  expect(session.appended()).toEqual([])
})

test('/checkpoint off stops snapshots and says so in a toast, not the transcript', async ($: any, on: any) => {
  const fake = newFake()
  stub(on, fake)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })

  await $.command.run({ command: 'checkpoint', args: '' })
  expect(fake.asked).toEqual(['toast:geri dönüş noktaları kapalı'])
  await $.prompt.submit({ text: 'go', ...PROMPT })
  await $.tool.call({ tool: 'Write', file_path: '/w/a.ts', content: 'x' })
  await listed($)
  expect(commits(fake)).toHaveLength(0)
})

async function openPane($: any, on: any, spec: { fake: Fake; surface: string }) {
  stub(on, spec.fake)
  await $.session.start({ surface: spec.surface, isInteractive: true, cwd: '/w' })
  await $.command.run({ command: 'checkpoints', args: '' })

  return $.ui.mount(paneOf(spec.surface))
}

const ONE = { refs: 'refs/checkpoints/s/1\tc1\t100\tfix login', diff: 'M\0a.ts\0A\0new.ts\0' }
const UNDO_ONE = 'cp-undo-refs/checkpoints/s/1'

// Every Svg alt in a drawn tree, joined with what Texts show: what a person reads on the surface.
function shownOf(tree: any): string[] {
  if (tree === null || typeof tree !== 'object') return typeof tree === 'string' ? [tree] : []
  if (Array.isArray(tree)) return tree.flatMap(shownOf)
  const own = tree.type === 'Svg' ? [String(tree.props?.alt ?? '')] : []

  return [...own, ...shownOf(tree.children ?? tree.props?.children ?? [])]
}
const shown = async (ui: any) => shownOf(await ui.drawn()).join('\n')

for (const surface of SURFACES) {
  test(`${surface}: the pane lists turns; Geri al shows the confirm card, Vazgeç changes nothing`, async ($: any, on: any) => {
    const fake = newFake({ ...ONE, numstat: '12\t3\ta.ts\0' + '0\t20\tnew.ts\0' })
    const pane = await openPane($, on, { fake, surface })
    expect(await shown(pane)).toContain('Geri dönüş noktaları')
    // Desktop's lead already reads "1 tur kayıtlı" and its row says how old it is, so the head repeats neither.
    expect(await shown(pane)).toMatch(surface === 'desktop' ? /1 tur kayıtlı/ : /1 nokta · en yenisi /)
    if (surface === 'desktop') expect(await shown(pane)).not.toMatch(/1 nokta ·|en yenisi/)
    expect(await shown(pane)).toContain('fix login')

    await pane.press({ key: UNDO_ONE })
    const card = await shown(pane)
    expect(card).toContain('"fix login" öncesine dönülsün mü? 2 dosya değişecek')
    expect(((await pane.find({ key: 'cp-confirm' })) as any)?.props.label).toBe('Dosyaları geri al')
    expect(((await pane.find({ key: 'cp-cancel' })) as any)?.props.autoFocus).toBe(true)
    expect(card).toMatch(/\+12\s*−23/)
    expect(card).toMatch(/new\.ts/)
    expect(await pane.find({ key: UNDO_ONE })).toBeUndefined()

    await pane.press({ key: 'cp-cancel' })
    expect(await pane.find({ key: UNDO_ONE })).toBeDefined()
    expect(lines(fake).some(line => line.includes('restore') || line.startsWith('rm -f --'))).toBe(false)
  })

  test(`${surface}: confirming takes a safety snapshot, then restores and removes files`, async ($: any, on: any) => {
    const fake = newFake(ONE)
    const pane = await openPane($, on, { fake, surface })

    await pane.press({ key: UNDO_ONE })
    await pane.press({ key: 'cp-confirm' })
    const all = lines(fake)
    const safety = all.findIndex(line => line.includes('-m geri almadan önce: fix login'))
    const restore = all.indexOf('git restore --source=c1 --worktree -- :(literal)a.ts')
    expect(safety).toBeGreaterThan(-1)
    expect(restore).toBeGreaterThan(safety)
    expect(all).toContain('rm -f -- /w/new.ts')
    expect(await pane.find({ type: 'Text', text: '2 dosya "fix login" öncesine döndü.' })).toBeDefined()
    expect(await pane.find({ type: 'Text', text: '✓' })).toBeDefined()
    expect(await pane.find({ key: 'cp-redo' })).toBeDefined()
  })
}

test('a turn is numbered and keeps its files and tools; undo marks it and later turns undone', async ($: any, on: any) => {
  const fake = newFake({ diff: 'M\0a.ts\0' })
  const stored: Record<string, unknown> = {}
  stub(on, fake, { stored })
  on('turn.complete', (_: any, e: any) => ({ text: e.answer }))
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/w' })

  await $.prompt.submit({ text: 'first', ...PROMPT })
  await $.prompt.submit({ text: 'second', ...PROMPT })
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  await $.tool.call({ tool: 'Edit', file_path: '/w/a.ts', old_string: 'x', new_string: 'y' })
  await $.tool.call({ tool: 'Write', file_path: '/w/b.ts', content: 'z' })
  await $.turn.complete({ answer: 'ok', durationMs: 1, isAborted: false, turnId: 't', reason: 'answer' })
  const meta = stored['checkpoint.meta'] as Record<string, any>
  expect(Object.values(meta)).toEqual([{ turn: 2, files: 2, tools: ['E', 'W', '$'] }])
})

test('undo bookkeeping and git numstat', () => {
  const entries = [1, 2, 3].map(at => ({ ref: `r${at}`, commit: `c${at}`, at, label: `t${at}` }))
  const out = markUndone({ r1: { turn: 1 }, r2: { turn: 2 } }, { entries: [...entries, { ref: 's', commit: 'cs', at: 4, label: 'x' }], target: entries[1]!, safetyRef: 's' })
  expect(out).toEqual({ r1: { turn: 1, isUndone: false }, r2: { turn: 2, isUndone: true }, r3: { isUndone: true }, s: { isSafety: true } })
  expect(parseNumstat('3\t1\ta.ts\0-\t-\timg.png\0')).toEqual([{ path: 'a.ts', added: 3, removed: 1 }, { path: 'img.png', added: 0, removed: 0 }])
})

for (const surface of SURFACES) {
  test(`${surface}: an empty project says how checkpoints are made`, async ($: any, on: any) => {
    const pane = await openPane($, on, { fake: newFake(), surface })
    expect(await shown(pane)).toContain('Henüz geri dönüş noktası yok. İlk dosya değişikliğinden önce kendiliğinden alınır.')
  })
}

test('the desktop card counts the files it has no row for, as the terminal card does', () => {
  setLang('tr')
  const paths = Array.from({ length: 7 }, (_, i) => `src/f${i}.ts`)
  const entry = { ref: 'r', commit: 'c', at: 1, label: 'x' }
  const pending = pendingOf(entry, { changes: { restore: paths, remove: [] }, stats: paths.map(path => ({ path, added: 1, removed: 0 })), turn: 3, commits: 0, isIndexMoved: false })
  const drawn = diffstatSvg({ width: 400, mode: 'dark' }, pending)
  expect(drawn.source).toContain('+2 dosya daha')
  expect(drawn.alt).toMatch(/\+2 dosya daha$/)
})

// A desktop that wakes its engine on a press plays it again only onto a button of the same key and label
// (kit/press.tsx): the confirm says the same for one file or two, the count stays in the line above, and a row
// is keyed by its checkpoint, so a newer one on top does not move a press onto another turn.
for (const [diff, changed] of [['M\0a.ts\0', '1 dosya değişecek'], ['M\0a.ts\0A\0new.ts\0', '2 dosya değişecek']] as const) {
  test(`desktop: the confirm label is the same when ${changed}`, async ($: any, on: any) => {
    const pane = await openPane($, on, { fake: newFake({ ...ONE, diff }), surface: 'desktop' })
    await pane.press({ key: UNDO_ONE })

    expect(((await pane.find({ key: 'cp-confirm' })) as any)?.props.label).toBe('Dosyaları geri al')
    expect(await shown(pane)).toContain(changed)
  })
}

test('desktop: a row keeps its key when a newer checkpoint comes in on top', async ($: any, on: any) => {
  const refs = `refs/checkpoints/s/2\tc2\t200\tadd tests\n${ONE.refs}`
  const pane = await openPane($, on, { fake: newFake({ ...ONE, refs }), surface: 'desktop' })
  await pane.press({ key: UNDO_ONE })

  expect(await shown(pane)).toContain('"fix login" öncesine dönülsün mü?')
})

import { mock } from 'claude-code/testing'

// The engine stand-ins the checkpoint tests share: a fake git and the session around it.

type Call = { argv: string[]; env: Record<string, string>; stdin?: string }
// `env` answers `$.env.get`: MODZ_LANG=tr for the Turkish tests, left out for the English ones.
export type Fake = { env: Record<string, string>; calls: Call[]; isRepo: boolean; big: string; refs: string; diff: string; numstat?: string; asked: string[]; answer: string; body?: string; ahead?: string; opened?: string[]; /** Every chat's points as the retention rule lists them: `ref<TAB>unix` rows. */ aged?: string; /** The folder `$.session.cwd()` answers; a helper agent's own copy of the project when set to one. */ cwd?: string; /** A git line that fails: it and every line starting with it. */ fails?: string }

export const ok = (stdout = '', exitCode = 0) => ({ exitCode, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false })

export function fakeFor(fake: Fake) {
  return (argv: string[], init: { env?: Record<string, string>; stdin?: string; cwd?: string } = {}) => {
    fake.calls.push({ argv, env: init.env ?? {}, stdin: init.stdin })
    const sub = argv.filter(arg => !arg.startsWith('--git-dir=') && !arg.startsWith('--work-tree='))
    const line = sub.join(' ')
    if (fake.fails !== undefined && line.startsWith(fake.fails)) return ok('', 1)
    // A separate copy of the project (a worktree) is its own root, as git answers it.
    const copy = /^\/w\/\.claude\/worktrees\/[^/]+/.exec(init.cwd ?? '')?.[0]
    const found = copy === undefined ? '/w\n/w/.git\n' : `${copy}\n/w/.git/worktrees/copy\n`
    if (line.startsWith('git rev-parse --show-toplevel')) return fake.isRepo ? ok(found) : ok('', 128)
    if (line.startsWith('git rev-parse --git-dir')) return ok('', 128)
    if (line.startsWith('git rev-parse --verify')) return ok('head1\n')
    if (line.startsWith('git ls-files -o')) return ok(fake.big.split('\n').filter(Boolean).map(path => path.replace(/^\.\//, '')).join('\0'))
    if (argv[0] === 'find') return ok(fake.big)
    if (line.startsWith('git write-tree')) return ok('tree1\n')
    if (line.startsWith('git commit-tree')) return ok('commit1\n')
    if (line.startsWith('git for-each-ref') && !line.includes('objectname')) return ok(fake.aged ?? '')
    if (line.startsWith('git for-each-ref')) return ok(fake.refs)
    if (line.startsWith('git diff --numstat')) return ok(fake.numstat ?? '')
    if (line.startsWith('git log -1 --format=%B')) return ok(fake.body ?? '')
    if (line.startsWith('git rev-list --count')) return ok(fake.ahead ?? '0')
    if (line.startsWith('git diff')) return ok(fake.diff)

    return ok()
  }
}

export const newFake = (over: Partial<Fake> = {}): Fake => ({ env: { HOME: '/Users/x', MODZ_LANG: 'tr' }, calls: [], isRepo: true, big: '', refs: '', diff: '', asked: [], answer: 'Restore', ...over })

// `seen` collects the prompts and tool calls that reach the engine, `stored` the store's writes. `onRun` sees each
// process first, and may answer it.
export function stub(on: any, fake: Fake, record: { seen?: any[]; stored?: Record<string, unknown>; onRun?: (argv: string[]) => unknown } = {}) {
  const { seen = [], stored = {}, onRun } = record
  const clock = mock.clock(on)
  on('session.start', () => ({ cwd: '/w' }))
  on('env.get', (_: any, e: any) => ({ value: fake.env[e.name] }))
  on('session.cwd', () => ({ value: fake.cwd ?? '/w' }))
  on('session.id', () => ({ value: 'sess-1' }))
  on('ui.log', (_: any, e: any) => (e.to === 'debug' || fake.asked.push(`log:${e.text}`), { value: undefined }))
  on('ui.toast', (_: any, e: any) => (fake.asked.push(`toast:${e.text}`), { value: undefined }))
  on('ui.open', (_: any, e: any) => (fake.opened?.push(e.id), { value: { isPlaced: true } }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', (_: any, e: any) => ((stored[e.key] = e.value), { value: undefined }))
  on('command.register', () => ({ value: undefined }))
  on('prompt.submit', (_: any, e: any) => (seen.push(e), { text: e.text }))
  on('process.run', async (_: any, e: any) => ({ value: (await onRun?.(e.argv)) ?? fakeFor(fake)(e.argv, e.init) }))
  on('tool.call', (_: any, e: any) => (seen.push(e), { result: 'written' }))

  return clock
}

// A write waits only for the tree; the point is named and listed behind it, and opening the list waits for that.
export const listed = ($: any) => $.command.run({ command: 'checkpoints', args: '' })

export const paneOf = (surface: string) => ({
  plugin: 'checkpoint', component: 'Pane', requestId: 'checkpoints', surface,
  viewport: { columns: 120, rows: 30 },
  props: { title: 'Geri dönüş noktaları', isFocused: true, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 24 }, view: {} },
})

import { mock } from 'claude-code/testing'
import { onFs } from '../../../tools/testing/on-fs'

// The engine stand-ins the filetree tests share: one repo folder, its git, and the session around it.

// `env` is what $.env.get answers: Turkish unless a test gives its own, as the English ones do.
// `calls`, when given, collects every process argv and every listed folder (as `list <path>`).
// `isClosed`: the pane is not open (closed by the person after a look).
// `texts`: what a file holds, read for its hover card; `apps`: other paths that exist (an editor's .app).
export type World = { root: string; files: string[]; status: string; heads: Record<string, string[]>; tool?: (e: any) => unknown; env?: Record<string, string>; calls?: string[]; texts?: Record<string, string>; apps?: string[]; links?: Record<string, string>; listings?: Record<string, string[]>; isClosed?: boolean }
export const opens: any[] = []

export function world(on: any, w: World) {
  mock.env(on, w.env ?? { HOME: '/Users/k', MODZ_LANG: 'tr' })
  const clock = mock.clock(on, { now: 1_800_000_000_000 })
  mock.store(on)
  on('session.start', (_$: any, e: any) => ({ cwd: e.cwd }))
  on('session.cwd', () => ({ value: w.root }))
  on('session.id', () => ({ value: 'hub' }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', (_$: any, e: any) => {
    opens.push(e)
    return { value: { isPlaced: true } }
  })
  on('ui.panes', () => ({ value: w.isClosed ? [] : [{ id: 'filetree', title: 'Files', isShown: true, isFocused: false, isPlaced: true }] }))
  onFs(on, 'fs.read', (_$: any, e: any) => {
    w.calls?.push(`read ${e.path}`)
    const text = w.texts?.[e.path]
    if (text === undefined) throw new Error('no file')
    return { value: text }
  })
  onFs(on, 'fs.list', (_$: any, e: any) => {
    w.calls?.push(`list ${e.path}`)
    const names = e.path === w.root ? w.files : w.listings?.[e.path]
    if (names === undefined) throw new Error(`ENOENT ${e.path}`)
    // A name ending in a slash is a folder.
    return { value: names.map(name => ({ name: name.replace(/\/$/, ''), kind: name.endsWith('/') ? 'dir' : 'file', size: 1, mtimeMs: 1_700_000_000_000, isLink: false })) }
  })
  onFs(on, 'fs.stat', (_$: any, e: any) => {
    if (e.path === w.root) return { value: { kind: 'dir', size: 1, mtimeMs: 1, isLink: false } }
    if (w.apps?.includes(e.path)) return { value: { kind: 'dir', size: 1, mtimeMs: 1, isLink: false } }
    const text = w.texts?.[e.path]
    const real = w.links?.[e.path]
    const listed = Object.entries(w.listings ?? {}).flatMap(([dir, names]) => names.map(n => ({ path: `${dir}/${n.replace(/\/$/, '')}`, isDir: n.endsWith('/') }))).find(x => x.path === e.path)
    if (listed || Object.hasOwn(w.listings ?? {}, e.path)) return { value: { kind: listed?.isDir === false ? 'file' : 'dir', size: 1, mtimeMs: 1, isLink: false } }
    if (w.files.some(f => `${w.root}/${f}` === e.path)) return { value: { kind: 'file', size: text?.length ?? 1, mtimeMs: 1, isLink: real !== undefined, ...(real ? { realPath: real } : {}) } }
    throw new Error(`ENOENT ${e.path}`)
  })
  on('process.run', (_$: any, e: any) => (w.calls?.push(e.argv.join(' ')), gitAnswer(w, [...e.argv])))
  on('tool.call', (_$: any, e: any) => (w.tool?.(e) ?? { result: { stdout: '', stderr: '' } }) as any)
  on('turn.start', (_$: any, e: any) => ({ turnId: e.turnId }))
  on('turn.complete', (_$: any, e: any) => ({ text: e.answer }))
  return clock
}

// What the fake git (and uname) print for one command line.
function gitAnswer(w: World, argv: string[]) {
  const ok = (stdout: string, exitCode = 0) => ({ value: { exitCode, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } })
  if (argv[0] === 'uname') return ok('Darwin\n')
  if (argv[0] !== 'git') return ok('')
  const dir = argv[3] ?? ''
  const verb = argv.slice(4).find(a => !a.startsWith('-'))
  if (verb === 'rev-parse' && argv.at(-1) === 'HEAD') {
    const list = w.heads[dir] ?? []
    return list.length ? ok(`${list.length > 1 ? list.shift() : list[0]}\n`) : ok('', 128)
  }
  if (verb === 'rev-parse') return ok(`\n${w.root}\n`)
  if (verb === 'status') return ok(w.status)
  if (verb === 'ls-files') return ok(w.files.filter(f => !f.endsWith('/')).map(f => `${f}\0`).join(''))
  return ok('')
}

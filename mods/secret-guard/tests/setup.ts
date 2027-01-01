// The engine beneath secret-guard in tests: files, git answers, the dialog answered with `choice`.
import { onFs } from '../../../tools/testing/on-fs'

// `env` is what `$.env.get` answers: MODZ_LANG=tr for the Turkish tests, unset for the English ones.
export type Setup = { /** git answers cut at the engine's output cap, by key. */ truncated?: string[]; /** Where the session works now (`/work` when not given), and each folder git was started in. */ cwd?: string; gitDirs?: string[]; /** Folders that are not there: git started in one fails to spawn. */ missing?: string[]; choice: string; env: Record<string, string>; asked: string[]; files: Record<string, string>; ran: any[]; git: Record<string, string>; cards: string[][]; trees: any[]; dialogs: any[]; theme: string; surface: 'terminal' | 'desktop'; columns?: number; surfaces?: string[]; statuses: (string | undefined)[]; stored: unknown[]; drawn?: unknown }

// The card as the person reads it: one string per line, indents included.
export function textOf(node: any): string {
  return typeof node === 'string' ? node : (node?.children ?? []).map(textOf).join('')
}

export function linesOf(node: any, indent = 0): string[] {
  if (node === null || typeof node !== 'object') return []
  if (node.type === 'Text') return [' '.repeat(indent) + textOf(node)]
  const pad = indent + Number(node.props?.paddingLeft ?? 0)

  return (node.children ?? []).flatMap((child: any) => linesOf(child, pad))
}

export async function drawCard($: any, setup: Setup, questions: unknown[]): Promise<void> {
  const ui = await $.ui.mount({
    plugin: 'secret-guard', component: 'AskUserQuestion', requestId: 'q', surface: setup.surface,
    viewport: { columns: setup.columns ?? 100, rows: 40 }, props: { tool: 'AskUserQuestion', questions },
  })
  const tree = await ui.drawn()
  setup.trees.push(tree)
  setup.cards.push(linesOf(tree))
  await ui.unmount()
}

export function stub($: any, on: any, setup: Setup) {
  on('session.start', () => ({ cwd: '/work' }))
  on('ui.log', (_: any, e: any) => {
    setup.asked.push(`LOG ${e.text}`)

    return { value: undefined }
  })
  // What the engine (or a skin beneath) draws: its own component, or the test's tree.
  on('ui.render', (_: any, e: any) => {
    setup.dialogs.push(e.props)

    return setup.drawn ?? { type: 'engine', ref: 1 }
  })
  on('ui.status', (_: any, e: any) => {
    setup.statuses.push(e.text)

    return { value: undefined }
  })
  // What draws the session: the test's surface, or none for a -p run.
  on('session.surfaces', () => ({ value: setup.surfaces ?? [setup.surface] }))
  on('config.list', () => ({ value: [{ key: 'theme', label: 'Theme', kind: 'enum', value: setup.theme }] }))
  on('env.get', (_: any, e: any) => ({ value: setup.env[e.name] }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', (_: any, e: any) => {
    setup.stored.push(e)

    return { value: undefined }
  })
  on('command.register', () => ({ value: undefined }))
  onFs(on, 'fs.exists', (_: any, e: any) => ({ value: e.path in setup.files && !(setup.missing ?? []).includes(e.path) }))
  onFs(on, 'fs.read', (_: any, e: any) => ({ value: setup.files[e.path] ?? '' }))
  onFs(on, 'fs.stat', (_: any, e: any) => ({ value: { kind: 'file', size: (setup.files[e.path] ?? '').length, mtimeMs: 0, isLink: false } }))
  onFs(on, 'fs.write', (_: any, e: any) => {
    setup.files[e.path] = e.text

    return { value: undefined }
  })
  on('session.cwd', () => ({ value: setup.cwd ?? '/work' }))
  on('process.run', (_: any, e: any) => {
    if (setup.missing?.includes(e.init?.cwd)) throw new Error(`posix_spawn ${e.argv[0]} ENOENT`)
    if (e.argv[0] === 'git') setup.gitDirs?.push(e.init?.cwd)
    const key = e.argv.slice(1).join(' ')
    const stdout = setup.git[key] ?? ''

    return { value: { exitCode: 0, stdout, stderr: '', isStdoutTruncated: setup.truncated?.includes(key) ?? false, isStderrTruncated: false } }
  })
  on('tool.call', (_: any, e: any) => answerTool($, setup, e))
}

export async function start($: any, on: any, setup: Setup) {
  stub($, on, setup)
  await $.session.start({ surface: setup.surface, isInteractive: true, cwd: '/work' })
}

export function fresh(choice: string, surface: 'terminal' | 'desktop' = 'terminal'): Setup {
  return { choice, env: { MODZ_LANG: 'tr' }, asked: [], files: {}, ran: [], git: {}, cards: [], trees: [], dialogs: [], theme: 'dark', surface, statuses: [], stored: [] }
}

/** The same setup with no MODZ_LANG: the English card. */
export const english = (choice: string, surface: 'terminal' | 'desktop' = 'terminal'): Setup => ({ ...fresh(choice, surface), env: {} })

// The AskUserQuestion draws its card and answers with the test's choice; any other tool just runs.
async function answerTool($: any, setup: Setup, e: any) {
  if (e.tool === 'AskUserQuestion') {
    const question = e.questions[0].question
    setup.asked.push(question)
    await drawCard($, setup, e.questions)

    return { result: { answers: { [question]: setup.choice } } }
  }
  setup.ran.push(e)

  return { result: 'ran' }
}

import { mock } from 'claude-code/testing'
import { onFs } from './on-fs'

// The figures awk would print for one year, and the engine's edges the pane meets.

export const OUTPUT = [
  'X\t3\t7\t123.5\t4000\t260000',
  'P\t2026-03-01T12\t10',
  'P\t2026-03-02T12\t20',
  'P\t2026-03-04T12\t5',
  'R\t2026-03-01T12\t100',
  'T\tBash\t50',
  'T\tAgent\t2',
  'O\tclaude-opus-5-5-20261001\t90',
  'O\tclaude-sonnet-5\t10',
  'C\t/Users/me/secret-client\t35',
  'S\t30',
  'S\t5',
  'F\t/Users/me/secret-client/src/pricing.ts\t9',
  'F\t/private/tmp/scratch.ts\t99',
  'B\tbackend\t40\t900\tFix the secret-client invoice\tclaude-haiku-4-5',
  'G\tgeneral-purpose\t8\t30\t500\tclaude-opus-5-5-20261001',
  'G\tbackend\t2\t50\t900\tclaude-haiku-4-5',
  'N\t2026-03\tgeneral-purpose\t8',
  'N\t2026-03\tbackend\t2',
  'M\t2026-03\t/Users/me/secret-client\t30',
  'M\t2026-03\t/Users/me/other\t5',
  'garbage line',
].join('\n')

export const PANE = {
  plugin: 'wrapped',
  component: 'Pane',
  requestId: 'wrapped',
  surface: 'desktop',
  props: { title: 'Wrapped', isFocused: true, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

export const TRANSCRIPT = '/home/me/.claude/projects/-work/abc.jsonl'

// `awk: null`: a machine with no awk; `chat`: what the one transcript holds.
// The engine's edges: the transcripts' folder, awk's answer, the disk and the converter.
export function world(on: any, o: { awk: { exitCode: number; stdout: string; stderr: string } | null; home?: Record<string, string>; chat?: string; sips?: number; powershell?: number; ffmpeg?: number; lang?: 'en' | 'tr' }) {
  const store = new Map<string, unknown>()
  const written = new Map<string, string>()
  const runs: string[][] = []
  const envs: Record<string, string>[] = []
  mock.env(on, { MODZ_LANG: o.lang ?? 'en', ...(o.home ?? { HOME: '/home/me' }) })
  on('command.register', () => ({ value: { command: 'wrapped' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_: unknown, e: any) => ({ cwd: e.cwd }))
  on('classic.SessionStart', () => ({}))
  on('store.get', (_: unknown, e: any) => ({ value: store.get(e.key) }))
  on('store.set', (_: unknown, e: any) => {
    store.set(e.key, e.value)

    return { value: undefined }
  })
  onFs(on, 'fs.list', (_: unknown, e: any) => ({ value: e.path.endsWith('projects') ? [{ name: '-work', kind: 'dir', size: 0, mtimeMs: 0 }] : [{ name: 'abc.jsonl', kind: 'file', size: 9, mtimeMs: Date.UTC(2030, 0, 2) }] }))
  // The finished video (kit/file-open.ts sends it to QuickTime Player): only it is there.
  onFs(on, 'fs.stat', (_: unknown, e: any) => {
    if (e.path.endsWith('.jsonl') && o.chat !== undefined) return { value: { kind: 'file', size: o.chat.length, mtimeMs: 0, isLink: false } }
    if (!/\.mp4$/.test(e.path)) throw new Error(`ENOENT ${e.path}`)
    return { value: { kind: e.path.endsWith('.app') ? 'dir' : 'file', size: 1, mtimeMs: 0, isLink: false } }
  })
  onFs(on, 'fs.read', (_: unknown, e: any) => {
    if (!e.path.endsWith('.jsonl') || o.chat === undefined) throw new Error(`ENOENT ${e.path}`)
    return { value: o.chat.slice(e.offset ?? 0, (e.offset ?? 0) + (e.length ?? o.chat.length)) }
  })
  onFs(on, 'fs.write', (_: unknown, e: any) => {
    written.set(e.path, e.text)

    return { value: undefined }
  })
  on('process.run', (_: unknown, e: any) => {
    runs.push([...e.argv])
    envs.push({ ...e.init?.env })

    if (e.argv[0] === 'awk' && o.awk === null) return { deny: 'posix_spawn awk failed: ENOENT' }
    if (e.argv[0] === 'awk') return { value: o.awk }
    if (e.argv[0] === 'powershell') return { value: { exitCode: o.powershell ?? 0, stdout: '', stderr: '' } }
    const isEncode = e.argv[0] === 'ffmpeg' && e.argv.length > 2

    return { value: { exitCode: isEncode ? (o.ffmpeg ?? 0) : e.argv[0] === 'sips' ? (o.sips ?? 0) : 0, stdout: '', stderr: isEncode ? 'boom' : '' } }
  })

  return { store, written, runs, envs }
}

export async function opened($: any, on: any, o: Parameters<typeof world>[1] & { surface?: 'desktop' | 'terminal' }) {
  const edges = world(on, o)
  const clock = mock.clock(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.classic.SessionStart({ source: 'startup', transcript_path: TRANSCRIPT })
  const ran = await $.command.run({ command: 'wrapped', args: '2026' })
  const ui = await $.ui.mount({ ...PANE, surface: o.surface ?? 'desktop' })

  return { ...edges, ran, ui, clock }
}

export const READS = { exitCode: 0, stdout: OUTPUT, stderr: '' }

// The world beneath the mod, shared by the test files: a spied host (processes, tools, files) and a turn.
import { mock } from 'claude-code/testing'
import { onFs } from '../../../tools/testing/on-fs'

export type Surface = 'terminal' | 'desktop'

export type Spy = {
  runs: string[][]
  calls: Record<string, unknown>[]
  clock: any
  exitCode: number
  front: string
  host: string | undefined
  surface: Surface
  push: Record<string, unknown> | null
  files: Set<string>
  // The turn's test command fails.
  // The shell the turn's tests run in; Bash when absent.
  shell?: 'Bash' | 'PowerShell'
  isTestFailing?: boolean
  // The clips $.audio.play was asked for, and the debug lines the mod wrote.
  plays: string[]
  logs: string[]
  // $.audio.play rejects, as on a host with no player.
  isPlayFailing?: boolean
  // MODZ_LANG as $.env.get answers it: Turkish unless a test asks for the English default (null).
  lang?: string | null
  // The status files other sessions keep in ~/.claude/sessions, and the pids ps says still run.
  sessions?: Record<string, unknown>[]
  alive?: number[]
  // Calls to session.surfaces (counted from 1) that reject.
  failSurfaces?: number[]
  // What ps prints on stderr when it cannot answer (Git for Windows, BusyBox: no -o); it then exits 1.
  psError?: string
  // terminal-notifier's own exit code, as when its notifications are turned off; others use exitCode.
  notifierExit?: number
}

export function spyOf(over: Partial<Spy> = {}): Spy {
  return { runs: [], calls: [], clock: null, exitCode: 0, front: 'com.apple.Safari', host: undefined, surface: 'terminal', push: null, files: new Set(), plays: [], logs: [], ...over }
}

// The person already allowed what a test turn runs, as an allow rule would; anything else asks. From 2.1.309
// $.tool.call runs the permission check first, and an ask nobody answers there comes back denied.
const TURN_FILES = new Set(['a.ts', 'b.ts', 'c.ts'])
export const decisionOf = (e: any) => (e.tool === 'PushNotification' || e.input?.command === 'npm test' || TURN_FILES.has(e.input?.file_path) ? 'allow' : 'ask')

const ok = (stdout: string, exitCode = 0) => ({ value: { exitCode, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } })

function processAnswer(spy: Spy, argv: string[]) {
  if (argv[0] === 'ps' && spy.psError !== undefined) return { value: { ...ok('', 1).value, stderr: spy.psError } }
  if (argv[0] === 'ps') return ok((spy.alive ?? []).join('\n'), spy.alive?.length ? 0 : 1)
  if (argv[0] === 'lsappinfo') return argv[1] === 'front' ? ok('ASN:0x0-0x1:\n') : ok(`"CFBundleIdentifier"="${spy.front}"\n`)

  if (argv[0]?.endsWith('terminal-notifier') && spy.notifierExit !== undefined) return ok('', spy.notifierExit)

  return ok('', spy.exitCode)
}

function toolAnswer(spy: Spy, e: any) {
  if (e.tool === (spy.shell ?? 'Bash') && spy.isTestFailing === true) return { result: 'FAIL', isError: true }
  if (e.tool !== 'PushNotification') return { result: 'ok' }
  spy.calls.push(e)

  return { result: spy.push ?? {} }
}

export async function setup($: any, on: any, spy: Spy) {
  spy.clock = mock.clock(on)
  const lang = spy.lang === undefined ? 'tr' : spy.lang
  mock.env(on, { ...(lang === null ? {} : { MODZ_LANG: lang }), ...(spy.host === undefined ? {} : { __CFBundleIdentifier: spy.host }) })
  on('session.start', () => ({ cwd: '/work/eliti' }))
  // 'none': an engine nothing is attached to (a background or -p run).
  let surfaceCalls = 0
  on('session.surfaces', () => {
    surfaceCalls += 1
    if (spy.failSurfaces?.includes(surfaceCalls)) throw new Error('surfaces unavailable')

    return { value: spy.surface === ('none' as Surface) ? [] : [spy.surface] }
  })
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('command.register', () => ({ value: undefined }))
  on('ui.log', (_: any, e: any) => (spy.logs.push(e.text), { value: undefined }))
  on('audio.play', (_: any, e: any) => {
    if (spy.isPlayFailing === true) throw new Error('no player on this host')
    spy.plays.push(e.clip.asset)

    return { value: undefined }
  })
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['engine'] }))
  on('turn.start', (_: any, e: any) => ({ turnId: e.turnId }))
  on('turn.complete', (_: any, e: any) => ({ text: e.answer }))
  on('session.id', () => ({ value: 'me' }))
  onFs(on, 'fs.list', () => {
    if (spy.sessions === undefined) throw new Error('ENOENT')

    return { value: spy.sessions.map((_, index) => ({ name: `${index + 100}.json`, kind: 'file', size: 1, mtimeMs: 1, isLink: false })) }
  })
  onFs(on, 'fs.read', (_: any, e: any) => ({ value: JSON.stringify(spy.sessions?.[Number(/(\d+)\.json$/.exec(e.path)?.[1]) - 100]) }))
  onFs(on, 'fs.exists', (_: any, e: any) => ({ value: spy.files.has(e.path) }))
  on('tool.list', () => ({ value: spy.push === null ? [] : [{ name: 'PushNotification', description: '', mcp: false }] }))
  on('tool.call', (_: any, e: any) => toolAnswer(spy, e))
  on('tool.check', (_: any, e: any) => ({ decision: decisionOf(e) }))
  on('process.run', (_: any, e: any) => {
    spy.runs.push([...e.argv])

    return processAnswer(spy, e.argv)
  })
  await $.session.start({ surface: spy.surface, isInteractive: true, cwd: '/work/eliti' })
}

// Every test turn ends with the same answer; only how long it ran matters to the ping.
const ANSWER = 'Testler geçti, sürüm hazır.'

export async function turn($: any, spy: Spy, durationMs: number, end: { reason?: string; answer?: string } = {}) {
  await $.turn.start({ text: 'go', turnId: 't' })
  await $.tool.call({ tool: spy.shell ?? 'Bash', command: 'npm test' })
  await $.tool.call({ tool: 'Write', file_path: 'a.ts', content: 'x' })
  await $.tool.call({ tool: 'Edit', file_path: 'b.ts', old_string: 'a', new_string: 'b' })
  await $.turn.complete({ answer: end.answer ?? ANSWER, durationMs, isAborted: false, turnId: 't', reason: end.reason ?? 'answer' })
  await spy.clock.advance(5)
}

export const bandOf = (surface: Surface) => ({
  plugin: 'done-ping',
  component: 'AbovePrompt',
  requestId: 'band',
  surface,
  viewport: { columns: 100, rows: 30 },
  props: { hasSurvey: false, isWorking: false, maxRows: 5, bodyColumns: 100, scroll: { offset: 0, bodyRows: 5 }, view: {} },
})

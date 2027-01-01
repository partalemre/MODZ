import { expect, mock, test } from 'claude-code/testing'

import { boardOfScript, dataScript } from '../hooks/board'
import { ledgerPath, pageDataPath } from '../hooks/page-key'
import type { Project, Snapshot } from '../types'
import { onFs } from './on-fs'

// The chat's own turn end, not a helper's, brings its project's page and board row up to date, after the hook returned.

const OWN = '/c/modz-projects'
const ROOT = '/w/app'
const TRANSCRIPT = '/c/projects/x/s.jsonl'
const LEDGER = { version: 1, project: ROOT, nextId: 2, requests: [
  { id: 'R1', text: 'Show the requests', state: 'doing', note: '', asks: [], steps: [], by: 'chat', at: 't1', changedAt: 't1', chat: 'c', history: [] },
] }

function setup(on: any, files: Record<string, string>) {
  const clock = mock.clock(on)
  mock.env(on, {})
  const dirs = new Set<string>()
  on('session.messages', () => ({ value: [] }))
  for (const name of ['command.register', 'ui.log', 'ui.status', 'tool.register', 'store.set']) on(name, () => ({ value: undefined }))
  on('session.start', () => ({ cwd: ROOT }))
  on('session.cwd', () => ({ value: ROOT }))
  on('session.id', () => ({ value: 's' }))
  on('session.info', () => ({ value: { transcriptPath: TRANSCRIPT } }))
  on('classic.SessionStart', () => ({}))
  on('classic.Stop', () => ({}))
  on('store.get', () => ({ value: undefined }))
  on('process.run', (_: any, e: any) => {
    const [command, ...rest] = e.argv as string[]
    const dir = rest.at(-1) ?? ''
    if (command === 'mkdir') {
      if (dirs.has(dir)) return { value: { exitCode: 1, stdout: '', stderr: '' } }
      dirs.add(dir)
    }
    if (command === 'rm') dirs.delete(dir)

    return { value: { exitCode: 0, stdout: command === 'uname' ? 'Darwin' : '', stderr: '' } }
  })
  onFs(on, 'fs.read', (_: any, e: any) => ({ value: files[e.path] ?? '' }))
  onFs(on, 'fs.write', (_: any, e: any) => ((files[e.path] = e.text), { value: { isSet: true, version: 1 } }))
  onFs(on, 'fs.exists', (_: any, e: any) => ({ value: files[e.path] !== undefined }))
  onFs(on, 'fs.list', () => ({ value: [] }))
  onFs(on, 'fs.rename', (_: any, e: any) => {
    if (files[e.from] === undefined) throw new Error('no such file')
    files[e.to] = files[e.from] as string
    delete files[e.from]

    return { value: undefined }
  })

  return clock
}

async function until(isDone: () => boolean): Promise<boolean> {
  for (let tries = 0; tries < 100 && !isDone(); tries += 1) await new Promise(resolve => (globalThis as unknown as { setTimeout: (done: () => void, ms: number) => void }).setTimeout(() => resolve(undefined), 5))

  return isDone()
}

async function started($: any, on: any): Promise<{ files: Record<string, string>; clock: ReturnType<typeof setup> }> {
  const files: Record<string, string> = {}
  const clock = setup(on, files)
  const nowMs = clock.now()
  const board: Snapshot = { at: nowMs, projects: [{ root: ROOT, name: 'app', isGit: false, sessions: 1 } as Project], other: { folders: 0, tokens: 0 }, hidden: 0 }
  files[`${OWN}/snapshot.json`] = JSON.stringify(board)
  files[`${OWN}/data.js`] = dataScript(board, 'en')
  files[ledgerPath(OWN, ROOT)] = JSON.stringify(LEDGER)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: ROOT })
  await $.classic.SessionStart({ transcript_path: TRANSCRIPT, cwd: ROOT, session_id: 's' })

  return { files, clock }
}

test('a helper\'s stop changes nothing; the chat\'s own writes its project\'s page and board row', async ($: any, on: any) => {
  const { files, clock } = await started($, on)
  await $.classic.Stop({ transcript_path: TRANSCRIPT, cwd: ROOT, session_id: 's', stop_hook_active: false, agent_id: 'helper' })
  // The same wait is long enough for the page below, so nothing here means that nothing comes.
  await clock.settle()
  expect(files[pageDataPath(OWN, ROOT)]).toBeUndefined()

  await $.classic.Stop({ transcript_path: TRANSCRIPT, cwd: ROOT, session_id: 's', stop_hook_active: false })
  await clock.settle()
  expect(files[pageDataPath(OWN, ROOT)]).toBeDefined()
  expect(await until(() => boardOfScript(files[`${OWN}/data.js`] ?? '')?.projects[0]?.requests?.doing === 1)).toBe(true)
})

test('a record call brings the page and the board row up to date without a turn end', async ($: any, on: any) => {
  const { files } = await started($, on)
  const out = JSON.stringify(await $.tool.call({ tool: 'mcp__projects__requests', tool_use_id: 'r1', action: 'record', requests: [{ text: 'Write the board', state: 'written', topic: 'Pano' }] }))
  expect(out).toContain('recorded R2')
  expect(await until(() => boardOfScript(files[`${OWN}/data.js`] ?? '')?.projects[0]?.requests?.written === 1)).toBe(true)
  expect(files[pageDataPath(OWN, ROOT)]).toContain('Write the board')
  expect(JSON.parse(files[ledgerPath(OWN, ROOT)] ?? '{}').requests[1]?.topic).toBe('Pano')
})

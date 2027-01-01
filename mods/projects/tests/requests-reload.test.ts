import { expect, mock, test } from 'claude-code/testing'
import { onFs } from '../../../tools/testing/on-fs'

// A chat that was already running when the mod loaded (a reload, a new build) never hears its SessionStart: the tool
// and the next prompt find its project themselves.

const LEDGER = { version: 1, project: '/w/app', nextId: 2, requests: [
  { id: 'R1', text: 'Show the requests', state: 'doing', note: '', asks: [], steps: [], by: 'chat', at: 't1', changedAt: 't1', chat: 'c', history: [] },
] }

function setup(on: any) {
  mock.clock(on)
  mock.env(on, {})
  for (const name of ['command.register', 'ui.log', 'ui.status', 'tool.register']) on(name, () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/w/app' }))
  on('session.cwd', () => ({ value: '/w/app' }))
  on('session.info', () => ({ value: { transcriptPath: '/c/projects/x/s.jsonl' } }))
  on('classic.UserPromptSubmit', () => ({}))
  on('process.run', () => ({ value: { exitCode: 0, stdout: 'Darwin', stderr: '' } }))
  onFs(on, 'fs.exists', () => ({ value: false }))
  onFs(on, 'fs.read', (_: any, e: any) => ({ value: String(e.path).includes('/ledger/') ? JSON.stringify(LEDGER) : '' }))
}

test('a read from a chat whose start the mod never heard still answers with its list', async ($: any, on: any) => {
  setup(on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w/app' })
  const out = JSON.stringify(await $.tool.call({ tool: 'mcp__projects__requests', tool_use_id: 'r1', action: 'read' }))
  expect(out).toContain('R1 · doing · Show the requests')
  expect(out).not.toContain('no project')
})

test("such a chat's next prompt gets the start lines once, then only changes", async ($: any, on: any) => {
  setup(on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w/app' })
  const first = JSON.stringify(await $.classic.UserPromptSubmit({ prompt: 'go on', cwd: '/w/app', transcript_path: '/c/projects/x/s.jsonl' }))
  expect(first).toContain('R1 · doing · Show the requests')
  const second = JSON.stringify(await $.classic.UserPromptSubmit({ prompt: 'go on', cwd: '/w/app', transcript_path: '/c/projects/x/s.jsonl' }))
  expect(second).not.toContain('Show the requests')
})

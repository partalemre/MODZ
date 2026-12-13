import { expect } from 'claude-code/testing'

import { test, setup, SECOND, PANE, pageText } from './fixtures'

// The watcher on its 5 s beat (outside-watch.ts), on a machine of the test's own: one `codex exec` rollout comes, works,
// ends and leaves; a machine with neither tool costs no command at all. The files are stand-ins of the real shapes.

const NOW = new Date(2026, 11, 13, 10, 0, 0).getTime()
const DIR = '/h/.codex/sessions/2026/12/13'
const NAME = 'rollout-2026-12-13T09-59-30-0199-aaaa.jsonl'
const line = (o: unknown) => JSON.stringify(o)
const HEAD = '{"timestamp":"t","type":"session_meta","payload":{"id":"0199-aaaa","cwd":"/w","originator":"codex_exec","source":"exec","base_instructions":{"text":"You are'
const STARTED = line({ timestamp: '2026-12-13T08:59:40.000Z', type: 'event_msg', payload: { type: 'task_started' } })
const SAID = line({ timestamp: 't', type: 'event_msg', payload: { type: 'agent_message', message: 'Testleri **çalıştırıyorum**.' } })
const ENDED = line({ timestamp: 't', type: 'event_msg', payload: { type: 'task_complete' } })
const FIRST = [line({ type: 'turn_context', payload: { model: 'gpt-6.1-sol' } }), line({ type: 'response_item', payload: { type: 'message', role: 'user' } }), line({ type: 'event_msg', payload: { type: 'item_completed', item: { type: 'UserMessage', content: [{ type: 'text', text: 'Testleri düzelt' }] } } })].join('\n')

const READER = {
  name: 'reader',
  register(on: any) {
    on('command.run', { command: 'read-live' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'outsideLive' })).value ?? null) }))
  },
}
const liveOf = async ($: any) => JSON.parse((await $.command.run({ command: 'read-live', args: '' })).text ?? 'null')

type Disk = { rollout?: { mtimeMs: number; tail: string }; runs: string[][] }

// The machine under a session: its folders, their times, and the commands the watcher runs on its 5 s beat.
async function machine($: any, on: any, disk: Disk) {
  const ok = (stdout: string) => ({ value: { exitCode: 0, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } })
  on('fs.list', (_: any, e: any) => ({ value: e.path === DIR && disk.rollout ? [{ name: NAME, kind: 'file', size: 100, mtimeMs: disk.rollout.mtimeMs, isLink: false }] : [] }))
  on('fs.stat', (_: any, e: any) => {
    if (disk.rollout && (e.path === `${DIR}/${NAME}` || e.path === '/h/.codex/sessions')) return { value: { kind: 'file', size: 100, mtimeMs: disk.rollout.mtimeMs, isLink: false } }
    throw new Error('ENOENT')
  })
  on('process.run', (_: any, e: any) => {
    disk.runs.push([...e.argv])
    const [cmd] = e.argv
    if (cmd === 'head') return ok(HEAD)
    if (cmd === 'tail') return ok(disk.rollout?.tail ?? '')
    if (cmd === 'grep') return ok(FIRST)
    return ok('')
  })
  const { clock } = await setup($, on, { now: NOW, env: { HOME: '/h' }, isOwnFs: true })

  return { beat: (ms: number) => clock.advance(ms) }
}

test('watch: a machine with neither Codex nor Antigravity runs no command and stores no run', { plugins: [READER] }, async ($, on) => {
  const disk: Disk = { runs: [] }
  const { beat } = await machine($, on, disk)
  for (let i = 0; i < 4; i++) await beat(5 * SECOND)
  expect(disk.runs).toEqual([])
  expect((await liveOf($))?.runs ?? []).toEqual([])
})

test('watch: a codex exec rollout is at work, then done for 20 s, then gone; its start is read once', { plugins: [READER] }, async ($, on) => {
  const disk: Disk = { rollout: { mtimeMs: NOW - 10 * SECOND, tail: [STARTED, SAID].join('\n') }, runs: [] }
  const { beat } = await machine($, on, disk)
  await beat(5 * SECOND)
  const working = (await liveOf($)).runs
  expect(working).toHaveLength(1)
  expect(working[0]).toMatchObject({ worker: 'chatgpt', startedBy: 'claude', state: 'working', task: 'Testleri düzelt', model: 'gpt-6.1-sol', now: 'Testleri çalıştırıyorum.' })
  // How long it has worked counts from its turn's start, not the file's name.
  expect(working[0].startedAt).toBe(Date.parse('2026-12-13T08:59:40.000Z'))
  // The Agents pane lists it too: the card on the scene sends the person there.
  const page = await pageText(await $.ui.mount({ ...PANE, surface: 'desktop' }))
  expect(page).toContain('ChatGPT (Sol)')
  expect(page).toContain('Testleri düzelt')

  disk.rollout = { mtimeMs: NOW + 6 * SECOND, tail: [STARTED, SAID, ENDED].join('\n') }
  await beat(5 * SECOND)
  expect((await liveOf($)).runs[0]).toMatchObject({ state: 'done' })
  await beat(25 * SECOND)
  expect((await liveOf($)).runs).toEqual([])
  expect(disk.runs.filter(argv => argv[0] === 'head')).toHaveLength(1)
  expect(disk.runs.filter(argv => argv[0] === 'grep')).toHaveLength(1)
  // Arguments as an array: no shell reads them; nothing reads a rollout whole.
  expect(disk.runs.every(argv => argv[0] !== 'cat')).toBe(true)
})

import { expect } from 'claude-code/testing'
import { finish, setup, spawn, test, tool } from './fixtures'

// A courier through the engine's own events: its spawn, its Bash calls and its end fill in `outside`.

const READER = {
  name: 'reader',
  register(on: any) {
    on('command.run', { command: 'read-agents' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'agents' })).value ?? []) }))
  },
}
const WITH_READER = { plugins: [READER] }
const agentsOf = async ($: any) => JSON.parse((await $.command.run({ command: 'read-agents', args: '' })).text)

test('a Sol courier: its card task drops the prefix, its codex call names the report, its end is the work done', WITH_READER, async ($, on) => {
  await setup($, on)
  await spawn($, 'Sol: köprü betiğini incele')
  await tool($, { tool: 'Bash', command: 'codex exec -p sol -s read-only -C /p/AjanEkibi -o kanit/k-sol-rapor.md "görev" 2>&1 | tail -15', agentId: 'a1' })
  const [run] = await agentsOf($)
  expect(run.description).toBe('köprü betiğini incele')
  expect(run.outside).toMatchObject({ worker: 'chatgpt', state: 'running', reportPath: '/p/AjanEkibi/kanit/k-sol-rapor.md' })
  await finish($, 'a1')
  expect((await agentsOf($))[0].outside.state).toBe('done')
})

test('a helper named "Sol: …" that never runs codex ends as an ordinary helper, done, not a failed courier', WITH_READER, async ($, on) => {
  await setup($, on)
  await spawn($, 'Sol: menüyü düzelt')
  await tool($, { tool: 'Edit', file_path: '/w/menu.tsx', old_string: 'a', new_string: 'b', agentId: 'a1' })
  expect((await agentsOf($))[0].outside).toMatchObject({ worker: 'chatgpt', state: 'starting' })
  await finish($, 'a1')
  const [run] = await agentsOf($)
  expect(run.status).toBe('done')
  expect(run.outside).toBe(undefined)
})

test('a Neon courier that leaves while the conversation runs keeps it running, not done', WITH_READER, async ($, on) => {
  await setup($, on)
  await spawn($, 'Neon: köprü betiğini incele')
  await tool($, { tool: 'Bash', command: '/x/bin/agy is "Başlık" "Raporu şu mutlak yola yaz: /p/kanit/k-neon-rapor.md"', agentId: 'a1' })
  await tool($, { tool: 'Bash', command: `/x/bin/agy api GetConversation '{"conversationId":"e7d581f1-e05a-4147-b0d4-7a075a12c78f"}'`, agentId: 'a1' })
  await finish($, 'a1')
  const [run] = await agentsOf($)
  expect(run.status).toBe('done')
  expect(run.outside).toMatchObject({ worker: 'gemini', reportPath: '/p/kanit/k-neon-rapor.md', conversationId: 'e7d581f1-e05a-4147-b0d4-7a075a12c78f' })
  // Last seen at work: the card says the courier left, never that Neon finished.
  expect(run.outside.state).toBe('running')
})

import { expect, test } from 'claude-code/testing'

import { withLiveNow } from '../hooks/build'
import { withWholeTasks } from '../hooks/collect'
import { leftOffOf } from '../hooks/leftoff'
import { scanFiles, sessionOf } from '../hooks/scan'
import type { ScanIo } from '../hooks/scan'
import type { Chat, FileSum, Snapshot } from '../types'

const call = (name: string, input: Record<string, unknown>) => JSON.stringify({ type: 'assistant', timestamp: '2026-11-20T10:00:00.000Z', message: { content: [{ type: 'tool_use', name, input }] } })

test('a long chat\'s task list is taken from its whole transcript, not the cut tail', () => {
  // The tail began after tasks 1-3 were made: its own reading ticks the wrong task.
  const tail = ['{"cut', call('TaskCreate', { subject: 'Four' }), call('TaskUpdate', { taskId: '2', status: 'completed' })].join('\n')
  const left = leftOffOf(tail, 'Long chat')
  expect(left.tasks).toEqual([{ subject: 'Four', status: 'pending' }])
  const whole = [{ subject: 'One', status: 'pending' }, { subject: 'Two', status: 'completed' }, { subject: 'Three', status: 'pending' }, { subject: 'Four', status: 'pending' }] as const
  const chat = { id: 's1', title: '', first: '', last: '', isLive: false, tokens: 0, tasks: [...whole], earlier: [], recap: '' } satisfies Chat
  const newest = { path: '/c/projects/x/s1.jsonl' } as FileSum
  expect(withWholeTasks(left, [chat], newest)?.tasks).toEqual([...whole])
  expect(withWholeTasks(left, [], newest)?.tasks).toEqual(left.tasks)
  expect(withWholeTasks(null, [chat], newest)).toBeNull()
})

test('an old snapshot calls no chat or helper live, as it calls no project live', () => {
  const live = { isLive: true }
  const snapshot = { at: 0, projects: [{ isLive: true, chats: [{ ...live }], runs: [{ ...live }] }] } as unknown as Snapshot
  const now = withLiveNow(snapshot, 60 * 60_000).projects[0]
  expect(now?.isLive).toBe(false)
  expect(now?.chats[0]?.isLive).toBe(false)
  expect(now?.runs[0]?.isLive).toBe(false)
})

test('a workflow\'s helpers, one folder deeper, are read and count for their session', async () => {
  const dir = (name: string) => ({ name, kind: 'dir', size: 0, mtimeMs: 1 })
  const jsonl = (name: string) => ({ name, kind: 'file', size: 1, mtimeMs: 1 })
  const tree: Record<string, ReturnType<typeof dir>[]> = {
    '/r': [dir('p')], '/r/p': [jsonl('s1.jsonl'), dir('s1')], '/r/p/s1': [dir('subagents')],
    '/r/p/s1/subagents': [jsonl('agent-a.jsonl'), dir('workflows')], '/r/p/s1/subagents/workflows': [dir('wf_1')], '/r/p/s1/subagents/workflows/wf_1': [jsonl('agent-b.jsonl')],
  }
  const io: ScanIo = {
    list: async path => tree[path] ?? [],
    read: async () => { throw new Error('no meta') },
    spawn: argv => Object.assign((async function* () { yield { stream: 'stdout', text: argv.slice(2).map(path => `F\t${path}\t/w\t\t\t\t0\n`).join('') } })(), { result: Promise.resolve({ code: 0 }) }),
  }
  expect(Object.keys(await scanFiles(io, '/r', {})).sort()).toEqual(['/r/p/s1.jsonl', '/r/p/s1/subagents/agent-a.jsonl', '/r/p/s1/subagents/workflows/wf_1/agent-b.jsonl'])
  expect(sessionOf('/r/p/s1/subagents/workflows/wf_1/agent-b.jsonl')).toBe('s1')
})

test('where a chat left off skips a system notice as it skips the app\'s markup', () => {
  const user = (content: string) => JSON.stringify({ type: 'user', timestamp: '2026-11-20T10:00:00.000Z', message: { content } })
  const text = [user('Fix the login page'), user('[SYSTEM NOTIFICATION - NOT USER INPUT] A helper finished.'), user('<task-notification>x</task-notification>')].join('\n')

  expect(leftOffOf(text, 'Chat').prompt).toBe('Fix the login page')
})

import { expect, test } from 'claude-code/testing'

import { addedOf } from '../hooks/readcost'
import { RECENT_MESSAGES, addedFor } from '../hooks/readstep'

// A read's step is measured from the newest messages; the whole transcript is asked for only when they do not hold
// the answer the step's results follow.

const answer = (id: string) => ({ role: 'assistant', content: [{ type: 'thinking', thinking: 'hm' }, { type: 'tool_use', id, name: 'Read', input: {} }] })
const results = (id: string) => ({ role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'x'.repeat(50) }] })
const filler = (n: number) => Array.from({ length: n }, (_, i) => (i % 2 === 0 ? { role: 'user', content: [{ type: 'text', text: 'q' }] } : answer(`old${i}`)))
const ALL = [...filler(100), answer('r1'), results('r1')] as any[]
const WHOLE = addedOf(ALL, ['r1'])

function hostOf(ranged: (last: number) => any[]) {
  const asked: (number | undefined)[] = []
  const host = { messages: async (_agentId: string | undefined, last?: number) => (asked.push(last), last === undefined ? ALL : ranged(last)) }
  return { asked, host: host as any }
}

test('the newest messages that hold the step whole are enough: the transcript is not read', async () => {
  const { asked, host } = hostOf(last => ALL.slice(-last))
  expect(await addedFor(host, undefined, ['r1'])).toEqual(WHOLE)
  expect(WHOLE?.hasThinking).toBe(true)
  expect(asked).toEqual([RECENT_MESSAGES])
})

test('newest messages that start inside the step, or none at all, fall back to the whole transcript', async () => {
  for (const ranged of [() => ALL.slice(-1), () => []]) {
    const { asked, host } = hostOf(ranged)
    expect(await addedFor(host, undefined, ['r1'])).toEqual(WHOLE)
    expect(asked).toEqual([RECENT_MESSAGES, undefined])
  }
})

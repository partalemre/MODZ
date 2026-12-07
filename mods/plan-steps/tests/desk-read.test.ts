import { expect, test } from 'claude-code/testing'

import { DESK_PLAN, DESK_WRAP_UP, RECENT_ROWS } from '../hooks/desk-read'
import { replayDesk } from '../hooks/tasks'
import { world } from './world'

// The desktop list is rebuilt from the newest rows when they hold the call that lays the whole list out; the whole
// conversation (121 MB on a long chat) is read only when they do not, or when the engine has no ranged read.

const row = (tool: string, id: string, input: object) => ({ role: 'assistant', text: '', toolUses: [{ tool, tool_use_id: id, input }] })
const OLD = [{ content: 'Old one', status: 'in_progress' }]
const NEW = [{ content: 'Parse', status: 'in_progress' }, { content: 'Draw', status: 'pending' }]
const ALL = [row(DESK_PLAN, 'u1', { items: OLD }), row(DESK_WRAP_UP, 'u2', {}), row(DESK_PLAN, 'u3', { items: NEW }), row(DESK_PLAN, 'u4', { done: [1], start: 2 })]
const WHOLE = replayDesk(
  ALL.map(message => ({ isWrapUp: message.toolUses[0]!.tool === DESK_WRAP_UP, plan: message.toolUses[0]!.input as any })),
  { isTurnOver: true },
)

// A small plugin reads the list the resumed chat rebuilt at its start.
const TASKS = {
  name: 'tasks',
  register(on: any) {
    on('command.run', { command: 'tasks' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'plan-steps', key: 'tasks' })).value ?? []) }))
  },
}
const tasksOf = async ($: any) => JSON.parse((await $.command.run({ command: 'tasks', args: '' })).text)

// The rows each read asked for (`undefined`: the whole conversation), answered by `answer`.
function transcript(on: any, answer: (e: any) => unknown): unknown[] {
  const asked: unknown[] = []
  on('session.messages', (_: any, e: any) => (asked.push(e.last), answer(e)))
  return asked
}

test('a resumed chat rebuilds its list from the newest rows that hold all of it: the conversation is not read', { plugins: [TASKS] }, async ($: any, on: any) => {
  const asked = transcript(on, e => ({ value: e.last === undefined ? ALL : ALL.slice(-2) }))
  await world($, on, { turns: 4 })
  expect(await tasksOf($)).toEqual(WHOLE)
  expect(asked).toEqual([RECENT_ROWS])
})

test('newest rows without the list\'s start fall back to the whole conversation', { plugins: [TASKS] }, async ($: any, on: any) => {
  const asked = transcript(on, e => ({ value: e.last === undefined ? ALL : ALL.slice(-1) }))
  await world($, on, { turns: 4 })
  expect(await tasksOf($)).toEqual(WHOLE)
  expect(asked).toEqual([RECENT_ROWS, undefined])
})

test('an engine that refuses a ranged read gets the whole conversation read, as before', { plugins: [TASKS] }, async ($: any, on: any) => {
  const asked = transcript(on, e => (e.last === undefined ? { value: ALL } : { deny: 'no ranged reads here' }))
  await world($, on, { turns: 4 })
  expect(await tasksOf($)).toEqual(WHOLE)
  expect(asked).toEqual([RECENT_ROWS, undefined])
})

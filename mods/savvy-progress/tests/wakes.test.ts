import { expect } from 'claude-code/testing'
import { test, modelStep, prompt, setup, spawn, tool } from './fixtures'

import { TOOL } from '../hooks/state'

// Through the hooks themselves (the rebuilt bundle): what wakes, stops and ends a helper, and what a progress report
// may not do to the list.

const READER = {
  name: 'reader',
  register(on: any) {
    on('command.run', { command: 'read-agents' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'agents' })).value ?? []) }))
    on('command.run', { command: 'read-card' }, async ($: any, e: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'crewCard', id: e.args })).value ?? null) }))
  },
}
const WITH_READER = { plugins: [READER] }
const agentsOf = async ($: any): Promise<any[]> => JSON.parse((await $.command.run({ command: 'read-agents', args: '' })).text)
const cardOf = async ($: any, id: string): Promise<any> => JSON.parse((await $.command.run({ command: 'read-card', args: id })).text)

async function answered($: any, world: any): Promise<void> {
  await spawn($, 'Work')
  world.stepStop = 'end_turn'
  await modelStep($, 'a1')
  world.stepStop = undefined
}

test('a message to a helper that answered wakes it at once, one round on, before any reply; its card says so too', WITH_READER, async ($, on) => {
  const { world } = await setup($, on)
  await answered($, world)
  expect((await agentsOf($))[0]).toMatchObject({ status: 'done', crew: { kind: 'done' } })
  await tool($, { tool: 'SendMessage', to: 'a1', message: 'one more thing' })
  expect((await agentsOf($))[0]).toMatchObject({ status: 'running', round: 2, crew: { kind: 'working' } })
  expect((await cardOf($, 'a1'))?.crew?.kind).toBe('working')
})

test('its own new request wakes an answered helper as it goes out', WITH_READER, async ($, on) => {
  const { world } = await setup($, on)
  await answered($, world)
  await modelStep($, 'a1')
  expect((await agentsOf($))[0]).toMatchObject({ status: 'running', round: 2, crew: { kind: 'working' } })
})

test('a TaskStop stops a helper at once; a shell`s id names no helper', WITH_READER, async ($, on) => {
  await setup($, on)
  await spawn($, 'Work')
  await tool($, { tool: 'TaskStop', task_id: 'b7shell' })
  expect((await agentsOf($))[0]?.crew?.kind).toBe('working')
  await tool($, { tool: 'TaskStop', task_id: 'a1' })
  expect((await agentsOf($))[0]?.crew?.kind).toBe('stopped')
})

test('the harness`s notice of a killed task stops the helper it names', WITH_READER, async ($, on) => {
  await setup($, on)
  await spawn($, 'Work')
  await prompt($, '<task-notification>\n<task-id>a1</task-id>\n<status>killed</status>\n</task-notification>', 'task-notification')
  expect((await agentsOf($))[0]?.crew?.kind).toBe('stopped')
})

test('a titled progress report deletes no helper: four of five finished, all five stay', WITH_READER, async ($, on) => {
  const { world } = await setup($, on)
  for (const n of [1, 2, 3, 4, 5]) await spawn($, `Work ${n}`)
  world.stepStop = 'end_turn'
  for (const n of [1, 2, 3, 4]) await modelStep($, `a${n}`)
  await tool($, { tool: TOOL, title: 'A new flow', phase: 'delegate' })
  const list = (await agentsOf($)).filter(a => a.isMain !== true)
  expect(list).toHaveLength(5)
  expect(list.map(a => a.crew?.kind)).toEqual(['done', 'done', 'done', 'done', 'working'])
})

test('two helpers` writes at once land in order: the list, the index and each card agree', WITH_READER, async ($, on) => {
  const { world } = await setup($, on)
  await spawn($, 'Work')
  await spawn($, 'Other work')
  world.stepStop = 'end_turn'
  await Promise.all([modelStep($, 'a1'), tool($, { tool: 'Read', file_path: '/w/a.ts', agentId: 'a2' }), modelStep($, 'a2')])
  const list = await agentsOf($)
  for (const id of ['a1', 'a2']) expect((await cardOf($, id))?.crew?.kind).toBe(list.find(a => a.id === id)?.crew?.kind)
})

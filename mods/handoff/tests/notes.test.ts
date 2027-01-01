import { expect, test } from 'claude-code/testing'

import { newWorld, start, stub, until } from './stubs'

// Notes past their week go with their files when a session starts, and a file that will not go never costs the list.

const DAY = 86_400_000
const fileOf = (name: string) => `/w/.claude/handoff/${name}.md`

function oldAndNew(now: number, over = {}) {
  const [old, fresh] = [fileOf('old'), fileOf('fresh')]
  const entry = (path: string, at: number) => ({ path, at, kind: 'handoff', text: `Note ${path}` })
  const store = { 'notes:/w': [entry(fresh, now - DAY), entry(old, now - 9 * DAY)] }

  return { old, fresh, world: newWorld({ store, files: { [old]: 'x', [fresh]: 'y' }, ...over }) }
}

test('a stale note leaves with its file, without a Unix command', async ($: any, on: any) => {
  const { old, fresh, world } = oldAndNew(0)
  const clock = stub(on, world)
  world.store = oldAndNew(clock.now()).world.store
  await start($, 'terminal')
  await until(clock, () => (world.store['notes:/w'] as any[]).length === 1)

  expect(Object.keys(world.files)).toEqual([fresh])
  expect(world.files[old]).toBeUndefined()
  expect(world.argv.some(argv => argv[0] === 'rm')).toBe(false)
  expect((world.store['notes:/w'] as any[]).map(e => e.path)).toEqual([fresh])
})

test('a stale file that will not go keeps the rest of the list, and is only logged', async ($: any, on: any) => {
  const { old, fresh, world } = oldAndNew(0, { removeError: 'remove failed: EACCES' })
  const clock = stub(on, world)
  world.store = oldAndNew(clock.now()).world.store
  await start($, 'terminal')
  await $.command.run({ command: 'handoff', args: '' })

  const listed = (world.store['notes:/w'] as any[]).map(e => e.path)
  expect(listed).toContain(fresh)
  expect(listed).not.toContain(old)
  expect(world.logs.some(line => line.includes('note file kept'))).toBe(true)
  expect(world.logs.some(line => line.includes('could not start'))).toBe(false)
})

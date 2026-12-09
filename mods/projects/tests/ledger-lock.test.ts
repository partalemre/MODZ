import { expect, test } from 'claude-code/testing'

import { LedgerBusy, locked } from '../hooks/ledger-lock'
import { memoryIo } from './memory-io'

const PATH = '/own/ledger/app.json'
const DIR = `${PATH}.lock`

test('the first mkdir holds the lock, a second waits its turn, and each removes only its own', async () => {
  const files: Record<string, string> = {}
  const dirs = new Set<string>()
  const io = memoryIo(files, {}, dirs)
  const order: string[] = []
  let release = () => undefined as void
  const gate = new Promise<void>(resolve => (release = resolve))
  const first = locked(io, PATH, async () => {
    order.push('first in')
    await gate
    order.push('first out')
  })
  await Promise.resolve()
  const second = locked(io, PATH, async () => void order.push('second in'))
  for (let tick = 0; tick < 20; tick += 1) await Promise.resolve()
  expect(order).toEqual(['first in'])
  release()
  await Promise.all([first, second])
  expect(order).toEqual(['first in', 'first out', 'second in'])
  expect(dirs.has(DIR)).toBe(false)
})

test("a lock whose holder's time ran out is taken over; a live one is not", async () => {
  const files: Record<string, string> = { [`${DIR}/owner`]: 'dead 500' }
  const dirs = new Set([DIR])
  expect(await locked(memoryIo(files, {}, dirs), PATH, async () => 'done')).toBe('done')
  const live = { [`${DIR}/owner`]: 'alive 999999999' }
  await expect(locked(memoryIo(live, {}, new Set([DIR])), PATH, async () => 'never')).rejects.toBeInstanceOf(LedgerBusy)
})

test("a writer never removes a lock another holds", async () => {
  const files: Record<string, string> = {}
  const dirs = new Set<string>()
  const io = memoryIo(files, {}, dirs)
  await locked(io, PATH, async () => {
    // Someone took the folder over meanwhile (this writer ran past its time).
    files[`${DIR}/owner`] = 'other 999999999'
  })
  expect(dirs.has(DIR)).toBe(true)
  expect(files[`${DIR}/owner`]).toBe('other 999999999')
})

test('where no process can start, the claim file stands in and is freed only by its holder', async () => {
  const files: Record<string, string> = {}
  const io = memoryIo(files, { run: async () => Promise.reject(new Error('no process')) })
  expect(await locked(io, PATH, async () => 'done')).toBe('done')
  expect(files[`${PATH}.lockfile`]).toBe('')
})

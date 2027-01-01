import { expect, test } from 'claude-code/testing'

import { readRows } from '../hooks/asks-awk'
import { plainRows } from '../hooks/asks-plain'
import { SLICE_BYTES, bytesOf } from '../hooks/kit/slices'
import { chatDigest, forgetTails } from '../hooks/asks-tail'
import { digestChat } from '../hooks/asks-turns'

// A chat's transcript grows a turn at a time: the digest after each turn must be what a whole read gives, from the new
// lines alone.
const PATH = '/c/projects/-w-app/chat1.jsonl'
const T0 = Date.parse('2026-12-08T10:00:00.000Z')
const at = (seconds: number): string => new Date(T0 + seconds * 1000).toISOString()
const row = (value: unknown): string => `${JSON.stringify(value)}\n`

let calls = 0
const tool = (s: number, name: string, input: unknown): string =>
  row({ type: 'assistant', timestamp: at(s), message: { id: `m${s}`, model: 'claude-opus-5-5', stop_reason: 'tool_use', usage: { input_tokens: 5, cache_creation_input_tokens: 10, cache_read_input_tokens: 100, output_tokens: 7 }, content: [{ type: 'tool_use', id: `toolu_${(calls += 1)}`, name, input }] } })
const answer = (s: number, text: string): string =>
  row({ type: 'assistant', timestamp: at(s), message: { id: `m${s}`, model: 'claude-opus-5-5', stop_reason: 'end_turn', usage: { input_tokens: 5, cache_creation_input_tokens: 0, cache_read_input_tokens: 100, output_tokens: 9 }, content: [{ type: 'text', text }] } })
const his = (s: number, text: string): string =>
  row({ type: 'user', uuid: `u${s}`, timestamp: at(s), origin: { kind: 'human' }, turnOrigin: 'human', message: { role: 'user', content: [{ type: 'text', text }] } })
const steps = (statuses: string[]) => ({ items: statuses.map((status, index) => ({ content: `Adım ${index + 1}`, status })), scope: 'first_task' })

const TURNS = [
  his(0, 'Sayfayı düzelt 🐚') + tool(1, 'mcp__ccd_turn__update_plan', steps(['in_progress', 'pending'])) + tool(20, 'Agent', { description: 'look', prompt: 'x' }) + answer(40, 'İlk adım bitti.'),
  his(100, 'Şimdi ikinci adım') + tool(101, 'mcp__ccd_turn__update_plan', { advance: true }) + tool(130, 'Read', { file_path: '/w/app/ğ.ts' }) + answer(160, 'Bitti 🐚'),
  his(200, 'Teşekkürler') + answer(210, 'Rica ederim.'),
]

type Read = { offset: number; bytes: number }

// The engine's file reads: bytes, with U+FFFD where a range cuts a character. No awk unless `awk` is asked for.
function disk(options: { hasAwk?: boolean; knowsRanges?: boolean } = {}) {
  const world = { text: '', reads: [] as Read[], spawned: 0 }
  const stopped = { result: Promise.resolve({ code: null }), [Symbol.asyncIterator]: async function* () { throw new Error('awk: not found') } }
  const io = {
    read: async (path: string, range?: { offset: number; length: number }) => {
      if (path !== PATH) throw new Error('gone')
      const bytes = new TextEncoder().encode(world.text)
      const isWhole = range === undefined || options.knowsRanges === false
      const part = isWhole ? bytes : bytes.slice(range.offset, range.offset + range.length)
      world.reads.push({ offset: isWhole ? 0 : range.offset, bytes: part.length })

      return new TextDecoder().decode(part)
    },
    spawn: () => {
      world.spawned += 1
      if (options.hasAwk !== true) return stopped
      const text = plainRows(PATH, world.text)

      return { result: Promise.resolve({ code: 0 }), [Symbol.asyncIterator]: async function* () { yield { stream: 'stdout', text } } }
    },
  }

  return { world, io: io as unknown as Parameters<typeof chatDigest>[0] }
}

const spec = { path: PATH, chat: 'chat1', lang: 'en' as const }
async function whole(text: string) {
  const { world, io } = disk()
  world.text = text
  const rows = (await readRows(io, [PATH]))[0]

  return rows === undefined ? null : digestChat(rows, { ...spec, isLive: true })
}

for (const hasAwk of [true, false]) {
  test(`a chat that grew is read from where it stood, and counts the same as a whole read (${hasAwk ? 'awk' : 'no awk'})`, async () => {
    forgetTails()
    const { world, io } = disk({ hasAwk })
    for (const [index, turn] of TURNS.entries()) {
      const before = bytesOf(world.text)
      world.text += turn
      world.reads = []
      world.spawned = 0
      expect(await chatDigest(io, spec)).toEqual(await whole(world.text))
      if (index === 0) continue
      expect(world.spawned).toBe(0)
      expect(world.reads.every(read => read.offset > 0 && read.offset <= before)).toBe(true)
      expect(world.reads.reduce((sum, read) => sum + read.bytes, 0)).toBeLessThan(bytesOf(turn) + 900)
    }
    expect((await chatDigest(io, spec))?.asks.length).toBe(3)
  })
}

test('a line still being written waits for its end, and is then counted once', async () => {
  forgetTails()
  const { world, io } = disk()
  world.text = TURNS[0] as string
  await chatDigest(io, spec)
  const next = TURNS[1] as string
  world.text += next.slice(0, 40)
  expect((await chatDigest(io, spec))?.asks.length).toBe(1)
  world.text += next.slice(40)
  expect(await chatDigest(io, spec)).toEqual(await whole(world.text))
})

test('a transcript that was written anew is read whole again', async () => {
  forgetTails()
  const { world, io } = disk()
  world.text = (TURNS[0] as string) + (TURNS[1] as string)
  await chatDigest(io, spec)
  world.text = TURNS[2] as string
  expect(await chatDigest(io, spec)).toEqual(await whole(world.text))
  world.text = `${his(1, 'Another start')}${answer(5, 'x'.repeat(5000))}`
  expect(await chatDigest(io, spec)).toEqual(await whole(world.text))
})

test('an engine that knows no ranges still gives the right counts', async () => {
  forgetTails()
  const { world, io } = disk({ knowsRanges: false })
  for (const turn of TURNS) {
    world.text += turn
    expect(await chatDigest(io, spec)).toEqual(await whole(world.text))
  }
})

// Nearly 5 MB in which almost any cut falls inside a character: a second here and six on a busy Mac, past the default.
test('with no awk a chat longer than one read is read a slice at a time, characters whole at every cut', { timeoutMs: 20_000 }, async () => {
  forgetTails()
  const { world, io } = disk()
  const filler = Array.from({ length: 75 }, (_, index) => answer(300 + index, 'ş🐚a'.repeat(9000 + index)))
  world.text = (TURNS[0] as string) + filler.join('') + (TURNS[1] as string)
  const size = bytesOf(world.text)
  expect(size).toBe(new TextEncoder().encode(world.text).length)
  expect(size).toBeGreaterThan(2 * SLICE_BYTES)
  const found = await chatDigest(io, spec)
  expect(Math.max(...world.reads.map(read => read.bytes))).toBeLessThan(SLICE_BYTES + 1)
  const rows = (await readRows({ ...io, read: async () => world.text } as typeof io, [PATH]))[0]
  expect(found?.asks.map(ask => ask.text)).toEqual(['Sayfayı düzelt 🐚', 'Şimdi ikinci adım'])
  expect(found).toEqual(digestChat(rows as NonNullable<typeof rows>, { ...spec, isLive: true }))
})

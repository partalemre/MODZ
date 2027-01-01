import { expect, test } from 'claude-code/testing'

import { dayKey, EMPTY_LOG, mergeLogs } from '../hooks/past-log'
import { readReplies, SLICE_BYTES } from '../hooks/past-plain'
import { scanLog } from '../hooks/past-scan'
import type { HudDay, HudLog } from '../types'
import { breakdowns, PANE, start, store, stubSession, USAGE } from './stubs'
import { onFs } from '../../../tools/testing/on-fs'

// The history log in its own file: moved out of the store once and never lost, and read with no awk where there is none.

const CONFIG = '/home/me/.claude'
const ROOT = `${CONFIG}/projects`
const MAIN = `${ROOT}/-work/s1.jsonl`
const FILE = `${CONFIG}/modz-hud/past.json`
const KEY = 'hud-pro.past'
const NOW = Date.parse('2026-10-29T12:00:00Z')

const day = (seen: string[]): HudDay => ({ tokens: seen.length * 10, cache: 0, models: { 'claude-opus-5-5': seen.length }, sessions: ['s'], seen })
const logOf = (at: number, days: HudLog['days'], files: HudLog['files'] = {}): HudLog => ({ version: 2, at, days, files })

function engine(on: any, files: Record<string, string>, canWrite = true, beforeRead: () => Promise<void> = async () => undefined) {
  const clock = stubSession(on)
  on('classic.SessionStart', () => ({}))
  on('ui.panes', () => ({ value: [] }))
  onFs(on, 'fs.list', () => ({ value: [] }))
  onFs(on, 'fs.read', async (_: any, e: any) => {
    if (e.path === FILE) await beforeRead()
    if (files[e.path] === undefined) throw new Error('ENOENT')

    return { value: files[e.path] }
  })
  onFs(on, 'fs.write', (_: any, e: any) => {
    if (!canWrite) throw new Error('EACCES')
    files[e.path] = e.text

    return { value: undefined }
  })
  onFs(on, 'fs.rename', (_: any, e: any) => {
    if (files[e.from] === undefined) throw new Error('ENOENT')
    files[e.to] = files[e.from] as string
    delete files[e.from]

    return { value: undefined }
  })
  on('store.delete', (_: any, e: any) => (delete store.saved[e.key], { value: undefined }))

  return clock
}

async function begin($: any, clock: any, stored?: HudLog) {
  await start($, 'desktop')
  if (stored !== undefined) store.saved[KEY] = stored
  await $.classic.SessionStart({ source: 'startup', transcript_path: MAIN })
  await clock.advance(5_000)
  await clock.settle()
}

test('a log left in the store moves to its file without the pane being opened, and the store no longer carries it', async ($: any, on: any) => {
  const files: Record<string, string> = {}
  const clock = engine(on, files)
  const log = logOf(5, { '2026-10-28': day(['a', 'b']) })
  await begin($, clock, log)
  expect(JSON.parse(files[FILE] ?? 'null')).toEqual(log)
  expect(Object.keys(files)).toEqual([FILE])
  expect(KEY in store.saved).toBe(false)

  // A limit that moves writes the limits alone.
  store.writes.length = 0
  await $.session.measure({ ...USAGE, changed: ['rateLimits'] })
  expect(store.writes.some(write => write.key === KEY)).toBe(false)
})

test('what an older version of the mod still writes to the store joins the file', async ($: any, on: any) => {
  const files: Record<string, string> = { [FILE]: JSON.stringify(logOf(9, { '2026-10-28': day(['a', 'b']), '2026-10-29': day(['c']) })) }
  const clock = engine(on, files)
  await begin($, clock, logOf(7, { '2026-10-27': day(['z']), '2026-10-29': day(['c', 'd']) }))
  const kept = JSON.parse(files[FILE] ?? 'null') as HudLog
  expect(Object.keys(kept.days).sort()).toEqual(['2026-10-27', '2026-10-28', '2026-10-29'])
  expect(kept.days['2026-10-29']?.seen).toEqual(['c', 'd'])
  expect(KEY in store.saved).toBe(false)
})

test('the pane opened while the old log is still moving does not start over from nothing', async ($: any, on: any) => {
  const files: Record<string, string> = {}
  const gate: { open?: () => void } = {}
  const clock = engine(on, files, true, () => new Promise<void>(resolve => (gate.open = resolve)))
  const log = logOf(5, { '2026-10-28': day(['a', 'b']) })
  await begin($, clock, log)
  const opening = $.command.run({ command: 'hud', args: 'full' })
  await clock.advance(10)
  gate.open?.()
  await opening
  await clock.advance(10)
  await clock.settle()
  expect(Object.keys((JSON.parse(files[FILE] ?? 'null') as HudLog).days)).toEqual(['2026-10-28'])
})

test('a file that cannot be written leaves the log in the store', async ($: any, on: any) => {
  const files: Record<string, string> = {}
  const clock = engine(on, files, false)
  const log = logOf(5, { '2026-10-28': day(['a']) })
  await begin($, clock, log)
  expect(store.saved[KEY]).toEqual(log)
})

test('a store key that holds no log this version reads is dropped, not carried along', async ($: any, on: any) => {
  const clock = engine(on, {})
  await begin($, clock, { version: 1 } as unknown as HudLog)
  expect(KEY in store.saved).toBe(false)
})

test('two logs merge by the fuller day, and a file they do not agree on is read again', () => {
  const merged = mergeLogs(logOf(1, { d1: day(['a']) }, { x: [1, 1], y: [2, 2] }), logOf(3, { d1: day(['a', 'b']) }, { x: [1, 1], y: [3, 3] }))
  expect(merged).toEqual(logOf(3, { d1: day(['a', 'b']) }, { x: [1, 1] }))
})

const reply = (id: string, text = 'hi') =>
  JSON.stringify({ type: 'assistant', message: { model: 'claude-opus-5-5', id, content: [{ type: 'text', text }], usage: { input_tokens: 10, output_tokens: 40, cache_read_input_tokens: 5 } }, timestamp: new Date(NOW).toISOString() })

test('with no awk the transcripts are read here, a slice at a time', async () => {
  const text = [reply('msg_1'), '{"type":"user","message":{"content":"x"}}', reply('msg_2', 'ğ🐚'.repeat(500_000)), reply('msg_3'), reply('msg_4').slice(0, 60)].join('\n')
  const bytes = new TextEncoder().encode(text)
  expect(bytes.length).toBeGreaterThan(SLICE_BYTES)
  const asked: number[] = []
  const read = async (_path: string, range: { offset: number; length: number }) => (asked.push(range.offset), new TextDecoder().decode(bytes.slice(range.offset, range.offset + range.length)))
  const io = {
    list: async (dir: string) => (dir === ROOT ? [{ name: '-work', kind: 'dir', size: 0, mtimeMs: 0 }] : dir === `${ROOT}/-work` ? [{ name: 's1.jsonl', kind: 'file', size: bytes.length, mtimeMs: NOW }] : []),
    spawn: () => Object.assign((async function* () { yield await Promise.reject<{ stream: string; text: string }>(new Error('spawn awk ENOENT')) })(), { result: Promise.resolve({ code: null }) }),
    read,
  }
  const log = await scanLog(io, { root: ROOT, log: EMPTY_LOG, nowMs: NOW })
  expect(log.days[dayKey(NOW)]?.tokens).toBe(150)
  expect(log.days[dayKey(NOW)]?.seen.length).toBe(3)
  expect(asked.length).toBe(2)
  const ids: string[] = []
  await readReplies(async () => text, MAIN, row => ids.push(row.id))
  expect(ids).toEqual(['msg_1', 'msg_2', 'msg_3'])
})

test('a draw and a reading that come together count the window once', async ($: any, on: any) => {
  const clock = engine(on, {})
  await start($, 'desktop')
  const before = breakdowns.length
  await clock.advance(30_000)
  const ui = await Promise.all([$.ui.mount({ ...PANE, surface: 'desktop' }), $.session.measure({ ...USAGE, changed: ['context'] })])
  expect(breakdowns.length - before).toBe(1)
  await ui[0].unmount()
})

import { expect, test } from 'claude-code/testing'

import { modelName, pastOf } from '../hooks/past'
import { addRow, closeLog, dayKey, dayStart, EMPTY_LOG, hashOf, logOf, openLog, parseLine } from '../hooks/past-log'
import { PAST_REFRESH_MS, rootOf } from '../hooks/past-hook'
import { scanLog } from '../hooks/past-scan'
import type { HudDay } from '../types'
import { PANE, start, stubSession } from './stubs'

// The Usage pane's history: transcript lines read into days (each reply once), the 7- and 30-day figures and
// heatmap, the cheap rescan, and the card on both surfaces, absent when the transcripts cannot be read.

const DAY_MS = 86_400_000
const HOUR_MS = 3_600_000
const ROOT = '/home/me/.claude/projects'
const PROJECT = `${ROOT}/-work`
const SESSION_A = 'aaaaaaaa-0000-0000-0000-000000000001'
const SESSION_B = 'bbbbbbbb-0000-0000-0000-000000000002'
// Noon of a day well inside any time zone's date, so a reply's local day is the one meant.
const NOW = Date.parse('2026-10-29T12:00:00Z')

type Reply = { path?: string; model?: string; id: string; atMs: number; counts?: [number, number, number, number] }

// One line as the extractor prints it: the file, a tab, the reply's model, id, timestamp and usage as JSON.
function line(reply: Reply): string {
  const [input, create, readCache, output] = reply.counts ?? [10, 20, 30, 40]
  const usage = { input_tokens: input, cache_creation_input_tokens: create, cache_read_input_tokens: readCache, output_tokens: output }
  const record = { model: reply.model ?? 'claude-opus-5-5', id: reply.id, timestamp: new Date(reply.atMs).toISOString(), usage }

  return `${reply.path ?? `${PROJECT}/${SESSION_A}.jsonl`}\t${JSON.stringify(record)}`
}

function daysOf(lines: readonly string[]) {
  const open = openLog({})
  for (const text of lines) {
    const row = parseLine(text)
    if (row !== null) addRow(open, row)
  }

  return closeLog(open, '0000-00-00')
}

test('a line reads into its session, model, id, time, input + output tokens and cache apart', () => {
  expect(parseLine(line({ id: 'msg_1', atMs: NOW }))).toEqual({ session: SESSION_A, model: 'claude-opus-5-5', id: 'msg_1', atMs: NOW, tokens: 50, cache: 50 })
  // A subagent's transcript belongs to its session.
  expect(parseLine(line({ path: `${PROJECT}/${SESSION_B}/subagents/agent-x1.jsonl`, id: 'msg_2', atMs: NOW }))?.session).toBe(SESSION_B)
})

test('placeholder replies, empty usage and lines that do not read are dropped', () => {
  expect(parseLine(line({ id: 'msg_1', atMs: NOW, model: '<synthetic>' }))).toBeNull()
  expect(parseLine(line({ id: 'msg_1', atMs: NOW, counts: [0, 0, 0, 0] }))).toBeNull()
  expect(parseLine('')).toBeNull()
  expect(parseLine('garbage\twith\ttabs')).toBeNull()
  expect(parseLine(line({ id: 'msg_1', atMs: NOW }).replace(/"timestamp":"[^"]*"/, '"timestamp":"never"'))).toBeNull()
  expect(parseLine(line({ id: 'not-a-message', atMs: NOW }))).toBeNull()
})

test('a reply counts once, however many lines or files repeat it; sessions and models are counted per day', () => {
  const days = daysOf([
    line({ id: 'msg_1', atMs: NOW }),
    line({ id: 'msg_1', atMs: NOW }),
    // A fork copies its parent's replies into its own file.
    line({ path: `${PROJECT}/${SESSION_B}.jsonl`, id: 'msg_1', atMs: NOW }),
    line({ path: `${PROJECT}/${SESSION_B}.jsonl`, id: 'msg_2', atMs: NOW, model: 'claude-sonnet-5-5' }),
  ])
  const today = days[dayKey(NOW)]

  expect(today?.tokens).toBe(100)
  expect(today?.models).toEqual({ 'claude-opus-5-5': 1, 'claude-sonnet-5-5': 1 })
  expect(today?.sessions.length).toBe(2)
})

test('7 and 30 days: active days, sessions, tokens, the most used model; older days left out', () => {
  const days = daysOf([
    line({ id: 'msg_1', atMs: NOW }),
    line({ id: 'msg_2', atMs: NOW - 3 * DAY_MS, model: 'claude-haiku-4-5-20251001' }),
    line({ path: `${PROJECT}/${SESSION_B}.jsonl`, id: 'msg_3', atMs: NOW - 10 * DAY_MS, model: 'claude-haiku-4-5-20251001' }),
    line({ path: `${PROJECT}/${SESSION_B}.jsonl`, id: 'msg_4', atMs: NOW - 10 * DAY_MS - HOUR_MS, model: 'claude-haiku-4-5-20251001' }),
    line({ id: 'msg_5', atMs: NOW - 40 * DAY_MS }),
  ])
  const week = pastOf(days, { range: 7, nowMs: NOW })
  const month = pastOf(days, { range: 30, nowMs: NOW })

  expect({ active: week.activeDays, sessions: week.sessions, tokens: week.tokens }).toEqual({ active: 2, sessions: 1, tokens: 100 })
  expect({ active: month.activeDays, sessions: month.sessions, tokens: month.tokens }).toEqual({ active: 3, sessions: 2, tokens: 200 })
  expect(month.model).toBe('Haiku 4.5')
  expect(pastOf({}, { range: 7, nowMs: NOW }).model).toBeNull()
})

test('the heatmap: a cell per day ending today, its weekday, the busiest day at the top shade', () => {
  const days = daysOf([
    line({ id: 'msg_1', atMs: NOW, counts: [0, 0, 0, 400] }),
    line({ id: 'msg_2', atMs: NOW - DAY_MS, counts: [0, 0, 0, 100] }),
    line({ id: 'msg_3', atMs: NOW - 2 * DAY_MS, counts: [0, 0, 0, 1] }),
  ])
  const week = pastOf(days, { range: 7, nowMs: NOW })
  const month = pastOf(days, { range: 30, nowMs: NOW })

  expect(week.cells.length).toBe(7)
  expect(month.cells.length).toBe(30)
  expect(week.cells.map(cell => cell.level)).toEqual([0, 0, 0, 0, 1, 1, 4])
  expect(week.cells[6]).toEqual({ day: dayKey(NOW), weekday: new Date(NOW).getDay(), tokens: 400, level: 4 })
  expect(month.cells[0]?.day).toBe(dayKey(dayStart(NOW, 29)))
})

test('days before the kept range are dropped from the log', () => {
  const open = openLog({})
  for (const text of [line({ id: 'msg_1', atMs: NOW }), line({ id: 'msg_2', atMs: NOW - 40 * DAY_MS })]) addRow(open, parseLine(text)!)

  expect(Object.keys(closeLog(open, dayKey(dayStart(NOW, 29))))).toEqual([dayKey(NOW)])
})

test('model names read as family and version; another shape keeps its id', () => {
  expect(modelName('claude-opus-5-5')).toBe('Opus 5.5')
  expect(modelName('claude-fable-5')).toBe('Fable 5')
  expect(modelName('claude-haiku-4-5-20251001')).toBe('Haiku 4.5')
  expect(modelName('gpt-x')).toBe('gpt-x')
  expect(rootOf(`${PROJECT}/${SESSION_A}.jsonl`)).toBe(ROOT)
  expect(rootOf('')).toBe('')
})

// A transcripts folder and a reader that prints `out` for whichever files it is handed, then each file's end (its
// size: every line whole). `runs` keeps per run the files with where each was read from.
const READ_FROM = 5
function stubIo(spec: { out: string[]; code?: number; isListable?: boolean; sizeA?: number }) {
  const runs: { path: string; from: number }[][] = []
  const entries: Record<string, any[]> = {
    [ROOT]: [{ name: '-work', kind: 'dir', size: 0, mtimeMs: 0 }],
    [PROJECT]: [
      { name: `${SESSION_A}.jsonl`, kind: 'file', size: spec.sizeA ?? 100, mtimeMs: NOW },
      { name: SESSION_A, kind: 'dir', size: 0, mtimeMs: 0 },
      { name: 'old.jsonl', kind: 'file', size: 100, mtimeMs: NOW - 40 * DAY_MS },
    ],
    [`${PROJECT}/${SESSION_A}/subagents`]: [{ name: 'agent-x1.jsonl', kind: 'file', size: 50, mtimeMs: NOW }],
  }
  const sizeOf = (path: string) => entries[path.slice(0, path.lastIndexOf('/'))]?.find((entry: any) => path.endsWith(`/${entry.name}`))?.size ?? 0
  const io = {
    list: async (dir: string) => {
      if (spec.isListable === false || entries[dir] === undefined) throw new Error(`ENOENT ${dir}`)

      return entries[dir]
    },
    spawn: (argv: readonly string[]) => {
      const quads = argv.slice(READ_FROM)
      const files = Array.from({ length: quads.length / 4 }, (_, index) => ({ path: quads[index * 4 + 3] ?? '', from: Number(quads[index * 4]) + Number(quads[index * 4 + 2]) }))
      runs.push(files)
      const text = [...spec.out, ...files.map(file => `\t${file.path}\t${sizeOf(file.path)}`)].join('\n')
      const pieces = (async function* () {
        yield { stream: 'stdout', text: text.slice(0, 7) }
        yield { stream: 'stdout', text: `${text.slice(7)}\n` }
      })()

      return Object.assign(pieces, { result: Promise.resolve({ code: spec.code ?? 0 }) })
    },
  }

  return { io, runs }
}

const A_PATH = `${PROJECT}/${SESSION_A}.jsonl`
const AGENT_PATH = `${PROJECT}/${SESSION_A}/subagents/agent-x1.jsonl`

test('a read takes only recent transcripts, subagents included, and reads again only what changed', async () => {
  const { io, runs } = stubIo({ out: [line({ id: 'msg_1', atMs: NOW })] })
  const first = await scanLog(io, { root: ROOT, log: EMPTY_LOG, nowMs: NOW })
  expect(runs).toEqual([[{ path: A_PATH, from: 0 }, { path: AGENT_PATH, from: 0 }]])
  expect(first.days[dayKey(NOW)]?.tokens).toBe(50)

  const again = await scanLog(io, { root: ROOT, log: first, nowMs: NOW + HOUR_MS })
  expect(runs.length).toBe(1)
  expect(again.days).toEqual(first.days)
})

test('a file that grew is read on from where the last read stopped; one that shrank from the start', async () => {
  const first = await scanLog(stubIo({ out: [] }).io, { root: ROOT, log: EMPTY_LOG, nowMs: NOW })
  const grown = stubIo({ out: [], sizeA: 160 })
  await scanLog(grown.io, { root: ROOT, log: first, nowMs: NOW + HOUR_MS })
  expect(grown.runs).toEqual([[{ path: A_PATH, from: 100 }]])

  const shrunk = stubIo({ out: [], sizeA: 40 })
  await scanLog(shrunk.io, { root: ROOT, log: first, nowMs: NOW + HOUR_MS })
  expect(shrunk.runs).toEqual([[{ path: A_PATH, from: 0 }]])
})

test('a reply whose lines straddle two reads counts once', async () => {
  const first = await scanLog(stubIo({ out: [line({ id: 'msg_1', atMs: NOW })] }).io, { root: ROOT, log: EMPTY_LOG, nowMs: NOW })
  const later = await scanLog(stubIo({ out: [line({ id: 'msg_1', atMs: NOW }), line({ id: 'msg_2', atMs: NOW })], sizeA: 160 }).io, { root: ROOT, log: first, nowMs: NOW + HOUR_MS })

  expect(later.days[dayKey(NOW)]?.tokens).toBe(100)
})

test('a fork of a 5-day-old chat adds nothing to the days a read before it closed; their reply ids are not kept', async () => {
  const old = line({ id: 'msg_old', atMs: NOW - 5 * DAY_MS })
  const first = await scanLog(stubIo({ out: [old] }).io, { root: ROOT, log: EMPTY_LOG, nowMs: NOW - 5 * DAY_MS + HOUR_MS * 2 })
  expect(first.days[dayKey(NOW - 5 * DAY_MS)]?.seen.length).toBe(1)
  const later = await scanLog(stubIo({ out: [line({ id: 'msg_new', atMs: NOW })] }).io, { root: ROOT, log: first, nowMs: NOW })
  expect(later.days[dayKey(NOW - 5 * DAY_MS)]?.seen).toEqual([])

  const forked = await scanLog(stubIo({ out: [old, line({ id: 'msg_copy', atMs: NOW - 5 * DAY_MS })], sizeA: 300 }).io, { root: ROOT, log: later, nowMs: NOW + HOUR_MS })
  expect(forked.days[dayKey(NOW - 5 * DAY_MS)]?.tokens).toBe(50)
})

test('days that passed without a read are still counted at the next one', async () => {
  const first = await scanLog(stubIo({ out: [] }).io, { root: ROOT, log: EMPTY_LOG, nowMs: NOW - 3 * DAY_MS })
  const gap = [1, 2].map(back => line({ id: `msg_${back}`, atMs: NOW - back * DAY_MS }))
  const later = await scanLog(stubIo({ out: gap, sizeA: 300 }).io, { root: ROOT, log: first, nowMs: NOW })

  expect([1, 2].map(back => later.days[dayKey(NOW - back * DAY_MS)]?.tokens)).toEqual([50, 50])
})

// A version 2 log as the store held it, cut to its shape, with invented numbers: per-day ids, a file per path.
const V2_AT = NOW - HOUR_MS
const V2_LOG: { version: number; at: number; days: Record<string, HudDay>; files: Record<string, number[]> } = {
  version: 2,
  at: V2_AT,
  days: {
    [dayKey(NOW - 9 * DAY_MS)]: { tokens: 1200, cache: 90_000, models: { 'claude-opus-5-5': 7, 'claude-haiku-4-5-20251001': 2 }, sessions: ['1ab', '2cd'], seen: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9'] },
    [dayKey(NOW - DAY_MS)]: { tokens: 300, cache: 4000, models: { 'claude-sonnet-5-5': 3 }, sessions: ['3ef'], seen: ['b1', 'b2', 'b3'] },
    [dayKey(NOW)]: { tokens: 50, cache: 50, models: { 'claude-opus-5-5': 1 }, sessions: ['4gh'], seen: [hashOf('msg_1')] },
  },
  files: { [A_PATH]: [100, NOW], [`${PROJECT}/gone.jsonl`]: [9, NOW - 9 * DAY_MS] },
}

test('a version 2 log loads with the same totals, without the closed days’ ids or its files, and reads on to the same figures', async () => {
  const migrated = logOf(JSON.parse(JSON.stringify(V2_LOG)))!
  const totals = (days: Record<string, any>) => Object.fromEntries(Object.entries(days).map(([key, day]) => [key, [day.tokens, day.cache, day.models, day.sessions]]))

  expect(migrated.version).toBe(3)
  expect(totals(migrated.days)).toEqual(totals(V2_LOG.days))
  // Read whole up to their size: read on from there; a file of a closed day is dropped.
  expect(migrated.files).toEqual({ [A_PATH]: [100, NOW, 100] })
  expect(migrated.days[dayKey(NOW - 9 * DAY_MS)]?.seen).toEqual([])
  expect(migrated.days[dayKey(NOW)]?.seen.length).toBe(1)
  expect(JSON.stringify(migrated).length).toBeLessThan(JSON.stringify(V2_LOG).length)
  for (const range of [7, 30] as const) expect(pastOf(migrated.days, { range, nowMs: NOW })).toEqual(pastOf(V2_LOG.days, { range, nowMs: NOW }))

  // A grown file is read on from its old size; a reply already counted there counts once.
  const grown = stubIo({ out: [line({ id: 'msg_1', atMs: NOW }), line({ id: 'msg_9', atMs: NOW })], sizeA: 180 })
  const read = await scanLog(grown.io, { root: ROOT, log: migrated, nowMs: NOW })
  expect(grown.runs[0]).toContainEqual({ path: A_PATH, from: 100 })
  expect(read.days[dayKey(NOW)]?.tokens).toBe(100)
  expect(logOf({ ...V2_LOG, version: 1 })).toBeNull()
})

test('an unlistable folder or a failed awk rejects, so nothing is guessed', async () => {
  await expect(scanLog(stubIo({ out: [], isListable: false }).io, { root: ROOT, log: EMPTY_LOG, nowMs: NOW })).rejects.toThrow()
  await expect(scanLog(stubIo({ out: [], code: 2 }).io, { root: ROOT, log: EMPTY_LOG, nowMs: NOW })).rejects.toThrow()
})

// The engine beneath the mod: the session's transcript path, the folder listing and awk.
function stubTranscripts(on: any, spec: { isReadable: boolean; now: number }) {
  on('classic.SessionStart', () => ({}))
  const { now } = spec
  on('fs.list', (_: any, e: any) => {
    if (!spec.isReadable) return Promise.reject(new Error('EACCES'))
    if (e.path === ROOT) return { value: [{ name: '-work', kind: 'dir', size: 0, mtimeMs: 0, isLink: false }] }

    return { value: [{ name: `${SESSION_A}.jsonl`, kind: 'file', size: 10, mtimeMs: now, isLink: false }] }
  })
  on('process.spawn', async function* () {
    yield { stream: 'stdout', text: `${[line({ id: 'msg_1', atMs: now }), line({ id: 'msg_2', atMs: now - 9 * DAY_MS })].join('\n')}\n` }

    return { value: { code: 0, signal: null } }
  })
}

// The history card's drawing, by what it says.
const pastSvgOf = async (ui: any) => (await ui.findAll({ type: 'Svg' })).find((svg: any) => String(svg.props.alt).startsWith('Geçmiş'))

async function openPane($: any, on: any, spec: { surface: string; isReadable: boolean }) {
  const clock = stubSession(on)
  stubTranscripts(on, { isReadable: spec.isReadable, now: clock.now() })
  await start($, spec.surface)
  await $.classic.SessionStart({ source: 'startup', transcript_path: `${PROJECT}/${SESSION_A}.jsonl` })
  // Opening the pane starts the read.
  await $.command.run({ command: 'hud', args: 'full' })
  const ui = await $.ui.mount({ ...PANE, surface: spec.surface })
  for (let tick = 0; tick < 5; tick++) await clock.advance(1)

  return ui
}

test('desktop: the history card draws the 7 days, and its switch shows 30', async ($, on) => {
  const ui = await openPane($, on, { surface: 'desktop', isReadable: true })
  const svg = await pastSvgOf(ui)
  expect(svg?.props.alt).toContain('son 7 gün')
  expect(svg?.props.alt).toContain('kullanılan gün 1/7')
  expect((await ui.find({ type: 'Button', key: 'past-7' }))?.props.variant).toBe('secondary')
  expect((await ui.find({ type: 'Button', key: 'past-30' }))?.props.plain).toBe(true)

  await ui.press({ key: 'past-30' })
  const month = await pastSvgOf(ui)
  expect(month?.props.alt).toContain('son 30 gün')
  expect(month?.props.alt).toContain('kullanılan gün 2/30')
})

test('terminal: two lines, the figures and a strip of one cell per day', async ($, on) => {
  const ui = await openPane($, on, { surface: 'terminal', isReadable: true })

  expect(await ui.find({ type: 'Text', text: 'Geçmiş' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '1/7 kullanılan gün · 1 oturum · 50 token okunup yazıldı · 50 hazır tutulan · çoğunlukla Opus 5.5' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '······█' })).toBeDefined()
})

for (const surface of ['terminal', 'desktop']) {
  test(`${surface}: unreadable transcripts draw no history at all`, async ($, on) => {
    const ui = await openPane($, on, { surface, isReadable: false })

    expect(await ui.find({ type: 'Button', key: 'past-7' })).toBeUndefined()
    expect(await pastSvgOf(ui)).toBeUndefined()
    expect(await ui.find({ type: 'Text', text: 'Geçmiş' })).toBeUndefined()
  })
}

test('the five-minute look stops once neither the pane nor the hub page is up, and an open starts it again', async ($: any, on: any) => {
  const clock = stubSession(on)
  const looks = { count: 0 }
  let panes: { id: string }[] = [{ id: 'hud-pro' }]
  on('ui.panes', () => ((looks.count += 1), { value: panes }))
  stubTranscripts(on, { isReadable: true, now: clock.now() })
  await start($, 'desktop')
  await $.classic.SessionStart({ source: 'startup', transcript_path: `${PROJECT}/${SESSION_A}.jsonl` })
  await $.command.run({ command: 'hud', args: 'full' })
  await clock.advance(PAST_REFRESH_MS)
  panes = []
  await clock.advance(PAST_REFRESH_MS)
  const looked = looks.count

  await clock.advance(PAST_REFRESH_MS * 4)
  expect(looks.count).toBe(looked)

  panes = [{ id: 'hud-pro' }]
  await $.command.run({ command: 'hud', args: 'full' })
  await clock.advance(PAST_REFRESH_MS)
  expect(looks.count).toBeGreaterThan(looked)
})

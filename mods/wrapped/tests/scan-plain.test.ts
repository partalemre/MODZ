import { expect, test } from 'claude-code/testing'

import { parseOutput, rootOf } from '../hooks/scan'
import { countYear } from '../hooks/scan-plain'
import { setLang } from '../hooks/kit/lang'
import { opened } from './stubs'

// The year read with no awk (a stock Windows): the same figures from the same lines.

const BOUNDS = Array.from({ length: 13 }, (_, month) => (month === 12 ? '2027-01-01T00' : `2026-${String(month + 1).padStart(2, '0')}-01T00`))
const at = (day: string) => `"timestamp":"${day}T12:00:00.000Z"`
const asked = (id: string, day: string, more = '') => `{"type":"user",${more}"cwd":"C:\\\\work\\\\shop","uuid":"${id}",${at(day)}}`
const replied = (id: string, day: string, use = '') => `{"message":{"model":"claude-opus-5-5","id":"msg_${id}","content":[${use}],"usage":{"output_tokens":100}},"type":"assistant",${at(day)}}`
const edit = (id: string) => `{"type":"tool_use","id":"toolu_${id}","name":"Edit","input":{"file_path":"C:\\\\work\\\\shop\\\\a.ts"}}`

const CHAT = '/p/one/chat.jsonl'
const HELPER = '/p/one/chat/subagents/agent-1.jsonl'
const FILES: Record<string, string> = {
  [HELPER.replace('.jsonl', '.meta.json')]: '{"agentType":"backend","description":"Fix the \\"cart\\""}',
  [CHAT]: [
    asked('u1', '2026-03-01'), asked('u1', '2026-03-01'), asked('u2', '2026-04-02'), asked('u3', '2025-12-31'),
    asked('u4', '2026-04-02', '"isMeta":true,'), asked('u5', '2026-04-02', '"toolUseResult":{},'),
    asked('u6', '2026-04-02', '"text":"[Request interrupted by user]",'),
    replied('a', '2026-03-01', edit('1')), replied('a', '2026-03-01', edit('1')), replied('b', '2026-03-01', edit('2')),
    `{"type":"cost-state","startTime":5,"totalCostUSD":1.5,"totalLinesAdded":10}`, `{"type":"cost-state","startTime":5,"totalCostUSD":2.5,"totalLinesAdded":12}`,
  ].join('\n'),
  [HELPER]: [asked('h1', '2026-04-02'), replied('h', '2026-04-02', edit('3'))].join('\n'),
}
const files = Object.entries(FILES).map(([path, text]) => ({ path, size: text.length }))
const read = async (path: string, range: { offset: number; length: number }) => (FILES[path] ?? '').slice(range.offset, range.offset + range.length)

test('a year counts each prompt, reply and call once, and leaves out what nobody typed', async () => {
  const raw = parseOutput(await countYear(read, files, { year: 2026, bounds: BOUNDS }))

  expect(raw.promptsByHour).toEqual({ '2026-03-01T12': 1, '2026-04-02T12': 1 })
  expect(raw.repliesByHour).toEqual({ '2026-03-01T12': 2, '2026-04-02T12': 1 })
  expect(raw.tools).toEqual({ Edit: 3 })
  expect(raw.files).toEqual({ 'C:\\\\work\\\\shop\\\\a.ts': 3 })
  expect([raw.stops, raw.costUsd, raw.linesAdded, raw.outputTokens]).toEqual([1, 2.5, 12, 300])
  expect(raw.monthProjects.map(row => row.month)).toEqual(['2026-03', '2026-04'])
  expect(raw.hardest).toEqual({ type: 'backend', tools: 1, tokens: 100, description: 'Fix the "cart"', model: 'claude-opus-5-5' })
  expect(raw.monthAgents).toEqual([{ month: '2026-04', name: 'backend', count: 1 }])
})

test('a file that went away since it was listed costs only itself', async () => {
  const half = (path: string, range: { offset: number; length: number }) => (path === CHAT ? read(path, range) : Promise.reject(new Error('ENOENT')))
  const raw = parseOutput(await countYear(half, files, { year: 2026, bounds: BOUNDS }))

  expect(raw.tools).toEqual({ Edit: 2 })
  expect(raw.agents).toEqual([])
})

test('with no awk on the machine /wrapped still shows the year', async ($: any, on: any) => {
  setLang('en')
  const { ui, clock } = await opened($, on, { awk: null, chat: FILES[CHAT]!, surface: 'terminal' })
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)

  expect(await ui.find({ type: 'Text', text: /My 2026 with Claude Code/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /could not be read/ })).toBeUndefined()
})

test('the transcripts folder is found from a Windows path', () => {
  expect(rootOf('C:\\Users\\x\\.claude\\projects\\C--work\\abc.jsonl')).toBe('C:/Users/x/.claude/projects')
  expect(rootOf('/home/me/.claude/projects/-work/abc.jsonl')).toBe('/home/me/.claude/projects')
})

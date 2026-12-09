import { expect, test } from 'claude-code/testing'

import { parseRows } from '../hooks/asks-awk'
import type { Event, FileRows } from '../hooks/asks-awk'
import { digestHelper, foldChildren, metaOf } from '../hooks/asks-helpers'
import { userLineOf } from '../hooks/asks-lines'
import { digestChat } from '../hooks/asks-turns'
import { usdOf } from '../hooks/prices'

// Hand-made transcript lines, as awk hands them over: user lines whole, assistant lines with their usage beside.
const T0 = Date.parse('2026-12-08T10:00:00.000Z')
const at = (seconds: number): string => new Date(T0 + seconds * 1000).toISOString()
const his = (s: number, text: string, extra: Record<string, unknown> = {}): Event =>
  ({ kind: 'user', json: JSON.stringify({ type: 'user', uuid: `u${s}-0000-aaaa`, timestamp: at(s), origin: { kind: 'human' }, turnOrigin: 'human', message: { role: 'user', content: [{ type: 'text', text }] }, ...extra }) })
const system = (s: number, text: string): Event =>
  ({ kind: 'user', json: JSON.stringify({ type: 'user', uuid: `s${s}`, timestamp: at(s), origin: { kind: 'task-notification' }, turnOrigin: 'task_notification', message: { content: text } }) })
let ids = 0
const call = (s: number, name: string, input: Record<string, unknown>, id = `toolu_${(ids += 1)}`): Event =>
  ({ kind: 'line', json: JSON.stringify({ type: 'assistant', timestamp: at(s), message: { content: [{ type: 'tool_use', id, name, input }] } }) })
const said = (s: number, text: string): Event => ({ kind: 'line', json: JSON.stringify({ type: 'assistant', timestamp: at(s), message: { content: [{ type: 'text', text }] } }) })
const usage = (s: number, id: string, model = 'claude-opus-5-5'): Event =>
  ({ kind: 'usage', at: at(s), id, usage: { model, input: 10, cacheWrite: 100, write1h: 100, cacheRead: 1000, output: 50 } })
const rowsOf = (events: Event[], path = '/c/projects/p/chat1.jsonl'): FileRows => ({ path, first: at(0), last: at(9999), events })
const digest = (events: Event[], isLive = false) => digestChat(rowsOf(events), { chat: 'chat1', lang: 'en', isLive })
const plan = (items: [string, string][], scope?: string) => ({ items: items.map(([content, status]) => ({ content, status })), ...(scope ? { scope } : {}) })

test('only his own lines start an ask; the app\'s lines and briefs are counted as dropped', () => {
  const lines = [
    his(0, 'Background (from the session that started this one): do x'),
    system(5, '<task-notification> done'),
    his(10, '<system-reminder>ctx</system-reminder>Fix the page'),
    his(20, 'This session is being continued from a previous conversation', { isCompactSummary: true }),
    his(30, '<command-name>/modz</command-name>'),
    { kind: 'user', json: JSON.stringify({ type: 'user', uuid: 'old', timestamp: at(40), message: { content: 'an older line with no origin' } }) } as Event,
    { kind: 'user', json: JSON.stringify({ type: 'user', uuid: 'sdk', timestamp: at(50), turnOrigin: 'sdk', message: { content: 'say ok' } }) } as Event,
  ]
  const out = digest(lines)
  expect(out.asks.map(ask => ask.text)).toEqual(['Fix the page', 'an older line with no origin'])
  expect(out.dropped).toEqual({ 'Background (from the session that started this one)': 1, 'origin task-notification': 1, 'compact summary': 1, '<command-name>': 1, 'turnOrigin sdk': 1 })
})

test('images are counted, their data never kept, and a picture alone is still his ask', () => {
  const json = JSON.stringify({ type: 'user', uuid: 'i1', timestamp: at(0), origin: { kind: 'human' }, message: { content: [{ type: 'image', source: { type: 'base64', data: '' } }, { type: 'image', source: { data: '' } }] } })
  const line = userLineOf(json)
  expect(line).toMatchObject({ isHis: true, images: 2, text: '' })
  const rows = parseRows(`F\t/x.jsonl\nU\t${json}\nT\t${at(1)}\tmsg_1\tclaude-opus-5-5\t1\t2\t3\t4\t2\nE\t${at(0)}\t${at(1)}\n`)
  expect(rows[0]?.events.length).toBe(2)
  expect(rows[0]?.events[1]).toMatchObject({ kind: 'usage', id: 'msg_1', usage: { input: 1, cacheWrite: 2, cacheRead: 3, output: 4, write1h: 2 } })
})

test('the plan is replayed: advance, done/start and a closing wrap-up; steps measured only when seen under way', () => {
  const out = digest([
    his(0, 'Build it'),
    call(1, 'mcp__ccd_turn__update_plan', plan([['Read', 'in_progress'], ['Write', 'pending'], ['Test', 'pending'], ['Ship', 'pending']], 'first_task')),
    call(5, 'Read', { file_path: '/a.ts' }),
    call(61, 'mcp__ccd_turn__update_plan', { advance: true }),
    call(70, 'Edit', { file_path: '/a.ts' }),
    call(121, 'mcp__ccd_turn__update_plan', { done: [2], start: 4 }),
    call(181, 'mcp__ccd_turn__wrap_up', { recap: 'done' }),
    said(182, 'All **done**.'),
  ])
  const ask = out.asks[0]
  const steps = ask?.lists[0]?.steps ?? []
  expect(ask?.scope).toBe('first_task')
  expect(steps.map(step => [step.status, step.wasSeenUnderWay, step.ms])).toEqual([
    ['completed', true, 60_000], ['completed', true, 60_000], ['completed', false, 0], ['completed', true, 61_000],
  ])
  expect(steps[0]?.subs.map(sub => sub.tool)).toEqual(['Read'])
  expect(steps[1]?.tools).toBe(1)
  expect(ask?.reply).toBe('All done.')
  expect(ask?.tools).toBe(6)
  expect(ask?.ms).toBe(182_000)
})

test('a live chat\'s last turn is not ticked off by its wrap-up', () => {
  const steps = digest([his(0, 'Go'), call(1, 'mcp__ccd_turn__update_plan', plan([['A', 'in_progress'], ['B', 'pending']])), call(2, 'mcp__ccd_turn__wrap_up', {})], true).asks[0]?.lists[0]?.steps
  expect(steps?.map(step => step.status)).toEqual(['in_progress', 'pending'])
})

test('a helper serves the step under way, or the next one when the plan moves on within two minutes', () => {
  const out = digest([
    his(0, 'Do'),
    call(1, 'mcp__ccd_turn__update_plan', plan([['One', 'in_progress'], ['Two', 'pending'], ['Three', 'pending']])),
    call(10, 'Agent', { description: 'early' }, 'toolu_early'),
    call(20, 'mcp__ccd_turn__update_plan', { advance: true }),
    call(30, 'Agent', { description: 'kept' }, 'toolu_kept'),
    call(400, 'mcp__ccd_turn__update_plan', { advance: true }),
    call(500, 'Agent', { description: 'late' }, 'toolu_loose'),
  ])
  const ask = out.asks[0]
  const steps = ask?.lists[0]?.steps ?? []
  expect(steps.map(step => step.helpers)).toEqual([[], ['toolu_early', 'toolu_kept'], ['toolu_loose']])
  expect(ask?.helperUses.sort()).toEqual(['toolu_early', 'toolu_kept', 'toolu_loose'])
  expect(ask?.looseUses).toEqual([])
})

test('a helper launched with no step under way is loose', () => {
  const ask = digest([his(0, 'Do'), call(1, 'Agent', { description: 'x' }, 'toolu_x')]).asks[0]
  expect(ask?.looseUses).toEqual(['toolu_x'])
})

test('tokens count each answer once, in the turn it began, and are priced by its model', () => {
  const out = digest([his(0, 'A'), usage(1, 'msg_a'), usage(2, 'msg_a'), usage(3, 'msg_b', 'claude-unknown-9'), his(10, 'B'), usage(11, 'msg_c')])
  expect(out.asks.map(ask => ask.tokens)).toEqual([320, 160])
  expect(out.asks[0]?.usd).toBeNull()
  // 10 input at $4/M, 100 1h writes at $8/M, 1000 reads at $0.2/M, 50 output at $20/M.
  expect(Math.round((out.asks[1]?.usd ?? 0) * 1e9)).toBe(Math.round((usdOf({ model: 'claude-opus-5-5', input: 10, cacheWrite: 100, write1h: 100, cacheRead: 1000, output: 50 }) ?? 0) * 1e9))
  expect(Math.round((out.asks[1]?.usd ?? 0) * 1e9)).toBe(2_040_000)
})

test('a continuation follows the ask before it, and a list it only moves on stays its first ask\'s', () => {
  const out = digest([
    his(0, 'Start'),
    call(1, 'mcp__ccd_turn__update_plan', plan([['A', 'in_progress'], ['B', 'pending']], 'first_task')),
    his(100, 'Go on'),
    call(101, 'mcp__ccd_turn__update_plan', { ...plan([['A', 'completed'], ['B', 'in_progress']]), scope: 'continuation' }),
  ], true)
  expect(out.asks[1]?.follows).toBe(out.asks[0]?.id)
  expect(out.asks[0]?.lists.length).toBe(1)
  expect(out.asks[1]?.lists.length).toBe(0)
  expect(out.asks[0]?.lists[0]?.steps.map(step => step.status)).toEqual(['completed', 'in_progress'])
})

test('a helper\'s transcript gives its spend, notes and model; its own helpers fold into it', () => {
  const rows = rowsOf([
    usage(1, 'm1', 'claude-haiku-4-5'), usage(2, 'm1', 'claude-haiku-4-5'),
    call(3, 'TodoWrite', { todos: [{ content: 'Look', status: 'in_progress' }] }),
    { kind: 'call', at: at(4) },
  ], '/c/projects/p/chat1/subagents/agent-abc.jsonl')
  const top = digestHelper({ ...rows, first: at(0), last: at(30) }, metaOf('{"toolUseId":"toolu_1","agentType":"Explore","description":"look","finished":true}'))
  expect(top).toMatchObject({ id: 'abc', type: 'Explore', model: 'claude-haiku-4-5', tokens: 160, cacheRead: 1000, tools: 2, notes: ['Look'], ms: 30_000 })
  const child = { ...top, id: 'kid', tokens: 40, usd: 1, meta: { ...top.meta, parentAgentId: 'abc', toolUseId: 'toolu_in_helper' } }
  const folded = foldChildren([top, child])
  expect(folded.length).toBe(1)
  expect(folded[0]?.tokens).toBe(200)
})

test('a Create PR button prompt is not his; text he pasted is, without its wrapper', () => {
  const out = digest([his(0, '<create-pr-command>\n## Overview'), his(10, '<pasted_content id="5dd8">Fix this</pasted_content> please')])
  expect(out.asks.map(ask => ask.text)).toEqual(['Fix this please'])
  expect(out.dropped).toEqual({ '<create-pr-command>': 1 })
})

test('a message whose turn made no plan follows the ask before it; a new task or a chat\'s first ask starts one', () => {
  const out = digest([
    his(0, 'Build it'),
    his(10, 'Evet, düzelt'),
    his(20, 'Something else'), call(21, 'mcp__ccd_turn__update_plan', plan([['X', 'in_progress']], 'new_task')),
    his(30, 'Merge both'),
  ])
  expect(out.asks.map(ask => ask.follows)).toEqual(['', out.asks[0]?.id, '', out.asks[2]?.id])
})

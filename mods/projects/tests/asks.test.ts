import { expect, test } from 'claude-code/testing'

import { parseRows, readRows } from '../hooks/asks-awk'
import { plainRows } from '../hooks/asks-plain'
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
const usage = (s: number, id: string, model = 'claude-opus-5-5', stop = 'tool_use'): Event =>
  ({ kind: 'usage', at: at(s), id, usage: { model, input: 10, cacheWrite: 100, write1h: 100, cacheRead: 1000, output: 50 }, stop })
// The answer that ends a turn: its stop_reason is end_turn.
const end = (s: number): Event => usage(s, `msg_end_${s}`, 'claude-opus-5-5', 'end_turn')
const rowsOf = (events: Event[], path = '/c/projects/p/chat1.jsonl'): FileRows => ({ path, first: at(0), last: at(9999), events, isWhole: true })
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
    end(182),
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

test('a turn that has not ended is not ticked off by its wrap-up', () => {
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
  expect(top).toMatchObject({ id: 'abc', type: 'Explore', model: 'claude-haiku-4-5', tokens: 160, cacheRead: 1000, tools: 2, notes: ['Look'], ms: 3000 })
  const child = { ...top, id: 'kid', answers: { m2: [40, 0, 1, 0] as [number, number, number, number] }, meta: { ...top.meta, parentAgentId: 'abc', toolUseId: 'toolu_in_helper' } }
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

// Real transcript lines, read by the plain reader (ASKS_AWK's twin: the test runner starts no processes).
const assistantLine = (s: number, id: string, block: Record<string, unknown>): string => JSON.stringify({
  parentUuid: 'p', isSidechain: true, message: { model: 'claude-opus-5-5', id, type: 'message', role: 'assistant', content: [block], usage: { input_tokens: 10, cache_creation_input_tokens: 100, cache_read_input_tokens: 1000, output_tokens: 50, cache_creation: { ephemeral_1h_input_tokens: 100, ephemeral_5m_input_tokens: 0 } } }, type: 'assistant', timestamp: at(s),
})
const helperFile = (path: string, lines: string[]) => parseRows(plainRows(path, lines.join('\n')))[0] as FileRows

test('an answer a helper\'s helper copied from its parent counts once in the chain', () => {
  const shared = [assistantLine(1, 'msg_shared', { type: 'thinking', thinking: '' }), assistantLine(1, 'msg_shared', { type: 'tool_use', id: 't1', name: 'Bash', input: { command: 'ls' } })]
  const parent = digestHelper(helperFile('/c/p/s/subagents/agent-top.jsonl', [...shared, assistantLine(5, 'msg_top', { type: 'text', text: 'ok' })]), metaOf('{"toolUseId":"toolu_a"}'))
  const child = digestHelper(helperFile('/c/p/s/subagents/agent-kid.jsonl', [...shared, assistantLine(9, 'msg_kid', { type: 'tool_use', id: 't2', name: 'Read', input: {} })]), metaOf('{"toolUseId":"t9","parentAgentId":"top"}'))
  expect(parent).toMatchObject({ tokens: 320, tools: 1 })
  expect(child).toMatchObject({ tokens: 320, tools: 2 })
  const folded = foldChildren([parent, { ...child, first: at(2) }])
  expect(folded.map(one => [one.id, one.tokens, one.cacheRead, one.tools])).toEqual([['top', 480, 3000, 2]])
})

test('a call an answer made to an advisor model is a usage of its own: its model, its counts, its answer\'s stop', () => {
  const line = JSON.stringify({
    type: 'assistant', timestamp: at(3), message: {
      model: 'claude-opus-5-5', id: 'msg_adv', type: 'message', role: 'assistant', content: [{ type: 'text', text: 'ok' }], stop_reason: 'end_turn',
      usage: {
        input_tokens: 10, cache_creation_input_tokens: 100, cache_read_input_tokens: 1000, output_tokens: 50, cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: 100 },
        iterations: [
          { input_tokens: 10, output_tokens: 50, cache_read_input_tokens: 1000, cache_creation_input_tokens: 100, cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: 100 }, type: 'message' },
          { input_tokens: 2000, output_tokens: 300, cache_read_input_tokens: 5, cache_creation_input_tokens: 0, cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: 0 }, type: 'advisor_message', model: 'claude-fable-5-2' },
        ],
      },
    },
  })
  const usages = (parseRows(plainRows('/c/p/s.jsonl', line))[0] as FileRows).events.filter(event => event.kind === 'usage')
  expect(usages).toEqual([
    { kind: 'usage', at: at(3), id: 'msg_adv', usage: { model: 'claude-opus-5-5', input: 10, cacheWrite: 100, write1h: 100, cacheRead: 1000, output: 50 }, stop: 'end_turn' },
    { kind: 'usage', at: at(3), id: 'msg_adv#a1', usage: { model: 'claude-fable-5-2', input: 2000, cacheWrite: 0, write1h: 0, cacheRead: 5, output: 300 }, stop: 'end_turn' },
  ])
})

test('the plain reader keeps image data out, skips side lines of a main file and reads a usage with no 1h part', () => {
  const user = JSON.stringify({ type: 'user', uuid: 'u1', timestamp: at(0), origin: { kind: 'human' }, message: { content: [{ type: 'image', source: { type: 'base64', data: 'AAAABBBB' } }, { type: 'text', text: 'look' }] } })
  const side = JSON.stringify({ type: 'user', isSidechain: true, timestamp: at(1), message: { content: 'x' } })
  const old = JSON.stringify({ message: { model: 'claude-opus-4-5', id: 'msg_o', content: [{ type: 'text', text: 'hi' }], usage: { input_tokens: 1, cache_creation_input_tokens: 2, cache_read_input_tokens: 3, output_tokens: 4 } }, type: 'assistant', timestamp: at(2) })
  const rows = parseRows(plainRows('/c/p/chat.jsonl', [user, side, old].join('\n')))[0]
  expect(rows?.isWhole).toBe(true)
  expect(rows?.events.map(event => event.kind)).toEqual(['user', 'usage', 'line'])
  expect(JSON.stringify(rows?.events[0])).not.toContain('AAAABBBB')
  expect(rows?.events[1]).toMatchObject({ usage: { write1h: 0, cacheWrite: 2 } })
})

type Chunk = { stream: string; text: string }
const fakeSpawn = (answer: (paths: string[]) => { out: string; code: number } | null) => (argv: readonly string[]) => {
  const done = answer(argv.slice(2))
  if (done === null) return { result: Promise.resolve({ code: null }), [Symbol.asyncIterator]: async function* (): AsyncGenerator<Chunk> { throw new Error('awk: not found') } }
  return { result: Promise.resolve({ code: done.code }), [Symbol.asyncIterator]: async function* (): AsyncGenerator<Chunk> { yield { stream: 'stdout', text: done.out } } }
}

test('awk cut short hands back no half-read file, and with no awk the files are read here', async () => {
  const line = JSON.stringify({ type: 'user', uuid: 'u1', timestamp: at(0), origin: { kind: 'human' }, message: { content: 'hi' } })
  const read = async (path: string) => (path === '/c/a.jsonl' ? line : Promise.reject(new Error('gone')))
  const cut = { spawn: fakeSpawn(() => ({ out: 'F\t/c/a.jsonl\nU\t{"type":"us', code: 2 })), read }
  expect(await readRows(cut, ['/c/a.jsonl'])).toEqual([])
  const none = { spawn: fakeSpawn(() => null), read }
  const plain = await readRows(none, ['/c/a.jsonl', '/c/gone.jsonl'])
  expect(plain.map(rows => [rows.path, rows.isWhole, rows.events.length])).toEqual([['/c/a.jsonl', true, 1]])
})

test('the turn ends at the answer that says so: a wrap-up then a notice that moves on leaves no list half done', () => {
  const steps = digest([
    his(0, 'Go'),
    call(1, 'mcp__ccd_turn__update_plan', plan([['A', 'in_progress'], ['B', 'pending']])),
    call(2, 'mcp__ccd_turn__wrap_up', {}),
    end(3),
    system(50, '<task-notification> helper done'),
    call(51, 'mcp__ccd_turn__update_plan', { advance: true }),
  ]).asks[0]?.lists[0]?.steps
  expect(steps?.map(step => step.status)).toEqual(['completed', 'completed'])
})

test('a notice written while the turn still runs closes nothing', () => {
  const steps = digest([
    his(0, 'Go'),
    call(1, 'mcp__ccd_turn__update_plan', plan([['A', 'completed'], ['B', 'in_progress']])),
    system(5, '<task-notification> helper done'),
    call(6, 'Read', { file_path: '/x' }),
  ]).asks[0]?.lists[0]?.steps
  expect(steps?.map(step => step.status)).toEqual(['completed', 'in_progress'])
  expect(steps?.[1]?.ms).toBe(5000)
})

test('a step across two turns with three hours between counts only the working time', () => {
  const steps = digest([
    his(0, 'Go'),
    call(1, 'mcp__ccd_turn__update_plan', plan([['A', 'in_progress'], ['B', 'pending']])),
    call(61, 'Read', { file_path: '/x' }),
    end(62),
    his(62 + 3 * 3600, 'go on'),
    call(62 + 3 * 3600 + 30, 'mcp__ccd_turn__update_plan', { advance: true }),
  ]).asks[0]?.lists[0]?.steps
  expect(steps?.map(step => [step.wasSeenUnderWay, step.ms])).toEqual([[true, 61_000 + 30_000], [true, 0]])
})

test('his message while the chat still works costs the running step nothing', () => {
  const steps = digest([
    his(0, 'Go'),
    call(1, 'mcp__ccd_turn__update_plan', plan([['A', 'in_progress'], ['B', 'pending']])),
    call(20, 'Read', { file_path: '/x' }),
    his(25, 'also do y'),
    call(40, 'mcp__ccd_turn__update_plan', { advance: true }),
  ]).asks[0]?.lists[0]?.steps
  expect(steps?.[0]?.ms).toBe(39_000)
})

test('a step ended in a notice turn does not count the idle hours before the notice', () => {
  const steps = digest([
    his(0, 'Go'),
    call(1, 'mcp__ccd_turn__update_plan', plan([['A', 'in_progress'], ['B', 'pending']])),
    call(11, 'Agent', { description: 'bg' }, 'toolu_bg'),
    end(12),
    system(12 + 5 * 3600, '<task-notification> done'),
    call(12 + 5 * 3600 + 8, 'mcp__ccd_turn__update_plan', { advance: true }),
    end(12 + 5 * 3600 + 9),
  ]).asks[0]?.lists[0]?.steps
  expect(steps?.map(step => [step.status, step.ms])).toEqual([['completed', 11_000 + 8_000], ['completed', 1000]])
})

const time = (s: number): Event => ({ kind: 'time', at: at(s) })
const meta = (s: number): Event => ({ kind: 'user', json: JSON.stringify({ type: 'user', uuid: `m${s}`, timestamp: at(s), isMeta: true, message: { content: 'hook output' } }) })

test('lines between a turn end and the next turn (hooks, queue records, meta lines) count for nothing', () => {
  const out = digest([
    his(0, 'Go'),
    call(1, 'mcp__ccd_turn__update_plan', plan([['A', 'in_progress'], ['B', 'pending']])),
    call(11, 'Agent', { description: 'bg' }, 'toolu_bg'),
    end(12),
    time(13), meta(14),
    time(12 + 4 * 3600),
    system(12 + 4 * 3600 + 1, '<task-notification> done'),
    call(12 + 4 * 3600 + 6, 'Read', { file_path: '/x' }),
    end(12 + 4 * 3600 + 7),
  ])
  expect(out.asks[0]?.lists[0]?.steps[0]?.ms).toBe(11_000 + 6_000)
  expect(out.asks[0]?.ms).toBe(12_000 + 6_000)
})

test('an advisor row after the answer that ends a turn does not start the clock again: the wait after it counts for nothing', () => {
  const T = (s: number, id: string, stop: string, model = 'claude-opus-5-5') => `T\t${at(s)}\t${id}\t${model}\t1\t1\t1\t1\t0\t${stop}`
  const lines = (withAdvisor: boolean) => ['F\t/c/p/s/subagents/agent-r.jsonl', `O\t${at(0)}`, T(10, 'm1', 'tool_use'), `K\t${at(10)}`, T(40, 'm2', 'end_turn'),
    ...(withAdvisor ? [T(40, 'm2#a1', 'end_turn', 'claude-fable-5-2')] : []), `O\t${at(100)}`, T(120, 'm3', 'end_turn'), `E\t${at(0)}\t${at(120)}`].join('\n')
  const plain = digestHelper(parseRows(lines(false))[0] as FileRows, metaOf('{}'))
  const advised = digestHelper(parseRows(lines(true))[0] as FileRows, metaOf('{}'))
  expect(plain.ms).toBe(40_000 + 20_000)
  expect(advised.ms).toBe(plain.ms)
  // Its tokens and price are added; nothing else moves.
  expect(advised.tokens).toBe(plain.tokens + 3)
  expect(advised.tools).toBe(plain.tools)
  // The same holds in the chat's own file, where a turn's end ticks the list.
  const turn = (extra: Event[]) => digest([his(0, 'do it'), usage(5, 'msg_1'), end(30), ...extra, his(90, 'and this'), end(100)])
  const own = turn([])
  const withRow = turn([usage(30, 'msg_end_30#a1', 'claude-fable-5-2', 'end_turn')])
  expect(withRow.asks.map(ask => ask.ms)).toEqual(own.asks.map(ask => ask.ms))
  expect((withRow.asks[0]?.usd ?? 0) > (own.asks[0]?.usd ?? 0)).toBe(true)
})

test('a helper resumed after two hours counts only its working spans', () => {
  const rows = parseRows(['F\t/c/p/s/subagents/agent-r.jsonl', `O\t${at(0)}`, `T\t${at(10)}\tm1\tclaude-opus-5-5\t1\t1\t1\t1\t0\ttool_use`, `K\t${at(10)}`,
    `T\t${at(40)}\tm2\tclaude-opus-5-5\t1\t1\t1\t1\t0\tend_turn`, `O\t${at(40 + 7200)}`, `T\t${at(40 + 7200 + 20)}\tm3\tclaude-opus-5-5\t1\t1\t1\t1\t0\tend_turn`, `E\t${at(0)}\t${at(7260)}`].join('\n'))[0] as FileRows
  expect(digestHelper(rows, metaOf('{}')).ms).toBe(40_000 + 20_000)
})

test('a silent gap longer than any call can block (the app asleep) counts for nothing, even inside a turn', () => {
  const steps = digest([
    his(0, 'Go'),
    call(1, 'mcp__ccd_turn__update_plan', plan([['A', 'in_progress'], ['B', 'pending']])),
    call(10, 'Agent', { description: 'bg' }, 'toolu_bg'),
    time(10 + 11 * 3600),
    call(10 + 11 * 3600 + 5, 'Read', { file_path: '/x' }),
  ]).asks[0]?.lists[0]?.steps
  expect(steps?.[0]?.ms).toBe(9000 + 5000)
})

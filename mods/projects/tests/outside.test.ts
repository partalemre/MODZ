import { expect, test } from 'claude-code/testing'

import { parseRows } from '../hooks/asks-awk'
import type { Event, FileRows } from '../hooks/asks-awk'
import { digestHelper, foldChildren, metaOf } from '../hooks/asks-helpers'
import { jobsOfCall } from '../hooks/asks-jobs'
import type { JobCall } from '../hooks/asks-jobs'
import { plainRows } from '../hooks/asks-plain'
import { digestChat } from '../hooks/asks-turns'
import { isInside, jobRun, newMatching, outsideChats } from '../hooks/outside'
import { parseCodexRows } from '../hooks/outside-codex'
import type { CodexRecord } from '../hooks/outside-codex'
import { isoOf, parseNeonRows } from '../hooks/outside-neon'
import type { NeonRow } from '../hooks/outside-neon'
import { homeOf, immutableUri, NO_RECORDS, COLD_FILES, readToolRecords } from '../hooks/outside-read'
import type { OutsideIo } from '../hooks/outside-read'
import type { ToolRecords } from '../hooks/outside-read'

// Sol (Codex) and Neon (Antigravity) jobs: found in a call's command, matched to the record their tool wrote, filed as
// helpers. Fixtures follow the shapes seen in the real stores on 2026-12-13, with made-up paths and words.

const T0 = Date.parse('2026-12-08T10:00:00.000Z')
const at = (seconds: number): string => new Date(T0 + seconds * 1000).toISOString()
const NOW = T0 + 86_400_000
const jobs = (command: string, description = '') => jobsOfCall({ id: 'toolu_1', at: at(0), command, description })

test('a job is a codex or agy program word, never the same words in prose, heredocs, patterns or a status call', () => {
  const none = [
    'pgrep -fl "codex exec" | head -2',
    'pkill -f "codex exec -m gpt-x"; sleep 1',
    'which codex agy',
    'codex exec --help 2>&1 | grep -E "sandbox"',
    'codex --version',
    "cat > /w/bin/agy <<'EOF'\n#!/bin/sh\nexec agentapi new-conversation --title=x \"y\"\ncodex exec -p sol \"z\"\nEOF\nchmod +x /w/bin/agy",
    "python3 - <<'E'\nimport os\nos.system('codex exec hi')\nE",
    'echo "run codex exec later" >> notes.md # codex exec',
    '/w/bin/agy api GetConversation \'{"conversationId":"c1"}\'',
    'rg -n "agy is" docs',
  ]
  for (const command of none) expect(jobs(command)).toEqual([])
})

test('the shapes Sol is really started with: a path, wrappers, cd and -C, a piped or heredoc prompt, `$(cat …)`', () => {
  const [plain] = jobs('mkdir -p /w/k && cd ~/proj && codex exec -p sol -s read-only --skip-git-repo-check -C ~/proj -o /w/k/out.md "Read the rules. Answer in 3 lines." 2>&1 | tail -3', 'Sol checks the rules')
  expect(plain).toMatchObject({ id: 'sol:toolu_1', via: 'codex', description: 'Sol checks the rules', dir: '~/proj', prompt: 'Read the rules. Answer in 3 lines.', model: '' })
  const [wrapped] = jobs('C=/w/case; cd $C && timeout 2400 /Apps/codex-cli/bin/codex exec --skip-git-repo-check -C $C -m gpt-y "Read brief.md" > $C/run.log 2>&1')
  expect(wrapped).toMatchObject({ dir: '/w/case', model: 'gpt-y', prompt: 'Read brief.md', description: 'Read brief.md' })
  const [nohup] = jobs('cd /w/p; pkill -f "brief" ; sleep 2; nohup codex exec -p full -C "$PWD" -o last.txt "Carry out the brief" > /dev/null 2>&1 &')
  expect(nohup).toMatchObject({ dir: '/w/p', prompt: 'Carry out the brief' })
  const [piped] = jobs('cd /w/c && cat BRIEF.md | timeout 900 codex exec -s read-only --skip-git-repo-check -i a.png,b.png - > codex.txt 2>codex.err')
  expect(piped).toMatchObject({ dir: '/w/c', prompt: '', description: '' })
  const [fromFile] = jobs('cd /w/c && codex exec -s read-only "$(cat BRIEF.md)" > out.txt')
  expect(fromFile).toMatchObject({ prompt: '', description: '', hint: '$(cat BRIEF.md)' })
  const [heredoc] = jobs("codex exec -p sol - <<'EOF'\nReview the diff.\nKeep it short.\nEOF")
  expect(heredoc).toMatchObject({ prompt: 'Review the diff.\nKeep it short.', description: 'Review the diff.' })
  const [shell] = jobs("zsh -lc 'cd /w/x && codex exec \"Look at x\"'")
  expect(shell).toMatchObject({ dir: '/w/x', prompt: 'Look at x' })
})

test('Neon by agy is (its title gains the suffix agy adds) or agentapi new-conversation; two jobs in one call', () => {
  const [agy] = jobs('pgrep -fl "Antigravity.app" | head -2; ~/k/bin/agy is "Rules test" "Read AGENTS.md, write 3 lines."')
  expect(agy).toMatchObject({ id: 'neon:toolu_1', via: 'antigravity', title: 'Rules test (Claude verdi)', model: 'gemini-4-neon', description: 'Rules test' })
  const [direct] = jobs('timeout 90 ~/.g/bin/agentapi new-conversation --model=flash --title="Bridge check" "Say ok"', 'Open a Neon chat')
  expect(direct).toMatchObject({ title: 'Bridge check', model: 'flash', prompt: 'Say ok', description: 'Open a Neon chat' })
  const both = jobs('/k/bin/agy is "Audit (Claude verdi)" "Summarise" && cd /k && codex exec "Measure it"')
  expect(both.map(job => [job.id, job.title])).toEqual([['neon:toolu_1', 'Audit (Claude verdi) (Claude verdi)'], ['sol:toolu_1:2', '']])
})

const said = (s: number, text: string): Event => ({ kind: 'user', json: JSON.stringify({ type: 'user', uuid: `u${s}-0000-aaaa`, timestamp: at(s), origin: { kind: 'human' }, message: { role: 'user', content: [{ type: 'text', text }] } }) })
const call = (s: number, id: string, name: string, input: Record<string, unknown>): Event =>
  ({ kind: 'line', json: JSON.stringify({ type: 'assistant', timestamp: at(s), message: { content: [{ type: 'tool_use', id, name, input }] } }) })
const plan = (items: [string, string][]) => ({ items: items.map(([content, status]) => ({ content, status })), scope: 'first_task' })
const chatRows = (events: Event[]): FileRows => ({ path: '/c/projects/p/chat1.jsonl', first: at(0), last: at(999), events, isWhole: true })

test('a chat\'s Bash call that starts Sol is filed like a helper, under the step under way', () => {
  const out = digestChat(chatRows([
    said(0, 'Review it'),
    call(1, 't_plan', 'mcp__ccd_turn__update_plan', plan([['Second opinion', 'in_progress'], ['Fix', 'pending']])),
    call(2, 't_sol', 'Bash', { command: 'codex exec -p sol -C /w/app "Review"', description: 'Sol reviews' }),
    call(3, 't_grep', 'Bash', { command: 'pgrep -fl "codex exec"' }),
  ]), { chat: 'chat1', lang: 'en', isLive: false })
  expect(out.jobs.map(job => [job.id, job.description])).toEqual([['sol:t_sol', 'Sol reviews']])
  expect(out.asks[0]?.lists[0]?.steps[0]?.helpers).toEqual(['sol:t_sol'])
  expect(out.asks[0]?.helperUses).toEqual(['sol:t_sol'])
})

const helperLine = (s: number, block: Record<string, unknown>): string => JSON.stringify({
  isSidechain: true, message: { model: 'claude-haiku-5', id: `msg_${s}`, role: 'assistant', content: [block], usage: { input_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, output_tokens: 1 } }, type: 'assistant', timestamp: at(s),
})

test('a courier helper that ran Sol keeps the job, and a chain keeps each job once', () => {
  const lines = [helperLine(1, { type: 'tool_use', id: 't_run', name: 'Bash', input: { command: 'codex exec -p sol "Review x"', description: 'Run Sol' } }), helperLine(2, { type: 'tool_use', id: 't_ls', name: 'Bash', input: { command: 'ls' } })]
  const rows = parseRows(plainRows('/c/p/s/subagents/agent-top.jsonl', lines.join('\n')))[0] as FileRows
  expect(rows.events.map(event => event.kind)).toEqual(['usage', 'line', 'usage', 'call'])
  const top = digestHelper(rows, metaOf('{"toolUseId":"toolu_courier"}'))
  expect(top.jobs.map(job => job.id)).toEqual(['sol:t_run'])
  expect(top.tools).toBe(2)
  const kid = { ...top, id: 'kid', meta: { ...top.meta, parentAgentId: 'top' } }
  expect(foldChildren([top, kid])[0]?.jobs.map(job => job.id)).toEqual(['sol:t_run'])
})

// Rows as CODEX_AWK prints them for one rollout.
const meta = (id: string, startedAt: string, cwd: string, originator: string, source = 'user', parent = '') => `M\t${id}\t${startedAt}\t${cwd}\t${originator}\t${source}\t${parent}`
const userItem = (text: string) => `U\t${JSON.stringify({ timestamp: at(1), type: 'event_msg', payload: { type: 'item_completed', item: { type: 'UserMessage', content: [{ type: 'text', text }] } } })}`
const userMessage = (text: string) => `P\t${JSON.stringify({ timestamp: at(1), type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text }] } })}`
const usage = (input: number, cached: number, output: number) => `T\t{"total_token_usage":{"input_tokens":${input},"cached_input_tokens":${cached},"cache_write_input_tokens":0,"output_tokens":${output},"reasoning_output_tokens":7,"total_tokens":${input + output}}}`
const complete = (text: string) => `R\t${JSON.stringify({ timestamp: at(9), type: 'event_msg', payload: { type: 'task_complete', last_agent_message: text } })}`

test('a rollout\'s rows: fresh tokens (cached input apart), his words without the app\'s wrapping, imports left out', () => {
  const text = [
    'F\t/h/.codex/sessions/2026/12/08/rollout-a.jsonl', meta('s1', at(2), '/w/app', 'codex_exec'), 'C\tgpt-sol', userMessage('Check the rules'),
    usage(59055, 28800, 156), complete('1) Owner.\n2) prototypes/.'), `E\t${at(2)}\t${at(18)}\t3`,
    'F\t/h/.codex/sessions/2026/12/08/rollout-b.jsonl.zst', meta('s2', at(5), '/w/app', 'Codex Desktop'), 'C\tgpt-terra',
    userMessage('# Context from my IDE setup:\n\n## Active file: a.ts\n\n## My request for Codex:\nmake the test pass'), userItem('# Context from my IDE setup:\n\n## My request for Codex:\nmake the test pass'), `E\t${at(5)}\t${at(50)}\t0`,
    'F\t/h/.codex/sessions/2026/12/08/rollout-c.jsonl', meta('s3', at(6), '/w', 'claude-session-filter'), `E\t${at(6)}\t${at(6)}\t0`,
    'F\t/h/.codex/sessions/2026/12/08/rollout-d.jsonl', meta('s4', at(7), '/w', 'codex_exec'),
  ].join('\n')
  const read = parseCodexRows(text)
  expect(read.get('/h/.codex/sessions/2026/12/08/rollout-a.jsonl')).toMatchObject({ id: 's1', model: 'gpt-sol', tokens: 59055 - 28800 + 156, cacheRead: 28800, tools: 3, isComplete: true, prompt: 'Check the rules', reply: '1) Owner.\n2) prototypes/.' })
  expect(read.get('/h/.codex/sessions/2026/12/08/rollout-b.jsonl.zst')).toMatchObject({ originator: 'Codex Desktop', prompt: 'make the test pass', hasTokens: false, isComplete: false })
  expect(read.get('/h/.codex/sessions/2026/12/08/rollout-c.jsonl')).toBeNull()
  // A file cut short (no E row) is not handed back: it is read again next time.
  expect(read.has('/h/.codex/sessions/2026/12/08/rollout-d.jsonl')).toBe(false)
})

const record = (over: Partial<CodexRecord>): CodexRecord => ({
  id: 'r', originator: 'codex_exec', source: 'exec', parent: '', cwd: '/w/app', startedAt: at(0), first: at(0), last: at(60), model: 'gpt-sol',
  tokens: 1000, cacheRead: 500, hasTokens: true, tools: 2, isComplete: true, prompt: '', reply: 'Done.\nAll **fine**.', ...over,
})
const job = (over: Partial<JobCall>): JobCall => ({ id: 'sol:t1', via: 'codex', at: at(0), description: 'Sol reviews', title: '', prompt: '', model: '', dir: '', hint: '', ...over })
const tools = (codex: CodexRecord[], neon: NeonRow[] = []): ToolRecords => ({ ...NO_RECORDS, home: '/h', codex, neon })

test('a Sol job gets the nearest session after its call, each session once, never one a later call started', () => {
  const records = tools([record({ id: 'late', startedAt: at(30) }), record({ id: 'near', startedAt: at(2), first: at(2), last: at(62) }), record({ id: 'before', startedAt: at(-30) })])
  const first = job({ id: 'sol:a' })
  const second = job({ id: 'sol:b', at: at(1) })
  const matching = newMatching(records, [first, second])
  // The call at 0 made nothing (a failed launch): the session at 2 s follows the call at 1 s, so it is that call's.
  expect(jobRun(first, matching, NOW)).toMatchObject({ id: 'sol:a', tokens: 0, ms: 0, via: 'codex', type: 'sol', usd: null })
  expect(jobRun(second, matching, NOW)).toMatchObject({ id: 'sol:b', model: 'gpt-sol', tokens: 1000, cacheRead: 500, ms: 60_000, tools: 2, isFinished: true, report: 'Done. All fine.', startedAt: at(2) })
  // Asked again (a resumed chat holds the same call), the job keeps its session.
  expect(jobRun(second, matching, NOW).tokens).toBe(1000)
  const lone = job({ id: 'sol:c', at: at(10) })
  expect(jobRun(lone, newMatching(records, [lone]), NOW)).toMatchObject({ tokens: 1000, startedAt: at(30) })
})

test('of two sessions in the window, the one in the folder the call named wins; one past the window is no match', () => {
  const records = tools([record({ id: 'other', startedAt: at(1), cwd: '/w/else' }), record({ id: 'own', startedAt: at(4), cwd: '/h/proj' })])
  const told = job({ dir: '~/proj' })
  expect(jobRun(told, newMatching(records, [told]), NOW).startedAt).toBe(at(4))
  const far = tools([record({ startedAt: at(600) })])
  expect(jobRun(job({}), newMatching(far, [job({})]), NOW)).toMatchObject({ tokens: 0, description: 'Sol reviews' })
  const fresh = job({ at: new Date(NOW - 5000).toISOString(), description: '', hint: '$(cat BRIEF.md)' })
  expect(jobRun(fresh, newMatching(tools([]), [fresh]), NOW)).toMatchObject({ isFinished: false, description: '$(cat BRIEF.md)' })
})

test('a Sol job counts the threads its session spawned, and a thread is never a job\'s own session', () => {
  const records = tools([
    record({ id: 'top', startedAt: at(1), first: at(1), last: at(60), tokens: 1000, cacheRead: 10, tools: 3 }),
    record({ id: 'helper', parent: 'top', startedAt: at(2), first: at(2), last: at(300), tokens: 500, cacheRead: 5, tools: 30 }),
    record({ id: 'guard', parent: 'top', startedAt: at(1.5), tokens: 7, cacheRead: 0, tools: 0 }),
  ])
  const one = job({})
  expect(jobRun(one, newMatching(records, [one]), NOW)).toMatchObject({ startedAt: at(1), tokens: 1507, cacheRead: 15, tools: 33, ms: 299_000 })
  const late = job({ id: 'sol:z', at: at(2.5) })
  expect(jobRun(late, newMatching(records, [late]), NOW).tokens).toBe(0)
})

const neonRow = (over: Partial<NeonRow>): NeonRow => ({ id: 'n1', title: 'Rules test (Claude verdi)', preview: 'Rules test (Claude verdi)', steps: 8, modifiedAt: at(4000), inputAt: at(20), folders: [], isRunning: false, ...over })

test('a Neon job is its conversation by title and nearest prompt time; it has steps but no tokens or time', () => {
  const neon = job({ id: 'neon:t2', via: 'antigravity', title: 'Rules test (Claude verdi)', model: 'gemini-4-neon' })
  const records = tools([], [neonRow({ id: 'old', inputAt: at(-86_400) }), neonRow({}), neonRow({ id: 'x', title: 'Other (Claude verdi)', inputAt: at(1) })])
  expect(jobRun(neon, newMatching(records, [neon]), NOW)).toMatchObject({ type: 'neon', via: 'antigravity', steps: 8, tokens: 0, ms: 0, usd: null, model: 'gemini-4-neon', startedAt: at(0), report: '', isFinished: true })
  expect(jobRun(neon, newMatching(tools([], [neonRow({ isRunning: true, preview: 'Wrote the three lines' })]), [neon]), NOW)).toMatchObject({ isFinished: false, report: 'Wrote the three lines' })
})

test('Antigravity\'s rows: times made ISO, folders from file URIs, a status and no tokens', () => {
  const out = parseNeonRows(JSON.stringify([
    { conversation_id: 'a', title: 'Plan', preview: 'Plan the app', step_count: 4, last_modified_time: '2026-12-12 22:40:11.242504+00:00', workspace_uris: '["file:///w/My%20App"]', status: 'CASCADE_RUN_STATUS_IDLE', last_user_input_time: '2026-12-12 22:40:02.5+00:00' },
    { conversation_id: 'b', title: 'Job (Claude verdi)', step_count: 2, last_modified_time: 'bad', workspace_uris: '', status: 'CASCADE_RUN_STATUS_RUNNING', last_user_input_time: '' },
    { title: 'no id' },
  ]))
  expect(out).toEqual([
    { id: 'a', title: 'Plan', preview: 'Plan the app', steps: 4, modifiedAt: '2026-12-12T22:40:11.242Z', inputAt: '2026-12-12T22:40:02.500Z', folders: ['/w/My App'], isRunning: false },
    { id: 'b', title: 'Job (Claude verdi)', preview: '', steps: 2, modifiedAt: '', inputAt: '', folders: [], isRunning: true },
  ])
  // While its own command runs Antigravity writes "idle" and leaves the mark that it is not fully idle (seen 2026-12-13).
  const busy = (o: object) => parseNeonRows(JSON.stringify([{ conversation_id: 'c', title: 'Job', status: 'CASCADE_RUN_STATUS_IDLE', ...o }]))[0]?.isRunning
  expect([busy({ not_fully_idle: 1 }), busy({ not_fully_idle: 0 }), busy({})]).toEqual([true, false, false])
  // Its first seconds carry year 1 as the time of change: the page must not date it two thousand years back.
  const first = parseNeonRows(JSON.stringify([{ conversation_id: 'c', last_modified_time: '0001-01-01 00:00:00+00:00', last_user_input_time: '2026-12-13 12:38:52.1+00:00' }]))[0]
  expect(first?.modifiedAt).toBe('2026-12-13T12:38:52.100Z')
  // In its very first seconds both times are year 1: the row then has no dates rather than ancient ones.
  const born = parseNeonRows(JSON.stringify([{ conversation_id: 'c', last_modified_time: '0001-01-01 00:00:00+00:00', last_user_input_time: '0001-01-01 00:00:00+00:00' }]))[0]
  expect([born?.modifiedAt, born?.inputAt]).toEqual(['', ''])
  expect(parseNeonRows('Error: unable to open database')).toEqual([])
  expect(isoOf('2026-12-12T22:40:11Z')).toBe('2026-12-12T22:40:11.000Z')
})

test('his own chats in other tools: Codex chats in the project\'s folders with their threads\' spend, Antigravity by workspace', () => {
  const records: ToolRecords = {
    home: '/h',
    codex: [
      record({ id: 'own', originator: 'Codex Desktop', source: 'user', cwd: '/w/app/sub', first: at(0), last: at(100), tokens: 300, tools: 4, prompt: 'Make the export\nthen test', reply: 'Done' }),
      record({ id: 'kid', originator: 'Codex Desktop', source: 'subagent', parent: 'own', cwd: '/w/app', tokens: 50, tools: 1 }),
      record({ id: 'idle', originator: 'Codex Desktop', model: '', cwd: '/w/app' }),
      record({ id: 'sol', originator: 'codex_exec', cwd: '/w/app' }),
      record({ id: 'elsewhere', originator: 'codex_vscode', cwd: '/w/application' }),
    ],
    titles: new Map([['own', 'Export button']]),
    neon: [neonRow({ id: 'mine', title: 'Greeting', preview: 'Greeting', folders: ['/w/copy'], modifiedAt: at(200), inputAt: at(150) }), neonRow({ id: 'job' })],
  }
  const out = outsideChats(records, ['/w/app', '/w/copy/'])
  expect(out).toEqual([
    { id: 'antigravity:mine', via: 'antigravity', title: 'Greeting', first: at(150), last: at(200), model: '', tokens: null, steps: 8, prompt: 'Greeting', reply: '' },
    { id: 'codex:own', via: 'codex', title: 'Export button', first: at(0), last: at(100), model: 'gpt-sol', tokens: 350, steps: 5, prompt: 'Make the export\nthen test', reply: 'Done' },
  ])
  expect(outsideChats(NO_RECORDS, ['/w/app'])).toEqual([])
})

test('the home folder comes from the config folder, else a project folder; paths inside a folder only', () => {
  expect(homeOf('/Users/me/.claude/modz-projects', [])).toBe('/Users/me')
  expect(homeOf('/cfg/modz-projects', ['/home/me/p'])).toBe('/home/me')
  expect(homeOf('C:\\Users\\me\\.claude\\modz-projects', [])).toBe('C:\\Users\\me')
  expect(homeOf('/cfg/modz-projects', ['/w/app'])).toBe('')
  expect(isInside('/w/app/x', '/w/app/')).toBe(true)
  expect(isInside('/w/application', '/w/app')).toBe(false)
  expect(immutableUri('/h/.g/a b#1.db')).toBe('file:/h/.g/a%20b%231.db?immutable=1')
  expect(immutableUri('C:\\Users\\me\\x.db')).toBe('file:/C:/Users/me/x.db?immutable=1')
})

type Listing = Record<string, { name: string; kind: string; size: number; mtimeMs: number }[]>

test('rollouts are read once per stamp, and compressed ones only when a zstd is found', async () => {
  const day = '/h/.codex/sessions/2026/12/08'
  const listing: Listing = {
    '/h/.codex/sessions': [{ name: '2026', kind: 'dir', size: 0, mtimeMs: 0 }],
    '/h/.codex/sessions/2026': [{ name: '12', kind: 'dir', size: 0, mtimeMs: 0 }],
    '/h/.codex/sessions/2026/12': [{ name: '08', kind: 'dir', size: 0, mtimeMs: 0 }],
    [day]: [{ name: 'rollout-a.jsonl', kind: 'file', size: 10, mtimeMs: 1 }, { name: 'rollout-b.jsonl.zst', kind: 'file', size: 5, mtimeMs: 1 }, { name: 'notes.txt', kind: 'file', size: 1, mtimeMs: 1 }],
  }
  const asked: string[][] = []
  const files: Record<string, string> = {}
  const io = {
    list: async (dir: string) => listing[dir] ?? [],
    read: async (path: string) => files[path] ?? '',
    write: async (path: string, text: string) => { files[path] = text },
    exists: async () => false,
    run: async () => ({ exitCode: 1, stdout: '' }),
    spawn: (argv: readonly string[]) => {
      const paths = argv.slice(4)
      asked.push(paths)
      const out = paths.map(path => [`F\t${path}`, meta('s-a', at(0), '/w/app', 'codex_exec'), 'C\tgpt-sol', `E\t${at(0)}\t${at(5)}\t1`].join('\n')).join('\n')

      return Object.assign((async function* () { yield { stream: 'stdout', text: out } })(), { result: Promise.resolve({ code: 0 }) })
    },
  } as unknown as OutsideIo
  const first = await readToolRecords(io, { own: '/own-a', home: '/h', nowMs: NOW })
  expect(asked).toEqual([[`${day}/rollout-a.jsonl`]])
  expect(first.codex.map(one => one.id)).toEqual(['s-a'])
  expect(first.neon).toEqual([])
  expect(Object.keys(JSON.parse(files['/own-a/outside/codex.json'] ?? '{}').files)).toEqual([`${day}/rollout-a.jsonl`])
  const again = await readToolRecords(io, { own: '/own-a', home: '/h', nowMs: NOW + 1 })
  expect(asked.length).toBe(1)
  expect(again.codex.map(one => one.id)).toEqual(['s-a'])
  expect(await readToolRecords(io, { own: '/own-a', home: '', nowMs: NOW })).toBe(NO_RECORDS)
})

test('a first read of many rollouts is one chat\'s work: another chat that finds it under way reads nothing and writes no cache', async () => {
  const day = '/h/.codex/sessions/2026/12/08'
  const names = Array.from({ length: COLD_FILES + 1 }, (_, index) => `rollout-${index}.jsonl`)
  const listing: Listing = {
    '/h/.codex/sessions': [{ name: '2026', kind: 'dir', size: 0, mtimeMs: 0 }],
    '/h/.codex/sessions/2026': [{ name: '12', kind: 'dir', size: 0, mtimeMs: 0 }],
    '/h/.codex/sessions/2026/12': [{ name: '08', kind: 'dir', size: 0, mtimeMs: 0 }],
    [day]: names.map(name => ({ name, kind: 'file', size: 10, mtimeMs: 1 })),
  }
  const files: Record<string, string> = {}
  const world = { isHeld: true, spawned: 0, removed: 0 }
  const io = {
    list: async (dir: string) => listing[dir] ?? [],
    read: async (path: string) => files[path] ?? '',
    write: async (path: string, text: string) => { files[path] = text },
    exists: async () => false,
    run: async (argv: readonly string[]) => {
      // As the system's mkdir: no folder is made inside one that is not there.
      if (argv[0] === 'mkdir') return { exitCode: world.isHeld || String(argv[1]).split('/').slice(0, -1).join('/') !== '/own-cold' ? 1 : 0, stdout: '' }
      if (argv[0] === 'rm') world.removed += 1

      return { exitCode: argv[0] === 'rm' ? 0 : 1, stdout: '' }
    },
    spawn: (argv: readonly string[]) => {
      world.spawned += 1
      const out = argv.slice(4).map((path, index) => [`F\t${path}`, meta(`s-${world.spawned}-${index}`, at(0), '/w/app', 'codex_exec'), 'C\tgpt-sol', `E\t${at(0)}\t${at(5)}\t1`].join('\n')).join('\n')

      return Object.assign((async function* () { yield { stream: 'stdout', text: out } })(), { result: Promise.resolve({ code: 0 }) })
    },
  } as unknown as OutsideIo
  const waiting = await readToolRecords(io, { own: '/own-cold', home: '/h', nowMs: NOW })
  expect(waiting.codex).toEqual([])
  expect(world.spawned).toBe(0)
  expect(files['/own-cold/outside/codex.json']).toBeUndefined()
  world.isHeld = false
  const read = await readToolRecords(io, { own: '/own-cold', home: '/h', nowMs: NOW })
  expect(read.codex).toHaveLength(COLD_FILES + 1)
  expect(world.removed).toBe(1)
  expect(Object.keys(JSON.parse(files['/own-cold/outside/codex.json'] ?? '{}').files)).toHaveLength(COLD_FILES + 1)
})

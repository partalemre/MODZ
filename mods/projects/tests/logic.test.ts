import { expect, test } from 'claude-code/testing'

import { growProjects, isShown, joinCopies, LIVE_MS, spent, withClearNames, withLiveNow } from '../hooks/build'
import { rowWidth } from '../hooks/view'
import { bandPic, headerPic, markPic, planMeterPic, statsPic } from '../hooks/svg-detail'
import { bandOf, dotPic, progressPic } from '../hooks/svg-rows'
import { sans } from '../hooks/kit/svg-core'
import { chatPlanOf, leftOffOf, plainOf } from '../hooks/leftoff'
import { chatTotals, openSteps, readChats } from '../hooks/chats'
import { parseEstimate, percentOf } from '../hooks/percent'
import { parseCeo, parseMarkdown, readPlans } from '../hooks/plans'
import { answerText, restText, spanText, tallyOf } from '../hooks/format'
import { setLang } from '../hooks/kit/lang'
import { trIn, trOf, words } from '../hooks/words'
import { cutWorktree, isMachinery, mergeMoved, resolveRoots } from '../hooks/roots'
import { parseOutput, scanFiles, sessionOf } from '../hooks/scan'
import type { ScanIo } from '../hooks/scan'
import type { Found } from '../hooks/build'
import type { FileSum, PlanRow, Project, Snapshot } from '../types'

const plan = (done: number, total: number): PlanRow => ({ path: 'p.md', mtimeMs: 0, title: 'p', done, total, steps: [] })
const NOW = Date.parse('2026-11-04T12:00:00.000Z')
const sum = (over: Partial<FileSum>): FileSum => ({
  path: '/c/projects/x/s1.jsonl', size: 1, mtimeMs: 0, cwd: '/w/app', title: '', first: '2026-11-04T10:00:00.000Z', last: '2026-11-04T11:00:00.000Z', tools: 0,
  models: { opus: { input: 10, cacheWrite: 20, cacheRead: 1000, output: 30, replies: 1 } }, hours: { '2026-11-04T10': 60 }, ...over,
})

test('a plan nobody ticked gives no number, never 0 %', () => {
  expect(percentOf([plan(0, 37)], undefined, 'h')).toEqual({ kind: 'none', value: null, at: 0, isStale: false, basis: '' })
})

test('ticked plans count only their own steps', () => {
  const percent = percentOf([plan(3, 4), plan(0, 100)], undefined, 'h')
  expect(percent.kind).toBe('ticks')
  expect(percent.value).toBe(75)
  expect(percent.basis).toBe('3/4')
})

test('an estimate wins, and goes stale when the head moved', () => {
  const estimate = { percent: 60, done: 'a', next: 'b', basis: 'c', at: 5, head: 'old' }
  expect(percentOf([plan(4, 4)], estimate, 'old')).toMatchObject({ kind: 'estimate', value: 60, isStale: false })
  expect(percentOf([plan(4, 4)], estimate, 'new').isStale).toBe(true)
})

test('an estimate reply is clamped, and a broken one is refused', () => {
  const stamp = { at: 1, head: 'h' }
  expect(parseEstimate('here: {"percent": 140, "done": "d", "next": "n"}', stamp)?.percent).toBe(100)
  expect(parseEstimate('{"percent": "much", "done": "d", "next": "n"}', stamp)).toBeNull()
  expect(parseEstimate('no json', stamp)).toBeNull()
})

test('markdown plans: boxes win over headings, headings alone are unmarked', () => {
  const boxes = parseMarkdown('# Ship\n## Task 1: x\n- [x] one\n- [ ] two\n', 'f.md')
  expect(boxes).toMatchObject({ title: 'Ship', done: 1, total: 2 })
  const headings = parseMarkdown('## Task 1: first\n### Step 2: second\n', 'f.md')
  expect(headings).toMatchObject({ title: 'f.md', done: 0, total: 2 })
})

test('one plan folder seen under two cases (a Mac disk) counts once', async () => {
  const io = {
    list: async (dir: string) => (/^\/p\/plans$/i.test(dir) ? [{ name: 'a.md', kind: 'file', mtimeMs: 1 }] : []),
    read: async () => '# A\n- [x] one\n- [ ] two',
  }
  const rows = await readPlans('/p', io)

  expect(rows.length).toBe(1)
  expect(rows[0]?.done).toBe(1)
})

test('a helper run\'s length is said in the interface language', () => {
  setLang('tr')
  expect(spanText(90_000)).toBe('2 dk')
  setLang('en')
  expect(spanText(90_000)).toBe('2 min')
})

test('a CEO Mode plan counts tasks by status', () => {
  const text = JSON.stringify({ title: 'T', milestones: [{ tasks: [{ title: 'a', status: 'done' }, { title: 'b', status: 'queued' }] }] })
  expect(parseCeo(text, 'f')).toMatchObject({ title: 'T', done: 1, total: 2 })
  expect(parseCeo('{"version":1}', 'f')).toBeNull()
})

test('the scan output parses, and a cut row is left out', () => {
  const sums = parseOutput('F\t/a/s.jsonl\t/w\tTitle\t2026\t2027\t3\nR\t/a/s.jsonl\tmsg_a\topus\t2026-11-04T10\t1\t2\t3\t4\nF\tcut\n')
  expect([...sums.keys()]).toEqual(['/a/s.jsonl'])
  expect(sums.get('/a/s.jsonl')?.models).toEqual({ opus: { input: 1, cacheWrite: 2, cacheRead: 3, output: 4, replies: 1 } })
  expect(sessionOf('/p/x/abc.jsonl')).toBe('abc')
  expect(sessionOf('/p/x/abc/subagents/agent-1.jsonl')).toBe('abc')
})

test('worktrees and inner folders are one project', async () => {
  const io = {
    exists: async (path: string) => path === '/w/app/.git' || path === '/w/app' || path === '/w/link/.git',
    isDir: async (path: string) => path === '/w/app/.git',
    read: async () => 'gitdir: /w/app/.git/worktrees/link\n',
  }
  const roots = await resolveRoots(['/w/app/.claude/worktrees/a', '/w/app/src', '/w/link'], new Set(), { io, home: '/h' })
  expect(cutWorktree('/w/app/.claude/worktrees/a')).toBe('/w/app')
  expect([...roots.values()].map(info => info.root)).toEqual(['/w/app', '/w/app', '/w/app'])
})

test('a moved folder joins the living project of its name', () => {
  const found = mergeMoved(new Map([
    ['/old/app', { root: '/old/app', isGit: false, isOnDisk: false }],
    ['/new/app', { root: '/new/app', isGit: true, isOnDisk: true }],
  ]))
  expect(found.get('/old/app')).toEqual({ root: '/new/app', isGit: true, isOnDisk: true })
})

test('machinery folders are never projects', () => {
  expect(isMachinery('/h', '/h')).toBe(true)
  expect(isMachinery('/h/Library/Application Support/x', '/h')).toBe(true)
  expect(isMachinery('/private/tmp/x', '/h')).toBe(true)
  expect(isMachinery('/h/Projects/x', '/h')).toBe(false)
})

test('subagents count for the project their session started in', () => {
  const roots = new Map([['/w/app', { root: '/w/app', isGit: true, isOnDisk: true }], ['/w/app/.claude/worktrees/a', { root: '/w/app', isGit: true, isOnDisk: true }]])
  const files = [
    sum({}),
    sum({ path: '/c/projects/x/s1/subagents/agent-1.jsonl', cwd: '/w/app/.claude/worktrees/a', tools: 7, agent: { type: 'Explore', description: 'look' } }),
  ]
  const project = growProjects(files, { roots, nowMs: NOW }).get('/w/app')
  expect(project?.sessions).toBe(1)
  expect(spent(project?.tokens ?? { input: 0, cacheWrite: 0, cacheRead: 0, output: 0 })).toBe(120)
  expect(project?.tokens.cacheRead).toBe(2000)
  expect(project?.kinds).toEqual([{ type: 'Explore', runs: 1, tokens: 60, tools: 7, ms: 3_600_000 }])
  expect(project?.week).toBe(120)
})

test('a folder without a repo or a plan gets no row', () => {
  const roots = new Map([['/h/notes', { root: '/h/notes', isGit: false, isOnDisk: true }]])
  const big = sum({ cwd: '/h/notes', models: { opus: { input: 900_000, cacheWrite: 0, cacheRead: 0, output: 0, replies: 1 } } })
  const project = growProjects([big], { roots, nowMs: NOW }).get('/h/notes')
  if (project === undefined) throw new Error('no project')
  expect(isShown(project, { home: '/h', hidden: new Set(), hasPlans: false })).toBe(false)
  expect(isShown(project, { home: '/h', hidden: new Set(), hasPlans: true })).toBe(true)
  expect(isShown(project, { home: '/h', hidden: new Set(['/h/notes']), hasPlans: true })).toBe(false)
})

test('left off: last words, closing recap and the task list as its calls left it, the wrap-up ticking it off', () => {
  const line = (row: unknown) => JSON.stringify(row)
  const tool = (name: string, input: unknown) => line({ type: 'assistant', timestamp: 't2', message: { content: [{ type: 'tool_use', name, input }] } })
  const text = [
    '{"cut line',
    line({ type: 'user', timestamp: 't1', message: { content: 'ship it' } }),
    line({ type: 'user', timestamp: 't1', message: { content: '<system-reminder>no</system-reminder>' } }),
    line({ type: 'user', isSidechain: true, message: { content: 'an agent prompt' } }),
    tool('mcp__ccd_turn__update_plan', { items: [{ content: 'a', status: 'in_progress' }, { content: 'b', status: 'pending' }] }),
    tool('mcp__ccd_turn__update_plan', { advance: true }),
    tool('mcp__ccd_turn__wrap_up', { recap: 'Shipped a.' }),
    line({ type: 'assistant', timestamp: 't3', message: { content: [{ type: 'text', text: 'all done' }] } }),
  ].join('\n')
  expect(leftOffOf(text, 'T')).toEqual({
    title: 'T', prompt: 'ship it', reply: 'all done', recap: 'Shipped a.', at: 't3',
    tasks: [{ subject: 'a', status: 'completed' }, { subject: 'b', status: 'completed' }],
  })
})

test('a reply loses its markdown marks but not its words', () => {
  expect(plainOf('## Ne oldu\n**Kök** `kod`: [#79](https://x.y/79)\n- bir madde')).toBe('Ne oldu\nKök kod: #79\nbir madde')
})

test('where a project stopped skips sessions that did no work', () => {
  const roots = new Map([['/w/app', { root: '/w/app', isGit: true, isOnDisk: true }]])
  const work = sum({ path: '/c/projects/x/work.jsonl', tools: 5, last: '2026-11-01T10:00:00.000Z' })
  const ping = sum({ path: '/c/projects/x/ping.jsonl', tools: 0, last: '2026-11-04T10:00:00.000Z' })
  expect(growProjects([work, ping], { roots, nowMs: NOW }).get('/w/app')?.newest?.path).toBe(work.path)
  expect(growProjects([ping], { roots, nowMs: NOW }).get('/w/app')?.newest).toBeNull()
})

test('two folders of one name say which is which', () => {
  const names = withClearNames([{ root: '/p/Subz', name: 'Subz' }, { root: '/p/_trial/Subz', name: 'Subz' }, { root: '/p/app', name: 'app' }]).map(one => one.name)
  expect(names).toEqual(['p/Subz', '_trial/Subz', 'app'])
})

test('a transcript gone between listing and reading costs only that file', async () => {
  const stream = (text: string, code: number) => Object.assign((async function* () { yield { stream: 'stdout', text } })(), { result: Promise.resolve({ code }) })
  const entry = (name: string) => ({ name, kind: 'file', size: 1, mtimeMs: 1 })
  const io: ScanIo = {
    list: async dir => (dir === '/r' ? [{ name: 'p', kind: 'dir', size: 0, mtimeMs: 0 }] : dir === '/r/p' ? [entry('a.jsonl'), entry('gone.jsonl')] : []),
    read: async () => '{}',
    spawn: argv => {
      const paths = argv.slice(2)
      if (paths.includes('/r/p/gone.jsonl')) return stream('', 2)

      return stream('F\t/r/p/a.jsonl\t/w\t\t2026\t2026\t0\n', 0)
    },
  }
  expect(Object.keys(await scanFiles(io, '/r', {}))).toEqual(['/r/p/a.jsonl'])
})

const rowProject = (over: Partial<Project>): Project => ({
  root: '/w/app', name: 'app', isGit: true, isLive: false, lastAt: new Date(NOW - 30 * 86_400_000).toISOString(), sessions: 1, chats: [],
  tokens: { input: 0, cacheWrite: 26_900_000, cacheRead: 0, output: 0 }, byModel: {}, week: 0, git: null, plans: [],
  percent: { kind: 'estimate', value: 62, at: 0, isStale: false, basis: '' }, estimate: null,
  leftOff: { title: '', prompt: '', reply: '', recap: 'Birleşik maini simülatörde uçtan uca QA etmek için cihazı hazırla ve akışları tek tek dene', tasks: [], at: '' },
  kinds: [], runs: [], ...over,
})

const textsOf = (source: string): { x: number; anchor: string; size: number; text: string }[] => [...source.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)].map(found => ({
  x: Number(/\bx="([\d.]+)"/.exec(found[1] ?? '')?.[1] ?? 0),
  anchor: /text-anchor="(\w+)"/.exec(found[1] ?? '')?.[1] ?? 'start',
  size: Number(/font-size="([\d.]+)"/.exec(found[1] ?? '')?.[1] ?? 0),
  text: found[2] ?? '',
}))

const COUNTS = { open: 14, doing: 4, written: 4, live: 150, seen: 47, dropped: 3, next: [{ id: 'R9', text: 'Export button', state: 'doing' as const }], done: [], changedAt: '' }

test("a row with a request list draws its count and the four-part band; one without draws when it was worked on", () => {
  const listed = progressPic(rowProject({ requests: COUNTS }), NOW).source
  expect(listed).toContain('>197/219<')
  for (const paint of ['f-ok', 'f-edit', 'f-run', 'f-warn-tint', 's-warn']) expect(listed).toContain(paint)
  expect(listed).not.toContain('62%')
  const bare = progressPic(rowProject({}), NOW)
  expect(bare.source).toContain('>30 d<')
  expect(bare.source).not.toContain('62')
  expect(bare.width).toBe(progressPic(rowProject({ requests: COUNTS }), NOW).width)
})

test("every row's count ends on the same line, whatever its length", () => {
  const ends = [COUNTS, { ...COUNTS, live: 1, seen: 0, open: 1, doing: 0, written: 0 }].map(requests => textsOf(progressPic(rowProject({ requests }), NOW).source)[0])
  expect(ends.map(end => end?.anchor)).toEqual(['end', 'end'])
  expect(ends[0]?.x).toBe(ends[1]?.x)
})

test("a row's drawings are one control tall, level with its button, and never draw the name the button says", () => {
  const project = rowProject({ name: 'a-very-long-project-folder-name', requests: COUNTS })
  expect(progressPic(project, NOW).height).toBe(28)
  expect(dotPic(project).height).toBe(28)
  expect(progressPic(project, NOW).source).not.toContain(project.name)
})

test('the band gives each state its share and never spills past its width', () => {
  const tally = tallyOf(COUNTS)!
  const widths = [...bandOf(tally, { x: 0, y: 0, width: 100, height: 4 }).matchAll(/<rect[^>]*width="([\d.]+)"[^>]*class="f-/g)].map(found => Number(found[1]))
  expect(widths.reduce((sum, width) => sum + width, 0)).toBeLessThanOrEqual(100)
  expect(widths[0]).toBeGreaterThan(80)
  const tiny = [...bandOf({ ...tally, done: 500 }, { x: 0, y: 0, width: 60, height: 4 }).matchAll(/<rect[^>]*width="([\d.]+)"[^>]*class="f-/g)].map(found => Number(found[1]))
  expect(Math.min(...tiny)).toBeGreaterThanOrEqual(2)
})

test('a row spans the pane: 47 columns is the 424 px body less its slack', () => {
  expect(rowWidth(47)).toBe(414)
  expect(rowWidth(10)).toBe(240)
  expect(rowWidth(200)).toBe(640)
})

test('a snapshot older than the live window marks nobody live', () => {
  const snapshot: Snapshot = { at: NOW, projects: [rowProject({ isLive: true })], other: { folders: 0, tokens: 0 }, hidden: 0 }
  expect(withLiveNow(snapshot, NOW + LIVE_MS - 1).projects[0]?.isLive).toBe(true)
  expect(withLiveNow(snapshot, NOW + LIVE_MS).projects[0]?.isLive).toBe(false)
})

const NO_NUMBER = { kind: 'none', value: null, at: 0, isStale: false, basis: '' } as const

test('every colour a drawing names is one it declares, so nothing paints as nothing', () => {
  const live = rowProject({ isLive: true, percent: NO_NUMBER })
  const listed = rowProject({ requests: COUNTS })
  const marks = (['open', 'doing', 'written', 'live', 'seen', 'dropped'] as const).map(markPic)
  const sources = [progressPic(live, NOW), progressPic(listed, NOW), progressPic(rowProject({ requests: { ...COUNTS, open: 0, doing: 0, written: 0 } }), NOW), dotPic(live), dotPic(rowProject({})), dotPic(listed), headerPic(live, { width: 414, path: '~/w' }), headerPic(rowProject({}), { width: 414, path: '~/w' }), bandPic(tallyOf(COUNTS)!, 414), ...marks, planMeterPic(plan(1, 2)), planMeterPic(plan(2, 2)), statsPic([{ label: 'Spent', value: '1M' }], 414)].map(pic => pic.source)
  for (const source of sources) {
    for (const [, name] of source.matchAll(/var\(--([\w-]+)\)/g)) expect(source).toContain(`--${name}:`)
    for (const [, paint] of source.matchAll(/class="[^"]*\b[fs]-(\w+)/g)) expect(source).toContain(`--${paint}:`)
  }
})

const foundOf = (root: string, over: { isGit?: boolean; lastAt?: string; firstCommit?: string; plans?: PlanRow[]; sessions?: number } = {}): Found => ({
  grown: { root, name: root.split('/').at(-1) ?? '', isGit: over.isGit ?? true, isLive: false, lastAt: over.lastAt ?? '2026-11-01T00:00:00.000Z', sessions: over.sessions ?? 1, tokens: { input: 1, cacheWrite: 2, cacheRead: 3, output: 4 }, byModel: {}, week: 5, kinds: [], runs: [], newest: null, chatFiles: [] },
  plans: over.plans ?? [],
  firstCommit: over.firstCommit ?? '',
})

test('two clones of one repository are one project, led by the one worked in last', () => {
  const joined = joinCopies([foundOf('/a/Satranc2', { firstCommit: 'abc' }), foundOf('/b/Satranç 2', { firstCommit: 'abc', lastAt: '2026-11-05T00:00:00.000Z', sessions: 2 })])
  expect(joined.length).toBe(1)
  const { grown } = joined[0] as Found
  expect(grown.root).toBe('/b/Satranç 2')
  expect(grown.also).toEqual(['/a/Satranc2'])
  expect(grown.sessions).toBe(3)
  expect(grown.tokens.output).toBe(8)
  expect(grown.week).toBe(10)
})

test('repositories that began apart stay apart, whatever their names', () => {
  expect(joinCopies([foundOf('/a/app', { firstCommit: 'one' }), foundOf('/b/app', { firstCommit: 'two' })]).length).toBe(2)
})

test('a plain copy joins the one repo of its name when they share a plan', () => {
  const shared: PlanRow = { path: 'docs/p.md', mtimeMs: 0, title: 'Switch', done: 0, total: 3, steps: [] }
  const repo = foundOf('/p/Subz', { firstCommit: 'abc', plans: [shared] })
  const copy = foundOf('/p/_trial/Subz', { isGit: false, plans: [{ ...shared, mtimeMs: 9 }], lastAt: '2026-11-05T00:00:00.000Z' })
  const joined = joinCopies([copy, repo])
  expect(joined.map(one => one.grown.root)).toEqual(['/p/Subz'])
  expect(joined[0]?.grown.also).toEqual(['/p/_trial/Subz'])
})

test('a same-named folder with no shared plan is a project of its own', () => {
  const repo = foundOf('/p/Subz', { firstCommit: 'abc', plans: [{ path: 'a.md', mtimeMs: 0, title: 'A', done: 0, total: 1, steps: [] }] })
  const other = foundOf('/x/Subz', { isGit: false, plans: [{ path: 'b.md', mtimeMs: 0, title: 'B', done: 0, total: 1, steps: [] }] })
  expect(joinCopies([repo, other]).length).toBe(2)
})

test('folders with no repo and no copy keep their own rows', () => {
  expect(joinCopies([foundOf('/a/one', { isGit: false }), foundOf('/a/two', { isGit: false })]).length).toBe(2)
})

test('a chat keeps every list it built: a new task or a finished list moves aside, a refined one is replaced', () => {
  const tool = (name: string, input: unknown) => JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name, input }] } })
  const plan = (items: string[], scope?: string) => tool('mcp__ccd_turn__update_plan', { items: items.map(content => ({ content, status: 'pending' })), scope })
  const text = [
    plan(['a']), plan(['a', 'b']), tool('mcp__ccd_turn__wrap_up', { recap: 'one' }),
    plan(['c']), plan(['d'], 'new_task'), tool('mcp__ccd_turn__update_plan', { start: 1 }),
  ].join('\n')
  const got = chatPlanOf(text)
  expect(got.earlier).toEqual([[{ subject: 'a', status: 'completed' }, { subject: 'b', status: 'completed' }], [{ subject: 'c', status: 'pending' }]])
  expect(got.tasks).toEqual([{ subject: 'd', status: 'in_progress' }])
  expect(got.recap).toBe('one')
})

test('chats: only moved files are read, by grep; totals and open steps count every list', async () => {
  const file = sum({ path: '/c/projects/x/s9.jsonl', title: 'Ship', mtimeMs: 5 })
  const line = JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'mcp__ccd_turn__update_plan', input: { items: [{ content: 'a', status: 'completed' }, { content: 'b', status: 'in_progress' }] } }] } })
  const listing = JSON.stringify({ attachment: { tools: [{ name: 'mcp__ccd_turn__update_plan', description: 'x' }] } })
  expect(chatPlanOf(listing).tasks).toEqual([])
  let runs = 0
  const io = { run: async () => { runs += 1; return { exitCode: 0, stdout: `${file.path}:${line}\n` } }, read: async () => '' }
  const kept = {}
  const chats = await readChats(io, [file], { kept, next: {}, nowMs: NOW })
  expect(chats[0]).toMatchObject({ id: 's9', title: 'Ship', isLive: false })
  expect(chatTotals(chats)).toEqual({ chats: 1, withSteps: 1, steps: 2, done: 1, open: 1 })
  expect(openSteps(chats).map(step => [step.subject, step.isUnderWay])).toEqual([['b', false]])
  await readChats(io, [file], { kept, next: {}, nowMs: NOW })
  expect(runs).toBe(1)
})

test('working chats join their project, and copies bring theirs', () => {
  const roots = new Map([['/w/app', { root: '/w/app', isGit: true, isOnDisk: true }]])
  const work = sum({ path: '/c/projects/x/work.jsonl', tools: 5 })
  const ping = sum({ path: '/c/projects/x/ping.jsonl', tools: 0 })
  expect(growProjects([work, ping], { roots, nowMs: NOW }).get('/w/app')?.chatFiles.map(f => f.path)).toEqual([work.path])
})

test('Turkish numbers take the suffix of their last spoken word', () => {
  expect([1, 2, 3, 6, 9, 10, 40, 86, 100, 197, 1000].map(trOf)).toEqual(["1'i", "2'si", "3'ü", "6'sı", "9'u", "10'u", "40'ı", "86'sı", "100'ü", "197'si", "1000'i"])
  expect([2, 3, 6, 9, 10, 20].map(trIn)).toEqual(["2'sinde", "3'ünde", "6'sında", "9'unda", "10'unda", "20'sinde"])
})

test('the answer says how much of what was asked is done, in one sentence, and the rest quietly', () => {
  const tally = tallyOf(COUNTS)!
  expect(answerText(tally)).toBe('197 of 219 requests are done.')
  expect(restText(tally)).toBe('4 under way · 4 built, not released · 14 missing · 3 dropped')
  setLang('tr')
  try {
    expect(answerText(tally)).toBe("219 isteğin 197'si yapıldı.")
    expect(restText(tally)).toBe('4 sürüyor · 4 yazıldı, yayında değil · 14 eksik · 3 vazgeçildi')
    expect(answerText({ ...tally, done: 219 })).toBe('219 isteğin hepsi yapıldı.')
    expect(words().listHead(12, 2)).toBe("12 proje, 2'sinde şu an çalışılıyor")
    expect(words().listHead(12, 1)).toBe('12 proje, birinde şu an çalışılıyor')
  } finally {
    setLang('en')
  }
  expect(answerText({ done: 0, doing: 0, written: 0, open: 0, dropped: 2, counted: 0 })).toBe('All 2 requests were dropped.')
  expect(answerText({ done: 1, doing: 0, written: 0, open: 0, dropped: 0, counted: 1 })).toBe('One request, and it is done.')
  expect(tallyOf({ ...COUNTS, open: 0, doing: 0, written: 0, live: 0, seen: 0, dropped: 0 })).toBeNull()
  expect(tallyOf(undefined)).toBeNull()
})

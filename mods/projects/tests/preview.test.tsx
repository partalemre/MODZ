import { mock, test } from 'claude-code/testing'

import type { Project, Snapshot } from '../types'

// bin/preview draws what this prints; it checks nothing. The two widths are a desktop pane's two ends.

declare const console: { log: (text: string) => void }

const NOW = 1_762_000_000_000
const HOUR = 3_600_000
const ago = (hours: number) => new Date(NOW - hours * HOUR).toISOString()
const NO_NUMBER = { kind: 'none', value: null, at: 0, isStale: false, basis: '' } as const

const steps = [{ title: 'Read the old screens', isDone: true }, { title: 'Draw the new profile', isDone: true }, { title: 'Move the settings across', isDone: false }]
const plans = [
  { path: 'a.md', mtimeMs: 0, title: 'Redesign phase 6: profile and everything left over (#1025)', done: 2, total: 3, steps },
  { path: 'b.md', mtimeMs: 0, title: 'Redesign phase 5: connections and chat', done: 2, total: 2, steps: [] },
  { path: 'c.md', mtimeMs: 0, title: 'Offline first sync', done: 0, total: 37, steps: [] },
  { path: 'd.md', mtimeMs: 0, title: 'Store listing', done: 1, total: 8, steps: [] },
  { path: 'e.md', mtimeMs: 0, title: 'Push notifications', done: 0, total: 6, steps: [] },
  { path: 'f.md', mtimeMs: 0, title: 'Accessibility pass', done: 4, total: 9, steps: [] },
]
const RECAP = 'All seven pull requests were squash-merged into main in order and none is left open. The chained branches had been opened on top of each other, so each was brought up to date with an ordinary merge, without any force-push. Before every merge the analyzer came back clean and the whole test suite passed, 1127 tests at the last step. The one conflict came from a file both branches had added; the two sides were combined and the default hint colour was chosen to clear the contrast threshold on a black ground. What remains is to run the merged main end to end on the simulator and then finish the TestFlight steps.'

// A request list as a real project has it: most done, some waiting for his look, some under way, built or missing.
const REQUEST_TEXTS = [
  'Move the profile screen to the new design', 'Keep the old settings working while they move', 'Make the chat list load offline',
  'Show who is typing in a group chat', 'Add a dark look that follows the phone', 'Let a student hide their year of study',
  'Send a reminder the night before an event', 'Put the store listing text in Turkish too', 'Fix the crash when a photo is too large',
  'Make the sign-in button readable on a black ground',
]
const STATES = [...Array(184).fill('seen'), ...Array(13).fill('live'), ...Array(4).fill('doing'), ...Array(4).fill('written'), ...Array(14).fill('open'), ...Array(3).fill('dropped')]
const LEDGER = {
  version: 1, project: 'campus', nextId: STATES.length + 1,
  requests: STATES.map((state, index) => ({
    id: `R${index + 1}`, text: REQUEST_TEXTS[index % REQUEST_TEXTS.length] ?? '', state, note: '', asks: [], steps: [], by: 'chat',
    at: ago(900 - index), changedAt: ago(900 - index), chat: 'c', history: [],
  })),
}
const counted = (state: string) => STATES.filter(one => one === state).length
const COUNTS = {
  open: counted('open'), doing: counted('doing'), written: counted('written'), live: counted('live'), seen: counted('seen'), dropped: counted('dropped'),
  next: LEDGER.requests.filter(row => row.state === 'doing').slice(0, 5).map(({ id, text, state }) => ({ id, text, state: state as 'doing' })), done: [], changedAt: '',
}
const LOG = [
  { at: NOW - 3 * HOUR, subject: 'Profile screen in the new design (#1025)', pr: 1025 },
  { at: NOW - 26 * HOUR, subject: 'Chat list loads offline', pr: 1019 },
  { at: NOW - 50 * HOUR, subject: 'Readable sign-in button on a black ground', pr: null },
  { at: NOW - 120 * HOUR, subject: 'Store listing text in Turkish', pr: 1002 },
  { at: NOW - 200 * HOUR, subject: 'Dark look follows the phone', pr: 998 },
  { at: NOW - 260 * HOUR, subject: 'Older change that stays off the pane', pr: 990 },
]
const CHATS = [
  { id: '0b8e13f9-283a-45cc-bd75-c920612e4ed8', title: 'Close the open pull requests', first: '', last: ago(3), isLive: false, tokens: 9, recap: '', earlier: [], tasks: [] },
  { id: '1b8e13f9-283a-45cc-bd75-c920612e4ed8', title: 'Profile screen redesign', first: '', last: ago(30), isLive: false, tokens: 9, recap: '', earlier: [], tasks: [] },
]

const project = (over: Partial<Project>): Project => ({
  root: '/home/me/Work/client-projects/ideas/campus-hub-app', name: 'campus-hub-app', isGit: true, isLive: false, lastAt: ago(744), sessions: 41, chats: [],
  tokens: { input: 900, cacheWrite: 26_000_000, cacheRead: 410_000_000, output: 1_100_000 },
  byModel: { 'claude-opus': { input: 800, cacheWrite: 24_000_000, cacheRead: 400_000_000, output: 1_000_000 }, 'claude-haiku': { input: 100, cacheWrite: 2_000_000, cacheRead: 10_000_000, output: 100_000 } },
  week: 0,
  git: { branch: 'main', head: 'abc', subject: 'docs(plans): tick the finished tasks of phases 1 to 5 (#88)', commitAt: 0, dirty: 0, commits: 412 },
  plans,
  percent: { kind: 'estimate', value: 62, at: NOW - 24 * HOUR, isStale: false, basis: 'Progress notes, phase plans and commit history; the roadmap has open work.' },
  estimate: { percent: 62, done: 'Core flows work', next: 'Run the merged main through QA on the simulator, then finish the TestFlight steps.', basis: '', at: NOW - 24 * HOUR, head: 'abc' },
  leftOff: { title: '', prompt: 'close the open pull requests', reply: '', recap: RECAP, tasks: [{ subject: 'Merge the chain', status: 'completed' }, { subject: 'Run the tests', status: 'completed' }, { subject: 'Write the release notes', status: 'in_progress' }, { subject: 'Submit to TestFlight', status: 'pending' }], at: '' },
  kinds: [{ type: 'Explore', runs: 12, tokens: 3_400_000, tools: 90, ms: 5_400_000 }, { type: 'general-purpose', runs: 4, tokens: 900_000, tools: 30, ms: 1_200_000 }],
  runs: [{ type: 'Explore', description: 'Map the old screens', tokens: 410_000, tools: 12, first: ago(800), last: ago(799), isLive: false }],
  ...over,
})

const SNAPSHOT: Snapshot = {
  at: NOW,
  projects: [
    project({ root: '/home/me/Work/console', name: 'console', isLive: true, lastAt: ago(0), percent: { kind: 'estimate', value: 88, at: NOW, isStale: false, basis: 'Commits and notes' }, week: 3_100_000, requests: { ...COUNTS, seen: 40, live: 2, open: 3, doing: 1, written: 0, dropped: 0, next: [{ id: 'R1', text: 'Show each request as a square on the map', state: 'doing' }] } }),
    project({ root: '/home/me/Work/mobile-app', name: 'mobile-app', lastAt: ago(3), percent: { kind: 'estimate', value: 95, at: NOW - 48 * HOUR, isStale: true, basis: 'Commits and notes' } }),
    project({ root: '/home/me/Work/shipped-tool', name: 'shipped-tool', lastAt: ago(30), percent: { kind: 'ticks', value: 100, at: 0, isStale: false, basis: '12/12' }, requests: { ...COUNTS, seen: 12, live: 0, open: 0, doing: 0, written: 0, dropped: 1, next: [] } }),
    project({ root: '/home/me/Study/thesis', name: 'thesis', lastAt: ago(100), percent: { kind: 'ticks', value: 24, at: 0, isStale: false, basis: '6/25' } }),
    project({ requests: COUNTS, log: LOG, chats: CHATS }),
    project({ root: '/home/me/Work/a-rather-long-folder-name-for-a-small-experiment', name: 'a-rather-long-folder-name-for-a-small-experiment', lastAt: ago(900), percent: NO_NUMBER, estimate: null, plans: [], kinds: [], runs: [], leftOff: null, git: null }),
  ],
  other: { folders: 4, tokens: 2_000_000 },
  hidden: 2,
}

const paneOf = (columns: number) => ({
  plugin: 'projects', component: 'Pane', requestId: 'projects', surface: 'desktop', viewport: { columns: 160, rows: 40 },
  props: { title: 'Projects', isFocused: false, bodyColumns: columns, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
}) as const

// Stands for the MODZ hub, so the head line shows its way back.
const hub = {
  name: 'modz',
  register(on: any) {
    on('command.run', { command: 'hub-on' }, async ($: any) => {
      await $.state.set({ plugin: 'modz', key: 'isOn' }, true)

      return {}
    })
  },
}

async function setup($: any, on: any, env: Record<string, string>) {
  mock.clock(on, { now: NOW })
  mock.env(on, { HOME: '/home/me', ...env })
  for (const name of ['command.register', 'ui.log', 'ui.status', 'tool.register']) on(name, () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/w' }))
  on('ui.render', () => ({ type: 'engine', ref: 1 }))
  on('classic.SessionStart', () => ({}))
  on('process.run', () => ({ value: { exitCode: 0, stdout: 'Darwin', stderr: '' } }))
  on('fs.exists', (_: any, e: any) => ({ value: String(e.path).includes('/ledger/campus') }))
  on('session.id', () => ({ value: 'preview' }))
  on('fs.read', (_: any, e: any) => {
    const path = String(e.path)

    return { value: path.endsWith('snapshot.json') ? JSON.stringify(SNAPSHOT) : path.includes('/ledger/campus') ? JSON.stringify(LEDGER) : '' }
  })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/w' })
  await $.classic.SessionStart({ transcript_path: '/home/me/.claude/projects/x/s.jsonl' })
  await $.command.run({ command: 'hub-on', args: '' })
}

const CAMPUS = 'row:/home/me/Work/client-projects/ideas/campus-hub-app:b'
const BARE = 'row:/home/me/Work/a-rather-long-folder-name-for-a-small-experiment:b'

for (const [width, columns] of [['narrow', 40], ['wide', 62]] as const) {
  for (const [language, env] of [['en', {}], ['tr', { MODZ_LANG: 'tr' }]] as const) {
    test(`preview: ${width} ${language}`, { plugins: [hub] }, async ($: any, on: any) => {
      await setup($, on, env)
      const pane = await $.ui.mount(paneOf(columns))
      const log = async (label: string) => console.log(`@@TREE@@${label}-${width}-${language}@@${JSON.stringify(await pane.drawn())}`)
      await log('list')
      await pane.press({ key: CAMPUS })
      await log('detail')
      await pane.press({ key: 'fold:details' })
      await pane.press({ key: 'a.md:b' })
      await log('open')
      await pane.press({ key: 'back' })
      await pane.press({ key: BARE })
      await log('nolist')
    })
  }
}

// Rule A, C and E on the projects pane; the fixture is pane.test.tsx's, cut down.
import { expect, mock, test } from 'claude-code/testing'

import type { Project, Snapshot } from '../types'

const project = (over: Partial<Project>): Project => ({
  root: '/w/app', name: 'app', isGit: true, isLive: false, lastAt: '2026-11-04T10:00:00.000Z', sessions: 3,
  chats: [{ id: '0b8e13f9-283a-45cc-bd75-c920612e4ed8', title: 'Docs chat', first: '', last: '2026-11-04T10:00:00.000Z', isLive: false, tokens: 9, recap: 'Half the docs.', earlier: [[{ subject: 'Old step', status: 'completed' }]], tasks: [{ subject: 'Draft docs', status: 'completed' }, { subject: 'Proofread docs', status: 'in_progress' }] }],
  tokens: { input: 10, cacheWrite: 1_200_000, cacheRead: 9_000_000, output: 40_000 },
  byModel: { opus: { input: 10, cacheWrite: 1_200_000, cacheRead: 9_000_000, output: 40_000 } },
  week: 500_000,
  git: { branch: 'main', head: 'abc', subject: 'feat: ship it', commitAt: 0, dirty: 2, commits: 9 },
  plans: [{ path: 'docs/plans/a.md', mtimeMs: 0, title: 'Ship plan', done: 1, total: 2, steps: [{ title: 'First step', isDone: true }, { title: 'Second step', isDone: false }] }],
  percent: { kind: 'estimate', value: 72, at: 0, isStale: true, basis: 'commits and notes' },
  estimate: { percent: 72, done: 'Core done', next: 'Write the docs', basis: 'commits and notes', at: 0, head: 'old' },
  leftOff: { title: 'Ship', prompt: 'finish the docs', reply: 'working on it', recap: 'Docs are half done.', tasks: [{ subject: 'Write docs', status: 'in_progress' }], at: '' },
  kinds: [{ type: 'Explore', runs: 2, tokens: 3000, tools: 5, ms: 90_000 }],
  runs: [{ type: 'Explore', description: 'Look around', tokens: 1500, tools: 2, first: '2026-11-04T09:00:00.000Z', last: '2026-11-04T09:01:00.000Z', isLive: false }],
  ...over,
})

const NO_NUMBER = { kind: 'none', value: null, at: 0, isStale: false, basis: '' } as const

const SNAPSHOT: Snapshot = {
  at: 1,
  projects: [project({}), project({ root: '/w/bare', name: 'bare', plans: [], percent: NO_NUMBER, estimate: null, leftOff: null, kinds: [], runs: [] })],
  other: { folders: 4, tokens: 2_000_000 },
  hidden: 0,
}

const paneOf = (surface: 'desktop' | 'terminal') => ({
  plugin: 'projects', component: 'Pane', requestId: 'projects', surface, viewport: { columns: 160, rows: 40 },
  props: { title: 'Projects', isFocused: false, bodyColumns: 56, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
}) as const

const ran: string[] = []

async function setup($: any, on: any, disk: Snapshot = SNAPSHOT) {
  mock.clock(on)
  mock.env(on, {})
  for (const name of ['command.register', 'ui.log', 'ui.status']) on(name, () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/w' }))
  on('ui.render', () => ({ type: 'engine', ref: 1 }))
  on('classic.SessionStart', () => ({}))
  on('process.run', (_: any, e: any) => { ran.push((e.argv ?? []).join(' ')); return { value: { exitCode: 0, stdout: 'Darwin', stderr: '' } } })
  // The last snapshot on disk: what a session draws before its first read.
  on('fs.read', (_: any, e: any) => ({ value: String(e.path).endsWith('snapshot.json') ? JSON.stringify(disk) : '' }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })
  await $.classic.SessionStart({ transcript_path: '/c/projects/x/s.jsonl' })
}

// Rule A: words take the app's own inks, never a hex or a grey key; rule C: a row's mark wears its state's colour.
const KEYS = new Set(['claude', 'success', 'warning', 'error', 'suggestion', 'permission', 'merged'])

function strayInks(node: any, out: string[] = []): string[] {
  if (node === null || typeof node !== 'object') return out
  if (Array.isArray(node)) {
    node.forEach(child => strayInks(child, out))
    return out
  }
  if (node.type === 'Text' || node.type === 'Button') {
    for (const name of ['color', 'backgroundColor']) {
      const value = node.props?.[name]
      if (value !== undefined && !KEYS.has(String(value))) out.push(`${node.type}.${name}=${value}`)
    }
  }
  for (const child of node.children ?? []) strayInks(child, out)
  return out
}

for (const surface of ['terminal', 'desktop'] as const) {
  test(`${surface}: no stray ink on Text or Button, in the list or a project`, async ($: any, on: any) => {
    await setup($, on)
    const pane = await $.ui.mount(paneOf(surface))
    expect(strayInks(await pane.drawn())).toEqual([])
    await pane.press({ key: 'row:/w/app:b' })
    expect(strayInks(await pane.drawn())).toEqual([])
  })
}

test('desktop: a resting row is an image with a quiet mark, a ring without a number, where it stopped in a quiet second line, nothing waiting for a hover', async ($: any, on: any) => {
  await setup($, on)
  const pane = await $.ui.mount(paneOf('desktop'))
  const row = JSON.stringify(await pane.find({ type: 'Box', key: 'row:/w/app' }))
  const bare = JSON.stringify(await pane.find({ type: 'Box', key: 'row:/w/bare' }))

  expect(row).toContain('class=\\"f-lo\\"')
  expect(row).not.toContain('"isInteractive":true')
  expect(bare).toContain('class=\\"s-lo\\"')
  expect(row).not.toContain('"display":"none"')
  expect(row).not.toContain('"hover":{"display"')
  expect(row).toContain('Docs are half done.')
})

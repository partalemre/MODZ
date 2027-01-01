import { expect } from 'claude-code/testing'

import { projectOf } from '../hooks/chats'
import { shortPath, toolTarget } from '../hooks/format'
import { openEvent } from '../hooks/history'
import { filesMarkdown } from '../hooks/log'
import { touchFile, touchedPaths } from '../hooks/touched'
import type { AgentRun } from '../types'
import { setup, test } from './fixtures'
import { onFs } from '../../../tools/testing/on-fs'

// The same surfaces on Windows, whose tools name a file `C:\proj\a.ts`: its step keeps the path, its name links to it
// and its hover card is read, as on macOS.

const FILE = 'C:\\proj\\src\\a b.ts'
const run = (): AgentRun => ({
  id: 'a1', agentId: 'a1', type: 'general-purpose', description: 'Work', model: 'm', status: 'running', startedAt: 0,
  contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 0, round: 1, toolCount: 0,
})

test('a step keeps a Windows path, and a relative one is still no link', () => {
  expect(openEvent(run(), { call: { tool: 'Read', file_path: FILE }, at: 1 }).history?.[0]?.path).toBe(FILE)
  expect(openEvent(run(), { call: { tool: 'Read', file_path: 'src/a.ts' }, at: 1 }).history?.[0]?.path).toBeUndefined()
})

test('its link shows the file name and opens the drive\'s own address; a macOS link is as it was', () => {
  expect(filesMarkdown([FILE, 'src/a.ts'])).toBe('[a b.ts](<file:///C:/proj/src/a%20b.ts>)')
  expect(filesMarkdown(['/w/docs/a.md'])).toBe('[a.md](<file:///w/docs/a.md>)')
})

test('its hover card is asked for', () => {
  const list = [touchFile(run(), { call: { tool: 'Edit', file_path: FILE }, at: 1 })]
  expect(touchedPaths({ list, panel: { selected: 'a1' } })).toEqual([FILE])
})

test('a row and a project say the last names of a Windows path, not all of it', () => {
  expect(toolTarget({ tool: 'Read', file_path: FILE })).toBe('src/a b.ts')
  expect(shortPath('C:\\one\\two\\three\\four\\a.ts')).toBe('…/three/four/a.ts')
  expect(projectOf('C:\\Users\\ornek\\shop')).toBe('shop')
  expect(projectOf('/Users/me/shop/')).toBe('shop')
})

test('the person\'s own agent files are found under USERPROFILE where no HOME is set', async ($, on) => {
  const listed: string[] = []
  onFs(on, 'fs.list', (_: any, e: any) => (listed.push(e.path), { value: [] }))
  await setup($, on, { env: { OS: 'Windows_NT', USERPROFILE: '/users/ornek' }, isOwnFs: true })
  expect(listed.some(path => path.endsWith('/users/ornek/.claude/agents'))).toBe(true)
})

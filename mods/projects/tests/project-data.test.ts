import { expect, test } from 'claude-code/testing'

import { buildProjectPage, writeProjectPage } from '../hooks/project-page'
import { filesFromCache } from '../hooks/project-files'
import { pageDataPath, pageKey } from '../hooks/page-key'
import type { Io } from '../hooks/collect'
import type { Ask, FileSum, Project, ProjectPage } from '../types'

const ROOT = '/w/app'
const project = { root: ROOT, name: 'app' } as Project
const sum = (path: string, cwd: string): FileSum => ({ path, size: 1, mtimeMs: 0, cwd, title: '', first: '', last: '', tools: 0, models: {} })

function fakeIo(files: Record<string, string> = {}): Io & { files: Record<string, string> } {
  return {
    files,
    read: async (path: string) => { if (path in files) return files[path] as string; throw new Error('missing') },
    write: async (path: string, text: string) => { files[path] = text },
    spawn: () => { throw new Error('no awk here') },
    exists: async (path: string) => path in files,
  } as unknown as Io & { files: Record<string, string> }
}

test('a project with no chats on disk gets an honest empty page with its ledger', async () => {
  const io = fakeIo()
  const page = await buildProjectPage(io, { own: '/own', project, files: [], nowMs: 5 })
  expect(page).toMatchObject({ at: 5, key: pageKey(ROOT), asks: [], unreadChats: 0, ledgerPath: `/own/ledger/${pageKey(ROOT)}.json` })
  expect(page.ledger.requests).toEqual([])
})

test('the data file is a script the page runs, with `</` escaped, beside a launcher page', async () => {
  const io = fakeIo()
  const ask = { id: 'c:1', text: 'see </script> here' } as Ask
  const page = { at: 1, language: 'en', key: pageKey(ROOT), project, asks: [ask], ledger: { version: 1, project: ROOT, nextId: 1, requests: [] }, ledgerPath: '', unreadChats: 0 } as ProjectPage
  await writeProjectPage(io, '/own', page)
  const script = io.files[pageDataPath('/own', ROOT)] ?? ''
  expect(script.startsWith('window.PROJECT_PAGE=')).toBe(true)
  expect(script.includes('</script>')).toBe(false)
  const json = script.slice('window.PROJECT_PAGE='.length, script.indexOf(';window.onProjectPage'))
  expect((JSON.parse(json) as ProjectPage).asks[0]?.text).toBe('see </script> here')
  expect(io.files[`/own/p/${pageKey(ROOT)}.html`]).toContain(`project.html?p=`)
})

test('a fresh process finds a project\'s chats and their helpers in the saved summaries', () => {
  const files = {
    '/c/a.jsonl': sum('/c/a.jsonl', ROOT),
    '/c/a/subagents/agent-1.jsonl': sum('/c/a/subagents/agent-1.jsonl', '/tmp/elsewhere'),
    '/c/b.jsonl': sum('/c/b.jsonl', `${ROOT}/.claude/worktrees/x`),
    '/c/c.jsonl': sum('/c/c.jsonl', '/w/other'),
  }
  const found = filesFromCache(JSON.stringify({ files }), project).map(file => file.path).sort()
  expect(found).toEqual(['/c/a.jsonl', '/c/a/subagents/agent-1.jsonl', '/c/b.jsonl'])
})

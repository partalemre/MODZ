import { expect, test } from 'claude-code/testing'

import { checksOf, isPrCall, isPrCreate, mcpRefOf, outputText, prRefOf, selectorOf, viewOf } from '../hooks/parse'
import { openPr } from './world'

const viewWith = (over: Record<string, unknown>) => viewOf(JSON.stringify(openPr(over)))

test('only a real gh pr create counts', () => {
  expect(isPrCreate('git push && gh pr create --fill')).toBe(true)
  expect(isPrCreate('gh pr view 3')).toBe(false)
  expect(isPrCreate('echo ghpr create')).toBe(false)
})

test('every gh command on one PR counts, and the MCP PR tools', () => {
  for (const command of ['gh pr merge 7 --squash', 'git push && gh pr checks', 'gh pr view https://github.com/a/b/pull/1']) expect(isPrCall('Bash', { command })).toBe(true)
  for (const command of ['gh pr list', 'gh pr diff 3', 'gh issue view 3']) expect(isPrCall('Bash', { command })).toBe(false)
  expect(isPrCall('PowerShell', { command: 'git push; gh pr create --fill' })).toBe(true)
  expect(isPrCall('PowerShell', { command: 'gh pr list' })).toBe(false)
  expect(isPrCall('mcp__github__merge_pull_request', {})).toBe(true)
})

test('a command names its PR by number, link or repo, or names the branch’s own', () => {
  expect(selectorOf('gh pr merge 7 --squash')).toEqual(['7'])
  expect(selectorOf('gh pr merge --squash -R acme/shop 7')).toEqual(['7', '--repo', 'acme/shop'])
  expect(selectorOf('gh pr checks')).toEqual([])
  expect(selectorOf('gh pr checks --watch && echo 5')).toEqual([])
  expect(selectorOf('cd ../x && gh pr merge 7')).toBe(null)
  expect(selectorOf('Set-Location ..\\x; gh pr merge 7')).toBe(null)
  expect(mcpRefOf({ owner: 'acme', repo: 'shop', pullNumber: 7 })?.url).toBe('https://github.com/acme/shop/pull/7')
  expect(mcpRefOf({ owner: 'acme', repo: 'shop' })).toBe(null)
})

test('the last PR link in the output is the new one', () => {
  const ref = prRefOf('see https://github.com/a/b/pull/1\nhttps://github.com/acme/shop/pull/7\n')
  expect(ref).toEqual({ url: 'https://github.com/acme/shop/pull/7', repo: 'acme/shop', number: 7 })
  expect(prRefOf('no link here')).toBe(null)
})

test('a result is read as a record or as plain text', () => {
  expect(outputText({ stdout: 'x', stderr: '' })).toBe('x')
  expect(outputText('y')).toBe('y')
  expect(outputText(undefined)).toBe('')
})

test('check runs and status contexts land in their buckets, failing names kept', () => {
  const checks = checksOf([
    { name: 'build', status: 'COMPLETED', conclusion: 'SUCCESS' },
    { name: 'test', status: 'COMPLETED', conclusion: 'FAILURE' },
    { name: 'deploy', status: 'IN_PROGRESS', conclusion: '' },
    { name: 'docs', status: 'COMPLETED', conclusion: 'SKIPPED' },
    { context: 'lint', state: 'PENDING' },
    { context: 'ci/old', state: 'ERROR' },
    'junk',
  ])
  expect(checks).toEqual({ passed: 1, failed: 2, pending: 2, skipped: 1, failing: ['test', 'ci/old'] })
})

test('review and mergeability map to their states', () => {
  expect(viewWith({ reviewDecision: 'CHANGES_REQUESTED' })?.review).toBe('changes')
  expect(viewWith({ reviewDecision: '' })?.review).toBe('none')
  expect(viewWith({ mergeable: 'CONFLICTING', mergeStateStatus: 'DIRTY' })?.merge).toBe('conflict')
  expect(viewWith({ mergeStateStatus: 'BLOCKED' })?.merge).toBe('blocked')
  expect(viewWith({ mergeable: 'UNKNOWN', mergeStateStatus: 'UNKNOWN' })?.merge).toBe('unknown')
})

test('what is not gh JSON is no answer', () => {
  expect(viewOf('GraphQL: not found')).toBe(null)
  expect(viewOf('[]')).toBe(null)
  expect(viewOf(JSON.stringify({ state: 'WEIRD' }))).toBe(null)
})

test('files with a broken shape are dropped, counts never go negative', () => {
  const view = viewWith({ files: [{ path: 'a.ts', additions: -3 }, { nope: 1 }], additions: 'many' })
  expect(view?.files).toEqual([{ path: 'a.ts', additions: 0, deletions: 0 }])
  expect(view?.additions).toBe(0)
})

import { expect, test } from 'claude-code/testing'

import { commitOutcome, commitReason, gitDirOf, placeOf } from '../hooks/commit'
import { gitActions, readTargets } from '../hooks/git'
import { hubOf, isOpenFor, isSameCard } from '../hooks/hub'
import { setLang } from '../hooks/lang'

const AT = { cwd: '/Users/k/MODZ', home: '/Users/k' }

test('gitDirOf follows assignments, cd and -C to where the commit ran', () => {
  const seeded = 'P=/Users/k/playground; mkdir -p $P/src && cd $P && git init -q -b main\nprintf x > a\ngit add -A && git commit -qm "chore: seed" && bun test | tail -4'
  expect(gitDirOf(seeded, AT)).toBe('/Users/k/playground')
  expect(gitDirOf('git commit -m x', AT)).toBe('/Users/k/MODZ')
  expect(gitDirOf('cd mods && git commit -m x', AT)).toBe('/Users/k/MODZ/mods')
  expect(gitDirOf('git -C ../other commit -m x', AT)).toBe('/Users/k/other')
  expect(gitDirOf('cd ~/notes && git commit -am x', AT)).toBe('/Users/k/notes')
  expect(gitDirOf('ROOT=/Users/k/site; cd "${ROOT}/web" && git commit -m x', AT)).toBe('/Users/k/site/web')
})

test('gitDirOf says null when the folder is a guess', () => {
  expect(gitDirOf('cd "$(git rev-parse --show-toplevel)" && git commit -m x', AT)).toBe(null)
  expect(gitDirOf('cd $UNSET && git commit -m x', AT)).toBe(null)
  expect(gitDirOf('(cd sub && git commit -m x)', AT)).toBe(null)
  expect(gitDirOf('pushd sub && git commit -m x', AT)).toBe(null)
  // A subagent's loop: its folder is unknown unless the command names one.
  expect(gitDirOf('git commit -m x', { cwd: '', home: AT.home })).toBe(null)
  expect(gitDirOf('cd /Users/k/wt && git commit -m x', { cwd: '', home: AT.home })).toBe('/Users/k/wt')
})

test('placeOf keeps the tree repo here and names any other', () => {
  expect(placeOf('/Users/k/MODZ/mods', { top: '/Users/k/MODZ', isAgent: false })).toEqual({ isHere: true, name: '' })
  expect(placeOf('/Users/k/playground', { top: '/Users/k/MODZ', isAgent: false })).toEqual({ isHere: false, name: 'playground' })
  expect(placeOf(null, { top: '/Users/k/MODZ', isAgent: false }).isHere).toBe(true)
  expect(placeOf(null, { top: '/Users/k/MODZ', isAgent: true }).isHere).toBe(false)
})

test('a commit is a failure only with proof, and the reason is said plainly', () => {
  setLang('tr')
  const base = { sha: '', place: '', isDirKnown: false, hasFailed: false, text: '' }
  expect(commitOutcome({ ...base, sha: 'fed4321cba9', place: 'playground' })).toEqual({ state: 'done', label: 'yeni sürüm kaydedildi · playground', detail: 'fed4321' })
  expect(commitOutcome({ ...base, text: 'On branch main\nnothing to commit, working tree clean' }).label).toBe('kaydedilmedi: kaydedilecek değişiklik yok')
  expect(commitOutcome({ ...base, isDirKnown: true })).toEqual({ state: 'failed', label: 'yeni sürüm kaydedilmedi', detail: '' })
  expect(commitOutcome(base)).toEqual({ state: 'done', label: 'yeni sürüm kaydetmeyi denedi', detail: '' })
  expect(commitReason('Author identity unknown\n*** Please tell me who you are.')).toBe('git adını ve e-postanı henüz bilmiyor')
  expect(commitReason('husky - pre-commit hook exited with code 1')).toBe('bir proje denetimi durdurdu (git hook)')
  expect(commitReason('[main abc1234] feat: x')).toBe('')
})

test('hub card: live files this turn, then uncommitted work, then clean', () => {
  setLang('tr')
  expect(hubOf({ isRunning: true, touched: 4, hasRepo: true, changed: 3 })).toEqual({ detail: 'bu turda 4 dosya okundu', tone: 'live' })
  expect(hubOf({ isRunning: false, touched: 4, hasRepo: true, changed: 3 })).toEqual({ detail: '3 değişiklik kaydedilmedi', tone: 'warn' })
  expect(hubOf({ isRunning: true, touched: 0, hasRepo: true, changed: 0 })).toEqual({ detail: 'hepsi kayıtlı', tone: 'ok' })
  expect(hubOf({ isRunning: false, touched: 0, hasRepo: false, changed: 0 }).tone).toBe('idle')
  for (const n of [1, 999_999]) expect(hubOf({ isRunning: false, touched: 0, hasRepo: true, changed: n }).detail.length).toBeLessThanOrEqual(40)
  // After the turn: its commit on a clean tree, or what it edited where there is no git.
  expect(hubOf({ isRunning: false, touched: 2, hasRepo: true, changed: 0, edited: 2, sha: 'b7d2e91c3a' })).toEqual({ detail: 'son değişiklikler kaydedildi', tone: 'ok' })
  expect(hubOf({ isRunning: true, touched: 4, hasRepo: true, changed: 3, edited: 2 })).toEqual({ detail: 'bu turda 2 dosya değişti', tone: 'live' })
  expect(hubOf({ isRunning: false, touched: 4, hasRepo: false, changed: 0, edited: 1 })).toEqual({ detail: 'son turda 1 dosya değişti', tone: 'idle' })
  expect(hubOf({ isRunning: false, touched: 3, hasRepo: false, changed: 0, edited: 0 })).toEqual({ detail: 'henüz dosya değişmedi', tone: 'idle' })
  expect(hubOf({ isRunning: false, touched: 0, hasRepo: false, changed: 0, edited: 999_999 }).detail.length).toBeLessThanOrEqual(40)
  expect(isSameCard({ pane: 'files', detail: 'hepsi kayıtlı', tone: 'ok', at: 1 }, { detail: 'hepsi kayıtlı', tone: 'ok' })).toBe(true)
  expect(isSameCard(undefined, { detail: 'hepsi kayıtlı', tone: 'ok' })).toBe(false)
})

test('an open request matches this pane only', () => {
  expect(isOpenFor({ pane: 'files', at: 1 }, 'files')).toBe(true)
  expect(isOpenFor({ pane: 'agents', at: 1 }, 'files')).toBe(false)
  expect(isOpenFor(null, 'files')).toBe(false)
})

test('head -n 5 and tail -c 100 read the file, not a file called "5" or "100"; grep -n takes no value', () => {
  const at = { cwd: '/r', stdout: '' }
  expect(readTargets('head -n 5 a.ts', at)).toEqual(['/r/a.ts'])
  expect(readTargets('tail -c 100 b.log', at)).toEqual(['/r/b.log'])
  expect(readTargets('grep -n foo c.ts', at)).toEqual(['/r/c.ts'])
})

// DESIGN.md §0.1: no colour per kind of git action; a finished one is its result, one that throws work away is red.
test('git actions take a state colour, never one per kind', () => {
  const tones = (command: string) => gitActions(command).map(a => a.tone)
  for (const command of ['git push', 'git pull', 'git merge main', 'git checkout -b x', 'git stash', 'gh pr create', 'git tag v1']) expect(tones(command)).toEqual(['green'])
  expect(tones('git reset --hard')).toEqual(['red'])
})

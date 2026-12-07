import { expect, test } from 'claude-code/testing'

import type { FileNode } from '../types'
import { isSaidAbove } from '../hooks/desktop'
import { sceneFrom } from '../hooks/scene'
import { NO_TURN } from '../hooks/turn'
import { setLang } from '../hooks/lang'
import { desktopRow, type RowCtx } from '../hooks/rowspec'
import { deskWords } from '../hooks/desk-words'
import { deskKind, folderInk, KIND_MARK, kindInk } from '../hooks/kinds'
import { DARK } from '../hooks/theme'
import { emptyTree } from '../hooks/tree'

const NOW = 1_800_000_000_000
const fileAt = (name: string): FileNode => ({ id: `/r/${name}`, name, parent: '/r', kind: 'file', hidden: false, size: 1, mtime: NOW - 86_400_000 * 3 }) as FileNode

function ctxOf(width: number): RowCtx {
  const none = new Set<string>()
  return { t: emptyTree('/r'), bright: none, dimmed: none, ignored: none, untracked: none, width, now: NOW, unicode: true, theme: {} as RowCtx['theme'], pal: DARK, pillOf: () => '', costOf: () => '' }
}
const nameOf = (row: ReturnType<typeof desktopRow>) => row.left.at(-1)?.t

test('a name keeps its room: the date goes first, then the middle of the name', () => {
  const long = fileAt('a-rather-long-file-name-for-a-pane.test.tsx')
  const wide = desktopRow(ctxOf(62), { node: long, depth: 1, open: false } as any)
  expect(nameOf(wide)).toBe(long.name)
  expect(wide.right).toHaveLength(1)
  const narrow = desktopRow(ctxOf(42), { node: long, depth: 1, open: false } as any)
  expect(nameOf(narrow)).toBe(long.name)
  expect(narrow.right).toEqual([])
  const slim = desktopRow(ctxOf(28), { node: long, depth: 3, open: false } as any)
  expect(nameOf(slim)).toContain('…')
  expect(nameOf(slim)).toEndWith('.tsx')
})

test('a calm indent and one fixed mark box, so files and folders at one depth line up; no guide lines', () => {
  const file = desktopRow(ctxOf(40), { node: fileAt('a.ts'), depth: 2, open: false } as any)
  const dir = desktopRow(ctxOf(40), { node: { ...fileAt('src'), kind: 'dir' }, depth: 2, open: true } as any)
  expect(file.left.slice(0, 2).map(s => s.cells)).toEqual([4, 2])
  expect(dir.left.slice(0, 2).map(s => s.cells)).toEqual([4, 2])
  // No kind letters: a file's kind is a small square in its kind's colour, a folder's mark its arrow in sand.
  expect(file.left[1]).toMatchObject({ t: KIND_MARK, c: kindInk('code', DARK) })
  expect(dir.left[1]).toMatchObject({ t: '▾', c: folderInk(DARK) })
  expect(JSON.stringify([file, dir])).not.toContain('│')
  // A folder's name is stronger than a file's; a hidden file's mark is quiet.
  expect(dir.left.at(-1)?.b).toBe(true)
  expect(file.left.at(-1)?.b).toBe(false)
  const hidden = desktopRow(ctxOf(40), { node: { ...fileAt('.env'), hidden: true }, depth: 0, open: false } as any)
  expect(hidden.left[0]?.c).toBe(DARK.lo)
})

test('kinds: a test before its language, then the extension; kind colours keep clear of the change colours', () => {
  expect(['/r/a.ts', '/r/tests/a.ts', '/r/a.test.tsx', '/r/README.md', '/r/package.json', '/r/logo.png', '/r/Makefile'].map(deskKind)).toEqual(['code', 'test', 'test', 'doc', 'data', 'image', 'other'])
  const inks = (['code', 'test', 'doc', 'data', 'image', 'other'] as const).map(kind => kindInk(kind, DARK))
  expect(new Set(inks).size).toBe(inks.length)
  for (const state of [DARK.roles.warn.fg, DARK.roles.ok.fg, DARK.roles.danger.fg]) expect(inks).not.toContain(state)
})

test('a change is a round dot and its word at the right, never in the mark before the name', () => {
  const ctx = { ...ctxOf(40), t: { ...emptyTree('/r'), git: { '/r/a.ts': 'M' } }, touched: new Set(['/r/b.ts']) } as RowCtx
  const changed = desktopRow(ctx, { node: fileAt('a.ts'), depth: 0, open: false } as any)
  const touched = desktopRow(ctx, { node: fileAt('b.ts'), depth: 0, open: false } as any)
  expect(changed.left[0]?.t).toBe(KIND_MARK)
  expect(changed.right[0]).toMatchObject({ t: ` ● ${deskWords().rowChanged}`, c: DARK.roles.warn.fg })
  expect(touched.right[0]).toMatchObject({ t: ' ●', c: DARK.mid })
})

test('a saved version is said once: by the status line after the turn, by the activity chip while the turn goes on', () => {
  const commit = { kind: 'git commit', state: 'done', label: 'yeni sürüm kaydedildi', detail: 'b7d2e91', at: NOW } as const
  const sceneAt = (isRunning: boolean) => sceneFrom({
    t: emptyTree('/r'), now: NOW, activities: [commit as any], readTotal: undefined, theme: undefined, look: undefined,
    turn: { ...NO_TURN, isRunning, hasRun: true, sha: 'b7d2e91', committed: 1 },
    feel: { glyphs: 'auto', noNerd: false, pointer: true, followClaude: true, follow: true },
  } as any)
  expect(isSaidAbove(sceneAt(false))).toBe(true)
  expect(isSaidAbove(sceneAt(true))).toBe(false)
})

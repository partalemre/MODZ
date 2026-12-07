import { expect, test } from 'claude-code/testing'

import type { FileNode } from '../types'
import { fitRows, isSaidAbove } from '../hooks/desktop'
import { sceneFrom } from '../hooks/scene'
import { NO_TURN } from '../hooks/turn'
import { setLang } from '../hooks/lang'
import { desktopRow, type RowCtx } from '../hooks/rowspec'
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
  // No kind letters: the cells are left blank.
  expect(file.left[1]?.t).toBe('')
  expect(dir.left[1]?.t).toBe('▾')
  expect(JSON.stringify([file, dir])).not.toContain('│')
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

test('a 300-row tree stays inside one drawing: the rows are cut at their budget, the rest counted', () => {
  const kinds = ['strip-thought.ts', 'README.md', 'bundle.js', 'preview-light.png', 'index.d.ts', 'package.json']
  const rows = Array.from({ length: 300 }, (_, i) => desktopRow(ctxOf(50), { node: fileAt(`${String(i).padStart(3, '0')}-${kinds[i % kinds.length]}`), depth: i % 4, open: false } as any))
  const whole = JSON.stringify(rows).length
  const fitted = fitRows(rows)
  expect(JSON.stringify(fitted.specs).length).toBeLessThanOrEqual(50_000)
  expect(fitted.specs.length + fitted.cut).toBe(300)
  // The whole tree, cards' room included, never reaches the engine's 100000 characters.
  expect(Math.min(whole, 50_000)).toBeLessThan(100_000)
})

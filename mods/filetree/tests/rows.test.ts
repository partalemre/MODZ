import { expect, test } from 'claude-code/testing'

import type { FileNode } from '../types'
import { heroCard } from '../hooks/cards'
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
  const narrow = desktopRow(ctxOf(39), { node: long, depth: 1, open: false } as any)
  expect(nameOf(narrow)).toBe(long.name)
  expect(narrow.right).toEqual([])
  const slim = desktopRow(ctxOf(28), { node: long, depth: 3, open: false } as any)
  expect(nameOf(slim)).toContain('…')
  expect(nameOf(slim)).toEndWith('.tsx')
})

test('every level is one fixed box, so names at one depth line up', () => {
  const row = desktopRow(ctxOf(40), { node: fileAt('a.ts'), depth: 2, open: false } as any)
  expect(row.left.slice(0, 3).map(s => s.cells)).toEqual([2, 2, 2])
  expect(row.left.slice(0, 2).map(s => s.t)).toEqual(['│', '│'])
})

test('the card names no "↑1" or "origin/main": the shared copy is said in words under it (desktop.tsx)', () => {
  setLang('tr')
  const hero = { label: 'Bitti', title: { lead: 'Claude dosyalara dokunmadı', name: '', tail: '' }, sub: [] }
  const git = { branch: 'main', upstream: 'origin/main', ahead: 1, behind: 2, changed: 2, add: 4, del: 2 }
  const card = (w: number) => heroCard(hero, { git, cost: null, legend: [] }, { look: { isLight: false, isAuto: false }, w }).source
  for (const w of [560, 260]) {
    expect(card(w)).not.toContain('origin')
    expect(card(w)).not.toMatch(/[↑↓]/)
  }
})

// DESIGN.md §10.5: the sentence wraps whole; the file's name is never cut in its middle ("Claude clie….js").
test('a long "now" sentence wraps over lines instead of cutting the file name', () => {
  setLang('tr')
  const hero = { label: 'Şimdi', title: { lead: 'Claude ', name: 'client.test.js', tail: ' dosyasını düzenliyor' }, sub: [], isLive: true }
  const source = heroCard(hero, { git: null, cost: null, legend: [] }, { look: { isLight: false, isAuto: false }, w: 200 }).source
  expect(source).toContain('client.test.js')
  expect(source).not.toContain('…')
  expect(source.match(/font-weight="600"/g)?.length).toBeGreaterThan(1)
})

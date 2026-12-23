import { expect } from 'claude-code/testing'

import type { OutsideRun } from '../types'
import { setLang } from '../hooks/i18n'
import { outsideLiveTree } from '../hooks/outside-rows'
import type { LiveFigure } from '../hooks/outside-join'
import { test } from './fixtures'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

// The Agents page's part on the workers outside Claude, for bin/preview: Dimi at work with sub-agents, Dimi gone
// quiet, a Codex run, and the jobs Dimi finished lately; on the desktop and in the terminal. Made-up jobs.

const NOW = 1_800_000_000_000
const MINUTE = 60_000
const UI = { Box: 'Box', Text: 'Text', Svg: 'Svg' }
const helper = (n: number, state: 'working' | 'done' | 'failed', task: string) => ({ id: `h${n}`, name: `Alt ajan ${n}`, type: 'Explore', task, steps: n * 3, state })
const base = { worker: 'dimi', startedBy: 'claude', folder: 'ornek', path: '/p/ornek', updatedAt: NOW, source: 'worker', origin: 'here', isThisProject: true } as const

const LIVE: LiveFigure[] = [
  { ...base, id: 'a', task: 'Giriş ekranındaki form hatalarını bul ve düzelt', now: 'form-denetimi.ts dosyasını düzenliyor', startedAt: NOW - 7 * MINUTE, state: 'working', model: 'ornek-model', steps: 23, tokens: 148_000, mode: 'edit',
    helpers: [helper(1, 'working', 'Form alanlarını tara'), helper(2, 'done', 'Testleri say'), helper(3, 'failed', 'Eski kayıtları oku')] },
  { ...base, id: 'b', task: 'Haftalık özeti hazırla', now: 'Read: ozet.md', startedAt: NOW - 14 * MINUTE, state: 'quiet', steps: 9, tokens: 31_000, mode: 'plan', source: 'web', origin: 'chat' },
]
const past = (id: string, ago: number, o: Partial<OutsideRun>): OutsideRun => ({ ...base, id, now: '', task: '', startedAt: NOW - ago - 6 * MINUTE, state: 'done', steps: 18, ...o, updatedAt: NOW - ago })
const RECENT = [
  past('c', 20 * MINUTE, { task: 'Menü metinlerini denetle', result: 'Üç metin düzeltildi, biri belirsiz kaldı. Testler geçiyor.' }),
  past('d', 55 * MINUTE, { task: 'Eski günlükleri özetle', ending: 'failed', steps: 4 }),
  past('e', 130 * MINUTE, { task: 'Yardım sayfasının bağlantılarını dene', ending: 'cut', steps: 11 }),
]

test('preview the outside workers of the Agents page', () => {
  setLang('tr')
  for (const isDesktop of [true, false]) {
    const tree = outsideLiveTree(UI, { live: LIVE, recent: RECENT }, { key: 'o', now: NOW, isDesktop })
    const text = JSON.stringify(tree)
    console.log(`@@TREE@@dimi-${isDesktop ? 'masaustu' : 'terminal'}@@${text}`)
    expect(text.includes('"Svg"')).toBe(isDesktop)
    expect(text).toContain('form-denetimi.ts dosyasını düzenliyor')
    expect(text).toContain('Üç metin düzeltildi')
  }
  expect(outsideLiveTree(UI, {}, { key: 'o', now: NOW, isDesktop: true })).toBeNull()
})

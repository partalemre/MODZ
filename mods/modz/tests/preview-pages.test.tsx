// The hub's pages with their header ("‹ modz" and the page's name), for bin/preview: the Plan page at step 6 of 8
// with two helpers, and the Restore points page, at three pane widths, Turkish and English, dark and light. Also
// checks that a page press retitles the one pane's tab, never a second tab.
import { expect, mock } from 'claude-code/testing'
import { test } from './budget'

import { stubWorld } from './world'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

const MIN = 60_000
const NOW = 100 * 60 * MIN
const pane = (bodyColumns: number) => ({ plugin: 'modz', component: 'Pane', requestId: 'modz', viewport: { columns: 160, rows: 48 }, props: { bodyColumns, scroll: { offset: 0, bodyRows: 48 } } }) as const

const TITLES = {
  tr: ['Kök nedeni bul ve ölç', 'Etiketleri sabitle', 'Panelin yeni tasarımı', 'Görünmez düğmeleri kaldır', 'Dış işçileri ekranda göster', 'Tam test ve bağımsız denetim', 'Bulguları düzelt, ana dala al', 'Gerçek uygulamada ekran görüntüsüyle kontrol'],
  en: ['Find and measure the root cause', 'Pin the labels', 'New design for the panel', 'Remove the invisible buttons', 'Show outside workers on screen', 'Full test and independent review', 'Fix the findings, merge to main', 'Check in the real app with screenshots'],
}
const HELPERS = {
  tr: ['Denetim bulgularını düzelt', 'Sol: köprü betiğini incele ve zaman aşımlarını bul'],
  en: ['Fix the review findings', 'Sol: read the bridge script and find its timeouts'],
}

// A step's key as plan-steps makes it from its title (plan-steps hooks/match.ts `slug`); these titles are unique.
const FOLD: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }
const keyOf = (title: string): string => title.toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, char => FOLD[char] ?? char).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// What plan-steps keeps at step 6 of 8: its task list and what was seen of each step.
function planState(lang: 'tr' | 'en') {
  const tasks = TITLES[lang].map((subject, k) => ({ id: String(k + 1), subject, status: k < 5 ? 'completed' : k === 5 ? 'in_progress' : 'pending' }))
  const tracks = Object.fromEntries(tasks.map((task, k) => {
    const agents = k === 5 ? HELPERS[lang].map((description, n) => ({ key: `a${n}`, description, isRunning: true, agentId: `ag-${n}` })) : []
    const finishedAt = k < 5 ? NOW - (46 - 7 * k) * MIN : null

    return [keyOf(task.subject), { status: task.status, startedAt: NOW - (53 - 7 * k) * MIN, finishedAt, files: k === 5 ? ['/w/index.d.ts'] : [], agents }]
  }))

  return { tasks, tracks }
}

// Stands for savvy-progress: it recognised the second helper as a courier to ChatGPT (its codex call ran), so the
// page names that worker, never the "Sol:" prefix.
const savvyMod = {
  name: 'savvy-progress',
  register(on: any) {
    on('command.run', { command: 'savvy-fill' }, async ($: any, e: any) => {
      await $.state.set({ plugin: 'savvy-progress', key: 'agents' }, [{ toolUseId: 'a1', outside: { worker: 'chatgpt', task: e.args } }])

      return {}
    })
  },
}

// Stands for plan-steps and checkpoint: each keeps its state and asks the hub for its page.
const planMod = {
  name: 'plan-steps',
  register(on: any) {
    on('command.run', { command: 'plan-fill' }, async ($: any, e: any) => {
      const { tasks, tracks } = JSON.parse(e.args)
      await $.state.set({ plugin: 'plan-steps', key: 'tasks' }, tasks)
      await $.state.set({ plugin: 'plan-steps', key: 'tracks' }, tracks)
      await $.state.set({ plugin: 'plan-steps', key: 'home' }, { pane: 'plan', at: 2 })

      return {}
    })
  },
}
const checkpoint = {
  name: 'checkpoint',
  register(on: any) {
    on('command.run', { command: 'cp-fill' }, async ($: any) => {
      const entries = [
        { ref: 'refs/checkpoints/k/s/2', commit: 'c2', at: 6_000_000 - 4 * 60_000, label: 'plan sayfasına yolculuk resmini ekle' },
        { ref: 'refs/checkpoints/k/s/1', commit: 'c1', at: 6_000_000 - 31 * 60_000, label: 'geri düğmesini sayfa başlığına çevir' },
      ]
      await $.state.set({ plugin: 'checkpoint', key: 'view' }, { entries, status: null, isBusy: false, pending: null })
      await $.state.set({ plugin: 'checkpoint', key: 'home' }, { pane: 'checkpoints', at: 2 })

      return {}
    })
  },
}

for (const lang of ['tr', 'en'] as const) {
  test(`preview: the Plan page under its header (${lang}); the tab says the page`, { timeoutMs: 30_000, plugins: [planMod, savvyMod] }, async ($: any, on: any) => {
    const world = stubWorld(on, { hasOwnClock: true, env: lang === 'tr' ? { MODZ_LANG: 'tr' } : {} })
    const clock = mock.clock(on, { now: NOW })
    await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
    await $.command.run({ command: 'plan-fill', args: JSON.stringify(planState(lang)) })
    await $.command.run({ command: 'savvy-fill', args: (HELPERS[lang][1] ?? '').replace(/^Sol:\s*/, '') })
    await clock.advance(1)
    expect(world.titles.modz).toBe('modz · Plan')
    for (const cols of [34, 50, 80]) {
      const ui = await $.ui.mount({ ...pane(cols), surface: 'desktop' })
      const tree = await ui.drawn()
      expect(await ui.find({ key: 'modz-home' })).toBeDefined()
      expect(JSON.stringify(tree)).toContain('↗ ChatGPT')
      expect(JSON.stringify(tree)).not.toContain('Sol:')
      for (const theme of ['dark', 'light']) console.log(`@@TREE@@page-plan-${lang}-${cols}-${theme}@@` + JSON.stringify({ type: 'Box', props: { width: cols, flexDirection: 'column' }, children: [tree] }))
      await ui.unmount()
    }
  })

  test(`preview: the Restore points page under its header (${lang})`, { timeoutMs: 30_000, plugins: [checkpoint] }, async ($: any, on: any) => {
    const world = stubWorld(on, { hasOwnClock: true, env: lang === 'tr' ? { MODZ_LANG: 'tr' } : {} })
    const clock = mock.clock(on, { now: 6_000_000 })
    await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
    await $.command.run({ command: 'cp-fill', args: '' })
    await clock.advance(1)
    expect(world.titles.modz).toBe(lang === 'tr' ? 'modz · Geri dönüş noktaları' : 'modz · Restore points')
    for (const cols of [34, 50, 80]) {
      const ui = await $.ui.mount({ ...pane(cols), surface: 'desktop' })
      const tree = await ui.drawn()
      for (const theme of ['dark', 'light']) console.log(`@@TREE@@page-cp-${lang}-${cols}-${theme}@@` + JSON.stringify({ type: 'Box', props: { width: cols, flexDirection: 'column' }, children: [tree] }))
      await ui.unmount()
    }
    // Back on the hub, the tab says the hub alone, and the panel still holds one pane.
    const ui = await $.ui.mount({ ...pane(50), surface: 'desktop' })
    await ui.press({ key: 'modz-home' })
    expect(world.titles.modz).toBe('modz')
    expect(new Set(world.opened)).toEqual(new Set(['modz']))
  })
}

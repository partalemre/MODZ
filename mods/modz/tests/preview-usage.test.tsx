// The hub's Usage page as the owner saw it (weekly allowance at 10 %, a 363.1k memory in a 700k window, $510.87),
// for bin/preview: at three pane widths, Turkish and English, folds shut and every fold open. The sections are the ones
// session-budget and cache-tax made (usage-fixture.ts); hud-pro's state is kept by a stand-in, as the hub reads it.
import { expect, mock } from 'claude-code/testing'
import { test } from './budget'

import { USAGE_FIXTURE } from './usage-fixture'
import { stubWorld } from './world'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

const MIN = 60_000
const HOUR = 60 * MIN
const NOW = Date.parse('2026-12-07T15:00:00')
const pane = (bodyColumns: number) => ({ plugin: 'modz', component: 'Pane', requestId: 'modz', viewport: { columns: 160, rows: 80 }, props: { bodyColumns, scroll: { offset: 0, bodyRows: 80 } } }) as const

// Everything hud-pro keeps that the page reads, in the language being drawn.
function hudState(lang: 'tr' | 'en') {
  const reset = new Date(NOW + 3 * 24 * HOUR + 13 * HOUR).toISOString()
  const view = USAGE_FIXTURE[lang].view
  const history = Array.from({ length: 12 }, (_, k) => ({ t: NOW - (12 - k) * 20 * MIN, percents: { seven_day: 2 + Math.round(k * 0.7), context: 30 + k } }))
  const cells = Array.from({ length: 30 }, (_, k) => ({ day: `2026-11-${String(k + 1).padStart(2, '0')}`, weekday: (k + 6) % 7, tokens: (k % 5) * 900_000, level: k % 5 }))
  const week = { range: 7, activeDays: 7, sessions: 209, tokens: 25_600_000, cache: 8_800_000, model: 'Opus 5.5', cells: cells.slice(-7) }

  return {
    usage: { gauges: [{ id: 'seven_day', label: 'week', percent: 10, resetsAt: reset }, { id: 'context', label: 'memory', percent: 36, resetsAt: null }], costUsd: 510.87, context: { tokens: 363_100, window: 1_000_000 } },
    history,
    breakdown: { at: NOW, view, compactAt: 650_000 },
    contextTurns: [250_000, 262_000, 271_000, 280_000, 290_000, 301_000, 312_000, 322_000, 333_000, 342_000, 353_000, 363_000],
    past: { week, month: { ...week, range: 30, activeDays: 26, sessions: 640, tokens: 88_000_000, cache: 31_000_000, cells } },
    shares: [0, 0, 0, 0, 0].map(share => ({ window: 'seven_day', share, percent: 10 })),
    lastTurn: { requests: 1, input: 363_700, output: 800, cacheRead: 363_700 },
  }
}

const hudPro = {
  name: 'hud-pro',
  register(on: any) {
    on('command.run', { command: 'hp-fill' }, async ($: any, e: any) => {
      const kept = JSON.parse(e.args)
      // Spelled out one by one: the engine lists a module's state by literal references.
      await $.state.set({ plugin: 'hud-pro', key: 'usage' }, kept.usage)
      await $.state.set({ plugin: 'hud-pro', key: 'history' }, kept.history)
      await $.state.set({ plugin: 'hud-pro', key: 'breakdown' }, kept.breakdown)
      await $.state.set({ plugin: 'hud-pro', key: 'contextTurns' }, kept.contextTurns)
      await $.state.set({ plugin: 'hud-pro', key: 'past' }, kept.past)
      await $.state.set({ plugin: 'hud-pro', key: 'shares' }, kept.shares)
      await $.state.set({ plugin: 'hud-pro', key: 'lastTurn' }, kept.lastTurn)
      await $.state.set({ plugin: 'hud-pro', key: 'home' }, { pane: 'usage', at: 2 })

      return {}
    })
    on('command.run', { command: 'hp-open' }, async ($: any, e: any) => (await $.state.set({ plugin: 'hud-pro', key: 'open' }, JSON.parse(e.args)), {}))
  },
}
// Each meter mod writes only its own section.
const budgetMod = {
  name: 'session-budget',
  register(on: any) {
    on('command.run', { command: 'publish-budget' }, async ($: any, e: any) => (await $.state.set({ plugin: 'session-budget', key: 'section' }, JSON.parse(e.args)), {}))
  },
}
const cacheMod = {
  name: 'cache-tax',
  register(on: any) {
    on('command.run', { command: 'publish-cache' }, async ($: any, e: any) => (await $.state.set({ plugin: 'cache-tax', key: 'section' }, JSON.parse(e.args)), {}))
  },
}

// The app reports about 9 px a column (hud-pro pane.tsx); the renderer lays 8 px a unit. The frame is the pane's
// real width, so the drawings and the text column share one right edge as they do in the app.
const PX_PER_COLUMN = 9
const RENDER_UNIT = 8
const print = (label: string, cols: number, tree: unknown) => {
  const width = Math.round((cols * PX_PER_COLUMN) / RENDER_UNIT)
  for (const theme of ['dark', 'light']) console.log(`@@TREE@@${label}-${theme}@@` + JSON.stringify({ type: 'Box', props: { width, flexDirection: 'column' }, children: [tree] }))
}

// Every fold the page has, opened at once.
const ALL_FOLDS = ['hud-pace', 'hud-memory', 'budget', 'budget-brake', 'cache']

for (const lang of ['tr', 'en'] as const) {
  test(`preview: the Usage page (${lang}), folds shut and all open`, { timeoutMs: 40_000, plugins: [hudPro, budgetMod, cacheMod] }, async ($: any, on: any) => {
    stubWorld(on, { hasOwnClock: true, env: lang === 'tr' ? { MODZ_LANG: 'tr' } : {} })
    const clock = mock.clock(on, { now: NOW })
    await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
    await $.command.run({ command: 'publish-budget', args: JSON.stringify(USAGE_FIXTURE[lang].budget) })
    await $.command.run({ command: 'publish-cache', args: JSON.stringify(USAGE_FIXTURE[lang].cache) })
    await $.command.run({ command: 'hp-fill', args: JSON.stringify(hudState(lang)) })
    await clock.advance(1)
    for (const cols of [34, 50, 80]) {
      const ui = await $.ui.mount({ ...pane(cols), surface: 'desktop' })
      const tree = await ui.drawn()
      expect(JSON.stringify(tree)).not.toContain('1M')
      print(`page-usage-${lang}-${cols}`, cols, tree)
      await ui.unmount()
    }
    await $.command.run({ command: 'hp-open', args: JSON.stringify(ALL_FOLDS) })
    for (const cols of [34, 50, 80]) {
      const ui = await $.ui.mount({ ...pane(cols), surface: 'desktop' })
      print(`page-usage-${lang}-${cols}-open`, cols, await ui.drawn())
      await ui.unmount()
    }
  })
}

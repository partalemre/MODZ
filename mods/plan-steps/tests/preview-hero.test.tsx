import { expect, mock, test } from 'claude-code/testing'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

// The Plan page with its journey on top, for bin/preview: step 6 of 8 with two helpers at three pane widths, a
// finished plan, one not started, and a step of 180 characters; each dark and light, Turkish and English.

const MIN = 60_000
const TITLES = {
  tr: ['Kök nedeni bul ve ölç', 'Etiketleri sabitle', 'Panelin yeni tasarımı', 'Görünmez düğmeleri kaldır', 'Dış işçileri ekranda göster', 'Tam test ve bağımsız denetim', 'Bulguları düzelt, ana dala al', 'Gerçek uygulamada ekran görüntüsüyle kontrol'],
  en: ['Find and measure the root cause', 'Pin the labels', 'New design for the panel', 'Remove the invisible buttons', 'Show outside workers on screen', 'Full test and independent review', 'Fix the findings, merge to main', 'Check in the real app with screenshots'],
}
const LONG = {
  tr: 'Ödeme sayfasındaki hata mesajlarını sade Türkçeye çevir, her hata için kişiye ne yapacağını söyleyen tek bir cümle yaz ve bunları hem masaüstünde hem telefonda tek tek dene, not al',
  en: 'Rewrite every error message on the checkout page in plain words, give each one a single sentence that tells the person what to do next, and try each of them on desktop and a phone.',
}
const HELPERS = {
  tr: ['Denetim bulgularını düzelt', 'Sol: köprü betiğini incele ve zaman aşımlarını bul'],
  en: ['Fix the review findings', 'Sol: read the bridge script and find its timeouts'],
}

const todosOf = (titles: string[], current: number) =>
  titles.map((content, k) => ({ content, activeForm: content, status: k < current ? 'completed' : k === current ? 'in_progress' : 'pending' }))

const paneOf = (cols: number) => ({
  plugin: 'plan-steps', component: 'Pane', requestId: 'plan-steps', surface: 'desktop', viewport: { columns: 160, rows: 40 },
  props: { title: 'Plan', isFocused: false, bodyColumns: cols, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
}) as const

async function setup($: any, on: any, lang: 'tr' | 'en') {
  const clock = mock.clock(on)
  mock.env(on, lang === 'tr' ? { MODZ_LANG: 'tr' } : {})
  for (const name of ['command.register', 'ui.log', 'ui.status']) on(name, () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/w' }))
  on('config.list', () => ({ value: [] }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.render', () => ({ type: 'engine', ref: 1 }))
  on('fs.read', () => ({ value: '' }))
  let agents = 0
  on('tool.call', (_: any, e: any) => (e.tool === 'Agent' ? { result: { status: 'async_launched', agentId: `ag-${++agents}`, content: [] } } : { result: 'ok' }))
  on('turn.start', (_: any, e: any) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })
  return clock
}

async function dump($: any, label: string, widths: number[]) {
  for (const cols of widths) {
    await $.command.run({ command: 'steps', args: '' })
    const pane = await $.ui.mount(paneOf(cols))
    const tree = await pane.drawn()
    for (const theme of ['dark', 'light']) console.log(`@@TREE@@hero-${label}-${cols}-${theme}@@` + JSON.stringify({ type: 'Box', props: { width: cols, flexDirection: 'column' }, children: [tree] }))
    expect(tree).toBeDefined()
    await pane.unmount()
  }
}

for (const lang of ['tr', 'en'] as const) {
  test(`preview: journey, step 6 of 8 with two helpers (${lang})`, { timeoutMs: 30_000 }, async ($: any, on: any) => {
    const clock = await setup($, on, lang)
    for (let k = 0; k <= 5; k++) {
      await $.tool.call({ tool: 'TodoWrite', todos: todosOf(TITLES[lang], k) })
      await clock.advance(7 * MIN)
    }
    for (const description of HELPERS[lang]) await $.tool.call({ tool: 'Agent', description, prompt: 'p' })
    await clock.advance(11 * MIN)
    await dump($, `run-${lang}`, [34, 50, 80])
  })

  test(`preview: journey, every step done (${lang})`, { timeoutMs: 30_000 }, async ($: any, on: any) => {
    const clock = await setup($, on, lang)
    for (let k = 0; k <= 8; k++) {
      await $.tool.call({ tool: 'TodoWrite', todos: todosOf(TITLES[lang], k) })
      await clock.advance(4 * MIN)
    }
    await dump($, `done-${lang}`, [50])
  })

  test(`preview: journey, not started (${lang})`, { timeoutMs: 30_000 }, async ($: any, on: any) => {
    await setup($, on, lang)
    await $.tool.call({ tool: 'TodoWrite', todos: todosOf(TITLES[lang], -1) })
    await dump($, `new-${lang}`, [50])
  })

  test(`preview: journey, a step of 180 characters (${lang})`, { timeoutMs: 30_000 }, async ($: any, on: any) => {
    const clock = await setup($, on, lang)
    const titles = [TITLES[lang][0]!, LONG[lang], ...TITLES[lang].slice(5)]
    await $.tool.call({ tool: 'TodoWrite', todos: todosOf(titles, 0) })
    await clock.advance(5 * MIN)
    await $.tool.call({ tool: 'TodoWrite', todos: todosOf(titles, 1) })
    await clock.advance(MIN)
    await dump($, `long-${lang}`, [34])
  })
}

import { expect } from 'claude-code/testing'

import { SCAN_MS } from '../hooks/chats'
import { TIER_COLOR } from '../hooks/tiers'
import { test, PANE, SECOND, SURFACES, finish, measure, setup, spawn, svgOf, threeRunning, tool } from './fixtures'

// Chats the drawing cannot read, so the pane's drawing throws.
const CHATS_BREAKER = {
  name: 'chats-breaker',
  register(on: any) {
    on('state.set', { plugin: 'savvy-progress', key: 'chats' }, ($: any, e: any, next: any) => next({ ...e, value: 5 }))
  },
}

for (const surface of SURFACES) {
  const mount = ($: any) => $.ui.mount({ ...PANE, surface })
  // Everything the person can read: every word is native text on both surfaces, a report is Markdown.
  const text = async (ui: any) => {
    const words = (await ui.findAll({ type: 'Text' })).map((t: any) => t.text ?? '')
    const labels = (await ui.findAll({ type: 'Button' })).map((b: any) => b.props?.label ?? '')
    const reports = (await ui.findAll({ type: 'Markdown' })).map((m: any) => m.props?.text ?? '')
    return [...words, ...labels, ...reports].join('\n')
  }
  // The open card gives the answer as a report, under the agent's name.
  const hasReport = async (ui: any, words: string) => (await ui.findAll({ type: 'Markdown' })).some((m: any) => m.props?.text === words)
  const hasText = async (ui: any, words: string) => (await ui.find({ type: 'Text', text: words })) !== undefined
  // The row's "Detay" press keeps its label; the arrow beside it says whether its card is open.
  const arrows = async (ui: any, arrow: string) => (await ui.findAll({ type: 'Text' })).filter((t: any) => t.text === arrow).length
  // The desktop's row says its one line bare (the state word and its tick say what it is); the terminal leads it.
  const lead = (word: string) => (surface === 'desktop' ? '' : `${word}: `)
  const isShownOpen = async (ui: any, isOpen: boolean) =>
    (await ui.find({ key: 'open-a3' }))?.props?.label === 'Detay' && (await arrows(ui, '▾')) === (isOpen ? 1 : 0)

  test(`${surface}: rows are titled by the Agent description, with status, what it does now and labelled meta`, async ($, on) => {
    const { clock } = await setup($, on)
    await threeRunning($)
    await clock.advance(156 * SECOND)
    const ui = await mount($)
    const seen = await text(ui)
    expect(seen).toContain('Build the landing page')
    expect(seen).not.toContain('general-purpose')
    expect(await hasText(ui, 'Nori')).toBe(true)
    // Nothing heard from any of the three for 2 min 36 s: the head counts them as quiet, not as working.
    expect(await hasText(ui, 'sessiz')).toBe(true)
    // Unheard for over two minutes, its last step is said as done, never as if it still ran (Canlı rule: truth of state).
    expect(seen).toContain(`${lead('Son adımı')}hero.tsx dosyasını değiştirdi`)
    expect(seen).not.toContain('değiştiriyor')
    expect(seen).not.toContain('Edit')
    // Its facts, each a label with its value: model with thinking level, time, cost, steps.
    for (const fact of [/model\s+Opus 5\.5 · çok derin düşünme/, /süre 2:36/, /maliyet ≈\$0,\d\d/, /adım 1/]) expect(seen).toMatch(fact)
    // Context and tokens wait in the open card's foot (its model, time and cost stay on the row).
    const usage = /hafıza %13 · 129k token/
    expect(seen).not.toMatch(usage)
    expect(seen).not.toContain('xhigh')
    await ui.press({ key: 'open-a1' })
    expect(await text(ui)).toMatch(usage)
    // The group's label is plain, with no count: the head said the counts once. All three went quiet: their group is
    // "Sessiz", never "Çalışıyor".
    expect(await hasText(ui, 'Sessiz')).toBe(true)
    expect(await hasText(ui, 'Çalışıyor')).toBe(false)
    expect(seen).not.toContain('Sessiz · 3')
  })

  test(`${surface}: a drawing that throws leaves the plain list, not a blank tab`, { plugins: [CHATS_BREAKER] }, async ($, on) => {
    const { clock } = await setup($, on, { store: { 'sessions/X0': { project: 'other', title: 'other work', state: 'idle', since: 0, at: 0 } } })
    await threeRunning($)
    await clock.advance(SCAN_MS)
    const seen = await text(await mount($))
    expect(seen).toContain('Panel çizilemedi, düz liste gösteriliyor.')
    expect(seen).toContain('● Build the landing page')
  })

  test(`${surface}: finished rows stay listed under Bitti with their time, never folded away`, async ($, on) => {
    const { clock } = await setup($, on)
    await threeRunning($)
    await clock.advance(61 * SECOND)
    await finish($, 'a1')
    await finish($, 'a2', 'aborted')
    const ui = await mount($)
    expect(await ui.find({ key: 'done' })).toBeUndefined()
    const seen = await text(ui)
    expect(await hasText(ui, 'Bitti')).toBe(true)
    expect(seen).not.toContain('Bitti · 2')
    expect(seen).toContain('Research competitors')
    expect(seen).toContain('Design the graphics')
    expect(seen).toContain('süre 1:01')
    expect(await hasText(ui, 'durduruldu')).toBe(true)
    // Stopped by the person, so "durduruldu", never counted as a failure.
    expect(await hasText(ui, "3 yardımcı ajandan 1'i çalışıyor, 1'i bitti, 1'i durduruldu")).toBe(true)
  })

  test(`${surface}: planned tasks wait under Planlı with their dependencies`, async ($, on) => {
    await setup($, on)
    const tasks = [
      { title: 'Research', tier: 'careful' },
      { title: 'Review the kit', tier: 'heavy', after: [1] },
    ]
    await tool($, { tool: 'mcp__savvy-progress__progress', title: 'Launch kit', tasks, phase: 'delegate' })
    await spawn($, 'Research', 'savvy-careful')
    const ui = await mount($)
    expect(await hasText(ui, 'Planlı')).toBe(true)
    expect(await text(ui)).not.toContain('Planlı · 1')
    expect(await text(ui)).toContain('2. Review the kit')
    expect(await text(ui)).toContain('Opus · çok derin düşünme · 1 sonrası')
    expect(await text(ui)).not.toContain('heavy')
  })

  test(`${surface}: the head says the crew once and what it used, each number with its Turkish word`, async ($, on) => {
    await setup($, on)
    await threeRunning($)
    const ui = await mount($)
    expect(await hasText(ui, '3 yardımcı ajanın hepsi çalışıyor')).toBe(true)
    // Each number a quiet label with its plain value, never one grey string (rule A).
    for (const fact of [/^süre \d+:\d\d$/, /^maliyet ≈\$\d+,\d\d$/, /^token \d+k$/]) expect(await ui.find({ type: 'Text', text: fact })).toBeDefined()
    expect((await ui.find({ key: 'new-task' }))?.props?.label).toBe('＋ Yeni görev')
    // No tiles, no compact strip and its toggle, no level.
    expect(await ui.find({ key: 'compact' })).toBeUndefined()
    const seen = await text(ui)
    for (const gone of ['Daralt', 'Genişlet', 'Sv ', 'Lv ']) expect(seen).not.toContain(gone)
  })

  test(`${surface}: pressing Detay opens its task, its answer and work history; again closes it`, async ($, on) => {
    const { clock } = await setup($, on)
    await threeRunning($)
    await clock.advance(3 * SECOND)
    await tool($, { tool: 'Read', file_path: '/w/site/src/a.ts', agentId: 'a3' })
    await finish($, 'a3')
    const ui = await mount($)
    expect(await text(ui)).not.toContain('Adımlar')
    expect(await text(ui)).toContain(`${lead('Sonuç')}ok`)
    expect(await isShownOpen(ui, false)).toBe(true)

    await ui.press({ key: 'open-a3' })
    const open = await text(ui)
    expect(await isShownOpen(ui, true)).toBe(true)
    expect(open).toContain('Görev')
    expect(open).toContain('do it')
    expect(open).toContain('Adımlar')
    // Each step is its time of day and its plain sentence, the newest first; no tool name as fine print.
    // A step that came back is said in the past.
    expect(open.indexOf('a.ts dosyasını okudu')).toBeLessThan(open.indexOf('hero.tsx dosyasını değiştirdi'))
    expect(open).toMatch(/a\.ts dosyasını okudu\n\d\d:\d\d/)
    expect(open).not.toContain('Read src/a.ts')
    expect(await hasReport(ui, 'ok')).toBe(true)

    await ui.press({ key: 'open-a3' })
    expect(await text(ui)).not.toContain('Adımlar')
    expect(await isShownOpen(ui, false)).toBe(true)
  })

  test(`${surface}: a row says its worker's own step count in words, with no percent`, async ($, on) => {
    await setup($, on)
    await threeRunning($)
    await tool($, { tool: 'mcp__savvy-progress__step', done: 3, total: 5, agentId: 'a2' })
    await finish($, 'a1')
    const seen = await text(await mount($))
    expect(seen).toContain(`${lead('Şimdi')}3/5`)
    expect(seen).not.toContain('%60')
    expect(seen).not.toContain('%100')
    expect(seen).not.toMatch(/~%\d+/)
  })

  test(`${surface}: once the 5h window moved, the head's totals and an open card show each share of it`, async ($, on) => {
    await setup($, on)
    await threeRunning($)
    const pane = await mount($)
    expect(await text(pane)).not.toContain('5 saatlik')
    await measure($, 23.5, 1)
    expect(await text(pane)).toContain('5 saatlik haktan ≈%5,9')
    expect(await text(pane)).not.toContain('5 saatlik hak ≈')
    await pane.press({ key: 'open-a1' })
    expect(await text(pane)).toContain('bu ajanın 5 saatlik haktan payı ≈%2,0')
  })

  test(`${surface}: an open finished row shows its answer and its steps, with no tally of kinds`, async ($, on) => {
    await setup($, on)
    await threeRunning($)
    await tool($, { tool: 'Read', file_path: '/w/site/src/a.ts', agentId: 'a3' })
    await finish($, 'a3')
    const pane = await mount($)
    await pane.press({ key: 'open-a3' })
    const open = await text(pane)
    expect(open).not.toContain('okuma 1')
    expect(open).toContain('Sonuç')
    expect(open).toContain('Adımlar')
    expect(await hasReport(pane, 'ok')).toBe(true)
  })

  test(`${surface}: /agents-info toggles the Ajanlar pane`, async ($: any, on: any) => {
    const { world } = await setup($, on)
    expect((await $.command.run({ command: 'agents-info', args: '' })).text).toBe('Ajanlar paneli açıldı.')
    expect((await $.command.run({ command: 'agents-info', args: '' })).text).toBe('Ajanlar paneli kapandı.')
    expect(world.opened).toEqual(['savvy-agents'])
    expect(world.closed).toEqual(['savvy-agents'])
  })
}

test('the costume says the job a helper was started for; its tier is only the accent on it', async ($, on) => {
  await setup($, on)
  // Research → the detective, design → the painter, build → the engineer.
  await threeRunning($)
  await spawn($, 'Review the auth changes', 'savvy-careful')
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const source = await svgOf(ui)
  for (const costume of ['heavy', 'design', 'careful', 'review']) expect(source).toContain(`class="c-${costume}`)
  // No one wears a thinking level: the low-effort builder is no racer, the medium-effort painter no chef.
  for (const gone of ['light', 'medium']) expect(source).not.toContain(`class="c-${gone}`)
  // The careful tier's amber is on the judge's gavel, and the job is said in words beside each name.
  expect(source).toContain(TIER_COLOR.careful)
  for (const job of ['arama', 'tasarım', 'kod yazımı', 'inceleme']) expect(await ui.find({ type: 'Text', text: `· ${job}` })).toBeDefined()
  // The job word carries no "·" after it: a narrow row wraps the state under it, never leaving a "·" hanging.
  expect(await ui.find({ type: 'Text', text: '· inceleme ·' })).toBeUndefined()
})

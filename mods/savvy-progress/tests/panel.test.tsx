import { expect } from 'claude-code/testing'

import { test, PANE, SECOND, SURFACES, finish, measure, setup, spawn, threeRunning, tool } from './fixtures'

// The Ajanlar panel's parts around and inside the rows, on both surfaces: the head, the rows' names and
// states, talking to an agent and stopping it, the quiet-agent warning.

const MINUTE = 60 * SECOND
const TASKS = [1, 2, 3, 4].map(n => ({ title: `Task ${n}`, tier: 'medium' }))

// Every write of the agent list keeps a2 as the roster adopts a run the spawn gave no agent id: the row keeps the
// tool call's id, the agent id stays its own.
const ADOPTER = {
  name: 'adopter',
  register(on: any) {
    on('state.set', { plugin: 'savvy-progress', key: 'agents' }, async (_: any, e: any, next: any) =>
      next({ ...e, value: (e.value as { id: string }[]).map(a => (a.id === 'a2' ? { ...a, id: 'toolu-a2' } : a)) }))
  },
}

for (const surface of SURFACES) {
  const mount = ($: any) => $.ui.mount({ ...PANE, surface })
  // Every word the person can read: native text and labels, on both surfaces (the drawings carry none).
  const words = async (ui: any) => {
    const texts = (await ui.findAll({ type: 'Text' })).map((t: any) => t.text ?? '')
    const labels = (await ui.findAll({ type: 'Button' })).map((b: any) => b.props?.label ?? '')
    return [...texts, ...labels].join('\n')
  }

  test(`${surface}: the head says the crew once and what it used, with no percent, meter or count`, async ($, on) => {
    await setup($, on)
    await tool($, { tool: 'mcp__savvy-progress__progress', title: 'Launch kit', tasks: TASKS, phase: 'delegate' })
    await spawn($, 'Task 1')
    await spawn($, 'Task 2')
    await finish($, 'a1')
    await tool($, { tool: 'mcp__savvy-progress__progress', done: 1 })
    const ui = await mount($)
    const seen = await words(ui)
    for (const part of ["2 yardımcı ajandan 1'i çalışıyor, 1'i bitti", 'Bu ajanlar: süre ', ' · maliyet ≈$', ' token', 'Planlı', 'Task 3', 'Task 4']) expect(seen).toContain(part)
    for (const gone of ['%25', '1 çalışıyor · 1 bitti', 'Sv ']) expect(seen).not.toContain(gone)
    expect((await ui.find({ key: 'new-task' }))?.props?.label).toBe('＋ Yeni görev')
    // Only crabs are drawn (the two agents', the two planned tasks' dim ones), the running one's live dot and the
    // finished one's tick beside its result, never a header picture.
    if (surface === 'desktop') expect((await ui.findAll({ type: 'Svg' })).map((d: any) => d.props.alt).sort()).toEqual(['Mako · genel iş', 'Pip · genel iş', 'bitti', 'genel iş', 'genel iş', 'çalışıyor'])
    else expect(await ui.findAll({ type: 'Svg' })).toHaveLength(0)
  })

  test(`${surface}: the head guesses nothing: no dash and no share of the 5-hour window until it moved`, async ($, on) => {
    await setup($, on)
    await threeRunning($)
    const ui = await mount($)
    const before = await words(ui)
    expect(before).not.toContain('—')
    expect(before).not.toMatch(/[^~]%0\b/)
    expect(before).not.toContain('5 saatlik haktan')
    await measure($, 23, 1)
    expect(await words(ui)).toMatch(/5 saatlik haktan ≈%\d/)
  })

  test(`${surface}: each row names its crab, its status, its model and its thinking level`, async ($, on) => {
    await setup($, on)
    await threeRunning($)
    await finish($, 'a2')
    const ui = await mount($)
    const seen = await words(ui)
    for (const part of ['Pip', 'Mako', 'Nori', 'çalışıyor', 'bitti', 'Bitti']) expect(seen).toContain(part)
    // The model and how hard it thinks are on the row itself, with no press (owner, 2026-12-05), in plain words.
    for (const part of ['Opus 5.5 · çok derin düşünme', 'az düşünme', 'orta düşünme']) expect(seen).toContain(part)
    expect(seen).not.toContain('xhigh')
    // The open card does not say them a second time.
    await ui.press({ key: 'open-a1' })
    const said = (text: string): number => text.split('Opus 5.5 · çok derin düşünme').length - 1
    expect(said(seen)).toBeGreaterThan(0)
    expect(said(await words(ui))).toBe(said(seen))
  })

  test(`${surface}: an open running card sends a message to that agent and adds it to the conversation`, async ($, on) => {
    const { world } = await setup($, on)
    await threeRunning($)
    const ui = await mount($)
    await ui.press({ key: 'open-a3' })
    expect((await ui.find({ key: 'send-a3' }))?.props?.placeholder).toBe("Nori'ye yaz, Enter gönderir")
    await ui.input({ key: 'send-a3', text: '  look at the footer too  ' })
    expect(world.sent).toHaveLength(1)
    expect(world.sent[0]?.text).toBe('look at the footer too')
    expect(String(world.sent[0]?.to)).toContain('a3')
    expect(world.toasts).toEqual([])
    expect(await words(ui)).toContain('Sen\nlook at the footer too')
  })

  test(`${surface}: an empty message is not sent; an undelivered one says why`, async ($, on) => {
    const { world } = await setup($, on, { undelivered: 'agent gone' })
    await threeRunning($)
    const ui = await mount($)
    await ui.press({ key: 'open-a1' })
    await ui.input({ key: 'send-a1', text: '   ' })
    expect(world.sent).toHaveLength(0)
    await ui.input({ key: 'send-a1', text: 'still there?' })
    expect(world.toasts).toContain('İletilemedi: agent gone')
  })

  test(`${surface}: the stop button names its crab and asks TaskStop for that agent`, async ($, on) => {
    const { world } = await setup($, on)
    await threeRunning($)
    const ui = await mount($)
    await ui.press({ key: 'open-a2' })
    expect((await ui.find({ key: 'stop-a2' }))?.props?.label).toBe("Mako'yu durdur")
    await ui.press({ key: 'stop-a2' })
    expect(world.calls.find(call => call.tool === 'TaskStop')).toMatchObject({ task_id: 'a2' })
    expect(world.toasts).toContain('Durdurma istendi')
  })

  test(`${surface}: a run adopted under its spawn's id is stopped by its agent id`, { plugins: [ADOPTER] }, async ($, on) => {
    const { world } = await setup($, on)
    await threeRunning($)
    const ui = await mount($)
    await ui.press({ key: 'open-toolu-a2' })
    await ui.press({ key: 'stop-toolu-a2' })
    expect(world.calls.find(call => call.tool === 'TaskStop')).toMatchObject({ task_id: 'a2' })
  })


  test(`${surface}: a refused stop says so; a finished row's card has no stop but takes a follow-up`, async ($, on) => {
    const { world } = await setup($, on, { refuse: ['TaskStop'] })
    await threeRunning($)
    await finish($, 'a1')
    const ui = await mount($)
    await ui.press({ key: 'open-a2' })
    await ui.press({ key: 'stop-a2' })
    expect(world.toasts).toContain('Durdurma reddedildi')
    await ui.press({ key: 'open-a1' })
    expect(await ui.find({ key: 'stop-a1' })).toBeUndefined()
    expect((await ui.find({ key: 'send-a1' }))?.props?.placeholder).toBe("Pip'e devam sorusu sor, Enter gönderir")
  })

  test(`${surface}: an agent unheard for 2 minutes says so in the warning colour, loses its live dot and takes the attention line`, async ($, on) => {
    const { clock } = await setup($, on)
    await threeRunning($)
    await clock.advance(MINUTE + 50 * SECOND)
    const ui = await mount($)
    expect(await words(ui)).not.toContain('sessiz')
    await clock.advance(30 * SECOND)
    await tool($, { tool: 'Read', file_path: '/w/a.ts', agentId: 'a2' })
    await tool($, { tool: 'Read', file_path: '/w/b.ts', agentId: 'a3' })
    const seen = await words(ui)
    expect(seen).toContain("Pip 2 dk'dır ses yok")
    expect(seen).not.toContain("Mako 2 dk'dır")
    expect((await ui.findAll({ type: 'Text' })).find((t: any) => t.text === "2 dk'dır ses yok")?.props?.color).toBe('warning')
    // The live dot breathes beside Mako and Nori only.
    if (surface === 'desktop') expect((await ui.findAll({ type: 'Svg' })).filter((d: any) => d.props.alt === 'çalışıyor')).toHaveLength(2)
    expect((await ui.find({ key: 'look-a1' }))?.props?.label).toBe('Bak')
    await ui.press({ key: 'look-a1' })
    expect(await ui.find({ key: 'stop-a1' })).toBeDefined()
  })

  test(`${surface}: a fresh failure takes the attention line, a stop by the person does not`, async ($, on) => {
    await setup($, on)
    await threeRunning($)
    await finish($, 'a1', 'aborted')
    const ui = await mount($)
    expect(await words(ui)).not.toContain('hata verdi')
    await finish($, 'a2', 'error')
    expect(await words(ui)).toContain('Mako başarısız')
  })
}

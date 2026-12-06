import { expect } from 'claude-code/testing'

import { test, BAND, OTHERS, SURFACES, finish, modelStep, prompt, setup, spawn, threeRunning, tool } from './fixtures'

for (const surface of SURFACES) {
  let last: any
  const mount = async ($: any, props = {}) => {
    await last?.unmount()
    last = await $.ui.mount({ ...BAND, surface, props: { ...BAND.props, ...props } })
    return last
  }
  // The desktop says the job in words too: Text, never a drawing.
  const shows = async (ui: any, text: string) => expect(await ui.find({ type: 'Text', text })).toBeDefined()

  test(`${surface}: three running agents read "3 yardımcı ajanın hepsi çalışıyor · —", not 0%`, async ($, on) => {
    last = undefined
    await setup($, on)
    await threeRunning($)
    const ui = await mount($)
    await shows(ui, '3 yardımcı ajanın hepsi çalışıyor')
    if (surface === 'terminal') await shows(ui, '—')
    await shows(ui, 'Research competitors ve 2 iş daha')
    expect(await ui.find({ type: 'Text', text: /%0\b/ })).toBeUndefined()
    // The state already counts the agents: no second count beside the button, whose label stays the same.
    expect(await ui.find({ key: 'savvy-agents-count' })).toBeUndefined()
    expect((await ui.find({ key: 'savvy-agents' }))?.props?.label).toBe('Ajanlar')
  })

  test(`${surface}: finished agents move the count, the last one closes it as Bitti`, async ($, on) => {
    last = undefined
    await setup($, on)
    await threeRunning($)
    await finish($, 'a1')
    // The desktop's one short status counts those at work; the terminal's line says the finished ones too.
    await shows(await mount($), surface === 'terminal' ? "3 yardımcı ajandan 2'si çalışıyor, 1'i bitti" : "3 yardımcı ajandan 2'si çalışıyor")
    await finish($, 'a2')
    await finish($, 'a3', 'error')
    const ui = await mount($)
    await shows(ui, 'Bitti · 1 başarısız')
    // A failure is said in the failure colour, as everywhere else; amber is a warning.
    expect((await ui.findAll({ type: 'Text' })).find((one: any) => String(one.text ?? '').includes('başarısız'))?.props?.color).toBe('error')
    if (surface === 'terminal') await shows(ui, '%100')
  })

  test(`${surface}: the band stacks above the others' rows and yields to a survey`, async ($, on) => {
    last = undefined
    await setup($, on)
    await spawn($, 'Research')
    const ui = await mount($)
    const tree = (await ui.drawn()) as any
    // The engine numbers the ref itself from 2.1.325.
    expect(tree.children.at(-1)).toMatchObject({ type: OTHERS.type })
    // The job's row, the session strip, then theirs.
    expect(tree.children.length).toBe(3)
    const survey = await mount($, { hasSurvey: true })
    expect(await survey.drawn()).toMatchObject({ type: OTHERS.type })
  })

  test(`${surface}: the progress tool still drives the band in Turkish`, async ($, on) => {
    last = undefined
    await setup($, on)
    const tasks = [1, 2, 3, 4].map(n => ({ title: `Task ${n}`, tier: 'medium' }))
    const answer = await tool($, { tool: 'mcp__savvy-progress__progress', title: 'Launch kit', tasks, phase: 'delegate' })
    expect(answer.result).toBe('ok: Görevler 0/4')
    await tool($, { tool: 'mcp__savvy-progress__progress', done: 2 })
    const ui = await mount($)
    await shows(ui, 'Launch kit')
    await shows(ui, 'Görevler 2/4')
    // The desktop says the count in words only: no bare percent beside it.
    if (surface === 'terminal') await shows(ui, '%50')
    else expect(await ui.find({ type: 'Text', text: '%50' })).toBeUndefined()
    await tool($, { tool: 'mcp__savvy-progress__progress', phase: 'review', done: 3 })
    await shows(await mount($), 'Gözden geçirme 3/4')
  })

  test(`${surface}: a step report gives partial credit marked ~`, async ($, on) => {
    last = undefined
    await setup($, on)
    await spawn($, 'One')
    await spawn($, 'Two')
    await tool($, { tool: 'mcp__savvy-progress__step', done: 1, total: 2, note: 'Hero', agentId: 'a1' })
    if (surface === 'terminal') await shows(await mount($), '~%25')
    else await shows(await mount($), "2 yardımcı ajanın hepsi çalışıyor")
  })

  test(`${surface}: the main task list counts when present`, async ($, on) => {
    last = undefined
    await setup($, on)
    await spawn($, 'One')
    for (const subject of ['a', 'b', 'c', 'd']) await tool($, { tool: 'TaskCreate', subject, description: 'x' })
    await tool($, { tool: 'TaskUpdate', taskId: 't1', status: 'completed' })
    await shows(await mount($), 'Görevler 1/4')
  })

  test(`${surface}: a finished job's band stays over a new request until a new job or ✕`, async ($, on) => {
    last = undefined
    await setup($, on)
    await spawn($, 'One')
    await prompt($, 'more', 'task-notification')
    expect(((await (await mount($)).drawn()) as any).children?.length).toBe(3)
    await finish($, 'a1')
    await prompt($, 'next thing')
    await shows(await mount($), 'Bitti')
    await spawn($, 'Two')
    const ui = await mount($)
    await shows(ui, '1 yardımcı ajan çalışıyor')
    await ui.press({ key: 'savvy-dismiss' })
    // ✕ takes the job's row away; the session strip stays above theirs.
    const after = (await (await mount($)).drawn()) as any
    expect(after.children.length).toBe(2)
    expect(after.children.at(-1)).toEqual(OTHERS)
  })

  test(`${surface}: the crew button opens the İlerleme pane`, async ($, on) => {
    last = undefined
    const { world } = await setup($, on)
    await spawn($, 'One')
    await modelStep($, 'a1')
    await (await mount($)).press({ key: 'savvy-agents' })
    expect(world.opened).toEqual(['savvy-agents'])
    // Pressed again while the engine lists it open (the side panel may be folded): it opens again, never closes.
    await (await mount($)).press({ key: 'savvy-agents' })
    expect(world.opened).toEqual(['savvy-agents', 'savvy-agents'])
    expect(world.closed ?? []).toEqual([])
  })
}

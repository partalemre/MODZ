import { expect } from 'claude-code/testing'

import { test, BAND, OTHERS, finish, modelStep, prompt, setup, spawn, threeRunning, tool } from './fixtures'

// The band is the terminal's: the desktop frames anything above the message box, so it draws nothing there (below).
{
  const surface = 'terminal'
  let last: any
  const mount = async ($: any, props = {}) => {
    await last?.unmount()
    last = await $.ui.mount({ ...BAND, surface, props: { ...BAND.props, ...props } })
    return last
  }
  const shows = async (ui: any, text: string) => expect(await ui.find({ type: 'Text', text })).toBeDefined()

  test(`${surface}: three running agents read "3 yardımcı ajanın hepsi çalışıyor · —", not 0%`, async ($, on) => {
    last = undefined
    await setup($, on)
    await threeRunning($)
    const ui = await mount($)
    await shows(ui, '3 yardımcı ajanın hepsi çalışıyor')
    await shows(ui, '—')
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
    // The line says the finished ones too.
    await shows(await mount($), "3 yardımcı ajandan 2'si çalışıyor, 1'i bitti")
    await finish($, 'a2')
    await finish($, 'a3', 'error')
    const ui = await mount($)
    await shows(ui, 'Bitti · 1 başarısız')
    // A failure is said in the failure colour, as everywhere else; amber is a warning.
    expect((await ui.findAll({ type: 'Text' })).find((one: any) => String(one.text ?? '').includes('başarısız'))?.props?.color).toBe('error')
    await shows(ui, '%100')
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
    await shows(ui, '%50')
    await tool($, { tool: 'mcp__savvy-progress__progress', phase: 'review', done: 3 })
    await shows(await mount($), 'Gözden geçirme 3/4')
  })

  test(`${surface}: a step report gives partial credit marked ~`, async ($, on) => {
    last = undefined
    await setup($, on)
    await spawn($, 'One')
    await spawn($, 'Two')
    await tool($, { tool: 'mcp__savvy-progress__step', done: 1, total: 2, note: 'Hero', agentId: 'a1' })
    await shows(await mount($), '~%25')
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

// Stands for the skins mod: it owns `prefs`, whose background is one of three. A stand runs away from this file: all inline.
const SKINS = {
  plugins: [
    {
      name: 'skins',
      register(on: any) {
        on('command.run', { command: 'backdrop' }, async ($: any, e: any) => {
          await $.state.set({ plugin: 'skins', key: 'prefs' }, { sky: e.args === 'sky', world: e.args === 'world' })
          return {}
        })
      },
    },
  ],
}

test('desktop: whatever the background, nothing of this mod stands above the message box, a job running or not', SKINS, async ($, on) => {
  await setup($, on)
  await spawn($, 'Research')
  for (const backdrop of ['none', 'sky', 'world']) {
    await $.command.run({ command: 'backdrop', args: backdrop } as never)
    const ui = await $.ui.mount({ ...BAND, requestId: `band-${backdrop}`, surface: 'desktop' })
    expect((await ui.drawn())?.type, backdrop).toBe(OTHERS.type)
    await ui.unmount()
  }
})

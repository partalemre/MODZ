import { expect } from 'claude-code/testing'

import { test, PANE, SECOND, SURFACES, setup, spawn } from './fixtures'

// The Agents pane and the other chats, as native text on both surfaces: a group at the top only while one of them
// waits on the person, the rest folded at the foot under a press whose label never changes, and nothing at all when
// this is the only chat.

const MINUTE = 60 * SECOND
const NOW = 0
const beat = (project: string, state: string, minutes = 0) => ({ project, title: `${project} work`, state, since: NOW - minutes * MINUTE, at: NOW })
const sessions = (list: [string, string, number?][]) =>
  Object.fromEntries(list.map(([project, state, minutes], i) => [`sessions/X${i}`, beat(project, state, minutes)]))

for (const surface of SURFACES) {
  const mount = ($: any) => $.ui.mount({ ...PANE, surface })
  const seen = async (ui: any) => {
    const words = (await ui.findAll({ type: 'Text' })).map((t: any) => t.text ?? '')
    const labels = (await ui.findAll({ type: 'Button' })).map((b: any) => b.props?.label ?? '')
    return [...words, ...labels].join('\n')
  }

  test(`${surface}: the only chat on the machine shows no other chats at all`, async ($, on) => {
    await setup($, on)
    await spawn($, 'Task 1')
    const all = await seen(await mount($))
    expect(all).not.toContain('Diğer sohbetler')
    expect(all).not.toContain('DİĞER SOHBETLER')
    expect(all).not.toContain('SENİ BEKLİYOR')
  })

  test(`${surface}: a chat that waits gets the card at the top: project, title and how long`, async ($, on) => {
    await setup($, on, { store: sessions([['shop', 'waiting', 3], ['blog', 'idle']]) })
    const ui = await mount($)
    const all = await seen(ui)
    expect(all).toContain('Seni bekliyor')
    expect(all).toContain('shop · shop work · 3 dk bekliyor')
    // The idle one waits folded under its own row, its title out of sight; the count sits beside the press.
    expect(all).not.toContain('blog work')
    expect((await ui.find({ key: 'chats' }))?.props?.label).toBe('Diğer sohbetler')
    expect(all).toContain('▸ 1')
    await ui.press({ key: 'chats' })
    const open = await seen(ui)
    expect(open).toContain('blog · blog work · boşta')
    expect(open).toContain('▾ 1')
    expect((await ui.find({ key: 'chats' }))?.props?.label).toBe('Diğer sohbetler')
  })

  test(`${surface}: the card names three waiting chats and counts the rest`, async ($, on) => {
    const five: [string, string, number][] = ['a', 'b', 'c', 'd', 'e'].map((name, i) => [`p-${name}`, 'waiting', i])
    await setup($, on, { store: sessions(five) })
    const all = await seen(await mount($))
    for (const name of ['p-e', 'p-d', 'p-c']) expect(all).toContain(name)
    expect(all).not.toContain('p-a work')
    expect(all).toContain('+2 daha')
  })

  test(`${surface}: chats that only work or idle get the folded row and no card`, async ($, on) => {
    await setup($, on, { store: sessions([['shop', 'working'], ['blog', 'idle']]) })
    const ui = await mount($)
    const all = await seen(ui)
    expect(all).not.toContain('bekliyor')
    expect(all).not.toContain('Seni bekliyor')
    expect((await ui.find({ key: 'chats' }))?.props?.label).toBe('Diğer sohbetler')
    expect(all).toContain('▸ 2')
    // The working one shows while folded; the idle one waits for the press.
    expect(all).toContain('shop · shop work · çalışıyor')
    expect(all).not.toContain('blog work')
  })

  test(`${surface}: another chat's running agents show under it, and the empty pane says this chat has none`, async ($, on) => {
    const agents = [{ id: 'a1', name: 'Coral', title: 'Write the board lines', startedAt: NOW - 3 * MINUTE, costUsd: 0.28 }]
    await setup($, on, { store: { 'sessions/X0': { ...beat('game', 'idle'), agents } } })
    const all = await seen(await mount($))
    // The group's label carries no count: the lines under it are the count.
    expect(all).toContain('Diğer sohbetlerdeki ajanlar')
    expect(all).not.toContain('Diğer sohbetlerdeki ajanlar ·')
    expect(all).toContain('game · game work')
    expect(all).toContain('Coral · Write the board lines · 3 dk')
    expect(all).toContain('Bu sohbette ajan yok')
    expect(all).not.toContain('Henüz ajan yok')
  })

  test(`${surface}: a malformed or missing agent list from another session is left out`, async ($, on) => {
    await setup($, on, { store: { 'sessions/X0': { ...beat('old', 'working'), agents: [{ id: 1 }, 'x'] }, 'sessions/X1': beat('older', 'working') } })
    const all = await seen(await mount($))
    expect(all).not.toContain('Diğer sohbetlerdeki ajanlar')
    expect(all).toContain('Henüz ajan yok')
  })
}

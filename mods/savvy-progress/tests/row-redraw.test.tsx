import { expect } from 'claude-code/testing'

import { finish, modelStep, setup, test } from './fixtures'

// Every row of a long chat once read where the helpers stand, so each helper's move redrew hundreds of rows through
// every mod's draw (the hooks worker ran past its budget, 2026-12-07). A row without a helper reads nothing that moves.

const PLAIN = 4
const desktop = { plugin: 'savvy-progress', surface: 'desktop' as const }

const toolRow = (id: string, tool = 'Read') => ({
  ...desktop,
  component: 'ToolUse' as const,
  requestId: id,
  props: { tool_use_id: id, tool, input: {}, isRunning: false, isErrored: false, isInterrupted: false },
})
let mounts = 0
const wordsRow = (text: string) => ({ ...desktop, component: 'AssistantMessage' as const, requestId: `${text}#${++mounts}`, props: { text, isFirstOfReply: true } })
const call = (id: string, tool = 'Read') => ({ tool_use_id: id, tool, input: {}, isRunning: false, isErrored: false, isInterrupted: false })
const groupRow = (ids: string[]) => ({ ...desktop, component: 'ToolGroup' as const, requestId: ids.join('+'), props: { calls: ids.map(id => call(id)), isActive: false, isExpanded: false } })

// Each row's draws, by its own key: a call's id, a message's words, a run's ids.
function counting(on: any): Record<string, number> {
  const draws: Record<string, number> = {}
  const count = (key: string) => (draws[key] = (draws[key] ?? 0) + 1)
  on('ui.render', { component: 'ToolUse' }, (_: any, e: any, next: any) => (count(e.props.tool_use_id), next(e)))
  on('ui.render', { component: 'AssistantMessage' }, (_: any, e: any, next: any) => (count(e.props.text), next(e)))
  on('ui.render', { component: 'ToolGroup' }, (_: any, e: any, next: any) => (count(e.props.calls.map((c: any) => c.tool_use_id).join('+')), next(e)))
  return draws
}

const startAgent = ($: any, id: string, description: string) =>
  $.agent.spawn({ prompt: 'do it', description, subagentType: 'Explore', tool_use_id: id } as any)

test('a helper that starts, works, moves down the chat and ends redraws its own rows, never the rows without one', async ($, on) => {
  const draws = counting(on)
  await setup($, on)
  await startAgent($, 'tu-agent', 'Look around')
  const plainIds = Array.from({ length: PLAIN }, (_, i) => `tu-plain-${i}`)
  const plainWords = Array.from({ length: PLAIN }, (_, i) => `Bir önceki adımda ${i}. dosyayı okudum ve sonucu not ettim.`)
  const group = ['tu-g1', 'tu-g2']
  const agentUi = await $.ui.mount(toolRow('tu-agent', 'Agent'))
  const mainUi = await $.ui.mount(toolRow('tu-main'))
  const others = [...plainIds.map(id => toolRow(id)), ...plainWords.map(wordsRow), groupRow(group)]
  const mounted = [agentUi, mainUi]
  for (const row of others) mounted.push(await $.ui.mount(row))
  const plainKeys = [...plainIds, ...plainWords, group.join('+')]
  const seen = (keys: string[]) => keys.map(key => draws[key] ?? 0)
  const [plainBefore, agentBefore] = [seen(plainKeys), seen(['tu-agent'])[0] ?? 0]

  await startAgent($, 'tu-other', 'Second look')
  await modelStep($, 'a1')
  await $.tool.call({ tool: 'Read', file_path: '/w/a.ts', agentId: 'a1' })
  // The main loop's own call: the helpers at work move down to it.
  await $.tool.call({ tool: 'Read', file_path: '/w/b.ts', tool_use_id: 'tu-main' } as any)
  await finish($, 'a1')
  for (const ui of mounted) await ui.drawn()

  // The rows the helpers stand at or left still show it.
  expect(seen(['tu-agent'])[0]).toBeGreaterThan(agentBefore)
  expect(JSON.stringify(await mainUi.drawn())).toContain('"type":"Svg"')
  expect(JSON.stringify(await agentUi.drawn())).toContain('"type":"Svg"')
  expect(seen(plainKeys)).toEqual(plainBefore)
})

test('the main loop\'s reply is where the helpers at work stand, even a row that holds only its last block', async ($, on) => {
  const { world } = await setup($, on)
  await startAgent($, 'tu-agent', 'Look around')
  await modelStep($, 'a1')
  const last = 'Sonuçlar gelince hepsini tek tek kontrol edeceğim.'
  const short = 'Tamam.'
  for (const [answer, row] of [[`Beş ajan çalışıyor.\n\n${last}`, last], [`Bekliyorum.\n\n${short}`, short]] as const) {
    ;(world as any).stepAnswer = answer
    const stream = $.turn.step({ turnId: 'main-1', index: 1, model: 'claude-opus-5-5', messageCount: 1 })
    let step = await stream.next()
    while (step.done !== true) step = await stream.next()
    expect(JSON.stringify(await (await $.ui.mount(wordsRow(row))).drawn())).toContain('"type":"Svg"')
    expect(JSON.stringify(await (await $.ui.mount(wordsRow('Beş ajan çalışıyor.'))).drawn())).not.toContain('"type":"Svg"')
  }
})

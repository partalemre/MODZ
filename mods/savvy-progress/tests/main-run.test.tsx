import { expect } from 'claude-code/testing'

import { sharedOf } from '../hooks/chats'
import { hubCardOf } from '../hooks/hub'
import { setLang } from '../hooks/i18n'
import { QUIET_MS, stuckOf } from '../hooks/insight'
import { mainAwake } from '../hooks/main-run'
import { test, PANE, SECOND, mainEnd, pageText, prompt, setup, spawn, svgOf, tool } from './fixtures'

// The session's own loop as a row of the panel: in a desktop chat most work has no subagent, and the panel used
// to show none of it.

const mount = ($: any) => $.ui.mount({ ...PANE, surface: 'terminal' })
const text = pageText

// One model request of the main loop: no agentId names it.
async function mainStep($: any, index = 0) {
  const stream = $.turn.step({ turnId: 'main-1', index, model: 'claude-opus-5-5', messageCount: 1 })
  let step = await stream.next()
  while (step.done !== true) step = await stream.next()
}

test('the main loop is a row: named for what it is, titled by the request, its calls in plain words', async ($, on) => {
  await setup($, on)
  await prompt($, 'Fix the login bug\nand add a test')
  await mainStep($)
  await tool($, { tool: 'Bash', command: 'cd /w && npm test' })
  const ui = await mount($)
  const seen = await text(ui)
  expect(seen).toContain('Ana oturum')
  expect(seen).toContain('Fix the login bug')
  expect(seen).not.toContain('and add a test')
  expect(seen).toContain('Şimdi: Testleri çalıştırıyor')
  // The head says Claude works alone: the session's own loop is never counted as a helper.
  expect(seen).toContain('Claude bu işi kendisi yapıyor, yardımcı ajan yok')
  expect(seen).not.toContain('1 ajan')

  await ui.press({ key: 'open-main' })
  const open = await text(ui)
  expect(open).toContain('Adımlar')
  // A step that came back is said in the past.
  expect(open).toContain('Testleri çalıştırdı')
  // It is talked to in the chat and stopped there: its card offers neither.
  expect(await ui.find({ key: 'stop-main' })).toBeUndefined()
  expect(await ui.find({ key: 'send-main' })).toBeUndefined()

  await mainEnd($)
  const ended = await text(ui)
  expect(ended).not.toContain('Claude bu işi kendisi yapıyor')
  expect(ended).toContain('Bu sohbette yardımcı ajan yok')
})

test('without a model request of its own the main loop has no row, and a slash command names none', async ($, on) => {
  await setup($, on)
  await tool($, { tool: 'Read', file_path: '/w/a.ts' })
  const ui = await mount($)
  expect(await text(ui)).not.toContain('Ana oturum')

  await prompt($, '/agents-info')
  await mainStep($)
  expect(await text(ui)).toContain('Bu sohbetteki iş')
})

test('a new request starts the row over; a turn that woke on a background notice keeps it', async ($, on) => {
  const { clock } = await setup($, on)
  await prompt($, 'First job')
  await mainStep($)
  await tool($, { tool: 'Read', file_path: '/w/a.ts' })
  await mainEnd($)
  await clock.advance(5 * SECOND)

  await prompt($, 'a task finished', 'task-notification')
  await mainStep($)
  const ui = await mount($)
  await ui.press({ key: 'open-main' })
  expect(await text(ui)).toContain('First job')
  expect(await text(ui)).toContain('Adımlar')

  await mainEnd($)
  await prompt($, 'Second job')
  await mainStep($)
  const again = await text(ui)
  expect(again).toContain('Second job')
  expect(again).not.toContain('First job')
  expect(again).not.toContain('Adımlar')
})

test('a subagent keeps its own row beside the main loop, and its calls stay its own', async ($, on) => {
  await setup($, on)
  await prompt($, 'Ship it')
  await mainStep($)
  await spawn($, 'Survey the tests')
  await tool($, { tool: 'Grep', pattern: 'launch', agentId: 'a1' })
  const ui = await mount($)
  const seen = await text(ui)
  // Two rows run, one helper is counted: the session's own loop is Claude itself.
  expect(seen).toContain('1 yardımcı ajan çalışıyor')
  expect(seen).toContain('Şimdi: Dosyaların içinde “launch” arıyor')
  // The main loop's row comes first, each row with its own press.
  expect(seen.indexOf('Ship it')).toBeLessThan(seen.indexOf('Survey the tests'))
  expect(seen.indexOf('Ana oturum')).toBeLessThan(seen.indexOf('Survey the tests'))
  expect(await ui.find({ key: 'open-main' })).toBeDefined()
  expect(await ui.find({ key: 'open-a1' })).toBeDefined()
})

test('the main loop is not crew: the hub counts no agent for it, other chats do not hear of it, and its quiet is not trouble', () => {
  setLang('tr')
  const [main] = mainAwake([], { title: 'Fix the login bug', at: 0 })
  if (!main) throw new Error('no main row')
  const busy = { ...main, lastTool: 'Bash', lastPlain: 'Testleri çalıştırıyor' }
  const card = hubCardOf({ flow: null, agents: [busy], job: null, tasks: [], chats: [] })
  // What this chat does now leads the hub's Now area, in plain words.
  expect(card.live?.lines[0]?.label).toBe('Ana oturum: Testleri çalıştırıyor')
  expect(card.tone).toBe('live')
  expect(card.detail).toBe('')
  expect(sharedOf([busy])).toEqual([])
  expect(stuckOf(busy, QUIET_MS * 3)).toBeNull()
})

test('the main loop changes costume with its work: plain at first, a glance changes nothing, helpers put the cap on', async ($, on) => {
  await setup($, on)
  await prompt($, 'Make the header sticky')
  await mainStep($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const worn = async () => /class="c-([a-z]+)/.exec(await svgOf(ui))?.[1]
  expect(await worn()).toBe('other')
  await tool($, { tool: 'Edit', file_path: '/w/src/header.ts', old_string: 'a', new_string: 'b' })
  await tool($, { tool: 'Edit', file_path: '/w/src/nav.ts', old_string: 'a', new_string: 'b' })
  expect(await worn()).toBe('careful')
  // One look at a file is no change of job.
  await tool($, { tool: 'Read', file_path: '/w/src/nav.ts' })
  expect(await worn()).toBe('careful')
  expect(await pageText(ui)).toContain('kod yazımı')
  // Starting a helper is: the loop now waits on it.
  await spawn($, 'Check the header on mobile')
  await tool($, { tool: 'Agent', description: 'Check the header on mobile', prompt: 'do it' })
  expect(await worn()).toBe('lead')
  // A new request starts undressed again.
  await mainEnd($)
  await prompt($, 'Now the footer')
  await mainStep($)
  expect(await worn()).toBe('other')
})

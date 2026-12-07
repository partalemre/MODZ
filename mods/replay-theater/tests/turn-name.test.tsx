// A turn the app started is named plainly on the replay, never quoted as the engine's markup (kit/turn-name.ts);
// with the hub on, the page says its own name beside the way back.
import { expect, test } from 'claude-code/testing'

import { newWorld, paneOf, replayCommand, setup, shownText } from './fixtures'
import { turnTitle } from '../hooks/lists-svg'
import { setLang } from '../hooks/lang'

const HELPER = '<task-notification>\n<task-id>a1</task-id>\n<status>completed</status>\n<summary>Agent "Köy adları dalının denetimi" finished</summary>\n</task-notification>'

test('the replay of a turn a finished helper started names it plainly', async ($: any, on: any) => {
  const clock = await setup($, on, newWorld())
  await $.turn.start({ text: HELPER, turnId: 't1' })
  await $.tool.call({ tool: 'Edit', file_path: '/w/README.md', old_string: 'greet', new_string: 'welcome' })
  await $.turn.complete({ answer: 'Done.', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })
  await replayCommand($, clock, '')
  const shown = await shownText(await $.ui.mount(paneOf('desktop')))

  expect(shown).toContain('Yardımcı bitti: Köy adları dalının denetimi')
  expect(shown).not.toContain('task-notification')
})

test('a past turn kept with markup is listed by its plain name, unquoted; a person\'s words stay quoted', () => {
  const row = { n: 1, id: 'x', ask: '<task-notification>', at: 0, edits: 1, files: 1 }
  setLang('tr')
  expect(turnTitle(row)).toBe('Otomatik tur')
  setLang('en')
  expect(turnTitle({ ...row, ask: '<div> is misaligned' })).toBe('“<div> is misaligned”')
})

// Stands for the MODZ hub switching itself on.
const modz = {
  name: 'modz',
  register(on: any) {
    on('command.run', { command: 'hub-on' }, async ($: any) => {
      await $.state.set({ plugin: 'modz', key: 'isOn' }, true)

      return {}
    })
  },
}

test('with the hub on, the page says its name beside the way back', { plugins: [modz] }, async ($: any, on: any) => {
  const clock = await setup($, on, newWorld())
  await $.command.run({ command: 'hub-on', args: '' })
  await $.turn.start({ text: 'greet adını welcome yap', turnId: 't1' })
  await $.tool.call({ tool: 'Edit', file_path: '/w/README.md', old_string: 'greet', new_string: 'welcome' })
  await $.turn.complete({ answer: 'Done.', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })
  await replayCommand($, clock, '')
  const drawn = JSON.stringify(await (await $.ui.mount(paneOf('desktop'))).drawn())

  expect(drawn).toMatch(/"‹ modz"[^\]]*"children":\["Son turu izle"\]/)
})

test('in the terminal with the hub on, the empty page says its name once', { plugins: [modz] }, async ($: any, on: any) => {
  const clock = await setup($, on, newWorld())
  await $.command.run({ command: 'hub-on', args: '' })
  await replayCommand($, clock, '')
  const drawn = JSON.stringify(await (await $.ui.mount(paneOf('terminal'))).drawn())

  expect(drawn.split('Son turu izle').length - 1).toBe(1)
})

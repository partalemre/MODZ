// A turn the app started (a helper or a background command finished, a notice, a slash command) is named in plain
// words, never by the engine's markup; a person's own words stay as they are (kit/turn-name.ts, DESIGN.md §10).
import { expect, test } from 'claude-code/testing'

import { isMachineText, turnName } from '../hooks/kit/turn-name'
import { setLang } from '../hooks/lang'
import { questionOf, rowWords } from '../hooks/pane'
import { armTurn, turn } from '../hooks/turn'

const HELPER = '<task-notification>\n<task-id>a1</task-id>\n<status>completed</status>\n<summary>Agent "Köy adları dalının denetimi" finished</summary>\n</task-notification>'
const JOB = '<task-notification>\n<task-id>b2</task-id>\n<status>completed</status>\n<summary>Background command "Kalan altı modu sırayla iki motorda denetle" completed (exit code 0)</summary>\n</task-notification>'
const JOB_FAILED = JOB.replace('(exit code 0)', '(exit code 1)')
const HELPER_FAILED = HELPER.replace('" finished', '" failed').replace('completed</status>', 'failed</status>')
const NOTICE = `[SYSTEM NOTIFICATION - NOT USER INPUT] A helper finished.\n${HELPER}`
const SLASH = '<command-name>/skin</command-name>\n<command-message>skin</command-message>\n<command-args>dark</command-args>'

test('a finished helper and a background command are named by what they did, in both languages', () => {
  expect(turnName(HELPER, 'tr')).toBe('Yardımcı bitti: Köy adları dalının denetimi')
  expect(turnName(HELPER, 'en')).toBe('Helper finished: Köy adları dalının denetimi')
  expect(turnName(JOB, 'tr')).toBe('Arka plan işi bitti: Kalan altı modu sırayla iki motorda denetle')
  expect(turnName(JOB, 'en')).toBe('Background job finished: Kalan altı modu sırayla iki motorda denetle')
  expect(turnName(JOB_FAILED, 'tr')).toBe('Arka plan işi başarısız oldu: Kalan altı modu sırayla iki motorda denetle')
  expect(turnName(JOB_FAILED, 'en')).toBe('Background job failed: Kalan altı modu sırayla iki motorda denetle')
  expect(turnName(HELPER_FAILED, 'tr')).toBe('Yardımcı başarısız oldu: Köy adları dalının denetimi')
  expect(turnName(NOTICE, 'tr')).toBe('Yardımcı bitti: Köy adları dalının denetimi')
})

test('a slash command reads as the command, anything else the app wrote as an automatic turn', () => {
  expect(turnName(SLASH, 'tr')).toBe('/skin komutu')
  expect(turnName(SLASH, 'en')).toBe('/skin command')
  for (const text of ['<system-reminder>x</system-reminder>', '<ci-monitor-event>run 4 passed</ci-monitor-event>', '<side-sessions-event>…</side-sessions-event>', '<scheduled-task>check</scheduled-task>', '[SYSTEM NOTIFICATION - NOT USER INPUT] something']) {
    expect(turnName(text, 'tr')).toBe('Otomatik tur')
    expect(turnName(text, 'en')).toBe('Automatic turn')
  }
})

test('a row kept with only the first line of the markup still reads plainly, never with angle brackets', () => {
  for (const kept of ['<task-notification>', '<task-notif…', '[SYSTEM NOTIFICATION - NOT USER INPUT]']) expect(turnName(kept, 'tr')).toBe('Otomatik tur')
  expect(turnName('<command-name>/skin</command-name>', 'tr')).toBe('/skin komutu')
})

test('a person’s own words stay theirs, even with a "<" in them, and a plain name is named the same again', () => {
  for (const own of ['<div> is misaligned, fix it', 'a < b ise ne olur?', 'fix login', '<b>kalın</b> yazı neden çıkmıyor', '<router-link> is broken', '<my-widget> görünmüyor, neden?']) {
    expect(isMachineText(own)).toBe(false)
    expect(turnName(own, 'tr')).toBe(own)
  }
  expect(turnName('Yardımcı bitti: Köy adları dalının denetimi', 'tr')).toBe('Yardımcı bitti: Köy adları dalının denetimi')
})

test('the Restore points rows name machine turns plainly, both newly saved and kept from before', () => {
  setLang('tr')
  armTurn(HELPER)
  expect(turn.label).toBe('Yardımcı bitti: Köy adları dalının denetimi')
  const kept = { ref: 'refs/checkpoints/k/s/2', commit: 'c2', at: 0, label: '<task-notification>' }
  expect(rowWords(kept, { [kept.ref]: { turn: 19 } })).toEqual({ lead: 'Otomatik tur', kind: 'Tur 19' })
  const pending = { entry: kept, turn: null, restore: 0, remove: 0, commits: 0, isIndexMoved: false } as unknown as Parameters<typeof questionOf>[0]
  expect(questionOf(pending)).not.toContain('<')
  setLang('en')
  expect(rowWords(kept, { [kept.ref]: { turn: 19 } })).toEqual({ lead: 'Automatic turn', kind: 'Turn 19' })
})

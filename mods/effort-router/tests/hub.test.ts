import { expect, test } from 'claude-code/testing'

import { setLang } from '../hooks/kit/lang'
import { HUB_DETAIL_MAX, hubOf, snippetOf } from '../hooks/turns'
import { begin, spy, stateOf, step, stub, turn, worldOf } from './stubs'

// The hub's row: a card that names itself (the hub does not know this mod), a measured detail ≤40 chars,
// written only when what it shows changes.
const row = (turnId: string, sent: unknown) => ({ turnId, at: 0, snippet: '', cls: null, asked: sent, sent, model: 'claude-opus-5-5' }) as any

test('the card names its own row and counts the effort of the last five turns', { plugins: [spy] }, async ($: any, on: any) => {
  stub(on, worldOf())
  await begin($)
  expect(await stateOf($, 'hub')).toMatchObject({ pane: 'effort', detail: '', tone: 'idle', title: 'Thinking level', icon: 'bolt', section: 'meter' })

  const efforts = ['low', 'high', 'low', 'high', 'high', 'medium']
  for (const [i, effort] of efforts.entries()) await turn($, { text: `Prompt ${i}`, turnId: `t${i}`, effort })
  const card = await stateOf($, 'hub')
  expect(card.detail).toBe('medium thinking · 1 of the last 5')
  expect(card.detail.length).toBeLessThanOrEqual(HUB_DETAIL_MAX)

  await step($, { turnId: 't5', effort: 'medium', index: 1 })
  expect((await stateOf($, 'hub')).at).toBe(card.at)
})

test('Turkish: the card and its detail in Turkish', { plugins: [spy] }, async ($: any, on: any) => {
  stub(on, worldOf({ env: { MODZ_LANG: 'tr' } }))
  await begin($)
  await turn($, { text: 'Yardımcıyı yeniden adlandır', turnId: 't1', effort: 'high' })
  expect(await stateOf($, 'hub')).toMatchObject({ title: 'Düşünme düzeyi', hint: 'Claude her turda ne kadar düşündü, hangi model', detail: 'derin düşünme' })
})

test('off says so on the hub', { options: { mode: 'off' }, plugins: [spy] }, async ($: any, on: any) => {
  stub(on, worldOf())
  await begin($)
  expect((await stateOf($, 'hub')).detail).toBe('off')
})

test('the detail names the newest level and how often the last turns went at it, in 40 chars at most', () => {
  setLang('en')
  const turns = [row('a', 'high'), row('b', 'medium'), row('c', 'high'), row('d', 'low'), row('e', 'high')]
  expect(hubOf(turns, 'show').detail).toBe('deep thinking · 3 of the last 5')
  setLang('tr')
  expect(hubOf(turns, 'show').detail).toBe('derin düşünme · son 5 turda 3 kez')
  const long = hubOf([row('a', 'xhigh'), row('b', 'max')], 'show').detail
  expect(long.length).toBeLessThanOrEqual(HUB_DETAIL_MAX)
  setLang('en')
  expect(hubOf([], 'auto')).toEqual({ detail: '', tone: 'idle' })
})

test('a snippet is the first line, masked and at most 40 chars', () => {
  expect(snippetOf('\n  Fix the login bug\nsecond line')).toBe('Fix the login bug')
  expect([...snippetOf('a'.repeat(10) + ' ' + 'word '.repeat(20))].length).toBeLessThanOrEqual(40)
  expect(snippetOf('Add a retry with backoff to the fetch call in the client')).toBe('Add a retry with backoff to the fetch…')
  expect(snippetOf('set GITHUB_TOKEN=ghp_abcdef')).toBe('set GITHUB_TOKEN=****')
})

// The row keeps its own length cut (40 characters).
test('a turn the app started is listed by its plain name; a row kept with its markup reads plainly too', () => {
  setLang('tr')
  expect(snippetOf('<task-notification>\n<summary>Background command "Testleri çalıştır" completed (exit code 1)</summary>\n</task-notification>')).toBe('Arka plan işi başarısız oldu: Testleri…')
  expect(snippetOf('<command-name>/skin</command-name>')).toBe('/skin komutu')
  setLang('en')
  expect(snippetOf('<task-notification>')).toBe('Automatic turn')
  expect(snippetOf('<div> is misaligned')).toBe('<div> is misaligned')
})

import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { findingOf } from '../hooks/finding'

// What a finished row says it found: the report's first two sentences, its markdown marks taken off.

test('a report reads as its first two sentences, the heading and marks gone', () => {
  const report = '## Sonuç\n\n**Üç dosya** bozuktu. `parse.ts` içindeki [hata](https://x.y/z) düzeldi.\n- Testler geçti. Bu cümle görünmez.'
  expect(findingOf(report)).toBe('Üç dosya bozuktu. parse.ts içindeki hata düzeldi.')
})

test('list marks and quotes go, their words stay', () => {
  expect(findingOf('> Alıntı burada.\n1. İlk madde.\n* ikinci madde')).toBe('Alıntı burada. İlk madde.')
})

test('a short report with no sentence end is kept whole; none reads empty', () => {
  expect(findingOf('ok')).toBe('ok')
  expect(findingOf(undefined)).toBe('')
  expect(findingOf('# Yalnız başlık')).toBe('')
})

test('one very long sentence is cut at a word, with …', () => {
  const words = Array.from({ length: 80 }, (_, i) => `kelime${i}`)
  const said = findingOf(`${words.join(' ')}.`)
  expect(said.endsWith('…')).toBe(true)
  expect(said.length).toBeLessThanOrEqual(281)
  const kept = said.slice(0, -1).split(' ')
  expect(kept).toEqual(words.slice(0, kept.length))
})

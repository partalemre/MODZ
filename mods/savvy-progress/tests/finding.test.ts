import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { breakable, briefFold, findingOf, reportFold } from '../hooks/finding'

// What a finished row says it found: the report's first sentence, its markdown marks taken off, its paths by name.

test('a report reads as its first sentence, the heading and marks gone', () => {
  const report = '## Sonuç\n\n**Üç dosya** `parse.ts` içinde bozuktu. [Hata](https://x.y/z) düzeldi.\n- Testler geçti.'
  expect(findingOf(report)).toBe('Üç dosya parse.ts içinde bozuktu.')
})

test('a path in the first sentence is said by its file name, so the row never runs past the pane', () => {
  expect(findingOf('Raporu /Users/me/Projects/AjanEkibi/kanit/modz-tasarım-rapor.md dosyasına yazdım. Başka bir şey yok.'))
    .toBe('Raporu modz-tasarım-rapor.md dosyasına yazdım.')
  expect(findingOf('Değişiklik mods/savvy-progress/hooks/rows.tsx içinde.')).toBe('Değişiklik rows.tsx içinde.')
  // An address, a date and a list of words are no paths: they stay as written.
  expect(findingOf('İstek https://github.com/x/MODZ/pull/109 açıldı.')).toBe('İstek https://github.com/x/MODZ/pull/109 açıldı.')
  expect(findingOf('Diller tr/en/ru, tarih 05/12/2026.')).toBe('Diller tr/en/ru, tarih 05/12/2026.')
  // Seen in the app: a report that opened on a bold numbered item was summed up as "1.".
  expect(findingOf('## Bulgular\n\n**1. Tasarım belgesi okundu: sade söz kuralı duruyor.**\nGerisi ayrıntı.')).toBe('Tasarım belgesi okundu: sade söz kuralı duruyor.')
})

test('list marks and quotes go, their words stay', () => {
  expect(findingOf('> Alıntı burada.\n1. İlk madde.\n* ikinci madde')).toBe('Alıntı burada.')
  expect(findingOf('1. İlk madde.')).toBe('İlk madde.')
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
  expect(said.length).toBeLessThanOrEqual(201)
  const kept = said.slice(0, -1).split(' ')
  expect(kept).toEqual(words.slice(0, kept.length))
})

test('a very long run with no space gets a break chance after each slash and comma; words stay as they were', () => {
  const list = 'mods/modz/hooks/{pages/*,now.ts,now-pane.tsx,first-run.tsx}'
  expect(breakable(list).replaceAll('\u200B', '')).toBe(list)
  expect(breakable(list)).toContain('hooks/\u200B')
  expect(breakable('a short/path stays')).toBe('a short/path stays')
})

test('a task folds to its first three lines; a short one does not fold', () => {
  expect(briefFold('Bir.\nİki.')).toEqual({ text: 'Bir.\nİki.', isFolded: false })
  expect(briefFold('Bir.\nİki.\nÜç.\nDört.')).toEqual({ text: 'Bir.\nİki.\nÜç.', isFolded: true })
  const long = briefFold(`${'Uzun bir cümle burada duruyor. '.repeat(12)}`)
  expect(long.isFolded).toBe(true)
  expect(long.text.endsWith('.')).toBe(true)
})

test('a report folds at whole blocks, never inside a fence', () => {
  const fence = '```\na\n\nb\n```'
  const report = ['İlk paragraf.', fence, '- bir\n- iki', 'Son paragraf.'].join('\n\n')
  const fold = reportFold(report)
  expect(fold.isFolded).toBe(true)
  expect(fold.text).toBe(['İlk paragraf.', fence, '- bir\n- iki'].join('\n\n'))
  expect(reportFold('Kısa.')).toEqual({ text: 'Kısa.', isFolded: false })
})

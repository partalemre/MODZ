import { expect, test } from 'claude-code/testing'

import { MAX_PROMPT, hasTrigger, standingExcerpt } from '../hooks/register'
import { CORRECTIONS, ORDINARY } from './fixtures/prompts'

// Made-up prompts, not real history: the shapes a working day brings. Ordinary ones are tasks, questions and
// reports that use the old trigger words ("use", "not", "no", "should", "lütfen", "hepsini") without correcting Claude.
const fired = (list: readonly string[]) => list.filter(hasTrigger)

test('every made-up correction or standing preference reaches the model', () => {
  expect(CORRECTIONS.filter(t => !hasTrigger(t))).toEqual([])
})

test('ordinary prompts mostly stay off the model: at most 1 in 20 fires', () => {
  // Measured on this set: the old word list fired on 18 of 42 ordinary prompts (43%) and missed 8 of 35 corrections.
  expect(fired(ORDINARY).length / ORDINARY.length).toBeLessThanOrEqual(0.05)
})

test('"hep" is a whole word: "hepsini" is no trigger', () => {
  expect(hasTrigger('hepsini tek tek kontrol et')).toBe(false)
  expect(hasTrigger('hep böyle yapıyorsun, testleri unutuyorsun')).toBe(true)
})

// Task sentences with no standing marker, long enough that any message built from them is over MAX_PROMPT.
const TASK = 'Bu dosyadaki tabloyu güncelle ve sonucu kısa bir notla anlat. '.repeat(12)
const RULE = 'Bundan sonra commit mesajlarını İngilizce yaz.'

test('standingExcerpt finds the marker at the start, in the middle and at the end of a long message', () => {
  const atStart = standingExcerpt(`${RULE} ${TASK}`)
  expect(atStart.startsWith(RULE)).toBe(true)
  const inMiddle = standingExcerpt(`${TASK}${RULE} ${TASK}`)
  expect(inMiddle).toContain(RULE)
  const atEnd = standingExcerpt(`${TASK}Hep böyle olsun.`)
  expect(atEnd.endsWith('Hep böyle olsun.')).toBe(true)
  for (const got of [atStart, inMiddle, atEnd]) expect(got.length).toBeLessThanOrEqual(MAX_PROMPT)
})

test('standingExcerpt is empty without a marker', () => {
  expect(standingExcerpt(`${TASK}${TASK}`)).toBe('')
  expect(standingExcerpt(`${TASK}hepsini tek tek kontrol et.`)).toBe('')
})

test('standingExcerpt reads upper-case Turkish markers', () => {
  expect(standingExcerpt(`${TASK}BUNDAN SONRA TESTLERİ ÇALIŞTIR. ${TASK}`)).toContain('BUNDAN SONRA TESTLERİ ÇALIŞTIR.')
  expect(standingExcerpt(`${TASK}HİÇBİR ZAMAN main dalına yazma. ${TASK}`)).toContain('HİÇBİR ZAMAN main dalına yazma.')
  expect(standingExcerpt(`${TASK}IN THE FUTURE ask before deleting. ${TASK}`)).toContain('IN THE FUTURE ask before deleting.')
})

test('a sentence longer than MAX_PROMPT is cut around its marker at word edges', () => {
  const text = `${'kelime '.repeat(200)}bundan sonra ${'parça '.repeat(200)}`
  const got = standingExcerpt(text)
  expect(got.length).toBeLessThanOrEqual(MAX_PROMPT)
  expect(got).toContain('bundan sonra')
  expect(text.includes(got)).toBe(true)
  expect(got.split(/\s+/).filter(word => !['kelime', 'bundan', 'sonra', 'parça'].includes(word))).toEqual([])
})

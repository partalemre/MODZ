// `/modz check`: each question the mods ask the engine, with its answer or why none came.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { checkText, drawsProbe, type CheckFacts } from '../hooks/check'
import { waitAfter } from '../hooks/faults'
import { setLang } from '../hooks/kit/lang'
import { faultsIn } from '../hooks/press-log'

const ok = (said: string) => ({ isOk: true, said })
const FACTS: CheckFacts = { version: ok('2.1.317'), surfaces: ok('desktop'), cost: ok('$0.42'), model: ok('haiku'), draws: ok('none failed'), system: 'Windows', mods: ['modz', 'savvy-progress'] }

test('every answer is a ticked line, and the text says nothing is wrong', () => {
  setLang('en')
  const text = checkText(FACTS)

  expect(text).toContain('✓ Claude Code version: 2.1.317')
  expect(text).toContain('Mods on: modz, savvy-progress')
  expect(text).toContain('Everything answered')
  expect(text).not.toContain('✗')
})

test('a question with no answer is crossed and named as the reason for a zero', () => {
  setLang('tr')
  const text = checkText({ ...FACTS, cost: { isOk: false, said: 'henüz okuma yok' }, mods: [] })

  expect(text).toContain('✗ Maliyet okuması: henüz okuma yok')
  expect(text).toContain('Açık modlar: yok')
  expect(text).toContain('✗ işaretli satırlar')
  setLang('en')
})

test('the failed drawings of the week are read from the record, whichever session wrote them', () => {
  const now = Date.parse('2027-01-08T12:00:00.000Z')
  const record = [
    '2026-12-20T10:00:00.000Z draw hub failed: too old #aaaa',
    '2027-01-08T09:00:00.000Z engine up #aaaa',
    '2027-01-08T10:00:00.000Z modz open-plan @Pane failed: a press, not a drawing #aaaa',
    '2027-01-08T11:00:00.000Z draw usage failed: timeout after 5 s #bbbb',
    '2027-01-08T11:56:00.000Z draw hub failed: x is null #cccc',
    'not a line of ours',
  ].join('\n')
  const faults = faultsIn(record, now)

  expect(faults.map(fault => [fault.what, fault.reason])).toEqual([['usage', 'timeout after 5 s'], ['hub', 'x is null']])
  setLang('en')
  expect(drawsProbe(faults, now)).toEqual({ isOk: false, said: '2 failed, the last 4m ago (hub: x is null)' })
  expect(drawsProbe([], now)).toEqual({ isOk: true, said: 'none failed' })
})

test('a failed drawing is tried again after longer and longer waits, then left alone', () => {
  const waits = [0, 1, 2, 3].map(waitAfter)
  expect(waits[0]).toBeLessThan(waits[1] as number)
  expect(waits[1]).toBeLessThan(waits[2] as number)
  expect(waits[3]).toBeNull()
})

import { expect, test } from 'claude-code/testing'

import { setLang } from '../hooks/lang'
import { paceOf } from '../hooks/pace'
import { allowanceOf } from '../hooks/pace-section'
import { MS_PER_HOUR, PANE, start, stubSession, USAGE } from './stubs'

// The pane says only what it knows: an old percent after its window refilled, a pace's missing reason, and
// "no allowance" before anything was measured would each tell the person something false.

const textOf = async (ui: any): Promise<string> => JSON.stringify(await ui.drawn())
const RED = { ...USAGE, rateLimits: [{ kind: 'five_hour', percentUsed: 97, resetsAt: new Date(MS_PER_HOUR).toISOString() }] }

for (const surface of ['terminal', 'desktop'] as const) {
  test(`a window past its reset shows "refilled", not its old red percent (${surface})`, async ($, on) => {
    const clock = stubSession(on, RED)
    await start($, surface)
    const before = await $.ui.mount({ ...PANE, surface })
    // The desktop draws what is left, the terminal what is used.
    const old = surface === 'desktop' ? '%3 kaldı' : '%97'
    expect(await textOf(before)).toContain(old)
    await before.unmount()
    await clock.advance(MS_PER_HOUR + 60_000)
    const after = await textOf(await $.ui.mount({ ...PANE, surface }))
    expect(after).not.toContain(old)
    expect(after).toContain('sıfırlandı')
  })
}

const gauge = (id: string) => ({ id, percent: 10, resetsAt: new Date(MS_PER_HOUR).toISOString() })

test('with no pace yet the verdict says what is left, and the details why, not always "too few measurements"', () => {
  setLang('tr')
  const say = (pace: any) => allowanceOf({ paces: [pace], shares: [], nowMs: 0 })
  expect(say({ gauge: gauge('five_hour'), readings: 1, perHour: null, fullAt: null })).toMatchObject({ verdict: '5 saatlik haktan %90 kaldı', details: [expect.stringContaining('ölçüm az'), expect.anything()] })
  expect(say({ gauge: gauge('five_hour'), readings: 4, perHour: null, fullAt: null })).toMatchObject({ details: [expect.stringContaining('dakikayı bulmadı'), expect.anything()] })
  expect(say({ gauge: gauge('seven_day'), readings: 9, perHour: null, fullAt: null })).toMatchObject({ verdict: 'Haftalık haktan %90 kaldı', details: [expect.stringContaining('Hafta yeni başladı'), expect.anything()] })
})

test('before anything is measured the pane does not also say the account has no allowance', async ($, on) => {
  stubSession(on, { startedAt: 0, context: null, rateLimits: [] })
  await start($, 'desktop')
  const text = await textOf(await $.ui.mount({ ...PANE, surface: 'desktop' }))
  expect(text).toContain('Henüz ölçüm yok')
  expect(text).not.toContain('kullanım hakkı yok')
})

test('a refilled window has no pace from the readings of the window before', () => {
  const usage: any = { gauges: [{ id: 'five_hour', percent: 97, resetsAt: new Date(MS_PER_HOUR).toISOString() }], context: null, costUsd: null }
  const history: any = [10, 20, 30, 40].map(minute => ({ t: minute * 60_000, gauges: { five_hour: 60 + minute } }))
  expect(paceOf({ usage, history, nowMs: MS_PER_HOUR + 60_000 })).toEqual({ gauge: usage.gauges[0], readings: 0, perHour: null, fullAt: null })
})

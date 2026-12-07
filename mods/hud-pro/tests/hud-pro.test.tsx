import { expect, test } from 'claude-code/testing'

import { compact, costText, filledCells, paceOf, toneOf, untilReset } from '../hooks/format'
import { hubOf, isOwnOpen } from '../hooks/hub'
import { setLang } from '../hooks/lang'
import { ALWAYS, BAND, MS_PER_HOUR, PANE, USAGE, compactions, opens, start, stubSession, toasts, memoryAt } from './stubs'

const SURFACES = ['terminal', 'desktop'] as const

// Where the others' drawing sits in a drawn tree: inline on engines up to 2.1.296, an `engine` ref from 2.1.325.
const theirsAt = (drawn: string): number => (drawn.includes('"type":"engine"') ? drawn.indexOf('"type":"engine"') : drawn.indexOf('theirs'))

type Drawn = { props: { source: string; alt: string; width: number; isInteractive?: boolean } } | undefined

test('tone stays neutral on pace, Amber 10 points ahead, Flare from 95; context warns from 70', () => {
  setLang('tr')
  expect(toneOf({ id: 'five_hour', percent: 32, pace: 60 })).toBe('neutral')
  expect(toneOf({ id: 'five_hour', percent: 70, pace: 60 })).toBe('warn')
  expect(toneOf({ id: 'seven_day', percent: 95, pace: 99 })).toBe('danger')
  expect(toneOf({ id: 'context', percent: 69, pace: null })).toBe('neutral')
  expect(toneOf({ id: 'context', percent: 70, pace: null })).toBe('warn')
  expect(paceOf({ id: 'five_hour', resetsAt: new Date(2 * MS_PER_HOUR).toISOString() }, 0)).toBe(60)
  expect(paceOf({ id: 'context', resetsAt: null }, 0)).toBeNull()
  expect(filledCells(1, 6)).toBe(1)
  expect(filledCells(0, 6)).toBe(0)
  expect(costText(1.234)).toBe('≈$1,23')
  expect(untilReset(new Date(94 * MS_PER_HOUR).toISOString(), 0)).toBe('3g 22sa')
  expect(untilReset(new Date(2 * MS_PER_HOUR + 5 * 60_000).toISOString(), 0)).toBe('2sa 5dk')
})

test('terminal: one text line under what others drew, 5s with reset, 7g, bağlam, cost', async ($, on) => {
  stubSession(on)
  await start($, 'terminal')

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  for (const text of ['theirs', '5sa', '%32', '↻ 2sa 0dk', 'hafta', '%91', '↻ 3g 22sa', 'hafıza', '%41', '≈$1,23']) {
    expect(await ui.find({ type: 'Text', text })).toBeDefined()
  }
  const drawn = JSON.stringify(await ui.drawn())
  expect(theirsAt(drawn)).toBeLessThan(drawn.indexOf('"5sa"'))
  expect(await ui.find({ type: 'Text', text: /┊/ })).toBeDefined()
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  expect((await ui.find({ type: 'Text', text: '%32' }))?.props?.dimColor).toBe(true)
  expect((await ui.find({ type: 'Text', text: '%91' }))?.props?.color).toBe('warning')
})

test('desktop: one transparent Svg line of pills with meters and pace ticks, under what others drew', ALWAYS, async ($, on) => {
  stubSession(on)
  await start($, 'desktop')

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const svg = (await ui.find({ type: 'Svg' })) as Drawn

  expect(svg?.props.alt).toBe('5 saatlik hak %32, 2sa 0dk sonra yenilenir · haftalık hak %91, 3g 22sa sonra yenilenir · sohbet hafızası %41 · oturum ≈$1,23')
  expect(svg?.props.source).toContain('class="f-hi" x=')
  expect(svg?.props.source).not.toContain('<path')
  expect(svg?.props.isInteractive).toBeUndefined()
  expect(svg?.props.source).toContain('prefers-color-scheme: light')
  expect(svg?.props.source).toContain('f-warn tab')
  const drawn = JSON.stringify(await ui.drawn())
  expect(theirsAt(drawn)).toBeLessThan(drawn.indexOf('"Svg"'))
  expect(await ui.find({ key: 'compact' })).toBeUndefined()
})

test('a narrow band drops bars first, then the reset and cost; the desktop line never overflows', ALWAYS, async ($, on) => {
  stubSession(on)
  await start($, 'terminal')

  const medium = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, bodyColumns: 60 } })
  expect(await medium.find({ type: 'Text', text: /━/ })).toBeUndefined()
  expect(await medium.find({ type: 'Text', text: '↻ 2sa 0dk' })).toBeDefined()
  expect(await medium.find({ type: 'Text', text: '↻ 3g 22sa' })).toBeUndefined()
  await medium.unmount()

  const narrow = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, bodyColumns: 40 } })
  expect(await narrow.find({ type: 'Text', text: '%32' })).toBeDefined()
  expect(await narrow.find({ type: 'Text', text: '≈$1,23' })).toBeUndefined()
  await narrow.unmount()

  const desk = await $.ui.mount({ ...BAND, surface: 'desktop', props: { ...BAND.props, bodyColumns: 50 } })
  expect(((await desk.find({ type: 'Svg' })) as Drawn)?.props.width).toBeLessThanOrEqual(50 * 6.4)
})

const CRITICAL: any = {
  ...USAGE,
  rateLimits: [
    { kind: 'five_hour', percentUsed: 99, resetsAt: new Date(MS_PER_HOUR + 20 * 60_000).toISOString() },
    { kind: 'seven_day', percentUsed: 24, resetsAt: new Date(94 * MS_PER_HOUR).toISOString() },
  ],
}
// Columns at which every other reset has dropped from the line, on each surface.
const NARROW_COLUMNS = { terminal: 40, desktop: 64 } as const

for (const surface of SURFACES) {
  test(`a critical window keeps its reset on a narrow band and reads Flare (${surface})`, async ($, on) => {
    stubSession(on, CRITICAL)
    await start($, surface)

    const ui = await $.ui.mount({ ...BAND, surface, props: { ...BAND.props, bodyColumns: NARROW_COLUMNS[surface] } })
    if (surface === 'terminal') {
      expect((await ui.find({ type: 'Text', text: '%99' }))?.props?.color).toBe('error')
      expect((await ui.find({ type: 'Text', text: '↻ 1sa 20dk' }))?.props?.color).toBe('error')
      expect(await ui.find({ type: 'Text', text: '↻ 3g 22sa' })).toBeUndefined()
    } else {
      const source = ((await ui.find({ type: 'Svg' })) as Drawn)?.props.source ?? ''
      expect(source).toContain('class="f-danger tab"')
      expect(source).not.toContain('class="f-danger-t')
      expect(source).toContain('↻ 1sa 20dk')
      expect(source).not.toContain('↻ 3g 22sa')
      expect(((await ui.find({ type: 'Svg' })) as Drawn)?.props.width).toBeLessThanOrEqual(NARROW_COLUMNS.desktop * 6.4)
    }
  })

  test(`a full window reads "dolu", never past 100 (${surface})`, async ($, on) => {
    stubSession(on, { ...CRITICAL, rateLimits: [{ ...CRITICAL.rateLimits[0], percentUsed: 104 }] })
    await start($, surface)

    const ui = await $.ui.mount({ ...BAND, surface })
    if (surface === 'terminal') expect(await ui.find({ type: 'Text', text: 'dolu' })).toBeDefined()
    else expect(((await ui.find({ type: 'Svg' })) as Drawn)?.props.alt).toContain('5 saatlik hak dolu, 1sa 20dk sonra yenilenir')
    expect(await ui.find({ type: 'Text', text: '%104' })).toBeUndefined()
  })

  test(`the line gives way to a survey and to /hud (${surface})`, async ($, on) => {
    stubSession(on)
    await start($, surface)

    const survey = await $.ui.mount({ ...BAND, surface, props: { ...BAND.props, hasSurvey: true } })
    expect(await survey.find({ type: 'Text', text: '%32' })).toBeUndefined()
    expect(await survey.find({ type: 'Svg' })).toBeUndefined()
    expect(await survey.find({ type: 'Text', text: 'theirs' })).toBeDefined()
    await survey.unmount()

    const answer = await $.command.run({ command: 'hud', args: '' } as any)
    const hidden = await $.ui.mount({ ...BAND, surface })
    expect(answer.text).toBe('Kullanım satırı gizlendi.')
    expect(await hidden.find({ type: 'Svg' })).toBeUndefined()
    expect(await hidden.find({ type: 'Text', text: '%32' })).toBeUndefined()
    expect(await hidden.find({ type: 'Text', text: 'theirs' })).toBeDefined()
  })

  test(`from 70% context a Sıkıştır button compacts once, hidden while it runs and while working (${surface})`, ALWAYS, async ($, on) => {
    const clock = stubSession(on, { ...USAGE, context: memoryAt(168_000, 84) })
    await start($, surface)

    const band = await $.ui.mount({ ...BAND, surface })
    expect((await band.find({ key: 'compact' }))?.props?.label).toBe('Özetle')
    await band.press({ key: 'compact' })
    expect(compactions.count).toBe(0)
    expect(await band.find({ key: 'compact' })).toBeUndefined()
    await clock.advance(1)
    expect(compactions.count).toBe(1)
    expect(await band.find({ key: 'compact' })).toBeDefined()
    await band.unmount()

    const busy = await $.ui.mount({ ...BAND, surface, props: { ...BAND.props, isWorking: true } })
    expect(await busy.find({ key: 'compact' })).toBeUndefined()
  })
}

const MEASURE: any = { ...USAGE, changed: ['rateLimits'] }

test('a limit past 90% raises one notice per window', async ($, on) => {
  stubSession(on)
  await start($, 'terminal')

  await $.session.measure(MEASURE)
  await $.session.measure(MEASURE)

  expect(toasts.filter(text => text === 'haftalık hak: %91 kullanıldı · ↻ 3g 22sa').length).toBe(1)
})

async function fullPane($: any, on: any, surface: string) {
  const clock = stubSession(on)
  await start($, surface)
  await $.session.measure(MEASURE)
  await clock.advance(1_000)
  await $.session.measure({ ...MEASURE, rateLimits: [{ kind: 'five_hour', percentUsed: 64, resetsAt: USAGE.rateLimits[0]?.resetsAt }] })
  await $.turn.start({ text: 'go', turnId: 't1' } as any)
  for await (const _ of $.turn.step({ turnId: 't1', index: 0, model: 'claude-test' } as any)) void _
  const answer = await $.command.run({ command: 'hud', args: 'full' } as any)
  expect(answer.text).toBeUndefined()

  return $.ui.mount({ ...PANE, surface })
}

test('/hud full on the terminal: each limit with its pace tick, reset, range, sparkline; the last turn under the memory', async ($, on) => {
  const ui = await fullPane($, on, 'terminal')

  expect(await ui.find({ type: 'Text', text: 'Kullanım hakkı' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '%64' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '· aralık %32–%64' })).toBeDefined()
  await ui.press({ key: 'fold-hud-memory' })
  expect(await ui.find({ type: 'Text', text: /^son tur: okunan 12,4k · yazılan 640/ })).toBeDefined()
})

test('/hud full on the desktop: stat tiles with meters and sparklines', async ($, on) => {
  const ui = await fullPane($, on, 'desktop')
  const svg = (await ui.find({ type: 'Svg' })) as Drawn

  expect(svg?.props.alt).toContain('Kullanım hakkı')
  expect(svg?.props.alt).toContain('5 saatlik hak %64')
  expect(svg?.props.alt).toContain('aralık %32–%64')
  expect(await ui.find({ type: 'Text', text: 'Maliyet' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '≈$1,23' })).toBeDefined()
  expect(svg?.props.source).toContain('fill-opacity="0.12"')
  expect(svg?.props.width).toBeLessThanOrEqual(80 * 9)
  await ui.press({ key: 'fold-hud-memory' })
  expect(await ui.find({ type: 'Text', text: /^son tur: okunan 12,4k/ })).toBeDefined()
})

test('the pane says so before the first reading', async ($, on) => {
  stubSession(on, { startedAt: 0, context: { window: 200_000 }, rateLimits: [] })
  await start($, 'desktop')
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })

  expect(await ui.find({ type: 'Text', text: /^Henüz ölçüm yok/ })).toBeDefined()
})

const fiveAt = (percentUsed: number) => ({ ...MEASURE, rateLimits: [{ ...USAGE.rateLimits[0], percentUsed }, USAGE.rateLimits[1]] })

// Every card hud-pro writes, in order.
function watchHub(on: any): any[] {
  const cards: any[] = []
  on('state.set', { plugin: 'hud-pro', key: 'hub' }, (_: any, e: any, next: any) => {
    cards.push(e.value)

    return next(e)
  })

  return cards
}

test('the MODZ card reads both plan windows, the 5-hour one sets its tone, a same card is not rewritten', async ($, on) => {
  stubSession(on)
  const cards = watchHub(on)
  await start($, 'desktop')

  expect(cards).toEqual([expect.objectContaining({ pane: 'usage', detail: '5 saatlik hak %32 kullanıldı · haftalık hak %91 kullanıldı', tone: 'idle' })])
  await $.session.measure(MEASURE)
  expect(cards).toHaveLength(1)
  await $.session.measure(fiveAt(85))
  await $.session.measure(fiveAt(96))
  expect(cards.slice(1)).toEqual([
    expect.objectContaining({ detail: '5 saatlik hak %85 kullanıldı · haftalık hak %91 kullanıldı', tone: 'warn' }),
    expect.objectContaining({ detail: '5 saatlik hak %96 kullanıldı · haftalık hak %91 kullanıldı', tone: 'bad' }),
  ])
  expect(hubOf(null)).toEqual({ detail: '', tone: 'idle' })
  expect(hubOf({ gauges: [{ id: 'five_hour', percent: 100 }] } as any).detail).toBe('5 saatlik hak doldu')
})

test('the MODZ card adds the forecast to the window it reads: when it runs out by the clock, or that it lasts', () => {
  setLang('tr')
  const nowMs = Date.parse('2026-12-07T09:00:00Z')
  const gauge = { id: 'five_hour', label: '5h', percent: 60, resetsAt: new Date(nowMs + 3 * MS_PER_HOUR).toISOString() }
  const usage = { gauges: [gauge] } as any
  // Two minutes past a quarter hour: said as the quarter hour.
  const ends = { gauge, readings: 4, perHour: 20, fullAt: nowMs + 2 * MS_PER_HOUR + 2 * 60_000 }
  const at = new Date(nowMs + 2 * MS_PER_HOUR)
  const clock = `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`

  expect(hubOf(usage, { pace: ends, nowMs }).detail).toBe(`5 saatlik hak %60 kullanıldı, bu hızla ${clock} civarı biter`)
  expect(hubOf(usage, { pace: { ...ends, perHour: 5, fullAt: null }, nowMs }).detail).toBe('5 saatlik hak %60 kullanıldı, bu hızla yenilenene kadar yetiyor')
  // Too few readings: no forecast, no words.
  expect(hubOf(usage, { pace: { ...ends, readings: 1, perHour: null, fullAt: null }, nowMs }).detail).toBe('5 saatlik hak %60 kullanıldı')
  expect(hubOf(usage).detail).toBe('5 saatlik hak %60 kullanıldı')
  // The chat's memory past the point where summarizing pays is said on the card, in the warning tone.
  const tight = { gauges: [...usage.gauges, { id: 'context', percent: 72 }] } as any
  expect(hubOf(tight).detail).toBe('5 saatlik hak %60 kullanıldı · sohbet hafızası %72, özetlemek iyi olur')
  expect(hubOf(tight).tone).toBe('warn')
  expect(hubOf({ gauges: [...usage.gauges, { id: 'context', percent: 40 }] } as any).detail).toBe('5 saatlik hak %60 kullanıldı')
})

test('a count takes its unit after rounding: never "1000k"', () => {
  setLang('tr')
  expect(compact(999_950)).toBe('1M')
  expect(compact(999.6)).toBe('1k')
  expect(compact(999_960_000)).not.toContain('1000')
  expect(compact(1_500)).toBe('1,5k')
})

test('/hud with a word it does not know answers how to write it and leaves the line alone', async ($, on) => {
  stubSession(on)
  await start($, 'terminal')
  const answer = await $.command.run({ command: 'hud', args: 'ful' } as any)

  expect(answer.text).toContain('/hud full')
})

// A stand-in for the MODZ main panel: a press on one of its rows writes `modz.open`.
const MODZ = {
  name: 'modz',
  register(on: any) {
    on('command.run', { command: 'modz-press' }, async ($: any, e: any) => {
      await $.state.set({ plugin: 'modz', key: 'open' }, { pane: e.args, at: 1 })

      return {}
    })
  },
}

test('a MODZ open request for usage opens the Kullanım pane, and only that one', { plugins: [MODZ] } as any, async ($: any, on: any) => {
  stubSession(on)
  await start($, 'desktop')

  expect(isOwnOpen({ pane: 'usage', at: 1 })).toBe(true)
  expect(isOwnOpen(undefined)).toBe(false)
  await $.command.run({ command: 'modz-press', args: 'skins' })
  expect(opens).toEqual([])
  await $.command.run({ command: 'modz-press', args: 'usage' })
  expect(opens).toEqual([expect.objectContaining({ id: 'hud-pro', title: 'Kullanım', focus: true })])
})

import { expect, mock, test } from 'claude-code/testing'

import { advance, percentOf, raise, spentOf, spendText, startBudget } from '../hooks/budget'
import { clockOf } from '../hooks/brake'
import { setLang } from '../hooks/lang'
import { budgetSection } from '../hooks/section'

// Accounts whose readings carry `seven_day` but never `five_hour`, notices that wait their turn,
// reset times that move a few seconds, and dollars on a subscription.

const RESETS = '2026-11-12T14:00:00.000Z'
const reading = (percent: number, resetsAt = RESETS, usd: number | null = null) => ({ percent, resetsAt, usd })

type World = { asked: string[]; answer: string; submitted: string[] }

const WEEKLY_START = [{ kind: 'seven_day', percentUsed: 30, resetsAt: RESETS }]

async function setup($: any, on: any, world: World, startLimits: unknown[] = WEEKLY_START) {
  const clock = mock.clock(on)
  mock.env(on, {})
  on('session.start', () => ({ cwd: '/w' }))
  on('session.usage', () => ({ value: { startedAt: 0, context: {}, rateLimits: startLimits, cost: { usd: 1 } } }))
  on('session.measure', (_: any, e: any) => ({ changed: e.changed }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('command.register', () => ({ value: undefined }))
  on('ui.log', () => ({ value: undefined }))
  on('ui.render', () => ({ type: 'engine', ref: 1 }))
  on('prompt.submit', (_: any, e: any) => {
    world.submitted.push(e.text)

    return { text: e.text }
  })
  on('tool.call', (_: any, e: any) => {
    if (e.tool !== 'AskUserQuestion') return { result: 'done' }
    const question = e.questions[0].question
    world.asked.push(question)

    return { result: { answers: { [question]: world.answer } } }
  })
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })

  return clock
}

const weekly = ($: any, percentUsed: number, usd = 1) =>
  $.session.measure({ context: {}, rateLimits: [{ kind: 'seven_day', percentUsed, resetsAt: RESETS }], cost: { usd }, changed: ['rateLimits'] })
const band = {
  plugin: 'session-budget', component: 'AbovePrompt', requestId: 'band', surface: 'terminal', viewport: { columns: 120, rows: 40 },
  props: { hasSurvey: false, isWorking: false, maxRows: 10, bodyColumns: 120, scroll: { offset: 0, bodyRows: 10 }, view: {} },
} as const

test('without a five_hour reading /budget 20% counts the weekly window and says so', async ($: any, on: any) => {
  const world: World = { asked: [], answer: 'Stop', submitted: [] }
  await setup($, on, world)
  expect(await $.command.run({ command: 'budget', args: '20%' })).toMatchObject({ text: 'Session budget set: 20% of the weekly usage allowance.' })
  await weekly($, 36)
  expect(await $.command.run({ command: 'budget', args: 'status' })).toMatchObject({ text: 'Session budget: weekly 6% / 20% (30%)' })
})

test('without a five_hour reading the spawn brake reads the weekly window', async ($: any, on: any) => {
  const world: World = { asked: [], answer: 'Stop', submitted: [] }
  await setup($, on, world)
  await weekly($, 90)
  await $.tool.call({ tool: 'Agent', description: 'one', prompt: 'look', subagent_type: 'Explore' })
  expect(world.asked[0]).toMatch(/^weekly usage allowance 90% used/)
})

const DAY = 24 * 60 * 60_000
const FIVE_MINUTES = 5 * 60_000

// Ten minutes that climb from 50% to 60% of a weekly window resetting `resetsInDays` from the start, then a spawn.
async function burst($: any, clock: any, resetsInDays: number) {
  const resetsAt = new Date(resetsInDays * DAY).toISOString()
  for (const percentUsed of [50, 55, 60]) {
    await $.session.measure({ context: {}, rateLimits: [{ kind: 'seven_day', percentUsed, resetsAt }], cost: { usd: 1 }, changed: ['rateLimits'] })
    await clock.advance(FIVE_MINUTES)
  }
  await $.tool.call({ tool: 'Agent', description: 'one', prompt: 'look', subagent_type: 'Explore' })
}

test('a burst in a week that was mostly idle does not brake: the weekly average would not fill it', async ($: any, on: any) => {
  const world: World = { asked: [], answer: 'Stop', submitted: [] }
  // 60% in five days is 12 points a day: two more days end near 84%.
  await burst($, await setup($, on, world), 2)
  expect(world.asked).toEqual([])
})

test('a burst in a week whose average also fills it still brakes', async ($: any, on: any) => {
  const world: World = { asked: [], answer: 'Stop', submitted: [] }
  // 60% in one day: full within the next day, six days before the reset.
  await burst($, await setup($, on, world), 6)
  expect(world.asked[0]).toMatch(/^weekly usage allowance 60% used, runs out by .+ at this pace/)
})

// A stand-in for reflect whose notice owns the line for the first 30 seconds.
const LOUDER = {
  name: 'reflect',
  register(on: any) {
    on('session.start', async ($: any, e: any, next: any) => {
      const expiresAt = (await $.clock.now()) + 30_000
      await $.state.set({ plugin: 'reflect', key: 'notice' }, { id: 1, text: 'rule', priority: 2, expiresAt })

      return next(e)
    })
  },
}

test('the 80% warning waits while a louder notice owns the line, then shows', { plugins: [LOUDER] }, async ($: any, on: any) => {
  const world: World = { asked: [], answer: 'Stop', submitted: [] }
  const clock = await setup($, on, world)
  await $.command.run({ command: 'budget', args: '10%' })
  await weekly($, 38.5)
  expect(JSON.stringify(await (await $.ui.mount(band)).drawn())).not.toContain('Budget')
  await clock.advance(31_000)
  expect(JSON.stringify(await (await $.ui.mount({ ...band, requestId: 'band-2' })).drawn())).toContain('Budget 85%')
})

test('a reset time that moves a few seconds is the same window, not a reset', () => {
  let budget = startBudget('percent', 10, reading(30))
  budget = advance(budget, reading(34, '2026-11-12T14:00:07.000Z'))
  budget = advance(budget, reading(35, '2026-11-12T14:00:00Z'))
  expect(spentOf(budget)).toBe(5)
  budget = advance(budget, reading(2, '2026-11-19T15:00:00.000Z'))
  expect(spentOf(budget)).toBe(7)
})

test('on a subscription dollars are a list-price estimate; going on raises a share, not $1', () => {
  setLang('en')
  const subscribed = advance(startBudget('usd', 20, reading(30, RESETS, 0)), reading(31, RESETS, 21))
  expect(spendText(subscribed)).toBe('$21.00 / $20.00 at list price')
  expect(raise(subscribed).limit).toBe(25)
  const api = advance(startBudget('usd', 20, { percent: null, resetsAt: null, usd: 0 }), { percent: null, resetsAt: null, usd: 21 })
  expect(spendText(api)).toBe('$21.00 / $20.00')
})

test('a budget not yet full never reads 100%', () => {
  setLang('en')
  const usd = (spent: number) => advance(startBudget('usd', 100, { percent: null, resetsAt: null, usd: 0 }), { percent: null, resetsAt: null, usd: spent })
  expect(percentOf(usd(99.6))).toBe('99%')
  expect(percentOf(usd(29.4))).toBe('29%')
  expect(percentOf(usd(100))).toBe('100%')
  expect(percentOf(usd(102))).toBe('102%')
})

test('a percent budget set before the first reading paces from that reading, not from the wait', async ($: any, on: any) => {
  const world: World = { asked: [], answer: '', submitted: [] }
  const sections: any[] = []
  on('state.set', { plugin: 'session-budget', key: 'section' }, (_: any, e: any, next: any) => (sections.push(e.value), next(e)))
  const clock = await setup($, on, world, [])
  await $.command.run({ command: 'budget', args: '20%' })
  await clock.advance(60 * 60_000)
  await weekly($, 30)
  await clock.advance(10 * 60_000)
  await weekly($, 32)
  const value = sections.at(-1)
  // 2 points in 10 minutes leaves 18 points: 90 minutes, not the 630 that counting the hour of waiting gives.
  expect(value.lines[0]).toContain('runs out in ≈1h 30m at this pace')
})

test('the brake names the weekly allowance on an account without a 5-hour one', () => {
  setLang('en')
  const section = budgetSection({ budget: null, brakeAt: 85, isWeeklyBrake: true, isEnabled: true, nowMs: 0 })
  expect(section.lines[1]).toBe('Helper-agent brake on: once 85% of the weekly allowance is used, it asks before a helper agent starts.')
})

test('a time on another day names the day, past midnight too; today it is the time alone', () => {
  setLang('tr')
  const now = new Date(2026, 10, 10, 23, 0).getTime()
  const day = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'][new Date(2026, 10, 11).getDay()]
  expect(clockOf(new Date(2026, 10, 10, 23, 40).getTime(), now)).toBe('23:40')
  expect(clockOf(new Date(2026, 10, 11, 1, 5).getTime(), now)).toBe(`${day} 01:05`)
})

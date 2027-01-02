// The panel's one sentence (hooks/lead.ts) and its first-time card: read before any row, they say whether anything is
// asked of the person, what Claude is doing and how far the plan has got.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { cardOf, rowsOf } from '../hooks/hub'
import { leadOf, turnOf } from '../hooks/lead'
import { nowOf } from '../hooks/now'
import { setLang } from '../hooks/kit/lang'
import type { HubCard } from '../types'
import { stubWorld } from './world'

const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', surface: 'desktop', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50 } } as const
const plan = (done: number, total: number, tone: HubCard['tone']): HubCard => ({ pane: 'plan', detail: `${done}/${total}`, tone, at: 1, progress: { done, total } })
const failed: HubCard = { pane: 'tests', detail: '2 failed', tone: 'bad', at: 1 }
const helpers: HubCard = { pane: 'agents', detail: '2 working', tone: 'live', at: 1 }

const said = (cards: Record<string, HubCard>, self: unknown) => {
  setLang(undefined)

  return leadOf({ now: nowOf(rowsOf(cards, () => 'listed'), 0), plan: cards['plan-steps'] ?? null, turn: turnOf(self) })
}
const working = { asks: [], isWorking: true }
const resting = { asks: [], isWorking: false }

test('a question of Claude comes before anything else that waits', () => {
  expect(said({ 'test-badge': failed }, { asks: ['q'], isWorking: true })).toMatchObject({ title: 'Claude is waiting for your answer', isAlarm: true })
})

test('what waits is counted, and the sentence says whether Claude goes on meanwhile', () => {
  expect(said({ 'test-badge': failed }, working)).toMatchObject({ title: '1 thing needs you', line: 'Claude keeps working meanwhile.', isAlarm: true })
  expect(said({ 'test-badge': failed }, resting)).toMatchObject({ title: '1 thing needs you', line: '', isAlarm: true })
})

test('a running turn says Claude works, and that nothing is asked; helpers left at work are said as helpers', () => {
  expect(said({ 'plan-steps': plan(2, 6, 'live') }, working)).toMatchObject({ title: 'Claude is working', isAlarm: false, progress: { done: 2, total: 6 } })
  expect(said({ 'savvy-progress': helpers }, resting)).toMatchObject({ title: 'Helper agents are working', isAlarm: false })
})

test('a plan whose turn has ended is not called work; what is left of it still shows, and a finished one says so', () => {
  expect(said({ 'plan-steps': plan(2, 6, 'live') }, resting)).toMatchObject({ title: 'Claude is ready', progress: { done: 2, total: 6 } })
  expect(said({ 'plan-steps': plan(6, 6, 'ok') }, resting)).toMatchObject({ title: 'The plan is done', progress: null })
})

test('with no word of the chat itself the running rows alone say whether anything runs', () => {
  expect(turnOf(undefined)).toBeNull()
  expect(said({ 'plan-steps': plan(1, 3, 'live') }, undefined).title).toBe('Claude is working')
  expect(said({}, undefined).title).toBe('Claude is ready')
})

test('another chat that waits is said under the sentence, unless this one waits itself', () => {
  const turn = turnOf(working)
  expect(leadOf({ now: [], plan: null, turn, elsewhere: 1 })).toMatchObject({ title: 'Claude is working', line: 'Another chat is waiting for you.', isAlarm: false, isLineAlarm: true })
  expect(leadOf({ now: [], plan: null, turn })).toMatchObject({ line: 'Nothing is needed from you now.', isLineAlarm: false })
  expect(leadOf({ now: [], plan: null, turn: turnOf({ asks: ['q'], isWorking: true }), elsewhere: 1 })).toMatchObject({ line: 'Its question stands in the chat.', isLineAlarm: false })
})

test('a count that cannot be steps of a plan is dropped from the card', () => {
  const read = (progress: unknown) => cardOf({ pane: 'plan', detail: '', tone: 'live', at: 1, progress })?.progress

  expect(read({ done: 2, total: 6 })).toEqual({ done: 2, total: 6 })
  for (const wrong of [{ done: 7, total: 6 }, { done: 0, total: 0 }, { done: 1.5, total: 3 }, { done: -1, total: 3 }, 'half']) expect(read(wrong)).toBeUndefined()
})

test('the first-time card stands at the top until it is read, and never again', { timeoutMs: 20_000 }, async ($: any, on: any) => {
  const kept: Record<string, unknown> = {}
  on('store.get', (_: unknown, e: { key: string }) => ({ value: kept[e.key] }))
  on('store.set', (_: unknown, e: { key: string; value: unknown }) => {
    kept[e.key] = e.value

    return { value: undefined }
  })
  stubWorld(on)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount(PANE)
  expect(await ui.find({ type: 'Text', text: /Bu panel ne işe yarar/ })).toBeDefined()
  // Until then each row says what it is for.
  expect(await ui.find({ type: 'Text', text: /^Bir turun yaptıklarını geri al$/ })).toBeDefined()

  await ui.press({ key: 'intro-done' })
  expect(await ui.find({ key: 'intro-done' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /^Bir turun yaptıklarını geri al$/ })).toBeUndefined()
  expect(kept.isIntroSeen).toBe(true)
})

for (const has of [true, false]) {
  test(`the first-time card ${has ? 'leads to the views where Look is installed' : 'says nothing of views where Look is not installed'}`, { timeoutMs: 20_000 }, async ($: any, on: any) => {
    on('store.get', () => ({ value: undefined }))
    stubWorld(on, { enabled: ['modz', 'checkpoint', ...(has ? ['skins'] : [])] })
    await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
    const ui = await $.ui.mount(PANE)

    expect(await ui.find({ key: 'intro-done' })).toBeDefined()
    expect((await ui.find({ key: 'intro-view' })) !== undefined).toBe(has)
  })
}

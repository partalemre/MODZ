import { expect, test } from 'claude-code/testing'

import { emptyLedger, record } from '../hooks/ledger'
import { itemsFor } from '../hooks/compile'
import { resolveLinks } from '../hooks/ledger-links'
import type { Ask, AskStep, Ledger } from '../types'

const step = (subject: string): AskStep => ({ subject, status: 'pending', wasSeenUnderWay: false, startedAt: '', ms: 0, tools: 0, subs: [], moreSubs: 0, helpers: [] })
const ask = (over: Partial<Ask> & { id: string; at: string }): Ask => ({ chat: 'c1', chatTitle: '', text: 'x', images: 0, scope: '', follows: '', lists: [], helpers: [], looseHelpers: [], tools: 0, ms: 0, tokens: 0, usd: null, reply: '', isLive: false, ...over })

const asks: Ask[] = [
  ask({ id: 'c1:aaaa', at: '2026-12-08T09:00:00.000Z', lists: [{ intro: '', steps: [step('Write it'), step('Test it')] }] }),
  ask({ id: 'c1:bbbb', at: '2026-12-08T09:30:00.000Z', follows: 'c1:aaaa' }),
  ask({ id: 'c1:cccc', at: '2026-12-08T11:00:00.000Z' }),
  ask({ id: 'c2:dddd', chat: 'c2', at: '2026-12-08T09:45:00.000Z', lists: [{ intro: '', steps: [step('Test it')] }] }),
]

const chatRow = (over: { chat?: string; at?: string; stepNames?: string[] }): Ledger =>
  record(emptyLedger('/w'), { text: 'Ledger', state: 'doing', stepNames: over.stepNames ?? [] }, { by: 'chat', chat: over.chat ?? 'c1', at: over.at ?? '2026-12-08T10:00:00.000Z' }).ledger

test("a chat's row hangs on that chat's message current when it was recorded, and on the one its thread starts from", () => {
  const row = resolveLinks(chatRow({ stepNames: ['Test it'] }), asks).requests[0]
  expect(row?.asks).toEqual(['c1:aaaa', 'c1:bbbb'])
  expect(row?.steps).toEqual([{ ask: 'c1:aaaa', list: 0, step: 1 }])
})

test('nothing found, no link: an unknown chat, a time before every message, a step no list holds', () => {
  expect(resolveLinks(chatRow({ chat: 'c9', stepNames: ['Test it'] }), asks).requests[0]).toMatchObject({ asks: [], steps: [] })
  expect(resolveLinks(chatRow({ at: '2026-12-01T00:00:00.000Z' }), asks).requests[0]?.asks).toEqual([])
  expect(resolveLinks(chatRow({ stepNames: ['Ship it'] }), asks).requests[0]?.steps).toEqual([])
})

test("a compile's row keeps its own asks, and the owner's later answer keeps the chat's links", () => {
  const compiled = record(emptyLedger('/w'), { text: 'Old', state: 'open', asks: ['c1:cccc'] }, { by: 'compile', chat: '', at: '2026-12-08T12:00:00.000Z' }).ledger
  expect(resolveLinks(compiled, asks).requests[0]?.asks).toEqual(['c1:cccc'])
  const seen = record(chatRow({}), { id: 'R1', text: '', state: 'seen' }, { by: 'owner', chat: '', at: '2026-12-08T13:00:00.000Z' }).ledger
  expect(resolveLinks(seen, asks).requests[0]?.asks).toEqual(['c1:aaaa', 'c1:bbbb'])
})

test('the ledger itself is left as it was', () => {
  const ledger = chatRow({ stepNames: ['Test it'] })
  resolveLinks(ledger, asks)
  expect(ledger.requests[0]?.asks).toEqual([])
})

test('a message held under a resumed chat\'s other copy is named as the reader holds it, so no compile is sent it again', () => {
  const held = record(emptyLedger('/w'), { text: 'Sky', state: 'live', asks: ['old:aaaa', 'old:bbbb', 'gone:zzzz'] }, { by: 'compile', chat: '', at: '2026-12-08T10:00:00.000Z' }).ledger
  const ledger = resolveLinks({ ...held, skipped: ['old:cccc'] }, asks)
  expect(ledger.requests[0]?.asks).toEqual(['c1:aaaa', 'c1:bbbb', 'gone:zzzz'])
  expect(ledger.skipped).toEqual(['c1:cccc'])
  expect(itemsFor(asks, ledger).flatMap(item => item.ids)).toEqual(['c2:dddd'])
  // A row that already holds both copies names the message once.
  const both = record(emptyLedger('/w'), { text: 'Sky', state: 'live', asks: ['old:aaaa', 'c1:aaaa'] }, { by: 'compile', chat: '', at: '2026-12-08T10:00:00.000Z' }).ledger
  expect(resolveLinks(both, asks).requests[0]?.asks).toEqual(['c1:aaaa'])
})

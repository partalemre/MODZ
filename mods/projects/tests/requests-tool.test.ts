import { expect, test } from 'claude-code/testing'

import { emptyLedger } from '../hooks/ledger'
import { anchorsOf, readText, recordAll, REQUESTS_SPEC } from '../hooks/requests-tool'
import type { Message } from '../hooks/requests-tool'

const messages: Message[] = [
  { role: 'user', text: 'build the ledger', uuid: '11111111-aaaa' },
  { role: 'assistant', text: '', toolUses: [{ tool: 'TodoWrite' }], uuid: 'x1' },
  { role: 'user', text: '', toolResults: [{}], uuid: 'x2' },
  { role: 'user', text: '<system-reminder>noise</system-reminder>', uuid: 'x3' },
  { role: 'user', text: 'also the pane', uuid: '22222222-bbbb' },
  { role: 'user', text: '[Request interrupted by user]', uuid: 'x5' },
  { role: 'assistant', text: 'ok', toolUses: [{ tool: 'Edit' }], uuid: 'x4' },
]
const at = { chat: 'chat9', at: '2026-12-08T10:00:00.000Z', messages }

test("the owner's latest message and the one his newest step list was built under are told apart", () => {
  expect(anchorsOf('chat9', messages)).toEqual({ ask: 'chat9:22222222', listAsk: 'chat9:11111111' })
})

test('a record call fills the message and the plan steps, and says what it refused', () => {
  const out = recordAll(emptyLedger('/w'), { requests: [{ text: 'Ledger file', state: 'doing', steps: [2, 0] }, { text: 'Fake seen', state: 'seen' }, { id: 'R7', text: 'x', state: 'open' }] }, at)
  const row = out.ledger.requests[0]
  expect(row?.asks).toEqual(['chat9:22222222'])
  expect(row?.steps).toEqual([{ ask: 'chat9:11111111', list: -1, step: 1 }])
  expect(row?.by).toBe('chat')
  expect(out.text).toContain('recorded R1')
  expect(out.text).toContain('bad state seen')
  expect(out.text).toContain('no request R7')
  expect(out.text.length).toBeLessThan(200)
})

test('read lists only the unfinished rows, with the file path', () => {
  const ledger = recordAll(emptyLedger('/w'), { requests: [{ text: 'A', state: 'open' }, { text: 'B', state: 'dropped', note: 'no' }] }, at).ledger
  const text = readText(ledger, '/own/ledger/w.json')
  expect(text).toContain('R1 · open · A')
  expect(text).not.toContain('R2')
  expect(text).toContain('/own/ledger/w.json')
})

test('the tool is listed up front and tells the model when to call it', () => {
  expect(REQUESTS_SPEC.isDeferred).toBe(false)
  expect(REQUESTS_SPEC.description).toContain('numbered list')
  expect(REQUESTS_SPEC.inputSchema.properties.requests.items.properties.state.enum).not.toContain('seen')
})

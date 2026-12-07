// Tool connections asks the engine and the desktop two questions when it opens. A slow or refused answer must
// not hold the page on "Not looked at yet", a second press must not ask again, and two connectors that share a
// name are told apart. Every name and id is invented.
import { expect, mock } from 'claude-code/testing'
import { test } from './budget'

import { CONNECTORS_WAIT_MS } from '../hooks/upkeep'
import { MARKET_FILES } from './market-fixture'
import { stubWorld } from './world'

const PANE = { plugin: 'modz', component: 'Pane', surface: 'terminal', props: {}, viewport: { columns: 100, rows: 40 } } as const
const ID_A = '0a0a0a0a-1111-4222-8333-444444444444'
const ID_B = '0e0e0e0e-1111-4222-8333-444444444444'
const texts = async (ui: any): Promise<string> => (await ui.findAll({ type: 'Text' })).map((text: any) => (text.children ?? []).join('')).join('\n')
const settle = async ($: any) => {
  for (let turn = 0; turn < 40; turn++) await $.command.run({ command: 'wait', args: '' })
}
const tool = (name: string, serverName: string) => ({ name: `mcp__${serverName}__${name}`, serverName, tokens: 9, isLoaded: false })
const SAME_NAME = { content: [{ type: 'text', text: JSON.stringify({ servers: [{ name: 'Acme Mail', id: ID_A }, { name: 'Acme Mail', id: ID_B }] }) }], isError: false }

type Answer = 'slow' | 'refused' | 'named'

// A session whose connector list answers as `answer` says; returns the hub, the clock and how many asks were made.
async function start($: any, on: any, answer: Answer) {
  stubWorld(on, { hasOwnClock: true, env: { MODZ_LANG: 'tr', HOME: '/home' }, files: { ...MARKET_FILES, '/home/.claude.json': '{}' } })
  const clock = mock.clock(on, { now: 1_000 })
  const asks = { connectors: 0 }
  on('mcp.call', () => {
    asks.connectors++
    if (answer === 'refused') throw new Error('no such server')
    if (answer === 'slow') return new Promise(() => undefined)

    return { value: SAME_NAME }
  })
  on('tool.call', () => ({ result: { failed_mcp_servers: [] }, text: '' }))
  on('session.usage', () => ({ value: { context: { breakdown: { mcpTools: [tool('omega_a', 'omega'), tool('send', ID_A), tool('read', ID_B)], skills: { skillFrontmatter: [] } } } } }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  const hub = await $.ui.mount({ ...PANE, requestId: 'modz' })
  await settle($)
  await hub.press({ key: 'fold-upkeep' })
  await hub.press({ key: 'open-modz-links' })
  await settle($)

  return { hub, clock, asks }
}

test('a connector list that never answers is given up after the wait, and a press while it runs does not ask again', async ($: any, on: any) => {
  const { hub, clock, asks } = await start($, on, 'slow')
  await hub.press({ key: 'links-check' })
  await settle($)
  expect(asks.connectors).toBe(1)

  await clock.advance(CONNECTORS_WAIT_MS + 1)
  await settle($)
  expect(await texts(hub)).toContain('3 bağlantı: 3 çalışıyor')
  // The first ask is over, so the next press asks anew.
  await hub.press({ key: 'links-check' })
  await settle($)
  expect(asks.connectors).toBe(2)
})

test('a refused connector list still draws the page, the ids unnamed', async ($: any, on: any) => {
  const { hub, asks } = await start($, on, 'refused')
  await hub.press({ key: 'links-working-show' })
  const page = await texts(hub)
  expect(asks.connectors).toBe(1)
  expect(page).toContain('3 bağlantı: 3 çalışıyor')
  expect(page).toContain(ID_A)
})

test('two connectors with the same name carry the start of their ids', async ($: any, on: any) => {
  const { hub } = await start($, on, 'named')
  await hub.press({ key: 'links-working-show' })
  const page = await texts(hub)
  expect(page).toContain('Acme Mail (0a0a…) · Acme Mail (0e0e…) · omega')
})

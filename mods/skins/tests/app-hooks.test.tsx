import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

// The app's look is display only and the engine can drop it (mods loading again, a summary of the chat): on
// 2026-12-07 the owner's window stood in the app's own grey with `app` and `world` both on. The look is put back at
// each session start, each turn's start and after each summary, whether or not the prefs were written. The paint
// after another mod's `theme.clear` has no test: neither test engine (2.1.332, 2.1.335) can raise that event.

type Look = { colors?: unknown; backdrop?: { scene?: string } }

function stubEngine(on: On, prefs: Record<string, unknown>): Look[] {
  const looks: Look[] = []
  mock.clock(on, { now: 10_000 })
  on('session.cwd', () => ({ value: '/work' }))
  on('session.id', () => ({ value: 's1' }))
  on('env.get', () => ({ value: undefined }))
  on('store.get', ($, e) => ({ value: e.key === 'prefs' ? prefs : undefined }))
  on('store.set', () => ({ value: undefined }))
  on('config.list', () => ({ value: [] }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000, percent: 42 }, rateLimits: [] } }))
  on('session.start', () => ({ cwd: '/work' }))
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  on('session.compact', ($, e) => ({ messages: e.messages }))
  on('command.register', () => ({ value: { command: 'skin' } }))
  on('tool.register', () => ({ value: { tool: 'mcp__skins__design' } }))
  on('ui.toast', () => ({ value: undefined }))
  on('ui.log', () => ({ value: undefined }))
  on('theme.set' as never, (($: unknown, e: Look) => {
    looks.push(e)

    return { value: { isDrawn: true } }
  }) as never)

  return looks
}

const start = ($: Engine) => $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
const turn = ($: Engine) => $.turn.start({ text: 'hi', turnId: 't' })

test("each turn's start and each summary paint the app again, with the same look", { timeoutMs: 20_000 }, async ($, on) => {
  const looks = stubEngine(on, { skin: 'tidemark', app: true, world: true })

  await start($)
  const atStart = looks.length
  expect(atStart).toBeGreaterThan(0)
  await turn($)
  expect(looks.length).toBe(atStart + 1)
  expect(looks.at(-1)?.colors).toBeDefined()
  expect(looks.at(-1)?.backdrop?.scene).toBe('modz-world')

  await $.session.compact({ trigger: 'manual', messages: [{ role: 'user', text: 'summary', toolUses: [] }] })
  expect(looks.length).toBe(atStart + 2)
  expect(looks.at(-1)).toEqual(looks.at(-2))
})

test('with the app look off a turn paints nothing', async ($, on) => {
  const looks = stubEngine(on, { skin: 'tidemark' })

  await start($)
  await turn($)

  expect(looks).toEqual([])
})

// When is the browser program gone? Only when its port has refused, at once, read after read, for a stretch of time.
// Broken answers, slow reads and a short hiccup keep a healthy program; one forgotten too soon is taken back, never doubled.
// Another program answering on the port counts like a shut port, and is never sent anything once ours is called gone.
import { expect, test } from 'claude-code/testing'

import { FIRST_PORT, PANE, browser, newWorld, shown, start } from './world'

const STOPPED = 'Tarayıcı programı (terminal-browser) durdu'

// The pane is mounted once per test; each look reads what it shows now.
async function opened($: any): Promise<() => Promise<string>> {
  await browser($, 'example.com')
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })

  return () => shown(ui)
}

test('broken answers from a running program do not call it stopped', async ($, on) => {
  const world = newWorld()
  const clock = await start($, on, { world, surface: 'terminal' })
  const paneText = await opened($)
  world.garbled = 20
  await clock.advance(10_000)

  expect(await paneText()).not.toContain(STOPPED)
  expect((await browser($, 'example.org'))?.text).toBe('Tarayıcı açıldı: https://example.org')
  expect(world.launches).toBe(1)
})

test('three slow reads on a busy machine keep a healthy browser', async ($, on) => {
  const world = newWorld()
  const clock = await start($, on, { world, surface: 'terminal' })
  const paneText = await opened($)
  world.slowFails = 3
  for (let read = 0; read < 3; read += 1) {
    await clock.advance(300)
    await clock.advance(3_000)
    world.release?.()
  }
  await clock.advance(1_000)

  expect(await paneText()).not.toContain(STOPPED)
  expect(world.slowFails).toBe(0)
  expect(world.launches).toBe(1)
})

test('a port refusing for a moment is a hiccup; refusing past the window means the program is gone', async ($, on) => {
  const world = newWorld()
  const clock = await start($, on, { world, surface: 'terminal' })
  const paneText = await opened($)
  world.deadPorts.push(FIRST_PORT)
  await clock.advance(2_000)
  expect(await paneText()).not.toContain(STOPPED)

  await clock.advance(4_000)
  expect(await paneText()).toContain(STOPPED)
  expect((await browser($, ''))?.text).toBe('Tarayıcı açıldı: https://example.com')
  expect(world.launches).toBe(2)
})

test('a forgotten program that answers again is taken back, not run twice', async ($, on) => {
  const world = newWorld()
  const clock = await start($, on, { world, surface: 'terminal' })
  const paneText = await opened($)
  world.deadPorts.push(FIRST_PORT)
  await clock.advance(6_000)
  expect(await paneText()).toContain(STOPPED)
  world.deadPorts = []

  expect((await browser($, ''))?.text).toBe('Tarayıcı açıldı: https://example.com')
  expect(world.launches).toBe(1)
  await clock.advance(1_000)
  expect(await paneText()).not.toContain(STOPPED)
})

// Another program on the same port is not ours: a 404, a refused key or an answer of the wrong shape, past the window,
// means ours is gone. /browser then starts a new one and never sends the other program anything.
const NOT_OURS = [
  { status: 404, ok: false, text: 'Not Found' },
  { status: 401, ok: false, text: 'unauthorized' },
  { status: 200, ok: true, text: '{"hello":"world"}' },
]
for (const answer of NOT_OURS) {
  test(`another program answering ${answer.status} ${answer.text} on the port means ours is gone`, async ($, on) => {
    const world = newWorld()
    const clock = await start($, on, { world, surface: 'terminal' })
    const paneText = await opened($)
    world.foreign = { port: FIRST_PORT, answer: { ...answer }, hits: 0 }
    await clock.advance(2_000)
    expect(await paneText()).not.toContain(STOPPED)

    await clock.advance(4_000)
    expect(await paneText()).toContain(STOPPED)
    const hits = world.foreign.hits
    expect((await browser($, 'example.org'))?.text).toBe('Tarayıcı açıldı: https://example.org')
    await clock.advance(1_000)
    expect(world.launches).toBe(2)
    expect(world.foreign.hits).toBe(hits)
    expect(world.posts.at(-1)?.path).toBe('/open')
  })
}

// Ours stopped and its port was kept to ask again; another program took it meanwhile. One read finds it is not ours:
// it is not taken back, so it never gets our pages, and a new program is started instead.
test('a kept port another program now holds is not taken back', async ($, on) => {
  const world = newWorld()
  const clock = await start($, on, { world, surface: 'terminal' })
  const paneText = await opened($)
  world.deadPorts.push(FIRST_PORT)
  await clock.advance(6_000)
  expect(await paneText()).toContain(STOPPED)
  world.deadPorts = []
  world.foreign = { port: FIRST_PORT, answer: { status: 404, ok: false, text: 'Not Found' }, hits: 0 }

  expect((await browser($, 'example.org'))?.text).toBe('Tarayıcı açıldı: https://example.org')
  await clock.advance(1_000)
  expect(world.launches).toBe(2)
  expect(world.foreign.hits).toBe(1)
})

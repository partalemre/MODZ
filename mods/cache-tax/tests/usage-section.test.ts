import { expect, mock, test } from 'claude-code/testing'

import { freshState } from '../hooks/core'
import { setLang } from '../hooks/lang'
import { cacheSection } from '../hooks/section'
import { INPUT, MADE } from './usage-fixture'
import { HOUR, MIN, START, run, session, turn, world } from './world'

// This mod's section of hud-pro's Usage pane, and `/cache-tax` opening that pane at it while hud-pro runs.

// Stands in for hud-pro: says it runs, and reports what this mod published and asked for.
const HUD = {
  name: 'hud-pro',
  register(on: any) {
    on('command.run', { command: 'hud-host' }, async ($: any) => (await $.state.set({ plugin: 'hud-pro', key: 'host' }, true), {}))
    on('command.run', { command: 'hud-section' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'cache-tax', key: 'section' })).value ?? null) }))
    on('command.run', { command: 'hud-asked' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'cache-tax', key: 'openUsage' })).value ?? null) }))
  },
}

const hud = async ($: any, command: string) => JSON.parse((await $.command.run({ command, args: '' })).text)

test('before any reply the section says what it will show and when', () => {
  setLang('en')
  expect(cacheSection(freshState(), 0)).toMatchObject({ id: 'cache', title: 'Cheap to continue', tone: 'neutral', isEmpty: true })
  expect(cacheSection(freshState(), 0).lines[0]).toMatch(/^No answer yet\. After each answer Claude keeps the chat ready \(cache\) for an hour/)
})

test('after a reply it lists the card\'s rows, says the dollars are list-price estimates, and warns once cold', () => {
  setLang('en')
  const s = { ...freshState(), lastRequestAt: START, lastModel: 'claude-opus-5-5', ctx: 200_000 }
  const warm = cacheSection(s, START + 5 * MIN)
  expect(warm.tone).toBe('neutral')
  // The model as every MODZ mod names it, never the engine's id.
  expect(warm.lines[0]).toBe('Opus 5.5')
  expect(warm.lines).toContain('kept ready · yes, 55m left')
  expect(warm.lines.at(-1)).toBe('$ are estimates at list prices; on a subscription the share of your usage allowance is what counts.')
  expect(cacheSection(s, START + 2 * HOUR).tone).toBe('warn')
})

test('its one row says if the chat is ready and what a break costs; the facts and the commands wait in its fold', () => {
  setLang('tr')
  const s = { ...freshState(), lastRequestAt: START, lastModel: 'claude-fable-5-2', ctx: 363_098 }
  const [ready] = cacheSection(s, START + 5 * MIN).rows ?? []
  expect(ready).toMatchObject({ id: 'cache', name: 'Ucuz devam süresi', value: expect.stringMatching(/^55 ?dk daha$/), tone: 'neutral' })
  expect(ready?.note).toMatch(/^Ara verirsen baştan okumak \$/)
  expect(ready?.details?.[0]).toBe('model · Fable 5.2')
  // Inside the fold no fact tells a command to type; keepwarm is only named, by its long name, apart from the app's hour.
  expect((ready?.details ?? []).filter(line => /\/(keepwarm|cache-tax)/.test(line))).toEqual(['uzun süre hazır tutma (/keepwarm) · kapalı'])
  // Its count is said as the memory figure is said elsewhere, and "chat" not twice.
  expect(ready?.details).toContain('hafıza · 363,1k token')
  expect(ready?.details).toContain('baştan okundu · 0 kez, $0,00')
  expect(ready?.commands?.map(command => command.text)).toEqual(['/keepwarm', '/cache-tax guard refuse'])
  const [cold] = cacheSection(s, START + 2 * HOUR).rows ?? []
  expect(cold).toMatchObject({ value: expect.stringMatching(/^doldu · .+ önce$/), tone: 'warn', note: expect.stringMatching(/^Sonraki mesaj sohbeti baştan okur: \$/) })
  expect(cacheSection(freshState(), 0).rows?.[0]).toMatchObject({ value: 'henüz yanıt yok', commands: [{ text: '/keepwarm' }] })
  // Kept ready before the first answer: no time left nor price is said yet.
  const armed = cacheSection({ ...freshState(), deadline: START + 6 * HOUR }, START).rows?.[0]
  expect(armed).toMatchObject({ value: 'ilk yanıt bekleniyor', commands: [{ text: '/keepwarm off' }, { text: '/cache-tax guard refuse' }] })
  expect(armed?.note).toBeUndefined()
  expect(cacheSection({ ...s, compacted: true }, START + 5 * MIN).rows?.[0]?.value).toBe('özetlendi · ilk tur bekleniyor')
  // A model with no price row: no dollar figure is made up.
  expect(cacheSection({ ...s, lastModel: 'gateway-model' }, START + 5 * MIN).rows?.[0]?.note).toBeUndefined()
  // A break-even past what one stretch sends says so, naming no command.
  const even = (ready?.details ?? []).find(line => line.startsWith('değer mi'))
  expect(even).toMatch(/bir seferde en çok 12 tazeleme yapar$/)
})

test('the section is published at start and after each turn', { plugins: [HUD] } as any, async ($: any, on: any) => {
  mock.clock(on, { now: START })
  world(on, [], { lang: 'en' })
  await $.session.start(session)
  expect(await hud($, 'hud-section')).toMatchObject({ id: 'cache', isEmpty: true })

  await $.turn.complete(turn())
  expect((await hud($, 'hud-section')).isEmpty).toBeUndefined()
})

test('/cache-tax asks hud-pro for its Usage pane only while hud-pro runs, and still answers with the card', { plugins: [HUD] } as any, async ($: any, on: any) => {
  mock.clock(on, { now: START })
  world(on, [], { lang: 'en' })
  await $.session.start(session)
  expect((await $.command.run(run('cache-tax', ''))).text).toMatch(/^no model seen yet/)
  expect(await hud($, 'hud-asked')).toBeNull()

  await $.command.run({ command: 'hud-host', args: '' })
  await $.command.run(run('cache-tax', ''))
  expect(await hud($, 'hud-asked')).toMatchObject({ section: 'cache' })
})

// The hub's preview data (modz tests/usage-fixture.ts) is made from this; it must still be what the function makes.
for (const lang of ['tr', 'en'] as const) {
  test(`the preview fixture is this mod's own section, field by field (${lang})`, () => {
    setLang(lang)
    expect(cacheSection({ ...freshState(), ...INPUT.state } as any, INPUT.nowMs)).toEqual(MADE[lang] as any)
  })
}

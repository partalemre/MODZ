import { expect } from 'claude-code/testing'

import { COURIER_CALLS, NEON_REPORT, SOL_REPORT, WORKER_HOME, courierOutput, couriers } from './couriers'
import { PANE, pageText, setup, spawn, test } from './fixtures'

// Couriers on the Agents page, in the conversation and on the hub: each says which worker outside Claude it serves,
// what state that worker is in (the honest "may be waiting" too), the worker's own tokens and its report as a link.

const TASKS: [string, string] = ['köprü betiğini incele', 'kurulum belgesini gözden geçir']
const SOL_WHERE = "↗ bu Mac'te, komut satırında (Codex); ChatGPT uygulamasında görünmez"
const NEON_WHERE = "↗ Antigravity uygulamasında, 'Köprü (Claude verdi)' adlı sohbette"

async function busy($: any, on: any, lang: 'tr' | 'en' = 'tr') {
  const { clock } = await setup($, on, { lang, output: courierOutput, ...WORKER_HOME })
  await spawn($, 'Testleri yaz')
  return couriers($, { clock, lang, before: 1, tasks: TASKS })
}

test('desktop: the Agents page names each courier’s worker, its state, its tokens and its report', async ($, on) => {
  await busy($, on)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const seen = await pageText(ui)
  for (const part of ['Bunlardan 1\'i işi ChatGPT\'ye, 1\'i Gemini\'ye verdi', SOL_WHERE, NEON_WHERE, 'Codex 39k token kullandı']) expect(seen).toContain(part)
  // Each courier by its worker and its own name: two to one worker are told apart.
  expect(seen).toMatch(/ChatGPT · \S+\nbitti/)
  expect(seen).toMatch(/Gemini · \S+\nizin bekliyor/)
  // Each worker's own model and thinking level, where a Claude helper's stand: the profile's, not the default file's.
  expect(seen).toContain('model GPT-6.1 Sol · orta düşünme')
  expect(seen).toContain('model Gemini 4 Neon')
  expect(seen).not.toContain('6.2')
  // The worker's state is said once, beside its name: no second "Durum:" line on the row.
  expect(seen).not.toContain('Durum:')
  // A few words beside the name, the rest of the sentence under it: said once, never squeezed beside the name.
  expect(seen).toMatch(/Gemini · \S+\nizin bekliyor olabilir\n/)
  expect(seen).toContain('İzin mi bekliyor, uzun bir komut mu çalıştırıyor? Antigravity penceresine bak')
  // The file a done worker's command named is a link that opens it, said for what it is; one still at work links
  // where its result will land.
  const links = (await ui.findAll({ type: 'Markdown' })).map((m: any) => String(m.props.text))
  expect(links.some(text => text.startsWith("Codex'in son mesajı: ") && text.includes(`file://${SOL_REPORT}`))).toBe(true)
  expect(links.some(text => text.startsWith('sonuç şuraya yazılacak: ') && text.includes(`file://${NEON_REPORT}`))).toBe(true)
  // A courier sits in one long call by design: no "quiet" warning for it.
  expect(seen).not.toContain('tek adım')
})

test('desktop: Neon’s open card says where it runs, and that stopping leaves Antigravity at work', async ($, on) => {
  const { neon } = await busy($, on)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: `open-${neon}` })
  const seen = await pageText(ui)
  expect(seen).toContain('Durdurursan yalnız Claude yardımcısı durur; Antigravity penceresindeki iş sürer')
  // Its row names only the outside worker, so the card's quiet foot says its own Claude model.
  expect(seen).toMatch(/Claude yardımcısı: Opus 5\.5 · [^\n]*hafıza/)
})

// Reads this mod's hub card, as the hub does.
const READER = {
  name: 'reader',
  register(on: any) {
    on('command.run', { command: 'read-hub' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'hub' })).value ?? null) }))
  },
}

test('the hub’s running lines lead with the worker, and say when it may be waiting', { plugins: [READER] }, async ($, on) => {
  await busy($, on, 'en')
  const card = JSON.parse((await $.command.run({ command: 'read-hub', args: '' } as never) as { text: string }).text)
  const labels = (card.live?.lines ?? []).map((line: any) => line.label)
  expect(labels).toContain(`↗ Gemini · may be waiting: ${TASKS[1]}`)
  expect(card.detail).toContain('helper agent')
})

test('desktop: in the conversation each courier’s card says its worker, its state and its report', async ($, on) => {
  await busy($, on)
  const ui = await $.ui.mount({ plugin: 'savvy-progress', surface: 'desktop', component: 'ToolGroup', requestId: 'g-couriers', viewport: { columns: 90, rows: 40 }, props: { calls: COURIER_CALLS, isActive: true, isExpanded: false } } as any)
  const seen = await pageText(ui)
  // Each courier by its worker and its own name, then its model line.
  expect(seen).toMatch(/ChatGPT · \S+ · GPT-6\.1 Sol · orta düşünme/)
  expect(seen).toMatch(/Gemini · \S+ · Gemini 4 Neon/)
  for (const part of [TASKS[0], `${SOL_WHERE} · bitti`, `${NEON_WHERE} · izin bekliyor olabilir\n`, 'Codex 39k token kullandı']) expect(seen).toContain(part)
  // The state word alone in its colour; what else it may be is said quietly under it.
  expect(seen).toContain('İzin mi bekliyor, uzun bir komut mu çalıştırıyor? Antigravity penceresine bak')
  // One calm line: no "outside Claude" mark, no "Durum:" lead.
  expect(seen).not.toContain('Claude dışında')
  expect(seen).not.toContain('Durum:')
  expect((await ui.findAll({ type: 'Markdown' })).some((m: any) => String(m.props.text).includes(`file://${SOL_REPORT}`))).toBe(true)
})

// Reads this mod's agents, as they are kept.
const AGENTS = { plugins: [{ name: 'agents-reader', register(on: any) { on('command.run', { command: 'read-agents' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'agents' })).value ?? []) })) } }] }

test('a config file holding a key leaves no trace in the state, on the page or on the card', AGENTS, async ($, on) => {
  const secret = 'api_key = "sk-SECRET-1"\nmodel = "gpt-6.1-sol"\n[auth]\ntoken = "SECRET-2"\nmodel = "SECRET-3"\n'
  const { clock } = await setup($, on, { output: courierOutput, env: { HOME: '/h' }, files: { '/h/.codex': { 'sol.config.toml': secret, 'config.toml': secret } } })
  await couriers($, { clock, lang: 'tr', before: 0, tasks: TASKS })
  const state = ((await $.command.run({ command: 'read-agents', args: '' } as never)) as { text: string }).text
  expect(state).toContain('gpt-6.1-sol')
  const page = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const card = await $.ui.mount({ plugin: 'savvy-progress', surface: 'desktop', component: 'ToolGroup', requestId: 'g-secret', viewport: { columns: 90, rows: 40 }, props: { calls: COURIER_CALLS, isActive: true, isExpanded: false } } as any)
  for (const seen of [state, JSON.stringify(await page.drawn()), JSON.stringify(await card.drawn())]) expect(seen).not.toContain('SECRET')
})

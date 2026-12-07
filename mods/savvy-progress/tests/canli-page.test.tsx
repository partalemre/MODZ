import { expect } from 'claude-code/testing'

import { couriers, courierOutput } from './couriers'
import { test, PANE, SECOND, drawnByKey, finish, modelStep, pageText, setup, spawn, tool } from './fixtures'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

// The Agents page under the "Canlı" rules (2026-12-06): one ink system for words (strong, normal, quiet, and a theme
// key on the state word alone), a helper silent for hours never reads as at work, each step its kind's coloured icon.
// The preview tests print the owner's own case and four others for bin/preview.

// Just past the two minutes after which a helper with no news reads as silent (insight.ts QUIET_MS).
const QUIET_FOR = 2 * 60 * SECOND + 10 * SECOND
// The colours a word may take (rule A): theme keys for state and kind only; neutrals are bold, plain or dimColor.
const ALLOWED = new Set(['claude', 'success', 'warning', 'error', 'suggestion', 'permission', 'merged', 'diffAdded', 'diffRemoved', 'diffAddedDimmed', 'diffRemovedDimmed', 'diffAddedWord', 'diffRemovedWord'])

const mount = ($: any, cols = 50) => $.ui.mount({ ...PANE, surface: 'desktop', props: { ...PANE.props, bodyColumns: cols } })

const walk = (node: any, out: any[] = []): any[] => {
  if (!node || typeof node !== 'object') return out
  out.push(node)
  for (const child of node.children ?? []) walk(child, out)
  return out
}

// Every Text and Button colour on the page that rule A does not allow: a hex neutral, `subtle`, anything else.
const badColours = async (ui: any): Promise<string[]> =>
  walk(await ui.drawn())
    .filter(n => (n.type === 'Text' || n.type === 'Button') && n.props?.color !== undefined && !ALLOWED.has(n.props.color))
    .map(n => `${n.type} ${n.props.color}`)

const textNode = async (ui: any, text: string) => walk(await ui.drawn()).find(n => n.type === 'Text' && n.children?.[0] === text)

// Two helpers at work go quiet (the owner saw 13 and 15 hours), the rest are done.
async function ownerCase($: any, clock: any, done = 12) {
  await spawn($, 'Denetim: hub, plan, projeler')
  await spawn($, '2. tur: savvy-progress ve küçük modlar')
  await modelStep($, 'a1', 'high')
  await modelStep($, 'a2', 'medium')
  await tool($, { tool: 'Read', file_path: '/Users/me/Projects/MODZ/mods/modz/hooks/hub.tsx', agentId: 'a1' })
  await tool($, { tool: 'Grep', pattern: 'PressRow', path: '/Users/me/Projects/MODZ/kit', agentId: 'a2' })
  await tool($, { tool: 'Bash', command: 'bin/modz check savvy-progress', description: 'Testleri çalıştır', agentId: 'a2' })
  await tool($, { tool: 'Edit', file_path: '/Users/me/Projects/MODZ/mods/savvy-progress/hooks/rows.tsx', old_string: 'a', new_string: 'b', agentId: 'a2' })
  await tool($, { tool: 'Write', file_path: '/Users/me/Projects/AjanEkibi/kanit/modz-tur2-rapor.md', content: '', agentId: 'a2' })
  for (let n = 3; n <= done + 2; n++) {
    await spawn($, `Küçük iş ${n}`)
    await finish($, `a${n}`)
  }
  await tool($, { tool: 'Read', file_path: '/w/last.ts', agentId: 'a2' })
  // Both go quiet past the two-minute mark. Minutes, not the owner's hours: each simulated second runs the mod's
  // one-second beat (about 9 ms of real time here), and the page says hours with the same words.
  await clock.advance(QUIET_FOR)
}

test('a helper silent for hours reads as silent: its own group, the waiting colour, never "Düşünüyor"', async ($: any, on: any) => {
  const { clock } = await setup($, on)
  await ownerCase($, clock, 5)
  const ui = await mount($)
  await ui.press({ key: 'open-a2' })
  const text = await pageText(ui)
  expect(text).not.toContain('Düşünüyor')
  expect(text).toContain('Sessiz')
  expect((await textNode(ui, "2 dk'dır ses yok"))?.props?.color).toBe('warning')
  // Nothing silent sits under "Çalışıyor": both quiet helpers are in the silent group.
  const groups = walk(await ui.drawn()).filter(n => n.props?.key === 'g-running')
  expect(groups).toHaveLength(0)
  expect(drawnByKey(await ui.drawn(), 'g-silent')).toBeDefined()
})

test('every word on the page takes strong, normal, quiet or an allowed theme key: no hex, no subtle grey', async ($: any, on: any) => {
  const { clock } = await setup($, on, { output: courierOutput })
  await ownerCase($, clock, 5)
  await couriers($, { clock, lang: 'tr', before: 7, tasks: ['ChatGPT işi', 'Gemini işi'] })
  await finish($, 'a5', 'error')
  const ui = await mount($)
  expect(await badColours(ui)).toEqual([])
  await ui.press({ key: 'open-a2' })
  expect(await badColours(ui)).toEqual([])
  await ui.press({ key: 'open-a5' })
  expect(await badColours(ui)).toEqual([])
})

test('each step in "Adımlar" leads with its kind\'s coloured icon, nothing under it waits for a hover, one press per row', async ($: any, on: any) => {
  const { clock } = await setup($, on)
  await ownerCase($, clock, 5)
  const ui = await mount($)
  await ui.press({ key: 'open-a2' })
  const steps = walk(drawnByKey(await ui.drawn(), 'steps-a2')).filter(n => typeof n.props?.key === 'string' && n.props.key.startsWith('ev-'))
  expect(steps.length).toBeGreaterThan(0)
  for (const step of steps) {
    const icon = walk(step).find(n => n.type === 'Svg')
    expect(icon?.props?.source).toMatch(/#[0-9A-Fa-f]{6}/)
    expect(icon?.props?.isInteractive).toBeUndefined()
  }
  // Nothing waits hidden under a step: a reveal in the list moved every step below it (owner, 2026-12-07).
  expect(steps.flatMap(step => walk(step)).filter(n => n.props?.display === 'none')).toEqual([])
  // Its tool and what it aimed at are said under it in the open card, quiet.
  expect(steps.some(step => walk(step).some(n => n.props?.key === 'aim'))).toBe(true)
  // The row's press keeps its key and label, open or folded.
  expect((await ui.find({ key: 'open-a2' }))?.props?.label).toBe('Detay')
  await ui.press({ key: 'open-a2' })
  expect((await ui.find({ key: 'open-a2' }))?.props?.label).toBe('Detay')
})

// --- Previews (bin/preview): the owner's case, 3 live + 5 done, one failed, nobody yet, an open card. ---

// A step whose command may hold a secret says nothing of what it aimed at (kit/secret.ts), like modz's cards. The
// made-up key is joined at run time so the repository's own secret guard does not take it for a real one.
test('a step whose command may hold a secret has no aim lines; its neighbours keep theirs', async ($: any, on: any) => {
  const { clock } = await setup($, on)
  await spawn($, 'Gizli iş')
  await modelStep($, 'a1', 'high')
  await tool($, { tool: 'Read', file_path: '/w/a.ts', agentId: 'a1' })
  await tool($, { tool: 'Bash', command: ['export GITHUB_TOKEN=', 'abcdef', 'ghijkl123 && gh pr list'].join(''), agentId: 'a1' })
  await clock.advance(SECOND)
  const ui = await mount($)
  await ui.press({ key: 'open-a1' })
  expect(await pageText(ui)).not.toContain('GITHUB_TOKEN')
  const aims = walk(await ui.drawn()).filter(n => n.props?.key === 'aim')
  expect(aims).toHaveLength(1)
})

const WIDTHS = [36, 50]

async function dump($: any, label: string, presses: string[] = []) {
  for (const [i, cols] of WIDTHS.entries()) {
    const ui = await mount($, cols)
    if (i === 0) for (const key of presses) await ui.press({ key })
    const tree = await ui.drawn()
    console.log(`@@TREE@@${label}-${cols}@@${JSON.stringify({ type: 'Box', props: { width: cols, overflow: 'hidden', flexDirection: 'column' }, children: [tree] })}`)
    await ui.unmount()
  }
}

test('preview: the owner\'s case, folded and open', async ($: any, on: any) => {
  const { clock } = await setup($, on, { output: courierOutput })
  await ownerCase($, clock)
  await couriers($, { clock, lang: 'tr', before: 41, tasks: ['ChatGPT ile köprü denetimi', 'Gemini ile tasarım'] })
  await dump($, 'cp-owner')
  await dump($, 'cp-owner-open', ['open-a2'])
})

test('preview: three at work and five done, one failed, an open running card', async ($, on) => {
  const { clock } = await setup($, on)
  for (const name of ['Rakipleri araştır', 'Grafikleri çiz', 'Açılış sayfasını kur', 'Metinleri yaz', 'Testleri yaz', 'Görselleri sıkıştır', 'Bağlantıları denetle', 'Sürüm notu']) await spawn($, name)
  for (const id of ['a1', 'a2', 'a3']) await modelStep($, id, 'high')
  await tool($, { tool: 'Read', file_path: '/w/site/src/hero.tsx', agentId: 'a1' })
  await tool($, { tool: 'WebSearch', query: 'rakip fiyatları', agentId: 'a1' })
  await tool($, { tool: 'Edit', file_path: '/w/site/src/hero.tsx', old_string: 'a', new_string: 'b', agentId: 'a3' })
  await tool($, { tool: 'Bash', command: 'npm test', description: 'Testleri çalıştır', agentId: 'a2' })
  for (const id of ['a4', 'a5', 'a6', 'a7']) await finish($, id)
  await finish($, 'a8', 'error')
  await clock.advance(40 * SECOND)
  await dump($, 'cp-mixed')
  await dump($, 'cp-mixed-open', ['open-a1'])
})

test('preview: nobody yet', async ($, on) => {
  await setup($, on)
  await dump($, 'cp-empty')
})

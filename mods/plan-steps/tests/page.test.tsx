import { expect, mock, test } from 'claude-code/testing'
import { helperTask, outsideOfAgents } from '../hooks/plan-page'
import { planPane } from '../hooks/pane'
import { words } from '../hooks/words'

// The desktop Plan page's words: who works on the step under way, the first line between two steps, and what a done
// step says when it was ticked without its work being seen.

const MIN = 60_000

const paneOf = {
  plugin: 'plan-steps', component: 'Pane', requestId: 'plan-steps', surface: 'desktop', viewport: { columns: 160, rows: 40 },
  props: { title: 'Plan', isFocused: false, bodyColumns: 52, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

async function setup($: any, on: any) {
  const clock = mock.clock(on)
  mock.env(on, { MODZ_LANG: 'tr' })
  for (const name of ['command.register', 'ui.log', 'ui.status']) on(name, () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/w' }))
  on('config.list', () => ({ value: [] }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.render', () => ({ type: 'engine', ref: 1 }))
  on('fs.read', () => ({ value: '' }))
  let agents = 0
  on('tool.call', (_: any, e: any) => (e.tool === 'Agent' ? { result: { status: 'async_launched', agentId: `ag-${++agents}`, content: [] } } : { result: 'ok' }))
  on('turn.start', (_: any, e: any) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })
  return clock
}

type Status = 'pending' | 'in_progress' | 'completed'
const todos = (list: [string, Status][]) => ({ tool: 'TodoWrite', todos: list.map(([content, status]) => ({ content, status, activeForm: content })) })

async function textOf($: any, key: string): Promise<string> {
  await $.command.run({ command: 'steps', args: '' })
  const pane = await $.ui.mount(paneOf)
  const text = String((await pane.find({ type: 'Box', key }))?.text ?? '')
  await pane.unmount()
  return text
}

test('two helpers on the step under way are named under one line, one bullet each', async ($: any, on: any) => {
  const clock = await setup($, on)
  await $.tool.call(todos([['Metni yaz', 'in_progress'], ['Yayına al', 'pending']]))
  await $.tool.call({ tool: 'Agent', description: 'Başlık seçenekleri', prompt: 'p' })
  await $.tool.call({ tool: 'Agent', description: 'Rakip sözleri', prompt: 'p' })
  await clock.advance(2 * MIN)

  expect(await textOf($, 'step-metni-yaz')).toBe('Metni yaz2 yardımcı ajan bu adımda çalışıyor:•  Başlık seçenekleri•  Rakip sözleri2 dk sürüyor')
})

test('between two steps the first line names the next one and its place', async ($: any, on: any) => {
  await setup($, on)
  await $.tool.call(todos([['Metni yaz', 'completed'], ['Görselleri hazırla', 'pending'], ['Yayına al', 'pending']]))

  expect(await textOf($, 'head')).toBe('Sıradaki: adım 2/3Kaynak: görev listesi')
})

test('a step ticked with others, never seen under way, says so instead of a time', async ($: any, on: any) => {
  await setup($, on)
  await $.tool.call(todos([['Metni yaz', 'pending'], ['Yayına al', 'pending']]))
  await $.tool.call(todos([['Metni yaz', 'completed'], ['Yayına al', 'in_progress']]))

  expect(await textOf($, 'step-metni-yaz')).toBe('Metni yaztoplu işaretlendi')
})

test('several steps ticked together say so once, under the last of them', async ($: any, on: any) => {
  await setup($, on)
  await $.tool.call(todos([['Bir', 'pending'], ['İki', 'pending'], ['Üç', 'pending'], ['Dört', 'pending']]))
  await $.tool.call(todos([['Bir', 'completed'], ['İki', 'completed'], ['Üç', 'completed'], ['Dört', 'in_progress']]))

  expect(await textOf($, 'step-bir')).toBe('Bir')
  expect(await textOf($, 'step-iki')).toBe('İki')
  expect(await textOf($, 'step-uc')).toBe('ÜçBu 3 adım birlikte bitti diye işaretlendi; ne zaman yapıldıkları görülmedi')
})

test('two steps in progress at once both read as under way, the first line counts them and the next how many are done', async ($: any, on: any) => {
  await setup($, on)
  await $.tool.call(todos([['Konuyu seç', 'completed'], ['Metni yaz', 'in_progress'], ['Görselleri hazırla', 'in_progress'], ['Yayına al', 'pending']]))
  await $.command.run({ command: 'steps', args: '' })
  const pane = await $.ui.mount(paneOf)
  const head = String((await pane.find({ type: 'Box', key: 'head' }))?.text ?? '')
  const titles = (await pane.findAll({ type: 'Text' })).filter((t: any) => t.props.weight === 'semibold').map((t: any) => t.text)
  await pane.unmount()

  // No step number in the head says how far the plan got: the done count does, once.
  expect(head).toBe('4 adımdan 2 tanesi aynı anda sürüyorKaynak: görev listesi · 1/4 adım bitti')
  expect(titles).toContain('Metni yaz')
  expect(titles).toContain('Görselleri hazırla')
})

test('steps done out of order keep their count: "Step 4/5" over one done step says so', async ($: any, on: any) => {
  await setup($, on)
  await $.tool.call(todos([['Konuyu seç', 'pending'], ['Metni yaz', 'pending'], ['Görselleri hazırla', 'completed'], ['Yayına al', 'in_progress'], ['Duyur', 'pending']]))
  await $.command.run({ command: 'steps', args: '' })
  const pane = await $.ui.mount(paneOf)
  const head = String((await pane.find({ type: 'Box', key: 'head' }))?.text ?? '')
  await pane.unmount()

  expect(head).toBe('Adım 4/5 sürüyorKaynak: görev listesi · 1/5 adım bitti')
})

test("where the plan's last move is unknown (the hub's page) no wait is told, nor that Claude works on it", () => {
  const steps = [{ key: 'a', title: 'Metni yaz', status: 'in_progress', checksDone: 0, checksTotal: 0 }, { key: 'b', title: 'Yayına al', status: 'pending', checksDone: 0, checksTotal: 0 }]
  const ui = { Box: 'Box', Text: 'Text', Svg: 'Svg' }
  const tree = JSON.stringify(planPane(ui, { plan: { source: 'görev listesi', steps } as never, tracks: {}, now: 1e12, theme: 'auto', touchedAt: null }, { surface: 'desktop', columns: 52 } as never))

  expect(tree.includes(words().waiting)).toBe(false)
  expect(tree.includes(words().claudeOn)).toBe(false)
})

test('a courier savvy-progress recognised is named by its outside worker; a prefix alone names nothing', async () => {
  const outside = outsideOfAgents([
    { toolUseId: 'tu-1', outside: { worker: 'chatgpt', task: 'köprü betiğini incele' } },
    { toolUseId: 'tu-2', outside: { worker: 'gemini', task: 'belgeyi gözden geçir' } },
    { toolUseId: 'tu-3' },
    null,
  ])
  expect(helperTask({ key: 'tu-1', description: 'Sol: köprü betiğini incele' }, outside)).toBe('↗ ChatGPT: köprü betiğini incele')
  expect(helperTask({ key: 'tu-2', description: 'neon:belgeyi gözden geçir' }, outside)).toBe('↗ Gemini: belgeyi gözden geçir')
  expect(helperTask({ key: 'tu-3', description: 'Sol: menüyü düzelt' }, outside)).toBe('Sol: menüyü düzelt')
  expect(outsideOfAgents(undefined)).toEqual({})
})

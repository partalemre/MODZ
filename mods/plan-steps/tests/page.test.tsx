import { expect, mock, test } from 'claude-code/testing'
import { helperTask } from '../hooks/plan-page'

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

  expect(await textOf($, 'step-metni-yaz')).toBe('Metni yaz2 yardımcı ajan bu adımda çalışıyor:•  Başlık seçenekleri•  Rakip sözleri2dk sürüyor')
})

test('between two steps the first line names the next one and its place', async ($: any, on: any) => {
  await setup($, on)
  await $.tool.call(todos([['Metni yaz', 'completed'], ['Görselleri hazırla', 'pending'], ['Yayına al', 'pending']]))

  expect(await textOf($, 'head')).toBe('Sıradaki adım 2/3: Görselleri hazırlaKaynak: görev listesi')
})

test('a step ticked with others, never seen under way, says so instead of a time', async ($: any, on: any) => {
  await setup($, on)
  await $.tool.call(todos([['Metni yaz', 'pending'], ['Yayına al', 'pending']]))
  await $.tool.call(todos([['Metni yaz', 'completed'], ['Yayına al', 'in_progress']]))

  expect(await textOf($, 'step-metni-yaz')).toBe('Metni yazbaşka adımlarla birlikte bitti diye işaretlendi; ne zaman yapıldığı görülmedi')
})

test('a courier on the step is named by its outside worker, never as a plain helper', async () => {
  expect(helperTask('Sol: köprü betiğini incele')).toBe('↗ ChatGPT · Sol: köprü betiğini incele')
  expect(helperTask('neon:belgeyi gözden geçir')).toBe('↗ Gemini · Neon: belgeyi gözden geçir')
  expect(helperTask('Solve the login bug')).toBe('Solve the login bug')
})

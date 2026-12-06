import { expect, mock, test } from 'claude-code/testing'

// Rule A: words take the app's own inks: a Text or Button carries a theme key for a state or a kind, never a hex or
// a grey key. Rule C/E: a done step's tick is green, and its row reveals what was done there while hovered.

const KEYS = new Set(['claude', 'success', 'warning', 'error', 'suggestion', 'permission', 'merged'])

function strayInks(node: any, out: string[] = []): string[] {
  if (node === null || typeof node !== 'object') return out
  if (Array.isArray(node)) {
    node.forEach(child => strayInks(child, out))
    return out
  }
  if (node.type === 'Text' || node.type === 'Button') {
    for (const name of ['color', 'backgroundColor']) {
      const value = node.props?.[name]
      if (value !== undefined && !KEYS.has(String(value))) out.push(`${node.type}.${name}=${value}`)
    }
  }
  for (const child of node.children ?? []) strayInks(child, out)
  return out
}

const paneOf = (surface: string) => ({
  plugin: 'plan-steps', component: 'Pane', requestId: 'plan-steps', surface, viewport: { columns: 160, rows: 40 },
  props: { title: 'Plan', isFocused: false, bodyColumns: 52, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
})

async function setup($: any, on: any) {
  mock.clock(on)
  mock.env(on, { MODZ_LANG: 'tr' })
  for (const name of ['command.register', 'ui.log', 'ui.status']) on(name, () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/w' }))
  on('config.list', () => ({ value: [] }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.render', () => ({ type: 'engine', ref: 1 }))
  on('fs.read', () => ({ value: '' }))
  on('tool.call', () => ({ result: 'ok' }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })
}

type Status = 'pending' | 'in_progress' | 'completed'
const todos = (list: [string, Status][]) => ({ tool: 'TodoWrite', todos: list.map(([content, status]) => ({ content, status, activeForm: content })) })

async function planned($: any) {
  await $.tool.call(todos([['Metni yaz', 'in_progress'], ['Yayına al', 'pending']]))
  await $.tool.call({ tool: 'Edit', file_path: '/w/metin.md', old_string: 'a', new_string: 'b' })
  await $.tool.call(todos([['Metni yaz', 'completed'], ['Yayına al', 'in_progress']]))
  await $.command.run({ command: 'steps', args: '' })
}

for (const surface of ['desktop', 'terminal']) {
  test(`no stray ink on Text or Button on the ${surface}`, async ($: any, on: any) => {
    await setup($, on)
    await planned($)
    const pane = await $.ui.mount(paneOf(surface))

    expect(strayInks(await pane.drawn())).toEqual([])
  })
}

test('a done step: a green tick, and its row reveals its files while hovered', async ($: any, on: any) => {
  await setup($, on)
  await planned($)
  const pane = await $.ui.mount(paneOf('desktop'))
  const row = await pane.find({ type: 'Box', key: 'step-metni-yaz' })
  const drawn = JSON.stringify(row)

  expect(drawn).toContain('var(--ok)')
  expect(drawn).toContain('"display":"none"')
  expect(drawn).toContain('"hover":{"display":"flex"}')
  // In the flow under the words: a floating card sat on the rows below it.
  expect(drawn).not.toContain('"position":"absolute"')
  expect(drawn).toContain('metin.md')
})

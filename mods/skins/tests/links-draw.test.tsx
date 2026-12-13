import type { On, RenderElement } from 'claude-code'
import { expect, test } from 'claude-code/testing'

import { runSkin, start, stubEngine } from './world'

// Stands for the reply as Claude Code draws it.
const STOCK: RenderElement = { type: 'Text', props: {}, children: ['stock reply'] }

const reply = (surface: 'desktop' | 'terminal', text: string) =>
  ({ plugin: 'skins', viewport: { columns: 100, rows: 30 }, surface, component: 'AssistantMessage', requestId: `r-${surface}`, props: { text, isFirstOfReply: true } }) as const

type Node = { type?: string; props?: Record<string, unknown>; children?: readonly (Node | string)[] }

// The words a drawing shows, in order: what a reader sees, list markers left out.
const wordsOf = (node: Node | string | undefined): string => {
  if (typeof node === 'string') return node
  if (node?.type === 'Markdown') return String(node.props?.text ?? '')
  const inner = (node?.children ?? []).map(wordsOf)

  return node?.type === 'Text' || node?.type === 'Link' ? inner.join('') : inner.filter(Boolean).join('\n')
}

const engineDraws = (on: On) => on('ui.render', () => STOCK)

const TEXT = 'See [the PR](https://github.com/a/b/pull/7), the **docs** at https://a.dev and `x`.\n\n- [repo](https://github.com/a/b)\n- [risky](http://a.example)'

test('a desktop reply draws its links in the colour of their kind, saying every word the markdown says', async ($, on) => {
  stubEngine(on)
  engineDraws(on)
  await start($)

  const ui = await $.ui.mount(reply('desktop', TEXT))
  const links = (await ui.findAll({ type: 'Link' })) as Node[]
  const inks = links.map(link => [link.props?.href, (link.children?.[0] as Node).props?.color])

  expect(inks).toEqual([
    // Tidemark's own colours on the dark theme: Iris, Moss, Tide.
    ['https://github.com/a/b/pull/7', '#b19cf3'],
    ['https://a.dev', '#6fc593'],
    ['https://github.com/a/b', '#7fb6e8'],
  ])
  // The stand-in for the app's drawing sits beneath; a real engine hands back a reference the skin drops.
  const root = (await ui.find({ type: 'Box' })) as Node
  expect(wordsOf(root.children?.[0])).toBe('See the PR, the docs at https://a.dev and x.\n•\nrepo\n•\n[risky](<http://a.example>)')
  await ui.unmount()
})

test('a list item\'s marker stands at its first line, whatever the item\'s length and depth', async ($, on) => {
  stubEngine(on)
  engineDraws(on)
  await start($)

  const long = 'a sentence long enough to wrap over several lines in the chat column '.repeat(3)
  const ui = await $.ui.mount(reply('desktop', `1. ${long}[repo](https://github.com/a/b)\n   - ${long}\n   - short`))
  const rows = ((await ui.findAll({ type: 'Box' })) as Node[]).filter(box => box.props?.flexDirection === 'row')

  expect(rows).toHaveLength(3)
  for (const row of rows) expect(row.props?.alignItems).toBe('flex-start')
  await ui.unmount()
})

test('a line with a file link, or any link the desktop makes only in markdown, stays markdown and still opens', async ($, on) => {
  stubEngine(on)
  engineDraws(on)
  await start($)

  const ui = await $.ui.mount(reply('desktop', 'Changed [a.ts](src/a.ts) and [docs](https://a.dev).\n\nSee [b](https://b.dev).'))
  const leaf = (await ui.find({ type: 'Markdown' })) as Node

  expect(leaf.props?.text).toBe('Changed [a.ts](<file:///work/src/a.ts>) and [docs](<https://a.dev>).')
  await ui.unmount()
})

// The engine's own rule: a Link that is not https: (or this machine's http://localhost) is drawn as plain text.
test('a plain http link is never a Link, which the desktop would leave unpressable; with nothing left to colour the reply is the app\u2019s', async ($, on) => {
  stubEngine(on)
  engineDraws(on)
  await start($)

  const ui = await $.ui.mount(reply('desktop', 'Local [app](http://localhost:3000/) and [old](http://a.example) and [web](https://a.dev)'))
  expect(await ui.find({ type: 'Link' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: 'stock reply' })).toBeDefined()
  await ui.unmount()

  const local = await $.ui.mount(reply('desktop', 'Open [the app](http://localhost:3000/).'))
  expect(((await local.find({ type: 'Link' })) as Node).props?.href).toBe('http://localhost:3000/')
  await local.unmount()
})

test('the terminal, a reply without links, and links switched off keep the app’s own drawing', async ($, on) => {
  stubEngine(on)
  engineDraws(on)
  await start($)

  for (const mounted of [reply('terminal', TEXT), reply('desktop', 'No links here, **bold** only.'), { ...reply('desktop', TEXT), props: { text: TEXT, isFirstOfReply: true, isSummary: true as const } }]) {
    const ui = await $.ui.mount(mounted)
    expect(await ui.find({ type: 'Link' })).toBeUndefined()
    expect(await ui.find({ type: 'Text', text: 'stock reply' })).toBeDefined()
    await ui.unmount()
  }

  await runSkin($, 'links off')
  const off = await $.ui.mount(reply('desktop', TEXT))
  expect(await off.find({ type: 'Link' })).toBeUndefined()
  expect(await off.find({ type: 'Text', text: 'stock reply' })).toBeDefined()
})

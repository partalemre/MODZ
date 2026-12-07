// A look's picture on the Görünüm page is drawn in the look's own colours and on the page the chat really has: the
// app's own while the look does not paint the app, the look's once "Uygulamayı boya" is on.
import { expect, test } from 'claude-code/testing'

import { groundOf } from '../hooks/look-pictures'
import { SKINS } from '../hooks/themes'
import { runSkin, start, stubEngine } from './world'

type Node = { type?: string; props?: Record<string, unknown>; children?: readonly unknown[] }

const PANE = {
  plugin: 'skins',
  viewport: { columns: 100, rows: 30 },
  surface: 'desktop',
  component: 'Pane',
  requestId: 'skins-settings',
  props: { title: 'Görünüm', isFocused: true, bodyColumns: 50, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

function nodes(tree: unknown): Node[] {
  if (typeof tree !== 'object' || tree === null) return []
  const node = tree as Node

  return [node, ...(node.children ?? []).flatMap(nodes)]
}

test('desktop: a look\u2019s picture is drawn in its real colours, on the page the chat really has', async ($, on) => {
  stubEngine(on)
  await start($)
  const dracula = SKINS.find(skin => skin.name === 'dracula')
  if (dracula === undefined) throw new Error('dracula is a built-in look')
  const pictureOf = async () => {
    const ui = await $.ui.mount(PANE)
    const tile = await ui.find({ key: 'tile-skin-dracula' })
    await ui.unmount()

    return String(nodes(tile).find(node => node.type === 'Svg')?.props?.source)
  }
  const shut = await pictureOf()
  // Its accent, its command mark, and its links in the colour a file link takes (link-rows.tsx).
  for (const hex of [dracula.palette.user, dracula.palette.run, dracula.palette.write]) expect(shut).toContain(hex)
  expect(shut, 'the app keeps its own page while the look does not paint it').not.toContain(groundOf(dracula, false))

  await runSkin($, 'app on')
  expect(await pictureOf()).toContain(groundOf(dracula, false))
})

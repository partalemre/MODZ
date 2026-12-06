// The kit's kept drawings (a drawing built once per what it shows), and the hub's row marks on the desktop: a mark's
// source changes only with its row's state, so an unchanged row is drawn the same.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { stableDrawings } from '../hooks/kit/stable'
import type { HubCard } from '../types'
import { stubWorld } from './world'

const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50 } } as const

const drawing = (source: string) => ({ source, alt: source, height: 1 })

test('a kept drawing is built once per what it shows: entering first, a change later, entering again after a reset', () => {
  const kept = stableDrawings()
  const phases: string[] = []
  const build = (phase: string) => {
    phases.push(phase)

    return drawing(`${phase}-${phases.length}`)
  }
  const first = kept.draw('row', { detail: 'a' }, build)
  expect(kept.draw('row', { detail: 'a' }, build)).toBe(first)
  kept.draw('row', { detail: 'b' }, build)
  kept.reset()
  kept.draw('row', { detail: 'b' }, build)

  expect(phases).toEqual(['enter', 'change', 'enter'])
})

const testsMod = {
  name: 'test-badge',
  register(on: any) {
    on('command.run', { command: 'say' }, async ($: any, e: any, next: any) => {
      await $.state.set({ plugin: 'test-badge', key: 'hub' }, JSON.parse(e.args))

      return next(e)
    })
  },
}

const card = (detail: string, tone: HubCard['tone'], at: number): HubCard => ({ pane: 'tests', detail, tone, at })

// Each row's mark by its row's key: a row is a keyed Box whose first picture is its pixel mark.
const firstSvg = (node: any): any => (node?.type === 'Svg' ? node : (node?.children ?? []).map(firstSvg).find(Boolean))
const marks = async (ui: any): Promise<Record<string, string>> => Object.fromEntries((await ui.findAll({ type: 'Box' }))
  .filter((box: any) => /^row-/.test(String(box.props.key)))
  .map((box: any) => [String(box.props.key).replace(/^row-/, 'icon-'), String(firstSvg(box)?.props.source)]))

test('a changed card changes only its own row: the other marks keep their sources', { timeoutMs: 20_000, plugins: [testsMod] }, async ($: any, on: any) => {
  stubWorld(on)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const say = (value: HubCard) => $.command.run({ command: 'say', args: JSON.stringify(value) })
  await say(card('41/42 geçti', 'bad', 1))
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const before = await marks(ui)

  await say(card('42/42 geçti', 'ok', 2))
  const after = await marks(ui)

  expect(Object.keys(after).filter(key => after[key] !== before[key])).toEqual(['icon-tests'])
  expect(await ui.find({ type: 'Text', text: /^42\/42 geçti$/ })).toBeDefined()
})

test('every mark wears the colour of its mod; live work breathes, a quiet row is still', { timeoutMs: 20_000, plugins: [testsMod] }, async ($: any, on: any) => {
  stubWorld(on)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  await $.command.run({ command: 'say', args: JSON.stringify(card('Çalışıyor 12/42', 'live', 1)) })
  const all = await marks(await $.ui.mount({ ...PANE, surface: 'desktop' }))

  expect(all['icon-tests']).toMatch(/<g class="fg-ok breathe"><rect/)
  expect(all['icon-checkpoints']).toMatch(/<g class="fg-ok"><rect/)
  expect(all['icon-plan']).toMatch(/<g class="fg-plan"><rect/)
})

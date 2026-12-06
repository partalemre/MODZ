// The pane in motion on the desktop (kit/moving.ts): every drawing is an interactive frame that enters as the pane
// opens, keeps its very source while what it shows is unchanged (the once-a-second tick and new calls included), and
// enters again when the pane opens anew. The drawings are few: each agent's crab, standing still, and the live dot of
// a running agent, the only thing that breathes; the words are native text.
import { expect } from 'claude-code/testing'

import { pulseSvg } from '../hooks/pane-svg'
import { test, PANE, SECOND, mainEnd, mainStart, setup, threeRunning, tool } from './fixtures'

const mount = ($: any) => $.ui.mount({ ...PANE, surface: 'desktop' })
const sources = async (ui: any): Promise<string[]> => (await ui.findAll({ type: 'Svg' })).map((svg: any) => svg.props.source as string)
const texts = async (ui: any) => (await ui.findAll({ type: 'Text' })).map((t: any) => t.text ?? '').join('\n')

test('desktop: the drawings cascade in as frames, live work moves, and the one-second tick leaves them as they were', async ($: any, on: any) => {
  const { clock } = await setup($, on)
  await threeRunning($)
  const ui = await mount($)
  await ui.press({ key: 'open-a3' })
  const svgs = await ui.findAll({ type: 'Svg' })
  const drawn = await sources(ui)
  // The frames: a step's kind icon is a still image, outside the cascade.
  const frames = (await ui.findAll({ type: 'Svg' })).filter((svg: any) => svg.props.isInteractive === true).map((svg: any) => svg.props.source as string)

  // Three crabs and three live dots as frames; the open card adds its one step's kind icon, a still image (no frame).
  expect(svgs.map((svg: any) => svg.props.alt).sort()).toEqual(['Mako · tasarım', 'Nori · kod yazımı', 'Pip · arama', 'değişiklik', 'çalışıyor', 'çalışıyor', 'çalışıyor'])
  expect(svgs.filter((svg: any) => svg.props.alt !== 'değişiklik').every((svg: any) => svg.props.isInteractive === true && svg.props.width > 0 && svg.props.height > 0)).toBe(true)
  expect(frames.every((source: string) => source.includes(':root{color-scheme:light dark}') && source.includes('class="m-in"'))).toBe(true)
  expect(drawn.some(source => /m-shine|m-ripple/.test(source))).toBe(false)
  expect(drawn.filter(source => source.includes('f-edit live')).length).toBe(3)
  expect(pulseSvg()).toContain('f-edit live')
  // The crabs stand still: none of them moves its legs.
  expect(drawn.some(source => source.includes('class="c-') && /class="c-[^"]*\brun\b/.test(source))).toBe(false)

  // The clocks count on in native text, by the minute (no redraw a second); no drawing is rebuilt for them.
  await clock.advance(3 * SECOND)
  expect(await texts(ui)).not.toContain('0:03')
  await clock.advance(57 * SECOND)
  expect(await texts(ui)).toContain('1:00')
  expect(await sources(ui)).toEqual(drawn)
  // A new call changes the words, not the drawings.
  await tool($, { tool: 'Read', file_path: '/w/site/README.md', agentId: 'a1' })
  expect(await sources(ui)).toEqual(drawn)
})

test('desktop: a change redraws in place, and opening the pane again brings every drawing in again', async ($: any, on: any) => {
  await setup($, on)
  const toggle = () => $.command.run({ command: 'agents-info', args: '' })
  await toggle()
  // The empty page's home crab wakes when a turn starts: the same drawing, redrawn where it stands.
  const ui = await mount($)
  const [asleep] = await sources(ui)
  expect(asleep).toContain('class="m-in"')
  await mainStart($, 'Look around')
  const [awake] = await sources(ui)
  expect(awake).not.toBe(asleep)
  expect(awake).not.toContain('class="m-in"')
  await mainEnd($)

  await ui.unmount()
  // Closed, then opened again.
  await toggle()
  await toggle()
  expect((await sources(await mount($))).every(source => source.includes('class="m-in"'))).toBe(true)
})

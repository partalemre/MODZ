// The pane in motion on the desktop (kit/moving.ts): each step's piece of the path is an interactive frame that
// enters as the pane opens, the step under way breathes one live dot, and the 30-second tick rebuilds nothing: the
// times are text. A step that finishes gets its tick drawn once; nothing else moves.
import { expect, test } from 'claude-code/testing'

import { MIN, seen, todos, UNDER_WAY, world } from './world'

const SECOND = 1_000
const TICK = 30 * SECOND
const RUN = 10 * MIN - 20 * SECOND

const paneOf = () => ({
  plugin: 'plan-steps', component: 'Pane', requestId: 'plan-steps', surface: 'desktop', viewport: { columns: 160, rows: 40 },
  props: { title: 'Plan', isFocused: false, bodyColumns: 56, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
}) as const

const sources = async (pane: any) => (await pane.findAll({ type: 'Svg' })).map((svg: any) => svg.props.source as string)

async function opened($: any, on: any) {
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('fs.read', () => ({ value: '' }))
  await world($, on)
  await $.tool.call(UNDER_WAY)
  await seen.clock.advance(RUN)
  await $.command.run({ command: 'steps', args: '' })

  return $.ui.mount(paneOf())
}

test('desktop: each step enters as a frame, and only the step under way breathes', async ($: any, on: any) => {
  const pane = await opened($, on)
  const svgs = await pane.findAll({ type: 'Svg' })
  const [done, current, next] = await sources(pane)

  expect(svgs).toHaveLength(3)
  for (const svg of svgs) {
    expect(svg.props.isInteractive).toBe(true)
    expect(svg.props.width).toBeGreaterThan(0)
    expect(svg.props.height).toBeGreaterThan(0)
    expect(svg.props.source).toContain(':root{color-scheme:light dark}')
    expect(svg.props.source).toContain('class="m-in"')
  }
  expect(done).toContain('data-m-done')
  expect(current).toContain('class="f-edit breathe"')
  expect(next).not.toContain('breathe')
  expect(done).not.toContain('breathe')
})

test('desktop: the clock rebuilds no drawing; a finished step draws its tick once and the next one comes alive', async ($: any, on: any) => {
  const pane = await opened($, on)
  const first = await sources(pane)

  await seen.clock.advance(TICK)
  await seen.clock.advance(TICK)
  expect(await sources(pane)).toEqual(first)

  await $.tool.call(todos([['Write the types', 'completed'], ['Draw the band', 'completed'], ['Write the README', 'in_progress']]))
  const [, ticked, live] = await sources(pane)
  expect(ticked).toContain('m-draw')
  expect(ticked).toContain('m-flash')
  expect(ticked).not.toContain('breathe')
  expect(live).toContain('class="f-edit breathe"')
  expect((await sources(pane))[0]).toBe(first[0])
})

test('desktop: the plan enters again when the pane opens anew, and a quiet plan does not breathe', async ($: any, on: any) => {
  const pane = await opened($, on)
  const first = await sources(pane)
  await seen.clock.advance(2 * TICK)
  // Nothing changed, so the frames are kept as they are: no second entrance.
  expect(await sources(pane)).toEqual(first)

  // The desktop mounts a pane anew as it opens.
  await pane.unmount()
  await $.command.run({ command: 'steps', args: '' })
  const again = await $.ui.mount(paneOf())
  expect((await sources(again))[1]).toContain('class="m-in"')

  await seen.clock.advance(45 * MIN)
  expect((await sources(again))[1]).not.toContain('class="f-edit breathe"')
})

test('desktop: the empty pane is text alone', async ($: any, on: any) => {
  on('ui.open', () => ({ value: { isPlaced: true } }))
  await world($, on)
  await $.command.run({ command: 'steps', args: '' })
  const pane = await $.ui.mount(paneOf())

  expect(await pane.find({ type: 'Svg' })).toBeUndefined()
  expect((await pane.findAll({ type: 'Text' }))[0]?.text).toBe('No plan yet')
})

test('desktop: the first line says where the plan is in each state, and never a percent', async ($: any, on: any) => {
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('fs.read', () => ({ value: '' }))
  await world($, on)
  const draw = async (statuses: string[]) => {
    await $.tool.call({ tool: 'TodoWrite', todos: statuses.map((status, n) => ({ content: `Job ${n}`, activeForm: `Job ${n}`, status })) })
    const pane = await $.ui.mount(paneOf())
    const head = String((await pane.find({ type: 'Box', key: 'head' }))?.text ?? '')
    const breathes = (await sources(pane)).some((source: string) => source.includes('breathe'))
    await pane.unmount()

    return { head, breathes }
  }
  const unstarted = await draw(['pending', 'pending', 'pending'])
  expect(unstarted.head).toBe('Next, step 1 of 3: Job 0From the task list · not started')

  const running = await draw(['in_progress', 'pending', 'pending', 'pending'])
  expect(running.head).toBe('Step 1 of 4: Job 0From the task list')
  expect(running.head).not.toContain('%')
  expect(running.breathes).toBe(true)

  const done = await draw(['completed', 'completed'])
  expect(done.head).toBe('All 2 steps doneFrom the task list')
  expect(done.breathes).toBe(false)
})

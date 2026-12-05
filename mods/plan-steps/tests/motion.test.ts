// The Plan page in motion on the desktop: one picture on top, the plan as a journey (plan-hero.ts), in an
// interactive frame whose source stays byte-identical while nothing changes. A step that finishes pops its stone in
// and draws its tick, then the crab walks to the next stone; a helper who arrives hops in; the next change of any kind
// drops those cues, so nothing plays twice. Each step's own mark is a still image.
import { expect, test } from 'claude-code/testing'

import { MIN, seen, todos, UNDER_WAY, world } from './world'

const SECOND = 1_000
const TICK = 30 * SECOND
const RUN = 10 * MIN - 20 * SECOND

const paneOf = () => ({
  plugin: 'plan-steps', component: 'Pane', requestId: 'plan-steps', surface: 'desktop', viewport: { columns: 160, rows: 40 },
  props: { title: 'Plan', isFocused: false, bodyColumns: 56, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
}) as const

// The journey is the page's first drawing.
const journey = async (pane: any): Promise<any> => (await pane.findAll({ type: 'Svg' }))[0]
const sourceOf = async (pane: any): Promise<string> => String((await journey(pane))?.props.source ?? '')

async function opened($: any, on: any) {
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('fs.read', () => ({ value: '' }))
  await world($, on, { isAgentAsync: true })
  await $.tool.call(UNDER_WAY)
  await seen.clock.advance(RUN)
  await $.command.run({ command: 'steps', args: '' })

  return $.ui.mount(paneOf())
}

test('desktop: the journey is one interactive frame on top, settled as the pane opens; the marks are still images', async ($: any, on: any) => {
  const pane = await opened($, on)
  const hero = await journey(pane)
  const svgs = await pane.findAll({ type: 'Svg' })

  expect(hero.props.isInteractive).toBe(true)
  expect(hero.props.width).toBeGreaterThan(300)
  expect(hero.props.width).toBeLessThan(56 * 9)
  expect(hero.props.source).toContain(':root{color-scheme:light dark}')
  expect(hero.props.source).toContain('prefers-reduced-motion')
  expect(hero.props.source).toContain('class="ring"')
  expect(hero.props.source).not.toContain('class="walkin"')
  expect(hero.props.source).not.toContain('class="pop"')
  expect(hero.props.alt).toContain('Step')
  for (const mark of svgs.slice(1)) expect(mark.props.isInteractive).toBeUndefined()
})

test('desktop: the clock rebuilds nothing; a finished step pops and ticks, the crab walks on, once', async ($: any, on: any) => {
  const pane = await opened($, on)
  const first = await sourceOf(pane)
  await seen.clock.advance(TICK)
  await seen.clock.advance(TICK)
  expect(await sourceOf(pane)).toBe(first)

  await $.tool.call(todos([['Write the types', 'completed'], ['Draw the band', 'completed'], ['Write the README', 'in_progress']]))
  const moved = await sourceOf(pane)
  expect(moved).toContain('class="pop"')
  expect(moved).toContain('class="tk"')
  expect(moved).toContain('class="walkin"')
  expect(moved).toContain('class="lit grow"')
  await seen.clock.advance(TICK)
  expect(await sourceOf(pane)).toBe(moved)

  await $.tool.call({ tool: 'Agent', description: 'Proofread the README', prompt: 'p' })
  const arrived = await sourceOf(pane)
  expect(arrived).toContain('class="hop"')
  expect(arrived).not.toContain('class="walkin"')
  expect(arrived).not.toContain('class="pop"')
})

test('desktop: a pane opened anew shows the journey settled, and a quiet plan does not ring', { timeoutMs: 20_000 }, async ($: any, on: any) => {
  const pane = await opened($, on)
  await $.tool.call(todos([['Write the types', 'completed'], ['Draw the band', 'completed'], ['Write the README', 'in_progress']]))
  expect(await sourceOf(pane)).toContain('class="walkin"')

  await pane.unmount()
  await $.command.run({ command: 'steps', args: '' })
  const again = await $.ui.mount(paneOf())
  expect(await sourceOf(again)).not.toContain('class="walkin"')

  await seen.clock.advance(45 * MIN)
  expect(await sourceOf(again)).not.toContain('class="ring"')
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
    const rings = (await sourceOf(pane)).includes('class="ring"')
    await pane.unmount()

    return { head, rings }
  }
  const unstarted = await draw(['pending', 'pending', 'pending'])
  expect(unstarted.head).toBe('Next, step 1 of 3: Job 0Source: task list · not started')
  expect(unstarted.rings).toBe(false)

  const running = await draw(['in_progress', 'pending', 'pending', 'pending'])
  expect(running.head).toBe('Step 1 of 4: Job 0Source: task list')
  expect(running.head).not.toContain('%')
  expect(running.rings).toBe(true)

  const done = await draw(['completed', 'completed'])
  expect(done.head).toBe('All 2 steps doneSource: task list')
  expect(done.rings).toBe(false)
})

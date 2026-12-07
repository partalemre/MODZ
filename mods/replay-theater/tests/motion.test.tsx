// The pane in motion on the desktop (kit/moving.ts): every drawing is an interactive frame that enters as the pane
// opens, a step's drawings follow its edit rather than its place, the age reading on is words that touch no drawing,
// and a diff wider than the pane still scrolls sideways in its frame.
import { expect, test } from 'claude-code/testing'

import { newWorld, paneOf, plannedTurn, replayCommand, setup, startWithArchive } from './fixtures'

const sources = async (pane: any): Promise<string[]> => (await pane.findAll({ type: 'Svg' })).map((svg: any) => svg.props.source as string)
// Past a minute, so "just now" reads "1m ago".
const PAST_MINUTE_MS = 61_000
const LONG_LINE = `export const banner = '${'welcome to the station, '.repeat(8)}'\n`

async function draw($: any): Promise<string[]> {
  const pane = await $.ui.mount(paneOf('desktop'))
  const drawn = await sources(pane)
  await pane.unmount()

  return drawn
}

test('desktop: the replay cascades in as frames, a step follows its edit, and its age ticks on in words alone', async ($: any, on: any) => {
  const world = newWorld()
  const clock = await setup($, on, world)
  await plannedTurn($, world)
  await replayCommand($, clock, '')
  const pane = await $.ui.mount(paneOf('desktop'))
  const svgs = await pane.findAll({ type: 'Svg' })
  const first = await sources(pane)

  // The list of edits and the change: the turn's and the step's words are native text (pane-text.tsx).
  expect(svgs).toHaveLength(2)
  expect(svgs.every((svg: any) => svg.props.isInteractive === true && svg.props.width > 0 && svg.props.height > 0)).toBe(true)
  expect(first.every(source => source.includes(':root{color-scheme:light dark}') && source.includes('class="m-in"'))).toBe(true)

  await pane.press({ key: 'rt-next' })
  const next = await sources(pane)
  expect(next[0]).toContain('m-flash')
  expect(next.slice(1).every(source => source.includes('class="m-in"'))).toBe(true)

  await pane.press({ key: 'rt-prev' })
  expect((await sources(pane)).slice(1)).toEqual(first.slice(1))
  await pane.unmount()
  const back = await draw($)
  expect(await draw($)).toEqual(back)

  const ageOf = async (): Promise<string> => {
    const pane = await $.ui.mount(paneOf('desktop'))
    const shown = (await pane.findAll({ type: 'Text' })).map((text: any) => String(text.text)).join('\n')
    await pane.unmount()
    return shown
  }
  expect(await ageOf()).toContain('az önce')
  await clock.advance(PAST_MINUTE_MS)
  expect(await ageOf()).toContain('1 dk önce')
  expect(await draw($)).toEqual(back)
})

// The desktop fits a drawing into the box it is given: a source wider than its box was shrunk, small and with blank
// room above it. The long line goes on under itself, so the drawing is exactly its box.
test('desktop: a diff with a line wider than the pane is drawn exactly the size of its frame', async ($: any, on: any) => {
  const world = newWorld()
  const clock = await setup($, on, world)
  await $.turn.start({ text: 'add a banner', turnId: 't1' })
  await $.tool.call({ tool: 'Write', file_path: '/w/src/banner.js', content: LONG_LINE })
  await $.turn.complete({ answer: 'Added it.', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })
  await replayCommand($, clock, '')
  const diff = (await (await $.ui.mount(paneOf('desktop'))).findAll({ type: 'Svg' })).at(-1)
  const [, drawnWidth, drawnHeight] = /^<svg[^>]* width="(\d+)" height="(\d+)"/.exec(diff.props.source) ?? []

  expect(diff.props.isInteractive).toBe(true)
  expect(Number(drawnWidth)).toBe(diff.props.width)
  expect(Number(drawnHeight)).toBe(diff.props.height)
  expect(diff.props.source).toContain('class="m-in"')
})

test('desktop: the session list is words with buttons, and its head cascades in again when the pane opens anew', async ($: any, on: any) => {
  const clock = await startWithArchive($, on, newWorld())
  await replayCommand($, clock, 'sessions')
  const first = await draw($)

  // A row's press is its own button: no row drawing that washes on hover as if the picture were pressed.
  expect(first.length).toBeGreaterThan(0)
  expect(first.filter(source => source.includes('class="m-wash"'))).toHaveLength(0)
  expect(await draw($)).toEqual(first)

  await replayCommand($, clock, 'sessions')
  expect((await draw($)).every(source => source.includes('class="m-in"'))).toBe(true)
})

test('desktop: the edit\'s file is a link the app opens in Claude, and its card shows the file as it is now', async ($: any, on: any) => {
  const world = newWorld()
  const clock = await setup($, on, world)
  await plannedTurn($, world)
  await replayCommand($, clock, '')
  const pane = await $.ui.mount(paneOf('desktop'))
  await clock.advance(1_000)
  const name = await pane.find({ key: 'rt-file' })
  expect((name as any)?.type).toBe('Markdown')
  expect(String(name?.props.text)).toMatch(/^\[(README\\\.md|hello\\\.js)\]\(<file:\/\//)
  expect(JSON.stringify(await pane.drawn())).toContain('"hover":{"display":"flex"}')
  await pane.unmount()
})

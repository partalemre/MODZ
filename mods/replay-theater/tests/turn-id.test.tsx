import { expect, test } from 'claude-code/testing'

import { newWorld, paneOf, replayCommand, settle, startWithArchive, shownText, texts } from './fixtures'
import { DIR, OLD_ID } from './transcripts'

// A transcript over 48 MB is read from its end, so its turns are numbered from wherever the read began: once it
// grows, "turn 2" is another turn. "İzle" opens the turn it was pressed on, found by its first edit's id.

const shownIn = async (pane: any): Promise<string> => [...(await texts(pane)), await shownText(pane)].join('\n')

test('"İzle" opens the turn it was pressed on after the read moved and the turns were numbered anew', async ($: any, on: any) => {
  const world = newWorld()
  const clock = await startWithArchive($, on, world)
  await replayCommand($, clock, 'sessions')
  const pane = await $.ui.mount(paneOf('terminal'))
  await pane.press({ key: `rt-session-${OLD_ID}-open` })
  await settle(clock)
  expect(await pane.find({ key: 'rt-turn-2-open' })).toBeDefined()

  // The read now starts at the second turn, as a grown big transcript's would: the changelog turn becomes turn 1.
  const path = `${DIR}/${OLD_ID}.jsonl`
  const old = world.files[path] as string
  const from = old.lastIndexOf('\n', old.indexOf('Add a changelog')) + 1
  world.files[path] = old.slice(from)
  world.dirs[DIR] = world.dirs[DIR]!.map((entry: any) => (entry.name === `${OLD_ID}.jsonl` ? { ...entry, size: old.length - from, mtimeMs: entry.mtimeMs + 1 } : entry))

  await pane.press({ key: 'rt-turn-2-open' })
  await settle(clock)
  expect(await shownIn(pane)).toContain('CHANGELOG.md')
})

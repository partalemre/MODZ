import { expect, test } from 'claude-code/testing'

import { guarded } from '../hooks/draw-guard'

// A draw settles at its signal's abort, so the engine never counts it as a runaway that ignored it.

const CUT = { type: 'Box', props: {}, children: [] } as any
const DRAWN = { type: 'Text', props: {}, children: ['drawn'] } as any

test('a draw that never settles ends at the abort with the cut row', async () => {
  const stop = new AbortController()
  const drawing = guarded(stop.signal, () => new Promise(() => {}), () => CUT)
  stop.abort()
  expect(await drawing).toBe(CUT)
})

test('an aborted signal cuts the draw at once; a live one lets it finish', async () => {
  const stop = new AbortController()
  stop.abort()
  expect(await guarded(stop.signal, () => DRAWN, () => CUT)).toBe(CUT)
  expect(await guarded(new AbortController().signal, async () => DRAWN, () => CUT)).toBe(DRAWN)
})

test('a cut row that cannot be made fails the draw instead of throwing where no hook hears it', async () => {
  const stop = new AbortController()
  const drawing = guarded(stop.signal, () => new Promise(() => {}), () => {
    throw new Error('no surface')
  })
  stop.abort()
  await expect(drawing).rejects.toThrow('no surface')
})

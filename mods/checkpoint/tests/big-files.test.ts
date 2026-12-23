import { expect, test } from 'claude-code/testing'

import { scopeOf } from '../hooks/key'
import { listed, newFake, paneOf, stub } from './stubs'
import type { Fake } from './stubs'

// Files too large for a restore point: left out of it, kept by name, and named on the undo card.

const PROMPT = { context: [], wait: false, origin: { kind: 'composer' } }
const lines = (fake: Fake) => fake.calls.map(call => call.argv.join(' '))
const textOf = (tree: any): string => (typeof tree === 'string' ? tree : Array.isArray(tree) ? tree.map(textOf).join('\n') : (tree?.children ?? []).map(textOf).join(''))
const BIG = ['./video/a.mp4', './video/b.mp4', './ses.wav', './video/c.mp4'].join('\n') + '\n'

async function saveTurn($: any, on: any, fake: Fake) {
  const stored: Record<string, any> = {}
  const clock = stub(on, fake, { stored })
  await clock.advance(5000)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })
  await $.prompt.submit({ text: 'cut the clip', ...PROMPT })
  await $.tool.call({ tool: 'Write', file_path: '/w/notes.md' })
  await listed($)

  return stored
}

test('a point keeps how many files it left out for their size, and the first three by name', async ($: any, on: any) => {
  const fake = newFake({ big: BIG })
  const stored = await saveTurn($, on, fake)

  expect(lines(fake).find(line => line.startsWith('git add'))).toContain(':(exclude,literal)video/a.mp4')
  const meta = Object.values(stored['checkpoint.meta'] as Record<string, any>)[0]
  expect(meta.big).toEqual({ count: 4, names: ['video/a.mp4', 'video/b.mp4', 'ses.wav'], mb: 5 })
})

test('the size limit is the plugin option, in MB', { options: { maxFileMb: 50 } }, async ($: any, on: any) => {
  const fake = newFake({ big: './video/a.mp4\n' })
  const stored = await saveTurn($, on, fake)

  expect(lines(fake)).toContain('find ./video/a.mp4 -maxdepth 0 -type f -size +51200k -print')
  expect(Object.values(stored['checkpoint.meta'] as Record<string, any>)[0].big.mb).toBe(50)
})

test('the undo card names the files the point left out, and says the undo leaves them', async ($: any, on: any) => {
  const fake = newFake({ big: BIG, diff: 'M\0notes.md\0' })
  await saveTurn($, on, fake)
  // The point just saved, as git lists it.
  const ref = lines(fake).find(line => line.startsWith(`git update-ref ${scopeOf('/w', 'sess-1')}`))!.split(' ')[2]
  fake.refs = `${ref}\tc1\t5\tcut the clip`
  await $.command.run({ command: 'checkpoints', args: '' })
  const pane = await $.ui.mount(paneOf('terminal'))
  await pane.press({ key: `cp-undo-${ref}` })

  expect(textOf(await pane.drawn())).toContain('Bu noktada 5 MB\'tan büyük 4 yeni dosya kaydedilmedi, geri alma onlara dokunmaz: video/a.mp4, video/b.mp4, ses.wav +1 daha.')
})

test('a point that left nothing out says nothing about large files', async ($: any, on: any) => {
  const fake = newFake({ diff: 'M\0notes.md\0' })
  const stored = await saveTurn($, on, fake)

  expect(Object.values(stored['checkpoint.meta'] as Record<string, any>)[0].big).toBeUndefined()
})

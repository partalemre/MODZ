import { expect, test } from 'claude-code/testing'

import { newWorld, paneOf, replayCommand, said, settle, setup, startWithArchive } from './fixtures'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

const FILES: Record<string, string> = {
  '/w/README.md': 'Call `greet(name)` to say hi.\n',
  '/w/src/greet.js': 'export function greet(name) {\n  return `Hi ${name}`\n}\n',
  '/w/src/cli.js': "import { greet } from './greet.js';\nconsole.log(greet(process.argv[2]));\n",
  '/w/src/index.js': "import { greet } from './greet.js';\nconsole.log(greet('station'));\n",
}
const TODOS = ['Kodu tara', 'Testleri oku', 'Adı welcome yap', 'CLI çıktısını kontrol et', 'README güncelle', 'Testleri çalıştır', 'Sürümü artır', 'Değişiklik notu', 'Gözden geçir']

const todos = (current: number) => TODOS.map((content, k) => ({ content, activeForm: content, status: k < current ? 'completed' : k === current ? 'in_progress' : 'pending' }))

async function demo($: any, on: any, theme: string) {
  const world = newWorld()
  world.theme = theme
  world.files = { ...FILES }
  const clock = await setup($, on, world)
  world.messages = ids => [said('greet fonksiyonunu welcome olarak yeniden adlandırıyorum; önce tanımı değiştiriyorum.', ids.slice(0, 3).map(id => ({ tool_use_id: id, tool: 'Edit' })))]
  await $.turn.start({ text: 'greet adını welcome yap', turnId: 't1' })
  await $.tool.call({ tool: 'TodoWrite', todos: todos(2) })
  await $.tool.call({ tool: 'Edit', file_path: '/w/README.md', old_string: 'Call `greet(name)`', new_string: 'Call `welcome(name)`', description: "README'deki örnek çağrıyı yeni adla günceller" })
  await $.tool.call({ tool: 'Edit', file_path: '/w/src/greet.js', old_string: 'export function greet(name) {', new_string: 'export function welcome(name) {' })
  await $.tool.call({ tool: 'Edit', file_path: '/w/src/cli.js', old_string: FILES['/w/src/cli.js'], new_string: FILES['/w/src/cli.js']!.replaceAll('greet(', 'welcome(').replace('{ greet }', '{ welcome }') })
  await $.tool.call({ tool: 'Edit', file_path: '/w/src/index.js', old_string: FILES['/w/src/index.js'], new_string: FILES['/w/src/index.js']!.replace('{ greet }', '{ welcome }').replace("greet('", "welcome('") })
  await $.turn.complete({ answer: 'greet fonksiyonunu dört dosyada welcome olarak yeniden adlandırdım. Testler geçiyor.', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })

  return { world, clock }
}

// Narrow ≈400 px (bin/preview --width 400) and wide ≈600 px (--width 600) panels; the band gets the same widths.
const WIDTHS = { narrow: 50, wide: 75 }
const paneAt = (surface: 'desktop' | 'terminal', columns: number) => ({ ...paneOf(surface), props: { ...paneOf(surface).props, bodyColumns: columns } })

for (const [size, columns] of Object.entries(WIDTHS)) {
  for (const theme of ['dark', 'light']) {
    test(`preview ${size} ${theme}`, async ($: any, on: any) => {
      const { clock } = await demo($, on, theme)
      await replayCommand($, clock, '')
      const pane = await $.ui.mount(paneAt('desktop', columns))
      await pane.press({ key: 'rt-next' })
      console.log(`@@TREE@@${size}-pane-step2-${theme}@@` + JSON.stringify(await pane.drawn()))
      await pane.press({ key: 'rt-next' })
      console.log(`@@TREE@@${size}-pane-step3-${theme}@@` + JSON.stringify(await pane.drawn()))
      const term = await $.ui.mount(paneAt('terminal', columns))
      console.log(`@@TREE@@${size}-pane-terminal-${theme}@@` + JSON.stringify(await term.drawn()))
    })

    test(`preview ${size} ${theme}: no edits in the last turn`, async ($: any, on: any) => {
      const world = newWorld()
      world.theme = theme
      const clock = await setup($, on, world)
      const opening = $.command.run({ command: 'replay', args: '' })
      await clock.advance(200)
      await opening
      console.log(`@@TREE@@${size}-empty-${theme}@@` + JSON.stringify(await (await $.ui.mount(paneAt('desktop', columns))).drawn()))
    })

    test(`preview ${size} ${theme}: past sessions, a session's turns and a past turn`, async ($: any, on: any) => {
      const world = { ...newWorld(), theme }
      const clock = await startWithArchive($, on, world)
      await replayCommand($, clock, 'sessions')
      const pane = await $.ui.mount(paneAt('desktop', columns))
      console.log(`@@TREE@@${size}-sessions-${theme}@@` + JSON.stringify(await pane.drawn()))
      await pane.press({ key: 'rt-session-s-old-open' })
      await settle(clock)
      console.log(`@@TREE@@${size}-turns-${theme}@@` + JSON.stringify(await pane.drawn()))
      await pane.press({ key: 'rt-turn-1-open' })
      await settle(clock)
      console.log(`@@TREE@@${size}-past-step1-${theme}@@` + JSON.stringify(await pane.drawn()))
      const term = await $.ui.mount(paneAt('terminal', columns))
      console.log(`@@TREE@@${size}-past-terminal-${theme}@@` + JSON.stringify(await term.drawn()))
    })
  }
}

// A turn the app started (a helper finished) whose edit has a line wider than the pane: the page names the turn
// plainly and the picture of the change starts under its words, as wide as the pane (bin/preview --width 450).
const LONG = "export const greeting = (name) => `Hi ${name}, welcome back to the station; your last visit was a while ago`\n"
const HELPER_DONE = '<task-notification>\n<task-id>a1</task-id>\n<status>completed</status>\n<summary>Agent "Köy adları dalının denetimi" finished</summary>\n</task-notification>'

test('preview narrow dark: a helper turn with a long line', async ($: any, on: any) => {
  const world = newWorld()
  world.files = { '/w/src/long.js': LONG }
  const clock = await setup($, on, world)
  await $.turn.start({ text: HELPER_DONE, turnId: 't1' })
  await $.tool.call({ tool: 'Edit', file_path: '/w/src/long.js', old_string: 'Hi ${name}', new_string: 'Hello ${name}' })
  await $.turn.complete({ answer: 'Done.', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })
  await replayCommand($, clock, '')
  const pane = await $.ui.mount(paneAt('desktop', WIDTHS.narrow))
  const tree = await pane.drawn()
  console.log('@@TREE@@narrow-long-line-dark@@' + JSON.stringify(tree))
  const diff = (await pane.findAll({ type: 'Svg' })).at(-1)
  const [, drawnWidth] = /^<svg[^>]* width="(\d+)"/.exec(diff.props.source) ?? []
  expect(Number(drawnWidth)).toBe(diff.props.width)
  expect(JSON.stringify(tree)).toContain('Yardımcı bitti: Köy adları dalının denetimi')
  expect(JSON.stringify(tree)).not.toContain('task-notification')
})

// The same turn at 34 columns (bin/preview --width 306): the change still reads at the page's text size.
test('preview narrow-34 dark: a helper turn with a long line', async ($: any, on: any) => {
  const world = newWorld()
  world.files = { '/w/src/long.js': LONG }
  const clock = await setup($, on, world)
  await $.turn.start({ text: HELPER_DONE, turnId: 't1' })
  await $.tool.call({ tool: 'Edit', file_path: '/w/src/long.js', old_string: 'Hi ${name}', new_string: 'Hello ${name}' })
  await $.turn.complete({ answer: 'Done.', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })
  await replayCommand($, clock, '')
  const pane = await $.ui.mount(paneAt('desktop', 34))
  const tree = await pane.drawn()
  console.log('@@TREE@@cols34-long-line-dark@@' + JSON.stringify(tree))
  const diff = (await pane.findAll({ type: 'Svg' })).at(-1)
  const [, drawnWidth] = /^<svg[^>]* width="(\d+)"/.exec(diff.props.source) ?? []
  expect(Number(drawnWidth)).toBe(diff.props.width)
  expect(JSON.stringify(tree)).toContain('Yardımcı bitti: Köy adları dalının denetimi')
  expect(JSON.stringify(tree)).not.toContain('task-notification')
})

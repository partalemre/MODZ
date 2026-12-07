// The desktop Files page as the owner asked for it (2026-12-07): plain status lines, then what Claude touched and
// what changed, each file a name that opens and a card that previews; then search, then the whole tree, drawn whole
// so the panel scrolls it.
import { expect, test } from 'claude-code/testing'

import { world } from './world'

const ROOT = '/Users/k/MODZ'
// A name in the project that is a link to a file outside it.
const OUT = `${ROOT}/plan.md`
const props = { title: 'Dosyalar', isFocused: false, bodyColumns: 50, placement: 'dock', scroll: { offset: 0, bodyRows: 20 }, view: {} } as any
const PANE = { plugin: 'filetree', surface: 'desktop', component: 'Pane', requestId: 'filetree', props } as const
const drawn = async (ui: any) => JSON.stringify(await ui.drawn())

async function readTurn($: any, clock: any, paths: string[]) {
  await $.turn.start({ text: 'look', turnId: 't1' })
  for (const path of paths) await $.tool.call({ tool: 'Read', file_path: path } as any)
  await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' } as any)
  await clock.settle()
  // The cards are read a moment after the turn settles (hooks/peeks.ts).
  await clock.advance(1_000)
  await clock.settle()
}

test('desktop: a file Claude read is a link; inside the project the app opens it in Claude, outside the mod opens it in Antigravity', { timeoutMs: 20_000 }, async ($, on) => {
  const calls: string[] = []
  const clock = world(on, {
    root: ROOT, files: ['memory.ts', '.env', 'plan.md'], status: '## main\0', heads: { [ROOT]: ['1111111aaaa'] }, calls, links: { [OUT]: '/Users/k/notes/plan.md' },
    texts: { [`${ROOT}/memory.ts`]: 'export const memory = 1\n// second line\n', [`${ROOT}/.env`]: 'TOKEN=abc', [OUT]: '# notes\n' },
    apps: ['/Applications/Antigravity.app', '/Applications/Xcode.app'],
  })
  await $.session.start({ cwd: ROOT, surface: 'desktop', isInteractive: true })
  await clock.settle()
  const ui = await $.ui.mount(PANE)
  await readTurn($, clock, [`${ROOT}/memory.ts`, `${ROOT}/.env`, OUT])
  // Inside the project: a plain link the app opens in Claude's own file pane; the mod takes no press.
  const ref = (await ui.find({ key: `touched:${ROOT}/memory.ts` })) as any
  expect(ref?.type).toBe('Markdown')
  expect(ref?.props.text).toBe(`[memory\\.ts](<file://${ROOT}/memory.ts>)`)
  expect(ref?.props.pressableLinks).toBeUndefined()
  const page = await drawn(ui)
  expect(page).toContain("Claude'un bu turda dokundukları")
  expect(page).toContain('export const memory = 1')
  expect(page).toContain('"hover":{"display":"flex"}')
  // The card floats: showing it moves nothing on the page.
  expect(page).toMatch(/"display":"none","position":"absolute"|"position":"absolute"[^}]*"display":"none"/)
  // A secret-looking file is listed and opens, but its card shows nothing of it and it is never read.
  expect(await ui.find({ key: `touched:${ROOT}/.env` })).toBeDefined()
  expect(page).toContain('Gizli olabilir, önizleme yok.')
  expect(page).not.toContain('TOKEN=abc')
  expect(calls).not.toContain(`read ${ROOT}/.env`)
  expect(page).toContain('Claude’da açılır')
  expect(page).toContain('Antigravity ile açılır')
  // A link out of the project counts as outside: the mod's press, opened by the editor rule.
  const out = (await ui.find({ key: `touched:${OUT}` })) as any
  expect(out?.props.pressableLinks).toEqual([`file://${OUT}`])
  await ui.press({ key: `touched:${OUT}`, link: { href: `file://${OUT}` } } as any)
  await clock.settle()
  expect(calls).toContain(`open -a Antigravity -- ${OUT}`)
  expect(calls.some(call => call.includes(`-- ${ROOT}/memory.ts`))).toBe(false)
  await ui.unmount()
})

test('desktop: changed files are listed apart, the branch line is plain words, and MODZ_PREVIEW=off draws names without cards', { timeoutMs: 20_000 }, async ($, on) => {
  const clock = world(on, {
    root: ROOT, files: ['a.ts', 'b.ts'], status: '## main\0 M a.ts\0', heads: { [ROOT]: ['1111111aaaa'] },
    texts: { [`${ROOT}/a.ts`]: 'const a = 1\n' }, env: { HOME: '/Users/k', MODZ_LANG: 'tr', MODZ_PREVIEW: 'off' },
  })
  await $.session.start({ cwd: ROOT, surface: 'desktop', isInteractive: true })
  await clock.settle()
  const ui = await $.ui.mount(PANE)
  await clock.advance(1_000)
  await clock.settle()
  const page = await drawn(ui)
  expect(page).toContain('Son kayıttan beri değişenler')
  expect(page).toContain('Çalışma dalı (branch): main · 1 dosya değişti, henüz kaydedilmedi')
  expect(await ui.find({ key: `changed:${ROOT}/a.ts` })).toBeDefined()
  expect(page).not.toContain('"display":"none"')
  expect(page).not.toMatch(/oturum ≈/)
  await ui.unmount()
})

test('desktop: the tree is drawn whole and the panel scrolls it, a file that is gone says so in its card', { timeoutMs: 20_000 }, async ($, on) => {
  const files = Array.from({ length: 60 }, (_, i) => `f${String(i).padStart(2, '0')}.ts`)
  const w = { root: ROOT, files: [...files, 'gone.ts'], status: '## main\0', heads: { [ROOT]: ['1111111aaaa'] } }
  const clock = world(on, w)
  // The engine beneath: where the panel's own scroll lands when the hook lets it through.
  const panel = { scrolled: 0 }
  on('ui.scroll', (_$: any, e: any) => ((panel.scrolled = e.offset), {}))
  await $.session.start({ cwd: ROOT, surface: 'desktop', isInteractive: true })
  await clock.settle()
  const ui = await $.ui.mount(PANE)
  w.files.pop()
  await readTurn($, clock, [`${ROOT}/gone.ts`])
  const rows = ((await ui.find({ key: "rows" })) as any)?.props.props.rows as unknown[]
  // Far more than the 20 rows the panel shows at once: none is held back for a window.
  expect(rows.length).toBeGreaterThanOrEqual(60)
  expect(await drawn(ui)).toContain('Bu dosya artık yok.')
  // The wheel is the panel's: the hook lets it through instead of moving a window of rows.
  await $.ui.scroll({ component: 'Pane', requestId: 'filetree', by: 5, offset: 5, bodyRows: 20, contentRows: 90 } as any)
  await clock.settle()
  expect(panel.scrolled).toBe(5)
  expect((((await ui.find({ key: "rows" })) as any)?.props.props.rows as any[])[0]).toEqual(rows[0])
  await ui.unmount()
})

// Stands for the MODZ hub: a press on its Files page is written as `modz.act`.
const hub = {
  name: 'modz',
  register(on: any) {
    on('command.run', { command: 'hub-open' }, async ($: any, e: any) => {
      await $.state.set({ plugin: 'modz', key: 'act' }, { page: 'files', action: 'open', arg: e.args, at: 1 })
      return {}
    })
  },
}

test('the hub page\'s open press opens a project file by the rule, and nothing outside the project', { timeoutMs: 20_000, plugins: [hub] } as any, async ($: any, on: any) => {
  const calls: string[] = []
  const clock = world(on, { root: ROOT, files: ['a.ts'], status: '## main\0', heads: { [ROOT]: ['1111111aaaa'] }, calls, apps: ['/Applications/Antigravity.app'] })
  await $.session.start({ cwd: ROOT, surface: 'desktop', isInteractive: true })
  await clock.settle()
  for (const arg of [`${ROOT}/a.ts`, '/etc/passwd']) await $.command.run({ command: 'hub-open', args: arg })
  await clock.advance(10)
  await clock.settle()
  expect(calls).toContain(`open -a Antigravity -- ${ROOT}/a.ts`)
  expect(calls.some(call => call.includes('/etc/passwd'))).toBe(false)
})

// Every drawing of the desktop page asks whether cards are switched off (MODZ_PREVIEW): counting those asks counts
// the page's drawings, which a hover must not add to.
const drawings = { count: 0 }
const counting = (on: any) => (name: string, ...rest: any[]) => {
  const hook = rest.at(-1)
  if (name !== 'env.get' || typeof hook !== 'function') return on(name, ...rest)
  return on(name, ...rest.slice(0, -1), (...args: any[]) => {
    if (args[1]?.name === 'MODZ_PREVIEW') drawings.count += 1
    return hook(...args)
  })
}

test('desktop tree: a file row is a link and its press only selects; a resting pointer gets its card with no page drawn', { timeoutMs: 20_000 }, async ($: any, on: any) => {
  const calls: string[] = []
  const files = Array.from({ length: 40 }, (_, i) => `f${String(i).padStart(2, '0')}.ts`)
  const clock = world(counting(on), { root: ROOT, files, status: '## main\0', heads: { [ROOT]: ['1111111aaaa'] }, calls, texts: { [`${ROOT}/f39.ts`]: 'export const last = 39\n' }, apps: ['/Applications/Cursor.app'] })
  await $.session.start({ cwd: ROOT, surface: 'desktop', isInteractive: true })
  await clock.settle()
  const ui = await $.ui.mount(PANE)
  await clock.advance(1_000)
  await clock.settle()
  const tree = ((await ui.find({ key: 'rows' })) as any)?.props.props
  expect(tree.rows[1].left.at(-1).href).toBe(`${ROOT}/f01.ts`)
  // The app opens the link; the row's own press only selects it, so the file never opens twice.
  await ui.post({ press: `${ROOT}/f01.ts`, isLinked: true }, { in: 'rows' })
  await clock.settle()
  expect(calls.some(call => call.startsWith('open '))).toBe(false)
  const at = { drawn: drawings.count }
  expect(at.drawn).toBeGreaterThan(0)
  // Row 39 is past the rows whose cards are read up front: the pointer passes over row 38 and rests on row 39.
  const y = tree.rows.findIndex((row: any) => row.id === `${ROOT}/f39.ts`)
  await ui.pointer({ type: 'move', x: 4, y: y - 1, in: 'rows' })
  await ui.advance(200)
  await ui.pointer({ type: 'move', x: 4, y, in: 'rows' })
  await ui.advance(500)
  await clock.settle()
  // The card is the tree Client's own drawing.
  expect(JSON.stringify(await ui.drawn({ in: 'rows' }))).toContain('export const last = 39')
  // Passing over a row asks for nothing.
  expect(calls).not.toContain(`read ${ROOT}/f38.ts`)
  // No drawing of the page (a state write a page reads would draw it again): only the tree's own Client drew.
  expect(drawings.count).toBe(at.drawn)
  await ui.unmount()
})

test('desktop search: every match counted, the first listed, and matches only in hidden files said with the switch', { timeoutMs: 20_000 }, async ($, on) => {
  const calls: string[] = []
  const clock = world(on, { root: ROOT, files: ['.env', 'env.ts'], status: '## main\0', heads: { [ROOT]: ['1111111aaaa'] }, calls })
  await $.session.start({ cwd: ROOT, surface: 'desktop', isInteractive: true })
  await clock.settle()
  const ui = await $.ui.mount(PANE)
  await ui.input({ key: 'q', text: 'env', kind: 'change' })
  await clock.settle()
  const page = await drawn(ui)
  expect(page).toContain('Bulunanlar · 1 dosya')
  expect(page).toContain('1 eşleşme daha gizli dosya ve klasörlerde, onlar kapalı:')
  expect(await ui.find({ key: 'find-hidden' })).toBeDefined()
  await ui.unmount()
})

test('desktop tree: a hidden file Claude touched this turn shows in the tree though hidden files are off', { timeoutMs: 20_000 }, async ($, on) => {
  const clock = world(on, { root: ROOT, files: ['.env', '.npmrc', 'a.ts'], status: '## main\0', heads: { [ROOT]: ['1111111aaaa'] } })
  await $.session.start({ cwd: ROOT, surface: 'desktop', isInteractive: true })
  await clock.settle()
  const ui = await $.ui.mount(PANE)
  await readTurn($, clock, [`${ROOT}/.env`])
  const ids = (((await ui.find({ key: 'rows' })) as any)?.props.props.rows as { id: string }[]).map(r => r.id)
  expect(ids).toContain(`${ROOT}/.env`)
  expect(ids).not.toContain(`${ROOT}/.npmrc`)
  await ui.unmount()
})

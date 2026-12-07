import { expect } from 'claude-code/testing'

import { toolDetail } from '../hooks/format'
import { KIND_GLYPH } from '../hooks/history'
import { setLang } from '../hooks/i18n'
import { nowOf } from '../hooks/now'
import { filesShown, touchFile } from '../hooks/touched'
import type { AgentRun } from '../types'
import { test, PANE, SECOND, SURFACES, drawnByKey, finish, pageText as text, setup, spawn, toggleState as stateOf, tool } from './fixtures'

// The pure checks below read the Turkish words (MODZ_LANG=tr), as the mounted ones do.
setLang('tr')




// The open card opens from a labelled button and reads top to bottom in sections: the task, what came back, the
// steps as a timeline, the files, the controls, then a quiet foot with what else it used.

const LONG_BRIEF = `Rebuild the landing page hero. ${'Keep the copy short and the layout calm. '.repeat(12)}End of brief.`

const spawnLong = ($: any, description: string) => $.agent.spawn({ prompt: LONG_BRIEF, description, subagentType: 'general-purpose' })

const run = (patch: Partial<AgentRun> = {}): AgentRun => ({
  id: 'a1', agentId: 'a1', type: 'general-purpose', description: 'Work', model: 'm', status: 'running', startedAt: 0,
  contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 0, round: 1, toolCount: 0, ...patch,
})

for (const surface of SURFACES) {
  const mount = ($: any) => $.ui.mount({ ...PANE, surface })

  test(`${surface}: the row opens from a keyboard-pressable button and closes again`, async ($, on) => {
    await setup($, on)
    await spawn($, 'Build the landing page')
    const ui = await mount($)
    const closed = await ui.find({ key: 'open-a1' })
    expect(closed?.type).toBe('Button')
    // The same label on every draw, open or folded; the arrow beside it says which.
    expect(closed?.props?.label).toBe('Detay')
    expect(await stateOf(ui, 'open-a1')).toBe('▸')
    expect(await text(ui)).not.toContain('Pip yanıtlıyor…')
    await ui.press({ key: 'open-a1' })
    expect((await ui.find({ key: 'open-a1' }))?.props?.label).toBe('Detay')
    expect(await stateOf(ui, 'open-a1')).toBe('▾')
    expect(await text(ui)).toContain('Pip yanıtlıyor…')
    // The card opens inside the row, under its words.
    expect(drawnByKey(drawnByKey(await ui.drawn(), 'a1'), 'detail-a1')).toBeDefined()
    await ui.press({ key: 'open-a1' })
    expect(await stateOf(ui, 'open-a1')).toBe('▸')
    expect(await text(ui)).not.toContain('Pip yanıtlıyor…')
  })

  test(`${surface}: the detail reads task, result, steps, files, then usage, each said once`, async ($, on) => {
    const { clock } = await setup($, on)
    await spawn($, 'Build the landing page')
    await tool($, { tool: 'Read', file_path: '/w/site/src/hero.tsx', agentId: 'a1' })
    await clock.advance(12 * SECOND)
    await tool($, { tool: 'Edit', file_path: '/w/site/src/hero.tsx', old_string: 'a', new_string: 'b', agentId: 'a1' })
    await finish($, 'a1')
    const ui = await mount($)
    await ui.press({ key: 'open-a1' })
    const all = await text(ui)
    // A finished helper's result is the point of it: it leads, then its task, steps, files and usage.
    const order = ['Sonuç', 'Görev\ndo it', 'Adımlar', 'Dosyalar', 'hafıza %'].map(word => all.indexOf(word))
    expect(order.every(at => at >= 0)).toBe(true)
    expect([...order].sort((x, y) => x - y)).toEqual(order)
    // Its model and time are on the row, once; the foot does not say them again.
    expect(all).not.toContain('Opus 5.5 · hafıza')
    expect(all).not.toContain('hafıza %13 · süre')
  })

  test(`${surface}: between calls a running agent is thinking, with its latest call and how long ago`, async ($, on) => {
    const { clock } = await setup($, on)
    await spawn($, 'Run the tests')
    await tool($, { tool: 'Bash', command: 'npm test -- --runInBand\necho done', agentId: 'a1' })
    await clock.advance(40 * SECOND)
    const ui = await mount($)
    await ui.press({ key: 'open-a1' })
    const all = await text(ui)
    expect(all).toContain('Düşünüyor')
    // Its last step in plain words, said as done; the raw command stays out of the card.
    expect(all).toContain('Testleri çalıştırdı')
    expect(all).not.toContain('echo done')
    expect(all).toContain('40 sn önce')
  })

  test(`${surface}: a long task is cut short until "Tamamını göster" shows it whole, and folds it again`, async ($, on) => {
    await setup($, on)
    await spawnLong($, 'Hero')
    const ui = await mount($)
    await ui.press({ key: 'open-a1' })
    expect(await text(ui)).not.toContain('End of brief.')
    expect((await ui.find({ key: 'brief-a1' }))?.props?.label).toBe('Tamamını göster')
    expect(await stateOf(ui, 'brief-a1')).toBe('▸')
    await ui.press({ key: 'brief-a1' })
    expect(await text(ui)).toContain('End of brief.')
    expect((await ui.find({ key: 'brief-a1' }))?.props?.label).toBe('Tamamını göster')
    expect(await stateOf(ui, 'brief-a1')).toBe('▾')
    await ui.press({ key: 'brief-a1' })
    expect(await text(ui)).not.toContain('End of brief.')
  })

  test(`${surface}: files touched list the changed ones first and fold the rest, as names that open on the desktop`, async ($, on) => {
    // The session works in /w, so its files are the app's to open in Claude.
    on('session.cwd', () => ({ value: '/w' }))
    const { clock } = await setup($, on)
    await spawn($, 'Sweep')
    for (const name of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) {
      await clock.advance(SECOND)
      await tool($, { tool: 'Read', file_path: `/w/src/${name}.ts`, agentId: 'a1' })
    }
    await tool($, { tool: 'Write', file_path: '/w/src/a.ts', content: '', agentId: 'a1' })
    await tool($, { tool: 'Grep', pattern: 'x', path: '/w/src', agentId: 'a1' })
    const ui = await mount($)
    await ui.press({ key: 'open-a1' })
    const all = await text(ui)
    expect(all).toContain('Dosyalar')
    expect(all).toContain('+1 dosya daha')
    expect(all).not.toContain('/w/src (')
    if (surface === 'desktop') {
      // One link per file, the changed one first, named by its file: inside the session (/w) the app opens it in
      // Claude's own file pane, so the mod takes no press of it (kit/file-side.ts).
      const refs = (await ui.findAll({ type: 'Markdown' })).filter((b: any) => String(b.props.key).startsWith('file-a1-'))
      expect(refs.map((b: any) => b.props.text)[0]).toBe('[a\\.ts](<file:///w/src/a.ts>)')
      expect(refs).toHaveLength(6)
      expect(refs.every((b: any) => b.props.pressableLinks === undefined)).toBe(true)
      expect(all).toContain('1 değişiklik · 1 okuma')
      expect(all).not.toContain(`${KIND_GLYPH.edit}1`)
      return
    }
    // The changed file first, with what it did to it: one edit, one read.
    expect(all).toContain(`${KIND_GLYPH.edit} /w/src/a.ts  ${KIND_GLYPH.edit}1 ${KIND_GLYPH.read}1`)
    expect(all.indexOf('/w/src/a.ts')).toBeLessThan(all.indexOf('/w/src/g.ts'))
  })

  test(`${surface}: the steps show the newest five first, every one once opened`, async ($, on) => {
    await setup($, on)
    await spawn($, 'Busy')
    for (let i = 1; i <= 11; i++) await tool($, { tool: 'Bash', command: `step-${i}`, agentId: 'a1' })
    const ui = await mount($)
    await ui.press({ key: 'open-a1' })
    const all = await text(ui)
    expect(all.indexOf('step-11')).toBeLessThan(all.indexOf('step-7'))
    expect(all).not.toContain('“step-6”')
    expect(await stateOf(ui, 'log-a1')).toBe('▸ 11')
    await ui.press({ key: 'log-a1' })
    expect(await text(ui)).toContain('“step-1” komutunu')
  })
}

const svgsIn = (node: any): any[] => (!node || typeof node !== 'object' ? [] : node.type === 'Svg' ? [node] : (node.children ?? []).flatMap(svgsIn))

test('desktop: the row rests on spacing, its press is plain, and its only drawings are its crab and live dot', async ($, on) => {
  await setup($, on)
  await spawn($, 'Build the landing page')
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  for (const isOpen of [false, true]) {
    const row = drawnByKey(await ui.drawn(), 'a1')
    expect(row?.props?.borderStyle).toBeUndefined()
    expect((await ui.find({ key: 'open-a1' }))?.props?.plain).toBe(true)
    expect(await stateOf(ui, 'open-a1')).toBe(isOpen ? '▾' : '▸')
    expect(svgsIn(drawnByKey(row, 'row')?.children?.[0]).map(s => s.props.alt)).toEqual(['Pip · kod yazımı'])
    expect(svgsIn(drawnByKey(row, 'open-a1-row'))).toEqual([])
    if (!isOpen) await ui.press({ key: 'open-a1' })
  }
  const head = drawnByKey(drawnByKey(await ui.drawn(), 'a1'), 'row')?.children?.[1]?.children?.[0]
  expect(svgsIn(head).map(s => s.props.alt)).toEqual(['çalışıyor'])
})

test('now: an open call is what it does, a closed one means thinking, an ended run shows its last step', () => {
  const open = run({ lastTool: 'Edit', lastDetail: '/w/site/src/hero.tsx', history: [{ tool: 'Edit', target: 'src/hero.tsx', at: 1000 }] })
  expect(nowOf(open, 13_000)).toMatchObject({ state: 'call', kind: 'edit', verb: 'Düzenliyor', target: '/w/site/src/hero.tsx', isPath: true, span: '12 sn' })
  const closed = run({ ...open, history: [{ tool: 'Edit', target: 'src/hero.tsx', at: 1000, endAt: 2000 }] })
  expect(nowOf(closed, 61_000)).toMatchObject({ state: 'thinking', verb: 'Düşünüyor', span: '1 dk önce' })
  expect(nowOf({ ...closed, status: 'done' }, 61_000)).toMatchObject({ state: 'done', verb: 'tamamlandı', tool: 'Edit' })
  expect(nowOf(run(), 5000)).toMatchObject({ state: 'starting', tool: '', span: '' })
  // Between calls the line under the verb is the last step's sentence, said as done, not the tool's name and raw target.
  const said = run({ ...open, history: [{ tool: 'Edit', target: 'src/hero.tsx', plain: 'hero.tsx dosyasını değiştiriyor', at: 1000, endAt: 2000 }] })
  expect(nowOf(said, 61_000)).toMatchObject({ state: 'thinking', tool: 'hero.tsx dosyasını değiştirdi', target: '', isPath: false })
  expect(nowOf({ ...said, status: 'failed' }, 61_000)).toMatchObject({ state: 'failed', tool: 'hero.tsx dosyasını değiştirdi' })
  // The agent's own words for a call lead over the rule-made sentence, while it runs and after.
  const why = { tool: 'Bash', target: 'gh pr merge 70', plain: 'Bir değişiklik isteğini (PR) ana koda birleştiriyor', why: "70 numaralı isteği main'e birleştir", at: 1000 }
  expect(nowOf(run({ ...open, lastTool: 'Bash', history: [why] }), 13_000)).toMatchObject({ state: 'call', verb: "70 numaralı isteği main'e birleştir" })
  expect(nowOf(run({ ...open, lastTool: 'Bash', history: [{ ...why, endAt: 2000 }] }), 61_000)).toMatchObject({ state: 'thinking', tool: "70 numaralı isteği main'e birleştir" })
})

test('files: one entry per path counting reads and edits; folders and other tools do not count', () => {
  const at = (n: number, call: Record<string, unknown>) => ({ call, at: n })
  let a = run()
  a = touchFile(a, at(1, { tool: 'Read', file_path: '/w/a.ts' }))
  a = touchFile(a, at(2, { tool: 'Read', file_path: '/w/b.md' }))
  a = touchFile(a, at(3, { tool: 'Edit', file_path: '/w/a.ts' }))
  a = touchFile(a, at(4, { tool: 'Grep', path: '/w' }))
  a = touchFile(a, at(5, { tool: 'Bash', command: 'cat /w/c.ts' }))
  expect(a.files).toEqual([{ path: '/w/b.md', reads: 1, edits: 0, at: 2 }, { path: '/w/a.ts', reads: 1, edits: 1, at: 3 }])
  expect(filesShown(a.files ?? []).map(f => f.path)).toEqual(['/w/a.ts', '/w/b.md'])
})

test('a call is kept in full for the open card: the whole path, the first line of a command', () => {
  expect(toolDetail({ file_path: '/Users/me/project/very/deep/folder/file.ts' })).toBe('/Users/me/project/very/deep/folder/file.ts')
  expect(toolDetail({ command: 'npm run build\nnpm test' })).toBe('npm run build')
  expect(toolDetail({ url: 'https://example.com/docs/page' })).toBe('https://example.com/docs/page')
})

test('desktop: a failed card says how it ended once, not again under its now line', async ($, on) => {
  await setup($, on)
  await spawn($, 'Migrate the billing tables')
  await tool($, { tool: 'Read', file_path: '/w/hero.tsx', agentId: 'a1' })
  await finish($, 'a1', 'error')
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'open-a1' })
  const seen = await text(ui)
  expect(seen).toContain('Başarısız')
  expect(seen).not.toContain('olmadı')
})

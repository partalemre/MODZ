import { expect, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { hasTrigger } from '../hooks/register'
import { BAND, mount, rows, say, start, world } from './world'

const TR = 'hayır, bu repoda hep pnpm kullan, npm değil'
const PNPM_TR = { is_rule: true, rule: 'Bu projede paket yönetimi için npm yerine pnpm kullan.', scope: 'project', confidence: 0.95 }

const buttons = async ($: Engine, surface: 'terminal' | 'desktop' = 'terminal') => {
  const ui = surface === 'terminal' ? await mount($) : await $.ui.mount({ plugin: 'reflect-mod', surface, ...BAND })
  // `*` marks the recommended save: the card's one primary button, on the `k` key, first in the row.
  const all = await ui.findAll({ type: 'Button' })
  expect(all.filter(b => b.props.variant === 'primary').map(b => b.props.hotkey)).toEqual(['k'])
  const found = all.map(b => `${b.props.hotkey === 'k' ? '*' : ''}${b.props.label}`)
  await ui.unmount()
  return found
}

async function pressKey($: Engine, prefix: string, surface: 'terminal' | 'desktop' = 'terminal') {
  const ui = await $.ui.mount({ plugin: 'reflect-mod', surface, ...BAND })
  const key = (await ui.findAll({ type: 'Button' })).find(b => b.key?.startsWith(prefix))?.key ?? ''
  await ui.press({ key })
  await ui.unmount()
}

test('trigger words in Turkish and English gate the model call', () => {
  for (const t of ['hayır, pnpm kullan', 'bundan sonra testlerde gerçek DB kullan', 'İngilizce yazma, Türkçe cevap ver lütfen', 'never print secrets', 'no - use pnpm'])
    expect(hasTrigger(t)).toBe(true)
  for (const t of ['bunu düzelt', 'fix the login bug', 'şu dosyaya bak']) expect(hasTrigger(t)).toBe(false)
})

test('a Turkish correction: the card shows the rule, its confidence and the words it came from', async ($, on) => {
  const w = world(on, { verdicts: { [TR]: PNPM_TR } })
  await start($)
  await say($, w, 'tamam')
  await say($, w, 'bunu düzelt')
  await say($, w, TR)
  expect(w.asked).toEqual([TR])
  expect(await rows($)).toEqual(['“Bu projede paket yönetimi için npm yerine pnpm kullan.”'])
  const ui = await mount($)
  expect((await ui.find({ type: 'Text', text: /^Kural olarak kaydedilsin mi\?/ }))?.text).toBe('Kural olarak kaydedilsin mi?  %95 emin')
  expect((await ui.find({ type: 'Text', text: /^Söylediğin: / }))?.text).toBe(`Söylediğin: “${TR}”`)
  await ui.unmount()
  expect(await buttons($)).toEqual(['Sadece bu proje', 'Tüm projelerin', '*Bu projeye kaydet', 'Tüm projelere kaydet', 'Yeniden yaz', 'Kaydetme'])
})

test('the card has one primary button, the save the picked row asks for (terminal)', async ($, on) => {
  const w = world(on, { verdicts: { [TR]: PNPM_TR } })
  await start($)
  await say($, w, TR)
  expect((await buttons($, 'terminal')).filter(label => label.startsWith('*'))).toEqual(['*Bu projeye kaydet'])
  await pressKey($, 'pick-global:', 'terminal')
  expect((await buttons($, 'terminal')).filter(label => label.startsWith('*'))).toEqual(['*Tüm projelere kaydet'])
})

// The desktop names each place on its own save button, so its rows only show where the files are: no pick press.
test('desktop: one primary save, and no row press beside the two saves', async ($, on) => {
  const w = world(on, { verdicts: { [TR]: PNPM_TR } })
  await start($)
  await say($, w, TR)
  expect(await buttons($, 'desktop')).toEqual(['*Bu projeye kaydet', 'Tüm projelere kaydet', 'Yeniden yaz', 'Kaydetme'])
})

test('picking the global row moves the recommended button, and saving writes the global file', async ($, on) => {
  const w = world(on, { verdicts: { [TR]: PNPM_TR }, files: { '/home/u/.claude/CLAUDE.md': '# Me\n' } })
  await start($)
  await say($, w, TR)
  await pressKey($, 'pick-global:')
  expect(await buttons($)).toEqual(['Sadece bu proje', 'Tüm projelerin', '*Tüm projelere kaydet', 'Bu projeye kaydet', 'Yeniden yaz', 'Kaydetme'])
  await pressKey($, 'save-global:')
  expect(w.files['/home/u/.claude/CLAUDE.md']).toContain(`- ${PNPM_TR.rule}\n<!-- end claude-reflect -->`)
  expect(w.files['/repo/CLAUDE.md']).toBeUndefined()
  const ui = await mount($)
  expect((await ui.find({ type: 'Text', text: 'Tüm projelere kaydedildi' }))).not.toBe(undefined)
  await ui.unmount()
})

test('with no HOME set, as on Windows, the global rule goes to the person\'s own folder', async ($, on) => {
  const w = world(on, { verdicts: { [TR]: PNPM_TR }, home: { USERPROFILE: '/profiles/u' } })
  await start($)
  await say($, w, TR)
  await pressKey($, 'pick-global:')
  await pressKey($, 'save-global:')
  expect(Object.keys(w.files)).toEqual(['/profiles/u/.claude/CLAUDE.md'])
})

test('a rule either CLAUDE.md already holds is never proposed', async ($, on) => {
  const w = world(on, { verdicts: { [TR]: PNPM_TR }, files: { '/home/u/.claude/CLAUDE.md': `## Rules\n- ${PNPM_TR.rule}\n` } })
  await start($)
  await say($, w, TR)
  expect(w.asked).toEqual([TR])
  expect(await rows($)).toEqual([])
})

test('desktop draws the card in Svg; each destination is a plain drawing of its place and file, none washed or pressed', async ($, on) => {
  const w = world(on, { verdicts: { [TR]: PNPM_TR } })
  await start($)
  await say($, w, TR)
  const ui = await $.ui.mount({ plugin: 'reflect-mod', surface: 'desktop', ...BAND })
  const head = String((await ui.find({ type: 'Svg' }))?.props.source)
  for (const part of ['Kural olarak kaydedilsin mi?', '%95 emin', 'Söylediğin: ', 'Nereye', 'pnpm kullan.”']) expect(head).toContain(part)
  expect(head).not.toMatch(/letter-spacing|<rect[^>]*rx="10"/)
  const washed = (await ui.findAll({ type: 'Svg' })).slice(1).map(svg => String(svg.props.source).includes('opacity="0.55"'))
  expect(washed).toEqual([false, false])
  // No press relies on a blank label: a blank one is a 28 px box at the row's edge in the app (kit/press.tsx).
  for (const b of await ui.findAll({ type: 'Button' })) expect(String(b.props.label)).not.toMatch(/^[\s\u3164\u2800]*$/)
  expect((await ui.findAll({ type: 'Button' })).some(b => b.key?.startsWith('pick-'))).toBe(false)
  expect((await ui.findAll({ type: 'Svg' })).slice(1).map(svg => svg.props.alt)).toEqual(['Sadece bu proje: repo/CLAUDE.md', 'Tüm projelerin: ~/.claude/CLAUDE.md'])
  await ui.unmount()
})

test('on a narrow desktop band both destinations stack their path the same way', async ($, on) => {
  const w = world(on, { verdicts: { [TR]: PNPM_TR }, root: () => '/Users/me/a-rather-long-project-name' })
  await start($)
  await say($, w, TR)
  const ui = await $.ui.mount({ plugin: 'reflect-mod', surface: 'desktop', ...BAND, props: { hasSurvey: false, isWorking: false, maxRows: 10, bodyColumns: 50 } as never })
  const heights = (await ui.findAll({ type: 'Svg' })).slice(1).map(svg => svg.props.height)
  expect(heights).toEqual([54, 54])
  await ui.unmount()
})

// A desktop replays a press after waking only onto a button of that key whose label did not change
// (kit/press.tsx): each save keeps its key and label whichever row is picked (on the terminal); only its weight moves.
test('desktop: each save keeps its key and label whichever row is picked', async ($, on) => {
  const w = world(on, { verdicts: { [TR]: PNPM_TR } })
  await start($)
  await say($, w, TR)
  const saves = async () => {
    const ui = await $.ui.mount({ plugin: 'reflect-mod', surface: 'desktop', ...BAND })
    const found = (await ui.findAll({ type: 'Button' })).filter(b => b.key?.startsWith('save-')).map(b => [b.key?.split(':')[0], b.props.label, b.props.variant])
    await ui.unmount()
    return Object.fromEntries(found.map(([key, label, variant]) => [key, { label, variant }]))
  }
  expect(await saves()).toEqual({ 'save-project': { label: 'Bu projeye kaydet', variant: 'primary' }, 'save-global': { label: 'Tüm projelere kaydet', variant: 'secondary' } })
  await pressKey($, 'pick-global:', 'terminal')
  expect(await saves()).toEqual({ 'save-project': { label: 'Bu projeye kaydet', variant: 'secondary' }, 'save-global': { label: 'Tüm projelere kaydet', variant: 'primary' } })
})

// DESIGN.md §0.6b: the chosen place is at full strength with a ✓, the other dimmed.
test('terminal: the picked place carries a ✓, the other none', async ($, on) => {
  const w = world(on, { verdicts: { [TR]: PNPM_TR } })
  await start($)
  await say($, w, TR)
  const marks = async () => {
    const ui = await mount($)
    const texts = (await ui.findAll({ type: 'Text' })).map(t => t.text)
    await ui.unmount()
    return [texts.includes('✓'), texts.filter(text => text === '▸').length]
  }
  expect(await marks()).toEqual([true, 0])
  await pressKey($, 'pick-global:')
  expect(await marks()).toEqual([true, 0])
})

// One line says what happened, and the rule is a Text that wraps with the card, never a clipped drawing (§10.5).
test('desktop: the saved card says what happened once and gives the rule whole as text', async ($, on) => {
  const w = world(on, { verdicts: { [TR]: PNPM_TR } })
  await start($)
  await say($, w, TR)
  await pressKey($, 'save-project:', 'desktop')
  const ui = await $.ui.mount({ plugin: 'reflect-mod', surface: 'desktop', ...BAND })
  const svgs = (await ui.findAll({ type: 'Svg' })).map(svg => String(svg.props.source))
  expect(svgs).toHaveLength(1)
  expect(svgs[0]).toContain('Bu projeye kaydedildi')
  expect(svgs[0]).not.toContain('Kural kaydedildi')
  expect(svgs[0]).not.toContain('pnpm')
  const texts = (await ui.findAll({ type: 'Text' })).map(t => t.text)
  expect(texts).toContain(`“${PNPM_TR.rule}”`)
  expect(texts).toContain('Eklendiği yer: repo/CLAUDE.md')
  await ui.unmount()
})

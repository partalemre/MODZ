import { expect, test } from 'claude-code/testing'

import { appColors, appPainter, SKY_GLASS, SKY_SCENE, WORLD_GLASS, WORLD_SCENE } from '../hooks/app-look'
import { DEFAULT_PREFS, parsePrefs, runSkinCommand } from '../hooks/command'
import { SKINS } from '../hooks/themes'
import { buildCustom, resolveSkin, skinNames, withSlot } from '../hooks/custom'
import { runDesign } from '../hooks/designer'
import { clipLines, diffstat, formatDuration, formatMs, pick, shortenPath } from '../hooks/format'
import { columnWidths, hardBreaks, padCell, splitReply, widthOf, wrapLines } from '../hooks/markdown'
import { codeSvg, tokenize } from '../hooks/svg-code'
import { cardWidth, measure as measureAt } from '../hooks/svg-kit'
import { diffLines, diffSvg, hunksOf } from '../hooks/svg-diff'
import { fitColumns, kindOfCell, measure, tableSvg, wrapCell } from '../hooks/svg-table'
import { outputLines, shellOutputOf, terminalSvg } from '../hooks/svg-terminal'
import { contextPercent, limitLabel, meterColor, metersOf, usageSvg } from '../hooks/svg-usage'
import { deepen, isLightTheme, macDark, resolveLight, toLight } from '../hooks/light'
import { parseFolders, prefsFor, withFolder, withoutFolder } from '../hooks/folders'
import { kindOf, summarize, toolLabel } from '../hooks/tools'
import tokyoNight from '../hooks/themes/tokyo-night'
import { nextScene, SCENE_NAMES, SCENES } from '../hooks/scenes'
import { settingsActions } from '../hooks/settings-actions'
import { sceneSvg } from '../hooks/svg-scene'
import { setLang } from '../hooks/lang'

// These tests call the word builders directly and read Turkish.
setLang('tr')

const NAMES = ['tokyo-night', 'dracula', 'nord']

test('paths under the session directory show relative, others stay', async () => {
  expect(shortenPath('C:\\work\\app\\src\\a.ts', 'C:\\work\\app')).toBe('src/a.ts')
  expect(shortenPath('/work/app/src/a.ts', '/work/app/')).toBe('src/a.ts')
  expect(shortenPath('/etc/hosts', '/work/app')).toBe('/etc/hosts')
  expect(shortenPath('/work/application/a.ts', '/work/app')).toBe('/work/application/a.ts')
})

test('times read like Claude Code writes them in English', async () => {
  setLang('en')
  expect(formatDuration(400)).toBe('<1s')
  expect(formatDuration(64000)).toBe('1m 4s')
  expect(formatMs(340)).toBe('340ms')
  expect(formatMs(2140)).toBe('2.1s')
  setLang('tr')
})

test('times read with Turkish units and a decimal comma in Turkish', async () => {
  expect(formatDuration(400)).toBe('<1 sn')
  expect(formatDuration(64000)).toBe('1 dk 4 sn')
  expect(formatMs(458)).toBe('458 ms')
  expect(formatMs(2140)).toBe('2,1 sn')
  expect(formatMs(64000)).toBe('1 dk 4 sn')
})

test('a seed always picks the same word, and an empty list picks none', async () => {
  expect(pick(['a', 'b', 'c'], 'Sauteing')).toBe(pick(['a', 'b', 'c'], 'Sauteing'))
  expect(pick([], 'Sauteing')).toBeUndefined()
})

test('long output keeps its head and tail and counts the rest', async () => {
  const lines = Array.from({ length: 30 }, (_, i) => `line ${i}`).join('\n')
  const clipped = clipLines(lines, 8, 4).split('\n')

  expect(clipped[8]).toBe('… 18 satır gizlendi')
  expect(clipped[12]).toBe('line 29')
  expect(clipLines('a\nb', 8, 4)).toBe('a\nb')
})

test('a patch counts its added and removed lines, anything else counts nothing', async () => {
  const output = { structuredPatch: [{ lines: [' a', '-b', '+c', '+d'] }, { lines: ['-e'] }] }

  expect(diffstat(output)).toEqual({ added: 2, removed: 2 })
  expect(diffstat({ stdout: 'x' })).toBeNull()
  expect(diffstat(null)).toBeNull()
})

test('only the tools a skin can draw faithfully get a kind', async () => {
  expect(kindOf('Bash')).toBe('run')
  expect(kindOf('mcp__github__search_code')).toBeNull()
  expect(kindOf('Task')).toBeNull()
  expect(toolLabel('mcp__github__search_code')).toBe('github:search_code')
})

test('a call summarises to the one thing worth a glance', async () => {
  expect(summarize('Bash', { command: 'pnpm test\n  --filter hub' }, '/w')).toBe('pnpm test')
  expect(summarize('Grep', { pattern: 'TODO', path: '/w/src' }, '/w')).toBe('TODO (src içinde)')
  expect(summarize('Bash', null, '/w')).toBe('')
})

test('tables and closed code fences are split out of a reply, and a fence keeps its table as code', async () => {
  const reply = [
    'Here:',
    '',
    '| Route | Limit |',
    '|:------|------:|',
    '| /chat | **60** |',
    '| /up | 10 |',
    '',
    'Done.',
    '```',
    '| a | b |',
    '|---|---|',
    '```',
  ].join('\n')
  const segments = splitReply(reply)

  expect(segments.map(segment => segment.kind)).toEqual(['text', 'table', 'text', 'code'])
  expect(segments[3]).toEqual({ kind: 'code', lang: '', code: '| a | b |\n|---|---|', raw: '```\n| a | b |\n|---|---|\n```' })
  expect(segments[1]).toEqual({
    kind: 'table',
    header: ['Route', 'Limit'],
    align: ['left', 'right'],
    rows: [
      ['/chat', '60'],
      ['/up', '10'],
    ],
  })
})

test('columns narrow from the widest until the table fits, and cells pad to their side', async () => {
  const table = { kind: 'table' as const, header: ['a', 'b'], align: ['left' as const, 'right' as const], rows: [['x'.repeat(30), 'yy']] }

  expect(columnWidths(table, 20, 3)).toEqual([15, 2])
  expect(padCell('abc', 6, 'right')).toBe('   abc')
  expect(padCell('abcdefgh', 5, 'left')).toBe('abcd…')
})

test('wide characters count two cells, so CJK cells are measured and cut in terminal cells', async () => {
  expect(widthOf('레일, 스피너')).toBe(12)
  expect(widthOf('e\u0301')).toBe(1)
  expect(widthOf('中文')).toBe(4)
  expect(widthOf('カタカナ')).toBe(8)
  expect(widthOf('ok 🚀')).toBe(5)
  expect(widthOf('👍🏽')).toBe(2)
  expect(widthOf('🫠')).toBe(2)
  expect(wrapLines('레일, 스피너', 12)).toEqual(['레일, 스피너'])
  expect(wrapLines('레일, 스피너', 5)).toEqual(['레일,', '스피', '너'])
  expect(widthOf(padCell('레일', 8, 'left'))).toBe(8)
})

test('a made skin lays its slots over its base, and bad drafts are refused with a reason', async () => {
  const sunset = buildCustom({ name: 'Sunset', base: 'gruvbox', palette: { user: '#FF8800' } }, undefined)

  expect(typeof sunset).toBe('object')

  const custom = { sunset: sunset as Exclude<typeof sunset, string> }
  const skin = resolveSkin('sunset', custom)

  expect(skin?.palette.user).toBe('#ff8800')
  expect(skin?.palette.run).toBe(resolveSkin('gruvbox', {})?.palette.run)
  expect(skinNames(custom)).toContain('sunset')
  expect(buildCustom({ name: 'dracula' }, undefined)).toContain('built-in')
  expect(buildCustom({ name: 'x', palette: { user: 'red' } }, undefined)).toContain('bad palette')
  expect(buildCustom({ name: 'x', base: 'nope' }, undefined)).toContain('base must be')
})

test('painting a slot on a built-in skin forks it into my-<name>', async () => {
  const made = withSlot('nord', {}, { slot: 'user', hex: '#123456' })

  expect(typeof made === 'string' ? made : made.name).toBe('my-nord')
  expect(withSlot('nord', {}, { slot: 'user', hex: 'blue' })).toContain('#7aa2f7')
})

test('the design tool saves, applies, changes settings and deletes', async () => {
  const start = { prefs: DEFAULT_PREFS, custom: {} }
  const saved = runDesign({ action: 'save', name: 'ink', base: 'mono', palette: { user: '#5555ff' } }, start)

  expect(saved.isError).toBe(false)
  expect(saved.state.prefs.skin).toBe('ink')

  const quiet = runDesign({ action: 'settings', settings: { rail: false, icons: 'ascii' } }, saved.state)

  expect(quiet.state.prefs.rail).toBe(false)
  expect(quiet.state.prefs.icons).toBe('ascii')
  expect(runDesign({ action: 'settings', settings: { sky: true } }, saved.state).state.prefs.sky).toBe(true)
  expect(runDesign({ action: 'settings', settings: { world: true } }, saved.state).state.prefs.world).toBe(true)

  const gone = runDesign({ action: 'delete', name: 'ink' }, quiet.state)

  expect(gone.state.prefs.skin).toBe(DEFAULT_PREFS.skin)
  expect(runDesign({ action: 'delete', name: 'nord' }, start).isError).toBe(true)
  expect(runDesign({ action: 'apply', name: 'nope' }, start).isError).toBe(true)
  expect(JSON.parse(runDesign({ action: 'show' }, start).text).current).toBe('tidemark')
})

test('/skin scene picks a living scene or turns it off, and only a known one is kept', async () => {
  expect(runSkinCommand('scene koi-pond', DEFAULT_PREFS, NAMES).prefs.scene).toBe('koi-pond')
  expect(runSkinCommand('scene off', { ...DEFAULT_PREFS, scene: 'koi-pond' }, NAMES).prefs.scene).toBe('off')
  const unknown = runSkinCommand('scene lava', DEFAULT_PREFS, NAMES)
  expect(unknown.prefs.scene).toBe('off')
  expect(unknown.channel).toBe('row')
  expect(parsePrefs({ scene: 'moonlit' }, NAMES).scene).toBe('moonlit')
  expect(parsePrefs({ scene: 'gone' }, NAMES).scene).toBe('off')
  expect(nextScene('off')).toBe(SCENE_NAMES[0])
  expect(nextScene(SCENE_NAMES[SCENE_NAMES.length - 1] ?? '')).toBe('off')
})

test('every scene is one bounded, script-free svg that says its scheme and stills for reduced motion', async () => {
  for (const scene of SCENES) {
    const { source } = sceneSvg(scene)
    expect(source.length).toBeLessThan(131072)
    expect(source).toContain('color-scheme')
    expect(source).toContain('prefers-reduced-motion')
    expect(source).not.toContain('<script')
    // Text is escaped: every < opens a tag.
    expect(source).not.toMatch(/<(?![a-zA-Z/!])/)
  }
})

test('/skin names a skin, switches parts, and refuses what it does not know', async () => {
  expect(runSkinCommand('nord', DEFAULT_PREFS, NAMES).prefs.skin).toBe('nord')
  expect(runSkinCommand('default', DEFAULT_PREFS, NAMES).prefs.skin).toBe('off')
  expect(runSkinCommand('rail off', DEFAULT_PREFS, NAMES).prefs.rail).toBe(false)
  expect(runSkinCommand('clip on', DEFAULT_PREFS, NAMES).prefs.clipOutput).toBe(true)
  expect(runSkinCommand('app on', DEFAULT_PREFS, NAMES).prefs.app).toBe(true)
  expect(runSkinCommand('sky on', DEFAULT_PREFS, NAMES).prefs.sky).toBe(true)
  expect(runSkinCommand('sky off', { ...DEFAULT_PREFS, sky: true }, NAMES).prefs.sky).toBe(false)
  expect(runSkinCommand('list', { ...DEFAULT_PREFS, sky: true }, NAMES).message).toContain('sky on')
  expect(runSkinCommand('world on', DEFAULT_PREFS, NAMES).prefs.world).toBe(true)
  expect(runSkinCommand('world off', { ...DEFAULT_PREFS, world: true }, NAMES).prefs.world).toBe(false)
  expect(runSkinCommand('list', DEFAULT_PREFS, NAMES).message).toContain('world off')
  expect(runSkinCommand('list', { ...DEFAULT_PREFS, world: true }, NAMES).message).toContain('world on')
  expect(runSkinCommand('shimmer maybe', DEFAULT_PREFS, NAMES).prefs).toBe(DEFAULT_PREFS)
  expect(runSkinCommand('plaid', DEFAULT_PREFS, NAMES).channel).toBe('row')
  expect(runSkinCommand('list', { ...DEFAULT_PREFS, skin: 'nord' }, NAMES).message).toContain('● nord')
})

test('stored prefs that are stale or hand-edited fall back to defaults', async () => {
  expect(parsePrefs(undefined, NAMES)).toEqual(DEFAULT_PREFS)
  expect(parsePrefs({ skin: 'gone', icons: 'x', rail: 'yes' }, NAMES)).toEqual(DEFAULT_PREFS)
  expect(parsePrefs({ skin: 'off', rail: false }, NAMES).rail).toBe(false)
})

test('cells are read as colours, diffs, numbers, code or text', async () => {
  expect(kindOfCell('#7aa2f7')).toBe('colour')
  expect(kindOfCell('+18 −3')).toBe('diff')
  expect(kindOfCell('120')).toBe('number')
  expect(kindOfCell('2.1s')).toBe('number')
  expect(kindOfCell('apps/hub/server.ts')).toBe('code')
  expect(kindOfCell('Added a limiter')).toBe('text')
  expect(measure('MMMM', false)).toBeDefined()
})

test('a vector table stays within its width and escapes what it draws', async () => {
  const card = tableSvg(
    { kind: 'table', header: ['a', 'b'], align: ['left', 'right'], rows: [['<b>', 'Q'.repeat(400)]] },
    { palette: tokyoNight.palette, width: 5000 },
  )

  expect(card.width).toBe(1600)
  expect(tableSvg({ kind: 'table', header: ['a'], align: ['left'], rows: [['b']] }, { palette: tokyoNight.palette, width: 700 }).width).toBe(700)
  // A long cell wraps instead of being cut: every one of its 400 characters is drawn.
  expect(card.source).not.toContain('…')
  expect((card.source.match(/Q+/g) ?? []).join('').length).toBe(400)
  expect(card.source).toContain('&lt;b&gt;')
  expect(card.source).not.toContain('<b>')
  expect(card.source).toContain('prefers-reduced-motion')
})

test('a patch numbers its lines on each side and marks the gap between hunks', async () => {
  const lines = diffLines([
    { oldStart: 10, newStart: 10, lines: [' a', '-b', '+c', '+d'] },
    { oldStart: 40, newStart: 41, lines: [' e', '\\ No newline at end of file'] },
  ])

  expect(lines).toEqual([
    { kind: 'ctx', text: 'a', old: 10, new: 10 },
    { kind: 'del', text: 'b', old: 11 },
    { kind: 'add', text: 'c', new: 11 },
    { kind: 'add', text: 'd', new: 12 },
    { kind: 'gap', at: 41 },
    { kind: 'ctx', text: 'e', old: 40, new: 41 },
  ])
})

test('a new file with an empty patch shows its content as added lines', async () => {
  const diff = hunksOf({ type: 'create', filePath: '/w/a.ts', content: 'x\ny', structuredPatch: [] })

  expect(diff?.isNewFile).toBe(true)
  expect(diff?.hunks[0]?.lines).toEqual(['+x', '+y'])
  expect(hunksOf({ stdout: '' })).toBeNull()

  const card = diffSvg(diff!, 'a.ts', { palette: tokyoNight.palette, width: 600 })

  expect(card.source).toContain('yeni dosya')
  expect(card.alt).toBe('a.ts: +2 −0')
})

test('shell output loses its colour codes, keeps stderr apart and folds nothing', async () => {
  const long = Array.from({ length: 40 }, (_, i) => `line ${i}`).join('\n')
  const shell = shellOutputOf({ stdout: `\u001b[32mok\u001b[0m\n${long}\n\n`, stderr: 'warn: x', interrupted: false })
  const lines = outputLines(shell!)

  expect(lines[0]).toEqual({ text: 'ok', isErr: false })
  expect(lines).toHaveLength(42)
  expect(lines.at(-1)).toEqual({ text: 'warn: x', isErr: true })
  expect(terminalSvg(shell!, true, { palette: tokyoNight.palette, width: 600 }).source).toContain('hata')
  expect(shellOutputOf({ content: 'x' })).toBeNull()
})

test('code is split into comments, strings, numbers and keywords by language', async () => {
  expect(tokenize('const x = "hi" // note', 'ts').map(token => token.role)).toEqual([
    'keyword', 'plain', 'plain', 'plain', 'string', 'plain', 'comment',
  ])
  expect(tokenize('x = 1  # note', 'python').at(-1)).toEqual({ text: '# note', role: 'comment' })
  expect(codeSvg('a\nb', 'ts', { palette: tokyoNight.palette, width: 600 }).source).toContain('>ts<')
})

test('plan limits read as 5s and 7g, and a meter warns as it fills', async () => {
  expect(limitLabel('five_hour')).toBe('5sa')
  expect(limitLabel('seven_day')).toBe('hafta')
  expect(metersOf({ context: 42.4, limits: [{ label: '5sa', percent: 120 }] })).toEqual([
    { label: 'hafıza', percent: 42 },
    { label: '5sa', percent: 100 },
  ])
  expect(meterColor(85, tokyoNight.palette)).toBe(tokyoNight.palette.warn)
  expect(usageSvg([{ label: 'hafıza', percent: 42 }], tokyoNight.palette).alt).toBe('hafıza %42')
})

test('a long cell wraps on its words, breaks a word too long for the column, and caps its lines', async () => {
  expect(wrapCell('the quick brown fox jumps', 90, { isMono: false })).toEqual(['the quick', 'brown fox', 'jumps'])
  expect(wrapCell('x'.repeat(30), 60, { isMono: true }).every(line => measure(line, true) <= 60)).toBe(true)
  expect(wrapCell('word '.repeat(80), 60, { isMono: false, maxLines: 2 }).at(-1)).toMatch(/…$/)
})

test('the code card counts its lines in the interface language', () => {
  const card = codeSvg('a\nb', 'ts', { palette: tokyoNight.palette, width: 480 })

  expect(card.source).toContain('2 satır')
  expect(card.source).not.toContain('lines')
})

test('a long cell keeps every line unless asked to cap them, as does a long header', async () => {
  const words = 'word '.repeat(80).trim()
  const lines = wrapCell(words, 60, { isMono: false })
  const header = ['#', 'Where it appears in the season summary']
  const card = tableSvg({ kind: 'table', header, align: ['left', 'left'], rows: [['1', words]] }, { palette: tokyoNight.palette, width: 480 })

  expect(lines.length > 6).toBe(true)
  expect(lines.join(' ')).toBe(words)
  expect(card.source).not.toContain('…')
  // Capitals follow the interface language (Turkish here), so a Turkish header keeps its dotted İ.
  expect(header[1]?.toLocaleUpperCase('tr').split(' ').every(word => card.source.includes(word))).toBe(true)
})

test('crowded columns start from their longest word, give the fullest the most, and stay inside the card', async () => {
  const least = [56, 65, 60, 70, 100]
  const widths = fitColumns([56, 120, 110, 105, 2000], 760, { reserve: 84, least })
  const room = 760 - 2 * 24 - 84 - 4 * 28

  expect(Math.round(widths.reduce((sum, w) => sum + w, 0))).toBe(room)
  expect(widths.every((w, i) => w >= (least[i] ?? 0))).toBe(true)
  expect((widths[4] ?? 0) > 2 * (widths[1] ?? 0)).toBe(true)
})

test('a Hangul, kana or Han character measures about one em, twice a Latin letter, so wide cells wrap in their column', async () => {
  const korean = '둘째 칸에도 한글 문장을 길게 넣으면 글자가 옆 칸과 겹치고 카드 오른쪽에서 잘린다'

  expect(measure('한', false)).toBeGreaterThan(measure('a', false) * 1.6)
  expect(measure('漢字', true)).toBe(measure('abcd', true))
  expect(measureAt('é', false, 15)).toBe(measureAt('e', false, 15))
  expect(wrapCell(korean, 200, { isMono: false }).every(line => measure(line, false) <= 200)).toBe(true)
})

test('a card spans the reply column the desktop reports, within its range', async () => {
  expect(cardWidth(106)).toBe(763)
  expect(cardWidth(10)).toBe(480)
  expect(cardWidth(400)).toBe(1600)
})

test('macOS says light by a missing AppleInterfaceStyle, in its old and its macOS 27 words', async () => {
  expect(macDark({ exitCode: 0, stdout: 'Dark\n', stderr: '' })).toBe(true)
  expect(macDark({ exitCode: 1, stdout: '', stderr: 'The domain/default pair of (kCFPreferencesAnyApplication, AppleInterfaceStyle) does not exist' })).toBe(false)
  expect(macDark({ exitCode: 1, stdout: '', stderr: 'Could not find key AppleInterfaceStyle in domain Apple Global Domain' })).toBe(false)
  expect(macDark({ exitCode: 1, stdout: '', stderr: 'something else' })).toBeUndefined()
})

test('short columns keep their width and long ones share the rest', async () => {
  const [hash, why, who] = fitColumns([20, 900, 60], 700)

  expect(hash).toBe(20)
  expect(who).toBe(60)
  expect(Math.round((why ?? 0) + 20 + 60 + 2 * 28 + 2 * 24)).toBe(700)
})

test('a light palette is derived with dark text, light bands and deepened colours', async () => {
  const light = toLight(tokyoNight.palette)

  expect(light.fg).toBe('#1f1f1f')
  expect(light.surface).toBe('#ffffff')
  expect(light.run).toBe(deepen(tokyoNight.palette.run, 0.45))
  expect(deepen('#ffffff', 0.5)).toBe('#808080')
  expect(isLightTheme('light-daltonized')).toBe(true)
  expect(isLightTheme('dark')).toBe(false)
})

test('SKINS_THEME wins, then the theme, then the terminal and the system for auto', async () => {
  expect(resolveLight({ override: 'dark', theme: 'light' })).toBe(false)
  expect(resolveLight({ override: 'Light', theme: 'dark' })).toBe(true)
  expect(resolveLight({ override: '', theme: 'light-daltonized' })).toBe(true)
  expect(resolveLight({ theme: 'auto', colorfgbg: '0;15' })).toBe(true)
  expect(resolveLight({ theme: 'auto', colorfgbg: '15;default;0' })).toBe(false)
  expect(resolveLight({ theme: 'auto', systemDark: false })).toBe(true)
  expect(resolveLight({ theme: 'auto', systemDark: true })).toBe(false)
  expect(resolveLight({ theme: 'auto' })).toBe(false)
})

test('a pinned folder keeps its own prefs, others follow the default', async () => {
  const pinned = { ...DEFAULT_PREFS, skin: 'nord' }
  const folders = parseFolders({ '/a': pinned, '/b': { skin: 'nope' } }, NAMES)

  expect(prefsFor('/a', folders, DEFAULT_PREFS).skin).toBe('nord')
  expect(prefsFor('/b', folders, DEFAULT_PREFS).skin).toBe(DEFAULT_PREFS.skin)
  expect(prefsFor('/c', folders, DEFAULT_PREFS)).toBe(DEFAULT_PREFS)
  expect(Object.keys(withoutFolder(withFolder(folders, '/c', pinned), '/a'))).toEqual(['/b', '/c'])
  expect(parseFolders('junk', NAMES)).toEqual({})
})

test('a scene that is on can be turned off in one press, without walking every scene', () => {
  const committed: unknown[] = []
  const ports = { commit: (state: unknown) => committed.push(state), edit: () => undefined, gallery: () => undefined } as any
  settingsActions({ prefs: { ...DEFAULT_PREFS, scene: 'koi-pond' }, custom: {}, editing: 'user' } as any, ports).sceneOff()
  expect((committed[0] as any).prefs.scene).toBe('off')
})

test('a lone newline in prose stays a line break, a fence and a parted line stay as written', () => {
  expect(hardBreaks('one\ntwo\n\nthree')).toBe('one  \ntwo\n\nthree')
  expect(hardBreaks('```\ncode\nmore\n```')).toBe('```\ncode\nmore\n```')
  expect(hardBreaks('kept  \nnext')).toBe('kept  \nnext')
})

test('the context meter reads against the window compaction runs at', () => {
  const context = { window: 200000, percent: 40, tokens: 80000, breakdown: { rawMaxTokens: 100000 } } as any
  expect(contextPercent(context)).toBe(80)
  expect(contextPercent({ ...context, breakdown: { rawMaxTokens: 200000 } })).toBe(40)
  expect(contextPercent({ window: 200000 } as any)).toBeNull()
})

test('every built-in skin makes app colours the desktop paints, and a skin too close to read makes none', async () => {
  for (const skin of SKINS) {
    expect(appColors(skin) === undefined ? skin.name : 'painted').toBe('painted')
  }

  const flat = { ...tokyoNight, palette: { ...tokyoNight.palette, fg: tokyoNight.palette.surface }, light: undefined }
  expect(appColors(flat)).toBe(undefined)
})

test('the same skin makes its colours once, and a colour changed by hand makes them anew', () => {
  const first = appColors(tokyoNight)
  expect(appColors({ ...tokyoNight, palette: { ...tokyoNight.palette } })).toBe(first)
  const other = appColors({ ...tokyoNight, palette: { ...tokyoNight.palette, user: '#ff8800' } })
  expect(other).toBeDefined()
  expect(other).not.toEqual(first)
})

test("the house skin keeps the app's near-black page with cards a step off it, where a plain skin's page is its band deepened", async () => {
  const grays = (name: string) => (appColors(SKINS.find(skin => skin.name === name)!) as { inputs: { dark: Record<string, string> } }).inputs.dark
  const tidemark = grays('tidemark')

  expect(tidemark['gray-900']).toBe('#0e0d12')
  expect(tidemark['gray-850']).toBe('#14131a')
  expect(new Set([tidemark['gray-900'], tidemark['gray-850'], tidemark['gray-800']]).size).toBe(3)
  expect(grays('tokyo-night')['gray-900']).not.toBe('#0e0d12')
})

test('the app painter sets a skin, and clears only a theme it painted', async () => {
  const calls: string[] = []
  const theme = { set: async () => void calls.push('set'), clear: async () => void calls.push('clear') }
  const painter = appPainter()

  expect(await painter.paint(theme, { skin: undefined, isSky: false, isWorld: false })).toBe(true)
  expect(calls).toEqual([])
  expect(await painter.paint(theme, { skin: tokyoNight, isSky: false, isWorld: false })).toBe(true)
  expect(await painter.paint(theme, { skin: undefined, isSky: false, isWorld: false })).toBe(true)
  expect(calls).toEqual(['set', 'clear'])
})

test('the sky goes in the same one theme as the colours, alone when the app keeps its own', async () => {
  const looks: unknown[] = []
  const theme = { set: async (look: unknown) => void looks.push(look), clear: async () => void looks.push('clear') }
  const painter = appPainter()
  const sky = { scene: SKY_SCENE, glass: SKY_GLASS }
  const flat = { ...tokyoNight, palette: { ...tokyoNight.palette, fg: tokyoNight.palette.surface }, light: undefined }

  expect(await painter.paint(theme, { skin: undefined, isSky: true, isWorld: false })).toBe(true)
  expect(looks).toEqual([{ backdrop: sky }])
  expect(await painter.paint(theme, { skin: tokyoNight, isSky: true, isWorld: false })).toBe(true)
  expect(looks[1]).toEqual({ colors: appColors(tokyoNight, true), backdrop: sky })
  expect(await painter.paint(theme, { skin: flat, isSky: true, isWorld: false })).toBe(false)
  expect(looks[2]).toEqual({ backdrop: sky })
  expect(await painter.paint(theme, { skin: undefined, isSky: false, isWorld: false })).toBe(true)
  expect(looks).toHaveLength(4)
  expect(looks[3]).toBe('clear')
})

test('the world goes in the same one theme with its clearer glass, and wins over the sky', async () => {
  const looks: unknown[] = []
  const theme = { set: async (look: unknown) => void looks.push(look), clear: async () => void looks.push('clear') }
  const painter = appPainter()
  const world = { scene: WORLD_SCENE, glass: WORLD_GLASS }

  expect(WORLD_GLASS.opacity).toBeLessThan(SKY_GLASS.opacity)
  expect(await painter.paint(theme, { skin: undefined, isSky: false, isWorld: true })).toBe(true)
  expect(looks).toEqual([{ backdrop: world }])
  expect(await painter.paint(theme, { skin: undefined, isSky: true, isWorld: true })).toBe(true)
  expect(looks[1]).toEqual({ backdrop: world })
  expect(await painter.paint(theme, { skin: tokyoNight, isSky: true, isWorld: true })).toBe(true)
  // Dim words come nearer to the body text over a picture, and stay as the look has them on a plain page.
  expect(appColors(tokyoNight, true)).not.toEqual(appColors(tokyoNight))
  expect(looks[2]).toEqual({ colors: appColors(tokyoNight, true), backdrop: world })
  expect(await painter.paint(theme, { skin: undefined, isSky: true, isWorld: false })).toBe(true)
  expect(looks[3]).toEqual({ backdrop: { scene: SKY_SCENE, glass: SKY_GLASS } })
  expect(await painter.paint(theme, { skin: undefined, isSky: false, isWorld: false })).toBe(true)
  expect(looks[4]).toBe('clear')
})

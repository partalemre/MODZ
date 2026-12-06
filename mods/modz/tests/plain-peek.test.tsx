// Resting the pointer on a step shows more of it, built from the call itself (rule E, 2026-12-06): the changed place
// of an edit, a new file's first lines, a command whole, a read's range. Small, and never a secret.
import { expect, mock } from 'claude-code/testing'
import { test } from './budget'

import { peekOf } from '../hooks/plain-peek'
import { stubWorld } from './world'

const ROW = { type: 'Text', props: {}, children: ['engine row'] }
const SITE = { plugin: 'modz', viewport: { columns: 100, rows: 40 } } as const

test('an edit shows only the changed place, removed then added, under a quiet line naming the file', () => {
  const peek = peekOf({ tool: 'Edit', input: { file_path: '/w/src/index.js', old_string: 'a\nconst x = 1\nb', new_string: 'a\nconst x = 2\nconst y = 3\nb' } }, 'tr')
  expect(peek).toEqual({
    head: '/w/src/index.js · 2 satır değişti',
    lines: [{ text: '- const x = 1', tone: 'removed' }, { text: '+ const x = 2', tone: 'added' }, { text: '+ const y = 3', tone: 'added' }],
  })
  const multi = peekOf({ tool: 'MultiEdit', input: { file_path: '/w/a.ts', edits: [{ old_string: 'p', new_string: 'q' }, { old_string: 'r', new_string: 's' }] } }, 'en')
  expect(multi?.head).toBe('/w/a.ts · 2 lines changed')
  expect(multi?.lines.map(line => line.text)).toEqual(['- p', '- r', '+ q', '+ s'])
})

test('a new file shows its first lines; a command shows itself whole with its description; a read its range', () => {
  const write = peekOf({ tool: 'Write', input: { file_path: '/w/n.md', content: '# Başlık\n\nmetin' } }, 'tr')
  expect(write).toEqual({ head: '/w/n.md · yeni dosya · 3 satır', lines: [{ text: '# Başlık', tone: 'plain' }, { text: '', tone: 'plain' }, { text: 'metin', tone: 'plain' }] })
  const bash = peekOf({ tool: 'Bash', input: { command: 'cd /w && npm run build', description: 'Projeyi derle' } }, 'tr')
  expect(bash).toEqual({ head: 'Projeyi derle', lines: [{ text: 'cd /w && npm run build', tone: 'plain' }] })
  expect(peekOf({ tool: 'Read', input: { file_path: '/w/a.ts', offset: 40, limit: 20 } }, 'tr')?.head).toBe('/w/a.ts · satır 40–59')
  expect(peekOf({ tool: 'Read', input: { file_path: '/w/a.ts' } }, 'tr')).toBeNull()
  expect(peekOf({ tool: 'Grep', input: { pattern: 'x' } }, 'tr')).toBeNull()
})

test('a card is at most 12 lines of at most 76 cells; what is left out is counted', () => {
  const long = Array.from({ length: 30 }, (_, i) => `line ${i} ${'x'.repeat(100)}`).join('\n')
  const write = peekOf({ tool: 'Write', input: { file_path: '/w/big.txt', content: long } }, 'tr')!
  expect(write.lines.length + 1).toBeLessThanOrEqual(12)
  expect(write.lines.every(line => [...line.text].length <= 76)).toBe(true)
  expect(write.lines[0]?.text.endsWith('…')).toBe(true)
  expect(write.lines.at(-1)?.text).toBe('… +20 satır daha')
  const edit = peekOf({ tool: 'Edit', input: { file_path: '/w/a', old_string: long, new_string: long.replace(/x/g, 'y') } }, 'tr')!
  expect(edit.lines.length + 1).toBeLessThanOrEqual(12)
  expect(edit.lines.filter(line => line.tone === 'removed').length).toBeGreaterThan(0)
  expect(edit.lines.filter(line => line.tone === 'added').length).toBeGreaterThan(0)
  const deep = peekOf({ tool: 'Edit', input: { file_path: `/Users/someone/Projects/${'deep/'.repeat(12)}index.js`, old_string: 'a', new_string: 'b' } }, 'tr')!
  expect([...deep.head].length).toBeLessThanOrEqual(76)
  expect(deep.head.endsWith('index.js · 1 satır değişti')).toBe(true)
  const bash = peekOf({ tool: 'Bash', input: { command: 'echo '.repeat(100) } }, 'tr')!
  expect(bash.lines.every(line => [...line.text].length <= 76)).toBe(true)
  expect(bash.lines.length).toBeGreaterThan(1)
})

test('what a call gave back: a command its output under a quiet line, a whole read its lines, a search its results', () => {
  const bash = peekOf({ tool: 'Bash', input: { command: 'node index.js', description: 'Betiği çalıştır' }, output: { stdout: 'toplam 245\n', stderr: '' } }, 'tr')
  expect(bash).toEqual({ head: 'Betiği çalıştır', lines: [{ text: 'node index.js', tone: 'plain' }, { text: 'çıktı', tone: 'quiet' }, { text: 'toplam 245', tone: 'plain' }] })
  const failed = peekOf({ tool: 'Bash', input: { command: 'false' }, output: 'boom', isErrored: true }, 'tr')
  expect(failed?.lines[1]).toEqual({ text: 'hata verdi', tone: 'quiet' })
  const long = peekOf({ tool: 'Bash', input: { command: 'seq 50' }, output: Array.from({ length: 50 }, (_, i) => String(i)).join('\n') }, 'tr')!
  expect(long.lines.length + 1).toBeLessThanOrEqual(12)
  expect(long.lines.at(-1)?.text.startsWith('… +')).toBe(true)
  const read = peekOf({ tool: 'Read', input: { file_path: '/w/a.ts' }, output: { type: 'text', file: { content: 'a\nb' } } }, 'tr')
  expect(read).toEqual({ head: '/w/a.ts · 2 satır okundu', lines: [{ text: 'a', tone: 'plain' }, { text: 'b', tone: 'plain' }] })
  expect(peekOf({ tool: 'Read', input: { file_path: '/w/a.ts' }, output: '     1\tconst a = 1' }, 'en')?.lines[0]?.text).toBe('const a = 1')
  const grep = peekOf({ tool: 'Grep', input: { pattern: 'wirePlainRows' }, output: 'a.tsx\nb.tsx' }, 'tr')
  expect(grep).toEqual({ head: 'wirePlainRows · 2 sonuç', lines: [{ text: 'a.tsx', tone: 'plain' }, { text: 'b.tsx', tone: 'plain' }] })
  expect(peekOf({ tool: 'Grep', input: { pattern: 'x' }, output: '' }, 'tr')).toBeNull()
})

test('a secret in what a command printed hides the card too', () => {
  const peek = peekOf({ tool: 'Bash', input: { command: 'cat config' }, output: 'API_KEY=abcdef123456' }, 'tr')
  expect(peek).toEqual({ head: 'gizli olabilir, önizleme yok', lines: [] })
})

test('a card that could show a secret says so and shows nothing of it', () => {
  const secret = { head: 'gizli olabilir, önizleme yok', lines: [] }
  expect(peekOf({ tool: 'Write', input: { file_path: '/w/.env', content: 'A=1' } }, 'tr')).toEqual(secret)
  expect(peekOf({ tool: 'Edit', input: { file_path: '/w/keys/server.pem', old_string: 'a', new_string: 'b' } }, 'tr')).toEqual(secret)
  expect(peekOf({ tool: 'Edit', input: { file_path: '/w/config.ts', old_string: 'x', new_string: 'API_KEY=abc' } }, 'tr')).toEqual(secret)
  expect(peekOf({ tool: 'Write', input: { file_path: '/home/u/.ssh/id_rsa', content: 'k' } }, 'tr')).toEqual(secret)
  expect(peekOf({ tool: 'Bash', input: { command: 'curl -H "Authorization: Bearer abc" https://x' } }, 'tr')).toEqual(secret)
  expect(peekOf({ tool: 'Bash', input: { command: 'export GITHUB_TOKEN=abc && gh pr list' } }, 'tr')).toEqual(secret)
  expect(peekOf({ tool: 'Read', input: { file_path: '/w/credentials.json', offset: 1, limit: 5 } }, 'tr')).toEqual(secret)
  expect(peekOf({ tool: 'Edit', input: { file_path: '/w/a.ts', old_string: 'x', new_string: 'const apiKey = "abcdef123456"' } }, 'tr')).toEqual(secret)
  // Code that only mentions a key or a token is no secret.
  for (const code of ['<Box key="plain-0">', 'const tokens = 3', "author: 'x'", '{ key: 1 }']) {
    expect(peekOf({ tool: 'Edit', input: { file_path: '/w/a.tsx', old_string: 'x', new_string: code } }, 'tr')?.head).toBe('/w/a.tsx · 1 satır değişti')
  }
})

async function start($: any, on: any) {
  mock.clock(on, { now: 1_000 })
  stubWorld(on, { hasOwnClock: true, env: { MODZ_LANG: 'tr' } })
  on('ui.render', () => ROW)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/w' })
}

// What the row shows with the pointer away: hidden cards left out.
const shown = (node: any): string[] => (node?.props?.display === 'none' ? [] : typeof node === 'string' ? [node] : node?.type === 'Markdown' ? [String(node.props.text)] : (node?.children ?? []).flatMap(shown))
const texts = (node: any): string[] => (typeof node === 'string' ? [node] : node?.type === 'Markdown' ? [String(node.props.text)] : (node?.children ?? []).flatMap(texts))

const find = (node: any, is: (node: any) => boolean): any =>
  is(node) ? node : (node?.children ?? []).map((child: any) => find(child, is)).find((found: any) => found !== undefined)

test('desktop: the card sits hidden in the flow under the step’s words, which alone are keyed; the row says the same without it', async ($, on) => {
  await start($, on)
  const props = { tool_use_id: 'peek-edit', tool: 'Edit', input: { file_path: '/w/index.js', old_string: 'a = 1', new_string: 'a = 2' }, isRunning: false, isErrored: false, isInterrupted: false }
  const ui = await $.ui.mount({ ...SITE, surface: 'desktop', component: 'ToolUse', requestId: 'peek-edit', props })
  const drawn: any = await ui.drawn()
  const anchor = find(drawn, node => node?.props?.key === 'plain-0-peek')
  expect(texts(anchor.children[0]).join(' ')).toBe('[index.js](<file:///w/index.js>) dosyasını değiştirdi')
  const card = anchor.children[1]
  expect(card.props.display).toBe('none')
  expect(card.hover).toEqual({ display: 'flex' })
  expect(card.props.key).toBeUndefined()
  expect(card.props.position).toBeUndefined()
  expect(texts(card)).toEqual(['/w/index.js · 1 satır değişti', '- a = 1', '+ a = 2'])
  // Only the words are a hover target: the Box around the engine's row is not keyed.
  expect(drawn.props.key).toBeUndefined()
  await ui.unmount()
  // The terminal has no hover card.
  const term = await $.ui.mount({ ...SITE, surface: 'terminal', component: 'ToolUse', requestId: 'peek-term', props: { ...props, tool_use_id: 'peek-term' } })
  expect((await term.findAll({ type: 'Box' })).some((box: any) => box.props?.display === 'none')).toBe(false)
})

test('desktop: a folded run gives a step of one call its card; its words still say the step', async ($, on) => {
  await start($, on)
  const calls = [
    { tool_use_id: 'peek-g1', tool: 'Bash', input: { command: 'ls -la /w', description: 'Klasöre bak' }, isRunning: false, isErrored: false, isInterrupted: false },
    { tool_use_id: 'peek-g2', tool: 'Bash', input: { command: 'npm test', description: 'Testleri çalıştır' }, isRunning: false, isErrored: false, isInterrupted: false },
  ]
  const ui = await $.ui.mount({ ...SITE, surface: 'desktop', component: 'ToolGroup', requestId: 'group:peek', props: { calls, isActive: false, isExpanded: false } })
  const cards = (await ui.findAll({ type: 'Box' })).filter((box: any) => box.props?.display === 'none')
  expect(cards).toHaveLength(2)
  expect(shown(await ui.drawn()).join(' ')).toContain('Klasöre bak ✓')
})

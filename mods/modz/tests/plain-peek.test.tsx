// A step's detail card (2026-12-07): opened on purpose by its row's "Ayrıntı" control, never by a passing pointer, so
// nothing in the chat moves on hover. It says what kind of work it was and how it ended, then in parts what was run
// and what came back, a file's changed lines with their numbers, what a read or a search found, who a helper was.
// Bounded, in both languages, and never a secret.
import { expect, mock } from 'claude-code/testing'
import { test } from './budget'

import { peekOf } from '../hooks/plain-peek'
import type { Peek } from '../hooks/plain-peek'
import { stubWorld } from './world'

const ROW = { type: 'Text', props: {}, children: ['engine row'] }
const SITE = { plugin: 'modz', viewport: { columns: 100, rows: 40 } } as const
const HEREDOC = "cd /w && cat > hooks/village-self.ts << 'EOF'\n" + Array.from({ length: 60 }, (_, i) => `line ${i}`).join('\n') + '\nEOF'
const PATCH = [{ oldStart: 40, oldLines: 3, newStart: 40, newLines: 4, lines: [' // values', '-const a = 1', '+const a = 10', '+const c = 3', ' export {}'] }]

const titles = (peek: Peek | null) => peek?.parts.map(part => part.title)
const texts = (peek: Peek | null, at = 0) => peek?.parts[at]?.lines.map(line => line.text)

test('a command: its kind and how it ended, the command as code, then what came back, first and last lines', () => {
  const output = { stdout: ['built', ...Array.from({ length: 10 }, (_, i) => `line ${i}`)].join('\n'), stderr: '' }
  const bash = peekOf({ tool: 'Bash', input: { command: 'npm run build', description: 'Projeyi derle' }, output }, 'tr')
  expect(bash).toMatchObject({ head: 'Komut', end: 'done', fact: '11 satır çıktı', copy: 'npm run build' })
  expect(titles(bash)).toEqual(['Komut', 'Sonuç'])
  expect(bash?.parts[0]?.isCode).toBe(true)
  expect(texts(bash, 1)).toEqual(['built', 'line 0', 'line 1', '… +6 satır daha', 'line 8', 'line 9'])
  const en = peekOf({ tool: 'Bash', input: { command: 'npm run build' }, output }, 'en')
  expect(en).toMatchObject({ head: 'Command', fact: 'printed 11 lines' })
  expect(titles(en)).toEqual(['Command', 'What came back'])
  expect(peekOf({ tool: 'Bash', input: { command: 'true' }, output: { stdout: '' } }, 'tr')?.parts[1]?.lines).toEqual([{ text: 'hiçbir şey yazmadı', tone: 'quiet' }])
})

test('a failed command says so, its failing lines in the error tint; a long script is folded to its first and last rows', () => {
  const failed = peekOf({ tool: 'Bash', input: { command: HEREDOC }, output: 'Error: EACCES: permission denied\n  at write', isErrored: true }, 'tr')
  expect(failed?.end).toBe('failed')
  expect(failed?.parts[1]?.lines[0]).toEqual({ text: 'Error: EACCES: permission denied', tone: 'error' })
  expect(failed?.parts[1]?.lines[1]?.tone).toBe('plain')
  expect(texts(failed)).toEqual(["cd /w && cat > hooks/village-self.ts << 'EOF'", 'line 0', 'line 1', 'line 2', '… +57 satır daha', 'EOF'])
  expect(peekOf({ tool: 'Bash', input: { command: 'x' }, isInterrupted: true }, 'tr')?.end).toBe('stopped')
  expect(peekOf({ tool: 'Bash', input: { command: 'x' }, isRunning: true }, 'tr')?.end).toBe('live')
})

test('a change: the file and its +/− count, the changed lines with their numbers from the patch; while it runs, without', () => {
  const edit = peekOf({ tool: 'Edit', input: { file_path: '/w/a.ts', old_string: 'const a = 1', new_string: 'const a = 10\nconst c = 3' }, output: { structuredPatch: PATCH } }, 'tr')
  expect(edit).toMatchObject({ head: 'Değişiklik', fact: '2 satır', file: { name: 'a.ts', path: '/w/a.ts', added: 2, removed: 1 } })
  expect(edit?.parts[0]?.title).toBe('Değişen satırlar')
  expect(edit?.parts[0]?.lines).toEqual([
    { text: '  // values', tone: 'quiet', num: 40 },
    { text: '- const a = 1', tone: 'removed', num: 41 },
    { text: '+ const a = 10', tone: 'added', num: 41 },
    { text: '+ const c = 3', tone: 'added', num: 42 },
    { text: '  export {}', tone: 'quiet', num: 43 },
  ])
  const running = peekOf({ tool: 'MultiEdit', input: { file_path: '/w/a.ts', edits: [{ old_string: 'p', new_string: 'q' }] }, isRunning: true }, 'en')
  expect(running).toMatchObject({ head: 'Change', end: 'live', file: { added: 1, removed: 1 } })
  expect(running?.parts[0]?.lines).toEqual([{ text: '- p', tone: 'removed' }, { text: '+ q', tone: 'added' }])
  const created = peekOf({ tool: 'Write', input: { file_path: '/w/n.md', content: '# Başlık\nmetin' }, output: { type: 'create' } }, 'tr')
  expect(created?.parts[0]).toEqual({ title: 'Yeni dosya', lines: [{ text: '+ # Başlık', tone: 'added', num: 1 }, { text: '+ metin', tone: 'added', num: 2 }] })
})

test('a read: its range and its first lines with their numbers; a search: what it sought, how many, the first finds', () => {
  const read = peekOf({ tool: 'Read', input: { file_path: '/w/a.ts', offset: 40, limit: 20 }, output: { file: { content: Array.from({ length: 20 }, (_, i) => `l${i}`).join('\n') } } }, 'tr')
  expect(read).toMatchObject({ head: 'İnceleme', fact: 'satır 40–59' })
  expect(read?.parts[0]?.lines.slice(0, 2)).toEqual([{ text: 'l0', tone: 'plain', num: 40 }, { text: 'l1', tone: 'plain', num: 41 }])
  expect(read?.parts[0]?.lines.at(-1)?.text).toBe('… +15 satır daha')
  expect(peekOf({ tool: 'Read', input: { file_path: '/w/a.ts' }, output: '     1\tconst a = 1' }, 'en')?.parts[0]?.lines[0]).toEqual({ text: 'const a = 1', tone: 'plain', num: 1 })
  const grep = peekOf({ tool: 'Grep', input: { pattern: 'wirePlainRows' }, output: 'a.tsx\nb.tsx' }, 'tr')
  expect(grep).toMatchObject({ head: 'Arama', fact: '“wirePlainRows” için · 2 sonuç' })
  expect(texts(grep)).toEqual(['a.tsx', 'b.tsx'])
  expect(peekOf({ tool: 'Grep', input: { pattern: 'x' }, output: 'a' }, 'en')?.fact).toBe('for “x” · 1 match')
})

test('a helper agent: its model and thinking level in plain words, its task, what it said, its time, steps and cost', () => {
  const output = { resolvedModel: 'claude-opus-5-5', totalDurationMs: 600_000, totalToolUseCount: 42, content: [{ type: 'text', text: 'Kartı yazdım.\nTestler geçiyor.' }] }
  const agent = peekOf({ tool: 'Agent', input: { description: 'Kartı yeniden tasarla', prompt: 'x', subagent_type: 'general-purpose' }, output }, 'tr', { effort: 'medium', costUsd: 5 })
  expect(agent).toMatchObject({ head: 'Yardımcı ajan', fact: 'Opus 5.5 · orta düşünme', end: 'done' })
  expect(titles(agent)).toEqual(['Görevi', 'Söyledikleri', ''])
  expect(texts(agent, 1)).toEqual(['Kartı yazdım.', 'Testler geçiyor.'])
  expect(agent?.parts[2]?.lines).toEqual([{ label: 'Süre', text: '10 dk', tone: 'plain' }, { label: 'Adım', text: '42', tone: 'plain' }, { label: 'Maliyet', text: '$5,00', tone: 'plain' }])
  const en = peekOf({ tool: 'Agent', input: { description: 'Redo the card', subagent_type: 'Explore', model: 'sonnet' }, isRunning: true }, 'en', { effort: 'xhigh' })
  expect(en).toMatchObject({ head: 'Helper agent', fact: 'Explore · Sonnet · very deep thinking', end: 'live' })
})

test('bounded: every line at most 76 cells, cut only with an ellipsis, each card a few dozen rows at most', () => {
  const long = Array.from({ length: 300 }, (_, i) => `line ${i} ${'x'.repeat(100)}`).join('\n')
  const cards = [
    peekOf({ tool: 'Write', input: { file_path: '/w/big.txt', content: long } }, 'tr'),
    peekOf({ tool: 'Edit', input: { file_path: '/w/a', old_string: long, new_string: long.replace(/x/g, 'y') } }, 'tr'),
    peekOf({ tool: 'Bash', input: { command: `${'echo hello '.repeat(40)}\n${long}` }, output: long }, 'tr'),
    peekOf({ tool: 'Read', input: { file_path: '/w/a' }, output: { file: { content: long } } }, 'tr'),
    peekOf({ tool: 'Grep', input: { pattern: 'y'.repeat(200) }, output: long }, 'tr'),
    peekOf({ tool: 'Agent', input: { description: 'word '.repeat(100) }, output: { content: [{ type: 'text', text: long }] } }, 'tr'),
  ]
  for (const card of cards) {
    const lines = card?.parts.flatMap(part => part.lines) ?? []
    expect(lines.length).toBeLessThanOrEqual(24)
    for (const line of lines) {
      expect([...line.text].length).toBeLessThanOrEqual(76)
      if (line.text.includes('x'.repeat(50))) expect(line.text.endsWith('…')).toBe(true)
    }
    expect([...(card?.fact ?? '')].length).toBeLessThanOrEqual(76)
  }
})

test('a card that could show a secret says so, shows nothing of it and offers nothing to copy', () => {
  const secret = (peek: Peek | null) => ({ parts: peek?.parts, copy: peek?.copy, fact: peek?.fact })
  const hidden = { parts: [], copy: undefined, fact: 'gizli bilgi olabilir, gösterilmiyor' }
  expect(secret(peekOf({ tool: 'Write', input: { file_path: '/w/.env', content: 'A=1' } }, 'tr'))).toEqual(hidden)
  expect(secret(peekOf({ tool: 'Edit', input: { file_path: '/w/keys/server.pem', old_string: 'a', new_string: 'b' } }, 'tr'))).toEqual(hidden)
  expect(secret(peekOf({ tool: 'Edit', input: { file_path: '/w/config.ts', old_string: 'x', new_string: ['API_KEY=', 'abcdef', 'ghijkl'].join('') } }, 'tr'))).toEqual(hidden)
  expect(secret(peekOf({ tool: 'Bash', input: { command: 'curl -H "Authorization: Bearer abc" https://x' } }, 'tr'))).toEqual(hidden)
  expect(secret(peekOf({ tool: 'Bash', input: { command: ['export GITHUB_TOKEN=', 'abcdef', 'ghijkl && gh pr list'].join('') } }, 'tr'))).toEqual(hidden)
  expect(secret(peekOf({ tool: 'Bash', input: { command: 'cat config' }, output: 'API_KEY=abcdef123456' }, 'tr'))).toEqual(hidden)
  expect(secret(peekOf({ tool: 'Read', input: { file_path: '/w/credentials.json', offset: 1, limit: 5 } }, 'tr'))).toEqual(hidden)
  // Code that only mentions a key or a token is no secret.
  for (const code of ['<Box key="plain-0">', 'const tokens = 3', "author: 'x'"]) {
    expect(peekOf({ tool: 'Edit', input: { file_path: '/w/a.tsx', old_string: 'x', new_string: code } }, 'tr')?.parts.length).toBe(1)
  }
})

// The engine beneath, and which cards are open: the value the engine keeps for each, by the call's id.
async function start($: any, on: any, more: (on: any) => void = () => undefined) {
  mock.clock(on, { now: 1_000 })
  more(on)
  stubWorld(on, { hasOwnClock: true, env: { MODZ_LANG: 'tr' } })
  on('ui.render', () => ROW)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/w' })
}

const find = (node: any, is: (node: any) => boolean): any =>
  is(node) ? node : (node?.children ?? []).map((child: any) => find(child, is)).find((found: any) => found !== undefined)
const all = (node: any, is: (node: any) => boolean): any[] => [...(is(node) ? [node] : []), ...(node?.children ?? []).flatMap((child: any) => all(child, is))]
const texts2 = (node: any): string[] => (typeof node === 'string' ? [node] : node?.type === 'Markdown' ? [String(node.props.text)] : (node?.children ?? []).flatMap(texts2))
const edit = (id: string) => ({ tool_use_id: id, tool: 'Edit', input: { file_path: '/w/index.js', old_string: 'a = 1', new_string: 'a = 2' }, isRunning: false, isErrored: false, isInterrupted: false })
const mount = ($: any, props: any) => $.ui.mount({ ...SITE, surface: 'desktop', component: 'ToolUse', requestId: props.tool_use_id, props })

// Every opener points at the site's page about these cards; the key tells the rows apart.
const HREF = 'https://partalemre.github.io/MODZ/#s-details'
const linkOf = (_id: string) => ({ href: HREF })
const lines = (node: any): any[] => all(node, one => typeof one?.props?.key === 'string' && /^plain-\d+-line$/.test(one.props.key))

test('desktop: no row grows by a control: the opener is a text-high link at the end of the row`s own line', async ($, on) => {
  await start($, on)
  const ui = await mount($, edit('peek-a'))
  const shut: any = await ui.drawn()
  // No hidden part waits for the pointer, no button, one line of ours.
  expect(all(shut, node => node?.props?.display === 'none' || node?.hover?.display !== undefined)).toEqual([])
  expect(all(shut, node => node?.type === 'Button')).toEqual([])
  expect(lines(shut)).toHaveLength(1)
  const link = find(lines(shut)[0], node => node?.type === 'Markdown' && node.props.key === 'peek-peek-a')
  // The link ends the row's own sentence, in its own Markdown: no line of its own.
  expect(link.props.text).toBe(`[index.js](<file:///w/index.js>) dosyasını değiştirdi [ayrıntı](${HREF})`)
  expect(link.props.dimColor).toBe(false)
  expect(link.props.pressableLinks).toEqual([HREF])
  // Nothing on the row reacts to the pointer but the link itself: no hover group, no underline on the sentence.
  expect(all(shut, node => node?.hover !== undefined)).toEqual([])
  expect(find(shut, node => node?.props?.key === 'peek-a-card')).toBeUndefined()
  await ui.press({ key: 'peek-peek-a', link: linkOf('peek-a') })
  const open: any = await ui.drawn()
  expect(find(open, node => node?.props?.key === 'peek-peek-a').props.text).toBe(`[index.js](<file:///w/index.js>) dosyasını değiştirdi [kapat](${HREF})`)
  const card = find(open, node => node?.props?.key === 'peek-a-card')
  expect(texts2(card).join('|')).toContain('Değişiklik')
  expect(JSON.stringify(open).length).toBeLessThan(20_000)
  await ui.press({ key: 'peek-peek-a', link: linkOf('peek-a') })
  expect(find(await ui.drawn(), node => node?.props?.key === 'peek-a-card')).toBeUndefined()
  const term = await $.ui.mount({ ...SITE, surface: 'terminal', component: 'ToolUse', requestId: 'peek-t', props: edit('peek-t') })
  expect(await term.findAll({ type: 'Markdown' })).toEqual([])
})

test('desktop: one card open at a time, unless the person keeps one open', async ($, on) => {
  await start($, on)
  const one = await mount($, edit('peek-1'))
  const two = await mount($, edit('peek-2'))
  const isOpen = async (ui: any, id: string) => find(await ui.drawn(), node => node?.props?.key === `${id}-card`) !== undefined
  await one.press({ key: 'peek-peek-1', link: linkOf('peek-1') })
  expect(await isOpen(one, 'peek-1')).toBe(true)
  await two.press({ key: 'peek-peek-2', link: linkOf('peek-2') })
  expect([await isOpen(one, 'peek-1'), await isOpen(two, 'peek-2')]).toEqual([false, true])
  await one.press({ key: 'peek-peek-1', link: linkOf('peek-1') })
  expect([await isOpen(one, 'peek-1'), await isOpen(two, 'peek-2')]).toEqual([true, false])
  await one.press({ key: 'peek-1-keep' })
  expect(texts2(await one.drawn()).join(' ')).toContain('açık kalacak')
  await two.press({ key: 'peek-peek-2', link: linkOf('peek-2') })
  expect([await isOpen(one, 'peek-1'), await isOpen(two, 'peek-2')]).toEqual([true, true])
})

const bashProps = (id: string, more: Record<string, unknown> = {}) => ({ tool_use_id: id, tool: 'Bash', input: { command: 'npm test', description: 'Testleri çalıştır' }, isRunning: false, isErrored: false, isInterrupted: false, output: { stdout: 'ok', stderr: '' }, ...more })

test('desktop: the copy button copies the command and says whether it did', async ($, on) => {
  const copies: string[] = []
  const toasts: string[] = []
  let isRefused = false
  await start($, on, () => {
    on('ui.copy', (_: unknown, e: { text: string }) => (copies.push(e.text), { value: isRefused ? { isCopied: false, reason: 'refused' } : { isCopied: true } }))
    on('ui.toast', (_: unknown, e: { text: string }) => (toasts.push(e.text), { value: undefined }))
  })
  const ui = await mount($, bashProps('peek-b'))
  // Where the engine's row already says the step, the opener rides on the result line.
  await ui.press({ key: 'peek-peek-b', link: linkOf('peek-b') })
  await ui.press({ key: 'peek-b-copy' })
  isRefused = true
  await ui.press({ key: 'peek-b-copy' })
  expect(copies).toEqual(['npm test', 'npm test'])
  expect(toasts).toEqual(['Kopyalandı', 'Kopyalanamadı'])
  // A secret command offers nothing to copy.
  const secret = await mount($, bashProps('peek-s', { input: { command: ['export GITHUB_TOKEN=', 'abcdef', 'ghijkl && gh pr list'].join('') } }))
  await secret.press({ key: 'peek-peek-s', link: linkOf('peek-s') })
  expect(find(await secret.drawn(), node => node?.props?.key === 'peek-s-copy')).toBeUndefined()
})

test('desktop: a folded run gives each one-call step its opener; an agent savvy-progress draws gets none', async ($, on) => {
  await start($, on, () => on('state.get', { plugin: 'savvy-progress', key: 'agents' }, () => ({ value: { value: [{ toolUseId: 'peek-ag', costUsd: 1 }], version: 1 } })))
  const calls = [bashProps('peek-g1', { input: { command: 'ls -la /w', description: 'Klasöre bak' } }), bashProps('peek-g2')]
  const run = await $.ui.mount({ ...SITE, surface: 'desktop', component: 'ToolGroup', requestId: 'group:peek', props: { calls, isActive: false, isExpanded: false } })
  expect((await run.findAll({ type: 'Markdown' })).map((one: any) => one.props.key).filter((key: string) => key.startsWith('peek-'))).toEqual(['peek-peek-g1', 'peek-peek-g2'])
  const agent = await mount($, { tool_use_id: 'peek-ag', tool: 'Agent', input: { description: 'Kartı yaz', prompt: 'x' }, isRunning: true, isErrored: false, isInterrupted: false })
  const drawn = await agent.drawn()
  expect(all(drawn, node => node?.type === 'Markdown' && String(node.props.key).startsWith('peek-'))).toEqual([])
  expect(all(drawn, node => node?.hover !== undefined)).toEqual([])
})

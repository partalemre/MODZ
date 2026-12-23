import { expect, test } from 'claude-code/testing'

import { DEFAULT_PREFS, listing, parsePrefs, runSkinCommand } from '../hooks/command'
import { parseInline, plainOf } from '../hooks/inline'
import { LINK_INK, linkKind } from '../hooks/kit/link-kind'
import { linkBlocks } from '../hooks/link-blocks'
import type { Block } from '../hooks/link-blocks'
import { LINK_ROLE, fileHref, rowMarkdown } from '../hooks/link-rows'
import { SKINS } from '../hooks/themes'

test('a link takes its kind from where it goes', () => {
  const kinds: Array<[string, string]> = [
    ['src/app.ts', 'file'],
    ['./notes.md#L12', 'file'],
    ['/Users/me/a.ts', 'file'],
    ['file:///Users/me/a.ts', 'file'],
    ['C:\\work\\a.ts', 'file'],
    ['https://github.com/acme/app/pull/12', 'change'],
    ['https://github.com/acme/app/issues/3#top', 'change'],
    ['https://gitlab.com/acme/app/-/merge_requests/7', 'change'],
    ['https://github.com/acme/app', 'code'],
    ['https://github.com/acme/app/commit/abc123', 'code'],
    ['https://www.github.com/acme/app/tree/main', 'code'],
    ['https://docs.python.org/3/', 'docs'],
    ['https://example.com/docs/start', 'docs'],
    ['https://en.wikipedia.org/wiki/Crab', 'docs'],
    ['https://example.com/pricing', 'web'],
    ['https://www.youtube.com/watch?v=x', 'media'],
    ['https://youtu.be/x', 'media'],
    ['https://old.reddit.com/r/x', 'media'],
    ['http://localhost:3000/', 'web'],
    ['mailto:a@b.co', 'web'],
    ['https://claude.ai/code/session_01', 'claude'],
    ['https://claude.ai/artifact/KoJe', 'claude'],
    ['claude://resume/abc', 'claude'],
    ['http://example.com/', 'risky'],
    ['javascript:alert(1)', 'risky'],
    ['ftp://x.org/f', 'risky'],
    ['https://', 'risky'],
    ['', 'risky'],
  ]

  for (const [href, kind] of kinds) expect([href, linkKind(href)]).toEqual([href, kind])
})

test('every kind wears a theme key, never a raw colour: six colours, documentation in a file`s and a video in a wary link`s', () => {
  const inks = Object.values(LINK_INK)

  expect(new Set(inks).size).toBe(6)
  expect(LINK_INK.docs).toBe(LINK_INK.file)
  expect(LINK_INK.media).toBe(LINK_INK.risky)
  for (const ink of inks) expect(ink).not.toMatch(/^#/)
})

test('a line reads into runs that say exactly what the markdown says', () => {
  const said: Array<[string, string]> = [
    ['See [the docs](https://a.dev/x) and **bold** `code`.', 'See the docs and bold code.'],
    ['A *soft* and ~~gone~~ word, snake_case_name stays.', 'A soft and gone word, snake_case_name stays.'],
    ['Bare https://a.dev/x/(y). and <https://b.dev> too', 'Bare https://a.dev/x/(y). and https://b.dev too'],
    ['Escaped \\*stars\\* and \\[brackets\\]', 'Escaped *stars* and [brackets]'],
    ['**[PR #12](https://github.com/a/b/pull/12)** merged', 'PR #12 merged'],
    ['a < b and 2 * 3 in ~/Projects', 'a < b and 2 * 3 in ~/Projects'],
    ['``code with ` tick``', 'code with ` tick'],
  ]

  for (const [line, plain] of said) expect(plainOf(parseInline(line) ?? [])).toBe(plain)
})

test('a link run keeps its target; a bare link leaves the full stop out', () => {
  const pieces = parseInline('Open https://a.dev/x. Or [this **one**](<https://b.dev/y z>)') ?? []

  expect(pieces.filter(piece => piece.href !== undefined).map(piece => [piece.text, piece.href, piece.bold === true])).toEqual([
    ['https://a.dev/x', 'https://a.dev/x', false],
    ['this ', 'https://b.dev/y z', false],
    ['one', 'https://b.dev/y z', true],
  ])
})

test('a line the skin cannot be sure of is given up', () => {
  for (const line of ['![pic](https://a.dev/p.png)', 'a <span>b</span>', '[x][ref]', '*a *b*', 'see www.a.dev', '[t](https://a.dev "title")', '~one~ tilde']) {
    expect([line, parseInline(line)]).toEqual([line, null])
  }
})

const kinds = (blocks: Block[] | null): string[] | null => blocks?.map(block => block.kind) ?? null

test('a reply with no link, or one only the app can draw, keeps the app\u2019s drawing', () => {
  expect(linkBlocks('Plain words, **bold**, no links.')).toBeNull()
  expect(linkBlocks('See [x][1].\n\n[1]: https://a.dev')).toBeNull()
  expect(linkBlocks('Text https://a.dev\n\n```sh\nopen fence')).toBeNull()
  expect(linkBlocks('- a\n\n  carried on [x](https://a.dev)')).toBeNull()
  expect(linkBlocks('1. Run:\n   ```sh\n   x\n   ```\n2. [y](https://a.dev)')).toBeNull()
  expect(linkBlocks('# [Title](src/a.ts)\n\nsee [f](https://a.dev)')).toBeNull()
  expect(linkBlocks(`${'word '.repeat(2000)}https://a.dev`)).toBeNull()
  // A task list's box is the app's to draw.
  expect(linkBlocks('- [x] done, see [PR](https://github.com/a/b/pull/1)')).toBeNull()
})

test('a reply is split block by block: linked lines drawn, the rest the app\u2019s markdown', () => {
  const reply = ['Intro **only**.', '', '## Heading', '', '- [PR](https://github.com/a/b/pull/1)', '- plain item', '', '```ts\nconst a = "https://x.dev"\n```', '', '# [Docs](https://a.dev)'].join('\n')
  const blocks = linkBlocks(reply)

  expect(kinds(blocks)).toEqual(['markdown', 'rows', 'markdown'])
  // Side by side markdown blocks go out as one, as written.
  expect(blocks?.[0]).toEqual({ kind: 'markdown', text: 'Intro **only**.\n\n## Heading' })
  expect(blocks?.[2]).toEqual({ kind: 'markdown', text: '```ts\nconst a = "https://x.dev"\n```\n\n# [Docs](https://a.dev)' })
})

test('lists keep their markers, depth and numbering', () => {
  const blocks = linkBlocks(['3. first [a](https://a.dev)', '3. second', '   - inner', '     carried', '4. fourth'].join('\n'))
  const rows = blocks?.[0]?.kind === 'rows' ? blocks[0].rows : []

  expect(rows.map(row => [row.indent, row.marker, plainOf(row.pieces)])).toEqual([
    [0, '3.', 'first a'],
    [0, '4.', 'second'],
    [3, '◦', 'inner'],
    [5, '', 'carried'],
    [0, '5.', 'fourth'],
  ])
})

test('a line with a file link goes back to markdown with its path made whole', () => {
  const pieces = parseInline('Edited [`a.ts`](src/a.ts#L3) and [doc](https://a.dev) *now*') ?? []

  expect(rowMarkdown(pieces, '/work/')).toBe('Edited [`a.ts`](<file:///work/src/a.ts#L3>) and [doc](<https://a.dev>) *now*')
  expect(fileHref('./b c.md', '/work')).toBe('file:///work/b%20c.md')
  expect(fileHref('/abs/x.ts', '/work')).toBe('file:///abs/x.ts')
})

test('a file link on Windows is one the app can open', () => {
  expect(fileHref('src/a.ts', 'C:\\p')).toBe('file:///C:/p/src/a.ts')
  expect(fileHref('.\\src\\a b.ts', 'C:\\p')).toBe('file:///C:/p/src/a%20b.ts')
  expect(fileHref('D:\\q\\b.ts', 'C:\\p')).toBe('file:///D:/q/b.ts')
  expect(fileHref('/c/p/a.ts#L3', 'C:\\p')).toBe('file:///C:/p/a.ts#L3')
})

test('links are on by default, and /skin links off|on switches them', () => {
  expect(DEFAULT_PREFS.links).toBe(true)
  expect(parsePrefs({ skin: 'nord' }, ['nord']).links).toBe(true)
  expect(parsePrefs({ skin: 'nord', links: false }, ['nord']).links).toBe(false)
  const off = runSkinCommand('links off', DEFAULT_PREFS, ['nord'])

  expect(off.prefs.links).toBe(false)
  expect(runSkinCommand('links on', off.prefs, ['nord']).prefs.links).toBe(true)
  expect(listing(off.prefs, ['nord'])).toContain('links off')
})

const GROUND = { dark: '#0e0d12', light: '#f4f2ec' }
const MIN_CONTRAST = 4.5

const luminance = (hex: string): number => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))

  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]

  return (hi + 0.05) / (lo + 0.05)
}

test('in Tidemark each kind has its own colour, readable at 4.5:1 or more on the dark and the light ground', () => {
  const tidemark = SKINS.find(skin => skin.name === 'tidemark')
  const schemes = [['dark', tidemark?.palette, GROUND.dark], ['light', tidemark?.light, GROUND.light]] as const

  for (const [scheme, palette, ground] of schemes) {
    const shades = [...new Set(Object.values(LINK_ROLE))].map(role => palette?.[role] ?? '')
    expect(new Set(shades).size).toBe(6)
    for (const shade of shades) expect([scheme, shade, contrast(shade, ground) >= MIN_CONTRAST]).toEqual([scheme, shade, true])
  }
})

// The audit's cases (2026-12-07): each either reads exactly as the app draws it or is left to the app.
const rowsOfReply = (text: string) => linkBlocks(text)?.flatMap(block => (block.kind === 'rows' ? block.rows : [])) ?? null

test('a mark between a letter and a bracket or a quote is plain text, never emphasis', () => {
  expect(plainOf(parseInline('Compute 2*(x+1)*3 per [doc](https://a.com)') ?? [])).toBe('Compute 2*(x+1)*3 per doc')
  expect(plainOf(parseInline('foo**"bar"**baz [a](https://a.com)') ?? [])).toBe('foo**"bar"**baz a')
  expect((parseInline('a **b** c') ?? []).find(piece => piece.text === 'b')?.bold).toBe(true)
})

test('a line with an HTML entity or comment is left to the app', () => {
  for (const line of ['Tom &amp; Jerry [a](https://a.com)', '&copy; [a](https://a.com)', 'x &#123; [a](https://a.com)', 'x &#x1f; [a](https://a.com)', 'x <!-- note --> [a](https://a.com)']) {
    expect([line, parseInline(line)]).toEqual([line, null])
  }
  expect(plainOf(parseInline('salt & pepper [a](https://a.com)') ?? [])).toBe('salt & pepper a')
})

test('a backslash ends a line only where another line follows', () => {
  const rows = rowsOfReply('See [a](https://a.com) at C:\\\nnext [b](https://b.com) is C:\\') ?? []

  expect(rows.map(row => plainOf(row.pieces))).toEqual(['See a at C:', 'next b is C:\\'])
})

test('a numbered list cut between the skin and the app is left to the app whole', () => {
  expect(linkBlocks('1. [a](https://a.com)\n\n2. # heading\n\n3. [c](https://c.com)')).toBeNull()
  expect(linkBlocks('1. [a](https://a.com)\n\nA paragraph.\n\n- [c](https://c.com)')).not.toBeNull()
})

test('a spaced-out list with a plain item among linked ones is drawn whole by the skin and counts on', () => {
  const blocks = linkBlocks('Report:\n\n1. Done: [a/b#1](https://github.com/a/b/pull/1)\n\n2. No link here.\n\n3. Docs: [guide](https://docs.a.com/x)') ?? []

  expect(blocks.map(block => block.kind)).toEqual(['markdown', 'rows', 'rows', 'rows'])
  expect(blocks.flatMap(block => (block.kind === 'rows' ? block.rows.map(row => row.marker) : []))).toEqual(['1.', '2.', '3.'])
  // The plain item's words are all there.
  expect(JSON.stringify(blocks)).toContain('No link here.')
  // A list with no link anywhere is the app's, as ever.
  expect(linkBlocks('1. One\n\n2. Two')).toBeNull()
})

test('an item nests only where it reaches its parent\u2019s text', () => {
  const step = rowsOfReply('1. Step [a](https://a.com)\n  - detail') ?? []
  const siblings = rowsOfReply('- [a](https://a.com)\n - b') ?? []

  expect(step.map(row => row.marker)).toEqual(['1.', '•'])
  expect(siblings.map(row => [row.indent, row.marker])).toEqual([[0, '•'], [1, '•']])
  expect((rowsOfReply('1. [a](https://a.com)\n   - nested') ?? []).map(row => row.marker)).toEqual(['1.', '◦'])
})

test('a line written back as markdown keeps its words: no list mark at its start, no broken target', () => {
  const dash = parseInline('\\- [a](notes.md) and [b](https://b.com)') ?? []
  const number = parseInline('1\\. [a](notes.md)') ?? []

  expect(rowMarkdown(dash, '/w')).toBe('\\- [a](<file:///w/notes.md>) and [b](<https://b.com>)')
  expect(rowMarkdown(number, '/w')).toBe('1\\. [a](<file:///w/notes.md>)')
  expect(rowMarkdown(parseInline('[x](https://a.com/<y>)') ?? [], '/w')).toBe('[x](<https://a.com/%3Cy%3E>)')
  expect(rowMarkdown(parseInline('[here](#setup)') ?? [], '/w')).toBe('[here](<#setup>)')
})

test('rarer cases: marks inside code give the line up, a bare address links only after a space or an opener, blank code keeps its spaces', () => {
  expect(parseInline('`a*b` [x](https://a.com)')).toBeNull()
  expect(parseInline('`a]b` [x](https://a.com)')).toBeNull()
  expect(parseInline('say"https://a.com"')?.some(piece => piece.href !== undefined)).toBe(false)
  expect(parseInline('(https://a.com)')?.find(piece => piece.href !== undefined)?.href).toBe('https://a.com')
  expect(parseInline('`   ` [x](https://a.com)')?.[0]?.text).toBe('   ')
  expect(rowMarkdown([{ text: ' a ', code: true }], '/w')).toBe('`  a  `')
})

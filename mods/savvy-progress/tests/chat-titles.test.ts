import { expect } from 'claude-code/testing'

import { HEARTBEAT_MS } from '../hooks/chats'
import { TITLE_FOUND_MS, TITLE_TAIL_BYTES, isDue, isSessionId, sidebarTitleOf } from '../hooks/chat-titles'
import { test, mainEnd, mainStart, setup } from './fixtures'
import { onFs } from '../../../tools/testing/on-fs'

// Each chat named as the app's sidebar names it, from its own transcript's title lines: the file's end where its path
// is known, else one `find`+`grep` (a stand-in here), never more often than the cache allows.

const MINUTE = 60_000
const ME = 'aaaaaaaa-1111-2222-3333-444444444444'
const YOU = 'bbbbbbbb-1111-2222-3333-444444444444'
const custom = (title: string) => JSON.stringify({ type: 'custom-title', customTitle: title, sessionId: 'x' })
const written = (title: string) => JSON.stringify({ type: 'ai-title', aiTitle: title, sessionId: 'x' })
const beat = (over: Record<string, unknown> = {}) => ({ project: 'w', title: 'Hiçbir dosyayı okuma, hiç', state: 'idle', since: 0, at: 0, ...over })

const READER = {
  name: 'reader',
  register(on: any) {
    on('command.run', { command: 'read-chats' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'chats' })).value) }))
  },
}
const chatsOf = async ($: any) => JSON.parse((await $.command.run({ command: 'read-chats', args: '' })).text ?? '[]')

// A session started on this machine, and the first names it looks up right after its start hook.
async function started($: any, on: any, store: Record<string, unknown>) {
  const ran = await setup($, on, { sid: ME, env: { HOME: '/h' }, store })
  await ran.clock.advance(0)
  return ran
}

type Lookups = { lines: Record<string, string>; calls: string[][]; fails?: boolean }

// The machine's transcripts, by session id: what `find … -exec grep` hands back for each.
function stubLookups(on: any, lookups: Lookups) {
  on('process.run', (_: any, e: any) => {
    lookups.calls.push([...e.argv])
    if (lookups.fails) throw new Error('timed out')
    const id = Object.keys(lookups.lines).find(one => e.argv.includes(`${one}.jsonl`))
    return { value: { exitCode: 0, stdout: id === undefined ? '' : lookups.lines[id], stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
}

test('the name the person gave wins over the one the app wrote, and the newest of each wins', () => {
  const titleIn = (...lines: string[]) => sidebarTitleOf(lines.join('\n'))?.title
  expect(titleIn(written('Eski ad'), custom('Elle verilen'), written('Yeni yapay ad'))).toBe('Elle verilen')
  expect(titleIn(custom('Önce'), custom('Sonra'))).toBe('Sonra')
  expect(titleIn(written('Önce'), written('Sonra'))).toBe('Sonra')
  // A blank rename and a line that is not whole JSON say nothing; no title line at all is no name.
  expect(titleIn(written('Yapay'), custom('  '), '{"type":"custom-title","customTitle":"kesik')).toBe('Yapay')
  expect(titleIn('')).toBeUndefined()
})

test('only an id of a session\'s shape is ever looked up', () => {
  expect(isSessionId(ME)).toBe(true)
  for (const id of ['S1', '../../etc/passwd', 'abc', `${ME}/x`, 'AAAAAAAA-1111', '']) expect(isSessionId(id)).toBe(false)
})

test('a found name stands for minutes; a missing one is looked for soon, then less and less often', () => {
  expect(isDue(undefined, 0)).toBe(true)
  expect(isDue({ title: 'Ad', at: 0, misses: 0 }, TITLE_FOUND_MS - 1)).toBe(false)
  expect(isDue({ title: 'Ad', at: 0, misses: 0 }, TITLE_FOUND_MS)).toBe(true)
  for (const [misses, wait] of [[1, 1], [2, 5], [3, 30], [9, 30]] as const) {
    expect(isDue({ at: 0, misses }, wait * MINUTE - 1)).toBe(false)
    expect(isDue({ at: 0, misses }, wait * MINUTE)).toBe(true)
  }
})

test('a chat looks up its own name alone, by id under the config folder; another is named by its heartbeat', { plugins: [READER] }, async ($, on) => {
  const lookups: Lookups = { lines: { [ME]: custom('Claude Code tema renkleri'), [YOU]: custom('Köy denemesi') }, calls: [] }
  stubLookups(on, lookups)
  const { world } = await started($, on, { [`sessions/${YOU}`]: beat({ title: 'Nabızdaki ad' }) })

  expect(world.store.get(`sessions/${ME}`)).toMatchObject({ title: 'Claude Code tema renkleri' })
  expect(await chatsOf($)).toMatchObject([{ id: YOU, title: 'Nabızdaki ad' }])
  // Arguments as an array, the id only as a file name: no shell ever reads them.
  expect(lookups.calls).toEqual([['find', '/h/.claude/projects', '-maxdepth', '2', '-name', `${ME}.jsonl`, '-exec', 'grep', '-a', '-h', '-E', '^\\{"type":"(custom-title|ai-title)"', '{}', '+']])
  // The first prompt's line does not take the place of the sidebar's name.
  await mainStart($, 'Hiçbir dosyayı okuma')
  expect(world.store.get(`sessions/${ME}`)).toMatchObject({ title: 'Claude Code tema renkleri' })
})

test('the name is looked up again only when the cache says so; a rename then reaches the heartbeat, a miss or a failure keeps the old one', async ($, on) => {
  const lookups: Lookups = { lines: { [ME]: custom('Birinci ad') }, calls: [] }
  stubLookups(on, lookups)
  const { world, clock } = await started($, on, {})
  await clock.advance(TITLE_FOUND_MS - HEARTBEAT_MS)
  expect(lookups.calls).toHaveLength(1)

  lookups.lines[ME] = [custom('Birinci ad'), custom('Yeni ad')].join('\n')
  await clock.advance(HEARTBEAT_MS)
  expect(lookups.calls).toHaveLength(2)
  expect(world.store.get(`sessions/${ME}`)).toMatchObject({ title: 'Yeni ad' })

  lookups.lines = {}
  await clock.advance(TITLE_FOUND_MS)
  lookups.fails = true
  await clock.advance(TITLE_FOUND_MS)
  expect(lookups.calls).toHaveLength(4)
  expect(world.store.get(`sessions/${ME}`)).toMatchObject({ title: 'Yeni ad' })
})

test('an unnamed chat is searched for ever more rarely, and soon again after a turn ends', async ($, on) => {
  const lookups: Lookups = { lines: {}, calls: [] }
  stubLookups(on, lookups)
  const { clock } = await started($, on, {})
  await clock.advance(36 * MINUTE)
  // At the start, then 1, 5 and 30 minutes after the one before.
  expect(lookups.calls).toHaveLength(4)
  await mainStart($, 'Ad ver')
  await mainEnd($)
  await clock.advance(MINUTE)
  expect(lookups.calls).toHaveLength(5)
})

test('on Windows no program is started for a name', async ($, on) => {
  const lookups: Lookups = { lines: { [ME]: custom('Ad') }, calls: [] }
  stubLookups(on, lookups)
  const { clock } = await setup($, on, { sid: ME, env: { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\ornek' } })
  await clock.advance(10 * MINUTE)
  expect(lookups.calls).toEqual([])
})

// The session's own transcript at the path its start named: what is read of it, and from where.
async function withTranscript($: any, on: any, file: { path: string; text: string }) {
  const reads: number[] = []
  on('classic.SessionStart', (_: any, e: any) => e)
  onFs(on, 'fs.stat', (_: any, e: any) => {
    if (e.path !== file.path) throw new Error('ENOENT')
    return { value: { kind: 'file', size: file.text.length, mtimeMs: 1, isLink: false } }
  })
  onFs(on, 'fs.list', () => ({ value: [] }))
  onFs(on, 'fs.read', (_: any, e: any) => {
    reads.push(e.length)
    return { value: file.text.slice(e.offset, e.offset + e.length) }
  })
  const ran = await setup($, on, { sid: ME, env: { OS: 'Windows_NT' }, isOwnFs: true })
  await $.classic.SessionStart({ session_id: ME, transcript_path: file.path, source: 'startup' })
  return { ...ran, reads }
}
const FILLER = `${'x'.repeat(200)}\n`

test('the transcript\'s end is read once, then only what was added; a name the app writes later never replaces the person\'s', async ($, on) => {
  const lookups: Lookups = { lines: {}, calls: [] }
  stubLookups(on, lookups)
  const file = { path: `/h/.claude/projects/p/${ME}.jsonl`, text: `${FILLER.repeat(9000)}${custom('Elle verilen')}\n` }
  const { world, clock, reads } = await withTranscript($, on, file)
  const title = () => (world.store.get(`sessions/${ME}`) as { title: string }).title
  await clock.advance(0)
  expect(title()).toBe('Elle verilen')
  expect(reads).toEqual([TITLE_TAIL_BYTES])

  file.text += `${FILLER.repeat(40)}${written('Yapay ad')}\n`
  await clock.advance(TITLE_FOUND_MS)
  expect(title()).toBe('Elle verilen')
  expect(reads).toHaveLength(2)
  expect(reads[1]!).toBeLessThan(20_000)

  // Nothing added: not read at all.
  await clock.advance(TITLE_FOUND_MS)
  expect(reads).toHaveLength(2)
  file.text += `${custom('Yeni ad')}\n`
  await clock.advance(TITLE_FOUND_MS)
  expect(title()).toBe('Yeni ad')
  expect(lookups.calls).toEqual([])
})

test('the start hook does not wait on a lookup: the heartbeat is out first, the names right after', { plugins: [READER] }, async ($, on) => {
  const lookups: Lookups = { lines: { [ME]: custom('Adlı') }, calls: [] }
  stubLookups(on, lookups)
  const { world, clock } = await setup($, on, { sid: ME, env: { HOME: '/h' } })
  expect(lookups.calls).toEqual([])
  expect(world.store.get(`sessions/${ME}`)).toMatchObject({ title: '' })

  await clock.advance(0)
  expect(world.store.get(`sessions/${ME}`)).toMatchObject({ title: 'Adlı' })
})

test('the config folder is the one the transcript lies under, wherever that is', { plugins: [READER] }, async ($, on) => {
  const lookups: Lookups = { lines: {}, calls: [] }
  stubLookups(on, lookups)
  on('classic.SessionStart', (_: any, e: any) => e)
  const { clock } = await setup($, on, { sid: ME, env: { HOME: '/h' } })
  await $.classic.SessionStart({ session_id: ME, transcript_path: `/elsewhere/conf/projects/-w/${ME}.jsonl`, source: 'startup' })
  await clock.advance(MINUTE)

  expect(lookups.calls.at(-1)?.[1]).toBe('/elsewhere/conf/projects')
})

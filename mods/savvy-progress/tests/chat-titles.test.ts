import { expect } from 'claude-code/testing'

import { HEARTBEAT_MS } from '../hooks/chats'
import { TITLE_FOUND_MS, TITLE_MISSED_MS, isDue, isSessionId, sidebarTitleOf } from '../hooks/chat-titles'
import { test, mainStart, setup } from './fixtures'

// Each chat named as the app's sidebar names it, from its transcript's title lines: looked up by session id with one
// `find`+`grep` (a stand-in here), never more often than the cache allows, a failure keeping the name found before.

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
  expect(sidebarTitleOf([written('Eski ad'), custom('Elle verilen'), written('Yeni yapay ad')].join('\n'))).toBe('Elle verilen')
  expect(sidebarTitleOf([custom('Önce'), custom('Sonra')].join('\n'))).toBe('Sonra')
  expect(sidebarTitleOf([written('Önce'), written('Sonra')].join('\n'))).toBe('Sonra')
  // A blank rename and a line that is not whole JSON say nothing; no title line at all is no name.
  expect(sidebarTitleOf([written('Yapay'), custom('  '), '{"type":"custom-title","customTitle":"kesik'].join('\n'))).toBe('Yapay')
  expect(sidebarTitleOf('')).toBeUndefined()
})

test('only an id of a session\'s shape is ever looked up', () => {
  expect(isSessionId(ME)).toBe(true)
  for (const id of ['S1', '../../etc/passwd', 'abc', `${ME}/x`, 'AAAAAAAA-1111', '']) expect(isSessionId(id)).toBe(false)
})

test('a found name stands for minutes, a missing one is looked for again sooner', () => {
  expect(isDue(undefined, 0)).toBe(true)
  expect(isDue({ title: 'Ad', at: 0 }, TITLE_FOUND_MS - 1)).toBe(false)
  expect(isDue({ title: 'Ad', at: 0 }, TITLE_FOUND_MS)).toBe(true)
  expect(isDue({ at: 0 }, TITLE_MISSED_MS)).toBe(true)
})

test('this chat and the others are named by their sidebar names, looked up by id under the config folder', { plugins: [READER] }, async ($, on) => {
  const lookups: Lookups = { lines: { [ME]: custom('Claude Code tema renkleri'), [YOU]: [written('Köy'), custom('Köy denemesi: soru sorup bekleyen sohbet')].join('\n') }, calls: [] }
  stubLookups(on, lookups)
  const { world } = await started($, on, { [`sessions/${YOU}`]: beat() })

  expect(world.store.get(`sessions/${ME}`)).toMatchObject({ title: 'Claude Code tema renkleri' })
  expect(await chatsOf($)).toMatchObject([{ id: YOU, title: 'Köy denemesi: soru sorup bekleyen sohbet' }])
  // Arguments as an array, the id only as a file name: no shell ever reads them.
  expect(lookups.calls[0]).toEqual(['find', '/h/.claude/projects', '-maxdepth', '2', '-name', `${ME}.jsonl`, '-exec', 'grep', '-a', '-h', '-E', '^\\{"type":"(custom-title|ai-title)"', '{}', '+'])
  // The first prompt's line does not take the place of the sidebar's name.
  await mainStart($, 'Hiçbir dosyayı okuma')
  expect(world.store.get(`sessions/${ME}`)).toMatchObject({ title: 'Claude Code tema renkleri' })
})

test('names are looked up again only when the cache says so; a rename then reaches the heartbeat', { plugins: [READER] }, async ($, on) => {
  const lookups: Lookups = { lines: { [ME]: custom('Birinci ad'), [YOU]: custom('Öteki') }, calls: [] }
  stubLookups(on, lookups)
  const { world, clock } = await started($, on, { [`sessions/${YOU}`]: beat() })
  const looked = lookups.calls.length
  expect(looked).toBe(2)

  // Ten slow beats inside the cache's window: each scans, none looks again.
  for (let i = 0; i < 9; i += 1) {
    world.store.set(`sessions/${YOU}`, beat({ at: (i + 1) * HEARTBEAT_MS }))
    await clock.advance(HEARTBEAT_MS)
  }
  expect(lookups.calls.length).toBe(looked)

  lookups.lines[ME] = [custom('Birinci ad'), custom('Yeni ad')].join('\n')
  world.store.set(`sessions/${YOU}`, beat({ at: TITLE_FOUND_MS }))
  await clock.advance(TITLE_FOUND_MS - 9 * HEARTBEAT_MS)
  expect(lookups.calls.length).toBe(looked + 2)
  expect(world.store.get(`sessions/${ME}`)).toMatchObject({ title: 'Yeni ad' })
})

test('a transcript gone missing or a lookup that fails keeps the name found before', { plugins: [READER] }, async ($, on) => {
  const lookups: Lookups = { lines: { [YOU]: custom('Öteki') }, calls: [] }
  stubLookups(on, lookups)
  const { world, clock } = await started($, on, { [`sessions/${YOU}`]: beat() })
  expect(await chatsOf($)).toMatchObject([{ title: 'Öteki' }])

  lookups.lines = {}
  world.store.set(`sessions/${YOU}`, beat({ at: TITLE_FOUND_MS }))
  await clock.advance(TITLE_FOUND_MS)
  expect(await chatsOf($)).toMatchObject([{ title: 'Öteki' }])

  lookups.fails = true
  world.store.set(`sessions/${YOU}`, beat({ at: 2 * TITLE_FOUND_MS }))
  await clock.advance(TITLE_FOUND_MS)
  expect(await chatsOf($)).toMatchObject([{ title: 'Öteki' }])
})

test('with no title line yet a chat keeps its first prompt\'s line, and an id of another shape is never looked up', { plugins: [READER] }, async ($, on) => {
  const lookups: Lookups = { lines: {}, calls: [] }
  stubLookups(on, lookups)
  await started($, on, { [`sessions/${YOU}`]: beat(), 'sessions/S2': beat({ title: 'Eski' }) })

  const chats: { id: string; title: string }[] = await chatsOf($)
  expect(chats.find(chat => chat.id === 'S2')?.title).toBe('Eski')
  expect(chats.find(chat => chat.id === YOU)?.title).toBe('Hiçbir dosyayı okuma, hiç')
  expect(lookups.calls.some(argv => argv.includes('S2.jsonl'))).toBe(false)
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
  await clock.advance(TITLE_MISSED_MS)

  expect(lookups.calls.at(-1)?.[1]).toBe('/elsewhere/conf/projects')
})

// The outside workers found on disk (outside-live.ts, outside-join.ts) and drawn on the scene (foot-outside.ts). The
// sample lines are cut down from real Codex rollouts and Antigravity rows seen 2026-12-13, with made-up words: only
// their shape is real.
import { expect } from 'claude-code/testing'

import type { AgentRun } from '../types'
import { setLang } from '../hooks/i18n'
import { footOf, FOOT_HELPERS_MAX } from '../hooks/foot'
import { sceneOf } from '../hooks/foot-hook'
import { liveLines, OPEN_AGENTS } from '../hooks/foot-outside'
import { FOOT_CELL, FOOT_ROWS, crabPlaces } from '../hooks/foot-client'
import type { FootProps } from '../hooks/foot-client'
import { codexFirst, codexHead, codexRun, codexState, codexTail, neonRows, neonRun, neonSeen, rolloutStart, TAIL_BYTES } from '../hooks/outside-live'
import type { LiveRun } from '../hooks/outside-live'
import { heldRuns, joinLive, LIVE_DONE_MS } from '../hooks/outside-join'
import type { LiveFigure } from '../hooks/outside-join'
import type { SceneSpec } from '../hooks/strip-scene'
import { seated } from './foot-seat'
import { test, SECOND } from './fixtures'

const NOW = 10 * 3_600_000
const MINUTE = 60 * SECOND

// A session_meta line as Codex writes it; the real one runs on for 20 KB of instructions after these fields.
const meta = (originator: string, cwd = '/Users/someone/Projects/Kasa') =>
  `{"timestamp":"2026-12-12T20:09:28.651Z","type":"session_meta","payload":{"id":"0199-aaaa","timestamp":"2026-12-12T20:09:28.651Z","cwd":"${cwd}","originator":"${originator}","cli_version":"0.80.0","source":"exec","model_provider":"openai","base_instructions":{"text":"You are Codex, based on`
const line = (o: unknown) => JSON.stringify(o)
const TURN = line({ timestamp: 't', type: 'turn_context', payload: { cwd: '/x', model: 'gpt-6.1-sol', effort: 'medium' } })
const ASKED = line({ timestamp: 't', type: 'event_msg', payload: { type: 'item_completed', item: { type: 'UserMessage', id: 'u1', content: [{ type: 'text', text: '\n# Files mentioned by the user:\n\n## a.pdf: /tmp/a.pdf\n\n## My request:\nBu belgeyi oku ve özetle.\n\nİkinci paragraf.' }] } } })
const STARTED = line({ timestamp: 't', type: 'event_msg', payload: { type: 'task_started', turn_id: 'x' } })
const SHELL = line({ timestamp: 't', type: 'response_item', payload: { type: 'custom_tool_call', name: 'exec', input: 'text(await tools.exec_command({ cmd: "git status", workdir: "/x" }))', call_id: 'c1' } })
const SAID = line({ timestamp: 't', type: 'event_msg', payload: { type: 'agent_message', message: 'Dosyaları okudum, şimdi testleri çalıştırıyorum.' } })
const TOKENS = line({ timestamp: 't', type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { input_tokens: 30000, cached_input_tokens: 10000, output_tokens: 2000 } } } })
const ENDED = line({ timestamp: 't', type: 'event_msg', payload: { type: 'task_complete', turn_id: 'x' } })

test('codex: a rollout\'s head says who started it; a chat another tool imported is no one at work', () => {
  expect(codexHead(meta('codex_exec'))).toEqual({ id: '0199-aaaa', cwd: '/Users/someone/Projects/Kasa', startedBy: 'claude', isExec: true })
  expect(codexHead(meta('Codex Desktop'))?.startedBy).toBe('owner')
  expect(codexHead(meta('claude-session-filter'))).toBeUndefined()
})

test('codex: the first request is taken from under the app\'s mark, the model from the turn', () => {
  expect(codexFirst([TURN, ASKED].join('\n'))).toEqual({ model: 'gpt-6.1-sol', task: 'Bu belgeyi oku ve özetle.' })
})

test('codex: the tail says the turn, what it does in plain words, and its words used; a cut first line is dropped', () => {
  setLang('tr')
  const working = codexTail(['{"cut":"half', STARTED, TOKENS, SHELL].join('\n'), 'tr')
  expect(working.turn).toBe('started')
  expect(working.tokens).toBe(22_000)
  expect(working.now).not.toContain('{')
  expect(working.now?.length).toBeGreaterThan(0)
  expect(codexTail([STARTED, SAID].join('\n'), 'tr', true).now).toBe('Dosyaları okudum, şimdi testleri çalıştırıyorum.')
  expect(codexTail([STARTED, SAID, ENDED].join('\n'), 'tr', true).turn).toBe('ended')
  expect(TAIL_BYTES).toBeLessThanOrEqual(65_536)
})

test('codex: at work while it writes, quiet a while once seen, done only after it was seen at work', () => {
  const started = { turn: 'started' as const }
  expect(codexState(started, { changedAt: NOW - 30 * SECOND, now: NOW, wasLive: false })).toBe('working')
  expect(codexState(started, { changedAt: NOW - 3 * MINUTE, now: NOW, wasLive: false })).toBeUndefined()
  expect(codexState(started, { changedAt: NOW - 3 * MINUTE, now: NOW, wasLive: true })).toBe('quiet')
  expect(codexState(started, { changedAt: NOW - 11 * MINUTE, now: NOW, wasLive: true })).toBeUndefined()
  expect(codexState({ turn: 'ended' }, { changedAt: NOW, now: NOW, wasLive: true })).toBe('done')
  expect(codexState({ turn: 'ended' }, { changedAt: NOW, now: NOW, wasLive: false })).toBeUndefined()
})

test('codex: a run in full, its folder the last part of where it works', () => {
  const head = codexHead(meta('codex_exec'))!
  const run = codexRun({ head, first: { model: 'gpt-6.1-sol', task: 'Testleri düzelt' }, tail: { turn: 'started', now: 'git status' }, startedAt: rolloutStart('rollout-2026-12-12T23-09-28-0199.jsonl'), changedAt: NOW, state: 'working' })
  expect(run).toMatchObject({ worker: 'chatgpt', startedBy: 'claude', folder: 'Kasa', task: 'Testleri düzelt', model: 'gpt-6.1-sol', state: 'working' })
  expect(new Date(run.startedAt).getHours()).toBe(23)
})

// Rows as `sqlite3 -json` prints them from Antigravity's conversation_summaries.
const NEON_JSON = JSON.stringify([
  { conversation_id: 'c-1', title: 'Rapor yaz (Claude verdi) (Claude verdi)', preview: '', step_count: 6, last_modified_time: '2026-12-13 08:00:05', workspace_uris: '', status: 'CASCADE_RUN_STATUS_RUNNING', last_user_input_time: '2026-12-13 07:58:00' },
  { conversation_id: 'c-2', title: 'Selamlaşma', preview: 'Selamlaşma', step_count: 4, last_modified_time: '2026-12-13 08:00:00', workspace_uris: '["file:///Users/someone/Projects/Kasa"]', status: 'CASCADE_RUN_STATUS_IDLE', last_user_input_time: '2026-12-13 07:59:00' },
])

test('antigravity: a running row is at work; Claude\'s mark leaves its title; an idle one is done once seen', () => {
  setLang('tr')
  const [given, own] = neonRows(NEON_JSON)
  const step = (n: number) => `${n}. adımda`
  const at = given!.changedAt + 10 * SECOND
  expect(neonRun(given!, { now: at, wasLive: false, stepWord: step })).toMatchObject({ worker: 'gemini', id: 'c-1', startedBy: 'claude', task: 'Rapor yaz', now: '6. adımda', state: 'working' })
  expect(own?.folders).toEqual(['/Users/someone/Projects/Kasa'])
  expect(neonRun(own!, { now: own!.changedAt + 10 * SECOND, wasLive: false, stepWord: step })).toBeUndefined()
  expect(neonRun(own!, { now: own!.changedAt + 10 * SECOND, wasLive: true, stepWord: step })?.state).toBe('done')
})

// One real run, as its row read every two seconds (2026-12-13): no time of its own at the start, then "idle" for the 34
// seconds its shell command ran, with the mark that it is not fully idle still set.
const neonRow = (o: Record<string, unknown>): string => JSON.stringify([{ conversation_id: 'c-9', title: 'Durum ölçümü (Claude verdi)', preview: '', step_count: 0, workspace_uris: '', last_user_input_time: '2026-12-13 12:38:52.1+00:00', ...o }])

test('antigravity: a run is at work from its first second, and while its own command runs under an "idle" status', () => {
  setLang('tr')
  const step = (n: number) => `${n}. adımda`
  const asked = Date.parse('2026-12-13T12:38:52.1Z')
  const stateOf = (o: Record<string, unknown>, afterMs: number): string | undefined => neonRun(neonRows(neonRow(o))[0]!, { now: asked + afterMs, wasLive: false, stepWord: step })?.state
  expect(stateOf({ status: 'CASCADE_RUN_STATUS_RUNNING', last_modified_time: '0001-01-01 00:00:00+00:00', not_fully_idle: 1 }, 5 * SECOND)).toBe('working')
  expect(stateOf({ status: 'CASCADE_RUN_STATUS_IDLE', step_count: 4, last_modified_time: '2026-12-13 12:39:09.16309+00:00', not_fully_idle: 1 }, 40 * SECOND)).toBe('working')
  expect(stateOf({ status: 'CASCADE_RUN_STATUS_IDLE', step_count: 6, last_modified_time: '2026-12-13 12:39:44.632389+00:00', not_fully_idle: 0 }, 56 * SECOND)).toBeUndefined()
  // An app that died mid-run leaves its mark set: a row unchanged for half an hour is believed no more.
  expect(stateOf({ status: 'CASCADE_RUN_STATUS_IDLE', last_modified_time: '2026-12-13 12:39:09+00:00', not_fully_idle: 1 }, 40 * MINUTE)).toBeUndefined()
})

test('antigravity: the first seconds of a run have no time at all; it is at work from when it was first seen', () => {
  setLang('tr')
  const step = (n: number) => `${n}. adımda`
  // The row as it stood 0.7 s into a real run (2026-12-13): both its times are year 1.
  const born = neonRows(neonRow({ status: 'CASCADE_RUN_STATUS_RUNNING', last_modified_time: '0001-01-01 00:00:00+00:00', last_user_input_time: '0001-01-01 00:00:00+00:00', not_fully_idle: 1 }))
  const first = new Map<string, number>()
  const run = neonRun(neonSeen(born, first, NOW)[0]!, { now: NOW + 5 * SECOND, wasLive: false, stepWord: step })
  expect(run).toMatchObject({ state: 'working', startedAt: NOW, updatedAt: NOW })
  // An app that died in those seconds leaves the row so: seen unchanged for half an hour, it is believed no more.
  expect(neonRun(neonSeen(born, first, NOW + 31 * MINUTE)[0]!, { now: NOW + 31 * MINUTE, wasLive: false, stepWord: step })).toBeUndefined()
  // Once the row has a time of its own, that time counts and the first sight is forgotten.
  const timed = neonRows(neonRow({ status: 'CASCADE_RUN_STATUS_RUNNING', last_modified_time: '2026-12-13 12:39:08+00:00' }))
  expect(neonSeen(timed, first, NOW)[0]?.changedAt).toBe(Date.parse('2026-12-13T12:39:08Z'))
  expect(first.size).toBe(0)
})

const live = (o: Partial<LiveRun> & { id: string }): LiveRun => ({ worker: 'chatgpt', startedBy: 'claude', task: 'Testleri düzelt', now: 'git status', folder: 'Kasa', path: '/p/Kasa', startedAt: NOW - 5 * MINUTE, updatedAt: NOW, state: 'working', ...o })

test('held: a run that ends stays done for its 20 seconds, then leaves; one at work again is back', () => {
  const one = live({ id: 'a' })
  const ended = heldRuns([one], [], NOW)
  expect(ended).toEqual([{ ...one, state: 'done', endedAt: NOW }])
  expect(heldRuns(ended, [], NOW + LIVE_DONE_MS - 1)).toHaveLength(1)
  expect(heldRuns(ended, [], NOW + LIVE_DONE_MS + 1)).toHaveLength(0)
  expect(heldRuns(ended, [one], NOW + SECOND)).toEqual([one])
  expect(heldRuns([], [live({ id: 'b', state: 'done' })], NOW)).toEqual([])
})

test('join: a courier of this chat stands for its own run, so the run is not drawn twice', () => {
  const neon = live({ id: 'conv-1', worker: 'gemini' })
  const sol = live({ id: 'sol-1', startedAt: NOW - 60 * SECOND })
  const joined = joinLive([neon, sol], {
    claims: [{ worker: 'chatgpt', at: NOW - 61 * SECOND, by: 'courier-sol' }],
    couriers: [{ id: 'courier-neon', worker: 'gemini', conversationId: 'conv-1' }, { id: 'courier-sol', worker: 'chatgpt' }],
    root: '/p/Kasa',
  })
  expect(joined.figures).toEqual([])
  expect(Object.keys(joined.enrich).sort()).toEqual(['courier-neon', 'courier-sol'])
})

test('join: the main loop\'s own command is "here"; a run no claim fits is another chat\'s or the person\'s', () => {
  const mine = live({ id: 'm', startedAt: NOW - 60 * SECOND })
  const other = live({ id: 'o', startedAt: NOW - 30 * MINUTE })
  const owner = live({ id: 'w', startedBy: 'owner', path: '/elsewhere/Defter', folder: 'Defter' })
  const joined = joinLive([owner, other, mine], { claims: [{ worker: 'chatgpt', at: NOW - 61 * SECOND, by: 'main' }], couriers: [], root: '/p/Kasa', max: 5 })
  const by = Object.fromEntries(joined.figures.map(run => [run.id, run.origin]))
  expect(by).toEqual({ m: 'here', o: 'chat', w: 'owner' })
  // This project's runs first.
  expect(joined.figures.at(-1)?.id).toBe('w')
})

test('join: an agy still running has named no conversation yet; its run is still the courier\'s, or this chat\'s', () => {
  const neon = live({ id: 'conv-2', worker: 'gemini', startedAt: NOW - 50 * SECOND })
  const viaCourier = joinLive([neon], { claims: [{ worker: 'gemini', at: NOW - 52 * SECOND, by: 'courier-neon' }], couriers: [{ id: 'courier-neon', worker: 'gemini' }], root: '/p/Kasa' })
  expect(viaCourier.figures).toEqual([])
  expect(Object.keys(viaCourier.enrich)).toEqual(['courier-neon'])
  const viaMain = joinLive([neon], { claims: [{ worker: 'gemini', at: NOW - 52 * SECOND, by: 'main' }], couriers: [], root: '/p/Kasa' })
  expect(viaMain.figures.map(run => run.origin)).toEqual(['here'])
  // A claim that named another conversation is not this one's.
  const other = joinLive([neon], { claims: [{ worker: 'gemini', at: NOW - 52 * SECOND, by: 'main', conversationId: 'conv-9' }], couriers: [], root: '/p/Kasa' })
  expect(other.figures.map(run => run.origin)).toEqual(['chat'])
})

test('join: at most two figures, the rest counted', () => {
  const runs = ['a', 'b', 'c', 'd'].map((id, i) => live({ id, startedBy: 'owner', updatedAt: NOW - i * SECOND }))
  const joined = joinLive(runs, { claims: [], couriers: [], root: '/p/Kasa' })
  expect(joined.figures.map(run => run.id)).toEqual(['a', 'b'])
  expect(joined.more).toBe(2)
})

const figure = (o: Partial<LiveFigure> & { id: string }): LiveFigure => ({ ...live(o), origin: 'here', isThisProject: true, ...o })

test('card: who, who started it, its task, what it does, its time and where, in Turkish', () => {
  setLang('tr')
  const lines = liveLines(figure({ id: 's', model: 'gpt-6.1-sol', tokens: 22_000 }), { now: NOW, more: 1 })
  const text = lines.map(one => `${one.label ?? ''} ${one.text}`).join('\n')
  expect(lines[0]).toMatchObject({ text: 'ChatGPT (Sol)', isBold: true })
  expect(text).toContain('Claude bu sohbetten verdi')
  expect(text).toContain('Testleri düzelt')
  expect(text).toContain('git status')
  expect(text).toContain('Codex uygulamasında görünmez')
  expect(text).toContain('ve 1 tane daha')
  expect(lines.at(-1)).toMatchObject({ action: OPEN_AGENTS })
  const own = liveLines(figure({ id: 'n', worker: 'gemini', startedBy: 'owner', origin: 'owner', isThisProject: false, folder: 'Defter', state: 'quiet' }), { now: NOW, more: 0 })
  const ownText = own.map(one => one.text).join('\n')
  expect(own[0]?.text).toBe('Antigravity')
  expect(ownText).toContain('Kendin başlattın')
  expect(ownText).toContain('Defter')
  expect(ownText).toContain('izin bekliyor')
})

test('card: the same in English, and done says done', () => {
  setLang('en')
  const lines = liveLines(figure({ id: 's', state: 'done', endedAt: NOW }), { now: NOW + 5 * SECOND, more: 0 })
  const text = lines.map(one => one.text).join('\n')
  expect(lines[0]?.text).toBe('ChatGPT (Sol)')
  expect(text).not.toContain('git status')
  expect(text).toContain('finished its work')
  setLang('tr')
})

const run = (o: Partial<AgentRun> & { id: string }): AgentRun =>
  ({ type: 'general-purpose', description: 'Kartı yeniden tasarla uzun bir açıklama ile', model: 'claude-opus-5-5', effort: 'medium', status: 'running', startedAt: NOW - 10 * MINUTE, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 5, steps: 1, round: 1, toolCount: 1, trade: 'design', ...o }) as AgentRun
const scene = (helpers: number, figures: LiveFigure[]): SceneSpec => ({
  width: 1200,
  crew: [run({ id: 'main', isMain: true, model: 'claude-fable-5-2' })],
  mood: 'working',
  steps: Array.from({ length: 24 }, (_, i) => ({ subject: `Adım ${i} uzun bir başlıkla`, status: i < 9 ? 'completed' : i === 9 ? 'in_progress' : 'pending' })),
  sky: { phase: 'day', at: 0.4 },
  helpers: Array.from({ length: helpers }, (_, i) => ({ run: run({ id: `helper-with-a-long-id-${i}`, look: i }), motion: 'arrive' as const })),
  now: NOW,
  lead: { busyMs: 37 * MINUTE, cost: 4.2 },
  outside: { figures, enrich: {}, more: 3 },
})

test('scene: two outside figures take two of the helpers\' places, and the fullest scene stays small', () => {
  setLang('tr')
  const two = [figure({ id: 'sol-1' }), figure({ id: 'neon-1', worker: 'gemini', startedBy: 'owner', origin: 'owner' })]
  const foot = footOf(scene(9, two), 144)
  expect(foot.helpers).toHaveLength(FOOT_HELPERS_MAX)
  expect(foot.helpers.filter(one => one.id.startsWith('x-'))).toHaveLength(2)
  const { surface, draw } = seated({ ...foot, only: 'lead' })
  draw()
  for (const one of [foot.lead.id, ...foot.helpers.map(helper => helper.id)]) {
    surface.state = { ...surface.state, hover: `c:${one}` }
    expect(draw().length).toBeLessThan(80_000 / 2)
  }
  for (const one of foot.helpers) expect(JSON.stringify(seated(sceneOf(foot, one.id)).draw()).length).toBeLessThan(80_000 / 3)
  // A figure's card names it and ends on the press that opens the Agents panel.
  surface.state = { ...surface.state, hover: 'c:x-chatgpt-sol-1' }
  const card = draw()
  expect(card).toContain('ChatGPT (Sol)')
  expect(card).toContain('Ajan panelinde aç')
})

test('scene: a courier\'s card says what its worker does now, from the worker\'s own record', () => {
  setLang('tr')
  const courier = run({ id: 'courier', description: 'Sol: testleri düzelt', outside: { worker: 'chatgpt' } } as Partial<AgentRun> & { id: string })
  const spec: SceneSpec = { ...scene(0, []), helpers: [{ run: courier, motion: '' }], outside: { figures: [], enrich: { courier: live({ id: 's', now: 'pytest çalıştırıyor' }) }, more: 0 } }
  const lines = footOf(spec, 144).helpers[0]?.lines ?? []
  expect(lines.map(one => one.text)).toContain('pytest çalıştırıyor')
})

// The scene with one Sol figure beside the session crab, every crab still, as the session crab's instance draws it.
const COLS = 97
const solScene = (): FootProps => {
  const foot = footOf(scene(0, [figure({ id: 'sol-1', model: 'gpt-6.1-sol', tokens: 22_000, task: 'Testleri düzelt ve raporu kanıt klasörüne yaz, sonra özetini çıkar' })]), COLS)
  return { ...foot, lead: { ...foot.lead, isMoving: false }, helpers: foot.helpers.map(one => ({ ...one, isMoving: false })) }
}
const FIG = 'c:x-chatgpt-sol-1'
const onFigure = (foot: FootProps, type: string) => {
  const x = (crabPlaces(foot, COLS)[1]?.x ?? 0) / FOOT_CELL.w
  const y = FOOT_ROWS.rest - 20 / FOOT_CELL.h
  return { type, button: 'left', x: Math.floor(x), y: Math.floor(y), fine: { x, y } }
}
const cardBoxOf = (drawn: string) => {
  const card = drawn.slice(drawn.indexOf('"key":"card"'))
  const at = (name: string): number => Number(new RegExp(`"${name}":(-?[\\d.]+)`).exec(card)?.[1])
  return { left: at('left'), bottom: at('bottom'), width: at('width'), height: JSON.parse(drawn).props.height as number }
}
const pinned = (foot: FootProps) => {
  const seat = seated({ ...foot, only: 'lead' })
  seat.draw()
  seat.point(onFigure(foot, 'down'))
  return seat
}

test('press: a press on a figure holds its card through the pointer leaving; a second press lets it go', () => {
  setLang('tr')
  const foot = solScene()
  const seat = pinned(foot)
  expect(seat.surface.state.pinned).toBe(FIG)
  seat.point({ type: 'leave', x: 0, y: 0 })
  seat.point({ type: 'move', x: 0, y: 0, fine: { x: 0.2, y: 0.2 } })
  for (let i = 0; i < 10; i++) {
    seat.clock.now += 1000
    seat.tick()
  }
  expect(seat.draw()).toContain('"key":"card"')
  seat.point(onFigure(foot, 'down'))
  expect(seat.surface.state.pinned).toBe('')
  expect(seat.draw()).not.toContain('"key":"card"')
  // The pointer still resting on the figure opens it again by hover, unpinned, as before any press.
  seat.point(onFigure(foot, 'move'))
  expect(seat.surface.state.hover).toBe(FIG)
  expect(seat.surface.state.pinned).toBe('')
})

test('press: the card\'s last row opens the Agents panel; its other rows let the card go', () => {
  setLang('tr')
  const foot = solScene()
  const box = cardBoxOf(pinned(foot).draw())
  const posts: number[] = []
  for (let y = 0; y < box.height; y++) {
    const seat = pinned(foot)
    seat.point({ type: 'down', button: 'left', x: box.left + 2, y, fine: { x: box.left + 2.5, y: y + 0.5 } })
    if (seat.kept.posted.length > 0) {
      expect(seat.kept.posted).toEqual([{ action: OPEN_AGENTS, key: FIG }])
      posts.push(y)
    }
  }
  // One row posts: the one the action line stands in, just over the card's bottom frame.
  const last = box.height - box.bottom - 2
  expect(posts).toHaveLength(1)
  expect(posts[0]! + 0.5).toBeGreaterThanOrEqual(last)
  expect(posts[0]! + 0.5).toBeLessThan(last + 1)
})

test('card: an outside worker\'s card, its longest lines, stays whole with its last row in the narrowest and widest scene', () => {
  setLang('tr')
  const long = 'Paneldeki sohbet şeridinin açılmama ve yavaşlık sorununun kök nedenini iki motorda ölçerek bul, sonra düzelt'
  for (const cols of [30, 89, 122]) {
    const one = figure({ id: 'sol-1', model: 'gpt-6.1-sol', tokens: 22_000, task: long, now: long, isThisProject: false, folder: 'Uzun-bir-proje-klasoru-adi' })
    const foot = footOf({ ...scene(1, [one]), outside: { figures: [one], enrich: {}, more: 4 } }, cols)
    const { surface, draw } = seated({ ...foot, only: 'lead' })
    draw()
    surface.state = { ...surface.state, hover: FIG }
    const drawn = draw()
    const box = cardBoxOf(drawn)
    const rows = [...drawn.slice(drawn.indexOf('"key":"card"')).matchAll(/"maxLines":(\d+)/g)].reduce((sum, found) => sum + Number(found[1]), 0)
    expect(box.left).toBeGreaterThanOrEqual(0)
    expect(box.left + box.width).toBeLessThanOrEqual(cols)
    expect(box.bottom + rows + 2).toBeLessThanOrEqual(box.height)
    expect(drawn).toContain('Ajan panelinde aç')
  }
})

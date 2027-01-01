// What the foot scene tells of the work: each crab's sign, the amber one that waits on the person, and the one moment
// played when a step or the whole plan is done.
import { expect } from 'claude-code/testing'

import type { AgentRun } from '../types'
import { footOf } from '../hooks/foot'
import { signOver } from '../hooks/foot-client'
import { CUE_MS, cueNow } from '../hooks/foot-cue'
import { cellWidth, tellScreen } from '../hooks/foot-grain'
import { groundSeen } from '../hooks/foot-ground'
import { FOOT_CELL } from '../hooks/foot-ink'
import { laidOf } from '../hooks/foot-hook'
import { FOOT_CEIL, FOOT_ROWS, layout } from '../hooks/foot-lay'
import Life, { LIFE_TICK_MS } from '../hooks/foot-life'
import type { LifeProps } from '../hooks/foot-life'
import { setLang } from '../hooks/i18n'
import { helperSign, leadSign } from '../hooks/sign-of'
import type { SceneSpec } from '../hooks/strip-scene'
import { test, SECOND, mainEnd, mainStart, setup, tool } from './fixtures'

const NOW = 10 * 3_600_000
const UI = { Box: 'Box', Text: 'Text' }
const run = (o: Partial<AgentRun> = {}): AgentRun =>
  ({ id: 'main', isMain: true, type: 'general-purpose', description: 'Draw the signs', model: 'claude-opus-5-5', status: 'running', startedAt: NOW - 60 * SECOND, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 1, steps: 1, round: 1, toolCount: 1, lastKind: 'edit', ...o }) as AgentRun
const call = (o: object) => ({ history: [{ id: 't1', at: NOW - 2 * SECOND, ...o }] }) as unknown as Partial<AgentRun>
const scene = (more: Partial<SceneSpec> = {}): SceneSpec => ({
  width: 900,
  crew: [run()],
  mood: 'working',
  steps: Array.from({ length: 7 }, (_, i) => ({ subject: `Step ${i + 1}`, status: i < 3 ? 'completed' : i === 3 ? 'in_progress' : 'pending' })),
  sky: { phase: 'day', at: 0.4, season: 'summer' },
  helpers: [],
  now: NOW,
  ...more,
})
const helper = (o: Partial<AgentRun> = {}) => ({ run: run({ id: 'h1', isMain: false, look: 1, ...o }), motion: '' as const })

test('sign: a crab shows the work under way, a cross for work that failed, a tick for a check that passed', () => {
  const lead = (o: Partial<AgentRun>) => leadSign({ crew: [run(o)], mood: 'working' })
  for (const kind of ['read', 'search', 'edit', 'run', 'test', 'save', 'web', 'message', 'agent', 'wait', 'other'] as const) expect(lead({ lastKind: kind })).toBe(kind)
  const failed = call({ endAt: NOW, isError: true })
  expect(lead({ lastKind: 'test', ...failed })).toBe('bad')
  // A search that finds nothing is no mishap.
  expect(lead({ lastKind: 'search', ...failed })).toBe('search')
  expect(lead({ lastKind: 'test', ...call({ endAt: NOW, isError: false }) })).toBe('ok')
  expect(lead({ lastKind: 'test', ...call({}) })).toBe('test')
  expect([helperSign(helper({ status: 'done' })), helperSign(helper({ status: 'failed' })), helperSign(helper({ lastKind: 'web' }))]).toEqual(['ok', 'bad', 'web'])
})

test('sign: at rest it says how the last turn went; a question to the person comes before all work', () => {
  expect((['sleeping', 'happy', 'worried'] as const).map(mood => leadSign({ crew: [], mood }))).toEqual(['sleep', 'ok', 'bad'])
  expect(leadSign({ crew: [run()], mood: 'working', isAsking: true })).toBe('ask')
  for (const [lang, words] of [['tr', 'senden cevap bekliyor'], ['en', 'waiting for your answer'], ['ru', 'ждёт вашего ответа']] as const) {
    setLang(lang)
    const foot = footOf(scene({ isAsking: true }), 107)
    expect(foot.lead.sign).toBe('ask')
    expect(JSON.stringify(foot.lead.lines)).toContain(words)
    // Nothing is under way while it waits, so the scene does not play at work.
    expect([foot.isLively, foot.lead.isMoving]).toEqual([false, false])
  }
  setLang('tr')
})

// What a sign covers, in points: left, right and top.
type Drawn = { props: { left: number; width: number; top: number } }
const spanOf = (boxes: unknown[]) => {
  const all = (boxes as Drawn[]).map(box => box.props)
  const wide = cellWidth()

  return { from: Math.min(...all.map(b => b.left)) * wide, to: Math.max(...all.map(b => b.left + b.width)) * wide, top: (FOOT_ROWS.rest - Math.min(...all.map(b => b.top))) * FOOT_CELL.h }
}

test('sign: on both screens, at every step, it stays under the ceiling, in the scene and off the count on the flag', () => {
  for (const [screen, cols] of [['macos', 122], ['windows', 107], ['windows', 60]] as const) {
    tellScreen(screen)
    for (let at = 0; at <= 7; at++) {
      for (const helpers of [0, 1, 5]) {
        const steps = Array.from({ length: 7 }, (_, i) => ({ subject: `Step ${i + 1}`, status: i < at ? 'completed' : i === at ? 'in_progress' : 'pending' }))
        const props = footOf(scene({ steps, isAsking: at % 2 === 0, helpers: Array.from({ length: helpers }, (_, i) => helper({ id: `h${i}`, look: i + 1 })) }), cols)
        for (let seat = 0; seat <= props.helpers.length; seat++) {
          for (const isUp of [true, false]) {
            const boxes = signOver(UI, props, { seat, rows: FOOT_ROWS.rest, isUp })
            expect(boxes.length).toBeGreaterThan(4)
            const { from, to, top } = spanOf(boxes)
            expect([screen, at, helpers, seat, from >= -0.5, to <= cols * cellWidth() + 0.5, top <= FOOT_CEIL + 1]).toEqual([screen, at, helpers, seat, true, true, true])
            if (seat === 0) expect([screen, at, helpers, to <= layout(laidOf(props), cols).flag + 0.5]).toEqual([screen, at, helpers, true])
          }
        }
      }
    }
  }
  tellScreen(undefined)
})

test('cue: a ticked step plays once and ends; the last one brings the whole plan’s own', () => {
  const quiet = { ticked: [], isAllDone: false }
  expect(cueNow(null, { ...quiet, now: NOW })).toBeNull()
  const first = cueNow(null, { ticked: [2], isAllDone: false, now: NOW })
  expect(first).toMatchObject({ kind: 'step', steps: [2], at: NOW })
  // The same tick, told again by the next drawings, is the same moment.
  expect(cueNow(first, { ticked: [2], isAllDone: false, now: NOW + 600 })).toBe(first)
  expect(cueNow(first, { ...quiet, now: NOW + CUE_MS.step })).toBeNull()
  expect(cueNow(first, { ticked: [3], isAllDone: false, now: NOW + 900 })).toMatchObject({ steps: [3], at: NOW + 900 })
  const done = cueNow(first, { ticked: [2, 3], isAllDone: true, now: NOW + 900 })
  expect(done).toMatchObject({ kind: 'done', at: NOW + 900 })
  expect(cueNow(done, { ticked: [2, 3], isAllDone: true, now: NOW + 1500 })).toBe(done)
  // A plan that was done all along is no news.
  expect(cueNow(null, { ticked: [], isAllDone: true, now: NOW })).toBeNull()
})

test('client: the moment is played over the sand, under the ceiling, and leaves nothing behind, at rest too', () => {
  const cols = 107
  const laid = laidOf(footOf(scene(), cols))
  for (const [kind, key] of [['step', 'burst2-'], ['done', 'paper']] as const) {
    const kept: { tick?: () => void } = {}
    const surface: any = { elements: UI, state: undefined, isWindowFocused: true, isMotionReduced: false, setState: (next: unknown) => void (surface.state = next), every: (_: number, fn: () => void) => ((kept.tick = fn), () => undefined) }
    const props: LifeProps = { cols, laid, air: footOf(scene(), cols).air, inks: groundSeen(scene().sky, 'dark', null), isLively: false, cue: { id: `${kind}-1`, kind, steps: [2], age: 0 } }
    const draw = () => JSON.stringify(Life(props as never, surface))
    let seen = 0
    for (let ms = 0; ms < CUE_MS[kind]; ms += LIFE_TICK_MS) {
      const drawn = draw()
      const tops = [...drawn.matchAll(new RegExp(`"key":"${key}[^}]*?"top":(-?[\\d.]+)`, 'g'))].map(m => Number(m[1]))
      seen = Math.max(seen, tops.length)
      for (const top of tops) expect((FOOT_ROWS.rest - top) * FOOT_CELL.h).toBeLessThanOrEqual(FOOT_CEIL + 4)
      kept.tick?.()
    }
    expect(seen).toBeGreaterThan(8)
    expect(draw()).not.toContain(`"key":"${key}`)
  }
})

const READER = {
  name: 'reader',
  register(on: any) {
    on('command.run', { command: 'read-asking' }, async ($: any) => ({ text: String((await $.state.get({ plugin: 'savvy-progress', key: 'asking' })).value ?? false) }))
  },
}
const isAsking = async ($: any) => (await $.command.run({ command: 'read-asking', args: '' })).text === 'true'

test('the scene hears of an ask that stays open, and of its end; one settled at once never shows', { plugins: [READER] }, async ($, on) => {
  const { clock } = await setup($, on, { ask: ['Bash'] })
  const bash = { tool: 'Bash', input: { command: 'npm publish' } } as const
  await mainStart($, 'Deploy')
  await $.tool.check({ ...bash, tool_use_id: 'u1' })
  await tool($, { tool: 'Bash', command: 'npm publish', tool_use_id: 'u1' })
  await clock.advance(3 * SECOND)
  expect(await isAsking($)).toBe(false)

  await $.tool.check({ ...bash, tool_use_id: 'u2' })
  expect(await isAsking($)).toBe(false)
  await clock.advance(3 * SECOND)
  expect(await isAsking($)).toBe(true)
  await tool($, { tool: 'Bash', command: 'npm publish', tool_use_id: 'u2' })
  expect(await isAsking($)).toBe(false)

  await $.tool.check({ ...bash, tool_use_id: 'u3' })
  await clock.advance(3 * SECOND)
  await mainEnd($)
  expect(await isAsking($)).toBe(false)
})

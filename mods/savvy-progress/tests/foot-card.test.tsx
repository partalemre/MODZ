// The scene's one card (owner, 2026-12-07: "passing from one agent to another, two bubbles are visible"): only the
// session crab's instance hears the pointer and draws a card, so at no draw can two show; the crab the pointer is
// more on wins; the card stands over its crab, points at it, comes in over a few frames and reads as a hierarchy.
import { expect } from 'claude-code/testing'

import type { AgentRun } from '../types'
import { setLang } from '../hooks/i18n'
import { footOf } from '../hooks/foot'
import { FOOT_CELL, FOOT_ROWS, crabPlaces, nearest } from '../hooks/foot-client'
import type { FootProps } from '../hooks/foot-client'
import { sceneOf } from '../hooks/foot-hook'
import Plan from '../hooks/foot-plan'
import { laidOf } from '../hooks/foot-hook'
import type { SceneSpec } from '../hooks/strip-scene'
import { seated } from './foot-seat'
import { test, SECOND } from './fixtures'

const NOW = 10 * 3_600_000
const MINUTE = 60 * SECOND
const run = (o: Partial<AgentRun> & { id: string }): AgentRun =>
  ({ type: 'general-purpose', description: 'Kartı yeniden tasarla', model: 'claude-opus-5-5', effort: 'medium', status: 'running', startedAt: NOW - 10 * MINUTE, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 5, steps: 1, round: 1, toolCount: 1, lastKind: 'test', lastPlain: 'Testleri çalıştırıyor', trade: 'design', ...o }) as AgentRun
const steps = (n: number, at: number) => Array.from({ length: n }, (_, i) => ({ subject: `Adım ${i + 1}`, status: i < at ? 'completed' : i === at ? 'in_progress' : 'pending' }))
const scene = (more: Partial<SceneSpec> = {}): SceneSpec => ({
  width: 900,
  crew: [run({ id: 'main', isMain: true, lastPlain: 'Sahneyi çiziyor', model: 'claude-fable-5-2', effort: 'high' })],
  mood: 'working',
  steps: steps(5, 2),
  sky: { phase: 'day', at: 0.4 },
  helpers: [{ run: run({ id: 'h1', look: 1 }), motion: '' }, { run: run({ id: 'h2', look: 2, model: 'claude-sonnet-5-5' }), motion: '' }],
  now: NOW,
  lead: { busyMs: 37 * MINUTE, cost: 4.2 },
  ...more,
})

const COLS = 89
// Every crab's instance as the hook draws them, the session crab's last.
function crew(foot: FootProps) {
  const helpers = foot.helpers.map(helper => seated(sceneOf(foot, helper.id)))
  const lead = seated(sceneOf(foot, foot.lead.id))

  return { all: [...helpers, lead], lead }
}
const cardsIn = (drawn: string[]): number => drawn.reduce((sum, one) => sum + (one.match(/"key":"card"/g)?.length ?? 0), 0)
// The pointer on a crab's middle, half its height up, in the region's rows as they stand now.
const onCrab = (foot: FootProps, i: number, rows: number) => {
  const at = crabPlaces(foot, COLS)[i] as { x: number; lift: number }

  return { type: 'move', x: Math.floor(at.x / FOOT_CELL.w), y: 0, fine: { x: at.x / FOOT_CELL.w, y: rows - (at.lift + 15) / FOOT_CELL.h } }
}

test('one card: from one crab to the next and away, no draw of any instance ever holds two', () => {
  setLang('tr')
  const foot = footOf(scene(), COLS)
  const { all, lead } = crew(foot)
  const drawAll = () => all.map(one => one.draw())
  drawAll()
  // Only the session crab's instance listens.
  expect(all.filter(one => one.kept.point !== undefined)).toEqual([lead])
  lead.point(onCrab(foot, 0, FOOT_ROWS.rest))
  let drawn = drawAll()
  expect(cardsIn(drawn)).toBe(1)
  expect(drawn.at(-1)).toContain('Claude, bu sohbetin kendisi')
  // Straight onto the first helper: the card is now its, at once, and still only one.
  lead.point(onCrab(foot, 1, FOOT_ROWS.tall))
  for (let i = 0; i < 8; i++) {
    lead.tick()
    drawn = drawAll()
    expect(cardsIn(drawn)).toBe(1)
  }
  expect(drawn.at(-1)).not.toContain('Claude, bu sohbetin kendisi')
  expect(drawn.at(-1)).toContain('Opus 5.5')
  lead.point(onCrab(foot, 2, FOOT_ROWS.tall))
  expect(cardsIn(drawAll())).toBe(1)
  expect(drawAll().at(-1)).toContain('Sonnet 5.5')
  // Away: after a moment, none.
  lead.point({ type: 'leave', x: 0, y: 0 })
  lead.clock.now += 1_000
  lead.tick()
  expect(cardsIn(drawAll())).toBe(0)
})

test('the crab the pointer is more on wins where two pads meet; a pad is drawn over every crab that stands', () => {
  expect(nearest([{ x: 100, key: 'a' }, { x: 130, key: 'b' }], 118)?.key).toBe('b')
  expect(nearest([{ x: 100, key: 'a' }, { x: 130, key: 'b' }], 112)?.key).toBe('a')
  const foot = footOf(scene(), COLS)
  const drawn = crew(foot).lead.draw()
  for (const id of ['lead', 'h1', 'h2']) expect(drawn).toContain(`"key":"hit-${id}"`)
})

// The card's place and its notch's, in cells and points.
const numberAfter = (text: string, from: string, name: string): number => Number(new RegExp(`"${name}":(-?[\\d.]+)`).exec(text.slice(text.indexOf(from)))?.[1])

test('the card stands over every crab, never on one, with its notch over the crab it belongs to, inside the scene', () => {
  setLang('tr')
  for (const cols of [30, 60, 89, 122]) {
    const foot = footOf(scene(), cols)
    for (const [i, id] of ['lead', 'h1', 'h2'].entries()) {
      const one = seated(sceneOf(foot, 'lead'))
      const rest = JSON.parse(one.draw())
      one.surface.state = { ...one.surface.state, hover: `c:${id}` }
      const drawn = one.draw()
      const tall = JSON.parse(drawn).props.height
      const bottom = numberAfter(drawn, '"key":"card"', 'bottom') * FOOT_CELL.h
      // Every crab's top at rest, in points over the box: the card's foot is over all of them.
      const tops = (rest.children as any[]).flat(9).filter((box: any) => typeof box?.props?.key === 'string' && /^(lead|h\d)-/.test(box.props.key)).map((box: any) => (rest.props.height - box.props.top) * FOOT_CELL.h)
      expect(bottom).toBeGreaterThanOrEqual(Math.max(...tops))
      const left = numberAfter(drawn, '"key":"card"', 'left')
      const wide = numberAfter(drawn, '"key":"card"', 'width')
      expect(left).toBeGreaterThanOrEqual(0)
      expect(left + wide).toBeLessThanOrEqual(cols)
      expect(numberAfter(drawn, '"key":"card"', 'bottom')).toBeLessThan(tall)
      // The notch: under the card, toward its crab where the card's width allows.
      const notch = numberAfter(drawn, '"key":"n1"', 'left') * FOOT_CELL.w
      const crab = crabPlaces(foot, cols)[i] as { x: number }
      expect(notch).toBeGreaterThanOrEqual(left * FOOT_CELL.w)
      expect(notch).toBeLessThanOrEqual((left + wide) * FOOT_CELL.w)
      if (crab.x > (left + 2) * FOOT_CELL.w && crab.x < (left + wide - 2) * FOOT_CELL.w) expect(Math.abs(notch + 2 - crab.x)).toBeLessThan(1)
    }
  }
})

test('the card is whole on the draw that opens it: where it stays, its words full, the same with less motion asked for', () => {
  const foot = footOf(scene(), COLS)
  const { lead } = crew(foot)
  lead.draw()
  lead.point(onCrab(foot, 1, FOOT_ROWS.rest))
  const first = lead.draw()
  for (let i = 0; i < 8; i++) lead.tick()
  const later = lead.draw()
  expect(numberAfter(first, '"key":"card"', 'bottom')).toBe(numberAfter(later, '"key":"card"', 'bottom'))
  expect(first.slice(first.indexOf('"key":"card"'))).not.toContain('"dimColor":true,"maxLines"')
  const still = crew(foot).lead
  still.surface.isMotionReduced = true
  still.draw()
  still.point(onCrab(foot, 1, FOOT_ROWS.rest))
  expect(numberAfter(still.draw(), '"key":"card"', 'bottom')).toBe(numberAfter(first, '"key":"card"', 'bottom'))
})

test('a card reads as a hierarchy: the name bold, its model quiet after it, the trade in colour, what it does now live', () => {
  setLang('tr')
  const tr = footOf(scene(), COLS)
  const helper = tr.helpers[0]?.lines ?? []
  expect(helper[0]).toMatchObject({ isBold: true, meta: 'Opus 5.5 · orta düşünme' })
  expect(helper[0]?.text).not.toContain('·')
  expect(helper[1]).toMatchObject({ text: 'tasarım', tone: 'suggestion' })
  expect(helper.find(line => line.label === 'Şu an')).toEqual({ label: 'Şu an', text: 'Testleri çalıştırıyor', isLive: true })
  expect(helper.find(line => line.label === 'Maliyet')?.text).toBe('$5,00')
  expect(tr.lead.lines[0]).toMatchObject({ text: 'Claude, bu sohbetin kendisi', isBold: true, meta: 'Fable 5.2 · derin düşünme' })
  expect(tr.lead.lines.find(line => line.label === 'Şu an')).toMatchObject({ text: 'Sahneyi çiziyor', isLive: true })
  setLang('en')
  const en = footOf(scene(), COLS)
  expect(en.helpers[0]?.lines[0]).toMatchObject({ meta: 'Opus 5.5 · medium thinking' })
  expect(en.helpers[0]?.lines[1]).toMatchObject({ text: 'design', tone: 'suggestion' })
  expect(en.helpers[0]?.lines.find(line => line.label === 'Now')).toMatchObject({ isLive: true })
  // One that has ended says so, with no live dot.
  setLang('tr')
  const gone = footOf(scene({ helpers: [{ run: run({ id: 'h1', status: 'done', endedAt: NOW }), motion: 'leave' }] }), COLS)
  expect(gone.helpers[0]?.lines.find(line => line.label === 'Şu an')).toEqual({ label: 'Şu an', text: 'işini bitirdi, ayrılıyor' })
})

test('the marks lie under the crabs: the land draws them, the session crab`s instance only an unseen pad over each', () => {
  const foot = footOf(scene(), COLS)
  const drawn = crew(foot).lead.draw()
  expect(drawn).not.toContain('"key":"m0"')
  expect(drawn).toContain('"key":"hit-s0"')
  expect(JSON.stringify(Plan({ cols: COLS, laid: laidOf(foot), isAllDone: false } as never, { elements: { Box: 'Box', Text: 'Text' } } as never))).toContain('"key":"m0-0"')
})

test('a card whose crab leaves while the pointer rests shuts at once, and the region drops back to the crabs` rows', () => {
  const foot = footOf(scene(), COLS)
  const { lead } = crew(foot)
  lead.draw()
  lead.point(onCrab(foot, 1, FOOT_ROWS.rest))
  expect(JSON.parse(lead.draw()).props.height).toBe(FOOT_ROWS.tall)
  const gone = sceneOf({ ...foot, helpers: foot.helpers.slice(1) }, foot.lead.id)
  lead.draw(gone)
  lead.tick()
  const after = lead.draw(gone)
  expect(after).not.toContain('"key":"card"')
  expect(JSON.parse(after).props.height).toBe(FOOT_ROWS.rest)
})

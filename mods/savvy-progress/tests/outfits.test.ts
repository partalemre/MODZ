import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import type { CrabMood, Trade } from '../types'
import { FLARE, INK, TIDE } from '../hooks/crab-parts'
import { crab } from '../hooks/crabs'
import { lookAt } from '../hooks/identity'
import { TRADES } from '../hooks/trade'
import { TIER_MODEL, dressOf } from '../hooks/tiers'

// Rule G: no crab is ever drawn bare. Every outfit, from any input, is a hat, something worn on the body and
// something held, read off the drawing itself rather than off the costume's name.

type Box = { x: number; y: number; w: number; h: number; c: string }

const boxesOf = (svg: string): Box[] =>
  [...svg.matchAll(/<path fill="([^"]+)" d="([^"]+)"/g)].flatMap(([, c = '', d = '']) =>
    [...d.matchAll(/M(-?\d+) (-?\d+)h(\d+)v(\d+)/g)].map(([, x, y, w, h]) => ({ x: Number(x), y: Number(y), w: Number(w), h: Number(h), c })))

const BODY = { top: 10, chest: 15, left: 7, right: 22 }
const CLAWS = { left: 3, right: 26 }

// What a crab wears, by where it sits on the 30×28 grid, the shell and the eyes left out.
function partsOf(svg: string, shell: string): { hat: number; worn: number; held: number } {
  const dressed = boxesOf(svg).filter(b => b.c !== shell && b.c !== INK)
  const isHat = (b: Box) => b.y < BODY.top && b.x + b.w > BODY.left && b.x <= BODY.right
  const isWorn = (b: Box) => b.y >= BODY.chest && b.x >= BODY.left && b.x + b.w <= BODY.right + 1
  const isHeld = (b: Box) => b.x + b.w <= CLAWS.left + 1 || b.x >= CLAWS.right - 2

  return { hat: dressed.filter(isHat).length, worn: dressed.filter(isWorn).length, held: dressed.filter(isHeld).length }
}

const KEYS = ['fable', 'heavy', 'careful', 'medium', 'light', 'explore', 'other', 'read', 'write', 'test', 'ship', 'radio', 'lead', 'plan', 'review', 'design', 'guard', 'mate', 'no-such-outfit', '']
const MOODS: (CrabMood | undefined)[] = [undefined, 'sleeping', 'working', 'happy', 'worried']
const LOOKS = 32

// A test for each mood: together they are 6,400 crabs, and the time limit is one test's own.
for (const mood of MOODS) {
  test(`no crab is bare: every key, look, accent and dimming wears a hat, a body piece and a held thing (${mood ?? 'no mood'})`, () => {
    const bare: string[] = []
    for (const costume of KEYS) {
      for (let slot = 0; slot < LOOKS; slot++) {
        const look = lookAt(slot)
        for (const accent of [undefined, '#123456']) {
          const svg = crab(0, 0, { costume, look, mood, accent, isDim: slot % 2 === 0, isWalking: slot % 3 === 0 })
          const parts = partsOf(svg, look.shell)
          // A teammate is a person, not an agent at work: a cap and a scarf, nothing in its claws.
          const isHeldOptional = costume === 'mate'
          if (!parts.hat || !parts.worn || (!parts.held && !isHeldOptional)) bare.push(`${costume}/${slot}: ${JSON.stringify(parts)}`)
        }
      }
    }
    expect(bare).toEqual([])
  })
}

test('every job, tier and the no-job case dress the crab', () => {
  const tiers = [...Object.keys(TIER_MODEL).map(tier => `savvy-${tier}`), 'general-purpose', 'Explore']
  const trades: (Trade | undefined)[] = [...TRADES, undefined]
  const bare = trades.flatMap(trade => tiers.filter(type => {
    const svg = crab(0, 0, { ...dressOf({ type, trade }), look: lookAt(0) })
    const parts = partsOf(svg, lookAt(0).shell)
    return !parts.hat || !parts.worn || !parts.held
  }).map(type => `${trade}/${type}`))
  expect(bare).toEqual([])
})

test('a crab with no job yet wears the everyday outfit: a red beanie, denim dungarees and a mug', () => {
  expect(dressOf({ type: 'general-purpose', trade: undefined }).costume).toBe('other')
  const svg = crab(0, 0, { costume: 'other', look: lookAt(0) })
  expect(svg).toContain(`fill="${FLARE.m}"`)
  expect(svg).toContain(`fill="${TIDE.d}"`)
  // An outfit no one drew is the everyday one, not a bare shell.
  expect(crab(0, 0, { costume: 'no-such-outfit' })).toBe(crab(0, 0, { costume: 'other' }))
  // The resting session crab, in any mood, keeps it on.
  for (const mood of ['sleeping', 'happy', 'worried'] as const) expect(crab(0, 0, { costume: 'other', mood })).toContain(`fill="${FLARE.m}"`)
})

test('the jobs look different at a glance: no two outfits share their hat', () => {
  const hatOf = (costume: string) => boxesOf(crab(0, 0, { costume, look: lookAt(0) })).filter(b => b.y < BODY.top).map(b => `${b.x},${b.y},${b.w},${b.c}`).join(' ')
  const keys = KEYS.slice(0, KEYS.indexOf('mate') + 1)
  expect(new Set(keys.map(hatOf)).size).toBe(keys.length)
})

test('an outfit is cheap to draw: one path per colour run, a few kilobytes at most', () => {
  const OUTFIT_MAX = 2_600
  const heavy = KEYS.filter(costume => crab(0, 0, { costume, look: lookAt(0) }).length > OUTFIT_MAX)
  expect(heavy).toEqual([])
})

import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { CRAB_CSS, crab } from '../hooks/crabs'
import { lookAt } from '../hooks/identity'

// Pins the crab sprites to their drawings: a misplaced bracket once drew costume pixels wrong while every
// behaviour test still passed. The hashes were taken from the "Canlı" outfits (2026-12-06, every crab dressed);
// a deliberate redraw updates them (2026-12-07: the builder's hat, the everyday bib and the guard's mail made even;
// 2026-12-23: the light role inks a shade darker, same pixels).

const FNV_OFFSET = 0x811c9dc5
const FNV_PRIME = 0x01000193
const HEX = 16
const HASH_WIDTH = 8
const LOOK_SLOTS = 4

const fnv = (s: string): string => {
  let h = FNV_OFFSET
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, FNV_PRIME) >>> 0
  }
  return h.toString(HEX).padStart(HASH_WIDTH, '0')
}

const GOLDEN: Record<string, string> = {
  "fable/0/still": "750608c3",
  "fable/0/walk": "b7001c84",
  "fable/1/still": "dccab525",
  "fable/1/walk": "9525a25e",
  "fable/2/still": "fc39ba95",
  "fable/2/walk": "a56f573e",
  "fable/3/still": "dbc60483",
  "fable/3/walk": "88d4b374",
  "heavy/0/still": "ab7b3dd7",
  "heavy/0/walk": "30889922",
  "heavy/1/still": "58a8a095",
  "heavy/1/walk": "e0df66d0",
  "heavy/2/still": "7355268d",
  "heavy/2/walk": "c9b51a18",
  "heavy/3/still": "d7c2b83f",
  "heavy/3/walk": "99110262",
  "careful/0/still": "e1fd20df",
  "careful/0/walk": "2b524c2a",
  "careful/1/still": "0140f0f8",
  "careful/1/walk": "8f51ef8d",
  "careful/2/still": "88a76e7c",
  "careful/2/walk": "bb713f99",
  "careful/3/still": "bd66252b",
  "careful/3/walk": "2c4375be",
  "medium/0/still": "b296f4fb",
  "medium/0/walk": "f233e568",
  "medium/1/still": "f2b0c13b",
  "medium/1/walk": "0349d618",
  "medium/2/still": "e215359b",
  "medium/2/walk": "dfe48bf0",
  "medium/3/still": "1426c1c3",
  "medium/3/walk": "e46bc5c8",
  "light/0/still": "185b897c",
  "light/0/walk": "0518724f",
  "light/1/still": "0ac39f4d",
  "light/1/walk": "da77ae12",
  "light/2/still": "1ab0db51",
  "light/2/walk": "452cd706",
  "light/3/still": "02156ba8",
  "light/3/walk": "ddccf4bb",
  "explore/0/still": "5b03df2b",
  "explore/0/walk": "4ca42d78",
  "explore/1/still": "188be776",
  "explore/1/walk": "92e335e9",
  "explore/2/still": "d8214132",
  "explore/2/walk": "a08e0f8d",
  "explore/3/still": "f6318707",
  "explore/3/walk": "2bc684b4",
  "other/0/still": "11dc8921",
  "other/0/walk": "e41a55d2",
  "other/1/still": "3f13630b",
  "other/1/walk": "93a06f6c",
  "other/2/still": "1685716b",
  "other/2/walk": "ae622af4",
  "other/3/still": "d0227cd1",
  "other/3/walk": "b20691fa",
  "mystery/0/still": "11dc8921",
  "mystery/0/walk": "e41a55d2",
  "mystery/1/still": "3f13630b",
  "mystery/1/walk": "93a06f6c",
  "mystery/2/still": "1685716b",
  "mystery/2/walk": "ae622af4",
  "mystery/3/still": "d0227cd1",
  "mystery/3/walk": "b20691fa",
  "read/0/still": "6ea1e912",
  "read/0/walk": "b2c5c881",
  "read/1/still": "93c36ebb",
  "read/1/walk": "bdefb3fc",
  "read/2/still": "e8f0db1f",
  "read/2/walk": "82a42278",
  "read/3/still": "6104e746",
  "read/3/walk": "6fb5b875",
  "write/0/still": "188821c3",
  "write/0/walk": "098373f8",
  "write/1/still": "8398ad71",
  "write/1/walk": "5efeccee",
  "write/2/still": "9c8075e9",
  "write/2/walk": "eeb82d46",
  "write/3/still": "a0b176d3",
  "write/3/walk": "a4fc0f28",
  "test/0/still": "a452a2a1",
  "test/0/walk": "24d99cdc",
  "test/1/still": "7fc920a3",
  "test/1/walk": "6b039a66",
  "test/2/still": "58f7c5f3",
  "test/2/walk": "00e82786",
  "test/3/still": "04156229",
  "test/3/walk": "a1b4373c",
  "ship/0/still": "ca9b783e",
  "ship/0/walk": "fa616095",
  "ship/1/still": "346e89a0",
  "ship/1/walk": "9568a0ff",
  "ship/2/still": "3ae4baa0",
  "ship/2/walk": "ae33cc9f",
  "ship/3/still": "39df381e",
  "ship/3/walk": "0a48d7ed",
  "radio/0/still": "f27ecc52",
  "radio/0/walk": "8cc00adf",
  "radio/1/still": "b85c896a",
  "radio/1/walk": "099dfc8f",
  "radio/2/still": "ad9cb952",
  "radio/2/walk": "51ee675f",
  "radio/3/still": "722469ba",
  "radio/3/walk": "ded0b01f",
  "lead/0/still": "dabd58e1",
  "lead/0/walk": "0850d472",
  "lead/1/still": "4689bf63",
  "lead/1/walk": "2b80e594",
  "lead/2/still": "b7bcf3ab",
  "lead/2/walk": "c69f549c",
  "lead/3/still": "97913521",
  "lead/3/walk": "d5d34bca",
  "plan/0/still": "df08824c",
  "plan/0/walk": "5b1601c7",
  "plan/1/still": "2e80294e",
  "plan/1/walk": "1bd8be31",
  "plan/2/still": "0511ee16",
  "plan/2/walk": "241e8d39",
  "plan/3/still": "d611ea3c",
  "plan/3/walk": "19e1b59f",
  "review/0/still": "d7fc025a",
  "review/0/walk": "872a9f1d",
  "review/1/still": "73d593ef",
  "review/1/walk": "61eae704",
  "review/2/still": "82792963",
  "review/2/walk": "d2dfd580",
  "review/3/still": "85c64e86",
  "review/3/walk": "ba4864c9",
  "design/0/still": "307e91a5",
  "design/0/walk": "97434f8c",
  "design/1/still": "c427b4a3",
  "design/1/walk": "40d4ed4a",
  "design/2/still": "565019c3",
  "design/2/walk": "6a8d2722",
  "design/3/still": "ebca2fa5",
  "design/3/walk": "c4950c5c",
  "guard/0/still": "a1d17927",
  "guard/0/walk": "2f58576e",
  "guard/1/still": "c4da9fac",
  "guard/1/walk": "c00b0895",
  "guard/2/still": "b833eb48",
  "guard/2/walk": "81adb7e9",
  "guard/3/still": "71a5c8ab",
  "guard/3/walk": "2cf5acfa",
  "heavy/dim/scale2": "193bc3a9",
  "css": "908e04da"
}

// The first six were drawn for the tiers and now say a job; `other` is the everyday outfit, which an unknown
// key (`mystery`) wears too; the ten after them are hooks/crabs-work.ts's.
const COSTUMES = ['fable', 'heavy', 'careful', 'medium', 'light', 'explore', 'other', 'mystery', 'read', 'write', 'test', 'ship', 'radio', 'lead', 'plan', 'review', 'design', 'guard']
test('every costume, look and walk frame draws the same crab as before', () => {
  for (const costume of COSTUMES) {
    for (let slot = 0; slot < LOOK_SLOTS; slot++) {
      for (const isWalking of [false, true]) {
        const key = `${costume}/${slot}/${isWalking ? 'walk' : 'still'}`
        expect([key, fnv(crab(10, 20, { costume, look: lookAt(slot), isWalking }))]).toEqual([key, GOLDEN[key]])
      }
    }
  }
})

test('a dim, scaled crab and the walk animation css are unchanged', () => {
  expect(fnv(crab(3, 4, { costume: 'heavy', isDim: true, scale: 2 }))).toBe(GOLDEN['heavy/dim/scale2'])
  expect(fnv(CRAB_CSS)).toBe(GOLDEN.css)
})

test('no loop of a crab moves at every frame: each one steps', () => {
  const loops = CRAB_CSS.split(/[;{}]/).filter(rule => rule.startsWith('animation:') && rule.includes('infinite'))
  expect(loops.length).toBeGreaterThan(20)
  expect(loops.filter(rule => !rule.includes('steps('))).toEqual([])
})

test('a costume wears the accent it is handed, and its own without one', () => {
  expect(crab(0, 0, { costume: 'review', accent: '#123456' })).toContain('fill="#123456"')
  expect(crab(0, 0, { costume: 'review' })).not.toContain('#123456')
  // A tier's costume keeps its tier's colour, so the film and the site draw what they drew.
  expect(crab(0, 0, { costume: 'heavy', accent: '#123456' })).not.toBe(crab(0, 0, { costume: 'heavy' }))
})

test('a crab at work where it stands moves what it holds and keeps its feet still', () => {
  const busy = crab(0, 0, { costume: 'review', isBusy: true })
  expect(busy).toContain('class="c-review act"')
  // The prop's rule answers to both; the legs' and the bob's only to a walk.
  expect(CRAB_CSS).toContain('.c-review:is(.run,.act) .it')
  expect(CRAB_CSS).toContain('.run .la{')
  expect(CRAB_CSS).not.toContain('.act .la')
  expect(crab(0, 0, { costume: 'review', isBusy: true, isWalking: true })).toContain('class="c-review run"')
})

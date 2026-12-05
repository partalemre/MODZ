import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { CRAB_CSS, crab } from '../hooks/crabs'
import { lookAt } from '../hooks/identity'
import { meterSvg } from '../hooks/meter'
import type { Units } from '../hooks/meter'

// Pins the crab sprites and the job meter to the drawings they made before the house-rule refactor: a
// misplaced bracket once drew costume pixels wrong while every behaviour test still passed. The hashes
// were taken from the pre-refactor source; a deliberate redraw updates them.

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
  "fable/0/still": "ce1abed2",
  "fable/0/walk": "8b342ec1",
  "fable/1/still": "e27c09bd",
  "fable/1/walk": "743d3cf6",
  "fable/2/still": "03276109",
  "fable/2/walk": "40b80522",
  "fable/3/still": "95675156",
  "fable/3/walk": "c6427a65",
  "heavy/0/still": "5cd2d1c3",
  "heavy/0/walk": "ecf0fbd0",
  "heavy/1/still": "21dcba5e",
  "heavy/1/walk": "973b15c1",
  "heavy/2/still": "831765f2",
  "heavy/2/walk": "d000a8d5",
  "heavy/3/still": "05af4737",
  "heavy/3/walk": "db71f2dc",
  "careful/0/still": "86029544",
  "careful/0/walk": "b35ef0ff",
  "careful/1/still": "c7541a7f",
  "careful/1/walk": "b3dc4db4",
  "careful/2/still": "8be0b40b",
  "careful/2/walk": "5f5fc628",
  "careful/3/still": "0646fd28",
  "careful/3/walk": "fd159ebb",
  "medium/0/still": "fabe491d",
  "medium/0/walk": "92c1abea",
  "medium/1/still": "5b9bf134",
  "medium/1/walk": "0d59c2f7",
  "medium/2/still": "41593078",
  "medium/2/walk": "e46e71b3",
  "medium/3/still": "63aa1d11",
  "medium/3/walk": "82e1e56e",
  "light/0/still": "301e2601",
  "light/0/walk": "e6883658",
  "light/1/still": "2ff2a008",
  "light/1/walk": "a07630a9",
  "light/2/still": "7976c46c",
  "light/2/walk": "5fa1970d",
  "light/3/still": "e3886905",
  "light/3/walk": "224d7dc4",
  "explore/0/still": "fa563ea8",
  "explore/0/walk": "1a4a6fc7",
  "explore/1/still": "334935bb",
  "explore/1/walk": "b70cc664",
  "explore/2/still": "34b9fb97",
  "explore/2/walk": "d839f0c0",
  "explore/3/still": "f2a208a4",
  "explore/3/walk": "c1182bf3",
  "other/0/still": "b29fc620",
  "other/0/walk": "b8165433",
  "other/1/still": "758dc0af",
  "other/1/walk": "b8042d24",
  "other/2/still": "2c5c576b",
  "other/2/walk": "35222e30",
  "other/3/still": "88a67c54",
  "other/3/walk": "014ec3e7",
  "mystery/0/still": "1ce7890d",
  "mystery/0/walk": "589b1162",
  "mystery/1/still": "5199e1da",
  "mystery/1/walk": "8c948135",
  "mystery/2/still": "ed17faee",
  "mystery/2/walk": "00111e31",
  "mystery/3/still": "f7fbf639",
  "mystery/3/walk": "2a9337e6",
  "read/0/still": "d6f86be0",
  "read/0/walk": "6462e073",
  "read/1/still": "85237477",
  "read/1/walk": "8c2f6d5c",
  "read/2/still": "0daf8b4b",
  "read/2/walk": "8355cf10",
  "read/3/still": "c20b34ac",
  "read/3/walk": "9d79e68f",
  "write/0/still": "5e3c34df",
  "write/0/walk": "a84e29e8",
  "write/1/still": "466ed77e",
  "write/1/walk": "cce43cfd",
  "write/2/still": "a9407ef2",
  "write/2/walk": "4a414949",
  "write/3/still": "5b8aef8b",
  "write/3/walk": "1fe547d4",
  "test/0/still": "18520f13",
  "test/0/walk": "d2328140",
  "test/1/still": "970f179c",
  "test/1/walk": "5bb3f757",
  "test/2/still": "d33eb218",
  "test/2/walk": "582df60b",
  "test/3/still": "07aa02ef",
  "test/3/walk": "45ec939c",
  "ship/0/still": "c4b62e95",
  "ship/0/walk": "78bd2642",
  "ship/1/still": "d5d04aaa",
  "ship/1/walk": "256f8f6d",
  "ship/2/still": "b531dae6",
  "ship/2/walk": "0dad16b1",
  "ship/3/still": "46c12959",
  "ship/3/walk": "a749210e",
  "radio/0/still": "658c252b",
  "radio/0/walk": "c1da50fe",
  "radio/1/still": "9e9656a2",
  "radio/1/walk": "5817ec5f",
  "radio/2/still": "1ec15436",
  "radio/2/walk": "f0b4ef4b",
  "radio/3/still": "aa2c4ca7",
  "radio/3/walk": "96990b1a",
  "lead/0/still": "ee0f3eb0",
  "lead/0/walk": "76db4f6b",
  "lead/1/still": "c749f2df",
  "lead/1/walk": "1063862c",
  "lead/2/still": "688512eb",
  "lead/2/walk": "495c5a88",
  "lead/3/still": "f5f15904",
  "lead/3/walk": "57a7a1ef",
  "plan/0/still": "e2f815c3",
  "plan/0/walk": "23713182",
  "plan/1/still": "64c5e1fa",
  "plan/1/walk": "0b085143",
  "plan/2/still": "c96772d6",
  "plan/2/walk": "d70e8e8f",
  "plan/3/still": "bd36d127",
  "plan/3/walk": "7ae7870e",
  "review/0/still": "c85f8bef",
  "review/0/walk": "f43313d6",
  "review/1/still": "626becf2",
  "review/1/walk": "8a28956b",
  "review/2/still": "820a5da6",
  "review/2/walk": "35aa2487",
  "review/3/still": "ff22a84b",
  "review/3/walk": "d7b6a852",
  "design/0/still": "34d5f99f",
  "design/0/walk": "39e4bb24",
  "design/1/still": "45c86f8a",
  "design/1/walk": "7c4a9775",
  "design/2/still": "3456a22e",
  "design/2/walk": "458520c1",
  "design/3/still": "f739d35b",
  "design/3/walk": "c027a8a0",
  "guard/0/still": "92c54ae0",
  "guard/0/walk": "c8a2e17f",
  "guard/1/still": "ff4ef04f",
  "guard/1/walk": "4cf30000",
  "guard/2/still": "a4a622eb",
  "guard/2/walk": "12213aa4",
  "guard/3/still": "aee805cc",
  "guard/3/walk": "ba0c5513",
  "heavy/dim/scale2": "af85ea81",
  "css": "bc239c44",
  "meter/empty": "01aff699",
  "meter/segments": "a51af2aa",
  "meter/solid": "3f8c8feb",
  "meter/all-done": "2b8c8df6"

}

// The first six were drawn for the tiers; the ten after them say a job (hooks/crabs-work.ts).
const COSTUMES = ['fable', 'heavy', 'careful', 'medium', 'light', 'explore', 'other', 'mystery', 'read', 'write', 'test', 'ship', 'radio', 'lead', 'plan', 'review', 'design', 'guard']
const TRACK = { x: 4, y: 6, w: 120, h: 6 }
const METERS: [string, Units][] = [
  ['empty', { units: 0, done: 0, failed: 0, active: 0 }],
  ['segments', { units: 5, done: 3, failed: 1, active: 1 }],
  ['solid', { units: 40, done: 22, failed: 3, active: 6 }],
  ['all-done', { units: 4, done: 4, failed: 0, active: 0 }],
]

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

test('the job meter draws the same segments and solid track as before', () => {
  for (const [name, view] of METERS) expect([name, fnv(meterSvg(view, TRACK))]).toEqual([name, GOLDEN[`meter/${name}`]])
})

import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { CRAB_CSS, crab } from '../hooks/crabs'
import { lookAt } from '../hooks/identity'

// Pins the crab sprites to their drawings: a misplaced bracket once drew costume pixels wrong while every
// behaviour test still passed. The hashes were taken from the "Canlı" outfits (2026-12-06, every crab dressed);
// a deliberate redraw updates them (2026-12-07: the builder's hat, the everyday bib and the guard's mail made even).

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
  "fable/0/still": "83f147cf",
  "fable/0/walk": "c0ea9188",
  "fable/1/still": "b3f84759",
  "fable/1/walk": "b56a058a",
  "fable/2/still": "ca83f609",
  "fable/2/walk": "3766df22",
  "fable/3/still": "49826b37",
  "fable/3/walk": "4d16c660",
  "heavy/0/still": "59acd2cd",
  "heavy/0/walk": "40a625ac",
  "heavy/1/still": "4b3aa167",
  "heavy/1/walk": "20188bfe",
  "heavy/2/still": "e5d6646f",
  "heavy/2/walk": "695116be",
  "heavy/3/still": "a6124a1d",
  "heavy/3/walk": "96523434",
  "careful/0/still": "2502a925",
  "careful/0/walk": "b207e1f8",
  "careful/1/still": "970d6982",
  "careful/1/walk": "a479281f",
  "careful/2/still": "6a725afe",
  "careful/2/walk": "5d933963",
  "careful/3/still": "369fef19",
  "careful/3/walk": "0ed3a3c4",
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
  "explore/0/still": "403f4045",
  "explore/0/walk": "1b254ede",
  "explore/1/still": "281d1148",
  "explore/1/walk": "95c4a097",
  "explore/2/still": "e44f4bdc",
  "explore/2/walk": "408480b3",
  "explore/3/still": "fd5ec229",
  "explore/3/walk": "bdb08192",
  "other/0/still": "d2dd7165",
  "other/0/walk": "c1562062",
  "other/1/still": "da19d467",
  "other/1/walk": "308bdaac",
  "other/2/still": "c0299027",
  "other/2/walk": "ddbfa704",
  "other/3/still": "14688b8d",
  "other/3/walk": "f20ac11a",
  "mystery/0/still": "d2dd7165",
  "mystery/0/walk": "c1562062",
  "mystery/1/still": "da19d467",
  "mystery/1/walk": "308bdaac",
  "mystery/2/still": "c0299027",
  "mystery/2/walk": "ddbfa704",
  "mystery/3/still": "14688b8d",
  "mystery/3/walk": "f20ac11a",
  "read/0/still": "5750773c",
  "read/0/walk": "4f34b9a7",
  "read/1/still": "f43752ad",
  "read/1/walk": "6676798a",
  "read/2/still": "39a07939",
  "read/2/walk": "660de5ae",
  "read/3/still": "2e3f2818",
  "read/3/walk": "b06b9d83",
  "write/0/still": "bd264b27",
  "write/0/walk": "06f0a76c",
  "write/1/still": "6a21c3a9",
  "write/1/walk": "5276421e",
  "write/2/still": "afb41399",
  "write/2/walk": "9fae8586",
  "write/3/still": "56379f4f",
  "write/3/walk": "a75b050c",
  "test/0/still": "f6b90b62",
  "test/0/walk": "5e796ddf",
  "test/1/still": "b128b63c",
  "test/1/walk": "a477d4e9",
  "test/2/still": "8114cbdc",
  "test/2/walk": "53521401",
  "test/3/still": "757dd66a",
  "test/3/walk": "1f006b67",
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
  "lead/0/still": "6ecf2d91",
  "lead/0/walk": "e1b52392",
  "lead/1/still": "550351cb",
  "lead/1/walk": "034bf8fc",
  "lead/2/still": "f23dcefb",
  "lead/2/walk": "622dc64c",
  "lead/3/still": "700a9469",
  "lead/3/walk": "1650b1f2",
  "plan/0/still": "4cbba40e",
  "plan/0/walk": "9bf1b359",
  "plan/1/still": "eabadc14",
  "plan/1/walk": "dad877bf",
  "plan/2/still": "bdb1b86c",
  "plan/2/walk": "1905deb7",
  "plan/3/still": "cbef5fce",
  "plan/3/walk": "7f679691",
  "review/0/still": "ec3db930",
  "review/0/walk": "bf46db47",
  "review/1/still": "f2f53d79",
  "review/1/walk": "afb9aeda",
  "review/2/still": "438b0275",
  "review/2/walk": "ab46b53e",
  "review/3/still": "1a20f004",
  "review/3/walk": "7b4fd0ab",
  "design/0/still": "9cafee3f",
  "design/0/walk": "a8446ab2",
  "design/1/still": "02ef30ed",
  "design/1/walk": "15f73c00",
  "design/2/still": "d35c736d",
  "design/2/walk": "37150f70",
  "design/3/still": "b497b91f",
  "design/3/walk": "f837d892",
  "guard/0/still": "4e741e98",
  "guard/0/walk": "9088eb29",
  "guard/1/still": "007119db",
  "guard/1/walk": "c2342162",
  "guard/2/still": "250106d7",
  "guard/2/walk": "34759e86",
  "guard/3/still": "583fc5f4",
  "guard/3/walk": "1c60e2ad",
  "heavy/dim/scale2": "17a06d23",
  "css": "224a30fb"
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

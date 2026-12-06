// The kit's colours (DESIGN.md §2, rules B and C): neutrals are alpha inks that take the ground's hue, and every kind
// of work has its colour, tint and line in both schemes. And a changed drawing draws only its new ticks.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { markChanges } from '../hooks/kit/changes'
import { motionCss } from '../hooks/kit/motion'
import { DARK, LIGHT, ROLES, svgStyle } from '../hooks/kit/tokens'

const NEUTRALS = ['card', 'inset', 'line', 'lineStrong', 'track', 'hi', 'mid', 'lo'] as const
const WHITE_INK = /^rgba\(255,255,255,0?\.\d+\)$/
const BLACK_INK = /^rgba\(0,0,0,0?\.\d+\)$/
const HEX = /^#[0-9A-F]{6}$/
const ALPHA = /^rgba\(\d+,\d+,\d+,0?\.\d+\)$/

test('dark neutrals are white inks and light neutrals black inks, with no opaque warm grey left', () => {
  expect(NEUTRALS.every(name => WHITE_INK.test(DARK[name]))).toBe(true)
  expect(NEUTRALS.every(name => BLACK_INK.test(LIGHT[name]))).toBe(true)
  expect(JSON.stringify({ DARK, LIGHT })).not.toMatch(/#(F0EEE8|C2BEB4|8E8A80|1C1B19|4F4B44|77726A|191917|1F1F1C)/i)
})

test('every role, search too, has a hex fg and alpha tint and line in both schemes', () => {
  expect(ROLES).toContain('search')
  for (const palette of [DARK, LIGHT]) {
    for (const role of ROLES) {
      const { fg, tint, line } = palette.roles[role]
      expect([role, HEX.test(fg), ALPHA.test(tint), ALPHA.test(line)]).toEqual([role, true, true, true])
    }
  }
  expect([DARK.roles.search.fg, LIGHT.roles.search.fg]).toEqual(['#5CC8C2', '#12757A'])
})

test('a kit drawing that uses a live loop carries its keyframes, once, with reduced motion last', () => {
  const style = svgStyle('<g class="m-scan f-read"></g>')
  expect(style).toContain('@keyframes m-scan{')
  expect(style.endsWith('@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}')).toBe(true)
  expect(motionCss(`<style>${style}</style><g class="m-scan"></g>`)).toBe('')
})

const tick = '<path d="M0 0" data-m-done=""/>'

test('when a third step finishes, only its tick draws itself', () => {
  const moved = markChanges(`<svg>${tick}${tick}</svg>`, `<svg>${tick}${tick}${tick}</svg>`)
  expect(moved.match(/m-draw/g)?.length).toBe(1)
  expect(moved.lastIndexOf('m-draw')).toBeGreaterThan(moved.lastIndexOf(tick))
})

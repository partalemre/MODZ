import { expect, test } from 'claude-code/testing'

import { agentLabels, cardText } from '../hooks/card'
import { holdsOf } from '../hooks/film'
import { setLang } from '../hooks/kit/lang'
import { parseOutput, yearBounds } from '../hooks/scan'
import { pagePic, slidesFor, summaryPic } from '../hooks/story'
import { personaName } from '../hooks/words'
import { wrappedOf } from '../hooks/stats'
import { OUTPUT, opened, READS } from './stubs'

const SPEC = { year: 2026, readAt: 1 }
// An agent the person named after a client, as the hardest worker, the busiest type and a month's top.
const OWN = [OUTPUT, 'G\teliti-reviewer\t9\t80\t2000', 'G\tExplore\t3\t10\t100', 'B\teliti-reviewer\t90\t2000\tReview the ELITI release', 'N\t2026-03\teliti-reviewer\t9'].join('\n').replace('B\tbackend\t40\t900\tFix the secret-client invoice\n', '')

function ownYear() {
  const wrapped = wrappedOf(parseOutput(OWN), SPEC)
  if (wrapped === null) throw new Error('expected a reading')

  return wrapped
}

test('with names hidden no agent the person named shows in any page, frame, shared image or text', { timeoutMs: 30_000 }, () => {
  setLang('en')
  const wrapped = ownYear()
  const hidden = { wrapped, isNamed: false }
  const pages = slidesFor(wrapped).map((_, index) => pagePic(hidden, index, 360).source)
  const frames = [...holdsOf(hidden)].map(hold => hold.source)
  for (const text of [...pages, ...frames, summaryPic(hidden).source, cardText(hidden)]) {
    expect(text).not.toContain('eliti-reviewer')
    expect(text).not.toContain('backend')
    expect(text).not.toContain('ELITI')
  }
  expect(cardText(hidden)).toContain('Your own agent')
  // Claude Code's own types say nothing about the work and stay.
  expect(cardText(hidden)).toContain('Explore')
  expect(cardText({ wrapped, isNamed: true })).toContain('eliti-reviewer')
})

// The engine's own types and this repo's savvy-flow tiers stay readable; a type the person or another plugin named does not.
test('with names hidden built-in agent types keep their names, custom and plugin types do not', () => {
  const builtIn = ['Explore', 'Plan', 'general-purpose', 'claude', 'web-fetch', 'statusline-setup', 'claude-code-guide', 'workflow-subagent', 'fork', 'savvy-flow:savvy-heavy', 'savvy-flow:savvy-light']
  const custom = ['acme-auditor', 'explore', 'other-plugin:Explore', 'other:savvy-heavy', 'savvy-flow:helper']
  const agents = [...builtIn, ...custom].map(type => ({ type, runs: 1, tools: 1, tokens: 1 }))
  const shown = agentLabels({ ...ownYear(), hardest: null, agents, months: [] }, false)

  expect(builtIn.map(type => shown.get(type))).toEqual(builtIn)
  expect(custom.map(type => shown.get(type) === type)).toEqual(custom.map(() => false))
})

test('the year is cut at local midnight: each bound is the first hour of a local month', () => {
  const bounds = yearBounds(2026)
  expect(bounds.length).toBe(13)
  for (const [index, bound] of bounds.entries()) {
    const at = new Date(Date.parse(`${bound}:00:00Z`))
    expect([at.getFullYear(), at.getMonth(), at.getDate(), at.getHours()]).toEqual(index === 12 ? [2027, 0, 1, 0] : [2026, index, 1, 0])
  }
})

test('English says one day, one prompt, one chat in the singular', () => {
  setLang('en')
  const lone = wrappedOf(parseOutput('X\t0\t0\t0\t0\t0\nP\t2026-03-01T12\t1\nS\t1\nM\t2026-03\t/w\t1'), SPEC)
  if (lone === null) throw new Error('expected a reading')
  const text = cardText({ wrapped: lone, isNamed: false })
  expect(text).toContain('1 prompt · 1 chat · 1 active day ·')
  expect(text).not.toMatch(/\b1 (prompts|chats|active days)\b/)
})

test('every persona has a Turkish name', () => {
  setLang('tr')
  expect(personaName('sprinter')).not.toBe('Sprinter')
  setLang('en')
})

test('asking for another year while one is read says so instead of claiming it opened', async ($: any, on: any) => {
  const { ran } = await opened($, on, { awk: READS })
  expect(ran.text).toContain('opened')
  const second = await $.command.run({ command: 'wrapped', args: '2025' })
  expect(second.text).toContain('Still reading 2026')
})

test('the names button keeps its label; whether names show is said beside it', async ($: any, on: any) => {
  const { ui, clock } = await opened($, on, { awk: READS })
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)
  const before = (await ui.find({ key: 'names' }))?.props.label
  expect(await ui.find({ type: 'Text', text: 'hidden' })).toBeDefined()
  await ui.press({ key: 'names' })
  expect((await ui.find({ key: 'names' }))?.props.label).toBe(before)
  expect(await ui.find({ type: 'Text', text: 'shown' })).toBeDefined()
})

test('the summary ranks its top lists with a dot, so "1 Bash" is not read as one call', () => {
  setLang('en')
  const source = summaryPic({ wrapped: ownYear(), isNamed: false }).source
  expect(source).toContain('>1. Bash<')
  expect(source).not.toContain('>1  Bash<')
})

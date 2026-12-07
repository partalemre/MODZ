import { expect, test } from 'claude-code/testing'

import { lookAt } from '../hooks/creatures/looks'
import { crewOfAgents, NO_CREW, plainHelper } from '../hooks/plan-crew'
import { crabSvg } from '../hooks/plan-land'
import { heroSvg } from '../hooks/plan-hero'

// The Plan page's crabs are dressed as savvy-progress dresses them in its scene (hooks/creatures/, its own drawing
// copied): the session's crab in its work's outfit while its loop works and the everyday one at rest, as its model's
// creature; each helper in its job's outfit, shell and eyes; the plain crab when that mod has no record.

const RESTING = { id: 'main', type: 'main', isMain: true, model: 'claude-opus-5-5', trade: 'build', crew: { kind: 'done' } }
const HELPERS = [
  { id: 'a1', type: 'savvy-careful', toolUseId: 'tu-1', model: 'claude-haiku-4-5', trade: 'test', look: 1, crew: { kind: 'working' } },
  { id: 'a2', type: 'general-purpose', toolUseId: 'tu-2', model: 'gpt-something', trade: 'search', look: 2 },
  { id: 'a3', type: 'general-purpose', toolUseId: 'tu-3', model: 'claude-sonnet-4-6', look: 3, outside: { worker: 'chatgpt', task: 't' } },
]
const backOf = (svg: string): string => /<g class="bk">(.*?)<\/g>/.exec(svg)?.[1] ?? ''

test('at rest the session crab wears the everyday outfit as its model family, as homeDress dresses it', () => {
  expect(crewOfAgents([RESTING, ...HELPERS]).lead).toEqual({ costume: 'other', look: { ...lookAt(0), kind: 'opus' } })
})

test("while its loop works the session crab wears its work's outfit", () => {
  const { lead } = crewOfAgents([{ ...RESTING, crew: { kind: 'working' } }])
  expect(lead.costume).toBe('careful')
  expect(lead.look?.kind).toBe('opus')
  expect(crabSvg(lead)).toContain('class="c-careful')
})

test('each helper wears its job, its tier colour, its shell and its creature; a courier its worker colour', () => {
  const { byKey } = crewOfAgents([RESTING, ...HELPERS])
  expect(byKey['tu-1']).toMatchObject({ costume: 'test', accent: '#BA7517', look: { shell: lookAt(1).shell, kind: 'haiku' } })
  expect(byKey['tu-2']).toMatchObject({ costume: 'heavy', look: { shell: lookAt(2).shell } })
  expect(byKey['tu-2']?.look?.kind).toBeUndefined()
  expect(byKey['tu-3']?.look?.shell).toBe('#10A37F')
  expect(byKey['tu-3']?.look?.kind).toBeUndefined()
})

test('a run with no job yet wears the everyday outfit, never one made up', () => {
  expect(crewOfAgents([{ id: 'a', type: 'general-purpose', toolUseId: 'tu-9', model: 'claude-fable-5-2' }]).byKey['tu-9']?.costume).toBe('other')
})

test('without savvy-progress, or with a value of another shape, the plain crabs as before', () => {
  for (const agents of [undefined, 'x', [null, { id: 1 }]]) expect(crewOfAgents(agents)).toEqual(NO_CREW)
  expect(backOf(crabSvg(NO_CREW.lead))).toBe('')
  expect(plainHelper(0).look?.shell).toBe('#4FA3C7')
})

test('the journey draws the session crab and each helper as dressed', () => {
  const crew = crewOfAgents([{ ...RESTING, crew: { kind: 'working' } }, ...HELPERS])
  const spec = { width: 400, steps: [{ title: 'a', isDone: true }, { title: 'b', isDone: false }], stand: 1, isLive: true, theme: 'dark' as const, alt: '', tip: () => '' }
  const drawn = heroSvg({ ...spec, lead: crew.lead, helpers: [{ task: 'h', dress: crew.byKey['tu-1']! }] }, { fresh: [], arrived: 0 }).source
  expect(drawn).toContain('class="c-careful')
  expect(drawn).toContain('class="c-test')
  const plain = heroSvg({ ...spec, lead: NO_CREW.lead, helpers: [{ task: 'h', dress: plainHelper(0) }] }, { fresh: [], arrived: 0 }).source
  expect(plain).not.toMatch(/<g class="bk"><path/)
})

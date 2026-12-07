import { expect, test } from 'claude-code/testing'

import { crewOfAgents } from '../hooks/plan-crew'
import { crabSvg } from '../hooks/plan-land'
import { heroSvg } from '../hooks/plan-hero'

// The Plan page's crabs are savvy-progress' creatures (hooks/creatures/, its own files copied): the session's by its
// own loop's model, as that mod's homeKind decides it, each helper by its model, the plain crab for a model of no
// known family, for a courier and when that mod has no record.

const CLAY = '#D97757'
const AGENTS = [
  { id: 'main', isMain: true, model: 'claude-opus-5-5' },
  { id: 'a1', toolUseId: 'tu-1', model: 'claude-haiku-4-5' },
  { id: 'a2', toolUseId: 'tu-2', model: 'gpt-something' },
  { id: 'a3', toolUseId: 'tu-3', model: 'claude-sonnet-4-6', outside: { worker: 'chatgpt', task: 't' } },
]
const backOf = (svg: string): string => /<g class="bk">(.*?)<\/g>/.exec(svg)?.[1] ?? ''

test("the session's creature is its own loop's model family; each helper's its own", () => {
  expect(crewOfAgents(AGENTS)).toEqual({ lead: 'opus', byKey: { 'tu-1': 'haiku' } })
})

test('a model of no known family, a courier, no record or a value of another shape: the plain crab', () => {
  for (const agents of [undefined, 'x', [null, 3], [{ isMain: true, model: 'gpt' }]]) expect(crewOfAgents(agents)).toEqual({ lead: undefined, byKey: {} })
  expect(backOf(crabSvg(CLAY))).toBe('')
})

test('each family is a creature of its own, with its part behind it, under the same everyday outfit', () => {
  const drawn = (['fable', 'mythos', 'opus', 'sonnet', 'haiku'] as const).map(kind => crabSvg(CLAY, { kind }))
  for (const svg of drawn) {
    expect(backOf(svg)).not.toBe('')
    expect(svg).toContain('fill="#F2727F"')
  }
  expect(new Set(drawn).size).toBe(drawn.length)
})

test('the journey draws the session creature and each helper by its record', () => {
  const spec = { width: 400, steps: [{ title: 'a', isDone: true }, { title: 'b', isDone: false }], stand: 1, isLive: true, theme: 'dark' as const, alt: '', tip: () => '' }
  const cues = { fresh: [], arrived: 0 }
  const backs = (source: string) => source.match(/<g class="bk"><path/g)?.length ?? 0
  expect(backs(heroSvg({ ...spec, lead: 'opus', helpers: [{ task: 'h', outside: null, kind: 'haiku' }] }, cues).source)).toBe(2)
  expect(backs(heroSvg({ ...spec, helpers: [{ task: 'h', outside: null }] }, cues).source)).toBe(0)
})

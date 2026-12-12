import { expect, test } from 'claude-code/testing'

import { fitPath, foldText, shortPath } from '../hooks/format'
import { headerPic, markPic, planMeterPic } from '../hooks/svg-detail'
import type { PlanRow, Project } from '../types'

const plan = (done: number, total: number): PlanRow => ({ path: 'p.md', mtimeMs: 0, title: 'p', done, total, steps: [] })
const percent: Project['percent'] = { kind: 'estimate', value: 62, at: 0, isStale: false, basis: '' }

test('a folder under home reads short, with either kind of slash, and a sibling stays whole', () => {
  expect(shortPath('/home/me/code/app', '/home/me')).toBe('~/code/app')
  expect(shortPath('C:\\Users\\me\\code', 'C:\\Users\\me')).toBe('~\\code')
  expect(shortPath('/home/mean/app', '/home/me')).toBe('/home/mean/app')
  expect(shortPath('/w/app', '')).toBe('/w/app')
})

test('a long path is cut in its middle, keeping its ends', () => {
  const measure = (text: string) => text.length
  expect(fitPath('~/a/b/c/d/app', 99, measure)).toBe('~/a/b/c/d/app')
  expect(fitPath('~/aaaaaaaa/bbbbbbbb/c/app', 12, measure)).toBe('~/…/c/app')
})

test('a long text folds at a word, and one barely over stays whole', () => {
  expect(foldText('one two three four', 8)).toEqual({ text: 'one two…', isCut: true })
  expect(foldText('one two', 7)).toEqual({ text: 'one two', isCut: false })
})

test("a ticked plan's meter is a small drawing of its own; the title and count beside it are text", () => {
  const some = planMeterPic({ ...plan(1, 2), title: 'Halfway' })
  expect(some.source).toContain('f-track')
  expect(some.source).not.toContain('Halfway')
})

test('the page head names the project and where it is, and never the guessed percent', () => {
  const pic = headerPic({ root: '/w/app', name: 'app', isLive: false, percent } as Project, { width: 351, path: '~/w/app' })
  expect(pic.alt).toBe('app, ~/w/app')
  expect(pic.source).not.toContain('62')
  const live = headerPic({ root: '/w/app', name: 'app', isLive: true, percent } as Project, { width: 351, path: '~/w/app' })
  expect(live.source).toContain('being worked on now')
  expect(live.source).toContain('f-edit')
})

test("a request's mark is its state's colour: filled when done, under way or built, hollow Amber while missing", () => {
  expect(markPic('live').source).toContain('class="f-ok"')
  expect(markPic('doing').source).toContain('class="f-edit"')
  expect(markPic('written').source).toContain('class="f-run"')
  expect(markPic('open').source).toContain('class="s-warn"')
  expect(markPic('open').source).not.toContain('class="f-warn"')
})

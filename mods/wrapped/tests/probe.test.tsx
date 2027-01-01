import { expect, test } from 'claude-code/testing'
import { holdsOf } from '../hooks/film'
import { holdsOf as holdsOld } from '../hooks/film-old'
import { scoreFor } from '../hooks/score'
import { scoreFor as scoreOld } from '../hooks/score-old'
import { slidesFor } from '../hooks/story'
import { parseOutput } from '../hooks/scan'
import { wrappedOf } from '../hooks/stats'
import { OUTPUT, opened, READS } from './stubs'
const T = { timeoutMs: 60_000 }
const LONE = 'X\t0\t0\t0\t0\t0\nP\t2026-03-01T12\t10\nS\t10\nM\t2026-03\t/w\t10'
const wOf = (o: string) => wrappedOf(parseOutput(o), { year: 2026, readAt: 1 }) as any
const n = (spec: any, f: any) => { let c = 0; for (const _ of f(spec)) c += 1; return c }
for (const round of [1, 2]) {
  for (const [name, o] of [['lone', LONE], ['full', OUTPUT]] as const) {
    test(`PROBE ${name} frames OLD ${round}`, T, () => { expect(n({ wrapped: wOf(o), isNamed: false }, holdsOld)).toBeGreaterThan(1) })
    test(`PROBE ${name} frames NEW ${round}`, T, () => { expect(n({ wrapped: wOf(o), isNamed: false }, holdsOf)).toBeGreaterThan(1) })
    test(`PROBE ${name} score OLD ${round}`, T, () => { expect(scoreOld(slidesFor(wOf(o))).length).toBeGreaterThan(1) })
    test(`PROBE ${name} score NEW ${round}`, T, () => { expect(scoreFor(slidesFor(wOf(o))).length).toBeGreaterThan(1) })
  }
  test(`PROBE open only ${round}`, T, async ($: any, on: any) => { await opened($, on, { awk: { ...READS, stdout: LONE } }) })
  test(`PROBE open + 2160 writes ${round}`, T, async ($: any, on: any) => { await opened($, on, { awk: { ...READS, stdout: LONE } }); for (let i = 0; i < 2160; i += 1) await $.fs.write(`/tmp/x/f${i}.svg`, 'x'.repeat(9000)) })
  test(`PROBE open + 2160 writes at once ${round}`, T, async ($: any, on: any) => { await opened($, on, { awk: { ...READS, stdout: LONE } }); for (let b = 0; b < 18; b += 1) await Promise.all(Array.from({ length: 120 }, (_, i) => $.fs.write(`/tmp/x/f${b * 120 + i}.svg`, 'x'.repeat(9000)))) })
}

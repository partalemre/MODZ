// The figures the board draws for agents at work: the same crabs MODZ shows in Claude Code, one per job, and the
// two outside workers. A page on disk cannot import the mod that draws them, so this writes them out once as
// mods/projects/page/figures.js; mods/projects/tests/figures.test.ts fails when that file no longer matches.
//   bun tools/board/figures.ts
import { CRAB_CSS, crab } from '../../mods/savvy-progress/hooks/crabs'
import type { CrabRect } from '../../mods/savvy-progress/hooks/crabs'
import { dressOf } from '../../mods/savvy-progress/hooks/dress'
import { outsideRects } from '../../mods/savvy-progress/hooks/outside-figure'

// The jobs project-trade.js can name (its PT_WORDS, and `cook` for work no word names).
export const TRADES = ['guard', 'review', 'test', 'design', 'web', 'ship', 'radio', 'lead', 'plan', 'write', 'search', 'scout', 'read', 'run', 'build', 'cook'] as const
const OUTSIDE = ['chatgpt', 'gemini'] as const
// A crab's 30 × 28 grid at the scale crabs.ts draws it, with room for what it holds up.
const BOX = '0 0 34 32'

const svg = (inner: string): string => `<svg class="fig" viewBox="${BOX}" aria-hidden="true">${inner}</svg>`

// An outside worker comes as boxes; they are grouped as crabs.ts groups a crab's, so the same CSS moves its sign.
function fromRects(rects: readonly CrabRect[]): string {
  const groups = new Map<string, string[]>()
  for (const [x, y, w, h, c, cls] of rects) groups.set(cls, [...(groups.get(cls) ?? []), `<path fill="${c}" d="M${x} ${y}h${w}v${h}h-${w}z"/>`])
  const group = (cls: string): string => `<g class="${cls}">${(groups.get(cls) ?? []).join('')}</g>`
  const props = [...groups.keys()].filter(cls => !['bd', 'la', 'lb'].includes(cls))
  const body = `<g class="bd">${(groups.get('bd') ?? []).join('')}${props.map(group).join('')}</g>`

  return `<g transform="scale(1.1)" shape-rendering="crispEdges"><g class="c-other act">${body}${group('la')}${group('lb')}</g></g>`
}

export type Figures = { css: string; trade: Record<string, string>; main: string; outside: Record<string, string> }

export function figures(): Figures {
  const worker = (trade?: string): string => svg(crab(0, 0, { ...dressOf({ type: 'general-purpose', trade }), isBusy: true }))

  return {
    css: CRAB_CSS.replace(/^<style>|<\/style>$/g, ''),
    trade: Object.fromEntries(TRADES.map(trade => [trade, worker(trade)])),
    main: worker(),
    outside: Object.fromEntries(OUTSIDE.map(who => [who, svg(fromRects(outsideRects(who, { id: who, isDone: false })))])),
  }
}

export const figuresFile = (): string =>
  `// Written by tools/board/figures.ts from the crabs MODZ draws in Claude Code; do not edit by hand.\nglobalThis.BOARD_FIGURES = ${JSON.stringify(figures())}\n`

if (import.meta.main) {
  const target = new URL('../../mods/projects/page/figures.js', import.meta.url).pathname
  await Bun.write(target, figuresFile())
  console.log(`${target} (${figuresFile().length} characters)`)
}

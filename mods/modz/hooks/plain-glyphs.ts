// The step icons' own cells: each kind of work as a small two-tone object on a 7×7 grid of 2 px cells. `X` is the
// kind's colour, `o` the same colour at a softer tone, so an icon reads as a coloured thing and not a grey stamp
// (rule C, 2026-12-06). Separate from kit/pixels.ts's glyphs, which the hub draws in one tone.
import type { Kind } from './kit/plain'

// What the step under way plays while it works (rule D): each a picture of the work itself.
// scan: a light runs down the page · write: the line under the pencil is written · caret: the cursor blinks ·
// sweep: the lens circles · spin: a band turns round the globe · ticks: the marks appear one by one ·
// list: the points light in order · twinkle: the small stars flicker · breathe: the whole mark breathes slowly.
export type Work = 'scan' | 'write' | 'caret' | 'sweep' | 'spin' | 'ticks' | 'list' | 'twinkle' | 'breathe'

export type StepGlyph = { grid: readonly string[]; work: Work }

export const STEP_GLYPHS: Record<Kind, StepGlyph> = {
  read: { work: 'scan', grid: ['oooooX.', 'oooooXX', 'ooooooo', 'oXXXXoo', 'ooooooo', 'oXXXXXo', 'ooooooo'] },
  edit: { work: 'write', grid: ['.....XX', '....oXX', '...ooo.', '..ooo..', '.Xoo...', 'XX.....', 'X.oooo.'] },
  run: { work: 'caret', grid: ['XXXXXXX', 'ooooooo', 'oXooooo', 'ooXoooo', 'oXoXXXo', 'ooooooo'] },
  search: { work: 'sweep', grid: ['.XXX...', 'XoooX..', 'XoooX..', 'XoooX..', '.XXXX..', '....XX.', '.....XX'] },
  web: { work: 'spin', grid: ['..XXX..', '.XoXoX.', 'XooXooX', 'XXXXXXX', 'XooXooX', '.XoXoX.', '..XXX..'] },
  test: { work: 'ticks', grid: ['ooooooo', 'ooooooX', 'oXoooXo', 'ooXoXoo', '.ooXoo.', '..ooo..', '...o...'] },
  save: { work: 'breathe', grid: ['XXXXX', 'ooooo', 'ooooo', 'ooooo', 'ooooo', 'oo.oo', 'o...o'] },
  github: { work: 'breathe', grid: ['X....X.', 'o....o.', 'o....o.', 'o...o..', 'oooo...', 'o......', 'X......'] },
  install: { work: 'breathe', grid: ['oooXooo', 'oooXooo', 'oXoXoXo', 'ooXXXoo', 'oooXooo', 'ooooooo', 'XXXXXXX'] },
  delete: { work: 'breathe', grid: ['..XXX..', 'XXXXXXX', '.......', '.oXoXo.', '.oXoXo.', '.oXoXo.', '.ooooo.'] },
  agent: { work: 'twinkle', grid: ['o..X...', '...X..o', '..XXX..', 'XXXXXXX', '..XXX..', 'o..X...', '...X..o'] },
  wait: { work: 'breathe', grid: ['..ooo..', '.ooXoo.', 'oooXooo', 'oooXXXo', 'ooooooo', '.ooooo.', '..ooo..'] },
  ask: { work: 'breathe', grid: ['...X...', '..ooo..', '.ooooo.', '.ooooo.', 'ooooooo', 'XXXXXXX', '...X...'] },
  plan: { work: 'list', grid: ['X.ooooo', '.......', 'X.oooo.', '.......', 'X.ooooo', '.......', 'X.ooo..'] },
  service: { work: 'breathe', grid: ['.X.X.', '.X.X.', 'XXXXX', 'ooooo', '.ooo.', '..X..', '..X..'] },
}

// The tick a finished step draws once over its picture, cell by cell from the short arm to the long one.
export const TICK: readonly string[] = ['......X', '.....XX', 'X...XX.', 'XX.XX..', '.XXX...', '..X....']

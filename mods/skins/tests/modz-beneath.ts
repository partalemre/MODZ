import { MODZ_ROWS } from './modz-rows'

// modz's real plain-words drawing under a tool row (modz-rows.ts), with the output's first line added.
const RESULT = { type: 'Text', props: { dimColor: true }, children: ['12 passed'] }

export function modzRow(id: string): unknown {
  const drawn = MODZ_ROWS[id]

  return drawn === undefined ? { type: 'engine', ref: 7 } : { ...drawn, children: [...drawn.children, RESULT] }
}

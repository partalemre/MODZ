// The catalog pane's Svg: the head and a group's label, set as the hub is: no tiles, no pills. The mods' rows are
// words, not drawings (pane.tsx desktopRow).
import { textWidth } from './kit/svg-metrics'
import type { Group } from './meta'
import { entering, MOTION_CSS } from './kit/motion'
import type { Cue } from './kit/motion'
import { svgDoc } from './theme'
import type { RoleName, Theme } from './theme'
import { catalogWords } from './words'

export type Drawing = { source: string; alt: string; height: number }

// A catalog drawing's cue as the catalog opens (motion.ts); absent, it is drawn still.
const settled = (spec: { width: number; height: number; theme: Theme; body: string; cue?: Cue }) =>
  spec.cue === undefined
    ? svgDoc(spec)
    : svgDoc({ width: spec.width, height: spec.height, theme: spec.theme, body: entering(spec.body, spec.cue), css: MOTION_CSS })

const HEAD = 44
const GROUP = 28
const TEXT_X = 16
const GAP = 6

export function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

const MONO_EM = 0.6
const META_SIZE = 11.5
const WEIGHT_BODY = 500

// Measured SF Pro advances (the kit's table), so a badge sits right after the name it follows.
export function measure(text: string, size: number, weight = WEIGHT_BODY): number {
  return textWidth(text, size, weight)
}

const monoMeasure = (text: string, size: number): number => [...text].length * size * MONO_EM

export function fit(text: string, width: number, font: { size: number; weight?: number }): string {
  const { size, weight = WEIGHT_BODY } = font
  if (measure(text, size, weight) <= width) return text
  const chars = [...text]
  while (chars.length > 1 && measure(`${chars.join('').trimEnd()}…`, size, weight) > width) chars.pop()

  return `${chars.join('').trimEnd()}…`
}

// The head: how many mods and whether all are on, the health at the right. The pane's tab already says "Mods".
export function headSvg(spec: { width: number; theme: Theme; title: string; meta: string; metaRole: RoleName | null; cue?: Cue }): Drawing {
  const meta = spec.meta === '' ? '' : `<text x="${spec.width - TEXT_X}" y="28" text-anchor="end" style="font-size:${META_SIZE}px" class="num ${spec.metaRole === null ? 'lo' : `fg-${spec.metaRole}`}">${esc(spec.meta)}</text>`
  // The meta is set in the mono (.num), so its room is measured in the mono.
  const title = fit(spec.title, spec.width - TEXT_X * 2 - monoMeasure(spec.meta, META_SIZE) - GAP * 2, { size: 16, weight: 600 })
  const body = `<text x="${TEXT_X}" y="28" style="font-size:16px;font-weight:600" class="hi">${esc(title)}</text>${meta}`

  return { source: settled({ width: spec.width, height: HEAD, theme: spec.theme, body, cue: spec.cue }), alt: `${catalogWords().allMods}: ${spec.title}${spec.meta === '' ? '' : ` · ${spec.meta}`}`, height: HEAD }
}

// A section's label: sentence case, quiet ink, its count at the right.
export function labelSvg(spec: { width: number; theme: Theme; label: string; count: number; cue?: Cue }): Drawing {
  const { label } = spec
  const count = catalogWords().mods(spec.count)
  const body = `<text x="${TEXT_X}" y="${GROUP - 8}" style="font-size:11px;font-weight:600" class="lo">${esc(label)}</text><text x="${spec.width - TEXT_X}" y="${GROUP - 8}" text-anchor="end" style="font-size:11px" class="num lo">${esc(count)}</text>`

  return { source: settled({ width: spec.width, height: GROUP, theme: spec.theme, body, cue: spec.cue }), alt: `${label}: ${count}`, height: GROUP }
}

export const groupSvg = (spec: { width: number; theme: Theme; group: Group; count: number; cue?: Cue }): Drawing =>
  labelSvg({ ...spec, label: catalogWords().groups[spec.group] })

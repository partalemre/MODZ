import { CRAB_CSS } from './crabs'

// Tidemark v4 (DESIGN.md §2): every colour the drawings use, light first and dark under the media query, in one
// place. Drawings name classes, never hex. Neutrals are alpha inks (black on light, white on dark) so they take the
// hue of the app's ground (rule B); role fgs stay hex, their tint and line are the fg at a low alpha.

export const FONT = "-apple-system,BlinkMacSystemFont,'SF Pro Text',Inter,system-ui,sans-serif"
export const MONO = "ui-monospace,'SF Mono',Menlo,monospace"

type Pair = readonly [light: string, dark: string]

const ink = (light: number, dark: number): Pair => [`rgba(0,0,0,${light})`, `rgba(255,255,255,${dark})`]

const HI = ink(0.9, 0.92)
const MID = ink(0.68, 0.72)
const LO = ink(0.56, 0.52)
const TRACK = ink(0.08, 0.1)

const NEUTRALS: Record<string, Pair> = {
  t: HI,
  s: MID,
  m: LO,
  k: TRACK,
  card: ink(0.04, 0.05),
  chip: ink(0.04, 0.05),
}

const STROKES: Record<string, Pair> = {
  ln: ink(0.14, 0.14),
  'i-m': LO,
  'i-s': MID,
  rk: TRACK,
}

const HEX_RADIX = 16
const TINT: Pair = ['0.1', '0.16']
const LINE: Pair = ['0.32', '0.36']

const alphaOf = (hex: string, alpha: string): string =>
  `rgba(${[1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), HEX_RADIX)).join(',')},${alpha})`

const role = (light: string, dark: string): { fg: Pair; tint: Pair; line: Pair } => ({
  fg: [light, dark],
  tint: [alphaOf(light, TINT[0]), alphaOf(dark, TINT[1])],
  line: [alphaOf(light, LINE[0]), alphaOf(dark, LINE[1])],
})

// Role colours: `f-<role>` the fill (fg), `b-<role>` its tint, `l-<role>` its line as a stroke,
// `i-<role>` the fg as a stroke for line icons.
const ROLES: Record<string, { fg: Pair; tint: Pair; line: Pair }> = {
  read: role('#23629C', '#7FB6E8'),
  edit: role('#9C4423', '#E58A5F'),
  plan: role('#A2317B', '#E07BC0'),
  run: role('#6243C4', '#B19CF3'),
  search: role('#10696E', '#5CC8C2'),
  ok: role('#1F6C42', '#6FC593'),
  warn: role('#7F5800', '#E9B949'),
  danger: role('#B32336', '#F2727F'),
}

const rulesOf = (side: 0 | 1): string => {
  const fills = Object.entries(NEUTRALS).map(([cls, pair]) => `.${cls}{fill:${pair[side]}}`)
  const strokes = Object.entries(STROKES).map(([cls, pair]) => `.${cls}{stroke:${pair[side]}}`)
  const roles = Object.entries(ROLES).map(([role, c]) => `.f-${role}{fill:${c.fg[side]}}.b-${role}{fill:${c.tint[side]}}.l-${role}{stroke:${c.line[side]}}.i-${role}{stroke:${c.fg[side]}}`)
  return [...fills, ...strokes, ...roles].join('')
}

export const TIDEMARK_CSS = `<style>
${rulesOf(0)}
@media (prefers-color-scheme: dark){${rulesOf(1)}}
.live{animation:p 1.8s steps(9,end) infinite}@keyframes p{50%{opacity:.35}}
.chev{transition:transform .16s cubic-bezier(.2,.8,.2,1)}svg:hover .chev{transform:translateX(2px)}
@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}
</style>`

export const paneSvg = (W: number, H: number, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${TIDEMARK_CSS}${CRAB_CSS}${body}</svg>`

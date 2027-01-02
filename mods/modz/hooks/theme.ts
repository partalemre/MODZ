// The Tidemark tokens (DESIGN.md §2) in one place, for the Svgs. Box/Text take theme keys, not these.
// An Svg cannot read the theme, so each carries both schemes' ink and picks by class or system appearance.

export type Theme = 'light' | 'dark' | 'auto'

export type RoleName = 'read' | 'edit' | 'run' | 'search' | 'ok' | 'warn' | 'danger' | 'plan'

export type Role = { fg: string; tint: string; line: string }

export type Palette = {
  sheet: string
  card: string
  inset: string
  line: string
  strong: string
  track: string
  hi: string
  mid: string
  lo: string
  roles: Record<RoleName, Role>
}

const HEX_RADIX = 16

const alphaOf = (hex: string, alpha: number): string =>
  `rgba(${[1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), HEX_RADIX)).join(',')},${alpha})`

// Role fgs per scheme; tint and line are the fg at a low alpha, so they sit on any ground (DESIGN.md §2, rule B).
const ROLE_FG: Record<RoleName, readonly [dark: string, light: string]> = {
  read: ['#7FB6E8', '#23629C'],
  edit: ['#E58A5F', '#9C4423'],
  run: ['#B19CF3', '#6243C4'],
  search: ['#5CC8C2', '#10696E'],
  ok: ['#6FC593', '#1F6C42'],
  warn: ['#E9B949', '#7F5800'],
  danger: ['#F2727F', '#B32336'],
  plan: ['#E07BC0', '#A2317B'],
}

type Inks = { base: string; tint: number; line: number; alphas: Record<Exclude<keyof Palette, 'roles'>, number> }

// Neutrals are alpha inks: white on dark, black on light, so they take the hue of whatever ground is behind them.
function paletteOf(isLight: boolean, inks: Inks): Palette {
  const n = Object.fromEntries(Object.entries(inks.alphas).map(([key, alpha]) => [key, `rgba(${inks.base},${alpha})`]))
  const roles = Object.fromEntries(Object.entries(ROLE_FG).map(([name, pair]) => {
    const fg = pair[isLight ? 1 : 0]
    return [name, { fg, tint: alphaOf(fg, inks.tint), line: alphaOf(fg, inks.line) }]
  }))

  return { ...n, roles } as Palette
}

export const DARK: Palette = paletteOf(false, {
  base: '255,255,255', tint: 0.16, line: 0.36,
  alphas: { sheet: 0, card: 0.05, inset: 0.05, line: 0.14, strong: 0.24, track: 0.1, hi: 0.92, mid: 0.72, lo: 0.52 },
})

export const LIGHT: Palette = paletteOf(true, {
  base: '0,0,0', tint: 0.1, line: 0.32,
  alphas: { sheet: 0, card: 0.04, inset: 0.04, line: 0.14, strong: 0.22, track: 0.08, hi: 0.9, mid: 0.68, lo: 0.56 },
})

// Breathing marks a live thing; DESIGN.md §5 allows one loop per surface, and it settles when work stops.
export const MOTION_CSS = '.breathe{animation:breathe 1.8s steps(9,end) infinite}@keyframes breathe{50%{opacity:.45}}'
export const REDUCED = '@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}'

// An interactive Svg is drawn in a frame of its own; a frame whose colour scheme differs from the page's is painted
// on an opaque sheet, so the drawing says its scheme (a style in an inline svg reaches the frame's root too).
export const SCHEME: Record<Theme, string> = { light: 'light', dark: 'dark', auto: 'light dark' }

// Claude Code's theme names say light or dark; anything else follows the system in the Svg.
export function themeOf(value: unknown): Theme {
  const name = String(value ?? '').toLowerCase()
  if (name.includes('light')) return 'light'

  return name.includes('dark') ? 'dark' : 'auto'
}

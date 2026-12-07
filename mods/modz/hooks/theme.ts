// The Tidemark tokens (DESIGN.md §2) in one place: CSS variables for every Svg. Box/Text take theme keys, not these.
// An Svg cannot read the theme, so each carries both palettes and picks by class or system appearance.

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
  read: ['#7FB6E8', '#2464A0'],
  edit: ['#E58A5F', '#A94A26'],
  run: ['#B19CF3', '#6243C4'],
  search: ['#5CC8C2', '#12757A'],
  ok: ['#6FC593', '#1F6E43'],
  warn: ['#E9B949', '#8A6000'],
  danger: ['#F2727F', '#C0263A'],
  plan: ['#E07BC0', '#A8337F'],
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
  alphas: { sheet: 0, card: 0.04, inset: 0.04, line: 0.14, strong: 0.22, track: 0.08, hi: 0.9, mid: 0.68, lo: 0.52 },
})

export const ROLE_NAMES: RoleName[] = ['read', 'edit', 'run', 'search', 'ok', 'warn', 'danger', 'plan']

export const FONT = `-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, system-ui, sans-serif`
export const MONO = `ui-monospace, 'SF Mono', Menlo, monospace`

function varsOf(palette: Palette): string {
  const base = ['sheet', 'card', 'inset', 'line', 'strong', 'track', 'hi', 'mid', 'lo'] as const
  const neutral = base.map(key => `--${key}:${palette[key]}`)
  const roles = ROLE_NAMES.flatMap(name => {
    const role = palette.roles[name]

    return [`--${name}:${role.fg}`, `--${name}-t:${role.tint}`, `--${name}-l:${role.line}`]
  })

  return [...neutral, ...roles].join(';')
}

function roleClasses(): string {
  return ROLE_NAMES.map(name => `.fg-${name}{fill:var(--${name})}.bg-${name}{fill:var(--${name}-t)}.st-${name}{stroke:var(--${name})}.ln-${name}{stroke:var(--${name}-l)}`).join('')
}

const TYPE_CSS = [
  `text{font-family:${FONT}}`,
  `.num{font-family:${MONO};font-variant-numeric:tabular-nums}`,
  '.hi{fill:var(--hi)}.mid{fill:var(--mid)}.lo{fill:var(--lo)}',
  '.eb{font-size:10.5px;font-weight:700;letter-spacing:.1em}',
  '.hl{font-size:17px;font-weight:620}.ti{font-size:13px;font-weight:600}',
  '.lb{font-size:12px;font-weight:500}.mi{font-size:10.5px;font-weight:500}.dp{font-size:24px;font-weight:650}',
  '.card{fill:var(--card)}.inset{fill:var(--inset)}.track{fill:var(--track)}.line{stroke:var(--line)}.strong{stroke:var(--strong)}',
  '.f-line{fill:var(--line)}.f-strong{fill:var(--strong)}.f-mid{fill:var(--mid)}',
].join('')

// Breathing marks a live thing; DESIGN.md §5 allows one loop per surface, and it settles when work stops.
export const MOTION_CSS = '.breathe{animation:breathe 1.8s ease-in-out infinite}@keyframes breathe{50%{opacity:.45}}'
export const REDUCED = '@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}'

export function styleOf(): string {
  const dark = varsOf(DARK)

  return `<style>svg{${varsOf(LIGHT)}}svg.t-dark{${dark}}@media (prefers-color-scheme: dark){svg.t-auto{${dark}}}${TYPE_CSS}${roleClasses()}${MOTION_CSS}${REDUCED}</style>`
}

// `css` is a drawing's own rules beside the shared ones (the hub's motion); the reduced-motion rule still wins.
export type SvgDoc = { width: number; height: number; theme: Theme; body: string; css?: string }

// An interactive Svg is drawn in a frame of its own; a frame whose colour scheme differs from the page's is painted
// on an opaque sheet, so the drawing says its scheme (a style in an inline svg reaches the frame's root too).
export const SCHEME: Record<Theme, string> = { light: 'light', dark: 'dark', auto: 'light dark' }

export function svgDoc(doc: SvgDoc): string {
  const width = Math.round(doc.width)
  const scheme = `:root{color-scheme:${SCHEME[doc.theme]}}`

  return `<svg xmlns="http://www.w3.org/2000/svg" class="t-${doc.theme}" width="${width}" height="${doc.height}" viewBox="0 0 ${width} ${doc.height}">${styleOf()}<style>${scheme}${doc.css ?? ''}</style>${doc.body}</svg>`
}

// Claude Code's theme names say light or dark; anything else follows the system in the Svg.
export function themeOf(value: unknown): Theme {
  const name = String(value ?? '').toLowerCase()
  if (name.includes('light')) return 'light'

  return name.includes('dark') ? 'dark' : 'auto'
}

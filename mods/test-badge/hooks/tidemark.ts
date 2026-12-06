// Tidemark tokens (DESIGN.md §2) in one file, so the shared kit can replace it as a whole.
// Svg reads them as CSS variables of the root's theme class; Box and Text read them through
// `boxColor`, which falls back to the host's theme keys while the theme is not known.

export type Mode = 'dark' | 'light' | 'auto'
export type Role = 'tide' | 'kiln' | 'iris' | 'moss' | 'amber' | 'flare' | 'orchid'
// `on`: the one opaque ink, for a glyph sat on a role fill (a check's tick); kit/tokens.ts calls it onRole.
export type Neutral = 'card' | 'inset' | 'line' | 'strong' | 'track' | 'hi' | 'mid' | 'lo' | 'on'
export type Theme = { mode: Mode; isLight: boolean }

type Swatch = { fg: string; tint: string; line: string }
type Palette = Record<Neutral, string> & Record<Role, Swatch>

// `MODZ_THEME=light|dark` (read by each mod with a literal $.env.get) pins the theme;
// otherwise Svg follows the surface's color scheme.
export const AUTO: Theme = { mode: 'auto', isLight: false }

const NEUTRALS: Neutral[] = ['card', 'inset', 'line', 'strong', 'track', 'hi', 'mid', 'lo', 'on']
const ROLES: Role[] = ['tide', 'kiln', 'iris', 'moss', 'amber', 'flare', 'orchid']

// Rule B (v4 "Canlı"): neutrals are alpha inks (white on dark, black on light) and a role's tint and line are its
// fg at a low alpha, so every Svg takes on the hue of whatever ground the app paints. The values kit/tokens.ts uses.
const ROLE_FG: Record<Role, readonly [dark: string, light: string]> = {
  tide: ['#7FB6E8', '#2464A0'],
  kiln: ['#E58A5F', '#A94A26'],
  iris: ['#B19CF3', '#6243C4'],
  moss: ['#6FC593', '#1F6E43'],
  amber: ['#E9B949', '#8A6000'],
  flare: ['#F2727F', '#C0263A'],
  orchid: ['#E07BC0', '#A8337F'],
}
const HEX_RADIX = 16
const alphaOf = (hex: string, alpha: number): string =>
  `rgba(${[1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), HEX_RADIX)).join(',')},${alpha})`

function paletteOf(isLight: boolean): Palette {
  const ink = (alpha: number): string => (isLight ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha})`)
  const [tint, line] = isLight ? [0.1, 0.32] : [0.16, 0.36]
  const swatch = (role: Role): Swatch => {
    const fg = ROLE_FG[role][isLight ? 1 : 0]

    return { fg, tint: alphaOf(fg, tint), line: alphaOf(fg, line) }
  }
  const neutrals = isLight
    ? { on: '#FFFFFF', card: ink(0.04), inset: ink(0.04), line: ink(0.14), strong: ink(0.22), track: ink(0.08), hi: ink(0.9), mid: ink(0.68), lo: ink(0.52) }
    : { on: 'rgba(0,0,0,.84)', card: ink(0.05), inset: ink(0.05), line: ink(0.14), strong: ink(0.24), track: ink(0.1), hi: ink(0.92), mid: ink(0.72), lo: ink(0.52) }

  return { ...neutrals, ...(Object.fromEntries(ROLES.map(role => [role, swatch(role)])) as Record<Role, Swatch>) }
}

const DARK: Palette = paletteOf(false)
const LIGHT: Palette = paletteOf(true)

// The terminal's theme keys for each role (DESIGN.md §2, "Terminal eşlemesi").
export const THEME_KEY: Record<Role, string> = {
  tide: 'suggestion', kiln: 'claude', iris: 'permission', moss: 'success', amber: 'warning', flare: 'error', orchid: 'merged',
}

export function themeFrom(value: unknown): Theme {
  const name = typeof value === 'string' ? value.trim().toLowerCase() : ''
  if (name === 'light') return { mode: 'light', isLight: true }
  if (name === 'dark') return { mode: 'dark', isLight: false }

  return AUTO
}

const varsOf = (palette: Palette): string => [
  ...NEUTRALS.map(name => `--${name}:${palette[name]}`),
  ...ROLES.flatMap(role => [`--${role}:${palette[role].fg}`, `--${role}-t:${palette[role].tint}`, `--${role}-l:${palette[role].line}`]),
].join(';')

// Dark by default; a pinned light theme, or an unpinned one on a light surface, swaps the set.
export function themeCss(): string {
  return `svg,.t-dark{${varsOf(DARK)}}.t-light{${varsOf(LIGHT)}}@media (prefers-color-scheme: light){.t-auto{${varsOf(LIGHT)}}}`
}

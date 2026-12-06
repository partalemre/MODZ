// Tidemark tokens (DESIGN.md §2-3), both themes. Every colour the mod draws comes from here,
// so moving to the shared kit later is one import.

export type Role = 'read' | 'edit' | 'run' | 'ok' | 'warn' | 'danger' | 'plan'
export type Tone = { fg: string; tint: string; line: string }
export type Palette = {
  sheet: string
  card: string
  inset: string
  line: string
  lineStrong: string
  track: string
  hi: string
  mid: string
  lo: string
  role: Record<Role, Tone>
}

// Rule B (v4 "Canlı"): neutrals are alpha inks (white on dark, black on light) and a role's tint and line are its fg
// at a low alpha, so a picture takes on the hue of whatever ground the app paints. The values kit/tokens.ts uses.
const ROLE_FG: Record<Role, readonly [dark: string, light: string]> = {
  read: ['#7FB6E8', '#2464A0'],
  edit: ['#E58A5F', '#A94A26'],
  run: ['#B19CF3', '#6243C4'],
  ok: ['#6FC593', '#1F6E43'],
  warn: ['#E9B949', '#8A6000'],
  danger: ['#F2727F', '#C0263A'],
  plan: ['#E07BC0', '#A8337F'],
}
const HEX_RADIX = 16
const alphaOf = (hex: string, alpha: number): string =>
  `rgba(${[1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), HEX_RADIX)).join(',')},${alpha})`

function paletteOf(isLight: boolean): Palette {
  const ink = (alpha: number): string => (isLight ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha})`)
  const [tint, line] = isLight ? [0.1, 0.32] : [0.16, 0.36]
  const role = Object.fromEntries((Object.keys(ROLE_FG) as Role[]).map(name => {
    const fg = ROLE_FG[name][isLight ? 1 : 0]

    return [name, { fg, tint: alphaOf(fg, tint), line: alphaOf(fg, line) }]
  })) as Record<Role, Tone>
  const neutrals = isLight
    ? { sheet: ink(0), card: ink(0.04), inset: ink(0.04), line: ink(0.14), lineStrong: ink(0.22), track: ink(0.08), hi: ink(0.9), mid: ink(0.68), lo: ink(0.52) }
    : { sheet: ink(0), card: ink(0.05), inset: ink(0.05), line: ink(0.14), lineStrong: ink(0.24), track: ink(0.1), hi: ink(0.92), mid: ink(0.72), lo: ink(0.52) }

  return { ...neutrals, role }
}

const DARK: Palette = paletteOf(false)
const LIGHT: Palette = paletteOf(true)

export const palette = (isLight: boolean): Palette => (isLight ? LIGHT : DARK)

/** The terminal's theme keys for each role (DESIGN.md §2). */
export const TERMINAL: Record<Role, string> = {
  read: 'suggestion', edit: 'claude', run: 'permission', ok: 'success', warn: 'warning', danger: 'error', plan: 'merged',
}

/** Claude Code's theme names say light in them: `light`, `light-daltonized`, ... */
export const isLightTheme = (value: unknown): boolean => typeof value === 'string' && value.startsWith('light')

export const FONT = `-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, system-ui, sans-serif`
export const MONO = `ui-monospace, 'SF Mono', Menlo, monospace`

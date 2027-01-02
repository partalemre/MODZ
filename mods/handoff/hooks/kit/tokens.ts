// MODZ kit (Tidemark) — source of truth is kit/ in the MODZ repo; bin/kit-sync copies it
// into each mod's hooks/kit/. Edit there, never in a copy. Pure: no `$`, no state.
import { motionRules } from './motion'

// ---------------------------------------------------------------------------
// Palettes: DESIGN.md §2 (v4 "Canlı"), both schemes. Neutrals are alpha inks (white on dark, black on light): an Svg
// cannot read the app theme, so its greys take on the hue of whatever ground is behind them (rule B). Role fgs stay
// hex, saturated enough for any ground; their tint and line are the fg at a low alpha for the same reason.

export const ROLES = ['read', 'edit', 'run', 'search', 'ok', 'warn', 'danger', 'plan'] as const
export type Role = (typeof ROLES)[number]
export type RoleColors = { fg: string; tint: string; line: string }

// `onRole`: the one opaque ink, for a digit or glyph sat on a role fill (the current step's number).
export type Neutrals = {
  sheet: string
  card: string
  inset: string
  line: string
  lineStrong: string
  track: string
  hi: string
  mid: string
  lo: string
  onRole: string
}

export type Palette = Neutrals & { roles: Record<Role, RoleColors> }

type Alphas = Record<Exclude<keyof Neutrals, 'onRole'>, number> & { tint: number; roleLine: number }

const DARK_ALPHA: Alphas = { sheet: 0, card: 0.05, inset: 0.05, line: 0.14, lineStrong: 0.24, track: 0.1, hi: 0.92, mid: 0.72, lo: 0.52, tint: 0.16, roleLine: 0.36 }
const LIGHT_ALPHA: Alphas = { sheet: 0, card: 0.04, inset: 0.04, line: 0.14, lineStrong: 0.22, track: 0.08, hi: 0.9, mid: 0.68, lo: 0.56, tint: 0.1, roleLine: 0.32 }

const HEX_RADIX = 16

// `#RRGGBB` at `alpha` as an rgba() string.
export function alphaOf(hex: string, alpha: number): string {
  const channels = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), HEX_RADIX))

  return `rgba(${channels.join(',')},${alpha})`
}

const ROLE_FG: Record<Role, readonly [dark: string, light: string]> = {
  read: ['#7FB6E8', '#23629C'],
  edit: ['#E58A5F', '#9C4423'],
  run: ['#B19CF3', '#6243C4'],
  search: ['#5CC8C2', '#10696E'],
  ok: ['#6FC593', '#1F6C42'],
  warn: ['#E9B949', '#7F5800'],
  danger: ['#F2727F', '#B32336'],
  plan: ['#E07BC0', '#A2317B'],
}

function paletteOf(isLight: boolean): Palette {
  const a = isLight ? LIGHT_ALPHA : DARK_ALPHA
  const ink = (alpha: number): string => (isLight ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha})`)
  const roles = Object.fromEntries(
    ROLES.map(name => {
      const fg = ROLE_FG[name][isLight ? 1 : 0]
      return [name, { fg, tint: alphaOf(fg, a.tint), line: alphaOf(fg, a.roleLine) }]
    }),
  ) as Record<Role, RoleColors>

  return {
    sheet: ink(a.sheet),
    card: ink(a.card),
    inset: ink(a.inset),
    line: ink(a.line),
    lineStrong: ink(a.lineStrong),
    track: ink(a.track),
    hi: ink(a.hi),
    mid: ink(a.mid),
    lo: ink(a.lo),
    onRole: isLight ? '#FFFFFF' : 'rgba(0,0,0,.84)',
    roles,
  }
}

export const DARK: Palette = paletteOf(false)
export const LIGHT: Palette = paletteOf(true)

export const palette = (isLight: boolean): Palette => (isLight ? LIGHT : DARK)

// ---------------------------------------------------------------------------
// File-type badges: soft, one colour per kind; the activity colour (read/edit) wins on a row.

export type FileKind = 'code' | 'py' | 'doc' | 'data' | 'pdf' | 'img' | 'misc'
export type BadgeColors = { fg: string; tint: string }

const KIND_ROLE: Record<FileKind, Role | null> = {
  code: 'warn',
  py: 'read',
  doc: null,
  data: 'ok',
  pdf: 'danger',
  img: 'plan',
  misc: null,
}

// Kinds with no role of their own: md/txt are a pale Iris, sh/git and the unknown are text.mid on the track.
const OWN_BADGES: Record<'doc' | 'misc', { dark: BadgeColors; light: BadgeColors }> = {
  doc: { dark: { fg: '#B8AADA', tint: alphaOf('#B8AADA', DARK_ALPHA.tint) }, light: { fg: '#5A4691', tint: alphaOf('#5A4691', LIGHT_ALPHA.tint) } },
  misc: { dark: { fg: DARK.mid, tint: DARK.track }, light: { fg: LIGHT.mid, tint: LIGHT.track } },
}

const EXT_KIND: Record<string, FileKind> = {
  ts: 'code', tsx: 'code', js: 'code', jsx: 'code', mjs: 'code', cjs: 'code', mts: 'code', cts: 'code',
  py: 'py', pyi: 'py',
  md: 'doc', mdx: 'doc', txt: 'doc', rst: 'doc',
  json: 'data', csv: 'data', yaml: 'data', yml: 'data', toml: 'data', xml: 'data',
  pdf: 'pdf',
  png: 'img', jpg: 'img', jpeg: 'img', gif: 'img', svg: 'img', webp: 'img', ico: 'img',
}

const EXT_LABEL: Record<string, string> = { json: '{}', yaml: 'YML', jpeg: 'JPG' }
const BADGE_CHARS = 3

export type FileType = { kind: FileKind; label: string }

// `src/api/client.ts` → code "TS"; `.gitignore` → misc "GIT"; `Makefile` → misc "MAK".
export function fileType(name: string): FileType {
  const base = name.split('/').pop() ?? name
  const dot = base.lastIndexOf('.')
  const ext = (dot >= 0 ? base.slice(dot + 1) : base).toLowerCase()
  const isGit = base.toLowerCase().startsWith('.git')
  const kind = isGit ? 'misc' : EXT_KIND[ext] ?? 'misc'
  const label = isGit ? 'GIT' : EXT_LABEL[ext] ?? [...ext].slice(0, BADGE_CHARS).join('').toUpperCase()

  return { kind, label: label || '·' }
}

export function badgeColors(kind: FileKind, isLight: boolean): BadgeColors {
  const owner = KIND_ROLE[kind]

  if (owner !== null) {
    const { fg, tint } = palette(isLight).roles[owner]
    return { fg, tint }
  }

  return OWN_BADGES[kind === 'doc' ? 'doc' : 'misc'][isLight ? 'light' : 'dark']
}

// The CSS variable names a badge paints with inside an Svg (see svgStyle).
export function badgePaints(kind: FileKind): { fg: string; tint: string } {
  const owner = KIND_ROLE[kind]
  const name = owner ?? `file-${kind === 'doc' ? 'doc' : 'misc'}`

  return { fg: name, tint: `${name}-tint` }
}

// ---------------------------------------------------------------------------
// Text and Button: theme keys, never hex (DESIGN.md §0.1, rule A). Neutral words are bold (strong), the default ink
// (normal) or `dimColor` (quiet); accents are these keys; diff previews take the `diff…` keys.

export type ThemeKey =
  | 'suggestion' | 'claude' | 'permission' | 'success' | 'warning' | 'error' | 'merged' | 'subtle'
  | 'diffAdded' | 'diffRemoved' | 'diffAddedDimmed' | 'diffRemovedDimmed' | 'diffAddedWord' | 'diffRemovedWord'

export const ROLE_KEY: Record<Role, ThemeKey> = {
  read: 'suggestion',
  edit: 'claude',
  run: 'permission',
  search: 'suggestion',
  ok: 'success',
  warn: 'warning',
  danger: 'error',
  plan: 'merged',
}

export const LINE_KEY: ThemeKey = 'subtle'

// ---------------------------------------------------------------------------
// Motion (DESIGN.md §5).

export const MOTION = {
  quickMs: 120,
  stateMs: 200,
  travelMs: 320,
  ease: 'cubic-bezier(.2,.8,.2,1)',
  breatheS: 1.8,
  shimmerS: 1.4,
  breatheLow: 0.45,
} as const

// ---------------------------------------------------------------------------
// Svg style: every colour as a CSS variable for both schemes, a fill (`f-*`) and stroke
// (`s-*`) class per variable, the two loops, and the reduced-motion rule last.

const kebab = (name: string): string => name.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`)

export function paintVars(isLight: boolean): Record<string, string> {
  const p = palette(isLight)
  const vars: Record<string, string> = {}
  const { roles, ...neutrals } = p

  for (const [name, hex] of Object.entries(neutrals)) vars[kebab(name)] = hex
  for (const name of ROLES) {
    vars[name] = roles[name].fg
    vars[`${name}-tint`] = roles[name].tint
    vars[`${name}-line`] = roles[name].line
  }
  for (const kind of ['doc', 'misc'] as const) {
    const own = OWN_BADGES[kind][isLight ? 'light' : 'dark']
    vars[`file-${kind}`] = own.fg
    vars[`file-${kind}-tint`] = own.tint
  }

  return vars
}

export const PAINTS = Object.keys(paintVars(false))

// A loop changes its picture ten times a second at most (DESIGN.md §5): on "ease" or "linear" it has the app put the
// whole window together again at every frame, 60 or 120 times a second, for one dot.
const BEATS_A_SECOND = 10
const beats = (seconds: number): number => Math.round(seconds * BEATS_A_SECOND)
const LOOPS: Record<string, string> = {
  breathe: `@keyframes breathe{50%{opacity:${MOTION.breatheLow}}}.breathe{animation:breathe ${MOTION.breatheS}s steps(${beats(MOTION.breatheS / 2)},end) infinite}`,
  shimmer: `@keyframes shimmer{0%,100%{opacity:1}50%{opacity:.4}}.shimmer{animation:shimmer ${MOTION.shimmerS}s steps(${beats(MOTION.shimmerS / 2)},end) infinite}`,
}

export const FONT = `-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, 'Segoe UI', system-ui, sans-serif`
export const MONO = `ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Consolas, monospace`

const REDUCED = '@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}'

const varBlock = (vars: Record<string, string>, names: readonly string[]): string =>
  `svg{${names.map(name => `--${name}:${vars[name]}`).join(';')}}`

// The <style> body for an Svg. Given the markup it styles, only the paints it names are
// written, so a small pill does not carry the whole palette.
export function svgStyle(body?: string): string {
  const used = body === undefined ? PAINTS : PAINTS.filter(name => new RegExp(`[fs]-${name}\\b(?!-)`).test(body))
  const rules = used.map(name => `.f-${name}{fill:var(--${name})}.s-${name}{stroke:var(--${name})}`).join('')
  const loops = Object.keys(LOOPS)
    .filter(name => body === undefined || body.includes(name))
    .map(name => LOOPS[name])
    .join('')

  return [
    varBlock(paintVars(false), used),
    `@media (prefers-color-scheme: light){${varBlock(paintVars(true), used)}}`,
    `text{font-family:${FONT}}.mono{font-family:${MONO};font-variant-numeric:tabular-nums}`,
    rules,
    loops,
    body === undefined ? '' : motionRules(body),
    REDUCED,
  ].join('')
}

// ---------------------------------------------------------------------------
// Light or dark, for Box/Text hex. Adapted from skins' light.ts (mods/skins/hooks/light.ts,
// MODZ): an override (`MODZ_THEME`) wins, then a theme name that says light or dark, then
// for `auto` the terminal's COLORFGBG, then the system's appearance. Dark when nothing says.

export type ThemeHints = {
  override?: string
  theme?: unknown
  colorfgbg?: string
  systemDark?: boolean
}

const LIGHT_ANSI_BACKGROUNDS = [7, 15]

const named = (value: unknown): boolean | undefined => {
  const name = typeof value === 'string' ? value.trim().toLowerCase() : ''

  if (name.includes('light')) return true

  return name.includes('dark') ? false : undefined
}

const terminalLight = (colorfgbg: string | undefined): boolean | undefined => {
  const background = Number(colorfgbg?.split(';').at(-1))

  return colorfgbg === undefined || Number.isNaN(background) ? undefined : LIGHT_ANSI_BACKGROUNDS.includes(background)
}

export const resolveLight = (hints: ThemeHints): boolean =>
  named(hints.override) ??
  named(hints.theme) ??
  terminalLight(hints.colorfgbg) ??
  (hints.systemDark === undefined ? false : !hints.systemDark)

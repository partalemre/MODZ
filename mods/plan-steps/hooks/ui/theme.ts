// Tidemark tokens (DESIGN.md §2, rules B and C), this mod's copy: alpha neutrals and the kinds' colours.

export type Theme = 'light' | 'dark' | 'auto'

type Tone = { fg: string; tint: string; line: string }
type Base = { line: string; lineStrong: string; track: string; hi: string; mid: string; lo: string; on: string }

// Neutrals are alpha inks (rule B): white on dark, black on light, so they take the hue of whatever ground is
// behind them. No sheet or card fill: the page sits on the app's own panel colour. `on` is the ink drawn on a role
// fill (the tick on a done stone).
const DARK: Base = {
  line: 'rgba(255,255,255,.14)', lineStrong: 'rgba(255,255,255,.24)', track: 'rgba(255,255,255,.10)',
  hi: 'rgba(255,255,255,.92)', mid: 'rgba(255,255,255,.72)', lo: 'rgba(255,255,255,.52)', on: 'rgba(0,0,0,.72)',
}
const LIGHT: Base = {
  line: 'rgba(0,0,0,.14)', lineStrong: 'rgba(0,0,0,.22)', track: 'rgba(0,0,0,.08)',
  hi: 'rgba(0,0,0,.90)', mid: 'rgba(0,0,0,.68)', lo: 'rgba(0,0,0,.52)', on: '#FFFFFF',
}

const HEX_RADIX = 16
const TINT = 0.16
const LINE = 0.36
const alphaOf = (hex: string, alpha: number): string =>
  `rgba(${[1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), HEX_RADIX)).join(',')},${alpha})`
const tone = (fg: string): Tone => ({ fg, tint: alphaOf(fg, TINT), line: alphaOf(fg, LINE) })

// Role fgs per scheme (DESIGN.md rule C); tint and line are the fg at a low alpha, so they sit on any ground.
const ROLES = {
  run: { dark: tone('#B19CF3'), light: tone('#6243C4') },
  ok: { dark: tone('#6FC593'), light: tone('#1F6E43') },
  danger: { dark: tone('#F2727F'), light: tone('#C0263A') },
  edit: { dark: tone('#E58A5F'), light: tone('#A94A26') },
  amber: { dark: tone('#E9B949'), light: tone('#8A6000') },
  tide: { dark: tone('#7FB6E8'), light: tone('#2464A0') },
  plan: { dark: tone('#E07BC0'), light: tone('#A8337F') },
} satisfies Record<string, { dark: Tone; light: Tone }>

type RoleName = keyof typeof ROLES
const ROLE_NAMES = Object.keys(ROLES) as RoleName[]

export type Palette = Base & Record<RoleName, Tone>

export function palette(isLight: boolean): Palette {
  const mode = isLight ? 'light' : 'dark'

  const roles = Object.fromEntries(ROLE_NAMES.map(role => [role, ROLES[role][mode]])) as Record<RoleName, Tone>

  return { ...(isLight ? LIGHT : DARK), ...roles }
}

// Claude Code's theme names say light or dark (`light-daltonized`, `dark-ansi`); anything else follows the system.
export function themeOf(value: unknown): Theme {
  const name = typeof value === 'string' ? value.toLowerCase() : ''
  if (name.includes('light')) return 'light'

  return name.includes('dark') ? 'dark' : 'auto'
}

function vars(p: Palette): string {
  const tones = ROLE_NAMES.map(role => `--${role}:${p[role].fg};--${role}-t:${p[role].tint};--${role}-l:${p[role].line}`)

  return [
    `--line:${p.line};--line2:${p.lineStrong};--track:${p.track}`,
    `--hi:${p.hi};--mid:${p.mid};--lo:${p.lo};--on:${p.on}`,
    ...tones,
  ].join(';')
}

const FONT = `-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif`
export const MONO_FONT = `ui-monospace,"SF Mono",Menlo,Consolas,monospace`

const TYPE = [
  `text{font-family:${FONT};font-variant-numeric:tabular-nums}`,
  `.mono{font-family:${MONO_FONT}}`,
  '.headline{font-size:16px;font-weight:600}',
  '.title{font-size:13.5px;font-weight:600}',
  '.label{font-size:12px;font-weight:500}',
  '.micro{font-size:10.5px;font-weight:500}',
  '.hi{fill:var(--hi)}.mid{fill:var(--mid)}.lo{fill:var(--lo)}',
  '.f-edit{fill:var(--edit)}.f-ok{fill:var(--ok)}.f-danger{fill:var(--danger)}.f-run{fill:var(--run)}.f-amber{fill:var(--amber)}.f-tide{fill:var(--tide)}.f-plan{fill:var(--plan)}',
].join('')

const CALM = '@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}'

// Dark by default, light when the theme says so, and the system's choice for `auto`.
export function svgStyle(extra = ''): string {
  const dark = vars(palette(false))
  const light = vars(palette(true))

  return `<style>svg{${dark}}svg.t-light{${light}}@media (prefers-color-scheme: light){svg.t-auto{${light}}}${TYPE}${extra}${CALM}</style>`
}

export function svgDoc(size: { width: number; height: number; theme: Theme }, body: string, extraCss = ''): string {
  const { width, height, theme } = size

  return `<svg xmlns="http://www.w3.org/2000/svg" class="t-${theme}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${svgStyle(extraCss)}${body}</svg>`
}

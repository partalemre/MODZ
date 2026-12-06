// Tidemark tokens (DESIGN.md §2): every color this mod draws lives here, so the shared kit can
// replace this file later. Svg gets both palettes through prefers-color-scheme; the terminal
// gets theme keys, which follow the person's own theme.

type Pair = { readonly dark: string; readonly light: string }
type RoleColors = { readonly fg: Pair; readonly tint: Pair; readonly line: Pair }

export type Role = 'read' | 'edit' | 'run' | 'ok' | 'warn' | 'danger' | 'plan'
// What a value's state asks of its color: `neutral` until it runs ahead or high.
export type Tone = 'neutral' | Role

// Rule B (v4 "Canlı"): neutrals are alpha inks (white on dark, black on light) and a role's tint and line are its fg
// at a low alpha, so the Svgs take on the hue of whatever ground the app paints. The values kit/tokens.ts uses.
const ink = (dark: number, light: number): Pair => ({ dark: `rgba(255,255,255,${dark})`, light: `rgba(0,0,0,${light})` })

const NEUTRALS = {
  sheet: ink(0, 0),
  card: ink(0.05, 0.04),
  inset: ink(0.05, 0.04),
  line: ink(0.14, 0.14),
  strong: ink(0.24, 0.22),
  track: ink(0.1, 0.08),
  hi: ink(0.92, 0.9),
  mid: ink(0.72, 0.68),
  lo: ink(0.52, 0.52),
} as const satisfies Record<string, Pair>

const HEX_RADIX = 16
const alphaOf = (hex: string, alpha: number): string =>
  `rgba(${[1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), HEX_RADIX)).join(',')},${alpha})`
const TINT = { dark: 0.16, light: 0.1 }
const ROLE_LINE = { dark: 0.36, light: 0.32 }

const role = ([dark, light]: [string, string]): RoleColors => ({
  fg: { dark, light },
  tint: { dark: alphaOf(dark, TINT.dark), light: alphaOf(light, TINT.light) },
  line: { dark: alphaOf(dark, ROLE_LINE.dark), light: alphaOf(light, ROLE_LINE.light) },
})

const ROLES: Readonly<Record<Role, RoleColors>> = {
  read: role(['#7FB6E8', '#2464A0']),
  edit: role(['#E58A5F', '#A94A26']),
  run: role(['#B19CF3', '#6243C4']),
  ok: role(['#6FC593', '#1F6E43']),
  warn: role(['#E9B949', '#8A6000']),
  danger: role(['#F2727F', '#C0263A']),
  plan: role(['#E07BC0', '#A8337F']),
}

// Terminal theme keys per role (DESIGN.md §2, terminal mapping).
export const TERMINAL_KEY: Readonly<Record<Role, string>> = {
  read: 'suggestion',
  edit: 'claude',
  run: 'permission',
  ok: 'success',
  warn: 'warning',
  danger: 'error',
  plan: 'merged',
}

export const FONT = `-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, system-ui, sans-serif`
export const MONO = `ui-monospace, 'SF Mono', Menlo, monospace`

type Scheme = keyof Pair

// One class per use: `f-` fill, `s-` stroke; neutrals by name, roles as `<role>`, `<role>-t`, `<role>-l`.
function rules(scheme: Scheme): string {
  const neutral = Object.entries(NEUTRALS).map(([name, pair]) => `.f-${name}{fill:${pair[scheme]}}.s-${name}{stroke:${pair[scheme]}}`)
  const roles = Object.entries(ROLES).map(([name, colors]) =>
    [
      `.f-${name}{fill:${colors.fg[scheme]}}.s-${name}{stroke:${colors.fg[scheme]}}`,
      `.f-${name}-t{fill:${colors.tint[scheme]}}.s-${name}-l{stroke:${colors.line[scheme]}}`,
    ].join(''),
  )

  return [...neutral, ...roles].join('')
}

// The style block every Svg of this mod opens with: dark by default, light where the page is.
export function svgStyle(extra = ''): string {
  return [
    '<style>',
    `text{font-family:${FONT}}.num{font-family:${MONO};font-variant-numeric:tabular-nums}.tab{font-variant-numeric:tabular-nums}`,
    rules('dark'),
    `@media (prefers-color-scheme: light){${rules('light')}}`,
    extra,
    '@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}',
    '</style>',
  ].join('')
}

// The class a value's fill takes for its tone; neutral values read in the strongest text color.
export const fillOf = (tone: Tone, neutral: keyof typeof NEUTRALS = 'hi'): string =>
  tone === 'neutral' ? `f-${neutral}` : `f-${tone}`

export const strokeOf = (tone: Tone, neutral: keyof typeof NEUTRALS = 'mid'): string =>
  tone === 'neutral' ? `s-${neutral}` : `s-${tone}`

export const terminalColor = (tone: Tone): string | undefined => (tone === 'neutral' ? undefined : TERMINAL_KEY[tone])

import { deepen, toLight } from './light'
import type { Palette, Skin } from './skin'

// The Look page's small pictures: how the chat reads in a look (its ground, your message, a step with its mark, a
// link, a tick) and what stands behind the chat. Made from the look's real colours, so a new look gets its picture
// for free. Words stay out of them (DESIGN.md §0.2): bars stand for lines of text. Each size is fixed, never read
// from the panel's width: a width change would redraw them without their entrance (kit/moving.ts).

export const LOOK_PICTURE = { width: 156, height: 60 } as const
export const BACKDROP_PICTURE = { width: 100, height: 60 } as const

const RADIUS = 8
// How far a look's page sits under its band, as the app paints it (app-look.ts).
const DARK_PAGE = 0.5
const LIGHT_PAGE = 0.06
// The app's own page and words, for "Off" and the plain background: Claude's dark and light grounds.
const APP = {
  dark: { ground: '#1f1e1d', fg: '#c3c0b6', muted: '#7d7a72', link: '#d97757', ok: '#7fa66b' },
  light: { ground: '#faf9f5', fg: '#3d3d3a', muted: '#8f8c84', link: '#c6613f', ok: '#4f7d3c' },
} as const

// The page a look paints the app with: its own named ground, else its band deepened.
export function groundOf(skin: Skin, isLight: boolean): string {
  if (isLight) return skin.app?.light['surface-0'] ?? deepen((skin.light ?? toLight(skin.palette)).surface, LIGHT_PAGE)

  return skin.app?.dark['surface-0'] ?? deepen(skin.palette.surface, DARK_PAGE)
}

type Ink = { ground: string; fg: string; muted: string; accent: string; mark: string; link: string; ok: string }

const bar = (x: number, y: number, width: number, fill: string, opacity = 1): string =>
  `<rect x="${x}" y="${y}" width="${width}" height="3" rx="1.5" fill="${fill}" fill-opacity="${opacity}"/>`

// The edge: a ring in the look's accent on the one in use, a hairline on the rest.
function edge(size: { width: number; height: number }, ink: { fg: string; accent: string }, isOn: boolean): string {
  const { width, height } = size

  return isOn
    ? `<rect x="1.5" y="1.5" width="${width - 3}" height="${height - 3}" rx="${RADIUS - 1}" fill="none" stroke="${ink.accent}" stroke-width="3"/>`
    : `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="${RADIUS}" fill="none" stroke="${ink.fg}" stroke-opacity=".22"/>`
}

const svg = (size: { width: number; height: number }, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="0 0 ${size.width} ${size.height}">${body}</svg>`

function chat(ink: Ink, isOn: boolean): string {
  const { width, height } = LOOK_PICTURE
  const tick = `<path d="M10 51l3 3 6-6" fill="none" stroke="${ink.ok}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`

  return svg(LOOK_PICTURE, [
    `<rect width="${width}" height="${height}" rx="${RADIUS}" fill="${ink.ground}"/>`,
    // Your message: a bubble on the right with the accent's marker.
    `<rect x="${width - 86}" y="8" width="76" height="13" rx="6.5" fill="${ink.accent}" fill-opacity=".2"/>`,
    `<rect x="${width - 82}" y="11" width="2" height="7" rx="1" fill="${ink.accent}"/>`,
    bar(width - 76, 13, 52, ink.fg, 0.8),
    // A step: its mark in the step's colour, its words, its quiet detail.
    `<circle cx="14" cy="30.5" r="3.5" fill="${ink.mark}"/>`,
    bar(24, 29, 58, ink.fg, 0.85),
    bar(88, 29, 30, ink.muted),
    // A link, underlined in the link colour.
    bar(14, 39, 44, ink.link),
    `<rect x="14" y="43" width="44" height="1" fill="${ink.link}" fill-opacity=".6"/>`,
    bar(62, 39, 40, ink.fg, 0.5),
    // The turn done: a tick and its word.
    tick,
    bar(24, 49.5, 34, ink.muted),
    edge(LOOK_PICTURE, ink, isOn),
  ].join(''))
}

export type LookShot = { palette: Palette; ground: string; isLinked: boolean; isOn: boolean; isLight: boolean }

export function lookPicture({ palette, ground, isLinked, isOn, isLight }: LookShot): string {
  const app = isLight ? APP.light : APP.dark
  const ink = { ground, fg: palette.fg, muted: palette.muted, accent: palette.user, mark: palette.run, link: isLinked ? app.link : palette.fg, ok: palette.ok }

  return chat(ink, isOn)
}

// "Off": the app's own plain chat, its greys and no look's colours.
export function offPicture({ isOn, isLight }: { isOn: boolean; isLight: boolean }): string {
  const app = isLight ? APP.light : APP.dark

  return chat({ ground: app.ground, fg: app.fg, muted: app.muted, accent: app.fg, mark: app.muted, link: app.fg, ok: app.muted }, isOn)
}

export type Backdrop = 'none' | 'sky' | 'world'

// Dusk on dark, day on light: the sky savvy-progress paints follows the time of day.
const SKY = { dark: ['#2a2340', '#7b5a86'], light: ['#8fc8ec', '#f4e2c6'] } as const
const LAND = { dark: ['#2d4434', '#1f3226'], light: ['#7fae6a', '#5e8f4e'] } as const
const CRAB = '#e2663f'

function crab(x: number, y: number): string {
  return `<g fill="${CRAB}"><ellipse cx="${x}" cy="${y}" rx="4" ry="2.6"/><circle cx="${x - 5}" cy="${y - 2.5}" r="1.4"/><circle cx="${x + 5}" cy="${y - 2.5}" r="1.4"/></g>`
}

export function backdropPicture(kind: Backdrop, opts: { isOn: boolean; isLight: boolean; accent: string }): string {
  const scheme = opts.isLight ? 'light' : 'dark'
  const app = APP[scheme]
  const { width, height } = BACKDROP_PICTURE
  const sky = SKY[scheme]
  const land = LAND[scheme]
  const scenery = kind === 'none'
    ? `<rect width="${width}" height="${height}" rx="${RADIUS}" fill="${app.ground}"/>`
    : [
        `<defs><linearGradient id="sky-${scheme}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>`,
        `<rect width="${width}" height="${height}" rx="${RADIUS}" fill="url(#sky-${scheme})"/>`,
        `<path d="M0 40 Q25 30 50 38 T${width} 34 V${height - RADIUS} Q${width} ${height} ${width - RADIUS} ${height} H${RADIUS} Q0 ${height} 0 ${height - RADIUS}Z" fill="${land[0]}"/>`,
        `<path d="M0 48 Q30 42 60 47 T${width} 45 V${height - RADIUS} Q${width} ${height} ${width - RADIUS} ${height} H${RADIUS} Q0 ${height} 0 ${height - RADIUS}Z" fill="${land[1]}"/>`,
      ].join('')
  // The message box, a veiled panel as the app lays it over the scene.
  const box = `<rect x="12" y="42" width="${width - 24}" height="11" rx="5.5" fill="${app.ground}" fill-opacity=".85" stroke="${app.fg}" stroke-opacity=".35"/>`
  const crabs = kind === 'world' ? `${crab(30, 39)}${crab(66, 39)}` : ''

  return svg(BACKDROP_PICTURE, `${scenery}${box}${crabs}${edge(BACKDROP_PICTURE, { fg: app.fg, accent: opts.accent }, opts.isOn)}`)
}

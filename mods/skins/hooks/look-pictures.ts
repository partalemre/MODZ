import { deepen, toLight } from './light'
import type { Palette, Skin } from './skin'

// The Look page's small pictures: how the chat reads in a look (its page, your message, the steps with their marks,
// a link, a tick) and what stands behind the chat. Made from the look's real colours, so a new look gets its
// picture for free. Words stay out of them (DESIGN.md §0.2): bars stand for lines of text. Each size is fixed,
// never read from the panel's width: a width change would redraw them without their entrance (kit/moving.ts).

export const LOOK_PICTURE = { width: 150, height: 60 } as const
export const BACKDROP_PICTURE = { width: 96, height: 60 } as const

const RADIUS = 8
// How far a look's page sits under its band, as the app paints it (app-look.ts).
const DARK_PAGE = 0.5
const LIGHT_PAGE = 0.06
// How strongly the parts of a picture show: your message's bubble, a word that leads, one that follows, the
// underline under a link, the hairline round a picture not in use, the veil the app lays over the scene.
const BUBBLE = 0.32
const STRONG = 0.85
const SOFT = 0.5
const UNDERLINE = 0.6
const HAIRLINE = 0.22
const VEIL = 0.85
const BOX_LINE = 0.35
// The app's own page, words and link colour, for "Off", the plain background and a look that does not paint the
// app: Claude's dark and light grounds.
const APP = {
  dark: { ground: '#1f1e1d', fg: '#c3c0b6', muted: '#7d7a72', link: '#d97757' },
  light: { ground: '#faf9f5', fg: '#3d3d3a', muted: '#8f8c84', link: '#c6613f' },
} as const

const appOf = (isLight: boolean) => (isLight ? APP.light : APP.dark)

// The page a look paints the app with: its own named ground, else its band deepened.
export function groundOf(skin: Skin, isLight: boolean): string {
  if (isLight) return skin.app?.light['surface-0'] ?? deepen((skin.light ?? toLight(skin.palette)).surface, LIGHT_PAGE)

  return skin.app?.dark['surface-0'] ?? deepen(skin.palette.surface, DARK_PAGE)
}

type Ink = { ground: string; fg: string; muted: string; accent: string; run: string; edit: string; link: string; ok: string }

const bar = (x: number, y: number, width: number, fill: string, opacity = 1): string =>
  `<rect x="${x}" y="${y}" width="${width}" height="3" rx="1.5" fill="${fill}" fill-opacity="${opacity}"/>`

const svg = (size: { width: number; height: number }, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="0 0 ${size.width} ${size.height}">${body}</svg>`

const tickPath = (x: number, y: number, color: string, width = 2): string =>
  `<path d="M${x} ${y}l3 3 6-6" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`

// The edge: the one in use a ring and a tick badge in the look's accent, the rest a hairline.
function edge(size: { width: number; height: number }, ink: { fg: string; accent: string; ground: string }, isOn: boolean): string {
  const { width, height } = size
  if (!isOn) return `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="${RADIUS}" fill="none" stroke="${ink.fg}" stroke-opacity="${HAIRLINE}"/>`

  return [
    `<rect x="1.5" y="1.5" width="${width - 3}" height="${height - 3}" rx="${RADIUS - 1}" fill="none" stroke="${ink.accent}" stroke-width="3"/>`,
    `<circle cx="14" cy="14" r="8" fill="${ink.accent}"/>`,
    tickPath(10, 14, ink.ground),
  ].join('')
}

function chat(ink: Ink, isOn: boolean): string {
  const { width, height } = LOOK_PICTURE

  return svg(LOOK_PICTURE, [
    `<rect width="${width}" height="${height}" rx="${RADIUS}" fill="${ink.ground}"/>`,
    // Your message: a bubble on the right in the accent.
    `<rect x="${width - 96}" y="6" width="86" height="16" rx="8" fill="${ink.accent}" fill-opacity="${BUBBLE}"/>`,
    `<rect x="${width - 91}" y="10" width="3" height="8" rx="1.5" fill="${ink.accent}"/>`,
    bar(width - 83, 12.5, 60, ink.fg, STRONG),
    // A command step and an edit step, each with its mark in its kind's colour; the edit names a file as a link.
    `<circle cx="14" cy="31" r="4.5" fill="${ink.run}"/>`,
    bar(25, 29.5, 58, ink.fg, STRONG),
    bar(89, 29.5, 30, ink.muted),
    `<circle cx="14" cy="42" r="4.5" fill="${ink.edit}"/>`,
    bar(25, 40.5, 46, ink.link),
    `<rect x="25" y="45" width="46" height="1" fill="${ink.link}" fill-opacity="${UNDERLINE}"/>`,
    bar(77, 40.5, 36, ink.fg, SOFT),
    // The turn done: a tick and its word.
    tickPath(9, 52, ink.ok, 2.5),
    bar(25, 51.5, 34, ink.muted),
    edge(LOOK_PICTURE, ink, isOn),
  ].join(''))
}

// `isLinked`: links take the look's own colour by kind (link-rows.tsx, a file link the edit colour), else the app's.
// `isPainted`: the look paints the app's page ("Colour the app"); else the chat stands on the app's own.
export type LookShot = { palette: Palette; ground: string; isLinked: boolean; isPainted: boolean; isOn: boolean; isLight: boolean }

export function lookPicture(shot: LookShot): string {
  const { palette } = shot
  const app = appOf(shot.isLight)
  const ground = shot.isPainted ? shot.ground : app.ground
  const link = shot.isLinked ? palette.write : app.link

  return chat({ ground, fg: palette.fg, muted: palette.muted, accent: palette.user, run: palette.run, edit: palette.write, link, ok: palette.ok }, shot.isOn)
}

// "Off": the app's own plain chat, its greys, its link colour and no look's colours.
export function offPicture({ isOn, isLight }: { isOn: boolean; isLight: boolean }): string {
  const app = appOf(isLight)

  return chat({ ground: app.ground, fg: app.fg, muted: app.muted, accent: app.fg, run: app.muted, edit: app.muted, link: app.link, ok: app.muted }, isOn)
}

export type BackdropChoice = 'none' | 'sky' | 'world'

// The shore savvy-progress draws (its shore-ink.ts), as the window shows it: a town across the water and the park before
// it, dusk on dark, day on light. Whose town it is goes by the place (place-pref.ts); here it is nobody's.
const SHORE = {
  dark: { sky: ['#3d2a63', '#93504a'], sun: '#d99a5a', far: '#4a3560', town: '#6b4a62', lamp: '#f2c27a', sea: '#43315f', lawn: '#36503a', tree: '#22372c' },
  light: { sky: ['#9ccdf6', '#d3eef8'], sun: '#ffdf8a', far: '#b4d3dd', town: '#f4e3d0', lamp: '#8fb4c8', sea: '#86c8e0', lawn: '#9fd08a', tree: '#5f9f6a' },
} as const
const CRAB = '#e2663f'

function crab(x: number, y: number): string {
  return `<g fill="${CRAB}"><ellipse cx="${x}" cy="${y}" rx="4" ry="2.6"/><circle cx="${x - 5}" cy="${y - 2.5}" r="1.4"/><circle cx="${x + 5}" cy="${y - 2.5}" r="1.4"/></g>`
}

function scenery(kind: BackdropChoice, scheme: 'dark' | 'light'): string {
  const { width, height } = BACKDROP_PICTURE
  if (kind === 'none') return `<rect width="${width}" height="${height}" rx="${RADIUS}" fill="${APP[scheme].ground}"/>`
  const { sky, sun, far, town, lamp, sea, lawn, tree } = SHORE[scheme]
  const foot = `V${height - RADIUS} Q${width} ${height} ${width - RADIUS} ${height} H${RADIUS} Q0 ${height} 0 ${height - RADIUS}Z`

  return [
    `<defs><linearGradient id="sky-${scheme}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".5" stop-color="${sky[1]}"/></linearGradient></defs>`,
    `<rect width="${width}" height="${height}" rx="${RADIUS}" fill="url(#sky-${scheme})"/>`,
    `<circle cx="38" cy="${scheme === 'dark' ? 19 : 12}" r="5" fill="${sun}"/>`,
    `<path d="M0 27 V21 Q14 15 30 21 T62 20 T${width} 18 V27Z" fill="${far}"/>`,
    `<path d="${TOWN}" fill="${town}"/><path d="${WINDOWS}" stroke="${lamp}" stroke-width="1" fill="none"/>`,
    `<path d="M0 27 H${width} ${foot}" fill="${sea}"/>`,
    `<path d="M0 37 Q30 35 60 37 T${width} 36 ${foot}" fill="${lawn}"/>`,
    `<g fill="${tree}"><path d="M84.3 40V30h1.4v10z"/><circle cx="85" cy="25" r="5.5"/><circle cx="81" cy="29" r="4"/><circle cx="89" cy="29" r="4"/></g>`,
  ].join('')
}
// Roofs, a dome and a tower, and the lamps in them.
const TOWN = 'M44 27v-7h4v-3h4v5h2v-2a5 5 0 0 1 10 0v2h2v-11l1.5-4 1.5 4v11h3v-5h4v3h3v7z'
const WINDOWS = 'M49.5 19.5h1M46 23h1M58.5 23h1M67 14h1M73.5 20h1M77 23.5h1'

export function backdropPicture(kind: BackdropChoice, opts: { isOn: boolean; isLight: boolean; accent: string }): string {
  const scheme = opts.isLight ? 'light' : 'dark'
  const app = APP[scheme]
  const { width } = BACKDROP_PICTURE
  // The message box, a veiled panel as the app lays it over the scene.
  const box = `<rect x="12" y="42" width="${width - 24}" height="11" rx="5.5" fill="${app.ground}" fill-opacity="${VEIL}" stroke="${app.fg}" stroke-opacity="${BOX_LINE}"/>`
  const crabs = kind === 'world' ? `${crab(30, 39)}${crab(66, 39)}` : ''

  return svg(BACKDROP_PICTURE, `${scenery(kind, scheme)}${box}${crabs}${edge(BACKDROP_PICTURE, { fg: app.fg, accent: opts.accent, ground: app.ground }, opts.isOn)}`)
}

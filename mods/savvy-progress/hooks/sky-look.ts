import type { SkyGround } from '../types'
import { DEGREES, hexOfLch, lchOf, TURN } from './lch'
import { inksSeen, INK_NAMES, readable } from './shore-ink'
import type { Inks } from './shore-ink'
import { GLASS, PAGE, seenOf, TIDEMARK_BASE, under, WEATHER_INK } from './sky-palette'
import type { Base, Scheme, Tint, Wash, WeatherInk } from './sky-palette'
import { isSandy, isWhite } from './sun'
import type { Sky } from './sun'

// The sky in the colours of the look in use (skins tells its ground, `skins.ground`). sky-palette.ts holds the sky
// as drawn for Tidemark, whose page has a breath of plum; a look moves it by colour math, never by a table of its
// own, so a look the person makes gets a fitting sky too. In OKLCH: each ink keeps its lightness, so every hour keeps
// its steps; the cool inks (the blues and violets of night and the high sky) turn to the look's own hue; and every
// cool ink keeps as much colour as the look has, so noir's and mono's skies go grey; the warm glow of dawn and dusk is
// the sun's, not the look's, and keeps its colour, so the hour reads in every look. All of it is laid over the look's
// page under its glass.

// A page this colourful names the sky's hue itself; a greyer one (gruvbox's) leaves it to the muted ink, at the page's lightness.
const PAGE_CHROMA = 0.008
// Less colour than this is grey: it has no hue to turn to.
const GREY = 0.001
const character = (page: string, muted: string): { c: number; h: number } => {
  const own = lchOf(page)
  if (own.c >= PAGE_CHROMA) return own
  const ink = lchOf(muted)

  return { c: (ink.c * own.l) / Math.max(ink.l, Number.EPSILON), h: ink.h }
}
// Tidemark's page, which the inks of sky-palette.ts were chosen for.
const HOME = lchOf(PAGE.dark)
// A look may be a little more colourful than Tidemark, not much: the sky must stay a backdrop.
const MOST = 1.2
// The warm inks keep at least this share of their colour: dawn's and dusk's glow tells the hour in a grey look too.
const WARM_KEEP = 0.45
// A look leans the shore's blues and violets towards its own hue, this many degrees at most: it is a place, with a blue
// sea, in every look.
const LEAN = 22

/** How a look moves the inks: the cool inks turn `turn` degrees, the inks keep `keep` of their colour. */
export type Shift = { turn: number; keep: number }
export function shiftOf(ground: SkyGround): Shift {
  const own = character(ground.dark.page, ground.muted)
  const turn = ((own.h - HOME.h + TURN * 1.5) % TURN) - TURN / 2

  return { turn: own.c < GREY ? 0 : Math.max(-LEAN, Math.min(LEAN, turn)), keep: Math.min(MOST, own.c / HOME.c) }
}

/** `hex` moved by `shift`: how cool it is (near Tidemark's hue) says how far it turns and how much colour it keeps. */
export function tinted(hex: string, { turn, keep }: Shift): string {
  const ink = lchOf(hex)
  const cool = Math.max(0, Math.cos((ink.h - HOME.h) / DEGREES))
  const kept = cool * keep + (1 - cool) * Math.max(keep, WARM_KEEP)

  return hexOfLch({ l: ink.l, c: ink.c * kept, h: ink.h + cool * turn })
}

/** The sky of one look: its base (page and glass), the shore's inks under a sky (`inks`: what to draw under the glass),
 *  the sky's own in the three parts the panel's village shows (`wash`), the village's clouds; `key` tells looks apart. */
export type SkyLook = Base & { key: string; inks(sky: Sky, scheme: Scheme): Inks; wash(sky: Sky, scheme: Scheme): Wash; ink: Readonly<Record<Scheme, WeatherInk>> }

// Each ink of `inks` moved by `shift`, at its own strength; the names stay those of `inks`.
const tintAll = <T extends Readonly<Record<string, Tint>>>(inks: T, shift: Shift): T =>
  Object.fromEntries(Object.entries(inks).map(([name, [color, alpha]]): [string, Tint] => [name, [tinted(color, shift), alpha]])) as unknown as T

// What lies on the shore in the look's colours: the land, the sea and the sand keep theirs, since a violet beach is no
// beach; they go grey with a grey look and turn a little with the rest.
const LANDS = /^(isle|lit\d|sea|wave|shallow|sand|leaf|house|roof|sail|lamp|sun|halo|stone|rose|dome|pine|pave|wood)/
const LAND_TURN = 0.25

type Side = SkyGround['dark']
function lookOf(key: string, base: Base, sides: Readonly<Record<Scheme, Side>>, shift: Shift | null): SkyLook {
  const made = new Map<string, Inks>()
  const inks = (sky: Sky, scheme: Scheme): Inks => {
    const name = [scheme, sky.phase, sky.weather ?? '', sky.season ?? '', isSandy(sky), isWhite(sky)].join(' ')
    const known = made.get(name)
    if (known !== undefined) return known
    const seen = inksSeen(sky, scheme)
    const page = base.page[scheme]
    const shown = (ink: string): string => seenOf([under(ink, page, base.glass), 1], scheme, base)
    const fresh = Object.fromEntries(INK_NAMES.map(ink => {
      const own = shift === null ? seen[ink] : tinted(seen[ink], LANDS.test(ink) ? { turn: shift.turn * LAND_TURN, keep: shift.keep } : shift)

      return [ink, under(readable(ink, own, sides[scheme], shown), page, base.glass)]
    })) as unknown as Inks
    made.set(name, fresh)

    return fresh
  }

  return {
    ...base,
    key,
    inks,
    wash: (sky, scheme) => {
      const { sky0, sky1, sky3 } = inks(sky, scheme)

      return { top: [sky0, 1], haze: [sky1, 1], horizon: [sky3, 1] }
    },
    ink: shift === null ? WEATHER_INK : { dark: tintAll(WEATHER_INK.dark, shift), light: tintAll(WEATHER_INK.light, shift) },
  }
}

// Tidemark's words (skins' themes/tidemark.ts), the dim ones as skins lifts them over a picture (app-look.ts).
const WORDS: Readonly<Record<Scheme, Side>> = { dark: { page: PAGE.dark, text: '#ece8e1', dim: '#aba5b2' }, light: { page: PAGE.light, text: '#1c1b19', dim: '#57534d' } }
/** Tidemark's sky: the inks of shore-ink.ts as they are. */
export const TIDEMARK_LOOK: SkyLook = lookOf('', TIDEMARK_BASE, WORDS, null)

const isHome = (ground: SkyGround, shift: Shift): boolean =>
  shift.turn === 0 && shift.keep === 1 && ground.dark.page === PAGE.dark && ground.light.page === PAGE.light && ground.glass === GLASS

function toldLook(ground: SkyGround): SkyLook {
  const shift = shiftOf(ground)
  // Tidemark told as a look is drawn exactly as before: no round trip through OKLCH.
  if (isHome(ground, shift)) return TIDEMARK_LOOK

  return lookOf(JSON.stringify(ground), { page: { dark: ground.dark.page, light: ground.light.page }, glass: ground.glass }, ground, shift)
}

const HEX = /^#[0-9a-f]{6}$/i
const isHex = (value: unknown): value is string => typeof value === 'string' && HEX.test(value)
const isSide = (value: unknown): boolean => {
  const side = value as Record<string, unknown> | null

  return typeof side === 'object' && side !== null && isHex(side.page) && isHex(side.text) && isHex(side.dim)
}
/** Skins' `ground` as another mod reads it, or none where it is not one. */
export function groundIn(value: unknown): SkyGround | undefined {
  const ground = value as Record<string, unknown> | null
  if (typeof ground !== 'object' || ground === null || !isSide(ground.dark) || !isSide(ground.light) || !isHex(ground.muted)) return undefined

  return typeof ground.glass === 'number' && ground.glass > 0 && ground.glass < 1 ? (ground as SkyGround) : undefined
}

const looks = new Map<string, SkyLook>()

/** The sky of the look whose ground skins told; Tidemark's when it told none, or told Tidemark's own. */
export function skyLookOf(ground: SkyGround | null | undefined): SkyLook {
  if (ground === null || ground === undefined) return TIDEMARK_LOOK
  const key = JSON.stringify(ground)
  const known = looks.get(key) ?? toldLook(ground)
  looks.set(key, known)

  return known
}

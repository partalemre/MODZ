import { between, deepen, toLight } from './light'
import { makeColors } from './make-colors.js'
import type { AppGround, Palette, Skin } from './skin'
import { skyGroundOf } from './sky-ground'
import type { Pages, SkyGround } from './sky-ground'

// The app's own colours, made from a skin: with `app` on, the desktop and mobile apps paint their page, cards and
// words to match the transcript (`$.theme.set`). A skin names a band, not a page, so the page is the band deepened.

// How far the page and the menus sit under the skin's band, and how far muted words sit under body text.
const DARK = { page: 0.5, menu: 0.45, muted: 0.3 }
const LIGHT = { page: 0.06, muted: 0.2 }
const UNPAINTED = "Desktop won't paint"

const roles = (palette: Palette) => ({ accent: palette.user, danger: palette.err, success: palette.ok, warning: palette.warn, pro: palette.search })

const dark = (palette: Palette) => ({
  roles: roles(palette),
  gray: {
    anchors: {
      'surface-0': deepen(palette.surface, DARK.page),
      'surface-3': deepen(palette.surface, DARK.menu),
      'text-primary': palette.fg,
      'text-muted': deepen(palette.fg, DARK.muted),
    },
  },
})

const light = (palette: Palette) => ({
  roles: roles(palette),
  gray: { anchors: { 'surface-0': deepen(palette.surface, LIGHT.page), 'text-primary': palette.fg, 'text-muted': deepen(palette.muted, LIGHT.muted) } },
})

// The page and words the app is painted with in each mode: the skin's own ground, else its band deepened.
const anchorsOf = (skin: Skin): { dark: AppGround; light: AppGround } => skin.app ?? { dark: dark(skin.palette).gray.anchors, light: light(skin.light ?? toLight(skin.palette)).gray.anchors }

// Dim words lie on a picture then, not on a plain page: they come this much of the way to the body text, so they read
// over the brightest sky without the picture going dark for them (savvy-progress, shore-ink.ts `readable`).
const OVER_SCENE = 0.25
const lifted = (ground: AppGround): AppGround => {
  const [dim, text] = [ground['text-muted'], ground['text-primary']]

  return dim === undefined || text === undefined ? ground : { ...ground, 'text-muted': between(dim, text, OVER_SCENE) }
}
const sceneAnchorsOf = (skin: Skin): { dark: AppGround; light: AppGround } => {
  const own = anchorsOf(skin)

  return { dark: lifted(own.dark), light: lifted(own.light) }
}

// The look is put back at every turn's start, and making its colours twice held the turn each time: the same colours
// are made once. Colours tried out in the design tool pass through too, so the store starts anew now and then.
const made = new Map<string, unknown>()
const MADE_MAX = 16

// The colours for both modes, or undefined for a skin the desktop would refuse to paint (a made skin's colours
// may be too close to read) or the design system cannot use. `isOverScene`: the chat lies on a picture.
export function appColors(skin: Skin, isOverScene = false): unknown {
  const key = JSON.stringify([skin.label, skin.palette, skin.light, skin.app, isOverScene])
  if (!made.has(key)) {
    if (made.size >= MADE_MAX) made.clear()
    made.set(key, colorsOf(skin, isOverScene))
  }

  return made.get(key)
}

function colorsOf(skin: Skin, isOverScene: boolean): unknown {
  try {
    const plain = { dark: dark(skin.palette), light: light(skin.light ?? toLight(skin.palette)) }
    // A skin that names its own ground keeps it; the roles still come from its palette.
    const anchors = isOverScene ? sceneAnchorsOf(skin) : anchorsOf(skin)
    const own = { dark: { ...plain.dark, gray: { anchors: anchors.dark } }, light: { ...plain.light, gray: { anchors: anchors.light } } }
    const { theme, problems } = makeColors({ label: skin.label, ...own })

    return problems.some(line => line.startsWith(UNPAINTED)) ? undefined : theme
  } catch {
    // makeColors throws on a colour it cannot use: the same answer as one it will not paint.
    return undefined
  }
}

export const SKY_SCENE = 'modz-sky'
// The veil the app lays between the scene and its panels; no blur keeps the pixel art sharp.
export const SKY_GLASS = { blur: 0, opacity: 0.78 }

export const WORLD_SCENE = 'modz-world'
// The world needs a clearer veil than the sky's: the session's crabs stand on its beach, and its colours are to be seen.
// savvy-progress' sky-palette.ts (GLASS) picks the shore's colours for what shows through this: change both together.
export const WORLD_GLASS = { blur: 0, opacity: 0.5 }

// The chat sits on `surface-1`, which the design system resolves from its grey scale (make-colors.js: gray-850 in
// the dark, gray-10 in the light), a hair off the `surface-0` a look names.
const SURFACE_1 = { dark: 'gray-850', light: 'gray-10' } as const
const pagesOf = (colors: unknown): Pages => {
  const inputs = (colors as { inputs?: Record<string, Record<string, unknown> | undefined> } | undefined)?.inputs
  const page = (scheme: keyof typeof SURFACE_1): string | undefined => {
    const value = inputs?.[scheme]?.[SURFACE_1[scheme]]

    return typeof value === 'string' ? value : undefined
  }

  return { dark: page('dark'), light: page('light') }
}

/** What the sky behind the chat is mixed over in this skin's look (sky-ground.ts), told to savvy-progress; `colors`
 *  are the app colours made for it (`appColors`), whose pages it takes. */
export const groundOfSkin = (skin: Skin, colors: unknown = appColors(skin)): SkyGround =>
  skyGroundOf(sceneAnchorsOf(skin), { muted: skin.palette.muted, pages: pagesOf(colors) }, WORLD_GLASS.opacity)

type Backdrop = { scene: string; glass: typeof SKY_GLASS }
type Look = { colors?: unknown; backdrop?: Backdrop }

// `$.theme`, where the engine has one (Claude Code 2.1.319 and later).
export type AppTheme = { set(look: Look): Promise<unknown>; clear(): Promise<unknown> }

// `skin` when `app` is on; `isSky` names the shore that savvy-progress draws behind the chat, `isWorld` the same
// with the session's crabs on its beach, through a clearer glass.
export type PaintAsk = { skin: Skin | undefined; isSky: boolean; isWorld: boolean }

// The world wins over the sky: it is the same shore with more on it.
function backdropOf({ isSky, isWorld }: PaintAsk): Backdrop | undefined {
  if (isWorld) return { scene: WORLD_SCENE, glass: WORLD_GLASS }
  return isSky ? { scene: SKY_SCENE, glass: SKY_GLASS } : undefined
}

export type AppPainter = {
  // Paints the look asked for, or gives back the app's own if this painted it. False: the skin does not fit.
  paint(theme: AppTheme, ask: PaintAsk): Promise<boolean>
}

export function appPainter(): AppPainter {
  // `$.theme.clear` clears every mod's theme, so only a theme this painted is cleared.
  let isPainted = false

  return {
    // One set names the whole theme, so the colours and the sky go together or a later set drops one.
    paint: async (theme, ask) => {
      const { skin } = ask
      const backdrop = backdropOf(ask)
      const colors = skin === undefined ? undefined : appColors(skin, backdrop !== undefined)
      const look: Look = {
        ...(colors === undefined ? {} : { colors }),
        ...(backdrop === undefined ? {} : { backdrop }),
      }

      if (Object.keys(look).length > 0) {
        await theme.set(look)
        isPainted = true
      } else if (isPainted) {
        // Lowered first: this mod's own `theme.clear` hook (app-hooks.ts) may run beneath the call and paint again.
        isPainted = false
        await theme.clear()
      }

      return skin === undefined || colors !== undefined
    },
  }
}

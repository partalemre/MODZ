import { deepen, toLight } from './light'
import { makeColors } from './make-colors.js'
import type { Palette, Skin } from './skin'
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
const anchorsOf = (skin: Skin) => skin.app ?? { dark: dark(skin.palette).gray.anchors, light: light(skin.light ?? toLight(skin.palette)).gray.anchors }

// The colours for both modes, or undefined for a skin the desktop would refuse to paint (a made skin's colours
// may be too close to read) or the design system cannot use.
export function appColors(skin: Skin): unknown {
  try {
    const made = { dark: dark(skin.palette), light: light(skin.light ?? toLight(skin.palette)) }
    // A skin that names its own ground keeps it; the roles still come from its palette.
    const anchors = anchorsOf(skin)
    const own = { dark: { ...made.dark, gray: { anchors: anchors.dark } }, light: { ...made.light, gray: { anchors: anchors.light } } }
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
// The world needs a clearer veil than the sky's: its land carries the open strip's crabs (measured in the app).
// savvy-progress' sky-palette.ts (GLASS) picks the sky's colours for what shows through this: change both together.
export const WORLD_GLASS = { blur: 0, opacity: 0.66 }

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
  skyGroundOf(anchorsOf(skin), { muted: skin.palette.muted, pages: pagesOf(colors) }, WORLD_GLASS.opacity)

type Backdrop = { scene: string; glass: typeof SKY_GLASS }
type Look = { colors?: unknown; backdrop?: Backdrop }

// `$.theme`, where the engine has one (Claude Code 2.1.319 and later).
export type AppTheme = { set(look: Look): Promise<unknown>; clear(): Promise<unknown> }

// `skin` when `app` is on; `isSky` names the moving sky that savvy-progress draws behind the chat, `isWorld` the sky
// with land at the window's foot, under the session strip drawn open; `ground` the look's, whose glass may be thicker.
export type PaintAsk = { skin: Skin | undefined; isSky: boolean; isWorld: boolean; ground?: SkyGround | null }

// The world wins over the sky: it is the same sky with more in it.
function backdropOf({ isSky, isWorld, ground }: PaintAsk): Backdrop | undefined {
  const thick = (glass: typeof SKY_GLASS): typeof SKY_GLASS => ({ ...glass, opacity: Math.max(glass.opacity, ground?.glass ?? 0) })
  if (isWorld) return { scene: WORLD_SCENE, glass: thick(WORLD_GLASS) }
  return isSky ? { scene: SKY_SCENE, glass: thick(SKY_GLASS) } : undefined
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
      const colors = skin === undefined ? undefined : appColors(skin)
      const backdrop = backdropOf(ask)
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

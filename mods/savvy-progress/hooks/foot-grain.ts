// The screen the foot scene is drawn on, as its Clients can read it (they run in a frame of the page's own process):
// how many of the screen's pixels a point of the page takes, and how wide the app's cell really is. The scene was
// drawn on half points for a 2x screen; a Windows laptop at 100, 125 or 150 % has no half points, and the same
// pixel of a crab came out one screen pixel wide here and two there. So every place, size and edge of the scene
// goes through here: it lands on whole pixels of whatever screen shows it.
// Asked anew at every draw, never kept: a window moved to another screen, or zoomed, changes both.

/** The desktop's monospaced cell on macOS, in points of the page (measured in the app, 2026-12-07). */
export const FOOT_CELL = { w: 8.4, h: 17 }

type Style = Record<string, string>
type Probe = { style: Style; textContent: string; getBoundingClientRect(): { width: number }; remove(): void }
type Realm = { devicePixelRatio?: unknown; navigator?: { platform?: unknown; userAgent?: unknown }; document?: { body?: { appendChild(node: Probe): void } | null; createElement(tag: string): Probe } }
const realm = (): Realm => globalThis as unknown as Realm

// Where no screen can be asked (the hooks module, a test): the screen the scene was first drawn for.
const SCALE = { usual: 2, least: 0.5, most: 5 }

/** A screen: how wide the app's cell is on it, in points, and how many of its pixels a point takes. */
export type Screen = { cell: number; scale: number }

// The screen as the hooks module knows it, which draws the scene at rest (foot-still.tsx) and has no page to ask: what a
// Client told it, else by its system. A Windows screen is then taken for a 1x one: a drawing on whole points is as
// crisp at 100 % as at 200 %, and its bigger pixels (2 points) at 150 % too, while half points are none of these.
let told: Screen | undefined

/** Tells this module what it draws on, where there is no page to ask. */
export function tellScreen(platform: string | undefined, screen?: Screen | null): void {
  told = screen ?? (platform === 'windows' ? { cell: FONTS.windows.w, scale: 1 } : undefined)
}

/** How many of the screen's pixels one point of the page takes: 1.25 on a Windows laptop at 125 %, 2 on a Mac's. */
export function screenScale(): number {
  const asked = realm().devicePixelRatio

  return typeof asked === 'number' && asked >= SCALE.least && asked <= SCALE.most ? asked : (told?.scale ?? SCALE.usual)
}

// A system may round a letter's width to whole pixels; the app's cell is as wide as its "0", so it rounds with it. The
// app's own font cannot be reached from here, so one as wide stands in: on macOS Courier New (0.6 em); on Windows, where
// the cell is 7.15 points (766 over 107 columns and 872 over 122, two screenshots, 2026-12-16 and 2026-12-23),
// Consolas. Taken for 8.4 there, the scene was drawn a seventh too narrow and off the screen's pixels.
type Probed = { font: string; w: number }
const PROBE = { chars: 20, off: 0.6 }
const FONTS: { windows: Probed; other: Probed } = { windows: { font: '13px Consolas', w: 7.15 }, other: { font: '14px "Courier New"', w: FOOT_CELL.w } }
const isWindows = (): boolean => /^win/i.test(String(realm().navigator?.platform ?? '')) || /windows/i.test(String(realm().navigator?.userAgent ?? ''))
const widths = new Map<number, number>()

function measured(): number {
  const { document } = realm()
  const { font, w } = isWindows() ? FONTS.windows : FONTS.other
  if (!document?.body) return w
  try {
    const probe = document.createElement('span')
    probe.style.font = font
    probe.style.position = 'absolute'
    probe.style.whiteSpace = 'pre'
    probe.textContent = '0'.repeat(PROBE.chars)
    document.body.appendChild(probe)
    const wide = probe.getBoundingClientRect().width / PROBE.chars
    probe.remove()

    // Another font answered, or none was laid out: the cell as it was measured.
    return Math.abs(wide - w) < PROBE.off ? wide : w
  } catch {
    return w
  }
}

/** How wide the app's cell is on this screen, in points: 8.4 on macOS, 7.15 on Windows, or what the system rounds that to. */
export function cellWidth(): number {
  if (told !== undefined && !realm().document?.body) return told.cell
  const scale = screenScale()
  const known = widths.get(scale) ?? measured()
  widths.set(scale, known)

  return known
}

/** The nearest place, in points, that is a whole number of the screen's pixels. */
export const snap = (points: number, scale = screenScale()): number => Math.round(points * scale) / scale

// The room a crab has over the message box, in points (foot-client.tsx, FOOT_CEIL, less the turf it stands on), and
// the rows of its grid (foot-lay.ts, GRID.feet).
const ROOM = { points: 52, rows: 26 }
const BIGGEST = 2
const SPARE = 2

/** How big a pixel of the drawing is on this screen, in points, for one asked to be `size` points: always a whole
 *  number of the screen's pixels, so every pixel of a crab is as wide as the next, and never so big that a crab
 *  outgrows its room. */
export function dotOf(size: number, scale = screenScale()): number {
  const room = Math.max(1, Math.floor((ROOM.points * scale) / ROOM.rows))
  // What is asked to be smaller than the biggest stays a pixel under it wherever the screen has one to spare.
  const most = size < BIGGEST && room > SPARE ? room - 1 : room

  return Math.max(1, Math.min(most, Math.round(size * scale))) / scale
}

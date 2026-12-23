// The screen the foot scene is drawn on, as its Clients can read it (they run in a frame of the page's own process):
// how many of the screen's pixels a point of the page takes, and how wide the app's cell really is. The scene was
// drawn on half points for a 2x screen; a Windows laptop at 100, 125 or 150 % has no half points, and the same
// pixel of a crab came out one screen pixel wide here and two there. So every place, size and edge of the scene
// goes through here: it lands on whole pixels of whatever screen shows it.
// Asked anew at every draw, never kept: a window moved to another screen, or zoomed, changes both.

/** The desktop's monospaced cell, in points of the page (measured in the app, 2026-12-07). */
export const FOOT_CELL = { w: 8.4, h: 17 }

type Style = Record<string, string>
type Probe = { style: Style; textContent: string; getBoundingClientRect(): { width: number }; remove(): void }
type Realm = { devicePixelRatio?: unknown; document?: { body?: { appendChild(node: Probe): void } | null; createElement(tag: string): Probe } }
const realm = (): Realm => globalThis as unknown as Realm

// Where no screen can be asked (the hooks module, a test): the screen the scene was first drawn for.
const SCALE = { usual: 2, least: 0.5, most: 5 }

/** How many of the screen's pixels one point of the page takes: 1.25 on a Windows laptop at 125 %, 2 on a Mac's. */
export function screenScale(): number {
  const told = realm().devicePixelRatio

  return typeof told === 'number' && told >= SCALE.least && told <= SCALE.most ? told : SCALE.usual
}

// A system may round a letter's width to whole pixels; the app's cell is as wide as its "0", so it rounds with it. The
// app's own font cannot be reached from here, but Courier New has the same 0.6 em and lives on every Mac and Windows.
const PROBE = { chars: 20, font: '14px "Courier New"', off: 1 }
const widths = new Map<number, number>()

function measured(): number {
  const { document } = realm()
  if (!document?.body) return FOOT_CELL.w
  try {
    const probe = document.createElement('span')
    probe.style.font = PROBE.font
    probe.style.position = 'absolute'
    probe.style.whiteSpace = 'pre'
    probe.textContent = '0'.repeat(PROBE.chars)
    document.body.appendChild(probe)
    const wide = probe.getBoundingClientRect().width / PROBE.chars
    probe.remove()

    // Another font answered, or none was laid out: the cell as it was measured.
    return Math.abs(wide - FOOT_CELL.w) < PROBE.off ? wide : FOOT_CELL.w
  } catch {
    return FOOT_CELL.w
  }
}

/** How wide the app's cell is on this screen, in points: 8.4, or what the system rounds that to. */
export function cellWidth(): number {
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

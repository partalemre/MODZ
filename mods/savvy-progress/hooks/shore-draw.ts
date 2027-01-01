import { INK_NAMES } from './shore-ink'
import type { InkName } from './shore-ink'
import type { SkyLook } from './sky-look'
import type { Scheme } from './sky-palette'
import type { Sky } from './sun'

// How the shore behind the chat is written down (backdrop-*.ts): every shape names its ink by a class, `f-` to fill, `s-`
// to stroke and `c-` for a gradient's stop, so one drawing serves a dark and a light window and a change of hour moves
// the colours themselves. Lengths are the window's own pixels; the land is measured up from the window's foot.

/** How often anything of the picture moves, in times a second. Whatever moves has the whole window painted again, so
 *  every mover steps on this one beat: many things moving cost what one does. */
export const BEAT = 6

/** A length as short as it can be written. */
export const n1 = (v: number): string => String(Math.round(v * 10) / 10)
/** The same to a whole pixel, where half of one is not missed. */
export const n0 = (v: number): number => Math.round(v)
/** A seeded number in [0, 1): what it places stands there at every draw. */
export const rnd = (i: number, salt: number): number => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453

  return v - Math.floor(v)
}
export const times = <T>(count: number, make: (i: number) => T): T[] => Array.from({ length: count }, (_, i) => make(i))

/** A layer measured from the window's bottom left corner: its own y grows downward, so the land is at negative y. */
export const fromFoot = (inner: string): string => `<svg x="0" y="100%" width="100%" height="1" overflow="visible">${inner}</svg>`

type Stop = readonly [at: number, ink: InkName, alpha?: number]
const stops = (list: readonly Stop[]): string => list.map(([at, ink, alpha]) => `<stop class="c-${ink}" offset="${at}"${alpha === undefined ? '' : ` stop-opacity="${alpha}"`}/>`).join('')
/** A gradient from the top down. */
export const downward = (id: string, list: readonly Stop[]): string => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(list)}</linearGradient>`
/** A gradient from the middle out. */
export const outward = (id: string, list: readonly Stop[]): string => `<radialGradient id="${id}">${stops(list)}</radialGradient>`

const stepsIn = (seconds: number): number => Math.max(1, Math.round(seconds * BEAT))
/** A loop's timing, on the beat; `late`: how far into it the drawing starts, in seconds. */
export const loop = (name: string, seconds: number, late = 0): string => `animation:${name} ${n1(seconds)}s steps(${stepsIn(seconds)},end) ${late === 0 ? '0s' : `-${n1(late % seconds)}s`} infinite`
/** As `loop`, for keyframes that stop on the way: each of `parts` stretches takes its own steps, so they stay on the beat. */
export const loopIn = (name: string, seconds: number, parts: number, late = 0): string => `animation:${name} ${n1(seconds)}s steps(${stepsIn(seconds / parts)},end) ${late === 0 ? '0s' : `-${n1(late % seconds)}s`} infinite`
/** A class that slides by `by` px in `seconds` and begins again. */
export const slide = (name: string, by: number, seconds: number, late = 0): string => `.${name}{${loop(name, seconds, late)}}@keyframes ${name}{to{transform:translateX(${n1(by)}px)}}`

const PROPERTY = { f: 'fill', s: 'stroke', c: 'stop-color' } as const
const USED = /\b([fsc])-([a-z]+\d?)\b/g
const isInk = (name: string): name is InkName => (INK_NAMES as readonly string[]).includes(name)

const told = (inks: Readonly<Record<InkName, string>>, names: readonly InkName[]): string => names.map(name => `--${name}:${inks[name]}`).join(';')

/** The style of every ink `drawn` names, under `sky` in both schemes. `was`: the sky it moves on from, whose colours turn
 *  into these over `seconds`, `elapsed` of them gone. */
export function inkCss(drawn: string, { sky, look, was }: { sky: Sky; look: SkyLook; was?: { sky: Sky; seconds: number; elapsed: number } | undefined }): string {
  const classes = new Map<string, string>()
  const names = new Set<InkName>()
  for (const [cls, kind, name] of drawn.matchAll(USED)) {
    if (name === undefined || !isInk(name) || kind === undefined) continue
    names.add(name)
    classes.set(cls, `.${cls}{${PROPERTY[kind as keyof typeof PROPERTY]}:var(--${name})}`)
  }
  const used = INK_NAMES.filter(name => names.has(name))
  const root = (scheme: Scheme): string => `.b-root{${told(look.inks(sky, scheme), used)}${was === undefined ? '' : `;animation:b-hue-${scheme} ${was.seconds}s steps(${stepsIn(was.seconds)},end) ${n1(-was.elapsed)}s backwards`}}`
  // A colour kept in a property moves from one to the other only where the property is known to be a colour; where it is
  // not, the colours change over at once, halfway. Its `<` is written as CSS writes it: a bare one would open a tag.
  const turning = was === undefined ? '' : used.map(name => `@property --${name}{syntax:"\\3c color>";inherits:true;initial-value:#000}`).join('') + (['dark', 'light'] as const).map(scheme => `@keyframes b-hue-${scheme}{from{${told(look.inks(was.sky, scheme), used)}}}`).join('')

  return `${turning}${root('light')}
@media (prefers-color-scheme: dark){${root('dark')}}
${[...classes.values()].join('')}`
}

// At rest nobody waits on the picture, so its loops take two steps for every three: a third less to paint.
const REST = 2 / 3
/** The loops of `css` at the pace of a resting session. */
export const atRest = (css: string): string => css.replace(/(s steps\()(\d+)(,end\))/g, (_, before: string, steps: string, after: string) => `${before}${Math.max(1, Math.round(Number(steps) * REST))}${after}`)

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
export const BEAT = 8
/** `seconds` on a moment every loop's beat falls on, at work and at rest. A loop that starts anywhere else moves between
 *  the others' beats and has the window painted for itself alone: palms that did took the picture from 12 repaints a
 *  second to 30. */
export const onBeat = (seconds: number): number => Math.round(seconds * 2) / 2

/** A length as short as it can be written. */
export const n1 = (v: number): string => String(Math.round(v * 10) / 10)
/** The same to a whole pixel, where half of one is not missed. */
export const n0 = (v: number): number => Math.round(v)
const percent = (share: number): string => String(Math.round(share * 1000) / 10)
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
/** As `loopIn`, for what changes so little in a beat that nobody would see it: on every other beat. */
export const loopSlow = (name: string, seconds: number, parts: number, late = 0): string => loopIn(name, seconds, parts * 2, late)
// So many pixels in a beat or fewer are as well made in every other one: what slides is as wide as the window.
const CREEP = 1.6
/** A class that slides by `by` px in `seconds` and begins again. */
export const slide = (name: string, by: number, seconds: number, late = 0): string => `.${name}{${(Math.abs(by) / (seconds * BEAT) < CREEP ? loopSlow : loopIn)(name, seconds, 1, late)}}@keyframes ${name}{to{transform:translateX(${n1(by)}px)}}`

const PROPERTY = { f: 'fill', s: 'stroke', c: 'stop-color' } as const
const USED = /\b([fsc])-([a-z]+\d?)\b/g
const isInk = (name: string): name is InkName => (INK_NAMES as readonly string[]).includes(name)

// A change of sky: each colour is mixed from the old one and the new by one share, `--b-t`, which goes up a beat at a time.
// A share kept so needs no `@property` (whose syntax cannot be written here: the engine refuses a backslash, and a bare
// `<` opens a tag), since it never moves between two of its steps.
const turnCss = (seconds: number): string => {
  const steps = stepsIn(seconds)

  return `@keyframes b-turn{${times(steps, i => `${percent(i / steps)}%{--b-t:${percent(i / steps)}%}`).join('')}}`
}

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
  const told = (scheme: Scheme): string => {
    const now = look.inks(sky, scheme)
    const before = was === undefined ? now : look.inks(was.sky, scheme)

    return used.map(name => `--${name}:${before[name] === now[name] ? now[name] : `color-mix(in srgb,${now[name]} var(--b-t),${before[name]})`}`).join(';')
  }
  const root = (scheme: Scheme): string => `.b-root{${told(scheme)}}`
  const turning = was === undefined ? '' : `${turnCss(was.seconds)}.b-root{--b-t:100%;animation:b-turn ${was.seconds}s steps(1,end) ${n1(-was.elapsed)}s backwards}`

  return `${turning}${root('light')}
@media (prefers-color-scheme: dark){${root('dark')}}
${[...classes.values()].join('')}`
}

// At rest nobody waits on the picture, so its loops take every other step: half as much to paint.
const REST = 1 / 2
/** The loops of `css` at the pace of a resting session. */
export const atRest = (css: string): string => css.replace(/(s steps\()(\d+)(,end\))/g, (_, before: string, steps: string, after: string) => `${before}${Math.max(1, Math.round(Number(steps) * REST))}${after}`)

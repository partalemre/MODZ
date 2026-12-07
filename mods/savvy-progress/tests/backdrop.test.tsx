// The backdrop behind the conversation (hooks/backdrop-scene.ts): the strip's sky by the hour, with the session's
// state said by the sky. Its drawing must stay the same while nothing it shows changed, fit what the desktop takes,
// and be drawn only where a look names this mod's scene.
import { expect } from 'claude-code/testing'

import { backdropKey, backdropSvg, SKY_SCENE } from '../hooks/backdrop-scene'
import type { BackdropSpec } from '../hooks/backdrop-scene'
import { skyOf } from '../hooks/sun'
import { test, SECOND, mainStart, setup } from './fixtures'

// What the desktop draws of a scene of many short tags (look.md, Length): above this it can leave the scene out.
const DESKTOP_ROOM = 55_000
const NIGHT: BackdropSpec = { sky: { phase: 'night', at: 0.3 }, mood: 'sleeping' }
const HEAVIEST: BackdropSpec = { sky: { phase: 'night', at: 0.3, weather: 'storm' }, mood: 'working' }
const SPECS: BackdropSpec[] = [
  NIGHT,
  HEAVIEST,
  { sky: { phase: 'day', at: 0.5 }, mood: 'happy' },
  { sky: { phase: 'dusk', at: 0.97 }, mood: 'working' },
  { sky: { phase: 'dawn', at: 0.02, weather: 'snow' }, mood: 'worried' },
]

test('the same sky and mood always give the very same drawing, and each hour its own', () => {
  for (const spec of SPECS) expect(backdropSvg(spec)).toBe(backdropSvg(spec))
  expect(new Set(SPECS.map(backdropSvg)).size).toBe(SPECS.length)
  // The sun's place moves in coarse steps: a few minutes on, the drawing is the same and its loops go on.
  expect(backdropSvg({ sky: { phase: 'day', at: 0.5 }, mood: 'happy' })).toBe(backdropSvg({ sky: { phase: 'day', at: 0.51 }, mood: 'happy' }))
})

test('every drawing is one the desktop takes: short enough, pure vector, ids with a hyphen, still under reduced motion', () => {
  for (const spec of SPECS) {
    const svg = backdropSvg(spec)
    expect(svg.length).toBeLessThan(DESKTOP_ROOM)
    expect(/<image|<text|href|&|<!\[CDATA/.test(svg)).toBe(false)
    expect([...svg.matchAll(/ id="([^"]+)"/g)].every(found => found[1]?.includes('-'))).toBe(true)
    expect(svg).toContain('preserveAspectRatio="xMidYMax slice"')
    expect(svg).toContain('@media (prefers-reduced-motion: reduce){*{animation:none!important}}')
    expect(svg).toContain(':root{color-scheme:light dark}')
  }
})

test('the sky says what the session does: embers and a glowing horizon while a turn runs, neither at rest', () => {
  const working = backdropSvg({ sky: { phase: 'day', at: 0.5 }, mood: 'working' })
  const resting = backdropSvg({ sky: { phase: 'day', at: 0.5 }, mood: 'sleeping' })

  expect(working).toContain('<rect class="b-em"')
  expect(resting).not.toContain('<rect class="b-em"')
  // The horizon takes the turn's colour: live work, an answered turn, a failed one; none once rested.
  const glowOf = (svg: string) => /id="b-g-mood"><stop offset="0" stop-color="(#[0-9A-F]{6})"/.exec(svg)?.[1]
  expect(glowOf(working)).toBe('#E58A5F')
  expect(glowOf(backdropSvg({ sky: { phase: 'day', at: 0.5 }, mood: 'happy' }))).toBe('#6FC593')
  expect(glowOf(backdropSvg({ sky: { phase: 'day', at: 0.5 }, mood: 'worried' }))).toBe('#F2727F')
  expect(glowOf(resting)).toBeUndefined()
  // Only the live horizon breathes.
  expect(working).toContain('class="b-hz b-breath"')
  expect(backdropSvg({ sky: { phase: 'day', at: 0.5 }, mood: 'happy' })).not.toContain('b-breath"')
})

test('a drawing made again later shows the clouds where they had got to, and steps them back out of sight', () => {
  const day: BackdropSpec = { sky: { phase: 'day', at: 0.5 }, mood: 'sleeping' }
  const later = backdropSvg({ ...day, at: 100_000 })

  // Each cloud goes round at its own pace, the lower (nearer) ones faster, each placed on its round by the clock.
  const rounds = [...later.matchAll(/\.b-c\d\{animation:b-c\d (\d+)s linear -100s infinite\}/g)].map(found => Number(found[1]))
  expect(rounds).toHaveLength(3)
  expect(new Set(rounds).size).toBe(3)
  expect(backdropSvg({ ...day, at: 600_000 })).toContain(`linear -${600 % (rounds[0] ?? 1)}s infinite`)
  expect(backdropSvg(day)).toContain('s linear -0s infinite')
  expect(backdropKey(day)).toBe(backdropKey({ ...day, at: 100_000 }))
  // Each cloud leaves at the window's right edge and comes back from beyond its left one, in one stroke.
  const steps = [...later.matchAll(/@keyframes b-c\d\{[\d.]+%\{transform:translateX\((\d+)px\);animation-timing-function:steps\(1,end\)\}[\d.]+%\{transform:translateX\((-\d+)px\)\}\}/g)]
  expect(steps).toHaveLength(3)
  // A fair cloud is 17 cells of 6 with a cell of puff past each half: 2 × 10 cells of 6.
  expect(steps.every(step => Number(step[1]) - Number(step[2]) === 1600 + 120)).toBe(true)
})

test('snow and rain are drawn in their own inks: a flake is filled, a drop is a stroke', () => {
  const snow = backdropSvg({ sky: { phase: 'day', at: 0.5, weather: 'snow' }, mood: 'sleeping' })
  const rain = backdropSvg({ sky: { phase: 'day', at: 0.5, weather: 'rain' }, mood: 'sleeping' })

  expect(snow).toContain('<rect class="b-fall b-flake"')
  expect(rain).toContain('<path class="b-fall b-drop"')
  // No rule that every falling thing carries may take a flake's fill away.
  expect(/\.b-fall\{[^}]*fill:none/.test(snow)).toBe(false)
  expect(snow).toContain('.b-drop{fill:none')
  // A flake fades in and out, so its step back up is never seen.
  expect(snow).toContain('@keyframes b-fall{0%{transform:translate(18px,-60px);opacity:0}')
})

test('the sky moves gently: the light breathes, a rare shooting star by night, a dull sky`s deck sways; at rest each is in its place', () => {
  const night = backdropSvg({ ...NIGHT, at: 250_000 })
  const day = backdropSvg({ sky: { phase: 'day', at: 0.5 }, mood: 'sleeping' })
  const rain = backdropSvg({ sky: { phase: 'day', at: 0.5, weather: 'rain' }, mood: 'sleeping', at: 250_000 })

  expect(day).toContain('<circle class="b-glow"')
  expect(day).toMatch(/\.b-glow\{animation:b-glow \d+s ease-in-out -0s infinite\}@keyframes b-glow\{50%\{opacity:\.\d+\}\}/)
  // Placed on its beat by the clock, like every loop here: a drawing made again during a turn carries it on.
  expect(night).toContain('.b-glow{animation:b-glow 11s ease-in-out -8s infinite}')
  // The shooting star crosses once a round, placed by the clock, and with no motion it is not there at all.
  expect(night).toMatch(/<path class="b-meteor" style="animation-delay:-56s"/)
  expect(night).toMatch(/\.b-meteor\{[^}]*opacity:0;animation:b-meteor 97s linear infinite\}/)
  expect(day).not.toContain('class="b-meteor"')
  expect(backdropSvg(HEAVIEST)).not.toContain('class="b-meteor"')
  // The deck sways on its own round, placed by the clock; at rest it hangs where it is drawn.
  expect(rain).toMatch(/<g class="b-sway" style="animation-delay:-90s"><g mask=/)
  expect(rain).toMatch(/@keyframes b-sway\{50%\{transform:translateX\(-\d+px\)\}\}/)
  // Every one of these loops stops under reduced motion.
  for (const svg of [night, day, rain]) expect(svg).toContain('@media (prefers-reduced-motion: reduce){*{animation:none!important}}')
})

test('stars come out at night only, and a dull sky hides them', () => {
  expect(backdropSvg(NIGHT)).toContain('class="b-star"')
  // The moon has an ink for paper too: a pale one would not show in a light window.
  expect(backdropSvg(NIGHT)).toMatch(/\.b-moon\{fill:#7C88B0\}[^]*prefers-color-scheme: dark[^]*\.b-moon\{fill:#E8E6DA\}/)
  expect(backdropSvg({ sky: { phase: 'day', at: 0.5 }, mood: 'sleeping' })).not.toContain('class="b-star"')
  expect(backdropSvg(HEAVIEST)).not.toContain('class="b-star"')
})

const MINUTE = 60 * SECOND
const BACKDROP = { plugin: 'savvy-progress', component: 'Backdrop', viewport: { columns: 140, rows: 40 } } as const
const sceneProps = (scene: string) => ({ scene, plugin: 'skins', glass: false })

test('desktop: the scene a look names is drawn as one moving frame, kept as time passes, and follows the turn', async ($: any, on: any) => {
  const { clock } = await setup($, on)
  const mount = () => $.ui.mount({ ...BACKDROP, surface: 'desktop', props: sceneProps(SKY_SCENE) })
  const svg = await (await mount()).find({ type: 'Svg' })

  expect(svg?.props?.isInteractive).toBe(true)
  expect(svg?.props?.source).not.toContain('<rect class="b-em"')
  expect(String(svg?.props?.alt)).toContain('gökyüzü')
  // A minute on nothing it shows has changed: the very same drawing, so the app keeps its frame.
  await clock.advance(60 * SECOND)
  expect((await (await mount()).find({ type: 'Svg' }))?.props?.source).toBe(svg?.props?.source)
  await mainStart($, 'devam')
  expect((await (await mount()).find({ type: 'Svg' }))?.props?.source).toContain('<rect class="b-em"')
})

test('desktop: with no turn running the sky still follows the hour', async ($: any, on: any) => {
  // A spot on the equator, and the first minute after a noon at which its sky shows something new.
  const place = { lat: 0, lon: 0 }
  const keyAt = (at: number) => backdropKey({ sky: skyOf(at, place), mood: 'sleeping' })
  const noon = Date.UTC(2026, 5, 21, 12)
  const moves = Array.from({ length: 120 }, (_, i) => noon + i * MINUTE).find(at => keyAt(at) !== keyAt(noon)) ?? noon
  const { clock } = await setup($, on, { now: moves - 2 * MINUTE, env: { MODZ_PLACE: '0,0' } })
  const ui = await $.ui.mount({ ...BACKDROP, surface: 'desktop', props: sceneProps(SKY_SCENE) })
  const sourceOf = async () => (await ui.find({ type: 'Svg' }))?.props?.source as string
  const before = await sourceOf()

  // An idle session looks at the hour every five minutes: by its next look the sun has moved a step, and the
  // drawing on screen is made again by itself.
  await clock.advance(6 * MINUTE)
  expect(await sourceOf()).not.toBe(before)
})

test("desktop: another look's backdrop is left to whoever set it, whatever it is called", async ($: any, on: any) => {
  await setup($, on)
  const other = await $.ui.mount({ ...BACKDROP, surface: 'desktop', props: sceneProps('koi-pond') })
  const namesake = await $.ui.mount({ ...BACKDROP, surface: 'desktop', props: { ...sceneProps(SKY_SCENE), plugin: 'koi' } })

  expect(await other.find({ type: 'Svg' })).toBeUndefined()
  expect(await namesake.find({ type: 'Svg' })).toBeUndefined()
})

// The backdrop behind the conversation (hooks/backdrop-scene.ts): the strip's sky by the hour, with the session's
// state said by the sky. Its drawing must stay the same while nothing it shows changed, fit what the desktop takes,
// and be drawn only where a look names this mod's scene.
import { expect } from 'claude-code/testing'

import { litPart } from '../hooks/backdrop-light'
import { backdropKey, backdropSvg, SKY_SCENE, worldSvg } from '../hooks/backdrop-scene'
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

  expect(working).toContain('<g class="b-em"')
  expect(resting).not.toContain('<g class="b-em"')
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
  // Each cloud leaves at the window's right edge and comes back from beyond its left one, in one stroke, and goes
  // there a pixel at a time: a smooth run would paint it anew at every frame.
  const steps = [...later.matchAll(/@keyframes b-c\d\{0%\{animation-timing-function:steps\((\d+),end\)\}[\d.]+%\{transform:translateX\((\d+)px\);animation-timing-function:steps\(1,end\)\}[\d.]+%\{transform:translateX\(-(\d+)px\);animation-timing-function:steps\((\d+),end\)\}\}/g)].map(found => found.slice(1).map(Number))
  expect(steps).toHaveLength(3)
  for (const [there = 0, right = 0, left = 0, home = 0] of steps) {
    expect(there).toBe(right)
    expect(home).toBe(left)
    // The way round is the window's width and the cloud's own, so it is out of sight on both sides as it steps.
    expect(right + left).toBeGreaterThan(1600 + 160)
  }
})

test('the wind is seen: harder, the clouds hurry, it breathes over the window, leaves fly and the mill turns faster', () => {
  const blown = (wind: 0 | 1 | 2) => worldSvg({ sky: { phase: 'day', at: 0.5, weather: 'cloudy', wind }, mood: 'sleeping' })
  const [still, breezy, windy] = [blown(0), blown(1), blown(2)]
  const roundOf = (svg: string) => Number(/animation:b-c0 (\d+)s/.exec(svg)?.[1])
  const count = (svg: string, piece: string) => svg.split(`class="${piece}"`).length - 1

  expect(roundOf(still)).toBeGreaterThan(roundOf(breezy))
  expect(roundOf(breezy)).toBeGreaterThan(roundOf(windy))
  expect([still, breezy, windy].map(svg => count(svg, 'b-breeze'))).toEqual([0, 2, 4])
  expect([still, breezy, windy].map(svg => count(svg, 'b-leaf') > 0)).toEqual([false, false, true])
  const millOf = (svg: string) => Number(/b-sails" style="animation-duration:(\d+)s/.exec(svg)?.[1])
  expect(millOf(still)).toBeGreaterThan(millOf(windy))
  // A new wind is a new drawing, or it would only show at the next change of hour.
  expect(new Set([0, 1, 2].map(wind => backdropKey({ sky: { phase: 'day', at: 0.5, wind: wind as 0 | 1 | 2 }, mood: 'sleeping' }))).size).toBe(3)
})

test('the moon stands in its own phase: new, growing on the right, full, waning on the left', () => {
  expect(litPart(0, 20)).toBe('')
  const pathOf = (phase: number) => litPart(phase, 20)
  expect(new Set([1, 2, 3, 4, 5, 6, 7].map(pathOf)).size).toBe(7)
  // The outer rim runs down the right side while it grows (the arc's sweep), down the left as it wanes.
  for (const phase of [1, 2, 3]) expect(pathOf(phase)).toMatch(/^M0 -20A20 20 0 0 1 0 20/)
  for (const phase of [5, 6, 7]) expect(pathOf(phase)).toMatch(/^M0 -20A20 20 0 0 0 0 20/)
  const night = (moon: number) => backdropSvg({ sky: { phase: 'night', at: 0.3, moon }, mood: 'sleeping' })
  expect(night(0)).not.toContain('class="b-sun b-moon"')
  expect(night(4)).toContain('class="b-sun b-moon"')
  expect(backdropKey({ sky: { phase: 'night', at: 0.3, moon: 2 }, mood: 'sleeping' })).not.toBe(backdropKey({ sky: { phase: 'night', at: 0.3, moon: 3 }, mood: 'sleeping' }))
})

test('snow and rain fall as a few whole sheets, each moving by one tile, never a clock for every drop', () => {
  const falls = (weather: 'snow' | 'rain' | 'storm', wind: 0 | 2 = 0) => worldSvg({ sky: { phase: 'day', at: 0.5, weather, wind }, mood: 'sleeping' })
  const sheets = (svg: string) => [...svg.matchAll(/<pattern id="b-f-\d" width="\d+" height="(\d+)" [^>]*matrix\(1 0 (-?[\d.]+) 1 0 0\)"><path class="(b-\w+) [^>]*>.*?--b-x:(-?\d+)px;--b-y:(\d+)px/g)].map(([, tall, lean, ink, x, y]) => ({ tall: Number(tall), lean: Number(lean), ink, x: Number(x), y: Number(y) }))

  expect(sheets(falls('rain')).map(sheet => sheet.ink)).toEqual(['b-drop', 'b-drop'])
  expect(sheets(falls('snow')).map(sheet => sheet.ink)).toEqual(['b-flake', 'b-flake', 'b-flake'])
  for (const svg of [falls('rain'), falls('snow'), falls('storm', 2)]) {
    expect(svg.split('class="b-fall"').length - 1).toBeLessThanOrEqual(3)
    // Down one tile along its lean, a sheet lies on the same picture, so its step back is not seen.
    for (const sheet of sheets(svg)) {
      expect(sheet.y).toBe(sheet.tall)
      expect(Math.abs(sheet.x - sheet.lean * sheet.tall)).toBeLessThanOrEqual(0.5)
    }
  }
  // The wind drives it aside.
  expect(Math.abs(sheets(falls('rain', 2))[0]?.x ?? 0)).toBeGreaterThan(Math.abs(sheets(falls('rain'))[0]?.x ?? 0) * 3)
})

test('the sky moves gently: the light breathes, a rare shooting star by night, a dull sky`s deck sways; at rest each is in its place', () => {
  const night = backdropSvg({ ...NIGHT, at: 250_000 })
  const day = backdropSvg({ sky: { phase: 'day', at: 0.5 }, mood: 'sleeping' })
  const rain = backdropSvg({ sky: { phase: 'day', at: 0.5, weather: 'rain' }, mood: 'sleeping', at: 250_000 })

  expect(day).toContain('<circle class="b-glow"')
  expect(day).toMatch(/\.b-glow\{animation:b-glow \d+s steps\(\d+,end\) -0s infinite\}@keyframes b-glow\{50%\{opacity:\.\d+\}\}/)
  // Placed on its beat by the clock, like every loop here: a drawing made again during a turn carries it on.
  expect(night).toContain('.b-glow{animation:b-glow 11s steps(44,end) -8s infinite}')
  // The shooting star crosses once a round, placed by the clock, and with no motion it is not there at all.
  expect(night).toMatch(/<path class="b-meteor" style="animation-delay:-56s"/)
  expect(night).toMatch(/\.b-meteor\{[^}]*opacity:0;animation:b-meteor 97s linear infinite\}/)
  expect(day).not.toContain('class="b-meteor"')
  expect(backdropSvg(HEAVIEST)).not.toContain('class="b-meteor"')
  // The deck sways on its own round, placed by the clock; at rest it hangs where it is drawn.
  expect(rain).toMatch(/<g class="b-sway" style="animation-duration:190s;animation-delay:-60s">/)
  expect(rain).toMatch(/@keyframes b-sway\{to\{transform:translateX\(-\d+px\)\}\}/)
  // Every one of these loops stops under reduced motion.
  for (const svg of [night, day, rain]) expect(svg).toContain('@media (prefers-reduced-motion: reduce){*{animation:none!important}}')
})

test('stars come out at night only, and a dull sky hides them', () => {
  expect(backdropSvg(NIGHT)).toContain('class="b-star"')
  // The moon has an ink for a light window too: its night is a pale blue, and only near white stands off that.
  expect(backdropSvg(NIGHT)).toMatch(/\.b-moon\{fill:#FDFBF2\}[^]*prefers-color-scheme: dark[^]*\.b-moon\{fill:#E8E6DA\}/)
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
  expect(svg?.props?.source).not.toContain('<g class="b-em"')
  expect(String(svg?.props?.alt)).toContain('gökyüzü')
  // A minute on nothing it shows has changed: the very same drawing, so the app keeps its frame.
  await clock.advance(60 * SECOND)
  expect((await (await mount()).find({ type: 'Svg' }))?.props?.source).toBe(svg?.props?.source)
  await mainStart($, 'devam')
  expect((await (await mount()).find({ type: 'Svg' }))?.props?.source).toContain('<g class="b-em"')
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

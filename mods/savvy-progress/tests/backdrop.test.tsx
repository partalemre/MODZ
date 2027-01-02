// The backdrop behind the conversation (hooks/backdrop-scene.ts): the strip's sky by the hour, with the session's
// state said by the sky. Its drawing must stay the same while nothing it shows changed, fit what the desktop takes,
// and be drawn only where a look names this mod's scene.
import { expect } from 'claude-code/testing'

import { litPart } from '../hooks/backdrop-light'
import { backdropKey, backdropSvg, SKY_SCENE } from '../hooks/backdrop-scene'
import type { BackdropSpec } from '../hooks/backdrop-scene'
import { skyOf, WHERES } from '../hooks/sun'
import { test, SECOND, mainStart, setup } from './fixtures'

// What the desktop takes (docs/ENGINE-FACTS.md): so many characters at most. Many short tags fill it up sooner than a few
// long ones, so the shore is few paths. The fullest drawing of all, Istanbul on a cloudy autumn night at work, has 390.
const DESKTOP_ROOM = 115_000
const TAGS_MOST = 400
const NIGHT: BackdropSpec = { sky: { phase: 'night', at: 0.3 }, mood: 'sleeping' }
const HEAVIEST: BackdropSpec = { sky: { phase: 'night', at: 0.3, weather: 'storm' }, mood: 'working' }
const SPECS: BackdropSpec[] = [
  NIGHT,
  HEAVIEST,
  { sky: { phase: 'day', at: 0.5 }, mood: 'happy' },
  { sky: { phase: 'dusk', at: 0.97 }, mood: 'working' },
  { sky: { phase: 'dawn', at: 0.02, weather: 'snow' }, mood: 'worried' },
  { sky: { phase: 'day', at: 0.5, season: 'winter', weather: 'rain', where: 'istanbul' }, mood: 'working' },
  { sky: { phase: 'night', at: 0.5, season: 'spring', weather: 'cloudy', where: 'istanbul' }, mood: 'working' },
  { sky: { phase: 'day', at: 0.5, season: 'summer', where: 'tropic' }, mood: 'sleeping' },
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
    expect(svg.match(/<[a-z]/gi)?.length).toBeLessThan(TAGS_MOST)
    expect(/undefined|NaN/.test(svg)).toBe(false)
    expect(/<image|<text|href|&|<!\[CDATA|\\/.test(svg)).toBe(false)
    expect([...svg.matchAll(/ id="([^"]+)"/g)].every(found => found[1]?.includes('-'))).toBe(true)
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
  // The lighthouse turns its lamp at work at any hour; at rest only when it is dark.
  expect([working, resting, backdropSvg(NIGHT)].map(svg => svg.includes('class="b-beam"'))).toEqual([true, false, true])
})

test('a drawing made again later shows the clouds where they had got to, and their round has no end to see', () => {
  const day: BackdropSpec = { sky: { phase: 'day', at: 0.5 }, mood: 'sleeping' }
  const later = backdropSvg({ ...day, at: 100_000 })

  // The far clouds hang still; the nearer ones go by as one, placed on their round by the clock: a moving layer as wide
  // as the window is blended anew at every frame, so there is one.
  expect(later).toMatch(/\.b-c\{animation:b-c [\d.]+s steps\(\d+,end\) -100s infinite\}/)
  expect(later.split('fill="url(#b-c-').length - 1).toBe(2)
  expect(later.split('<rect class="b-c"').length - 1).toBe(1)
  expect(backdropKey(day)).toBe(backdropKey({ ...day, at: 100_000 }))
  // A round is as long as the tile the row is laid in, so its step back lands on the same picture.
  const way = /@keyframes b-c\{to\{transform:translateX\((\d+)px\)\}\}/.exec(later)?.[1]
  expect(later).toContain(`<pattern id="b-c-near" width="${way}"`)
})

// How often each endless loop of a drawing moves, in times a second: its steps count for each stretch between two of its
// keyframes, so one with a keyframe in the middle moves twice as often as it is written.
function pacesOf(svg: string): Map<string, number> {
  const stretches = new Map([...svg.matchAll(/@keyframes (b-\w+)\{((?:[\d.%,a-z]+\{[^}]*\})+)\}/g)].map(([, name, body = '']) => {
    const stops = new Set([...body.matchAll(/([\d.%,a-z]+)\{/g)].flatMap(([, at = '']) => at.split(',')).map(at => (at === 'from' ? '0%' : at === 'to' ? '100%' : at)))

    return [name, new Set([...stops, '0%', '100%']).size - 1]
  }))

  return new Map([...svg.matchAll(/animation:(b-\w+) ([\d.]+)s ([^;}"]*)infinite/g)].map(([, name = '', seconds, rest = '']) => [name, (Number(/steps\((\d+),end\)/.exec(rest)?.[1] ?? Infinity) * (stretches.get(name) ?? 1)) / Number(seconds)]))
}

test('whatever moves without end steps on one beat, and on a slower one while the session rests', () => {
  // What glides or falls moves a few times in a beat, and what opens and shuts has two pictures or none at all.
  const SWIFT = { 'b-breeze': 3, 'b-leaf': 3 } as const
  const PICTURES = ['b-flap', 'b-sheet', 'b-meteor']
  for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
    for (const weather of ['clear', 'cloudy', 'rain', 'snow', 'fog', 'storm'] as const) {
      for (const [mood, beat] of [['working', 8], ['sleeping', 4]] as const) {
        for (const [name, pace] of pacesOf(backdropSvg({ sky: { phase, at: 0.5, weather, wind: 2 }, mood }))) {
          if (PICTURES.includes(name)) continue
          const most = name === 'b-snow' ? 2 * beat : name === 'b-fall' ? 24 : (SWIFT[name as keyof typeof SWIFT] ?? 1) * beat
          expect([name, phase, weather, mood, pace, pace <= most + 0.02]).toEqual([name, phase, weather, mood, pace, true])
        }
      }
    }
  }
})

// The moments of a round at which each endless loop of a drawing changes its picture, in shares of a beat.
function momentsOf(svg: string, beat: number): [string, number][] {
  const loops = [...svg.matchAll(/animation:(b-\w+) ([\d.]+)s (?:steps\((\d+),end\)) ?(-?[\d.]+s)? ?infinite/g)]
  const late = [...svg.matchAll(/animation-delay:(-?[\d.]+)s/g)].map(([, at]): [string, number] => ['delay', Number(at) * beat])

  return [...late, ...loops.map(([, name = '', , , delay = '0s']): [string, number] => [name, Number.parseFloat(delay) * beat])]
}

test('no loop starts off the beat: one that does has the whole window painted for itself alone', () => {
  for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
    for (const season of ['summer', 'winter'] as const) {
      for (const [mood, beat] of [['working', 8], ['sleeping', 4]] as const) {
        for (const at of [0, 77_000, 86_500_000]) for (const [name, moment] of momentsOf(backdropSvg({ sky: { phase, at: 0.5, season, wind: 1 }, mood, at }), beat)) expect([name, mood, Number.isInteger(moment)]).toEqual([name, mood, true])
      }
    }
  }
})

test('the sea has company on a calm day and a winter night, and none in a storm or in fog', () => {
  const seen = (sky: BackdropSpec['sky'], at = 0) => backdropSvg({ sky, mood: 'sleeping', at })
  const day = { phase: 'day', at: 0.5 } as const
  const winter = { phase: 'night', at: 0.5, season: 'winter', where: 'north' } as const

  for (const piece of ['class="b-pod"', 'class="b-whale"', 'class="b-mill"', 'class="b-smoke']) expect([piece, seen(day).includes(piece)]).toEqual([piece, true])
  for (const weather of ['storm', 'fog'] as const) expect(seen({ ...day, weather })).not.toContain('b-pod')
  // A balloon and the northern lights come on some days and not on others, and keep to their own sky.
  const DAY_MS = 86_400_000
  const daysOf = (sky: BackdropSpec['sky'], piece: string) => Array.from({ length: 40 }, (_, i) => seen(sky, i * DAY_MS).includes(piece)).filter(Boolean).length
  for (const [sky, piece] of [[day, 'class="b-air"'], [winter, 'class="b-veil"']] as const) {
    expect(daysOf(sky, piece)).toBeGreaterThan(8)
    expect(daysOf(sky, piece)).toBeLessThan(36)
  }
  expect(daysOf({ ...winter, season: 'summer' }, 'b-veil')).toBe(0)
  expect(daysOf(winter, 'b-air')).toBe(0)
  // None of it belongs over Istanbul, whose strait has its dolphins; nor a balloon in winter.
  expect([daysOf({ ...day, where: 'istanbul' }, 'class="b-air"'), daysOf({ ...winter, where: 'istanbul' }, 'b-veil'), daysOf({ ...day, season: 'winter' }, 'class="b-air"')]).toEqual([0, 0, 0])
  expect([seen({ ...day, where: 'istanbul' }).includes('class="b-whale"'), seen({ ...day, where: 'istanbul' }).includes('class="b-pod"')]).toEqual([false, true])
})

test('the wind is seen: harder, the clouds hurry, it breathes over the window, leaves fly and the palms bend further', () => {
  const blown = (wind: 0 | 1 | 2) => backdropSvg({ sky: { phase: 'day', at: 0.5, weather: 'cloudy', wind, where: 'tropic' }, mood: 'sleeping' })
  const [still, breezy, windy] = [blown(0), blown(1), blown(2)]
  const roundOf = (svg: string) => Number(/animation:b-c ([\d.]+)s/.exec(svg)?.[1])
  const count = (svg: string, piece: string) => svg.split(`class="${piece}`).length - 1

  expect(roundOf(still)).toBeGreaterThan(roundOf(breezy))
  expect(roundOf(breezy)).toBeGreaterThan(roundOf(windy))
  expect([still, breezy, windy].map(svg => count(svg, 'b-breeze'))).toEqual([0, 2, 4])
  expect([still, breezy, windy].map(svg => count(svg, 'b-leaf') > 0)).toEqual([false, false, true])
  const bendOf = (svg: string) => Number(/@keyframes b-palm\{50%\{transform:rotate\((\d+)deg/.exec(svg)?.[1])
  expect(bendOf(windy)).toBeGreaterThan(bendOf(still))
  const turnOf = (svg: string) => Number(/animation:b-mill ([\d.]+)s/.exec(svg)?.[1])
  expect(turnOf(windy)).toBeLessThan(turnOf(still))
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
  expect(night(0)).not.toContain('class="b-moon f-sun"')
  expect(night(4)).toContain('class="b-moon f-sun"')
  expect(backdropKey({ sky: { phase: 'night', at: 0.3, moon: 2 }, mood: 'sleeping' })).not.toBe(backdropKey({ sky: { phase: 'night', at: 0.3, moon: 3 }, mood: 'sleeping' }))
})

test('what falls is one sheet that moves by one tile, never a clock for every drop nor a layer for every depth', () => {
  const falls = (weather: 'snow' | 'rain' | 'storm', wind: 0 | 2 = 0, force: 0 | 1 | 2 = 1) => backdropSvg({ sky: { phase: 'day', at: 0.5, weather, wind, force }, mood: 'sleeping' })
  const sheets = (svg: string) => [...svg.matchAll(/<pattern id="b-f-all" width="\d+" height="(\d+)" [^>]*matrix\(1 0 (-?[\d.]+) 1 0 0\)">(.*?)<\/pattern>[^]*?--b-x:(-?\d+)px;--b-y:(\d+)px/g)].map(([, tall, lean, drawn = '', x, y]) => ({ tall: Number(tall), lean: Number(lean), drawn, x: Number(x), y: Number(y) }))

  // Near and far are told apart by their size on the one tile.
  expect(sheets(falls('rain'))[0]?.drawn.split('<path').length).toBe(3)
  expect(sheets(falls('snow'))[0]?.drawn.split('<path').length).toBe(4)
  for (const svg of [falls('rain'), falls('snow'), falls('storm', 2)]) {
    expect(svg.split('class="b-fall"').length - 1).toBe(1)
    expect(sheets(svg)).toHaveLength(1)
    // Down one tile along its lean, a sheet lies on the same picture, so its step back is not seen.
    for (const sheet of sheets(svg)) {
      expect(sheet.y).toBe(sheet.tall)
      expect(Math.abs(sheet.x - sheet.lean * sheet.tall)).toBeLessThanOrEqual(0.5)
    }
  }
  // A drizzle is thin and a downpour thick.
  const dropsOf = (force: 0 | 1 | 2) => (sheets(falls('rain', 0, force))[0]?.drawn.match(/M/g) ?? []).length
  expect([dropsOf(0) < dropsOf(1), dropsOf(1) < dropsOf(2)]).toEqual([true, true])
  // The wind drives it aside.
  expect(Math.abs(sheets(falls('rain', 2))[0]?.x ?? 0)).toBeGreaterThan(Math.abs(sheets(falls('rain'))[0]?.x ?? 0) * 3)
})

test('the shore moves gently: the tide comes and goes, a rare shooting star by night; at rest each is in its place', () => {
  const night = backdropSvg({ ...NIGHT, at: 250_000 })
  const day = backdropSvg({ sky: { phase: 'day', at: 0.5 }, mood: 'sleeping' })

  for (const svg of [night, day]) for (const loop of ['b-tide', 'b-road', 'b-w0']) expect([loop, new RegExp(`\\.${loop}\\{animation:${loop} [\\d.]+s steps\\(\\d+,end\\) -?[\\d.]+s infinite`).test(svg)]).toEqual([loop, true])
  // The shooting star crosses once a round, placed by the clock, and with no motion it is not there at all.
  expect(night).toMatch(/<path class="b-meteor" style="animation-delay:-54s"/)
  expect(night).toMatch(/\.b-meteor\{opacity:0;animation:b-meteor 98s/)
  expect(day).not.toContain('class="b-meteor"')
  expect(backdropSvg(HEAVIEST)).not.toContain('class="b-meteor"')
})

test('stars come out at night only, and a dull sky hides them', () => {
  expect(backdropSvg(NIGHT)).toContain('class="b-star"')
  expect(backdropSvg({ sky: { phase: 'day', at: 0.5 }, mood: 'sleeping' })).not.toContain('class="b-star"')
  expect(backdropSvg(HEAVIEST)).not.toContain('class="b-star"')
})

test('the shore is whole at every hour: what lies across the water, the sea, and the park or the beach', () => {
  const ACROSS = { istanbul: ['class="b-ferry"', 'class="f-dome1"', 'class="f-rose0"'], other: ['class="f-isle0"', 'class="b-mill"'] }
  for (const { sky, mood } of SPECS) {
    const svg = backdropSvg({ sky, mood })
    const ground = sky.where === 'tropic' ? ['class="b-palm"'] : ['url(#b-turf)', 'class="f-iron"', 'class="f-pine1"']
    for (const piece of ['class="f-isle2"', 'class="f-house"', 'url(#b-sea)', 'url(#b-sand)', 'b-tide"', ...ground, ...(sky.where === 'istanbul' ? ACROSS.istanbul : ACROSS.other)]) expect([sky.phase, piece, svg.includes(piece)]).toEqual([sky.phase, piece, true])
    expect(svg.includes('class="b-palm"')).toBe(sky.where === 'tropic')
    // Every ink it names is in its style sheet, for a light window and a dark one.
    const [light = '', dark = ''] = svg.split('@media (prefers-color-scheme: dark)')
    for (const [, name] of svg.matchAll(/var\(--(\w+)\)/g)) for (const sheet of [light, dark]) expect(sheet).toContain(`--${name}:#`)
  }
})

test('no drawing outgrows what the desktop takes, in any season and weather, nor while one weather turns into another', () => {
  const LIMIT = 131_072
  for (const season of ['spring', 'summer', 'autumn', 'winter'] as const)
    for (const phase of ['day', 'night'] as const)
      for (const weather of ['clear', 'cloudy', 'rain', 'snow', 'fog', 'storm'] as const) {
        const sky = { phase, at: 0.5, season, weather, wind: 2, force: 2, where: 'istanbul' } as const
        const svg = backdropSvg({ sky, mood: 'working' })
        expect(svg.length).toBeLessThan(DESKTOP_ROOM)
        expect(svg.match(/<[a-z]/gi)?.length).toBeLessThan(TAGS_MOST)
        expect(backdropSvg({ sky, mood: 'working', at: 2000, was: { at: 0, sky: { ...sky, phase: 'dusk', weather: 'cloudy', wind: 0 } } }).length).toBeLessThan(LIMIT)
      }
})

// Each place is a drawing of its own, so each is measured: what a city's windows, its trees and the falling snow come to
// together is what fills the room.
for (const where of WHERES.filter(one => one !== 'istanbul'))
  test(`${where}: whole, its lamp over the water, and never longer than the desktop takes, in any season or through a change`, () => {
    const LIMIT = 131_072
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const)
      for (const weather of ['cloudy', season === 'winter' ? 'snow' : 'rain'] as const) {
        const sky = { phase: 'night', at: 0.5, season, weather, wind: 2, force: 2, where } as const
        const svg = backdropSvg({ sky, mood: 'working' })
        expect([season, weather, svg.length < DESKTOP_ROOM, (svg.match(/<[a-z]/gi)?.length ?? 0) < TAGS_MOST, /undefined|NaN|<image|<text|href|&|\\/.test(svg)]).toEqual([season, weather, true, true, false])
        // Its one lamp turns while there is work, drawn on the water's side of the near shore.
        expect([[...svg.matchAll(/class="b-beam"/g)].length, svg.indexOf('class="b-beam"') < svg.indexOf('fill="url(#b-sand)"')]).toEqual([1, true])
        if (season === 'spring' || season === 'winter') expect(backdropSvg({ sky, mood: 'working', at: 2000, was: { at: 0, sky: { ...sky, phase: 'dusk', weather: 'cloudy', wind: 0 } } }).length).toBeLessThan(LIMIT)
      }
  })

test('no two places are drawn alike, and each has the ground of its land', () => {
  const drawn = WHERES.map(where => backdropSvg({ sky: { phase: 'day', at: 0.5, season: 'summer', where }, mood: 'sleeping' }))
  expect(new Set(drawn).size).toBe(WHERES.length)
  const kindOf = (svg: string) => (svg.includes('class="f-iron"') ? (svg.includes('class="f-pave"') ? 'park' : 'meadow') : 'sand')
  expect(Object.fromEntries(WHERES.map((where, i) => [where, kindOf(drawn[i] ?? '')]).filter(([, kind]) => kind !== 'park'))).toEqual({ tropic: 'sand', north: 'meadow', desert: 'sand', mountain: 'meadow', plain: 'meadow' })
})

test('the ground goes with the season and the weather: bare trees in winter, snow where it lies, puddles in the rain', () => {
  const drawn = (sky: Partial<BackdropSpec['sky']>) => backdropSvg({ sky: { phase: 'day', at: 0.5, where: 'istanbul', season: 'winter', ...sky }, mood: 'sleeping' })
  const has = (piece: string, ...skies: Partial<BackdropSpec['sky']>[]) => skies.map(sky => drawn(sky).includes(piece))

  expect(has('class="s-bloom"', {}, { season: 'spring' }, { season: 'spring', isWhite: true })).toEqual([false, true, false])
  expect(has('class="s-leaf2"', {}, { season: 'summer' }, { season: 'autumn' })).toEqual([false, true, true])
  expect(has('class="f-pool"', {}, { weather: 'rain' }, { weather: 'snow' })).toEqual([false, true, false])
  // Snow that fell this morning still lies under a clear sky, and none lies while it does not hold.
  expect(has('class="f-pave"', {}, { weather: 'snow' }, { weather: 'clear', isWhite: true }, { weather: 'snow', isWhite: false })).toEqual([true, false, false, true])
  const keys = [{}, { where: 'coast' }, { isWhite: true }, { weather: 'rain', force: 0 }, { weather: 'rain', force: 2 }] as const
  expect(new Set(keys.map(more => backdropKey({ sky: { phase: 'day', at: 0.5, where: 'istanbul', ...more }, mood: 'sleeping' }))).size).toBe(keys.length)
})

test('what stands still is drawn first, in one piece: behind something that moves it is a layer as big as the window', () => {
  for (const { sky } of SPECS) {
    const svg = backdropSvg({ sky: { ...sky, wind: 2 }, mood: 'working' }).replace(/<style>[^]*?<\/style>/, '')
    // Everything that runs without end by its class, or by a style of its own.
    const first = svg.search(/class="[^"]*\bb-(?:tw|meteor|c|sheet|birds|leaf|em|breeze|fall|snow|bank|w\d|road|boat\d|ferry|pod|whale|air|mill|smoke|beam|tide|roll2?)\b|animation:b-/)
    const stands = ['id="b-sky"', 'url(#b-sea)', 'class="f-isle2"', sky.where === 'istanbul' ? 'class="f-rose0"' : 'class="f-isle0"', 'class="f-house"']
    for (const piece of stands) expect([sky.phase, sky.weather, piece, svg.indexOf(piece) >= 0 && svg.indexOf(piece) < first]).toEqual([sky.phase, sky.weather, piece, true])
    // The near shore hides what moves on the water, and only the air moves before it.
    const shore = svg.indexOf('fill="url(#b-sand)"')
    for (const piece of ['class="b-c"', 'class="b-fall"', 'class="b-em"']) if (svg.includes(piece)) expect([piece, svg.indexOf(piece) > shore]).toEqual([piece, true])
  }
})

test('a season has its own drawing', () => {
  const keys = (['spring', 'summer', 'autumn', 'winter'] as const).map(season => backdropKey({ sky: { phase: 'day', at: 0.5, season }, mood: 'sleeping' }))
  expect(new Set(keys).size).toBe(4)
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
  expect(String(svg?.props?.alt)).toContain('kıyı')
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
  const after = await sourceOf()
  expect(after).toContain('<svg')
  expect(after).not.toBe(before)
})

test('desktop: the engine takes every drawing of a change of the hour, not only the steady ones', async ($: any, on: any) => {
  const place = { lat: 0, lon: 0 }
  const noon = Date.UTC(2026, 5, 21, 12)
  const dusk = Array.from({ length: 720 }, (_, i) => noon + i * MINUTE).find(at => skyOf(at, place).phase === 'dusk') ?? noon
  const { clock } = await setup($, on, { now: dusk - MINUTE, env: { MODZ_PLACE: '0,0' } })
  const ui = await $.ui.mount({ ...BACKDROP, surface: 'desktop', props: sceneProps(SKY_SCENE) })
  const shown: string[] = []
  // The next look at the hour is within five minutes; the change it finds plays for seconds.
  for (let i = 0; i < 64 && !shown.at(-1)?.includes('@keyframes b-turn'); i += 1) {
    await clock.advance(5 * SECOND)
    shown.push(String((await ui.find({ type: 'Svg' }))?.props?.source))
  }

  expect(shown.every(source => source.startsWith('<svg'))).toBe(true)
  expect(shown.at(-1)).toContain('@keyframes b-turn')
})

test("desktop: another look's backdrop is left to whoever set it, whatever it is called", async ($: any, on: any) => {
  await setup($, on)
  const other = await $.ui.mount({ ...BACKDROP, surface: 'desktop', props: sceneProps('koi-pond') })
  const namesake = await $.ui.mount({ ...BACKDROP, surface: 'desktop', props: { ...sceneProps(SKY_SCENE), plugin: 'koi' } })

  expect(await other.find({ type: 'Svg' })).toBeUndefined()
  expect(await namesake.find({ type: 'Svg' })).toBeUndefined()
})

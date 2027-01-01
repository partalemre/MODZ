// The sky behind the chat in each look (hooks/sky-look.ts): words over it keep reading in every look and scheme,
// each hour stays its own, a grey look's sky is grey, Tidemark is drawn exactly as before, and a new look draws anew.
import { expect } from 'claude-code/testing'

import { backdropKey, backdropSvg } from '../hooks/backdrop-scene'
import { lchOf } from '../hooks/lch'
import { INK_NAMES } from '../hooks/shore-ink'
import { groundIn, skyLookOf } from '../hooks/sky-look'
import { contrast, gapOf, seenOf } from '../hooks/sky-palette'
import type { Phase } from '../hooks/sun'
import type { Weather } from '../hooks/weather'
import { test } from './fixtures'
import { GROUNDS } from './sky-grounds'

const PHASES: Phase[] = ['dawn', 'day', 'dusk', 'night']
const WEATHERS: (Weather | undefined)[] = [undefined, 'clear', 'cloudy', 'overcast', 'fog', 'rain', 'snow', 'storm']
const SCHEMES = ['dark', 'light'] as const
const AA = 4.5
const DIM_MIN = 4
const LARGE_MIN = 3
// A channel this far apart is a difference one sees at a glance.
const SEEN_GAP = 18
// OKLCH chroma under which an ink reads as grey.
const GREY = 0.02

const LIGHTS = ['sun', 'halo', 'lamp']
const WIDE = ['sky0', 'sky1', 'sky2', 'sky3', 'sea0', 'sea1', 'sea2', 'sand0', 'sand1']
// A look whose own words are fainter on its page than the limit is held to what its page gives, less a little.
const OWN = 0.85
const HAIR = 0.03
function readsOver(name: string, ground: (typeof GROUNDS)[string], skies: { phase: Phase; weather?: Weather | undefined }[]): void {
  const look = skyLookOf(ground)
  for (const scheme of SCHEMES) {
    const side = ground[scheme]
    const [text, dim] = [AA, DIM_MIN].map((least, i) => Math.min(least, contrast(side.page, i === 0 ? side.text : side.dim) * OWN)) as [number, number]
    for (const { phase, weather } of skies) {
      const inks = look.inks({ phase, at: 0.5, weather }, scheme)
      for (const ink of INK_NAMES) {
        const seen = seenOf([inks[ink], 1], scheme, look)
        const where = `${name} ${scheme} ${phase} ${weather} ${ink} ${seen}`
        expect(contrast(seen, side.text), where).toBeGreaterThanOrEqual(Math.min(text, LIGHTS.includes(ink) ? LARGE_MIN : AA) - HAIR)
        if (WIDE.includes(ink)) expect(contrast(seen, side.dim), `dim: ${where}`).toBeGreaterThanOrEqual(dim - HAIR)
      }
    }
  }
}

// A test for each look: the time limit is one look's own.
for (const [name, ground] of Object.entries(GROUNDS)) {
  test(`in every scheme body text keeps AA over every ink of the shore and dim text 4:1 over the wide ones (${name})`, () => {
    readsOver(name, ground, PHASES.flatMap(phase => WEATHERS.map(weather => ({ phase, weather }))))
  })
}

test('in every look a clear sky tells its hours apart in the dark and stands off the bare page', () => {
  for (const [name, ground] of Object.entries(GROUNDS)) {
    const look = skyLookOf(ground)
    const skies = PHASES.map(phase => (['sky0', 'sky1', 'sky2', 'sky3'] as const).map(ink => seenOf([look.inks({ phase, at: 0.5 }, 'dark')[ink], 1], 'dark', look)))
    PHASES.forEach((phase, i) => {
      const own = skies[i] ?? []
      expect(Math.max(...own.map(ink => gapOf(ink, ground.dark.page))), `${name} ${phase} off the page`).toBeGreaterThanOrEqual(SEEN_GAP)
      skies.slice(i + 1).forEach((other, j) => expect(Math.max(...other.map((ink, k) => gapOf(ink, own[k] ?? ink))), `${name} ${phase} vs ${PHASES[i + 1 + j]}`).toBeGreaterThanOrEqual(SEEN_GAP))
    })
  }
})

test('the sea stays blue in every look that has colour: a look leans the shore towards its own hue, never turns it', () => {
  for (const [name, ground] of Object.entries(GROUNDS)) {
    const sea = lchOf(skyLookOf(ground).inks({ phase: 'day', at: 0.5 }, 'dark').sea1)
    if (sea.c > GREY) expect([name, sea.h > 190 && sea.h < 300]).toEqual([name, true])
  }
})

test('noir and mono draw a grey night and day, with no purple; the others keep colour', () => {
  for (const name of ['noir', 'mono']) {
    const look = skyLookOf(GROUNDS[name])
    for (const phase of ['night', 'day'] as const) {
      const wash = look.wash({ phase, at: 0.5 }, 'dark')
      for (const tint of [wash.top, wash.horizon]) expect(lchOf(seenOf([tint], 'dark', look)).c, `${name} ${phase} ${tint[0]}`).toBeLessThan(GREY)
    }
  }
  for (const name of ['tokyo-night', 'nord', 'gruvbox']) expect(lchOf(skyLookOf(GROUNDS[name]).wash({ phase: 'night', at: 0.5 }, 'dark').top[0]).c, name).toBeGreaterThan(GREY)
})

test('Tidemark told as a look draws exactly the sky drawn before looks were told', () => {
  for (const phase of PHASES) {
    const spec = { sky: { phase, at: 0.4, weather: 'rain' as const }, mood: 'working' as const, at: 5_000 }
    expect(backdropSvg({ ...spec, ground: GROUNDS.tidemark })).toBe(backdropSvg(spec))
  }
})

test('another look makes another drawing, so a look changed repaints the sky', () => {
  const spec = { sky: { phase: 'night' as const, at: 0.4 }, mood: 'sleeping' as const }
  const keys = new Set(Object.values(GROUNDS).map(ground => backdropKey({ ...spec, ground })))
  // Tidemark's own and no look told are the same sky.
  expect(backdropKey({ ...spec, ground: GROUNDS.tidemark })).toBe(backdropKey(spec))
  expect(keys.size).toBe(Object.keys(GROUNDS).length)
  expect(backdropSvg({ ...spec, ground: GROUNDS.nord })).not.toBe(backdropSvg(spec))
})

test('a ground read from another mod is used only when it is whole', () => {
  expect(groundIn(GROUNDS.nord)).toEqual(GROUNDS.nord)
  expect(groundIn(null)).toBeUndefined()
  expect(groundIn({ ...GROUNDS.nord, glass: 2 })).toBeUndefined()
  expect(groundIn({ ...GROUNDS.nord, dark: { page: 'red', text: '#ffffff', dim: '#888888' } })).toBeUndefined()
})

test('a look the person makes with a light page and dim words gets a darker shore, never words that do not read', () => {
  const made = { dark: { page: '#3a3f4a', text: '#e8e8e8', dim: '#a8a8a8' }, light: { page: '#d8d8d0', text: '#202020', dim: '#4a4a4a' }, muted: '#9a8f7a', glass: 0.5 }
  readsOver('made', made, PHASES.map(phase => ({ phase })))
})

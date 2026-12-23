import type { ClientModule, ClientSurface } from 'claude-code'

import { isSnowy, lit, treeInks } from './foot-air'
import type { Air } from './foot-air'
import type { GroundProps } from './foot-far'
import { cellWidth, dotOf, snap } from './foot-grain'
import { grovesOf, thing } from './foot-grove'
import { ink } from './foot-ink'
import { FOOT_ROWS, GROUND } from './foot-lay'
import { clearOf, landmarkSpans, landmarks } from './foot-place'
import { meets, seeded, spriteBoxes } from './foot-sprite'

// The near ground of the foot scene (hooks/foot-hook.tsx), still: the row of trees behind the plan's road, the pond,
// and what grows low between them: grass, flowers, stones, mushrooms, a bit of fence, a lamp that is lit by night. A
// client module only for the room and for the screen, whose pixels it can ask. What moves (the tall grass in the wind,
// the duck, what flies and falls) is hooks/foot-life.tsx's.

type Ui = Record<string, any>
const ROWS = FOOT_ROWS.rest

const GRASS: Record<Air['season'], { blade: string; deep: string }> = {
  spring: { blade: '#6FA277', deep: '#4B7A60' },
  summer: { blade: '#5B8F69', deep: '#3F6B56' },
  autumn: { blade: '#A08455', deep: '#75603F' },
  winter: { blade: '#6E8580', deep: '#50655F' },
}
/** The grass's ink in a season's light, for what sways (hooks/foot-life.tsx) as for what stands. */
export const grassInk = (air: Air): string => lit(GRASS[air.season].blade, air)

const SPRITES = {
  tuft: ['..b..', 'b.b.b', 'bdbdb', '.ddd.'],
  flower: ['.p.', 'pgp', '.p.', '.d.', '.d.'],
  bloom: ['.o.', 'owo', '.o.', '.d.'],
  stone: ['.uu..', 'uuuv.', 'uuvvv'],
  shroom: ['.rrr.', 'rwrrr', '..n..', '..n..'],
  fence: ['.k....k....k.', 'kkkkkkkkkkkkk', '.k....k....k.', 'kkkkkkkkkkkkk', '.k....k....k.', '.k....k....k.'],
  lamp: ['.iii.', '.iyi.', '.yyy.', '.iyi.', '..i..', '..i..', '..i..', '..i..', '..i..', '..i..', '..i..', '.iii.'],
} as const
type Kind = keyof typeof SPRITES
// What stands at a place, by a steady number in [0, 1): grass most of all. In winter nothing flowers.
const KIND_UNDER: readonly [under: number, kind: Kind][] = [[0.5, 'tuft'], [0.62, 'flower'], [0.72, 'bloom'], [0.82, 'stone'], [0.89, 'shroom'], [0.95, 'fence'], [1, 'lamp']]
const BARE: Partial<Record<Kind, Kind>> = { flower: 'stone', bloom: 'tuft', shroom: 'tuft' }
const DOT: Record<Kind, number> = { tuft: 1.5, flower: 1.5, bloom: 1.5, stone: 1.5, shroom: 1.5, fence: 1.5, lamp: 1.5 }
const GAP = 25

function lowInks(air: Air): Record<string, string> {
  const day = { b: GRASS[air.season].blade, d: GRASS[air.season].deep, p: '#C98BB4', g: '#E3BE72', o: '#D9A35F', w: '#EFE8DC', u: '#8B8D98', v: '#6C6E7B', r: '#B5574C', n: '#D9CDB8', k: '#80664F', i: '#4F4A57' }
  const inks = Object.fromEntries(Object.entries({ ...day, ...(isSnowy(air) ? { b: '#E9EEF6', u: '#E9EEF6' } : {}) }).map(([key, hex]) => [key, lit(hex, air)]))

  return { ...inks, y: air.isNight ? '#FFD98A' : lit('#B9A98A', air) }
}

// What grows low, each thing where a seeded number puts it, clear of the crabs, the plan and the landmarks.
function low(ui: Ui, props: GroundProps, taken: readonly [number, number][]) {
  const wide = props.cols * cellWidth()
  const inks = lowInks(props.air)
  const things = []
  for (let x = GAP * seeded(3, 31), i = 0; x < wide; i++, x += GAP * (0.5 + seeded(i, 32))) {
    const drawn = KIND_UNDER.find(([under]) => seeded(i, 33) < under)?.[1] ?? 'tuft'
    const kind = props.air.season === 'winter' ? (BARE[drawn] ?? drawn) : drawn
    const rows: readonly string[] = SPRITES[kind]
    const dot = dotOf(DOT[kind])
    const across = rows[0]?.length ?? 0
    const half = (across * dot) / 2
    if (x - half < 0 || x + half > wide || meets(x, half, taken)) continue
    things.push(...thing(ui, { key: `g${i}`, x, lift: GROUND, dot, boxes: spriteBoxes(rows, inks), tall: rows.length, wide: across }))
  }

  return things
}

// The pond: water in two tones between low banks; frozen pale in snow.
function pond(ui: Ui, air: Air, x: number) {
  const water = isSnowy(air) ? ['#BFD0E2', '#D8E3EF'] : ['#3F6E96', '#6E9CC0']
  const at = (key: string, dx: number, lift: number, w: number, h: number, c: string) => ink(ui, ROWS, { key: `pond${key}`, x: snap(x + dx), lift, w, h, c: lit(c, air) })

  return [at('a', -22, 1, 44, 3, water[0] ?? ''), at('b', -18, 4, 36, 1.5, water[0] ?? ''), at('c', -12, 4, 12, 1, water[1] ?? ''), at('d', 6, 2.5, 9, 1, water[1] ?? '')]
}

const Near: ClientModule<GroundProps, undefined> = (props, surface: ClientSurface<undefined>) => {
  const ui = surface.elements as Ui
  const { Box } = ui
  const places = landmarks(props.laid, props.cols)
  const taken = [...clearOf(props.laid, props.cols), ...landmarkSpans({ pond: places.pond })]

  return (
    <Box width={props.cols} height={ROWS}>
      {grovesOf(ui, props, { row: 'near', inks: treeInks(props.air, 'near') })}
      {places.pond === undefined ? null : pond(ui, props.air, places.pond)}
      {low(ui, props, taken)}
    </Box>
  )
}

export default Near

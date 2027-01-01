// The whole window in one of the three looks: scene.ts's page with the look's own sky, land and ground on the message box.
import { plugin } from 'bun'
plugin({ name: 'engine', setup: build => void build.module('claude-code', () => ({ exports: { atom: () => ({}), read: () => undefined, update: () => undefined }, loader: 'object' })) })
import { asSky, SHOTS } from '../sky'
import { GLASS, PAGE } from './kit'
import type { Look, Phase, Spot } from './kit'
const { COMPUTERS, html, specOf, holdAt, LINES } = await import('../scene')
const HOOKS = '../../../mods/savvy-progress/hooks'
const { footOf } = await import(`${HOOKS}/foot`)
const { laidOf } = await import(`${HOOKS}/foot-hook`)
const { stillScene } = await import(`${HOOKS}/foot-still`)
const { tellScreen, snap } = await import(`${HOOKS}/foot-grain`)
const { footRoom } = await import(`${HOOKS}/foot-room`)
const { ink } = await import(`${HOOKS}/foot-ink`)
const { crabGround, dotFor, GRID } = await import(`${HOOKS}/foot-lay`)
const { clearOf } = await import(`${HOOKS}/foot-place`)
const { crabFrame } = await import(`${HOOKS}/foot-client`)
const { covering, meets } = await import(`${HOOKS}/foot-sprite`)

type Grid = (string | undefined)[][]
// Scale2x: each pixel becomes four, its corners taking the neighbours' colour where two of them agree.
export function smoothed(grid: Grid): Grid {
  const at = (x: number, y: number) => grid[y]?.[x]

  return grid.flatMap((row, y) => {
    const two: [(string | undefined)[], (string | undefined)[]] = [[], []]
    row.forEach((p, x) => {
      const [a, b, c, d] = [at(x, y - 1), at(x + 1, y), at(x - 1, y), at(x, y + 1)]
      two[0].push(c === a && c !== d && a !== b ? a : p, a === b && a !== c && b !== d ? b : p)
      two[1].push(d === c && d !== b && c !== a ? c : p, b === d && b !== a && d !== c ? d : p)
    })

    return two
  })
}
const UI = { Box: 'Box', Text: 'Text' }
function smoothCrab(props: any, seat: number, isUp: boolean): unknown[] {
  const crab = seat === 0 ? props.lead : props.helpers[seat - 1]
  const at = crabGround(props, props.cols)[seat]
  const grid: Grid = Array.from({ length: 40 }, () => Array.from({ length: 40 }, () => undefined))
  for (const [x, y, w, h, c] of crabFrame(crab, isUp)) for (const row of grid.slice(Math.max(0, y + 4), y + 4 + h)) row.fill(c, Math.max(0, x + 4), Math.min(40, x + 4 + w))
  const dot = dotFor(crab)

  return covering(smoothed(grid)).map(([x, y, w, h, c]: [number, number, number, number, string], i: number) => ink(UI, 4, { key: `${seat}-${i}`, x: at.x + (x / 2 - 4 - GRID.w / 2) * dot, lift: at.lift + (GRID.feet + 4 - (y + h) / 2) * dot, w: (w * dot) / 2, h: (h * dot) / 2, c }))
}

export function yonPage(look: Look, phase: Phase, computer: keyof typeof COMPUTERS, ms: number, tell = false): string {
  const shot = SHOTS.find(one => one.name === phase)
  if (shot === undefined) throw new Error(phase)
  const on = COMPUTERS[computer]
  const beat = Math.floor(ms / 600)
  const pane = on.wide - 276
  const room = footRoom({ floatColumns: Math.floor(pane / on.cell), floatRows: 14 }, on.platform)
  const wide = room.cols * on.cell
  tellScreen(on.platform, { cell: on.cell, scale: on.scale })
  const props = footOf(specOf(shot), room.cols)
  const laid = laidOf(props)
  const ground = { cols: room.cols, laid, air: props.air }
  const scene = stillScene(UI, { props, ground, life: { ...ground, isLively: true }, plan: { cols: room.cols, laid, isAllDone: false }, ink: null, isMoved: false, spent: 0, beat: { beat, t: beat * 4 } })
  const taken = clearOf(laid, room.cols)
  const mine = look.foot({ wide, clear: (x, half) => !meets(x, half, taken), t: ms / 1000, phase, isDark: phase === 'night' || phase === 'dusk' }).map((box: Spot, i: number) => ink(UI, 4, { ...box, x: snap(box.x), key: `y${i}` }))
  const crabs = look.isSmooth ? props.helpers.map((_: unknown, i: number) => smoothCrab(props, i + 1, (beat + i) % 2 === 0)) : scene.helpers
  const lead = look.isSmooth ? [...smoothCrab(props, 0, beat % 2 === 0), ...scene.lead.slice(-3)] : scene.lead
  const svg = look.svg(phase, ms / 1000)
  if (tell) console.log(look.name, phase, computer, 'sky', svg.length, 'foot', ...[mine, crabs, scene.plan, lead].map(one => JSON.stringify(one).length))
  const left = 276 + (pane - wide) / 2

  return `<!doctype html><meta charset="utf-8"><style>
:root{color-scheme:dark}body{margin:0;width:${on.wide}px;height:${on.tall}px;overflow:hidden;background:${PAGE};color:#ece8e1;font:14.5px/23px ${on.font}}
body>*{position:absolute}.sky,.glass{inset:0}.sky>svg{display:block;width:100%;height:100%}.glass{background:${PAGE};opacity:${GLASS}}
.list{left:0;top:0;bottom:0;width:276px;background:rgba(14,13,18,.35);color:#958fa2;box-sizing:border-box;padding:70px 20px;line-height:34px}
.chat{left:${left}px;width:${wide}px;top:${on.tall - 552}px}.chat p{margin:0 0 15px}.chat p:last-child{color:#958fa2}${process.env.BARE ? '.chat,.list,.foot,.box{display:none}' : ''}
.foot{left:${left}px;width:${wide}px;bottom:132px;height:68px;font:14px/17px ${on.mono}}
.box{left:${left}px;width:${wide}px;bottom:44px;height:88px;box-sizing:border-box;border:1px solid #958fa266;border-radius:14px;background:#14131a}
</style><div class="sky">${svg}</div><div class="glass"></div>
<div class="list">Scene<br>Backdrop<br>Agents</div><div class="chat">${LINES.map((line: string) => `<p>${line}</p>`).join('')}</div><div class="foot">${[mine, ...crabs, scene.plan, lead].map(layer => html(layer, on.cell)).join('')}</div><div class="box"></div>${holdAt(ms)}`
}

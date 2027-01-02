// The Claude window as MODZ paints it, as one HTML page: the world's backdrop, the app's glass over it, a chat to read
// against, and the foot scene on the message box, drawn by savvy-progress' own modules. For whoever cannot open the
// app: an agent in the cloud, or a Mac that wants to see the Windows laptop's picture.
import { plugin } from 'bun'

import { asSky } from './sky'
import type { Shot } from './sky'

// The engine's own JSX: a box is plain data of its type and props. Bun would make a React element of it, a fifth bigger,
// and the scene, which leaves out what a drawing has no room for, would stand emptier here than in the app.
const jsx = new Bun.Transpiler({ loader: 'tsx', tsconfig: JSON.stringify({ compilerOptions: { jsx: 'react', jsxFactory: 'h', jsxFragmentFactory: 'Fragment' } }) })
plugin({ name: 'jsx', setup: build => void build.onLoad({ filter: /[\\/]savvy-progress[\\/]hooks[\\/].*\.tsx$/ }, async ({ path }) => ({ contents: jsx.transformSync(await Bun.file(path).text()), loader: 'js' })) })
type Draw = (props: Record<string, unknown>) => unknown
Object.assign(globalThis, {
  h: (type: string | Draw, props: Record<string, unknown> | null, ...children: unknown[]) => (typeof type === 'function' ? type({ ...props, children }) : { type, props: props ?? {}, ...(children.length > 0 ? { children } : {}) }),
  Fragment: ({ children }: { children?: unknown }) => ({ type: 'Box', props: {}, children }),
})

// The mods' files import the engine's state helpers, which only a session has; nothing drawn here calls them.
plugin({ name: 'engine', setup: build => void build.module('claude-code', () => ({ exports: { atom: () => ({}), read: () => undefined, update: () => undefined }, loader: 'object' })) })

const HOOKS = '../../mods/savvy-progress/hooks'
const { backdropSvg } = await import(`${HOOKS}/backdrop-scene`)
const { skyLookOf } = await import(`${HOOKS}/sky-look`)
const { groundSeen } = await import(`${HOOKS}/foot-ground`)
const { footOf } = await import(`${HOOKS}/foot`)
const { inLight } = await import(`${HOOKS}/foot-light`)
const { laidOf } = await import(`${HOOKS}/foot-hook`)
const { stillScene } = await import(`${HOOKS}/foot-still`)
const { cheering } = await import(`${HOOKS}/foot-wear`)
const { noPlaces, onTheWay } = await import(`${HOOKS}/foot-walk`)
const { tellScreen } = await import(`${HOOKS}/foot-grain`)
const { footRoom } = await import(`${HOOKS}/foot-room`)

type Tree = { type?: string; props?: Record<string, any>; children?: unknown }
/** What differs between the two computers, measured in the app: the cell, the screen's scale, the window, the fonts. */
export const COMPUTERS = {
  mac: { platform: 'macos', cell: 8.4, scale: 2, wide: 1512, tall: 949, font: '-apple-system,"Helvetica Neue",sans-serif', mono: '14px/17px Menlo,monospace' },
  windows: { platform: 'windows', cell: 7.15, scale: 1.25, wide: 1536, tall: 816, font: '"Segoe UI",Arial,sans-serif', mono: '13px/17px Consolas,monospace' },
} as const
export type Computer = keyof typeof COMPUTERS

const ROW = 17
const LIST = 276 // the app's own chat list, left of the conversation
const BOX = { tall: 88, foot: 44 }
const INK = { dark: { text: '#ece8e1', dim: '#aba5b2', box: '#14131a', list: 'rgba(14,13,18,.35)' }, light: { text: '#1f1d1a', dim: '#57534d', box: '#ffffff', list: 'rgba(255,255,255,.4)' } }
const MODELS = ['claude-opus-5-6', 'claude-sonnet-5-6', 'claude-haiku-5-5', 'claude-opus-5-6', 'claude-opus-5-6']
const TRADES = ['build', 'search', 'test', 'design', 'read']
const NOW = 10 * 3_600_000

const run = (o: Record<string, unknown>) => ({ type: 'general-purpose', description: 'Draw the scene', model: 'claude-opus-5-6', effort: 'high', status: 'running', startedAt: NOW - 60_000, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 1.2, steps: 1, round: 1, toolCount: 1, lastKind: 'edit', ...o })
// What the crab in seat `i` is at; the session's last call failed or passed where the shot says so.
const doing = ({ kinds, moment }: Shot, i: number) => {
  const isOver = i === 0 && (moment === 'fail' || moment === 'pass')

  return { lastKind: kinds?.[i] ?? 'edit', ...(isOver ? { history: [{ tool: 'Bash', target: '', at: NOW - 9000, endAt: NOW - 1000, isError: moment === 'fail' }] } : {}) }
}
const cueOf = ({ moment }: Shot, age: number) => (moment === 'step' || moment === 'done' ? { cue: { id: moment, kind: moment, steps: moment === 'step' ? [2] : [6], age } } : {})
const specOf = (shot: Shot, done = shot.done ?? 3) => ({
  width: 900,
  crew: shot.mood === 'working' ? [run({ id: 'main', isMain: true, model: 'claude-fable-5-2', trade: 'design', ...doing(shot, 0) })] : [],
  home: 'fable',
  mood: shot.mood,
  isAsking: shot.moment === 'ask',
  steps: Array.from({ length: shot.steps ?? 7 }, (_, i) => ({ subject: `Step ${i + 1}`, status: i < done || shot.moment === 'done' ? 'completed' : i === done ? 'in_progress' : 'pending' })),
  sky: asSky(shot),
  helpers: Array.from({ length: shot.helpers }, (_, i) => ({ run: run({ id: `h${i}`, look: i + 1, model: MODELS[i], trade: TRADES[i], ...doing(shot, i + 1) }), motion: '' })),
  now: NOW,
})

const px = (cells: unknown, unit: number): string => (typeof cells === 'number' ? `${cells * unit}px` : String(cells))
// A tree of the surface's boxes as HTML: only what the scene draws with.
function html(node: unknown, cell: number): string {
  if (Array.isArray(node)) return node.map(one => html(one, cell)).join('')
  if (node === null || typeof node !== 'object') return typeof node === 'string' || typeof node === 'number' ? Bun.escapeHTML(String(node)) : ''
  const { type, props = {}, children } = node as Tree
  const inner = html(children ?? props.children, cell)
  if (type === 'Text') return `<span style="color:${props.color ?? 'inherit'};${props.bold ? 'font-weight:700' : ''}">${inner}</span>`
  const places = (['left', 'right', 'width'] as const).filter(key => props[key] !== undefined).map(key => `${key}:${px(props[key], cell)}`)
  const heights = (['top', 'bottom', 'height'] as const).filter(key => props[key] !== undefined).map(key => `${key}:${px(props[key], ROW)}`)

  return `<div style="position:${props.position ?? 'relative'};${[...places, ...heights].join(';')};background:${props.backgroundColor ?? 'none'}">${inner}</div>`
}

const LINES = ['The sky, the sea and the scene below are drawn by the same hour.', 'A reply has to stay easy to read over every one of them: dawn, noon, dusk, night, rain, snow and fog.', 'Six files were changed and the tests ran on both engines.', 'The next step is to look at it in the real window.']

// The foot scene's hook steps it on by these where no Client moves it (foot-hook.tsx, PACE.work).
const BEAT = { ms: 600, ticks: 4 }
const WALK_MS = 200
// Holds every loop of the page at one moment, so the same frame is the same picture on any machine.
const holdAt = (ms: number): string => `<script>document.getAnimations().forEach(a=>{a.pause();a.currentTime=Number(a.currentTime??0)+${ms}});document.querySelectorAll('svg').forEach(s=>{s.pauseAnimations();s.setCurrentTime(${ms / 1000})})</script>`

// The drawing chooses its colours by the system's scheme, which this page cannot set for itself: here the shot chooses.
const inScheme = (svg: string, isLight: boolean): string => svg.replaceAll('(prefers-color-scheme: dark)', isLight ? 'not all' : 'all')

/** The whole window of `computer` at `shot`, `ms` into its motion, as a page. The foot scene is the one the hook draws
 *  by itself: with Clients running (a Mac) the same scene moves more smoothly than this. */
/** `isTold`: the scout Client has told the scene its screen's scale; otherwise it goes by the system alone. */
export function pageOf(shot: Shot, computer: Computer, ms = 0, isTold = true): string {
  const beat = Math.floor(ms / (shot.moment === 'walk' && ms < 2600 ? WALK_MS : BEAT.ms))
  const on = COMPUTERS[computer]
  const scheme = shot.isLight ? 'light' : 'dark'
  const ink = INK[scheme]
  const sky = asSky(shot)
  const look = skyLookOf(null)
  const pane = on.wide - LIST
  const room = footRoom({ floatColumns: Math.floor(pane / on.cell), floatRows: 14 }, on.platform)
  const wide = room.cols * on.cell
  tellScreen(on.platform, isTold ? { cell: on.cell, scale: on.scale } : null)
  const inks = groundSeen(sky, scheme, null)
  const crew = footOf(specOf(shot), room.cols)
  const stood = inLight(shot.moment === 'done' ? cheering(crew) : crew, sky.phase, inks)
  const laid = laidOf(stood)
  // The plan has just gone on a step: the crabs are on their way from the one before.
  const places = noPlaces()
  const before = footOf(specOf(shot, (shot.done ?? 3) - 1), room.cols)
  if (shot.moment === 'walk') onTheWay(before, laidOf(before), places, -1)
  if (shot.moment === 'walk') onTheWay(stood, laid, places, 0)
  const props = onTheWay(stood, laid, places, ms)
  const ground = { cols: room.cols, laid, air: props.air, inks }
  const scene = stillScene({ Box: 'Box', Text: 'Text' }, { props, ground, life: { ...ground, isLively: true, ...cueOf(shot, ms) }, plan: { cols: room.cols, laid, isAllDone: shot.moment === 'done' }, inks, isMoved: false, spent: 0, beat: { beat, t: beat * BEAT.ticks } })
  const layers = [scene.back, ...scene.helpers, scene.plan, scene.lead].map(layer => html(layer, on.cell)).join('')
  const left = LIST + (pane - wide) / 2

  return `<!doctype html><meta charset="utf-8"><style>
:root{color-scheme:${scheme}}body{margin:0;width:${on.wide}px;height:${on.tall}px;overflow:hidden;background:${look.page[scheme]};color:${ink.text};font:14.5px/23px ${on.font}}
body>*{position:absolute}.sky,.glass{inset:0}.sky>svg{display:block;width:100%;height:100%}.glass{background:${look.page[scheme]};opacity:${look.glass}}
.list{left:0;top:0;bottom:0;width:${LIST}px;background:${ink.list};color:${ink.dim};box-sizing:border-box;padding:70px 20px;line-height:34px}
.chat{left:${left}px;width:${wide}px;top:${on.tall - BOX.tall - BOX.foot - 420}px}.chat p{margin:0 0 15px}
.foot{left:${left}px;width:${wide}px;bottom:${BOX.tall + BOX.foot}px;height:${4 * ROW}px;font:${on.mono}}
.box{left:${left}px;width:${wide}px;bottom:${BOX.foot}px;height:${BOX.tall}px;box-sizing:border-box;border:1px solid ${ink.dim}66;border-radius:14px;background:${ink.box}}
</style><div class="sky">${inScheme(backdropSvg({ sky, mood: shot.mood, at: 0, ground: null }), shot.isLight)}</div><div class="glass"></div>
<div class="list">Scene<br>Backdrop<br>Agents</div><div class="chat">${LINES.map(line => `<p>${line}</p>`).join('')}</div><div class="foot">${layers}</div><div class="box"></div>${holdAt(ms)}`
}

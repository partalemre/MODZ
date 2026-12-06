// The step icons wear their kind's colour, play their work only while it goes on, and stay byte-identical while what
// they show is the same (rule C and D, 2026-12-06).
import { expect, mock } from 'claude-code/testing'
import { test } from './budget'

import { PIXEL_GLYPHS, pixelGlyph } from '../hooks/kit/pixels'
import { KIND_HUE, kindPic } from '../hooks/plain-flow'
import { STEP_GLYPHS } from '../hooks/plain-glyphs'
import { stubWorld } from './world'

const ROW = { type: 'Text', props: {}, children: ['engine row'] }
const SITE = { plugin: 'modz', viewport: { columns: 100, rows: 40 } } as const
const darkOf = (source: string): string => /svg\{--c:([^;]+);/.exec(source)?.[1] ?? ''
const KINDS = Object.keys(STEP_GLYPHS) as (keyof typeof STEP_GLYPHS)[]

test('every kind wears its own colour, in two tones; a failed step is Flare, a stopped one the quiet ink', () => {
  expect(darkOf(kindPic('read', 'done').source)).toBe('#7FB6E8')
  expect(darkOf(kindPic('edit', 'done').source)).toBe('#E58A5F')
  expect(darkOf(kindPic('run', 'done').source)).toBe('#B19CF3')
  expect(darkOf(kindPic('search', 'done').source)).toBe('#5CC8C2')
  expect(darkOf(kindPic('test', 'done').source)).toBe('#6FC593')
  expect(darkOf(kindPic('agent', 'done').source)).toBe('#E07BC0')
  expect(darkOf(kindPic('wait', 'done').source)).toBe('#E9B949')
  expect(darkOf(kindPic('read', 'failed').source)).toBe('#F2727F')
  expect(darkOf(kindPic('read', 'stopped').source)).toMatch(/^rgba\(255,255,255,/)
  for (const kind of KINDS) {
    const source = kindPic(kind, 'done').source
    expect(KIND_HUE[kind]).toBeDefined()
    expect(source).toContain('class="k"')
    expect(source).toMatch(/prefers-color-scheme: light\)\{svg\{--c:#/)
    expect(source).not.toMatch(/#(C2BEB4|8E8A80|F0EEE8|191917)/)
  }
})

test('every cell sits on whole pixels, in every kind, state and phase', () => {
  for (const kind of KINDS) {
    for (const [state, phase] of [['done', 'still'], ['live', 'live'], ['done', 'finished']] as const) {
      const values = [...kindPic(kind, state, phase).source.matchAll(/<rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="(-?[\d.]+)" height="(-?[\d.]+)"/g)].flatMap(m => m.slice(1))
      expect(values.length).toBeGreaterThan(0)
      expect(values.every(value => Number.isInteger(Number(value)))).toBe(true)
    }
  }
})

test('an ended step is a still image; only live work is a frame that moves, and a redraw keeps its source', () => {
  for (const kind of KINDS) {
    const still = kindPic(kind, 'done')
    expect(still.isInteractive).toBeUndefined()
    expect(still.source).not.toContain('@keyframes')
    const live = kindPic(kind, 'live', 'live')
    expect(live.isInteractive).toBe(true)
    expect(live.source).toContain('infinite')
    expect(live.source).toMatch(/animation:none!important;transition:none!important\}\}<\/style>/)
    expect(kindPic(kind, 'live', 'live').source).toBe(live.source)
    // A step that just ended draws its tick once, as an image, never a loop.
    const finished = kindPic(kind, 'done', 'finished')
    expect(finished.isInteractive).toBeUndefined()
    expect(finished.source).not.toContain('infinite')
  }
})

test('a second tone leaves the hub glyphs as they were', () => {
  const at = { x: 0, y: 0, box: 16, cell: 2, pitch: 2, className: 'f-mid' }
  expect(pixelGlyph('check', at)).toBe(pixelGlyph('check', { ...at, toneClass: undefined }))
  expect(pixelGlyph('check', at)).not.toContain('<g class="undefined"')
  expect(PIXEL_GLYPHS.check?.join('')).not.toContain('o')
})

async function start($: any, on: any) {
  mock.clock(on, { now: 1_000 })
  stubWorld(on, { hasOwnClock: true, env: { MODZ_LANG: 'tr' } })
  on('ui.render', () => ROW)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/w' })
}

const call = (id: string, more: Record<string, unknown>) => ({ tool_use_id: id, tool: 'Bash', input: { command: 'npm test' }, isRunning: false, isErrored: false, isInterrupted: false, ...more })
const row = (props: ReturnType<typeof call>) => ({ ...SITE, surface: 'desktop', component: 'ToolUse', requestId: props.tool_use_id, props }) as const
const svgs = async (ui: any): Promise<any[]> => (await ui.findAll({ type: 'Svg' })).map((pic: any) => pic.props)

test('a row seen already ended is a still, and drawn again it is the same source', async ($, on) => {
  await start($, on)
  const once = await $.ui.mount(row(call('icons-old', {})))
  const first = await svgs(once)
  await once.unmount()
  const again = await svgs(await $.ui.mount(row(call('icons-old', {}))))
  expect(first).toHaveLength(1)
  expect(first[0].isInteractive).toBeUndefined()
  expect(first[0].source).not.toContain('@keyframes')
  expect(again[0].source).toBe(first[0].source)
})

test('a run with two live steps moves one of them; a call seen running then ended draws its tick once', async ($, on) => {
  await start($, on)
  const live = [call('icons-a', { isRunning: true, input: { command: './a.sh', description: 'Birinci iş' } }), call('icons-b', { isRunning: true, input: { command: './b.sh', description: 'İkinci iş' } })]
  const ui = await $.ui.mount({ ...SITE, surface: 'desktop', component: 'ToolGroup', requestId: 'group:icons', props: { calls: live, isActive: true, isExpanded: false } })
  expect((await svgs(ui)).filter(pic => pic.isInteractive === true)).toHaveLength(1)
  const runningUi = await $.ui.mount(row(call('icons-c', { isRunning: true })))
  const running = await svgs(runningUi)
  expect(running[0].isInteractive).toBe(true)
  await runningUi.unmount()
  const ended = await svgs(await $.ui.mount(row(call('icons-c', {}))))
  expect(ended[0].isInteractive).toBeUndefined()
  expect(ended[0].source).toContain('w-tick')
})

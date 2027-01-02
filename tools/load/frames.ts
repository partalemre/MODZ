// What a picture costs the window it stands in: a chat is scrolled over it in a headless Chrome, and the frames that come
// through are counted. The backdrop is put up as the app puts it: in a sandboxed frame of its own, under the glass.
// Usage: bun tools/load/frames.ts [sky,sky...|all|none] [page.html|drawing.svg ...] [--scale=2] [--seconds=2] [--root=<checkout>]
//   sky: a name of tools/window/sky.ts   page.html: any page, as tools/panel/shoot.ts --html leaves it; not scrolled, so
//   its frames are the ones it asks for by itself   drawing.svg: another backdrop, scrolled over   --root: another checkout's backdrop, for a before beside an after
// Each line: frames a second (60 is whole), ms to put one together, the time between two (middle/late/latest).
// A cloud machine has no graphics card: compare the numbers with each other, do not quote them.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { asSky, SHOTS } from '../window/sky'

type Any = any
const args = process.argv.slice(2)
const valueOf = (name: string, other: string): string => args.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3) ?? other
const [scale, seconds] = [Number(valueOf('scale', '1')), Number(valueOf('seconds', '2'))]
const root = resolve(valueOf('root', join(import.meta.dirname, '../..')))
// --shots=<dir>: a picture of each page, to see that what is counted is also shown.
const shotsTo = valueOf('shots', '')
const asked = args.filter(arg => !arg.startsWith('--'))
const isFile = (arg: string): boolean => /\.(html|svg)$/.test(arg)
const pages = asked.filter(isFile)
const names = asked.filter(arg => !isFile(arg)).join(',') || (pages.length > 0 ? '' : 'none,day,night,rain,storm,snow,fog,resting')
const skies = (names === 'all' ? SHOTS.map(({ name }) => name) : names.split(',')).filter(name => name !== '')
for (const name of skies) if (name !== 'none' && !SHOTS.some(shot => shot.name === name)) throw new Error(`unknown sky ${name}: none, ${SHOTS.map(shot => shot.name).join(', ')}`)

const WINDOW = { width: 1512, height: 949 }
const SETTLE_MS = 1300
const CHROMES = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/opt/pw-browsers/chromium', Bun.which('google-chrome'), Bun.which('chromium')]
const chrome = CHROMES.find(path => typeof path === 'string' && existsSync(path))
if (!chrome) throw new Error('no Chrome found; set CHROME=/path/to/chrome')

const { backdropSvg } = await import(`${root}/mods/savvy-progress/hooks/backdrop-scene`)
const inFrame = (svg: string): string => `<iframe sandbox srcdoc="${Bun.escapeHTML(`<!doctype html><body style="margin:0;height:100vh">${svg}`)}" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe>`
const ROWS = Array.from({ length: 200 }, (_, i) => `<p>Row ${i}: ${'some words of a chat '.repeat(8)}</p>`).join('')
// Scrolled by the page, 400 px a second.
const SCROLL = `<script>setTimeout(()=>{const s=document.getElementById('s');const t0=performance.now();requestAnimationFrame(function f(t){s.scrollTop=(t-t0)*.4;requestAnimationFrame(f)})},${SETTLE_MS / 2})</script>`
function pageUnder(name: string): string {
  const shot = SHOTS.find(one => one.name === name)
  const svg = name.endsWith('.svg') ? inFrame(readFileSync(name, 'utf8')) : shot === undefined ? '' : inFrame(backdropSvg({ sky: asSky(shot), mood: shot.mood, at: 0, ground: null }))

  return `<!doctype html><body style="margin:0;background:#111;color:#ddd;font:14px sans-serif">${svg}<div style="position:fixed;inset:0;background:#123;opacity:.5"></div><div id="s" style="position:fixed;left:300px;right:300px;top:0;bottom:120px;overflow:auto">${ROWS}</div>${SCROLL}`
}

const profile = mkdtempSync(join(tmpdir(), 'modz-frames-'))
const browser = Bun.spawn([chrome, '--headless=new', '--no-sandbox', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdout: 'ignore', stderr: 'ignore' })
async function addressOf(): Promise<string> {
  const note = join(profile, 'DevToolsActivePort')
  for (let i = 0; i < 100; i += 1) {
    const [port, path] = existsSync(note) ? readFileSync(note, 'utf8').split('\n') : []
    if (port && path) return `ws://127.0.0.1:${port}${path}`
    await Bun.sleep(100)
  }
  throw new Error('Chrome did not open its port')
}

/** The browser's own protocol: a call and its answer, and every event since. */
async function connect(address: string) {
  const socket = new WebSocket(address)
  await new Promise((done, fail) => Object.assign(socket, { onopen: done, onerror: fail }))
  const waiting = new Map<number, { done: (value: Any) => void; fail: (cause: Error) => void }>()
  const listeners = new Set<(event: Any) => void>()
  let id = 0
  socket.onmessage = ({ data }) => {
    const said = JSON.parse(String(data))
    const one = waiting.get(said.id)
    if (one === undefined) return listeners.forEach(hear => hear(said))
    waiting.delete(said.id)
    if (said.error) one.fail(new Error(said.error.message))
    else one.done(said.result)
  }
  const call = (method: string, params: Any = {}, sessionId?: string): Promise<Any> =>
    new Promise((done, fail) => {
      waiting.set((id += 1), { done, fail })
      socket.send(JSON.stringify({ id, method, params, sessionId }))
    })

  return { call, listeners }
}

const at = (sorted: number[], share: number): number => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0
try {
  const { call, listeners } = await connect(await addressOf())
  for (const name of [...skies, ...pages]) {
    const { targetId } = await call('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true })
    const tell = (method: string, params: Any = {}) => call(method, params, sessionId)
    let events: Any[] = []
    let over: () => void = () => undefined
    const hear = ({ method, params }: Any): void => {
      if (method === 'Tracing.dataCollected') events = events.concat(params.value)
      if (method === 'Tracing.tracingComplete') over()
    }
    listeners.add(hear)
    await tell('Emulation.setDeviceMetricsOverride', { ...WINDOW, deviceScaleFactor: scale, mobile: false })
    const page = join(profile, 'page.html')
    writeFileSync(page, name.endsWith('.html') ? readFileSync(name, 'utf8') : pageUnder(name))
    await tell('Page.navigate', { url: `file://${page}` })
    await Bun.sleep(SETTLE_MS)
    const isOver = new Promise<void>(done => void (over = done))
    await call('Tracing.start', { traceConfig: { includedCategories: ['viz'] }, transferMode: 'ReportEvents' })
    await Bun.sleep(seconds * 1000)
    await call('Tracing.end')
    await isOver
    if (shotsTo !== '') writeFileSync(join(shotsTo, `${name.split('/').at(-1)}.png`), Buffer.from((await tell('Page.captureScreenshot')).data, 'base64'))
    const drawn = events.filter(({ ph, name: what }) => ph === 'X' && what === 'Display::DrawAndSwap').sort((a, b) => a.ts - b.ts)
    const gaps = drawn.slice(1).map((event, i) => (event.ts - drawn[i].ts) / 1000).sort((a, b) => a - b)
    const ms = drawn.reduce((all, event) => all + event.dur / 1000, 0)
    console.log(`${(name.split('/').at(-1) ?? name).padEnd(24)} ${String(Math.round(drawn.length / seconds)).padStart(3)} frames/s  ${(ms / Math.max(1, drawn.length)).toFixed(1).padStart(5)} ms each  apart ${[0.5, 0.95, 1].map(share => Math.round(at(gaps, share))).join('/')} ms`)
    listeners.delete(hear)
    await call('Target.closeTarget', { targetId })
  }
} finally {
  browser.kill()
  await browser.exited
  rmSync(profile, { recursive: true, force: true })
}
process.exit(0)

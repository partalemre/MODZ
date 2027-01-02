// The film on the site (docs/modz-film.mp4) and its poster, drawn frame by frame from the mods as they are today: the
// window is window.ts's, one day long, then the same window in other places. The sound is the film's own, taken from the
// file it replaces; the moments below sit on its beats (100 a minute), so move a moment only to another beat.
// Usage: bun tools/site/film.ts <out-dir>                          the whole film and the poster
//        bun tools/site/film.ts <out-dir> --stills=1.5,9,14        those seconds only, as pictures
//        [--fps=60] [--workers=3] [--from=0 --to=51.6]
// Needs a Chrome (CHROME=/path), ffmpeg with x264, and the Inter typeface.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { CHAT, chrome, fail, PANEL, panels, ROOT, shotOf, windowPage } from './window'
import type { Shot } from '../window/sky'

const args = process.argv.slice(2)
const out = args.find(arg => !arg.startsWith('--')) ?? fail('usage: bun tools/site/film.ts <out-dir> [--stills=1.5,9] [--fps=60] [--workers=3] [--from=0 --to=51.6]')
const valueOf = (name: string, other: string): string => args.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3) ?? other
const DURATION = 51.6
const fps = Number(valueOf('fps', '60'))
const SOUND = join(ROOT, 'docs/modz-film.mp4')
const POSTER_AT = 6.6

const size = { wide: 1600, tall: 900 }
const view = { wide: 1920, tall: 1080 }

// Each window of the day: when it comes, how long it takes over the one before, and how far into its motion it opens.
type Scene = { id: string; from: number; to: number; fade: number; shot: Shot; hasPanel?: boolean; chat?: string[]; ms?: number; walks?: number[] }
const day = { ...shotOf('day'), kinds: ['edit', 'read', 'test'], steps: 6 }
const WALK_MS = 2600
const OPENS_MS = 12_000
const GATE = 19.2
// The chat of the working window: [when a line comes, when it steps back, the line].
const SAID: [number, number | undefined, string][] = [
  [0, 15, CHAT[0]!], [0, 15, CHAT[2]!], [0, 15, CHAT[3]!], [11.3, 15, CHAT[4]!], [13.6, 15, CHAT[5]!],
  [15.4, undefined, '<p class="step"><i style="background:#F2727F"></i>Clearing out the old form: <code>rm -rf old-forms</code></p>'],
]
const placeOf = (from: number, shot: Shot): Scene => ({ id: `place-${shot.where}`, from, to: from + 1.6, fade: 0.3, shot: { ...shot, kinds: ['edit', 'search', 'test'] } })
const PLACES: [number, string, Shot][] = [
  [31.2, 'London, rain', { ...shotOf('london'), season: 'autumn', weather: 'rain', force: 1 }],
  [32.4, 'Paris, an autumn evening', { ...shotOf('dusk'), where: 'paris' }],
  [33.6, 'New York, snow', { ...shotOf('newyork'), weather: 'snow', isWhite: true }],
  [34.8, 'San Francisco, summer', { ...shotOf('day'), where: 'sanfrancisco' }],
  [36, 'Tokyo, cherry blossom', shotOf('tokyo-spring')],
  [37.2, 'By the mountains, spring', shotOf('mountain-spring')],
]
const SCENES: Scene[] = [
  { id: 'dawn', from: 0, to: 8, fade: 0.01, shot: { ...shotOf('dawn'), kinds: ['edit', 'read', 'search'], steps: 6, done: 2 } },
  { id: 'day', from: 7.2, to: 21.6, fade: 0.6, shot: day, hasPanel: true, walks: [11.4, 13.8], chat: SAID.map(([at, to, line]) => `<div data-at="${at}"${to === undefined ? '' : ` data-to="${to}"`} style="overflow:hidden;display:flow-root">${line}</div>`) },
  { id: 'dusk', from: 20.8, to: 29.2, fade: 0.6, shot: { ...shotOf('dusk'), helpers: 0, mood: 'happy', steps: 0 }, hasPanel: true },
  { id: 'night', from: 28.5, to: 31.6, fade: 0.5, shot: { ...shotOf('night'), helpers: 4, steps: 6, moment: 'done' }, hasPanel: true },
  ...PLACES.map(([from, , shot]) => placeOf(from, shot)),
  { id: 'late', from: 38.4, to: DURATION, fade: 0.5, shot: { ...shotOf('night'), helpers: 4, kinds: ['edit', 'read', 'search', 'test', 'web'], steps: 6, done: 4 } },
]

const FOOT = /<div class="foot">(.*)<\/div><div class="box">/s
const footOf = (scene: Scene, shot: Shot, ms: number): string => FOOT.exec(windowPage(shot, { size, ms, ...(scene.hasPanel ? { panel: '' } : {}) }))?.[1] ?? fail(`${scene.id}: no scene on the message box`)
// What stands on the message box, as the hook steps it on: a new drawing every 0.6 s, every 0.2 s while the crabs walk.
function feetOf(scene: Scene): { at: number; html: string }[] {
  const feet: { at: number; html: string }[] = []
  let [at, began, shot] = [scene.from, scene.from, scene.shot]
  while (at < scene.to) {
    const walk = scene.walks?.findLast(one => one <= at + 0.001)
    if (walk !== undefined && began < walk) [began, shot] = [walk, { ...shot, moment: 'walk', done: (shot.done ?? 3) + 1 }]
    const ms = Math.round((at - began) * 1000)
    feet.push({ at, html: footOf(scene, shot, ms) })
    const next = at + (shot.moment === 'walk' && ms < WALK_MS ? 0.2 : 0.6)
    at = scene.walks?.find(one => one > at + 0.001 && one < next) ?? next
  }

  return feet
}

// The camera's stops, in the window's points: each is reached `slide` seconds after `at`.
const SIDE = { x: 1400, zoom: 2.25 }
const camera = [
  { at: 0, slide: 0, x: 800, y: 770, zoom: 3 },
  { at: 0, slide: 2.6, x: 830, y: 740, zoom: 2.7 },
  { at: 2.0, slide: 2.8, x: 800, y: 450, zoom: 1 },
  { at: 7.1, slide: 1.1, ...SIDE, y: 190 },
  { at: 8.4, slide: 2, ...SIDE, y: 250 },
  { at: 10.3, slide: 1.1, x: 735, y: 600, zoom: 1.5 },
  { at: 16.8, slide: 2.3, x: 640, y: 680, zoom: 2 },
  { at: GATE - 0.05, slide: 0.4, x: 735, y: 535, zoom: 1.55, ease: 'out' },
  { at: 20.7, slide: 0.9, ...SIDE, y: 170 },
  { at: 22.2, slide: 0.8, ...SIDE, y: 250 },
  { at: 24.4, slide: 0.9, ...SIDE, zoom: 2.5, y: 345 },
  { at: 28.4, slide: 0.9, x: 900, y: 660, zoom: 1.9 },
  { at: 30.9, slide: 0.7, x: 880, y: 520, zoom: 1.12 },
  { at: 31.6, slide: 7, x: 880, y: 540, zoom: 1.22 },
  { at: 38.3, slide: 3, x: 800, y: 450, zoom: 1 },
  { at: 42.4, slide: 3.2, x: 860, y: 560, zoom: 1.3 },
]

// The words: `*so*` takes the accent, `side` stands beside the panel, `{t}` before a word brings it at that second.
type Say = { from: number; to: number; text: string; side?: boolean; label?: boolean; rise?: number; fall?: number }
const SAYS: Say[] = [
  { from: 0.25, to: 2.7, text: 'This is Claude, *at work*.' },
  { from: 2.85, to: 4.6, text: '{2.9}And {3.25}its {3.6}*helpers*.', rise: 0.01 },
  { from: 7.7, to: 10.4, text: 'What is<br>Claude doing?<br>*One panel.*', side: true },
  { from: 10.9, to: 14.5, text: 'A step is done: *they walk on*.' },
  { from: 15.2, to: 18.9, text: 'A command that *deletes* files?' },
  { from: GATE + 0.05, to: 20.8, text: '*Held*, until you choose.' },
  { from: 21.1, to: 22.3, text: '*Your turn?*<br>It says so.', side: true },
  { from: 22.4, to: 24.5, text: 'Not happy?<br>*Take it back.*', side: true },
  { from: 24.8, to: 28.5, text: 'What is left:{25.6}*5 hours,*{26}*the week,*{26.4}*this chat.*', side: true },
  { from: 28.9, to: 31, text: 'A *ping* when it is done.' },
  { from: 31.5, to: 34.6, text: 'Your city. *Your weather.*' },
  { from: 34.95, to: 38.2, text: 'Your season. *Your hour.*' },
  { from: 38.8, to: 41.2, text: 'Claude Code, *with a view*.' },
  ...PLACES.map(([from, text], i): Say => ({ from: from + 0.1, to: (PLACES[i + 1]?.[0] ?? 38.4) + 0.05, text, label: true, rise: 0.2, fall: 0.15 })),
]
const wordsOf = ({ text, side }: Say) => text.replace(/\{([\d.]+)\}(.*?)(?=\{|$)/g, `<span data-at="$1" style="display:${side ? 'block' : 'inline-block'};white-space:pre">$2</span>`).replace(/\*(.*?)\*/g, '<b>$1</b>')

const end = { from: 41.4, to: 50.6, darkAt: 42.6, typeAt: 45.6, typing: 1.8, command: 'claude plugin install starter --marketplace partalemre/MODZ' }
const title = { from: 4.8, to: 7.2 }

function stage(work: string): string {
  const { busy, back, done } = panels(work, ['busy', 'back', 'done'])
  const windows = SCENES.map(scene => ({ ...scene, html: windowPage(scene.shot, { size, chat: scene.chat ?? [], ...(scene.hasPanel ? { panel: '' } : {}) }), feet: feetOf(scene), ms: scene.ms ?? OPENS_MS }))
  const box = /\.foot\{left:([\d.]+)px;width:([\d.]+)px/.exec(windows[1]!.html) ?? fail('no message box')
  const [left, wide] = [Number(box[1]), Number(box[2])]
  const CARD = { tall: 330, up: 220 }
  const { held } = panels(work, ['held'], Math.round(wide - 40))
  const side = `left:${size.wide - PANEL}px;top:0;width:${PANEL}px;height:${size.tall}px`
  const sheets = [
    { id: 'busy', from: 7.3, to: 21.08, fall: 0.2, slides: 60, html: busy!, style: side },
    { id: 'back', from: 21.05, to: 28.78, rise: 0.25, fall: 0.2, html: back!, style: side },
    { id: 'done', from: 28.75, to: 31.6, rise: 0.25, html: done!, style: side },
    { id: 'held', from: GATE, to: 21.3, slam: true, rise: 0.22, html: held!, style: `left:${left}px;top:${size.tall - CARD.up - CARD.tall}px;width:${wide}px;height:${CARD.tall}px` },
  ]
  const film = { size, view, windows: windows.map(({ id, from, fade, feet, ms }) => ({ id, from, fade, feet, ms })), sheets: sheets.map(({ html: _html, style: _style, ...one }) => one), says: SAYS, lines: { window: 'day', gone: GATE }, ring: { sheet: 'back', text: 'Take it back', from: 23.2, to: 24.5, press: 23.7 }, camera, title, end }
  const logo = [...readFileSync(join(ROOT, 'docs/img/hero-dark.svg'), 'utf8').matchAll(/<rect x="[\d.]+" y="[\d.]+" width="22"[^>]*>/g)].map(([rect]) => rect.replace(/fill="[^"]*"/, 'fill="#fbf7ef"')).join('')
  const word = `<svg viewBox="40 0 680 200" width="760" style="display:block;margin:0 auto;overflow:visible;filter:drop-shadow(0 6px 24px rgba(8,6,16,.55))">${logo}</svg>`
  const sheet = ({ id, html, style }: { id: string; html: string; style: string }) => `<iframe id="${id}" srcdoc="${Bun.escapeHTML(html)}" style="${style}"></iframe>`

  return `<!doctype html><meta charset="utf-8"><style>
body{margin:0;width:${view.wide}px;height:${view.tall}px;overflow:hidden;background:#0c0b10;font-family:Inter,-apple-system,"Segoe UI",sans-serif;color:#fbf7ef}
body>*,#camera>*{position:absolute}iframe{border:0;color-scheme:dark}#camera{left:0;top:0;width:${size.wide}px;height:${size.tall}px;transform-origin:0 0}
#ring{box-sizing:border-box;border:2.5px solid #ffb58c;border-radius:9px;box-shadow:0 0 0 5px rgba(255,181,140,.25)}
#shade{left:0;right:0;top:0;height:430px;background:linear-gradient(rgba(10,8,18,.78),rgba(10,8,18,.5) 45%,rgba(10,8,18,0))}
.say{left:0;right:0;top:74px;text-align:center;font-size:82px;line-height:1.1;font-weight:800;letter-spacing:-.035em;text-shadow:0 2px 22px rgba(8,6,16,.55)}.say b,.sub b{color:#ffb58c;font-weight:inherit}
.say.side{left:96px;right:auto;top:50%;margin-top:-170px;text-align:left;font-size:88px}.say.label{top:186px;font-size:32px;font-weight:600;letter-spacing:-.01em;color:#e9e3f2}
.big{left:0;right:0;text-align:center}.sub{font-size:38px;font-weight:600;letter-spacing:-.015em;text-shadow:0 2px 16px rgba(8,6,16,.7)}
.cmd{display:inline-block;margin-top:44px;padding:24px 34px;border-radius:18px;background:rgba(18,17,16,.92);border:1px solid #ffffff2e;font:500 31px/1.2 "JetBrains Mono",ui-monospace,Menlo,monospace;text-align:left;width:1160px;white-space:pre}
#caret{display:inline-block;width:15px;height:32px;margin-left:4px;vertical-align:-6px;background:#ffb58c}
</style><div id="camera">${windows.map(({ id, html }) => sheet({ id, html, style: `left:0;top:0;width:${size.wide}px;height:${size.tall}px` })).join('')}${sheets.map(sheet).join('')}<div id="ring"></div></div>
<div id="shade"></div>${SAYS.map((one, i) => `<div id="say-${i}" class="say${one.side ? ' side' : ''}${one.label ? ' label' : ''}">${wordsOf(one)}</div>`).join('')}
<div id="title" class="big" style="top:170px">${word}<div class="sub" data-at="5.4" style="margin-top:26px">24 mods for Claude Code. <b>Mac and Windows.</b></div></div>
<div id="dark" style="inset:0;background:#0b0a12"></div>
<div id="sign" class="big" style="top:210px">${word}<div class="sub" data-at="44.4" style="margin-top:56px">24 free, open-source mods for Claude Code</div><div data-at="45"><div class="cmd"><span style="color:#ffb58c">› </span><span id="typed"></span><i id="caret"></i></div></div><div class="sub" data-at="47.8" style="margin-top:40px;font-size:30px;color:#c9c2d4">github.com/partalemre/MODZ</div></div>
<div id="black" style="inset:0;background:#0b0a12"></div>
<script>const FILM = ${JSON.stringify(film).replaceAll('</', '<\\/')}</script><script>${readFileSync(join(import.meta.dirname, 'film-stage.js'), 'utf8')}</script>`
}

/** A Chrome of its own with the stage open: `shoot` gives the picture of a second. */
async function opened(page: string, profile: string) {
  const browser = Bun.spawn([chrome, '--headless=new', '--no-sandbox', '--hide-scrollbars', '--force-color-profile=srgb', '--allow-file-access-from-files', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${view.wide},${view.tall}`, 'about:blank'], { stdout: 'ignore', stderr: 'ignore' })
  const note = join(profile, 'DevToolsActivePort')
  for (let i = 0; i < 150 && !existsSync(note); i += 1) await Bun.sleep(100)
  const port = readFileSync(note, 'utf8').split('\n')[0]
  const tabs = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[]
  const socket = new WebSocket((tabs.find(tab => tab.type === 'page') ?? fail('Chrome opened no page')).webSocketDebuggerUrl)
  await new Promise(done => socket.addEventListener('open', done, { once: true }))
  const waiting = new Map<number, { done: (value: any) => void; failed: (error: Error) => void }>()
  socket.addEventListener('message', ({ data }) => {
    const { id, result, error } = JSON.parse(String(data))
    const call = waiting.get(id)
    if (error) call?.failed(new Error(error.message))
    else call?.done(result)
    waiting.delete(id)
  })
  let calls = 0
  const send = (method: string, params: object = {}): Promise<any> => new Promise((done, failed) => { waiting.set((calls += 1), { done, failed }); socket.send(JSON.stringify({ id: calls, method, params })) })
  const run = async (expression: string) => {
    const { exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true })
    if (exceptionDetails) fail(exceptionDetails.exception?.description ?? exceptionDetails.text)
  }
  await send('Emulation.setDeviceMetricsOverride', { width: view.wide, height: view.tall, deviceScaleFactor: 1, mobile: false })
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }, { name: 'prefers-reduced-motion', value: 'no-preference' }] })
  await send('Page.navigate', { url: `file://${page}` })
  await run('new Promise(done => { const look = () => (window.isReady ? window.isReady.then(done) : setTimeout(look, 50)); look() })')

  return {
    shoot: async (t: number, format: 'png' | 'jpeg' = 'jpeg'): Promise<Buffer> => {
      await run(`show(${t})`)
      const { data } = await send('Page.captureScreenshot', { format, optimizeForSpeed: true, ...(format === 'jpeg' ? { quality: 96 } : {}) })

      return Buffer.from(data, 'base64')
    },
    close: () => { socket.close(); browser.kill() },
  }
}

mkdirSync(out, { recursive: true })
const work = mkdtempSync(join(tmpdir(), 'modz-film-'))
try {
  const page = join(work, 'stage.html')
  writeFileSync(page, stage(work))
  const stills = valueOf('stills', '')
  const [from, to] = [Number(valueOf('from', '0')), Number(valueOf('to', String(DURATION)))]
  const times = stills === '' ? Array.from({ length: Math.round((to - from) * fps) }, (_, i) => from + i / fps) : stills.split(',').map(Number)
  const pathOf = (i: number) => (stills === '' ? join(work, `${String(i).padStart(5, '0')}.jpg`) : join(out, `still-${times[i]}.png`))
  let next = 0
  const hands = stills === '' ? Number(valueOf('workers', '3')) : 1
  await Promise.all(Array.from({ length: hands }, async (_, hand) => {
    const stageOf = await opened(page, join(work, `profile-${hand}`))
    for (let i = next++; i < times.length; i = next++) {
      writeFileSync(pathOf(i), await stageOf.shoot(times[i]!, stills === '' ? 'jpeg' : 'png'))
      if (i % 300 === 0) console.log(`${i}/${times.length}`)
    }
    if (hand === 0 && stills === '') writeFileSync(join(out, 'poster.png'), await stageOf.shoot(POSTER_AT, 'png'))
    stageOf.close()
  }))
  if (stills === '') {
    const film = join(out, 'modz-film.mp4')
    const done = Bun.spawnSync(['ffmpeg', '-v', 'error', '-y', '-framerate', String(fps), '-i', join(work, '%05d.jpg'), '-ss', String(from), '-t', String(to - from), '-i', SOUND, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', valueOf('crf', '21'), '-pix_fmt', 'yuv420p', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'copy', '-movflags', '+faststart', film])
    if (done.exitCode !== 0) fail(done.stderr.toString())
    console.log(`${film} ${(Bun.file(film).size / 1e6).toFixed(1)} MB`)
  }
} finally {
  rmSync(work, { recursive: true, force: true })
}

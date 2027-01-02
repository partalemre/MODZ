// The pictures of the README and the site (docs/img), drawn from the mods as they are today (window.ts). Run it again
// when the scene or the panel changes, and look at what it drew.
// Usage: bun tools/site/pictures.ts [out-dir] [picture,picture...]    (docs/img, all; needs python3 with Pillow)
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { chrome, fail, frame, PANEL, panels, ROOT, SCREEN, shotOf, windowPage } from './window'
import type { Shot } from '../window/sky'

const [out = join(ROOT, 'docs/img'), asked] = process.argv.slice(2)
const work = mkdtempSync(join(tmpdir(), 'modz-pictures-'))

// How far into its motion the scene is held: past the dolphins' leap, which would stand behind the chat's words.
const SETTLED_MS = 12_000
const QUALITY = 86
const PAGE = '#121110'

type Size = { wide: number; tall: number; scale: number }
type Drawn = { html: string; size: Size }

function shoot(name: string, html: string, size: Size, cut = { left: 0, top: 0, right: size.wide, bottom: size.tall }): void {
  const [page, png, jpg] = [join(work, `${name}.html`), join(work, `${name}.png`), join(out, `${name}.jpg`)]
  writeFileSync(page, html)
  const done = Bun.spawnSync([chrome, '--headless=new', '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files', '--blink-settings=preferredColorScheme=0', `--user-data-dir=${join(work, 'profile')}`, `--window-size=${size.wide},${size.tall}`, `--force-device-scale-factor=${size.scale}`, `--screenshot=${png}`, `file://${page}`], { timeout: 60_000 })
  if (!existsSync(png)) fail(`Chrome drew no ${name}: ${done.stderr.toString().slice(-400)}`)
  const saved = Bun.spawnSync(['python3', '-I', '-c', `import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").crop((${[cut.left, cut.top, cut.right, cut.bottom].map(px => Math.round(px * size.scale))})).save(sys.argv[2], quality=${QUALITY}, optimize=True, progressive=True)`, png, jpg])
  if (saved.exitCode !== 0) fail(saved.stderr.toString())
  console.log(`${jpg} ${Math.round(Bun.file(jpg).size / 1024)} KB`)
}

const said = (text: string, style = '') => `<p style="margin:0;color:#c2beb4;font:500 17px/1 Inter,-apple-system,sans-serif;${style}">${text}</p>`
// A window at `scale`, of which only `cut` is seen.
const cutOf = (page: string, scale: number, cut: { left: number; top: number; right: number; bottom: number }) => `<div style="width:${(cut.right - cut.left) * scale}px;height:${(cut.bottom - cut.top) * scale}px;overflow:hidden;border-radius:12px;position:relative">${frame(page, `position:absolute;left:${-cut.left * scale}px;top:${-cut.top * scale}px;width:${SCREEN.wide}px;height:${SCREEN.tall}px;transform:scale(${scale});transform-origin:0 0`)}</div>`
function grid(cells: string[], across: number, one: { wide: number; tall: number }): Drawn {
  const gap = 20
  const rows = Math.ceil(cells.length / across)

  return { html: `<!doctype html><body style="margin:0;background:${PAGE};display:grid;grid-template-columns:repeat(${across},${one.wide}px);gap:${gap}px">${cells.join('')}`, size: { wide: one.wide * across + gap * (across - 1), tall: one.tall * rows + gap * (rows - 1), scale: 1.5 } }
}

// The same window in four seasons and skies, without its panel.
function skies(shots: Shot[]): Drawn {
  const scale = 700 / SCREEN.wide
  const cells = shots.map(shot => cutOf(windowPage({ ...shot, kinds: ['edit', 'search', 'test'] }, { ms: SETTLED_MS }), scale, { left: 0, top: 0, right: SCREEN.wide, bottom: SCREEN.tall }))

  return grid(cells, 2, { wide: 700, tall: Math.round(SCREEN.tall * scale) })
}

// One view after another, each in a season, an hour and a weather of its own; the chat is left out, so the view is clear.
const VIEW_CUT = { left: 276, top: 330, right: 1512, bottom: 930 }
const LABEL = 38
function places(views: [string, Shot][]): Drawn {
  const scale = 620 / (VIEW_CUT.right - VIEW_CUT.left)
  const tall = Math.round((VIEW_CUT.bottom - VIEW_CUT.top) * scale)
  const cells = views.map(([name, shot]) => `<div>${cutOf(windowPage(shot, { chat: [], ms: SETTLED_MS }), scale, VIEW_CUT)}${said(name, 'padding:14px 4px 0')}</div>`)

  return grid(cells, 3, { wide: 620, tall: tall + LABEL })
}

// The panel in its moments side by side, each under a line that says when.
function moments(pages: [string, string][], tall: number): Drawn {
  const cells = pages.map(([when, html]) => `<div>${said(when, 'margin:0 0 14px 4px')}<div style="background:#171615;border:1px solid #2a2925;border-radius:14px;overflow:hidden">${frame(html, `display:block;width:${PANEL}px;height:${tall}px;-webkit-mask-image:linear-gradient(#000 ${tall - 90}px,transparent)`)}</div></div>`).join('')

  return { html: `<!doctype html><body style="margin:0;padding:28px;background:${PAGE};display:flex;gap:24px">${cells}`, size: { wide: pages.length * (PANEL + 2) + (pages.length - 1) * 24 + 56, tall: tall + 90, scale: 2 } }
}

const working: Shot = { ...shotOf('dusk'), helpers: 2, kinds: ['run', 'edit', 'read'], steps: 6 }
// The held card fills the chat's own column (1024 px at this window, tools/window/scene.ts) less the page's 20 px edges.
const CARD = { wide: 984, tall: 330 }
// What is cut from the window around it: the chat and the scene, without the list and the empty sky.
const CARD_CUT = { left: 330, top: 90, right: 1460, bottom: 930 }
const SEASONS: Shot[] = [
  { ...shotOf('spring'), isLight: true },
  { ...shotOf('autumn'), weather: 'rain', force: 1 },
  { ...shotOf('snow'), isWhite: true },
  shotOf('night'),
]
const VIEWS: [string, Shot][] = [
  ['Istanbul, a spring morning', shotOf('dawn')],
  ['London, rain', { ...shotOf('london'), season: 'autumn', weather: 'rain', force: 1 }],
  ['Paris, an autumn evening', { ...shotOf('dusk'), where: 'paris' }],
  ['New York, snow', { ...shotOf('newyork'), weather: 'snow', isWhite: true }],
  ['San Francisco, summer', { ...shotOf('day'), where: 'sanfrancisco' }],
  ['Tokyo, cherry blossom', shotOf('tokyo-spring')],
  ['By the mountains, spring', shotOf('mountain-spring')],
  ['In the desert, sunset', { ...shotOf('dusk'), where: 'desert' }],
  ['In the north, night', shotOf('north-night')],
]
const drawn = (name: string, { html, size }: Drawn) => shoot(name, html, size)
const PICTURES: Record<string, () => void> = {
  window: () => shoot('window', windowPage(working, { panel: panels(work, ['busy']).busy, ms: SETTLED_MS }), { ...SCREEN, scale: 1.5 }),
  held: () => shoot('held', windowPage({ ...shotOf('day'), kinds: ['run', 'edit', 'read'], steps: 6 }, { card: { html: panels(work, ['held'], CARD.wide).held!, tall: CARD.tall }, ms: SETTLED_MS }), { ...SCREEN, scale: 1.5 }, CARD_CUT),
  skies: () => drawn('skies', skies(SEASONS)),
  places: () => drawn('places', places(VIEWS)),
  panel: () => {
    const { busy, waiting, back } = panels(work, ['busy', 'waiting', 'back'])
    drawn('panel', moments([['Claude at work', busy!], ['It needs you', waiting!], ['Your turn', back!]], 730))
  },
}

mkdirSync(out, { recursive: true })
try {
  for (const [name, draw] of Object.entries(PICTURES)) if (asked === undefined || asked.split(',').includes(name)) draw()
} finally {
  rmSync(work, { recursive: true, force: true })
}

// The pictures of the README and the site (docs/img), drawn from the mods as they are today: the window is
// tools/window's, the panel tools/panel's, the chat and every name and number in them made up. Run it again when the
// scene or the panel changes, and look at what it drew.
// Usage: bun tools/site/pictures.ts [out-dir] [picture,picture...]    (docs/img, all; needs python3 with Pillow)
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { COMPUTERS, pageOf } from '../window/scene'
import { SHOTS } from '../window/sky'
import type { Shot } from '../window/sky'

const ROOT = resolve(import.meta.dirname, '../..')
const [out = join(ROOT, 'docs/img'), asked] = process.argv.slice(2)
const CHROMES = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/opt/pw-browsers/chromium', Bun.which('google-chrome'), Bun.which('chromium')]
const chrome = CHROMES.find(path => typeof path === 'string' && existsSync(path)) ?? fail('no Chrome found; set CHROME=/path/to/chrome')
const work = mkdtempSync(join(tmpdir(), 'modz-pictures-'))
function fail(text: string): never { throw new Error(text) }

const PANEL = 405
// How far into its motion the scene is held: past the dolphins' leap, which would stand behind the chat's words.
const SETTLED_MS = 12_000
const SCREEN = { ...COMPUTERS.mac }
const QUALITY = 86

/** The mods' own drawings (tools/panel/shots.ts) as HTML with nothing behind them. */
function panels(names: string[], wide = 365): Record<string, string> {
  const done = Bun.spawnSync(['bun', join(ROOT, 'tools/panel/shoot.ts'), work, 'mac', names.join(','), '--en', '--html', `--wide=${wide}`])
  if (done.exitCode !== 0) fail(done.stderr.toString())

  // Its loops stand at rest, as in the panel's own pictures; without the scheme a page in a frame gets a white ground.
  return Object.fromEntries(names.map(name => [name, '<style>:root{color-scheme:dark}</style>' + readFileSync(join(work, `mac-${name}.html`), 'utf8').replaceAll('(prefers-reduced-motion: reduce)', 'all').replaceAll('(prefers-reduced-motion:reduce)', 'all')]))
}

const frame = (html: string, style: string) => `<iframe srcdoc="${Bun.escapeHTML(html)}" style="border:0;color-scheme:dark;${style}"></iframe>`

function shoot(name: string, html: string, size: { wide: number; tall: number; scale: number }, cut = { left: 0, top: 0, right: size.wide, bottom: size.tall }): void {
  const [page, png, jpg] = [join(work, `${name}.html`), join(work, `${name}.png`), join(out, `${name}.jpg`)]
  writeFileSync(page, html)
  const done = Bun.spawnSync([chrome, '--headless=new', '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files', '--blink-settings=preferredColorScheme=0', `--user-data-dir=${join(work, 'profile')}`, `--window-size=${size.wide},${size.tall}`, `--force-device-scale-factor=${size.scale}`, `--screenshot=${png}`, `file://${page}`], { timeout: 60_000 })
  if (!existsSync(png)) fail(`Chrome drew no ${name}: ${done.stderr.toString().slice(-400)}`)
  const saved = Bun.spawnSync(['python3', '-I', '-c', `import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").crop((${[cut.left, cut.top, cut.right, cut.bottom].map(px => Math.round(px * size.scale))})).save(sys.argv[2], quality=${QUALITY}, optimize=True, progressive=True)`, png, jpg])
  if (saved.exitCode !== 0) fail(saved.stderr.toString())
  console.log(`${jpg} ${Math.round(Bun.file(jpg).size / 1024)} KB`)
}

const shotOf = (name: string): Shot => SHOTS.find(shot => shot.name === name) ?? fail(`no shot ${name}`)

const CHAT = `<div class="said">Let people sign in with their e-mail. Ask me before anything risky.</div>
<p>I’ll keep the old form working until the new one passes its tests.</p>
<p class="step"><i style="background:#7FB6E8"></i>Read the old sign-in form, 3 files<u>details</u></p>
<p class="step"><i style="background:#E07BC0"></i>Sent two helpers: one writes the error words, one checks the old form<u>details</u></p>
<p class="step"><i style="background:#E58A5F"></i>Changed the sign-in form, 38 lines added, 12 removed<u>details</u></p>
<p class="step"><i style="background:#6FC593"></i>Ran the tests: all 42 passed<u>details</u></p>`
const INK = { dark: { chosen: '#ece8e1', shade: '#ffffff1a', said: '#14131acc', dim: '#aba5b2' }, light: { chosen: '#1f1d1a', shade: '#00000012', said: '#ffffffcc', dim: '#57534d' } }
const listOf = (ink: typeof INK.dark) => ['New chat', 'Sign-in form', 'Payment page', 'Docs'].map((title, i) => `<div style="${i === 1 ? 'color:${ink.chosen};background:${ink.shade};margin:0 -10px;padding:0 10px;border-radius:8px' : ''}">${title}</div>`).join('')
const LIGHTS = ['#ff5f57', '#febc2e', '#28c840'].map((color, i) => `<span style="position:absolute;left:${20 + i * 20}px;top:20px;width:12px;height:12px;border-radius:6px;background:${color}"></span>`).join('')

/** The whole window at `shot`; with a `panel` the conversation is narrower and the panel stands at its right, and a
 *  `card` (HTML, `tall` px) stands over the prompt with the chat above it. */
function windowPage(shot: Shot, panel?: string, card?: { html: string; tall: number }): string {
  const wide = SCREEN.wide
  const ink = INK[shot.isLight ? 'light' : 'dark']
  const body = `width:${panel === undefined ? wide : wide - PANEL}px`
  // pageOf lays the conversation out in the screen it is told; the sky behind keeps the whole window.
  Object.assign(COMPUTERS.mac, { wide: panel === undefined ? wide : wide - PANEL })
  const html = pageOf(shot, 'mac', SETTLED_MS)
  Object.assign(COMPUTERS.mac, { wide })
  const style = `<style>.chat{top:auto!important;bottom:${88 + 44 + 110 + (card?.tall ?? 0)}px;box-sizing:border-box}.said{margin:0 0 26px auto;width:fit-content;background:${ink.said};border-radius:14px;padding:12px 18px}
.step{display:flex;align-items:center;gap:12px}.step i{width:8px;height:8px;border-radius:4px;flex:none}.step u{color:${ink.dim};text-decoration:none}
.side{right:0;top:0;bottom:0;width:${PANEL}px;background:rgba(14,13,18,.5);border-left:1px solid #ffffff1f}
.box::before{content:"Reply to Claude…";position:absolute;left:18px;top:16px;color:${ink.dim}}.box::after{content:"modz";position:absolute;right:18px;bottom:14px;color:#E58A5F;font-weight:700}</style>`
  const side = panel === undefined ? '' : `<div class="side">${frame(panel, 'width:100%;height:100%')}</div>`

  const held = card === undefined ? '' : `<div class="foot" style="bottom:${88 + 44 + 88}px;height:${card.tall}px">${frame(card.html, 'width:100%;height:100%')}</div>`

  return html.replace(body, `width:${wide}px`).replace(/<div class="chat">.*?<\/div>/s, `<div class="chat">${CHAT}</div>`).replace(/<div class="list">.*?<\/div>/s, `<div class="list">${LIGHTS}${listOf(ink)}</div>`).replace('<div class="foot">', `${style}${side}${held}<div class="foot">`)
}

// Four skies in one picture, each the same window without its panel.
function skies(names: string[]): { html: string; size: { wide: number; tall: number; scale: number } } {
  const wide = 700
  const tall = Math.round((wide * SCREEN.tall) / SCREEN.wide)
  const cells = names.map(name => `<div style="width:${wide}px;height:${tall}px;overflow:hidden;border-radius:12px">${frame(windowPage({ ...shotOf(name), kinds: ['edit', 'search', 'test'] }), `width:${SCREEN.wide}px;height:${SCREEN.tall}px;transform:scale(${wide / SCREEN.wide});transform-origin:0 0`)}</div>`).join('')

  return { html: `<!doctype html><body style="margin:0;background:#121110;display:grid;grid-template-columns:${wide}px ${wide}px;gap:16px">${cells}`, size: { wide: wide * 2 + 16, tall: tall * 2 + 16, scale: 1.5 } }
}

// The panel in three moments side by side, each under a line that says when.
function moments(pages: [string, string][], tall: number): { html: string; size: { wide: number; tall: number; scale: number } } {
  const cells = pages.map(([said, html]) => `<div><p style="margin:0 0 14px 4px;color:#c2beb4;font:500 17px/1 Inter,-apple-system,sans-serif">${said}</p><div style="background:#171615;border:1px solid #2a2925;border-radius:14px;overflow:hidden">${frame(html, `display:block;width:${PANEL}px;height:${tall}px;-webkit-mask-image:linear-gradient(#000 ${tall - 90}px,transparent)`)}</div></div>`).join('')

  return { html: `<!doctype html><body style="margin:0;padding:28px;background:#121110;display:flex;gap:24px">${cells}`, size: { wide: pages.length * (PANEL + 2) + (pages.length - 1) * 24 + 56, tall: tall + 90, scale: 2 } }
}

const working: Shot = { ...shotOf('dusk'), helpers: 2, kinds: ['run', 'edit', 'read'], steps: 6 }
// The held card fills the chat's own column (1024 px at this window, tools/window/scene.ts) less the page's 20 px edges.
const CARD = { wide: 984, tall: 330 }
// What is cut from the window around it: the chat and the scene, without the list and the empty sky.
const CARD_CUT = { left: 330, top: 90, right: 1460, bottom: 930 }
const PICTURES: Record<string, () => void> = {
  window: () => shoot('window', windowPage(working, panels(['busy']).busy), { ...SCREEN, scale: 1.5 }),
  held: () => shoot('held', windowPage({ ...shotOf('day'), kinds: ['run', 'edit', 'read'], steps: 6 }, undefined, { html: panels(['held'], CARD.wide).held!, tall: CARD.tall }), { ...SCREEN, scale: 1.5 }, CARD_CUT),
  skies: () => { const { html, size } = skies(['day', 'night', 'snow', 'day-light']); shoot('skies', html, size) },
  panel: () => {
    const { busy, waiting, agents } = panels(['busy', 'waiting', 'agents'])
    const { html, size } = moments([['Claude at work', busy!], ['It needs you', waiting!], ['The helpers it sent out', agents!]], 760)
    shoot('panel', html, size)
  },
}

mkdirSync(out, { recursive: true })
try {
  for (const [name, draw] of Object.entries(PICTURES)) if (asked === undefined || asked.split(',').includes(name)) draw()
} finally {
  rmSync(work, { recursive: true, force: true })
}

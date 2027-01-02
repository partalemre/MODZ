// The Claude window of the README's pictures (pictures.ts) and of the film (film.ts): tools/window's drawing with a
// made-up chat in it, and the panel as tools/panel draws it. Every name and number here is made up.
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { COMPUTERS, pageOf } from '../window/scene'
import { SHOTS } from '../window/sky'
import type { Shot } from '../window/sky'

export const ROOT = resolve(import.meta.dirname, '../..')
const CHROMES = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/opt/pw-browsers/chromium', Bun.which('google-chrome'), Bun.which('chromium')]
export const chrome: string = CHROMES.find(path => typeof path === 'string' && existsSync(path)) ?? fail('no Chrome found; set CHROME=/path/to/chrome')
export function fail(text: string): never { throw new Error(text) }

/** The panel's width beside the conversation. */
export const PANEL = 405
// The message box and what stands on it, up from the window's edge: the box's foot, the box, the crabs.
const BOX_TOP = 44 + 88
export const SCREEN = { wide: COMPUTERS.mac.wide as number, tall: COMPUTERS.mac.tall as number }

/** The mods' own drawings (tools/panel/shots.ts) as HTML with nothing behind them, drawn into `work`. */
export function panels(work: string, names: string[], wide = 365): Record<string, string> {
  const done = Bun.spawnSync(['bun', join(ROOT, 'tools/panel/shoot.ts'), work, 'mac', names.join(','), '--en', '--html', `--wide=${wide}`])
  if (done.exitCode !== 0) fail(done.stderr.toString())

  // Its loops stand at rest, as in the panel's own pictures; without the scheme a page in a frame gets a white ground.
  return Object.fromEntries(names.map(name => [name, '<style>:root{color-scheme:dark}</style>' + readFileSync(join(work, `mac-${name}.html`), 'utf8').replaceAll('(prefers-reduced-motion: reduce)', 'all').replaceAll('(prefers-reduced-motion:reduce)', 'all')]))
}

export const frame = (html: string, style: string) => `<iframe srcdoc="${Bun.escapeHTML(html)}" style="border:0;color-scheme:dark;${style}"></iframe>`
export const shotOf = (name: string): Shot => SHOTS.find(shot => shot.name === name) ?? fail(`no shot ${name}`)

const step = (color: string, text: string) => `<p class="step"><i style="background:${color}"></i>${text}<u>details</u></p>`
export const CHAT = [
  '<div class="said">Let people sign in with their e-mail. Ask me before anything risky.</div>',
  '<p>I’ll keep the old form working until the new one passes its tests.</p>',
  step('#7FB6E8', 'Read the old sign-in form, 3 files'),
  step('#E07BC0', 'Sent two helpers: one writes the error words, one checks the old form'),
  step('#E58A5F', 'Changed the sign-in form, 38 lines added, 12 removed'),
  step('#6FC593', 'Ran the tests: all 42 passed'),
]
const INK = { dark: { chosen: '#ece8e1', shade: '#ffffff1a', said: '#14131acc', dim: '#aba5b2' }, light: { chosen: '#1f1d1a', shade: '#00000012', said: '#ffffffcc', dim: '#57534d' } }
const listOf = (ink: typeof INK.dark) => ['New chat', 'Sign-in form', 'Payment page', 'Docs'].map((title, i) => `<div style="${i === 1 ? `color:${ink.chosen};background:${ink.shade};margin:0 -10px;padding:0 10px;border-radius:8px` : ''}">${title}</div>`).join('')
const LIGHTS = ['#ff5f57', '#febc2e', '#28c840'].map((color, i) => `<span style="position:absolute;left:${20 + i * 20}px;top:20px;width:12px;height:12px;border-radius:6px;background:${color}"></span>`).join('')

export type Window = {
  /** The panel as HTML; the conversation is narrower and the panel stands at its right. An empty one is only its glass. */
  panel?: string
  /** What stands over the prompt (HTML, `tall` px), with the chat above it. */
  card?: { html: string; tall: number }
  /** The chat's lines; none leaves the view clear. */
  chat?: string[]
  /** How far into its motion the window is held. */
  ms?: number
  size?: { wide: number; tall: number }
}

/** The whole window at `shot`, as a page. */
export function windowPage(shot: Shot, { panel, card, chat = CHAT, ms = 0, size = SCREEN }: Window = {}): string {
  const ink = INK[shot.isLight ? 'light' : 'dark']
  const wide = panel === undefined ? size.wide : size.wide - PANEL
  // pageOf lays the conversation out in the screen it is told; the sky behind keeps the whole window.
  const real = { wide: COMPUTERS.mac.wide, tall: COMPUTERS.mac.tall }
  Object.assign(COMPUTERS.mac, { wide, tall: size.tall })
  const html = pageOf(shot, 'mac', ms)
  Object.assign(COMPUTERS.mac, real)
  const style = `<style>.chat{top:auto!important;bottom:${BOX_TOP + 110 + (card?.tall ?? 0)}px;box-sizing:border-box}.said{margin:0 0 26px auto;width:fit-content;background:${ink.said};border-radius:14px;padding:12px 18px}
.step{display:flex;align-items:center;gap:12px}.step i{width:8px;height:8px;border-radius:4px;flex:none}.step u{color:${ink.dim};text-decoration:none}
.side{right:0;top:0;bottom:0;width:${PANEL}px;background:rgba(14,13,18,.5);border-left:1px solid #ffffff1f}
.box::before{content:"Reply to Claude…";position:absolute;left:18px;top:16px;color:${ink.dim}}.box::after{content:"modz";position:absolute;right:18px;bottom:14px;color:#E58A5F;font-weight:700}</style>`
  const side = panel === undefined ? '' : `<div class="side">${panel === '' ? '' : frame(panel, 'width:100%;height:100%')}</div>`
  const held = card === undefined ? '' : `<div class="foot" style="bottom:${BOX_TOP + 88}px;height:${card.tall}px">${frame(card.html, 'width:100%;height:100%')}</div>`

  return html.replace(`width:${wide}px`, `width:${size.wide}px`).replace(/<div class="chat">.*?<\/div>/s, `<div class="chat">${chat.join('\n')}</div>`).replace(/<div class="list">.*?<\/div>/s, `<div class="list">${LIGHTS}${listOf(ink)}</div>`).replace('<div class="foot">', `${style}${side}${held}<div class="foot">`)
}

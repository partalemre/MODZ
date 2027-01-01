// Shoots the window (scene.ts) in a headless Chrome.
// Usage: bun tools/window/shoot.ts <out-dir> [mac|windows|both] [shot,shot...|all] [frames] [--scale=1.5] [--untold]
// With `frames` each shot is also taken that many times, FRAME_MS apart, and laid out on one sheet (<name>-motion.png):
// how the scene moves cannot be judged from a still.
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { COMPUTERS, pageOf } from './scene'
import type { Computer } from './scene'
import { SHOTS } from './sky'

const given = process.argv.slice(2)
const [out, which = 'both', asked = 'all', framesAsked = '1'] = given.filter(arg => !arg.startsWith('--'))
// Windows at another scale of the screen's, told to the scene as its scout Client tells it, or not told at all.
const scale = Number(given.find(arg => arg.startsWith('--scale='))?.slice('--scale='.length) ?? COMPUTERS.windows.scale)
if (!(scale >= 1 && scale <= 4)) throw new Error('--scale is the screen scale, such as 1.5')
COMPUTERS.windows.scale = scale
const isUntold = given.includes('--untold')
const names = asked === 'all' ? undefined : asked
const frames = Number(framesAsked)
if (out === undefined) throw new Error('usage: bun tools/window/shoot.ts <out-dir> [mac|windows|both] [shot,shot...|all] [frames]')
if (!Number.isInteger(frames) || frames < 1) throw new Error(`frames is a whole number from 1: ${framesAsked}`)
const CHROMES = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/opt/pw-browsers/chromium', Bun.which('google-chrome'), Bun.which('chromium'), Bun.which('chromium-browser')]
const chrome = CHROMES.find(path => typeof path === 'string' && existsSync(path))
if (!chrome) throw new Error('no Chrome found; set CHROME=/path/to/chrome')
const computers = (which === 'both' ? Object.keys(COMPUTERS) : [which]) as Computer[]
const unknown = [...computers.filter(name => !(name in COMPUTERS)), ...(names?.split(',') ?? []).filter(name => !SHOTS.some(shot => shot.name === name))]
if (unknown.length > 0) throw new Error(`unknown: ${unknown.join(', ')}; computers: ${Object.keys(COMPUTERS).join(', ')}; shots: ${SHOTS.map(shot => shot.name).join(', ')}`)

mkdirSync(out, { recursive: true })
const pages = mkdtempSync(join(tmpdir(), 'modz-window-'))
// The first frame is taken this far into the motion, in ms, the next ones this far apart.
const SETTLED_MS = 1500
const FRAME_MS = 600
const SHEET = { across: 3, wide: 760, gap: 6 }

function shoot(html: string, picture: string, size: { wide: number; tall: number; scale: number }): void {
  const page = join(pages, 'page.html')
  writeFileSync(page, html)
  rmSync(picture, { force: true })
  const done = Bun.spawnSync([chrome as string, '--headless=new', '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${join(pages, 'profile')}`, `--window-size=${size.wide},${size.tall}`, `--force-device-scale-factor=${size.scale}`, `--screenshot=${picture}`, `file://${page}`], { timeout: 60_000 })
  if (!existsSync(picture)) throw new Error(`Chrome drew no ${picture}: ${done.stderr.toString().slice(-400)}`)
}

// The frames side by side, in the order they were taken.
function sheetOf(pictures: string[], { wide, tall }: { wide: number; tall: number }): { html: string; size: { wide: number; tall: number; scale: number } } {
  const high = Math.round((SHEET.wide * tall) / wide)
  const cells = pictures.map(path => `<img src="file://${path}" style="width:${SHEET.wide}px;height:${high}px;display:block">`).join('')
  const rows = Math.ceil(pictures.length / SHEET.across)
  const across = Math.min(SHEET.across, pictures.length)

  return { html: `<!doctype html><body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(${across},${SHEET.wide}px);gap:${SHEET.gap}px">${cells}`, size: { wide: across * (SHEET.wide + SHEET.gap), tall: rows * (high + SHEET.gap), scale: 1 } }
}

try {
  for (const computer of computers) {
    for (const shot of SHOTS.filter(({ name }) => names === undefined || names.split(',').includes(name))) {
      const size = COMPUTERS[computer]
      const picture = resolve(out, `${computer}-${shot.name}.png`)
      shoot(pageOf(shot, computer, SETTLED_MS, !isUntold), picture, size)
      console.log(picture)
      if (frames === 1) continue
      const taken = Array.from({ length: frames }, (_, i) => {
        const frame = join(pages, `${computer}-${shot.name}-${i}.png`)
        shoot(pageOf(shot, computer, SETTLED_MS + i * FRAME_MS, !isUntold), frame, { ...size, scale: 1 })

        return frame
      })
      const sheet = sheetOf(taken, size)
      const motion = resolve(out, `${computer}-${shot.name}-motion.png`)
      shoot(sheet.html, motion, sheet.size)
      console.log(motion)
    }
  }
} finally {
  rmSync(pages, { recursive: true, force: true })
}

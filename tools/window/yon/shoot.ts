// Usage: bun tools/window/yon/shoot.ts <out-dir> <look,look> <phase,phase> <mac|windows|both> [frames] [every-ms]
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { yonPage } from './page'
import { COMPUTERS } from '../scene'
const [out = '', names = '', phases = '', which = 'mac', frames = '1', every = '600'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const tmp = mkdtempSync('/tmp/yon-')
function snapTo(html: string, picture: string, size: { wide: number; tall: number; scale: number }) {
  writeFileSync(join(tmp, 'p.html'), html)
  Bun.spawnSync(['/opt/pw-browsers/chromium', '--headless=new', '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${tmp}/profile`, `--window-size=${size.wide},${size.tall}`, `--force-device-scale-factor=${size.scale}`, `--screenshot=${resolve(picture)}`, `file://${tmp}/p.html`], { timeout: 60_000 })
}
for (const name of names.split(',')) {
  const { look } = await import(`./${name}`)
  for (const phase of phases.split(',') as any[]) for (const computer of (which === 'both' ? ['mac', 'windows'] : [which]) as any[]) {
    const size = (COMPUTERS as any)[computer]
    if (frames === '1') { snapTo(yonPage(look, phase, computer, 1500, true), join(out, `${name}-${phase}-${computer}.png`), size); continue }
    const shots = Array.from({ length: Number(frames) }, (_, i) => {
      const at = join(tmp, `${i}.png`)
      snapTo(yonPage(look, phase, computer, 1500 + i * Number(every)), at, { ...size, scale: 1 })
      return at
    })
    const high = Math.round(760 * size.tall / size.wide)
    snapTo(`<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(3,760px);gap:6px">${shots.map(s => `<img src="file://${s}" style="width:760px;height:${high}px;display:block">`).join('')}`, join(out, `${name}-${phase}-${computer}-motion.png`), { wide: 2298, tall: Math.ceil(shots.length / 3) * (high + 6), scale: 1 })
  }
}

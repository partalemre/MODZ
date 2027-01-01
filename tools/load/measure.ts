// What the mods cost at a session's start and while it idles, on the stand-in engine (engine.ts).
// Usage: bun tools/load/measure.ts [minutes=30] [mod,mod...|all] [--hub] [--detail] [--each]
//   --world   with the world behind the chat and the scene on the box      --windows  as on Windows (no Clients move it)
//   --spawn=N each program start N ms dearer: an assumed slow machine, not a measured one
//   --crowd=N instead of idling, N helpers at work all that time (crowd.ts)
//   --work=N  instead of idling, N requests of the person's worked on: how long the mods hold each step (work.ts)
//   --hub     with the modz panel open      --detail  each call by its argument      --each  every mod alone, one line each
import { mkdirSync, mkdtempSync, readdirSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { crowd } from './crowd'
import { Engine } from './engine'
import { type Held, work } from './work'

const ROOT = resolve(import.meta.dirname, '../..')
const flags = new Set(process.argv.slice(2).filter(arg => arg.startsWith('--')))
const [minutes = '30', asked = 'all'] = process.argv.slice(2).filter(arg => !arg.startsWith('--'))
const ALL = readdirSync(join(ROOT, 'mods')).filter(mod => existsSync(join(ROOT, 'mods', mod, 'hooks/bundle.js'))).sort()
const mods = asked === 'all' ? ALL : asked.split(',')

if (flags.has('--each')) {
  for (const mod of mods) {
    const done = Bun.spawnSync([process.execPath, import.meta.path, minutes, mod, '--line', ...[...flags].filter(flag => flag !== '--each')])
    process.stdout.write(done.stdout.toString() || `${mod} failed: ${done.stderr.toString().slice(0, 400)}\n`)
  }
  process.exit(0)
}

// A made-up person: a git project, two weeks of chats, settings with every mod on.
const START = Date.parse('2026-12-14T10:00:00Z')
const CHATS = 60
const LINES = 300
const box = mkdtempSync(join(tmpdir(), 'modz-load-'))
const [home, cwd] = [join(box, 'home'), join(box, 'work')]
mkdirSync(join(home, '.claude'), { recursive: true })
mkdirSync(join(cwd, 'src'), { recursive: true })
writeFileSync(join(home, '.claude/settings.json'), JSON.stringify({ enabledPlugins: Object.fromEntries(ALL.map(mod => [`${mod}@modz`, true])) }))
// The app's own file grows with every project and prompt: a megabyte is ordinary.
writeFileSync(join(home, '.claude.json'), JSON.stringify({ skillUsage: {}, projects: Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`/work/p${i}`, { history: Array.from({ length: 25 }, () => 'y'.repeat(1000)) }])) }))
writeFileSync(join(cwd, 'package.json'), '{"name":"demo","scripts":{"test":"true"}}')
writeFileSync(join(cwd, 'src/a.ts'), 'export const a = 1\n')
for (let chat = 0; chat < CHATS; chat += 1) {
  const folder = join(home, '.claude/projects', `-work-p${chat % 4}`)
  mkdirSync(folder, { recursive: true })
  const line = (at: number) => JSON.stringify({ type: 'assistant', timestamp: new Date(START - (chat * 5 + 1) * 3_600_000 + at * 20_000).toISOString(), message: { id: `m${chat}-${at}`, model: 'claude-opus-5-6', role: 'assistant', usage: { input_tokens: 10, output_tokens: 300, cache_read_input_tokens: 40_000, cache_creation_input_tokens: 800 }, content: [{ type: 'text', text: 'x'.repeat(900) }] } })
  writeFileSync(join(folder, `${String(chat).padStart(8, '0')}-0000-4000-8000-000000000000.jsonl`), Array.from({ length: LINES }, (_, at) => line(at)).join('\n') + '\n')
}
const env = { HOME: home, PATH: process.env.PATH ?? '', PLATFORM: flags.has('--windows') ? 'windows' : 'macos', MODZ_ROOT: ROOT, SESSION: '11111111-1111-4111-8111-111111111111', GIT_CONFIG_GLOBAL: '/dev/null' }
const git = (...args: string[]) => Bun.spawnSync(['git', '-c', 'user.name=x', '-c', 'user.email=x@example.invalid', ...args], { cwd, env })
git('init', '-q')
git('add', '-A')
git('commit', '-qm', 'start')

const engine = new Engine({ cwd, home, env }, START)
engine.spawnMs = Number([...flags].find(flag => flag.startsWith('--spawn='))?.slice('--spawn='.length) ?? 0)
const cpu = () => process.cpuUsage().user + process.cpuUsage().system
const loads: [string, number][] = []
try {
  for (const mod of mods) {
    const manifest = JSON.parse(readFileSync(join(ROOT, 'mods', mod, '.claude-plugin/plugin.json'), 'utf8'))
    const options = Object.fromEntries(Object.entries((manifest.userConfig ?? {}) as Record<string, any>).map(([key, one]) => [key, one.default]))
    loads.push([mod, await engine.load(join(ROOT, 'mods', mod), mod, options)])
  }
  const built = (await engine.raise('engine.create', {}, () => engine.nouns)) ?? {}
  Object.assign(engine.nouns, built)
  if (flags.has('--world')) engine.store.set('skins prefs', JSON.stringify({ world: true }))
  const t0 = performance.now()
  const c0 = cpu()
  await engine.raise('classic.SessionStart', { transcript_path: join(home, '.claude/projects/-work-p0/now.jsonl'), source: 'startup', cwd }, () => ({}))
  await engine.raise('session.start', { cwd, surface: 'desktop', isInteractive: true }, () => ({ cwd }))
  const startMs = performance.now() - t0
  const held = engine.runs.length
  await engine.raise('session.attach', { surface: 'desktop' }, () => ({}))
  engine.mount({ component: 'Backdrop', requestId: 'backdrop', props: { scene: 'modz-world', plugin: 'skins', glass: 0.66 } })
  engine.mount({ component: 'BesidePrompt', requestId: 'beside', props: { floatColumns: 140, floatRows: 14 } })
  engine.mount({ component: 'AbovePrompt', requestId: 'above', props: { bodyColumns: 120 } })
  engine.mount({ component: 'SessionMode', requestId: 'mode', props: { modes: ['auto'] } })
  await engine.advance(500)
  // A Mac's scout Client comes up and tells the screen; from then on Clients move the scene.
  if (flags.has('--world') && !flags.has('--windows')) await engine.raise('ui.message', { element: 'savvy-foot-probe', data: { screen: { cell: 8.4, scale: 2 } } }, () => ({}))
  if (flags.has('--hub')) await engine.raise('command.run', { command: 'modz', args: '' }, () => ({ text: '' }))
  await engine.advance(1500)
  const [readyMs, readyCpu] = [performance.now() - t0, (cpu() - c0) / 1000]
  const startCounts = new Map(engine.counts)
  const startCross = new Map(engine.crossings)
  const startDetails = new Map(engine.details)
  const startDraws = new Map(engine.sites.map(site => [site.requestId, site.draws]))
  const c1 = cpu()
  const kids = engine.childCpu
  const helpers = Number([...flags].find(flag => flag.startsWith('--crowd='))?.slice('--crowd='.length) ?? 0)
  const requests = Number([...flags].find(flag => flag.startsWith('--work='))?.slice('--work='.length) ?? 0)
  let steps: Held[] = []
  if (requests > 0) steps = await work(engine, requests)
  else if (helpers > 0) await crowd(engine, { helpers, seconds: Number(minutes) * 60 })
  else await engine.advance(Number(minutes) * 60_000)
  const idleCpu = (cpu() - c1) / 1000
  const sum = (from: Map<string, number>, op: string) => [...from].filter(([key]) => key.endsWith(` ${op}`)).reduce((all, [, n]) => all + n, 0)
  const both = (op: string) => `${sum(startCounts, op)}/${sum(engine.counts, op) - sum(startCounts, op)}`
  const r = (ms: number) => Math.round(ms)
  const draws = engine.sites.map(site => `${site.requestId} ${startDraws.get(site.requestId) ?? 0}/${site.draws - (startDraws.get(site.requestId) ?? 0)} (${r(site.ms)} ms)`)
  const line = `import ${r(loads.reduce((all, [, ms]) => all + ms, 0))} ms | session.start ${r(startMs)} ms | 2 s in: ${r(readyMs)} ms, cpu ${r(readyCpu)}+${r(kids)} ms | idle ${minutes} min: cpu ${r(idleCpu)}+${r(engine.childCpu - kids)} ms`
  const ops = ['process.run', 'fs.read', 'fs.list', 'fs.stat', 'store.get', 'store.set', 'store.keys', 'state.set', 'ui.invalidate', 'timer', 'session.usage', 'agent.list', 'config.list', 'bytes read']
  const calls = ops.map(op => `${op} ${both(op)}`).join(', ')
  if (flags.has('--line')) console.log(`${mods[0]!.padEnd(16)} ${line}\n${' '.repeat(17)}${calls}`)
  else {
    console.log(`${line}\ncalls, start/idle: ${calls}\ndrawn, start/idle: ${draws.join(', ')}\nprograms the start waits for: ${held}, all: ${engine.runs.length}\ncrossings start/idle: ${[...engine.crossings].sort((a, b) => b[1] - a[1]).map(([mod, n]) => `${mod} ${startCross.get(mod) ?? 0}/${n - (startCross.get(mod) ?? 0)}`).join(', ')}`)
    console.log(`imports: ${loads.sort((a, b) => b[1] - a[1]).slice(0, 8).map(([mod, ms]) => `${mod} ${r(ms)}`).join(', ')}`)
  }
  for (const { what, before, after, programs } of steps) {
    const mid = (all: number[]) => r([...all].sort((a, b) => a - b)[Math.floor(all.length / 2)] ?? 0)
    console.log(`${what.padEnd(14)} held ${mid(before)} ms before, ${mid(after)} ms after (first ${r(before[0] ?? 0)}/${r(after[0] ?? 0)}), programs ${(programs.length / before.length).toFixed(1)}`)
    if (flags.has('--detail')) for (const [line, n] of [...programs.reduce((all, one) => all.set(one, (all.get(one) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(`    ${n}  ${line}`)
  }
  const failed = [...engine.errors.values()].reduce((all, n) => all + n, 0)
  if (failed > 0) console.log(`${failed} hooks failed: the numbers leave out what they would have done (--detail names them)`)
  if (flags.has('--detail')) {
    console.log(`programs:\n${engine.runs.map((run, i) => `  ${i < held ? 'held ' : 'later'} ${r(run.at - t0)} ms  ${run.mod}: ${run.argv}`).join('\n')}`)
    console.log(`chars drawn: ${[...engine.counts].filter(([key]) => key.endsWith(' chars')).map(([key, n]) => `${key} ${n}`).join(', ')}`)
    const top = (from: [string, number][]) => from.filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 60).map(([key, n]) => `  ${String(n).padStart(6)}  ${key}`).join('\n')
    console.log(`at the start:\n${top([...startDetails])}\nidle:\n${top([...engine.details].map(([key, n]) => [key, n - (startDetails.get(key) ?? 0)]))}`)
    console.log(`unserved: ${[...engine.unknown].join(', ')}\nerrors:\n${[...engine.errors].map(([text, n]) => `  ${n}  ${text.slice(0, 400)}`).join('\n')}`)
  }
} finally {
  rmSync(box, { recursive: true, force: true })
}
process.exit(0)

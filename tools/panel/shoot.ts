// Draws the modz panel in its moments (shots.ts) at each computer's screen: the built bundle runs on the stand-in
// engine (tools/load/engine.ts) and its tree is drawn by tools/preview/render.py. Works where `claude plugin test` cannot.
// Usage: bun tools/panel/shoot.ts <out-dir> [mac|windows|both] [shot,shot...|all] [--en] [--light] [--wide=<px>] [--scale=1.5] [--html] [--root=<checkout>]
//   --html  the page instead of its picture (render.py)      --root  another checkout to draw, for a before beside an after      --wide  the panel's width (365, as the app opens it)
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

import { Engine } from '../load/engine'
import { SHOTS } from './shots'
import type { Shot } from './shots'

type Any = any
// The two computers' screens and fonts, as tools/window/scene.ts has them; that file stands in for the engine itself,
// so it cannot be imported beside tools/load's.
const COMPUTERS = {
  mac: { platform: 'macos', scale: 2, font: '-apple-system,"Helvetica Neue",Inter,sans-serif' },
  windows: { platform: 'windows', scale: 1.25, font: '"Segoe UI",Arial,sans-serif' },
}
type Computer = keyof typeof COMPUTERS
const args = process.argv.slice(2)
const flags = args.filter(arg => arg.startsWith('--'))
const valueOf = (name: string) => flags.find(flag => flag.startsWith(`--${name}=`))?.slice(name.length + 3)
const [out, which = 'both', asked = 'all'] = args.filter(arg => !arg.startsWith('--'))
if (out === undefined) throw new Error('usage: bun tools/panel/shoot.ts <out-dir> [mac|windows|both] [shot,shot...|all] [--en] [--light] [--wide=<px>] [--root=<checkout>]')
const HERE = resolve(import.meta.dirname, '../..')
const ROOT = resolve(valueOf('root') ?? HERE)
const isTurkish = !flags.includes('--en')
const scaled = valueOf('scale')
if (scaled !== undefined) COMPUTERS.windows.scale = Number(scaled)
const wide = Number(valueOf('wide') ?? 365)
// A 365 px body reads 40 columns (measured in the app).
const columns = Math.floor(wide / 9.1)
// A held command's card stands in the conversation, whose columns are the terminal font's (8.4 px on the Mac).
const chatColumns = Math.floor(wide / 8.4)
const START = Date.parse('2026-12-14T10:00:00Z')
const SETTLE_MS = 3000
const computers = (which === 'both' ? Object.keys(COMPUTERS) : [which]) as Computer[]
const shots = asked === 'all' ? SHOTS : asked.split(',').map(name => SHOTS.find(shot => shot.name === name) ?? raise(`unknown shot ${name}: ${SHOTS.map(shot => shot.name).join(', ')}`))
function raise(text: string): never { throw new Error(text) }
const ALL = readdirSync(join(ROOT, 'mods')).filter(mod => existsSync(join(ROOT, 'mods', mod, 'hooks/bundle.js')))

function pressOf(tree: Any, key: string): Function | undefined {
  if (Array.isArray(tree)) return tree.map(one => pressOf(one, key)).find(Boolean)
  if (tree === null || typeof tree !== 'object') return undefined
  if (tree.type === 'Button' && tree.props?.key === key) return tree.props.onPress
  return pressOf(tree.children ?? [], key) ?? pressOf(tree.props?.children ?? [], key)
}

async function treeOf(shot: Shot, computer: Computer): Promise<unknown> {
  const box = mkdtempSync(join(tmpdir(), 'modz-panel-'))
  const [home, cwd] = [join(box, 'home'), join(box, 'work')]
  try {
    mkdirSync(join(home, '.claude'), { recursive: true })
    mkdirSync(cwd)
    writeFileSync(join(cwd, 'package.json'), '{"name":"demo"}')
    Bun.spawnSync(['git', 'init', '-q'], { cwd })
    for (const [path, text] of Object.entries(shot.files ?? {})) {
      mkdirSync(dirname(join(cwd, path)), { recursive: true })
      writeFileSync(join(cwd, path), text)
    }
    writeFileSync(join(home, '.claude/settings.json'), JSON.stringify({ enabledPlugins: Object.fromEntries((shot.isFirstRun ? ['modz'] : ALL).map(mod => [`${mod}@modz`, true])) }))
    writeFileSync(join(home, '.claude.json'), JSON.stringify({ skillUsage: {} }))
    const env: Record<string, string> = { HOME: home, PATH: process.env.PATH ?? '', PLATFORM: COMPUTERS[computer].platform, MODZ_ROOT: ROOT, SESSION: '11111111-1111-4111-8111-111111111111', GIT_CONFIG_GLOBAL: '/dev/null', MODZ_LANG: isTurkish ? 'tr' : 'en' }
    const engine = new Engine({ cwd, home, env }, START)
    if (shot.holds !== undefined) {
      // The card's wait for an answer never ends here: nobody presses it, and no clock runs out.
      const opsOf = engine.opsOf.bind(engine)
      engine.opsOf = (mod, site) => {
        const ops = opsOf(mod, site)
        // The card counts its files with a bash script; the stand-in runs programs it knows, sh among them.
        const run = (argv: string[], init: Any) => ops['process.run']!(argv[0] === 'bash' ? ['sh', '-c', 'exec bash "$@"', ...argv] : argv, init)
        return { ...ops, 'process.run': (argv: string[], init: Any) => (argv[0] === 'sleep' ? new Promise(() => undefined) : run(argv, init)) }
      }
    }
    for (const mod of shot.isFirstRun ? ['modz'] : ALL) {
      const manifest = JSON.parse(readFileSync(join(ROOT, 'mods', mod, '.claude-plugin/plugin.json'), 'utf8'))
      const options = Object.fromEntries(Object.entries((manifest.userConfig ?? {}) as Record<string, Any>).map(([key, one]) => [key, one.default]))
      engine.offer(mod, options)
      if (shot.isReal || mod === 'modz') await engine.load(join(ROOT, 'mods', mod), mod, options)
    }
    Object.assign(engine.nouns, (await engine.raise('engine.create', {}, () => engine.nouns)) ?? {})
    if (!shot.isNew) engine.store.set('modz isIntroSeen', 'true')
    await engine.raise('classic.SessionStart', { source: 'startup', cwd, transcript_path: join(home, 'now.jsonl') }, () => ({}))
    await engine.raise('session.start', { cwd, surface: 'desktop', isInteractive: true }, () => ({ cwd }))
    await engine.raise('command.run', { command: 'modz', args: '' }, () => ({ text: '' }))
    await engine.advance(SETTLE_MS)
    if (shot.isWorld) await engine.dollar('skins').state.set({ plugin: 'skins', key: 'prefs' }, { world: true })
    for (const [mod, values] of Object.entries(shot.says?.(engine.now, isTurkish) ?? {})) for (const [key, value] of Object.entries(values)) await engine.dollar(mod).state.set({ plugin: mod, key }, value)
    await engine.advance(0)
    if (shot.breaks !== undefined) {
      const get = engine.state.get.bind(engine.state)
      engine.state.get = (key: string) => (key === shot.breaks ? raise(`${key} cannot be read`) : get(key))
    }
    if (shot.holds !== undefined) {
      // Never let go: the command is asked for, not run. The card comes once its files are counted.
      engine.raise('tool.call', { tool: 'Bash', command: shot.holds, id: 'held' }, () => ({})).catch(() => undefined)
      await engine.advance(SETTLE_MS)
      return await engine.raise('ui.render', { surface: 'desktop', component: 'AbovePrompt', requestId: 'above', viewport: { columns: 120, rows: 50, isFullscreen: true }, props: { bodyColumns: chatColumns, hasSurvey: false } }, () => null)
    }
    const e = { surface: 'desktop', component: 'Pane', requestId: shot.pane ?? 'modz', viewport: { columns: 120, rows: 50, isFullscreen: true }, props: { isFocused: false, bodyColumns: columns, title: shot.pane ?? 'modz' } }
    const draw = () => engine.raise('ui.render', e, () => null)
    for (const key of shot.presses ?? []) {
      const press = pressOf(await draw(), key) ?? raise(`${shot.name}: no button ${key}`)
      await press({})
      await engine.advance(SETTLE_MS)
    }
    const tree = await draw()
    for (const [text] of engine.errors) console.error(`${shot.name}: ${text}`)
    return tree
  } finally {
    rmSync(box, { recursive: true, force: true })
  }
}

mkdirSync(out, { recursive: true })
const theme = flags.includes('--light') ? 'light' : 'dark'
for (const computer of computers) {
  const dump = join(mkdtempSync(join(tmpdir(), 'modz-dump-')), 'trees.txt')
  const lines: string[] = []
  for (const shot of shots) lines.push(`@@TREE@@${computer}-${shot.name}${theme === 'light' ? '-light' : ''}@@${JSON.stringify({ type: 'Box', props: { flexDirection: 'column' }, children: [await treeOf(shot, computer)] })}`)
  writeFileSync(dump, lines.join('\n'))
  const on = COMPUTERS[computer]
  const done = Bun.spawnSync(['python3', '-I', join(HERE, 'tools/preview/render.py'), dump, resolve(out), '--theme', theme, '--width', String(wide), '--font', on.font, ...(flags.includes('--html') ? ['--html'] : [])], { env: { ...process.env, MODZ_PREVIEW_SCALE: String(on.scale), MODZ_PREVIEW_HEIGHT: '2400' } as Record<string, string> })
  process.stdout.write(done.stdout.toString())
  process.stderr.write(done.stderr.toString())
}
process.exit(0)

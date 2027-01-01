// A stand-in for the engine's hooks worker, for measuring what the mods make it do: every built bundle registered on
// one `on`, `$` served from the real disk and real processes, the clock turned by hand so an idle hour takes seconds.
// It counts each call a mod makes. It is no test: where the engine is stricter, this says nothing.
import { plugin } from 'bun'
import { copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

type Any = any
type Hook = { mod: string; event: string; matcher: Record<string, unknown> | null; run: Function; fix: Function | null }
type Timer = { at: number; every: number; fn: () => void; mod: string; isOff: boolean }
export type Site = { component: string; requestId: string; props: Record<string, unknown>; reads: Set<string>; draws: number; ms: number; isDirty: boolean }

plugin({
  name: 'engine',
  setup: build => void build.module('claude-code', () => ({
    exports: {
      atom: (ref: Any, initial: unknown) => ({ ref, initial }),
      memberOf: (family: Any, id: string) => ({ ref: { ...family.ref, id }, initial: family.initial }),
      derive: (sources: Any, compute: Any) => ({ sources, compute }),
      read: async ($: Any, source: Any): Promise<unknown> => {
        if (source.compute) return source.compute(...await Promise.all(source.sources.map((one: Any) => readOne($, one))))
        return readOne($, source)
      },
      update: async ($: Any, target: Any, change: (was: unknown) => unknown) => {
        const value = change(await readOne($, target))
        await $.state.set(target.ref ?? target, value)
        return value
      },
    },
    loader: 'object',
  })),
})
const readOne = async ($: Any, source: Any): Promise<unknown> => (await $.state.get(source.ref ?? source)).value ?? source.initial
Object.assign(globalThis, {
  h: (type: unknown, props: Any, ...children: unknown[]) => (typeof type === 'function' ? type({ ...props, children: children.length > 0 ? children : props?.children }) : { type, props: props ?? {}, children }),
  Fragment: ({ children }: Any) => ({ type: 'Fragment', props: {}, children }),
})

const matches = (want: unknown, got: unknown): boolean => {
  if (Array.isArray(want)) return want.some(one => matches(one, got))
  if (want instanceof RegExp) return want.test(String(got ?? ''))
  if (want !== null && typeof want === 'object') return Object.entries(want).every(([key, one]) => matches(one, (got as Any)?.[key]))
  return want === got
}
const hears = (pattern: string, event: string): boolean =>
  pattern === event || pattern === '*' || (pattern.endsWith('.*') && event.startsWith(pattern.slice(0, -1)) && !pattern.startsWith('!')) || (pattern.startsWith('!') && !hears(pattern.slice(1), event))
// A stream as `next(e)` hands it over: `result` settles with what it returned.
const withResult = (stream: AsyncGenerator<Any, Any>): AsyncGenerator<Any, Any> => {
  let settle: (value: unknown) => void = () => undefined
  const result = new Promise(done => void (settle = done))
  const read = async function* () {
    const value = yield* stream
    settle(value)
    return value
  }
  return Object.assign(read(), { result })
}
// A session lists its skills a moment after it starts.
const LISTING_MS = 1000
// Answered inside the worker.
const HERE = new Set(['ui.resolve', 'clock.after', 'clock.every', 'clock.sleep'])
const keyOf = (ref: Any): string => [ref.plugin, ref.key, ref.id].filter(part => part !== undefined).join('/')

// The programs really run, all inside the made-up home and project; any other (gh, osascript, a player) is answered as
// one that is not there, so a measurement asks no network and shows nothing on the screen.
const RUN_HERE = new Set(['git', 'find', 'grep', 'uname', 'ps', 'head', 'tail', 'cat', 'ls', 'stat', 'du', 'sh', 'mkdir', 'rm'])

let loads = 0

export class Engine {
  now: number
  hooks: Hook[] = []
  timers: Timer[] = []
  state = new Map<string, { value: unknown; version: number }>()
  store = new Map<string, string>()
  counts = new Map<string, number>()
  details = new Map<string, number>()
  unknown = new Set<string>()
  errors = new Map<string, number>()
  sites: Site[] = []
  panes: Any[] = []
  commands: Any[] = []
  inFlight = 0
  nouns: Record<string, Any> = {}
  box: { cwd: string; home: string; env: Record<string, string> }

  constructor(box: { cwd: string; home: string; env: Record<string, string> }, now: number) {
    this.box = box
    this.now = now
    this.born = now
    // The mods' own Date.now follows the clock turned by hand.
    Date.now = () => this.now
  }
  born: number

  note(mod: string, op: string, detail = ''): void {
    const key = `${mod} ${op}`
    this.counts.set(key, (this.counts.get(key) ?? 0) + 1)
    if (detail !== '') this.details.set(`${key} ${detail}`, (this.details.get(`${key} ${detail}`) ?? 0) + 1)
  }

  failed(where: string, cause: unknown): void {
    const text = `${where}: ${String((cause as Any)?.stack ?? cause).split('\n').slice(0, 3).join(' | ')}`
    this.errors.set(text, (this.errors.get(text) ?? 0) + 1)
  }

  /** The rows of Claude Code's own settings screen; `offer` adds a mod's options as `<mod>.<option>`. */
  settings: { key: string; label: string; kind: string; value: unknown; isLocked: boolean }[] = [{ key: 'theme', label: 'Theme', kind: 'enum', value: 'dark', isLocked: false }]

  choose(key: string, value: unknown): { value: unknown } {
    const row = this.settings.find(one => one.key === key)
    if (row === undefined) throw new Error(`$.config.set: no /config row with key ${key}`)
    row.value = value
    return { value }
  }

  offer(mod: string, options: Record<string, unknown>): void {
    for (const [name, value] of Object.entries(options)) this.settings.push({ key: `${mod}.${name}`, label: name, kind: typeof value, value, isLocked: false })
  }

  async load(root: string, mod: string, options: Record<string, unknown>): Promise<number> {
    const from = performance.now()
    // A module of its own for each engine, as each session has: what a mod keeps beside its state is not the last one's.
    const { register } = await import(`${resolve(root, 'hooks/bundle.js')}?load=${(loads += 1)}`)
    const on = (event: string, ...rest: Any[]) => {
      const hook: Hook = { mod, event, matcher: rest.length > 1 ? rest[0] : null, run: rest.at(-1), fix: null }
      this.hooks.push(hook)
      return { catch: (fix: Function) => void (hook.fix = fix) }
    }
    register(on, options)
    return performance.now() - from
  }

  /** One event through every hook that hears it, then the engine's own answer. */
  async raise(event: string, e: Any, core: (e: Any) => unknown, caller?: string, $of: (mod: string) => Any = mod => this.dollar(mod)): Promise<Any> {
    const heard = this.hooks.filter(hook => hook.mod !== caller && hears(hook.event, event) && (hook.matcher === null || matches(hook.matcher, e)))
    const step = async (at: number, arg: Any): Promise<Any> => {
      const hook = heard[at]
      if (hook === undefined) return core(arg)
      const next = Object.assign((given: Any) => step(at + 1, given ?? arg), { event, origin: { plugin: caller ?? 'engine' }, signal: new AbortController().signal, budget: { ms: 30_000 } })
      try {
        return await hook.run($of(hook.mod), arg, next)
      } catch (cause) {
        this.failed(`${hook.mod} ${event}`, cause)
        if (hook.fix === null) return step(at + 1, arg)
        return hook.fix($of(hook.mod), arg, Object.assign((given: Any) => step(at + 1, given ?? arg), { event, error: { kind: 'threw', message: String(cause) }, signal: next.signal }))
      }
    }
    return step(0, e)
  }

  /** `raise` for an event whose hooks hand on what comes piece by piece (`turn.step`). */
  stream(event: string, e: Any, core: (e: Any) => AsyncGenerator<Any, Any>): AsyncGenerator<Any, Any> {
    const heard = this.hooks.filter(hook => hears(hook.event, event) && (hook.matcher === null || matches(hook.matcher, e)))
    const step = (at: number, arg: Any): AsyncGenerator<Any, Any> => {
      const hook = heard[at]
      if (hook === undefined) return withResult(core(arg))

      return withResult(hook.run(this.dollar(hook.mod), arg, Object.assign((given: Any) => step(at + 1, given ?? arg), { event, origin: { plugin: 'engine' }, signal: new AbortController().signal })))
    }

    return step(0, e)
  }

  dollars = new Map<string, Any>()
  /** `$` as one mod sees it; `site` collects what a drawing reads. */
  dollar(mod: string, site?: Site): Any {
    if (site === undefined && this.dollars.has(mod)) return this.dollars.get(mod)
    const ops = this.opsOf(mod, site)
    const made = new Proxy({} as Any, {
      get: (_, noun: string) => {
        if (noun === 'plugin') return { name: mod, root: join(this.box.env.MODZ_ROOT as string, 'mods', mod) }
        if (noun in this.nouns) return this.nouns[noun]
        return new Proxy({}, {
          get: (_none, method: string) => (...args: Any[]) => {
            const name = `${noun}.${method}`
            const op = ops[name]
            if (op === undefined) {
              this.unknown.add(`${mod} ${name}`)
              return Promise.resolve(undefined)
            }
            // Every call crosses from the hooks worker to the engine and back.
            if (!HERE.has(name)) this.crossings.set(mod, (this.crossings.get(mod) ?? 0) + 1)
            return op(...args)
          },
        })
      },
    })
    if (site === undefined) this.dollars.set(mod, made)
    return made
  }

  opsOf(mod: string, site?: Site): Record<string, Function> {
    const at = (path: string) => (path.startsWith('/') ? path : join(this.box.cwd, path))
    const { cwd, home, env } = this.box
    const counted = (name: string, detail: (...args: Any[]) => string, run: Function) => async (...args: Any[]) => {
      this.note(mod, name, detail(...args))
      this.inFlight += 1
      try {
        return await run(...args)
      } finally {
        this.inFlight -= 1
      }
    }
    const none = () => ''
    const path = (one: string) => String(one).replace(home, '~').replace(cwd, '.')
    const opened = async (pane: Any) => {
      if (!this.panes.some(one => one.id === pane.id)) this.panes.push({ id: pane.id, title: pane.title ?? '', isShown: true, isFocused: false, isPlaced: true })
      this.mount({ component: 'Pane', requestId: pane.id, props: { isFocused: false, bodyColumns: 64, title: pane.title } })
      return { isPlaced: true }
    }
    const timer = (every: boolean) => (ms: number, fn: () => void) => {
      const one: Timer = { at: this.now + ms, every: every ? Math.max(ms, 1) : 0, fn, mod, isOff: false }
      this.timers.push(one)
      return { cancel: () => void (one.isOff = true) }
    }
    const kindOf = (s: Any) => (s.isDirectory() ? 'dir' : s.isFile() ? 'file' : 'other')
    return {
      'ui.resolve': () => new Proxy({}, { get: (_, type: string) => (['Raster', 'Image', 'then'].includes(type) ? undefined : type), has: (_, type) => !['Raster', 'Image'].includes(String(type)) }),
      'ui.log': (text: string) => void this.note(mod, 'ui.log', String(text).slice(0, 110)),
      'ui.invalidate': async (event: string) => {
        this.note(mod, 'ui.invalidate')
        if (event !== 'ui.render') return
        for (const one of this.sites) if (this.hooks.some(hook => hook.mod === mod && hook.event === 'ui.render' && matches(hook.matcher ?? {}, one))) one.isDirty = true
      },
      'ui.panes': async () => this.panes.map(pane => ({ ...pane })),
      'ui.open': counted('ui.open', pane => pane.id, async (pane: Any) => (await this.raise('ui.open', pane, async e => ({ value: await opened(e) }), mod)).value),
      'ui.close': counted('ui.close', pane => pane.id, async (pane: Any) => {
        this.panes = this.panes.filter(one => one.id !== pane.id)
        this.sites = this.sites.filter(one => one.requestId !== pane.id)
        await this.raise('ui.close', pane, () => ({ value: undefined }), mod)
      }),
      'ui.toast': counted('ui.toast', none, () => undefined),
      'ui.status': counted('ui.status', none, () => undefined),
      'ui.notify': counted('ui.notify', none, () => ({})),
      'session.cwd': async () => cwd,
      'session.root': async () => cwd,
      'session.id': async () => env.SESSION as string,
      'session.model': async () => 'claude-opus-5-6',
      'session.turns': async () => 0,
      'session.repo': counted('session.repo', none, () => ({ root: cwd, remote: null, internal: false, name: 'demo' })),
      'session.surfaces': async () => ['desktop'],
      'session.surface': async () => 'desktop',
      'session.info': async () => ({ platform: env.PLATFORM }),
      'session.version': async () => ({ version: '2.1.358' }),
      'session.messages': counted('session.messages', none, () => []),
      'session.usage': counted('session.usage', none, () => ({ startedAt: this.now, context: { used: 20_000, window: 200_000, percentUsed: 10, breakdown: { mcpTools: [], skills: { skillFrontmatter: this.now - this.born < LISTING_MS ? [] : [{ name: 'demo', source: 'user', tokens: 100 }] } } }, rateLimits: [{ kind: 'five_hour', percentUsed: 20, resetsAt: new Date(this.now + 3 * 3_600_000).toISOString() }, { kind: 'seven_day', percentUsed: 30, resetsAt: new Date(this.now + 90 * 3_600_000).toISOString() }], cost: { usd: 0 } })),
      'prompt.read': async () => ({ text: '', cursor: 0 }),
      'tool.list': async () => [],
      'tool.register': counted('tool.register', none, () => undefined),
      'command.list': counted('command.list', none, () => this.commands.map(one => ({ ...one }))),
      'command.register': counted('command.register', none, (spec: Any) => void this.commands.push({ ...spec, source: 'plugin', plugin: mod })),
      'config.list': counted('config.list', none, () => this.settings.map(row => ({ ...row }))),
      'config.set': counted('config.set', e => e.key, async (e: Any) => (await this.raise('config.set', e, one => this.choose(one.key, one.value), mod))),
      'theme.set': counted('theme.set', none, () => ({})),
      'theme.clear': counted('theme.clear', none, () => ({})),
      'agent.list': counted('agent.list', none, () => []),
      'agent.register': counted('agent.register', none, () => undefined),
      'settings.read': counted('settings.read', none, () => JSON.parse(readFileSync(join(home, '.claude/settings.json'), 'utf8'))),
      'env.get': async (name: string) => env[name],
      'env.set': async () => undefined,
      'fs.read': counted('fs.read', path, (one: string, options?: Any) => {
        const bytes = readFileSync(at(one))
        this.counts.set(`${mod} bytes read`, (this.counts.get(`${mod} bytes read`) ?? 0) + bytes.length)
        return options?.as === undefined || options.as === 'text' ? bytes.toString('utf8') : bytes
      }),
      'fs.write': counted('fs.write', path, (one: string, text: string) => {
        mkdirSync(join(at(one), '..'), { recursive: true })
        writeFileSync(at(one), text)
      }),
      'fs.list': counted('fs.list', path, (one = '.') => readdirSync(at(one)).map(name => {
        const s = lstatSync(join(at(one), name))
        return { name, kind: kindOf(s), size: s.size, mtimeMs: s.mtimeMs, isLink: s.isSymbolicLink() }
      })),
      'fs.exists': counted('fs.exists', path, (one: string) => existsSync(at(one))),
      'fs.stat': counted('fs.stat', path, (one: string) => {
        const s = statSync(at(one))
        return { kind: kindOf(s), size: s.size, mtimeMs: s.mtimeMs, isLink: lstatSync(at(one)).isSymbolicLink(), realPath: realpathSync(at(one)) }
      }),
      'fs.ancestors': counted('fs.ancestors', none, () => []),
      'fs.rename': counted('fs.rename', path, (a: string, b: string) => renameSync(at(a), at(b))),
      'fs.copy': counted('fs.copy', path, (a: string, b: string) => copyFileSync(at(a), at(b))),
      'fs.remove': counted('fs.remove', path, (one: string) => rmSync(at(one), { recursive: true, force: true })),
      'store.get': counted('store.get', String, (key: string) => {
        const text = this.store.get(`${mod} ${key}`)
        return text === undefined ? undefined : JSON.parse(text)
      }),
      'store.set': counted('store.set', String, (key: string, value: unknown) => void this.store.set(`${mod} ${key}`, JSON.stringify(value))),
      'store.delete': counted('store.delete', String, (key: string) => void this.store.delete(`${mod} ${key}`)),
      'store.keys': counted('store.keys', none, () => [...this.store.keys()].filter(key => key.startsWith(`${mod} `)).map(key => key.slice(mod.length + 1))),
      'state.get': async (ref: Any) => {
        site?.reads.add(keyOf(ref))
        return this.state.get(keyOf(ref)) ?? { value: undefined, version: 0 }
      },
      'state.set': counted('state.set', keyOf, async (ref: Any, value: unknown) => {
        const key = keyOf(ref)
        const was = this.state.get(key)
        const done = await this.raise('state.set', { ...ref, value, previous: was?.value }, e => {
          const version = (this.state.get(key)?.version ?? 0) + 1
          this.state.set(key, { value: structuredClone(e.value), version })
          for (const one of this.sites) if (one.reads.has(key)) one.isDirty = true
          return { value: { isSet: true, version } }
        }, mod)
        return done.value ?? done
      }),
      'clock.now': async () => this.now,
      'clock.sleep': (ms: number) => new Promise<void>(done => void timer(false)(ms, done)),
      'clock.after': timer(false),
      'clock.every': timer(true),
      'http.fetch': counted('http.fetch', String, () => { throw new Error('no network in this bench') }),
      'model.complete': counted('model.complete', none, () => { throw new Error('no model in this bench') }),
      'process.run': counted('process.run', argv => path(argv.join(' ')).slice(0, 110), async (argv: string[], init: Any = {}) => {
        const from = performance.now()
        if (this.spawnMs > 0) await Bun.sleep(this.spawnMs)
        this.runs.push({ mod, argv: path(argv.join(' ')).slice(0, 110), at: from, ms: 0 })
        if (!RUN_HERE.has(argv[0] as string)) return { exitCode: 127, stdout: '', stderr: 'not here', isStdoutTruncated: false, isStderrTruncated: false }
        const child = Bun.spawn(argv, { cwd: init.cwd ?? cwd, env: { ...env, ...init.env }, stdin: init.stdin === undefined ? 'ignore' : new Blob([init.stdin]), stdout: 'pipe', stderr: 'pipe' })
        const [stdout, stderr, exitCode] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited])
        this.childCpu += Number(child.resourceUsage()?.cpuTime.total ?? 0) / 1000
        return { exitCode, stdout, stderr, isStdoutTruncated: false, isStderrTruncated: false }
      }),
    }
  }

  childCpu = 0
  /** Calls that leave the hooks worker, by mod. */
  crossings = new Map<string, number>()
  /** What starting a program costs on the machine stood in for, in ms, on top of this one's own. */
  spawnMs = 0
  /** The programs started, each with when and for how long, in real ms. */
  runs: { mod: string; argv: string; at: number; ms: number }[] = []

  mount(site: Pick<Site, 'component' | 'requestId' | 'props'>): void {
    const held = this.sites.find(one => one.component === site.component && one.requestId === site.requestId)
    if (held !== undefined) held.isDirty = true
    else this.sites.push({ ...site, reads: new Set(), draws: 0, ms: 0, isDirty: true })
  }

  /** Draws every site something it read has moved for; redraws asked for in between fold into one. */
  async draw(): Promise<void> {
    for (const site of this.sites.filter(one => one.isDirty)) {
      site.isDirty = false
      site.reads.clear()
      const from = performance.now()
      const e = { surface: 'desktop', component: site.component, requestId: site.requestId, viewport: { columns: 120, rows: 50, isFullscreen: true }, props: site.props }
      const tree = await this.raise('ui.render', e, () => ({ type: 'engine', ref: site.requestId }), undefined, mod => this.dollar(mod, site))
      // The tree crosses to the app as text.
      this.counts.set(`${site.component} chars`, (this.counts.get(`${site.component} chars`) ?? 0) + (JSON.stringify(tree)?.length ?? 0))
      site.draws += 1
      site.ms += performance.now() - from
    }
  }

  /** Waits until nothing the mods started is still running. */
  async settle(): Promise<void> {
    for (let quiet = 0; quiet < 3;) {
      await new Promise(done => setImmediate(done))
      quiet = this.inFlight === 0 ? quiet + 1 : 0
      if (this.inFlight > 0) await Bun.sleep(1)
    }
  }

  async advance(ms: number): Promise<void> {
    const end = this.now + ms
    for (;;) {
      await this.settle()
      await this.draw()
      await this.settle()
      const due = this.timers.filter(one => !one.isOff).sort((a, b) => a.at - b.at)[0]
      if (due === undefined || due.at > end) break
      this.now = Math.max(this.now, due.at)
      if (due.every > 0) due.at += due.every
      else due.isOff = true
      this.timers = this.timers.filter(one => !one.isOff || one === due)
      this.note(due.mod, 'timer', due.every > 0 ? `every ${due.every}` : 'once')
      try {
        due.fn()
      } catch (cause) {
        this.failed(`${due.mod} timer`, cause)
      }
    }
    this.now = end
  }
}

// A test's stand-in for the file system, the same on every computer. The engine hands `$.fs` calls on as the system
// it runs on spells a path: on Windows a test's `/w/a.ts` reaches the stand-in as `D:\w\a.ts`. `onFs` gives it back
// as the test wrote it. A test whose world is a Windows one (`C:\Users\x`) registers with plain `on` instead.
// A mod's tests may import nothing from outside the mod, so each keeps a copy: change them all alike, CI compares them.

const DRIVE = /^[A-Za-z]:(?=\\)/
const asWritten = (path: unknown): unknown => (typeof path === 'string' && DRIVE.test(path) ? path.replace(DRIVE, '').replaceAll('\\', '/') : path)

export function onFs(on: any, event: `fs.${string}`, handler: (...args: any[]) => unknown): void {
  on(event, ($: unknown, e: Record<string, unknown>, ...rest: unknown[]) => {
    const paths = ['path', 'from', 'to'].filter(key => key in e).map(key => [key, asWritten(e[key])])
    return handler($, { ...e, ...Object.fromEntries(paths) }, ...rest)
  })
}

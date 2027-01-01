// The system this chat runs on, as the page's opener and the ledger's lock name it. The engine says it; a program is
// started for it only on an engine that does not, for a session's start waits for every program a hook starts there.
const NAMES: Readonly<Record<string, string>> = { windows: 'win32', win32: 'win32', macos: 'darwin', darwin: 'darwin', linux: 'linux' }

export type PlatformAsk = { os: () => Promise<string | undefined>; told: () => Promise<unknown>; uname: () => Promise<string> }

export async function platformFrom(ask: PlatformAsk): Promise<string> {
  if ((await ask.os().catch(() => undefined)) === 'Windows_NT') return 'win32'
  const told = NAMES[String(await ask.told().catch(() => ''))]
  if (told !== undefined) return told

  return (await ask.uname().catch(() => '')).trim() === 'Darwin' ? 'darwin' : 'linux'
}

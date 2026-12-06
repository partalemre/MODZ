import { atom, read } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import { showPane } from './band-pane'
import { restingCrab } from './mood'
import type { StripIo } from './strip'
import { NO_TALLY } from './strip-svg'
import { placeFromText, placeOfZone } from './sun'
import type { Place } from './sun'
import { WEATHER_EVERY_MS, weatherOfText, weatherUrl } from './weather'
import type { Weather } from './weather'

// State refs live in each file that reads them: the scan follows literals, not imports.
const agents = atom({ plugin: 'savvy-progress', key: 'agents' } as const, [])
const crab = atom({ plugin: 'savvy-progress', key: 'crab' } as const, restingCrab(0))
// shortcut: kept in session state, so an engine restart starts tokens and time over; cost is the engine's own total.
const tally = atom({ plugin: 'savvy-progress', key: 'tally' } as const, NO_TALLY)
const HOME = { plugin: 'savvy-progress', key: 'home' } as const
const TEAM_SHOWN = { plugin: 'savvy-progress', key: 'teamShown' } as const

const ZONE_TAB = '/usr/share/zoneinfo/zone.tab'
// The place does not move within a run: looked up once. MODZ_PLACE ("lat,lon") wins over the time zone's city.
let placeFound: Promise<Place | undefined> | undefined
const placeOf = async ($: EngineInterface): Promise<Place | undefined> =>
  placeFromText(await $.env.get('MODZ_PLACE')) ?? placeOfZone(await $.fs.read(ZONE_TAB), Intl.DateTimeFormat().resolvedOptions().timeZone)

// The weather last heard is drawn at once; a new one is asked for in the background, so no draw waits on the
// network, and the strip is drawn again when the answer differs.
let weatherSeen: { at: number; kind: Weather | undefined } = { at: 0, kind: undefined }
async function askWeather($: EngineInterface): Promise<void> {
  if ((await $.env.get('MODZ_WEATHER')) !== 'on') return
  const place = await (placeFound ??= placeOf($))
  if (place === undefined) return
  const kind = weatherOfText((await $.http.fetch(weatherUrl(place))).text)
  if (kind === weatherSeen.kind) return
  weatherSeen = { ...weatherSeen, kind }
  await $.ui.invalidate('ui.render')
}
const weatherOf = ($: EngineInterface, now: number): Weather | undefined => {
  if (now - weatherSeen.at >= WEATHER_EVERY_MS) {
    weatherSeen = { ...weatherSeen, at: now }
    void askWeather($).catch((cause: unknown) => $.ui.log(`savvy-progress: the weather could not be read: ${String(cause)}`, { to: 'debug' }))
  }

  return weatherSeen.kind
}

/** The skins mod's `/skin world on`, read across mods: false where that mod is not loaded or its prefs cannot be read. */
export async function isWorldAsked($: EngineInterface): Promise<boolean> {
  try {
    const prefs = (await $.state.get({ plugin: 'skins', key: 'prefs' })).value as { world?: unknown } | undefined
    return prefs?.world === true
  } catch {
    return false
  }
}

// What the session strip asks of the engine (strip.tsx); built here, where `$` is.
export const stripIo = ($: EngineInterface): StripIo => ({
  usage: () => $.session.usage(),
  now: () => $.clock.now(),
  place: () => (placeFound ??= placeOf($)),
  weather: async () => weatherOf($, await $.clock.now()),
  plan: async () => (await $.state.get({ plugin: 'plan-steps', key: 'tasks' })).value,
  isHubOn: async () => (await $.state.get({ plugin: 'modz', key: 'isOn' })).value === true,
  pace: async () => (await $.state.get({ plugin: 'hud-pro', key: 'pace' })).value,
  team: async () => (await $.state.get({ plugin: 'transceiver', key: 'team' })).value,
  tally: () => read($, tally),
  agents: () => read($, agents),
  mood: async () => (await read($, crab)).mood,
  home: value => $.state.set(HOME, value),
  teamShown: {
    read: async () => (await $.state.get(TEAM_SHOWN)).value,
    write: value => {
      const failed = (cause: unknown) => $.ui.log(`savvy-progress: the teammate chip could not say its room: ${String(cause)}`, { to: 'debug' })
      $.clock.after(0, () => void $.state.set(TEAM_SHOWN, value).catch(failed))
    },
  },
  run: command => $.command.run(command),
  log: text => $.ui.log(`savvy-progress: ${text}`, { to: 'debug' }),
  onAgents: () => showPane($),
})

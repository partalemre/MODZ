import { atom, read } from 'claude-code'
import type { EngineInterface, On } from 'claude-code'

import { showPane } from './band-pane'
import { restingCrab } from './mood'
import type { StripIo } from './strip'
import { DIMI_PANE } from './state'
import { NO_TALLY } from './strip-svg'
import { placeFromText, placeOfZone } from './sun'
import type { Force, Place, Wind } from './sun'
import { placeKnown } from './where'
import { airOfText, cityOfZone, geocodeUrl, isWeatherOn, placeOfGeocode, WEATHER_AGAIN_MS, WEATHER_EVERY_MS, weatherOfText, weatherUrl, windOfText } from './weather'
import type { Weather } from './weather'

// State refs live in each file that reads them: the scan follows literals, not imports.
const agents = atom({ plugin: 'savvy-progress', key: 'agents' } as const, [])
const crewIndex = atom({ plugin: 'savvy-progress', key: 'crewIndex' } as const, [])
const crab = atom({ plugin: 'savvy-progress', key: 'crab' } as const, restingCrab(0))
const asking = atom({ plugin: 'savvy-progress', key: 'asking' } as const, false)
// shortcut: kept in session state, so an engine restart starts tokens and time over; cost is the engine's own total.
const tally = atom({ plugin: 'savvy-progress', key: 'tally' } as const, NO_TALLY)
const HOME = { plugin: 'savvy-progress', key: 'home' } as const
const outsideLive = atom({ plugin: 'savvy-progress', key: 'outsideLive' } as const, { runs: [], root: '' })
const outsideClaims = atom({ plugin: 'savvy-progress', key: 'outsideClaims' } as const, [])
const TEAM_SHOWN = { plugin: 'savvy-progress', key: 'teamShown' } as const

const ZONE_TAB = '/usr/share/zoneinfo/zone.tab'
// The place a zone's city was found at by name, kept so it is asked once per machine (weather.ts, geocodeUrl).
const placeKey = (zone: string): string => `place:${zone}`

// Whether to ask for the weather at all (weather.ts, isWeatherOn); a skins mod that is not loaded answers nothing.
async function isWeatherAsked($: EngineInterface): Promise<boolean> {
  let answer: unknown
  try {
    answer = (await $.state.get({ plugin: 'skins', key: 'weather' })).value
  } catch {
    answer = undefined
  }

  return isWeatherOn(await $.env.get('MODZ_WEATHER'), answer)
}

// Only with the weather asked for, since the city's name leaves the machine; a miss is not kept, so a later ask tries again.
async function placeByName($: EngineInterface, zone: string): Promise<Place | undefined> {
  const kept = placeFromText(String((await $.store.get(placeKey(zone))) ?? ''))
  const city = cityOfZone(zone)
  if (kept !== undefined || city === undefined || !(await isWeatherAsked($))) return kept
  const found = placeOfGeocode((await $.http.fetch(geocodeUrl(city))).text, zone)
  if (found !== undefined) await $.store.set(placeKey(zone), `${found.lat},${found.lon}`)

  return found
}

// The place the person typed in the look settings (skins' place-pref.ts), where that mod is loaded and they did.
async function placeChosen($: EngineInterface): Promise<Place | undefined> {
  try {
    const { lat, lon } = (await $.state.get({ plugin: 'skins', key: 'place' })).value as Partial<Place>
    return placeFromText(`${lat},${lon}`)
  } catch {
    return undefined
  }
}

// The place is looked up once, and again when the person types another. MODZ_PLACE ("lat,lon") wins, then the place
// they chose; else it is the time zone's city, read from the system's table of zones where there is one (macOS, Linux),
// else known here or found by name (Windows).
let placeFound: Promise<Place | undefined> | undefined
async function placeOf($: EngineInterface): Promise<Place | undefined> {
  const exact = placeFromText(await $.env.get('MODZ_PLACE')) ?? (await placeChosen($))
  if (exact !== undefined) return exact
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const table = await $.fs.read(ZONE_TAB).catch(() => undefined)

  return (table === undefined ? placeKnown(zone) : placeOfZone(table, zone)) ?? (await placeByName($, zone).catch(() => undefined))
}

// The weather last heard is drawn at once; a new one is asked for in the background, so no draw waits on the
// network, and the strip is drawn again when the answer differs.
// `at` NEVER: asked at the next look, whatever the clock says.
const NEVER = Number.NEGATIVE_INFINITY
type Seen = { kind: Weather | undefined; wind: Wind | undefined; air: { force?: Force; isWhite?: boolean } }
let weatherSeen: Seen & { at: number } = { at: NEVER, kind: undefined, wind: undefined, air: {} }
// Counts the person's moves, so an answer for the place they have left is not taken for the new one's.
let moves = 0
let chosenPlace = 'null'
async function askWeather($: EngineInterface): Promise<void> {
  const asked = moves
  const place = (await isWeatherAsked($)) ? await (placeFound ??= placeOf($)) : undefined
  // No place yet (the answer came after the first look, or the lookup failed): looked up again at the next ask.
  if (place === undefined) placeFound = undefined
  const text = place === undefined ? '' : (await $.http.fetch(weatherUrl(place))).text
  if (asked !== moves) return
  const heard: Seen = { kind: weatherOfText(text), wind: windOfText(text), air: airOfText(text) }
  // Asked and not answered in words that are known: what was last heard stays, and it is asked again soon.
  if (place !== undefined && heard.kind === undefined) throw new Error('the forecast said nothing of the present weather')
  const { at, ...known } = weatherSeen
  if (JSON.stringify(heard) === JSON.stringify(known)) return
  weatherSeen = { ...heard, at }
  await $.ui.invalidate('ui.render')
}
const weatherOf = ($: EngineInterface, now: number): Weather | undefined => {
  if (now - weatherSeen.at >= WEATHER_EVERY_MS) {
    weatherSeen = { ...weatherSeen, at: now }
    // Work a draw starts ends with the draw: a timer asks in a dispatch of its own, which lasts until the answer.
    $.clock.after(0, () =>
      void askWeather($).catch((cause: unknown) => {
        // A laptop that has just woken has no network yet: not another quarter of an hour of yesterday's sky.
        weatherSeen = { ...weatherSeen, at: Math.min(weatherSeen.at, now - WEATHER_EVERY_MS + WEATHER_AGAIN_MS) }
        $.ui.log(`savvy-progress: the weather could not be read: ${String(cause)}`, { to: 'debug' })
      }),
    )
  }

  return weatherSeen.kind
}

// Both asked again at the next draw, `kept` aside what was last heard.
async function askAgain($: EngineInterface, kept: Partial<Seen>): Promise<void> {
  weatherSeen = { ...weatherSeen, ...kept, at: NEVER }
  placeFound = undefined
  await $.ui.invalidate('ui.render')
}
/** The person answered the weather question or chose a place: both asked again at once, rather than at the next quarter of an
 *  hour. Another place's weather is not this one's: until the answer comes the sky has none. */
export function onPlaceAndWeather(on: On): void {
  on('state.set', { plugin: 'skins', key: 'weather' }, async ($, e, next) => {
    const done = await next(e)
    await askAgain($, {})

    return done
  }).catch(($, e, next) => next(e))
  on('state.set', { plugin: 'skins', key: 'place' }, async ($, e, next) => {
    const done = await next(e)
    // Put back with the prefs at every start and /clear: the same place again is no move.
    const chosen = JSON.stringify(e.value ?? null)
    if (chosen === chosenPlace) return done
    chosenPlace = chosen
    moves += 1
    await askAgain($, { kind: undefined, wind: undefined, air: {} })

    return done
  }).catch(($, e, next) => next(e))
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

/** Reads what changes first when a resting session wakes. A drawing is asked for again only by what it read, so one
 *  that goes by facts read before reads these still: a prompt after a long rest shows at once. */
export async function listenForWork($: EngineInterface): Promise<void> {
  await Promise.all([read($, crab), read($, asking), read($, agents), read($, tally), read($, outsideLive), $.state.get({ plugin: 'plan-steps', key: 'tasks' }).catch(() => undefined)])
}

// Whether a mod showing Dimi's step log is in the hub. Asked only while a run of Dimi's is listed: reading the hub's
// cards has the scene drawn again at each change of one.
async function hasDimiLog($: EngineInterface): Promise<boolean> {
  try {
    const cards = (await $.state.get({ plugin: 'modz', key: 'cards' })).value ?? {}

    return Object.values(cards).some(card => card.pane === DIMI_PANE)
  } catch {
    return false
  }
}

/** What a working scene shows the moment it happens: who is at work and how each stands, outside workers too, a question
 *  for the person, the plan. The rest (what each helper is at, its words, its cost) moves many times a second with many
 *  helpers at work and is read by the clock instead (foot-hook.tsx). Told as one text, to be compared. */
export async function newsOf($: EngineInterface): Promise<string> {
  const plan = $.state.get({ plugin: 'plan-steps', key: 'tasks' }).then(got => got.value, () => undefined)
  const [mood, isAsking, index, steps, live] = await Promise.all([read($, crab), read($, asking), read($, crewIndex), plan, read($, outsideLive)])
  const hasLog = live.runs.some(run => run.worker === 'dimi') && (await hasDimiLog($))

  return JSON.stringify([mood, isAsking, index, steps, live.runs.map(run => [run.id, run.state]), hasLog])
}

// What the session strip asks of the engine (strip.tsx); built here, where `$` is.
export const stripIo = ($: EngineInterface): StripIo => ({
  usage: () => $.session.usage(),
  now: () => $.clock.now(),
  place: () => (placeFound ??= placeOf($)),
  weather: async () => weatherOf($, await $.clock.now()),
  wind: async () => weatherSeen.wind,
  air: async () => weatherSeen.air,
  plan: async () => (await $.state.get({ plugin: 'plan-steps', key: 'tasks' })).value,
  isHubOn: async () => (await $.state.get({ plugin: 'modz', key: 'isOn' })).value === true,
  pace: async () => (await $.state.get({ plugin: 'hud-pro', key: 'pace' })).value,
  team: async () => (await $.state.get({ plugin: 'transceiver', key: 'team' })).value,
  tally: () => read($, tally),
  agents: () => read($, agents),
  outside: async () => {
    const live = await read($, outsideLive)

    return { ...live, claims: await read($, outsideClaims), hasLog: live.runs.some(run => run.worker === 'dimi') && (await hasDimiLog($)) }
  },
  mood: async () => (await read($, crab)).mood,
  isAsking: () => read($, asking),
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

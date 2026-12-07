// Whether the sky behind the chat may follow the real weather (savvy-progress draws it). The answer is the
// person's, given once: kept in this mod's store for every folder and session, never in the per-folder prefs.
// Absent means never answered, which keeps the weather off; the Look page shows it as off until the first press, and
// the first session looked at points at it once.

export type WeatherAnswer = 'on' | 'off' | 'unasked'

/** The store's key, and the state's: savvy-progress reads `{ plugin: 'skins', key: 'weather' }`. */
export const WEATHER_KEY = 'weather'

/** The store's note that the question was pointed at: once per machine, answered or not. */
export const NUDGED_KEY = 'weatherNudged'

export const parseWeather = (raw: unknown): WeatherAnswer => (raw === 'on' || raw === 'off' ? raw : 'unasked')

// The engine's reach, bound in register.tsx.
export type WeatherHost = {
  storeSet(key: string, value: unknown): Promise<void>
  setWeather(answer: WeatherAnswer): Promise<unknown>
}

export async function answerWeather(host: WeatherHost, isOn: boolean): Promise<void> {
  const answer = isOn ? 'on' : 'off'
  await host.storeSet(WEATHER_KEY, answer)
  await host.setWeather(answer)
}

/** `/skin weather on|off`: true or false; 'usage' for the word alone or with anything else; undefined for other words. */
export function weatherWord(args: string): boolean | 'usage' | undefined {
  const [head, value, ...rest] = args.trim().toLowerCase().split(/\s+/)
  if (head !== WEATHER_KEY) return undefined
  if (rest.length > 0 || (value !== 'on' && value !== 'off')) return 'usage'

  return value === 'on'
}

/** Whether a session's start should point at the question: only while unanswered, once, and where someone looks. */
export const isNudgeDue = (answer: WeatherAnswer, state: { isNudged: boolean; surfaces: readonly string[] }): boolean =>
  answer === 'unasked' && !state.isNudged && state.surfaces.length > 0

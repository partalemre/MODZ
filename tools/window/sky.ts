// The skies the window is shot under (tools/window): each by a short name, so a picture can be asked for and compared.
export type Shot = { name: string; phase: 'dawn' | 'day' | 'dusk' | 'night'; at: number; weather?: string; wind?: number; season?: string; moon?: number; isLight: boolean; helpers: number; mood: 'working' | 'idle' | 'happy' | 'worried' }

const BASE = { at: 0.5, season: 'summer', isLight: false, helpers: 2, mood: 'working' } as const
export const SHOTS: readonly Shot[] = [
  { ...BASE, name: 'dawn', phase: 'dawn', at: 0.03, season: 'spring' },
  { ...BASE, name: 'day', phase: 'day', at: 0.45 },
  { ...BASE, name: 'dusk', phase: 'dusk', at: 0.96, season: 'autumn' },
  { ...BASE, name: 'night', phase: 'night', at: 0.4, moon: 3 },
  { ...BASE, name: 'rain', phase: 'day', weather: 'rain', wind: 1 },
  { ...BASE, name: 'storm', phase: 'night', weather: 'storm', wind: 2 },
  { ...BASE, name: 'snow', phase: 'day', weather: 'snow', season: 'winter' },
  { ...BASE, name: 'fog', phase: 'dawn', at: 0.1, weather: 'fog', season: 'autumn' },
  { ...BASE, name: 'day-light', phase: 'day', at: 0.45, isLight: true },
  { ...BASE, name: 'dusk-light', phase: 'dusk', at: 0.96, isLight: true },
]

export const asSky = ({ phase, at, weather, wind, season, moon }: Shot) => ({ phase, at, weather, wind: wind ?? 0, season, moon })

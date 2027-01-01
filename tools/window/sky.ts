// The skies the window is shot under (tools/window): each by a short name, so a picture can be asked for and compared.
export type Shot = { name: string; phase: 'dawn' | 'day' | 'dusk' | 'night'; at: number; weather?: string; wind?: number; season?: string; moon?: number; isLight: boolean; helpers: number; mood: 'working' | 'sleeping' | 'happy' | 'worried'; kinds?: readonly string[]; moment?: 'ask' | 'fail' | 'pass' | 'step' | 'walk' | 'done'; steps?: number }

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
  // What the session is at: each kind of work on a crab of its own, and the moments that tell the person something.
  { ...BASE, name: 'kinds', phase: 'day', at: 0.45, helpers: 5, kinds: ['edit', 'read', 'search', 'test', 'web', 'message'] },
  { ...BASE, name: 'kinds-2', phase: 'night', at: 0.4, helpers: 5, kinds: ['agent', 'run', 'save', 'wait', 'other', 'read'] },
  { ...BASE, name: 'work', phase: 'day', at: 0.45, helpers: 3, kinds: ['run', 'edit', 'search', 'test'] },
  { ...BASE, name: 'ask', phase: 'dusk', at: 0.96, moment: 'ask' },
  { ...BASE, name: 'fail', phase: 'day', at: 0.45, kinds: ['test', 'read', 'edit'], moment: 'fail' },
  { ...BASE, name: 'pass', phase: 'dawn', at: 0.03, kinds: ['test', 'read', 'edit'], moment: 'pass' },
  { ...BASE, name: 'step', phase: 'day', at: 0.45, moment: 'step' },
  { ...BASE, name: 'walk', phase: 'day', at: 0.45, kinds: ['edit', 'search', 'run'], moment: 'walk' },
  { ...BASE, name: 'done', phase: 'night', at: 0.4, moment: 'done' },
  { ...BASE, name: 'finished', phase: 'day', at: 0.45, helpers: 0, mood: 'happy' },
  { ...BASE, name: 'resting', phase: 'night', at: 0.4, helpers: 0, mood: 'sleeping' },
  // A plan of many steps, drawn as studs, with few helpers and with many.
  { ...BASE, name: 'long', phase: 'dusk', at: 0.96, steps: 24 },
  { ...BASE, name: 'long-crowd', phase: 'day', at: 0.45, helpers: 5, steps: 24 },
  { ...BASE, name: 'kinds-light', phase: 'day', at: 0.45, isLight: true, helpers: 5, kinds: ['edit', 'read', 'search', 'test', 'web', 'message'] },
  { ...BASE, name: 'day-light', phase: 'day', at: 0.45, isLight: true },
  { ...BASE, name: 'dusk-light', phase: 'dusk', at: 0.96, isLight: true },
]

export const asSky = ({ phase, at, weather, wind, season, moon }: Shot) => ({ phase, at, weather, wind: wind ?? 0, season, moon })

// One-time store migrations, run on load before the prefs are read. Pure: register.tsx
// reads and writes the store, since $ is not passed across modules.

// Versions up to 0.1.1 stored `band: true` only because it was the default; from 0.1.2 the
// usage band starts off (hud-pro shows usage). Once this marker is set, a band someone
// turns back on stays on.
export const BAND_OFF_KEY = 'migrated.bandOff'
// Tables drawn as pictures could not be selected or copied (owner, 2026-12-05), so the app's own
// table is the default now. Prefs are saved whole, so a stored `tables: true` is only the old default.
export const TABLES_OFF_KEY = 'migrated.tablesOff'

type Stored = Record<string, unknown>
type Writes = (marker: unknown, prefs: unknown, folders: unknown) => [string, unknown][]

const isRecord = (value: unknown): value is Stored => typeof value === 'object' && value !== null && !Array.isArray(value)

// What to write back, marker last: nothing once the marker is set, else the keys that hold prefs,
// the setting turned off in each (every pinned folder's too); anything that is not a prefs object stays.
function offWrites(key: string, field: string): Writes {
  const off = (prefs: unknown): unknown => (isRecord(prefs) ? { ...prefs, [field]: false } : prefs)
  const foldersOff = (folders: Stored): Stored => Object.fromEntries(Object.entries(folders).map(([folder, prefs]) => [folder, off(prefs)]))

  return (marker, prefs, folders) =>
    marker === true
      ? []
      : [
          ...(isRecord(prefs) ? [['prefs', off(prefs)] as [string, unknown]] : []),
          ...(isRecord(folders) ? [['folders', foldersOff(folders)] as [string, unknown]] : []),
          [key, true],
        ]
}

export const bandOffWrites = offWrites(BAND_OFF_KEY, 'band')
export const tablesOffWrites = offWrites(TABLES_OFF_KEY, 'tables')

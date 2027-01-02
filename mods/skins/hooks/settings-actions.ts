import type { CustomSkin, Prefs, SkinSlot } from '../types'
import { DEFAULT_PREFS, TOGGLES } from './command'
import { withSlot } from './custom'
import type { DesignState } from './designer'
import { nextScene } from './scenes'
import type { SettingsActions } from './settings'

export type SettingsState = { prefs: Prefs; custom: Record<string, CustomSkin>; editing: SkinSlot }

// The engine's reach the pane's presses need, bound in register.tsx.
export type SettingsPorts = {
  commit: (state: DesignState) => Promise<void>
  edit: (slot: SkinSlot) => void
  toast: (text: string) => void
  gallery: () => void
  home: () => void
  weather: (isOn: boolean) => void
  place: (city: string | null) => Promise<void>
  placing: (isOpen: boolean) => void
  fold: (isOpen: boolean) => void
}

// The background's three choices, as the two stored switches: the world wins over the sky (app-look.ts).
const BACKDROP_PREFS = { none: { sky: false, world: false }, sky: { sky: true, world: false }, world: { sky: false, world: true } } as const

export function settingsActions({ prefs, custom, editing }: SettingsState, ports: SettingsPorts): SettingsActions {
  const state = { prefs, custom }

  return {
    gallery: ports.gallery,
    weather: ports.weather,
    placing: ports.placing,
    place: city => (city === '' ? undefined : ports.place(city)),
    fold: ports.fold,
    backdrop: kind => ports.commit({ ...state, prefs: { ...prefs, ...BACKDROP_PREFS[kind] } }),
    pick: name => ports.commit({ ...state, prefs: { ...prefs, skin: name } }),
    toggle: word => ports.commit({ ...state, prefs: { ...prefs, [TOGGLES[word]]: !prefs[TOGGLES[word]] } }),
    icons: () => ports.commit({ ...state, prefs: { ...prefs, icons: prefs.icons === 'unicode' ? 'ascii' : 'unicode' } }),
    scene: () => ports.commit({ ...state, prefs: { ...prefs, scene: nextScene(prefs.scene) } }),
    sceneOff: () => ports.commit({ ...state, prefs: { ...prefs, scene: 'off' } }),
    edit: ports.edit,
    paint: hex => {
      const made = withSlot(prefs.skin === 'off' ? DEFAULT_PREFS.skin : prefs.skin, custom, { slot: editing, hex })

      if (typeof made === 'string') {
        ports.toast(made)

        return
      }

      return ports.commit({ prefs: { ...prefs, skin: made.name }, custom: { ...custom, [made.name]: made.skin } })
    },
    // A made look forgets its own colour for the slot, so its base's shows again.
    reset: () => {
      const made = custom[prefs.skin]
      if (made === undefined) return
      const { [editing]: _dropped, ...palette } = made.palette
      return ports.commit({ ...state, custom: { ...custom, [prefs.skin]: { ...made, palette } } })
    },
  }
}

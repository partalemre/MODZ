import type { CommandSpec } from 'claude-code'

import { rowReply, runSkinCommand } from './command'
import { skinNames } from './custom'
import { commit, isFolderWord, runFolderCommand } from './prefs-store'
import type { PrefsHost } from './prefs-store'
import { answerWeather, weatherWord } from './weather-pref'
import { placeWord } from './place-pref'
import { runPlace } from './place-run'
import { say } from './words'

// What /skin registers as: the settings alone, or a skin, a folder word or a switch by name.
export const skinCommand = (): CommandSpec => ({
  name: 'skin',
  description: say().command,
  argumentHint: '[gallery | name | list | off | pin | unpin | share | rail | tables | links | shimmer | band | clip | app | sky | world | weather | place | icons | scene]',
  immediate: true,
})

// The /skin command's reach, bound in register.tsx: the prefs store, the panes it opens,
// toasts, and the width the last reply was drawn at.
export type SkinCommandHost = PrefsHost & {
  openSettings(): Promise<void>
  openGallery(): Promise<unknown>
  toast(text: string): void
  columns(): number | undefined
}

// /skin alone opens the settings, `gallery` the gallery; a folder word pins or shares.
async function runSkinWord(host: SkinCommandHost, word: string): Promise<boolean> {
  if (word === '') {
    await host.openSettings()
  } else if (word === 'gallery') {
    await host.openGallery()
  } else if (isFolderWord(word)) {
    host.toast(await runFolderCommand(host, word))
  }

  return word === '' || word === 'gallery' || isFolderWord(word)
}

export async function runSkin(host: SkinCommandHost, args: string): Promise<{ text?: string }> {
  if (await runSkinWord(host, args.trim().toLowerCase())) {
    return {}
  }

  // The real weather is the person's answer for every folder, not a pref (weather-pref.ts).
  const weather = weatherWord(args)
  if (weather === 'usage') return { text: say().usage('weather') }
  if (weather !== undefined) {
    await answerWeather(host, weather)
    host.toast(say().weatherSet(weather))

    return {}
  }

  const place = placeWord(args)
  if (place === 'usage') return { text: say().placeUsage }
  if (place !== undefined) {
    host.toast((await runPlace(host, place)).text)

    return {}
  }

  const current = await host.prefs()
  const custom = await host.custom()
  const outcome = runSkinCommand(args, current, skinNames(custom))

  if (outcome.prefs !== current) {
    await commit(host, { prefs: outcome.prefs, custom })
  }

  if (outcome.channel === 'row') {
    return { text: rowReply(outcome.message, { args, isPinned: await host.isPinned(), columns: host.columns() }) }
  }

  host.toast(outcome.message)

  return {}
}

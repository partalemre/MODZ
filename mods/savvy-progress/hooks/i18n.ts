// English by default. The plugin's `language` option wins, then MODZ_LANG (the MODZ-wide switch), then
// Claude Code's `language` setting, then the locale; register.tsx walks that order at session.start.
import type { Trade } from '../types'
import { setLang as setCardLang } from './kit/lang'
import { setLang as setKitLang } from './lang'
import { en } from './lang-en'
import { ru } from './lang-ru'
import { tr } from './lang-tr'
import type { Lang, Strings } from './strings'

export type { Lang, Strings } from './strings'

const STRINGS: Record<Lang, Strings> = { tr, en, ru }

// Module scope is fine here: session.start sets it again on every (re)load.
let lang: Lang = 'en'

export const t = (): Strings => STRINGS[lang]

export const currentLang = (): Lang => lang

/** The job an agent is dressed for, in words; empty while it has none. */
export const tradeWord = (a: { trade?: Trade }): string => (a.trade === undefined ? '' : t().trades[a.trade])

/** The job as it is said beside a name: general work is no news, so only a job with a name of its own. */
export const jobWord = (a: { trade?: Trade }): string => (a.trade === 'cook' ? '' : tradeWord(a))

// The kit's language follows, so its `upper` capitalises the way the words are written.
export const setLang = (next: Lang): void => {
  lang = next
  setKitLang(next)
  // The hover cards' words (kit/file-peek.ts) read the kit folder's own copy.
  setCardLang(next)
}

/** The language the plain-words layer speaks: Turkish, or English for every other. */
export const plainLang = (): 'en' | 'tr' => (lang === 'tr' ? 'tr' : 'en')

export const langOf = (value: unknown): Lang | null => {
  if (typeof value !== 'string' || !value.trim()) return null
  if (/^(tr|turk|türk)/i.test(value.trim())) return 'tr'
  if (/^(ru|russian|рус)/i.test(value.trim())) return 'ru'
  return 'en'
}

export const isLang = (v: unknown): v is Lang => v === 'tr' || v === 'en' || v === 'ru'

/** Every language's strings, for a test that checks none is missing a word. */
export const ALL_STRINGS: Readonly<Record<Lang, Strings>> = STRINGS

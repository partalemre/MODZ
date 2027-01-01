// The choices of every mod that a person would want to change, on one page (settings-pane.tsx), in plain words. Claude
// Code keeps them (each mod's `userConfig`) and lists them as `<mod>.<option>`; a choice it does not list, because the
// mod is off or not installed, is not shown. What a mod already sets on a page of its own stays there.
import { pick } from './kit/lang'

export type Value = boolean | string | number
/** A `choice` is one of a few values; without them the setting is on or off (`on`, `off`: what it writes for each). */
export type Choice = { value: Value; label: string }
type Words = { title: string; hint: string }
type Spec = { key: string; group: GroupKey; on?: Value; off?: Value; en: Words; tr: Words; choices?: { value: Value; en: string; tr: string }[] }
type GroupKey = 'chat' | 'news' | 'panel'

const MINUTE = 60
const SPECS: Spec[] = [
  { key: 'modz.plainWords', group: 'chat', en: { title: 'Say each step in plain words', hint: 'One short sentence under each step.' }, tr: { title: 'Adımları düz cümleyle anlat', hint: 'Her adımın altında kısa bir açıklama.' } },
  { key: 'modz.sayWhy', group: 'chat', en: { title: 'Say why before each step', hint: 'Claude says what comes first; replies grow.' }, tr: { title: 'Her adımın nedenini yaz', hint: 'Ne yapacağını önce söyler, cevap uzar.' } },
  { key: 'modz.keepReplyLanguage', group: 'chat', en: { title: 'Keep to my language', hint: 'An English report never changes the reply.' }, tr: { title: 'Benim dilimde kal', hint: 'İngilizce bir rapor cevabın dilini bozmaz.' } },
  { key: 'plan-steps.holdFinish', group: 'chat', en: { title: 'Go on until the plan is done', hint: 'With steps left, it goes on twice at most.' }, tr: { title: 'Plan bitene kadar sürdür', hint: 'Adım kaldıysa en çok iki kez sürdürür.' } },
  { key: 'handoff.summarize', group: 'chat', en: { title: 'Summary in the note', hint: 'A small model writes where things stand.' }, tr: { title: 'Nota özet ekle', hint: 'Küçük bir model nerede kaldığını yazar.' } },
  {
    key: 'done-ping.thresholdSeconds', group: 'news', en: { title: 'Tell me when work is done', hint: 'Only for work that took at least this long.' }, tr: { title: 'İş bitince haber ver', hint: 'Yalnız en az bu kadar süren işlerde.' },
    choices: [{ value: 30, en: '30 s', tr: '30 sn' }, { value: MINUTE, en: '1 min', tr: '1 dk' }, { value: 3 * MINUTE, en: '3 min', tr: '3 dk' }, { value: 10 * MINUTE, en: '10 min', tr: '10 dk' }],
  },
  { key: 'done-ping.pingOnPermission', group: 'news', en: { title: 'Tell me when it asks', hint: 'When Claude waits for your yes or your answer.' }, tr: { title: 'Soru sorunca haber ver', hint: 'Claude onayını ya da cevabını beklerken.' } },
  { key: 'done-ping.quietWhenFocused', group: 'news', en: { title: 'Quiet while I look', hint: 'No notification while this window is in front.' }, tr: { title: 'Bakarken sessiz kal', hint: 'Bu pencere öndeyken bildirim gelmez.' } },
  {
    key: 'done-ping.soundPack', group: 'news', en: { title: 'Sound', hint: 'Two short sounds: work done, and waiting for you.' }, tr: { title: 'Ses', hint: 'İki kısa ses: iş bitti ve seni bekliyor.' },
    choices: [{ value: 'off', en: 'Normal', tr: 'Normal' }, { value: 'chime', en: 'Chime', tr: 'Çan' }, { value: 'soft', en: 'Soft', tr: 'Yumuşak' }, { value: 'retro', en: 'Retro', tr: 'Retro' }],
  },
  { key: 'modz.openOnStart', group: 'panel', en: { title: 'Open with each chat', hint: 'This panel opens by itself in a new chat.' }, tr: { title: 'Sohbetle birlikte aç', hint: 'Yeni sohbette bu panel kendiliğinden açılır.' } },
  { key: 'filetree.follow', group: 'panel', on: 'on', off: 'off', en: { title: 'Files follow Claude', hint: 'The list moves to the file it works on.' }, tr: { title: 'Dosyalar Claude’u izlesin', hint: 'Liste, üstünde çalıştığı dosyaya gider.' } },
]

const SAY = {
  en: {
    lead: 'A change counts from the next chat on.',
    groups: { chat: 'In the chat', news: 'Notifications', panel: 'The panel' } as Record<GroupKey, string>,
    on: 'On', off: 'Off', turnOn: 'Turn on', turnOff: 'Turn off',
    locked: 'Set by your organization.',
    failed: 'It could not be saved. Try again.',
    unread: 'The settings could not be read in this chat.',
    elsewhere: 'Theme and scenery are on the Look page, new versions on the Updates page.',
  },
  tr: {
    lead: 'Değişiklik yeni sohbetlerde geçerli olur.',
    groups: { chat: 'Sohbette', news: 'Bildirimler', panel: 'Panel' } as Record<GroupKey, string>,
    on: 'Açık', off: 'Kapalı', turnOn: 'Aç', turnOff: 'Kapat',
    locked: 'Bunu kurumun belirliyor.',
    failed: 'Kaydedilemedi. Yeniden dene.',
    unread: 'Ayarlar bu sohbette okunamadı.',
    elsewhere: 'Tema ve manzara Görünüm sayfasında, yeni sürümler Güncellemeler sayfasında.',
  },
}
export const settingWords = () => pick(SAY)

/** A setting as the page shows it. `isOn` only without `choices`; `other`: a value set elsewhere that is none of them. */
export type Setting = { key: string; title: string; hint: string; value: Value; isLocked: boolean; isOn: boolean; on: Value; off: Value; choices: Choice[]; other: string | null }
export type SettingGroup = { key: GroupKey; title: string; settings: Setting[] }

const isValue = (value: unknown): value is Value => ['boolean', 'string', 'number'].includes(typeof value)

/** The groups with what Claude Code lists now (`rows`, as `$.config.list` answers), and over it what was `picked` on
 *  the page since: a list read right after a press may still hold the old value. */
export function settingsOf(rows: unknown, picked: ReadonlyMap<string, Value> = new Map()): SettingGroup[] {
  const listed = new Map((Array.isArray(rows) ? rows : []).filter(row => typeof row?.key === 'string' && isValue(row.value)).map(row => [row.key as string, row as { value: Value; isLocked?: unknown }]))
  const language = pick({ en: 'en', tr: 'tr' } as const)
  const shown = SPECS.flatMap(spec => {
    const row = listed.get(spec.key)
    if (row === undefined) return []
    const value = picked.get(spec.key) ?? row.value
    const on = spec.on ?? true
    // A number may come back as the text it was typed as.
    const choices = (spec.choices ?? []).map(choice => ({ value: choice.value, label: choice[language] }))
    const isKnown = choices.some(choice => isPicked(value, choice.value))
    const setting: Setting = { key: spec.key, ...spec[language], value, isLocked: row.isLocked === true, isOn: isPicked(value, on), on, off: spec.off ?? false, choices, other: choices.length > 0 && !isKnown ? String(value) : null }

    return [{ group: spec.group, setting }]
  })

  return (['chat', 'news', 'panel'] as const)
    .map(key => ({ key, title: settingWords().groups[key], settings: shown.filter(one => one.group === key).map(one => one.setting) }))
    .filter(group => group.settings.length > 0)
}

export const isPicked = (value: Value, choice: Value): boolean => String(value) === String(choice)

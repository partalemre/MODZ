// What a manifest does not say: each mod's group, the surfaces it draws on and, for a mod built on
// another project, where it came from. A mod missing here lands in "other" with both surfaces.
// Groups and surfaces are ids; words.ts names them in the interface language.
import type { Lang } from './kit/lang'

export type Group = 'look' | 'safety' | 'meter' | 'flow' | 'other'

export type Surface = 'desktop' | 'terminal'

// `title` is what the person calls it, the same words as its page in the panel. `summary` is the catalog's one line per language (≤50 characters, so a narrow pane shows it whole); manifests keep their own description.
type Meta = { group: Group; surfaces?: Surface[]; upstream?: string; title?: Record<Lang, string>; summary?: Record<Lang, string> }

export const GROUPS: Group[] = ['flow', 'safety', 'meter', 'look', 'other']
export const BOTH: Surface[] = ['desktop', 'terminal']

export const META: Record<string, Meta> = {
  skins: { group: 'look', title: { en: 'Look', tr: 'Görünüm' }, summary: { en: "Changes the chat's look; /skin switches it", tr: 'Sohbetin görünümünü değiştirir; /skin ile seçilir' } },
  filetree: { group: 'flow', title: { en: 'Files', tr: 'Dosyalar' }, summary: { en: 'Files Claude touches and what changed in them', tr: "Claude'un dokunduğu dosyalar ve değişiklikleri" } },
  'replay-theater': { group: 'flow', title: { en: 'Watch last turn', tr: 'Son turu izle' }, upstream: 'anthropics/claude-code-playground', summary: { en: "Replays the last turn's edits step by step", tr: 'Son turun değişikliklerini adım adım oynatır' } },
  wrapped: { group: 'look', title: { en: 'Your year', tr: 'Yıl özeti' }, summary: { en: 'Your year with Claude Code, to look at and share', tr: 'Claude Code ile yılın: bak, istersen paylaş' } },
  'terminal-browser': { group: 'look', title: { en: 'Terminal browser', tr: 'Terminal tarayıcısı' }, surfaces: ['terminal'], summary: { en: 'Shows sites and HTML pages', tr: 'Siteleri ve HTML sayfalarını gösterir' } },
  modz: { group: 'look', title: { en: 'This panel', tr: 'Bu panel' }, summary: { en: 'What Claude is doing and what it needs from you', tr: 'Claude ne yapıyor, senden ne bekliyor' } },
  'blast-radius': { group: 'safety', title: { en: 'Risky command brake', tr: 'Riskli komut freni' }, upstream: 'anthropics/claude-code-playground', summary: { en: "Holds risky commands, shows what they'd delete", tr: "Riskli komutları tutar, neyi sileceğini gösterir" } },
  'secret-guard': { group: 'safety', title: { en: 'Secret key guard', tr: 'Gizli anahtar bekçisi' }, summary: { en: 'Catches secret keys before they reach disk', tr: 'Gizli anahtarları diske düşmeden yakalar' } },
  checkpoint: { group: 'safety', title: { en: 'Restore points', tr: 'Geri dönüş noktaları' }, summary: { en: 'A quiet restore point before every turn', tr: 'Her turdan önce sessizce bir geri dönüş noktası' } },
  'session-budget': { group: 'meter', title: { en: 'Spending cap', tr: 'Harcama sınırı' }, summary: { en: 'For one chat: warns at 80%, asks at 100%', tr: "Bir sohbet için: %80'de uyarır, %100'de sorar" } },
  'cache-tax': { group: 'meter', title: { en: 'Ready after a break', tr: 'Molada hazır sohbet' }, upstream: 'karanb192/cache-tax', summary: { en: 'Keeps the chat ready on breaks, shows the cost', tr: 'Molada sohbeti hazır tutar, bedelini gösterir' } },
  'hud-pro': { group: 'meter', title: { en: 'Usage', tr: 'Kullanım' }, summary: { en: 'One line: usage allowance, chat memory, cost', tr: 'Tek satır: kullanım hakkı, hafıza, maliyet' } },
  'effort-router': { group: 'meter', title: { en: 'Thinking level', tr: 'Düşünme düzeyi' }, summary: { en: 'How hard Claude thought; less for light asks', tr: 'Claude ne kadar düşündü; hafif işte azaltır' } },
  handoff: { group: 'flow', title: { en: 'Note for the next chat', tr: 'Sonraki sohbete not' }, summary: { en: "A note for the next chat before memory fills", tr: 'Sohbetin hafızası dolmadan sonraki sohbete not' } },
  'test-badge': { group: 'safety', title: { en: 'Tests', tr: 'Testler' }, summary: { en: 'Runs tests and style checks when code changes', tr: 'Kod değişince testleri ve yazım denetimini koşar' } },
  'pr-card': { group: 'flow', title: { en: 'Change request card', tr: 'Değişiklik isteği kartı' }, summary: { en: 'Do its checks pass, what did the reviewer say', tr: 'Kontroller geçti mi, inceleyen ne dedi' } },
  'savvy-progress': { group: 'flow', title: { en: 'Agents', tr: 'Ajanlar' }, summary: { en: 'Who is doing what, how long, at what cost', tr: 'Kim ne yapıyor, ne kadar sürdü, ne tuttu' } },
  'savvy-flow': { group: 'flow', title: { en: 'Worker agents', tr: 'İşçi ajanlar' }, summary: { en: 'A planning model and five tiers of worker agents', tr: "Planlayan model ve beş katmanlı işçi ajan akışı" } },
  projects: { group: 'flow', title: { en: 'Projects', tr: 'Projeler' }, summary: { en: 'Every project: percent, plans, usage, agents', tr: 'Tüm projeler: yüzde, plan, kullanım, ajan' } },
  'plan-steps': { group: 'flow', title: { en: 'Plan', tr: 'Plan' }, summary: { en: "The plan's steps and where the work is", tr: "Planın adımları ve işin nerede olduğu" } },
  'reflect-mod': { group: 'flow', title: { en: 'Remembered corrections', tr: 'Hatırlanan düzeltmeler' }, summary: { en: 'Turns your corrections into CLAUDE.md rules', tr: "Düzeltmelerini CLAUDE.md kuralına çevirir" } },
  'refusal-card': { group: 'flow', title: { en: 'False flag report', tr: 'Yanlış uyarı bildirimi' }, summary: { en: 'If a turn is stopped wrongly, tell in one press', tr: 'Claude haksız yere durursa tek basışta bildirir' } },
  // Not given a group: it stays in 'other', where its row has always been.
  transceiver: { group: 'other', title: { en: 'Team messages', tr: 'Ekip odaları' }, summary: { en: 'Team messages (beta): across chats and computers', tr: 'Deneme: sohbetler, bilgisayarlar arası ekip mesajı' } },
  'done-ping': { group: 'flow', title: { en: 'Notifications', tr: 'Bildirimler' }, summary: { en: 'A ping when a long turn ends or Claude waits', tr: "Uzun tur bitince ya da Claude beklerken bildirim" } },
}

const GITHUB = /github\.com\/([\w.-]+)(?:\/([\w.-]+))?/

// "owner/repo" from a GitHub address, or the owner alone from a profile address.
export function githubName(url: unknown): string | null {
  const match = typeof url === 'string' ? GITHUB.exec(url) : null
  if (match === null) return null

  return match[2] === undefined ? (match[1] ?? null) : `${match[1]}/${match[2].replace(/\.git$/, '')}`
}

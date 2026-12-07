// What a manifest does not say: each mod's group, the surfaces it draws on and, for a mod built on
// another project, where it came from. A mod missing here lands in "other" with both surfaces.
// Groups and surfaces are ids; words.ts names them in the interface language.
import type { Lang } from './kit/lang'

export type Group = 'look' | 'safety' | 'meter' | 'flow' | 'other'

export type Surface = 'desktop' | 'terminal'

// `summary` is the catalog's one line per language (≤50 characters, so a narrow pane shows it whole); manifests keep their own description.
type Meta = { group: Group; surfaces?: Surface[]; upstream?: string; summary?: Record<Lang, string> }

export const GROUPS: Group[] = ['look', 'safety', 'meter', 'flow', 'other']
export const BOTH: Surface[] = ['desktop', 'terminal']

export const META: Record<string, Meta> = {
  skins: { group: 'look', summary: { en: "Changes the chat's look; /skin switches it", tr: 'Sohbetin görünümünü değiştirir; /skin ile seçilir' } },
  filetree: { group: 'look', summary: { en: 'Files Claude touches and what changed in them', tr: "Claude'un dokunduğu dosyalar ve değişiklikleri" } },
  'replay-theater': { group: 'look', upstream: 'anthropics/claude-code-playground', summary: { en: "Replays the last turn's edits step by step", tr: 'Son turun değişikliklerini adım adım oynatır' } },
  wrapped: { group: 'look', summary: { en: 'Your year with Claude Code: a card and a video', tr: "Claude Code ile yılın: kart ve video" } },
  'terminal-browser': { group: 'look', surfaces: ['terminal'], summary: { en: 'A browser that runs in the terminal', tr: "Terminalde çalışan tarayıcı" } },
  modz: { group: 'look', summary: { en: 'This pane: the hub and a catalog of every mod', tr: "Bu panel: ana sayfa ve tüm modların kataloğu" } },
  'blast-radius': { group: 'safety', upstream: 'anthropics/claude-code-playground', summary: { en: "Holds risky commands, shows what they'd delete", tr: "Riskli komutları tutar, neyi sileceğini gösterir" } },
  'secret-guard': { group: 'safety', summary: { en: 'Catches secret keys before they reach disk', tr: 'Gizli anahtarları diske düşmeden yakalar' } },
  checkpoint: { group: 'safety', summary: { en: 'A quiet restore point before every turn', tr: 'Her turdan önce sessizce bir geri dönüş noktası' } },
  'session-budget': { group: 'safety', summary: { en: 'Session budget: warns at 80%, asks at 100%', tr: "Oturum bütçesi: %80'de uyarır, %100'de sorar" } },
  'cache-tax': { group: 'safety', upstream: 'karanb192/cache-tax', summary: { en: 'Keeps the chat ready on breaks, shows the cost', tr: 'Molada sohbeti hazır tutar, bedelini gösterir' } },
  'hud-pro': { group: 'meter', summary: { en: 'One line: usage allowance, chat memory, cost', tr: 'Tek satır: kullanım hakkı, hafıza, maliyet' } },
  'effort-router': { group: 'meter', summary: { en: "Each turn's thinking level; lower for light asks", tr: 'Her turun düşünme düzeyi; hafif işte düşürür' } },
  handoff: { group: 'flow', summary: { en: "A note for the next chat before memory fills", tr: 'Sohbetin hafızası dolmadan sonraki sohbete not' } },
  'test-badge': { group: 'meter', summary: { en: 'Runs tests and style checks when code changes', tr: 'Kod değişince testleri ve yazım denetimini koşar' } },
  'pr-card': { group: 'meter', summary: { en: 'Change request card: checks, review, merge', tr: 'Değişiklik isteği kartı: kontroller, inceleme' } },
  'savvy-progress': { group: 'meter', summary: { en: 'Task strip and Agents pane: progress, cost', tr: 'Görev şeridi ve Ajanlar paneli: ilerleme, maliyet' } },
  'savvy-flow': { group: 'flow', summary: { en: 'A planning model and five tiers of worker agents', tr: "Planlayan model ve beş katmanlı işçi ajan akışı" } },
  projects: { group: 'flow', summary: { en: 'Every project: percent, plans, usage, agents', tr: 'Tüm projeler: yüzde, plan, kullanım, ajan' } },
  'plan-steps': { group: 'flow', summary: { en: "The plan's steps and where the work is", tr: "Planın adımları ve işin nerede olduğu" } },
  'reflect-mod': { group: 'flow', summary: { en: 'Turns your corrections into CLAUDE.md rules', tr: "Düzeltmelerini CLAUDE.md kuralına çevirir" } },
  'refusal-card': { group: 'flow', summary: { en: 'Report a false safeguards flag in one press', tr: 'Yanlış güvenlik uyarısını tek basışta bildir' } },
  // Not given a group: it stays in 'other', where its row has always been.
  transceiver: { group: 'other', summary: { en: 'Team messages (beta): across chats and computers', tr: 'Deneme: sohbetler, bilgisayarlar arası ekip mesajı' } },
  'done-ping': { group: 'flow', summary: { en: 'A ping when a long turn ends or Claude waits', tr: "Uzun tur bitince ya da Claude beklerken bildirim" } },
}

const GITHUB = /github\.com\/([\w.-]+)(?:\/([\w.-]+))?/

// "owner/repo" from a GitHub address, or the owner alone from a profile address.
export function githubName(url: unknown): string | null {
  const match = typeof url === 'string' ? GITHUB.exec(url) : null
  if (match === null) return null

  return match[2] === undefined ? (match[1] ?? null) : `${match[1]}/${match[2].replace(/\.git$/, '')}`
}

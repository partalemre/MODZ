import type { Candidate, Idea } from '../types'
import { pick } from './lang'

// Every word the Ideas pane and `/mine` show, in English and Turkish. Read through `mineWords()` when drawing.

const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`

const TR = {
  title: 'Fikirler',
  mineHelp: 'reflect: son sohbetlerinde tekrar tekrar takıldığın yerleri bul',
  eyebrow: 'Geçmiş sohbetlerinden',
  reading: (n: number) => (n === 1 ? 'Son sohbetin okunuyor' : `Son ${n} sohbetin okunuyor`),
  thinking: 'Tekrar edenler fikre dönüşüyor',
  ideasHead: (n: number) => `${n} fikir`,
  read: (n: number) => `${n} sohbet okundu`,
  partial: (n: number) => `${n} sonundan`,
  unread: (n: number) => `${n} okunamadı`,
  empty: (n: number) => `${n === 1 ? 'Son sohbetinde' : `Son ${n} sohbetinde`} tekrar eden bir takılma bulunmadı`,
  noChats: 'Bu proje için geçmiş sohbet bulunamadı',
  unreadable: 'Geçmiş sohbetlerin okunamadı',
  failedHead: (n: number) => `${n} şey tekrar ediyor`,
  failed: 'Bunlar fikre dönüştürülemedi; tekrar edenler şunlar.',
  again: 'Yeniden çalıştır',
  tryAgain: 'Tekrar dene',
  save: 'Talimat dosyasına kaydet',
  copy: 'Kopyala',
  copied: 'Kopyalandı',
  copyFailed: 'reflect: burada kopyalanamadı',
  waiting: 'Mesaj kutusunun üstündeki kartta',
  known: 'Zaten talimat dosyanda (CLAUDE.md)',
  saved: 'Talimat dosyasına (CLAUDE.md) kaydedildi',
  seen: (count: number, chats: number) => `${chats} sohbette ${count} kez`,
  type: { rule: 'Kural', hook: 'Otomasyon', skill: 'Beceri', mod: 'Mod' } as Record<Idea['type'], string>,
  kind: {
    correction: 'Düzeltme', ask: 'Kalıcı istek', held: 'Durdurulan işlem', failing: 'Başarısız komut', repeat: 'Tekrarlanan mesaj',
  } as Record<Candidate['kind'], string>,
}

type MineWords = typeof TR

const EN: MineWords = {
  title: 'Ideas',
  mineHelp: 'reflect: find what keeps repeating in your recent chats',
  eyebrow: 'From your past chats',
  reading: n => (n === 1 ? 'Reading your last chat' : `Reading your last ${n} chats`),
  thinking: 'Turning what repeats into ideas',
  ideasHead: n => plural(n, 'idea', 'ideas'),
  read: n => `${plural(n, 'chat', 'chats')} read`,
  partial: n => `${n} from the end`,
  unread: n => `${n} unreadable`,
  empty: n => `Nothing that keeps going wrong in ${n === 1 ? 'your last chat' : `your last ${n} chats`}`,
  noChats: 'No past chats found for this project',
  unreadable: 'Could not read your past chats',
  failedHead: n => `${plural(n, 'thing repeats', 'things repeat')}`,
  failed: 'Could not turn these into ideas; here is what repeats.',
  again: 'Run again',
  tryAgain: 'Try again',
  save: 'Save to your instructions file',
  copy: 'Copy',
  copied: 'Copied',
  copyFailed: 'reflect: could not copy here',
  waiting: 'In the card above your message box',
  known: 'Already in your instructions file (CLAUDE.md)',
  saved: 'Saved to your instructions file (CLAUDE.md)',
  seen: (count, chats) => `Seen ${plural(count, 'time', 'times')} in ${plural(chats, 'chat', 'chats')}`,
  type: { rule: 'Rule', hook: 'Automation', skill: 'Skill', mod: 'Mod' },
  kind: { correction: 'Correction', ask: 'Lasting request', held: 'Stopped action', failing: 'Failing command', repeat: 'Repeated message' },
}

export const mineWords = (): MineWords => pick({ en: EN, tr: TR })

// What a held tool call was doing, in plain words, with the tool's own name kept in parentheses (DESIGN.md §10.2).
const TOOL_DOING: Record<string, { en: string; tr: string }> = {
  Bash: { en: 'running a command', tr: 'komut çalıştırma' },
  Edit: { en: 'changing a file', tr: 'dosya değiştirme' },
  MultiEdit: { en: 'changing a file', tr: 'dosya değiştirme' },
  Write: { en: 'writing a file', tr: 'dosya yazma' },
  NotebookEdit: { en: 'changing a notebook', tr: 'not defteri değiştirme' },
  Read: { en: 'reading a file', tr: 'dosya okuma' },
  WebFetch: { en: 'opening a web page', tr: 'internet sayfası açma' },
  WebSearch: { en: 'searching the web', tr: 'internette arama' },
}

export function plainTool(tool: string): string {
  const service = /^mcp__(.+?)__/.exec(tool)?.[1]
  const doing = service === undefined ? TOOL_DOING[tool] : { en: `a connected service (${service})`, tr: `bağlı servis (${service})` }
  if (doing === undefined) return tool

  return service === undefined ? `${pick(doing)} (${tool})` : pick(doing)
}

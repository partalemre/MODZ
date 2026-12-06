import { pick } from './kit/lang'
import type { Merge, PrState, Review } from '../types'

const DAY_MIN = 24 * 60

const EN = {
  state: { open: 'Open', merged: 'Merged', closed: 'Closed' } as Record<PrState, string>,
  draft: 'Draft',
  files: (n: number) => (n === 1 ? '1 file' : `${n} files`),
  checksLabel: 'Checks',
  reviewLabel: 'Review',
  mergeLabel: 'Merge',
  failingLabel: 'Failing',
  noChecks: 'None',
  passed: (done: number, all: number) => `${done}/${all} passed`,
  failed: (n: number) => `${n} failed`,
  running: (n: number) => `${n} running`,
  review: { approved: 'Approved', changes: 'Changes asked', required: 'Waiting', none: 'Not asked' } as Record<Review, string>,
  merge: { ready: 'Ready', conflict: 'Conflicts', blocked: 'Blocked', behind: 'Out of date', draft: 'Draft', unknown: 'Checking' } as Record<Merge, string>,
  moreFiles: (n: number) => `+${n}`,
  loading: 'Reading the change request…',
  noGh: "The GitHub tool (gh) isn't installed, so only the link is known",
  failed1: "Couldn't read this change request from GitHub",
  stale: (ago: string) => `Could not refresh · last read ${ago}`,
  ago: (minutes: number) => (minutes < 1 ? 'just now' : minutes < 60 ? `${minutes} min ago` : minutes < DAY_MIN ? `${Math.floor(minutes / 60)} h ago` : `${Math.floor(minutes / DAY_MIN)} d ago`),
  when: { opened: (ago: string) => `opened ${ago}`, merged: (ago: string) => `merged ${ago}`, closed: (ago: string) => `closed ${ago}` },
  refresh: 'Refresh',
}

type Words = typeof EN

const TR: Words = {
  state: { open: 'Açık', merged: 'Birleşti', closed: 'Kapalı' },
  draft: 'Taslak',
  files: n => `${n} dosya`,
  checksLabel: 'Kontroller',
  reviewLabel: 'İnceleme',
  mergeLabel: 'Birleştirme',
  failingLabel: 'Başarısız',
  noChecks: 'Yok',
  passed: (done, all) => `${done}/${all} geçti`,
  failed: n => `${n} başarısız`,
  running: n => `${n} çalışıyor`,
  review: { approved: 'Onaylandı', changes: 'Değişiklik istendi', required: 'Bekliyor', none: 'İstenmedi' },
  merge: { ready: 'Hazır', conflict: 'Çakışma var', blocked: 'Engelli', behind: 'Güncel değil', draft: 'Taslak', unknown: 'Bakılıyor' },
  moreFiles: n => `+${n}`,
  loading: 'Değişiklik isteği okunuyor…',
  noGh: 'GitHub aracı (gh) kurulu değil; yalnızca bağlantı biliniyor',
  failed1: 'Bu değişiklik isteği GitHub’dan okunamadı',
  stale: ago => `Yenilenemedi · son okuma ${ago}`,
  ago: minutes => (minutes < 1 ? 'az önce' : minutes < 60 ? `${minutes} dk önce` : minutes < DAY_MIN ? `${Math.floor(minutes / 60)} sa önce` : `${Math.floor(minutes / DAY_MIN)} gün önce`),
  when: { opened: ago => `${ago} açıldı`, merged: ago => `${ago} birleşti`, closed: ago => `${ago} kapandı` },
  refresh: 'Yenile',
}

export const words = (): Words => pick({ en: EN, tr: TR })

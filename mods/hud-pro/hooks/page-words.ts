import { pick } from './lang'

// The Usage view's own headings and rows (pane.tsx, fold.tsx): the allowance, the cost, the folds and their commands,
// in English and Turkish. Numbers arrive already formatted.

type PageWords = {
  allowanceTitle: string
  details: string
  // What the small upright mark on a window's meter stands for.
  mark: (window: string, percent: string) => string
  // The word beside a drawn figure: the desktop's meters show what is left, as the hub's row does.
  left: string
  costName: string
  // Under the cost: on a subscription the dollars are only list-price arithmetic; without one they are the bill.
  costHintPlan: string
  costHintPaid: string
  toChange: string
  copy: string
  copied: string
  notCopied: string
  cacheRead: (tokens: string) => string
  worthSummarizing: string
  // Beside the hub's button: why, and that nothing is lost.
  memoryFilling: string
}

const EN: PageWords = {
  allowanceTitle: 'Usage allowance',
  details: 'Details',
  mark: (window, percent) => `The mark on the ${window}: with even use, ${percent} would be left now.`,
  left: 'left',
  costName: 'Cost',
  costHintPlan: 'This chat at list prices, an estimate; on a subscription the allowance above is what counts.',
  costHintPaid: 'This chat so far, at list prices.',
  toChange: 'To change it, type one of these in your message box:',
  copy: 'Copy',
  copied: 'Copied: paste it into your message box.',
  notCopied: 'Could not copy; select the line and copy it yourself.',
  worthSummarizing: 'worth summarizing now',
  memoryFilling: 'This chat’s memory is filling up. A summary makes room, and the chat goes on.',
  cacheRead: tokens => `Besides these, ${tokens} tokens were read from the chat kept ready (cache).`,
}

const TR: PageWords = {
  allowanceTitle: 'Kullanım hakkı',
  details: 'Ayrıntılar',
  mark: (window, percent) => `${window} çubuğundaki işaret: eşit harcansaydı şimdi ${percent} kalırdı.`,
  left: 'kaldı',
  costName: 'Maliyet',
  costHintPlan: 'Bu sohbetin liste fiyatıyla tahmini; abonelikte asıl ölçü yukarıdaki kullanım hakkıdır.',
  costHintPaid: 'Bu sohbetin şimdiye kadarki tutarı, liste fiyatıyla.',
  toChange: 'Değiştirmek için mesaj kutuna şunlardan birini yaz:',
  copy: 'Kopyala',
  copied: 'Kopyalandı: mesaj kutuna yapıştır.',
  notCopied: 'Kopyalanamadı; satırı seçip kendin kopyala.',
  worthSummarizing: 'özetlemek iyi olur',
  memoryFilling: 'Sohbetin hafızası doluyor. Özetleyince yer açılır, sohbet kaldığı yerden sürer.',
  cacheRead: tokens => `Bunlara ek olarak ${tokens} token hazır tutulan sohbetten (cache) okundu.`,
}

export const pageWords = (): PageWords => pick({ en: EN, tr: TR })

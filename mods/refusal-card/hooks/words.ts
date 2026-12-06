import { pick } from './kit/lang'

// Every word the card says, in English or in Turkish (MODZ_LANG=tr). The /feedback report itself stays in
// English: it goes to Anthropic.

type Words = {
  eyebrow: string
  headline: string
  noRequest: string
  report: string
  dismiss: string
  draftTaken: string
  filled: string
}

const EN: Words = {
  eyebrow: 'Safeguards flagged this turn',
  headline: 'The model stopped on your last request',
  noRequest: 'Your last request could not be read.',
  report: 'Report a false positive',
  dismiss: 'Dismiss',
  draftTaken: 'The message box has a draft. Clear it, then press Report a false positive again.',
  filled: 'The report is in the message box. Read it, then press Enter to open the feedback form (/feedback).',
}

const TR: Words = {
  eyebrow: 'Güvenlik filtresi bu turu durdurdu',
  headline: 'Model son isteğinde durdu',
  noRequest: 'Son isteğin okunamadı.',
  report: 'Yanlış alarmı bildir',
  dismiss: 'Kapat',
  draftTaken: 'Mesaj kutusunda yazdığın bir şey var. Onu silip “Yanlış alarmı bildir”e yeniden bas.',
  filled: 'Bildirim mesaj kutusunda. Oku, sonra geri bildirim formunu (/feedback) açmak için Enter’a bas.',
}

export const words = (): Words => pick({ en: EN, tr: TR })

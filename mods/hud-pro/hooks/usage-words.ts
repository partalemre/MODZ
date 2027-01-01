import { pick } from './lang'

// The Usage view's verdict on the allowance, the details folded under it, and when each window refills, in English
// and Turkish. Numbers, times and window names arrive already formatted.

type UsageWords = {
  rate: (window: string, percent: string, rate: string) => string
  // The verdict: every window lasts to its refill, one runs out first, one is used up, or why there is none yet.
  lasts: (window: string) => string
  allLast: string
  fills: (window: string, time: string) => string
  usedUp: (window: string) => string
  rateOnly: (window: string, rate: string) => string
  // What is left of it, as part of a line (the hub's row) or, its first letter raised, the page's head where no pace can
  // be told yet; why not waits in the details.
  left: (window: string, percent: string) => string
  refilled: (window: string) => string
  tooFew: (count: number, needed: number, minutes: number) => string
  tooShort: (minutes: number) => string
  weekNew: (percent: string) => string
  // When a window refills, once, in plain words: the day and time, then how long from now.
  refills: (window: string, when: string, wait: string) => string
  // The same under the window's own meter: the day and time, then how long from now.
  refill: (when: string, wait: string) => string
  lastTurn: (share: string, window: string) => string
  before: (shares: string) => string
  noShares: (count: number) => string
  sharesNote: string
  noTurns: string
  // A moment and a span in full words: "Friday 04:00", "3 days 13 hours".
  today: string
  days: readonly string[]
  span: (spec: { days: number; hours: number; minutes: number }) => string
}

const plural = (count: number, one: string): string => `${count} ${one}${count === 1 ? '' : 's'}`

const EN: UsageWords = {
  rate: (window, percent, rate) => `${window} ${percent} used · rising ${rate} an hour`,
  lasts: window => `At this pace the ${window} lasts until it refills`,
  allLast: 'At this pace both allowances last until they refill',
  fills: (window, time) => `At this pace the ${window} runs out around ${time}, before it refills`,
  usedUp: window => `The ${window} is used up`,
  rateOnly: (window, rate) => `The ${window} is rising ${rate} an hour; when it refills is not known`,
  left: (window, percent) => `${percent} of the ${window} is left`,
  refilled: window => `The ${window} has refilled; its pace shows after a few turns`,
  tooFew: (count, needed, minutes) => `Not enough measurements to tell the pace yet: ${count} of ${needed}, over at least ${minutes} min. It shows after a few turns.`,
  tooShort: minutes => `The measurements so far span less than ${minutes} min, too short to tell the pace. It shows once they span ${minutes} min.`,
  weekNew: percent => `The week has only just begun; its pace shows once ${percent} of it has passed.`,
  refills: (window, when, wait) => `The ${window} refills ${when} · in ${wait}`,
  refill: (when, wait) => `refills ${when} · in ${wait}`,
  lastTurn: (share, window) => `Last turn used ${share} of the ${window}`,
  before: shares => `Turns before, newest first: ${shares}`,
  noShares: count => `The last ${plural(count, 'turn')} took no share of it`,
  sharesNote: 'A share is how much of the allowance went while the turn ran; your other chats on the account count too.',
  noTurns: 'How much each turn used shows here once a turn ends.',
  today: 'today',
  days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  span: ({ days, hours, minutes }) =>
    [days > 0 ? plural(days, 'day') : '', hours > 0 ? plural(hours, 'hour') : '', days === 0 && (minutes > 0 || hours === 0) ? plural(minutes, 'minute') : ''].filter(part => part !== '').join(' '),
}

/** With its first letter raised, where it opens a sentence. */
export const capital = (text: string): string => `${text.charAt(0).toLocaleUpperCase('tr')}${text.slice(1)}`

const TR: UsageWords = {
  rate: (window, percent, rate) => `${window} ${percent} kullanıldı · saatte ${rate} artıyor`,
  lasts: window => `Bu hızla ${window} yenilenene kadar yetiyor`,
  allLast: 'Bu hızla iki hak da yenilenene kadar yetiyor',
  fills: (window, time) => `Bu hızla ${window} yetmeyecek: yaklaşık ${time} civarı biter`,
  usedUp: window => `${capital(window)} doldu`,
  rateOnly: (window, rate) => `${capital(window)} saatte ${rate} artıyor; ne zaman yenileneceği bilinmiyor`,
  left: (window, percent) => `${window}tan ${percent} kaldı`,
  refilled: window => `${capital(window)} yenilendi; hız birkaç turdan sonra görünür`,
  tooFew: (count, needed, minutes) => `Hızı söylemek için ölçüm az: ${needed} ölçümden ${count}, en az ${minutes} dk içinde. Birkaç turdan sonra görünür.`,
  tooShort: minutes => `Ölçümler henüz ${minutes} dakikayı bulmadı; hız için kısa. Ölçümler ${minutes} dakikayı geçince görünür.`,
  weekNew: percent => `Hafta yeni başladı; hızı, haftanın ${percent} kadarı geçince görünür.`,
  refills: (window, when, wait) => `${capital(window)} yenilenme: ${when} · ${wait} sonra`,
  refill: (when, wait) => `yenilenme: ${when} · ${wait} sonra`,
  lastTurn: (share, window) => `Son tur ${window}tan ${share} kullandı`,
  before: shares => `Önceki turlar, yeniden eskiye: ${shares}`,
  noShares: count => `Son ${count} turda kullanım hakkından pay gitmedi`,
  sharesNote: 'Pay, tur sürerken kullanım hakkından ne kadar gittiğidir; hesaptaki öbür sohbetlerin de sayılır.',
  noTurns: 'Bir tur bitince her turun ne kadar kullandığı burada görünür.',
  today: 'bugün',
  days: ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],
  span: ({ days, hours, minutes }) =>
    [days > 0 ? `${days} gün` : '', hours > 0 ? `${hours} saat` : '', days === 0 && (minutes > 0 || hours === 0) ? `${minutes} dakika` : ''].filter(part => part !== '').join(' '),
}

export const usageWords = (): UsageWords => pick({ en: EN, tr: TR })

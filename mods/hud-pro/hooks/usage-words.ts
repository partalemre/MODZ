import { pick } from './lang'

// The Usage pane's pace section, its notices above the prompt and the cost's label, in English and Turkish.
// Numbers, times and window names arrive already formatted.


type UsageWords = {
  rate: (window: string, percent: string, rate: string) => string
  // The verdict under the allowance: it lasts to its refill, it runs out first, or it is used up.
  lasts: (window: string, reset: string) => string
  lastsAlways: (window: string) => string
  fills: (window: string, time: string, reset: string) => string
  fillsAlways: (window: string, time: string) => string
  usedUp: (window: string, reset: string) => string
  tooFew: (count: number, needed: number, minutes: number) => string
  tooShort: (minutes: number) => string
  weekNew: (percent: string) => string
  lastTurn: (share: string, window: string) => string
  before: (shares: string) => string
  sharesNote: string
  noTurns: string
}

const EN: UsageWords = {
  rate: (window, percent, rate) => `${window} ${percent} used · rising ${rate} an hour`,
  lasts: (window, reset) => `At this pace the ${window} lasts until it refills (${reset})`,
  lastsAlways: window => `At this pace the ${window} lasts`,
  fills: (window, time, reset) => `At this pace the ${window} runs out around ${time}, before it refills (${reset})`,
  fillsAlways: (window, time) => `At this pace the ${window} runs out around ${time}`,
  usedUp: (window, reset) => `The ${window} is used up; it refills ${reset}`,
  tooFew: (count, needed, minutes) => `Not enough measurements to tell the pace yet: ${count} of ${needed}, over at least ${minutes} min. It shows after a few turns.`,
  tooShort: minutes => `The measurements so far span less than ${minutes} min, too short to tell the pace. It shows once they span ${minutes} min.`,
  weekNew: percent => `The week has only just begun; its pace shows once ${percent} of it has passed.`,
  lastTurn: (share, window) => `Last turn used ${share} of the ${window}`,
  before: shares => `Turns before, newest first: ${shares}`,
  sharesNote: 'A share is how much of the allowance went while the turn ran; your other chats on the account count too.',
  noTurns: 'How much each turn used shows here once a turn ends.',
}

const TR: UsageWords = {
  rate: (window, percent, rate) => `${window} ${percent} kullanıldı · saatte ${rate} artıyor`,
  lasts: (window, reset) => `Bu hızla ${window} yenilenene kadar yetiyor (${reset})`,
  lastsAlways: window => `Bu hızla ${window} yetiyor`,
  fills: (window, time, reset) => `Bu hızla ${window} yetmeyecek: yaklaşık ${time} biter (yenilenme ${reset})`,
  fillsAlways: (window, time) => `Bu hızla ${window} yetmeyecek: yaklaşık ${time} biter`,
  usedUp: (window, reset) => `${window.charAt(0).toLocaleUpperCase('tr')}${window.slice(1)} doldu; yenilenme ${reset}`,
  tooFew: (count, needed, minutes) => `Hızı söylemek için ölçüm az: ${needed} ölçümden ${count}, en az ${minutes} dk içinde. Birkaç turdan sonra görünür.`,
  tooShort: minutes => `Ölçümler henüz ${minutes} dakikayı bulmadı; hız için kısa. Ölçümler ${minutes} dakikayı geçince görünür.`,
  weekNew: percent => `Hafta yeni başladı; hızı, haftanın ${percent} kadarı geçince görünür.`,
  lastTurn: (share, window) => `Son tur ${window}tan ${share} kullandı`,
  before: shares => `Önceki turlar, yeniden eskiye: ${shares}`,
  sharesNote: 'Pay, tur sürerken kullanım hakkından ne kadar gittiğidir; hesaptaki öbür sohbetlerin de sayılır.',
  noTurns: 'Bir tur bitince her turun ne kadar kullandığı burada görünür.',
}

export const usageWords = (): UsageWords => pick({ en: EN, tr: TR })

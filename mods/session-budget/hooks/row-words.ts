import { pick } from './lang'

// The words of this mod's two rows on the Usage view (section.ts): the budget and the helper-agent brake, each a name,
// its state, what it is for, and the commands that change it with what each does. Commands stay as typed.

type Command = { text: string; says: string }

type RowWords = {
  budget: string
  brake: string
  none: string
  off: string
  budgetHint: string
  modOffHint: string
  brakeOn: (at: number, isWeekly: boolean) => string
  brakeHint: (isWeekly: boolean) => string
  setCommands: Command[]
  changeCommands: Command[]
  turnOn: Command[]
  brakeOnCommands: (higher: number) => Command[]
  brakeOffCommands: (at: number) => Command[]
}

const EN: RowWords = {
  budget: 'Budget',
  brake: 'Helper-agent brake',
  none: 'none',
  off: 'off',
  budgetHint: 'A spending cap on this chat: once it is used up, it asks before your next message goes.',
  modOffHint: 'The budget warning, its question and the helper-agent brake are all off.',
  brakeOn: (at, isWeekly) => (isWeekly ? `on · asks at ${at}% of the weekly allowance` : `on · asks at ${at}%`),
  brakeHint: isWeekly => `Asks before a helper agent starts once the ${isWeekly ? 'weekly' : '5-hour'} allowance is nearly used up.`,
  setCommands: [
    { text: '/budget 20%', says: 'Set aside 20 points of the 5-hour allowance (the weekly one where there is none)' },
    { text: '/budget $5', says: 'Set aside $5 (on a subscription, an estimate at list prices)' },
  ],
  changeCommands: [
    { text: '/budget 20%', says: 'Change the budget' },
    { text: '/budget off', says: 'Remove the budget' },
  ],
  turnOn: [{ text: '/session-budget on', says: 'Turn the budget warning and the brake back on' }],
  brakeOnCommands: higher => [
    { text: `/budget brake ${higher}`, says: `Ask later, at ${higher}%` },
    { text: '/budget brake off', says: 'Turn the brake off' },
  ],
  brakeOffCommands: at => [{ text: `/budget brake ${at}`, says: `Turn the brake on: it asks at ${at}%` }],
}

const TR: RowWords = {
  budget: 'Bütçe',
  brake: 'Yardımcı ajan freni',
  none: 'yok',
  off: 'kapalı',
  budgetHint: 'Bu sohbete bir harcama sınırı koyar; dolunca sonraki mesajından önce sorar.',
  modOffHint: 'Bütçe uyarısı, devam sorusu ve yardımcı ajan freni kapalı.',
  brakeOn: (at, isWeekly) => (isWeekly ? `açık · haftalık hak %${at} dolunca sorar` : `açık · %${at} dolunca sorar`),
  brakeHint: isWeekly => `${isWeekly ? 'Haftalık' : '5 saatlik'} kullanım hakkı dolmak üzereyken bir yardımcı ajan başlamadan önce sorar.`,
  setCommands: [
    { text: '/budget 20%', says: '5 saatlik kullanım hakkından 20 puan ayır (5 saatlik hak yoksa haftalıktan)' },
    { text: '/budget $5', says: '5 dolar ayır (abonelikte liste fiyatıyla bir tahmin)' },
  ],
  changeCommands: [
    { text: '/budget 20%', says: 'Bütçeyi değiştir' },
    { text: '/budget off', says: 'Bütçeyi kaldır' },
  ],
  turnOn: [{ text: '/session-budget on', says: 'Bütçe uyarısını ve freni yeniden aç' }],
  brakeOnCommands: higher => [
    { text: `/budget brake ${higher}`, says: `Daha geç, %${higher} dolunca sorsun` },
    { text: '/budget brake off', says: 'Freni kapat' },
  ],
  brakeOffCommands: at => [{ text: `/budget brake ${at}`, says: `Freni aç: %${at} dolunca sorar` }],
}

export const rowWords = (): RowWords => pick({ en: EN, tr: TR })

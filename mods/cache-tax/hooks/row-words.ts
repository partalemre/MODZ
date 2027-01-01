// The words of this mod's row on the Usage view (section.ts): how long the chat stays kept ready, its state, what it is for, its
// details and the commands that change it with what each does. Commands stay as typed.

import { pick } from './lang'

type Command = { text: string; says: string }

const EN = {
  name: 'Cheap to continue',
  noAnswer: 'no answer yet',
  restarted: 'summarized · waiting for a turn',
  ready: (left: string): string => `for ${left} more`,
  notReady: (ago: string): string => `no longer · for ${ago}`,
  ifPaused: (usd: string): string => `After a break, reading it all again costs ${usd}`,
  nextReads: (usd: string): string => `Your next message reads it all again: ${usd}`,
  hint: 'Claude keeps the chat ready for an hour after each answer, so a message sent within it costs little. After a longer break it reads the whole chat again, and that message costs more.',
  model: 'model',
  keepReady: 'keep ready for longer (/keepwarm)',
  rereadLabel: 'read again in full',
  rereads: (count: number, paid: string): string => `${count} ${count === 1 ? 'time' : 'times'}, ${paid}`,
  keepOff: 'off',
  waiting: 'waiting for the first answer',
  always: ' (always on)',
  evenCap: (most: number): string => `, though one stretch of keeping it ready for longer stops after ${most}`,
  guard: { warn: 'only warns', refuse: 'holds a costly message once', floor: (usd: string): string => `holds a message of ${usd} or more once` },
  keepOn: [{ text: '/keepwarm', says: 'Keep the chat ready for 6 hours with small refreshes' }] as Command[],
  keepStop: [{ text: '/keepwarm off', says: 'Stop keeping it ready' }] as Command[],
  toRefuse: [{ text: '/cache-tax guard refuse', says: 'Hold a costly message once before it goes' }] as Command[],
  toWarn: [{ text: '/cache-tax guard warn', says: 'Only warn, never hold a message' }] as Command[],
}

const TR: typeof EN = {
  name: 'Ucuz devam süresi',
  noAnswer: 'henüz yanıt yok',
  restarted: 'özetlendi · ilk tur bekleniyor',
  ready: left => `${left} daha`,
  notReady: ago => `doldu · ${ago} önce`,
  ifPaused: usd => `Ara verirsen baştan okumak ${usd}`,
  nextReads: usd => `Sonraki mesaj sohbeti baştan okur: ${usd}`,
  hint: 'Claude her yanıttan sonra sohbeti bir saat hazır tutar; bu süre içinde yazdığın mesaj ucuza gelir. Ara uzarsa sohbeti baştan okur ve o mesaj daha pahalı olur.',
  model: 'model',
  keepReady: 'uzun süre hazır tutma (/keepwarm)',
  rereadLabel: 'baştan okundu',
  rereads: (count, paid) => `${count} kez, ${paid}`,
  keepOff: 'kapalı',
  waiting: 'ilk yanıt bekleniyor',
  always: ' (hep açık)',
  evenCap: most => `, ama uzun süre hazır tutma bir seferde en çok ${most} tazeleme yapar`,
  guard: { warn: 'yalnızca uyarır', refuse: 'pahalı mesajı bir kez bekletir', floor: usd => `${usd} ve üstündeki mesajı bir kez bekletir` },
  keepOn: [{ text: '/keepwarm', says: 'Sohbeti küçük tazelemelerle 6 saat hazır tut' }],
  keepStop: [{ text: '/keepwarm off', says: 'Hazır tutmayı durdur' }],
  toRefuse: [{ text: '/cache-tax guard refuse', says: 'Pahalı mesajı göndermeden önce bir kez beklet' }],
  toWarn: [{ text: '/cache-tax guard warn', says: 'Yalnızca uyar, hiç bekletme' }],
}

export const rowWords = (): typeof EN => pick({ en: EN, tr: TR })

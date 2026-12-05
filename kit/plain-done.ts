// MODZ kit — a plain sentence (plain.ts) said of work that is over: "dosyasını okuyor" becomes "dosyasını okudu",
// "Reading the file" becomes "Read the file". A finished step said in the present ("okuyor ✓") read as a
// contradiction to the owner. The verbs are a closed table, not a suffix rule: both languages' verbs are irregular
// ("kaydediyor" → "kaydetti", "running" → "ran"), and a word the table does not know is left as it is.
import type { Lang } from './lang'

// Every verb the plain sentences use (a test walks them all), present → past.
const TR: Readonly<Record<string, string>> = {
  alıyor: 'aldı', arıyor: 'aradı', ayarlıyor: 'ayarladı', açıyor: 'açtı', bakıyor: 'baktı', bağlanıyor: 'bağlandı',
  başlatıyor: 'başlattı', başlıyor: 'başladı', bekliyor: 'bekledi', birleştiriyor: 'birleştirdi', denetliyor: 'denetledi',
  derliyor: 'derledi', değiştiriyor: 'değiştirdi', durduruyor: 'durdurdu', döndürüyor: 'döndürdü', düzeltiyor: 'düzeltti',
  düzenliyor: 'düzenledi', düşünüyor: 'düşündü', ediyor: 'etti', getiriyor: 'getirdi', geçiyor: 'geçti', gönderiyor: 'gönderdi',
  güncelliyor: 'güncelledi', inceliyor: 'inceledi', indiriyor: 'indirdi', işliyor: 'işledi', kaldırıyor: 'kaldırdı', artırıyor: 'artırdı', üretiyor: 'üretti', kapatıyor: 'kapattı', bırakıyor: 'bıraktı', boyutlandırıyor: 'boyutlandırdı', dönüştürüyor: 'dönüştürdü',
  karşılaştırıyor: 'karşılaştırdı', kaydediyor: 'kaydetti', kopyalıyor: 'kopyaladı', koyuyor: 'koydu', kullanıyor: 'kullandı',
  kuruyor: 'kurdu', listeliyor: 'listeledi', okuyor: 'okudu', onaylıyor: 'onayladı', istiyor: 'istedi', işaretliyor: 'işaretledi', duruyor: 'kaldı', oluşturuyor: 'oluşturdu', paketliyor: 'paketledi', sayıyor: 'saydı',
  seçiyor: 'seçti', siliyor: 'sildi', sorguluyor: 'sorguladı', soruyor: 'sordu', sunuyor: 'sundu', taşıyor: 'taşıdı',
  temizliyor: 'temizledi', tıklıyor: 'tıkladı', veriyor: 'verdi', yapıyor: 'yaptı', yayımlıyor: 'yayımladı', yazdırıyor: 'yazdırdı',
  yazıyor: 'yazdı', yönetiyor: 'yönetti', yüklüyor: 'yükledi', çalıştırıyor: 'çalıştırdı', çalışıyor: 'çalıştı', çekiyor: 'çekti',
}

const EN: Readonly<Record<string, string>> = {
  asking: 'asked', bringing: 'brought', building: 'built', changing: 'changed', checking: 'checked', clearing: 'cleared',
  clicking: 'clicked', converting: 'converted', generating: 'generated', raising: 'raised', calling: 'called', carrying: 'carried', closing: 'closed', reopening: 'reopened', approving: 'approved', marking: 'marked', hunting: 'hunted', forgetting: 'forgot', resizing: 'resized', comparing: 'compared', connecting: 'connected', copying: 'copied', counting: 'counted', deleting: 'deleted',
  downloading: 'downloaded', driving: 'drove', fetching: 'fetched', finding: 'found', handing: 'handed', installing: 'installed',
  joining: 'joined', listing: 'listed', loading: 'loaded', looking: 'looked', making: 'made', merging: 'merged', moving: 'moved',
  naming: 'named', opening: 'opened', overwriting: 'overwrote', packing: 'packed', picking: 'picked', printing: 'printed',
  processing: 'processed', publishing: 'published', putting: 'put', querying: 'queried', reading: 'read', removing: 'removed',
  renaming: 'renamed', running: 'ran', saving: 'saved', searching: 'searched', sending: 'sent', setting: 'set', showing: 'showed',
  starting: 'started', stopping: 'stopped', switching: 'switched', taking: 'took', thinking: 'thought', throwing: 'threw',
  tidying: 'tidied', typing: 'typed', undoing: 'undid', updating: 'updated', using: 'used', waiting: 'waited', working: 'worked',
  writing: 'wrote',
}

// A verb opens an English sentence, or a clause after one of these; elsewhere an -ing word is a name's ("a command
// running in the background").
// A verb is a whole word: "okuyor.txt dosyasını okuyor" keeps the file's name.
const EN_LEAD = /(^|, then |\bor |\band )([A-Za-z]+ing)(?=$|[\s,)])/g
const TR_VERB = /(?<![\p{L}\p{N}._/-])[\p{L}]+yor(?=$|[\s,)])/gu
// What the sentence names (a quoted search, the name after a colon, up to the next joined step) is never a verb.
const NAMED = /(“[^”]*”|"[^"]*"|: .*?(?=, then |, sonra |$))/

const withCase = (word: string, past: string): string => (word[0] === word[0]?.toUpperCase() ? past[0]?.toUpperCase() + past.slice(1) : past)

// A state said in brackets after the verb ("(kaydedilmemiş değişiklikler silinir)") is over too once the work is.
const STATES: Readonly<Record<Lang, readonly [RegExp, string]>> = { tr: [/\bsilinir\)/g, 'silindi)'], en: [/\bare lost\)/g, 'were lost)'] }

function pastOfPart(text: string, lang: Lang): string {
  const [state, past] = STATES[lang]
  if (lang === 'tr') return text.replace(TR_VERB, word => TR[word.toLocaleLowerCase('tr')] === undefined ? word : withCase(word, TR[word.toLocaleLowerCase('tr')] as string)).replace(state, past)

  return text.replace(state, past).replace(EN_LEAD, (all, lead: string, word: string) => {
    const past = EN[word.toLowerCase()]

    return past === undefined ? all : lead + withCase(word, past)
  })
}

/**
 * A plain sentence of work under way, said as done.
 *
 * @example doneOf('Bir dosyayı okuyor: a.ts', 'tr') // "Bir dosyayı okudu: a.ts"
 */
export function doneOf(sentence: string, lang: Lang): string {
  const at = sentence.search(NAMED)
  if (at < 0) return pastOfPart(sentence, lang)
  const named = NAMED.exec(sentence.slice(at))?.[0] ?? ''

  return pastOfPart(sentence.slice(0, at), lang) + named + doneOf(sentence.slice(at + named.length), lang)
}

/** Whether the table knows the verb: for the test that walks every sentence. */
export const knowsVerb = (word: string, lang: Lang): boolean => (lang === 'tr' ? TR : EN)[word.toLocaleLowerCase(lang)] !== undefined

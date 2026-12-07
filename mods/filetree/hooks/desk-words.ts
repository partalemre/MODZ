import { pick } from './lang'
import { count } from './words'

// The desktop Files page's own words (desk-lists.tsx, desk-status.tsx), in plain language (DESIGN.md §10).
const files = (n: number): string => count(n, 'file', 'files')

const EN = {
  onBranch: (branch: string) => `Line of work (branch): ${branch}`,
  unsaved: (n: number) => `${files(n)} changed and not saved yet`,
  allSaved: 'everything is saved',
  noRepo: 'This folder has no version history (git), so changes are not tracked.',
  touchedTitle: 'Touched by Claude this turn',
  touchedNone: 'Claude has not touched a file this turn yet.',
  changedTitle: 'Changed since the last saved version',
  // `cut`: how many are listed when fewer than all.
  foundTitle: (n: string, cut: number | null) => `Found · ${n} files${cut === null ? '' : `, the first ${cut} shown`}`,
  hiddenFound: (n: string) => `${n} more in hidden files and folders, which are off:`,
  foundNone: 'No file matches.',
  treeTitle: 'All files',
  hiddenShown: 'hidden files and folders shown',
  hiddenHidden: 'hidden files and folders (.git, .claude…) not shown',
  moreRows: (n: number) => `${n} more rows: use Find a file`,
  moreRowsFound: (n: number) => `${n} more rows`,
  did: { read: 'read', edit: 'changed', commit: 'saved' },
  rowChanged: 'changed',
  rowNew: 'new',
  rowGone: 'deleted',
  dirChanged: (n: number) => `${n} changed`,
  doing: { read: 'reading', edit: 'changing', commit: 'saving' },
  // What reading files cost the chat's memory, explained, never a bare number (DESIGN.md §10.3).
  readsThisTurn: (n: string) => `Files read this turn took ${n} word pieces (tokens) of the chat's memory`,
  readsSession: (n: string) => `${n} this session`,
  tokens: (n: string) => `${n} tokens`,
}

type DeskWords = typeof EN

const TR: DeskWords = {
  onBranch: branch => `Çalışma dalı (branch): ${branch}`,
  unsaved: n => `${n} dosya değişti, henüz kaydedilmedi`,
  allSaved: 'hepsi kayıtlı',
  noRepo: 'Bu klasörde sürüm geçmişi (git) yok, değişiklikler izlenmiyor.',
  touchedTitle: "Claude'un bu turda dokundukları",
  touchedNone: 'Claude bu turda henüz bir dosyaya dokunmadı.',
  changedTitle: 'Son kayıttan beri değişenler',
  foundTitle: (n, cut) => `Bulunanlar · ${n} dosya${cut === null ? '' : `, ilk ${cut} gösteriliyor`}`,
  hiddenFound: n => `${n} eşleşme daha gizli dosya ve klasörlerde, onlar kapalı:`,
  foundNone: 'Eşleşen dosya yok.',
  treeTitle: 'Tüm dosyalar',
  hiddenShown: 'gizli dosya ve klasörler gösteriliyor',
  hiddenHidden: 'gizli dosya ve klasörler (.git, .claude…) gösterilmiyor',
  moreRows: n => `${n} satır daha: "Dosya bul"u kullan`,
  moreRowsFound: n => `${n} satır daha`,
  did: { read: 'okudu', edit: 'değiştirdi', commit: 'kaydetti' },
  rowChanged: 'değişti',
  rowNew: 'yeni',
  rowGone: 'silindi',
  dirChanged: n => `${n} değişti`,
  doing: { read: 'okuyor', edit: 'değiştiriyor', commit: 'kaydediyor' },
  readsThisTurn: n => `Bu turda okunan dosyalar sohbetin hafızasında ${n} kelime parçası (token) yer tuttu`,
  readsSession: n => `oturumun tamamında ${n}`,
  tokens: n => `${n} token`,
}

export const deskWords = (): DeskWords => pick({ en: EN, tr: TR })

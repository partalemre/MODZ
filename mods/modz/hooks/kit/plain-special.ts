// MODZ kit — the cases of a shell command a table cannot tell apart, because a flag or a second word changes what
// it does to the person's work (`git branch -D`, `gh pr review --approve`, `rm -r`). One rule gives both what the
// step says (plain-shell.ts) and its kind (plain-kind.ts), so the sentence and the icon cannot disagree.
import type { Kind } from './plain-kind'
import { base, isFlag } from './plain-scan'
import type { Call } from './plain-scan'
import { DISCARD, UNSTAGE, own } from './plain-words'
import type { Entry } from './plain-words'

/** What the special cases say. */
export const SHELL = {
  newBranch: ['Starting a new line of work (branch)[: {x}]', 'Yeni bir çalışma dalı (branch) açıyor[: {x}]'],
  hardReset: ['Throwing away the changes not saved yet', 'Henüz kaydedilmemiş değişiklikleri siliyor'],
  hardResetBack: ['Throwing away the changes not saved yet and the last saved version(s)', 'Henüz kaydedilmemiş değişiklikleri ve son kaydedilmiş sürüm(ler)i siliyor'],
  discard: DISCARD,
  unstage: UNSTAGE,
  undoCommit: ['Taking back the last saved version, keeping its changes', 'Son kaydı geri alıyor, değişiklikler duruyor'],
  dropStash: ['Throwing away the changes that were set aside', 'Kenara konmuş değişiklikleri siliyor'],
  stashBack: ['Bringing back the changes set aside', 'Kenara konan değişiklikleri geri getiriyor'],
  stashList: ['Looking at the changes set aside', 'Kenara konan değişikliklere bakıyor'],
  deleteBranch: ['Deleting a line of work (branch)[: {x}]', 'Bir çalışma dalını (branch) siliyor[: {x}]'],
  renameBranch: ['Renaming a line of work (branch)', 'Bir çalışma dalının (branch) adını değiştiriyor'],
  deleteRemoteBranch: ['Deleting a line of work (branch) from the shared copy[: {x}]', 'Ortak kopyadan bir çalışma dalını (branch) siliyor[: {x}]'],
  forcePush: ['Overwriting the shared copy with its own versions', 'Ortak kopyanın üzerine kendi kayıtlarını yazıyor'],
  deleteTag: ['Deleting a version’s name (tag)[: {x}]', 'Bir sürümün adını (tag) siliyor[: {x}]'],
  listTags: ['Looking at the names of saved versions (tags)', 'Kaydedilmiş sürümlerin adlarına (tag) bakıyor'],
  cleanDry: ['Looking at which unsaved files would be deleted', 'Hangi kaydedilmemiş dosyaların silineceğine bakıyor'],
  gitRm: ['Deleting a file from the project[: {x}]', 'Projeden bir dosyayı siliyor[: {x}]'],
  untrack: ['Stopping keeping a file’s history[: {x}]', 'Bir dosyanın geçmişini tutmayı bırakıyor[: {x}]'],
  worktreeAdd: ['Making a separate copy of the project to work in', 'Çalışmak için projenin ayrı bir kopyasını açıyor'],
  worktreeRemove: ['Deleting a separate copy of the project[: {x}]', 'Projenin ayrı bir çalışma kopyasını siliyor[: {x}]'],
  worktreeList: ['Looking at the separate copies of the project', 'Projenin ayrı çalışma kopyalarına bakıyor'],
  worktreePrune: ['Forgetting separate copies that are gone', 'Artık olmayan çalışma kopyalarının kaydını temizliyor'],
  prCreate: ['Opening a change request (PR) on GitHub', 'GitHub’da bir değişiklik isteği (PR) açıyor'],
  prMerge: ['Merging a change request (PR) into the main code', 'Bir değişiklik isteğini (PR) ana koda birleştiriyor'],
  prClose: ['Closing a change request (PR)', 'Bir değişiklik isteğini (PR) kapatıyor'],
  prReopen: ['Reopening a change request (PR)', 'Bir değişiklik isteğini (PR) yeniden açıyor'],
  prComment: ['Writing a comment on a change request (PR)', 'Bir değişiklik isteğine (PR) yorum yazıyor'],
  prReview: ['Writing a review of a change request (PR)', 'Bir değişiklik isteğine (PR) görüş yazıyor'],
  prApprove: ['Approving a change request (PR)', 'Bir değişiklik isteğini (PR) onaylıyor'],
  prRequestChanges: ['Asking for changes to a change request (PR)', 'Bir değişiklik isteğinden (PR) düzeltme istiyor'],
  prEdit: ['Changing a change request’s (PR’s) details', 'Bir değişiklik isteğinin (PR) bilgilerini değiştiriyor'],
  prCheckout: ['Switching to a change request’s (PR’s) code', 'Bir değişiklik isteğinin (PR) koduna geçiyor'],
  prChecks: ['Checking a change request’s (PR’s) automatic checks', 'Bir değişiklik isteğinin (PR) otomatik kontrollerine bakıyor'],
  prDiff: ['Looking over a change request’s (PR’s) changes', 'Bir değişiklik isteğindeki (PR) değişiklikleri inceliyor'],
  prReady: ['Marking a change request (PR) ready for review', 'Bir değişiklik isteğini (PR) incelemeye hazır diye işaretliyor'],
  issueCreate: ['Opening a new note (issue) on GitHub', 'GitHub’da yeni bir kayıt (issue) açıyor'],
  issueClose: ['Closing a note (issue) on GitHub', 'GitHub’daki bir kaydı (issue) kapatıyor'],
  issueComment: ['Writing a comment on a note (issue)', 'Bir kayda (issue) yorum yazıyor'],
  runWatch: ['Waiting for GitHub’s automatic checks to finish', 'GitHub’daki otomatik kontrollerin bitmesini bekliyor'],
  runRerun: ['Starting GitHub’s automatic checks again', 'GitHub’daki otomatik kontrolleri yeniden başlatıyor'],
  releaseCreate: ['Publishing a new version on GitHub', 'GitHub’da yeni bir sürüm yayımlıyor'],
  releaseDelete: ['Deleting a published version on GitHub', 'GitHub’da yayımlanmış bir sürümü siliyor'],
  repoCreate: ['Making a new project on GitHub', 'GitHub’da yeni bir proje oluşturuyor'],
  repoDelete: ['Deleting a project on GitHub', 'GitHub’daki bir projeyi siliyor'],
  repoClone: ['Downloading a project', 'Bir projeyi indiriyor'],
  apiChange: ['Changing something on GitHub', 'GitHub’da bir şeyi değiştiriyor'],
  apiDelete: ['Deleting something on GitHub', 'GitHub’da bir şeyi siliyor'],
  dockerPrune: ['Deleting the containers and images not in use', 'Kullanılmayan kapsayıcıları ve kalıpları siliyor'],
  remoteSet: ['Setting where the shared copy lives', 'Ortak kopyanın adresini ayarlıyor'],
  remoteDrop: ['Forgetting where a shared copy lives', 'Bir ortak kopyanın adresini kaldırıyor'],
  abortMerge: ['Calling off the merge or rebase it had started', 'Yarım kalan birleştirme ya da taşıma işini geri alıyor'],
  continueMerge: ['Carrying on with the merge or rebase it had started', 'Yarım kalan birleştirme ya da taşıma işine devam ediyor'],
  ghWork: ['Working with GitHub', 'GitHub ile çalışıyor'],
  claudeInstall: ['Installing or updating Claude Code itself', 'Claude Code’un kendisini kuruyor ya da güncelliyor'],
  localFetch: ['Asking a program on this computer[: {x}]', 'Bu bilgisayardaki bir programa soruyor[: {x}]'],
  runFetched: ['Running a script downloaded from the internet[: {x}]', 'İnternetten indirdiği bir betiği çalıştırıyor[: {x}]'],
  deleteFolder: ['Deleting a folder and everything in it[: {x}]', 'Bir klasörü içindekilerle birlikte siliyor[: {x}]'],
  findDelete: ['Finding files and deleting them', 'Dosyaları bulup siliyor'],
  editInPlace: ['Changing a file by a rule[: {x}]', 'Bir dosyayı kurala göre değiştiriyor[: {x}]'],
  writeFile: ['Writing into a file[: {x}]', 'Bir dosyaya yazıyor[: {x}]'],
  inlineScript: ['Running a short script it just wrote', 'O an yazdığı kısa bir betiği çalıştırıyor'],
  ownScript: ['Running the project’s own script[: {x}]', 'Projenin kendi betiğini çalıştırıyor[: {x}]'],
  fetchedTool: ['Running the “{x}” tool', '“{x}” aracını çalıştırıyor'],
  unknown: ['Running the “{x}” command', '“{x}” komutunu çalıştırıyor'],
  any: ['Running a terminal command', 'Bir terminal komutu çalıştırıyor'],
  then: [', then ', ', sonra '],
  more: [' (+{x} more)', ' (+{x} adım daha)'],
} as const satisfies Record<string, Entry>

export type Said = Exclude<keyof typeof SHELL, 'then' | 'more' | 'any' | 'unknown' | 'ownScript' | 'fetchedTool' | 'inlineScript'>
/** What a special case says (none: the table's own sentence stands), its kind, and the name it gives. */
export type Special = { say?: Said; kind: Kind; x?: string }
type Act = readonly [say: Said, kind: Kind]

// `git stash pop`, `git worktree remove x`: the verb and the word after it.
const GIT_ACTS: Readonly<Record<string, Act>> = {
  'stash pop': ['stashBack', 'save'], 'stash apply': ['stashBack', 'save'], 'stash drop': ['dropStash', 'delete'], 'stash clear': ['dropStash', 'delete'],
  'stash list': ['stashList', 'read'], 'stash show': ['stashList', 'read'],
  'remote add': ['remoteSet', 'save'], 'remote set-url': ['remoteSet', 'save'], 'remote remove': ['remoteDrop', 'save'], 'remote rm': ['remoteDrop', 'save'],
  'worktree add': ['worktreeAdd', 'save'], 'worktree remove': ['worktreeRemove', 'delete'], 'worktree list': ['worktreeList', 'read'], 'worktree prune': ['worktreePrune', 'save'],
}
const GH_ACTS: Readonly<Record<string, Act>> = {
  'pr create': ['prCreate', 'github'], 'pr merge': ['prMerge', 'github'], 'pr close': ['prClose', 'github'], 'pr reopen': ['prReopen', 'github'],
  'pr comment': ['prComment', 'github'], 'pr review': ['prReview', 'github'], 'pr edit': ['prEdit', 'github'], 'pr checkout': ['prCheckout', 'github'],
  'pr checks': ['prChecks', 'github'], 'pr diff': ['prDiff', 'github'], 'pr ready': ['prReady', 'github'],
  'issue create': ['issueCreate', 'github'], 'issue close': ['issueClose', 'github'], 'issue comment': ['issueComment', 'github'],
  'run watch': ['runWatch', 'github'], 'run rerun': ['runRerun', 'github'],
  'release create': ['releaseCreate', 'github'], 'release delete': ['releaseDelete', 'delete'],
  'repo create': ['repoCreate', 'github'], 'repo delete': ['repoDelete', 'delete'], 'repo clone': ['repoClone', 'github'],
}
// Work that can stop half way for a person to settle (`git merge --abort`).
const STOPPED = new Set(['merge', 'rebase', 'cherry-pick', 'revert', 'am'])
// What gh's nouns do when the verb is only a look; any other verb of theirs changes something on GitHub.
const GH_NOUNS = new Set(['pr', 'issue', 'run', 'workflow', 'release', 'repo'])
const GH_LOOKS = new Set(['', 'list', 'view', 'status', 'checks', 'diff'])
// Commands whose output into a file is the work ("Writing into a file"); tee's file is set by the pipe (plain-kind.ts).
export const WRITERS = new Set(['echo', 'printf', 'cat', 'tee'])
// An address on this computer (`localhost:3000/health`, `http://127.0.0.1:8080`): not the internet.
const LOCAL = /^(?:https?:\/\/)?((?:localhost|127(?:\.\d+){3}|0\.0\.0\.0|\[::1\])(?::\d+)?)(?:[/?#]|$)/i

type Look = { verb: string; plain: string[]; has: (...flags: string[]) => boolean; letter: (letter: string) => boolean }

const lookOf = (args: string[]): Look => ({
  verb: args[0] ?? '',
  plain: args.filter(arg => arg !== '' && !isFlag(arg)),
  has: (...flags) => args.some(arg => flags.includes(arg)),
  // A letter among short options run together: `-rf` has `r`.
  letter: letter => args.some(arg => /^-[a-zA-Z]+$/.test(arg) && arg.includes(letter)),
})
const fileOf = (plain: string[]): string => base(plain.filter(arg => !/^\d+$/.test(arg)).at(-1) ?? '')

function gitSpecial({ verb, plain, has, letter }: Look): Special | null {
  const act = own(GIT_ACTS, `${verb} ${plain[1] ?? ''}`)
  if (act !== undefined) return { say: act[0], kind: act[1], x: base(plain[2] ?? '') }
  if ((verb === 'checkout' || verb === 'switch') && has('-b', '-B', '-c', '-C')) return { say: 'newBranch', kind: 'save', x: plain[1] ?? '' }
  if (STOPPED.has(verb) && has('--abort', '--quit')) return { say: 'abortMerge', kind: 'save' }
  if (STOPPED.has(verb) && has('--continue', '--skip')) return { say: 'continueMerge', kind: 'save' }
  // `git reset --hard HEAD~1` (or any other version) also drops the saved versions after it; bare or HEAD keeps them.
  const isBack = plain[1] !== undefined && plain[1] !== 'HEAD'
  if (verb === 'reset' && has('--hard', '--merge', '--keep')) return { say: isBack ? 'hardResetBack' : 'hardReset', kind: 'delete' }
  if (verb === 'reset' && (has('--soft') || plain.some(arg => /^HEAD[~^]/.test(arg)))) return { say: 'undoCommit', kind: 'save' }
  if ((verb === 'checkout' && has('--', '.', '-f', '--force')) || (verb === 'restore' && !has('--staged', '-S'))) return { say: 'discard', kind: 'delete' }
  if (verb === 'restore') return { say: 'unstage', kind: 'save' }
  if (verb === 'clean') return has('--dry-run') || letter('n') ? { say: 'cleanDry', kind: 'read' } : { kind: 'delete' }
  if (verb === 'branch' && (has('--delete') || letter('d') || letter('D'))) return { say: 'deleteBranch', kind: 'delete', x: plain[1] ?? '' }
  if (verb === 'branch' && (has('--move') || letter('m') || letter('M'))) return { say: 'renameBranch', kind: 'save' }
  if (verb === 'push' && (has('--delete', '-d') || plain.slice(2).some(arg => arg.startsWith(':')))) return { say: 'deleteRemoteBranch', kind: 'delete', x: (plain.at(-1) ?? '').replace(/^:/, '') }
  if (verb === 'push' && (has('--force', '--force-with-lease') || letter('f'))) return { say: 'forcePush', kind: 'save' }
  if (verb === 'tag' && has('-d', '--delete')) return { say: 'deleteTag', kind: 'delete', x: plain[1] ?? '' }
  if (verb === 'tag' && (plain.length === 1 || has('-l', '--list'))) return { say: 'listTags', kind: 'read' }
  if (verb === 'rm' && has('--cached')) return { say: 'untrack', kind: 'save', x: fileOf(plain.slice(1)) }

  return verb === 'rm' ? { say: 'gitRm', kind: 'delete', x: fileOf(plain.slice(1)) } : null
}

// `gh api` only reads unless it is given another method, or fields to send (which make it a POST).
function apiSpecial(args: string[]): Special | null {
  const line = args.join(' ')
  const sends = /(^|\s)(-f|-F|--field|--raw-field|--input)(\s|=)/.test(line) ? 'POST' : 'GET'
  const method = (/(^|\s)(-X\s*|--method[=\s])(\w+)/.exec(line)?.[3] ?? sends).toUpperCase()
  if (method === 'DELETE') return { say: 'apiDelete', kind: 'delete' }

  return method === 'GET' ? null : { say: 'apiChange', kind: 'github' }
}

function ghSpecial(look: Look, args: string[]): Special | null {
  const isReview = look.verb === 'pr' && look.plain[1] === 'review'
  if (isReview && look.has('--approve', '-a')) return { say: 'prApprove', kind: 'github' }
  if (isReview && look.has('--request-changes', '-r')) return { say: 'prRequestChanges', kind: 'github' }
  if (look.verb === 'api') return apiSpecial(args)
  const act = own(GH_ACTS, `${look.verb} ${look.plain[1] ?? ''}`)
  if (act !== undefined) return { say: act[0], kind: act[1] }

  // `gh workflow run`, `gh issue edit`: not a look, so never said as one.
  return GH_NOUNS.has(look.verb) && !GH_LOOKS.has(look.plain[1] ?? '') ? { say: 'ghWork', kind: 'github' } : null
}

/** The special case a step is, or null when the tables say it right. */
export function specialOf(call: Call): Special | null {
  const name = base(call.name)
  const look = lookOf(call.args)
  if (call.fetched !== undefined) return { say: 'runFetched', kind: 'run', x: call.fetched }
  const local = name === 'curl' || name === 'wget' ? call.args.map(arg => LOCAL.exec(arg)?.[1]).find(Boolean) : undefined
  if (local !== undefined) return { say: 'localFetch', kind: 'read', x: local }
  if (name === 'git') return gitSpecial(look)
  if (name === 'gh') return ghSpecial(look, call.args)
  // `claude install 2.1.3` and `claude update` change Claude Code itself; `claude plugin install` adds a mod.
  if (name === 'claude' && (look.verb === 'install' || look.verb === 'update')) return { say: 'claudeInstall', kind: 'install' }
  if (name === 'rm' && (look.letter('r') || look.letter('R') || look.has('--recursive'))) return { say: 'deleteFolder', kind: 'delete', x: fileOf(look.plain) }
  if (name === 'docker' && look.plain.includes('prune')) return { say: 'dockerPrune', kind: 'delete' }
  if (name === 'docker' && (look.verb === 'rm' || look.verb === 'rmi')) return { kind: 'delete' }
  if (name === 'find' && look.has('-delete')) return { say: 'findDelete', kind: 'delete' }
  // `sed -i s/a/b/` fed its files by xargs names no file: its only word is the rule.
  if (name === 'sed' && call.args.some(arg => arg === '--in-place' || arg.startsWith('-i'))) return { say: 'editInPlace', kind: 'edit', x: look.plain.length > 1 ? fileOf(look.plain) : '' }

  return call.out !== '' && WRITERS.has(name) ? { say: 'writeFile', kind: 'edit', x: base(call.out) } : null
}

import { chipOf, optionsOf } from './card'
import { isTestPath, mask } from './detect'
import type { Secret } from './detect'
import { BLIND_PUSH, MISSING_FOLDER, UNKNOWN_FOLDER, UNSCANNED_PUSH, gitSteps } from './git'
import { pick } from './lang'
import { words } from './words'
import type { GuardPending } from '../types'

// What one scan found, and how the card and the denial messages say it.

// `token`: a finding that is one of this session's placeholders, `value` the real secret behind it.
export type Finding = Secret & { where: string; token?: string }
export type Found = { secrets: Finding[]; envFiles: string[]; path: string | null; command: string; notes?: string[] }

function relative(path: string, cwd: string): string {
  return cwd !== '' && path.startsWith(`${cwd}/`) ? path.slice(cwd.length + 1) : path
}

// A file write names the file in the card's title, so each finding says only its line.
function sourceOf(found: Found): GuardPending['source'] {
  if (found.path !== null) return 'write'

  const steps = gitSteps(found.command)
  if (steps.some(step => step.kind === 'commit' || step.kind === 'push')) return 'commit'

  return steps.length > 0 ? 'add' : 'write'
}

// Moving to .env rewrites the call itself only for a file write with no private key. A test file's keys are
// fixtures more often than not: Claude is asked to deal with them instead of the guard moving them unseen.
export const isMovable = (found: Found): boolean => found.path !== null && !isTestPath(found.path) && found.secrets.every(secret => secret.isMovable)

// A placeholder is shown as itself: not even the first characters of the value behind it.
const shownOf = (secret: Finding): string => secret.token ?? mask(secret.value)

export function pendingOf(found: Found, cwd: string): GuardPending {
  const where = (secret: Finding) => (found.path === null ? secret.where : words().line(secret.line))
  const atOf = (secret: Finding) => (found.path === null ? relative(secret.where, cwd) : `${relative(found.path, cwd)}:${secret.line}`)
  const secrets = [...found.secrets].sort((a, b) => a.line - b.line)

  return {
    subject: found.path === null ? found.command : relative(found.path, cwd),
    source: sourceOf(found),
    envFiles: found.envFiles,
    secrets: secrets.map(secret => ({ label: secret.label, chip: chipOf(secret.label), masked: shownOf(secret), where: where(secret), at: atOf(secret) })),
    options: optionsOf({ secretCount: found.secrets.length, isMovable: isMovable(found) }),
  }
}

export function summary(found: Found): string {
  return found.secrets.map(secret => `${secret.label} ${shownOf(secret)} (${secret.where})`).join(', ')
}

const exposed = (found: Found): string => summary(found) || found.envFiles.join(', ')

export const unattendedDeny = (found: Found): string =>
  `secret-guard blocked this call: it would expose ${exposed(found)}, and nobody can answer its question here, so nothing was moved. Keep secrets in .env (git-ignored) and read them from the environment, or leave this change to the main conversation.`

export const blockedDeny = (found: Found): string =>
  `The user blocked this call: it would expose ${exposed(found)}. Keep secrets in .env (git-ignored) and read them from the environment.`

export const moveYourselfDeny = (found: Found): string =>
  `The user chose to move ${summary(found)} into .env. Move each secret into the project's .env (git-ignored), reference it from the environment, then retry.`

// The folder's name is right here, unlike a missing folder's: only a push of its own can be scanned.
const unscannedPushDeny = (folder: string): string =>
  pick({
    en: `secret-guard blocked this git push: this same line makes (or may make) the folder it runs in (${folder}), so the files there could not be checked for secrets before they would leave the computer. Run the rest of the line without the push, then run git push as its own command: that push is scanned, with every commit not pushed yet.`,
    tr: `secret-guard bu git push'u durdurdu: çalıştığı klasörü (${folder}) bu satırın kendisi yapıyor (ya da yapıyor olabilir), bu yüzden oradaki dosyalar bilgisayardan çıkmadan önce sır için denetlenemedi. Satırın geri kalanını push olmadan çalıştır, sonra git push'u tek başına bir komut olarak çalıştır (git push as its own command): o push, henüz gönderilmemiş bütün commit'lerle birlikte taranır.`,
  })

const blindPushDeny = (): string =>
  pick({
    en: `secret-guard blocked this git push: a command earlier on this line (a script, a build, a copy or a download) writes files that this line then commits, and the scan reads the files before the line runs, so what it wrote could not be checked for secrets before it would leave the computer. Run the rest of the line without the push, then run git push as its own command: that push is scanned, with every commit not pushed yet.`,
    tr: `secret-guard bu git push'u durdurdu: bu satırda daha önce çalışan bir komut (bir betik, bir derleme, bir kopyalama ya da bir indirme) dosya yazıyor ve satır sonra onları commit'liyor. Tarama dosyaları satır çalışmadan önce okuduğu için yazılanlar bilgisayardan çıkmadan önce sır için denetlenemedi. Satırın geri kalanını push olmadan çalıştır, sonra git push'u tek başına bir komut olarak çalıştır (git push as its own command): o push, henüz gönderilmemiş bütün commit'lerle birlikte taranır.`,
  })

export function failedDeny(why: string): string {
  // Retrying the same line can't help here: only naming the folder can.
  const folder = why.split(UNKNOWN_FOLDER)[1]
  if (folder !== undefined) {
    return `secret-guard could not tell which folder this git command runs in (cd ${folder}), so it could not check it for secrets and blocked it. Run it again as git -C with the folder's full path.`
  }
  const unscanned = why.split(UNSCANNED_PUSH)[1]
  if (unscanned !== undefined) return unscannedPushDeny(unscanned)
  if (why.startsWith(BLIND_PUSH)) return blindPushDeny()
  const missing = why.split(MISSING_FOLDER)[1]
  if (missing !== undefined) {
    return `secret-guard could not check this git command for secrets: the folder it runs in (${missing}) is not there, so it was blocked rather than scanning another folder. Check the folder's name; if it is right, run the command again as git -C with the folder's full path.`
  }

  return `secret-guard could not check this call for secrets (${why}), so it was blocked to keep a key from leaking. Retry it; if this keeps happening, the user can turn the scan off with /secret-guard.`
}

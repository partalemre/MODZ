// MODZ kit — the words of the plain-language layer (plain.ts): what each shell command and tool does, said so
// that someone who has never opened a terminal follows it. A term of the trade stays only in brackets after its
// plain name ("çalışma dalı (branch)"), so the person can match it to what the transcript shows. No model is asked.
import type { Lang } from './lang'

/** Which word of the command the sentence names: its first argument, its last file's name, its first file's name, an address's host. */
export type Named = 'arg' | 'file' | 'first' | 'host'

/** English, Turkish, and what `{x}` is. A part in [brackets] is dropped when there is nothing to name. */
export type Entry = readonly [en: string, tr: string, named?: Named]

/** A command whose second word decides what it does (`git commit`, `npm test`). */
export type Family = { readonly sub: Readonly<Record<string, Entry>>; readonly rest: Entry }

export const textOf = (entry: Entry, lang: Lang): string => entry[lang === 'tr' ? 1 : 0]

/** A table's own entry: a command or tool named `constructor` must not find the object's built-in one. */
export const own = <T>(table: Readonly<Record<string, T>>, key: string): T | undefined => (Object.hasOwn(table, key) ? table[key] : undefined)

export function fill(template: string, x = ''): string {
  const named = x.trim()

  return template.replace(/\[([^\]]*)\]/g, (_, part: string) => (named ? part : '')).replace(/\{x\}/g, named)
}

const READ: Entry = ['Reading a file[: {x}]', 'Bir dosyayı okuyor[: {x}]', 'file']
const SEARCH: Entry = ['Searching inside files[ for “{x}”]', 'Dosyaların içinde[ “{x}”] arıyor', 'arg']
const TESTS: Entry = ['Running the tests', 'Testleri çalıştırıyor']
const BUILD: Entry = ['Building the project', 'Projeyi derliyor (çalışır hale getiriyor)']
const INSTALL: Entry = ['Installing the packages the project needs', 'Projenin ihtiyaç duyduğu paketleri kuruyor']
const LINT: Entry = ['Checking the code against the style rules', 'Kodun yazım kurallarına uyduğunu denetliyor']
const TYPES: Entry = ['Checking the code for type errors', 'Kodda tip hatası var mı diye denetliyor']
const FORMAT: Entry = ['Tidying the code’s layout', 'Kodun biçimini düzeltiyor']
export const SCRIPT: Entry = ['Running a script[: {x}]', 'Bir betik (küçük program) çalıştırıyor[: {x}]', 'first']
const SHAPE: Entry = ['Tidying a command’s output', 'Bir komutun çıktısını düzenliyor']
const PROCESSES: Entry = ['Looking at the running programs', 'Çalışan programlara bakıyor']
const DATABASE: Entry = ['Querying the database', 'Veritabanını sorguluyor']
const ARCHIVE: Entry = ['Working with an archive file', 'Arşiv (sıkıştırılmış) dosyasıyla çalışıyor']
export const VERSION: Entry = ['Checking which version is installed', 'Kurulu sürüme bakıyor']
const VENV: Entry = ['Making a separate place for the project’s Python packages', 'Projenin Python paketleri için ayrı bir ortam oluşturuyor']
const MACHINE: Entry = ['Checking how this computer is doing', 'Bu bilgisayarın durumuna bakıyor']
const SCAN: Entry = ['Checking the code for security holes', 'Kodda güvenlik açığı arıyor']
const CLEAN: Entry = ['Clearing the old build files', 'Eski derleme dosyalarını temizliyor']
export const SERVICE: Entry = ['Working with the {x} service', '{x} servisiyle çalışıyor']

/** One-word commands. */
export const COMMANDS: Readonly<Record<string, Entry>> = {
  cat: READ, head: READ, tail: READ, less: READ, more: READ, bat: READ,
  grep: SEARCH, rg: SEARCH, ag: SEARCH, ack: SEARCH,
  ls: ['Listing the files in a folder', 'Bir klasördeki dosyaları listeliyor'],
  tree: ['Listing the files in a folder', 'Bir klasördeki dosyaları listeliyor'],
  find: ['Looking for files', 'Dosya arıyor'],
  fd: ['Looking for files', 'Dosya arıyor'],
  wc: ['Counting lines', 'Satırları sayıyor'],
  diff: ['Comparing two files', 'İki dosyayı karşılaştırıyor'],
  sed: ['Reading part of a file[: {x}]', 'Bir dosyanın bir bölümünü okuyor[: {x}]', 'file'],
  awk: SHAPE, sort: SHAPE, uniq: SHAPE, cut: SHAPE, tr: SHAPE, xargs: SHAPE, tee: SHAPE, column: SHAPE,
  jq: ['Reading JSON data', 'JSON verisini okuyor'],
  cd: ['Moving to another folder', 'Başka bir klasöre geçiyor'],
  pwd: ['Checking which folder it is in', 'Hangi klasörde olduğuna bakıyor'],
  mkdir: ['Making a new folder[: {x}]', 'Yeni bir klasör oluşturuyor[: {x}]', 'file'],
  touch: ['Making an empty file[: {x}]', 'Boş bir dosya oluşturuyor[: {x}]', 'file'],
  cp: ['Copying files', 'Dosya kopyalıyor'],
  mv: ['Moving or renaming files', 'Dosya taşıyor ya da adını değiştiriyor'],
  rm: ['Deleting a file[: {x}]', 'Dosya siliyor[: {x}]', 'file'],
  rmdir: ['Deleting an empty folder', 'Boş bir klasörü siliyor'],
  ln: ['Making a shortcut to a file', 'Bir dosyaya kısayol oluşturuyor'],
  chmod: ['Changing who may use a file', 'Bir dosyanın izinlerini değiştiriyor'],
  chown: ['Changing who owns a file', 'Bir dosyanın sahibini değiştiriyor'],
  echo: ['Printing a line of text[: “{x}”]', 'Ekrana bir yazı yazdırıyor[: “{x}”]', 'arg'],
  printf: ['Printing a line of text[: “{x}”]', 'Ekrana bir yazı yazdırıyor[: “{x}”]', 'arg'],
  curl: ['Fetching data from the internet[: {x}]', 'İnternetten veri alıyor[: {x}]', 'host'],
  wget: ['Downloading from the internet[: {x}]', 'İnternetten indiriyor[: {x}]', 'host'],
  kill: ['Stopping a running program', 'Çalışan bir programı durduruyor'],
  pkill: ['Stopping a running program', 'Çalışan bir programı durduruyor'],
  killall: ['Stopping a running program', 'Çalışan bir programı durduruyor'],
  ps: PROCESSES, top: PROCESSES, lsof: PROCESSES, pgrep: PROCESSES,
  sleep: ['Waiting a moment', 'Kısa bir süre bekliyor'],
  open: ['Opening a file or an app', 'Bir dosyayı ya da uygulamayı açıyor'],
  which: ['Checking whether a tool is installed', 'Bir aracın kurulu olup olmadığına bakıyor'],
  type: ['Checking whether a tool is installed', 'Bir aracın kurulu olup olmadığına bakıyor'],
  env: ['Looking at the environment settings', 'Ortam ayarlarına bakıyor'],
  printenv: ['Looking at the environment settings', 'Ortam ayarlarına bakıyor'],
  date: ['Checking the date and time', 'Tarihe ve saate bakıyor'],
  tar: ARCHIVE, zip: ARCHIVE, unzip: ARCHIVE, gzip: ARCHIVE, gunzip: ARCHIVE,
  ssh: ['Connecting to another computer', 'Başka bir bilgisayara bağlanıyor'],
  scp: ['Copying files to another computer', 'Başka bir bilgisayara dosya kopyalıyor'],
  rsync: ['Copying files, only what changed', 'Dosyaları kopyalıyor (yalnızca değişenleri)'],
  sqlite3: DATABASE, psql: DATABASE, mysql: DATABASE,
  du: ['Checking how much disk space is used', 'Ne kadar disk alanı kullanıldığına bakıyor'],
  df: ['Checking how much disk space is free', 'Ne kadar boş disk alanı olduğuna bakıyor'],
  stat: ['Looking at a file’s details', 'Bir dosyanın bilgilerine bakıyor'],
  file: ['Looking at a file’s details', 'Bir dosyanın bilgilerine bakıyor'],
  shasum: ['Taking a file’s fingerprint', 'Bir dosyanın parmak izini (özetini) alıyor'],
  md5: ['Taking a file’s fingerprint', 'Bir dosyanın parmak izini (özetini) alıyor'],
  screencapture: ['Taking a screenshot', 'Ekran görüntüsü alıyor'],
  ffmpeg: ['Processing a video or sound file', 'Bir video ya da ses dosyasını işliyor'],
  osascript: ['Driving a Mac app with a script', 'Bir Mac uygulamasını betikle yönetiyor'],
  tsc: TYPES, eslint: LINT, biome: LINT, ruff: LINT, prettier: FORMAT,
  jest: TESTS, vitest: TESTS, pytest: TESTS, mocha: TESTS, playwright: TESTS,
  python: SCRIPT, python3: SCRIPT, node: SCRIPT, deno: SCRIPT, ruby: SCRIPT, perl: SCRIPT, bash: SCRIPT, sh: SCRIPT, zsh: SCRIPT,
  pip: INSTALL, pip3: INSTALL, poetry: INSTALL, pod: INSTALL, gem: INSTALL,
  gradle: BUILD, gradlew: BUILD,
  venv: VENV,
  'http.server': ['Starting a small web server on this computer', 'Bu bilgisayarda küçük bir web sunucusu başlatıyor'],
  uptime: MACHINE, sysctl: MACHINE, vm_stat: MACHINE, memory_pressure: MACHINE, sw_vers: MACHINE, system_profiler: MACHINE,
  sips: ['Resizing or converting a picture', 'Bir resmi boyutlandırıyor ya da dönüştürüyor'],
  ffprobe: ['Looking at a video or sound file’s details', 'Bir video ya da ses dosyasının bilgilerine bakıyor'],
  strings: ['Looking at the words inside a file', 'Bir dosyanın içindeki yazılara bakıyor'],
  readlink: ['Looking at a file’s details', 'Bir dosyanın bilgilerine bakıyor'],
  realpath: ['Looking at a file’s details', 'Bir dosyanın bilgilerine bakıyor'],
  paste: SHAPE, basename: SHAPE, dirname: SHAPE,
  diskutil: ['Looking at the disks', 'Disklere bakıyor'],
  gitleaks: SCAN, 'osv-scanner': SCAN, trivy: SCAN, semgrep: SCAN,
  kubectl: ['Working with the servers the app runs on', 'Uygulamanın çalıştığı sunucularla çalışıyor'],
  supabase: SERVICE, vercel: SERVICE, wrangler: SERVICE, firebase: SERVICE, netlify: SERVICE, aws: SERVICE, gcloud: SERVICE,
}

export const UNSTAGE: Entry = ['Taking back the changes picked for saving', 'Kayıt için seçilen değişiklikleri geri çekiyor']
// The bracket's state turns with the verb in the done form (plain-done.ts): "… silindi)".
export const DISCARD: Entry = ['Putting files back as they were (unsaved edits are lost)', 'Dosyaları eski haline döndürüyor (kaydedilmemiş değişiklikler silinir)']

const GIT: Family = {
  rest: ['Working with the project’s saved history (git)', 'Projenin kayıtlı geçmişiyle (git) çalışıyor'],
  sub: {
    status: ['Checking which files have changed', 'Hangi dosyaların değiştiğine bakıyor'],
    diff: ['Looking over the changes made', 'Yapılan değişiklikleri inceliyor'],
    log: ['Looking at the earlier saved versions', 'Daha önce kaydedilmiş sürümlere bakıyor'],
    show: ['Looking at an earlier saved version', 'Daha önce kaydedilmiş bir sürüme bakıyor'],
    blame: ['Checking who last changed each line', 'Her satırı en son kimin değiştirdiğine bakıyor'],
    add: ['Picking the changes to save', 'Kaydedilecek değişiklikleri seçiyor'],
    commit: ['Saving the changes as a new version (commit)', 'Değişiklikleri yeni bir sürüm olarak kaydediyor (commit)'],
    push: ['Sending the saved versions to the shared copy (push)', 'Kaydedilen sürümleri ortak kopyaya gönderiyor (push)'],
    pull: ['Bringing in what is new in the shared copy', 'Ortak kopyadaki yenilikleri alıyor'],
    fetch: ['Checking what is new in the shared copy', 'Ortak kopyada ne yeni diye bakıyor'],
    checkout: ['Switching to another line of work (branch)', 'Başka bir çalışma dalına (branch) geçiyor'],
    switch: ['Switching to another line of work (branch)', 'Başka bir çalışma dalına (branch) geçiyor'],
    branch: ['Looking at the lines of work (branches)', 'Çalışma dallarına (branch) bakıyor'],
    merge: ['Joining two lines of work', 'İki çalışma dalını birleştiriyor'],
    rebase: ['Moving its saved versions onto the newest code', 'Kendi kayıtlarını en güncel kodun üstüne taşıyor'],
    'cherry-pick': ['Copying one saved change onto this branch', 'Kaydedilmiş tek bir değişikliği bu dala kopyalıyor'],
    stash: ['Setting unfinished changes aside', 'Yarım kalan değişiklikleri kenara koyuyor'],
    reset: UNSTAGE,
    restore: DISCARD,
    revert: ['Undoing an earlier saved version', 'Daha önce kaydedilmiş bir sürümü geri alıyor'],
    clean: ['Deleting files that were never saved', 'Hiç kaydedilmemiş dosyaları siliyor'],
    clone: ['Downloading a project', 'Bir projeyi indiriyor'],
    init: ['Starting to keep this folder’s history', 'Bu klasörün geçmişini tutmaya başlıyor'],
    worktree: ['Working with a separate copy of the project', 'Projenin ayrı bir çalışma kopyasıyla çalışıyor'],
    tag: ['Naming a saved version', 'Kaydedilmiş bir sürüme ad veriyor'],
    remote: ['Looking at where the shared copy lives', 'Ortak kopyanın nerede durduğuna bakıyor'],

    mv: ['Moving or renaming files', 'Dosya taşıyor ya da adını değiştiriyor'],
    'rev-parse': ['Looking up where the project’s history stands', 'Projenin kayıt bilgisine bakıyor'],
    'ls-files': ['Listing the files the project keeps', 'Projede kayıtlı dosyaları listeliyor'],
    config: ['Looking at or changing git’s settings', 'Git ayarlarına bakıyor ya da onları değiştiriyor'],
    reflog: ['Looking at the record of recent moves', 'Son hareketlerin kaydına bakıyor'],
    'ls-remote': ['Checking what the shared copy holds', 'Ortak kopyada neler olduğuna bakıyor'],
    'for-each-ref': ['Looking at the lines of work (branches)', 'Çalışma dallarına (branch) bakıyor'],
    bisect: ['Hunting for the version that broke something', 'Bir şeyi bozan sürümü arıyor'],
  },
}

const GH: Family = {
  rest: ['Working with GitHub', 'GitHub ile çalışıyor'],
  sub: {
    pr: ['Looking at the change requests (PRs) on GitHub', 'GitHub’daki değişiklik isteklerine (PR) bakıyor'],
    issue: ['Looking at the open notes (issues) on GitHub', 'GitHub’daki açık kayıtlara (issue) bakıyor'],
    run: ['Checking GitHub’s automatic checks', 'GitHub’daki otomatik kontrollerin sonucuna bakıyor'],
    workflow: ['Checking GitHub’s automatic checks', 'GitHub’daki otomatik kontrollerin sonucuna bakıyor'],
    api: ['Asking GitHub for information', 'GitHub’dan bilgi alıyor'],
    repo: ['Looking at a project on GitHub', 'GitHub’daki bir projeye bakıyor'],
    release: ['Working with a published version on GitHub', 'GitHub’da yayımlanmış bir sürümle çalışıyor'],
    auth: ['Checking its sign-in to GitHub', 'GitHub oturumuna bakıyor'],
  },
}

// npm, pnpm, yarn, bun: the word after the manager (or after `run`) says which of the project's own jobs runs.
const PACKAGE: Family = {
  rest: ['Running one of the project’s own jobs[: {x}]', 'Projenin hazır işlerinden birini çalıştırıyor[: {x}]'],
  sub: {
    // Bare `yarn` installs.
    '': INSTALL, install: INSTALL, i: INSTALL, add: INSTALL, ci: INSTALL, update: INSTALL, upgrade: INSTALL,
    version: ['Raising the package’s version number', 'Paketin sürüm numarasını artırıyor'],
    uninstall: ['Removing a package', 'Bir paketi kaldırıyor'],
    remove: ['Removing a package', 'Bir paketi kaldırıyor'],
    test: TESTS, t: TESTS,
    build: BUILD,
    dev: ['Starting the app to try it out', 'Uygulamayı denemek için başlatıyor'],
    start: ['Starting the app', 'Uygulamayı başlatıyor'],
    serve: ['Starting the app', 'Uygulamayı başlatıyor'],
    lint: LINT, typecheck: TYPES, 'type-check': TYPES, check: LINT, format: FORMAT,
    publish: ['Publishing the package for everyone', 'Paketi herkesin kullanımına yayımlıyor'],
    audit: ['Checking the packages for known security holes', 'Paketlerde bilinen güvenlik açığı arıyor'],
    outdated: ['Looking for packages with newer versions', 'Yeni sürümü çıkmış paketlere bakıyor'],
    ls: ['Looking at the installed packages', 'Kurulu paketlere bakıyor'], list: ['Looking at the installed packages', 'Kurulu paketlere bakıyor'],
  },
}

const DOCKER: Family = {
  rest: ['Working with a container (a boxed-up app)', 'Bir kapsayıcıyla (kutulanmış uygulama) çalışıyor'],
  sub: {
    build: ['Packing the app into a container', 'Uygulamayı bir kapsayıcıya paketliyor'],
    run: ['Starting a container (a boxed-up app)', 'Bir kapsayıcıyı (kutulanmış uygulama) başlatıyor'],
    ps: ['Looking at the running containers', 'Çalışan kapsayıcılara bakıyor'],
    logs: ['Reading a container’s log', 'Bir kapsayıcının kayıtlarını okuyor'],
    compose: ['Starting or stopping the app’s containers', 'Uygulamanın kapsayıcılarını başlatıyor ya da durduruyor'],
    exec: ['Running a command inside a container', 'Bir kapsayıcının içinde komut çalıştırıyor'],
    stop: ['Stopping a container', 'Bir kapsayıcıyı durduruyor'],
    rm: ['Deleting a container', 'Bir kapsayıcıyı siliyor'],
    rmi: ['Deleting a container image', 'Bir kapsayıcı kalıbını siliyor'],
    images: ['Looking at the container images', 'Kapsayıcı kalıplarına bakıyor'],
    info: ['Checking how Docker is doing', 'Docker’ın durumuna bakıyor'],
  },
}

const CLAUDE: Family = {
  rest: ['Running a Claude Code command', 'Bir Claude Code komutu çalıştırıyor'],
  sub: {
    test: ['Running the mod’s tests', 'Modun testlerini çalıştırıyor'],
    validate: ['Checking that the mod follows the rules', 'Modun kurallara uyduğunu denetliyor'],
    install: ['Installing a mod', 'Bir mod kuruyor'],
    marketplace: ['Looking at where mods are installed from', 'Modların kurulduğu kaynağa bakıyor'],
  },
}

const FLUTTER: Family = {
  rest: ['Running a Flutter command', 'Bir Flutter komutu çalıştırıyor'],
  sub: {
    run: ['Starting the app on a phone or simulator', 'Uygulamayı telefonda ya da simülatörde başlatıyor'],
    build: BUILD, test: TESTS, analyze: LINT, format: FORMAT,
    pub: INSTALL, clean: CLEAN,
    doctor: ['Checking the Flutter setup', 'Flutter kurulumunu denetliyor'],
    devices: ['Looking at the phones and simulators it can use', 'Kullanabileceği telefonlara ve simülatörlere bakıyor'],
  },
}

// `dart run build_runner build` runs a code generator, not the app.
const DART: Family = {
  rest: ['Running a Dart command', 'Bir Dart komutu çalıştırıyor'],
  sub: {
    format: FORMAT, fix: FORMAT, analyze: LINT, test: TESTS, pub: INSTALL, compile: BUILD,
    build_runner: ['Generating code from the project’s rules', 'Projenin kurallarından kod üretiyor'],
  },
}

const TOOLCHAIN: Family = { rest: BUILD, sub: { test: TESTS, run: SCRIPT, install: INSTALL, fmt: FORMAT, clippy: LINT, vet: LINT } }
// `swift build` builds; `swift x.swift` runs a script.
const SWIFT: Family = { rest: SCRIPT, sub: { build: BUILD, test: TESTS, run: ['Starting the app', 'Uygulamayı başlatıyor'], package: INSTALL } }
// `make` alone builds; `make deploy` runs the project's own job of that name.
const MAKE: Family = {
  rest: ['Running one of the project’s own jobs[: {x}]', 'Projenin hazır işlerinden birini çalıştırıyor[: {x}]'],
  sub: { '': BUILD, all: BUILD, build: BUILD, test: TESTS, check: TESTS, lint: LINT, install: INSTALL, clean: CLEAN },
}
// `uv run main.py` runs a script; `uv pip install` and `uv add` install.
const UV: Family = { rest: INSTALL, sub: { run: SCRIPT, venv: VENV, pip: INSTALL, add: INSTALL, sync: INSTALL } }
const XCODE: Family = {
  rest: BUILD,
  sub: { build: BUILD, test: TESTS, clean: CLEAN, archive: ['Packing the app for the App Store', 'Uygulamayı App Store için paketliyor'] },
}
const BREW_LOOK: Entry = ['Looking at the tools on this Mac', 'Bu Mac’teki araçlara bakıyor']
const BREW_GET: Entry = ['Installing or updating a tool on this Mac', 'Bu Mac’e bir araç kuruyor ya da güncelliyor']
const BREW_DROP: Entry = ['Removing a tool from this Mac', 'Bu Mac’ten bir aracı kaldırıyor']
const BREW: Family = {
  rest: BREW_GET,
  sub: {
    install: BREW_GET, reinstall: BREW_GET, upgrade: BREW_GET, update: BREW_GET, tap: BREW_GET,
    uninstall: BREW_DROP, remove: BREW_DROP, rm: BREW_DROP,
    list: BREW_LOOK, ls: BREW_LOOK, info: BREW_LOOK, search: BREW_LOOK, outdated: BREW_LOOK, doctor: BREW_LOOK, config: BREW_LOOK, '--version': BREW_LOOK,
    services: ['Starting or stopping a service in the background', 'Arka planda çalışan bir servisi başlatıyor ya da durduruyor'],
    cleanup: ['Clearing old downloads of tools', 'Araçların eski indirmelerini temizliyor'],
  },
}

export const FAMILIES: Readonly<Record<string, Family>> = {
  git: GIT, gh: GH, npm: PACKAGE, pnpm: PACKAGE, yarn: PACKAGE, bun: PACKAGE,
  docker: DOCKER, 'docker-compose': DOCKER, claude: CLAUDE, flutter: FLUTTER, dart: DART, cargo: TOOLCHAIN, go: TOOLCHAIN,
  swift: SWIFT, make: MAKE, brew: BREW, uv: UV, xcodebuild: XCODE,
}

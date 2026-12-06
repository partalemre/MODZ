import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { SENTENCES, doneOf, kindOf, plainCall } from '../hooks/kit/plain'
import { fill } from '../hooks/kit/plain-words'
import { escapeXml, outlineEl, sans } from '../hooks/kit/svg-core'
import { fitText, wrapText } from '../hooks/kit/svg-metrics'
import { meterPart, percentText } from '../hooks/kit/svg-meters'
import { fileBadgePart } from '../hooks/kit/svg-shapes'
import { fileType } from '../hooks/kit/tokens'

// Regressions found by reading a few thousand real calls through the plain-language layer (kit audit, 2026-12-05).
const bash = (command: string, lang: 'en' | 'tr' = 'tr') => plainCall('Bash', { command }, lang)
const kind = (command: string) => kindOf('Bash', { command })

test('a command or tool named like a built-in of every object neither throws nor finds that built-in', () => {
  for (const name of ['constructor', '__proto__', 'git toString', 'npm hasOwnProperty']) expect(() => bash(name)).not.toThrow()
  expect(bash('constructor')).toBe('“constructor” komutunu çalıştırıyor')
  expect(plainCall('constructor', {}, 'tr')).toBe('“constructor” aracını kullanıyor')
  expect(kindOf('toString', {})).toBe('service')
})

test('git’s own options before its verb do not hide the verb', () => {
  expect(bash('git -C /a/b status --short')).toBe('Hangi dosyaların değiştiğine bakıyor')
  expect(kind('git -C /a/b status')).toBe('read')
  expect(bash('git -C x branch -D old')).toBe('Bir çalışma dalını (branch) siliyor: old')
})

test('a wrapper’s options and waits are not taken for the command', () => {
  expect(bash('sudo -u root rm -rf cache')).toBe('Bir klasörü içindekilerle birlikte siliyor: cache')
  expect(bash('env -i rm -rf cache')).toBe('Bir klasörü içindekilerle birlikte siliyor: cache')
  expect(bash('timeout 200 python3 -I tools/desk/check.py x')).toBe('Bir betik (küçük program) çalıştırıyor: check.py')
  expect(bash('bunx -p typescript@5.6.3 tsc --noEmit -p .')).toBe('Kodda tip hatası var mı diye denetliyor')
  expect(bash('command -v jq')).toBe('Bir aracın kurulu olup olmadığına bakıyor')
  // Each wrapper's own options: `sudo -n` and `time -p` take no value, so the command after them is kept.
  expect(bash('sudo -n rm -rf cache')).toBe('Bir klasörü içindekilerle birlikte siliyor: cache')
  expect(bash('time -p make')).toBe('Projeyi derliyor (çalışır hale getiriyor)')
  expect(bash('echo pw | sudo -S rm -rf cache')).toBe('Bir klasörü içindekilerle birlikte siliyor: cache')
})

test('a delete is never hidden inside a group or behind xargs', () => {
  expect(bash('(cd /tmp && rm -rf cache)')).toBe('Bir klasörü içindekilerle birlikte siliyor: cache')
  expect(kind('(cd /tmp && rm -rf cache)')).toBe('delete')
  expect(bash('cat input.txt | xargs rm')).toBe('Dosya siliyor')
  expect(kind('cat input.txt | xargs rm')).toBe('delete')
})

test('quotes and escapes are read as the shell reads them', () => {
  expect(bash("cat 'dir\\' ; rm victim")).toBe('Bir dosyayı okuyor: dir\\, sonra dosya siliyor: victim')
  expect(bash('echo safe \\; rm victim')).toBe('Ekrana bir yazı yazdırıyor: “safe”')
  expect(bash("cat '>victim'")).toBe('Bir dosyayı okuyor: >victim')
})

test('the kind agrees with the sentence', () => {
  expect(kind('git branch -D feature')).toBe('delete')
  expect(kind('cat input.txt > output.txt')).toBe('edit')
  expect(kind('sed -i s/a/b/ a.ts')).toBe('edit')
  expect(kind('sed -n 1,5p a.ts')).toBe('read')
  expect(kind('ls tests')).toBe('read')
  expect(kind('grep -rn check mods')).toBe('search')
  // Moving folders first is no work of its own: the look after it decides.
  expect(kind('cd /w && sed -n 1,9p a.ts; grep -n x b.ts')).toBe('search')
  expect(kind('cd /w')).toBe('read')
  expect(kindOf('mcp__ccd_turn__update_plan', {})).toBe('plan')
})

test('steps that do nothing a person needs told are left out', () => {
  expect(bash('for i in 1 2; do gh pr view 1 && break; sleep 5; done')).toBe('GitHub’daki değişiklik isteklerine (PR) bakıyor')
  expect(bash('$e plugin list')).toBe('Bir terminal komutu çalıştırıyor')
})

test('the done form changes only the verb, never a name', () => {
  expect(doneOf(plainCall('Read', { file_path: 'okuyor.txt' }, 'tr'), 'tr')).toBe('okuyor.txt dosyasını okudu')
  expect(doneOf(plainCall('Edit', { file_path: '/x/a and running.txt' }, 'en'), 'en')).toBe('Changed the file a and running.txt')
})

test('Claude’s own tools reached through the app are said as what they do', () => {
  expect(plainCall('mcp__ccd_turn__update_plan', {}, 'tr')).toBe('Yapılacaklar listesini güncelliyor')
  expect(plainCall('mcp__ccd_session_mgmt__delete_session', {}, 'tr')).toBe('Sohbetlerinle çalışıyor')
  expect(plainCall('SendUserFile', { files: ['/a/b.png'] }, 'tr')).toBe('Sana bir dosya gönderiyor')
})

// Round 2 (2026-12-05): [command, Turkish sentence, kind]. A sentence of '' is not pinned, only the kind.
const said = (rows: ReadonlyArray<readonly [string, string, string]>): void => {
  for (const [command, sentence, k] of rows) {
    if (sentence !== '') expect([command, bash(command)]).toEqual([command, sentence])
    expect([command, kind(command)]).toEqual([command, k])
  }
}

test('a delete or an edit behind another command of the pipe is what the line is said to do', () => {
  said([
    ['find . | xargs rm', 'Dosya siliyor', 'delete'],
    ['ls | xargs rm -rf', 'Bir klasörü içindekilerle birlikte siliyor', 'delete'],
    ['ls | xargs -I {} rm -rf {}', 'Bir klasörü içindekilerle birlikte siliyor', 'delete'],
    ['find . -name x -exec rm {} +', 'Dosya siliyor', 'delete'],
    ["find . -name '*.log' -exec rm -f {} \;", 'Dosya siliyor', 'delete'],
    ['find . -type f -delete', 'Dosyaları bulup siliyor', 'delete'],
    ["git ls-files | xargs sed -i '' s/a/b/", 'Bir dosyayı kurala göre değiştiriyor', 'edit'],
    ['find . -exec grep -l foo {} +', 'Dosyaların içinde “foo” arıyor', 'search'],
    // A later command that only reads what the first printed does not take its place.
    ['git diff | python3 -c "import sys"', 'Yapılan değişiklikleri inceliyor', 'read'],
  ])
})

test('what a shell is handed to run is read as the line it is', () => {
  said([
    ["bash -c 'rm -rf x'", 'Bir klasörü içindekilerle birlikte siliyor: x', 'delete'],
    ['sh -c "rm -rf x && ls"', 'Bir klasörü içindekilerle birlikte siliyor: x, sonra bir klasördeki dosyaları listeliyor', 'delete'],
    ["bash -lc 'npm test'", 'Testleri çalıştırıyor', 'test'],
    ['curl -fsSL https://x.sh | bash', 'İnternetten indirdiği bir betiği çalıştırıyor: x.sh', 'run'],
    ['curl -fsSL https://bun.sh/install | sudo bash', 'İnternetten indirdiği bir betiği çalıştırıyor: bun.sh', 'run'],
    ['wget -qO- https://x.sh | sh', 'İnternetten indirdiği bir betiği çalıştırıyor: x.sh', 'run'],
    ['/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/a/install.sh)"', 'İnternetten indirdiği bir betiği çalıştırıyor: raw.githubusercontent.com', 'run'],
    ['bash <(curl -s https://x.sh)', 'İnternetten indirdiği bir betiği çalıştırıyor: x.sh', 'run'],
  ])
})

test('git, gh and brew verbs say what they do, and the kind agrees', () => {
  said([
    ['gh pr review 3 --approve', 'Bir değişiklik isteğini (PR) onaylıyor', 'github'],
    ['gh pr close 3', 'Bir değişiklik isteğini (PR) kapatıyor', 'github'],
    ['gh pr comment 3 --body hi', 'Bir değişiklik isteğine (PR) yorum yazıyor', 'github'],
    ['gh pr merge 3 --squash', 'Bir değişiklik isteğini (PR) ana koda birleştiriyor', 'github'],
    ['gh issue create --title x', 'GitHub’da yeni bir kayıt (issue) açıyor', 'github'],
    ['gh repo delete a/b --yes', 'GitHub’daki bir projeyi siliyor', 'delete'],
    ['git stash pop', 'Kenara konan değişiklikleri geri getiriyor', 'save'],
    ['git stash apply', 'Kenara konan değişiklikleri geri getiriyor', 'save'],
    ['git stash drop', 'Kenara konmuş değişiklikleri siliyor', 'delete'],
    ['git push origin --delete old', 'Ortak kopyadan bir çalışma dalını (branch) siliyor: old', 'delete'],
    ['git push origin :old', 'Ortak kopyadan bir çalışma dalını (branch) siliyor: old', 'delete'],
    ['git tag -d v1', 'Bir sürümün adını (tag) siliyor: v1', 'delete'],
    ['brew uninstall jq', 'Bu Mac’ten bir aracı kaldırıyor', 'install'],
    ['brew install jq', 'Bu Mac’e bir araç kuruyor ya da güncelliyor', 'install'],
    ['git reset --hard origin/main', 'Henüz kaydedilmemiş değişiklikleri ve son kaydedilmiş sürüm(ler)i siliyor', 'delete'],
    ['git clean -fd', 'Hiç kaydedilmemiş dosyaları siliyor', 'delete'],
    ['git checkout -- a.ts', '', 'delete'],
    ['git restore a.ts', '', 'delete'],
    ['git branch -D x y', 'Bir çalışma dalını (branch) siliyor: x', 'delete'],
    ['git -C ../w branch -d x', 'Bir çalışma dalını (branch) siliyor: x', 'delete'],
    ['git branch -m old new', 'Bir çalışma dalının (branch) adını değiştiriyor', 'save'],
    ['git worktree remove --force ../wt', 'Projenin ayrı bir çalışma kopyasını siliyor: wt', 'delete'],
    ['swift build', 'Projeyi derliyor (çalışır hale getiriyor)', 'run'],
    ['swift test', 'Testleri çalıştırıyor', 'test'],
    ['make test', 'Testleri çalıştırıyor', 'test'],
    ['make', 'Projeyi derliyor (çalışır hale getiriyor)', 'run'],
  ])
})

test('a done sentence has no present tense left in it', () => {
  // Every verb a sentence leads with or joins with "or"/"and" turns, in both languages.
  for (const [en, tr] of SENTENCES) {
    expect([en, doneOf(fill(en, 'x'), 'en')]).not.toEqual([en, expect.stringMatching(/(^|, then |\bor |\band )(?!every|some|no)[A-Za-z]+ing\b/)])
    expect([tr, doneOf(fill(tr, 'x'), 'tr')]).not.toEqual([tr, expect.stringMatching(/\p{L}yor\b/u)])
  }
  expect(doneOf(bash('git restore a.ts'), 'tr')).toBe('Dosyaları eski haline döndürdü (kaydedilmemiş değişiklikler silindi)')
  expect(doneOf(bash('git restore a.ts', 'en'), 'en')).toBe('Put files back as they were (unsaved edits were lost)')
})

test('a quoted bracket or a `${…}` stays inside its word, and a group’s redirect is kept', () => {
  expect(bash('v=$(ls "$b" | sort -V | tail -1); echo $v')).toBe('Ekrana bir yazı yazdırıyor: “$v”')
  expect(bash('r=${v%% :*}; python3 -I prof2.py')).toBe('Bir betik (küçük program) çalıştırıyor: prof2.py')
  expect(kind('{ ls; cat a; } > out.txt')).toBe('edit')
  expect(bash('{ echo a; echo b; } > out.txt')).toBe('Bir dosyaya yazıyor: out.txt')
})

test('read through every command of the recent chats: what was wrong or named nothing', () => {
  said([
    // A delete far down a line is not left inside "+n more".
    ['git fetch && git status && git log && git branch -d x', 'Ortak kopyada ne yeni diye bakıyor, sonra bir çalışma dalını (branch) siliyor: x (+2 adım daha)', 'delete'],
    ['bun real.ts', 'Bir betik (küçük program) çalıştırıyor: real.ts', 'run'],
    ["perl -pe 's/a/b/' x", 'O an yazdığı kısa bir betiği çalıştırıyor', 'run'],
    ['E="$(ls -d "$HOME/a b"/*/claude | head -1)"; "$E" plugin test x', 'Bir terminal komutu çalıştırıyor', 'test'],
    ['docker rmi app', 'Bir kapsayıcı kalıbını siliyor', 'delete'],
    ['docker system prune -af', 'Kullanılmayan kapsayıcıları ve kalıpları siliyor', 'delete'],
    ['gh auth status', 'GitHub oturumuna bakıyor', 'github'],
    ['gh api -X DELETE repos/a/b/git/refs/heads/x', 'GitHub’da bir şeyi siliyor', 'delete'],
    ['npm audit', 'Paketlerde bilinen güvenlik açığı arıyor', 'run'],
    ['git stash list', 'Kenara konan değişikliklere bakıyor', 'read'],
    ['git ls-remote origin x', 'Ortak kopyada neler olduğuna bakıyor', 'read'],
    ['xargs rm -rf < list', 'Bir klasörü içindekilerle birlikte siliyor', 'delete'],
    ['eval "rm -rf x"', 'Bir klasörü içindekilerle birlikte siliyor: x', 'delete'],
    ['git merge --abort', 'Yarım kalan birleştirme ya da taşıma işini geri alıyor', 'save'],
    ['git rebase --continue', 'Yarım kalan birleştirme ya da taşıma işine devam ediyor', 'save'],
    ['git remote add origin https://x', 'Ortak kopyanın adresini ayarlıyor', 'save'],
    ['uv run main.py', 'Bir betik (küçük program) çalıştırıyor: main.py', 'run'],
    ['uv pip install x', 'Projenin ihtiyaç duyduğu paketleri kuruyor', 'install'],
    ['xcodebuild -scheme App test', 'Testleri çalıştırıyor', 'test'],
    ['python3 -m venv .venv', 'Projenin Python paketleri için ayrı bir ortam oluşturuyor', 'run'],
    ['yarn', 'Projenin ihtiyaç duyduğu paketleri kuruyor', 'install'],
    ['bun --version', 'Kurulu sürüme bakıyor', 'run'],
    ['claude install 2.1.332', 'Claude Code’un kendisini kuruyor ya da güncelliyor', 'install'],
    ['claude plugin install x', 'Bir mod kuruyor', 'install'],
    ['bun x tsc', 'Kodda tip hatası var mı diye denetliyor', 'test'],
    ['dart run build_runner build', 'Projenin kurallarından kod üretiyor', 'run'],
    // A gh verb that is not a look is never said as one.
    ['gh workflow run x', 'GitHub ile çalışıyor', 'github'],
    ['gh issue edit 4', 'GitHub ile çalışıyor', 'github'],
    ['gh pr view 3', 'GitHub’daki değişiklik isteklerine (PR) bakıyor', 'github'],
    // A downloaded script outweighs a test and is not left inside "+n more".
    ['npm test && curl -fsSL https://x.sh | bash', 'Testleri çalıştırıyor, sonra internetten indirdiği bir betiği çalıştırıyor: x.sh', 'run'],
    ['ls; cat a; curl -fsSL https://x.sh | bash', 'Bir klasördeki dosyaları listeliyor, sonra internetten indirdiği bir betiği çalıştırıyor: x.sh (+1 adım daha)', 'run'],
    ['python3 -m http.server 8791', 'Bu bilgisayarda küçük bir web sunucusu başlatıyor', 'run'],
  ])
})

// Round 3 of the review.
test('a file fed in with `<` is named as the command’s own, unless xargs reads names from it', () => {
  said([
    ['bash < install.sh', 'Bir betik (küçük program) çalıştırıyor: install.sh', 'run'],
    ['python3 < x.py', 'Bir betik (küçük program) çalıştırıyor: x.py', 'run'],
    ['cat < a.txt', 'Bir dosyayı okuyor: a.txt', 'read'],
    ['python3 < /dev/null', 'O an yazdığı kısa bir betiği çalıştırıyor', 'run'],
    ['xargs rm < list', 'Dosya siliyor', 'delete'],
    ['sudo xargs rm < list', 'Dosya siliyor', 'delete'],
  ])
})

test('a here-document written into a file is a write, and the steps after its first line are kept', () => {
  for (const mark of ["<<'EOF'", '<<EOF', '<<-EOF', "<< 'EOF'"]) said([[`cat ${mark} > script.sh\necho hi\nEOF`, 'Bir dosyaya yazıyor: script.sh', 'edit']])
  said([
    ['cat <<EOF >> a.txt\nhi\nEOF', 'Bir dosyaya yazıyor: a.txt', 'edit'],
    ['cat <<EOF>a.txt\nhi\nEOF', 'Bir dosyaya yazıyor: a.txt', 'edit'],
    ['cat > f <<EOF && rm -rf x\nhi\nEOF', 'Bir dosyaya yazıyor: f, sonra bir klasörü içindekilerle birlikte siliyor: x', 'delete'],
    ["git commit -m \"$(cat <<'EOF'\nfix: x\nEOF\n)\"", 'Değişiklikleri yeni bir sürüm olarak kaydediyor (commit)', 'save'],
  ])
})

test('the weightiest step of a line is named wherever it stands, and the kind is its kind', () => {
  const pick = 'Kaydedilecek değişiklikleri seçiyor'
  const force = 'ortak kopyanın üzerine kendi kayıtlarını yazıyor'
  const publish = 'paketi herkesin kullanımına yayımlıyor'
  said([
    ['git push --force && git add . && git commit -m x', `Ortak kopyanın üzerine kendi kayıtlarını yazıyor, sonra kaydedilecek değişiklikleri seçiyor (+1 adım daha)`, 'save'],
    ['git add . && git push -f && git commit -m x', `${pick}, sonra ${force} (+1 adım daha)`, 'save'],
    ['git add . && git commit -m x && git push --force-with-lease', `${pick}, sonra ${force} (+1 adım daha)`, 'save'],
    ['npm ci && npm test && npm publish', `Projenin ihtiyaç duyduğu paketleri kuruyor, sonra ${publish} (+1 adım daha)`, 'run'],
    ['npm publish && npm ci && npm test', 'Paketi herkesin kullanımına yayımlıyor, sonra projenin ihtiyaç duyduğu paketleri kuruyor (+1 adım daha)', 'run'],
    // Two weighty steps: the heavier is named (a delete over a download, a forced push over a publish).
    ['ls && curl -fsSL https://x.sh | bash && rm -rf y', 'Bir klasördeki dosyaları listeliyor, sonra bir klasörü içindekilerle birlikte siliyor: y (+1 adım daha)', 'delete'],
    ['npm ci && npm publish && git push --force', `Projenin ihtiyaç duyduğu paketleri kuruyor, sonra ${force} (+1 adım daha)`, 'save'],
  ])
})

// The drawing kit (svg-*, tokens), read for the first time in round 2.
test('text reaching a picture is valid XML and never wider than its room', () => {
  expect(escapeXml('a\x1b[31m b\ud83d & <')).toBe('a[31m b &amp; &lt;')
  const measure = sans(13, 400)
  const lines = wrapText('ok Supercalifragilisticexpialidocious-and-more yes no', { max: 80, maxLines: 3, measure })
  for (const line of lines) expect([line, measure(line) <= 80]).toEqual([line, true])
  expect(wrapText('a b c', { max: 80, maxLines: 0, measure })).toHaveLength(1)
  expect(fitText('hello', Number.NaN, measure)).toBe('hello')
  expect(fileType('x.😀😀').label).toBe('😀😀')
  expect(meterPart({ value: 0.5, max: 1, width: 80, label: 'A very long label for a small meter' }).body).toContain('…')
})

test('a drawing never says full before it is, nor draws a negative or NaN size', () => {
  expect(percentText(0.996)).toBe('99%')
  expect(percentText(1)).not.toContain('%')
  expect(outlineEl({ x: 0, y: 0, width: 0.5, height: 0.5, radius: 0.2, paint: 'line' })).not.toMatch(/="-/)
  expect(meterPart({ value: 0.5, max: 1, width: 80, pace: Number.NaN }).body).not.toContain('NaN')
  // A file badge with no activity reads in both themes: text.lo misses 4.5:1 on the track.
  expect(fileBadgePart({ name: 'Makefile' }).body).toContain('class="f-mid mono"')
})

// Round 4 of the kit audit (2026-12-06): what these lines do to the person's work, said whole.
test('a hard reset to an earlier version says the saved versions go too', () => {
  expect(bash('git reset --hard HEAD~1')).toBe('Henüz kaydedilmemiş değişiklikleri ve son kaydedilmiş sürüm(ler)i siliyor')
  expect(bash('git reset --hard abc1234', 'en')).toBe('Throwing away the changes not saved yet and the last saved version(s)')
  expect(bash('git reset --hard')).toBe('Henüz kaydedilmemiş değişiklikleri siliyor')
  expect(bash('git reset --hard HEAD', 'en')).toBe('Throwing away the changes not saved yet')
  expect(doneOf(bash('git reset --hard HEAD~2'), 'tr')).toBe('Henüz kaydedilmemiş değişiklikleri ve son kaydedilmiş sürüm(ler)i sildi')
})

test('tee fed printed text writes its file; after a command it only keeps a copy', () => {
  expect(bash('cat <<EOF | tee a.txt\nhi\nEOF')).toBe('Bir dosyaya yazıyor: a.txt')
  expect(bash('tee a.txt <<EOF\nhi\nEOF', 'en')).toBe('Writing into a file: a.txt')
  expect(bash('echo hi | tee -a a.txt')).toBe('Bir dosyaya yazıyor: a.txt')
  expect(kind('echo hi | tee a.txt')).toBe('edit')
  expect(bash('npm test 2>&1 | tee log.txt')).toBe(bash('npm test'))
  expect(bash('ls | tee')).toBe(bash('ls'))
})

test('a script joined to its < is read like one after a space', () => {
  expect(bash('bash <x.sh')).toBe('Bir betik (küçük program) çalıştırıyor: x.sh')
  expect(bash('bash <x.sh')).toBe(bash('bash < x.sh'))
  expect(bash('cat <<EOF\nhi\nEOF')).toBe(bash('cat <<EOF\nhi\nEOF'.replace('<<EOF', '<< EOF')))
})

test('an address on this computer is not the internet, in the sentence or the picture', () => {
  expect(bash('sleep 5 && curl localhost:3000/health')).toBe('Bu bilgisayardaki bir programa soruyor: localhost:3000')
  expect(bash('curl -s http://127.0.0.1:8080/x', 'en')).toBe('Asking a program on this computer: 127.0.0.1:8080')
  expect(kind('curl http://localhost:3000/')).toBe('read')
  expect(bash('curl https://example.com/a')).toBe('İnternetten veri alıyor: example.com')
  expect(kind('curl https://example.com/a')).toBe('web')
})

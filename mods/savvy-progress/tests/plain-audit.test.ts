import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { doneOf, kindOf, plainCall } from '../hooks/kit/plain'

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

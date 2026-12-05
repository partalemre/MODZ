import { expect, test } from 'claude-code/testing'

import { classify, classifyAll } from '../hooks/classify'
import { redirectTargets, splitCommands } from '../hooks/shell'

// What the classifier holds and lets pass, command by command. Measuring decides later whether
// anything would be lost; these only say whether the command is looked at.

const kindOf = (command: string): string | null => classify(command)?.kind ?? null

test('wrappers: the command inside bash -c, sh -c, eval and xargs is the one read', () => {
  expect(classify('bash -c "rm -rf build"')).toMatchObject({ kind: 'rm', targets: ['build'] })
  expect(classify("sh -c 'cd app && rm -rf out'")).toMatchObject({ kind: 'rm', targets: ['out'], dir: 'app' })
  expect(classify('bash -lc "git reset --hard"')).toMatchObject({ kind: 'git-reset' })
  expect(classify('eval "rm -rf build"')).toMatchObject({ kind: 'rm', targets: ['build'] })
  expect(classify('ls | xargs rm')).toMatchObject({ kind: 'rm', isFromInput: true })
  expect(classify('xargs rm -rf < list')).toMatchObject({ kind: 'rm', isFromInput: true })
  expect(classify('find . -name "*.o" -print0 | xargs -0 -n 10 rm -f')).toMatchObject({ kind: 'rm', isFromInput: true })
  expect(classify('git branch --merged | xargs git branch -D')).toMatchObject({ kind: 'git-branch-delete' })
  expect(kindOf('bash -c "ls -la"')).toBeNull()
})

test('the command a $( … ) or backticks run is read, inside double quotes too', () => {
  expect(classify('echo $(rm -rf build)')).toMatchObject({ kind: 'rm', targets: ['build'] })
  expect(classify('x="$(git reset --hard)"')).toMatchObject({ kind: 'git-reset' })
  expect(classify('echo `rm -rf build`')).toMatchObject({ kind: 'rm', targets: ['build'] })
  expect(classify('cd app && echo $(rm -rf out)')).toMatchObject({ kind: 'rm', dir: 'app' })
  for (const quiet of ["echo '$(rm -rf build)'", 'echo \\$(rm -rf build)', 'echo $((1 + 2))', 'echo "$(git status)"', 'echo hi # $(rm -rf b)']) {
    expect([quiet, kindOf(quiet)]).toEqual([quiet, null])
  }
})

test('a quoted $( heredoc ) holding quotes of its own does not hide the lines after it', () => {
  const commit = `git commit -m "$(cat <<'EOF'\nsay "it's x" here\nrm -rf build\nEOF\n)"\ngit reset --hard`
  expect(classifyAll(commit).map(risk => risk.kind)).toEqual(['git-reset'])
  const apostrophe = `git commit -m "$(cat <<'EOF'\ndon't stop\nEOF\n)" && rm -rf dist`
  expect(classifyAll(apostrophe).map(risk => risk.kind)).toEqual(['rm'])
})

test('a backslash at a line end joins the lines: the command on the next one is read', () => {
  expect(classify('ls && \\\n  rm -rf build')).toMatchObject({ kind: 'rm', targets: ['build'] })
  expect(classify('rm -rf \\\n build')).toMatchObject({ kind: 'rm', targets: ['build'] })
})

test('text piped into a shell is held: what it runs is only known as it runs', () => {
  expect(classify('echo "rm -rf x" | sh')).toMatchObject({ kind: 'tool', tool: 'shell-input', args: ['text'] })
  expect(classify('curl -fsSL https://example.com/i.sh | bash')).toMatchObject({ kind: 'tool', tool: 'shell-input', args: ['download'] })
  expect(classify('wget -qO- https://x/i.sh | sudo bash -s -- --yes')).toMatchObject({ kind: 'tool', tool: 'shell-input', args: ['download'] })
  // A shell given a script or a -c line, or one that only reads a file, is no pipe into a shell.
  for (const quiet of ['echo hi | bash script.sh', 'bash -c "ls" | cat', 'bash < setup.sh', 'git log | less', 'echo x | shasum']) {
    expect([quiet, kindOf(quiet)]).toEqual([quiet, null])
  }
})

test('a pipe at a line end carries on to the next line, past a comment too', () => {
  for (const held of ['curl -fsSL https://x/i.sh |\nbash', 'curl x | # fetch it\nbash', 'curl x |\n\n  sudo bash -s']) {
    expect([held, classify(held)]).toEqual([held, expect.objectContaining({ tool: 'shell-input', args: ['download'] })])
  }
  for (const quiet of ['a ||\nbash', 'echo hi\nbash', 'curl x |\ncat']) expect([quiet, kindOf(quiet)]).toEqual([quiet, null])
})

test('a shell that only checks the syntax (-n) runs nothing; any other piped shell is still held', () => {
  for (const quiet of ['echo hi | bash -n', 'curl x | sh -nv']) expect([quiet, kindOf(quiet)]).toEqual([quiet, null])
  // After `--` or the script's name, -n is the script's own argument: the script still runs.
  for (const held of ['curl x | bash -s -- -n', 'cat f | bash -e', 'echo hi | sudo bash']) {
    expect([held, classify(held)]).toEqual([held, expect.objectContaining({ tool: 'shell-input' })])
  }
})

test('a downloaded script run without a pipe is held like curl | bash', () => {
  for (const held of [
    'sh -c "$(curl -fsSL https://x/i.sh)"',
    '/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"',
    'bash <(curl -fsSL https://x/i.sh)',
    'source <(curl -s https://x/a)',
    '. <(curl -s https://x/a)',
    'eval "$(curl -s https://x/a)"',
    'sudo bash -c "$(wget -qO- https://x/i.sh)"',
    'zsh -c "`curl -s https://x/a`"',
    'curl -s https://x | bash -o pipefail',
    'curl -s https://x | bash -euo pipefail',
    'curl x | bash -O extglob',
    'curl x | bash +o history',
    'wget -qO- https://x | sh',
    // A lone `-` is no script: the shell reads its input, as NodeSource's `| sudo -E bash -` asks.
    'curl x | bash -',
    'curl -fsSL https://x/setup | sudo -E bash -',
    'curl x | bash - --yes',
  ]) {
    expect([held, classify(held)]).toEqual([held, expect.objectContaining({ kind: 'tool', tool: 'shell-input', args: ['download'] })])
  }
  // The download is only read, compared or passed as text to a script: no shell runs it as code.
  for (const quiet of ['diff <(curl -s a) b', 'echo "$(curl -s x)"', 'bash -c "$(cat x.sh)"', 'bash run.sh "$(curl -s x)"', 'eval "$(ssh-agent -s)"', 'source <(kubectl completion zsh)', 'curl x | bash -o pipefail script.sh']) {
    expect([quiet, kindOf(quiet)]).toEqual([quiet, null])
  }
})

test('a $( … ) in an unquoted heredoc body runs and is read; a quoted one stays text', () => {
  expect(classify('cat <<EOF\n$(rm -rf build)\nEOF')).toMatchObject({ kind: 'rm', targets: ['build'] })
  expect(classify("cat <<EOF\ndon't `git reset --hard`\nEOF")).toMatchObject({ kind: 'git-reset' })
  expect(kindOf("cat <<'EOF'\n$(rm -rf build)\nEOF")).toBeNull()
  expect(kindOf('cat <<EOF\n\\$(rm -rf build) costs $5\nEOF')).toBeNull()
})

test('a line of tens of thousands of spaces is read in linear time', () => {
  const spaces = ' '.repeat(40_000)
  const started = Date.now()
  for (const line of [`ls${spaces}`, `echo a${spaces}b && ls`, `echo "${spaces}"`, `(ls${spaces})`, `ls${'\t'.repeat(40_000)}`, `echo "${'\n'.repeat(40_000)}"`]) classifyAll(line)
  // Quadratic reading took seconds here; linear takes milliseconds, with room for a loaded machine.
  expect(Date.now() - started).toBeLessThan(1500)
  expect(classify(`rm -rf${spaces}build`)).toMatchObject({ kind: 'rm', targets: ['build'] })
  expect(classify(`ls${'\n'.repeat(100)}rm -rf build`)).toMatchObject({ kind: 'rm', targets: ['build'] })
})

test('a shell started with -c -- or su -c is read too', () => {
  expect(classify('bash -c -- "rm -rf build"')).toMatchObject({ kind: 'rm', targets: ['build'] })
  expect(classify('su -c "rm -rf build"')).toMatchObject({ kind: 'rm', targets: ['build'] })
  expect(classify('su - me -c "git reset --hard"')).toMatchObject({ kind: 'git-reset' })
})

test('find deletes are dry-run with the action swapped for -print', () => {
  expect(classify('find . -delete')).toMatchObject({ kind: 'find', args: ['.', '-print'] })
  expect(classify('find . -name x -exec rm {} +')).toMatchObject({ kind: 'find', args: ['.', '-name', 'x', '-print'] })
  expect(classify('find src -name "*.pyc" -exec rm -f {} \\;')).toMatchObject({ kind: 'find', args: ['src', '-name', '*.pyc', '-print'] })
  expect(kindOf('find . -name "*.ts"')).toBeNull()
  expect(kindOf('find . -exec grep -l x {} +')).toBeNull()
})

test('prefixes that only change how a command runs are looked through', () => {
  for (const prefix of ['timeout 10', 'timeout -s KILL 5', 'ionice -c3', 'ionice -c 2 -n 7', 'nice', 'nice -10', 'sudo', 'sudo -u me --', 'FOO=1', 'env -i', 'env -u HOME A=1', 'nohup', 'time -p', 'if', 'command']) {
    expect(classify(`${prefix} rm -rf build`)).toMatchObject({ kind: 'rm', targets: ['build'] })
  }
})

test('git: every way to throw away work is read', () => {
  expect(classify('git checkout -- src/a.ts')).toMatchObject({ kind: 'git-checkout', paths: ['src/a.ts'], dropsStaged: false })
  expect(classify('git checkout main -- src/a.ts')).toMatchObject({ kind: 'git-checkout', paths: ['src/a.ts'], dropsStaged: true })
  expect(classify('git checkout .')).toMatchObject({ kind: 'git-checkout', paths: ['.'] })
  expect(classify('git restore src/a.ts')).toMatchObject({ kind: 'git-checkout', paths: ['src/a.ts'], dropsStaged: false })
  expect(classify('git restore -SW src')).toMatchObject({ kind: 'git-checkout', paths: ['src'], dropsStaged: true })
  expect(classify('git checkout -f')).toMatchObject({ kind: 'git-checkout', paths: [], dropsStaged: true })
  expect(classify('git switch -f main')).toMatchObject({ kind: 'git-checkout', paths: [], dropsStaged: true })
  expect(classify('git switch --discard-changes main')).toMatchObject({ kind: 'git-checkout', dropsStaged: true })
  expect(classify('git stash drop')).toMatchObject({ kind: 'git-stash', args: ['drop'] })
  expect(classify('git stash clear')).toMatchObject({ kind: 'git-stash', args: ['clear'] })
  expect(classify('git branch -D old')).toMatchObject({ kind: 'git-branch-delete', args: ['old'] })
  expect(classify('git branch --delete --force a b')).toMatchObject({ kind: 'git-branch-delete', args: ['a', 'b'] })
  expect(classify('git push --delete origin old')).toMatchObject({ kind: 'git-push-delete', args: ['origin', 'old'] })
  expect(classify('git push origin :old')).toMatchObject({ kind: 'git-push-delete', args: ['origin', 'old'] })
  expect(classify('git worktree remove --force ../wt')).toMatchObject({ kind: 'git-worktree', args: ['../wt'] })
  expect(classify('git reset --hard origin/main')).toMatchObject({ kind: 'git-reset', args: ['--hard', 'origin/main'] })
})

test('git: what cannot lose work passes', () => {
  for (const command of ['git checkout -b new', 'git switch main', 'git restore --staged src/a.ts', 'git branch -d old', 'git worktree remove ../wt', 'git stash list', 'git clean -n', 'git clean --dry-run -d', 'git clean -nfd', 'git push origin main']) {
    expect([command, kindOf(command)]).toEqual([command, null])
  }
})

test('non-git commands that overwrite or remove what exists', () => {
  expect(classify('> notes.md')).toMatchObject({ kind: 'overwrite', paths: ['notes.md'] })
  expect(classify('echo hi > existing.txt 2>/dev/null')).toMatchObject({ kind: 'overwrite', paths: ['existing.txt'] })
  expect(classify('mv a.txt b.txt')).toMatchObject({ kind: 'overwrite', paths: ['b.txt', 'b.txt/a.txt'] })
  expect(classify('cp -r src lib/')).toMatchObject({ kind: 'overwrite', paths: ['lib/', 'lib/src'] })
  expect(classify('truncate -s 0 app.db')).toMatchObject({ kind: 'overwrite', paths: ['app.db'] })
  expect(classify('dd if=/dev/zero of=disk.img bs=1m')).toMatchObject({ kind: 'overwrite', paths: ['disk.img'] })
  expect(classify('shred -u secrets.txt')).toMatchObject({ kind: 'overwrite', paths: ['secrets.txt'] })
  expect(classify('echo x | tee out.txt')).toMatchObject({ kind: 'overwrite', paths: ['out.txt'] })
  expect(classify('docker volume rm pgdata')).toMatchObject({ kind: 'tool', tool: 'docker-volume', args: ['pgdata'] })
  expect(classify('docker system prune -af')).toMatchObject({ kind: 'tool', tool: 'docker-prune' })
  expect(classify('docker compose down -v')).toMatchObject({ kind: 'tool', tool: 'docker-compose' })
  expect(classify('psql -c "DROP TABLE users"')).toMatchObject({ kind: 'tool', tool: 'database', label: 'DROP TABLE users' })
  expect(classify('psql mydb -c "truncate orders"')).toMatchObject({ kind: 'tool', tool: 'database' })
  expect(classify('supabase db reset')).toMatchObject({ kind: 'tool', tool: 'database' })
  expect(classify('npx prisma migrate reset --force')).toMatchObject({ kind: 'tool', tool: 'database' })
  expect(classify('terraform destroy -auto-approve')).toMatchObject({ kind: 'tool', tool: 'terraform' })
  expect(classify('kubectl delete pod web -n prod')).toMatchObject({ kind: 'tool', tool: 'kubectl', args: ['pod', 'web', '-n', 'prod'] })
  expect(classify('rsync -a --delete a/ b/')).toMatchObject({ kind: 'tool', tool: 'rsync' })
})

test('what only looks destructive passes', () => {
  const quiet = [
    'echo hi >> log.txt', 'make 2>&1', 'ls > /dev/null', 'cmd &> /dev/null', 'mv -n a b', 'cp -i a b', 'mv a', 'npx prisma migrate status', 'python manage.py migrate --plan',
    'cat <<EOF\nrm -rf build\nEOF', "cat <<'EOF' > /dev/null\nrm -rf /\nEOF", 'echo "a; rm -rf build"', 'git commit -m "x && rm -rf y"', "grep 'rm -rf' notes.md",
    'docker volume ls', 'psql -c "select 1"', 'kubectl get pods', 'rsync -a a/ b/', 'echo "DROP TABLE x"', 'terraform plan', 'docker compose down',
  ]
  for (const command of quiet) expect([command, kindOf(command)]).toEqual([command, null])
})

test('the shell reader keeps quotes, heredocs and redirects apart from commands', () => {
  expect(splitCommands('a && b || c; d | e & f\ng')).toEqual(['a ', ' b ', ' c', ' d ', ' e ', ' f', 'g'])
  expect(splitCommands('echo "x; y" && z')).toEqual(['echo "x; y" ', ' z'])
  expect(splitCommands('cat <<EOF > f\nrm -rf x\nEOF\nls')).toEqual(['cat <<EOF > f', 'ls'])
  expect(splitCommands('make 2>&1 | tee log')).toEqual(['make 2>&1 ', ' tee log'])
  expect(redirectTargets('echo a > "my file" 2>&1 >> log >| x &> /dev/null')).toEqual(['my file', 'x'])
  expect(redirectTargets('echo "a > b"')).toEqual([])
})

# secret-guard

Stops API keys and tokens before they land in a file or in git, and offers to move them into `.env`.

## Install

```
/plugin marketplace add partalemre/MODZ
/plugin install secret-guard@modz
```

Or in one step: `/plugin install secret-guard --marketplace partalemre/MODZ`.

## What it checks

It runs before every `Write`, `Edit`, `MultiEdit` and `NotebookEdit`, and before Bash or PowerShell `git add`, `git commit` and `git push`, in every permission mode.

- `sk-...` keys (Anthropic `sk-ant-...`, OpenAI-style), Stripe `sk_live_` and `rk_live_`, AWS `AKIA...` and `ASIA...` ids and `aws_secret_access_key = ...`, GitHub `ghp_`, `gho_`, `ghu_`, `ghs_`, `ghr_` and `github_pat_`, and `-----BEGIN ... PRIVATE KEY-----`.
- Supabase `service_role` JWTs. The payload is decoded locally; `anon` keys pass.
- Any `*KEY`, `*SECRET`, `*TOKEN` or `*PASSWORD` assignment whose value looks random (at least 12 characters, Shannon entropy of 3.5 or more, and a digit or 24 or more characters). Placeholders (`your-...`, `xxx`, `example`, `${...}`, `process.env...`, member access such as `config.secretKey`) are ignored.
- `git add` of `.env`, `.env.local`, `.env.production` and the like, named directly or picked up by `git add .`. Templates such as `.env.example` are fine. `git commit` scans the added lines of the staged diff (plus the unstaged diff for `-a`) and any staged `.env*` names. Files staged by `git add` are scanned, up to 1 MB each and 300 files. `git push` scans the added lines of each commit no remote has yet (up to 200), one by one, so a key committed and later deleted still counts, and any `.env*` file those commits add.
- **`/ship`.** Claude Code's built-in `/ship` stages, commits and pushes without asking, and its own secret check reads file names only. It runs git through the Bash tool, so the scans above read the contents of what it stages, commits and pushes. A shell command a skill injects itself (`` !`git push` `` in a `SKILL.md`, Claude Code 2.1.332 or later) fires no tool call: the same git scan runs on it too, and as a skill cannot wait for the card, a finding refuses the command outright. If that scan fails, the command is refused too.

When nobody can answer the question (a subagent's call, or a `-p` run with nothing drawing), the call is denied with the reason and nothing is moved.

Not flagged: writing to a `.env*` file itself (that is where secrets belong), setting keys with a dot such as `done-ping.thresholdSeconds`, and fake key-like values in test files (`*.test.ts`, `*.spec.js`, `tests/`, `fixtures/`, `__mocks__/`): generic assignments, and key shapes whose value says it is fake (`test`, `fake`, `dummy`, `mock`, `sample`, `example`, `fixture`).

## What you see

A blocking question with a card above it: red for a leak, amber for an env file. The card names the file or git command, says what it found (`This write has 2 secret keys`, `This commit has ...`, `.env.local is being added to git`), then lists up to 5 findings, each with a detector chip (Anthropic, Stripe, GitHub, Supabase, AWS, Private key, or the variable name), the line, and the value masked (`eyJh****`). The full secret is never shown, logged, or put in a denial message.

```
LEAK BLOCKED · src/lib/supabase.ts
This write has 2 secret keys
  Supabase service_role key  eyJh****  line 4
  Anthropic API key          sk-a****  line 9
```

The question is "How do you want to go on?", the safe fix first, each answer with a line saying what it does:

- **Move keys to .env** (recommended) appends `NAME=value` to the `.env` at the root of the git repository that holds the file (a worktree's own root, never the session's folder when they differ; outside any repository, the session's folder), reusing an entry that holds the same value and renaming a taken name, adds `.env` to that repository's `.gitignore`, and rewrites the write so the code reads the environment: `process.env.NAME` (JS/TS), `os.environ["NAME"]` (Python), `Platform.environment['NAME']` (Dart), `os.Getenv("NAME")` (Go), `ENV["NAME"]` (Ruby), `getenv('NAME')` (PHP), `${NAME}` elsewhere. Claude is told what moved. For git commands, private keys and test files the call is denied with an instruction for Claude to move the secrets itself.
- **Allow once** runs this one call unchanged.
- **Cancel**, dismissing the question, or typing under Other denies the call with a clear reason.

The desktop app draws the card as a picture; the terminal draws the same words as text. The card follows Claude Code's `theme` setting, or `MODZ_THEME=light|dark` in the `env` block of `~/.claude/settings.json`.

While a write waits on the question, the MODZ panel says so at its top (`secret in src/config.ts is waiting`); the line goes with your answer.

## Secrets you paste into a prompt

A key, token or private key you paste into a prompt never reaches the model. The prompt goes out with `⟦secret:1⟧` in its place (the same value always gets the same number), and the system prompt gets one short note telling Claude that each placeholder is a real secret it uses verbatim and never asks for.

- **Bash and PowerShell**: right before a command runs, each placeholder is replaced with the real value. Any echo of a value in a tool's output is turned back into its placeholder before Claude reads it.
- **Files**: a placeholder is never replaced inside a file. A write that holds one shows the card (the placeholder itself, not the value's first characters); **Move keys to .env** writes the real value to `.env` and the file reads it from the environment. **Allow once**, or a write to a `.env` file, keeps the placeholder as written, and Claude is told so.
- A quiet line under the prompt says `1 secret kept out of the chat`; no toast.
- The values live only in the mod's memory for this session: never in `$.store`, `$.state`, a file or a log. `/clear` forgets them; so does a reload of the mod, after which a command that still names a placeholder is stopped with the reason.

## Recording mode

`/rec` turns recording mode on or off for this session (off by default). While it is on, the line under the prompt says `REC`, and the transcript's prompts, replies, tool calls and tool results draw with keys, `NAME=value` env values and e-mail addresses masked (`●●●●Jk`: at most the last two characters). It only changes what is drawn: the transcript and what Claude reads stay as they were. It builds on whatever the rows below it drew, so it works with skins.

## Commands

- `/secret-guard` turns the scan on or off (remembered). Off, pasted secrets also stay in the prompt as typed.
- `/rec` turns recording mode on or off (this session only).

## Settings

There are no plugin options.

## Limits

- It fails closed: if the scan itself crashes on a call that could carry a secret (a file write, `git add`, `git commit`, `git push`), that call is refused with the reason, so a key never slips through a broken check. Any other call goes through.
- Only the text a call adds is scanned (`Edit`'s new string, not the old one).
- Of other shell commands, only text written into a file by a heredoc fed to `cat` or `tee`, or by `echo`/`printf` with `>` or `| tee`, is scanned. A program that writes the file itself (`node -e`, `python -c`, `sed -i`, `cp`) is not.
- A placeholder is replaced in Bash and PowerShell commands only, as raw text: Claude quotes it as it would the value (a `$` inside double quotes would still expand). Other tools get the placeholder.
- The screen still draws a tool's own output record as it came (for example a command that prints the real value); recording mode masks it, and Claude only reads the placeholder.
- Recording mode masks what it can see in one string: a key split across differently colored pieces of a row may stay visible.
- Git runs where the command would run it: the session's folder, a `cd dir` earlier on the same line (`~`, `$HOME` and `$(git rev-parse --show-toplevel)` included; a `cd` inside `( … )` ends with it), or `git -C dir`, and through `sudo`, `env` or `VAR=value`. Text in quotes or a heredoc (a commit message) is never read as a command. A `cd` to a folder named by another variable (`cd "$REPO"`) or `cd -` can't be followed, so that git command is refused with the reason; Claude can run it again with `git -C` and the full path. `git commit` with paths (`git commit -m x src/a.ts`) also scans what those paths hold unstaged.
- A push on the same line as a folder that line makes, or after a script, build, copy or download whose files the line commits, is refused: those files are not there to read before the line runs. `gh repo create … --push` counts as a push. The refusal names the folder to run `git -C <folder> push` in as a command of its own, which is scanned.
- Known gaps: a line that writes a value from the environment into a file (`echo "K=$KEY" > f`) and commits it is not caught. A push names no branch to the scan, so `git push origin other-branch` scans the commits of the branch you are on, and only the newest 200 unpushed commits are read.

Uses no model tokens: it is plain pattern matching. While the session holds a placeholder, the system prompt carries a three-sentence note (~100 input tokens, counted from its words).

## Language

The interface is English. Set `MODZ_LANG=tr` in the `env` block of `~/.claude/settings.json` for Turkish.

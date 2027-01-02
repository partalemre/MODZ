# Reference

Everything the [README](../README.md) leaves out: what each mod does in full, every command, what each mod reads, writes, runs and sends, and the settings that live in a file.

- [Every mod in full](#every-mod-in-full)
- [Commands](#commands)
- [Model tokens](#model-tokens)
- [What each mod can touch](#what-each-mod-can-touch)
- [Settings in a file](#settings-in-a-file)
- [Add your own mod to the panel](#add-your-own-mod-to-the-panel)

## Every mod in full

The nine in **bold** come with `starter`.

| | Mod | What it does |
|---|---|---|
| **Panel** | **`modz`** | The panel itself: one live line per mod and one click to each pane; keeps Claude replying in your language. If a mod does not open its pane, the row says so |
| **Work** | **`savvy-progress`** | Agents pane and progress band: each subagent's progress, cost and time; other chats waiting on you; a home crab that levels up. Finished agents fold away while others run |
| | `savvy-flow` | Orchestrated delivery: the session model plans, tiered worker agents build |
| | **`filetree`** | Files Claude touched this turn, what it is doing now, git status. Does nothing until its pane is opened; before that, one `git status` at session start and one per turn for the panel line |
| | **`plan-steps`** | The plan's steps as Claude works through them; the plan comes back after `/clear` and compaction, and a turn that ends with steps open offers to go on (it waits while background agents or commands still run) |
| | `projects` | Every project in one place: percent, plans, where it stopped, tokens and agents, in the pane and on a full board |
| | `handoff` | Saves working notes before every compaction (yours, automatic or idle) with no model call, and offers them back after with one press. Near auto-compaction it asks once: compact now, or hand off to a fresh chat; your next chat in the repo is offered the note (**Continue from the note**). Notes live in the main repository, so a worktree finds them too |
| | `replay-theater` | Replays the last turn's edits step by step, and earlier turns and past sessions. Opens from `/replay` or the modz row; changes made by shell commands are named as not replayable |
| | `transceiver` | Team chat, one list of who does what for your agents, and zero-token questions between them, on a GitHub repo you share and between your own computers (beta; from its own repo) |
| **Safety** | **`blast-radius`** | Holds a shell command that would lose work (`rm -rf`, `find -delete`, `git reset`/`checkout`/`clean`/`stash drop`/`branch -D`, force or deleting pushes, writes over files, docker, terraform, kubectl and database drops) and shows exactly what it would lose; a command that loses nothing runs, and one nobody can answer (a subagent, `claude -p`) is refused at once. Also holds an edit to a file another chat just changed, says when a push goes to a repository that isn't yours, lets the session's own scratchpad be, and checks other commands against your `.claude/house-rules.md` |
| | **`secret-guard`** | Stops keys and tokens in writes, edits, `git add`, commits and pushes (so `/ship` too), including text a Bash command writes with `echo`, `printf`, `tee` or a heredoc; covers Slack, Google, GitLab, Hugging Face, SendGrid, Supabase, Stripe, database URLs and more. If the guard itself fails, the write is blocked. Keeps pasted keys out of the chat as placeholders; `/rec` masks keys, env values and e-mail addresses on screen |
| | **`checkpoint`** | A silent git snapshot before each turn's first write (a file tool, or a Bash command that may write); undo a turn. Each session in each worktree sees only its own checkpoints; undo also restores the staging area. Git-ignored files such as `.env` are not covered |
| | `test-badge` | After you allow it once per folder (it shows the exact command), runs tests and lint in the package you edited and shows the result; a failed run is offered to your next prompt; watches your PR's GitHub CI |
| | `pr-card` | A card in the conversation for a PR Claude opens, also one the branch already has or the GitHub MCP opened. It runs no poller of its own. In the terminal it shows checks, review and merge state; on the desktop it adds the files with the largest changes |
| **Meter** | `session-budget` | A spend budget per session, with a stop at 100%; asks before new subagents when the 5-hour window runs low. Without a 5-hour reading it uses the weekly window; on a subscription, dollars are at list price. With `hud-pro` installed it shows as a section of the Usage pane |
| | `cache-tax` | Prices a cold send, a model change included, and can keep the prompt cache warm through breaks. Keepwarm starts only from `/keepwarm` or the card's Pay and send, and stops after 12 pings. With `hud-pro` installed it shows as a section of the Usage pane |
| | **`hud-pro`** | One line with the 5-hour and 7-day limits, context and cost; when the 5-hour window fills; what fills the context and how many turns are left; 7 and 30 days of usage history. The band above the prompt shows alerts only on the desktop and the full line in the terminal (`/hud band auto\|always\|alerts`). Its pane is the one place for usage: limits, then **Pace**, each turn's share of the 5-hour window (the weekly one if there is no 5-hour reading), the burn rate, and when the window fills at this pace compared with when it resets; with too few readings it says so instead of guessing. One quiet line above the prompt appears only when a turn takes 10 or more points of the 5-hour window (3 or more of the weekly one) or the pace would fill the window before it resets |
| | `effort-router` | Shows each turn's effort and model; can send light prompts at low effort. A short follow-up goes at your own effort; a lowered turn says so, with a button to re-send at yours. With `hud-pro` installed it shows as a section of the Usage pane |
| **Comfort** | `done-ping` | A notification when a long turn ends or Claude waits on you, a line when another session waits on you, optional sound packs. On the desktop it stays quiet unless tests failed or the turn ended on an error |
| | `refusal-card` | When the model's safeguards flag your request and the turn stops, a card above the prompt shows what you asked, with one press that puts a `/feedback` false-positive report in the prompt box. Nothing is sent until you press Enter there and confirm Claude Code's own form |
| | `reflect-mod` | Saves corrections worth keeping to your CLAUDE.md (this project by default); `/reflect-undo` takes the last one back out; `/mine` turns friction that repeats across past chats into ideas |
| | **`skins`** | The living view behind the chat, with the crabs on it or without: your place, season and hour, and its real weather if you allow it (`/skin place`, `/skin weather`); themes for the transcript, switched live with `/skin`; small ASCII scenes above the prompt. It never cuts output short and leaves MCP tool rows as they are |
| | `wrapped` | Your year with Claude Code as a story (on macOS also as a video), read from your own transcripts: which agents did the work, month by month; it says what kind of work it was (Game, TypeScript file), and real names show only if you press for them |
| | `terminal-browser` | A browser inside the terminal that the agent can drive. Terminal only; needs the external `terminal-browser` CLI |

## Commands

| Command | Mod | What it does |
|---|---|---|
| `/modz [help]` | `modz` | Opens the modz panel; `help` lists every installed mod's commands and settings |
| `/agents-info` | `savvy-progress` | Opens or closes the Agents pane |
| `/filetree [path]` | `filetree` | Opens the file tree |
| `/steps` | `plan-steps` | Opens the plan steps pane |
| `/projects` | `projects` | Opens the all-projects board |
| `/handoff [show]` | `handoff` | Writes a handoff note now; `show` opens its pane |
| `/secret-guard` | `secret-guard` | Turns the secret scan on or off |
| `/rec` | `secret-guard` | Recording mode: masks keys, env values and e-mail addresses on screen |
| `/checkpoint` | `checkpoint` | Turns the snapshots on or off |
| `/checkpoints` | `checkpoint` | Lists the checkpoints; undoes a turn |
| `/test-badge` | `test-badge` | Turns the checks on or off; `run` runs them now, `details` opens the pane |
| `/replay` | `replay-theater` | Steps through the last turn's edits; `turns` or `sessions` go further back |
| `/budget` | `session-budget` | Sets a session budget (share of the 5-hour limit, or dollars) or the spawn brake |
| `/session-budget` | `session-budget` | Turns the budget warning, check and brake on or off |
| `/keepwarm [6h\|always\|off\|status]` | `cache-tax` | Starts, stops or shows the cache keepwarm |
| `/cache-tax [status\|guard warn\|guard refuse]` | `cache-tax` | Shows the cache state; sets the cold-send guard |
| `/hud` | `hud-pro` | Shows or hides the HUD line; `full` opens limit details; `band auto\|always\|alerts` picks the band |
| `/effort-router` | `effort-router` | Opens its section of the Usage pane (its own pane without `hud-pro`) |
| `/done-ping` | `done-ping` | Turns notifications on or off; `test` sends one |
| `/reflect-queue` | `reflect-mod` | Lists the rules found here and their state |
| `/reflect-pause` | `reflect-mod` | Pauses or resumes the check of your prompts |
| `/reflect-undo` | `reflect-mod` | Takes the last saved rule back out of CLAUDE.md |
| `/mine` | `reflect-mod` | Finds what keeps repeating in your recent chats |
| `/skin [gallery\|name\|list\|off\|scene ...]` | `skins` | Opens the skin settings or switches a skin; `/skin place <city>\|auto` moves the view, `/skin weather on\|off` has it follow the real weather |
| `/wrapped [year]` | `wrapped` | Your year with Claude Code as a card; on macOS also as a video |
| `/browser [url]` | `terminal-browser` | Opens the terminal browser (terminal only) |

## Model tokens

Most mods use no model tokens. These can, each with the cheapest model and never more than one call per event:

- `reflect-mod`: one small check per correction it finds, and one per `/mine`.
- `cache-tax`: keepwarm sends a request, only when you start it, at most 12 times a window.
- `handoff`: one summary per handoff note (`summarize`, on by default; the note is written without it too).
- `effort-router`: one check per prompt, only in `auto` mode (prompts of 12 words or fewer inside a normal or deep task are never judged).
- `blast-radius`: one check per command it judges, only when `.claude/house-rules.md` exists.
- `replay-theater`: one call when a step has no description of its own.
- Transceiver's free-form `ask`: a small model on the other side, at most ten a day per room.

Four mods add a short section to the system prompt: `plan-steps` (while it brings a plan back), `secret-guard` (while placeholders exist), `handoff` (after you press Continue from the note) and `reflect-mod` (the rules saved this session).

## What each mod can touch

Read from the code, not from a promise. "Store" is the mod's own file in `~/.claude`; every mod also keeps session state in memory.

| Mod | Reads | Writes | Runs | Network | Model |
|---|---|---|---|---|---|
| `modz` | marketplace, settings | store; with `keepUpdated` on (off by default), once, `autoUpdate` for its marketplace in user settings | `git ls-remote` | GitHub: the MODZ repo's latest commit, once a session | |
| `savvy-progress` | transcript | store | | Open-Meteo, only after you say yes to real weather (`/skin weather on`, or `MODZ_WEATHER=on`) | agents you start |
| `savvy-flow` | | | | | its worker agents |
| `filetree` | project files (once opened) | | `git`, `open` | | |
| `plan-steps` | task list, plan file | store | | | |
| `projects` | transcripts, plan files, README | `<config>/modz-projects/`, store | `awk`, `tail`, `git`, `open` | | optional, per project on press |
| `transceiver` | repo, git | its room | `git` | claude.ai | free-form `ask` |
| `handoff` | transcript, plan | `.claude/handoff/*.md` in the main repository, store | `git status`, `git rev-parse`, `rm` (own notes) | | optional |
| `blast-radius` | `.claude/house-rules.md` | store | `git`, a read-only look at what a held command would touch; `gh api user` once per session when Claude pushes | | with house rules |
| `secret-guard` | written files, Bash write commands | `.env`, `.gitignore` (on your press) | `git` | | |
| `checkpoint` | | store, git refs, shadow repo under `~/.cache` | `git` | | |
| `test-badge` | project files | store | your test and lint commands, `git`, `gh` | GitHub, through `gh` | |
| `pr-card` | | | `gh` | GitHub, through `gh` | |
| `replay-theater` | transcripts | store | | | rarely |
| `session-budget` | | store | | | |
| `cache-tax` | | store | | | when keepwarm runs |
| `hud-pro` | context breakdown | store | | | |
| `effort-router` | prompts | store | | | `auto` only |
| `done-ping` | | store | `osascript`, `terminal-notifier`, `afplay` | | |
| `refusal-card` | your last prompt | the prompt box (on your press) | | | |
| `reflect-mod` | transcripts, CLAUDE.md | CLAUDE.md (on your press), store | `tail` | | yes |
| `skins` | settings | store | | Open-Meteo: the name of a city you type as your place, unless MODZ knows it | |
| `terminal-browser` | web pages | | the `terminal-browser` CLI | yes | |

## Settings in a file

Most settings are in the panel, under **Settings**. Two are read from the `env` block of `~/.claude/settings.json` (on Windows `%USERPROFILE%\.claude\settings.json`), and count from the next chat on:

```json
{ "env": { "MODZ_LANG": "tr", "CLAUDE_CODE_ARTIFACT": "1" } }
```

- `MODZ_LANG`: `tr` for a Turkish interface. English when it is not set.
- `CLAUDE_CODE_ARTIFACT`: only for Transceiver, and only where Claude Code runs inside another app (an IDE, `claude -p`, an SDK host). The desktop app and the plain terminal do not need it.

## Add your own mod to the panel

The panel lists any mod that reports to it, with no change to modz. Your mod talks to it through `$.state`:

1. **Report a line.** Write your own `{ plugin: '<your-mod>', key: 'hub' }` value: `{ pane, detail, tone, at }`, plus your row's `title`, `hint`, `icon` (a kit icon name), `section` (`work`, `safety` or `meter`) and an optional `badge`. `tone` is `idle`, `live`, `ok`, `warn` or `bad`; write it only when the text changes. A card may also carry `live: { lines: [{ label, since?, value? }], more? }` to put running work on the panel itself; give `since` (a start time in ms) and the panel tells the elapsed time. Two more optional fields: `meters: [{ label, left, tone }]` (up to three, `left` is the percent that remains) draws bars, and `ask: { label, text }` adds a button that sends `text` to Claude as the person's own message; with `act` in place of `text` the press comes back to your mod as `{ plugin: 'modz', key: 'act' }` = `{ page, action }`. `note` is one line on why, and `isBusy: true` shows the label as plain words while the work runs.
2. **Open on request.** Hook `state.set` on `{ plugin: 'modz', key: 'open' }`; when its `pane` is yours, call `$.ui.open({ id, title, focus: true })`.
3. **Offer the way back.** While `{ plugin: 'modz', key: 'isOn' }` is `true`, draw `HomeButton` from [`kit/home.tsx`](../kit/home.tsx) first in your pane; its press writes your own `{ plugin: '<your-mod>', key: 'home' }` as `{ at }`.

[DESIGN.md §9](../DESIGN.md) has the full contract, and [`mods/modz/types/index.d.ts`](../mods/modz/types/index.d.ts) the types. `bin/modz new <name>` starts a mod from the template.

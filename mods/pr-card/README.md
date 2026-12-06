# pr-card

Whenever Claude works on a pull request (`gh pr create`, `merge`, `view`, `checks`, `ready`, `edit`, `close`, `reopen`, `review`, `comment` or `checkout` in the Bash tool, or the GitHub MCP server's PR tools), draws a card in the conversation under that run of commands. One PR keeps one card: it moves to the PR's latest run.

## Install

```
/plugin marketplace add partalemre/MODZ
/plugin install pr-card@modz
```

## What it shows

- **Desktop app:** a state pill in GitHub's colours (open, draft, merged, closed), repository and number, title, who opened it and when it was opened, merged or closed; for an open PR its checks, review and mergeability; files, `+`/`−` counts with a bar of added against removed, and a row of changed files, largest change first. Until `gh` has answered, nothing is drawn.
- **Terminal:** state (open, draft, merged, closed), repository and number, title, who and when; checks (passed, running or failed, with the names of the failing ones); review decision and mergeability (ready, conflicts, blocked, behind base); the files with the largest changes.

Set `MODZ_LANG=tr` for Turkish.

## How it stays fresh

One `gh pr view` when a PR is first seen, and again on **Refresh**. pr-card runs no poller of its own: where [test-badge](../test-badge) is installed, its CI watch is the one poller of the PR's checks, and the terminal card shows its newer answer (checks, and a PR it saw merged or closed).

At session start and on a resume it looks once for the branch's open PR, so a run that opened it earlier draws its card again.

It uses no model tokens and writes nothing to disk.

## Limits

- A command that names its PR by number (`gh pr merge 7`), or not at all, is looked up with `gh pr view` in the session's folder. One that first runs `cd` somewhere else is skipped rather than guessed at.
- The desktop app draws a PR card of its own when a message carries a PR link; that one is the app's, and may stand beside this one.

- A PR opened on the GitHub website is picked up only as the branch's open PR; it has no run of commands to draw under.
- `$.ui.place` rows do not reach the desktop app yet (app 4.16336.0, November 2026), so the card is drawn through the `ToolGroup` row of the run that opened the PR.

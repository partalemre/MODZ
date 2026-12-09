# projects

Every project you worked on with Claude Code, in one place: how far along it is, its plans, every chat with its step
lists, where it stopped, what it cost in tokens and which agents ran. `/projects` or the MODZ panel opens the pane; **Open full board** opens the same
thing large in your browser.

## Where each number comes from

- **Percent.** Never invented. `~72%` is Claude's estimate (one small `haiku` call per project, only when you press
  Estimate; it reads the README, progress notes, plans and commits, and goes stale when commits land). `75%` without
  the `~` counts ticked steps in plan files. A plan nobody ticked counts for nothing, and with neither you see `—`.
- **Tokens.** Summed from `<config>/projects/**/*.jsonl`, subagents included. "Spent" is fresh input + cache writes +
  output; cache reads are shown apart. An answer a resumed chat or a helper copied into its own file counts once, in
  the file that wrote it first. "Last 7 days" adds each answer by the hour it was written.
- **Where it stopped.** The end of the newest session that did real work: closing recap, last reply, last request, task list; plus git.
- **Chats.** Every chat that did work in the project (the newest 60), each with the step lists its calls built: the
  desktop plan (`update_plan`, ticked off by its wrap-up) or the task list. When a chat moves to a new task its earlier
  list is kept. The project line adds every list up and names the steps no chat finished; a step counts as under way
  only in a live chat. These counts never feed the percent.
- **Agents.** Each subagent's transcript and its `.meta.json`.

A project is a git repository (worktrees and inner folders join it), or a folder with plans, above 100k tokens. The
rest is summed in one line. **Hide from the list** removes a row; the list offers it back.

## Requests

Every request you made in a project, kept in one ordered list with its state, so nothing you asked is lost.

- **Where it lives.** One plain JSON file per project, `<config>/modz-projects/ledger/<name>.json`: any tool or agent
  can read it, the ones without this mod included. Worktrees, clones and copies share their project's file.
- **Who says the state.** A state is stated, never measured: the chat that did the work records it with the
  `requests` tool (`mcp__projects__requests`), **Compile past requests** fills in the past, and you answer in the
  pane with **Saw it** or **Drop**. Your word stands over a chat's, a chat's over Compile's; only you mark a request
  seen, and dropping one needs a reason. A ticked plan step never proves a request was met.
- **What a chat is told.** At its start, the main chat gets a few lines: how many requests are not finished, the
  newest eight, and the file's path. A later prompt gets one line, only when the list changed since that chat looked.
- **Cost.** Zero tokens unless you press Compile: it sends your past messages that no row holds yet to `haiku`, 30 at
  a time. The context lines cost a few dozen to about 250 tokens per chat.

## Cost and privacy

Zero tokens unless you press Estimate. The first read takes a few minutes on a large history, then only changed files
are read. Everything stays on disk in `<config>/modz-projects/`, including your last prompts and every chat's title and steps in `data.js`.

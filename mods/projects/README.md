# projects

Every project you worked on with Claude Code, in one place, answering four questions in order: what did I ask, how
much of it is done, what is missing, what comes next. `/projects` or the MODZ panel opens the pane; **Open full board**
opens the same thing large in your browser.

## The two pages

- **The board** (`<config>/modz-projects/index.html`): one row per project. A project with a request list says "197 of
  219 requests done", draws the four states as one band and names the next request; one without a list says so and
  shows its last topic instead of a number.
- **A project's page** (`p/<name>.html`): the same sentence large, one square per request in the order you asked (a
  press opens it), then what is being worked on now, what is next and what was finished last. Below, every request
  with its note, your own words, the plan that served it and who worked on it (Claude's helpers by trade, and the runs
  handed to Codex or Antigravity), listed by state, by topic or in asking order. Conversations no row holds yet stay
  visible at the end, so nothing you asked drops out of sight.
- **The pane** (in the app): the list gives each project its "197/219", the band and the next request; a project
  opened gives the same sentence, **Open the project page**, the requests waiting for your look (five at a time, each
  with **Saw it**), what is next, the latest changes and chats, and one closed **Details** fold for the rest.
- **Who is at work.** Above the board's list, each project with a live chat shows its agents as small figures: the
  main agent, each helper dressed by its trade, and a run handed to Codex or Antigravity. A board file older than
  three minutes shows them standing still under the time it was read, never as working now.
- **Kept up to date without the pane.** A change to the request list and the end of each turn rewrite that project's
  page and board row; a board older than ten minutes is read again whole, and the projects without a page get one,
  three a read. The pages re-read their data every few seconds, so a tab left open follows the work.

## Where each number comes from

- **Requests done.** A project with a request list is counted from it: finished rows (live or seen) over all rows
  that were not dropped. That is the project's percent on the board and the page, and no estimate stands beside it.
- **Whose move.** A row can say whom it waits on (`waits`: `owner` for a step only you can take, `other` for another
  person); the chat that records the row sets it. Those rows are shown apart and are not counted as agent work left.
- **Time left.** The working time of the agents' turns that served each finished request is measured. With 30 or
  more measured, the rows still the agents' to do get a span: 0.6 × the median to 2 × the mean of the newest 30, per
  row. Tried against the past on the largest list, that span held 77% of the next three requests' totals and 89% of
  the next eight. It is agent working time, never calendar time, and under 30 measured rows nothing is said.
- **Percent without a list.** Never invented. `~72%` is Claude's estimate (one small `haiku` call per project, only when you press
  Estimate; it reads the README, progress notes, plans and commits, and goes stale when commits land). `75%` without
  the `~` counts ticked steps in plan files. A plan nobody ticked counts for nothing, and with neither you see `—`.
- **Tokens.** Summed from `<config>/projects/**/*.jsonl`, subagents included. "Spent" is fresh input + cache writes +
  output; cache reads are shown apart (a tool that adds them in shows a number many times larger for the same chat).
  A call an answer made to an advisor model is counted too, at that model's price. An answer a resumed chat or a helper copied into its own file counts once, in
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
  A compile that meets a row already there only adds the messages it found; it never changes the row's words, state
  or note.
- **What a chat is told.** At its start, the main chat gets a few lines: how many requests are not finished, the
  newest eight, and the file's path. A later prompt gets one line, only when the list changed since that chat looked.
- **Topic.** A row can carry a short topic (the part of the product it belongs to); the page groups by it.
- **Cost.** Compile sends your past messages that no row holds yet to `haiku`, 30 at a time: all of them when you
  press it, and on its own at most two calls an hour and six runs a day per project, only for chats that have been
  still for half an hour and never for the chat at work. Each run on its own is logged (when, calls, characters) in
  `compiles/<name>.json`. The context lines cost a few dozen to about 250 tokens per chat.

## A copy to publish

`bun tools/board/artifact.ts` writes the board and every project's page as one self-contained file
(`<config>/modz-projects/artifact/index.html`) that can be put up as a private page. Less leaves the machine than
the pages on disk show: the words of your messages and of the replies are left out, home paths are shortened,
anything shaped like a key, a token or an address is masked, and the file is not written while a scan still finds
one. Two files of your own beside the data shape it, both optional:

- `links.js` (`window.BOARD_LINKS=[{"label":…,"href":…}]`): links to other pages of yours, shown at the top of the
  board, on disk and in the copy.
- `counted-only.json` (`["Folder-name"]`): projects published as counts only, with no request, title or plan worded.

The copy is as old as its last build: figures move only when it is opened within three minutes of that read.

## Cost and privacy

Estimate costs tokens only when you press it; the compile on its own is described above. The first read takes a few minutes on a large history, then only changed files
are read. Everything stays on disk in `<config>/modz-projects/`, including your last prompts and every chat's title and steps in `data.js`.
Work handed to other tools is read from their own records on this machine (`~/.codex/sessions`, Antigravity's summary
database), never from their sign-in files: the title, the model, the token count and the first few hundred characters
of what was asked and answered are kept in `outside/codex.json` and in the project's page data.

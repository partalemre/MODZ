# modz

The MODZ panel: one live line from every installed mod, and one click to open any mod's own pane.

## Install

```
/plugin marketplace add partalemre/MODZ
/plugin install modz@modz
```

Or in one step: `/plugin install modz --marketplace partalemre/MODZ`.

Install this first, then the mods you want. Start a new session, or run `/reload-plugins` in an open one.

## What you see

The panel stays closed until you ask for it: `/modz`, or a press on **modz** under the prompt, opens it on the right. In the desktop app the prompt footer also carries a dim **modz panel** button (**modz paneli** in Turkish) beside the mode labels: one press brings the panel back (over any mod's pane); it never puts it away (the panel's own ✕ closes it) and never takes the keyboard from the prompt.

- **One sentence at the top** (desktop): whether Claude waits for your answer, something needs you, Claude is working, it is your turn, the plan is done, or Claude is ready. Under it, while a plan has steps left, a bar, how many are done and to go, and **Carry on** once Claude has stopped.
- **Your last request** (desktop), once Claude has answered: what you asked, the files it changed (press one to open it), **See what changed** and **Take it back**. One record per chat is kept on this computer, for the last 40 chats.
- **What is left** of the 5-hour allowance, the weekly allowance and the chat's memory, as bars (with `hud-pro`). Once the chat's memory is 70% full, **Summarize now** stands under them: a summary makes room and the chat goes on.
- **Needs you** and **Now**, above the sections, so a working day needs no pane swap: first any mod that fails or asks something of you, then the plan's current step, each running agent (its task, how long it has run, its cost once it has one; three by name, the rest as "+2 more") and anything else that runs. In the terminal a primary button also opens the mod that leads (for example "Open Tests"). A press on a row's name opens that mod's page. When tests fail, **Ask Claude to fix it** sends the request for you. A row lifted here is that mod's row, moved: it is not drawn again in its section, and a section left with no rows has no heading.
- **A first-time card** (desktop) says in three lines what the panel is for; **Got it** puts it away for good.
- **Rows in four sections** (Work, Safety, Meters & settings, and Upkeep, folded), each with the mod's short report on the same line; the row's name is the button that opens it. On the desktop the headings and explanations go once you press **Got it**. In the terminal the rows also have number keys (`1` to `9`, then `0`).

| Section | Row | Mod |
|---|---|---|
| Work | Plan | `plan-steps` |
| | Agents | `savvy-progress` |
| | Files | `filetree` |
| | Watch last turn | `replay-theater` |
| | Team messages (beta) | `transceiver` |
| Safety | Tests | `test-badge` |
| | Restore points | `checkpoint` |
| Meter | Usage | `hud-pro` |
| | Thinking level | `effort-router` (inside Usage while `hud-pro` runs; a row of its own only without it) |
| | Note for the next chat | `handoff` |
| | Look | `skins` |
| Upkeep | Mods | `modz` (the catalog below) |
| | Tool connections | `modz` (below) |
| | Unused add-ons | `modz` (below) |
| | Updates | `modz` |

A row shows for a mod the marketplace lists as on, or for a mod that has reported a line. Each mod reports one short line (cut at 200 characters) with a tone: idle, live, ok, warn or bad. Mods that draw no pane of their own (`blast-radius`, `secret-guard`, `session-budget`, `cache-tax`, `done-ping`, `reflect-mod`, `terminal-browser`) have no row.

With only `modz` installed the panel has one row; it says so and offers an **Add mods** row, which opens the Mods pane.

While `hud-pro` runs, its Usage pane hosts `session-budget`, `cache-tax` and `effort-router`: they have no row of their own on the panel (no Effort row), and the Usage row leads to all of them.

**The Mods pane** (the last row, or its tab beside the panel) starts with what you can act on. **Not installed** gives each missing mod's exact install line (`/plugin install <name>@modz`) as text you can select, with a **Copy** button, the core set first: `savvy-progress`, `plan-steps`, `filetree`, `blast-radius`, `secret-guard`, `checkpoint`, `hud-pro`. Then it lists every mod in the marketplace: its version, whether it is on, whether its `plugin.json` could be read (healthy or broken), its group (Look, Safety, Meter, Flow), where it draws (desktop, terminal), the project it is adapted from, and, for an installed mod, its slash commands and the options it has under `/plugin`. The head says how many are on and whether all are healthy. It reads the marketplace's `marketplace.json` and each mod's `plugin.json` from disk, and says "Catalog could not be read" if it can't find them.

**Tool connections** lists the session's outside tools (MCP servers) by state: broken, connecting, waiting for a sign-in, working. Its row says how many are broken or waiting, and only a broken one warns. Which servers failed is asked from the engine when you open the pane or press **Look again** (one tool-search call that matches nothing); the waiting ones come from Claude Code's own `mcp-needs-auth-cache.json`, entries of the last day.

**Unused add-ons** lists the plugins and skills you have not used in 30 days, the heaviest first, with what each one's listing costs every chat (the engine's own estimate, as `/context` counts it) and when it was last used (Claude Code's `skillUsage` counts in `.claude.json`). A plugin is weighed whole: one use of any of its skills keeps it off the list. A plugin your settings switch on gets its `/plugin disable <name>@<marketplace>` line with a **Copy** button; nothing is switched off for you. MCP servers are not weighed: Claude Code keeps no use count for them.

Both rows are read when the session starts, when a mod reports and when the hub comes forward, a minute apart at most; a quiet session reads nothing. A session with no outside tool has no Tool connections row, and one whose use counts cannot be read has no Unused add-ons row.

The desktop app draws the panel as pictures; the terminal draws the same as text. The two panes above are plain text on both, so a name or a line can be selected.

## Commands

- `/modz` opens the panel and brings it forward. Before a chat starts the desktop's menu lists it as `modz:modz`; picked there it does the same, with no model turn.
- `/modz check` prints what Claude Code answers in this chat (its version, where the chat draws, the cost reading, the small model), each with ✓ or ✗: the first thing to run when a panel shows 0 or a mod stays quiet.
- `/modz help` prints one index: every installed mod's slash commands, the options it has under `/plugin`, and the install line of each mod that is not installed.
- **modz panel** in the desktop prompt footer opens the panel or brings it back.

## Settings

| Option | Default | Meaning |
|---|---|---|
| `openOnStart` | `false` | Open the MODZ panel on the right at every session start. |
| `keepUpdated` | `false` | Turn on Claude Code's own auto-update for the MODZ marketplace (once). |
| `keepReplyLanguage` | `true` | Keep Claude's replies in your language (below). |
| `sayWhy` | `false` | Once a turn, ask Claude to write one short sentence before each step saying what and why. |
| `plainWords` | `true` | Under every tool call in the conversation, one everyday sentence saying what it does. |

The panel's theme follows Claude Code's `theme` setting.

Uses no model tokens. It only reads local files and the lines the other mods report.

## Reply language

Claude's replies can drift to English right after English tool output or a subagent's English report, even when you write in another language ([anthropics/claude-code#96326](https://github.com/anthropics/claude-code/issues/96326)). The hub adds one short line to the model's context for its next reply ("Reply in Turkish, the user's language; keep code, paths and identifiers as they are.") after the first tool result in a turn that reads as English prose. Short output, code, data and output already in your language get nothing, and it never fires twice in one turn.

The language is Claude Code's own `language` setting when you set one, else Turkish when `MODZ_LANG=tr`; with neither (or English) it does nothing. It is a word-count check, no model call. Only Turkish output is recognised as already in your language; for any other `language` the check is on the English alone. Turn it off with `keepReplyLanguage`.

## Language

The interface is English. Set `MODZ_LANG=tr` in the `env` block of `~/.claude/settings.json` for Turkish.

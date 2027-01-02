<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/hero-dark.svg">
    <img src="docs/img/hero-light.svg" width="420" alt="modz">
  </picture>
</p>

<h3 align="center">See what Claude is doing, and what it needs from you.</h3>

<p align="center">Mods for Claude Code: one panel beside the chat, and behind it a living view of the place you are in.<br>On Mac and Windows. Free, MIT.</p>

<p align="center"><img src="docs/img/window.jpg" alt="The Claude window at dusk in Istanbul. On the right the modz panel says Claude is working, nothing is needed from you now, 3 of 6 steps done, and how much of the allowance is left. Behind the chat lies the old city across the water, and on the message box three crabs walk the plan: Claude and its two helpers"></p>

## Install

One line, the same on Mac and Windows. Paste it into a terminal:

```
claude plugin install starter --marketplace partalemre/MODZ
```

**No terminal?** In the Claude desktop app, send this to Claude in a Code chat:

```
Run this for me: claude plugin install starter --marketplace partalemre/MODZ
```

Then open a new chat and press **modz** under the message box. The panel opens on the right.

That brings the nine core mods. To get all 24, write `everything` instead of `starter`; to add one later, open **Mods** in the panel and press **Copy** beside it. It needs Claude Code 2.1.295 or later.

## What you get

**The panel answers two questions first:** what is Claude doing, and does it need you. When a request is done it names the files that changed, and **Take it back** undoes them. What is left of your allowance is always in sight.

<img src="docs/img/panel.jpg" alt="The panel in three moments. Claude at work: 3 of 6 steps done, two helpers out. It needs you: a failed test and a command that waits for a yes. Your turn: your last request, the three files it changed, and buttons to see what changed or take it back">

**Nothing is lost behind your back.** A command that would delete work stops and shows what would go. You choose. A command that would lose nothing just runs.

<img src="docs/img/held.jpg" alt="A held command, rm -rf old-forms. The card says it would delete 4 files that were never saved as a version, lists them, and offers Run anyway and Keep my work">

**The scene is the progress bar.** The line on the message box is the plan: a tick for each finished step, a flag at the end. Claude is the big crab and its helpers walk beside it, each seen at its work: an edit is a small tower, a command a screen, a search a hole in the ground. When a step is done they walk on to the next.

<img src="docs/img/skies.jpg" alt="The same window in four seasons: cherry blossom in the light theme, autumn rain, snow, and a summer night">

**The view is where you are.** The sky keeps your hour and your season, and the land is your own: nine cities have their skyline (Istanbul, Ankara, Izmir, London, Paris, Berlin, New York, San Francisco, Tokyo), and everywhere else gets its kind of land, from a mountain lake to a desert. The place comes from your computer's time zone. To be somewhere else, type a city under **Look › Customise › Place and weather**.

<img src="docs/img/places.jpg" alt="Nine windows, nine places: Istanbul on a spring morning, London in the rain, Paris on an autumn evening, New York in snow, San Francisco in summer, Tokyo in cherry blossom, a lake by the mountains, a desert at sunset and a northern night">

**Real weather, if you allow it.** With **Real weather** on, it rains behind the chat when it rains outside, and the grass turns white when snow lies. Only the place's position, rounded to a town's width, goes to [Open-Meteo](https://open-meteo.com): no account, nothing else.

All of this is off until you choose it: open **Look** in the panel and press **With crabs**. It is drawn in the desktop app; in the terminal the panels are text.

## The mods

Each one installs, updates and switches off by itself. The nine in **bold** come with `starter`.

| | Mod | What it does |
|---|---|---|
| **Work** | **Panel** `modz` | What Claude is doing and what it needs from you |
| | **Agents** `savvy-progress` | Each helper's task, time and cost; the crabs |
| | **Plan** `plan-steps` | The plan's steps, and where the work is. It survives `/clear` |
| | **Files** `filetree` | The files Claude touched, and what changed in them |
| | Projects `projects` | Every project in one place: how far, where it stopped |
| | Note for the next chat `handoff` | Writes a note before the chat's memory fills, and offers it to your next chat |
| | Watch last turn `replay-theater` | Plays back the last edits, step by step |
| | Change request card `pr-card` | The pull request Claude opened, as a card in the chat |
| | Worker agents `savvy-flow` | One model plans, cheaper ones build |
| | Team messages `transceiver` | Chats between your computers, and with your team. Beta, from [its own repo](https://github.com/partalemre/transceiver) |
| **Safety** | **Risky command brake** `blast-radius` | Holds a command that would lose work, and shows what would go |
| | **Secret key guard** `secret-guard` | Stops keys and tokens before they reach a file or a commit |
| | **Restore points** `checkpoint` | A quiet restore point before every turn, so a turn can be undone |
| | Tests `test-badge` | Runs your tests when code changes, once you allow it |
| **Meters** | **Usage** `hud-pro` | How much of your allowance is left, and what fills the chat's memory |
| | Spending cap `session-budget` | Warns at 80% of the budget you set for a chat, asks at 100% |
| | Ready after a break `cache-tax` | Says what coming back to a cold chat costs, and can keep it warm |
| | Thinking level `effort-router` | How hard Claude thought; less for light requests, if you want |
| **Comfort** | **Look** `skins` | The view behind the chat, and eight colour themes |
| | Notifications `done-ping` | A ping when a long turn ends or Claude waits for you |
| | Remembered corrections `reflect-mod` | Turns your corrections into lasting rules, when you say so |
| | False flag report `refusal-card` | If a turn is stopped wrongly, writes the report for you to send |
| | Your year `wrapped` | Your year with Claude Code as a story to share; on a Mac also as a video |
| | Terminal browser `terminal-browser` | A browser inside the terminal. Needs its own command-line tool |

Most of them use no model tokens. [The reference](docs/REFERENCE.md) has the rest: each mod in full, every command, and [what each mod reads, writes, runs and sends](docs/REFERENCE.md#what-each-mod-can-touch).

## Good to know

- **Make it yours.** **Customize**, at the bottom of the panel, moves rows and hides the ones you do not use. **Settings** holds notifications, plain words and the rest. A change counts from the next chat on.
- **Turkish.** Add `"env": { "MODZ_LANG": "tr" }` to `~/.claude/settings.json`, or ask Claude to. ([More](docs/REFERENCE.md#settings-in-a-file))
- **Updates are yours to choose.** The panel says when a new version is out. Automatic updates are off until you turn them on under **Updates**. See [SECURITY.md](SECURITY.md).
- **Where it was tried.** Claude Code 2.1.332 in the terminal and 2.1.330 in the desktop app. The automatic tests run on Linux and Windows.
- **Remove it.** `claude plugin uninstall starter@modz --prune` takes the set away with everything it brought. One mod alone: `claude plugin uninstall <name>@modz`.
- **The pictures** are drawn by the mods' own code from made-up work. So is [the 52-second film](https://partalemre.github.io/MODZ/#film).

## For AI agents

If a person asks you to install modz, do exactly this. Every step is safe to repeat.

1. `claude --version` must print 2.1.295 or later. If it is older, ask the person to update Claude Code first.
2. `claude plugin install starter --marketplace partalemre/MODZ`. It brings `modz savvy-progress plan-steps filetree blast-radius secret-guard checkpoint hud-pro skins`. If the person wants every mod, install `everything` instead; for single extras, `claude plugin install <name>@modz`.
3. `claude plugin list` must show each of them as enabled, without an error.
4. Tell the person to open a new chat (or run `/reload-plugins` in an open terminal session) and press **modz** under the message box.

Merge settings into `~/.claude/settings.json`; never overwrite the file. The same steps for machines: [llms.txt](https://partalemre.github.io/MODZ/llms.txt).

## Develop

`mods/<name>/` holds each mod; `kit/` is the shared drawing kit, copied into the mods by `bin/kit-sync`.

- **Build.** A session loads `mods/<name>/hooks/bundle.js`, never the `.ts` files beside it: one plain file per mod starts a session many times faster than the engine reading each source file. After any edit under `hooks/`, run `bin/modz build [name]` (needs [bun](https://bun.sh)) and commit the bundle with the change; `bin/modz check` builds first.
- **Unit checks.** `bin/modz check [name]` validates each mod and runs its tests, on both the terminal engine and the desktop app's engine.
- **End to end.** `bin/modz desk` starts a real session, speaks the desktop app's own protocol to it, and clicks through every panel. Run both before opening a pull request.
- **Seeing it.** An agent cannot see the desktop app, so `bin/modz shot [--pane] [--title t]` saves the Claude window as a PNG, even when another window covers it. Mods load when a session starts: to look at fresh code, open a new session in its own window and shoot it with `--title`.
- **Releases.** No mod sets `version`: Claude Code then versions each one by its commit, so every push to `main` reaches every user who updates (or opted into auto-update). Keep it that way; a pinned `version` stops updates until someone bumps it.
- **Types.** Claude Code writes its API types into `.claude-plugin/types/` beside a mod it hot-reloads. Each mod's `tsconfig.json` extends them, so `tsc -p mods/<name>` type-checks that mod.
- **The pictures here.** `bun tools/site/pictures.ts` draws the images in `docs/img` again from the mods as they are, and `bun tools/site/film.ts <out-dir>` the film. Run them when the scene or the panel changes.
- **Kit gallery.** `tools/kit-gallery` draws every kit component; its tests check contrast in both themes.
- **Design rules.** [DESIGN.md](DESIGN.md) (in Turkish) covers colour, type, components and the rules every mod follows.

To add a mod of your own to the panel without touching modz, see [the reference](docs/REFERENCE.md#add-your-own-mod-to-the-panel).

## Credits

Several mods are adaptations of open-source projects, each under its original license, which lives in that mod's folder:

| Mod | Based on | License |
|---|---|---|
| `blast-radius`, `replay-theater` | [anthropics/claude-code-playground](https://github.com/anthropics/claude-code-playground) | Apache-2.0 |
| `cache-tax` | [karanb192/cache-tax](https://github.com/karanb192/cache-tax) | MIT |
| `done-ping` (other sessions waiting) | [Atoll92/agent-standup](https://github.com/Atoll92/agent-standup) | MIT |
| `filetree` | [data-goblin/claude-code-filetree](https://github.com/data-goblin/claude-code-filetree) | MIT |
| `reflect-mod` | [bayramannakov/claude-reflect](https://github.com/bayramannakov/claude-reflect) | MIT |
| `savvy-progress`, `savvy-flow` | [johnnyvizz/claude-kit](https://github.com/johnnyvizz/claude-kit) | MIT |
| `skins` | [hellosverre/claude-skins](https://github.com/hellosverre/claude-skins) | MIT |
| `terminal-browser` | [zenbu-labs/terminal-browser](https://github.com/zenbu-labs/terminal-browser) | MIT |

Everything else is [MIT](LICENSE).

`upstreams.json` records the upstream date each adaptation is synced to; a weekly workflow (`.github/workflows/upstream-watch.yml`) keeps one open `upstream` issue per mod listing the newer upstream commits.
A second weekly workflow (`.github/workflows/mod-radar.yml`) keeps one `radar` issue with the most-starred new mods from the [awesome-claude-code-mods](https://github.com/karanb192/awesome-claude-code-mods) catalogue that modz has not adapted. modz keeps one mod per job: an idea worth taking is folded into the mod that already does that job.

# savvy-progress

Shows a progress band above the prompt and one live Agents pane where every subagent is a crab with its own card: watch it work, message it, stop it, or start a new one.

It was built for [savvy-flow](../savvy-flow) and works with any subagent.

## Install

```
/plugin marketplace add partalemre/MODZ
/plugin install savvy-progress@modz
```

Or in one step: `/plugin install savvy-progress --marketplace partalemre/MODZ`.

The MODZ panel (`modz`) shows its line here, for example `Tasks 3/4 · 2 running`. While agents run, the panel also lists them on its own face without opening this pane: each one's task, how long it has run and its cost once it has one, three by name and the rest as `+2 more`. The mod writes that only when its words change (an agent starts or ends, a cost moves by a cent); the running time is told by the panel, so it costs no write.

## What you see

**The progress band** above the prompt: the job title, a phase and count pill (`Tasks 2/4`, `Review 3/4`, `Agents 1/3`, `Done`), a thin segmented meter with one segment per task, the percentage, and a `×N` button that opens the pane. It sits above other mods' rows and steps aside while a survey is open.

Numbers come only from what was observed: first the orchestrator's `progress` report, else the main loop's task list (`TodoWrite`, `TaskCreate`, `TaskUpdate`), else the agents started for this request (finished over total). A running agent that reports its own steps adds partial credit, and the percentage is then marked `~`. With nothing to measure it shows `—`, never `0%`. There is no estimated finish time.

**The Agents pane** (`/agents-info`):

- **Head:** who works and what is done, said once (`Of 3 helper agents, 1 running, 2 done`), then what they used (`These agents: time 0:56 · cost ≈$1.68 · 387k tokens · ≈5.9% of the 5-hour allowance`). No cost without a priced model, and no share until the allowance has moved.
- **Attention row:** the one agent that most needs a look. Amber when a running agent has been silent for 2 minutes, or one tool has run for 15 minutes; red when an agent failed on its own in the last 10 minutes. An agent you stopped does not count.
- **Rows** (Running, Finished, Planned; **Details** opens one): the crab, its name, its job and its status; the task; one line of what it does now (the first sentences of its report once done); then its model and thinking level, time, cost and steps, each with a quiet label (`model Opus 5.5 · deep thinking   time 0:56   cost ≈$0.56   steps 12`). The model is named only once known, and on the terminal's single line it comes last, so a narrow pane cuts it before the time and cost. A courier names its worker outside Claude instead. A planned task says the model and thinking level it will run with (`Opus · very deep thinking · after 1, 2`).
- **Opened row**, in sections that never repeat the row: Task, Now or Result (its report), Steps (time · sentence · ✓/✗, newest first), Files (links that open them), then a message box (`Message Nori, Enter sends`) and, while it runs, a **Stop Nori** button, which goes through the normal permission chain. A quiet foot says why it runs, its memory and tokens and its share of the 5-hour allowance; a courier's foot also names its own Claude model.
- **New task:** pick an agent type, describe the work, press Enter to start it. Types are the built-ins (general-purpose, Explore, Plan), every type the engine offers the model (from plugins and settings), and files in `.claude/agents/` and `~/.claude/agents/`.
- **Crabs:** each agent gets its own shell colour, eyes and name in arrival order, and a costume for its job, named beside it (`Nori · design`). A helper is dressed once, for the task it was started for (its agent type, its title, the opening of its brief): the detective searches, the pirate scouts a codebase, the engineer writes code, the racer runs commands, the scientist tests, the judge reviews, the painter designs, the knight guards security, the scholar reads (a book) or writes documents (a quill), the architect plans, the astronaut is out on the web, the radio operator carries word, the captain leads other agents, a parcel-bearer delivers (commits, pull requests, releases), and the chef cooks up general work. The main session changes costume with the work it is doing: a job takes over once it has more of the last six calls than the one worn, so a glance at a file changes nothing; starting helpers puts the captain's cap on at once. The savvy-flow tier, or the thinking level, is the accent colour on the costume. Only running agents move; reduced-motion settings stop all of it.
- **Home crab:** the pane's own crab stands in the header (and in the empty pane). It sleeps while nothing runs, works while a turn runs (it walks only when no agent's crab does), looks happy after a turn that answered and worried after one that errored or was stopped, then naps again after 10 quiet minutes. Its level pill (`Lv 1` to `Lv 5`, at 10, 50, 200 and 1000 answered turns) counts every answered main-loop turn on this machine. The terminal shows a face instead: `(-_-) zz`, `(•_•)`, `(^_^)`, `(°_°;)`.
- **Other chats:** when another Claude Code session on this machine waits on you (a permission dialog or a question), a "Waiting on you" card at the very top names it: `shop · Fix the checkout total · waiting 3 min`, up to three, then `+2 more`. Sessions that only work or sit idle are folded under one `Other chats · 2` row at the foot, and only when there are any. The MODZ panel's line adds `· 1 chat waits` while one does.
- **Agents in other chats:** a chat's agents belong to that session, so each session shares its running ones through the same heartbeat. They show read-only under `Agents in other chats · 3`, each under its chat, within about 20 seconds: `Coral · Write the board lines · 2 min · ≈$0.28`.

### How the other chats are found

Each session writes one small heartbeat to this plugin's own store (a JSON file under your Claude Code configuration folder) under its own key, `sessions/<session id>`: the project (the repository's or the folder's name), a title (the first prompt's first line, 40 characters at most, with anything that looks like a key or token masked), what it is doing (`working`, `waiting` or `idle`) and since when. It writes when that changes, and otherwise every 30 seconds while it works or once a minute while idle. It reads the other sessions' keys every 15 seconds while the Agents page is open, every 30 seconds to a minute otherwise, and every 2 minutes when nothing draws the chat. It deletes its key when the session ends. A heartbeat older than 2 minutes belongs to a session that is gone, and whoever reads it deletes it. Nothing leaves the machine.

The pane lists the engine's own agent list (refreshed every second), so an agent that started before the mod loaded still shows correctly. The `progress` and `step` tool calls are not drawn in the transcript; a failed or interrupted call keeps its row.

### Workers outside Claude

A helper whose title starts with `Sol:`, `Neon:` or `Dimi:` and which then runs that worker's command is a courier: it handed its task to a worker outside Claude and waits for it. Its crab wears a messenger's cap, its row names the worker, and the worker's own state shows in place of the courier's. Workers no helper of this session called (another chat's, or yours in their own app) are listed on the pane too, and with `/skin world on` they stand in the scene.

| Worker | Found by |
|---|---|
| Codex (`Sol`) | `codex exec`, and the session files under `~/.codex/sessions` |
| Antigravity (`Neon`) | `agy`, and Antigravity's own conversation list |
| Dimi (`Dimi`) | `dimi-run.mjs isci …` or `dimi-run.mjs claude … -p`, and the records in the folder `MODZ_DIMI_DIR` names |

**Dimi is off unless `MODZ_DIMI_DIR` is set.** Without it nothing is looked for, and a helper titled `Dimi: …` is an ordinary one. Set it in the `env` block of `~/.claude/settings.json` on the machine that has Dimi, in either kind of slash; a leading `%LOCALAPPDATA%` is filled in:

```json
{ "env": { "MODZ_DIMI_DIR": "%LOCALAPPDATA%/dimi/isci" } }
```

The folder holds one folder for each job, named `<yyyymmdd>-<hhmmss>-<id>`, with the job's record in `durum.json`. The newest 20 are looked at every 5 seconds while a worker is at work and every 15 seconds otherwise (a job that is over, once a minute), and a record that changed is read, with no outside command, so it works on Windows; a folder that is not there costs one look at its path. Read from a record: `id`, `etiket`, `gorev`, `klasor`, `mod`, `model`, `basladi`, `guncellendi`, `durum`, `token.girdi`, `token.cikti`, `adim`, `son`, `kaynak` (`web` for a job from the browser; none means the command line) and, of each entry of `ajanlar` after the main agent, `id`, `ad`, `tip`, `aciklama`, `adim`, `durum`. A job silent for 3 minutes is called quiet and after 10 it is left out; one that failed or was cut says so. On the pane its row shows what it does now, its time, steps, tokens and model, and each sub-agent with how it stands; below it stand the last five jobs that ended within 12 hours, each with how it ended and the first sentence of what it came to (`sonuc`). Its card lists its sub-agents too; in the scene a small tag beside its crab counts those at work. When an installed mod shows a pane named `dimi` in the MODZ panel, the card also opens it (**Open the step log**).

## Commands

- `/agents-info` opens or closes the Agents pane. The Agents row in the MODZ panel only opens it.

## Tools it adds

- `mcp__savvy-progress__progress`: the orchestrator reports the plan, the phase and the accepted tasks. Only the main session can: a call from a subagent is ignored.
- `mcp__savvy-progress__step`: a worker reports its own steps (`done`, `total`, `note`). It is listed up front rather than behind ToolSearch, and each `savvy-*` worker gets one line at the end of its brief asking for these reports.

## Settings

| Option | Default | Meaning |
|---|---|---|
| `language` | `auto` | `tr`, `en` or `ru`. `auto` follows `MODZ_LANG`, then Claude Code's `language` setting, then the system locale, else English. |
| `crabInBand` | `false` | Shows the home crab at the right of the progress row while the session is idle. It never adds a row of its own: with no progress row there is no crab. |

```json
{ "pluginConfigs": { "savvy-progress": { "options": { "language": "en" } } } }
```

## Limits

- Cost is a rough estimate from token counts and a built-in price table (list prices as of 2026-11-03, the same rows as `cache-tax`), not a bill. A model the table does not list shows no cost rather than a guessed one. Cache writes are priced at the 1-hour rate, which Claude Code writes on a subscription; 5-minute writes are overestimated.
- The percentage of an agent that reports nothing is an estimate and is marked `~`.
- A permission ask counts as waiting from the dialog until its tool call finishes, so a long command you approved still reads `waiting` until it ends (the engine raises no event for the answer itself). A turn's end always clears it.
- Other chats show up only in sessions that run this mod. A session that is suspended (a sleeping laptop) drops off after 2 minutes and comes back on its next beat.
- The turn count behind the level is read, added to and written back by each session; two sessions finishing in the same instant may count once.

The mod itself makes no model calls; the other chats and the home crab cost no tokens either. The two tools are called by Claude, which adds the cost of those tool calls, and a task you start from **New task** or a message you send runs a real agent at normal cost.

## Language

The interface is English. Set `MODZ_LANG=tr` in the `env` block of `~/.claude/settings.json` for Turkish. Unlike the other mods, this one also follows Claude Code's `language` setting and your system locale when `MODZ_LANG` is not set, and it has Russian too.

The strip's sky follows the real sun and weather where you are. The place is the city you type in the skins mod's look settings (`/skin`, or `/skin place <city>`); until you do, it is your time zone's main city, read from the system's own zone table (on Windows, which has none, the largest cities are known and any other city's name is looked up once with Open-Meteo's free geocoder, only after you said yes to real weather, and kept). `MODZ_PLACE="41.01,28.97"` (latitude, longitude) wins over both. Sunrise and sunset are worked out on your machine. The sky is fair weather until you say yes to real weather: the skins mod asks once (at the top of its look settings, `/skin`), or `/skin weather on|off`; `MODZ_WEATHER=on|off` wins over the answer either way. Then the weather comes from [Open-Meteo](https://open-meteo.com) every quarter of an hour (how hard it falls, the wind and the snow on the ground come with it), and the only thing sent is the place rounded to a tenth of a degree. Until then nothing leaves your machine.

Behind the chat (`/skin sky on` or `/skin world on`) each kind of weather has its own sky: clouds lit from the sun's side on a fair or cloudy day, a low ceiling when it is dull, rain that is thin in a drizzle and thick in a downpour and stands in puddles, snow that lies on the ground, the boughs and the roofs for as long as it lies outside, fog that takes the horizon away, a storm lit from inside its clouds. The sun stands and colours the sky by the hour, both lay a road of light on the water, the moon shows its real phase among the stars, and the wind sets how fast clouds, rain and leaves go and how far the palms bend. A ferry or a sailing boat, gulls, smoke, a windmill that turns with the wind and by night a lighthouse keep it alive; dolphins leap past about once a minute, and away from the large cities a whale breathes far out now and then, a balloon drifts over on some days, and in the far north there are northern lights on some winter nights; everything moves on one beat, so the window is redrawn as little as possible. When the hour or the weather changes, the picture does not swap: for a few seconds its colours turn into the new ones, and a storm that arrives flashes once. With reduced motion only the new sky is shown.

The same sky can stand behind the whole conversation in the desktop app: turn it on with the skins mod's `/skin sky on`. It is the shore of the place you are in, in today's season: Istanbul, Ankara, Izmir, London, Paris, Berlin, New York, San Francisco and Tokyo have their own skylines; any other place is drawn as the land it lies in: a sea coast with islands and a lighthouse, a lake under mountains, a river plain with its farms and wind turbines, a desert oasis, a northern fjord, or between the tropics a beach with palms. Which one it is, is worked out on your machine from a small map that comes with the mod. At the window's foot lies a park over the water, or a fenced meadow where no town is, its trees bare in winter, in blossom in spring, full in summer and red in autumn. Its colours are kept to what words read over, in every look, dark and light. It also says what the session is doing: while a turn runs, clouds move faster and embers rise from the horizon; an answered turn leaves a green glow on the horizon for a while, a failed or stopped one a red glow; at rest the sky is almost still. It stands still when your system asks for reduced motion.

With the skins mod's `/skin world on` the session's crabs live in that park (or on that beach) too. Nothing of this mod stands over the message box then: the session's scene (the plan's path, the session's crab and its helpers, each with its hover card, time and cost) stands on the message box's top edge, with no frame, under everything the conversation shows (the app's own task list too): the steps run along the lawn to a flag at the plan's end, among grass, flowers or fallen leaves, a cat, a simit cart and by night a brazier (on a beach shells, a parasol, a sandcastle and a campfire) (grass leans in the wind while the session works, gulls and butterflies by day and fireflies by night); the crabs take a little of the hour's light and throw a shadow, and a card opens for the crab or step under the pointer. Each crab is seen at its work: one that searches digs in the ground, one that edits builds a tower, one that runs a command watches a small screen; when a step of the plan is done the crabs walk to the next, and when the whole plan is done they cheer. Snow settles on their hats, rain drips from them, a lantern stands beside the session's crab by night, and now and then a cat crosses the park, or a turtle the beach. The helpers at work are its crabs, so their own cards are not drawn in the conversation; a helper that has just started comes to its place in one of eight ways, taken in turn (under a canopy, falling with a bounce, under a balloon, in hops, flying in on an arc, skidding in along the ground, on a little cloud, up out of the soil), and climbs up from under the edge when you have scrolled up. The scene stays where it is whatever the conversation shows, and its ground is in the colours of the one behind it: when you have scrolled up, the conversation's words pass under the scene, not through it. The terminal keeps its line. Off by default.

## Credits

Adapted from [johnnyvizz/claude-kit](https://github.com/johnnyvizz/claude-kit) (`plugins/savvy-progress`), licensed MIT. The license file is in this folder.

The map of the world's land is made from public data: coasts, lakes and deserts from [Natural Earth](https://www.naturalearthdata.com) (public domain), mountains from the heights in the open [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/).

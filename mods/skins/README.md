# skins

Redraws Claude Code's transcript in a skin: tool calls with icons and timings, edits as diff cards, tables and code as cards, a themed spinner, and `/skin` to change it all live.

## Install

```
/plugin marketplace add partalemre/MODZ
/plugin install skins@modz
```

Or in one step: `/plugin install skins --marketplace partalemre/MODZ`.

The MODZ panel (`modz`) shows its line here, under the name Look: the active skin and whether it is drawing light or dark, for example `tidemark · dark`.

## What you see

| Site | Desktop app | Terminal |
|---|---|---|
| Tool calls | A line icon per kind, a spinning ring while it runs, lines changed and time taken | A node on the turn's rail with the same facts |
| Edits | A diff card: file, `+N -M`, numbered changed lines in green and red | Claude Code's own diff |
| Shell commands | A terminal card: status pill, output with stderr apart, long output folded, and a Copy button | Claude Code's own output |
| Tables in replies | An animated card with zebra rows and swatches for colours; Copy gives the markdown | A cell grid with a header band and zebra rows, and the same Copy |
| Code blocks in replies | A card with the language, line numbers, highlighting and a Copy button | Claude Code's own markdown, and a Copy button |
| Spinner | An animated icon per phase: thinking, tool use, writing, waiting | The skin's word with a band of light through it |
| Above the prompt (off by default) | Rings for context and each plan limit, a Compact button, and a nudge to compact from 70% context | Block meters and the same button |
| Turn footer | not drawn on the desktop app | Time, tool count and lines changed |
| Your prompts | Claude Code's own message, with its copy and rewind buttons | A rounded outline sized to what you typed |
| The question dialog | A band naming its topics above Claude Code's own dialog | The same |
| Living scene (off by default) | An animated ASCII scene above the prompt: a drifting glyph field with turtles, koi, jellyfish, boats, fireflies or a moon crossing it | not drawn |

Every card rises in row by row and respects reduced motion. A skin only changes what is drawn: the stored conversation, and what the model reads, are untouched. Agents, plan mode and the permission prompt keep Claude Code's own drawing.

There are eight skins, each with a light and a dark palette: `tidemark` (the default, in MODZ's own colours), `noir`, `tokyo-night`, `dracula`, `nord`, `gruvbox`, `catppuccin` and `mono`. On a light Claude Code theme every skin switches to its light palette. With the `auto` theme it follows your terminal's background (`COLORFGBG`) or, failing that, the system's light or dark mode.

## Commands

- `/skin` opens the settings pane (named Look): pick a skin, see a live preview, switch the rail, tables, shimmer, band and icons, and repaint any colour. Repainting a built-in skin saves it as your own `my-<skin>`.
- `/skin scene <name>` puts a living scene above the prompt on the desktop app; `/skin scene off` removes it. The scenes: `honu-lagoon`, `koi-pond`, `jellyfish`, `paper-boats`, `fireflies`, `moonlit`, `cloud-drift` and `ember`. The settings pane's Scene button (`w`) cycles through them. Each is pure CSS motion in one small SVG, and stands still when the system asks for reduced motion.
- `/skin gallery` shows every element the skin draws, numbered, to point at when you want one changed.
- `/skin <name>`, `/skin list`, `/skin off` switch skins.
- `/skin rail|tables|shimmer|band|clip on|off` switch a part on or off.
- `/skin links on|off` (on by default) draws the links in Claude's replies in the colour of where they go, in the desktop app: purple a pull request or issue, blue other code on GitHub, GitLab, Bitbucket or Codeberg, orange a page of documentation, green any other web page, pink Claude itself (a chat, a session, an artifact), red a video or a social post. The colours are the skin's own, in its light or its dark shade. Only the lines that hold such a link are drawn by the skin; every other part of the reply (headings, quotes, tables, code) keeps the app's drawing, and a reply the skin cannot redraw exactly keeps it whole. What you give up on a coloured line: the app draws a pull-request link as a chip with its state, the skin as purple words, and the line's inline code has no shaded box. Links to files, plain `http:` pages and e-mail addresses open only from the app's own drawing, so a line holding one keeps it, and its usual look (the files' orange and the risky links' red need the app to colour a link it opens; see DESIGN.md §2). The terminal keeps its replies as they are; there, the file a tool step names is orange. `/skin off` turns this off too.
- `/skin app on` colours the whole desktop or mobile app (page, cards, words, code) from the skin, in light and dark; `off` gives the app's own colours back. Needs Claude Code 2.1.324 or later; the terminal is never repainted. `/skin sky on` draws a living shore behind the whole conversation on the desktop app, at the session strip's hour and weather; `off` takes it away. Skins only names the sky: the Agents mod (savvy-progress) draws it, so it needs that mod too. Off by default, desktop only, and it stands still when the system asks for reduced motion. `/skin world on` puts the crabs on that shore's beach too, and nothing stands above the prompt: the session's scene (the plan's path, the crabs and their hover cards) stands on the message box's top edge, under everything the conversation shows. Off by default, desktop only, it needs the Agents mod too, and it wins over `sky`. `/skin icons unicode|ascii` picks the icon set.
- `/skin place <city>` moves the shore behind the chat, its sun, its season and its weather to another city (also under Customise › Place and weather); `/skin place auto` goes back to your time zone's city. Nine large cities have a skyline of their own and are known without asking; any other name is looked up once with [Open-Meteo](https://open-meteo.com), and only the name you typed is sent. `Paris, Texas` finds the one you mean. `/skin weather on|off` has that sky follow the real weather there.
- `/skin pin` gives this folder a look of its own; `/skin unpin` returns it to the default; `/skin share` makes this folder's look the default for the rest. Made skins are shared by every folder.

Your choices are remembered across sessions.

**Ask Claude.** The mod gives Claude a `design` tool (`mcp__skins__design`) and a short guide, so "make me a skin that feels like a sunset" builds one and applies it while you watch.

## Settings

There are no plugin options. Set `SKINS_THEME=light` or `SKINS_THEME=dark` in the `env` block of `~/.claude/settings.json` to choose the palette yourself, for example when you launch with `claude --settings '{"theme":"dark"}'`, which skins cannot see.

## What it can reach

It draws and remembers. It reads the session's directory, your context and plan usage, Claude Code's theme setting and the `SKINS_THEME` and `COLORFGBG` variables, keeps its settings in the mod store, and registers one tool for Claude. It compacts only when you press Compact and copies only when you press Copy. With the `auto` theme it asks the system for its appearance (`defaults read -g AppleInterfaceStyle` on macOS, `gsettings get org.gnome.desktop.interface color-scheme` on GNOME). It makes no network calls and touches no files.

Uses no model tokens unless you ask Claude to design a skin, which is an ordinary turn.

## Language

The interface is English. Set `MODZ_LANG=tr` in the `env` block of `~/.claude/settings.json` for Turkish.

## Credits

Adapted from [hellosverre/claude-skins](https://github.com/hellosverre/claude-skins), licensed MIT. The license file is in this folder.

The living scenes are inspired by Marko Vineli's ([@handsher_NGU](https://x.com/handsher_NGU)) `/theme` concept for Claude Code; the scenes and their renderer are written for MODZ.

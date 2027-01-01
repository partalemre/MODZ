---
name: verify
description: Verifies a MODZ mod change by building its bundle, running its tests, and looking at it drawn at the Mac's and the Windows laptop's sizes. Use before a commit and when asked to check, test or try a mod.
---

# MODZ verification

## The mod you changed
1. `bin/modz build <name>`, then `claude plugin validate mods/<name>`.
2. `claude plugin test mods/<name>`: its tests only.
3. `bin/preview mods/<name> <out-dir>`: draws the preview trees to PNG. Open them; a passing test does not show an overflowing label. Add `--theme light` for the light theme. Allow two minutes.

## The panel
`bun tools/panel/shoot.ts <out-dir> [mac|windows|both] [shot,shot...|all] [--en] [--light] [--root=<checkout>]` draws the modz panel in its moments (first run, first opening with every mod, quiet, busy, waiting on the person, customizing; `tools/panel/shots.ts`) from the built bundles, without the engine, so it works in the cloud. Build first. `--root` draws another checkout: a before beside the after.

## The backdrop or the scene on the message box
`bun tools/window/shoot.ts <out-dir> [mac|windows|both] [shot,shot...|all] [frames]` draws the whole Claude window: sky, land, glass, chat text and scene, at each computer's own cell, scale and size. Shots are in `tools/window/sky.ts`.
- Always shoot the same shots before and after the change, and put them side by side.
- Motion: give `frames` (6 is enough). The sheet shows the window every 0.6 s; if two frames next to each other look the same, nothing is moving.
- Look for: text easy to read over every sky, one drawing style from the sky to the crabs, nothing cut at the Windows size, light theme too.
- It draws the scene as the hook does alone, with no `Client`. On a Mac the Clients move it more smoothly; the Windows laptop shows what the bench shows.

## Speed
`bun tools/load/measure.ts 30 all --world [--windows] [--hub] [--spawn=100]`: every mod on a stand-in engine, a session's start and 30 idle minutes in a few seconds. Compare the same line before and after: what the start waits for, calls out of the worker, drawings and the text they send. `--detail` names each call.

## Before merging, once
- The pull request's `tests` run validates and tests every mod on Linux and Windows, in about five minutes; its summary page names what failed. Merge only when both are green on today's `gelistirme`. Where no engine loads hooks (a cloud session), this run is the test.
- `bin/modz check` (every mod, on the CLI and on the desktop engine where there is one; about ten minutes), then `bun tools/board/figures.ts`, then `git status --porcelain`: CI (`bundle-match`) fails when a committed `bundle.js` or `figures.js` differs from its source.

## Only on the Mac
The cloud cannot open the Claude app. List these in the PR under "Mac'te denenecek": how it looks in the real window, hover cards, presses, a pane opening and closing, GPU load. On the Mac: `bin/modz desk`, `bin/modz tour <row>`, `bin/modz shot <out.png>`.

## Leave alone
- Write pictures outside the repo.
- `bin/modz link`, `unlink` and `cloud` change what every session loads: only when asked.

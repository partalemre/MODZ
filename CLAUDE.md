# MODZ

Mods for Claude Code: one panel beside the chat, and a living scene behind and under it. Read [DESIGN.md](DESIGN.md) before drawing anything, [docs/ENGINE-FACTS.md](docs/ENGINE-FACTS.md) before touching the scene or a pane, and [docs/YOL-HARITASI.md](docs/YOL-HARITASI.md) for what comes next.

## Two computers, always
MODZ runs every day on a MacBook and on a Windows work laptop. A change is not done until it is right on both.
- Draw at both sizes: `bun tools/window/shoot.ts <out-dir> both`. Windows has a 7.15 pt cell and 1.25–1.75 scale; the Mac 8.4 pt and 2x.
- Paths, shells and the home folder go through `kit/` (os-path, powershell, cmd-unix). Nothing may need bash, Bun or Homebrew at run time.
- On Windows a `Client` may never load. Whatever must be seen is drawn by the hook; a `Client` only adds to it.
- Say in the PR what was tried on which system, and what was only drawn.

## Branches
- Work lands on `gelistirme`. Cut a branch from it, open the PR against it, and merge it yourself once the checks below pass.
- `main` reaches everyone who installed MODZ, by auto-update. Only the owner releases: merge `gelistirme` into `main` when he says "yayınla", never before.
- One writer per set of files. `kit/` and any `bundle.js` change in one branch at a time.

## Checks
- `bin/modz build <mod>` after every edit under `hooks/`: sessions load `bundle.js`, not the sources. Commit both.
- `bin/modz check <mod>` for the mod you changed; the whole `bin/modz check` and `bun tools/board/figures.ts` once before merging.
- Anything seen: `.claude/skills/verify`. Look at the pictures; a passing test does not show an ugly one.

## Never
- Put private things in this public repo: the owner's notes or words, company names, machine paths, screenshots of his chats, keys.
- Pin a `version` in a `plugin.json`: it freezes every user's copy.
- Show a number that was not measured.

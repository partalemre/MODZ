# What the engine and the app really do

Measured while building MODZ (October to December 2026), mostly on engine 2.1.335. Check a fact again when the engine has moved on, and correct it here.

## The backdrop (behind the whole window)
- Set with `$.theme.set({ backdrop: { scene, glass } })` by `skins`; drawn by a `ui.render` hook on `Backdrop` in `savvy-progress`, which returns one Svg. No script; CSS and SMIL motion run; 131,072 characters at most.
- The glass over it is 0.5 for the world scene and 0.78 for the sky (`app-look.ts` in skins; `GLASS` in sky-palette.ts must be the same 0.5). Colours are written as they reach the eye and worked back through it, so the drawing is readable by its own inks and the glass never thickens.
- Its source may hold no backslash and, inside `<style>`, no bare `<`: the engine refuses the whole tree and nothing new is drawn. So no `@property` with a type. To ease colours, step one plain custom property through keyframes and mix the two colours by it (`color-mix(in srgb,new var(--t),old)`, shore-draw.ts).
- A new Svg source starts every loop again. Redraws fold to one per 100 ms. Clouds are placed by the clock so nothing jumps.
- Motion stops when the app's background animation setting is off, with reduced motion, or without a GPU.
- It stands in a sandboxed frame of its own. There every part that moves by `transform` or `opacity` gets a layer, and so does each stretch of still drawing that lies over a moving one. Nothing is painted again, but every frame of the window (a scroll, a typed letter, a dot that breathes) puts all the layers together anew. Window-sized see-through layers are what costs: two sheets of rain, three rows of cloud, a whole coast in front of a gliding bird. So: still things first, what moves over them, and one window-sized mover at most. Drawn so, a frame went from 13.7 to 6.4 ms by day, 19 to 8.7 in rain and 18 to 8.0 in snow. Measure with `tools/load/frames.ts` (2027-01-02, Chrome without a graphics card; not seen in the app).
- Drawn as a plain image, child animations are not composited: whatever moves every frame repaints the full window. In both, everything loops on one shared beat with `steps()`, so things move in the same repaint (8 times a second, 4 at rest; `steps(n)` counts for each stretch between two keyframes, so a loop with a middle keyframe takes half). A loop's delay must fall on the beat too (`onBeat`, shore-draw.ts): eight palms that started anywhere took the picture from 12 repaints a second to 30. Anything left on `linear` or `ease` repaints 60 times a second: the sparks alone were two thirds of a working turn's paint. Rain and snow are one tiled `<pattern>` sheet.
- A gradient reads `currentColor` from the gradient element, not from the shape it fills.

## The scene on the message box
- Floated from a zero-width `BesidePrompt` cell: `<Box position="absolute" anchor="above">`. Only `Box`, `Text` and `Client` are allowed there; `Svg`, `Button`, `blur` and hidden hover cards are refused, sometimes without a word.
- Anything in `AbovePrompt` gets the app's own card around it. Nothing of the scene may go there.
- Any drawn tree, a hook's or a Client's, may hold 100,000 characters. Join boxes (`merged`, `covering`). One box takes about 140, whatever it paints; five helpers with their signs take 53,000 (`tools/window`, with boxes of the engine's own shape). What has no room is left out for as long as the same crabs are there (`roomFor` in foot-still.tsx): worked out anew at every beat it flickered.
- The rest area is 4 rows of 17 pt. The chat's last line can reach 53 pt above the box, so nothing at rest stands higher.
- The message box is 122 columns of 8.4 pt on macOS, 768 pt (107 columns of 7.15 pt) on Windows.
- A crab's motion is a round of eight beats (`foot-gait.ts`): a Mac's Client takes one every 300 ms, Windows one every 600 ms. A beat that changes no picture is not drawn by the Client. While a crab walks to a new place (`foot-walk.ts`) its Client draws it alone and the hook's still crab is left out until it is there; on Windows the hook draws a beat every 200 ms for that second or two.
- Every place and size lands on whole screen pixels (`foot-grain.ts`); otherwise Windows at 125 or 150 % shows seams.
- A filled Box swallows the click under it. A `Client` hears the pointer only where it draws something.
- A drawing is asked for again by every write of what it read. What moves many times a second (the helpers' list) is read by a timer that then moves one counter the drawing reads (`foot-hook.tsx` readAhead); only what must show at once is read in the drawing itself (`newsOf`).

## Clients
- Each `Client` loads a page of the app's own. On a bad start that page never comes until the app is quit, and a late answer (over 2 s) takes down all of a plugin's Clients together. Use few and light ones, listen to `ui.fault`, and have the hook draw the whole scene.
- A Client's module imports nothing of the mod's. Markdown links inside one are dead text.
- Each frame's tree is sent whole: small trees move at 60 fps, a 40,000-character one at 20 to 30.

## Loading and testing
- Sessions load `hooks/bundle.js`. The desktop app carries its own engine, sometimes older and sometimes newer than the CLI.
- `claude plugin test` accepts trees the desktop refuses. It runs about 12 times slower than Bun: a test that times out there may point at a squared loop.
- `tsc` is skipped until `mods/<mod>/.claude-plugin/types` exists; the engine writes it when it loads the mod.
- The engine finds state by reading literals in each file, not by following imports: every file names the state it reads.
- A Button needs a real text label; a blank one has no width.
- A mod's tests import nothing from outside the mod's folder; the engine refuses the file.
- On Windows a test's file stand-in gets native paths: `/w/a.ts` arrives as `D:\w\a.ts`. Register it with `onFs` (`tests/on-fs.ts`), or with plain `on` when the test's world is a Windows one.
- The engine reads the system's time zone, not `TZ`.
- `$.fs.read` hands over at most 4 MiB at once, and takes a range (`{ offset, length }`). A long chat's transcript is larger: read it slice by slice (`readLines`, `readTail` in kit/slices.ts). A range that cuts a character puts U+FFFD there. A stock Windows has no `awk`, `grep`, `tail` or `dd`, so this is the one way that works on both systems.
- Claude's reply names the tool it will call (`Edit`, `Write`) before it has written the call out. What must be ready before the call can start then, without holding it back (checkpoint's restore point, PR 219).
- `tools/load/measure.ts --work=N` measures a chat at work, step by step: how long the mods hold each one back. `--crowd=N` measures N helpers at work. On the stand-in engine both: compare the numbers, do not quote them.
- `tools/load/frames.ts` counts the frames a scrolled chat gets over the backdrop, and the frames a page of the panel asks for by itself (`tools/panel/shoot.ts --html`). Use `--scale=2` for a Mac's screen, and a whole Chrome: playwright's small headless one gives half the frames for the same picture.
- `/plugin` is a command of the terminal's own session. Driven as the desktop app drives it (stream-json), the engine answers "/plugin isn't available in this environment" (2.1.358, 2027-01-01; not typed in the app itself). So nothing on the desktop may tell a person to type `/plugin`: hand over `claude plugin install <mod>@modz` in a sentence for Claude, which runs in any shell on both systems.
- A plugin may hold no code, only `dependencies`: installing it installs them all (`sets/`). Dependencies named in a marketplace entry are not followed from there: `starter` brings `modz` without the `transceiver` that `modz` alone brings, and `modz` loads without it.
- A cloud session's own container loads no hooks module: `claude plugin test` and a `claude` started there refuse. There the tests run on GitHub, and `tools/load` measures what the mods ask for.
- The app's Projects screen shows no mod (looked up 2027-01-01, not tried): its threads are cloud sessions, where a plugin enabled on the claude.ai account runs its hooks but what it draws is not shown, and the project's main chat is reported to load no plugin at all (anthropics/claude-code issues 120687 and 118753, open). Nothing in MODZ can change that.
- A session's start waits for every `session.start` hook, one inside the other: a program one of them waits for holds the whole start. Starting one is dearer on Windows; how much on the laptop is not measured yet.

## Designs that were tried and turned down
- Crabs in the backdrop behind the chat: lost behind the glass and the words.
- The scene in a framed panel above the prompt: it must never look framed.
- Numbers (cost, limits) in a row beside the scene. They belong on the hover card, and they must be there.
- A thick green line for the plan: green trees and green steps ran together. Done steps are gold, the running one violet.
- A full-window colour wash: it read as "the app turned blue".
- Crabs rushing about at rest: walking means work.

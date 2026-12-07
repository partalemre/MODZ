# MODZ kit (Tidemark)

The shared drawing kit every MODZ mod uses, implementing [DESIGN.md](../DESIGN.md). This folder is the source of
truth; each mod carries a byte-identical copy in `hooks/kit/`, made by `bin/kit-sync`. Never edit a copy.

```sh
bin/kit-sync filetree secret-guard     # copy into those mods (name under mods/ or tools/, or a path)
bin/kit-sync                           # refresh every mod that already has hooks/kit
```

The kit is pure: no `$`, no state, no timers (save `pinned`'s map of handles, below). Svg builders return `{ source, width, height, alt }` (an `SvgPic`)
that spreads into `<Svg {...pic} />`; colours inside are CSS variables for both schemes
(`prefers-color-scheme`), so no hex reaches the markup. Element helpers take `(draw, opts)`, where `draw` is
`{ ui, surface, isLight }` (`DrawCtx`): `ui = $.ui.resolve(e)`, `surface = e.surface`, and `isLight` comes from
`resolveLight`. On the terminal (or any table without `Svg`) they draw glyphs and theme keys instead.

```tsx
import { Card, ButtonRow, Meter, cardInnerWidth } from './kit/ui'
import { resolveLight } from './kit/tokens'

const draw = { ui: $.ui.resolve(e), surface: e.surface, isLight }
const width = cardInnerWidth(e.props.bodyColumns)
return Card(draw, {
  role: 'read',
  header: { icon: 'eye', eyebrow: 'Şu an', meta: '2 dk önce', headline: 'Claude client.ts dosyasını okuyor', width },
  children: [
    Meter(draw, { label: 'Bağlam', value: 0.42, pace: 0.35, width }),
    ButtonRow(draw, { buttons: [{ label: 'Aç', variant: 'primary', onPress: open }] }),
  ],
})
```

Copy is English and Turkish (`lang.ts`), in plain words (DESIGN.md §10); labels pass through `upper()` (İ stays İ in Turkish).

## tokens.ts

| Export | Example |
|---|---|
| `palette(isLight)` | `palette(false).roles.read.fg` → `#7FB6E8` |
| `DARK`, `LIGHT`, `ROLES` | `ROLES.map(role => LIGHT.roles[role].tint)` |
| `fileType(name)` | `fileType('src/a.ts')` → `{ kind: 'code', label: 'TS' }` |
| `badgeColors(kind, isLight)` | `<Text color={badgeColors('pdf', isLight).fg}>` |
| `badgePaints(kind)` | `badgePaints('doc')` → `{ fg: 'file-doc', tint: 'file-doc-tint' }` |
| `ROLE_KEY`, `LINE_KEY` | `<Text color={ROLE_KEY.ok}>✓</Text>` (terminal theme keys; meta is `dimColor`) |
| `MOTION` | `` `${MOTION.travelMs}ms ${MOTION.ease}` `` |
| `FONT`, `MONO` | `font-family="${MONO}"` |
| `paintVars(isLight)`, `PAINTS` | `paintVars(true)['read-tint']` → `#E7F0F9` |
| `svgStyle(body?)` | `<style>${svgStyle(body)}</style>`: only the paints `body` names, loops, reduced motion last |
| `resolveLight(hints)` | `resolveLight({ override: await $.env.get('MODZ_THEME'), theme })` (adapted from skins) |

## icons.ts

25 original 24×24 line icons (stroke 1.75 rendered, round caps): trash, shield, key, eye, pencil, check, x, clock,
cube, bookmark, bulb, play, pause, folder, file, branch, terminal, bell, sparkle, list, flag, bolt, gauge, rewind, plug.

| Export | Example |
|---|---|
| `icon(name)` | `` `<g stroke="…">${icon('trash')}</g>` `` |
| `ICON_NAMES`, `ICON_GRID` | `ICON_NAMES.length` → 25 |
| `GLYPH` | `GLYPH.pencil` → `✎` (terminal stand-in) |

## svg.ts (builders; each has a `*Part` twin for composites)

| Builder | Example |
|---|---|
| `textWidth(text, size, weight)` | `textWidth('Mesaj', 13, 600)` → px, measured SF Pro advances |
| `monoWidth`, `fitText`, `wrapText` | `wrapText(s, { max: 300, maxLines: 2, measure: t => textWidth(t, 17, 620) })` |
| `iconTile` | `iconTile({ icon: 'trash', size: 36 })` (a bare 18 px line icon in text.mid; no tile is drawn) |
| `eyebrow` | `eyebrow({ text: 'Tüm dosyalar', width: 400, hasDot: true, role: 'run', meta: '2 dk önce' })` (sentence case, text.lo; the role colours only the dot) |
| `headline` | `headline({ text, width: 400, mark: 'yaklaşık $0,45', markRole: 'warn' })` (17/620, ≤2 lines) |
| `bodyPart`, `linesPart` | `bodyPart({ text: sub, width })` (13/400 text.mid) |
| `statTile` | `statTile({ label: 'Token', value: '342k', unit: 'tok', role: 'read', spark: [3, 5, 9] })` |
| `pill` | `pill({ text: '3 geçti', role: 'ok', icon: 'check' })` (h20) |
| `meter` | `meter({ value: 0.62, pace: 0.4, width: 300, label: 'Bağlam' })` (never past 100 %, "dolu") |
| `meterGeometry`, `meterTone`, `percentText` | `meterTone(0.97)` → `'danger'`; `percentText(1.2)` → `'dolu'` |
| `arc` | `arc({ value: 0.35, size: 72, label: 'Bağlam' })` (270°, 20 segments) |
| `stepDots` | `stepDots({ steps: ['done', 'active', 'pending'], caption: '2/3 · Test' })` |
| `stepCircle` | `stepCircle({ n: 3, state: 'current', role: 'plan', rowHeight: 32, hasRailAbove: true })` |
| `fileBadge` | `fileBadge({ name: 'client.ts', activity: 'edit' })` (26×16) |
| `sizeBar` | `sizeBar({ size: 79, total: 286, isStrong: true })` (96×6, share of the total) |
| `sparkline` | `sparkline({ values, role: 'read', width: 96, height: 24 })` |
| `skeleton` | `skeleton({ width: 360, lines: 3 })` (1.4 s shimmer, still under reduced motion) |
| `headerSvg` | `headerSvg({ icon: 'eye', role: 'read', eyebrow: 'Şu an', headline, sub, meta, width })` |
| `statRowSvg` | `statRowSvg({ stats: [{ label: 'Maliyet', value: '≈$0,33' }], width: 600 })` |
| `toPic`, `place`, `TYPE` | `toPic({ body: place(part.body, 8, 0), width, height, alt })` |

## ui.tsx (elements)

| Helper | Example |
|---|---|
| `Card` | `Card(draw, { role, isDanger, header, children })` (round; danger = single + Flare) |
| `HeaderBlock` | `HeaderBlock(draw, { icon: 'clock', role: 'warn', eyebrow: 'Önbellek soğudu', width })` |
| `Eyebrow` | `Eyebrow(draw, { text: 'Tüm dosyalar', meta: 'WEATHER-APP', width })` |
| `ButtonRow` | `ButtonRow(draw, { buttons, isDanger: true })` (one primary; safe gets focus) |
| `Highlight` | `Highlight(draw, { text: 'pnpm', role: 'ok' })` |
| `StatRow` | `StatRow(draw, { stats, width })` |
| `Meter` | `Meter(draw, { value, pace, label, width, cells: 20 })` (terminal `━━━╸┊───`) |
| `Pill` | `Pill(draw, { text: 'Commit', role: 'ok', icon: 'branch' })` |
| `planButtons` | `planButtons(specs, isDanger)` (the pure rules behind ButtonRow) |
| `meterGlyphs` | `meterGlyphs(0.4, 20, 0.7)` → `{ fill: '━━━━━━━╸', rest: '──────', pace: '┊', after: '─────' }` |
| `cardInnerWidth`, `pxWidth`, `isTextSurface`, `toneKey` | `cardInnerWidth(e.props.bodyColumns)` → Svg px inside a card |

## motion.ts, stable.ts and moving.ts (panes in motion)

On the desktop an `isInteractive` Svg is a sandboxed frame the surface keeps while its source is byte-identical and
rebuilds when it changes; a plain Svg is a new `<img>` on every redraw, so its loops restart. `paneMotion()` keeps
each drawing's source per what it shows: its first draw since the pane opened cascades in (45 ms apart, top to
bottom), a changed one flashes once, an unchanged one keeps its frame and loops. A change also moves what moved
(`changes.ts`, against the source it replaces): a fill tagged `data-m-fill` slides from its last width (the kit meter
tags its own), and a check (`data-m-done`, every kit `check` icon) draws itself when the drawing had none before. Every source says
`:root{color-scheme:light dark}`, else the frame is painted on an opaque white sheet. A frame swallows clicks, so a
drawing under a press stays a plain Svg. Keep time that ticks (seconds, "2 dk önce" refreshed each tick) out of a
moving drawing unless it really changed: every new source rebuilds the frame and flashes.

| Export | Example |
|---|---|
| `paneMotion()` | `const motion = paneMotion()` once per pane; `motion.reset()` right before `$.ui.open(...)` |
| `motion.pic(key, pic, opts)` | `<Svg key="head" {...motion.pic('head', pic)} />`; `{ isRow: true }` adds the hover wash |
| `DrawCtx.motion` | `Card({ ui, surface, isLight, motion }, …)`: kit elements move their own Svgs |
| `data-m-fill` on a fill `<rect>` | `<rect data-m-fill width="…"/>`: a mod's own meter slides when its value changes |
| `entering`, `delayOf`, `motionCss`, `MOTION_CSS` | a drawing that stages its own pieces (the hub's wordmark) |
| `stableDrawings<T>()` | `kept.draw(key, what, phase => build(phase))`: built again only when `what` changes |

## pin.ts and same.ts (presses that land)

The JSX runtime gives every Button, Input and Select a fresh press handle, and the host releases a drawing's old
handles the moment it redraws. A desktop clicks the tree it last painted, so a click right after any redraw (a
state write, a focus flip, a poll) named a released handle and was dropped (`ui_press not handled`). The host keeps
a handle alive when the next tree carries the same one, so `pinned` gives each element the first handle its site
and key ever got: every tree a surface still holds stays pressable and runs the latest closure. Measured against
the desktop engine over its own control protocol (`tools/desk`). Values that did not change are not written.
Mods that do not vendor the kit carry a byte-identical `hooks/pin.ts` (and `hooks/same.ts` where they need it);
`bin/kit-sync` refreshes those flat copies too.

| Export | Example |
|---|---|
| `pinned(e, tree)` | `return pinned(e, paneTree(ui, view))`, every render hook: its tree's presses pinned and its texts made drawable |
| `drawable(text)` | `drawable('run \u001b[31mfailed')` → `'run [31mfailed'` (what `pinned` does to every text child and string prop) |
| `isSame(a, b)` | `if (isSame(cards[from], card)) return` (structural, for plain state values) |

The engine refuses a whole tree for one text it cannot draw: a control character (an escape sequence out of a
command's output) or half a surrogate pair (an emoji cut by a length limit), in a text child, a label or an alt.
The pane then reads "Nothing to show yet", every press it held is dropped, and a click on the tree the desktop
still shows does nothing (measured on engine 2.1.321, 2026-11-10). `pinned` drops such characters on the way out.

## pane-keep.tsx (a pane that does not stay blank)

For a mod's own pane. No `$` in it: the mod hands in closures (`PaneNouns`) from the file where `$` is.

| Export | Example |
|---|---|
| `paneKept()` | `const kept = paneKept()`, once per pane: what this engine knows of it |
| `drawSafely(kept, o)` | `pinned(e, await drawSafely(kept, { draw, plain, log }))`: a drawing that throws costs the plain one |
| `plainPane(ui, o)` | `plainPane(ui, { notice: words().paneFailed, lines })`: a quiet notice, then one line each |
| `reopenKeptTab(kept, nouns)` | first thing in the render hook: a tab the desktop kept from before a restart opens again, after the draw, once |
| `restorePane(kept, nouns)` | in `session.attach` on a desktop: a pane the note says was open opens again; drawn again either way |
| `watchPane(kept, nouns, isBeat)` | on the mod's timer: the open note kept, a failed or missing draw asked for again |
| `noteKey(id)`, `staleNotes(entries, o)` | the store's `pane-open/<session>` note and the old ones to drop |

The render hook also takes a `.catch` that draws the plain pane (a hook that runs out of time). A tree the engine
refuses after the hook returned reaches no `.catch`: keep trees under its limits (20000 nodes, 131072 characters an
Svg source) by capping what a pane lists.

## judge.ts

One-shot classification: one of a few labels for a text, or `undefined` when no judgment could be made (the caller
keeps its deterministic default; a judge never throws, blocks or retries). The mod injects the engine's calls. Default
backend: `$.model.complete` with `haiku` on the person's own account, effort low, a 32-token reply, bounded by
`JUDGE_MODEL_TIMEOUT_MS`. Nothing else is called. One call per judgment.

```ts
const io = { complete: r => $.model.complete(r) }
const verdict = (await judge(io, { text, labels: ['allow', 'ask'], instructions: 'Is this command safe here?' }))?.label ?? 'ask'
```

| Export | Example |
|---|---|
| `judge(io, question)` | `await judge(io, { text, labels: ['low', 'high'] })` → `{ label: 'low' }` |
| `JudgeIo` | `{ complete }` |
| `JudgeQuestion`, `JudgeAnswer` | `{ text, labels, instructions? }` → `{ label }` |
| `JUDGE_MODEL`, `JUDGE_MODEL_TIMEOUT_MS` | `'haiku'`, 8000 |

Fewer than two labels, a repeated or blank label, a reply naming no label (case and a trailing stop are forgiven), a
failed or aborted call, or a timeout: `undefined`. Tested in
`tools/kit-gallery/tests/judge.test.ts`.

## plain.ts (a tool call in plain words)

Any tool call as one sentence that someone who has never coded follows, worked out from the call's own name and
input by rules (DESIGN.md §10). No model is asked and nothing is run. `plain-scan.ts` cuts a shell line into its
steps and each step's words as the shell reads them; `plain-shell.ts` names the first two; `plain-words.ts` holds the
words, English and Turkish; `plain-special.ts` holds the cases a flag decides (`git branch -D`, `gh pr review
--approve`), each giving its sentence and its kind from one rule. The language is passed in.

| Export | Example |
|---|---|
| `plainCall(tool, input, lang)` | `plainCall('Bash', { command: 'git checkout -b fix/x' }, 'tr')` → `Yeni bir çalışma dalı (branch) açıyor: fix/x` |
| `plainShell(command, lang)` | `plainShell('npm test && git push', 'en')` → `Running the tests, then sending the saved versions to the shared copy (push)` |
| `kindOf(tool, input)` | `kindOf('Bash', { command: 'sleep 5; gh pr merge 70' })` → `github`; `KIND_ICON[kind]` is its icon, `kindWord(kind, lang)` its name |
| `purposeOf(input)` | `purposeOf({ command: 'npm test', description: 'Run the tests' })` → `Run the tests` (the agent's own words; empty when it wrote none) |

`plain-kind.ts` holds the kinds. A shell line of several steps is the kind of its weightiest one (`ls && git commit`
saves a version), and a pause before a step (`sleep 5; …`) is left out of both the sentence and the kind. In a pipe
the first working command leads unless a later one deletes, edits or runs a download (`find . | xargs rm` deletes,
`curl … | bash` runs a downloaded script); a shell's `-c` line is read as steps of its own. The weightiest step of a
line (`weightiestOf`: a delete, then a downloaded script, a forced push, a publish) is never left inside "+n more",
and the line takes its kind.

A command the tables do not know is named as it is (`Running the “foo” command`), never guessed at. To teach it a
command, add one line to `COMMANDS` (one word) or a `Family` (`git commit`) in `plain-words.ts`.

## Visual QA

`tools/kit-gallery` draws every component; `bin/preview tools/kit-gallery <out>` (and `--theme light`)
renders it. Its `tests/kit.test.ts` checks contrast (WCAG, both themes), meter bounds, text measuring and the
button rules.

## press.tsx (a drawing and its labelled press)

No press may rely on a blank label: since app 18.35363.2 the Hangul filler has no width, so a blank-label cover
shrank to a 28 px box at the row's left edge (measured 2026-12-05). Every press is a real Button with real words.

| Export | Example |
|---|---|
| `ActionRow(ui, o)` | `ActionRow(ui, { box: 'row-a', key: 'open-a', label: 'Undo', head: [<Text>Turn 3</Text>], body: [<Text>…</Text>], mark: <Svg … />, onPress })`: the row's words as Text, its one button at the end of its first line beside them, a small mark at its left |

## file-side.ts, file-open.ts, file-links.ts, file-peek.ts, file-peek-read.ts, file-ref.tsx, file-glue.ts

A file the mods show is a Markdown link that opens on a press and previews on hover, the same everywhere. Inside the
session (its folder or scratchpad) the link is left to the app, which opens it in Claude's own file pane; outside it,
the mod takes the press and the editor rule opens it (the app would show an empty tab there).

| Export | Example |
|---|---|
| `fileSide(path, { cwd, realPath })`, `fileLink(label, path)`, `linkLabel(label)` | `inside` or `outside` the session (its folder, its real folder, folders added with /add-dir, a scratchpad; a symlink out counts as outside); the escaped `[label](<file:///…>)` |
| `readSessionCwd($)`, `learnAddedFolders(on)` (session-dirs.ts) | the session folder, its real path learned once; the DirectoryAdded event's folders |
| `openPath(io, { target, setting })` | the editor rule: `MODZ_OPEN_WITH`, then Antigravity IDE, Antigravity, Cursor, VS Code, Zed, TextEdit (each only if its Info.plist opens documents); never Xcode, never `open -t`; pictures Preview, sound and video QuickTime; archives, bundles and a file no editor takes shown in Finder (`open -R`); `.pkg`/`.dmg` never opened; `https:` to the browser; Linux/Windows the system opener |
| `openAtLine(io, { target, line })` | an outside failing test: `code -g`/`cursor -g` (3 s each), a gone file said first, a hung tool stops it all |
| `fileLinkProps(text, { cwd, open })` | a Markdown's links to files outside the session as the mod's presses; none inside |
| `fileRef(ui, { path, key, cwd, onOpen, peek, now })` | the name as a Markdown link and a floating hover card (`position: absolute`, its own `ground`) under it, or above with `isAbove`; the card's foot says where it opens |
| `cardColumn(ui, props, children)` | a column written bottom-up (`column-reverse`), so a card opening downward is painted over every row under it: use it for each column between a page's root and its names. A name always low on a page may use `isAbove` instead |
| `withPreview(ui, { key, peek, now, children })` | the same card under anything that already opens |
| `peekCard(peek, now)`, `isSecretPath`, `firstLines`, `shortMiddle` | the card's words (en/tr); `.env`, keys and credentials are never read |
| `warmPeeks(cache, io, { paths, now })`, `cachedPeeks` | at most 40 files a page, 4 KB a file (`head -c`), cached by size and age, thumbnails once by `sips -Z 240` |
| `fileGlue()` → `want(io, paths, now)`, `open(io, path)`, `editor()` | a mod's whole plumbing; it reads the cards of every name a page shows before any hover (no hover reaches a mod) and saves them in one write when the batch is done |

`MODZ_PREVIEW=off` draws every name without its card. A chat row draws the name alone (`isCardless`): a floating
card is clipped to the row there and an in-flow one makes the chat jump. The kit's words read `kit/lang.ts`, the kit
folder's own copy: a mod whose own `lang.ts` is a flat copy sets both (filetree, test-badge and savvy-progress do).

// Built by `bin/modz build` from the files beside it. Never edited by hand.
import { atom, update, read } from 'claude-code';

const SLUG_MAX = 120;
const SLUG_TAIL = 60;
const SEED_A = 3735928559;
const SEED_B = 1103547991;
const MIX_A = 2654435761;
const MIX_B = 1597334677;
const FOLD_A = 2246822507;
const FOLD_B = 3266489909;
const HIGH_BITS = 2097151;
const TWO_32 = 4294967296;
const RADIX$1 = 36;
function slug(text) {
  return text.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, SLUG_MAX) || "root";
}
function hash53(text) {
  let a = SEED_A;
  let b = SEED_B;
  for (let i = 0;i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, MIX_A);
    b = Math.imul(b ^ code, MIX_B);
  }
  a = Math.imul(a ^ a >>> 16, FOLD_A) ^ Math.imul(b ^ b >>> 13, FOLD_B);
  b = Math.imul(b ^ b >>> 16, FOLD_A) ^ Math.imul(a ^ a >>> 13, FOLD_B);
  return TWO_32 * (HIGH_BITS & b) + (a >>> 0);
}
const keyOf = (path) => `${slug(path).slice(-SLUG_TAIL).replace(/^[-.]+/, "")}-${hash53(path).toString(RADIX$1)}`;
const scopeOf = (root, session) => `refs/checkpoints/${keyOf(root)}/${slug(session)}/`;

const KEEP = 30;
const HEAD_TRAILER = "Checkpoint-Head";
const INDEX_TRAILER = "Checkpoint-Index";
const SHADOW_SKIP = ["node_modules/", ".venv/", "venv/", "__pycache__/", ".next/", ".nuxt/", "dist/", "build/", "target/", ".gradle/", ".dart_tool/", "Pods/", ".cache/", ".DS_Store"];
const BIG_FILE = "+5M";
const GIT_BINARIES = ["git", "/Library/Developer/CommandLineTools/usr/bin/git"];
const ARGV_CHUNK = 200;
const RADIX = 36;
const IDENTITY = {
  GIT_AUTHOR_NAME: "checkpoint",
  GIT_AUTHOR_EMAIL: "checkpoint@localhost",
  GIT_COMMITTER_NAME: "checkpoint",
  GIT_COMMITTER_EMAIL: "checkpoint@localhost"
};
function argvOf(repo, args) {
  return repo.isShadow ? [repo.bin, `--git-dir=${repo.gitDir}`, `--work-tree=${repo.root}`, ...args] : [repo.bin, ...args];
}
async function gitBinary(run, cwd) {
  for (const bin of GIT_BINARIES) {
    const out = await run([bin, "--version"], { cwd }).catch(() => null);
    if (out !== null && out.exitCode === 0)
      return bin;
  }
  return null;
}
async function gitWith(run, repo, call) {
  const { args, init } = call;
  const out = await run(argvOf(repo, args), { cwd: repo.root, ...init });
  if (out.exitCode !== 0)
    throw new Error(`git ${args[0]} failed: ${out.stderr.trim().slice(0, 200)}`);
  return out.stdout.trim();
}
const git = (run, repo, args) => gitWith(run, repo, { args, init: {} });
function chunks(items) {
  const out = [];
  for (let i = 0;i < items.length; i += ARGV_CHUNK)
    out.push(items.slice(i, i + ARGV_CHUNK));
  return out;
}
const literal = (path) => `:(literal)${path}`;
const BROAD = ["", "Downloads", "Desktop", "Documents"];
const STORE_DAYS = 30;
const storeOf = (home) => `${home}/.cache/claude-checkpoint`;
async function dropStale(run, home) {
  if (home === "")
    return;
  await run(["find", storeOf(home), "-mindepth", "1", "-maxdepth", "1", "-type", "d", "-name", "*.git", "-mtime", `+${STORE_DAYS}`, "-exec", "rm", "-rf", "{}", "+"], { cwd: home });
}
async function locate(run, opts) {
  const { cwd, home, bin } = opts;
  const found = await run([bin, "rev-parse", "--show-toplevel", "--absolute-git-dir"], { cwd });
  const [root, gitDir] = found.stdout.trim().split(`
`);
  if (found.exitCode === 0 && root !== undefined && gitDir !== undefined)
    return { root, gitDir, isShadow: false, bin };
  if (home === "" || cwd === "/" || BROAD.some((name) => cwd === (name === "" ? home : `${home}/${name}`)))
    return null;
  const repo = { root: cwd, gitDir: `${storeOf(home)}/${keyOf(cwd)}.git`, isShadow: true, bin };
  const probe = await run([bin, `--git-dir=${repo.gitDir}`, "rev-parse", "--git-dir"], { cwd });
  if (probe.exitCode !== 0 && opts.isProbeOnly === true)
    return null;
  if (probe.exitCode !== 0) {
    await git(run, { ...repo, isShadow: false }, ["init", "-q", "--bare", repo.gitDir]);
    await git(run, { ...repo, isShadow: false }, [`--git-dir=${repo.gitDir}`, "config", "core.bare", "false"]);
    await run(["sh", "-c", 'mkdir -p "$(dirname "$1")" && cat > "$1"', "sh", `${repo.gitDir}/info/exclude`], { cwd, stdin: SHADOW_SKIP.join(`
`) + `
` });
  }
  return repo;
}
async function bigFiles(run, repo, env) {
  const listed = await run(argvOf(repo, ["ls-files", "-o", "--exclude-standard", "-z"]), { cwd: repo.root, env });
  const untracked = listed.stdout.split("\x00").filter((path) => path !== "");
  const big = [];
  for (const part of chunks(untracked)) {
    const out = await run(["find", ...part.map((path) => `./${path}`), "-maxdepth", "0", "-type", "f", "-size", BIG_FILE, "-print"], { cwd: repo.root });
    big.push(...out.stdout.split(`
`).filter((line) => line !== "").map((line) => line.replace(/^\.\//, "")));
  }
  return big;
}
async function writeTree(run, repo) {
  const index = `${repo.gitDir}/checkpoint-${Math.random().toString(RADIX).slice(2)}.index`;
  const env = { GIT_INDEX_FILE: index };
  await run(["rm", "-f", index], { cwd: repo.root });
  try {
    const copied = repo.isShadow ? null : await run(["cp", `${repo.gitDir}/index`, index], { cwd: repo.root });
    const staged = copied?.exitCode === 0 ? await run(argvOf(repo, ["write-tree"]), { cwd: repo.root, env }) : null;
    const big = await bigFiles(run, repo, env);
    await gitWith(run, repo, { args: ["add", "-A", "--", ".", ...big.map((path) => `:(exclude,literal)${path}`)], init: { env } });
    for (const part of chunks(big)) {
      await gitWith(run, repo, { args: ["rm", "--cached", "-q", "--ignore-unmatch", "--", ...part.map(literal)], init: { env } });
    }
    const tree = await gitWith(run, repo, { args: ["write-tree"], init: { env } });
    return { tree, index: staged?.exitCode === 0 ? staged.stdout.trim() : null };
  } finally {
    await run(["rm", "-f", index], { cwd: repo.root });
  }
}
async function commitOf(run, repo, spec) {
  const found = await run(argvOf(repo, ["rev-parse", "--verify", "-q", "HEAD"]), { cwd: repo.root });
  const head = found.exitCode === 0 ? found.stdout.trim() : null;
  const commitTree = (args) => gitWith(run, repo, { args: ["commit-tree", ...args], init: { env: IDENTITY } });
  const staged = spec.index === null ? null : await commitTree([spec.index, "-m", "checkpoint index"]);
  const parents = [head, staged].flatMap((parent) => parent === null ? [] : ["-p", parent]);
  const trailers = [head === null ? "" : `${HEAD_TRAILER}: ${head}`, staged === null ? "" : `${INDEX_TRAILER}: ${spec.index}`].filter(Boolean);
  const message = trailers.length === 0 ? [] : ["-m", trailers.join(`
`)];
  return commitTree([spec.tree, ...parents, "-m", spec.label, ...message]);
}
async function snapshot(run, repo, opts) {
  const commit = await commitOf(run, repo, { label: opts.label, ...await writeTree(run, repo) });
  await git(run, repo, ["update-ref", `${repo.scope}${opts.ref}`, commit]);
  return commit;
}
async function takenWith(run, repo, commit) {
  const body = await run(argvOf(repo, ["log", "-1", "--format=%B", commit]), { cwd: repo.root });
  const trailer = (name) => new RegExp(`^${name}: ([0-9a-f]+)$`, "m").exec(body.stdout)?.[1] ?? null;
  return { head: trailer(HEAD_TRAILER), index: trailer(INDEX_TRAILER) };
}
async function madeSince(run, repo, head) {
  if (repo.isShadow)
    return 0;
  const out = await run(argvOf(repo, ["rev-list", "--count", head === null ? "HEAD" : `${head}..HEAD`]), { cwd: repo.root });
  return out.exitCode === 0 ? Number(out.stdout.trim()) || 0 : 0;
}
async function list(run, repo) {
  const format = "%(refname)%09%(objectname)%09%(committerdate:unix)%09%(subject)";
  const out = await git(run, repo, ["for-each-ref", "--sort=-committerdate", `--format=${format}`, repo.scope]);
  return out.split(`
`).filter((line) => line !== "").map((line) => {
    const [ref = "", commit = "", unix = "0", ...rest] = line.split("\t");
    return { ref, commit, at: Number(unix) * 1000, label: rest.join("\t") };
  });
}
async function prune(run, repo, keep = KEEP) {
  const all = await list(run, repo);
  const stale = all.slice(keep);
  if (stale.length === 0)
    return all;
  const stdin = stale.map((entry) => `delete ${entry.ref}
`).join("");
  await gitWith(run, repo, { args: ["update-ref", "--stdin"], init: { stdin } });
  if (repo.isShadow)
    await run(argvOf(repo, ["gc", "--auto", "--quiet"]), { cwd: repo.root });
  return all.slice(0, keep);
}
function parseNameStatus(out) {
  const parts = out.split("\x00").filter((part) => part !== "");
  const plan = { restore: [], remove: [] };
  for (let i = 0;i + 1 < parts.length; i += 2) {
    const path = parts[i + 1] ?? "";
    if (parts[i] === "A")
      plan.remove.push(path);
    else
      plan.restore.push(path);
  }
  return plan;
}
async function plan(run, repo, commit) {
  const now = await writeTree(run, repo);
  const out = await run(argvOf(repo, ["diff", "--name-status", "--no-renames", "-z", `${commit}^{tree}`, now.tree]), { cwd: repo.root });
  if (out.exitCode !== 0)
    throw new Error(`git diff failed: ${out.stderr.trim().slice(0, 200)}`);
  return { ...parseNameStatus(out.stdout), ...now };
}
function parseNumstat(out) {
  return out.split("\x00").flatMap((row) => {
    const found = /^(\d+|-)\t(\d+|-)\t(.+)$/.exec(row.replace(/^\n/, ""));
    if (found === null)
      return [];
    return [{ path: found[3] ?? "", added: Number(found[1]) || 0, removed: Number(found[2]) || 0 }];
  });
}
async function numstat(run, repo, spec) {
  const out = await run(argvOf(repo, ["diff", "--numstat", "--no-renames", "-z", spec.tree, `${spec.commit}^{tree}`]), { cwd: repo.root });
  return out.exitCode === 0 ? parseNumstat(out.stdout) : [];
}
async function apply(run, repo, opts) {
  for (const part of chunks(opts.plan.restore)) {
    await git(run, repo, ["restore", `--source=${opts.commit}`, "--worktree", "--", ...part.map(literal)]);
  }
  for (const part of chunks(opts.plan.remove)) {
    await run(["rm", "-f", "--", ...part.map((path) => `${repo.root}/${path}`)], { cwd: repo.root });
  }
  if (opts.index !== null && !repo.isShadow)
    await git(run, repo, ["read-tree", opts.index]);
}

let current = "en";
const langOf = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang(value) {
  current = langOf(value);
  return current;
}
const lang = () => current;
const pick = (table) => table[current];
const upper = (text) => text.toLocaleUpperCase(current);

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
function agoEn(ms) {
  if (ms < MINUTE)
    return "just now";
  if (ms < HOUR)
    return `${Math.round(ms / MINUTE)}m ago`;
  if (ms < DAY)
    return `${Math.round(ms / HOUR)}h ago`;
  return `${Math.round(ms / DAY)}d ago`;
}
function agoTr(ms) {
  if (ms < MINUTE)
    return "az önce";
  if (ms < HOUR)
    return `${Math.round(ms / MINUTE)} dk önce`;
  if (ms < DAY)
    return `${Math.round(ms / HOUR)} sa önce`;
  return `${Math.round(ms / DAY)} g önce`;
}
const EN = {
  title: "Restore points",
  ago: agoEn,
  hubDetail: (count) => count === 1 ? "1 restore point" : `${count} restore points`,
  headerMeta: (count, ago) => `${count} saved · newest ${ago}`,
  emptyLead: "No restore points yet",
  emptyRest: "one is saved quietly before the first file change",
  turnsSaved: (turns) => `${plural(turns, "turn", "turns")} saved`,
  turn: (number) => `Turn ${number}`,
  saved: "Restore point",
  beforeUndo: "Before undo",
  safetyPrefix: "before undo: ",
  undo: "Undo",
  undoMeta: "the current state is saved first",
  question: (target) => `Go back to before ${target}?`,
  changed: (count) => `${plural(count, "file", "files")} will change`,
  confirm: { label: "Restore files", hotkey: "r" },
  cancel: { label: "Cancel", hotkey: "c" },
  redo: "Redo",
  files: (count) => `worked on ${plural(count, "file", "files")}`,
  did: { $: "ran commands", G: "used the web", A: "used helper agents" },
  undone: "undone",
  willDelete: "will be deleted",
  moreFiles: (count) => `+ ${plural(count, "more file", "more files")}`,
  more: (count) => `+ ${count} more`,
  toDelete: (count) => `${count} to delete`,
  linesChanged: "lines to add and remove",
  summary: (restore, remove) => [`${plural(restore, "file", "files")} will be restored`, remove > 0 ? `${plural(remove, "new file", "new files")} will be deleted` : ""].filter(Boolean).join(", ") + ". The current state is saved first.",
  checking: "Checking…",
  undoing: "Undoing…",
  noRepo: "This folder has no version history (git).",
  alreadyThere: "The files already match this restore point.",
  failed: "Couldn't undo; the reason is in Claude Code's log (debug log).",
  planChanged: "The files changed after you were asked, so nothing was undone. Check the new count below and press again.",
  failedHalfway: "The undo stopped partway, so some files may already be back. The state before it was saved first: press Redo to return to it.",
  commitsKept: (count) => `${plural(count, "saved version", "saved versions")} (commits) made since this point stay in the history; the undo shows up as new changes on top.`,
  indexBack: "Files marked for the next saved version (staged) go back as they were too.",
  ignoredKept: "Files the project keeps out of its saved versions (such as the secrets file .env) are left as they are.",
  restored: (count, target) => `Restored ${plural(count, "file", "files")} to before ${target}.`,
  toggled: (isOn) => `restore points ${isOn ? "on" : "off"}`,
  toggleLine: "Quietly saves a restore point before each turn's first file change: on/off",
  paneLine: "Lists the restore points; undoes a turn",
  promptFallback: "turn"
};
const TR = {
  title: "Geri dönüş noktaları",
  ago: agoTr,
  hubDetail: (count) => `${count} geri dönüş noktası`,
  headerMeta: (count, ago) => `${count} nokta · en yenisi ${ago}`,
  emptyLead: "Henüz geri dönüş noktası yok",
  emptyRest: "ilk dosya değişikliğinden önce sessizce alınır",
  turnsSaved: (turns) => `${turns} tur kayıtlı`,
  turn: (number) => `Tur ${number}`,
  saved: "Geri dönüş noktası",
  beforeUndo: "Geri almadan önce",
  safetyPrefix: "geri almadan önce: ",
  undo: "Geri al",
  undoMeta: "şimdiki hal önce kaydedilir",
  question: (target) => `${target} öncesine dönülsün mü?`,
  changed: (count) => `${count} dosya değişecek`,
  confirm: { label: "Dosyaları geri al", hotkey: "g" },
  cancel: { label: "Vazgeç", hotkey: "v" },
  redo: "Yinele",
  files: (count) => `${count} dosyada çalıştı`,
  did: { $: "komut çalıştırdı", G: "internete baktı", A: "yardımcı ajan kullandı" },
  undone: "geri alındı",
  willDelete: "silinecek",
  moreFiles: (count) => `+${count} dosya daha`,
  more: (count) => `+${count} daha`,
  toDelete: (count) => `${count} silinecek`,
  linesChanged: "eklenecek ve silinecek satır",
  summary: (restore, remove) => [`${restore} dosya geri yüklenecek`, remove > 0 ? `${remove} yeni dosya silinecek` : ""].filter(Boolean).join(", ") + ". Önce şimdiki hal kaydedilir.",
  checking: "Denetleniyor…",
  undoing: "Geri alınıyor…",
  noRepo: "Bu klasörün sürüm geçmişi (git) yok.",
  alreadyThere: "Dosyalar zaten bu noktadaki gibi.",
  failed: "Geri alınamadı; nedeni Claude Code günlüğünde (debug log).",
  planChanged: "Dosyalar size sorulduktan sonra değişti, bu yüzden hiçbir şey geri alınmadı. Aşağıdaki yeni sayıya bakıp yeniden basın.",
  failedHalfway: "Geri alma yarıda kaldı, bazı dosyalar geri dönmüş olabilir. Önceki durum önceden kaydedildi: ona dönmek için Yinele'ye basın.",
  commitsKept: (count) => `Bu noktadan sonraki ${count} kayıt (commit) geçmişte kalır; geri alma bunların üstüne yeni değişiklik olarak görünür.`,
  indexBack: "Sonraki kayda hazırlanan (staged) dosyalar da eski haline döner.",
  ignoredKept: "Projenin kayıtlarına almadığı dosyalar (gizli ayar dosyası .env gibi) olduğu gibi kalır.",
  restored: (count, target) => `${count} dosya ${target} öncesine döndü.`,
  toggled: (isOn) => `geri dönüş noktaları ${isOn ? "açık" : "kapalı"}`,
  toggleLine: "Her turun ilk dosya değişikliğinden önce sessizce geri dönüş noktası alır: aç/kapa",
  paneLine: "Geri dönüş noktalarını listeler; bir turu geri alır",
  promptFallback: "tur"
};
const SAFETY_PREFIXES = [EN.safetyPrefix, TR.safetyPrefix];
const words = () => pick({ en: EN, tr: TR });

const HUB_PANE = "checkpoints";
function hubOf(entries) {
  if (entries.length === 0)
    return { detail: "", tone: "idle" };
  return { detail: words().hubDetail(entries.length), tone: "ok" };
}
function isOpenFor(value, pane) {
  return typeof value === "object" && value !== null && value.pane === pane;
}

const SAMPLE_MAX = 5;
const TOOL_GLYPH = {
  Edit: "E",
  MultiEdit: "E",
  NotebookEdit: "E",
  Write: "W",
  Bash: "$",
  Read: "R",
  Grep: "S",
  Glob: "S",
  WebFetch: "G",
  WebSearch: "G",
  Task: "A",
  Agent: "A",
  TodoWrite: "T"
};
const GLYPH_ORDER = ["E", "W", "$", "R", "S", "G", "A", "T"];
const glyphOf$1 = (tool) => TOOL_GLYPH[tool];
function sortGlyphs(glyphs) {
  return [...new Set(glyphs)].sort((a, b) => GLYPH_ORDER.indexOf(a) - GLYPH_ORDER.indexOf(b));
}
function keepListed(meta, entries) {
  return Object.fromEntries(entries.filter((entry) => meta[entry.ref] !== undefined).map((entry) => [entry.ref, meta[entry.ref]]));
}
function markUndone(meta, spec) {
  const out = { ...meta, [spec.safetyRef]: { ...meta[spec.safetyRef], isSafety: true } };
  for (const entry of spec.entries) {
    if (entry.ref === spec.safetyRef || out[entry.ref]?.isSafety === true)
      continue;
    out[entry.ref] = { ...out[entry.ref], isUndone: entry.at >= spec.target.at };
  }
  return out;
}
function pendingOf(entry, spec) {
  const { changes, stats } = spec;
  const statOf = (path) => stats.find((stat) => stat.path === path);
  const files = [...changes.restore.map((path) => ({ path, isRemoved: false })), ...changes.remove.map((path) => ({ path, isRemoved: true }))].slice(0, SAMPLE_MAX).map((file) => ({ ...file, added: statOf(file.path)?.added ?? 0, removed: statOf(file.path)?.removed ?? 0 }));
  const sum = (key) => stats.reduce((total, stat) => total + stat[key], 0);
  const counts = { restore: changes.restore.length, remove: changes.remove.length, added: sum("added"), removed: sum("removed") };
  return { entry, turn: spec.turn, ...counts, files, commits: spec.commits, isIndexMoved: spec.isIndexMoved };
}

const FILL = /<rect\b[^>]*\bdata-m-fill\b[^>]*>/g;
const DONE$1 = /<path\b[^>]*\bdata-m-done\b[^>]*>/g;
const WIDTH$1 = /\swidth="([\d.]+)"/;
const CLASS = /\sclass="([^"]*)"/;
const STYLE = /\sstyle="([^"]*)"/;
const MIN_RATIO_STEP = 0.02;
const RATIO_DIGITS = 3;
const widthOf = (tag) => Number(WIDTH$1.exec(tag)?.[1] ?? 0);
function withClass(tag, name, extra = "") {
  const tagged = CLASS.test(tag) ? tag.replace(CLASS, (_, classes) => ` class="${classes} ${name}"`) : tag.replace(/\s*\/?>$/, ` class="${name}"$&`);
  return tagged.replace(/\s*\/?>$/, `${extra}$&`);
}
function slideFills(before, now) {
  const old = before.match(FILL) ?? [];
  if (old.length !== (now.match(FILL) ?? []).length)
    return now;
  let index = 0;
  return now.replace(FILL, (tag) => {
    const was = old[index++];
    const from = was === undefined ? 0 : widthOf(was);
    const to = widthOf(tag);
    if (from <= 0 || to <= 0 || Math.abs(from - to) / to < MIN_RATIO_STEP)
      return tag;
    const slide = `--m-from:${(from / to).toFixed(RATIO_DIGITS)}`;
    const styled = STYLE.test(tag) ? tag.replace(STYLE, (_, rules) => ` style="${slide};${rules}"`) : tag.replace(/\s*\/?>$/, ` style="${slide}"$&`);
    return withClass(styled, "m-from");
  });
}
function drawDone(before, now) {
  const had = (before.match(DONE$1) ?? []).length;
  let index = 0;
  return now.replace(DONE$1, (tag) => index++ < had ? tag : withClass(tag, "m-draw", ' pathLength="1"'));
}
function markChanges(before, now) {
  return drawDone(before, slideFills(before, now));
}

const STAGGER_MS = 45;
const EASE = "cubic-bezier(.2,.8,.2,1)";
const INK = (cls) => `.${cls}{fill:#fff}@media (prefers-color-scheme: light){.${cls}{fill:#000}}`;
const RULES = {
  "m-in": `.m-in{animation:m-in .2s ${EASE} both}@keyframes m-in{from{opacity:0;transform:translateY(4px)}}`,
  "m-fade": `.m-fade{animation:m-fade .5s ${EASE} both}@keyframes m-fade{from{opacity:0}}`,
  "m-grow": `.m-grow{transform-box:fill-box;transform-origin:left center;animation:m-grow .7s ${EASE} both}@keyframes m-grow{from{transform:scaleX(0)}}`,
  "m-px": `.m-px{transform-box:fill-box;transform-origin:center;animation:m-px .34s ${EASE} both}@keyframes m-px{from{opacity:0;transform:translateY(-10px) scale(.6)}}`,
  "m-pop": `.m-pop{transform-box:fill-box;transform-origin:center;animation:m-pop .32s ${EASE}}@keyframes m-pop{40%{transform:scale(1.14)}}`,
  "m-flash": `${INK("m-flash")}.m-flash{opacity:0;animation:m-flash 1.6s ease-out both}@keyframes m-flash{from{opacity:.14}to{opacity:0}}`,
  "m-from": `.m-from{transform-box:fill-box;transform-origin:left center;animation:m-from .32s ${EASE} both}@keyframes m-from{from{transform:scaleX(var(--m-from))}}`,
  "m-draw": `.m-draw{stroke-dasharray:1;animation:m-draw .32s ${EASE} .12s both}@keyframes m-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}`,
  "m-breathe": ".m-breathe{animation:m-breathe 1.8s ease-in-out infinite}@keyframes m-breathe{50%{opacity:.4}}",
  "m-ring": ".m-ring{transform-box:fill-box;transform-origin:center;animation:m-ring 1.8s ease-out infinite}@keyframes m-ring{from{opacity:.55;transform:scale(1)}to{opacity:0;transform:scale(2.8)}}",
  "m-scan": `.m-scan{animation:m-scan 1.6s ${EASE} infinite}@keyframes m-scan{0%{opacity:0}20%,70%{opacity:1}to{opacity:0;transform:translateY(var(--m-scan,8px))}}`,
  "m-write": `.m-write{stroke-dasharray:1;animation:m-write 1.4s ${EASE} infinite}@keyframes m-write{from{stroke-dashoffset:1}60%,to{stroke-dashoffset:0}}`,
  "m-caret": ".m-caret{animation:m-caret 1s steps(1) infinite}@keyframes m-caret{50%{opacity:0}}",
  "m-sweep": ".m-sweep{transform-box:fill-box;transform-origin:center;animation:m-sweep 1.6s ease-in-out infinite}@keyframes m-sweep{25%{transform:rotate(-14deg)}75%{transform:rotate(14deg)}}",
  "m-ticks": `.m-ticks>*{animation:m-ticks 1.8s ${EASE} infinite}.m-ticks>:nth-child(2){animation-delay:.3s}.m-ticks>:nth-child(3){animation-delay:.6s}@keyframes m-ticks{0%,8%{opacity:0;transform:translateY(2px)}24%,84%{opacity:1;transform:none}to{opacity:0}}`,
  "m-wash": `${INK("m-wash")}.m-wash{opacity:0;transition:opacity .12s ${EASE}}svg:hover .m-wash{opacity:.06}`,
  "m-tile": `.m-tile{transform-box:fill-box;transform-origin:center;transition:transform .12s ${EASE}}svg:hover .m-tile{transform:translateY(-1px) scale(1.06)}`
};
const REDUCED = "@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}";
function motionRules(body) {
  const isNew = (name) => !body.includes(`@keyframes ${name}{`) && !body.includes(`.${name}{`);
  return Object.keys(RULES).filter((name) => new RegExp(`\\b${name}\\b`).test(body) && isNew(name)).map((name) => RULES[name]).join("");
}
function motionCss(body) {
  const rules = motionRules(body);
  return rules === "" ? "" : `${rules}${REDUCED}`;
}
Object.values(RULES).join("");
const isEntering = (cue) => cue.phase === "enter";
function entering(body, cue, kind = "in") {
  if (!isEntering(cue))
    return body;
  return `<g class="m-${kind}" style="animation-delay:${cue.order * STAGGER_MS}ms">${body}</g>`;
}
const FLASH = '<rect x="0" y="0" width="100%" height="100%" rx="10" class="m-flash"/>';
const WASH = '<rect x="0" y="0" width="100%" height="100%" rx="10" class="m-wash"/>';

function stableDrawings() {
  const kept = new Map;
  return {
    reset: () => kept.clear(),
    draw: (key, what, build) => {
      const signature = typeof what === "string" ? what : JSON.stringify(what);
      const before = kept.get(key);
      if (before !== undefined && before.what === signature)
        return before.drawing;
      const drawing = build(before === undefined ? "enter" : "change");
      kept.set(key, { what: signature, drawing });
      return drawing;
    }
  };
}

const TAG_WIDTH = /^[\s\S]*?<svg\b[^>]*?\swidth="([\d.]+)"/;
const SVG = /^([\s\S]*?<svg\b[^>]*>)([\s\S]*)(<\/svg>\s*)$/;
const SCHEME = "<style>:root{color-scheme:light dark}</style>";
const SAYS_SCHEME = /(^|[^-\w])color-scheme\s*:/;
const PASS_MS = 120;
const MAX_ORDER = 12;
const LIVE_MS = 30000;
function animate(source, spec) {
  const moved = spec.cue.phase === "change" && spec.before !== undefined ? markChanges(spec.before, source) : source;
  const parts = SVG.exec(moved);
  if (parts === null)
    return source;
  const [, open, inner = "", close] = parts;
  const scheme = SAYS_SCHEME.test(inner) ? "" : SCHEME;
  const lit = `${spec.isRow === true ? WASH : ""}${spec.cue.phase === "change" && spec.isLive !== true ? FLASH : ""}${inner}`;
  const body = entering(lit, spec.cue);
  const css = motionCss(body);
  return `${open}${scheme}${css === "" ? "" : `<style>${css}</style>`}${body}${close}`;
}
function paneMotion() {
  const drawings = stableDrawings();
  const shown = new Map;
  const pass = { at: Number.NEGATIVE_INFINITY, entered: 0 };
  const begin = () => {
    const now = Date.now();
    if (now - pass.at > PASS_MS)
      pass.entered = 0;
    pass.at = now;
  };
  return {
    reset: () => {
      drawings.reset();
      shown.clear();
    },
    pic: (key, pic, opts = {}) => {
      begin();
      const what = `${opts.isRow === true ? "row:" : ""}${pic.source}`;
      const now = { shows: opts.shows === undefined ? what : JSON.stringify(opts.shows), width: String(pic.width ?? TAG_WIDTH.exec(pic.source)?.[1]), source: pic.source };
      const source = drawings.draw(key, what, (built) => {
        const order = built === "enter" ? Math.min(MAX_ORDER, pass.entered++) : 0;
        const before = shown.get(key);
        const isQuiet = before !== undefined && (before.shows === now.shows || before.width !== now.width);
        const phase = built === "change" && isQuiet ? "still" : built;
        const lastChange = before?.changedAt ?? Number.NEGATIVE_INFINITY;
        const isLive = phase === "change" && pass.at - lastChange < LIVE_MS;
        shown.set(key, { ...now, changedAt: phase === "change" ? pass.at : lastChange });
        return animate(pic.source, { cue: { phase, order }, isRow: opts.isRow, before: before?.source, isLive });
      });
      return { ...pic, source, isInteractive: true };
    }
  };
}

function ActionRow(ui, o) {
  const { Box, Button } = ui;
  const hotkey = o.hotkey === undefined ? {} : { hotkey: o.hotkey };
  return h(Box, {
    key: o.box,
    flexDirection: "row",
    columnGap: 1,
    paddingBottom: o.spaceBelow ?? 0
  }, o.mark ?? null, h(Box, {
    flexDirection: "column",
    flexGrow: 1,
    flexShrink: 1
  }, h(Box, {
    flexDirection: "row",
    columnGap: 1,
    alignItems: "center"
  }, h(Box, {
    flexDirection: "row",
    columnGap: 1,
    flexWrap: "wrap",
    flexGrow: 1,
    flexShrink: 1
  }, o.head), h(Box, {
    flexShrink: 0
  }, h(Button, {
    key: o.key,
    label: o.label,
    variant: "secondary",
    ...hotkey,
    onPress: o.onPress
  }))), o.body ?? null));
}

const ENGINE_TAGS = [
  "task-notification",
  "system-reminder",
  "command-name",
  "command-message",
  "command-args",
  "local-command-stdout",
  "local-command-stderr",
  "local-command-caveat",
  "ci-monitor-event",
  "side-sessions-event",
  "scheduled-task",
  "ide_opened_file",
  "ide_selection",
  "bash-input",
  "bash-stdout",
  "bash-stderr",
  "user-prompt-submit-hook",
  "persisted-output",
  "tool_use_error"
];
const NOTICE_LINE = "[SYSTEM NOTIFICATION - NOT USER INPUT]";
const ENGINE_OPEN = new RegExp(`^<(?:${ENGINE_TAGS.join("|")})(?=[\\s>/]|$)`);
const SCAN_CHARS = 8192;
const SUMMARY = /<summary>([^<]*)<\/summary>/;
const COMMAND = /<command-name>\s*\/?([^<\s]+)\s*<\/command-name>/;
const HELPER = /^Agent "(.+)" (?:was )?(\w+)/;
const JOB = /^Background command "(.+)" (?:was )?(\w+)/;
const EXIT = /exit code (\d+)/;
const FAILED = /^(failed|errored|crashed)$/;
const STOPPED = /^(stopped|killed|cancelled|canceled)$/;
const DONE = /^(finished|completed|done)$/;
const ENTITIES$1 = { "&lt;": "<", "&gt;": ">", "&amp;": "&", "&quot;": '"', "&#39;": "'" };
const SAID = {
  helperDone: ["Helper finished: {x}", "Yardımcı bitti: {x}"],
  helperFailed: ["Helper failed: {x}", "Yardımcı başarısız oldu: {x}"],
  helperStopped: ["Helper stopped: {x}", "Yardımcı durduruldu: {x}"],
  helperNews: ["News from a helper: {x}", "Yardımcıdan haber: {x}"],
  jobDone: ["Background job finished: {x}", "Arka plan işi bitti: {x}"],
  jobFailed: ["Background job failed: {x}", "Arka plan işi başarısız oldu: {x}"],
  jobStopped: ["Background job stopped: {x}", "Arka plan işi durduruldu: {x}"],
  command: ["{x} command", "{x} komutu"],
  automatic: ["Automatic turn", "Otomatik tur"]
};
const say = (entry, lang, name = "") => entry[lang === "tr" ? 1 : 0].replace("{x}", name.trim());
const decoded = (text) => text.replace(/&(lt|gt|amp|quot|#39);/g, (code) => ENTITIES$1[code] ?? code);
const NAMED = new RegExp(`^(?:${Object.values(SAID).flatMap((entry) => [...entry]).map((form) => form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace("\\{x\\}", ".+")).join("|")})$`);
const hasEngineTag = (text) => ENGINE_OPEN.test(text.trimStart());
const isMachineText = (text) => hasEngineTag(text) || text.trimStart().startsWith(NOTICE_LINE);
const isTurnName = (name) => NAMED.test(name);
function helperEntry(verb) {
  if (FAILED.test(verb))
    return SAID.helperFailed;
  if (STOPPED.test(verb))
    return SAID.helperStopped;
  return DONE.test(verb) ? SAID.helperDone : SAID.helperNews;
}
function jobEntry(verb, summary) {
  const code = summary.match(EXIT)?.[1];
  if (FAILED.test(verb) || code !== undefined && code !== "0")
    return SAID.jobFailed;
  return STOPPED.test(verb) ? SAID.jobStopped : SAID.jobDone;
}
function summaryName(summary, lang) {
  const helper = summary.match(HELPER);
  if (helper !== null)
    return say(helperEntry(helper[2]), lang, decoded(helper[1]));
  const job = summary.match(JOB);
  return job === null ? null : say(jobEntry(job[2], summary), lang, decoded(job[1]));
}
function turnName(text, lang) {
  if (!isMachineText(text))
    return text;
  const head = text.slice(0, SCAN_CHARS);
  const command = head.match(COMMAND);
  if (command !== null)
    return say(SAID.command, lang, `/${command[1]}`);
  const summary = head.match(SUMMARY)?.[1];
  const named = summary === undefined ? null : summaryName(summary.trim(), lang);
  return named ?? say(SAID.automatic, lang);
}

const AUTO = { mode: "auto", isLight: false };
const NEUTRALS = ["card", "inset", "line", "strong", "track", "hi", "mid", "lo"];
const ROLES = ["tide", "kiln", "iris", "moss", "amber", "flare", "orchid"];
const ROLE_FG = {
  tide: ["#7FB6E8", "#2464A0"],
  kiln: ["#E58A5F", "#A94A26"],
  iris: ["#B19CF3", "#6243C4"],
  moss: ["#6FC593", "#1F6E43"],
  amber: ["#E9B949", "#8A6000"],
  flare: ["#F2727F", "#C0263A"],
  orchid: ["#E07BC0", "#A8337F"]
};
const HEX_RADIX = 16;
const alphaOf = (hex, alpha) => `rgba(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), HEX_RADIX)).join(",")},${alpha})`;
function paletteOf(isLight) {
  const ink = (alpha) => isLight ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha})`;
  const [tint, line] = isLight ? [0.1, 0.32] : [0.16, 0.36];
  const swatch = (role) => {
    const fg = ROLE_FG[role][isLight ? 1 : 0];
    return { fg, tint: alphaOf(fg, tint), line: alphaOf(fg, line) };
  };
  const neutrals = isLight ? { card: ink(0.04), inset: ink(0.04), line: ink(0.14), strong: ink(0.22), track: ink(0.08), hi: ink(0.9), mid: ink(0.68), lo: ink(0.52) } : { card: ink(0.05), inset: ink(0.05), line: ink(0.14), strong: ink(0.24), track: ink(0.1), hi: ink(0.92), mid: ink(0.72), lo: ink(0.52) };
  return { ...neutrals, ...Object.fromEntries(ROLES.map((role) => [role, swatch(role)])) };
}
const DARK = paletteOf(false);
const LIGHT = paletteOf(true);
const THEME_KEY = {
  tide: "suggestion",
  kiln: "claude",
  iris: "permission",
  moss: "success",
  amber: "warning",
  flare: "error",
  orchid: "merged"
};
function themeFrom(value) {
  const name = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (name === "light")
    return { mode: "light", isLight: true };
  if (name === "dark")
    return { mode: "dark", isLight: false };
  return AUTO;
}
const varsOf = (palette) => [
  ...NEUTRALS.map((name) => `--${name}:${palette[name]}`),
  ...ROLES.flatMap((role) => [`--${role}:${palette[role].fg}`, `--${role}-t:${palette[role].tint}`, `--${role}-l:${palette[role].line}`])
].join(";");
function themeCss() {
  return `svg,.t-dark{${varsOf(DARK)}}.t-light{${varsOf(LIGHT)}}@media (prefers-color-scheme: light){.t-auto{${varsOf(LIGHT)}}}`;
}
function boxColor(role) {
  return THEME_KEY[role];
}

const SANS = `-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, system-ui, sans-serif`;
const MONO = `ui-monospace, 'SF Mono', Menlo, monospace`;
const PX_PER_COLUMN = 9;
const MONO_EM = 0.6;
const BOLD_FROM = 600;
const BOLD_WIDEN = 1.06;
const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const MOTION = "@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}";
const esc = (text) => text.replace(/[&<>"]/g, (ch) => ENTITIES[ch] ?? ch);
const px = (value) => String(Math.round(value * 10) / 10);
const NARROW_CHAR = /[\s.,:;'|!il1()[\]ıjtf`]/;
const WIDE_CHAR = /[A-ZÇĞİÖŞÜmwMW@%]/;
const NARROW_EM = 0.3;
const WIDE_EM = 0.72;
const PLAIN_EM = 0.56;
function charEm(ch) {
  if (NARROW_CHAR.test(ch))
    return NARROW_EM;
  return WIDE_CHAR.test(ch) ? WIDE_EM : PLAIN_EM;
}
function measure(text, font) {
  const chars = [...text];
  const em = font.isMono === true ? chars.length * MONO_EM : chars.reduce((sum, ch) => sum + charEm(ch), 0);
  const widen = (font.weight ?? 0) >= BOLD_FROM ? BOLD_WIDEN : 1;
  return em * font.size * widen;
}
function cut(text, box) {
  const { width, font, isFromStart } = box;
  if (measure(text, font) <= width)
    return text;
  const chars = [...text];
  while (chars.length > 1 && measure(`${chars.join("")}…`, font) > width) {
    if (isFromStart)
      chars.shift();
    else
      chars.pop();
  }
  return isFromStart ? `…${chars.join("")}` : `${chars.join("")}…`;
}
const fit = (text, width, font) => cut(text, { width, font, isFromStart: false });
const fitStart = (text, width, font) => cut(text, { width, font, isFromStart: true });
function wrap(text, width, spec) {
  const lines = [];
  let current = "";
  for (const word of text.split(/\s+/).filter((part) => part !== "")) {
    const next = current === "" ? word : `${current} ${word}`;
    if (current === "" || measure(next, spec.font) <= width)
      current = next;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current !== "")
    lines.push(current);
  if (lines.length <= spec.maxLines)
    return lines.map((line) => fit(line, width, spec.font));
  const kept = lines.slice(0, spec.maxLines);
  const last = kept.length - 1;
  return kept.map((line, index) => index === last ? fit(`${line} ${lines.slice(spec.maxLines).join(" ")}`, width, spec.font) : line);
}
function svgWidth(columns, range) {
  const room = (columns - (range.reserve ?? 0)) * PX_PER_COLUMN;
  return Math.round(Math.max(range.min, Math.min(range.max, room)));
}
function svgDoc(spec) {
  const { width, height } = spec;
  const style = `${themeCss()}text{font-family:${SANS};font-variant-numeric:tabular-nums}.mono{font-family:${MONO}}${MOTION}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="t-${spec.mode}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><style>${style}</style>${spec.body}</svg>`;
}
function text(spec) {
  const attrs = [`x="${px(spec.x)}"`, `y="${px(spec.y)}"`, `font-size="${spec.size}"`];
  if (spec.weight !== undefined)
    attrs.push(`font-weight="${spec.weight}"`);
  if (spec.anchor !== undefined && spec.anchor !== "start")
    attrs.push(`text-anchor="${spec.anchor}"`);
  if (spec.isMono === true)
    attrs.push('class="mono"');
  return `<text ${attrs.join(" ")} style="fill:var(--${spec.ink})">${esc(spec.text)}</text>`;
}
function runs(spec) {
  const spans = spec.parts.map((part) => {
    const weight = part.weight === undefined ? "" : ` font-weight="${part.weight}"`;
    const mono = part.isMono === true ? ' class="mono"' : "";
    return `<tspan${weight}${mono} style="fill:var(--${part.ink})">${esc(part.text)}</tspan>`;
  });
  return `<text x="${px(spec.x)}" y="${px(spec.y)}" font-size="${spec.size}">${spans.join("")}</text>`;
}
function rect(spec) {
  const fill = spec.fill === undefined ? "fill:none" : `fill:var(--${spec.fill})`;
  const stroke = spec.stroke === undefined ? "" : `;stroke:var(--${spec.stroke})`;
  const cls = spec.className === undefined ? "" : ` class="${spec.className}"`;
  return `<rect${cls} x="${px(spec.x)}" y="${px(spec.y)}" width="${px(spec.w)}" height="${px(spec.h)}" rx="${spec.rx ?? 0}" style="${fill}${stroke}"/>`;
}
function line(spec) {
  const dash = spec.dash === undefined ? "" : ` stroke-dasharray="${spec.dash}"`;
  return `<line x1="${px(spec.x1)}" y1="${px(spec.y1)}" x2="${px(spec.x2)}" y2="${px(spec.y2)}" stroke-width="1"${dash} style="stroke:var(--${spec.ink})"/>`;
}
function fileBadge(spec) {
  const name = spec.path.split("/").pop() ?? spec.path;
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot + 1) : "";
  const label = upper(ext === "" ? "·" : ext.slice(0, 3));
  return rect({ x: spec.x, y: spec.y, w: 26, h: 16, rx: 4, fill: "track" }) + text({ size: 9.5, weight: 600, isMono: true, x: spec.x + 13, y: spec.y + 11.5, text: label, ink: "lo", anchor: "middle" });
}
function bar(spec) {
  const radius = spec.height / 2;
  const track = rect({ x: spec.x, y: spec.y, w: spec.width, h: spec.height, rx: radius, fill: "track" });
  let left = spec.x;
  const fills = spec.parts.filter((part) => part.value > 0).map((part) => {
    const width = Math.max(spec.height, spec.width * part.value / Math.max(1, spec.total) - 2);
    const drawn = rect({ x: left, y: spec.y, w: width, h: spec.height, rx: radius, fill: part.ink });
    left += width + 2;
    return drawn;
  });
  return track + fills.join("");
}

const HEAD_LEAD_Y = 18;
const HEAD_PAD_BOTTOM = 6;
const SUB_LINE_H = 18;
const LEAD = { size: 16, weight: 600 };
const SUB = { size: 12 };
const LABEL_LINES = 2;
const drawing = (frame, spec) => ({ source: svgDoc({ width: frame.width, height: spec.height, mode: frame.mode, body: spec.body }), width: frame.width, height: spec.height, alt: spec.alt });
function headLines(room, spec) {
  const joiner = spec.joiner ?? " ";
  const isRestInline = spec.rest === "" || measure(`${spec.lead}${joiner}${spec.rest}`, LEAD) <= room;
  const rest = isRestInline ? [] : wrap(spec.rest, room, { font: SUB, maxLines: LABEL_LINES }).map((part) => ({ text: part, ink: "mid" }));
  const meta = spec.meta === "" ? [] : [{ text: fit(spec.meta, room, SUB), ink: "lo" }];
  return { inline: isRestInline && spec.rest !== "" ? `${joiner}${spec.rest}` : "", sub: [...rest, ...meta] };
}
function headSvg(frame, spec) {
  const room = frame.width;
  const lines = headLines(room, spec);
  const lead = fit(spec.lead, room, LEAD);
  const subs = lines.sub.map((part, index) => text({ ...SUB, x: 0, y: HEAD_LEAD_Y + SUB_LINE_H * (index + 1), text: part.text, ink: part.ink }));
  const body = runs({ x: 0, y: HEAD_LEAD_Y, size: LEAD.size, parts: [{ text: lead, ink: "hi", weight: LEAD.weight }, { text: lines.inline, ink: "mid", weight: 500 }] }) + subs.join("");
  const height = HEAD_LEAD_Y + SUB_LINE_H * lines.sub.length + HEAD_PAD_BOTTOM;
  const meta = spec.meta === "" ? "" : ` · ${spec.meta}`;
  const rest = spec.rest === "" ? "" : `${spec.joiner ?? " "}${spec.rest}`;
  return drawing(frame, { height, body, alt: `${spec.label}: ${spec.lead}${rest}${meta}` });
}
const DOT_X = 8;
const DOT_Y = 15;
const RAIL_W = 16;
const RAIL_H = 400;
function dotOf(spec) {
  const { meta } = spec;
  if (meta.isSafety === true)
    return rect({ x: DOT_X - 3.5, y: DOT_Y - 3.5, w: 7, h: 7, rx: 1.5, fill: "card", stroke: "lo" });
  if (meta.isUndone === true)
    return `<circle cx="${DOT_X}" cy="${DOT_Y}" r="4" stroke-dasharray="2 1.6" style="fill:var(--card);stroke:var(--lo)"/>`;
  if (spec.isNewest)
    return `<circle cx="${DOT_X}" cy="${DOT_Y}" r="4" style="fill:var(--kiln)"/>`;
  return `<circle cx="${DOT_X}" cy="${DOT_Y}" r="4" style="fill:var(--strong)"/>`;
}
const DOT_CLEAR = 6;
function railOf(spec) {
  const above = spec.isFirst ? "" : line({ x1: DOT_X, y1: 0, x2: DOT_X, y2: DOT_Y - DOT_CLEAR, ink: "line" });
  const below = spec.isLast ? "" : line({ x1: DOT_X, y1: DOT_Y + DOT_CLEAR, x2: DOT_X, y2: RAIL_H, ink: "line" });
  return above + below;
}
function railSvg(frame, spec) {
  return drawing({ ...frame, width: RAIL_W }, { height: RAIL_H, body: railOf(spec) + dotOf(spec), alt: spec.meta.isUndone === true ? words().undone : "" });
}
const META = { size: 11, isMono: true };
const STAT_LINE_Y = 17;
const STAT_NOTE_Y = 37;
const STAT_BAR_W = 60;
const STAT_GAP = 12;
const FILE_X = 34;
const FILE_ROW_H = 24;
const FILE_ROW_TALL = 38;
const FILE_NAME = { size: 12.5 };
const FILE_DIR = { size: 11 };
const TAG = { size: 11 };
const countsOf = (file) => `+${file.added} −${file.removed}`;
const rightOfFile = (file) => measure(countsOf(file), META) + (file.isRemoved ? measure(words().willDelete, TAG) + STAT_GAP : 0);
const fileFits = (frame, file) => FILE_X + measure(file.path, FILE_NAME) + STAT_GAP + rightOfFile(file) <= frame.width;
function fileRow(frame, file, at) {
  const countsW = measure(countsOf(file), META);
  const room = frame.width - FILE_X - STAT_GAP - rightOfFile(file);
  const cut = file.path.lastIndexOf("/");
  const name = at.isTall && cut >= 0 ? file.path.slice(cut + 1) : file.path;
  const folder = at.isTall && cut >= 0 ? file.path.slice(0, cut + 1) : "";
  const tag = file.isRemoved ? text({ ...TAG, x: frame.width - countsW - STAT_GAP, y: at.y + 15, text: words().willDelete, ink: "flare", anchor: "end" }) : "";
  const under = folder === "" ? "" : text({ ...FILE_DIR, x: FILE_X, y: at.y + 30, text: fitStart(folder, frame.width - FILE_X, FILE_DIR), ink: "lo" });
  return fileBadge({ x: 0, y: at.y + 3, path: file.path }) + text({ ...FILE_NAME, x: FILE_X, y: at.y + 15, text: fitStart(name, room, FILE_NAME), ink: "hi" }) + under + tag + runs({ x: frame.width - countsW, y: at.y + 15, size: META.size, parts: [{ text: `+${file.added}`, ink: countInk(file.added, "moss"), isMono: true }, { text: ` −${file.removed}`, ink: countInk(file.removed, "flare"), isMono: true }] });
}
const countInk = (count, ink) => count === 0 ? "lo" : ink;
const MORE_H = 22;
function moreOf(pending, y) {
  const more = pending.restore + pending.remove - pending.files.length;
  if (more <= 0)
    return { svg: "", height: 0, text: "" };
  const said = words().moreFiles(more);
  return { svg: text({ size: 11.5, x: FILE_X, y: y + 15, text: said, ink: "lo" }), height: MORE_H, text: said };
}
function diffstatSvg(frame, pending) {
  const total = pending.added + pending.removed;
  const sumFont = { size: 13, isMono: true };
  const summary = runs({ x: 0, y: STAT_LINE_Y, size: sumFont.size, parts: [{ text: `+${pending.added}`, ink: "moss", weight: 650, isMono: true }, { text: ` −${pending.removed}`, ink: "flare", weight: 650, isMono: true }] });
  const sumW = measure(`+${pending.added} −${pending.removed}`, sumFont) + STAT_GAP;
  const blocks = bar({ x: sumW, y: STAT_LINE_Y - 8, width: STAT_BAR_W, height: 6, total: Math.max(1, total), parts: [{ value: pending.added, ink: "moss" }, { value: pending.removed, ink: "flare" }] });
  const parts = [words().linesChanged, pending.remove > 0 ? words().toDelete(pending.remove) : ""].filter((part) => part !== "").join(" · ");
  const noteX = sumW + STAT_BAR_W + STAT_GAP;
  const isNoteBeside = noteX + measure(parts, { size: 11.5 }) <= frame.width;
  const note = text({ size: 11.5, x: isNoteBeside ? noteX : 0, y: isNoteBeside ? STAT_LINE_Y : STAT_NOTE_Y, text: parts, ink: "lo" });
  const statH = (isNoteBeside ? STAT_LINE_Y : STAT_NOTE_Y) + 13;
  const isTall = pending.files.some((file) => !fileFits(frame, file));
  const rowH = isTall ? FILE_ROW_TALL : FILE_ROW_H;
  const files = pending.files.map((file, index) => fileRow(frame, file, { y: statH + index * rowH, isTall }));
  const more = moreOf(pending, statH + pending.files.length * rowH);
  const height = statH + pending.files.length * rowH + more.height;
  const listed = [...pending.files.map((file) => file.path), ...more.text === "" ? [] : [more.text]].join(", ");
  return drawing(frame, { height, body: summary + blocks + note + files.join("") + more.svg, alt: `+${pending.added} −${pending.removed} ${parts}: ${listed}` });
}

const summaryText = (pending) => words().summary(pending.restore, pending.remove);
function confirmText(ui, pending, opts) {
  const { Box, Text, Button } = ui;
  const more = pending.restore + pending.remove - pending.files.length;
  const said = words();
  const confirm = confirmOf();
  return h(Box, {
    flexDirection: "column",
    borderStyle: "single",
    borderColor: "warning",
    paddingX: 1
  }, h(Text, {
    color: "warning",
    bold: true,
    wrap: "truncate"
  }, `${questionOf(pending)} ${changedText(pending)}`), h(Box, {
    flexDirection: "row",
    columnGap: 1
  }, h(Text, {
    color: "success"
  }, `+${pending.added}`), h(Text, {
    color: "error"
  }, `−${pending.removed}`), h(Text, null, summaryText(pending))), pending.files.map((file, index) => h(Text, {
    key: `cp-path-${index}`,
    dimColor: true,
    wrap: "truncate-start"
  }, `› ${file.path}${file.isRemoved ? ` (${said.willDelete})` : ""}`)), more > 0 && h(Text, {
    dimColor: true
  }, said.more(more)), notesOf(pending).map((note, index) => h(Text, {
    key: `cp-note-${index}`,
    dimColor: true,
    wrap: "wrap"
  }, note)), h(Box, {
    flexDirection: "row",
    columnGap: 1,
    marginTop: 1
  }, h(Button, {
    key: "cp-confirm",
    variant: "secondary",
    hotkey: confirm.hotkey,
    label: confirm.label,
    onPress: opts.actions.onConfirm
  }), h(Button, {
    key: "cp-cancel",
    variant: "secondary",
    hotkey: said.cancel.hotkey,
    label: said.cancel.label,
    autoFocus: true,
    onPress: opts.actions.onCancel
  })));
}
function glyphOf(meta) {
  if (meta.isSafety === true)
    return "◆";
  return meta.isUndone === true ? "○" : "●";
}
function rowText(ui, view, spec) {
  const { Box, Text, Button } = ui;
  const entry = view.entries[spec.index];
  if (entry === undefined)
    return null;
  const meta = spec.opts.meta[entry.ref] ?? {};
  const named = rowWords(entry, spec.opts.meta);
  const isUndone = meta.isUndone === true;
  const glyph = glyphOf(meta);
  const facts = [ago(spec.opts.now - entry.at), factsOf(meta)].filter((part) => part !== "");
  return h(Box, {
    key: `cp-row-${entry.ref}`,
    flexDirection: "row",
    columnGap: 1
  }, h(Text, {
    ...spec.index === 0 && !isUndone ? { color: "claude" } : { dimColor: true }
  }, glyph), h(Box, {
    flexDirection: "column",
    flexGrow: 1
  }, h(Box, {
    flexDirection: "row",
    columnGap: 1
  }, h(Text, {
    bold: !isUndone,
    dimColor: isUndone,
    strikethrough: isUndone,
    wrap: "truncate"
  }, named.lead), h(Text, {
    dimColor: true
  }, facts.join(" · "))), named.kind === null ? null : h(Text, {
    wrap: "truncate",
    dimColor: true,
    strikethrough: isUndone
  }, named.kind)), h(Button, {
    key: `cp-undo-${entry.ref}`,
    variant: "secondary",
    dimColor: view.isBusy,
    label: words().undo,
    onPress: () => spec.opts.actions.onUndo(entry)
  }));
}
function textPane(ui, view, opts) {
  const { Box, Text } = ui;
  return h(Box, {
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row",
    justifyContent: "space-between",
    columnGap: 1
  }, h(Text, {
    bold: true
  }, opts.isHomed === true ? "" : words().title), h(Text, {
    dimColor: true
  }, headerMeta(view, opts.now))), h(Text, null, " "), statusRow(ui, view, opts.actions), view.pending !== null && confirmText(ui, view.pending, opts), view.pending === null && view.entries.length === 0 && h(Text, {
    dimColor: true
  }, emptyText()), view.pending === null && view.entries.map((_, index) => rowText(ui, view, { index, opts })));
}

const RAIL_COLS = 2;
const LABEL_MAX = 60;
const WIDTH = { min: 240, max: 860 };
const CARD_RESERVE = 6;
const ago = (ms) => words().ago(ms);
function clip(text, max = LABEL_MAX) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
const changedText = (pending) => words().changed(pending.restore + pending.remove);
const confirmOf = () => words().confirm;
function notesOf(pending) {
  const said = words();
  return [pending.commits > 0 ? said.commitsKept(pending.commits) : "", pending.isIndexMoved ? said.indexBack : "", said.ignoredKept].filter((note) => note !== "");
}
const emptyText = () => `${words().emptyLead} · ${words().emptyRest}`;
function targetOf(turn, label, max = LABEL_MAX) {
  if (turn !== null && turn !== undefined)
    return words().turn(turn);
  const name = turnName(label, lang());
  return isTurnName(name) ? clip(name, max) : `"${clip(name, max)}"`;
}
const QUESTION_LABEL_MAX = 40;
const questionOf = (pending) => words().question(targetOf(pending.turn, pending.entry.label, QUESTION_LABEL_MAX));
function titleOf(entry, meta) {
  const own = meta[entry.ref] ?? {};
  const prefix = SAFETY_PREFIXES.find((start) => entry.label.startsWith(start));
  if (own.isSafety === true || prefix !== undefined)
    return { title: words().beforeUndo, label: turnName(entry.label.slice((prefix ?? words().safetyPrefix).length), lang()) };
  return { title: own.turn === undefined ? words().saved : words().turn(own.turn), label: turnName(entry.label, lang()) };
}
function rowWords(entry, meta) {
  const { title, label } = titleOf(entry, meta);
  const isBare = label.trim() === "";
  if (isBare || title === words().beforeUndo)
    return { lead: title, kind: isBare ? null : label };
  return { lead: label, kind: title === words().saved ? null : title };
}
function factsOf(meta) {
  const said = words();
  const did = (meta.tools ?? []).map((glyph) => said.did[glyph] ?? "");
  return [meta.files ? said.files(meta.files) : "", ...did].filter((part) => part !== "").join(" · ");
}
const headerMeta = (view, now) => view.entries[0] === undefined ? "" : words().headerMeta(view.entries.length, ago(now - view.entries[0].at));
const motion = paneMotion();
function picture(ui, drawing, key, opts) {
  const { Svg } = ui;
  return h(Svg, {
    key,
    ...motion.pic(key, drawing, opts)
  });
}
function confirmCard(ui, pending, opts) {
  const { Box, Button } = ui;
  const frame = { width: svgWidth(opts.look.columns, { ...WIDTH, reserve: CARD_RESERVE }), mode: opts.look.theme.mode };
  const said = words();
  const head = headSvg(frame, { label: said.undo, meta: said.undoMeta, lead: questionOf(pending), rest: changedText(pending) });
  const confirm = confirmOf();
  return h(Box, {
    flexDirection: "column",
    borderStyle: "single",
    borderColor: boxColor("amber"),
    paddingX: 2,
    paddingY: 1,
    rowGap: 1
  }, picture(ui, head, "cp-card-head"), picture(ui, diffstatSvg(frame, pending), "cp-card-stat"), notesOf(pending).map((note, index) => h(ui.Text, {
    key: `cp-note-${index}`,
    dimColor: true,
    wrap: "wrap"
  }, note)), h(Box, {
    flexDirection: "row",
    columnGap: 1
  }, h(Button, {
    key: "cp-confirm",
    variant: "secondary",
    hotkey: confirm.hotkey,
    label: confirm.label,
    onPress: opts.actions.onConfirm
  }), h(Button, {
    key: "cp-cancel",
    variant: "secondary",
    hotkey: said.cancel.hotkey,
    label: said.cancel.label,
    autoFocus: true,
    onPress: opts.actions.onCancel
  })));
}
function railMark(ui, spec, at) {
  const { Box, Svg } = ui;
  const rail = railSvg({ width: RAIL_W, mode: at.mode }, spec);
  return h(Box, {
    key: "mark",
    width: RAIL_COLS
  }, h(Box, {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: RAIL_COLS,
    overflow: "hidden"
  }, h(Svg, {
    key: "rail",
    ...motion.pic(`cp-rail-${at.ref}`, { ...rail, height: RAIL_H }, { shows: spec })
  })));
}
function factsLine(ui, entry, opts) {
  const facts = factsOf(opts.meta[entry.ref] ?? {});
  return facts === "" ? null : h(ui.Text, {
    key: "facts",
    dimColor: true,
    size: "footnote",
    wrap: "wrap"
  }, facts);
}
function checkpointRow(ui, entry, opts) {
  const space = opts.spec.isLast ? 0 : 1;
  const { Text } = ui;
  const { lead, kind } = rowWords(entry, opts.meta);
  const isUndone = opts.spec.meta.isUndone === true;
  const struck = isUndone ? { strikethrough: true, dimColor: true } : {};
  const head = [
    h(Text, {
      key: "title",
      weight: "semibold",
      ...struck
    }, lead),
    h(Text, {
      key: "when",
      dimColor: true
    }, ago(opts.now - entry.at)),
    isUndone ? h(Text, {
      key: "undone",
      dimColor: true
    }, `· ${words().undone}`) : null
  ];
  const body = [kind === null ? null : h(Text, {
    key: "label",
    dimColor: true,
    ...struck
  }, kind), factsLine(ui, entry, opts)];
  return ActionRow(ui, { box: `cp-row-${entry.ref}`, key: `cp-undo-${entry.ref}`, label: words().undo, mark: railMark(ui, opts.spec, { ref: entry.ref, mode: opts.look.theme.mode }), head, body, spaceBelow: space, onPress: () => opts.actions.onUndo(entry) });
}
function timeline(ui, view, opts) {
  const { Box } = ui;
  const last = view.entries.length - 1;
  return h(Box, {
    flexDirection: "column"
  }, view.entries.map((entry, index) => {
    const spec = { meta: opts.meta[entry.ref] ?? {}, isNewest: index === 0, isFirst: index === 0, isLast: index === last };
    return checkpointRow(ui, entry, { ...opts, spec });
  }));
}
const STATUS_LOOK = {
  busy: { color: "claude" },
  success: { color: "success" },
  error: { color: "error" },
  info: { dimColor: true }
};
function statusRow(ui, view, actions) {
  const { Box, Text, Button } = ui;
  const status = view.status;
  if (status === null)
    return null;
  const look = STATUS_LOOK[status.tone];
  const glyph = { busy: "◐", success: "✓", error: "✕", info: "›" }[status.tone];
  const redo = status.redo;
  return h(Box, {
    flexDirection: "row",
    columnGap: 1,
    alignItems: "center"
  }, h(Text, {
    ...look
  }, glyph), h(Text, null, status.text), redo !== undefined && h(Button, {
    key: "cp-redo",
    plain: true,
    hotkey: "y",
    label: words().redo,
    onPress: () => actions.onUndo(redo)
  }));
}
function paneTree(ui, view, opts) {
  const { Box } = ui;
  if (!opts.look.isRich)
    return textPane(ui, view, opts);
  const frame = { width: svgWidth(opts.look.columns, WIDTH), mode: opts.look.theme.mode };
  const count = view.entries.length;
  const said = words();
  const turns = view.entries.filter((entry) => titleOf(entry, opts.meta).title !== said.beforeUndo).length;
  const lead = count === 0 ? { lead: said.emptyLead, rest: said.emptyRest, joiner: " · " } : { lead: said.turnsSaved(turns), rest: "" };
  const meta = turns === count ? "" : said.hubDetail(count);
  const head = headSvg(frame, { label: said.title, meta, ...lead });
  return h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, picture(ui, head, "cp-head", { shows: { lead, turns, count, frame } }), statusRow(ui, view, opts.actions), view.pending !== null && confirmCard(ui, view.pending, opts), view.pending === null && count > 0 && timeline(ui, view, opts));
}

const HOME_LABEL = "‹ modz";
function HomeButton(ui, onPress, title) {
  const { Box, Button, Text } = ui;
  return h(Box, {
    key: "modz-home-row",
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 1
  }, h(Button, {
    key: "modz-home",
    label: HOME_LABEL,
    plain: true,
    dimColor: true,
    onPress
  }), title === undefined || title === "" ? null : h(Text, {
    key: "modz-page-title",
    weight: "semibold"
  }, title));
}
function withHome(ui, tree, home) {
  const { onHome, title } = home === null || typeof home === "function" ? { onHome: home, title: undefined } : home;
  if (onHome === null)
    return tree;
  const { Box } = ui;
  return h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, HomeButton(ui, onHome, title), tree);
}

const FIRST_PINNED = 1e9;
const pins = new Map;
function handleFor(id) {
  let handle = pins.get(id);
  if (handle === undefined) {
    handle = FIRST_PINNED + pins.size;
    pins.set(id, handle);
  }
  return handle;
}
const UNDRAWABLE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\ud800-\udfff\u{10eeee}]/gu;
const drawable = (text) => text.replace(UNDRAWABLE, "");
function drawableProps(el) {
  const props = el.props;
  if (typeof props !== "object" || props === null)
    return el;
  const cleaned = Object.entries(props).filter(([name, value]) => name !== "key" && typeof value === "string" && drawable(value) !== value);
  if (cleaned.length === 0)
    return el;
  return { ...el, props: { ...props, ...Object.fromEntries(cleaned.map(([name, value]) => [name, drawable(value)])) } };
}
function pinNode(node, ctx) {
  if (typeof node === "string")
    return drawable(node);
  if (typeof node !== "object" || node === null)
    return node;
  const el = drawableProps(node);
  const children = el.children?.map((child) => pinNode(child, ctx));
  const withKids = children === undefined ? el : { ...el, children };
  if (el.press?.plugin !== "" || typeof el.props?.key !== "string")
    return withKids;
  const base = `${ctx.site}\x00${el.type}\x00${el.props.key}`;
  const nth = ctx.seen.get(base) ?? 0;
  ctx.seen.set(base, nth + 1);
  return { ...withKids, press: { plugin: "", handle: handleFor(`${base}\x00${nth}`) } };
}
function pinned(site, tree) {
  if (tree === null || tree === undefined)
    return tree;
  const ctx = { site: `${site.surface}\x00${site.component ?? ""}\x00${site.requestId ?? ""}`, seen: new Map };
  return pinNode(tree, ctx);
}

const paneOf = (value) => {
  if (typeof value !== "object" || value === null)
    return null;
  const pane = value.pane;
  return typeof pane === "string" && pane !== "" ? pane : null;
};
function isOffStage(value, pane) {
  const staged = paneOf(value);
  return staged !== null && staged !== pane;
}
const shownOf = (pane, at) => ({ pane, at });

const PANE$1 = "checkpoints";
function hookStage(on) {
  on("state.set", { plugin: "modz", key: "stage" }, async ($, e, next) => {
    const done = await next(e);
    if (isOffStage(e.value, HUB_PANE))
      await $.ui.close({ id: PANE$1 });
    return done;
  }).catch(($, e, next) => next(e));
}

const READERS = new Set([
  "ls",
  "cat",
  "head",
  "tail",
  "less",
  "wc",
  "grep",
  "rg",
  "ag",
  "pwd",
  "echo",
  "printf",
  "which",
  "type",
  "file",
  "stat",
  "du",
  "df",
  "tree",
  "diff",
  "cmp",
  "jq",
  "date",
  "env",
  "whoami",
  "uname",
  "true",
  "test",
  "[",
  "realpath",
  "dirname",
  "basename",
  "sort",
  "uniq",
  "cut",
  "column",
  "nl",
  "od",
  "xxd",
  "hexdump",
  "shasum",
  "md5",
  "sha256sum",
  "ps",
  "cd",
  "sleep"
]);
const GIT_READERS = new Set(["status", "log", "diff", "show", "rev-parse", "ls-files", "ls-tree", "blame", "grep", "describe", "shortlog", "cat-file", "for-each-ref", "reflog", "remote", "config", "branch"]);
const SEPARATORS = /&&|\|\||;|\||\n/;
const FILE_REDIRECT = /(?<!>)>>?(?!>|\s*(?:&|\/dev\/null))/;
const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/;
const FIND_WRITES = /\s-(?:delete|exec|execdir|ok|fprint)\b/;
const SED_IN_PLACE = /\s(?:-[a-zA-Z]*i|--in-place)/;
function isReadingSegment(segment) {
  if (FILE_REDIRECT.test(segment.replace(/\d>&\d/g, "")))
    return false;
  const words = segment.trim().split(/\s+/).filter((word) => !ASSIGNMENT.test(word));
  const [name = "", verb = ""] = words;
  if (name === "")
    return true;
  if (name === "git")
    return GIT_READERS.has(words.find((word, index) => index > 0 && !word.startsWith("-")) ?? verb);
  if (name === "find")
    return !FIND_WRITES.test(segment);
  if (name === "sed")
    return !SED_IN_PLACE.test(segment);
  return READERS.has(name);
}
const isReadOnly = (command) => command.split(SEPARATORS).every(isReadingSegment);

const WRITE_TOOLS = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);
const PROMPT_LABEL_MAX = 100;
const turn = { isArmed: false, label: "", pending: null, number: 0, ref: null, files: new Set, tools: new Set };
function armTurn(text) {
  Object.assign(turn, { isArmed: true, label: clip(turnName(text, lang()).split(`
`)[0]?.trim() || words().promptFallback, PROMPT_LABEL_MAX), ref: null });
  turn.number += 1;
  turn.files.clear();
  turn.tools.clear();
}
function isWrite(e) {
  const call = e;
  const path = call.file_path ?? call.notebook_path;
  if (WRITE_TOOLS.has(String(call.tool))) {
    if (typeof path === "string")
      turn.files.add(path);
    return true;
  }
  return call.tool === "Bash" && !isReadOnly(String(call.command ?? ""));
}

const META_KEY = "checkpoint.meta";
const GIT_TIMEOUT_MS = 60000;
const EMPTY_VIEW = { entries: [], status: null, isBusy: false, pending: null };
const failed = () => ({ text: words().failed, tone: "error" });
const viewAtom = atom({ plugin: "checkpoint", key: "view" }, EMPTY_VIEW);
const enabledAtom = atom({ plugin: "checkpoint", key: "isEnabled" }, true);
const metaAtom = atom({ plugin: "checkpoint", key: "meta" }, {});
const HUB = { plugin: "checkpoint", key: "hub" };
const themeAtom = atom({ plugin: "checkpoint", key: "theme" }, AUTO);
const tools = { git: undefined };
function runnerOf($) {
  return (argv, init) => $.process.run(argv, { timeoutMs: GIT_TIMEOUT_MS, ...init });
}
const repos = new Map;
async function repoOf($, isProbeOnly = false) {
  const cwd = await $.session.cwd();
  let repo = repos.get(cwd) ?? null;
  if (repo === null) {
    const home = await $.env.get("HOME") || await $.env.get("USERPROFILE") || "";
    tools.git ??= await gitBinary(runnerOf($), cwd);
    if (tools.git === null)
      return null;
    repo = await locate(runnerOf($), { cwd, home, bin: tools.git, isProbeOnly });
    if (repo !== null)
      repos.set(cwd, repo);
  }
  return repo === null ? null : { ...repo, scope: scopeOf(repo.root, await $.session.id()) };
}
async function writeHub($, entries) {
  const now = await $.clock.now();
  const shown = hubOf(entries);
  const { value } = await $.state.get(HUB);
  if (value !== undefined && value.detail === shown.detail && value.tone === shown.tone)
    return;
  const card = { pane: HUB_PANE, ...shown, at: now };
  await $.state.set(HUB, card);
}
async function greetHub($) {
  try {
    const repo = await repoOf($, true);
    await writeHub($, repo === null ? [] : await list(runnerOf($), repo));
  } catch (error) {
    $.ui.log(`checkpoint: could not count checkpoints (${error instanceof Error ? error.message : "unknown"})`, { to: "debug" });
  }
}
const refName = async ($) => String(await $.clock.now());
async function setView($, change) {
  await update($, viewAtom, (view) => ({ ...view, ...change }));
}
async function saveMeta($, change) {
  await update($, metaAtom, (meta) => change(meta ?? {}));
  await $.store.set(META_KEY, await read($, metaAtom));
}
async function take($, label) {
  try {
    const repo = await repoOf($);
    if (repo === null) {
      $.ui.log("checkpoint: no working git, or folder too broad for a shadow copy; skipped", { to: "debug" });
      return null;
    }
    const ref = await refName($);
    await snapshot(runnerOf($), repo, { ref, label });
    const full = `${repo.scope}${ref}`;
    const entries = await prune(runnerOf($), repo);
    const number = turn.number;
    await saveMeta($, (meta) => ({ ...keepListed(meta, entries), [full]: { turn: number } }));
    await setView($, { entries });
    await writeHub($, entries);
    return full;
  } catch (error) {
    $.ui.log(`checkpoint: snapshot failed (${error instanceof Error ? error.message : "unknown"})`, { to: "debug" });
    return null;
  }
}

async function planned($, repo, entry) {
  const run = runnerOf($);
  const changes = await plan(run, repo, entry.commit);
  const taken = await takenWith(run, repo, entry.commit);
  const isIndexMoved = taken.index !== null && taken.index !== changes.index;
  if (changes.restore.length + changes.remove.length === 0 && !isIndexMoved)
    return { changes, index: taken.index, pending: null };
  const stats = await numstat(run, repo, { tree: changes.tree, commit: entry.commit });
  const turnOf = (await read($, metaAtom))[entry.ref]?.turn ?? null;
  const commits = await madeSince(run, repo, taken.head ?? null);
  return { changes, index: taken.index, pending: pendingOf(entry, { changes, stats, turn: turnOf, commits, isIndexMoved }) };
}
const isSamePlan = (a, b) => JSON.stringify([a.restore, a.remove, a.added, a.removed, a.isIndexMoved, a.files]) === JSON.stringify([b.restore, b.remove, b.added, b.removed, b.isIndexMoved, b.files]);
async function ask($, entry) {
  if ((await read($, viewAtom)).isBusy)
    return;
  await setView($, { isBusy: true, pending: null, status: { text: words().checking, tone: "busy" } });
  let change = { status: failed() };
  try {
    const repo = await repoOf($);
    const pending = repo === null ? undefined : (await planned($, repo, entry)).pending;
    if (pending === undefined)
      change = { status: { text: words().noRepo, tone: "error" } };
    else if (pending === null)
      change = { status: { text: words().alreadyThere, tone: "info" } };
    else
      change = { status: null, pending };
  } catch (error) {
    $.ui.log(`checkpoint: undo check failed (${error instanceof Error ? error.message : "unknown"})`, { to: "debug" });
  }
  await setView($, { isBusy: false, ...change });
}
async function restore($, shown) {
  const repo = await repoOf($);
  if (repo === null)
    return { status: { text: words().noRepo, tone: "error" } };
  const { entry } = shown;
  const { changes, index, pending } = await planned($, repo, entry);
  if (pending === null)
    return { status: { text: words().alreadyThere, tone: "info" } };
  if (!isSamePlan(shown, pending))
    return { status: { text: words().planChanged, tone: "info" }, pending };
  const run = runnerOf($);
  const safety = await refName($);
  const label = `${words().safetyPrefix}${clip(entry.label)}`;
  const commit = await snapshot(run, repo, { ref: safety, label });
  const safetyRef = `${repo.scope}${safety}`;
  try {
    await apply(run, repo, { commit: entry.commit, plan: changes, index });
  } catch (error) {
    $.ui.log(`checkpoint: undo stopped halfway (${error instanceof Error ? error.message : "unknown"})`, { to: "debug" });
    return { status: { text: words().failedHalfway, tone: "error", redo: { ref: safetyRef, commit, at: await $.clock.now(), label } } };
  }
  const entries = await prune(run, repo);
  await saveMeta($, (meta) => keepListed(markUndone(meta, { entries, target: entry, safetyRef }), entries));
  await setView($, { entries });
  await writeHub($, entries);
  const number = (await read($, metaAtom))[entry.ref]?.turn;
  const redo = entries.find((item) => item.ref === safetyRef) ?? { ref: safetyRef, commit, at: await $.clock.now(), label };
  const total = changes.restore.length + changes.remove.length;
  return { status: { text: words().restored(total, targetOf(number, entry.label)), tone: "success", redo } };
}
async function confirm($) {
  const view = await read($, viewAtom);
  if (view.isBusy || view.pending === null)
    return;
  await setView($, { isBusy: true, status: { text: words().undoing, tone: "busy" } });
  let change = { status: failed() };
  try {
    change = await restore($, view.pending);
  } catch (error) {
    $.ui.log(`checkpoint: undo failed (${error instanceof Error ? error.message : "unknown"})`, { to: "debug" });
  }
  await setView($, { isBusy: false, pending: null, ...change });
}

const PANE = "checkpoints";
const TOGGLE = "checkpoint";
const STORE_KEY = "checkpoint.enabled";
const HOME = { plugin: "checkpoint", key: "home" };
async function wantedOn($, arg) {
  if (arg === "on")
    return true;
  if (arg === "off")
    return false;
  return !await read($, enabledAtom);
}
async function toggle($, arg) {
  const isOn = await wantedOn($, arg);
  await update($, enabledAtom, () => isOn);
  await $.store.set(STORE_KEY, isOn);
  $.ui.toast(words().toggled(isOn));
}
async function refresh($) {
  try {
    const repo = await repoOf($);
    const entries = repo === null ? [] : await list(runnerOf($), repo);
    await setView($, { entries, status: null, pending: null });
    await writeHub($, entries);
  } catch {
    $.ui.log("checkpoint: could not list checkpoints", { to: "debug" });
  }
}
async function openPane($, isFocused = false) {
  await refresh($);
  motion.reset();
  const opened = await $.ui.open({ id: PANE, title: words().title, ...isFocused ? { focus: true } : {} });
  try {
    const isHubOn = (await $.state.get({ plugin: "modz", key: "isOn" })).value === true;
    if (opened.isPlaced && isHubOn)
      await $.state.set({ plugin: "checkpoint", key: "shown" }, shownOf(HUB_PANE, await $.clock.now()));
  } catch (error) {
    $.ui.log(`checkpoint: shown failed (${String(error)})`, { to: "debug" });
  }
}
async function askForPage($, isFocused = false) {
  const drawn = (await $.state.get({ plugin: "modz", key: "drawn" })).value;
  if (!Array.isArray(drawn) || !drawn.includes(HUB_PANE))
    return openPane($, isFocused);
  await $.state.set(HOME, { pane: HUB_PANE, at: await $.clock.now() });
}
async function onAct($, value) {
  const press = value ?? {};
  if (press.page !== HUB_PANE)
    return;
  if (press.action === "confirm")
    return confirm($);
  if (press.action === "cancel")
    return setView($, { pending: null, status: null });
  if (press.action !== "undo")
    return;
  const view = await read($, viewAtom);
  const entry = [...view.entries, ...view.status?.redo === undefined ? [] : [view.status.redo]].find((each) => each.ref === press.arg);
  if (entry !== undefined)
    await ask($, entry);
}
function hookCommands(on) {
  on("session.start", async ($, e, next) => {
    setLang(await $.env.get("MODZ_LANG").catch(() => {
      return;
    }));
    try {
      const saved = await $.store.get(STORE_KEY);
      await update($, enabledAtom, () => saved !== false);
      const meta = await $.store.get(META_KEY);
      if (typeof meta === "object" && meta !== null)
        await update($, metaAtom, () => meta);
      const pinned = await $.env.get("MODZ_THEME").catch(() => {
        return;
      });
      await update($, themeAtom, () => themeFrom(pinned));
      await $.command.register({ name: TOGGLE, description: words().toggleLine, argumentHint: "[on|off]" });
      await $.command.register({ name: PANE, description: words().paneLine });
    } catch {
      $.ui.log("checkpoint: could not load settings", { to: "debug" });
    }
    const done = await next(e);
    await greetHub($);
    const home = await $.env.get("HOME") || await $.env.get("USERPROFILE") || "";
    dropStale(runnerOf($), home).catch((cause) => $.ui.log(`checkpoint: old stores could not be dropped (${String(cause)})`, { to: "debug" }));
    return done;
  });
  on("command.run", { command: TOGGLE }, async ($, e) => (await toggle($, e.args.trim().toLowerCase()), {}));
  on("command.run", { command: PANE }, async ($) => (await askForPage($), {}));
}
function hookTurns(on) {
  on("prompt.submit", async ($, e, next) => (armTurn(e.text), next(e))).catch(($, e, next) => next(e));
  on("tool.call", async ($, e, next) => {
    const glyph = glyphOf$1(String(e.tool));
    if (glyph !== undefined)
      turn.tools.add(glyph);
    if (!isWrite(e))
      return next(e);
    if (turn.isArmed && await read($, enabledAtom)) {
      turn.isArmed = false;
      turn.pending = take($, turn.label).then((ref) => void (turn.ref = ref));
    }
    if (turn.pending !== null)
      await turn.pending;
    return next(e);
  }).catch(($, e, next) => next(e));
  on("turn.complete", async ($, e, next) => {
    const ref = turn.ref;
    if (e.agentId === undefined && ref !== null) {
      const done = { files: turn.files.size, tools: sortGlyphs(turn.tools) };
      await saveMeta($, (meta) => ({ ...meta, [ref]: { ...meta[ref], ...done } })).catch(() => $.ui.log("checkpoint: could not keep turn notes", { to: "debug" }));
    }
    return next(e);
  });
}
const register = (on) => {
  hookCommands(on);
  hookTurns(on);
  hookStage(on);
  on("state.set", { plugin: "modz", key: "open" }, async ($, e, next) => {
    const done = await next(e);
    if (isOpenFor(e.value, HUB_PANE))
      await askForPage($, true);
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "modz", key: "stage" }, async ($, e, next) => {
    const done = await next(e);
    const drawn = (await $.state.get({ plugin: "modz", key: "drawn" })).value;
    if (isOpenFor(e.value, HUB_PANE) && Array.isArray(drawn) && drawn.includes(HUB_PANE))
      await refresh($);
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "modz", key: "act" }, async ($, e, next) => {
    const done = await next(e);
    const value = e.value;
    $.clock.after(0, () => void onAct($, value).catch((cause) => $.ui.log(`checkpoint: a press on the hub's page failed (${String(cause)})`, { to: "debug" })));
    return done;
  }).catch(($, e, next) => next(e));
  on("ui.render", { component: "Pane", requestId: PANE }, async ($, e) => {
    const actions = {
      onUndo: (entry) => ask($, entry),
      onConfirm: () => confirm($),
      onCancel: () => setView($, { pending: null, status: null })
    };
    const [theme, isOn, view, now, meta] = await Promise.all([read($, themeAtom), $.state.get({ plugin: "modz", key: "isOn" }), read($, viewAtom), $.clock.now(), read($, metaAtom)]);
    const look = { theme, columns: e.props.bodyColumns, isRich: e.surface !== "terminal" };
    const isHubOn = isOn.value === true;
    const goHome = () => void $.clock.now().then((at) => $.state.set(HOME, { at })).catch(() => $.ui.log("checkpoint: could not go back to MODZ", { to: "debug" }));
    const ui = $.ui.resolve(e);
    const tree = paneTree(ui, view, { now, meta, look, actions, isHomed: isHubOn });
    return pinned(e, withHome(ui, tree, { onHome: isHubOn ? goHome : null, title: words().title }));
  });
};

export { register };

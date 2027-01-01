// Built by `bin/modz build` from the files beside it. Never edited by hand.
import { update } from 'claude-code';

const cp = (n) => String.fromCodePoint(n);
const CHEVRON_OPEN = cp(62588);
const CHEVRON_CLOSED = cp(62560);
const NAMES = {
  "agents.md": 983892,
  "changelog.md": 983892,
  "contributing.md": 983892,
  "todo.md": 983892,
  "readme.md": 983892,
  license: 58890,
  dockerfile: 985192,
  makefile: 987236,
  "cmakelists.txt": 987236,
  justfile: 984503,
  gemfile: 986413,
  rakefile: 986413,
  "cargo.toml": 59058,
  "cargo.lock": 59058,
  "pyproject.toml": 59058,
  "requirements.txt": 988686,
  "go.mod": 985850,
  "go.sum": 985043,
  "package.json": 984614,
  "package-lock.json": 984614,
  "tsconfig.json": 984614,
  ".prettierrc": 984614,
  ".eslintrc": 984614,
  "pnpm-lock.yaml": 59048,
  "yarn.lock": 59048,
  ".gitignore": 983714,
  ".gitmodules": 984211,
  ".editorconfig": 58962
};
const EXTS$1 = {
  lua: 58912,
  py: 58886,
  pyi: 58886,
  js: 58892,
  mjs: 58892,
  cjs: 58892,
  ts: 58920,
  jsx: 58917,
  tsx: 59322,
  json: 58891,
  jsonc: 58891,
  yaml: 59048,
  yml: 59048,
  sh: 59285,
  bash: 59285,
  zsh: 59285,
  fish: 59285,
  md: 983892,
  markdown: 983892,
  css: 59064,
  scss: 983836,
  html: 59190,
  htm: 59190,
  go: 58919,
  rs: 59019,
  rb: 59281,
  php: 58888,
  java: 59192,
  cs: 983835,
  sql: 59142,
  graphql: 61966,
  gql: 61966,
  xml: 984512,
  toml: 59058,
  ini: 986050,
  conf: 984211,
  pdf: 60139,
  svg: 984865,
  jpg: 983589,
  jpeg: 983589,
  png: 58893,
  gif: 986488,
  webp: 983583,
  mp4: 983595,
  mkv: 983595,
  mov: 983595,
  mp3: 983587,
  wav: 983587,
  flac: 983587,
  zip: 984516,
  gz: 984516,
  xz: 984516,
  tar: 984516,
  qml: 62325,
  cpp: 58909,
  cc: 58909,
  cxx: 58909,
  c: 58910,
  h: 985845,
  hpp: 985845,
  vue: 59040,
  svelte: 59031,
  csv: 58954,
  txt: 985514
};
function fileIcon(n, open, isRepo) {
  if (n.kind === "link")
    return cp(62593);
  if (n.kind === "dir" && isRepo)
    return cp(983714);
  if (n.kind === "dir")
    return cp(open ? 58878 : 58879);
  const lower = n.name.toLowerCase();
  const named = NAMES[lower];
  if (named)
    return cp(named);
  const dot = lower.lastIndexOf(".");
  const ext = dot >= 0 ? lower.slice(dot + 1) : "";
  return cp(EXTS$1[ext] ?? 983572);
}
const GIT_COLOR = {
  A: "#98c379",
  "?": "#98c379",
  R: "#61afef",
  C: "#61afef",
  M: "#e5c07b",
  T: "#e5c07b"
};
const PRIORITY = ["U", "D", "M", "T", "R", "C", "A", "?"];
function stronger(a, b) {
  if (!a)
    return b;
  return PRIORITY.indexOf(b) < PRIORITY.indexOf(a) ? b : a;
}

let current$1 = "en";
const langOf$1 = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang$1(value) {
  current$1 = langOf$1(value);
  return current$1;
}
const lang = () => current$1;
const pick$1 = (table) => table[current$1];

const count$1 = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const files$1 = (n) => count$1(n, "file", "files");
const EN$2 = {
  title: "Files",
  command: "Opens the file tree; add a folder to show it instead (empty: the current folder)",
  needsFullscreen: "The file tree opens in a side panel, which needs the full-screen layout. Run /tui fullscreen, then /filetree.",
  needsColumns: (min) => `The file tree opens in a side panel, which needs a terminal window at least ${min} characters wide. Widen the window, then run /filetree.`,
  opened: (path, isFollowing) => `File tree: ${path}${isFollowing ? " (following the working folder)" : ""}.`,
  cutShort: (kind) => `${kind} cut short`,
  copied: (text) => `Copied: ${text}`,
  notCopied: "Could not copy the path",
  notOpened: (path) => `Could not open ${path}`,
  fileGone: (path) => `${path} is no longer there`,
  exitCode: (code) => `error code ${code}`,
  notListed: (dir, why) => `Could not list ${dir}: ${why}`,
  now: "Now",
  done: "Done",
  liveOne: { read: ["Claude is reading ", ""], edit: ["Claude is editing ", ""], commit: ["Claude saved ", " in a new version"] },
  liveMany: { read: (n) => `Claude is reading ${files$1(n)}`, edit: (n) => `Claude is editing ${files$1(n)}`, commit: (n) => `Claude saved ${files$1(n)} in a new version` },
  inDir: (dir) => `in ${dir}`,
  inRoot: "in the main project folder",
  openedFiles: (n) => `opened ${files$1(n)}`,
  editedFiles: (n) => `edited ${files$1(n)}`,
  noTouchYet: "no files touched yet",
  onBranch: (branch) => `on ${branch}`,
  toBranch: (branch) => `to ${branch}`,
  committedN: (n) => `Claude saved ${files$1(n)} in a new version`,
  editedN: (n) => `Claude edited ${files$1(n)}`,
  readN: (n) => `Claude read ${files$1(n)}`,
  untouched: "Claude didn't touch any files",
  untouchedSub: "No files read or edited last turn.",
  committing: "Claude is saving a new version",
  thinking: "Claude is thinking",
  waiting: "Claude is ready",
  waitingSub: "What it reads and changes shows up here.",
  pillLive: { read: "Reading", edit: "Editing", commit: "Saved" },
  pillDone: { read: "Opened", edit: "Edited", commit: "Saved" },
  rowLive: { read: "reading", edit: "editing" },
  rowCommitted: "saved",
  rowStaged: "picked to save",
  emptyFolder: "empty folder",
  changes: (n) => count$1(n, "change", "changes"),
  cleanNoChanges: "all saved, no changes",
  notSent: (n, upstream) => `${count$1(n, "saved version", "saved versions")} not sent to the shared copy (${upstream}) yet`,
  notHere: (n) => `${count$1(n, "new saved version", "new saved versions")} in the shared copy, not brought in yet`,
  clean: "all saved",
  touchedTitle: (n) => `Touched by Claude · ${files$1(n)}`,
  noTouchThisTurn: "No files touched this turn yet.",
  moreFiles: (n) => `+${n} more ${n === 1 ? "file" : "files"}`,
  noneYet: "none yet",
  legend: { read: "read", edit: "edited", warn: "not saved yet" },
  allFiles: "All files",
  noRepo: "no version history (git) here · changes show once there is one",
  find: "Find a file",
  findGo: "Go",
  findOpen: "Open",
  clear: "Clear",
  selected: "selected: ",
  tools: {
    refresh: "Refresh",
    collapse: "Close folders",
    sizes: "Sizes",
    up: "Parent folder",
    cwd: "Back to project",
    hidden: "Hidden files",
    unselect: "Clear selection",
    more: "More options"
  },
  months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  day: (day, month) => `${month} ${day}`,
  dayOfYear: (dayText, year) => `${dayText}, ${year}`,
  decimal: ".",
  thousands: ",",
  tokUnit: "tokens",
  costTurn: ["", " tokens read this turn"],
  costNone: "No reads counted this turn",
  costSession: (n) => `session ${n}`,
  hubLive: (touched, edited) => edited > 0 ? `${edited} changed this turn` : `${files$1(touched)} read this turn`,
  hubEditedLast: (n) => `${files$1(n)} edited last turn`,
  hubNoRepo: "no file changed yet",
  hubUncommitted: (n) => `${count$1(n, "file", "files")} changed since the last saved version`,
  hubCommit: "latest changes saved",
  hubClean: "all saved"
};
const TR$2 = {
  title: "Dosyalar",
  command: "Dosya ağacını açar; başka bir klasör göstermek için onu yaz (boşsa şu anki klasör)",
  needsFullscreen: "Dosya ağacı yan panelde açılır; bunun için tam ekran düzen gerekir. Önce /tui fullscreen, sonra /filetree çalıştır.",
  needsColumns: (min) => `Dosya ağacı yan panelde açılır; terminal penceresi en az ${min} karakter genişliğinde olmalı. Pencereyi genişletip /filetree çalıştır.`,
  opened: (path, isFollowing) => `Dosya ağacı: ${path}${isFollowing ? " (çalışma klasörünü izliyor)" : ""}.`,
  cutShort: (kind) => `${kind} yarıda kaldı`,
  copied: (text) => `Kopyalandı: ${text}`,
  notCopied: "Yol kopyalanamadı",
  notOpened: (path) => `${path} açılamadı`,
  fileGone: (path) => `${path} artık yok`,
  exitCode: (code) => `hata kodu ${code}`,
  notListed: (dir, why) => `${dir} listelenemedi: ${why}`,
  now: "Şu an",
  done: "Bitti",
  liveOne: { read: ["Claude ", " dosyasını okuyor"], edit: ["Claude ", " dosyasını düzenliyor"], commit: ["Claude ", " dosyasını yeni sürüm olarak kaydetti"] },
  liveMany: { read: (n) => `Claude ${n} dosyayı okuyor`, edit: (n) => `Claude ${n} dosyayı düzenliyor`, commit: (n) => `Claude ${n} dosyayı yeni sürüm olarak kaydetti` },
  inDir: (dir) => `${dir} klasöründe`,
  inRoot: "proje ana klasöründe",
  openedFiles: (n) => `${n} dosya açtı`,
  editedFiles: (n) => `${n} dosya düzenledi`,
  noTouchYet: "henüz dosyaya dokunmadı",
  onBranch: (branch) => `${branch} çalışma dalında`,
  toBranch: (branch) => `${branch} çalışma dalına`,
  committedN: (n) => `Claude ${n} dosyayı yeni sürüm olarak kaydetti`,
  editedN: (n) => `Claude ${n} dosyayı düzenledi`,
  readN: (n) => `Claude ${n} dosyayı okudu`,
  untouched: "Claude dosyalara dokunmadı",
  untouchedSub: "Son turda dosya okumadı, düzenlemedi.",
  committing: "Claude yeni sürüm kaydediyor",
  thinking: "Claude düşünüyor",
  waiting: "Claude hazır",
  waitingSub: "Okuduğu ve değiştirdiği dosyalar burada görünür.",
  pillLive: { read: "Okunuyor", edit: "Düzenleniyor", commit: "Kaydedildi" },
  pillDone: { read: "Açıldı", edit: "Düzenlendi", commit: "Kaydedildi" },
  rowLive: { read: "okunuyor", edit: "düzenleniyor" },
  rowCommitted: "kaydedildi",
  rowStaged: "kaydetmeye hazır",
  emptyFolder: "boş klasör",
  changes: (n) => `${n} değişiklik`,
  cleanNoChanges: "hepsi kayıtlı, değişiklik yok",
  notSent: (n, upstream) => `${n} kayıt henüz ortak kopyaya (${upstream}) gönderilmedi`,
  notHere: (n) => `ortak kopyada henüz alınmamış ${n} yeni kayıt var`,
  clean: "hepsi kayıtlı",
  touchedTitle: (n) => `Claude'un dokundukları · ${n} dosya`,
  noTouchThisTurn: "Bu turda henüz dosyaya dokunmadı.",
  moreFiles: (n) => `+${n} dosya daha`,
  noneYet: "henüz yok",
  legend: { read: "okudu", edit: "düzenledi", warn: "henüz kaydedilmedi" },
  allFiles: "Tüm dosyalar",
  noRepo: "burada sürüm geçmişi (git) yok · olunca değişiklikler görünür",
  find: "Dosya bul",
  findGo: "Bul",
  findOpen: "Aç",
  clear: "Temizle",
  selected: "seçili: ",
  tools: {
    refresh: "Yenile",
    collapse: "Klasörleri kapat",
    sizes: "Boyutlar",
    up: "Üst klasör",
    cwd: "Projeye dön",
    hidden: "Gizli dosyalar",
    unselect: "Seçimi kaldır",
    more: "Diğer seçenekler"
  },
  months: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"],
  day: (day, month) => `${day} ${month}`,
  dayOfYear: (dayText, year) => `${dayText} ${year}`,
  decimal: ",",
  thousands: ".",
  tokUnit: "token",
  costTurn: ["Bu turda okunanlar ", " token"],
  costNone: "Bu turda sayılan okuma yok",
  costSession: (n) => `oturum ${n}`,
  hubLive: (touched, edited) => edited > 0 ? `bu turda ${edited} dosya değişti` : `bu turda ${touched} dosya okundu`,
  hubEditedLast: (n) => `son turda ${n} dosya değişti`,
  hubNoRepo: "henüz dosya değişmedi",
  hubUncommitted: (n) => `son kayıttan beri ${n} dosya değişti`,
  hubCommit: "son değişiklikler kaydedildi",
  hubClean: "hepsi kayıtlı"
};
const words = () => pick$1({ en: EN$2, tr: TR$2 });

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
const DEFAULT_THEME = {
  fg: "",
  accent: "#5b9bd5",
  muted: "#808a96",
  urgent: "#d0605e",
  selection: "#6b7280",
  bg: ""
};
function emptyTree(root) {
  return {
    root,
    nodes: [],
    expanded: [],
    cursor: "",
    selected: "",
    query: "",
    showHidden: false,
    showSize: false,
    dirSizes: {},
    git: {},
    diff: {},
    ignored: [],
    untrackedDirs: [],
    top: "",
    prefix: "",
    branch: null,
    counts: {},
    flash: [],
    flashDim: [],
    flashOn: false,
    flashTones: {},
    scroll: null,
    showTools: false
  };
}
function parseTheme(toml) {
  const get = (k) => toml.match(new RegExp(`^${k}\\s*=\\s*"(#[0-9a-fA-F]{6})"`, "m"))?.[1];
  return {
    fg: get("foreground") ?? get("color7") ?? DEFAULT_THEME.fg,
    accent: get("accent") ?? get("color4") ?? DEFAULT_THEME.accent,
    muted: get("muted") ?? get("color8") ?? DEFAULT_THEME.muted,
    urgent: get("red") ?? get("color1") ?? DEFAULT_THEME.urgent,
    selection: get("selection") ?? DEFAULT_THEME.selection,
    bg: get("dark_background") ?? get("background") ?? DEFAULT_THEME.bg
  };
}
function join(dir, name) {
  return dir.endsWith("/") ? dir + name : `${dir}/${name}`;
}
let drives = false;
function dirname(path) {
  if (drives && /^[A-Za-z]:\/[^/]*$/.test(path))
    return path.slice(0, 3);
  const i = path.lastIndexOf("/");
  return i <= 0 ? "/" : path.slice(0, i);
}
function useDrives(on) {
  drives = on;
}
function drivesOn() {
  return drives;
}
function posix(path) {
  if (!drives)
    return path;
  return path.replace(/\\/g, "/").replace(/^\/([A-Za-z])(\/|$)/, (_, d) => `${d.toUpperCase()}:/`);
}
function dropBelow(nodes, dirs) {
  if (dirs.length === 0)
    return nodes;
  const under = (id) => dirs.some((d) => id !== d && inside(d, id));
  const gone = new Set(dirs);
  return nodes.filter((n) => !under(n.id)).map((n) => gone.has(n.id) && n.loaded ? { ...n, loaded: false } : n);
}
function isAbsolute(path) {
  return path.startsWith("/") || drives && /^[A-Za-z]:\//.test(path);
}
function inside(root, path) {
  return path === root || path.startsWith(root.endsWith("/") ? root : `${root}/`);
}
function kindOf(e) {
  if (e.isLink)
    return "link";
  return e.kind === "dir" ? "dir" : "file";
}
function toNodes(dir, list) {
  return list.map((e) => ({
    id: join(dir, e.name),
    parent: dir,
    name: e.name,
    kind: kindOf(e),
    hidden: e.name.startsWith("."),
    mtime: e.mtimeMs,
    size: e.size,
    loaded: false
  })).sort((a, b) => (a.kind === "dir" ? 0 : 1) - (b.kind === "dir" ? 0 : 1) || collator.compare(a.name, b.name));
}
function replaceChildren(nodes, listed) {
  if (listed.size === 0)
    return nodes;
  const keep = new Map;
  for (const n of nodes)
    if (listed.has(n.parent))
      keep.set(n.id, n);
  const freshIds = new Set;
  for (const kids of listed.values())
    for (const k of kids)
      freshIds.add(k.id);
  const gone = new Set([...keep.keys()].filter((id) => !freshIds.has(id)));
  const under = (id) => {
    if (gone.size === 0)
      return false;
    for (let dir = dirname(id), prev = id;dir !== prev; prev = dir, dir = dirname(dir))
      if (gone.has(dir))
        return true;
    return false;
  };
  const fresh = [];
  for (const kids of listed.values()) {
    for (const k of kids) {
      if (under(k.id))
        continue;
      const old = keep.get(k.id);
      fresh.push(old && old.kind === "dir" && k.kind === "dir" ? { ...k, loaded: old.loaded } : k);
    }
  }
  const out = nodes.filter((n) => !listed.has(n.parent) && !under(n.id));
  return [...out.map((n) => listed.has(n.id) ? { ...n, loaded: true } : n), ...fresh];
}
function underAny(id, set, root) {
  if (set.size === 0)
    return false;
  let cur = id;
  while (cur.length >= root.length) {
    if (set.has(cur))
      return true;
    const up = dirname(cur);
    if (up === cur)
      break;
    cur = up;
  }
  return false;
}
function ancestorsOf(id, root) {
  const out = [];
  if (!root)
    return out;
  for (let dir = dirname(id), prev = id;dir !== prev && dir !== root && inside(root, dir); prev = dir, dir = dirname(dir))
    out.push(dir);
  return out;
}
function relative(root, path) {
  return path === root ? "" : path.slice(root.endsWith("/") ? root.length : root.length + 1);
}
function visibleRows(t, shown = []) {
  const kids = new Map;
  const ignored = new Set(t.showHidden ? [] : t.ignored);
  const kept = new Set(shown.flatMap((id) => [id, ...ancestorsOf(id, t.root)]));
  for (const n of t.nodes) {
    if (!t.showHidden && (n.hidden || ignored.has(n.id)) && !kept.has(n.id))
      continue;
    const list = kids.get(n.parent);
    if (list)
      list.push(n);
    else
      kids.set(n.parent, [n]);
  }
  const q = t.query.trim().toLowerCase();
  let keep = null;
  if (q) {
    keep = new Set;
    for (const n of t.nodes) {
      if (!relative(t.root, n.id).toLowerCase().includes(q))
        continue;
      keep.add(n.id);
      for (const a of ancestorsOf(n.id, t.root))
        keep.add(a);
    }
  }
  const open = new Set(t.expanded);
  const rows = [];
  const walk = (dir, depth) => {
    for (const n of kids.get(dir) ?? []) {
      if (keep && !keep.has(n.id))
        continue;
      const isOpen = n.kind === "dir" && (keep ? kids.has(n.id) : open.has(n.id));
      rows.push({ node: n, depth, open: isOpen });
      if (isOpen)
        walk(n.id, depth + 1);
    }
  };
  walk(t.root, 0);
  return rows;
}
function stamp(ms, now = Date.now()) {
  if (!ms)
    return "";
  const d = new Date(ms);
  const today = new Date(now);
  const p = (v) => String(v).padStart(2, "0");
  if (d.toDateString() === today.toDateString())
    return `${p(d.getHours())}:${p(d.getMinutes())}`;
  const w = words();
  const day = w.day(d.getDate(), w.months[d.getMonth()] ?? "");
  return d.getFullYear() === today.getFullYear() ? day : w.dayOfYear(day, d.getFullYear());
}
function formatSize(bytes) {
  if (bytes < 0)
    return "?";
  if (bytes < 1024)
    return `${bytes} B`;
  const units = ["K", "M", "G", "T"];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v < 100 ? v.toFixed(1).replace(".", words().decimal) : Math.round(v)} ${units[i]}`;
}
const unsized = (t, rows) => rows.filter((r) => r.node.kind === "dir" && !(r.node.id in t.dirSizes)).map((r) => r.node.id);

const LETTERS = ["D", "M", "R", "C", "A", "T"];
const MIN_RECORD = 4;
const PATH_AT = 3;
function parseBranch(record) {
  const body = record.replace(/^## /, "");
  if (body.startsWith("HEAD (no branch)"))
    return { head: "detached", upstream: "", ahead: 0, behind: 0 };
  const head = body.match(/^(?:No commits yet on |Initial commit on )?(.+?)(?:\.\.\.|\s|$)/)?.[1] ?? body;
  const upstream = body.match(/\.\.\.(\S+)/)?.[1] ?? "";
  const ahead = Number(body.match(/ahead (\d+)/)?.[1] ?? 0);
  const behind = Number(body.match(/behind (\d+)/)?.[1] ?? 0);
  return { head, upstream, ahead, behind };
}
function mapper(root, prefix) {
  return (rel) => rel.startsWith(prefix) ? join(root, rel.slice(prefix.length).replace(/\/$/, "")).replace(/\/$/, "") : null;
}
function changeOf(xy) {
  if (xy === "??" || xy.includes("A") && !xy.includes("D"))
    return "new";
  return xy.includes("D") && !/U/.test(xy) ? "del" : "mod";
}
function letterOf(xy) {
  if (xy === "??")
    return "?";
  if (/U/.test(xy) || xy === "AA" || xy === "DD")
    return "U";
  return LETTERS.find((c) => xy.includes(c)) ?? "";
}
function markUp(git, at, letter) {
  git[at.path] = stronger(git[at.path], letter);
  let dir = dirname(at.path);
  while (dir.length >= at.root.length && dir !== "/") {
    git[dir] = stronger(git[dir], letter);
    if (dir === at.root)
      break;
    dir = dirname(dir);
  }
}
function addRecord(out, rec, root) {
  const { xy, path } = rec;
  if (xy === "!!") {
    out.ignored.push(path);
    return;
  }
  if (xy === "??" && rec.isDir)
    out.untrackedDirs.push(path);
  else
    out.files[path] = changeOf(xy);
  const letter = letterOf(xy);
  if (letter)
    markUp(out.git, { path, root }, letter);
}
function parseGit(stdout, root, prefix) {
  const map = mapper(root, prefix);
  const out = { git: {}, ignored: [], untrackedDirs: [], branch: null, files: {} };
  const parts = stdout.split("\x00");
  for (let i = 0;i < parts.length; i++) {
    const rec = parts[i] ?? "";
    if (rec.startsWith("## ")) {
      out.branch = parseBranch(rec);
      continue;
    }
    if (rec.length < MIN_RECORD)
      continue;
    const xy = rec.slice(0, 2);
    const raw = rec.slice(PATH_AT);
    if (xy[0] === "R" || xy[0] === "C")
      i++;
    const path = map(raw);
    if (!path)
      continue;
    addRecord(out, { xy, path, isDir: raw.endsWith("/") }, root);
  }
  return out;
}
function parseNumstat(stdout, map) {
  const into = {};
  const parts = stdout.split("\x00");
  for (let i = 0;i < parts.length; i++) {
    const rec = parts[i] ?? "";
    if (!rec)
      continue;
    const m = rec.match(/^(-|\d+)\t(-|\d+)\t(.*)$/s);
    if (!m)
      continue;
    let path = m[3] ?? "";
    if (path === "") {
      i += 2;
      path = parts[i] ?? "";
    }
    if (!path)
      continue;
    const add = m[1] === "-" ? 0 : Number(m[1]);
    const del = m[2] === "-" ? 0 : Number(m[2]);
    const abs = map(path);
    if (!abs)
      continue;
    const prev = into[abs] ?? [0, 0];
    into[abs] = [prev[0] + add, prev[1] + del];
  }
  return into;
}
function rollUp(diff, root) {
  const out = { ...diff };
  for (const [path, [add, del]] of Object.entries(diff)) {
    let dir = dirname(path);
    while (dir.length >= root.length && dir !== "/") {
      const prev = out[dir] ?? [0, 0];
      out[dir] = [prev[0] + add, prev[1] + del];
      if (dir === root)
        break;
      dir = dirname(dir);
    }
  }
  return out;
}
function rollCounts(files, root) {
  const out = {};
  const slot = { new: 0, mod: 1, del: 2 };
  for (const [path, change] of Object.entries(files)) {
    let dir = dirname(path);
    while (dir.length >= root.length && dir !== "/") {
      const cur = out[dir] ?? [0, 0, 0];
      cur[slot[change]] += 1;
      out[dir] = cur;
      if (dir === root)
        break;
      dir = dirname(dir);
    }
  }
  return out;
}

function patch(h, fn) {
  return h.putTree((t) => ({ ...t, ...fn(t) }));
}

const mem = {
  isLooked: false,
  isStale: false,
  held: [],
  isHubClosed: false,
  isKeptTab: false,
  look: { isWindows: false, isRemote: async () => false },
  quick: { hasRepo: false, changed: 0 },
  blink: null,
  themePoll: null,
  themeMtime: null,
  generation: 0,
  noNerd: false,
  glyphSetting: "auto",
  follow: true,
  followClaude: true,
  queuedReads: [],
  showReads: true,
  showWrites: true,
  searchIndex: null,
  activityId: 0,
  pointer: true,
  view: { from: 0, max: 0 },
  lastSync: 0,
  noDock: false,
  home: "",
  dirty: { root: "", files: {} },
  lastRoot: "",
  freshPick: "",
  freshPickAt: 0,
  sizeDefault: false,
  sizeEpoch: 0,
  sizeQueue: [],
  background: new Map,
  loops: new Map,
  rate: { tokens: 0, chars: 0 }
};

function endTok(lx) {
  if (lx.has)
    lx.cur.push(lx.tok);
  lx.tok = "";
  lx.has = false;
}
function endSeg(lx) {
  endTok(lx);
  if (lx.cur.length)
    lx.out.push(lx.cur);
  lx.cur = [];
}
function take(lx, text) {
  lx.tok += text;
  lx.has = true;
}
function inQuote(lx, ch) {
  const { command } = lx;
  if (ch === lx.quote)
    lx.quote = "";
  else if (ch === "\\" && lx.quote === '"' && lx.i + 1 < command.length)
    lx.tok += command[++lx.i];
  else
    lx.tok += ch;
}
function operator(lx, ch) {
  const { command, i } = lx;
  if (ch === `
` || ch === ";") {
    lx.seps.push(";");
    endSeg(lx);
  } else if (ch === "&" && (command[i - 1] === ">" || command[i + 1] === ">"))
    take(lx, ch);
  else if (ch === "&" || ch === "|") {
    const twice = command[i + 1] === ch;
    if (twice)
      lx.i++;
    lx.seps.push(twice ? ch + ch : ch);
    endSeg(lx);
  } else
    return false;
  return true;
}
function step$1(lx, ch) {
  const { command } = lx;
  if (lx.quote)
    inQuote(lx, ch);
  else if (ch === '"' || ch === "'") {
    lx.quote = ch;
    lx.has = true;
  } else if (ch === "\\" && lx.i + 1 < command.length)
    take(lx, command[++lx.i] ?? "");
  else if (ch === "#" && !lx.has) {
    while (lx.i + 1 < command.length && command[lx.i + 1] !== `
`)
      lx.i++;
  } else if (ch === " " || ch === "\t")
    endTok(lx);
  else if (!operator(lx, ch))
    take(lx, ch);
}
function segments(command, seps = []) {
  const lx = { command, i: 0, out: [], cur: [], tok: "", quote: "", has: false, seps };
  for (;lx.i < command.length; lx.i++)
    step$1(lx, command[lx.i] ?? "");
  endSeg(lx);
  if (!lx.quote)
    return lx.out;
  seps.push(";");
  return command.split(/&&|\|\||;|\||\n/).map((s) => s.trim().split(/\s+/).filter(Boolean)).filter((s) => s.length > 0);
}
function stripGlobals(tokens) {
  const out = [...tokens];
  if (out[0] === "env")
    out.shift();
  while (out.length && /^[A-Z_][A-Z0-9_]*=/.test(out[0] ?? ""))
    out.shift();
  return out;
}
function tidy(path) {
  const s = path.replace(/\/+$/, "");
  if (s === "")
    return "/";
  return /^[A-Za-z]:$/.test(s) && isAbsolute(`${s}/`) ? `${s}/` : s;
}
function resolve(cwd, p, home = "") {
  let path = posix(p);
  if (home && (path === "~" || path.startsWith("~/")))
    path = home + path.slice(1);
  const drive = isAbsolute(path) && !path.startsWith("/") ? path.slice(0, 2) : "";
  const parts = isAbsolute(path) ? [drive] : posix(cwd).replace(/\/+$/, "").split("/");
  for (const seg of path.slice(drive.length).split("/")) {
    if (!seg || seg === ".")
      continue;
    if (seg === "..") {
      if (parts.length > 1)
        parts.pop();
    } else
      parts.push(seg);
  }
  return tidy(parts.join("/"));
}

const HUB_PANE$1 = "files";
function hubOf(s) {
  const edited = s.edited ?? 0;
  const w = words();
  if (s.isRunning && s.touched > 0)
    return { detail: w.hubLive(s.touched, edited), tone: "live" };
  if (!s.hasRepo)
    return edited > 0 ? { detail: w.hubEditedLast(edited), tone: "idle" } : { detail: w.hubNoRepo, tone: "idle" };
  if (s.changed > 0)
    return { detail: w.hubUncommitted(s.changed), tone: "idle" };
  if (s.sha)
    return { detail: w.hubCommit, tone: "ok" };
  return { detail: w.hubClean, tone: "ok" };
}
function isSameCard(card, shown) {
  return card !== undefined && card.detail === shown.detail && card.tone === shown.tone;
}
function isOpenFor(value, pane) {
  return typeof value === "object" && value !== null && value.pane === pane;
}

const DEFAULT_CHARS_PER_TOKEN = 3;
const RATE_MIN_CHARS = 500;
const RANK = { exact: 0, share: 1, guess: 2 };
const NO_COST = { tokens: 0, kind: "exact", reads: 0 };
const promptOf = (u) => u.input_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens;
const sizeOf = (u) => u ? { prompt: promptOf(u), output: u.output_tokens } : null;
function growthOf(before, after) {
  if (!before || !after)
    return 0;
  return Math.max(0, after.prompt - before.prompt - before.output);
}
function textChars(content) {
  if (typeof content === "string")
    return { chars: content.length, isOpaque: false };
  if (!Array.isArray(content))
    return { chars: 0, isOpaque: true };
  return content.reduce((acc, part) => part.type === "text" && typeof part.text === "string" ? { ...acc, chars: acc.chars + part.text.length } : { ...acc, isOpaque: true }, { chars: 0, isOpaque: false });
}
function blockOf(b) {
  if (b.type === "text")
    return { id: "", ...textChars(String(b.text ?? "")) };
  if (b.type === "tool_result")
    return { id: String(b.tool_use_id ?? ""), ...textChars(b.content) };
  return { id: "", chars: 0, isOpaque: true };
}
const blocksOf = (m) => m && Array.isArray(m.content) ? [...m.content] : [];
function resultsStart(messages, ids) {
  const at = messages.findLastIndex((m) => m.role === "user" && blocksOf(m).some((b) => b.type === "tool_result" && ids.includes(String(b.tool_use_id))));
  let start = at;
  while (start > 0 && messages[start - 1]?.role === "user")
    start--;
  return start;
}
function addedOf(messages, ids) {
  const start = resultsStart(messages, ids);
  if (start < 0)
    return null;
  let end = start;
  while (end + 1 < messages.length && messages[end + 1]?.role === "user")
    end++;
  const answer = messages[start - 1];
  const hasThinking = blocksOf(answer).some((b) => b.type === "thinking" || b.type === "redacted_thinking");
  return { blocks: messages.slice(start, end + 1).flatMap((m) => blocksOf(m).map(blockOf)), hasThinking };
}
function guess(chars, rate) {
  const perChar = rate.chars >= RATE_MIN_CHARS ? rate.tokens / rate.chars : 1 / DEFAULT_CHARS_PER_TOKEN;
  return Math.max(1, Math.round(chars * perChar));
}
const guessed = (reads, rate) => reads.filter((r) => r.chars > 0).map((r) => ({ file: r.file, cost: { tokens: guess(r.chars, rate), kind: "guess", reads: 1 } }));
const ownChars = (r, b) => r.chars > 0 ? Math.min(r.chars, b.chars) : b.chars;
function attribute(step, rate) {
  const { reads, added, grown } = step;
  const total = added?.blocks.reduce((s, b) => s + b.chars, 0) ?? 0;
  if (!added || grown <= 0 || total <= 0 || added.blocks.some((b) => b.isOpaque))
    return guessed(reads, rate);
  const isAlone = reads.length === 1 && added.blocks.length === 1 && !added.hasThinking;
  return reads.flatMap((r) => {
    const b = added.blocks.find((x) => x.id === r.id);
    if (!b)
      return guessed([r], rate);
    const own = ownChars(r, b);
    if (isAlone && own === b.chars)
      return [{ file: r.file, cost: { tokens: grown, kind: "exact", reads: 1 } }];
    return [{ file: r.file, cost: { tokens: Math.max(1, Math.round(grown * own / total)), kind: "share", reads: 1 } }];
  });
}
function rateAfter(rate, step) {
  const { added, grown } = step;
  if (!added || added.hasThinking || grown <= 0 || added.blocks.some((b) => b.isOpaque))
    return rate;
  const chars = added.blocks.reduce((s, b) => s + b.chars, 0);
  return chars > 0 ? { tokens: rate.tokens + grown, chars: rate.chars + chars } : rate;
}
function merge(a, b) {
  if (!a)
    return b;
  return { tokens: a.tokens + b.tokens, kind: RANK[b.kind] > RANK[a.kind] ? b.kind : a.kind, reads: a.reads + b.reads };
}
const sumOf = (costs) => costs.reduce((acc, c) => merge(acc, c), NO_COST);

const NO_TURN = { isRunning: false, hasRun: false, touches: [], sha: "", committed: 0, costs: {} };
const TOUCH_RANK = { read: 0, edit: 1, commit: 2 };
const TOUCH_LIMIT = 200;
async function syncHub(h) {
  const t = await h.tree();
  const turn = await h.turn();
  const hasTree = mem.isLooked && !mem.isStale;
  const changed = hasTree ? (t.counts[t.root] ?? [0, 0, 0]).reduce((a, b) => a + b, 0) : mem.quick.changed;
  const hasRepo = hasTree ? Boolean(t.top) : mem.quick.hasRepo;
  const edited = turn.touches.filter((x) => x.role !== "read").length;
  const shown = hubOf({ isRunning: turn.isRunning, touched: turn.touches.length, hasRepo, changed, edited, sha: turn.sha });
  if (isSameCard(await h.hubCard(), shown))
    return;
  await h.setHubCard({ pane: HUB_PANE$1, ...shown, at: await h.now() });
}
async function noteTouches(h, ids, role) {
  if (ids.length === 0)
    return;
  const at = await h.now();
  await h.setTurn((cur) => {
    const log = { ...NO_TURN, ...cur, hasRun: true };
    const touches = [...log.touches];
    for (const id of ids) {
      const i = touches.findIndex((x) => x.id === id);
      const old = touches[i];
      if (!old)
        touches.push({ id, role, at });
      else
        touches[i] = { id, role: TOUCH_RANK[role] > TOUCH_RANK[old.role] ? role : old.role, at };
    }
    return { ...log, touches: touches.slice(-TOUCH_LIMIT) };
  });
  await syncHub(h);
}
async function noteCommit(h, fields) {
  await h.setTurn((cur) => ({ ...NO_TURN, ...cur, hasRun: true, ...fields }));
  await syncHub(h);
}
async function noteCosts(h, list) {
  if (list.length === 0)
    return;
  await h.setTurn((cur) => {
    const costs = { ...cur.costs };
    for (const { file, cost } of list)
      costs[file] = merge(costs[file], cost);
    return { ...NO_TURN, ...cur, costs };
  });
  await h.setReadTotal((cur) => list.reduce((acc, { cost }) => merge(acc, cost), cur ?? NO_COST));
}

const GIT_TIMEOUT_MS = 20000;
const QUICK_MS = 5000;
const GIT_DIR_LEVELS = 64;
let gitRun = null;
let gitNext = null;
function git(h, cwd, call) {
  const { args, timeoutMs = GIT_TIMEOUT_MS } = call;
  return h.run(["git", "--no-optional-locks", "-C", cwd, ...args], { timeoutMs, env: { GIT_OPTIONAL_LOCKS: "0" } });
}
async function detectRepo(h) {
  const t = await h.tree();
  if (!t.root)
    return;
  let top = "";
  let prefix = "";
  try {
    const run = await git(h, t.root, { args: ["rev-parse", "--show-prefix", "--show-toplevel"], timeoutMs: QUICK_MS });
    const [p = "", tl = ""] = run.exitCode === 0 ? run.stdout.split(`
`) : [];
    prefix = p.trim();
    top = tl.trim();
  } catch {
    top = "";
  }
  await patch(h, (cur) => cur.root === t.root ? { top, prefix } : {});
}
async function untracked(h, root, dirs) {
  if (!dirs.length)
    return [];
  const others = await git(h, root, { args: ["ls-files", "-o", "--exclude-standard", "-z", "--", ...dirs.map((d) => d.slice(root.length + 1) || ".")] });
  return others.exitCode === 0 ? others.stdout.split("\x00").filter(Boolean) : [];
}
async function readGit(h) {
  const t = await h.tree();
  if (!t.root || !t.top)
    return;
  const root = t.root;
  try {
    const status = await git(h, root, { args: ["status", "--porcelain=v1", "-b", "-z", "--ignored=traditional", "--untracked-files=normal", "--", "."] });
    if (status.exitCode !== 0)
      return;
    const parsed = parseGit(status.stdout, root, t.prefix);
    const head = await git(h, root, { args: ["diff", "HEAD", "--numstat", "-z", "--", "."] });
    const diff = head.exitCode === 0 ? parseNumstat(head.stdout, mapper(root, t.prefix)) : {};
    const files = { ...parsed.files };
    for (const rel of await untracked(h, root, parsed.untrackedDirs))
      files[join(root, rel)] = "new";
    for (const path of Object.keys(diff))
      if (files[path] === "new")
        delete diff[path];
    mem.dirty = { root, files };
    const { git: marks, ignored, untrackedDirs, branch } = parsed;
    await patch(h, (cur) => cur.root === root ? { git: marks, ignored, untrackedDirs, branch, counts: rollCounts(files, root), diff: rollUp(diff, root) } : {});
    await syncHub(h);
  } catch {
    return;
  }
}
const STATUS_ENTRY = /^[ MTADRCU?!]{2} /;
async function quickStatus(h) {
  if (mem.isLooked && !mem.isStale)
    return;
  try {
    const run = await git(h, posix(await h.cwd()), { args: ["status", "--porcelain=v1", "-z", "--untracked-files=normal"], timeoutMs: QUICK_MS });
    mem.quick = run.exitCode === 0 ? { hasRepo: true, changed: run.stdout.split("\x00").filter((entry) => STATUS_ENTRY.test(entry)).length } : { hasRepo: false, changed: 0 };
  } catch {
    mem.quick = { hasRepo: false, changed: 0 };
  }
  await syncHub(h);
}
const hubAfterTurn = (h) => mem.isLooked && !mem.isStale ? syncHub(h) : quickStatus(h);
function refreshGit(h) {
  if (!gitRun) {
    gitRun = readGit(h).finally(() => {
      gitRun = null;
    });
    return gitRun;
  }
  const rerun = () => {
    gitNext = null;
    return refreshGit(h);
  };
  gitNext ??= gitRun.then(rerun, rerun);
  return gitNext;
}
async function headOf(h, cwd) {
  try {
    const run = await git(h, cwd, { args: ["rev-parse", "HEAD"], timeoutMs: QUICK_MS });
    return run.exitCode === 0 ? run.stdout.trim() : "";
  } catch {
    return "";
  }
}
async function gitPaths(h, at, isCommitted) {
  const map = mapper(at.root, at.prefix);
  try {
    const args = isCommitted ? ["diff-tree", "--root", "--no-commit-id", "--name-only", "-r", "-z", "HEAD"] : ["diff", "--cached", "--name-only", "-z"];
    const run = await git(h, at.root, { args, timeoutMs: QUICK_MS });
    return run.exitCode === 0 ? run.stdout.split("\x00").filter(Boolean).flatMap((rel) => map(rel) ?? []) : [];
  } catch {
    return [];
  }
}
async function gitDir(h, cwd) {
  for (let dir = cwd, i = 0;i < GIT_DIR_LEVELS; i++) {
    try {
      const dot = join(dir, ".git");
      const st = await h.stat(dot);
      if (st.kind === "dir")
        return dot;
      const ref = /^gitdir:\s*(.+)$/m.exec(String(await h.read(dot)))?.[1]?.trim();
      if (ref)
        return resolve(dir, ref, mem.home);
    } catch {
      const up = dirname(dir);
      if (up === dir)
        return "";
      dir = up;
      continue;
    }
    return "";
  }
  return "";
}

const REVEAL_PASSES = 32;
let listSeq = 0;
const listLatest = new Map;
const unreadable = new Set;
function shortPath(path) {
  return mem.home && inside(mem.home, path) ? `~${path.slice(mem.home.length)}` : path;
}
async function exists(h, path) {
  try {
    await h.stat(path);
    return true;
  } catch {
    return false;
  }
}
async function entryOf(h, dir, e) {
  if (!e.isLink)
    return { name: e.name, kind: e.kind, mtimeMs: e.mtimeMs, size: e.size, isLink: false };
  try {
    const target = await h.stat(join(dir, e.name));
    return target.kind === "dir" ? { name: e.name, kind: "dir", mtimeMs: target.mtimeMs, size: 0, isLink: false } : { name: e.name, kind: "file", mtimeMs: target.mtimeMs, size: target.size, isLink: true };
  } catch {
    return { name: e.name, kind: "other", mtimeMs: 0, size: 0, isLink: true };
  }
}
async function list(h, dir) {
  try {
    const entries = await h.list(dir);
    const resolved = await Promise.all(entries.map((e) => entryOf(h, dir, e)));
    unreadable.delete(dir);
    return toNodes(dir, resolved);
  } catch (err) {
    if (!await exists(h, dir))
      return [];
    if (!unreadable.has(dir)) {
      unreadable.add(dir);
      h.toast(words().notListed(shortPath(dir), err instanceof Error ? err.message : String(err)));
    }
    return null;
  }
}
async function loadDirs(h, dirs) {
  const root = (await h.tree()).root;
  const seq = ++listSeq;
  for (const dir of dirs)
    listLatest.set(dir, seq);
  const results = await Promise.all(dirs.map(async (dir) => [dir, await list(h, dir)]));
  const listed = new Map;
  for (const [dir, kids] of results) {
    if (listLatest.get(dir) !== seq)
      continue;
    listLatest.delete(dir);
    if (kids)
      listed.set(dir, kids);
  }
  await patch(h, (t) => t.root === root ? { nodes: replaceChildren(t.nodes, listed) } : {});
  return listed;
}
function unloaded(t, paths, tried) {
  const loaded = new Set(t.nodes.filter((n) => n.loaded).map((n) => n.id));
  if (t.nodes.some((n) => n.parent === t.root))
    loaded.add(t.root);
  const need = new Set;
  for (const p of paths) {
    for (const dir of [t.root, ...ancestorsOf(p, t.root).reverse()]) {
      if (!loaded.has(dir)) {
        if (!tried.has(dir))
          need.add(dir);
        break;
      }
    }
  }
  return need;
}
async function revealPaths(h, paths) {
  const tried = new Set;
  for (let pass = 0;pass < REVEAL_PASSES; pass++) {
    const need = unloaded(await h.tree(), paths, tried);
    if (need.size === 0)
      return;
    for (const dir of need)
      tried.add(dir);
    await loadDirs(h, [...need]);
  }
}
function openDirs(t) {
  const open = new Set(t.expanded);
  return t.nodes.filter((n) => n.kind === "dir" && n.loaded && open.has(n.id)).map((n) => n.id);
}

const BRANCH_ROW = "#branch";
const FLASH_MS = 2700;
function unlit() {
  return { flash: [], flashDim: [], flashOn: false, flashTones: {} };
}
function cancelFlash() {
  mem.generation += 1;
  mem.blink?.cancel();
  mem.blink = null;
}
function keepTop(cur, expanded) {
  if (mem.followClaude)
    return { scroll: null };
  const top = visibleRows(cur)[cur.scroll ?? mem.view.from]?.node.id;
  const at = top ? visibleRows({ ...cur, expanded }).findIndex((r) => r.node.id === top) : -1;
  return at < 0 ? {} : { scroll: at };
}
function lit(cur, tones) {
  const unique = Object.keys(tones);
  const open = new Set(cur.expanded);
  const bright = new Set([...cur.flashOn ? cur.flash.filter((id) => !unique.includes(id)) : [], ...unique]);
  const dim = new Set(cur.flashOn ? cur.flashDim : []);
  const all = cur.flashOn ? { ...cur.flashTones } : {};
  for (const id of unique) {
    const tone = tones[id] ?? "orange";
    all[id] = tone;
    if (id === BRANCH_ROW)
      continue;
    const chain = ancestorsOf(id, cur.root);
    if (!chain.some((a) => !open.has(a)))
      continue;
    for (const a of chain) {
      if (!open.has(a)) {
        dim.add(a);
        all[a] = all[a] ?? tone;
      }
      open.add(a);
    }
  }
  for (const id of bright)
    dim.delete(id);
  return { flash: [...bright], flashDim: [...dim], flashOn: true, flashTones: all, expanded: [...open], ...keepTop(cur, [...open]) };
}
async function flash(h, tones) {
  if (Object.keys(tones).length === 0)
    return;
  const mine = ++mem.generation;
  const root = (await h.tree()).root;
  mem.blink?.cancel();
  mem.blink = null;
  await patch(h, (cur) => cur.root === root ? lit(cur, tones) : {});
  if (mem.generation !== mine)
    return;
  mem.blink = h.after(FLASH_MS, () => {
    if (mem.generation !== mine)
      return;
    mem.blink = null;
    patch(h, () => mem.generation === mine ? unlit() : {});
  });
}

const EDITORS = ["Antigravity IDE", "Antigravity", "Cursor", "Visual Studio Code", "Zed", "TextEdit"];
const FILE_ONLY = new Set(["TextEdit"]);
const XCODE_NAME = /^xcode/i;
const XCODE_ID = "com.apple.dt.Xcode";
const BUNDLE = /\.(app|prefPane|saver|xcodeproj|xcworkspace|playground|xcassets|xcdatamodeld|docc)\/?$/i;
const PICTURE = /\.(png|jpe?g|gif|webp|heic|heif|tiff?|bmp|pdf|ico|icns|psd)$/i;
const MEDIA = /\.(mp4|mov|m4v|webm|mp3|m4a|wav|aiff?|flac|ogg)$/i;
const INSTALLER = /\.(pkg|mpkg|dmg)$/i;
const ARCHIVE$1 = /\.(zip|gz|tgz|bz2|xz|7z|rar|tar)$/i;
const OWN_APP = /\.(woff2?|ttf|otf|docx?|xlsx?|pptx?|numbers|pages|key|sketch|fig|flp)$/i;
const PLIST_BUDDY = "/usr/libexec/PlistBuddy";
const PLIST_MS = 3000;
const APP_DIRS = ["/Applications", "/System/Applications"];
function openerKind(path) {
  if (PICTURE.test(path))
    return "picture";
  if (MEDIA.test(path))
    return "media";
  if (INSTALLER.test(path))
    return "installer";
  if (ARCHIVE$1.test(path))
    return "archive";
  return OWN_APP.test(path) ? "own" : "editor";
}
const isXcodeName = (name) => XCODE_NAME.test(name);
const isBundle = (path) => BUNDLE.test(path);
function editorOrder(chosen, isDir) {
  const order = [chosen, ...EDITORS].filter((app, i, all) => all.indexOf(app) === i && !isXcodeName(app));
  return isDir ? order.filter((app) => !FILE_ONLY.has(app)) : order;
}
const ableApps = new Map;
function opensFiles(io, app) {
  const known = ableApps.get(app);
  if (known)
    return known;
  const plist = `${app}/Contents/Info.plist`;
  const ask = (key) => io.run([PLIST_BUDDY, "-c", `Print :${key}`, plist], { timeoutMs: PLIST_MS }).catch(() => ({ exitCode: 1, stdout: "", stderr: "" }));
  const able = Promise.all([ask("CFBundleDocumentTypes"), ask("CFBundleIdentifier")]).then(([types, id]) => types.exitCode === 0 && (id.stdout ?? "").trim() !== XCODE_ID);
  ableApps.set(app, able);
  return able;
}
async function appPath(io, name) {
  const dirs = [...APP_DIRS, ...io.home ? [`${io.home}/Applications`] : []];
  for (const dir of dirs) {
    const path = `${dir}/${name}.app`;
    if (await io.stat(path).then(() => true, () => false))
      return path;
  }
  return null;
}
async function editorFor(io, order) {
  for (const name of order) {
    const path = await appPath(io, name);
    if (path !== null && await opensFiles(io, path))
      return name;
  }
  return null;
}
const reveal$1 = (path) => ["open", "-R", "--", path];
async function macArgv(io, req) {
  const { path } = req;
  if (isBundle(path))
    return { argv: reveal$1(path) };
  const kind = req.isDir ? "editor" : openerKind(path);
  if (kind === "installer")
    return { refused: "installer" };
  if (kind === "archive")
    return { argv: reveal$1(path) };
  if (kind === "picture")
    return { argv: ["open", "-a", "Preview", "--", path] };
  if (kind === "media")
    return { argv: ["open", "-a", "QuickTime Player", "--", path] };
  if (kind === "own")
    return { argv: ["open", "--", path] };
  const app = await editorFor(io, editorOrder(req.chosen, req.isDir));
  return app === null ? { argv: reveal$1(path), isShownOnly: true } : { argv: ["open", "-a", app, "--", path] };
}

let current = "en";
const langOf = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang(value) {
  current = langOf(value);
  return current;
}
const pick = (table) => table[current];

const DEFAULT_EDITOR = "Antigravity IDE";
const WEB = /^https?:\/\//i;
const OPEN_MS = 1e4;
const LINUX_LAUNCH = 'setsid -f -w "$@" </dev/null >/dev/null 2>&1 & p=$!; sleep 1; kill -0 "$p" 2>/dev/null && exit 0; wait "$p"';
const LINUX_OPEN = [
  "set -f",
  "f=$1",
  "if command -v gio >/dev/null; then",
  '  if [ -f "$f" ] && command -v file >/dev/null && encoding=$(file -b --mime-encoding -- "$f") && [ -n "$encoding" ] && [ "$encoding" != binary ]; then',
  `    case $(gio info -a standard::content-type -- "$f" | sed -n 's/.*standard::content-type: //p') in`,
  "      video/* | audio/*)",
  "        app=$(xdg-mime query default text/plain)",
  "        IFS=:",
  '        for dir in "${XDG_DATA_HOME:-$HOME/.local/share}" ${XDG_DATA_DIRS:-/usr/local/share:/usr/share}; do',
  '          [ -n "$app" ] && [ -f "$dir/applications/$app" ] && exec gio launch "$dir/applications/$app" "$f"',
  "        done",
  '        echo "No text/plain desktop application found for $f" >&2',
  "        exit 1",
  "        ;;",
  "    esac",
  "  fi",
  '  if (exec gio open "$f"); then exit 0; fi',
  "fi",
  'exec xdg-open "$f"'
].join(`
`);
const WIN_OPEN = "$ErrorActionPreference = 'Stop'; [Diagnostics.Process]::Start([Diagnostics.ProcessStartInfo]@{ FileName = $env:PANE_OPEN_TARGET; UseShellExecute = $true }) | Out-Null";
function openCommand(os, target) {
  if (os === "linux")
    return { argv: ["sh", "-c", LINUX_LAUNCH, "sh", "sh", "-c", LINUX_OPEN, "sh", target], init: { timeoutMs: OPEN_MS } };
  if (os === "darwin")
    return { argv: ["open", "--", target], init: { timeoutMs: OPEN_MS } };
  const env = { PANE_OPEN_TARGET: /^[a-z][a-z0-9+.-]*:\/\//i.test(target) ? target : target.replace(/\//g, "\\") };
  return { argv: ["powershell", "-NoProfile", "-NonInteractive", "-Command", WIN_OPEN], init: { timeoutMs: OPEN_MS, env } };
}
const RUNNERS = /^(terminal|iterm2?|script editor|automator)$/i;
function chosenEditor(setting) {
  const name = typeof setting === "string" ? setting.trim().replace(/\.app$/i, "") : "";
  return name === "" || isXcodeName(name) || RUNNERS.test(name) || /[/\0]/.test(name) ? DEFAULT_EDITOR : name;
}
const NOTES = {
  en: {
    shown: "No installed editor opens this file, so Finder shows it. Set MODZ_OPEN_WITH to the app you want.",
    refused: "Installers (.pkg, .dmg) are never opened from here. Open it from Finder if you trust it.",
    busy: "The editor did not answer in 3 seconds. The file may have opened; nothing else was tried."
  },
  tr: {
    shown: "Bu dosyayı açan bir düzenleyici yüklü değil, Finder gösteriyor. İstediğin uygulamayı MODZ_OPEN_WITH ile seç.",
    refused: "Kurulum dosyaları (.pkg, .dmg) buradan hiç açılmaz. Güveniyorsan Finder’dan kendin aç.",
    busy: "Düzenleyici 3 saniyede yanıt vermedi. Dosya açılmış olabilir; başka bir şey denenmedi."
  }
};
const noteOf$1 = (why) => pick(NOTES)[why];
async function openArgv(io, req) {
  const { target } = req;
  if (WEB.test(target))
    return openCommand(io.os, target);
  if (!/^([A-Za-z]:)?[/\\]/.test(target))
    return { ok: false, why: "relative" };
  const stat = await io.stat(target).catch(() => null);
  if (stat === null)
    return { ok: false, why: "missing" };
  if (io.os !== "darwin")
    return openCommand(io.os, target);
  const plan = await macArgv(io, { path: target, chosen: chosenEditor(req.setting), isDir: stat.kind === "dir" });
  if ("refused" in plan)
    return { ok: false, why: "refused", note: noteOf$1("refused") };
  return { argv: plan.argv, init: { timeoutMs: OPEN_MS }, ..."isShownOnly" in plan ? { isShownOnly: true } : {} };
}
async function openPath(io, req) {
  const cmd = await openArgv(io, req);
  if ("ok" in cmd)
    return cmd;
  try {
    const run = await io.run(cmd.argv, cmd.init);
    if (run.exitCode === 0)
      return cmd.isShownOnly ? { ok: false, why: "shown", note: noteOf$1("shown") } : { ok: true };
    const detail = run.stderr.trim().split(`
`)[0] ?? "";
    return { ok: false, why: "failed", exitCode: run.exitCode, ...detail === "" ? {} : { detail } };
  } catch (error) {
    return { ok: false, why: "failed", detail: error instanceof Error ? error.message : String(error) };
  }
}
function opensWith(path, editor) {
  if (isBundle(path))
    return "Finder";
  const kind = openerKind(path);
  if (kind === "picture")
    return "Preview";
  if (kind === "media")
    return "QuickTime Player";
  if (kind === "archive")
    return "Finder";
  return kind === "editor" ? editor ?? null : null;
}

const UNAME_MS = 3000;
const APPEARANCE_MS = 2000;
const FONT_MS = 5000;
const VERSION_MS = 3000;
const HERDR_POINTER = 9001;
const MAJOR = 1e6;
const MINOR = 1000;
const FONT_SCRIPT = 'if command -v fc-list >/dev/null 2>&1; then f=$(fc-list ":charset=$1" file | grep -vi lastresort | head -n1 | cut -d: -f1); fi; ' + '[ -n "$f" ] || for g in "$HOME"/Library/Fonts/*Nerd* /Library/Fonts/*Nerd*; do [ -f "$g" ] && LC_ALL=C grep -aqE "Nerd Fonts ([3-9]|[1-9][0-9]+)\\." "$g" && { f=$g; break; }; done; ' + '[ -n "$f" ] || { echo missing; exit 0; }; m=$(stat -c %Z "$f" 2>/dev/null || stat -f %c "$f"); p=$PPID; ' + 'while [ -n "$p" ] && [ "$p" -gt 1 ]; do c=$(ps -o comm= -p "$p" 2>/dev/null); c=$(basename "$c" 2>/dev/null | tr -d " "); case "$c" in ' + "ghostty|kitty|alacritty|Alacritty|foot|footclient|wezterm-gui|konsole|gnome-terminal-|xterm|urxvt|st|Terminal|iTerm2) " + `e=$(ps -o etime= -p "$p" 2>/dev/null | awk -F'[-:]' '{n=NF; s=$n+60*$(n-1); if (n>2) s+=3600*$(n-2); if (n>3) s+=86400*$(n-3); print s}'); [ -n "$e" ] && [ $(( $(date +%s) - e )) -lt "$m" ] && echo stale || echo ok; exit 0;; esac; ` + 'p=$(ps -o ppid= -p "$p" 2>/dev/null | tr -d " "); done; echo ok';
let platform = null;
function osName(h) {
  platform ??= (async () => {
    if (await h.osEnv() === "Windows_NT")
      return "win32";
    try {
      return (await h.run(["uname", "-s"], { timeoutMs: UNAME_MS })).stdout.trim() === "Darwin" ? "darwin" : "linux";
    } catch {
      return "linux";
    }
  })();
  return platform;
}
async function macDark(h) {
  const mac = await h.run(["defaults", "read", "-g", "AppleInterfaceStyle"], { timeoutMs: APPEARANCE_MS });
  if (mac.exitCode === 0)
    return mac.stdout.trim() === "Dark";
  return /does not exist/.test(mac.stderr) ? false : undefined;
}
async function systemDark(h) {
  const os = await osName(h);
  try {
    if (os === "darwin")
      return await macDark(h);
    if (os !== "linux")
      return;
    const gnome = await h.run(["gsettings", "get", "org.gnome.desktop.interface", "color-scheme"], { timeoutMs: APPEARANCE_MS });
    return gnome.exitCode === 0 ? gnome.stdout.includes("dark") : undefined;
  } catch {
    return;
  }
}
async function fontState(h, charset) {
  try {
    const out = (await h.run(["sh", "-c", FONT_SCRIPT, "sh", charset], { timeoutMs: FONT_MS })).stdout.trim();
    return out === "stale" || out === "missing" ? out : "ok";
  } catch {
    return "missing";
  }
}
async function finePointerOk(h) {
  if (!await h.herdrEnv())
    return true;
  try {
    const out = (await h.run([await h.herdrBin() || "herdr", "--version"], { timeoutMs: VERSION_MS })).stdout;
    const [major = 0, minor = 0, fix = 0] = (/(\d+)\.(\d+)\.(\d+)/.exec(out) ?? []).slice(1).map(Number);
    return major * MAJOR + minor * MINOR + fix >= HERDR_POINTER;
  } catch {
    return false;
  }
}
async function openFile(h, path) {
  const io = { os: await osName(h), run: h.run, stat: (p) => h.stat(p), home: await h.homeEnv() ?? undefined };
  const done = await openPath(io, { target: path, setting: await h.openWithEnv() });
  if (done.ok)
    return;
  if (done.why === "missing")
    h.toast(words().fileGone(path));
  else if (done.note !== undefined)
    h.toast(done.note);
  else {
    const why = done.detail ?? (done.exitCode === undefined ? "" : words().exitCode(done.exitCode));
    h.toast(why === "" ? words().notOpened(path) : `${words().notOpened(path)}: ${why}`);
  }
}

const PRUNE = [".git", "node_modules", "target", ".venv", "__pycache__", "dist", ".next"];
const HOME_PRUNE = ["Library", "AppData", ".Trash"];
const FIND_MS = 8000;
const TOUCH_MS = 3000;
const MS_PER_S = 1000;
const IGNORED_LIMIT = 40;
const STAT_LIMIT = 4000;
let markId = 0;
function broad(root) {
  return root === mem.home || root === "/" || /^[A-Za-z]:\/$/.test(root);
}
function rootOfDisk(root) {
  return root === "/" || /^[A-Za-z]:\/$/.test(root);
}
function pruneArgs(root, ignored = []) {
  const names = broad(root) ? [...PRUNE, ...HOME_PRUNE] : PRUNE;
  return ["(", ...names.flatMap((name, i) => i === 0 ? ["-name", name] : ["-o", "-name", name]), ...ignored.flatMap((p) => ["-o", "-path", p]), ")", "-prune", "-o"];
}
async function newer(h, paths, sinceMs) {
  const stats = await Promise.all(paths.map(async (p) => {
    try {
      return (await h.stat(p)).mtimeMs > sinceMs ? p : "";
    } catch {
      return "";
    }
  }));
  return stats.filter(Boolean);
}
async function changedSince(h, scan) {
  const { root, since, depth = 0, ignored = [] } = scan;
  if (rootOfDisk(root))
    return [];
  const test = since.mark ? ["-newer", since.mark] : ["-newermt", `@${(since.ms / MS_PER_S).toFixed(3)}`];
  const prune = pruneArgs(root, ignored.filter((p) => inside(root, p)).slice(0, IGNORED_LIMIT));
  try {
    const run = await h.run(["find", "-H", root, "-xdev", ...depth ? ["-maxdepth", String(depth)] : [], ...prune, ...test, "-print0"], { timeoutMs: FIND_MS });
    return run.stdout.split("\x00").filter((p) => p && p !== root);
  } catch {
    return [];
  }
}
async function changedInRepo(h, scan, before) {
  const { root, since } = scan;
  if (mem.dirty.root !== root)
    return { hits: since.os === "win32" ? [] : await changedSince(h, { root, since, depth: 0, ignored: scan.ignored ?? [] }), gone: [] };
  const entries = Object.entries(mem.dirty.files);
  const gone = entries.filter(([p, c]) => c === "del" && before[p] !== "del").map(([p]) => p);
  const live = entries.filter(([, c]) => c !== "del").map(([p]) => p);
  return { hits: await newer(h, live.slice(0, STAT_LIMIT), since.ms), gone };
}
async function sinceNow(h, writes) {
  const ms = await h.now();
  const os = await osName(h);
  if (os !== "darwin" || !writes)
    return { ms, mark: "", os };
  const mark = `${(await h.tmpdir() || "/tmp").replace(/\/+$/, "")}/filetree-${await h.sessionId()}-${++markId}.mark`;
  try {
    await h.run(["touch", mark], { timeoutMs: TOUCH_MS });
    return { ms, mark, os };
  } catch {
    return { ms, mark: "", os };
  }
}

const SEARCH_REVEAL_LIMIT = 60;
const JUMP_LIMIT = 10;
const LIST_MS = 1e4;
const WALK_LIMIT = 20000;
const DISK_DEPTH = 3;
const DEPTH = 6;
function dropIndex() {
  mem.searchIndex = null;
}
async function walk(h, root, at) {
  const out = [];
  let level = [root];
  for (let d = 0;d < at.depth && level.length && out.length < at.limit; d++) {
    const next = [];
    for (const dir of level) {
      for (const n of await list(h, dir) ?? []) {
        if (n.kind === "dir") {
          if (!PRUNE.includes(n.name))
            next.push(n.id);
        } else
          out.push(n.id);
      }
      if (out.length >= at.limit)
        break;
    }
    level = next;
  }
  return out;
}
async function listAll(h, t) {
  const depth = rootOfDisk(t.root) ? DISK_DEPTH : DEPTH;
  try {
    if (!t.top && await osName(h) === "win32")
      return await walk(h, t.root, { depth, limit: WALK_LIMIT });
    const run = t.top ? await git(h, t.root, { args: ["ls-files", "-co", "--exclude-standard", "-z"], timeoutMs: LIST_MS }) : await h.run(["find", "-H", t.root, "-xdev", "-maxdepth", String(depth), ...pruneArgs(t.root), "-type", "f", "-print0"], { timeoutMs: LIST_MS });
    if (t.top && run.exitCode !== 0)
      return null;
    const paths = run.stdout.split("\x00").filter(Boolean);
    if (run.isStdoutTruncated)
      paths.pop();
    return paths.map((p) => isAbsolute(p) ? p : join(t.root, p));
  } catch {
    return null;
  }
}
function indexPaths(h, t) {
  if (mem.searchIndex?.root !== t.root) {
    const index = {
      root: t.root,
      paths: listAll(h, t).then((paths) => {
        if (paths === null && mem.searchIndex === index)
          mem.searchIndex = null;
        return paths ?? [];
      })
    };
    mem.searchIndex = index;
  }
  return mem.searchIndex.paths;
}
async function search(h, query) {
  if (!(await h.tree()).query.trim())
    mem.searchIndex = null;
  await patch(h, () => ({ query }));
  const q = query.trim().toLowerCase();
  if (!q)
    return [];
  const t = await h.tree();
  const all = (await indexPaths(h, t)).filter((p) => relative(t.root, p).toLowerCase().includes(q));
  const hits = all.slice(0, SEARCH_REVEAL_LIMIT);
  if ((await h.tree()).query !== query)
    return [];
  await patch(h, (cur) => ({ found: { total: all.length, hidden: all.filter((p) => isHiddenPath(cur, p)).length } }));
  await revealPaths(h, hits);
  const shown = await h.tree();
  const ids = new Set(shown.nodes.map((n) => n.id));
  const stale = [...new Set(hits.filter((p) => !ids.has(p)).map(dirname))].filter((d) => inside(shown.root, d));
  if (stale.length)
    await loadDirs(h, stale);
  return hits;
}
async function jump(h, query) {
  const hits = (await search(h, query)).slice(0, JUMP_LIMIT);
  await patch(h, (cur) => {
    const open = new Set(cur.expanded);
    for (const p of hits)
      for (const a of ancestorsOf(p, cur.root))
        open.add(a);
    return { query: "", expanded: [...open], cursor: hits[0] ?? cur.cursor, scroll: null };
  });
}
function isHiddenPath(t, path) {
  const ignored = t.ignored.some((dir) => path === dir || path.startsWith(`${dir}/`));
  return ignored || relative(t.root, path).split("/").some((part) => part.startsWith("."));
}

const MARK = { exact: "", share: "≈", guess: "~" };
const THOUSAND = 1000;
const DECIMAL_BELOW = 100;
const grouped$1 = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, words().thousands);
function short(n) {
  if (n < THOUSAND)
    return String(Math.round(n));
  const k = n / THOUSAND;
  return k < DECIMAL_BELOW ? `${k.toFixed(1).replace(".", words().decimal)}k` : `${Math.round(k)}k`;
}
const costText = (c, isShort = false) => `${MARK[c.kind]}${isShort ? short(c.tokens) : grouped$1(c.tokens)}`;
function turnCost(turn) {
  const all = Object.values(turn.costs ?? {});
  return all.length ? sumOf(all) : null;
}
function rowCost(turn, id) {
  const c = turn.costs?.[id];
  return c ? `${costText(c, true)} ${words().tokUnit}` : "";
}

const EN_VERBS = {
  commit: { running: "saving a new version", done: "new version saved" },
  push: { running: "sending to the shared copy", done: "sent to the shared copy" },
  pull: { running: "bringing in from the shared copy", done: "brought in from the shared copy" },
  fetch: { running: "checking the shared copy", done: "checked the shared copy" },
  checkout: { running: "switching version", done: "switched version" },
  switch: { running: "switching line of work", done: "switched line of work" },
  branch: { running: "starting a line of work", done: "line of work started" },
  merge: { running: "joining lines of work", done: "lines of work joined" },
  rebase: { running: "moving onto the newest code", done: "moved onto the newest code" },
  "cherry-pick": { running: "copying a saved version", done: "saved version copied" },
  stash: { running: "setting changes aside", done: "changes set aside" },
  reset: { running: "going back to a saved version", done: "back at a saved version" },
  restore: { running: "restoring", done: "restored" },
  revert: { running: "undoing a saved version", done: "saved version undone" },
  add: { running: "picking changes to save", done: "picked to save" },
  rm: { running: "removing", done: "removed" },
  mv: { running: "moving", done: "moved" },
  tag: { running: "labelling a version", done: "version labelled" },
  init: { running: "starting version history", done: "version history started" },
  clone: { running: "downloading a copy", done: "copy downloaded" },
  "pr create": { running: "opening a change request", done: "change request opened" },
  "pr merge": { running: "accepting a change request", done: "change request accepted" },
  "pr checkout": { running: "getting a change request", done: "change request here" },
  "pr comment": { running: "commenting on a change request", done: "commented on a change request" },
  "pr review": { running: "reviewing a change request", done: "change request reviewed" },
  "repo clone": { running: "downloading a copy", done: "copy downloaded" },
  "release create": { running: "publishing a release", done: "release published" },
  "issue create": { running: "opening an issue", done: "issue opened" }
};
const TR_VERBS = {
  commit: { running: "yeni sürüm kaydediliyor", done: "yeni sürüm kaydedildi" },
  push: { running: "ortak kopyaya gönderiliyor", done: "ortak kopyaya gönderildi" },
  pull: { running: "ortak kopyadan alınıyor", done: "ortak kopyadan alındı" },
  fetch: { running: "ortak kopyaya bakılıyor", done: "ortak kopyaya bakıldı" },
  checkout: { running: "sürüm değiştiriliyor", done: "sürüm değiştirildi" },
  switch: { running: "çalışma dalı değiştiriliyor", done: "çalışma dalı değiştirildi" },
  branch: { running: "çalışma dalı açılıyor", done: "çalışma dalı açıldı" },
  merge: { running: "çalışma dalları birleştiriliyor", done: "çalışma dalları birleşti" },
  rebase: { running: "en güncel kodun üstüne taşınıyor", done: "en güncel kodun üstüne taşındı" },
  "cherry-pick": { running: "bir kayıt kopyalanıyor", done: "kayıt kopyalandı" },
  stash: { running: "değişiklikler kenara konuyor", done: "değişiklikler kenara kondu" },
  reset: { running: "bir kayda dönülüyor", done: "kayda dönüldü" },
  restore: { running: "geri yükleniyor", done: "geri yüklendi" },
  revert: { running: "bir kayıt geri alınıyor", done: "kayıt geri alındı" },
  add: { running: "kaydedilecekler seçiliyor", done: "kaydetmeye hazır" },
  rm: { running: "siliniyor", done: "silindi" },
  mv: { running: "taşınıyor", done: "taşındı" },
  tag: { running: "sürüm etiketleniyor", done: "sürüm etiketlendi" },
  init: { running: "sürüm geçmişi başlatılıyor", done: "sürüm geçmişi başladı" },
  clone: { running: "kopya indiriliyor", done: "kopya indirildi" },
  "pr create": { running: "değişiklik isteği açılıyor", done: "değişiklik isteği açıldı" },
  "pr merge": { running: "değişiklik isteği kabul ediliyor", done: "değişiklik isteği kabul edildi" },
  "pr checkout": { running: "değişiklik isteği alınıyor", done: "değişiklik isteği alındı" },
  "pr comment": { running: "değişiklik isteğine yorum yazılıyor", done: "değişiklik isteğine yorum yazıldı" },
  "pr review": { running: "değişiklik isteği inceleniyor", done: "değişiklik isteği incelendi" },
  "repo clone": { running: "kopya indiriliyor", done: "kopya indirildi" },
  "release create": { running: "sürüm yayımlanıyor", done: "sürüm yayımlandı" },
  "issue create": { running: "sorun kaydı açılıyor", done: "sorun kaydı açıldı" }
};
const EN$1 = {
  reasons: {
    nothing: "no changes to save",
    identity: "git does not know your name and email yet",
    notRepo: "no version history (git) here",
    conflicts: "clashing changes not settled yet",
    sign: "could not sign the version",
    emptyMessage: "the version has no description",
    locked: "git is busy with another job (index.lock)",
    hook: "a project check stopped it (git hook)"
  },
  committed: "new version saved",
  committedIn: (place) => `new version saved · ${place}`,
  noCommit: (reason) => `not saved: ${reason}`,
  noCommitMade: "no new version saved",
  commitRan: "tried to save a new version",
  failed: (doing) => `Did not work: ${doing}`,
  ran: (doing) => `Ran: ${doing}`
};
const TR$1 = {
  reasons: {
    nothing: "kaydedilecek değişiklik yok",
    identity: "git adını ve e-postanı henüz bilmiyor",
    notRepo: "burada sürüm geçmişi (git) yok",
    conflicts: "çakışan değişiklikler henüz çözülmedi",
    sign: "sürüm imzalanamadı",
    emptyMessage: "kaydın açıklaması boş",
    locked: "git başka bir işle meşgul (index.lock)",
    hook: "bir proje denetimi durdurdu (git hook)"
  },
  committed: "yeni sürüm kaydedildi",
  committedIn: (place) => `yeni sürüm kaydedildi · ${place}`,
  noCommit: (reason) => `kaydedilmedi: ${reason}`,
  noCommitMade: "yeni sürüm kaydedilmedi",
  commitRan: "yeni sürüm kaydetmeyi denedi",
  failed: (doing) => `Olmadı: ${doing}`,
  ran: (doing) => `Çalıştı: ${doing}`
};
const gitWords = () => pick$1({ en: EN$1, tr: TR$1 });
const saidOf = (verb) => pick$1({ en: EN_VERBS, tr: TR_VERBS })[verb] ?? { running: verb, done: verb };

const SHA_SHOWN = 7;
const ASSIGN = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/s;
const UNSURE = /[$`*?]|^~[^/]|^-$/;
const SUBSHELL_HEADS = new Set(["pushd", "popd", "source", ".", "eval", "sh", "bash", "zsh"]);
const REASONS = [
  [/nothing to commit|nothing added to commit|no changes added to commit/i, "nothing"],
  [/please tell me who you are|author identity unknown|empty ident name/i, "identity"],
  [/not a git repository/i, "notRepo"],
  [/unmerged files|fix conflicts|not concluded your merge/i, "conflicts"],
  [/gpg failed|failed to sign/i, "sign"],
  [/empty commit message/i, "emptyMessage"],
  [/index\.lock/i, "locked"],
  [/hook (failed|exited|declined)|pre-commit|commit-msg/i, "hook"]
];
function commitReason(text) {
  const reason = REASONS.find(([pattern]) => pattern.test(text))?.[1];
  return reason === undefined ? "" : gitWords().reasons[reason];
}
function expand(token, vars) {
  return token.replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}|\$([A-Za-z_][A-Za-z0-9_]*)/g, (whole, braced, bare) => vars[braced ?? bare] ?? whole);
}
function step(dir, to, home) {
  if (!to || UNSURE.test(to))
    return null;
  const isRooted = isAbsolute(to) || to === "~" || to.startsWith("~/");
  if (!dir && !isRooted)
    return null;
  return resolve(dir || "/", to, home);
}
function gitDirOf(command, at) {
  const vars = at.home ? { HOME: at.home } : {};
  let dir = at.cwd;
  let first;
  for (const raw of segments(command)) {
    const tokens = raw.map((t) => expand(t, vars));
    const assigns = tokens.map((t) => ASSIGN.exec(t));
    if (assigns.every(Boolean)) {
      for (const m of assigns)
        if (m)
          vars[m[1] ?? ""] = m[2] ?? "";
      continue;
    }
    const words = stripGlobals(tokens);
    const head = words[0]?.split("/").pop() ?? "";
    if (SUBSHELL_HEADS.has(head) || head.startsWith("("))
      return null;
    if (head === "cd")
      dir = dir === null ? null : step(dir, words[1], at.home);
    if (head !== "git")
      continue;
    const run = gitCall(words, dir, at.home);
    if (run.verb === "commit")
      return run.dir;
    if (first === undefined)
      first = run.dir;
  }
  return first ?? null;
}
function gitCall(words, dir, home) {
  let at = dir;
  let i = 1;
  while (i < words.length && (words[i] ?? "").startsWith("-")) {
    if (words[i] === "-C")
      at = at === null ? null : step(at, words[i + 1], home);
    if (words[i] === "-C" || words[i] === "-c")
      i++;
    i++;
  }
  return { verb: words[i] ?? "", dir: at === "" ? null : at };
}
function placeOf(dir, home) {
  if (dir === null)
    return { isHere: !home.isAgent, name: "" };
  if (home.top && inside(home.top, dir))
    return { isHere: true, name: "" };
  return { isHere: false, name: dir.slice(dir.lastIndexOf("/") + 1) || dir };
}
function commitOutcome(f) {
  const w = gitWords();
  if (f.sha)
    return { state: "done", label: f.place ? w.committedIn(f.place) : w.committed, detail: f.sha.slice(0, SHA_SHOWN) };
  const reason = commitReason(f.text);
  if (reason)
    return { state: "failed", label: w.noCommit(reason), detail: "" };
  if (f.isDirKnown || f.hasFailed)
    return { state: "failed", label: w.noCommitMade, detail: "" };
  return { state: "done", label: w.commitRan, detail: "" };
}

const ICON = {
  commit: { nerd: "", plain: "●" },
  push: { nerd: "\uDB81\uDD52", plain: "↑" },
  pull: { nerd: "\uDB81\uDD53", plain: "↓" },
  branch: { nerd: "", plain: "⑂" },
  merge: { nerd: "", plain: "⑃" },
  pr: { nerd: "", plain: "⇄" },
  github: { nerd: "", plain: "◎" },
  stash: { nerd: "\uDB80\uDDBC", plain: "≡" },
  undo: { nerd: "\uDB81\uDD4C", plain: "↶" },
  tag: { nerd: "", plain: "⌖" },
  git: { nerd: "", plain: "±" }
};
const TONES = {
  orange: { bright: ["#f97316", "#fb923c", "#fdba74", "#ffedd5"], dim: ["#8a4316", "#a3562a", "#bd7444", "#d29267"], solid: "#f97316" },
  green: { bright: ["#22c55e", "#4ade80", "#86efac", "#dcfce7"], dim: ["#14532d", "#166534", "#2f7a47", "#4f9a66"], solid: "#4ade80" },
  teal: { bright: ["#14b8a6", "#2dd4bf", "#5eead4", "#ccfbf1"], dim: ["#0f5e57", "#16786f", "#2a9488", "#4fb3a8"], solid: "#2dd4bf" },
  blue: { bright: ["#3b82f6", "#60a5fa", "#93c5fd", "#dbeafe"], dim: ["#1e3a8a", "#1d4ed8", "#3b6fd1", "#6b93dc"], solid: "#60a5fa" },
  iris: { bright: ["#a855f7", "#c084fc", "#d8b4fe", "#f3e8ff"], dim: ["#581c87", "#6b21a8", "#8b47c4", "#a874d6"], solid: "#c084fc" },
  purple: { bright: ["#a855f7", "#c084fc", "#d8b4fe", "#f3e8ff"], dim: ["#581c87", "#6b21a8", "#8b47c4", "#a874d6"], solid: "#c084fc" },
  cyan: { bright: ["#06b6d4", "#22d3ee", "#67e8f9", "#cffafe"], dim: ["#155e75", "#0e7490", "#2b8ea3", "#5aa9b8"], solid: "#22d3ee" },
  red: { bright: ["#ef4444", "#f87171", "#fca5a5", "#fee2e2"], dim: ["#7f1d1d", "#991b1b", "#b54040", "#c96a6a"], solid: "#f87171" }
};
const GIT_VERBS = {
  commit: { verb: "commit", tone: "green", icon: ICON.commit },
  push: { verb: "push", tone: "teal", icon: ICON.push },
  pull: { verb: "pull", tone: "blue", icon: ICON.pull },
  fetch: { verb: "fetch", tone: "blue", icon: ICON.pull },
  checkout: { verb: "checkout", tone: "blue", icon: ICON.branch },
  switch: { verb: "switch", tone: "blue", icon: ICON.branch },
  branch: { verb: "branch", tone: "blue", icon: ICON.branch },
  merge: { verb: "merge", tone: "iris", icon: ICON.merge },
  rebase: { verb: "rebase", tone: "iris", icon: ICON.merge },
  "cherry-pick": { verb: "cherry-pick", tone: "iris", icon: ICON.merge },
  stash: { verb: "stash", tone: "orange", icon: ICON.stash },
  reset: { verb: "reset", tone: "red", icon: ICON.undo },
  restore: { verb: "restore", tone: "red", icon: ICON.undo },
  revert: { verb: "revert", tone: "red", icon: ICON.undo },
  add: { verb: "add", tone: "green", icon: ICON.git },
  rm: { verb: "rm", tone: "red", icon: ICON.git },
  mv: { verb: "mv", tone: "orange", icon: ICON.git },
  tag: { verb: "tag", tone: "iris", icon: ICON.tag },
  init: { verb: "init", tone: "green", icon: ICON.git, init: true },
  clone: { verb: "clone", tone: "blue", icon: ICON.pull, init: true }
};
const GH_VERBS = {
  "pr create": { verb: "pr create", tone: "iris", icon: ICON.pr },
  "pr merge": { verb: "pr merge", tone: "iris", icon: ICON.merge },
  "pr checkout": { verb: "pr checkout", tone: "blue", icon: ICON.pr },
  "pr comment": { verb: "pr comment", tone: "iris", icon: ICON.pr },
  "pr review": { verb: "pr review", tone: "iris", icon: ICON.pr },
  "repo clone": { verb: "repo clone", tone: "blue", icon: ICON.github, init: true },
  "release create": { verb: "release create", tone: "iris", icon: ICON.tag },
  "issue create": { verb: "issue create", tone: "iris", icon: ICON.github }
};
const READ_ONLY_GIT = new Set(["status", "log", "diff", "show", "blame", "rev-parse", "ls-files", "grep", "describe", "config", "remote", "reflog", "shortlog", "help", "version", "check-ignore"]);
function gitVerb(tokens) {
  let i = 1;
  while (i < tokens.length && (tokens[i] ?? "").startsWith("-")) {
    if (tokens[i] === "-C" || tokens[i] === "-c")
      i++;
    i++;
  }
  return i;
}
function gitReadOnly(verb, rest) {
  if (!verb || READ_ONLY_GIT.has(verb))
    return true;
  if (verb === "stash")
    return ["list", "show"].includes(rest[0] ?? "");
  if (verb === "branch")
    return rest.every((t) => t.startsWith("-"));
  if (verb === "tag")
    return rest.length === 0 || rest.some((t) => /^(-l|--list|-n\d*|--contains|--points-at|--merged|--no-merged|-v|--verify)$/.test(t));
  return false;
}
function chainOf(command) {
  const seps = [];
  const size = segments(command, seps).length;
  return { size, and: seps.every((s) => s === "&&") };
}
function gitActions(command) {
  const out = [];
  for (const raw of segments(command)) {
    const tokens = stripGlobals(raw);
    const head = tokens[0]?.split("/").pop();
    if (head === "git") {
      const i = gitVerb(tokens);
      const verb = tokens[i] ?? "";
      const rest = tokens.slice(i + 1);
      if (gitReadOnly(verb, rest))
        continue;
      const spec = verb === "checkout" && rest.includes("--") ? GIT_VERBS.restore : GIT_VERBS[verb];
      if (spec)
        out.push({ kind: `git ${verb}`, ...spec, ...saidOf(spec.verb) });
    } else if (head === "gh") {
      const pair = `${tokens[1] ?? ""} ${tokens[2] ?? ""}`;
      const spec = GH_VERBS[pair];
      if (spec)
        out.push({ kind: `gh ${pair}`, ...spec, ...saidOf(spec.verb) });
    }
  }
  return out;
}
const BRANCH_ICON = ICON.branch;
const READERS = new Set(["rg", "grep", "egrep", "fgrep", "find", "fd", "fdfind", "cat", "head", "tail", "bat", "less", "more", "ls", "eza", "tree", "wc", "sed", "awk", "jq"]);
const PATTERN_FIRST = new Set(["rg", "grep", "egrep", "fgrep", "sed", "awk", "jq"]);
const OUTPUT_PATHS = new Set(["rg", "grep", "egrep", "fgrep", "find", "fd", "fdfind"]);
const WRITE_FLAGS = /^-(delete|exec|execdir|ok|okdir|fprint\w*|fls|x|X|-exec|-exec-batch)$/;
function readOnly(command) {
  const bare = ` ${command}`.replace(/\d*>&\d/g, " ").replace(/(\d*|&)>>?\s*\/dev\/null/g, " ");
  if (/[^>]>[^>&]|>>/.test(bare))
    return false;
  return segments(command).every((raw) => {
    const tokens = stripGlobals(raw);
    const head = tokens[0]?.split("/").pop() ?? "";
    if (head === "cd" || head === "echo" || head === "printf" || head === "true" || head === "pwd")
      return true;
    if (head === "git") {
      const i = gitVerb(tokens);
      return gitReadOnly(tokens[i] ?? "", tokens.slice(i + 1));
    }
    if (head === "sed")
      return !tokens.some((t) => /^-i/.test(t));
    if (head === "find" || head === "fd" || head === "fdfind")
      return !tokens.some((t) => WRITE_FLAGS.test(t));
    return READERS.has(head);
  });
}
const COUNTED = new Set(["head", "tail"]);
function readTargets(command, at) {
  const { stdout, home = "" } = at;
  let cwd = at.cwd;
  const out = new Set;
  let listsPaths = false;
  for (const raw of segments(command)) {
    const tokens = stripGlobals(raw).map((t) => posix(t.replace(/^["']|["']$/g, "")));
    const head = tokens[0]?.split("/").pop() ?? "";
    if (head === "cd" && tokens[1]) {
      cwd = resolve(cwd, tokens[1], home);
      continue;
    }
    if (!READERS.has(head))
      continue;
    if (head === "sed" && tokens.some((t) => /^-i/.test(t)))
      continue;
    if (OUTPUT_PATHS.has(head))
      listsPaths = true;
    const args = tokens.slice(1);
    let skipPattern = PATTERN_FIRST.has(head) && !args.some((t) => t === "-e" || t === "-f" || t === "--files");
    for (let i = 0;i < args.length; i++) {
      const a = args[i] ?? "";
      if (a.startsWith("-")) {
        if (/^-(e|f|g|t|T|m|A|B|C|-glob|-type|-max-count|name|iname|maxdepth|mindepth)$/.test(a))
          i++;
        else if (COUNTED.has(head) && /^-(n|c)$/.test(a))
          i++;
        continue;
      }
      if (skipPattern) {
        skipPattern = false;
        continue;
      }
      if (/[*?<>|]/.test(a))
        continue;
      out.add(resolve(cwd, a, home));
    }
  }
  if (listsPaths) {
    for (const line of stdout.split(`
`).slice(0, 400)) {
      const path = posix(line).match(drivesOn() ? /^((?:[A-Za-z]:)?[^:\0]+?)(?::\d+[:-]|$|:)/ : /^([^:\0]+?)(?::\d+[:-]|$|:)/)?.[1]?.trim();
      if (path && !path.includes(" "))
        out.add(resolve(cwd, path, home));
    }
  }
  return [...out].slice(0, 60);
}

const textOf = (entry, lang) => entry[lang === "tr" ? 1 : 0];
const own = (table, key) => Object.hasOwn(table, key) ? table[key] : undefined;
function fill(template, x = "") {
  const named = x.trim();
  return template.replace(/\[([^\]]*)\]/g, (_, part) => named ? part : "").replace(/\{x\}/g, named);
}
const READ = ["Reading a file[: {x}]", "Bir dosyayı okuyor[: {x}]", "file"];
const SEARCH = ["Searching inside files[ for “{x}”]", "Dosyaların içinde[ “{x}”] arıyor", "arg"];
const TESTS = ["Running the tests", "Testleri çalıştırıyor"];
const BUILD = ["Building the project", "Projeyi derliyor (çalışır hale getiriyor)"];
const INSTALL = ["Installing the packages the project needs", "Projenin ihtiyaç duyduğu paketleri kuruyor"];
const LINT = ["Checking the code against the style rules", "Kodun yazım kurallarına uyduğunu denetliyor"];
const TYPES = ["Checking the code for type errors", "Kodda tip hatası var mı diye denetliyor"];
const FORMAT = ["Tidying the code’s layout", "Kodun biçimini düzeltiyor"];
const SCRIPT = ["Running a script[: {x}]", "Bir betik (küçük program) çalıştırıyor[: {x}]", "first"];
const SHAPE = ["Tidying a command’s output", "Bir komutun çıktısını düzenliyor"];
const PROCESSES = ["Looking at the running programs", "Çalışan programlara bakıyor"];
const DATABASE = ["Querying the database", "Veritabanını sorguluyor"];
const ARCHIVE = ["Working with an archive file", "Arşiv (sıkıştırılmış) dosyasıyla çalışıyor"];
const VERSION = ["Checking which version is installed", "Kurulu sürüme bakıyor"];
const VENV = ["Making a separate place for the project’s Python packages", "Projenin Python paketleri için ayrı bir ortam oluşturuyor"];
const MACHINE = ["Checking how this computer is doing", "Bu bilgisayarın durumuna bakıyor"];
const SCAN = ["Checking the code for security holes", "Kodda güvenlik açığı arıyor"];
const CLEAN = ["Clearing the old build files", "Eski derleme dosyalarını temizliyor"];
const SERVICE = ["Working with the {x} service", "{x} servisiyle çalışıyor"];
const COMMANDS = {
  cat: READ,
  head: READ,
  tail: READ,
  less: READ,
  more: READ,
  bat: READ,
  grep: SEARCH,
  rg: SEARCH,
  ag: SEARCH,
  ack: SEARCH,
  ls: ["Listing the files in a folder", "Bir klasördeki dosyaları listeliyor"],
  tree: ["Listing the files in a folder", "Bir klasördeki dosyaları listeliyor"],
  find: ["Looking for files", "Dosya arıyor"],
  fd: ["Looking for files", "Dosya arıyor"],
  wc: ["Counting lines", "Satırları sayıyor"],
  diff: ["Comparing two files", "İki dosyayı karşılaştırıyor"],
  sed: ["Reading part of a file[: {x}]", "Bir dosyanın bir bölümünü okuyor[: {x}]", "file"],
  awk: SHAPE,
  sort: SHAPE,
  uniq: SHAPE,
  cut: SHAPE,
  tr: SHAPE,
  xargs: SHAPE,
  tee: SHAPE,
  column: SHAPE,
  jq: ["Reading JSON data", "JSON verisini okuyor"],
  cd: ["Moving to another folder", "Başka bir klasöre geçiyor"],
  pwd: ["Checking which folder it is in", "Hangi klasörde olduğuna bakıyor"],
  mkdir: ["Making a new folder[: {x}]", "Yeni bir klasör oluşturuyor[: {x}]", "file"],
  touch: ["Making an empty file[: {x}]", "Boş bir dosya oluşturuyor[: {x}]", "file"],
  cp: ["Copying files", "Dosya kopyalıyor"],
  mv: ["Moving or renaming files", "Dosya taşıyor ya da adını değiştiriyor"],
  rm: ["Deleting a file[: {x}]", "Dosya siliyor[: {x}]", "file"],
  rmdir: ["Deleting an empty folder", "Boş bir klasörü siliyor"],
  ln: ["Making a shortcut to a file", "Bir dosyaya kısayol oluşturuyor"],
  chmod: ["Changing who may use a file", "Bir dosyanın izinlerini değiştiriyor"],
  chown: ["Changing who owns a file", "Bir dosyanın sahibini değiştiriyor"],
  echo: ["Printing a line of text[: “{x}”]", "Ekrana bir yazı yazdırıyor[: “{x}”]", "arg"],
  printf: ["Printing a line of text[: “{x}”]", "Ekrana bir yazı yazdırıyor[: “{x}”]", "arg"],
  curl: ["Fetching data from the internet[: {x}]", "İnternetten veri alıyor[: {x}]", "host"],
  wget: ["Downloading from the internet[: {x}]", "İnternetten indiriyor[: {x}]", "host"],
  kill: ["Stopping a running program", "Çalışan bir programı durduruyor"],
  pkill: ["Stopping a running program", "Çalışan bir programı durduruyor"],
  killall: ["Stopping a running program", "Çalışan bir programı durduruyor"],
  ps: PROCESSES,
  top: PROCESSES,
  lsof: PROCESSES,
  pgrep: PROCESSES,
  sleep: ["Waiting a moment", "Kısa bir süre bekliyor"],
  open: ["Opening a file or an app", "Bir dosyayı ya da uygulamayı açıyor"],
  which: ["Checking whether a tool is installed", "Bir aracın kurulu olup olmadığına bakıyor"],
  type: ["Checking whether a tool is installed", "Bir aracın kurulu olup olmadığına bakıyor"],
  env: ["Looking at the environment settings", "Ortam ayarlarına bakıyor"],
  printenv: ["Looking at the environment settings", "Ortam ayarlarına bakıyor"],
  date: ["Checking the date and time", "Tarihe ve saate bakıyor"],
  tar: ARCHIVE,
  zip: ARCHIVE,
  unzip: ARCHIVE,
  gzip: ARCHIVE,
  gunzip: ARCHIVE,
  ssh: ["Connecting to another computer", "Başka bir bilgisayara bağlanıyor"],
  scp: ["Copying files to another computer", "Başka bir bilgisayara dosya kopyalıyor"],
  rsync: ["Copying files, only what changed", "Dosyaları kopyalıyor (yalnızca değişenleri)"],
  sqlite3: DATABASE,
  psql: DATABASE,
  mysql: DATABASE,
  du: ["Checking how much disk space is used", "Ne kadar disk alanı kullanıldığına bakıyor"],
  df: ["Checking how much disk space is free", "Ne kadar boş disk alanı olduğuna bakıyor"],
  stat: ["Looking at a file’s details", "Bir dosyanın bilgilerine bakıyor"],
  file: ["Looking at a file’s details", "Bir dosyanın bilgilerine bakıyor"],
  shasum: ["Taking a file’s fingerprint", "Bir dosyanın parmak izini (özetini) alıyor"],
  md5: ["Taking a file’s fingerprint", "Bir dosyanın parmak izini (özetini) alıyor"],
  screencapture: ["Taking a screenshot", "Ekran görüntüsü alıyor"],
  ffmpeg: ["Processing a video or sound file", "Bir video ya da ses dosyasını işliyor"],
  osascript: ["Driving a Mac app with a script", "Bir Mac uygulamasını betikle yönetiyor"],
  tsc: TYPES,
  eslint: LINT,
  biome: LINT,
  ruff: LINT,
  prettier: FORMAT,
  jest: TESTS,
  vitest: TESTS,
  pytest: TESTS,
  mocha: TESTS,
  playwright: TESTS,
  python: SCRIPT,
  python3: SCRIPT,
  node: SCRIPT,
  deno: SCRIPT,
  ruby: SCRIPT,
  perl: SCRIPT,
  bash: SCRIPT,
  sh: SCRIPT,
  zsh: SCRIPT,
  pip: INSTALL,
  pip3: INSTALL,
  poetry: INSTALL,
  pod: INSTALL,
  gem: INSTALL,
  gradle: BUILD,
  gradlew: BUILD,
  venv: VENV,
  "http.server": ["Starting a small web server on this computer", "Bu bilgisayarda küçük bir web sunucusu başlatıyor"],
  uptime: MACHINE,
  sysctl: MACHINE,
  vm_stat: MACHINE,
  memory_pressure: MACHINE,
  sw_vers: MACHINE,
  system_profiler: MACHINE,
  sips: ["Resizing or converting a picture", "Bir resmi boyutlandırıyor ya da dönüştürüyor"],
  ffprobe: ["Looking at a video or sound file’s details", "Bir video ya da ses dosyasının bilgilerine bakıyor"],
  strings: ["Looking at the words inside a file", "Bir dosyanın içindeki yazılara bakıyor"],
  readlink: ["Looking at a file’s details", "Bir dosyanın bilgilerine bakıyor"],
  realpath: ["Looking at a file’s details", "Bir dosyanın bilgilerine bakıyor"],
  paste: SHAPE,
  basename: SHAPE,
  dirname: SHAPE,
  diskutil: ["Looking at the disks", "Disklere bakıyor"],
  gitleaks: SCAN,
  "osv-scanner": SCAN,
  trivy: SCAN,
  semgrep: SCAN,
  kubectl: ["Working with the servers the app runs on", "Uygulamanın çalıştığı sunucularla çalışıyor"],
  supabase: SERVICE,
  vercel: SERVICE,
  wrangler: SERVICE,
  firebase: SERVICE,
  netlify: SERVICE,
  aws: SERVICE,
  gcloud: SERVICE
};
const UNSTAGE = ["Taking back the changes picked for saving", "Kayıt için seçilen değişiklikleri geri çekiyor"];
const DISCARD = ["Putting files back as they were (unsaved edits are lost)", "Dosyaları eski haline döndürüyor (kaydedilmemiş değişiklikler silinir)"];
const GIT = {
  rest: ["Working with the project’s saved history (git)", "Projenin kayıtlı geçmişiyle (git) çalışıyor"],
  sub: {
    status: ["Checking which files have changed", "Hangi dosyaların değiştiğine bakıyor"],
    diff: ["Looking over the changes made", "Yapılan değişiklikleri inceliyor"],
    log: ["Looking at the earlier saved versions", "Daha önce kaydedilmiş sürümlere bakıyor"],
    show: ["Looking at an earlier saved version", "Daha önce kaydedilmiş bir sürüme bakıyor"],
    blame: ["Checking who last changed each line", "Her satırı en son kimin değiştirdiğine bakıyor"],
    add: ["Picking the changes to save", "Kaydedilecek değişiklikleri seçiyor"],
    commit: ["Saving the changes as a new version (commit)", "Değişiklikleri yeni bir sürüm olarak kaydediyor (commit)"],
    push: ["Sending the saved versions to the shared copy (push)", "Kaydedilen sürümleri ortak kopyaya gönderiyor (push)"],
    pull: ["Bringing in what is new in the shared copy", "Ortak kopyadaki yenilikleri alıyor"],
    fetch: ["Checking what is new in the shared copy", "Ortak kopyada ne yeni diye bakıyor"],
    checkout: ["Switching to another line of work (branch)", "Başka bir çalışma dalına (branch) geçiyor"],
    switch: ["Switching to another line of work (branch)", "Başka bir çalışma dalına (branch) geçiyor"],
    branch: ["Looking at the lines of work (branches)", "Çalışma dallarına (branch) bakıyor"],
    merge: ["Joining two lines of work", "İki çalışma dalını birleştiriyor"],
    rebase: ["Moving its saved versions onto the newest code", "Kendi kayıtlarını en güncel kodun üstüne taşıyor"],
    "cherry-pick": ["Copying one saved change onto this branch", "Kaydedilmiş tek bir değişikliği bu dala kopyalıyor"],
    stash: ["Setting unfinished changes aside", "Yarım kalan değişiklikleri kenara koyuyor"],
    reset: UNSTAGE,
    restore: DISCARD,
    revert: ["Undoing an earlier saved version", "Daha önce kaydedilmiş bir sürümü geri alıyor"],
    clean: ["Deleting files that were never saved", "Hiç kaydedilmemiş dosyaları siliyor"],
    clone: ["Downloading a project", "Bir projeyi indiriyor"],
    init: ["Starting to keep this folder’s history", "Bu klasörün geçmişini tutmaya başlıyor"],
    worktree: ["Working with a separate copy of the project", "Projenin ayrı bir çalışma kopyasıyla çalışıyor"],
    tag: ["Naming a saved version", "Kaydedilmiş bir sürüme ad veriyor"],
    remote: ["Looking at where the shared copy lives", "Ortak kopyanın nerede durduğuna bakıyor"],
    mv: ["Moving or renaming files", "Dosya taşıyor ya da adını değiştiriyor"],
    "rev-parse": ["Looking up where the project’s history stands", "Projenin kayıt bilgisine bakıyor"],
    "ls-files": ["Listing the files the project keeps", "Projede kayıtlı dosyaları listeliyor"],
    config: ["Looking at or changing git’s settings", "Git ayarlarına bakıyor ya da onları değiştiriyor"],
    reflog: ["Looking at the record of recent moves", "Son hareketlerin kaydına bakıyor"],
    "ls-remote": ["Checking what the shared copy holds", "Ortak kopyada neler olduğuna bakıyor"],
    "for-each-ref": ["Looking at the lines of work (branches)", "Çalışma dallarına (branch) bakıyor"],
    bisect: ["Hunting for the version that broke something", "Bir şeyi bozan sürümü arıyor"]
  }
};
const GH = {
  rest: ["Working with GitHub", "GitHub ile çalışıyor"],
  sub: {
    pr: ["Looking at the change requests (PRs) on GitHub", "GitHub’daki değişiklik isteklerine (PR) bakıyor"],
    issue: ["Looking at the open notes (issues) on GitHub", "GitHub’daki açık kayıtlara (issue) bakıyor"],
    run: ["Checking GitHub’s automatic checks", "GitHub’daki otomatik kontrollerin sonucuna bakıyor"],
    workflow: ["Checking GitHub’s automatic checks", "GitHub’daki otomatik kontrollerin sonucuna bakıyor"],
    api: ["Asking GitHub for information", "GitHub’dan bilgi alıyor"],
    repo: ["Looking at a project on GitHub", "GitHub’daki bir projeye bakıyor"],
    release: ["Working with a published version on GitHub", "GitHub’da yayımlanmış bir sürümle çalışıyor"],
    auth: ["Checking its sign-in to GitHub", "GitHub oturumuna bakıyor"]
  }
};
const PACKAGE = {
  rest: ["Running one of the project’s own jobs[: {x}]", "Projenin hazır işlerinden birini çalıştırıyor[: {x}]"],
  sub: {
    "": INSTALL,
    install: INSTALL,
    i: INSTALL,
    add: INSTALL,
    ci: INSTALL,
    update: INSTALL,
    upgrade: INSTALL,
    version: ["Raising the package’s version number", "Paketin sürüm numarasını artırıyor"],
    uninstall: ["Removing a package", "Bir paketi kaldırıyor"],
    remove: ["Removing a package", "Bir paketi kaldırıyor"],
    test: TESTS,
    t: TESTS,
    build: BUILD,
    dev: ["Starting the app to try it out", "Uygulamayı denemek için başlatıyor"],
    start: ["Starting the app", "Uygulamayı başlatıyor"],
    serve: ["Starting the app", "Uygulamayı başlatıyor"],
    lint: LINT,
    typecheck: TYPES,
    "type-check": TYPES,
    check: LINT,
    format: FORMAT,
    publish: ["Publishing the package for everyone", "Paketi herkesin kullanımına yayımlıyor"],
    audit: ["Checking the packages for known security holes", "Paketlerde bilinen güvenlik açığı arıyor"],
    outdated: ["Looking for packages with newer versions", "Yeni sürümü çıkmış paketlere bakıyor"],
    ls: ["Looking at the installed packages", "Kurulu paketlere bakıyor"],
    list: ["Looking at the installed packages", "Kurulu paketlere bakıyor"]
  }
};
const DOCKER = {
  rest: ["Working with a container (a boxed-up app)", "Bir kapsayıcıyla (kutulanmış uygulama) çalışıyor"],
  sub: {
    build: ["Packing the app into a container", "Uygulamayı bir kapsayıcıya paketliyor"],
    run: ["Starting a container (a boxed-up app)", "Bir kapsayıcıyı (kutulanmış uygulama) başlatıyor"],
    ps: ["Looking at the running containers", "Çalışan kapsayıcılara bakıyor"],
    logs: ["Reading a container’s log", "Bir kapsayıcının kayıtlarını okuyor"],
    compose: ["Starting or stopping the app’s containers", "Uygulamanın kapsayıcılarını başlatıyor ya da durduruyor"],
    exec: ["Running a command inside a container", "Bir kapsayıcının içinde komut çalıştırıyor"],
    stop: ["Stopping a container", "Bir kapsayıcıyı durduruyor"],
    rm: ["Deleting a container", "Bir kapsayıcıyı siliyor"],
    rmi: ["Deleting a container image", "Bir kapsayıcı kalıbını siliyor"],
    images: ["Looking at the container images", "Kapsayıcı kalıplarına bakıyor"],
    info: ["Checking how Docker is doing", "Docker’ın durumuna bakıyor"]
  }
};
const CLAUDE = {
  rest: ["Running a Claude Code command", "Bir Claude Code komutu çalıştırıyor"],
  sub: {
    test: ["Running the mod’s tests", "Modun testlerini çalıştırıyor"],
    validate: ["Checking that the mod follows the rules", "Modun kurallara uyduğunu denetliyor"],
    install: ["Installing a mod", "Bir mod kuruyor"],
    marketplace: ["Looking at where mods are installed from", "Modların kurulduğu kaynağa bakıyor"]
  }
};
const FLUTTER = {
  rest: ["Running a Flutter command", "Bir Flutter komutu çalıştırıyor"],
  sub: {
    run: ["Starting the app on a phone or simulator", "Uygulamayı telefonda ya da simülatörde başlatıyor"],
    build: BUILD,
    test: TESTS,
    analyze: LINT,
    format: FORMAT,
    pub: INSTALL,
    clean: CLEAN,
    doctor: ["Checking the Flutter setup", "Flutter kurulumunu denetliyor"],
    devices: ["Looking at the phones and simulators it can use", "Kullanabileceği telefonlara ve simülatörlere bakıyor"]
  }
};
const DART = {
  rest: ["Running a Dart command", "Bir Dart komutu çalıştırıyor"],
  sub: {
    format: FORMAT,
    fix: FORMAT,
    analyze: LINT,
    test: TESTS,
    pub: INSTALL,
    compile: BUILD,
    build_runner: ["Generating code from the project’s rules", "Projenin kurallarından kod üretiyor"]
  }
};
const TOOLCHAIN = { rest: BUILD, sub: { test: TESTS, run: SCRIPT, install: INSTALL, fmt: FORMAT, clippy: LINT, vet: LINT } };
const SWIFT = { rest: SCRIPT, sub: { build: BUILD, test: TESTS, run: ["Starting the app", "Uygulamayı başlatıyor"], package: INSTALL } };
const MAKE = {
  rest: ["Running one of the project’s own jobs[: {x}]", "Projenin hazır işlerinden birini çalıştırıyor[: {x}]"],
  sub: { "": BUILD, all: BUILD, build: BUILD, test: TESTS, check: TESTS, lint: LINT, install: INSTALL, clean: CLEAN }
};
const UV = { rest: INSTALL, sub: { run: SCRIPT, venv: VENV, pip: INSTALL, add: INSTALL, sync: INSTALL } };
const XCODE = {
  rest: BUILD,
  sub: { build: BUILD, test: TESTS, clean: CLEAN, archive: ["Packing the app for the App Store", "Uygulamayı App Store için paketliyor"] }
};
const BREW_LOOK = ["Looking at the tools on this Mac", "Bu Mac’teki araçlara bakıyor"];
const BREW_GET = ["Installing or updating a tool on this Mac", "Bu Mac’e bir araç kuruyor ya da güncelliyor"];
const BREW_DROP = ["Removing a tool from this Mac", "Bu Mac’ten bir aracı kaldırıyor"];
const BREW = {
  rest: BREW_GET,
  sub: {
    install: BREW_GET,
    reinstall: BREW_GET,
    upgrade: BREW_GET,
    update: BREW_GET,
    tap: BREW_GET,
    uninstall: BREW_DROP,
    remove: BREW_DROP,
    rm: BREW_DROP,
    list: BREW_LOOK,
    ls: BREW_LOOK,
    info: BREW_LOOK,
    search: BREW_LOOK,
    outdated: BREW_LOOK,
    doctor: BREW_LOOK,
    config: BREW_LOOK,
    "--version": BREW_LOOK,
    services: ["Starting or stopping a service in the background", "Arka planda çalışan bir servisi başlatıyor ya da durduruyor"],
    cleanup: ["Clearing old downloads of tools", "Araçların eski indirmelerini temizliyor"]
  }
};
const FAMILIES = {
  git: GIT,
  gh: GH,
  npm: PACKAGE,
  pnpm: PACKAGE,
  yarn: PACKAGE,
  bun: PACKAGE,
  docker: DOCKER,
  "docker-compose": DOCKER,
  claude: CLAUDE,
  flutter: FLUTTER,
  dart: DART,
  cargo: TOOLCHAIN,
  go: TOOLCHAIN,
  swift: SWIFT,
  make: MAKE,
  brew: BREW,
  uv: UV,
  xcodebuild: XCODE
};

const WRAPPERS = new Set(["sudo", "time", "command", "exec", "nohup", "env", "timeout", "nice", "then", "do", "else", "if", "while", "until", "!"]);
const NO_VALUES = new Set;
const WRAPPER_VALUES = {
  sudo: new Set(["-u", "-g", "-U", "-C", "-h", "-p", "-r", "-t", "-D", "-R", "-T"]),
  env: new Set(["-u", "-C", "-S", "-P"]),
  nice: new Set(["-n"]),
  timeout: new Set(["-s", "-k"]),
  exec: new Set(["-a"])
};
const DURATION = /^\d+(\.\d+)?[smhd]?$/;
const XARGS_VALUES = new Set(["-I", "-n", "-P", "-L", "-s", "-d", "-E"]);
const GIT_VALUES = new Set(["-C", "-c"]);
const base = (path) => path.split("/").filter(Boolean).at(-1) ?? path;
const isFlag = (word) => word.startsWith("-");
const withoutHeredocs = (command) => command.replace(/\\\n/g, " ").replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n(?:[\s\S]*?\n)?\s*\2(?=\s|$)/g, "<< $3");
const isEscaped = (line, i) => {
  let count = 0;
  while (line[i - 1 - count] === "\\")
    count += 1;
  return count % 2 === 1;
};
const isKept = (line, i) => /[$<>=)]\s*$/.test(line.slice(0, i));
const isInKept = (scan) => scan.groups.some((group) => group.isKept);
function isOpenAt(scan, line, i) {
  const ch = line[i] ?? "";
  if (scan.quote === '"' && ch === "(" && line[i - 1] === "$") {
    scan.groups.push({ isKept: true, quote: '"' });
    scan.quote = "";
    return false;
  }
  if (scan.quote !== "") {
    if (ch === scan.quote && (ch === "'" || !isEscaped(line, i)))
      scan.quote = "";
    return false;
  }
  if ((ch === '"' || ch === "'" || ch === "`") && !isEscaped(line, i))
    scan.quote = ch;
  else if (ch === "(" || ch === "{")
    scan.groups.push({ isKept: isKept(line, i) || isInKept(scan), quote: "" });
  else if (ch === ")" || ch === "}")
    scan.quote = scan.groups.pop()?.quote ?? "";
  return scan.quote === "" && !isInKept(scan);
}
function stepsOf(command) {
  const line = withoutHeredocs(command);
  const scan = { quote: "", groups: [] };
  const steps = [[]];
  let word = "";
  const close = (isStepEnd) => {
    steps.at(-1)?.push(word.trim());
    word = "";
    if (isStepEnd)
      steps.push([]);
  };
  for (let i = 0;i < line.length; i += 1) {
    const ch = line[i] ?? "";
    const two = line.slice(i, i + 2);
    if (!isOpenAt(scan, line, i))
      word += ch;
    else if (ch === "\\") {
      word += two;
      i += 1;
    } else if (two === "&&" || two === "||") {
      close(true);
      i += 1;
    } else if (ch === ";" || ch === `
`)
      close(true);
    else if (ch === "|")
      close(false);
    else if (ch === "&" && line[i - 1] !== ">" && line[i + 1] !== ">")
      close(true);
    else
      word += ch;
  }
  close(false);
  return steps.map((pipe) => pipe.filter(Boolean)).filter((pipe) => pipe.length > 0);
}
function rawWordsOf(command) {
  const scan = { quote: "", groups: [] };
  const words = [];
  let word = "";
  for (let i = 0;i < command.length; i += 1) {
    const ch = command[i] ?? "";
    if (!isOpenAt(scan, command, i) || !/\s/.test(ch))
      word += ch;
    else if (word !== "") {
      words.push(word);
      word = "";
    }
  }
  return word === "" ? words : [...words, word];
}
const unquote = (word) => word.replace(/^(['"])([\s\S]*)\1$/, "$2");
const hostOf$1 = (args) => /^[a-z]+:\/\/([^/?#]+)/i.exec(args.find((arg) => arg.includes("://")) ?? "")?.[1] ?? "";
function splitRedirects(words) {
  const kept = [];
  let out = "";
  let input = "";
  for (let i = 0;i < words.length; i += 1) {
    const word = words[i] ?? "";
    const match = /^\d?>>?(.*)$/.exec(word);
    if (match === null || word.includes(">&")) {
      const attached = /^\d?<([^<(&].*)$/.exec(word)?.[1];
      if (/^\d?<$/.test(word))
        input = words[i += 1] ?? "";
      else if (attached !== undefined)
        input = attached;
      else if (!/^\d?[<>](?!\()/.test(word))
        kept.push(word);
      continue;
    }
    const target = match[1] || words[i += 1] || "";
    if (target !== "" && !target.startsWith("/dev/") && !target.startsWith("&"))
      out = target;
  }
  const isXargs = kept.some((word) => base(word) === "xargs");
  if (input !== "" && !input.startsWith("/dev/") && !isXargs)
    kept.push(input);
  return { kept, out };
}
const GLUE = new Set(["", "!", "if", "then", "else", "elif", "do", "while", "until"]);
const ungroup = (word) => {
  const opened = word.replace(/^[({]+/, "");
  return /[({]/.test(opened) ? opened : opened.replace(/[)}]+$/, "");
};
function dropOptions(words, values) {
  while (isFlag(words[0] ?? ""))
    if (values.has(words.shift() ?? ""))
      words.shift();
}
function unwrap(words) {
  while (words.length > 0 && (WRAPPERS.has(words[0] ?? "") || /^\w+\+?=/.test(words[0] ?? ""))) {
    const wrapper = words.shift() ?? "";
    if (wrapper === "command" && /^-[vV]$/.test(words[0] ?? ""))
      words.splice(0, 1, "which");
    if (WRAPPERS.has(wrapper))
      dropOptions(words, own(WRAPPER_VALUES, wrapper) ?? NO_VALUES);
    if ((wrapper === "timeout" || wrapper === "nice") && DURATION.test(words[0] ?? ""))
      words.shift();
  }
}
const EXEC = new Set(["-exec", "-execdir", "-ok", "-okdir"]);
const FOUND = new Set(["{}", "+", ";", "\\;"]);
function realOf$1(name, args) {
  const rest = [...args];
  if (base(name) === "git")
    dropOptions(rest, GIT_VALUES);
  const at = base(name) === "find" ? rest.findIndex((arg) => EXEC.has(arg)) + 1 : 0;
  if (base(name) === "xargs")
    dropOptions(rest, XARGS_VALUES);
  else if (at === 0)
    return { name, args: rest };
  const [run, ...runArgs] = rest.slice(at);
  return run === undefined ? { name, args } : { name: run, args: runArgs.filter((arg) => !FOUND.has(arg)) };
}
const SHELLS = new Set(["bash", "sh", "zsh"]);
const FETCHED = /^[$<]\(\s*((?:curl|wget)\s[^)]*)\)$/;
function inlineOf(call) {
  if (base(call.name) === "eval")
    return call.args.length > 0 ? call.args.join(" ") : null;
  if (!SHELLS.has(base(call.name)))
    return null;
  const at = call.args.findIndex((arg) => /^-[a-z]*c$/.test(arg));
  const script = at >= 0 ? call.args.slice(at + 1).find((arg) => arg !== "--") : call.args[0];
  const fetched = FETCHED.exec(script ?? "")?.[1];
  if (fetched !== undefined)
    return `${fetched} | ${base(call.name)}`;
  return at >= 0 && script !== undefined ? script : null;
}
function callOf(command) {
  const { kept, out } = splitRedirects(rawWordsOf(command));
  const words = kept.map((word) => unquote(ungroup(word)));
  while (words.length > 0 && GLUE.has(words[0] ?? ""))
    words.shift();
  unwrap(words);
  const [first, ...args] = words;
  if (first === undefined && out !== "")
    return { name: "echo", args: [], out: unquote(ungroup(out)) };
  return first === undefined || first.startsWith("#") ? null : { ...realOf$1(first, args), out: unquote(ungroup(out)) };
}

const SHELL = {
  newBranch: ["Starting a new line of work (branch)[: {x}]", "Yeni bir çalışma dalı (branch) açıyor[: {x}]"],
  hardReset: ["Throwing away the changes not saved yet", "Henüz kaydedilmemiş değişiklikleri siliyor"],
  hardResetBack: ["Throwing away the changes not saved yet and the last saved version(s)", "Henüz kaydedilmemiş değişiklikleri ve son kaydedilmiş sürüm(ler)i siliyor"],
  discard: DISCARD,
  unstage: UNSTAGE,
  undoCommit: ["Taking back the last saved version, keeping its changes", "Son kaydı geri alıyor, değişiklikler duruyor"],
  dropStash: ["Throwing away the changes that were set aside", "Kenara konmuş değişiklikleri siliyor"],
  stashBack: ["Bringing back the changes set aside", "Kenara konan değişiklikleri geri getiriyor"],
  stashList: ["Looking at the changes set aside", "Kenara konan değişikliklere bakıyor"],
  deleteBranch: ["Deleting a line of work (branch)[: {x}]", "Bir çalışma dalını (branch) siliyor[: {x}]"],
  renameBranch: ["Renaming a line of work (branch)", "Bir çalışma dalının (branch) adını değiştiriyor"],
  deleteRemoteBranch: ["Deleting a line of work (branch) from the shared copy[: {x}]", "Ortak kopyadan bir çalışma dalını (branch) siliyor[: {x}]"],
  forcePush: ["Overwriting the shared copy with its own versions", "Ortak kopyanın üzerine kendi kayıtlarını yazıyor"],
  deleteTag: ["Deleting a version’s name (tag)[: {x}]", "Bir sürümün adını (tag) siliyor[: {x}]"],
  listTags: ["Looking at the names of saved versions (tags)", "Kaydedilmiş sürümlerin adlarına (tag) bakıyor"],
  cleanDry: ["Looking at which unsaved files would be deleted", "Hangi kaydedilmemiş dosyaların silineceğine bakıyor"],
  gitRm: ["Deleting a file from the project[: {x}]", "Projeden bir dosyayı siliyor[: {x}]"],
  untrack: ["Stopping keeping a file’s history[: {x}]", "Bir dosyanın geçmişini tutmayı bırakıyor[: {x}]"],
  worktreeAdd: ["Making a separate copy of the project to work in", "Çalışmak için projenin ayrı bir kopyasını açıyor"],
  worktreeRemove: ["Deleting a separate copy of the project[: {x}]", "Projenin ayrı bir çalışma kopyasını siliyor[: {x}]"],
  worktreeList: ["Looking at the separate copies of the project", "Projenin ayrı çalışma kopyalarına bakıyor"],
  worktreePrune: ["Forgetting separate copies that are gone", "Artık olmayan çalışma kopyalarının kaydını temizliyor"],
  prCreate: ["Opening a change request (PR) on GitHub", "GitHub’da bir değişiklik isteği (PR) açıyor"],
  prMerge: ["Merging a change request (PR) into the main code", "Bir değişiklik isteğini (PR) ana koda birleştiriyor"],
  prClose: ["Closing a change request (PR)", "Bir değişiklik isteğini (PR) kapatıyor"],
  prReopen: ["Reopening a change request (PR)", "Bir değişiklik isteğini (PR) yeniden açıyor"],
  prComment: ["Writing a comment on a change request (PR)", "Bir değişiklik isteğine (PR) yorum yazıyor"],
  prReview: ["Writing a review of a change request (PR)", "Bir değişiklik isteğine (PR) görüş yazıyor"],
  prApprove: ["Approving a change request (PR)", "Bir değişiklik isteğini (PR) onaylıyor"],
  prRequestChanges: ["Asking for changes to a change request (PR)", "Bir değişiklik isteğinden (PR) düzeltme istiyor"],
  prEdit: ["Changing a change request’s (PR’s) details", "Bir değişiklik isteğinin (PR) bilgilerini değiştiriyor"],
  prCheckout: ["Switching to a change request’s (PR’s) code", "Bir değişiklik isteğinin (PR) koduna geçiyor"],
  prChecks: ["Checking a change request’s (PR’s) automatic checks", "Bir değişiklik isteğinin (PR) otomatik kontrollerine bakıyor"],
  prDiff: ["Looking over a change request’s (PR’s) changes", "Bir değişiklik isteğindeki (PR) değişiklikleri inceliyor"],
  prReady: ["Marking a change request (PR) ready for review", "Bir değişiklik isteğini (PR) incelemeye hazır diye işaretliyor"],
  issueCreate: ["Opening a new note (issue) on GitHub", "GitHub’da yeni bir kayıt (issue) açıyor"],
  issueClose: ["Closing a note (issue) on GitHub", "GitHub’daki bir kaydı (issue) kapatıyor"],
  issueComment: ["Writing a comment on a note (issue)", "Bir kayda (issue) yorum yazıyor"],
  runWatch: ["Waiting for GitHub’s automatic checks to finish", "GitHub’daki otomatik kontrollerin bitmesini bekliyor"],
  runRerun: ["Starting GitHub’s automatic checks again", "GitHub’daki otomatik kontrolleri yeniden başlatıyor"],
  releaseCreate: ["Publishing a new version on GitHub", "GitHub’da yeni bir sürüm yayımlıyor"],
  releaseDelete: ["Deleting a published version on GitHub", "GitHub’da yayımlanmış bir sürümü siliyor"],
  repoCreate: ["Making a new project on GitHub", "GitHub’da yeni bir proje oluşturuyor"],
  repoDelete: ["Deleting a project on GitHub", "GitHub’daki bir projeyi siliyor"],
  repoClone: ["Downloading a project", "Bir projeyi indiriyor"],
  apiChange: ["Changing something on GitHub", "GitHub’da bir şeyi değiştiriyor"],
  apiDelete: ["Deleting something on GitHub", "GitHub’da bir şeyi siliyor"],
  dockerPrune: ["Deleting the containers and images not in use", "Kullanılmayan kapsayıcıları ve kalıpları siliyor"],
  remoteSet: ["Setting where the shared copy lives", "Ortak kopyanın adresini ayarlıyor"],
  remoteDrop: ["Forgetting where a shared copy lives", "Bir ortak kopyanın adresini kaldırıyor"],
  abortMerge: ["Calling off the merge or rebase it had started", "Yarım kalan birleştirme ya da taşıma işini geri alıyor"],
  continueMerge: ["Carrying on with the merge or rebase it had started", "Yarım kalan birleştirme ya da taşıma işine devam ediyor"],
  ghWork: ["Working with GitHub", "GitHub ile çalışıyor"],
  claudeInstall: ["Installing or updating Claude Code itself", "Claude Code’un kendisini kuruyor ya da güncelliyor"],
  localFetch: ["Asking a program on this computer[: {x}]", "Bu bilgisayardaki bir programa soruyor[: {x}]"],
  runFetched: ["Running a script downloaded from the internet[: {x}]", "İnternetten indirdiği bir betiği çalıştırıyor[: {x}]"],
  deleteFolder: ["Deleting a folder and everything in it[: {x}]", "Bir klasörü içindekilerle birlikte siliyor[: {x}]"],
  findDelete: ["Finding files and deleting them", "Dosyaları bulup siliyor"],
  editInPlace: ["Changing a file by a rule[: {x}]", "Bir dosyayı kurala göre değiştiriyor[: {x}]"],
  writeFile: ["Writing into a file[: {x}]", "Bir dosyaya yazıyor[: {x}]"],
  inlineScript: ["Running a short script it just wrote", "O an yazdığı kısa bir betiği çalıştırıyor"],
  ownScript: ["Running the project’s own script[: {x}]", "Projenin kendi betiğini çalıştırıyor[: {x}]"],
  fetchedTool: ["Running the “{x}” tool", "“{x}” aracını çalıştırıyor"],
  unknown: ["Running the “{x}” command", "“{x}” komutunu çalıştırıyor"],
  any: ["Running a terminal command", "Bir terminal komutu çalıştırıyor"],
  then: [", then ", ", sonra "],
  more: [" (+{x} more)", " (+{x} adım daha)"]
};
const GIT_ACTS = {
  "stash pop": ["stashBack", "save"],
  "stash apply": ["stashBack", "save"],
  "stash drop": ["dropStash", "delete"],
  "stash clear": ["dropStash", "delete"],
  "stash list": ["stashList", "read"],
  "stash show": ["stashList", "read"],
  "remote add": ["remoteSet", "save"],
  "remote set-url": ["remoteSet", "save"],
  "remote remove": ["remoteDrop", "save"],
  "remote rm": ["remoteDrop", "save"],
  "worktree add": ["worktreeAdd", "save"],
  "worktree remove": ["worktreeRemove", "delete"],
  "worktree list": ["worktreeList", "read"],
  "worktree prune": ["worktreePrune", "save"]
};
const GH_ACTS = {
  "pr create": ["prCreate", "github"],
  "pr merge": ["prMerge", "github"],
  "pr close": ["prClose", "github"],
  "pr reopen": ["prReopen", "github"],
  "pr comment": ["prComment", "github"],
  "pr review": ["prReview", "github"],
  "pr edit": ["prEdit", "github"],
  "pr checkout": ["prCheckout", "github"],
  "pr checks": ["prChecks", "github"],
  "pr diff": ["prDiff", "github"],
  "pr ready": ["prReady", "github"],
  "issue create": ["issueCreate", "github"],
  "issue close": ["issueClose", "github"],
  "issue comment": ["issueComment", "github"],
  "run watch": ["runWatch", "github"],
  "run rerun": ["runRerun", "github"],
  "release create": ["releaseCreate", "github"],
  "release delete": ["releaseDelete", "delete"],
  "repo create": ["repoCreate", "github"],
  "repo delete": ["repoDelete", "delete"],
  "repo clone": ["repoClone", "github"]
};
const STOPPED = new Set(["merge", "rebase", "cherry-pick", "revert", "am"]);
const GH_NOUNS = new Set(["pr", "issue", "run", "workflow", "release", "repo"]);
const GH_LOOKS = new Set(["", "list", "view", "status", "checks", "diff"]);
const WRITERS = new Set(["echo", "printf", "cat", "tee"]);
const LOCAL = /^(?:https?:\/\/)?((?:localhost|127(?:\.\d+){3}|0\.0\.0\.0|\[::1\])(?::\d+)?)(?:[/?#]|$)/i;
const lookOf = (args) => ({
  verb: args[0] ?? "",
  plain: args.filter((arg) => arg !== "" && !isFlag(arg)),
  has: (...flags) => args.some((arg) => flags.includes(arg)),
  letter: (letter) => args.some((arg) => /^-[a-zA-Z]+$/.test(arg) && arg.includes(letter))
});
const fileOf$1 = (plain) => base(plain.filter((arg) => !/^\d+$/.test(arg)).at(-1) ?? "");
function gitSpecial({ verb, plain, has, letter }) {
  const act = own(GIT_ACTS, `${verb} ${plain[1] ?? ""}`);
  if (act !== undefined)
    return { say: act[0], kind: act[1], x: base(plain[2] ?? "") };
  if ((verb === "checkout" || verb === "switch") && has("-b", "-B", "-c", "-C"))
    return { say: "newBranch", kind: "save", x: plain[1] ?? "" };
  if (STOPPED.has(verb) && has("--abort", "--quit"))
    return { say: "abortMerge", kind: "save" };
  if (STOPPED.has(verb) && has("--continue", "--skip"))
    return { say: "continueMerge", kind: "save" };
  const isBack = plain[1] !== undefined && plain[1] !== "HEAD";
  if (verb === "reset" && has("--hard", "--merge", "--keep"))
    return { say: isBack ? "hardResetBack" : "hardReset", kind: "delete" };
  if (verb === "reset" && (has("--soft") || plain.some((arg) => /^HEAD[~^]/.test(arg))))
    return { say: "undoCommit", kind: "save" };
  if (verb === "checkout" && has("--", ".", "-f", "--force") || verb === "restore" && !has("--staged", "-S"))
    return { say: "discard", kind: "delete" };
  if (verb === "restore")
    return { say: "unstage", kind: "save" };
  if (verb === "clean")
    return has("--dry-run") || letter("n") ? { say: "cleanDry", kind: "read" } : { kind: "delete" };
  if (verb === "branch" && (has("--delete") || letter("d") || letter("D")))
    return { say: "deleteBranch", kind: "delete", x: plain[1] ?? "" };
  if (verb === "branch" && (has("--move") || letter("m") || letter("M")))
    return { say: "renameBranch", kind: "save" };
  if (verb === "push" && (has("--delete", "-d") || plain.slice(2).some((arg) => arg.startsWith(":"))))
    return { say: "deleteRemoteBranch", kind: "delete", x: (plain.at(-1) ?? "").replace(/^:/, "") };
  if (verb === "push" && (has("--force", "--force-with-lease") || letter("f")))
    return { say: "forcePush", kind: "save" };
  if (verb === "tag" && has("-d", "--delete"))
    return { say: "deleteTag", kind: "delete", x: plain[1] ?? "" };
  if (verb === "tag" && (plain.length === 1 || has("-l", "--list")))
    return { say: "listTags", kind: "read" };
  if (verb === "rm" && has("--cached"))
    return { say: "untrack", kind: "save", x: fileOf$1(plain.slice(1)) };
  return verb === "rm" ? { say: "gitRm", kind: "delete", x: fileOf$1(plain.slice(1)) } : null;
}
function apiSpecial(args) {
  const line = args.join(" ");
  const sends = /(^|\s)(-f|-F|--field|--raw-field|--input)(\s|=)/.test(line) ? "POST" : "GET";
  const method = (/(^|\s)(-X\s*|--method[=\s])(\w+)/.exec(line)?.[3] ?? sends).toUpperCase();
  if (method === "DELETE")
    return { say: "apiDelete", kind: "delete" };
  return method === "GET" ? null : { say: "apiChange", kind: "github" };
}
function ghSpecial(look, args) {
  const isReview = look.verb === "pr" && look.plain[1] === "review";
  if (isReview && look.has("--approve", "-a"))
    return { say: "prApprove", kind: "github" };
  if (isReview && look.has("--request-changes", "-r"))
    return { say: "prRequestChanges", kind: "github" };
  if (look.verb === "api")
    return apiSpecial(args);
  const act = own(GH_ACTS, `${look.verb} ${look.plain[1] ?? ""}`);
  if (act !== undefined)
    return { say: act[0], kind: act[1] };
  return GH_NOUNS.has(look.verb) && !GH_LOOKS.has(look.plain[1] ?? "") ? { say: "ghWork", kind: "github" } : null;
}
function specialOf(call) {
  const name = base(call.name);
  const look = lookOf(call.args);
  if (call.fetched !== undefined)
    return { say: "runFetched", kind: "run", x: call.fetched };
  const local = name === "curl" || name === "wget" ? call.args.map((arg) => LOCAL.exec(arg)?.[1]).find(Boolean) : undefined;
  if (local !== undefined)
    return { say: "localFetch", kind: "read", x: local };
  if (name === "git")
    return gitSpecial(look);
  if (name === "gh")
    return ghSpecial(look, call.args);
  if (name === "claude" && (look.verb === "install" || look.verb === "update"))
    return { say: "claudeInstall", kind: "install" };
  if (name === "rm" && (look.letter("r") || look.letter("R") || look.has("--recursive")))
    return { say: "deleteFolder", kind: "delete", x: fileOf$1(look.plain) };
  if (name === "docker" && look.plain.includes("prune"))
    return { say: "dockerPrune", kind: "delete" };
  if (name === "docker" && (look.verb === "rm" || look.verb === "rmi"))
    return { kind: "delete" };
  if (name === "find" && look.has("-delete"))
    return { say: "findDelete", kind: "delete" };
  if (name === "sed" && call.args.some((arg) => arg === "--in-place" || arg.startsWith("-i")))
    return { say: "editInPlace", kind: "edit", x: look.plain.length > 1 ? fileOf$1(look.plain) : "" };
  return call.out !== "" && WRITERS.has(name) ? { say: "writeFile", kind: "edit", x: base(call.out) } : null;
}

const LOOKS = new Set(["cat", "head", "tail", "less", "ls", "wc", "stat", "file", "tree", "du", "which", "pwd", "echo", "diff"]);
const SEARCHES = new Set(["grep", "rg", "find", "fd", "ag"]);
const GIT_LOOKS = new Set(["status", "log", "diff", "show", "branch", "ls-files", "remote", "blame", "worktree", "rev-parse", "fetch", "reflog", "config", "ls-remote", "for-each-ref"]);
const INSTALLERS = new Set(["npm", "pnpm", "yarn", "bun", "pip", "pip3", "uv", "brew", "cargo", "gem", "apt", "apt-get", "flutter", "dart", "claude"]);
const INSTALL_VERBS = new Set(["install", "add", "i", "ci", "get", "upgrade", "update", "reinstall", "uninstall", "remove", "rm"]);
const CHECK_WORD = /^(tests?|check|validate|lint|tsc|jest|vitest|pytest|typecheck|analyze)$/;
const WEIGHT = ["wait", "read", "search", "run", "edit", "web", "test", "install", "github", "save", "delete"];
function commandKind(call) {
  const special = specialOf(call);
  if (special !== null)
    return special.kind;
  const name = base(call.name);
  const verb = call.args.find((arg) => !arg.startsWith("-")) ?? "";
  if (name === "sleep")
    return "wait";
  if (name === "gh")
    return "github";
  if (name === "git")
    return GIT_LOOKS.has(verb) ? "read" : "save";
  if (name === "rm" || name === "rmdir")
    return "delete";
  if (name === "curl" || name === "wget")
    return "web";
  if (SEARCHES.has(name))
    return "search";
  if (LOOKS.has(name) || name === "sed")
    return "read";
  if ([name, ...call.args].some((word) => CHECK_WORD.test(base(word))))
    return "test";
  const isInstall = call.args.some((arg) => INSTALL_VERBS.has(arg)) || name === "yarn" && call.args.length === 0;
  return INSTALLERS.has(name) && isInstall ? "install" : "run";
}
const SILENT = new Set(["cd", "export", "set", "unset", "source", ".", "for", "done", "fi", "case", "esac", "true", "false", ":", "[", "[[", "test", "local", "shift", "wait", "break", "continue"]);
const FILTERS = new Set(["grep", "rg", "sed", "awk", "head", "tail", "sort", "uniq", "wc", "cut", "tr", "tee", "xargs", "jq", "column", "less", "cat"]);
const WAITS = new Set(["sleep"]);
const MARKERS = new Set(["echo", "printf"]);
const isWait = (call) => WAITS.has(base(call.name)) || MARKERS.has(base(call.name)) && call.out === "";
const HEAVY = new Set(["edit", "delete"]);
const FETCHES = new Set(["curl", "wget"]);
const INLINE_DEPTH = 3;
const isSilent = (call) => SILENT.has(base(call.name));
function fedOf(call, before) {
  const from = before.find((other) => FETCHES.has(base(other.name)));
  const isFed = own(COMMANDS, base(call.name)) === SCRIPT && call.args.every((arg) => arg.startsWith("-"));
  return from !== undefined && isFed ? { ...call, fetched: hostOf$1(from.args) } : call;
}
function teeOf(call, before) {
  const file = call.args.filter((arg) => !arg.startsWith("-") && !arg.startsWith("/dev/")).at(-1);
  const isFedText = before.every((other) => WRITERS.has(base(other.name)));
  return base(call.name) === "tee" && file !== undefined && call.out === "" && isFedText ? { ...call, out: file } : call;
}
const isShaping = (call) => FILTERS.has(base(call.name)) && !HEAVY.has(commandKind(call));
const weightOf = (call) => WEIGHT.indexOf(commandKind(call));
function leadOf(pipe) {
  const plain = pipe.map(callOf).filter((call) => call !== null);
  const calls = plain.map((call, i) => teeOf(fedOf(call, plain.slice(0, i)), plain.slice(0, i)));
  const working = calls.filter((call) => !isShaping(call) && !isSilent(call) && !(calls.length > 1 && isWait(call)));
  const heavy = working.filter((call) => call.fetched !== undefined || HEAVY.has(commandKind(call)));
  const heaviest = heavy.reduce((top, call) => top === undefined || weightOf(call) > weightOf(top) ? call : top, undefined);
  return heaviest ?? working[0] ?? calls[0] ?? null;
}
function leadsOf(command, depth = 0) {
  const leads = stepsOf(command).map((pipe) => leadOf(pipe)).filter((call) => call !== null).flatMap((call) => {
    const inline = depth < INLINE_DEPTH ? inlineOf(call) : null;
    return inline === null ? [call] : leadsOf(inline, depth + 1);
  });
  const hasWork = leads.some((call) => !isWait(call) && !isSilent(call));
  return hasWork ? leads.filter((call) => !isWait(call)) : leads;
}
function urgencyOf(call) {
  if (commandKind(call) === "delete")
    return 4;
  if (call.fetched !== undefined)
    return 3;
  if (specialOf(call)?.say === "forcePush")
    return 2;
  return INSTALLERS.has(base(call.name)) && call.args.includes("publish") ? 1 : 0;
}
function weightiestOf(leads) {
  return leads.reduce((top, call) => urgencyOf(call) > (top === undefined ? 0 : urgencyOf(top)) ? call : top, undefined);
}

const STEPS_SHOWN = 2;
const NAME_MAX = 40;
const FETCHERS = new Set(["npx", "bunx", "uvx", "pipx"]);
const FETCH_VALUES = new Set(["-p", "--package", "--from"]);
const MANAGERS = new Set(["npm", "pnpm", "yarn", "bun"]);
const MANAGER_FETCH = new Set(["x", "dlx", "exec"]);
const PASS_ON = new Set(["run", "run-script", "exec", "x", "dlx", "-m", "plugin"]);
const INLINE = new Set(["-c", "-e", "-"]);
const SCRIPT_FILE = /\.(m?[jt]sx?|cjs|py|sh|swift|dart|go|rb)$/;
const PROPER = /^(GitHub|Git\b|Docker|Claude|Flutter|Dart|JSON|Python|iOS|Mac)/;
const clip = (text) => text.length > NAME_MAX ? `${text.slice(0, NAME_MAX - 1)}…` : text;
const namedOf = (kind, args) => {
  const plain = args.filter((arg) => !isFlag(arg) && !/^\d+$/.test(arg));
  if (kind === "first")
    return clip(base(plain[0] ?? ""));
  if (kind === "host")
    return hostOf$1(plain);
  if (kind === "file")
    return clip(base(plain.at(-1) ?? ""));
  return kind === "arg" ? clip(plain[0] ?? "") : "";
};
const say = (entry, lang, x = "") => fill(textOf(entry, lang), x);
function familySay(family, args, lang) {
  const words = args.filter((arg) => !isFlag(arg) || arg === "-m");
  const at = words.findIndex((word) => !PASS_ON.has(word));
  if (words.length === 0 && args.some((arg) => /^(--version|-v|-V)$/.test(arg)))
    return say(VERSION, lang);
  const sub = words[at] ?? words[0] ?? (args.length === 0 ? "" : "-");
  if (SCRIPT_FILE.test(sub))
    return say(SCRIPT, lang, clip(base(sub)));
  const known = own(family.sub, sub) ?? own(family.sub, words[0] ?? "") ?? words.map((word) => own(family.sub, word)).find(Boolean);
  const entry = known ?? family.rest;
  return say(entry, lang, entry === family.rest ? clip(sub) : namedOf(entry[2], words.slice(at + 1)));
}
function scriptSay(call, lang) {
  const first = call.args[0] ?? "";
  const isRunner = own(COMMANDS, call.name) === SCRIPT;
  const isInline = call.args.length === 0 || INLINE.has(first) || first === "<<" || call.args.some((arg) => /^-[a-zA-Z]*[ce]$/.test(arg));
  if (isRunner && isInline)
    return say(SHELL.inlineScript, lang);
  if (isRunner && first === "-m")
    return callSay({ ...call, name: call.args[1] ?? "", args: call.args.slice(2) }, lang);
  const isFetched = FETCHERS.has(call.name) || MANAGERS.has(call.name) && MANAGER_FETCH.has(first);
  if (isFetched) {
    const rest = FETCHERS.has(call.name) ? [...call.args] : call.args.slice(1);
    dropOptions(rest, FETCH_VALUES);
    const [tool = "", ...args] = rest;
    const known = callSay({ name: tool, args, out: "" }, lang);
    return known === say(SHELL.unknown, lang, clip(base(tool))) ? say(SHELL.fetchedTool, lang, clip(tool)) : known;
  }
  return null;
}
function callSay(call, lang) {
  const name = base(call.name);
  if (isSilent(call))
    return null;
  const special = specialOf(call);
  if (special?.say !== undefined)
    return say(SHELL[special.say], lang, clip(special.x ?? ""));
  const script = scriptSay({ ...call, name }, lang);
  if (script !== null)
    return script;
  const family = own(FAMILIES, name);
  if (family !== undefined)
    return familySay(family, call.args, lang);
  const entry = own(COMMANDS, name);
  if (entry !== undefined)
    return say(entry, lang, entry === SERVICE ? name : namedOf(entry[2], call.args));
  if (call.name.includes("/"))
    return say(SHELL.ownScript, lang, clip([name, ...call.args.filter((arg) => !isFlag(arg)).slice(0, 1)].join(" ")));
  return name.startsWith("$") ? say(SHELL.any, lang) : say(SHELL.unknown, lang, clip(name));
}
const lowerFirst = (text, lang) => PROPER.test(text) ? text : text.charAt(0).toLocaleLowerCase(lang) + text.slice(1);
function plainShell(command, lang) {
  const steps = stepsOf(command);
  const leads = leadsOf(command);
  const said = leads.map((call) => callSay(call, lang) ?? "");
  const unique = said.filter((text, i) => text !== "" && said.indexOf(text) === i);
  if (unique.length === 0)
    return say(steps.some((pipe) => pipe.some((c) => /^cd\b/.test(c))) ? COMMANDS.cd : SHELL.any, lang);
  const weightiest = weightiestOf(leads);
  const heavy = weightiest === undefined ? "" : said[leads.indexOf(weightiest)] ?? "";
  const first = unique.slice(0, STEPS_SHOWN);
  const picked = heavy === "" || first.includes(heavy) ? first : [...first.slice(0, -1), heavy];
  const shown = picked.map((text, i) => i === 0 ? text : lowerFirst(text, lang));
  const more = unique.length - shown.length;
  return shown.join(textOf(SHELL.then, lang)) + (more > 0 ? say(SHELL.more, lang, String(more)) : "");
}

const EDIT = [["Changing the file {x}", "{x} dosyasını değiştiriyor"], "file_path", "file"];
const TASKS = [["Updating its to-do list", "Yapılacaklar listesini güncelliyor"]];
const HELPER = [["Handing a job to a helper agent[: {x}]", "Bir yardımcı ajana iş veriyor[: {x}]"], "description"];
const BACKGROUND = [["Checking on a command running in the background", "Arka planda çalışan komutun durumuna bakıyor"]];
const STOP = [["Stopping a command running in the background", "Arka planda çalışan komutu durduruyor"]];
const TIMER = [["Setting up work to run later", "Daha sonra çalışacak bir iş ayarlıyor"]];
const TOOLS = {
  Read: [["Reading the file {x}", "{x} dosyasını okuyor"], "file_path", "file"],
  Write: [["Writing the file {x}", "{x} dosyasını yazıyor"], "file_path", "file"],
  Edit: EDIT,
  MultiEdit: EDIT,
  NotebookEdit: [["Changing the notebook {x}", "{x} not defterini değiştiriyor"], "notebook_path", "file"],
  Glob: [["Looking for files named like “{x}”", "Adı “{x}” kalıbına uyan dosyaları arıyor"], "pattern"],
  Grep: [["Searching inside files for “{x}”", "Dosyaların içinde “{x}” arıyor"], "pattern"],
  LS: [["Listing the files in a folder", "Bir klasördeki dosyaları listeliyor"]],
  WebSearch: [["Searching the web for “{x}”", "İnternette “{x}” arıyor"], "query"],
  WebFetch: [["Reading a web page[: {x}]", "Bir internet sayfasını okuyor[: {x}]"], "url", "host"],
  Agent: HELPER,
  Task: HELPER,
  SubagentHandback: [["Handing its finished report back to the chat that started it", "Bitirdiği işin raporunu kendisini başlatan sohbete teslim ediyor"]],
  SendMessage: [["Sending a message to another agent", "Başka bir ajana mesaj gönderiyor"]],
  TodoWrite: TASKS,
  TaskCreate: TASKS,
  TaskUpdate: TASKS,
  TaskList: TASKS,
  TaskGet: TASKS,
  update_plan: TASKS,
  Skill: [["Loading a ready-made set of instructions[: {x}]", "Hazır bir talimat paketini (skill) yüklüyor[: {x}]"], "skill"],
  ToolSearch: [["Looking for a tool it needs[: {x}]", "İhtiyaç duyduğu aracı arıyor[: {x}]"], "query", "tools"],
  AskUserQuestion: [["Asking you a question", "Sana bir soru soruyor"]],
  EnterPlanMode: [["Starting to write a plan before it acts", "İşe başlamadan önce plan yazmaya geçiyor"]],
  ExitPlanMode: [["Showing you its plan for approval", "Hazırladığı planı onayına sunuyor"]],
  BashOutput: BACKGROUND,
  TaskOutput: BACKGROUND,
  Monitor: BACKGROUND,
  KillShell: STOP,
  TaskStop: STOP,
  Artifact: [["Publishing a page you can open", "Açabileceğin bir sayfa yayımlıyor"]],
  SendUserFile: [["Sending you a file", "Sana bir dosya gönderiyor"]],
  ScheduleWakeup: TIMER,
  CronCreate: TIMER,
  EnterWorktree: [["Making a separate copy of the project to work in", "Çalışmak için projenin ayrı bir kopyasını açıyor"]]
};
const BROWSER = ["Using the browser", "Tarayıcıyı kullanıyor"];
const SERVERS = [
  [/brows|chrome|playwright/i, BROWSER],
  [/computer/i, ["Using the mouse and keyboard on this computer", "Bu bilgisayarda fareyi ve klavyeyi kullanıyor"]],
  [/github/i, ["Working on GitHub", "GitHub üzerinde çalışıyor"]],
  [/context7/i, ["Reading a library’s up-to-date manual", "Bir kütüphanenin güncel kılavuzunu okuyor"]],
  [/\brea\b/i, ["Taking an app apart to see how it works", "Bir uygulamanın içini açıp nasıl çalıştığına bakıyor"]],
  [/simulator/i, ["Using the iPhone simulator", "iPhone simülatörünü kullanıyor"]],
  [/terminal/i, ["Looking at your terminal", "Terminaline bakıyor"]],
  [/ccd_(session|sidebar|window)/i, ["Working with your chats", "Sohbetlerinle çalışıyor"]],
  [/ccd_|savvy|modz|skins|transceiver/i, ["Updating what the app shows you", "Uygulamanın sana gösterdiklerini güncelliyor"]]
];
const BROWSER_ACTS = [
  [/navigate|open_url|preview_start/, ["Opening a page in the browser", "Tarayıcıda bir sayfa açıyor"]],
  [/screenshot/, ["Taking a picture of the page", "Sayfanın görüntüsünü alıyor"]],
  [/read_page|get_page|page_text|snapshot|find/, ["Reading the page in the browser", "Tarayıcıdaki sayfayı okuyor"]],
  [/click|press|hover|drag/, ["Clicking on the page", "Sayfada bir yere tıklıyor"]],
  [/type|fill|form_input|select/, ["Typing into the page", "Sayfaya yazı yazıyor"]],
  [/console|network|javascript|evaluate/, ["Checking how the page runs", "Sayfanın nasıl çalıştığını denetliyor"]]
];
const AIMED = {
  browserOpen: ["Opening {x} in the browser", "Tarayıcıda {x} sayfasını açıyor"],
  browserAsk: ["Searching for “{x}” in the browser", "Tarayıcıda “{x}” arıyor"],
  serviceOpen: ["Opening {x} through the connected “{s}” service", "Bağlı “{s}” servisiyle {x} adresini açıyor"],
  serviceAsk: ["Searching for “{x}” through the connected “{s}” service", "Bağlı “{s}” servisiyle “{x}” arıyor"]
};
const OTHER = {
  service: ["Using the connected “{x}” service", "Bağlı “{x}” servisini kullanıyor"],
  tool: ["Using the “{x}” tool", "“{x}” aracını kullanıyor"],
  command: ["Running a terminal command", "Bir terminal komutu çalıştırıyor"]
};
[
  ...Object.values(TOOLS).map(([entry]) => entry),
  ...SERVERS.map(([, entry]) => entry),
  ...BROWSER_ACTS.map(([, entry]) => entry),
  ...Object.values(AIMED),
  ...Object.values(OTHER),
  VERSION,
  ...Object.values(COMMANDS),
  ...Object.values(FAMILIES).flatMap((family) => [family.rest, ...Object.values(family.sub)]),
  ...Object.entries(SHELL).filter(([name]) => name !== "then" && name !== "more").map(([, entry]) => entry)
];

const ACTIVITY_TTL_MS = 45000;
const SWEEP_SLACK_MS = 500;
const PROOF = {
  push: (op) => Boolean(op.push),
  merge: (op) => op.branch?.action === "merged",
  rebase: (op) => op.branch?.action === "rebased",
  "pr create": (op) => op.pr?.action === "created",
  "pr merge": (op) => op.pr?.action === "merged",
  "pr comment": (op) => op.pr?.action === "commented"
};
async function startGit(h, actions) {
  const now = await h.now();
  const ids = actions.map(() => ++mem.activityId);
  const started = actions.map((a, i) => ({
    id: ids[i] ?? 0,
    kind: a.kind,
    label: a.running,
    state: "running",
    detail: "",
    at: now,
    tone: a.tone,
    nerd: a.icon.nerd,
    plain: a.icon.plain
  }));
  await h.setActivities((cur) => [...cur.filter((a) => a.state === "running" || now - a.at < ACTIVITY_TTL_MS), ...started]);
  return ids;
}
async function outcomes(h, p, run) {
  const chain = chainOf(p.command);
  const isCommit = p.actions.some((a) => a.verb === "commit");
  const after = isCommit && !run.op?.commit && p.dir !== null ? await headOf(h, p.dir) : "";
  return p.actions.map((a) => {
    if (a.verb === "commit") {
      const sha = run.op?.commit?.sha || (after && after !== p.head ? after : "");
      return commitOutcome({ sha, place: p.place.name, isDirKnown: p.dir !== null, hasFailed: !run.ok && chain.and && chain.size === 1, text: run.text });
    }
    if (run.op && PROOF[a.verb]?.(run.op) || run.ok && chain.and)
      return { state: "done", label: a.done, detail: "" };
    if (!run.ok && chain.and && chain.size === 1)
      return { state: "failed", label: gitWords().failed(plainShell(a.kind, lang())), detail: "" };
    return { state: "done", label: gitWords().ran(plainShell(a.kind, lang())), detail: "" };
  });
}
async function pendingOf(h, call) {
  const t = await h.tree();
  const dir = gitDirOf(call.command, { cwd: call.cwd, home: mem.home });
  const isCommit = call.actions.some((a) => a.verb === "commit");
  const head = isCommit && dir !== null ? await headOf(h, dir) : "";
  const place = placeOf(dir, { top: t.top || t.root || call.cwd, isAgent: !call.cwd });
  return { actions: call.actions, ids: await startGit(h, call.actions), command: call.command, dir, head, place };
}
async function finishGit(h, p, results) {
  const now = await h.now();
  await h.setActivities((cur) => cur.map((a) => {
    const i = p.ids.indexOf(a.id);
    const result = i < 0 ? undefined : results[i];
    return result ? { ...a, ...result, at: now } : a;
  }));
  h.after(ACTIVITY_TTL_MS + SWEEP_SLACK_MS, () => void h.setActivities((cur) => cur.filter((a) => a.state === "running" || a.at > now)));
}
function failAll(p) {
  return p.actions.map((a) => ({ state: "failed", label: gitWords().failed(plainShell(a.kind, lang())), detail: "" }));
}
function proven(p, results) {
  return p && p.place.isHere ? p.actions.filter((_, i) => results[i]?.state !== "failed") : [];
}
function taskEnds(text) {
  return [...text.matchAll(/<task-notification>([\s\S]*?)<\/task-notification>/g)].flatMap((m) => {
    const id = /<task-id>([^<]*)<\/task-id>/.exec(m[1] ?? "")?.[1]?.trim();
    const status = /<status>([^<]*)<\/status>/.exec(m[1] ?? "")?.[1]?.trim();
    return id && status ? [[id, status]] : [];
  });
}

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function mix(a, b, t) {
  const from = channels(a);
  const to = channels(b);
  return `#${from.map((v, i) => Math.round(v + ((to[i] ?? v) - v) * t).toString(16).padStart(2, "0")).join("")}`;
}
const DARK_LO = "#8E8A80";
const LIGHT_LO = "#77726A";
const DARK$1 = {
  sheet: "#191917",
  card: "#1F1F1C",
  inset: "#171715",
  line: "#2E2E2A",
  lineStrong: "#45443F",
  track: "#34332F",
  hi: "#F0EEE8",
  mid: "#C2BEB4",
  lo: DARK_LO,
  roles: {
    read: { fg: "#7FB6E8", tint: "#1E2B37", line: "#2F4A63" },
    edit: { fg: "#E58A5F", tint: "#38251D", line: "#6A3E2D" },
    run: { fg: "#B19CF3", tint: "#29243D", line: "#4A3F75" },
    ok: { fg: "#6FC593", tint: "#1B2F25", line: "#2F5A42" },
    warn: { fg: "#E9B949", tint: "#332D19", line: "#66552A" },
    danger: { fg: "#F2727F", tint: "#3B2023", line: "#74343C" },
    plan: { fg: "#E07BC0", tint: "#351F2E", line: "#6B3A5C" },
    note: { fg: mix("#B19CF3", DARK_LO, 0.4), tint: "#25222F", line: "#3B3650" },
    neutral: { fg: DARK_LO, tint: "#2A2A27", line: "#3A3935" }
  }
};
const LIGHT$1 = {
  sheet: "#F4F2EC",
  card: "#FFFFFF",
  inset: "#F6F4EF",
  line: "#E4E0D6",
  lineStrong: "#CFC9BC",
  track: "#ECE8DF",
  hi: "#1C1B19",
  mid: "#4F4B44",
  lo: LIGHT_LO,
  roles: {
    read: { fg: "#23629C", tint: "#E7F0F9", line: "#B9D3EC" },
    edit: { fg: "#9C4423", tint: "#FBEDE6", line: "#EFC6B4" },
    run: { fg: "#6243C4", tint: "#F0ECFC", line: "#CFC3F3" },
    ok: { fg: "#1F6C42", tint: "#E4F4EA", line: "#B5DEC4" },
    warn: { fg: "#7F5800", tint: "#FBF2D9", line: "#EBD48F" },
    danger: { fg: "#B32336", tint: "#FCE8EA", line: "#F1B9C0" },
    plan: { fg: "#A2317B", tint: "#FBE9F4", line: "#EDBFDC" },
    note: { fg: mix("#6243C4", LIGHT_LO, 0.35), tint: "#F2EFFA", line: "#D9D2EE" },
    neutral: { fg: LIGHT_LO, tint: "#EFECE5", line: "#DCD7CC" }
  }
};
const paletteOf$1 = (isLight) => isLight ? LIGHT$1 : DARK$1;
const TONE_ROLE = {
  purple: "read",
  blue: "read",
  cyan: "read",
  orange: "edit",
  green: "ok",
  teal: "ok",
  iris: "run",
  red: "danger"
};
const roleOfTone = (tone) => TONE_ROLE[tone ?? ""] ?? "edit";
const ROLE_INK = {
  read: "suggestion",
  edit: "claude",
  run: "permission",
  ok: "success",
  warn: "warning",
  danger: "error",
  plan: "merged",
  note: "permission",
  neutral: undefined
};
function lightByName(value) {
  const name = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (name.includes("light"))
    return true;
  return name.includes("dark") ? false : undefined;
}

const THEME_FILE = ".local/state/omarchy/current/theme/colors.toml";
async function refreshLook(h) {
  let theme;
  try {
    theme = (await h.config()).find((row) => row.key === "theme")?.value;
  } catch {
    theme = undefined;
  }
  const named = lightByName(theme);
  const dark = named === undefined ? await systemDark(h) : undefined;
  const look = named === undefined ? { isLight: dark === false, isAuto: true } : { isLight: named, isAuto: false };
  const cur = await h.look();
  if (cur?.isLight !== look.isLight || cur?.isAuto !== look.isAuto)
    await h.setLook(look);
}
async function loadTheme(h) {
  const path = `${await h.homeEnv() ?? ""}/${THEME_FILE}`;
  try {
    const stat = await h.stat(path);
    if (stat.kind !== "file")
      throw new Error("no theme file");
    if (stat.mtimeMs === mem.themeMtime)
      return;
    await h.setTheme(parseTheme(String(await h.read(path))));
    mem.themeMtime = stat.mtimeMs;
  } catch {
    if (mem.themeMtime === 0)
      return;
    await h.setTheme(DEFAULT_THEME);
    mem.themeMtime = 0;
  }
}

const RUNNING_MAX_MS = 600000;
const LIVE_SPREAD_MS = 1500;
const PIN_SHARE = 3;
const MIN_REST = 3;
const feelNow = () => ({ glyphs: mem.glyphSetting, noNerd: mem.noNerd, pointer: mem.pointer, followClaude: mem.followClaude, follow: mem.follow });
function sceneFrom(p) {
  const { t, now } = p;
  const live = p.activities.filter((a) => now - a.at < (a.state === "running" ? RUNNING_MAX_MS : ACTIVITY_TTL_MS));
  return {
    t,
    theme: p.theme ?? DEFAULT_THEME,
    now,
    latest: [...live].reverse().find((a) => a.state === "running") ?? live[live.length - 1],
    bright: new Set(t.flashOn ? t.flash : []),
    dimmed: new Set(t.flashOn ? t.flashDim : []),
    turn: p.turn,
    readTotal: p.readTotal,
    look: p.look ?? { isLight: false, isAuto: true },
    isCommitting: live.some((a) => a.kind === "git commit" && a.state === "running"),
    feel: p.feel,
    cwd: p.cwd ?? ""
  };
}
async function sceneOf(h, isDesktop) {
  const [t, now, activities, readTotal, stored, theme, turn, cwd] = await Promise.all([
    h.tree(),
    h.now(),
    h.activities(),
    h.readTotal(),
    isDesktop ? h.look() : undefined,
    h.theme(),
    h.turn(),
    h.cwd().catch(() => "")
  ]);
  if (isDesktop && !stored)
    refreshLook(h);
  return sceneFrom({ t, now, activities, readTotal, theme, turn, look: stored, feel: feelNow(), cwd });
}
function liveOf(s) {
  const lit = s.turn.touches.filter((x) => s.bright.has(x.id));
  const latest = [...lit].sort((a, b) => a.at - b.at).pop();
  if (!latest || !s.turn.isRunning)
    return new Set;
  return new Set(lit.filter((x) => x.role === latest.role && latest.at - x.at <= LIVE_SPREAD_MS).map((x) => x.id));
}
function heroInput(s) {
  return { turn: s.turn, live: liveOf(s), root: s.t.root, isCommitting: s.isCommitting, branch: s.t.branch?.head ?? "", diff: s.t.diff };
}
function rowCtx(s, width, unicode) {
  const commits = new Set(s.turn.touches.filter((x) => x.role === "commit").map((x) => x.id));
  const live = liveOf(s);
  const w = words();
  const pills = w.rowLive;
  const pillOf = (id, role) => {
    if (role === "ok")
      return commits.has(id) ? w.rowCommitted : w.rowStaged;
    return live.has(id) ? pills[role] ?? "" : "";
  };
  const { t } = s;
  const costOf = (id) => rowCost(s.turn, id);
  const touched = new Set(s.turn.touches.map((x) => x.id));
  return { t, bright: s.bright, dimmed: s.dimmed, ignored: new Set(t.ignored), untracked: new Set(t.untrackedDirs), width, now: s.now, unicode, theme: s.theme, pal: paletteOf$1(s.look.isLight), pillOf, costOf, isLight: s.look.isLight, cwd: s.cwd, touched };
}
function spanOf(s, rows, room) {
  const { t } = s;
  if (t.scroll !== null)
    return { from: Math.max(0, Math.min(t.scroll, Math.max(0, rows.length - room))), pinned: [] };
  const isFollowing = s.feel.followClaude && t.flashOn;
  const isLit = (id) => s.bright.has(id) || s.dimmed.has(id);
  const focus = isFollowing ? [...t.flash].reverse().find((id) => id !== BRANCH_ROW) ?? t.cursor : t.cursor;
  const at = Math.max(0, rows.findIndex((r) => r.node.id === focus));
  const lit = isFollowing ? rows.findIndex((r) => isLit(r.node.id)) : -1;
  const cap = Math.max(1, Math.floor(room / PIN_SHARE));
  const centered = lit >= 0 && at - lit < room - 2 ? Math.max(0, lit - 1) : at - Math.floor(room / 2);
  let from = Math.max(0, Math.min(centered, rows.length - room));
  let pinned = isFollowing ? rows.slice(0, from).filter((r) => isLit(r.node.id)).slice(-cap) : [];
  if (pinned.length) {
    const rest = Math.max(MIN_REST, room - pinned.length);
    from = Math.max(0, Math.min(at - Math.floor(rest / 2), rows.length - rest));
    pinned = rows.slice(0, from).filter((r) => isLit(r.node.id)).slice(-cap);
  }
  return { from, pinned };
}
function treeWindow(s, room, draw) {
  const rows = visibleRows(s.t, s.turn.touches.map((x) => x.id));
  const { from, pinned } = spanOf(s, rows, room);
  const max = Math.max(0, rows.length - room);
  mem.view = { from, max };
  const shown = rows.slice(from, from + room - pinned.length);
  const { toSpec, colors } = draw;
  const note = (text) => ({ id: "", left: [{ t: text, c: colors.note }], right: [] });
  const specs = [...rows.length === 0 ? [note(words().emptyFolder)] : [], ...pinned.map(toSpec), ...pinned.length > 0 ? [note("  ⋮")] : [], ...shown.map(toSpec)];
  const barSize = Math.max(1, Math.round(specs.length * shown.length / Math.max(1, rows.length)));
  const bar = { pos: max ? Math.round(from / max * (specs.length - barSize)) : 0, size: barSize, thumb: colors.thumb, track: colors.track };
  return { rows: [...pinned, ...shown], specs, ...rows.length > shown.length + pinned.length ? { bar } : {} };
}

const SIZE_TIMEOUT_MS = 15000;
const SIZE_JOBS = 2;
const SIZE_WALK_LIMIT = 50000;
const BYTES_PER_KB = 1024;
let sizeActive = 0;
const sizing = new Set;
async function walkSize(h, dir) {
  let total = 0;
  let seen = 0;
  let level = [dir];
  while (level.length) {
    const next = [];
    for (const d of level) {
      let entries;
      try {
        entries = await h.list(d);
      } catch {
        continue;
      }
      for (const e of entries) {
        if (++seen > SIZE_WALK_LIMIT)
          return -1;
        if (e.kind === "dir" && !e.isLink)
          next.push(join(d, e.name));
        else if (e.kind === "file")
          total += e.size;
      }
    }
    level = next;
  }
  return total;
}
async function dirSize(h, dir) {
  if (rootOfDisk(dir))
    return -1;
  if (await osName(h) === "win32")
    return walkSize(h, dir);
  try {
    const run = await h.run(["du", "-skxH", dir], { timeoutMs: SIZE_TIMEOUT_MS });
    const kb = Number(run.stdout.trim().split(/\s/)[0] || NaN);
    return Number.isFinite(kb) ? kb * BYTES_PER_KB : -1;
  } catch {
    return -1;
  }
}
async function settle$1(h, dir, at) {
  if (at.epoch === mem.sizeEpoch)
    return patch(h, (cur) => inside(cur.root, dir) ? { dirSizes: { ...cur.dirSizes, [dir]: at.bytes } } : {});
  const cur = await h.tree();
  if (cur.showSize && inside(cur.root, dir) && !(dir in cur.dirSizes) && !mem.sizeQueue.includes(dir))
    mem.sizeQueue.push(dir);
}
function pumpSizes(h) {
  while (sizeActive < SIZE_JOBS && mem.sizeQueue.length) {
    const dir = mem.sizeQueue.shift() ?? "";
    const epoch = mem.sizeEpoch;
    sizing.add(dir);
    sizeActive += 1;
    dirSize(h, dir).then((bytes) => settle$1(h, dir, { epoch, bytes })).catch(() => {
      return;
    }).finally(() => {
      sizing.delete(dir);
      sizeActive -= 1;
      pumpSizes(h);
    });
  }
}
function wantSizes(h, dirs) {
  for (const dir of dirs)
    if (!sizing.has(dir) && !mem.sizeQueue.includes(dir))
      mem.sizeQueue.push(dir);
  pumpSizes(h);
}
function forgetSizes() {
  mem.sizeEpoch += 1;
  mem.sizeQueue = [];
}
async function staleSizes(h, paths) {
  forgetSizes();
  await patch(h, (cur) => {
    if (!paths)
      return { dirSizes: {} };
    const keep = {};
    for (const [dir, bytes] of Object.entries(cur.dirSizes))
      if (!paths.some((p) => inside(dir, p)))
        keep[dir] = bytes;
    return { dirSizes: keep };
  });
}

const SYNC_MS = 2000;
async function cwdOf(h) {
  return posix(await h.cwd());
}
async function saveFeel(h) {
  const feel = feelNow();
  if (JSON.stringify(await h.feel()) !== JSON.stringify(feel))
    await h.setFeel(feel);
}
async function showPane(h, isAsked) {
  if (isAsked && await h.isHubDrawing())
    await h.goHome(HUB_PANE$1);
  else if (isAsked) {
    if ((await h.openPane(true)).isPlaced)
      await h.reportShown();
  } else if (!mem.noDock && await h.isPaneOpen())
    await h.openPane(false);
}
async function inApp(h) {
  try {
    return (await h.surfaces()).some((s) => s !== "terminal");
  } catch {
    return false;
  }
}
async function reset(h, root, focus = false) {
  const prev = await h.tree();
  cancelFlash();
  mem.lastRoot = root;
  mem.isStale = false;
  mem.held = [];
  dropIndex();
  forgetSizes();
  await h.putTree(() => ({ ...emptyTree(root), showHidden: prev.showHidden, showTools: prev.showTools, showSize: prev.root ? prev.showSize : mem.sizeDefault }));
  await showPane(h, focus);
  await loadDirs(h, [root]);
  await detectRepo(h);
  await refreshGit(h);
}
async function openFromHub(h) {
  mem.noDock = false;
  const t = await h.tree();
  if (!t.root || t.nodes.length === 0)
    await reset(h, await cwdOf(h), true);
  else
    await showPane(h, true);
}
async function followCwd(h) {
  if (!mem.follow)
    return false;
  const cwd = await cwdOf(h);
  const t = await h.tree();
  if (t.root === cwd)
    return false;
  await reset(h, cwd);
  return true;
}
async function sync(h, force = false) {
  const now = await h.now();
  if (!force && now - mem.lastSync < SYNC_MS)
    return;
  mem.lastSync = now;
  dropIndex();
  const t = await h.tree();
  if (!t.root)
    return;
  await loadDirs(h, [t.root, ...openDirs(t)]);
  if (t.top)
    await refreshGit(h);
}
async function copyPath(h, id, how) {
  const t = await h.tree();
  const text = !how.isAbsolute && id !== t.root && inside(t.root, id) ? id.slice(t.root.endsWith("/") ? t.root.length : t.root.length + 1) : id;
  const done = await h.copy({ text, ...how.surface ? { surface: how.surface } : {} });
  h.toast(done.isCopied ? words().copied(text) : words().notCopied);
}
async function foldAt(h, id) {
  const n = (await h.tree()).nodes.find((x) => x.id === id && x.kind === "dir");
  if (n)
    await toggle(h, n);
}
async function toggle(h, n) {
  if (n.kind === "dir" && !(await h.tree()).expanded.includes(n.id))
    await loadDirs(h, [n.id]);
  else if (n.kind !== "dir") {
    mem.freshPick = n.id;
    mem.freshPickAt = await h.now();
  }
  await patch(h, (t) => {
    const open = new Set(t.expanded);
    if (n.kind === "dir")
      open.has(n.id) ? open.delete(n.id) : open.add(n.id);
    return { expanded: [...open], cursor: n.id, selected: n.kind === "dir" ? t.selected : n.id };
  });
}
async function openNode(h, n) {
  if (n.kind === "dir") {
    mem.follow = false;
    await reset(h, n.id);
  } else
    await openFile(h, n.id);
}
async function press(h, n) {
  await toggle(h, n);
  if (n.kind !== "dir")
    await openNode(h, n);
}
async function reveal(h, paths) {
  if (await followCwd(h))
    return;
  await revealPaths(h, paths);
  await patch(h, (cur) => {
    const open = new Set(cur.expanded);
    for (const p of paths)
      for (const a of ancestorsOf(p, cur.root))
        open.add(a);
    return { expanded: [...open], cursor: paths[paths.length - 1] ?? cur.cursor, scroll: null };
  });
}

async function refresh(h) {
  const cur = await h.tree();
  dropIndex();
  await staleSizes(h);
  await loadDirs(h, [cur.root, ...cur.expanded]);
  await detectRepo(h);
  await refreshGit(h);
  if (cur.query.trim())
    await search(h, cur.query);
}
async function up(h, t) {
  mem.follow = false;
  await reset(h, dirname(t.root));
}
async function home(h) {
  mem.follow = true;
  await reset(h, await cwdOf(h));
}
function toolWork(h, t) {
  return {
    refresh: () => refresh(h),
    collapse: () => patch(h, (cur) => ({ expanded: [], nodes: dropBelow(cur.nodes, cur.nodes.filter((x) => x.parent === cur.root && x.kind === "dir").map((x) => x.id)) })),
    size: () => patch(h, (cur) => ({ showSize: !cur.showSize })),
    up: () => up(h, t),
    cwd: () => home(h),
    hidden: () => patch(h, (cur) => ({ showHidden: !cur.showHidden })),
    unselect: () => patch(h, () => ({ selected: "" })),
    more: () => patch(h, (cur) => ({ showTools: !cur.showTools }))
  };
}
function actionsOf(h, t) {
  const work = toolWork(h, t);
  return Object.fromEntries(Object.entries(work).map(([key, run]) => [key, () => void run()]));
}
function filesActs(h, t) {
  return { tool: actionsOf(h, t), find: (v) => void search(h, v), jump: (v) => void jump(h, v), sizes: (dirs) => wantSizes(h, dirs), open: (path) => void openFile(h, path), fold: (id) => void foldAt(h, id) };
}

const relOrShort = (t, id) => id !== t.root && inside(t.root, id) ? id.slice(t.root.endsWith("/") ? t.root.length : t.root.length + 1) : shortPath(id);
function activityChip(ui, a, look) {
  const { Box, Text } = ui;
  const state = { failed: "red", running: "orange", done: a.tone };
  const color = look.colorOf(state[a.state]);
  const hash = a.state === "done" && a.kind === "git commit" ? a.detail.split(" ")[0] ?? "" : "";
  return h(Box, {
    flexDirection: "row",
    marginLeft: 2
  }, h(Text, {
    color
  }, (look.unicode ? a.plain : a.nerd) + " "), h(Text, {
    bold: a.state === "running",
    color
  }, a.state === "running" ? `${a.label}…` : a.label), hash && h(Text, {
    dimColor: true
  }, ` ${hash}`));
}
function footer(ui, s, chip) {
  const { Box, Text } = ui;
  if (!s.t.selected && !s.latest)
    return null;
  return h(Box, {
    flexDirection: "row"
  }, s.t.selected ? h(Box, {
    flexShrink: 1
  }, h(Text, {
    dimColor: true,
    wrap: "truncate-start"
  }, words().selected, relOrShort(s.t, s.t.selected))) : null, h(Box, {
    flexGrow: 1
  }), chip);
}

const files = (n) => count$1(n, "file", "files");
const EN = {
  onBranch: (branch) => `Line of work (branch): ${branch}`,
  unsaved: (n) => `${files(n)} changed and not saved yet`,
  allSaved: "everything is saved",
  noRepo: "This folder has no version history (git), so changes are not tracked.",
  touchedTitle: "Touched by Claude this turn",
  touchedNone: "Claude has not touched a file this turn yet.",
  changedTitle: "Changed since the last saved version",
  foundTitle: (n, cut) => `Found · ${n} files${cut === null ? "" : `, the first ${cut} shown`}`,
  hiddenFound: (n) => `${n} more in hidden files and folders, which are off:`,
  foundNone: "No file matches.",
  treeTitle: "All files",
  hiddenShown: "hidden files and folders shown",
  hiddenHidden: "hidden files and folders (.git, .claude…) not shown",
  moreRows: (n) => `${n} more rows: use Find a file`,
  moreRowsFound: (n) => `${n} more rows`,
  did: { read: "read", edit: "changed", commit: "saved" },
  rowChanged: "changed",
  rowNew: "new",
  rowGone: "deleted",
  dirChanged: (n) => `${n} changed`,
  doing: { read: "reading", edit: "changing", commit: "saving" },
  readsThisTurn: (n) => `Files read this turn took ${n} word pieces (tokens) of the chat's memory`,
  readsSession: (n) => `${n} this session`,
  tokens: (n) => `${n} tokens`
};
const TR = {
  onBranch: (branch) => `Çalışma dalı (branch): ${branch}`,
  unsaved: (n) => `${n} dosya değişti, henüz kaydedilmedi`,
  allSaved: "hepsi kayıtlı",
  noRepo: "Bu klasörde sürüm geçmişi (git) yok, değişiklikler izlenmiyor.",
  touchedTitle: "Claude'un bu turda dokundukları",
  touchedNone: "Claude bu turda henüz bir dosyaya dokunmadı.",
  changedTitle: "Son kayıttan beri değişenler",
  foundTitle: (n, cut) => `Bulunanlar · ${n} dosya${cut === null ? "" : `, ilk ${cut} gösteriliyor`}`,
  hiddenFound: (n) => `${n} eşleşme daha gizli dosya ve klasörlerde, onlar kapalı:`,
  foundNone: "Eşleşen dosya yok.",
  treeTitle: "Tüm dosyalar",
  hiddenShown: "gizli dosya ve klasörler gösteriliyor",
  hiddenHidden: "gizli dosya ve klasörler (.git, .claude…) gösterilmiyor",
  moreRows: (n) => `${n} satır daha: "Dosya bul"u kullan`,
  moreRowsFound: (n) => `${n} satır daha`,
  did: { read: "okudu", edit: "değiştirdi", commit: "kaydetti" },
  rowChanged: "değişti",
  rowNew: "yeni",
  rowGone: "silindi",
  dirChanged: (n) => `${n} değişti`,
  doing: { read: "okuyor", edit: "değiştiriyor", commit: "kaydediyor" },
  readsThisTurn: (n) => `Bu turda okunan dosyalar sohbetin hafızasında ${n} kelime parçası (token) yer tuttu`,
  readsSession: (n) => `oturumun tamamında ${n}`,
  tokens: (n) => `${n} token`
};
const deskWords = () => pick$1({ en: EN, tr: TR });

const baseName$1 = (id) => id.slice(id.lastIndexOf("/") + 1);
function relDir(id, root) {
  const rel = id.startsWith(`${root}/`) ? id.slice(root.length + 1) : id;
  const cut = rel.lastIndexOf("/");
  return cut < 0 ? "" : rel.slice(0, cut);
}
const relPath = (id, root) => id.startsWith(`${root}/`) ? id.slice(root.length + 1) : id;
const where = (id, root) => {
  const dir = relDir(id, root);
  return { text: dir ? words().inDir(dir) : words().inRoot, cls: "mid" };
};
function diffParts(diff) {
  if (!diff || diff[0] === 0 && diff[1] === 0)
    return [];
  return [
    ...diff[0] ? [{ text: ` +${diff[0]}`, cls: "f-ok", isNum: true }] : [],
    ...diff[1] ? [{ text: ` −${diff[1]}`, cls: "f-danger", isNum: true }] : []
  ];
}
const count = (turn, role) => turn.touches.filter((t) => t.role === role).length;
function tally(turn) {
  const w = words();
  const parts = [
    count(turn, "read") ? w.openedFiles(count(turn, "read")) : "",
    count(turn, "edit") ? w.editedFiles(count(turn, "edit")) : ""
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : w.noTouchYet;
}
function liveHero(input, latest) {
  const same = input.turn.touches.filter((t) => t.role === latest.role && input.live.has(t.id));
  const w = words();
  const [lead = "", tail = ""] = w.liveOne[latest.role];
  const isMany = same.length > 1;
  const title = isMany ? { lead: w.liveMany[latest.role](same.length), name: "", tail: "" } : { lead, name: baseName$1(latest.id), tail };
  const sub = latest.role === "commit" ? shaParts(input) : [where(latest.id, input.root)];
  return { label: w.now, title, sub };
}
function shaParts(input) {
  const sha = input.turn.sha ? [{ text: input.turn.sha, cls: "mid", isNum: true }] : [];
  const branch = input.branch ? [{ text: `${sha.length ? " · " : ""}${words().onBranch(input.branch)}`, cls: "lo" }] : [];
  return [...sha, ...branch];
}
const quiet = (label, lead, sub) => ({
  label,
  title: { lead, name: "", tail: "" },
  sub: [{ text: sub, cls: "mid" }]
});
function names(touches) {
  return touches.map((t) => baseName$1(t.id)).join(", ");
}
function doneHero(input) {
  const { turn, root } = input;
  const w = words();
  const commits = count(turn, "commit");
  if (commits || turn.committed) {
    const n = Math.max(commits, turn.committed);
    return { label: w.done, title: { lead: w.committedN(n), name: "", tail: "" }, sub: shaParts(input) };
  }
  const edits = turn.touches.filter((t) => t.role === "edit");
  const reads = count(turn, "read");
  const opened = reads ? [{ text: ` · ${w.openedFiles(reads)}`, cls: "lo" }] : [];
  if (edits.length) {
    const first = edits[0];
    const sub = edits.length === 1 ? [{ text: relPath(first.id, root), cls: "mid" }, ...diffParts(input.diff[first.id])] : [{ text: names(edits), cls: "mid" }];
    return { label: w.done, title: { lead: w.editedN(edits.length), name: "", tail: "" }, sub: [...sub, ...opened] };
  }
  if (reads) {
    const sub = [{ text: names(turn.touches), cls: "mid" }];
    return { label: w.done, title: { lead: w.readN(reads), name: "", tail: "" }, sub };
  }
  return quiet(w.done, w.untouched, w.untouchedSub);
}
function runningHero(input) {
  const { turn } = input;
  const w = words();
  const latest = [...turn.touches].filter((t) => input.live.has(t.id)).sort((a, b) => a.at - b.at).pop();
  if (latest)
    return liveHero(input, latest);
  if (input.isCommitting) {
    const sub = input.branch ? [{ text: w.toBranch(input.branch), cls: "mid" }] : [];
    return { label: w.now, title: { lead: w.committing, name: "", tail: "" }, sub };
  }
  return quiet(w.now, w.thinking, tally(turn));
}
function heroOf(input) {
  const { turn } = input;
  if (turn.isRunning)
    return { ...runningHero(input), isLive: true };
  if (!turn.hasRun)
    return quiet(words().now, words().waiting, words().waitingSub);
  return doneHero(input);
}
const heroText = (h) => `${h.title.lead}${h.title.name}${h.title.tail}`;
const subText = (h) => h.sub.map((p) => p.text).join("");

const LIST_MAX = { touched: 20, changed: 30, found: 20 };
const TREE_CARDS = 60;
function itemOf(t, id, did) {
  const diff = t.diff[id];
  return { id, name: baseName$1(id), dir: relDir(id, t.root), did, ...diff && (diff[0] || diff[1]) ? { diff } : {} };
}
function touchedItems(t, turn) {
  const rank = { read: 0, edit: 1, commit: 2 };
  const best = new Map;
  const newest = turn.touches.map((touch, i) => ({ touch, i })).sort((a, b) => b.touch.at - a.touch.at || b.i - a.i).map((x) => x.touch);
  for (const touch of newest) {
    const was = best.get(touch.id);
    if (was === undefined || rank[touch.role] > rank[was])
      best.set(touch.id, touch.role);
  }
  const liveId = turn.isRunning ? newest[0]?.id : undefined;
  const w = deskWords();
  return [...best].slice(0, LIST_MAX.touched).map(([id, role]) => {
    const cost = turn.costs?.[id];
    return { ...itemOf(t, id, (id === liveId ? w.doing : w.did)[role]), ...cost ? { cost: w.tokens(costText(cost)) } : {} };
  });
}
function changedItems(t) {
  const marked = Object.keys(t.git).filter((id) => id !== t.root && !t.untrackedDirs.includes(id) && !t.ignored.includes(id));
  const dirs = new Set(marked.flatMap((id) => marked.filter((other) => other.startsWith(`${id}/`)).length > 0 ? [id] : []));
  return marked.filter((id) => !dirs.has(id)).sort().slice(0, LIST_MAX.changed).map((id) => itemOf(t, id, ""));
}
function foundItems(t) {
  if (!t.query.trim())
    return [];
  return visibleRows(t).filter((r) => r.node.kind !== "dir").slice(0, LIST_MAX.found).map((r) => itemOf(t, r.node.id, ""));
}
function peekPaths(t, turn) {
  const listed = [...touchedItems(t, turn), ...changedItems(t), ...foundItems(t)].map((item) => item.id);
  const rows = visibleRows(t).filter((r) => r.node.kind !== "dir").slice(0, TREE_CARDS).map((r) => r.node.id);
  return [...new Set([...listed, ...rows])];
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

const ROLES = ["read", "edit", "run", "search", "ok", "warn", "danger", "plan"];
const DARK_ALPHA = { sheet: 0, card: 0.05, inset: 0.05, line: 0.14, lineStrong: 0.24, track: 0.1, hi: 0.92, mid: 0.72, lo: 0.52, tint: 0.16, roleLine: 0.36 };
const LIGHT_ALPHA = { sheet: 0, card: 0.04, inset: 0.04, line: 0.14, lineStrong: 0.22, track: 0.08, hi: 0.9, mid: 0.68, lo: 0.56, tint: 0.1, roleLine: 0.32 };
const HEX_RADIX = 16;
function alphaOf(hex, alpha) {
  const channels = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), HEX_RADIX));
  return `rgba(${channels.join(",")},${alpha})`;
}
const ROLE_FG = {
  read: ["#7FB6E8", "#23629C"],
  edit: ["#E58A5F", "#9C4423"],
  run: ["#B19CF3", "#6243C4"],
  search: ["#5CC8C2", "#10696E"],
  ok: ["#6FC593", "#1F6C42"],
  warn: ["#E9B949", "#7F5800"],
  danger: ["#F2727F", "#B32336"],
  plan: ["#E07BC0", "#A2317B"]
};
function paletteOf(isLight) {
  const a = isLight ? LIGHT_ALPHA : DARK_ALPHA;
  const ink = (alpha) => isLight ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha})`;
  const roles = Object.fromEntries(ROLES.map((name) => {
    const fg = ROLE_FG[name][isLight ? 1 : 0];
    return [name, { fg, tint: alphaOf(fg, a.tint), line: alphaOf(fg, a.roleLine) }];
  }));
  return {
    sheet: ink(a.sheet),
    card: ink(a.card),
    inset: ink(a.inset),
    line: ink(a.line),
    lineStrong: ink(a.lineStrong),
    track: ink(a.track),
    hi: ink(a.hi),
    mid: ink(a.mid),
    lo: ink(a.lo),
    onRole: isLight ? "#FFFFFF" : "rgba(0,0,0,.84)",
    roles
  };
}
const DARK = paletteOf(false);
const LIGHT = paletteOf(true);
const palette = (isLight) => DARK;
const OWN_BADGES = {
  doc: { dark: { fg: "#B8AADA", tint: alphaOf("#B8AADA", DARK_ALPHA.tint) }, light: { fg: "#5A4691", tint: alphaOf("#5A4691", LIGHT_ALPHA.tint) } },
  misc: { dark: { fg: DARK.mid, tint: DARK.track }, light: { fg: LIGHT.mid, tint: LIGHT.track } }
};
const EXT_KIND$1 = {
  ts: "code",
  tsx: "code",
  js: "code",
  jsx: "code",
  mjs: "code",
  cjs: "code",
  mts: "code",
  cts: "code",
  py: "py",
  pyi: "py",
  md: "doc",
  mdx: "doc",
  txt: "doc",
  rst: "doc",
  json: "data",
  csv: "data",
  yaml: "data",
  yml: "data",
  toml: "data",
  xml: "data",
  pdf: "pdf",
  png: "img",
  jpg: "img",
  jpeg: "img",
  gif: "img",
  svg: "img",
  webp: "img",
  ico: "img"
};
const EXT_LABEL = { json: "{}", yaml: "YML", jpeg: "JPG" };
const BADGE_CHARS = 3;
function fileType(name) {
  const base = name.split("/").pop() ?? name;
  const dot = base.lastIndexOf(".");
  const ext = (dot >= 0 ? base.slice(dot + 1) : base).toLowerCase();
  const isGit = base.toLowerCase().startsWith(".git");
  const kind = isGit ? "misc" : EXT_KIND$1[ext] ?? "misc";
  const label = isGit ? "GIT" : EXT_LABEL[ext] ?? [...ext].slice(0, BADGE_CHARS).join("").toUpperCase();
  return { kind, label: label || "·" };
}
const kebab = (name) => name.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
function paintVars(isLight) {
  const p = palette();
  const vars = {};
  const { roles, ...neutrals } = p;
  for (const [name, hex] of Object.entries(neutrals))
    vars[kebab(name)] = hex;
  for (const name of ROLES) {
    vars[name] = roles[name].fg;
    vars[`${name}-tint`] = roles[name].tint;
    vars[`${name}-line`] = roles[name].line;
  }
  for (const kind of ["doc", "misc"]) {
    const own = OWN_BADGES[kind]["dark"];
    vars[`file-${kind}`] = own.fg;
    vars[`file-${kind}-tint`] = own.tint;
  }
  return vars;
}
Object.keys(paintVars());

const TOKEN_SHAPE = new RegExp([
  "-----BEGIN ",
  String.raw`\bsk-[A-Za-z0-9_-]{16,}`,
  String.raw`\bsk_(live|test)_[A-Za-z0-9]{10,}`,
  String.raw`\bgh[pousr]_[A-Za-z0-9]{20,}`,
  String.raw`\bgithub_pat_[A-Za-z0-9_]{20,}`,
  String.raw`\bxox[abprs]-[A-Za-z0-9-]{10,}`,
  String.raw`\bAKIA[0-9A-Z]{16}\b`,
  String.raw`\bnpm_[A-Za-z0-9]{36}\b`,
  String.raw`\bAIza[0-9A-Za-z_-]{35}\b`,
  String.raw`\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}`,
  String.raw`\bauthorization:\s*bearer\s+\S{8,}`,
  String.raw`\b[a-z][a-z0-9+.-]*://[^\s:/@]+:[^\s/@]{3,}@`,
  String.raw`\b(mysql|mysqldump|psql)\b[^\n]*\s-p\S{3,}`
].join("|"), "i");
const PAIR = /["']?([A-Za-z_][\w.-]*)["']?\s*[:=]\s*("[^"\n]*"|'[^'\n]*'|[^\s,;#(){}<>]+)/g;
const KEY_WORDS = new Set(["key", "token", "secret", "password", "passwd", "authorization"]);
const ABOUT = /^(hint|label|too.*|placeholder)$/;
const CODE_WORDS = new Set(["string", "number", "boolean", "any", "unknown", "null", "undefined", "true", "false", "none"]);
const MIN_VALUE = 4;
const partsOf = (name) => name.split(/[_.-]+/).flatMap((part) => part.split(/(?<=[a-z0-9])(?=[A-Z])/)).map((part) => part.toLowerCase()).filter(Boolean);
function isKeyName(name) {
  const parts = partsOf(name);
  const last = parts.at(-1) ?? "";
  if (parts.length === 1 && last === "key")
    return false;
  return parts.some((part) => KEY_WORDS.has(part)) && !ABOUT.test(last);
}
function isCodeValue(value, name) {
  if (/^["']/.test(value))
    return false;
  if (CODE_WORDS.has(value.toLowerCase()))
    return true;
  if (/^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)+$/.test(value) || /^[a-z]+[A-Z]\w*$/.test(value))
    return true;
  return /^[\d_.]+$/.test(value) && !KEY_WORDS.has(partsOf(name).at(-1) ?? "");
}
const isKeyPair = (name, value) => isKeyName(name) && value.replace(/^["']|["']$/g, "").length >= MIN_VALUE && !isCodeValue(value, name);
const looksSecret = (text) => TOKEN_SHAPE.test(text) || [...text.matchAll(PAIR)].some(([, name = "", value = ""]) => isKeyPair(name, value));

const PEEK = { lines: 8, cols: 72, headBytes: 4096, wholeMax: 16384, thumbPx: 240, thumbMax: 48000, pathCols: 48 };
const SECRET_NAME = /^(\.env(?!\.(example|sample|template|dist)$)(\..+)?|\.envrc|\.dev\.vars|\.vault-token|\.netrc|\.npmrc|\.pypirc|\.pgpass|\.git-credentials|\.credentials\.json|\.claude\.json|\.htpasswd|\.zshrc|\.zprofile|\.zshenv|\.bashrc|\.bash_profile|\.profile|terraform\.tfstate(\..+)?|id_(rsa|dsa|ecdsa|ed25519)(\..+)?|credentials(\..+)?|secrets?(\..+)?|.*\.(pem|key|p12|pfx|jks|keystore|ovpn|kdbx|asc|gpg|tfvars)|service[-_]?account.*\.json)$/i;
const SECRET_DIR = /(^|\/)(\.ssh|\.gnupg|\.aws|\.docker|\.kube)\/|(^|\/)\.config\/gh\/hosts\.yml$|(^|\/)\.claude\/settings[^/]*\.json$/i;
const IMAGE = /\.(png|jpe?g|gif|webp|heic|heif|tiff?|bmp)$/i;
const KNOWN_BINARY = /\.(pdf|zip|gz|tgz|bz2|xz|7z|rar|tar|mp4|mov|m4v|webm|mp3|m4a|wav|aiff?|flac|ogg|woff2?|ttf|otf|ico|icns|dmg|pkg|exe|dll|so|dylib|wasm|sqlite3?|db|jar|class|o|a|bin|psd|sketch|fig|docx?|xlsx?|pptx?|numbers|pages|flp)$/i;
const CONTROL = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u2028\u2029]/g;
const TAB = /\t/g;
const TAB_SPACES = "  ";
const KIB = 1024;
const MIB = KIB * KIB;
const DAY_MS = 86400000;
const MONTH_DAYS = 30;
const YEAR_DAYS = 365;
function isSecretPath(path) {
  const plain = path.replace(/\\/g, "/");
  return SECRET_NAME.test(plain.split("/").pop() ?? plain) || SECRET_DIR.test(plain);
}
const isImagePath = (path) => IMAGE.test(path);
const isKnownBinary = (path) => KNOWN_BINARY.test(path);
const BAD_CHAR_SHARE = 50;
const looksBinary = (text) => text.includes("\x00") || (text.match(/\uFFFD/g)?.length ?? 0) > text.length / BAD_CHAR_SHARE;
function firstLines(text, cap = PEEK) {
  const lines = text.replace(/\r\n?/g, `
`).split(`
`, cap.lines + 1).slice(0, cap.lines);
  const kept = lines.map((line) => {
    const clean = line.replace(TAB, TAB_SPACES).replace(CONTROL, "").trimEnd();
    const chars = [...clean];
    return chars.length > cap.cols ? `${chars.slice(0, cap.cols - 1).join("")}…` : clean;
  });
  while (kept.length > 0 && kept[kept.length - 1] === "")
    kept.pop();
  return kept;
}
const TAIL_SHARE = 0.6;
function shortMiddle(path, max = PEEK.pathCols) {
  const chars = [...path];
  if (chars.length <= max)
    return path;
  const tail = Math.ceil((max - 1) * TAIL_SHARE);
  return `${chars.slice(0, max - 1 - tail).join("")}…${chars.slice(chars.length - tail).join("")}`;
}
function sizeText(bytes) {
  const dec = pick({ en: ".", tr: "," });
  const one = (n) => n < 10 ? n.toFixed(1).replace(".", dec) : String(Math.round(n));
  if (bytes < KIB)
    return `${bytes} B`;
  return bytes < MIB ? `${one(bytes / KIB)} KB` : `${one(bytes / MIB)} MB`;
}
function ageText(mtimeMs, now) {
  const days = Math.floor((now - mtimeMs) / DAY_MS);
  if (days < 1)
    return pick({ en: "changed today", tr: "bugün değişti" });
  if (days === 1)
    return pick({ en: "changed yesterday", tr: "dün değişti" });
  if (days < MONTH_DAYS * 2)
    return pick({ en: `changed ${days} days ago`, tr: `${days} gün önce değişti` });
  const months = Math.floor(days / MONTH_DAYS);
  if (days < YEAR_DAYS)
    return pick({ en: `changed ${months} months ago`, tr: `${months} ay önce değişti` });
  const years = Math.floor(days / YEAR_DAYS);
  return pick({ en: `changed ${years === 1 ? "a year" : `${years} years`} ago`, tr: `${years} yıl önce değişti` });
}
const KIND_WORDS = {
  text: { en: "text", tr: "metin" },
  image: { en: "picture", tr: "resim" },
  binary: { en: "file", tr: "dosya" },
  secret: { en: "file", tr: "dosya" },
  missing: { en: "file", tr: "dosya" },
  folder: { en: "folder", tr: "klasör" },
  other: { en: "file", tr: "dosya" }
};
function peekCard(peek, now) {
  const label = fileType(peek.path).label;
  const kind = peek.state === "folder" ? pick(KIND_WORDS.folder) : `${label} ${pick(KIND_WORDS[peek.state])}`;
  const pixels = peek.pixels ? `${peek.pixels.width}×${peek.pixels.height}` : "";
  const facts = [kind, pixels, peek.size === undefined || peek.state === "folder" ? "" : sizeText(peek.size), peek.mtimeMs === undefined ? "" : ageText(peek.mtimeMs, now)];
  return { path: shortMiddle(peek.path), facts: peek.state === "missing" ? "" : facts.filter(Boolean).join(" · "), note: noteOf(peek), lines: peek.state === "text" ? peek.lines ?? [] : [] };
}
function noteOf(peek) {
  if (peek.state === "missing")
    return pick({ en: "This file is no longer there.", tr: "Bu dosya artık yok." });
  if (peek.state === "secret")
    return pick({ en: "May hold secrets, no preview.", tr: "Gizli olabilir, önizleme yok." });
  if (peek.state === "binary")
    return pick({ en: "Not text: press to open it.", tr: "Metin değil: açmak için bas." });
  if (peek.state === "text" && (peek.lines ?? []).length === 0)
    return pick({ en: "Empty.", tr: "Boş." });
  return null;
}
const isPreviewOff = (value) => typeof value === "string" && /^(off|0|no|false)$/i.test(value.trim());

const DRIVE = /^[A-Za-z]:(?=[\\/]|$)/;
const UNC = /^\\\\[^\\/]+[\\/]/;
const BASH_DRIVE = /^\/([A-Za-z])(?=\/|$)/;
const isWindowsPath = (path) => DRIVE.test(path) || UNC.test(path);
const slashed = (path) => isWindowsPath(path) ? path.replace(/\\/g, "/") : path;
const isRootedPath = (path) => path.startsWith("/") || isWindowsPath(path);
const fromBash = (path, cwd) => isWindowsPath(cwd) ? path.replace(BASH_DRIVE, (_, drive) => `${drive.toUpperCase()}:`) : path;
function absoluteOf(path, cwd) {
  const own = isWindowsPath(cwd) ? path.replace(/\\/g, "/") : slashed(path);
  const whole = isRootedPath(path) ? fromBash(slashed(path), cwd) : `${slashed(cwd).replace(/\/+$/, "")}/${own}`;
  if (!isRootedPath(whole))
    return null;
  const drive = DRIVE.exec(whole)?.[0] ?? (whole.startsWith("//") ? "/" : "");
  const parts = [];
  for (const part of whole.slice(drive.length).split("/")) {
    if (part === "" || part === ".")
      continue;
    if (part === "..")
      parts.pop();
    else
      parts.push(part);
  }
  return `${drive}/${parts.join("/")}`;
}
const samePathKey = (path) => isWindowsPath(path) ? slashed(path).replace(/\/+$/, "").toLowerCase() : path.replace(/(?<=.)\/+$/, "");
function isInside(path, dir) {
  const [inner, outer] = [samePathKey(path), samePathKey(dir)];
  return outer !== "" && (inner === outer || inner.startsWith(outer === "/" ? "/" : `${outer}/`));
}
const fileUrl = (path) => {
  const own = slashed(path);
  if (own.startsWith("//"))
    return `file:${own}`;
  return own.startsWith("/") ? `file://${own}` : `file:///${own}`;
};

const SCRATCHPAD = /^(\/private)?\/tmp\/claude-[^/]+\/s\/[^/]+\/scratchpad(\/|$)/;
const LEARNED_KEY = "__modzSessionFolders";
const holder = globalThis;
const learned = holder[LEARNED_KEY] ??= { real: new Map, added: new Set };
const keyOf$1 = (dir) => absoluteOf(dir, "/") ?? dir;
const learnRealFolder = (cwd, real) => void learned.real.set(keyOf$1(cwd), real);
const learnAddedFolder = (dir) => void learned.added.add(dir);
const isUnder = (path, dir) => dir !== "/" && isInside(path, dir);
function fileSide(path, at) {
  const cwd = absoluteOf(at.cwd, "/") ?? "";
  const whole = absoluteOf(path, cwd);
  if (whole === null || cwd === "/" || cwd === "")
    return "outside";
  const roots = [cwd, learned.real.get(cwd) ?? cwd, ...learned.added];
  const isIn = (p) => SCRATCHPAD.test(p) || roots.some((root) => isUnder(p, root));
  const real = at.realPath === undefined ? whole : absoluteOf(at.realPath, cwd);
  return isIn(whole) && real !== null && isIn(real) ? "inside" : "outside";
}
const LABEL_SPECIAL = /[\\[\]<>`*_:]|(?<=www)\./gi;
const PATH_SPECIAL = /[%<>#?\u0000-\u001f\u007f]/g;
const linkLabel = (label) => label.replace(/[\r\n]+/g, " ").replace(LABEL_SPECIAL, (ch) => `\\${ch}`);
const fileLink = (label, path) => `[${linkLabel(label)}](<${(isWindowsPath(path) ? fileUrl(path) : `file://${path}`).replace(PATH_SPECIAL, encodeURIComponent)}>)`;

const THUMB_MAX_PX = 160;
const DEFAULT_GROUND = "inverseText";
const CARD_GAP = 1;
const CARD_INDENT = 2;
const CARD_FRAME_ROWS = 6;
const CARD_ROOM = PEEK.lines + CARD_FRAME_ROWS;
function cardColumn(ui, props, children) {
  const written = children.flat().filter(Boolean).reverse();
  return h(ui.Box, {
    ...props,
    flexDirection: "column-reverse"
  }, written);
}
function thumbView(ui, peek) {
  if (!peek.thumb || !("Svg" in ui) || !peek.pixels)
    return null;
  const scale = Math.min(1, THUMB_MAX_PX / Math.max(peek.pixels.width, peek.pixels.height));
  const width = Math.max(1, Math.round(peek.pixels.width * scale));
  const height = Math.max(1, Math.round(peek.pixels.height * scale));
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><image href="data:image/jpeg;base64,${peek.thumb}" width="${width}" height="${height}"/></svg>`;
  return h(ui.Svg, {
    source,
    alt: peek.path.split("/").pop() ?? peek.path,
    width,
    height
  });
}
function previewCard(ui, peek, at) {
  const { Box, Text } = ui;
  const card = peekCard(peek, at.now);
  const edge = at.isAbove ? { bottom: CARD_GAP } : { top: CARD_GAP };
  return h(Box, {
    display: "none",
    hover: { display: "flex" },
    position: "absolute",
    ...edge,
    left: CARD_INDENT,
    right: 0,
    backgroundColor: at.ground ?? DEFAULT_GROUND,
    flexDirection: "column",
    borderStyle: "round",
    borderDimColor: true,
    paddingX: 1
  }, h(Text, {
    dimColor: true,
    wrap: "truncate-middle"
  }, card.path), card.facts === "" ? null : h(Text, {
    dimColor: true,
    wrap: "wrap"
  }, card.facts), card.lines.map((line, i) => h(Text, {
    key: `l${i}`,
    mono: true,
    wrap: "truncate-end"
  }, line === "" ? " " : line)), thumbView(ui, peek), card.note === null ? null : h(Text, {
    wrap: "wrap"
  }, card.note), at.foot ? h(Text, {
    dimColor: true,
    wrap: "truncate-end"
  }, at.foot) : null);
}
function withPreview(ui, o) {
  const { Box } = ui;
  const place = { now: o.now, ...o.isAbove ? { isAbove: true } : {}, ...o.ground ? { ground: o.ground } : {}, ...o.foot ? { foot: o.foot } : {} };
  const card = o.peek === undefined || o.isCardless === true ? null : previewCard(ui, o.peek, place);
  return h(Box, {
    key: o.key,
    flexDirection: "column",
    position: "relative"
  }, o.children, card);
}
const baseName = (path) => path.replace(/\/+$/, "").split("/").pop() || path;
const FOOT = {
  en: { claude: "Opens in Claude", app: (app) => `Opens with ${app}` },
  tr: { claude: "Claude’da açılır", app: (app) => `${app} ile açılır` }
};
function footOf(path, at) {
  if (at.isInside)
    return pick(FOOT).claude;
  const app = opensWith(path, at.editor);
  return app === null ? undefined : pick(FOOT).app(app);
}
function fileRef(ui, o) {
  const { Box, Markdown } = ui;
  const isInside = fileSide(o.path, { cwd: o.cwd, ...o.peek?.realPath ? { realPath: o.peek.realPath } : {} }) === "inside";
  const text = fileLink(o.label ?? baseName(o.path), o.path);
  const href = /\(<(.*)>\)$/.exec(text)?.[1] ?? "";
  const press = isInside ? {} : { pressableLinks: [href], onLinkPress: () => void o.onOpen() };
  const name = h(Markdown, {
    key: o.key,
    text,
    ...o.isQuiet ? { dimColor: true } : {},
    ...press
  });
  const line = o.before || o.after?.some(Boolean) ? h(Box, {
    flexDirection: "row",
    columnGap: 1,
    flexWrap: "wrap",
    alignItems: "center"
  }, o.before ?? null, name, o.after) : name;
  const foot = footOf(o.path, { isInside, ...o.editor ? { editor: o.editor } : {} });
  const card = { ...o.peek ? { peek: o.peek } : {}, ...o.isCardless ? { isCardless: true } : {}, ...o.isAbove ? { isAbove: true } : {}, ...o.ground ? { ground: o.ground } : {}, ...foot ? { foot } : {} };
  return withPreview(ui, { key: `${o.key}-ref`, now: o.now, children: line, ...card });
}

function fileRow(ui, item, at) {
  const { Text } = ui;
  const { ctx } = at;
  const diff = item.diff ? `+${item.diff[0]} −${item.diff[1]}` : "";
  const facts = [item.dir, item.did, diff, item.cost ?? ""].filter(Boolean).join(" · ");
  return fileRef(ui, {
    path: item.id,
    key: `${at.list}:${item.id}`,
    cwd: ctx.cwd,
    ...ctx.editor ? { editor: ctx.editor } : {},
    onOpen: () => ctx.open(item.id),
    now: ctx.now,
    isCardless: ctx.isCardless,
    ...ctx.ground ? { ground: ctx.ground } : {},
    ...ctx.peeks[item.id] ? { peek: ctx.peeks[item.id] } : {},
    ...ctx.dotOf?.(item.id) ? { before: h(Text, {
      color: ctx.dotOf(item.id) ?? undefined
    }, "●") } : {},
    after: [facts === "" ? null : h(Text, {
      dimColor: true,
      wrap: "wrap"
    }, facts)]
  });
}
function fileList(ui, o) {
  const { Text } = ui;
  if (o.items.length === 0 && o.empty === undefined)
    return null;
  const rows = o.items.length === 0 ? [h(Text, {
    key: `${o.key}-none`,
    dimColor: true,
    wrap: "wrap"
  }, o.empty)] : o.items.map((item) => fileRow(ui, item, { list: o.key, ctx: o.ctx }));
  return cardColumn(ui, { key: o.key }, [h(Text, {
    key: `${o.key}-title`,
    bold: true,
    wrap: "wrap"
  }, o.title), ...rows]);
}

const FILL = /<rect\b[^>]*\bdata-m-fill\b[^>]*>/g;
const DONE = /<path\b[^>]*\bdata-m-done\b[^>]*>/g;
const WIDTH = /\swidth="([\d.]+)"/;
const CLASS = /\sclass="([^"]*)"/;
const STYLE = /\sstyle="([^"]*)"/;
const MIN_RATIO_STEP = 0.02;
const RATIO_DIGITS = 3;
const widthOf$1 = (tag) => Number(WIDTH.exec(tag)?.[1] ?? 0);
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
    const from = was === undefined ? 0 : widthOf$1(was);
    const to = widthOf$1(tag);
    if (from <= 0 || to <= 0 || Math.abs(from - to) / to < MIN_RATIO_STEP)
      return tag;
    const slide = `--m-from:${(from / to).toFixed(RATIO_DIGITS)}`;
    const styled = STYLE.test(tag) ? tag.replace(STYLE, (_, rules) => ` style="${slide};${rules}"`) : tag.replace(/\s*\/?>$/, ` style="${slide}"$&`);
    return withClass(styled, "m-from");
  });
}
function drawDone(before, now) {
  const had = (before.match(DONE) ?? []).length;
  let index = 0;
  return now.replace(DONE, (tag) => index++ < had ? tag : withClass(tag, "m-draw", ' pathLength="1"'));
}
function markChanges(before, now) {
  return drawDone(before, slideFills(before, now));
}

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

const BOLD_WIDTH = 1.07;
function measure$1(text, size, isBold = false) {
  const plain = [...text].reduce((sum, ch) => {
    if ("iljtfıI.,:;|!'` ".includes(ch))
      return sum + size * 0.3;
    if ("mwMW@%".includes(ch))
      return sum + size * 0.84;
    return sum + (ch >= "A" && ch <= "Z" ? size * 0.65 : size * 0.55);
  }, 0);
  return isBold ? plain * BOLD_WIDTH : plain;
}
function fitMiddle(text, width, font) {
  const { size, isBold = false } = font;
  if (measure$1(text, size, isBold) <= width)
    return text;
  const chars = [...text];
  let keep = chars.length - 1;
  while (keep > 2) {
    const head = Math.ceil(keep / 2);
    const cut = `${chars.slice(0, head).join("")}…${chars.slice(chars.length - (keep - head)).join("")}`;
    if (measure$1(cut, size, isBold) <= width)
      return cut;
    keep -= 1;
  }
  return `${chars[0] ?? ""}…`;
}

const KIND_MARK = "■";
const EXT_KIND = {};
const EXTS = {
  code: "ts tsx js jsx mjs cjs mts cts py pyi rb go rs swift kt java c h cc cpp hpp cs php sh bash zsh fish css scss less html vue svelte dart lua sql",
  doc: "md mdx txt rst pdf doc docx rtf tex",
  data: "json jsonc json5 yaml yml toml csv tsv xml lock ini env plist cfg conf",
  image: "png jpg jpeg gif svg webp ico heic avif bmp tiff"
};
for (const [kind, list] of Object.entries(EXTS))
  for (const ext of list.split(" "))
    EXT_KIND[ext] = kind;
const TEST_NAME = /(\.|_|-)(test|spec)s?\.[^.]+$|^test_/i;
const TEST_DIR = /\/(tests?|__tests__|spec)\//i;
function deskKind(id) {
  const name = id.split("/").pop() ?? id;
  if (TEST_NAME.test(name) || TEST_DIR.test(id))
    return "test";
  const dot = name.lastIndexOf(".");
  return dot > 0 ? EXT_KIND[name.slice(dot + 1).toLowerCase()] ?? "other" : "other";
}
const TEAL_SHARE = 0.5;
const SAND_SHARE = 0.45;
function kindInk(kind, pal) {
  const { roles } = pal;
  const inks = {
    code: roles.read.fg,
    test: roles.run.fg,
    doc: pal.mid,
    data: mix(roles.read.fg, roles.ok.fg, TEAL_SHARE),
    image: roles.plan.fg,
    other: pal.lo
  };
  return inks[kind];
}
const folderInk = (pal) => mix(pal.roles.warn.fg, pal.mid, SAND_SHARE);

const ADD_COLOR$1 = "#98c379";
const DEL_COLOR$1 = "#e06c75";
const PX_PER_COL = 9;
const NAME_PX = 14;
const LEVEL_CELLS = 2;
const MARK_CELLS = 2;
const BUTTON_PAD_PX = 12;
const RIGHT_GAP_PX = 10;
const MIN_NAME_PX = 72;
function clean(segs) {
  for (const seg of segs)
    for (const k of Object.keys(seg))
      if (seg[k] === undefined)
        delete seg[k];
  return segs;
}
function countSegs(c, theme) {
  if (!c)
    return [];
  const out = [];
  if (c[0] > 0)
    out.push({ t: ` ?:${c[0]}`, c: GIT_COLOR["?"] });
  if (c[1] > 0)
    out.push({ t: ` M:${c[1]}`, c: GIT_COLOR.M });
  if (c[2] > 0)
    out.push({ t: ` D:${c[2]}`, c: theme.urgent });
  return out;
}
function statusOf(ctx, id) {
  return ctx.t.git[id] ?? (underAny(dirname(id), ctx.untracked, ctx.t.root) ? "?" : undefined);
}
function metaOf(ctx, r) {
  const { t } = ctx;
  const n = r.node;
  if (t.showSize) {
    if (n.kind === "dir")
      return n.id in t.dirSizes ? formatSize(t.dirSizes[n.id] ?? -1) : "…";
    return n.kind === "file" || n.kind === "link" && n.size > 0 ? formatSize(n.size) : "";
  }
  return t.diff[n.id] || n.kind !== "file" ? "" : stamp(n.mtime, ctx.now);
}
const fit = (name, cols) => name.length > cols ? name.slice(0, Math.max(1, cols - 1)) + "…" : name;
function gitColorOf(status, theme) {
  if (status === "D" || status === "U")
    return theme.urgent;
  return status ? GIT_COLOR[status] ?? theme.muted : undefined;
}
function terminalColors(theme, n, git) {
  if (git.isIgnored)
    return { icon: theme.muted, name: theme.muted };
  if (git.color !== undefined)
    return { icon: git.color, name: git.color };
  if (n.hidden)
    return { icon: theme.muted, name: theme.muted };
  return { icon: n.kind === "dir" ? theme.accent : theme.muted, name: theme.fg || undefined };
}
function badgeText(ctx, s) {
  if (s.hasCounts)
    return "";
  if (s.status)
    return ` ${s.status}`;
  if (!s.isIgnored)
    return "  ";
  return ctx.unicode ? " ⊘" : " ";
}
function caretOf(r, unicode) {
  if (r.node.kind !== "dir")
    return "  ";
  if (unicode)
    return (r.open ? "▾" : "▸") + " ";
  return (r.open ? CHEVRON_OPEN : CHEVRON_CLOSED) + " ";
}
function glyphOf(ctx, r) {
  const n = r.node;
  if (!ctx.unicode)
    return fileIcon(n, r.open, n.kind === "dir" && n.id === ctx.t.top);
  return n.kind === "dir" ? "■" : "·";
}
function terminalRow(ctx, r) {
  const { t, theme, unicode } = ctx;
  const n = r.node;
  const status = statusOf(ctx, n.id);
  const isIgnored = !status && underAny(n.id, ctx.ignored, t.root);
  const gitColor = gitColorOf(status, theme);
  const isBright = ctx.bright.has(n.id);
  const isDim = !isBright && ctx.dimmed.has(n.id);
  const tone = t.flashTones[n.id] ?? "orange";
  const colors = terminalColors(theme, n, { color: gitColor, isIgnored });
  const loc = t.diff[n.id];
  const meta = metaOf(ctx, r);
  const cost = ctx.costOf(n.id);
  const locText = loc ? `${loc[0] ? ` +${loc[0]}` : ""}${loc[1] ? ` -${loc[1]}` : ""}` : "";
  const dirCounts = n.kind === "dir" ? countSegs(t.counts[n.id], theme) : [];
  const badge = badgeText(ctx, { status, isIgnored, hasCounts: dirCounts.length > 0 });
  const countsText = dirCounts.map((c) => c.t).join("");
  const cols = Math.max(4, ctx.width - r.depth * 2 - 6 - (meta ? meta.length + 1 : 0) - (cost ? cost.length + 1 : 0) - locText.length - badge.length - countsText.length);
  const caret = caretOf(r, unicode);
  const glyph = glyphOf(ctx, r);
  const lit = isBright || isDim;
  const left = [
    { t: "  ".repeat(r.depth) },
    { t: caret, c: theme.muted },
    lit ? { t: glyph + " ", sh: tone, dim: isDim, one: true } : { t: glyph + " ", c: colors.icon },
    lit ? { t: fit(n.name, cols), sh: tone, dim: isDim, b: isBright } : { t: fit(n.name, cols), c: colors.name, b: n.id === t.selected, s: status === "D" && n.kind !== "dir" }
  ];
  const right = [];
  if (cost)
    right.push({ t: ` ${cost}`, c: TONES.blue?.solid ?? theme.accent });
  if (meta)
    right.push({ t: ` ${meta}`, c: theme.muted });
  if (loc && loc[0] > 0)
    right.push({ t: ` +${loc[0]}`, c: ADD_COLOR$1 });
  if (loc && loc[1] > 0)
    right.push({ t: ` -${loc[1]}`, c: DEL_COLOR$1 });
  right.push(...dirCounts);
  if (badge)
    right.push({ t: badge, c: status ? gitColor : theme.muted, b: true });
  return { id: n.id, left: clean(left), right: clean(right) };
}
const changesIn = (ctx, n) => n.kind === "dir" ? (ctx.t.counts[n.id] ?? [0, 0, 0]).reduce((a, b) => a + b, 0) : 0;
function desktopPrefix(ctx, r, role) {
  const { pal } = ctx;
  const n = r.node;
  const indent = r.depth > 0 ? [{ t: "", cells: r.depth * LEVEL_CELLS }] : [];
  const lit = role ? pal.roles[role].fg : null;
  if (n.kind === "dir")
    return [...indent, { t: r.open ? "▾" : "▸", c: lit ?? folderInk(pal), cells: MARK_CELLS }];
  const isQuiet = n.hidden || underAny(n.id, ctx.ignored, ctx.t.root);
  return [...indent, { t: KIND_MARK, c: lit ?? (isQuiet ? pal.lo : kindInk(deskKind(n.id), pal)), cells: MARK_CELLS }];
}
function fileState(ctx, id) {
  const { pal } = ctx;
  const w = deskWords();
  const status = statusOf(ctx, id);
  if (status === "D")
    return { word: w.rowGone, c: pal.roles.danger.fg };
  if (status === "?" || status === "A")
    return { word: w.rowNew, c: pal.roles.ok.fg };
  if (status)
    return { word: w.rowChanged, c: pal.roles.warn.fg };
  return ctx.touched?.has(id) ? { word: "", c: pal.mid } : null;
}
const dotOf = (ctx, id) => fileState(ctx, id)?.c ?? null;
function changeMark(ctx, n) {
  const changes = changesIn(ctx, n);
  if (n.kind === "dir")
    return changes ? [{ t: ` ● ${deskWords().dirChanged(changes)}`, c: ctx.pal.roles.warn.fg }] : [];
  const state = fileState(ctx, n.id);
  if (state === null)
    return [];
  return [{ t: state.word ? ` ● ${state.word}` : " ●", c: state.c }];
}
function desktopRight(ctx, r, role) {
  const { t, pal } = ctx;
  const n = r.node;
  const live = role ? ctx.pillOf(n.id, role) : "";
  if (role && live)
    return { must: [{ t: ` ${live}`, c: pal.roles[role].fg }], may: [] };
  const loc = t.diff[n.id];
  const lines = loc && !t.showSize && n.kind !== "dir" ? [{ t: ` +${loc[0]} −${loc[1]}`, c: pal.lo }] : [];
  const meta = metaOf(ctx, r);
  return { must: changeMark(ctx, n), may: [...lines, ...meta ? [{ t: ` ${meta}`, c: pal.lo }] : []] };
}
const widthOf = (segs) => measure$1(segs.map((x) => x.t).join(""), NAME_PX);
function fitRow(ctx, r, right, isBold) {
  const room = (ctx.width - r.depth * LEVEL_CELLS - MARK_CELLS) * PX_PER_COL - (r.node.kind === "dir" ? BUTTON_PAD_PX : 0);
  const whole = measure$1(r.node.name, NAME_PX, isBold);
  const must = room - widthOf(right.must) < MIN_NAME_PX ? [] : right.must;
  const kept = [...must];
  for (const seg of right.may)
    if (whole + widthOf([...kept, seg]) + RIGHT_GAP_PX <= room)
      kept.push(seg);
  return { name: fitMiddle(r.node.name, Math.max(MIN_NAME_PX, room - widthOf(kept) - RIGHT_GAP_PX), { size: NAME_PX, isBold }), right: kept };
}
function nameColor(ctx, id, isHidden) {
  return isHidden || underAny(id, ctx.ignored, ctx.t.root) ? ctx.pal.lo : ctx.pal.hi;
}
function desktopRow(ctx, r) {
  const { t } = ctx;
  const n = r.node;
  const isBright = ctx.bright.has(n.id);
  const isDim = !isBright && ctx.dimmed.has(n.id);
  const tone = t.flashTones[n.id] ?? "orange";
  const role = isBright ? roleOfTone(tone) : null;
  const isBold = isBright || isDim || n.id === t.selected || n.kind === "dir";
  const { name, right } = fitRow(ctx, r, desktopRight(ctx, r, role), isBold);
  const status = statusOf(ctx, n.id);
  const label = isBright || isDim ? { t: name, sh: tone, dim: isDim, b: true } : { t: name, c: nameColor(ctx, n.id, n.hidden), b: n.id === t.selected || n.kind === "dir", s: status === "D" && n.kind !== "dir" };
  return { id: n.id, left: clean([...desktopPrefix(ctx, r, role), label]), right: clean(right), ...role ? { bg: ctx.pal.roles[role].tint } : {} };
}

const TOOL_KEYS = { r: "refresh", c: "collapse", s: "size", u: "up", p: "cwd", ".": "hidden", x: "unselect" };
const MORE_KEYS = ["size", "up", "cwd", "unselect"];
function toolLabels() {
  const { tools } = words();
  return { refresh: tools.refresh, collapse: tools.collapse, size: tools.sizes, up: tools.up, cwd: tools.cwd, hidden: tools.hidden, unselect: tools.unselect, more: tools.more };
}
const isOnOf = (t) => ({ size: t.showSize, hidden: t.showHidden, more: t.showTools });
function drawFind(ui, bar) {
  const { Box, Button, Input } = ui;
  const { t } = bar;
  const w = words();
  return h(Box, {
    flexDirection: "row",
    gap: 1,
    alignItems: "center"
  }, h(Box, {
    flexGrow: 1,
    flexShrink: 1
  }, h(Input, {
    key: "q",
    placeholder: w.find,
    autoFocus: true,
    value: t.query,
    onInput: bar.search.onInput,
    onSubmit: bar.search.onSubmit
  })), t.query ? h(Button, {
    key: "clear",
    plain: true,
    dimColor: true,
    label: w.clear,
    onPress: () => bar.search.onInput("")
  }) : null);
}
function drawMore(ui, bar) {
  const { Box, Button } = ui;
  const { t, act } = bar;
  if (!t.showTools)
    return null;
  const labels = toolLabels();
  const isOn = isOnOf(t);
  const more = MORE_KEYS.filter((k) => k !== "unselect" || t.selected);
  return h(Box, {
    flexDirection: "column",
    gap: 1
  }, h(Box, {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 1
  }, more.map((k) => h(Button, {
    key: k,
    plain: true,
    dimColor: isOn[k] !== true,
    label: labels[k],
    onPress: act[k]
  }))));
}

function segView(ui, seg, key) {
  const { Box, Text } = ui;
  const text = h(Text, {
    color: seg.c,
    bold: seg.b,
    strikethrough: seg.s,
    italic: seg.i,
    dimColor: seg.dim
  }, seg.t);
  return seg.cells === undefined ? h(Box, {
    key
  }, text) : h(Box, {
    key,
    width: seg.cells,
    flexShrink: 0,
    justifyContent: "center"
  }, text);
}
function folderView(ui, n, at) {
  const { Button, Text } = ui;
  const { label, arrow } = at;
  const isQuiet = label.dim === true || label.c === at.tree.rows.pal.lo;
  return h(Button, {
    key: `ft-dir:${n.id}`,
    plain: true,
    label: n.name,
    onPress: () => at.tree.fold(n.id)
  }, h(Text, {
    color: arrow.c
  }, `${arrow.t} `), h(Text, {
    color: isQuiet ? undefined : label.c,
    dimColor: isQuiet,
    bold: label.b
  }, label.t));
}
function fileView(ui, n, at) {
  const { Markdown } = ui;
  const { tree } = at;
  const dim = at.label.dim || at.label.c === tree.rows.pal.lo ? { dimColor: true } : {};
  const text = fileLink(at.label.t, n.id);
  if (fileSide(n.id, { cwd: tree.ctx.cwd, ...realOf(tree.ctx, n.id) }) === "inside")
    return h(Markdown, {
      key: `ft-name:${n.id}`,
      text,
      ...dim
    });
  const href = /\(<(.*)>\)$/.exec(text)?.[1] ?? "";
  return h(Markdown, {
    key: `ft-name:${n.id}`,
    text,
    ...dim,
    pressableLinks: [href],
    onLinkPress: () => tree.ctx.open(n.id)
  });
}
const realOf = (ctx, id) => ctx.peeks[id]?.realPath ? { realPath: ctx.peeks[id]?.realPath } : {};
function cardOf(ui, n, at) {
  const { ctx } = at.tree;
  const peek = ctx.peeks[n.id];
  if (peek === undefined || ctx.isCardless || n.kind === "dir")
    return null;
  const isInside = fileSide(n.id, { cwd: ctx.cwd, ...realOf(ctx, n.id) }) === "inside";
  const foot = [at.tree.rows.costOf(n.id), footOf(n.id, { isInside, ...ctx.editor ? { editor: ctx.editor } : {} }) ?? ""].filter(Boolean).join(" · ");
  return previewCard(ui, peek, { now: ctx.now, ...ctx.ground ? { ground: ctx.ground } : {}, ...foot ? { foot } : {} });
}
function treeRow(ui, spec, at) {
  const { Box } = ui;
  const { node, tree } = at;
  const key = `ft-row:${spec.id || at.index}`;
  if (node === undefined)
    return h(Box, {
      key,
      flexDirection: "row"
    }, spec.left.map((seg, i) => segView(ui, seg, `l${i}`)));
  const label = spec.left.at(-1) ?? { t: node.name };
  const prefix = spec.left.slice(0, -1);
  const isDir = node.kind === "dir";
  const lead = isDir ? prefix.slice(0, -1) : prefix;
  const name = isDir ? folderView(ui, node, { label, arrow: prefix.at(-1) ?? { t: "" }, tree }) : fileView(ui, node, { label, tree });
  const background = spec.bg ?? (node.id === tree.cursor ? tree.activeBg : undefined);
  const hover = isDir ? {} : { hover: { backgroundColor: tree.hoverBg } };
  return h(Box, {
    key,
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
    ...background ? { backgroundColor: background } : {},
    ...hover
  }, h(Box, {
    flexDirection: "row",
    flexShrink: 1,
    alignItems: "center"
  }, lead.map((seg, i) => segView(ui, seg, `l${i}`)), name), h(Box, {
    flexGrow: 1
  }), spec.right.map((seg, i) => segView(ui, seg, `r${i}`)), cardOf(ui, node, { tree }));
}

const TREE_MAX_ROWS = 250;
function syncNote(ui, t) {
  const b = t.top ? t.branch : null;
  if (!b || b.ahead === 0 && b.behind === 0)
    return null;
  const said = words();
  const parts = [b.ahead > 0 ? said.notSent(b.ahead, b.upstream) : "", b.behind > 0 ? said.notHere(b.behind) : ""];
  return h(ui.Text, {
    key: "ft-sync",
    dimColor: true,
    wrap: "wrap"
  }, parts.filter(Boolean).join(" · "));
}
const isSaidAbove = (s) => !s.turn.isRunning && s.latest?.kind === "git commit" && s.latest.state === "done" && s.turn.sha !== "" && s.latest.detail === s.turn.sha;
const motion = paneMotion();
function opening(open) {
  motion.reset();
  return open();
}
function readsLine(ui, s) {
  const turn = turnCost(s.turn);
  const total = s.readTotal;
  if (!turn)
    return null;
  const w = deskWords();
  const session = total && total.reads > turn.reads ? ` · ${w.readsSession(costText(total))}` : "";
  return h(ui.Text, {
    key: "ft-reads",
    dimColor: true,
    wrap: "wrap"
  }, `${w.readsThisTurn(costText(turn))}${session}`);
}
function statusLines(ui, s) {
  const { Box, Text } = ui;
  const { t } = s;
  const w = deskWords();
  const hero = heroOf(heroInput(s));
  const changed = (t.counts[t.root] ?? [0, 0, 0]).reduce((a, b) => a + b, 0);
  const branch = t.top && t.branch ? `${w.onBranch(t.branch.head)} · ${changed > 0 ? w.unsaved(changed) : w.allSaved}` : w.noRepo;
  const chip = s.latest && !isSaidAbove(s) ? activityChip(ui, s.latest, { unicode: true, colorOf: (tone) => ROLE_INK[roleOfTone(tone)] }) : null;
  return h(Box, {
    key: "ft-status",
    flexDirection: "column"
  }, h(Text, {
    bold: true,
    wrap: "wrap"
  }, heroText(hero)), h(Text, {
    dimColor: true,
    wrap: "wrap"
  }, branch), syncNote(ui, t), readsLine(ui, s), chip);
}
function treeHead(ui, s, act) {
  const { Box, Button, Text } = ui;
  const w = deskWords();
  const labels = words().tools;
  return h(Box, {
    key: "ft-tree-head",
    flexDirection: "column"
  }, h(Text, {
    bold: true,
    wrap: "wrap"
  }, w.treeTitle), h(Box, {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 2,
    alignItems: "center"
  }, h(Button, {
    key: "collapse",
    plain: true,
    dimColor: true,
    label: labels.collapse,
    onPress: act.tool.collapse
  }), h(Button, {
    key: "refresh",
    plain: true,
    dimColor: true,
    label: labels.refresh,
    onPress: act.tool.refresh
  }), h(Button, {
    key: "hidden",
    plain: true,
    dimColor: !s.t.showHidden,
    label: labels.hidden,
    onPress: act.tool.hidden
  }), h(Button, {
    key: "more",
    plain: true,
    dimColor: !s.t.showTools,
    label: labels.more,
    onPress: act.tool.more
  })), h(Text, {
    dimColor: true,
    wrap: "wrap"
  }, s.t.showHidden ? w.hiddenShown : w.hiddenHidden), drawMore(ui, { t: s.t, act: act.tool, search: { onInput: act.find, onSubmit: act.jump } }));
}
function treeRows(ui, s, at) {
  const { act } = at;
  const { Text } = ui;
  const pal = paletteOf$1(s.look.isLight);
  const rows = rowCtx(s, at.width, true);
  const win = treeWindow({ ...s, t: { ...s.t, scroll: 0 } }, TREE_MAX_ROWS, { toSpec: (r) => desktopRow(rows, r), colors: { thumb: pal.lineStrong, track: pal.line, note: pal.lo } });
  if (s.t.showSize)
    act.sizes(unsized(s.t, win.rows));
  const nodes = new Map(win.rows.map((r) => [r.node.id, r.node]));
  const tree = { ctx: at.ctx, rows, fold: act.fold, hoverBg: mix(pal.line, pal.sheet, 0.5), activeBg: pal.line, cursor: s.t.cursor };
  const rest = mem.view.max;
  const more = s.t.query.trim() ? deskWords().moreRowsFound(rest) : deskWords().moreRows(rest);
  return [
    cardColumn(ui, { key: "ft-rows" }, win.specs.map((spec, index) => treeRow(ui, spec, { node: nodes.get(spec.id), index, tree }))),
    rest > 0 ? h(Text, {
      key: "ft-more-rows",
      dimColor: true,
      wrap: "wrap"
    }, more) : null
  ];
}
function foundList(ui, at) {
  const { Box, Button, Text } = ui;
  const { t } = at.s;
  const w = deskWords();
  const found = foundItems(t);
  const hidden = t.showHidden ? 0 : t.found?.hidden ?? 0;
  const total = Math.max(t.found?.total ?? 0, found.length + hidden);
  const title = w.foundTitle(grouped(total - hidden), found.length < total - hidden ? found.length : null);
  return cardColumn(ui, { key: "ft-found" }, [
    fileList(ui, { key: "found", title, items: found, ...hidden > 0 ? {} : { empty: w.foundNone }, ctx: at.ctx }),
    hidden > 0 && h(Box, {
      key: "ft-found-hidden",
      flexDirection: "row",
      flexWrap: "wrap",
      columnGap: 1
    }, h(Text, {
      dimColor: true,
      wrap: "wrap"
    }, w.hiddenFound(grouped(hidden))), h(Button, {
      key: "find-hidden",
      plain: true,
      label: words().tools.hidden,
      onPress: at.act.tool.hidden
    }))
  ]);
}
const grouped = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, words().thousands);
function drawDesktop(ui, frame, act) {
  const { s, room, home } = frame;
  const { t } = s;
  const w = deskWords();
  const ground = paletteOf$1(s.look.isLight).sheet;
  const rows = rowCtx(s, 1, true);
  const ctx = { peeks: frame.peeks ?? {}, now: s.now, isCardless: frame.isCardless === true, cwd: s.cwd, dotOf: (id) => dotOf(rows, id), open: act.open, ground, ...frame.editor ? { editor: frame.editor } : {} };
  const find = { onInput: act.find, onSubmit: act.jump };
  return cardColumn(ui, { gap: 1, paddingBottom: CARD_ROOM }, [
    home,
    statusLines(ui, s),
    fileList(ui, { key: "touched", title: w.touchedTitle, items: touchedItems(t, s.turn), empty: w.touchedNone, ctx }),
    fileList(ui, { key: "changed", title: w.changedTitle, items: changedItems(t), ctx }),
    drawFind(ui, { t, act: act.tool, search: find }),
    t.query.trim() ? foundList(ui, { s, act, ctx }) : null,
    cardColumn(ui, { key: "ft-tree" }, [treeHead(ui, s, act), ...treeRows(ui, s, { act, width: room.width, ctx })])
  ]);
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

const resolved = new Set;
async function learnReal($, cwd) {
  const real = (await $.fs.stat(cwd, { resolve: true }).catch(() => null))?.realPath;
  if (real !== undefined)
    learnRealFolder(cwd, real);
}
const ENGINE_RULES = { plugin: "engine", key: "rules" };
const known = new Set;
async function learnKnown($) {
  const rules = (await $.state.get(ENGINE_RULES).catch(() => null))?.value;
  const dirs = Array.isArray(rules?.directories) ? rules.directories : [];
  for (const { path } of dirs) {
    if (typeof path !== "string" || known.has(path))
      continue;
    known.add(path);
    await learnAdded($, path);
  }
}
async function readSessionCwd($) {
  const cwd = await $.session.cwd().catch(() => "");
  await learnKnown($);
  if (cwd !== "" && !resolved.has(cwd)) {
    resolved.add(cwd);
    learnReal($, cwd);
  }
  return cwd;
}
async function learnAdded($, dir) {
  learnAddedFolder(dir);
  const real = (await $.fs.stat(dir, { resolve: true }).catch(() => null))?.realPath;
  if (real !== undefined && real !== dir)
    learnAddedFolder(real);
}
function learnAddedFolders(on) {
  on("classic.DirectoryAdded", async ($, e, next) => {
    const done = await next(e);
    await learnAdded($, e.directory);
    return done;
  });
}

function ioOf$1($) {
  return {
    list: (path) => $.fs.list(path),
    stat: (path, options) => $.fs.stat(path, options),
    read: (path) => $.fs.read(path),
    readBytes: async (path) => (await $.fs.read(path, { as: "bytes" })).base64,
    run: (argv, init) => $.process.run(argv, init),
    now: () => $.clock.now(),
    after: (ms, fn) => $.clock.after(ms, fn),
    every: (ms, fn) => $.clock.every(ms, fn),
    cwd: () => readSessionCwd($),
    sessionId: () => $.session.id(),
    messages: async (agentId, last) => {
      const found = await $.session.messages({ ...agentId ? { agentId } : {}, as: "api", ...last === undefined ? {} : { last } }).catch(() => []);
      return Array.isArray(found) ? found : [];
    },
    tmpdir: () => $.env.get("TMPDIR"),
    osEnv: () => $.env.get("OS"),
    homeEnv: async () => await $.env.get("HOME") || await $.env.get("USERPROFILE"),
    openWithEnv: () => $.env.get("MODZ_OPEN_WITH"),
    previewEnv: () => $.env.get("MODZ_PREVIEW"),
    herdrEnv: () => $.env.get("HERDR_ENV"),
    herdrBin: () => $.env.get("HERDR_BIN_PATH")
  };
}

const PAGE = 10;
const STEPS = new Map([
  ["up", -1],
  ["k", -1],
  ["down", 1],
  ["j", 1],
  ["pageup", -PAGE],
  ["pagedown", PAGE]
]);
const MIN_SCROLL = 3;
async function pressed(h, t, data) {
  const n = t.nodes.find((x) => x.id === data.press);
  if (!n)
    return;
  if (t.scroll === null)
    await patch(h, () => ({ scroll: mem.view.from }));
  if (data.ctrl || data.shift)
    await openNode(h, n);
  else
    await press(h, n);
}
async function onNode(h, t, at) {
  const { cur, k } = at;
  const { key } = k;
  if (key === "y" || key === "Y")
    await copyPath(h, cur.id, { isAbsolute: key === "Y" || Boolean(k.shift), surface: k.surface });
  else if ((key === "right" || key === "l") && cur.kind === "dir" && !t.expanded.includes(cur.id))
    await toggle(h, cur);
  else if (key === "left" || key === "h") {
    if (cur.kind === "dir" && t.expanded.includes(cur.id))
      await toggle(h, cur);
    else if (cur.parent !== t.root)
      await patch(h, () => ({ cursor: cur.parent }));
  } else if (key === "return")
    await (cur.kind !== "dir" ? openNode(h, cur) : toggle(h, cur));
  else if (key === " ")
    await toggle(h, cur);
  else
    return false;
  return true;
}
async function onKey(h, t, k) {
  const rows = visibleRows(t);
  const at = rows.findIndex((r) => r.node.id === t.cursor);
  const cur = rows[at]?.node;
  const move = (d) => {
    const target = rows[Math.max(0, Math.min(rows.length - 1, (at < 0 ? 0 : at) + d))];
    return target ? patch(h, () => ({ cursor: target.node.id, scroll: null })) : Promise.resolve();
  };
  const step = STEPS.get(k.key);
  if (step !== undefined)
    await move(step);
  else if (k.key === "home")
    await move(-rows.length);
  else if (k.key === "end")
    await move(rows.length);
  else if (cur && await onNode(h, t, { cur, k }))
    return;
  else if (TOOL_KEYS[k.key] && !k.ctrl)
    actionsOf(h, t)[TOOL_KEYS[k.key]]();
}
async function onRows(h, data, surface) {
  sync(h);
  const t = await h.tree();
  if (typeof data.copy === "string")
    return copyPath(h, data.copy, { isAbsolute: Boolean(data.shift), surface });
  if (typeof data.scrollTo === "number") {
    const to = Math.round(Math.max(0, Math.min(1, data.scrollTo)) * mem.view.max);
    if (to !== t.scroll)
      await patch(h, () => ({ scroll: to }));
    return;
  }
  if (typeof data.press === "string")
    return pressed(h, t, data);
  if (typeof data.key === "string")
    await onKey(h, t, { key: data.key, ctrl: data.ctrl, shift: data.shift, surface });
}
async function scrollBy(h, by) {
  const t = await h.tree();
  const to = Math.max(0, Math.min(mem.view.max, (t.scroll ?? mem.view.from) + Math.sign(by) * Math.max(MIN_SCROLL, Math.abs(by))));
  if (to !== t.scroll)
    await patch(h, () => ({ scroll: to }));
}
const isPageTaller = (e) => typeof e.contentRows === "number" && typeof e.bodyRows === "number" && e.contentRows > e.bodyRows;

const SIZE_ROWS = 60;
function actOf(value) {
  if (typeof value !== "object" || value === null)
    return null;
  const { page, action, arg } = value;
  if (page !== HUB_PANE$1 || typeof action !== "string")
    return null;
  return { action, arg: typeof arg === "string" ? arg : "" };
}
function sentOf(arg) {
  try {
    const sent = JSON.parse(arg);
    return typeof sent === "object" && sent !== null ? sent : {};
  } catch {
    return {};
  }
}
function takeView(view) {
  const { from, max } = view ?? {};
  if (typeof from === "number" && typeof max === "number" && from >= 0 && max >= 0)
    mem.view = { from, max };
}
async function openShown(h, path) {
  const [t, turn] = await Promise.all([h.tree(), h.turn()]);
  if (inside(t.root, path) || turn.touches.some((x) => x.id === path))
    await openFile(h, path);
}
async function runAct(h, act) {
  const { action, arg } = act;
  const tools = toolWork(h, await h.tree());
  if (Object.hasOwn(tools, action))
    return tools[action]();
  if (action === "find") {
    await search(h, arg);
    return;
  }
  if (action === "jump")
    return jump(h, arg);
  if (action === "open")
    return openShown(h, arg);
  if (action === "fold")
    return foldAt(h, arg);
  if (action === "focus") {
    await sync(h);
    if (await h.look())
      await refreshLook(h);
    return;
  }
  const sent = sentOf(arg);
  takeView(sent.view);
  if (action === "rows" && typeof sent.data === "object" && sent.data !== null)
    await onRows(h, sent.data, typeof sent.surface === "string" ? sent.surface : undefined);
  else if (action === "scroll" && typeof sent.by === "number")
    await scrollBy(h, sent.by);
}
async function onHubAct(h, act) {
  await runAct(h, act);
  await saveFeel(h);
  const t = await h.tree();
  if (t.showSize)
    wantSizes(h, unsized(t, visibleRows(t).slice(mem.view.from, mem.view.from + SIZE_ROWS)));
}

const NO_REPO_DEPTH = 4;
const FIND_LIMIT = 200;
const READ_REVEAL_LIMIT = 12;
const RM_MS = 3000;
const BRANCH_VERBS = ["push", "pull", "fetch", "checkout", "switch", "branch", "merge", "rebase", "tag"];
const QUIET_VERBS = ["commit", "push", "add"];
let scanning = null;
let scanJobs = [];
function sinceOf(jobs) {
  const writers = jobs.filter((j) => !j.readOnly);
  const first = (writers[0] ?? jobs[0])?.since ?? { ms: 0, mark: "", os: "linux" };
  return (writers.length ? writers : jobs).reduce((a, j) => j.since.ms < a.ms ? j.since : a, first);
}
async function probeRepo(h, t, at) {
  if (at.jobs.some((j) => j.initRepo))
    await detectRepo(h);
  else if (!t.top && await exists(h, join(t.root, ".git")))
    await detectRepo(h);
  const probed = await h.tree();
  if (probed.top && (at.writes || probed.top !== t.top))
    await refreshGit(h);
  if (!at.writes)
    return;
  dropIndex();
  await staleSizes(h);
}
async function changed(h, pass, w) {
  const { t, fresh } = pass;
  if (fresh.top)
    return changedInRepo(h, { root: t.root, since: w.since, ignored: fresh.ignored }, w.before);
  return { hits: w.since.os === "win32" ? [] : await changedSince(h, { root: t.root, since: w.since, depth: NO_REPO_DEPTH }), gone: [] };
}
async function lightWrites(h, pass, w) {
  const { t, fresh, ignored, tones } = pass;
  const found = await changed(h, pass, w);
  const hits = found.hits.filter((x) => inside(t.root, x) && !underAny(x, ignored, t.root)).slice(0, FIND_LIMIT);
  await revealPaths(h, hits);
  const loaded = await h.tree();
  const dirs = [...new Set([loaded.root, ...openDirs(loaded), ...hits.map(dirname), ...found.gone.map(dirname)])].filter((d) => inside(loaded.root, d));
  const listed = await loadDirs(h, dirs);
  if (!fresh.top && w.since.os === "win32") {
    for (const kids of listed.values())
      for (const n of kids)
        if (n.mtime > w.since.ms && hits.length < FIND_LIMIT)
          hits.push(n.id);
  }
  await patch(h, (cur) => {
    const ids = new Set(cur.nodes.map((n) => n.id));
    return { expanded: cur.expanded.filter((id) => ids.has(id)) };
  });
  const present = new Set((await h.tree()).nodes.map((n) => n.id));
  const touchTone = w.actions.find((a) => !QUIET_VERBS.includes(a.verb))?.tone ?? "orange";
  if (mem.showWrites) {
    for (const id of hits)
      if (present.has(id))
        tones[id] = touchTone;
  }
  await noteTouches(h, hits.filter((id) => present.has(id)), "edit");
}
async function lightReads(h, pass, reads) {
  const { t, ignored, tones } = pass;
  const found = [];
  for (const r of reads) {
    if (found.length >= READ_REVEAL_LIMIT)
      break;
    if (r !== t.root && inside(t.root, r) && !underAny(r, ignored, t.root) && await exists(h, r))
      found.push(r);
  }
  if (!found.length)
    return;
  await revealPaths(h, found);
  const shown = new Set((await h.tree()).nodes.map((n) => n.id));
  for (const r of found)
    if (shown.has(r) && !tones[r])
      tones[r] = "purple";
  await noteTouches(h, found.filter((r) => shown.has(r)), "read");
}
async function lightPaths(h, paths, tones) {
  await revealPaths(h, paths);
  const shown = new Set((await h.tree()).nodes.map((n) => n.id));
  for (const x of paths)
    if (shown.has(x))
      tones[x] = "green";
}
async function lightGit(h, pass, actions) {
  const { ignored, tones } = pass;
  const final = await h.tree();
  const committed = actions.some((a) => a.verb === "commit");
  if ((committed || actions.some((a) => a.verb === "add")) && final.top) {
    const all = (await gitPaths(h, { root: final.root, prefix: final.prefix }, committed)).filter((x) => !underAny(x, ignored, final.root));
    if (mem.showWrites)
      await lightPaths(h, all.slice(0, READ_REVEAL_LIMIT), tones);
    if (committed) {
      await noteTouches(h, all, "commit");
      await noteCommit(h, { committed: all.length });
    }
  }
  if (!mem.showWrites)
    return;
  const pushLike = actions.find((a) => BRANCH_VERBS.includes(a.verb) || a.kind.startsWith("gh "));
  if (pushLike)
    tones[BRANCH_ROW] = pushLike.tone;
  else if (committed)
    tones[BRANCH_ROW] = "green";
}
async function afterBash$1(h, jobs) {
  const reads = mem.queuedReads;
  mem.queuedReads = [];
  if (await followCwd(h))
    return;
  const t = await h.tree();
  if (!t.root)
    return;
  const actions = jobs.flatMap((j) => j.actions);
  const since = sinceOf(jobs);
  const writes = !jobs.every((j) => j.readOnly);
  const before = mem.dirty.root === t.root ? mem.dirty.files : {};
  await probeRepo(h, t, { jobs, writes });
  const fresh = await h.tree();
  const pass = { t, fresh, ignored: new Set(fresh.ignored), tones: {} };
  if (writes)
    await lightWrites(h, pass, { since, before, actions });
  if (mem.showReads)
    await lightReads(h, pass, reads);
  if (actions.length)
    await lightGit(h, pass, actions);
  await flash(h, pass.tones);
}
function dropMarks(h, marks) {
  return h.run(["rm", "-f", ...marks], { timeoutMs: RM_MS }).catch(() => {
    return;
  });
}
function scheduleScan(h, job) {
  scanJobs.push(job);
  if (scanning)
    return;
  scanning = (async () => {
    while (scanJobs.length) {
      const jobs = scanJobs;
      scanJobs = [];
      try {
        await afterBash$1(h, jobs);
      } finally {
        const marks = jobs.map((j) => j.since.mark).filter(Boolean);
        if (marks.length)
          await dropMarks(h, marks);
      }
    }
  })().finally(() => {
    scanning = null;
  });
}
async function touched(h, paths, how) {
  if (await followCwd(h))
    return;
  const t = await h.tree();
  if (!t.root)
    return;
  const within = paths.map(posix).filter((p) => inside(t.root, p));
  if (within.length === 0)
    return;
  if (how.tone !== "purple") {
    dropIndex();
    await staleSizes(h, within);
    await revealPaths(h, within.map(dirname));
    await loadDirs(h, [...new Set(within.map(dirname))].filter((d) => inside(t.root, d)));
    await refreshGit(h);
  } else
    await revealPaths(h, within);
  await noteTouches(h, within, how.tone === "purple" ? "read" : "edit");
  if (!how.isShown)
    return;
  const tones = {};
  for (const p of within)
    tones[p] = how.tone;
  await flash(h, tones);
}

async function isSeen(h) {
  return mem.isKeptTab || await h.isPaneOpen() || !mem.isHubClosed && await h.isHubOnPage() && await h.isHubDrawing();
}
async function isLit(h) {
  if (!mem.isLooked)
    return false;
  if (await isSeen(h))
    return true;
  if (!mem.isStale) {
    const t = await h.tree();
    mem.quick = { hasRepo: Boolean(t.top), changed: (t.counts[t.root] ?? [0, 0, 0]).reduce((a, b) => a + b, 0) };
    mem.isStale = true;
  }
  return false;
}
async function scanOrHold(h, job) {
  if (await isLit(h))
    scheduleScan(h, job);
  else
    mem.held.push(job);
}
async function cwdMoved(h) {
  if (await isLit(h))
    await followCwd(h);
  else
    await quickStatus(h);
}
async function gitMoved(h) {
  if (await isLit(h))
    await sync(h, true);
  else if (!(await h.turn()).isRunning)
    await quickStatus(h);
}
async function catchUp(h) {
  if (!mem.isStale)
    return;
  mem.isStale = false;
  const jobs = mem.held;
  mem.held = [];
  if (await followCwd(h))
    return;
  if (!(await h.tree()).top)
    await detectRepo(h);
  if (jobs.every((job) => job.readOnly)) {
    await staleSizes(h);
    await sync(h, true);
  }
  for (const job of jobs)
    scheduleScan(h, job);
}
async function readTouched(h, path) {
  if (!await isLit(h))
    await noteTouches(h, [path], "read");
  else if (mem.showReads)
    await touched(h, [path], { tone: "purple", isShown: true });
}
async function settleBackground(h, text) {
  if (mem.background.size === 0 || !text.includes("<task-notification>"))
    return;
  for (const [id, status] of taskEnds(text)) {
    const task = mem.background.get(id);
    if (!task)
      continue;
    mem.background.delete(id);
    const ok = status === "completed";
    const results = task.p ? await outcomes(h, task.p, { ok, op: undefined, text: "" }) : [];
    if (task.p)
      await finishGit(h, task.p, results);
    if (mem.showReads)
      mem.queuedReads.push(...task.reads);
    await scanOrHold(h, { ...task.job, actions: proven(task.p, results) });
  }
}

const PICK_FRESH_MS = 2 * 60000;
function mentionsOf(text, t) {
  return [...text.matchAll(/@([^\s"'`]+)/g)].map((m) => (m[1] ?? "").replace(/[.,;:!?)]+$/, "")).filter(Boolean).map((p) => resolve(t.root, p, mem.home)).filter((p) => inside(t.root, p));
}
async function revealMentions(h, mentions) {
  const found = [];
  for (const p of mentions) {
    try {
      await h.stat(p);
      found.push(p.replace(/\/$/, ""));
    } catch {
      continue;
    }
  }
  if (found.length)
    await reveal(h, found);
}
async function promptContext(h, e) {
  settleBackground(h, e.text);
  const context = [...e.context ?? []];
  if (!mem.isLooked)
    return context;
  const isSeen = await isLit(h);
  if (isSeen)
    followCwd(h).then((moved) => moved ? undefined : sync(h)).catch(() => {
      return;
    });
  const t = await h.tree();
  const isMoving = mem.follow && t.root !== await cwdOf(h);
  const pick = mem.freshPick;
  const isRecent = await h.now() - mem.freshPickAt <= PICK_FRESH_MS;
  mem.freshPick = "";
  if (!isMoving && isRecent && t.selected && pick === t.selected && await exists(h, t.selected))
    context.push(`The user has this file selected in the file tree; "this" or "it" in the prompt likely refers to it: ${t.selected}`);
  const mentions = isSeen ? mentionsOf(e.text, t) : [];
  if (mentions.length)
    revealMentions(h, mentions);
  return context;
}

const keyOf = (agentId) => agentId ?? "";
function loopOf(agentId) {
  const key = keyOf(agentId);
  const loop = mem.loops.get(key) ?? { turnId: "", size: null, pending: [] };
  mem.loops.set(key, loop);
  return loop;
}
function noteRead(read) {
  if (!read.id)
    return;
  loopOf(read.agentId).pending.push({ id: read.id, file: posix(read.file), chars: read.text.length });
}
function takeReads(agentId) {
  const loop = loopOf(agentId);
  const reads = loop.pending;
  loop.pending = [];
  return reads;
}
const RECENT_MESSAGES = 40;
async function addedFor(h, agentId, ids) {
  const recent = await h.messages(agentId, RECENT_MESSAGES);
  return addedOf(resultsStart(recent, ids) > 0 ? recent : await h.messages(agentId), ids);
}
async function measure(h, step) {
  const { reads, agentId, grown } = step;
  if (reads.length === 0)
    return;
  const added = grown > 0 ? await addedFor(h, agentId, reads.map((r) => r.id)) : null;
  const costs = attribute({ reads, added, grown }, mem.rate);
  mem.rate = rateAfter(mem.rate, { added, grown });
  await noteCosts(h, costs);
}
function stepDone(h, step) {
  const loop = loopOf(step.agentId);
  const before = loop.turnId === step.turnId ? loop.size : null;
  const after = sizeOf(step.usage);
  loop.turnId = step.turnId;
  loop.size = after;
  return measure(h, { reads: step.reads, agentId: step.agentId, grown: growthOf(before, after) });
}
async function loopDone(h, agentId) {
  const reads = takeReads(agentId);
  mem.loops.delete(keyOf(agentId));
  await measure(h, { reads, agentId, grown: 0 });
}

const HUB_PANE = "modz";
const paneOf = (value) => {
  if (typeof value !== "object" || value === null)
    return null;
  const pane = value.pane;
  return typeof pane === "string" && pane !== "" ? pane : null;
};
const isAskedFor = (value, pane) => paneOf(value) === pane;
function isOffStage(value, pane) {
  const staged = paneOf(value);
  return staged !== null && staged !== pane;
}
const shownOf = (pane, at) => ({ pane, at });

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

const FRESH_MS = 5000;
const JPEG_QUALITY = 60;
const PEEK_LIMITS = { files: 120, thumbs: 6, parallel: 4 };
const CACHE_MAX = 400;
const peekCache = () => ({ entries: new Map, busy: new Set });
function cachedPeeks(cache, paths) {
  const out = {};
  for (const path of paths.slice(0, PEEK_LIMITS.files)) {
    const hit = cache.entries.get(path);
    if (hit)
      out[path] = hit.peek;
  }
  return out;
}
async function headText(io, path, size) {
  if (size <= PEEK.wholeMax)
    return io.read(path);
  if (io.os === "win32")
    return null;
  const out = await io.run(["head", "-c", String(PEEK.headBytes), "--", path]);
  return out.exitCode === 0 ? out.stdout : null;
}
async function textPeek(io, base) {
  const text = await headText(io, base.path, base.size ?? 0);
  if (text === null)
    return { ...base, state: "other" };
  const head = text.slice(0, PEEK.headBytes);
  if (looksSecret(head))
    return { ...base, state: "secret" };
  if (looksBinary(head))
    return { ...base, state: "binary" };
  return { ...base, state: "text", lines: firstLines(head) };
}
const PIXELS = /pixelWidth: (\d+)[\s\S]*pixelHeight: (\d+)/;
function thumbName(path, stamp) {
  let hash = 0;
  for (const ch of `${path}|${stamp}`)
    hash = Math.imul(hash, 31) + ch.charCodeAt(0) | 0;
  return `${(hash >>> 0).toString(36)}.jpg`;
}
async function imagePeek(io, base, opts) {
  if (io.os !== "darwin" || !base.path.startsWith("/"))
    return base;
  const facts = await io.run(["sips", "-g", "pixelWidth", "-g", "pixelHeight", base.path]);
  const px = PIXELS.exec(facts.stdout);
  const pixels = px ? { width: Number(px[1]), height: Number(px[2]) } : undefined;
  const peek = { ...base, ...pixels ? { pixels } : {} };
  if (!opts.isThumbed || !io.thumbDir)
    return peek;
  const out = `${io.thumbDir}/${thumbName(base.path, opts.stamp)}`;
  const made = await io.run(["sips", "-Z", String(PEEK.thumbPx), "-s", "format", "jpeg", "-s", "formatOptions", String(JPEG_QUALITY), base.path, "--out", out]);
  if (made.exitCode !== 0)
    return peek;
  const thumb = await io.readBytes(out);
  return thumb.length <= PEEK.thumbMax ? { ...peek, thumb } : peek;
}
const stampOf = (stat) => stat === null ? "missing" : `${stat.size}:${stat.mtimeMs}`;
async function readPeek(io, path, opts) {
  const stat = await io.stat(path).catch(() => null);
  const stamp = stampOf(stat);
  if (stat === null)
    return { stamp, peek: { path, state: "missing" } };
  const real = stat.realPath !== undefined && stat.realPath !== path ? { realPath: stat.realPath } : {};
  if (isSecretPath(path))
    return { stamp, peek: { path, state: "secret", ...real } };
  const base = { path, state: "other", size: stat.size, mtimeMs: stat.mtimeMs, ...real };
  if (stat.realPath !== undefined && isSecretPath(stat.realPath))
    return { stamp, peek: { ...base, state: "secret" } };
  if (stat.kind === "dir")
    return { stamp, peek: { ...base, state: "folder" } };
  if (stat.kind !== "file" || isKnownBinary(path))
    return { stamp, peek: { ...base, state: stat.kind === "file" ? "binary" : "other" } };
  try {
    if (isImagePath(path))
      return { stamp, peek: await imagePeek(io, { ...base, state: "image" }, { stamp, isThumbed: opts.isThumbed }) };
    return { stamp, peek: await textPeek(io, base) };
  } catch {
    return { stamp, peek: base };
  }
}
function keep(cache, path, entry) {
  cache.entries.delete(path);
  cache.entries.set(path, entry);
  if (cache.entries.size > CACHE_MAX)
    cache.entries.delete(cache.entries.keys().next().value ?? "");
}
async function warmPeeks(cache, io, req) {
  const wanted = [...new Set(req.paths)].slice(0, PEEK_LIMITS.files);
  const due = wanted.filter((path) => !cache.busy.has(path) && req.now - (cache.entries.get(path)?.checkedAt ?? -1 / 0) >= FRESH_MS);
  let thumbs = wanted.filter((path) => cache.entries.get(path)?.peek.thumb !== undefined).length;
  let isNew = false;
  for (let at = 0;at < due.length; at += PEEK_LIMITS.parallel) {
    const batch = due.slice(at, at + PEEK_LIMITS.parallel);
    batch.forEach((path) => cache.busy.add(path));
    const read = await Promise.all(batch.map(async (path) => {
      const prior = cache.entries.get(path);
      const stat = await io.stat(path).catch(() => null);
      const stamp = stampOf(stat);
      if (prior && prior.stamp === stamp)
        return { path, entry: { ...prior, checkedAt: req.now }, isChanged: false };
      const isThumbed = isImagePath(path) && thumbs++ < PEEK_LIMITS.thumbs;
      const fresh = await readPeek(io, path, { isThumbed });
      return { path, entry: { ...fresh, checkedAt: req.now }, isChanged: true };
    }));
    for (const { path, entry, isChanged } of read) {
      cache.busy.delete(path);
      keep(cache, path, entry);
      isNew ||= isChanged;
    }
  }
  return isNew;
}

const RUN_MS = 5000;
const SETTLE_MS = 200;
const str = (value) => typeof value === "string" ? value : "";
async function osOf(io) {
  if (str(await io.env.os()) === "Windows_NT")
    return "win32";
  const out = await io.run(["uname", "-s"], { timeoutMs: RUN_MS }).catch(() => null);
  return out?.stdout.trim() === "Darwin" ? "darwin" : "linux";
}
async function warmAndSave(state, at) {
  const { cache, queue } = state;
  await warmPeeks(cache, at.peek, { paths: queue.paths, now: queue.now });
  const cards = cachedPeeks(cache, queue.paths);
  const said = JSON.stringify(cards);
  if (said === queue.saved)
    return;
  queue.saved = said;
  await at.io.save(cards);
}
function fileGlue() {
  const cache = peekCache();
  const queue = { isQueued: false, paths: [], now: 0, saved: "" };
  const once = { os: null, thumbDir: null };
  const os = (io) => once.os ??= osOf(io);
  const learned = { editor: undefined, isAsked: false };
  async function learnEditor(io) {
    if (await os(io) !== "darwin")
      return;
    const mac = { run: (argv, init) => io.run(argv, init), stat: io.stat, home: str(await io.env.home()) || undefined };
    learned.editor = await editorFor(mac, editorOrder(chosenEditor(await io.env.openWith()), false)) ?? undefined;
  }
  const thumbDir = (io) => once.thumbDir ??= makeThumbDir(io);
  const peekIo = async (io) => {
    const dir = await thumbDir(io);
    return { os: await os(io), stat: io.stat, read: io.read, readBytes: io.readBytes, run: (argv) => io.run(argv, { timeoutMs: RUN_MS }), ...dir ? { thumbDir: dir } : {} };
  };
  return {
    want(io, paths, now) {
      if (!learned.isAsked) {
        learned.isAsked = true;
        learnEditor(io).catch(() => {
          return;
        });
      }
      Object.assign(queue, { paths, now });
      if (queue.isQueued)
        return;
      queue.isQueued = true;
      io.after(SETTLE_MS, () => {
        queue.isQueued = false;
        peekIo(io).then((peek) => warmAndSave({ cache, queue }, { io, peek })).catch(() => queue.saved = "");
      });
    },
    editor: () => learned.editor,
    async open(io, path) {
      const target = { os: await os(io), run: io.run, stat: io.stat, home: str(await io.env.home()) || undefined };
      const done = await openPath(target, { target: path, setting: await io.env.openWith() });
      if (!done.ok)
        io.say(done.why === "missing" ? io.words.gone(path) : done.note ?? io.words.failed(path));
    }
  };
}
async function makeThumbDir(io) {
  const tmp = str(await io.env.tmp()).replace(/\/+$/, "");
  if (tmp === "")
    return;
  const made = await io.run(["mkdir", "-p", "--", `${tmp}/modz-thumbs`], { timeoutMs: RUN_MS }).catch(() => null);
  return made?.exitCode === 0 ? `${tmp}/modz-thumbs` : undefined;
}

const glue = fileGlue();
function ioOf(h) {
  return {
    run: (argv, init) => h.run(argv, init),
    stat: (path) => h.stat(path, { resolve: true }),
    read: async (path) => String(await h.read(path)),
    readBytes: (path) => h.readBytes(path),
    env: { os: () => h.osEnv(), home: () => h.homeEnv(), tmp: () => h.tmpdir(), openWith: () => h.openWithEnv() },
    after: (ms, fn) => void h.after(ms, fn),
    save: (peeks) => h.setPeeks(peeks),
    say: (text) => h.toast(text),
    words: { gone: (path) => words().fileGone(path), failed: (path) => words().notOpened(path) }
  };
}
async function wantPeeks(h) {
  if (mem.isStale)
    return;
  const [t, turn, now] = await Promise.all([h.tree(), h.turn(), h.now()]);
  if (t.root)
    glue.want(ioOf(h), peekPaths(t, turn), now);
}
const peekEditor = () => glue.editor();

const THEME_POLL_MS = 2000;
const MIN_COLUMNS = 110;
const NERD_CHARSET = "f04eb";
async function settleTree(h) {
  const t = await h.tree();
  if (t.flashOn)
    await patch(h, unlit);
  await h.setActivities((cur) => cur.map((a) => a.state === "running" ? { ...a, state: "failed", label: words().cutShort(a.kind) } : a));
  const cwd = await cwdOf(h);
  if (!t.root || t.nodes.length === 0 || mem.follow && t.root !== cwd)
    await reset(h, cwd);
  else
    await showPane(h, false);
  await syncHub(h);
}
async function prepareLook(h) {
  if (mem.isLooked)
    return false;
  mem.isLooked = true;
  const env = mem.look;
  mem.pointer = await finePointerOk(h);
  try {
    const remote = await env.isRemote();
    mem.noNerd = !remote && (env.isWindows || await fontState(h, NERD_CHARSET) !== "ok");
  } catch {
    mem.noNerd = true;
  }
  await loadTheme(h);
  mem.themePoll?.cancel();
  mem.themePoll = mem.themeMtime ? h.every(THEME_POLL_MS, () => void isLit(h).then((lit) => lit ? loadTheme(h) : undefined)) : null;
  return true;
}
async function startPane(h) {
  if (await prepareLook(h))
    await settleTree(h);
}
async function drawnAgain(h) {
  mem.isKeptTab = !await h.isPaneOpen();
  if (!mem.isLooked)
    await startPane(h);
  else
    await catchUp(h);
}
async function resumePane(h) {
  if (!mem.isLooked)
    return;
  if (!await isLit(h))
    return quickStatus(h);
  await loadTheme(h);
  const root = mem.follow || !mem.lastRoot ? await cwdOf(h) : mem.lastRoot;
  const t = await h.tree();
  if (t.root !== root || t.nodes.length === 0)
    await reset(h, root);
}
async function openByCommand(h, e) {
  const isApp = await inApp(h);
  const w = words();
  if (!isApp && !e.presentation.isFullscreen)
    return w.needsFullscreen;
  if (!isApp && e.presentation.columns < MIN_COLUMNS)
    return w.needsColumns(MIN_COLUMNS);
  await prepareLook(h);
  mem.noDock = false;
  const arg = (e.args ?? "").trim();
  const cwd = await cwdOf(h);
  mem.follow = !arg;
  const root = arg ? resolve(cwd, arg, mem.home) : cwd;
  await reset(h, root, true);
  return w.opened(shortPath(root), mem.follow);
}
async function showInHub(h) {
  mem.noDock = false;
  if (await prepareLook(h))
    await settleTree(h);
  else if ((await h.tree()).nodes.length === 0)
    await reset(h, await cwdOf(h));
  else
    await catchUp(h);
  await saveFeel(h);
}
async function openForHub(h) {
  await prepareLook(h);
  await openFromHub(h);
}

const TERMINAL_TONE = { purple: "blue", iris: "purple" };
const SHIMMER = Object.fromEntries(Object.keys(TONES).map((k) => {
  const v = TONES[TERMINAL_TONE[k] ?? k] ?? TONES[k];
  return [k, { bright: v?.bright ?? [], dim: v?.dim ?? [] }];
}));
const ADD_COLOR = "#98c379";
const DEL_COLOR = "#e06c75";
const HEAD_ROWS = 2;
const MIN_BODY = 5;
const FAINT_BASE = 38;
const FAINT_SHARE = 0.3;
const SESSION_COST_COLS = 70;
function faint(hex) {
  const v = parseInt(hex.slice(1), 16);
  const ch = (shift) => Math.round(FAINT_BASE + ((v >> shift & 255) - FAINT_BASE) * FAINT_SHARE);
  return `#${[16, 8, 0].map((x) => ch(x).toString(16).padStart(2, "0")).join("")}`;
}
function branchTotals(ui, s) {
  const { Box, Text } = ui;
  const { t, theme } = s;
  const totals = t.diff[t.root] ?? [0, 0];
  const rootCounts = countSegs(t.counts[t.root], theme);
  return h(Box, {
    flexDirection: "row",
    flexShrink: 0
  }, totals[0] > 0 && h(Text, {
    color: ADD_COLOR
  }, ` +${totals[0]}`), totals[1] > 0 && h(Text, {
    color: DEL_COLOR
  }, ` -${totals[1]}`), rootCounts.map((c) => h(Text, {
    color: c.c
  }, c.t)), rootCounts.length === 0 && totals[0] === 0 && totals[1] === 0 && h(Text, {
    color: theme.muted
  }, ` ${words().clean}`));
}
function terminalBranch(ui, s, unicode) {
  const { Box, Text } = ui;
  const { t, theme } = s;
  if (!t.top || !t.branch)
    return null;
  const b = t.branch;
  const isFlash = s.bright.has(BRANCH_ROW);
  const tone = TONES[t.flashTones[BRANCH_ROW] ?? "teal"]?.solid;
  return h(Box, {
    flexDirection: "row",
    height: 1,
    overflow: "hidden"
  }, h(Box, {
    flexDirection: "row",
    flexShrink: 0
  }, h(Text, {
    color: isFlash ? tone ?? theme.accent : theme.accent
  }, (unicode ? BRANCH_ICON.plain : BRANCH_ICON.nerd) + " "), h(Text, {
    bold: true,
    color: isFlash ? tone ?? (theme.fg || undefined) : theme.fg || undefined
  }, b.head), b.ahead > 0 && h(Text, {
    color: "success"
  }, ` ↑${b.ahead}`), b.behind > 0 && h(Text, {
    color: "warning"
  }, ` ↓${b.behind}`)), b.upstream && h(Box, {
    flexShrink: 1,
    overflow: "hidden"
  }, h(Text, {
    color: theme.muted,
    wrap: "truncate-end"
  }, ` ${b.upstream}`)), h(Box, {
    flexGrow: 1
  }), branchTotals(ui, s));
}
function searchRow(ui, at) {
  const { Box, Button, Input } = ui;
  const { t } = at;
  return h(Box, {
    flexDirection: "row",
    gap: 1
  }, h(Box, {
    flexGrow: 1
  }, h(Input, {
    key: "q",
    ...at.label ? { label: at.label } : {},
    placeholder: words().find,
    submitLabel: words().findGo,
    autoFocus: true,
    value: t.query,
    onInput: at.act.find,
    onSubmit: at.act.jump
  })), t.query ? h(Button, {
    key: "clear",
    plain: true,
    dimColor: true,
    label: at.clear,
    onPress: () => at.act.find("")
  }) : null);
}
function headRow(ui, at) {
  const { Box, Text, Button } = ui;
  const { t, theme, unicode, act } = at;
  const header = t.top ? [t.top.split("/").pop() ?? t.top, t.prefix.replace(/\/$/, "")].filter(Boolean).join("/") : t.root.split("/").pop() || t.root;
  const icon = (key, glyph, isDim = true) => h(Button, {
    key,
    plain: true,
    dimColor: isDim,
    label: unicode ? glyph.plain : glyph.nerd,
    onPress: act[key]
  });
  return h(Box, {
    flexDirection: "row"
  }, h(Text, {
    bold: true,
    color: theme.accent,
    wrap: "truncate-start"
  }, header), h(Box, {
    flexGrow: 1
  }), h(Box, {
    flexDirection: "row",
    gap: 2
  }, icon("up", { plain: "↑", nerd: "\uDB80\uDC5D" }), icon("cwd", { plain: "⌂", nerd: "\uDB80\uDEDC" }, !at.isFollowing), icon("refresh", { plain: "↻", nerd: "\uDB81\uDC50" }), icon("hidden", { plain: "◉", nerd: "\uDB80\uDE08" }, !t.showHidden), icon("size", { plain: "Σ", nerd: "\uDB80\uDECA" }, !t.showSize), icon("collapse", { plain: "⊟", nerd: "" }), t.selected ? icon("unselect", { plain: "⊘", nerd: "\uDB81\uDF77" }, false) : null, h(Text, null, " ")));
}
function costLabel(s, width) {
  const turn = turnCost(s.turn);
  const total = s.readTotal;
  const said = words();
  const parts = [
    turn ? `${costText(turn)} ${said.tokUnit}` : "",
    total && total.reads > (turn?.reads ?? 0) && width >= SESSION_COST_COLS ? said.costSession(costText(total, true)) : ""
  ];
  return parts.filter(Boolean).join(" · ");
}
function nowLine(ui, s, width) {
  const { Box, Text } = ui;
  const hero = heroOf(heroInput(s));
  const cost = costLabel(s, width);
  return h(Box, {
    flexDirection: "row",
    height: 1,
    overflow: "hidden"
  }, h(Box, {
    flexDirection: "row",
    flexShrink: 1,
    overflow: "hidden"
  }, h(Text, {
    bold: true,
    dimColor: true
  }, `${hero.label}  `), h(Text, {
    wrap: "truncate-end"
  }, heroText(hero)), h(Text, {
    dimColor: true,
    wrap: "truncate-end"
  }, ` · ${subText(hero)}`)), h(Box, {
    flexGrow: 1
  }), cost ? h(Text, {
    color: "suggestion"
  }, ` ${cost}`) : null);
}
function fixedRows(s) {
  const { t } = s;
  return HEAD_ROWS + Number(!t.top || Boolean(t.branch)) + Number(Boolean(t.selected || s.latest)) + Number(s.turn.hasRun);
}
function drawTerminal(ui, frame, act) {
  const { Box, Text, Client } = ui;
  const { s, room, home } = frame;
  const { t, theme } = s;
  const { glyphs, noNerd } = s.feel;
  const unicode = glyphs === "plain" || glyphs === "auto" && noNerd;
  const ctx = rowCtx(s, room.width, unicode);
  const win = treeWindow(s, Math.max(MIN_BODY, room.bodyRows - fixedRows(s)), { toSpec: (r) => terminalRow(ctx, r), colors: { thumb: theme.accent, track: theme.muted, note: theme.muted } });
  if (t.showSize)
    act.sizes(unsized(t, win.rows));
  const chip = s.latest ? activityChip(ui, s.latest, { unicode, colorOf: (tone) => TONES[tone]?.solid ?? theme.accent }) : null;
  const rows = { rows: win.specs, active: t.cursor, activeBg: theme.selection, hoverBg: faint(theme.selection), tones: SHIMMER, pointer: s.feel.pointer, ...win.bar ? { bar: win.bar } : {} };
  return h(Box, {
    flexDirection: "column",
    minHeight: Math.max(1, room.bodyRows),
    backgroundColor: theme.bg || undefined
  }, home, headRow(ui, { t, theme, unicode, isFollowing: s.feel.follow, act: act.tool }), terminalBranch(ui, s, unicode), !t.top && h(Text, {
    color: theme.muted
  }, unicode ? "± " : " ", words().noRepo), s.turn.hasRun && nowLine(ui, s, room.width), searchRow(ui, { t, act, label: "/ ", clear: unicode ? "×" : "\uDB80\uDD56" }), h(Client, {
    key: "rows",
    module: "./rows.tsx",
    props: rows
  }), h(Box, {
    flexGrow: 1
  }), footer(ui, s, chip));
}

const WATCHED = ["Edit", "Write", "NotebookEdit", "Bash"];
const CD_FOLLOW_MS = 400;
const isWatched = (tool) => WATCHED.includes(tool);
function fileOf(e) {
  if ("file_path" in e && typeof e.file_path === "string")
    return e.file_path;
  return "notebook_path" in e && typeof e.notebook_path === "string" ? e.notebook_path : "";
}
async function beforeCall(h, e) {
  const command = e.tool === "Bash" ? e.command : "";
  const cwd = e.tool === "Bash" ? await cwdOf(h) : "";
  const actions = gitActions(command);
  const quiet = !actions.length && readOnly(command);
  const since = await sinceNow(h, e.tool === "Bash" && !quiet && await isLit(h) && !(await h.tree()).top);
  const pending = actions.length ? await pendingOf(h, { command, actions, cwd: e.agentId ? "" : cwd }) : null;
  return { tool: e.tool, command, cwd, file: fileOf(e), actions, quiet, since, pending };
}
async function callFailed(h, call) {
  if (call.pending)
    await finishGit(h, call.pending, failAll(call.pending));
  if (call.since.mark)
    dropMarks(h, [call.since.mark]);
}
async function settle(h, call, done) {
  const { pending } = call;
  const run = { ok: !done.result.isError, op: done.out.gitOperation, text: typeof done.result.text === "string" ? done.result.text : "" };
  const results = pending ? await outcomes(h, pending, run) : [];
  if (pending)
    await finishGit(h, pending, results);
  const sha = results.find((r, i) => r.state === "done" && pending?.actions[i]?.verb === "commit")?.detail;
  if (sha && pending?.place.isHere)
    await noteCommit(h, { sha });
  if (!mem.isLooked)
    return;
  mem.queuedReads.push(...done.reads);
  await scanOrHold(h, { ...done.job, actions: proven(pending, results) });
}
function afterBash(h, call, result) {
  const { command, cwd, pending } = call;
  const out = !result.isError && result.result && typeof result.result === "object" ? result.result : {};
  const reads = mem.showReads ? readTargets(command, { cwd, stdout: typeof out.stdout === "string" ? out.stdout : "", home: mem.home }) : [];
  const job = { actions: [], since: call.since, initRepo: call.actions.some((a) => a.init), readOnly: call.quiet || result.isReadOnly === true };
  if (out.backgroundTaskId)
    mem.background.set(out.backgroundTaskId, { p: pending, job, reads });
  else
    settle(h, call, { result, out, job, reads });
  if (mem.isLooked && mem.follow && /(^|[;&|\s])(cd|pushd|popd)(\s|$)/.test(command))
    h.after(CD_FOLLOW_MS, () => void isLit(h).then((lit) => lit ? followCwd(h) : false));
}
async function touchedNow(h, file) {
  if (await isLit(h))
    await touched(h, [file], { tone: "orange", isShown: mem.showWrites });
  else
    await noteTouches(h, [posix(file)], "edit");
}
function afterCall(h, call, result) {
  const { pending, since } = call;
  if (pending && result.deny) {
    const ids = pending.ids;
    h.setActivities((cur) => cur.filter((a) => !ids.includes(a.id)));
  }
  if (result.deny || result.isError && call.tool !== "Bash") {
    if (since.mark)
      dropMarks(h, [since.mark]);
    return result;
  }
  if (call.tool === "Bash")
    afterBash(h, call, result);
  else if (call.file)
    touchedNow(h, call.file);
  return result;
}

const TREE = { plugin: "filetree", key: "tree" };
const THEME = { plugin: "filetree", key: "theme" };
const ACTIVITY = { plugin: "filetree", key: "activity" };
const TURN = { plugin: "filetree", key: "turn" };
const READS = { plugin: "filetree", key: "reads" };
const LOOK = { plugin: "filetree", key: "look" };
const HUB = { plugin: "filetree", key: "hub" };
const FEEL = { plugin: "filetree", key: "feel" };
const PEEKS = { plugin: "filetree", key: "peeks" };
const PANE = "filetree";
const ACTIVITY_KEEP = 6;
const GIT_SETTLE_MS = 300;
const MIN_WIDTH = 24;
const DEFAULT_ROWS = 40;
const HOME_ROWS = 2;
function stateOf($) {
  return {
    tree: async () => ({ ...emptyTree(""), ...(await $.state.get(TREE)).value }),
    putTree: async (fn) => {
      await update($, TREE, (cur) => fn({ ...emptyTree(""), ...cur }));
    },
    activities: async () => (await $.state.get(ACTIVITY)).value ?? [],
    setActivities: async (fn) => {
      await update($, ACTIVITY, (cur) => fn(cur ?? []).slice(-ACTIVITY_KEEP));
    },
    turn: async () => ({ ...NO_TURN, ...(await $.state.get(TURN)).value }),
    setTurn: async (fn) => {
      await update($, TURN, (cur) => fn({ ...NO_TURN, ...cur }));
    },
    readTotal: async () => (await $.state.get(READS)).value,
    setReadTotal: async (fn) => {
      await update($, READS, (cur) => fn(cur));
    },
    hubCard: async () => (await $.state.get(HUB)).value,
    setHubCard: async (card) => {
      await $.state.set(HUB, card);
    },
    look: async () => (await $.state.get(LOOK)).value,
    setLook: async (look) => {
      await update($, LOOK, () => look);
    },
    theme: async () => (await $.state.get(THEME)).value,
    setTheme: async (theme) => {
      await $.state.set(THEME, theme);
    },
    feel: async () => (await $.state.get(FEEL)).value,
    setFeel: async (feel) => {
      await $.state.set(FEEL, feel);
    },
    peeks: async () => (await $.state.get(PEEKS)).value ?? {},
    setPeeks: async (peeks) => {
      await $.state.set(PEEKS, peeks);
    },
    isHubOn: async () => (await $.state.get({ plugin: "modz", key: "isOn" })).value === true,
    isHubDrawing: async () => [(await $.state.get({ plugin: "modz", key: "drawn" })).value].flat().includes(HUB_PANE$1),
    isHubOnPage: async () => isAskedFor((await $.state.get({ plugin: "modz", key: "stage" })).value, HUB_PANE$1),
    goHome: (pane) => $.clock.now().then((at) => $.state.set({ plugin: "filetree", key: "home" }, { at, ...pane ? { pane } : {} })).then(() => {
      return;
    }, (error) => $.ui.log(`filetree: home failed (${String(error)})`, { to: "debug" })),
    reportShown: async () => {
      try {
        if ((await $.state.get({ plugin: "modz", key: "isOn" })).value !== true)
          return;
        await $.state.set({ plugin: "filetree", key: "shown" }, shownOf(HUB_PANE$1, await $.clock.now()));
      } catch (error) {
        $.ui.log(`filetree: shown failed (${String(error)})`, { to: "debug" });
      }
    }
  };
}
function uiOf($) {
  return {
    toast: (text) => $.ui.toast(text),
    openPane: (isFocused) => opening(() => $.ui.open(isFocused ? { id: PANE, title: words().title, focus: true } : { id: PANE, title: words().title })),
    isPaneOpen: async () => {
      try {
        return (await $.ui.panes()).some((p) => p.id === PANE);
      } catch {
        return false;
      }
    },
    copy: (args) => $.ui.copy(args),
    surfaces: () => $.session.surfaces(),
    config: () => $.config.list()
  };
}
function hostOf($) {
  const h = { ...stateOf($), ...ioOf$1($), ...uiOf($) };
  const { putTree, setTurn } = h;
  h.putTree = async (fn) => {
    await putTree(fn);
    wantPeeks(h);
  };
  h.setTurn = async (fn) => {
    await setTurn(fn);
    wantPeeks(h);
  };
  return h;
}
function onStart(on) {
  on("state.set", { plugin: "modz", key: "open" }, async ($, e, next) => {
    const done = await next(e);
    if (isOpenFor(e.value, HUB_PANE$1))
      await openForHub(hostOf($));
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "modz", key: "stage" }, async ($, e, next) => {
    const done = await next(e);
    const isInHub = isAskedFor(e.value, HUB_PANE$1) && await hostOf($).isHubDrawing();
    if (isOffStage(e.value, HUB_PANE$1) || isInHub)
      await $.ui.close({ id: PANE });
    if (isInHub)
      $.clock.after(0, () => void showInHub(hostOf($)));
    return done;
  }).catch(($, e, next) => next(e));
  on("ui.close", { id: HUB_PANE }, async (_$, e, next) => {
    mem.isHubClosed = true;
    return next(e);
  }).catch((_$, e, next) => next(e));
  on("ui.close", { id: PANE }, async (_$, e, next) => {
    mem.isKeptTab = false;
    return next(e);
  }).catch((_$, e, next) => next(e));
  on("ui.open", { id: HUB_PANE }, async ($, e, next) => {
    const done = await next(e);
    mem.isHubClosed = false;
    if (mem.isStale)
      $.clock.after(0, () => void hostOf($).isHubOnPage().then((isOn) => isOn ? catchUp(hostOf($)) : undefined));
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "modz", key: "act" }, async ($, e, next) => {
    const done = await next(e);
    const act = actOf(e.value);
    if (act !== null)
      $.clock.after(0, () => void onHubAct(hostOf($), act).catch((cause) => $.ui.log(`filetree: the hub's ${act.action} failed (${String(cause)})`, { to: "debug" })));
    return done;
  }).catch(($, e, next) => next(e));
  on("session.start", async ($, e, next) => {
    const language = await $.env.get("MODZ_LANG").catch(() => {
      return;
    });
    setLang$1(language);
    setLang(language);
    await $.command.register({ name: "filetree", description: words().command });
    const isWindows = await $.env.get("OS") === "Windows_NT";
    useDrives(isWindows);
    mem.home = posix((await $.env.get("HOME") || await $.env.get("USERPROFILE") || "").replace(/[\\/]+$/, ""));
    mem.activityId = Math.max(mem.activityId, ...(await hostOf($).activities()).map((a) => a.id));
    mem.look = { isWindows, isRemote: async () => Boolean(await $.env.get("SSH_CONNECTION") || await $.env.get("SSH_TTY")) };
    quickStatus(hostOf($));
    return next(e);
  });
  on("command.run", { command: "filetree" }, async ($, e) => ({ text: await openByCommand(hostOf($), e) }));
}
function onTools(on) {
  on("tool.call", async ($, e, next) => {
    if (!isWatched(e.tool))
      return next(e);
    const host = hostOf($);
    const call = await beforeCall(host, e);
    let result;
    try {
      result = await next(e);
    } catch (err) {
      await callFailed(host, call);
      throw err;
    }
    return afterCall(host, call, result);
  }).catch(($, e, next) => next(e));
  on("tool.call", { tool: "Read" }, async ($, e, next) => {
    const result = await next(e);
    if (result.deny || result.isError || e.tool !== "Read")
      return result;
    noteRead({ id: e.tool_use_id ?? "", file: e.file_path, text: result.text ?? "", agentId: e.agentId });
    readTouched(hostOf($), posix(e.file_path));
    return result;
  });
  on("turn.step", async function* ($, e, next) {
    const reads = takeReads(e.agentId);
    const step = yield* next(e);
    stepDone(hostOf($), { turnId: e.turnId, agentId: e.agentId, reads, usage: step.usage });
    return step;
  }).catch(async function* ($, e, next) {
    return yield* next(e);
  });
}
function onTurns(on) {
  on("turn.start", async ($, e, next) => {
    const host = hostOf($);
    mem.held = [];
    await host.setTurn(() => ({ ...NO_TURN, isRunning: true, hasRun: true }));
    await syncHub(host);
    return next(e);
  });
  on("turn.complete", async ($, e, next) => {
    const result = await next(e);
    const host = hostOf($);
    await loopDone(host, e.agentId);
    if (!e.agentId)
      await host.setTurn((cur) => ({ ...NO_TURN, ...cur, isRunning: false }));
    if (!e.agentId)
      await hubAfterTurn(host);
    return result;
  });
  on("ui.message", async ($, e, next) => {
    if (e.requestId !== PANE || e.element !== "rows" || !e.data || typeof e.data !== "object")
      return next(e);
    await onRows(hostOf($), e.data, e.surface);
    return {};
  });
}
function onClassic(on) {
  on("classic.SessionStart", async ($, e, next) => {
    const result = await next(e);
    const host = hostOf($);
    if (e.source === "clear" || e.source === "resume" || e.source === "fork")
      resumePane(host);
    const gd = await gitDir(host, posix(e.cwd));
    return gd ? { ...result, watchPaths: [...result.watchPaths ?? [], join(gd, "index"), join(gd, "HEAD")] } : result;
  });
  on("classic.CwdChanged", async ($, e, next) => {
    const result = await next(e);
    if (mem.isLooked)
      cwdMoved(hostOf($));
    return result;
  });
  on("classic.FileChanged", async ($, e, next) => {
    const result = await next(e);
    if (mem.isLooked && /[\\/]\.git[\\/]|[\\/](index|HEAD)$/.test(e.file_path))
      $.clock.after(GIT_SETTLE_MS, () => void gitMoved(hostOf($)));
    return result;
  });
}
function onPane(on) {
  on("ui.focus", { component: "Pane", requestId: PANE }, async ($, e, next) => {
    const result = await next(e);
    const host = hostOf($);
    sync(host);
    if (await host.look())
      refreshLook(host);
    return result;
  });
  on("ui.scroll", { component: "Pane", requestId: PANE }, async ($, e, next) => {
    if (isPageTaller(e))
      return next(e);
    await scrollBy(hostOf($), e.by);
    return {};
  });
  on("prompt.submit", async ($, e, next) => {
    const context = await promptContext(hostOf($), e);
    return next(context.length ? { ...e, context } : e);
  }).catch(($, e, next) => next(e));
  on("prompt.attachment", async ($, e, next) => {
    settleBackground(hostOf($), e.text);
    return next(e);
  });
}
function onRender(on) {
  on("ui.render", { component: "Pane", requestId: PANE }, async ($, e, next) => {
    if (e.surface !== "terminal" && e.surface !== "desktop")
      return next(e);
    if (e.surface === "terminal" && e.props.placement === "inline") {
      mem.noDock = true;
      $.ui.close({ id: PANE }).catch(() => {
        return;
      });
      const { Box: Empty } = $.ui.resolve(e);
      return h(Empty, null);
    }
    const host = hostOf($);
    drawnAgain(host);
    const [s, isHubOn] = await Promise.all([sceneOf(host, e.surface === "desktop"), host.isHubOn()]);
    const room = { width: Math.max(MIN_WIDTH, e.props.bodyColumns), bodyRows: (e.props.scroll?.bodyRows ?? DEFAULT_ROWS) - (isHubOn ? HOME_ROWS : 0) };
    const act = filesActs(host, s.t);
    if (e.surface === "desktop") {
      const desk = $.ui.resolve(e);
      const [peeks, preview] = await Promise.all([host.peeks(), host.previewEnv()]);
      wantPeeks(host);
      return pinned(e, drawDesktop(desk, { s, room, home: isHubOn ? HomeButton(desk, () => void host.goHome(), words().title) : null, peeks, isCardless: isPreviewOff(preview), ...peekEditor() ? { editor: peekEditor() } : {} }, act));
    }
    const ui = $.ui.resolve(e);
    return pinned(e, drawTerminal(ui, { s, room, home: isHubOn ? HomeButton(ui, () => void host.goHome(), words().title) : null }, act));
  });
}
const register = (on, options) => {
  learnAddedFolders(on);
  mem.glyphSetting = typeof options?.glyphs === "string" ? options.glyphs : "auto";
  const activity = typeof options?.activity === "string" ? options.activity : "reads and writes";
  mem.showReads = activity.includes("reads");
  mem.showWrites = activity.includes("writes");
  mem.followClaude = options?.follow !== "off";
  mem.sizeDefault = options?.column === "size";
  onStart(on);
  onTools(on);
  onTurns(on);
  onClassic(on);
  onPane(on);
  onRender(on);
};

export { register };

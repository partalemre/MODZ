// Built by `bin/modz build` from the files beside it. Never edited by hand.
import { atom, update, read } from 'claude-code';

let current = "en";
const langOf = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang(value) {
  current = langOf(value);
  return current;
}
const pick = (table) => table[current];

const DAY_MIN = 24 * 60;
const EN = {
  state: { open: "Open", merged: "Merged", closed: "Closed" },
  draft: "Draft",
  files: (n) => n === 1 ? "1 file" : `${n} files`,
  checksLabel: "Checks",
  reviewLabel: "Review",
  mergeLabel: "Merge",
  failingLabel: "Failing",
  noChecks: "None",
  passed: (done, all) => `${done}/${all} passed`,
  failed: (n) => `${n} failed`,
  running: (n) => `${n} running`,
  review: { approved: "Approved", changes: "Changes asked", required: "Waiting", none: "Not asked" },
  merge: { ready: "Ready", conflict: "Conflicts", blocked: "Blocked", behind: "Out of date", draft: "Draft", unknown: "Checking" },
  moreFiles: (n) => `+${n}`,
  loading: "Reading the change request…",
  noGh: "The GitHub tool (gh) isn't installed, so only the link is known",
  failed1: "Couldn't read this change request from GitHub",
  stale: (ago) => `Could not refresh · last read ${ago}`,
  ago: (minutes) => minutes < 1 ? "just now" : minutes < 60 ? `${minutes} min ago` : minutes < DAY_MIN ? `${Math.floor(minutes / 60)} h ago` : `${Math.floor(minutes / DAY_MIN)} d ago`,
  when: { opened: (ago) => `opened ${ago}`, merged: (ago) => `merged ${ago}`, closed: (ago) => `closed ${ago}` },
  refresh: "Refresh"
};
const TR = {
  state: { open: "Açık", merged: "Birleşti", closed: "Kapalı" },
  draft: "Taslak",
  files: (n) => `${n} dosya`,
  checksLabel: "Kontroller",
  reviewLabel: "İnceleme",
  mergeLabel: "Birleştirme",
  failingLabel: "Başarısız",
  noChecks: "Yok",
  passed: (done, all) => `${done}/${all} geçti`,
  failed: (n) => `${n} başarısız`,
  running: (n) => `${n} çalışıyor`,
  review: { approved: "Onaylandı", changes: "Değişiklik istendi", required: "Bekliyor", none: "İstenmedi" },
  merge: { ready: "Hazır", conflict: "Çakışma var", blocked: "Engelli", behind: "Güncel değil", draft: "Taslak", unknown: "Bakılıyor" },
  moreFiles: (n) => `+${n}`,
  loading: "Değişiklik isteği okunuyor…",
  noGh: "GitHub aracı (gh) kurulu değil; yalnızca bağlantı biliniyor",
  failed1: "Bu değişiklik isteği GitHub’dan okunamadı",
  stale: (ago) => `Yenilenemedi · son okuma ${ago}`,
  ago: (minutes) => minutes < 1 ? "az önce" : minutes < 60 ? `${minutes} dk önce` : minutes < DAY_MIN ? `${Math.floor(minutes / 60)} sa önce` : `${Math.floor(minutes / DAY_MIN)} gün önce`,
  when: { opened: (ago) => `${ago} açıldı`, merged: (ago) => `${ago} birleşti`, closed: (ago) => `${ago} kapandı` },
  refresh: "Yenile"
};
const words = () => pick({ en: EN, tr: TR });

const MINUTE_MS = 60000;
const REVIEW_TONE = { approved: "ok", changes: "danger", required: "warn", none: "lo" };
const MERGE_TONE = { ready: "ok", conflict: "danger", blocked: "warn", behind: "warn", draft: "lo", unknown: "lo" };
function stateOf(view) {
  const said = words();
  if (view === null)
    return { text: said.state.open, tone: "lo" };
  if (view.state === "merged")
    return { text: said.state.merged, tone: "run" };
  if (view.state === "closed")
    return { text: said.state.closed, tone: "danger" };
  return view.isDraft ? { text: said.draft, tone: "lo" } : { text: said.state.open, tone: "ok" };
}
function checksFact(checks) {
  const said = words();
  const counted = checks.passed + checks.failed + checks.pending;
  const label = said.checksLabel;
  if (checks.failed > 0)
    return { label, value: said.failed(checks.failed), tone: "danger" };
  if (checks.pending > 0)
    return { label, value: said.running(checks.pending), tone: "read" };
  if (counted === 0)
    return { label, value: said.noChecks, tone: "lo" };
  return { label, value: said.passed(checks.passed, counted), tone: "ok" };
}
function factsOf(view) {
  const said = words();
  const merge = view.state === "open" ? { label: said.mergeLabel, value: said.merge[view.merge], tone: MERGE_TONE[view.merge] } : { label: said.mergeLabel, value: "—", tone: "lo" };
  return [checksFact(view.checks), { label: said.reviewLabel, value: said.review[view.review], tone: REVIEW_TONE[view.review] }, merge];
}
function noteOf(entry, now) {
  const said = words();
  if (entry.problem === "no-gh")
    return said.noGh;
  if (entry.problem === "failed") {
    return entry.checkedAt === null ? said.failed1 : said.stale(said.ago(Math.floor((now - entry.checkedAt) / MINUTE_MS)));
  }
  return entry.view === null ? said.loading : null;
}
const WHEN = { open: "opened", merged: "merged", closed: "closed" };
function metaOf(view, now) {
  const { at } = view;
  const said = words();
  const kind = WHEN[view.state];
  const time = at[kind];
  const when = time === null ? "" : said.when[kind](said.ago(Math.max(0, Math.floor((now - time) / MINUTE_MS))));
  return [view.author, when].filter(Boolean).join(" · ");
}
const shortName = (path) => path.split("/").at(-1) ?? path;
const biggestFirst = (view) => [...view.files].sort((a, b) => b.additions + b.deletions - (a.additions + a.deletions));
const MAX_FAILING$1 = 5;
const LEFT = { merged: "merged", closed: "closed" };
function withCi(entry, ci) {
  const view = entry.view;
  const isNewer = ci !== null && ci.url === entry.url && ci.checkedAt !== null && (entry.checkedAt === null || ci.checkedAt > entry.checkedAt);
  if (view === null || !isNewer)
    return entry;
  const count = (state) => ci.checks.filter((check) => check.state === state).length;
  const failing = ci.checks.filter((check) => check.state === "fail").map((check) => check.name).slice(0, MAX_FAILING$1);
  const checks = { passed: count("pass"), failed: count("fail"), pending: count("pending"), skipped: count("skipped"), failing };
  return { ...entry, view: { ...view, checks, state: LEFT[ci.phase] ?? view.state } };
}

const ICON_GRID = 24;
const PATHS = {
  trash: "M4 6.5h16M9.5 6.5V5A1.5 1.5 0 0 1 11 3.5h2A1.5 1.5 0 0 1 14.5 5v1.5M6 6.5l.9 12.1a2 2 0 0 0 2 1.9h6.2a2 2 0 0 0 2-1.9L18 6.5M10 10.5v6M14 10.5v6",
  shield: "M12 3.5l7 2.6v5.3c0 4.4-2.9 7.6-7 9.1-4.1-1.5-7-4.7-7-9.1V6.1zM9 12l2.2 2.2L15.2 10",
  key: "M12 15a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM8 15h.01M10.9 12.1l8.6-8.6M16.5 6.5l2.2 2.2M13.9 9.1l1.7 1.7",
  eye: "M3 12c2-3.8 5.1-6 9-6s7 2.2 9 6c-2 3.8-5.1 6-9 6s-7-2.2-9-6zM14.75 12a2.75 2.75 0 1 1-5.5 0 2.75 2.75 0 0 1 5.5 0z",
  pencil: "M4.5 19.5l1-4.2L15.9 4.9a2.1 2.1 0 0 1 3 0l.2.2a2.1 2.1 0 0 1 0 3L8.7 18.5zM14 6.8l3.2 3.2",
  check: "M5 12.5l4.5 4.5L19 7.5",
  x: "M6.5 6.5l11 11M17.5 6.5l-11 11",
  clock: "M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0zM12 7.5V12l3 2",
  cube: "M12 3.5l7.5 4.2v8.6L12 20.5l-7.5-4.2V7.7zM4.5 7.7L12 12l7.5-4.3M12 12v8.5",
  bookmark: "M7.5 3.5h9a1.5 1.5 0 0 1 1.5 1.5v15.5l-6-4-6 4V5a1.5 1.5 0 0 1 1.5-1.5zM12 7.5v5M9.5 10h5",
  bulb: "M8.6 14.3a6 6 0 1 1 6.8 0c-.6.5-.9 1.1-.9 1.9v1.3h-5v-1.3c0-.8-.3-1.4-.9-1.9zM10 20.5h4",
  play: "M8.5 5.5v13l10-6.5z",
  pause: "M9 5.5v13M15 5.5v13",
  folder: "M3.5 7.5a2 2 0 0 1 2-2h3.8l2.2 2.5h7a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM3.5 10.5h17",
  file: "M6.5 3.5h7l4.5 4.5v10.5a2 2 0 0 1-2 2h-9.5a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2zM13.5 3.5v4.5H18M8.5 12.5h7M8.5 16h4.5",
  branch: "M9 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM9 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM19 7.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM7 8v8M17 9.5c0 3.6-2.6 5-6 5.5-1.2.2-2 .7-2.5 1.6",
  terminal: "M3.5 6.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM7.5 9.5l3 2.5-3 2.5M12.5 15h4",
  bell: "M5.5 17h13l-1.5-2.2V11a5 5 0 0 0-10 0v3.8zM10.2 19.8a2 2 0 0 0 3.6 0M12 3.5V6",
  sparkle: "M11 5.5c.6 4 3 6.4 7 7-4 .6-6.4 3-7 7-.6-4-3-6.4-7-7 4-.6 6.4-3 7-7zM18.5 3.5v3M17 5h3",
  list: "M9.5 7h10M9.5 12h10M9.5 17h10M5 7h.01M5 12h.01M5 17h.01",
  flag: "M5.5 20.5v-16M5.5 4.5h11.5l-2.5 4 2.5 4H5.5",
  bolt: "M13.5 3.5L5.5 13.5h6l-1 7 8-10h-6z",
  gauge: "M5.6 18.4a9 9 0 1 1 12.8 0M12 13.5l3.5-4.5M13 13.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0z",
  rewind: "M11.5 6.5v11L4 12zM20 6.5v11L12.5 12z",
  plug: "M9 3.5v4M15 3.5v4M6.5 7.5h11v3a5.5 5.5 0 0 1-11 0zM12 16v4.5",
  sliders: "M3.5 8h3.5M11.5 8h9M3.5 16h9M17 16h3.5M11.5 8a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0zM17 16a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0z",
  layers: "M12 3.5l8.5 4.5L12 12.5 3.5 8zM3.5 12l8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5",
  search: "M16.5 10.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0zM15 15l5.5 5.5",
  globe: "M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0zM3.5 12h17M12 3.5c2.4 2.6 3.6 5.4 3.6 8.5s-1.2 5.9-3.6 8.5c-2.4-2.6-3.6-5.4-3.6-8.5s1.2-5.9 3.6-8.5z",
  star: "M12 3.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 17l-5.4 3 1.2-6-4.5-4.2 6.1-.7z"
};
const icon = (name) => `<path d="${PATHS[name]}"${name === "check" ? ' data-m-done=""' : ""}/>`;

const CHARS = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~" + "çğıİöşüÇĞÖŞÜâîû·…—–≈−×’“”‘€₺°→←↑↓✓✕•";
const REGULAR = [
  275,
  305,
  472,
  624,
  624,
  919,
  706,
  291,
  376,
  376,
  466,
  624,
  291,
  466,
  291,
  299,
  624,
  458,
  598,
  621,
  638,
  612,
  631,
  563,
  633,
  631,
  291,
  291,
  624,
  624,
  624,
  507,
  912,
  668,
  651,
  710,
  721,
  590,
  566,
  741,
  736,
  262,
  532,
  653,
  562,
  868,
  736,
  766,
  629,
  766,
  647,
  631,
  628,
  731,
  668,
  962,
  673,
  649,
  656,
  376,
  299,
  376,
  624,
  578,
  494,
  546,
  608,
  554,
  608,
  565,
  356,
  604,
  583,
  241,
  241,
  537,
  247,
  864,
  578,
  585,
  604,
  604,
  375,
  518,
  357,
  578,
  536,
  769,
  519,
  537,
  533,
  376,
  253,
  376,
  624,
  554,
  604,
  241,
  262,
  585,
  518,
  578,
  710,
  741,
  766,
  631,
  731,
  546,
  241,
  578,
  291,
  799,
  868,
  578,
  624,
  624,
  624,
  291,
  453,
  453,
  291,
  624,
  624,
  466,
  900,
  900,
  775,
  775,
  860,
  762,
  466
];
const BOLD = [
  252,
  351,
  563,
  666,
  666,
  1030,
  739,
  342,
  423,
  423,
  479,
  666,
  342,
  479,
  342,
  329,
  679,
  506,
  637,
  663,
  681,
  658,
  678,
  599,
  688,
  678,
  342,
  342,
  666,
  666,
  666,
  551,
  921,
  727,
  688,
  735,
  742,
  616,
  592,
  754,
  777,
  313,
  595,
  704,
  589,
  901,
  762,
  781,
  668,
  781,
  688,
  669,
  654,
  754,
  715,
  1003,
  724,
  702,
  670,
  423,
  329,
  423,
  666,
  622,
  494,
  584,
  646,
  582,
  646,
  595,
  402,
  640,
  626,
  281,
  281,
  596,
  289,
  926,
  622,
  614,
  641,
  642,
  429,
  561,
  407,
  622,
  577,
  841,
  575,
  591,
  561,
  423,
  293,
  423,
  666,
  582,
  640,
  281,
  313,
  614,
  561,
  622,
  735,
  754,
  781,
  669,
  754,
  584,
  281,
  622,
  342,
  948,
  901,
  622,
  666,
  666,
  666,
  342,
  547,
  547,
  342,
  695,
  666,
  479,
  938,
  938,
  810,
  810,
  905,
  762,
  479
];
const PER_MILLE = 1000;
const WEIGHT_LOW = 400;
const WEIGHT_SPAN = 300;
const UNKNOWN_EM = 0.6;
const WIDE_EM = 1;
const FIRST_WIDE = 11904;
const MONO_EM = 0.6;
const TRACKING = [
  [10.5, 0.0146],
  [13, 0],
  [17, -0.0195],
  [24, -0.039]
];
const INDEX = new Map([...CHARS].map((char, i) => [char, i]));
function trackingAt(size) {
  const first = TRACKING[0] ?? [size, 0];
  const last = TRACKING[TRACKING.length - 1] ?? first;
  if (size <= first[0])
    return first[1];
  if (size >= last[0])
    return last[1];
  const upper = TRACKING.findIndex(([at]) => at >= size);
  const [x0, y0] = TRACKING[upper - 1] ?? first;
  const [x1, y1] = TRACKING[upper] ?? last;
  return y0 + (y1 - y0) * (size - x0) / (x1 - x0);
}
function charEm(char, boldness) {
  const i = INDEX.get(char);
  if (i === undefined)
    return (char.codePointAt(0) ?? 0) >= FIRST_WIDE ? WIDE_EM : UNKNOWN_EM;
  const regular = REGULAR[i] ?? UNKNOWN_EM * PER_MILLE;
  const bold = BOLD[i] ?? regular;
  return (regular + (bold - regular) * boldness) / PER_MILLE;
}
function textWidth(text, size, weight = WEIGHT_LOW) {
  const boldness = Math.max(0, Math.min(1, (weight - WEIGHT_LOW) / WEIGHT_SPAN));
  const chars = [...text];
  const advance = chars.reduce((sum, char) => sum + charEm(char, boldness), 0);
  return Math.max(0, (advance + chars.length * trackingAt(size)) * size);
}
const monoWidth = (text, size) => [...text].length * size * MONO_EM;
function fitText(text, max, measure) {
  if (Number.isNaN(max) || measure(text) <= max)
    return text;
  const chars = [...text];
  while (chars.length > 0 && measure(`${chars.join("").trimEnd()}…`) > max)
    chars.pop();
  return chars.length === 0 ? "" : `${chars.join("").trimEnd()}…`;
}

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
  "m-breathe": ".m-breathe{animation:m-breathe 1.8s steps(9,end) infinite}@keyframes m-breathe{50%{opacity:.4}}",
  "m-ring": ".m-ring{transform-box:fill-box;transform-origin:center;animation:m-ring 1.8s steps(18,end) infinite}@keyframes m-ring{from{opacity:.55;transform:scale(1)}to{opacity:0;transform:scale(2.8)}}",
  "m-scan": `.m-scan{animation:m-scan 1.6s steps(4,end) infinite}@keyframes m-scan{0%{opacity:0}20%,70%{opacity:1}to{opacity:0;transform:translateY(var(--m-scan,8px))}}`,
  "m-write": `.m-write{stroke-dasharray:1;animation:m-write 1.4s steps(8,end) infinite}@keyframes m-write{from{stroke-dashoffset:1}60%,to{stroke-dashoffset:0}}`,
  "m-caret": ".m-caret{animation:m-caret 1s steps(1) infinite}@keyframes m-caret{50%{opacity:0}}",
  "m-sweep": ".m-sweep{transform-box:fill-box;transform-origin:center;animation:m-sweep 1.6s steps(5,end) infinite}@keyframes m-sweep{25%{transform:rotate(-14deg)}75%{transform:rotate(14deg)}}",
  "m-ticks": `.m-ticks>*{animation:m-ticks 1.8s steps(3,end) infinite}.m-ticks>:nth-child(2){animation-delay:.288s}.m-ticks>:nth-child(3){animation-delay:.576s}@keyframes m-ticks{0%,8%{opacity:0;transform:translateY(2px)}24%,84%{opacity:1;transform:none}to{opacity:0}}`,
  "m-wash": `${INK("m-wash")}.m-wash{opacity:0;transition:opacity .12s ${EASE}}svg:hover .m-wash{opacity:.06}`,
  "m-tile": `.m-tile{transform-box:fill-box;transform-origin:center;transition:transform .12s ${EASE}}svg:hover .m-tile{transform:translateY(-1px) scale(1.06)}`
};
function motionRules(body) {
  const isNew = (name) => !body.includes(`@keyframes ${name}{`) && !body.includes(`.${name}{`);
  return Object.keys(RULES).filter((name) => new RegExp(`\\b${name}\\b`).test(body) && isNew(name)).map((name) => RULES[name]).join("");
}
Object.values(RULES).join("");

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
const palette = (isLight) => isLight ? LIGHT : DARK;
const OWN_BADGES = {
  doc: { dark: { fg: "#B8AADA", tint: alphaOf("#B8AADA", DARK_ALPHA.tint) }, light: { fg: "#5A4691", tint: alphaOf("#5A4691", LIGHT_ALPHA.tint) } },
  misc: { dark: { fg: DARK.mid, tint: DARK.track }, light: { fg: LIGHT.mid, tint: LIGHT.track } }
};
const EXT_KIND = {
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
  const kind = isGit ? "misc" : EXT_KIND[ext] ?? "misc";
  const label = isGit ? "GIT" : EXT_LABEL[ext] ?? [...ext].slice(0, BADGE_CHARS).join("").toUpperCase();
  return { kind, label: label || "·" };
}
const MOTION = {
  quickMs: 120,
  stateMs: 200,
  travelMs: 320,
  ease: "cubic-bezier(.2,.8,.2,1)",
  breatheS: 1.8,
  shimmerS: 1.4,
  breatheLow: 0.45
};
const kebab = (name) => name.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
function paintVars(isLight) {
  const p = palette(isLight);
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
    const own = OWN_BADGES[kind][isLight ? "light" : "dark"];
    vars[`file-${kind}`] = own.fg;
    vars[`file-${kind}-tint`] = own.tint;
  }
  return vars;
}
const PAINTS = Object.keys(paintVars(false));
const BEATS_A_SECOND = 10;
const beats = (seconds) => Math.round(seconds * BEATS_A_SECOND);
const LOOPS = {
  breathe: `@keyframes breathe{50%{opacity:${MOTION.breatheLow}}}.breathe{animation:breathe ${MOTION.breatheS}s steps(${beats(MOTION.breatheS / 2)},end) infinite}`,
  shimmer: `@keyframes shimmer{0%,100%{opacity:1}50%{opacity:.4}}.shimmer{animation:shimmer ${MOTION.shimmerS}s steps(${beats(MOTION.shimmerS / 2)},end) infinite}`
};
const FONT = `-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, 'Segoe UI', system-ui, sans-serif`;
const MONO = `ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Consolas, monospace`;
const REDUCED = "@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}";
const varBlock = (vars, names) => `svg{${names.map((name) => `--${name}:${vars[name]}`).join(";")}}`;
function svgStyle(body) {
  const used = body === undefined ? PAINTS : PAINTS.filter((name) => new RegExp(`[fs]-${name}\\b(?!-)`).test(body));
  const rules = used.map((name) => `.f-${name}{fill:var(--${name})}.s-${name}{stroke:var(--${name})}`).join("");
  const loops = Object.keys(LOOPS).filter((name) => body === undefined || body.includes(name)).map((name) => LOOPS[name]).join("");
  return [
    varBlock(paintVars(false), used),
    `@media (prefers-color-scheme: light){${varBlock(paintVars(true), used)}}`,
    `text{font-family:${FONT}}.mono{font-family:${MONO};font-variant-numeric:tabular-nums}`,
    rules,
    loops,
    body === undefined ? "" : motionRules(body),
    REDUCED
  ].join("");
}

const STROKE = 1.75;
const CAP_EM = 0.7;
const DECIMALS = 100;
const SCALE_DIGITS = 4;
const TYPE = {
  display: { size: 24, weight: 650 },
  headline: { size: 17, weight: 620, line: 22 },
  title: { size: 14, weight: 600, line: 20 },
  body: { size: 13, weight: 400, line: 18 },
  eyebrow: { size: 12, weight: 600, tracking: 0 },
  label: { size: 12, weight: 500 },
  micro: { size: 10.5, weight: 500 }
};
const num = (value) => String(Math.round(value * DECIMALS) / DECIMALS);
const NOT_XML = /[\x00-\x08\x0B\x0C\x0E-\x1F]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
const escapeXml = (text) => text.replace(NOT_XML, "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
const sans = (size, weight) => (text) => textWidth(text, size, weight);
const mono = (size) => (text) => monoWidth(text, size);
const baseline = (top, height, size) => Math.round(top + height / 2 + size * CAP_EM / 2);
const SCHEME = ":root{color-scheme:light dark}";
function toPic(part) {
  const { width, height } = part;
  const source = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"`,
    ` role="img" aria-label="${escapeXml(part.alt)}"><style>${SCHEME}${svgStyle(part.body)}</style>${part.body}</svg>`
  ].join("");
  return { source, width, height, alt: part.alt };
}
const place = (body, x, y) => x === 0 && y === 0 ? body : `<g transform="translate(${num(x)} ${num(y)})">${body}</g>`;
function textEl(t) {
  const classes = [`f-${t.paint}`, t.isMono ? "mono" : "", t.className ?? ""].filter(Boolean).join(" ");
  const attrs = [
    `x="${num(t.x)}" y="${num(t.y)}" class="${classes}" font-size="${t.size}"`,
    t.weight === undefined ? "" : ` font-weight="${t.weight}"`,
    t.anchor === undefined || t.anchor === "start" ? "" : ` text-anchor="${t.anchor}"`,
    t.tracking === undefined ? "" : ` letter-spacing="${num(t.tracking)}"`
  ].join("");
  return `<text ${attrs}>${escapeXml(t.text)}</text>`;
}
function iconEl(s) {
  const scale = s.size / ICON_GRID;
  return [
    `<g transform="translate(${num(s.x)} ${num(s.y)}) scale(${scale.toFixed(SCALE_DIGITS)})"`,
    ` class="s-${s.paint}" fill="none" stroke-width="${num(STROKE / scale)}" stroke-linecap="round" stroke-linejoin="round">`,
    `${icon(s.name)}</g>`
  ].join("");
}
const rectEl = (r, extra = "") => `<rect x="${num(r.x)}" y="${num(r.y)}" width="${num(Math.max(0, r.width))}" height="${num(r.height)}"${r.radius ? ` rx="${num(r.radius)}"` : ""} class="f-${r.paint}${r.className ? ` ${r.className}` : ""}"${extra}/>`;
const outlineEl = (r, opacity = 1) => `<rect x="${num(r.x + 0.5)}" y="${num(r.y + 0.5)}" width="${num(Math.max(0, r.width - 1))}" height="${num(Math.max(0, r.height - 1))}"${r.radius ? ` rx="${num(Math.max(0, r.radius - 0.5))}"` : ""} fill="none" class="s-${r.paint}"${opacity < 1 ? ` stroke-opacity="${opacity}"` : ""}/>`;

const BADGE_W$1 = 26;
const BADGE_H = 16;
const BADGE_RADIUS = 4;
const BADGE_TEXT = { size: 9.5, weight: 700 };
function fileBadgePart(o) {
  const type = fileType(o.name);
  const paints = o.activity ? { fg: o.activity, tint: `${o.activity}-tint` } : { fg: "mid", tint: "track" };
  const body = [
    rectEl({ x: 0, y: 0, width: BADGE_W$1, height: BADGE_H, radius: BADGE_RADIUS, paint: paints.tint }),
    textEl({ x: BADGE_W$1 / 2, y: baseline(0, BADGE_H, BADGE_TEXT.size), text: type.label, paint: paints.fg, ...BADGE_TEXT, anchor: "middle", isMono: true })
  ];
  return { body: body.join(""), width: BADGE_W$1, height: BADGE_H, alt: `${type.label} ${o.name}` };
}

const PAD = 14;
const RADIUS = 10;
const META = 12;
const LINE_H = 18;
const HEAD_H = 22;
const TITLE_H = 20;
const FILE_H = 20;
const GAP = 8;
const BADGE_W = 26;
const CHIP_GAP = 14;
const COUNT_SIZE = 11.5;
const PILL = { height: 22, pad: 9, icon: 12, iconGap: 5, size: 11.5, weight: 600 };
const FACT_GAP = 18;
const BAR = { width: 56, height: 6 };
const ALT_FILES = 5;
const STATE_ICON = { open: "branch", merged: "branch", closed: "x", draft: "pencil" };
const fit = (text, max, size, weight) => fitText(text, max, sans(size, weight));
const roleOf = (tone) => tone === "mid" ? "lo" : tone;
const stateKey = (view) => view.state === "open" && view.isDraft ? "draft" : view.state;
function headRow(entry, view, width) {
  const state = stateOf(view);
  const paint = roleOf(state.tone);
  const pillW = PILL.pad * 2 + PILL.icon + PILL.iconGap + sans(PILL.size, PILL.weight)(state.text);
  const tint = paint === "lo" ? "track" : `${paint}-tint`;
  return {
    height: HEAD_H,
    draw: (y) => [
      rectEl({ x: PAD, y, width: pillW, height: PILL.height, radius: PILL.height / 2, paint: tint }),
      iconEl({ name: STATE_ICON[stateKey(view)] ?? "branch", x: PAD + PILL.pad, y: y + (PILL.height - PILL.icon) / 2, size: PILL.icon, paint }),
      textEl({ x: PAD + PILL.pad + PILL.icon + PILL.iconGap, y: baseline(y, PILL.height, PILL.size), text: state.text, size: PILL.size, weight: PILL.weight, paint }),
      textEl({ x: PAD + pillW + 10, y: baseline(y, HEAD_H, META), text: fit(`${entry.repo} #${entry.number}`, width - PAD * 2 - pillW - 10, META, TYPE.eyebrow.weight), size: META, weight: TYPE.eyebrow.weight, paint: "mid" })
    ].join("")
  };
}
function titleRow(view, width) {
  const { size, weight } = TYPE.title;
  return { height: TITLE_H, draw: (y) => textEl({ x: PAD, y: baseline(y, TITLE_H, size), text: fit(view.title, width - PAD * 2, size, weight), size, weight, paint: "hi" }) };
}
function lineRow(text, width) {
  return {
    height: LINE_H,
    draw: (y) => textEl({ x: PAD, y: baseline(y, LINE_H, META), text: fit(text, width - PAD * 2, META), size: META, paint: "lo" })
  };
}
function factsRow(view, width) {
  const measure = sans(META);
  return {
    height: LINE_H,
    draw: (y) => {
      const line = baseline(y, LINE_H, META);
      let x = PAD;
      const parts = [];
      for (const fact of factsOf(view)) {
        const used = measure(fact.label) + 5 + measure(fact.value);
        if (x + used > width - PAD)
          break;
        parts.push(textEl({ x, y: line, text: fact.label, size: META, paint: "lo" }));
        parts.push(textEl({ x: x + measure(fact.label) + 5, y: line, text: fact.value, size: META, weight: 600, paint: roleOf(fact.tone) }));
        x += used + FACT_GAP;
      }
      return parts.join("");
    }
  };
}
function statsRow(view, width) {
  const files = words().files(view.changedFiles);
  const plus = `+${view.additions}`;
  const minus = `−${view.deletions}`;
  const stats = mono(COUNT_SIZE);
  const total = view.additions + view.deletions;
  const added = total === 0 ? 0 : Math.round(BAR.width * view.additions / total);
  const barX = width - PAD - BAR.width;
  return {
    height: LINE_H,
    draw: (y) => {
      const line = baseline(y, LINE_H, META);
      const plusX = PAD + sans(META)(files) + 10;
      const barY = y + (LINE_H - BAR.height) / 2;
      const bar = { y: barY, height: BAR.height, radius: BAR.height / 2 };
      return [
        textEl({ x: PAD, y: line, text: files, size: META, paint: "mid" }),
        textEl({ x: plusX, y: line, text: plus, size: COUNT_SIZE, paint: "ok", isMono: true }),
        textEl({ x: plusX + stats(plus) + 6, y: line, text: minus, size: COUNT_SIZE, paint: "danger", isMono: true }),
        rectEl({ ...bar, x: barX, width: BAR.width, paint: total === 0 ? "track" : "danger" }),
        added === 0 ? "" : rectEl({ ...bar, x: barX, width: added, paint: "ok" })
      ].join("");
    }
  };
}
function filesRow(view, width) {
  const measure = sans(META);
  const more = words().moreFiles;
  const end = width - PAD;
  return {
    height: FILE_H,
    draw: (y) => {
      const parts = [];
      let x = PAD;
      const files = biggestFirst(view);
      for (const [i, file] of files.entries()) {
        const name = shortName(file.path);
        const chip = BADGE_W + 6 + measure(name);
        const left = view.changedFiles - i - 1;
        const reserve = left > 0 ? measure(more(left)) + CHIP_GAP : 0;
        if (x + chip + reserve > end) {
          parts.push(textEl({ x, y: baseline(y, FILE_H, META), text: more(view.changedFiles - i), size: META, paint: "lo" }));
          return parts.join("");
        }
        parts.push(place(fileBadgePart({ name: file.path }).body, x, y + 2));
        parts.push(textEl({ x: x + BADGE_W + 6, y: baseline(y, FILE_H, META), text: name, size: META, paint: "mid" }));
        x += chip + CHIP_GAP;
      }
      return parts.join("");
    }
  };
}
function rowsOf(entry, view, opts) {
  const { width, now } = opts;
  const note = noteOf(entry, now);
  const meta = metaOf(view, now);
  const rows = [headRow(entry, view, width), titleRow(view, width)];
  if (meta !== "")
    rows.push(lineRow(meta, width));
  if (view.state === "open")
    rows.push(factsRow(view, width));
  rows.push(statsRow(view, width));
  if (view.files.length > 0)
    rows.push(filesRow(view, width));
  if (note !== null)
    rows.push(lineRow(note, width));
  return rows;
}
function altOf(entry, view, now) {
  const facts = view.state === "open" ? factsOf(view).map((fact) => `${fact.label}: ${fact.value}`) : [];
  const counts = `${words().files(view.changedFiles)} +${view.additions} −${view.deletions}`;
  const names = biggestFirst(view).slice(0, ALT_FILES).map((file) => shortName(file.path));
  const head = `${stateOf(view).text} ${entry.repo} #${entry.number}`;
  return [head, view.title, metaOf(view, now), ...facts, counts, ...names, noteOf(entry, now)].filter(Boolean).join(" · ");
}
function cardSvg(entry, opts) {
  const { width, now } = opts;
  const rows = rowsOf(entry, entry.view, opts);
  const height = rows.reduce((sum, row) => sum + row.height + GAP, PAD * 2 - GAP);
  const box = { x: 0, y: 0, width, height, radius: RADIUS, paint: "card" };
  let y = PAD;
  const body = rows.map((row) => {
    const drawn = row.draw(y);
    y += row.height + GAP;
    return drawn;
  });
  return toPic({ body: [rectEl(box), outlineEl({ ...box, paint: "line" }), ...body].join(""), width, height, alt: altOf(entry, entry.view, now) });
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

const SHELL_TOOL = /^(?:Bash|PowerShell)$/;
const isShellTool = (tool) => typeof tool === "string" && SHELL_TOOL.test(tool);

const PR_URL = /https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/(\d+)/;
const PR_CREATE = /(^|[\s;&|(])gh\s+pr\s+create\b/;
const PR_COMMAND = /(^|[\s;&|(])gh\s+pr\s+(create|merge|view|checks|ready|edit|close|reopen|review|comment|checkout)\b/;
const PR_SELECTOR = /\bgh\s+pr\s+\w+\s+(?:(?:-R|--repo)\s+\S+\s+|--?[\w-]+(?:=\S+)?\s+)*(\d+|https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+)(?=[\s;&|)]|$)/;
const REPO_FLAG = /(?:\s-R|--repo)[=\s]+([\w.-]+\/[\w.-]+)/;
const CD_FIRST = /(^|[;&|(]\s*)(?:cd|chdir|sl|pushd|Set-Location|Push-Location)\s/i;
const MCP_PR = /(^|__)(create_pull_request|merge_pull_request|update_pull_request|pull_request_read|get_pull_request)$/;
const STATES = { OPEN: "open", MERGED: "merged", CLOSED: "closed" };
const REVIEWS = { APPROVED: "approved", CHANGES_REQUESTED: "changes", REVIEW_REQUIRED: "required" };
const MERGE_STATES = {
  CLEAN: "ready",
  HAS_HOOKS: "ready",
  UNSTABLE: "ready",
  DIRTY: "conflict",
  BLOCKED: "blocked",
  BEHIND: "behind",
  DRAFT: "draft"
};
const FAILED = new Set(["FAILURE", "TIMED_OUT", "CANCELLED", "ACTION_REQUIRED", "STARTUP_FAILURE", "ERROR"]);
const SKIPPED = new Set(["NEUTRAL", "SKIPPED", "STALE"]);
const MAX_NAME = 80;
const MAX_FAILING = 5;
const MAX_FILES = 100;
const VIEW_FIELDS = "url,title,author,createdAt,mergedAt,closedAt,state,isDraft,additions,deletions,changedFiles,files,statusCheckRollup,reviewDecision,mergeable,mergeStateStatus";
const isPrCreate = (command) => PR_CREATE.test(command);
const commandOf = (input) => String(input?.command ?? "");
const isPrCommand = (command) => PR_COMMAND.test(command);
const isPrCall = (tool, input) => isShellTool(tool) && isPrCommand(commandOf(input)) || MCP_PR.test(tool);
function selectorOf(command) {
  if (CD_FIRST.test(command))
    return null;
  const selector = PR_SELECTOR.exec(command)?.[1];
  const repo = REPO_FLAG.exec(command)?.[1];
  return [...selector === undefined ? [] : [selector], ...repo === undefined ? [] : ["--repo", repo]];
}
function mcpRefOf(input) {
  if (!isRecord(input))
    return null;
  const number = Number(input.pullNumber ?? input.pull_number);
  if (typeof input.owner !== "string" || typeof input.repo !== "string" || !Number.isInteger(number) || number <= 0)
    return null;
  const repo = `${input.owner}/${input.repo}`;
  return { url: `https://github.com/${repo}/pull/${number}`, repo, number };
}
function prRefOf(output) {
  const found = output.split(`
`).map((line) => PR_URL.exec(line)).filter((match) => match !== null);
  const last = found.at(-1);
  return last === undefined ? null : { url: last[0], repo: last[1] ?? "", number: Number(last[2]) };
}
function outputText(output) {
  if (typeof output === "string")
    return output;
  if (output === null || output === undefined)
    return "";
  const stdout = output.stdout;
  return typeof stdout === "string" ? stdout : JSON.stringify(output);
}
const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const timeOf = (value) => {
  const at = typeof value === "string" ? Date.parse(value) : Number.NaN;
  return Number.isFinite(at) ? at : null;
};
const count = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
const listOf = (value) => Array.isArray(value) ? value : [];
function fileOf(item) {
  if (!isRecord(item) || typeof item.path !== "string")
    return null;
  return { path: item.path, additions: count(item.additions), deletions: count(item.deletions) };
}
function bucketOf(item) {
  const outcome = String(item.conclusion || item.state || "");
  if (FAILED.has(outcome))
    return "failed";
  if (SKIPPED.has(outcome))
    return "skipped";
  const isSettled = outcome === "SUCCESS" && (item.status === undefined || item.status === "COMPLETED");
  return isSettled ? "passed" : "pending";
}
function checksOf(rollup) {
  const checks = { passed: 0, failed: 0, pending: 0, skipped: 0, failing: [] };
  for (const item of listOf(rollup).filter(isRecord)) {
    const bucket = bucketOf(item);
    checks[bucket] += 1;
    const name = String(item.name ?? item.context ?? "").slice(0, MAX_NAME);
    if (bucket === "failed" && name !== "" && checks.failing.length < MAX_FAILING)
      checks.failing.push(name);
  }
  return checks;
}
function mergeOf(json) {
  if (json.mergeable === "CONFLICTING")
    return "conflict";
  return MERGE_STATES[String(json.mergeStateStatus)] ?? "unknown";
}
function viewOf(text) {
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(json))
    return null;
  const state = STATES[String(json.state)];
  if (state === undefined)
    return null;
  const files = listOf(json.files).slice(0, MAX_FILES).map(fileOf).filter((file) => file !== null);
  return {
    title: typeof json.title === "string" ? json.title : "",
    author: isRecord(json.author) && typeof json.author.login === "string" ? json.author.login : "",
    at: { opened: timeOf(json.createdAt), merged: timeOf(json.mergedAt), closed: timeOf(json.closedAt) },
    state,
    isDraft: json.isDraft === true,
    additions: count(json.additions),
    deletions: count(json.deletions),
    changedFiles: count(json.changedFiles),
    files,
    checks: checksOf(json.statusCheckRollup),
    review: REVIEWS[String(json.reviewDecision)] ?? "none",
    merge: mergeOf(json)
  };
}

const prsAtom = atom({ plugin: "pr-card", key: "prs" }, {});
const ciRef = { plugin: "test-badge", key: "ci" };
const GH_ENV = { GH_PROMPT_DISABLED: "1", GH_NO_UPDATE_NOTIFIER: "1", NO_COLOR: "1" };
const GH_TIMEOUT_MS = 20000;
const live = { asking: new Set };
const debug = ($, text) => $.ui.log(`pr-card: ${text}`, { to: "debug" });
async function gh($, selector) {
  const argv = ["gh", "pr", "view", ...selector, "--json", VIEW_FIELDS];
  return $.process.run(argv, { cwd: await $.session.cwd(), env: GH_ENV, timeoutMs: GH_TIMEOUT_MS }).catch(() => null);
}
async function ask($, url) {
  const run = await gh($, [url]);
  if (run === null)
    return { view: null, problem: "no-gh" };
  const view = run.exitCode === 0 ? viewOf(run.stdout) : null;
  return { view, problem: view === null ? "failed" : null };
}
async function refresh($, url) {
  if (live.asking.has(url))
    return;
  live.asking.add(url);
  try {
    const got = await ask($, url);
    const now = await $.clock.now();
    await update($, prsAtom, (prs) => {
      const entry = prs[url];
      if (entry === undefined)
        return prs;
      return { ...prs, [url]: { ...entry, view: got.view ?? entry.view, problem: got.problem, checkedAt: got.view === null ? entry.checkedAt : now } };
    });
  } finally {
    live.asking.delete(url);
  }
}
async function track($, ref, seen) {
  const { view } = seen;
  const read = view === null ? {} : { view, problem: null, checkedAt: await $.clock.now() };
  await update($, prsAtom, (prs) => {
    const was = prs[ref.url] ?? { ...ref, callId: null, view: null, problem: null, checkedAt: null };
    return { ...prs, [ref.url]: { ...was, ...read, callId: seen.callId ?? was.callId } };
  });
  if (view === null)
    await refresh($, ref.url);
}
async function located($, command) {
  const selector = selectorOf(command);
  const run = selector === null ? null : await gh($, selector);
  if (run === null || run.exitCode !== 0)
    return null;
  const view = viewOf(run.stdout);
  const ref = prRefOf(run.stdout);
  return view === null || ref === null ? null : { ref, view };
}
async function follow($, e, output) {
  const command = String(e.command ?? "");
  const ref = prRefOf(output) ?? prRefOf(command) ?? mcpRefOf(e);
  if (ref !== null)
    return track($, ref, { callId: e.tool_use_id, view: null });
  const found = isShellTool(e.tool) && !isPrCreate(command) ? await located($, command) : null;
  if (found !== null)
    await track($, found.ref, { callId: e.tool_use_id, view: found.view });
}
async function pickUp($) {
  const run = await gh($, []);
  if (run === null || run.exitCode !== 0)
    return;
  const view = viewOf(run.stdout);
  const ref = prRefOf(run.stdout);
  if (view === null || ref === null || view.state !== "open")
    return;
  const entry = { ...ref, callId: null, view, problem: null, checkedAt: await $.clock.now() };
  await update($, prsAtom, (prs) => prs[ref.url] === undefined ? { ...prs, [ref.url]: entry } : prs);
}
const pickUpQuietly = ($) => void pickUp($).catch((error) => debug($, `could not look for the branch's PR (${String(error)})`));
async function sharedCi($) {
  try {
    return (await $.state.get(ciRef)).value ?? null;
  } catch {
    return null;
  }
}
const CARD_MAX_PX = 560;
const CARD_MIN_PX = 320;
const PX_PER_COLUMN = 8;
const TERMINAL_FILES = 5;
function groupPick(calls) {
  const ids = new Set(calls.map((call) => call.tool_use_id).filter(Boolean));
  const urls = new Set(calls.flatMap((call) => {
    const ref = isPrCall(call.tool, call.input) ? prRefOf(outputText(call.output)) : null;
    return ref === null ? [] : [ref.url];
  }));
  return (entry) => entry.callId === null ? urls.has(entry.url) : ids.has(entry.callId);
}
const widthOf = (site) => Math.max(CARD_MIN_PX, Math.min(CARD_MAX_PX, (site.viewport?.columns ?? CARD_MAX_PX) * PX_PER_COLUMN));
const STATE_KEY = { open: "success", merged: "merged", closed: "error" };
const stateInk = (view) => view === null || view.state === "open" && view.isDraft ? { dimColor: true } : { color: STATE_KEY[view.state] };
function terminalCard(Text, Box, entry, now) {
  const state = stateOf(entry.view);
  const view = entry.view;
  const note = noteOf(entry, now);
  const files = view === null ? [] : biggestFirst(view).slice(0, TERMINAL_FILES).map((file) => shortName(file.path));
  return h(Box, {
    key: `t-${entry.url}`,
    flexDirection: "column"
  }, h(Text, {
    bold: true
  }, h(Text, {
    ...stateInk(view)
  }, state.text), " ", entry.repo, " #", entry.number, view === null ? "" : ` · ${view.title}`), view === null || metaOf(view, now) === "" ? null : h(Text, {
    dimColor: true
  }, metaOf(view, now)), view === null || view.state !== "open" ? null : h(Text, {
    dimColor: true
  }, factsOf(view).map((fact) => `${fact.label}: ${fact.value}`).join(" · ")), view === null || view.checks.failing.length === 0 ? null : h(Text, {
    color: "error"
  }, words().failingLabel, ": ", view.checks.failing.join(" · ")), files.length === 0 || view === null ? null : h(Text, {
    dimColor: true
  }, words().files(view.changedFiles), " +", view.additions, " −", view.deletions, ": ", files.join(" · ")), note === null ? null : h(Text, {
    dimColor: true
  }, note));
}
async function entriesOf($, pick, isDesktop) {
  const prs = await read($, prsAtom);
  const ci = isDesktop ? null : await sharedCi($);
  const known = Object.values(prs).filter(pick).map((entry) => withCi(entry, ci));
  return isDesktop ? known.filter((entry) => entry.view !== null) : known;
}
function desktopCard(ui, $, card) {
  const { Box, Button, Svg, Text } = ui;
  const { entry } = card;
  const failing = entry.view.checks.failing;
  return h(Box, {
    key: `c-${entry.url}`,
    flexDirection: "column",
    gap: 1
  }, h(Box, {
    key: `h-${entry.url}`,
    flexDirection: "column"
  }, h(Svg, {
    key: `p-${entry.url}`,
    ...cardSvg(entry, { now: card.now, width: card.width })
  }), failing.length === 0 ? null : h(Box, {
    paddingTop: 1
  }, h(Text, {
    wrap: "wrap"
  }, h(Text, {
    color: "error"
  }, words().failingLabel, ":"), " ", failing.join(" · ")))), h(Box, {
    flexDirection: "row"
  }, h(Button, {
    key: `r-${entry.url}`,
    label: words().refresh,
    plain: true,
    dimColor: true,
    onPress: () => refresh($, entry.url)
  })));
}
async function drawn($, e, pick, under) {
  const isDesktop = e.surface === "desktop";
  const entries = await entriesOf($, pick, isDesktop);
  if (entries.length === 0)
    return under;
  const ui = $.ui.resolve(e);
  const now = await $.clock.now();
  const cards = entries.map((entry) => isDesktop && entry.view !== null ? desktopCard(ui, $, { entry: { ...entry, view: entry.view }, now, width: widthOf(e) }) : terminalCard(ui.Text, ui.Box, entry, now));
  return pinned(e, h(ui.Box, {
    flexDirection: "column",
    gap: 1
  }, under, cards));
}
const register = (on) => {
  on("session.start", async ($, e, next) => {
    const result = await next(e);
    setLang(await $.env.get("MODZ_LANG"));
    pickUpQuietly($);
    return result;
  });
  on("classic.SessionStart", async ($, e, next) => {
    if (e.source === "resume")
      pickUpQuietly($);
    return next(e);
  }).catch(($, e, next) => next(e));
  on("tool.call", async ($, e, next) => {
    const result = await next(e);
    if (result.deny !== undefined || result.isError === true || !isPrCall(String(e.tool), e))
      return result;
    follow($, e, `${result.text ?? ""}
${outputText(result.result)}`).catch((error) => debug($, `could not read the PR (${String(error)})`));
    return result;
  }).catch(($, e, next) => next(e));
  on("ui.render", { component: "ToolGroup" }, async ($, e, next) => {
    const under = await next(e);
    return drawn($, e, groupPick(e.props.calls), under);
  });
  on("ui.render", { component: "ToolResult" }, async ($, e, next) => {
    const under = await next(e);
    const id = e.props.tool_use_id;
    return drawn($, e, (entry) => entry.callId !== null && entry.callId === id, under);
  });
};

export { register };

// Built by `bin/modz build` from the files beside it. Never edited by hand.
import { atom, update, read } from 'claude-code';

const EASE = "cubic-bezier(.2,.8,.2,1)";
const INK$1 = (cls) => `.${cls}{fill:#fff}@media (prefers-color-scheme: light){.${cls}{fill:#000}}`;
const RULES$1 = {
  "m-in": `.m-in{animation:m-in .2s ${EASE} both}@keyframes m-in{from{opacity:0;transform:translateY(4px)}}`,
  "m-fade": `.m-fade{animation:m-fade .5s ${EASE} both}@keyframes m-fade{from{opacity:0}}`,
  "m-grow": `.m-grow{transform-box:fill-box;transform-origin:left center;animation:m-grow .7s ${EASE} both}@keyframes m-grow{from{transform:scaleX(0)}}`,
  "m-px": `.m-px{transform-box:fill-box;transform-origin:center;animation:m-px .34s ${EASE} both}@keyframes m-px{from{opacity:0;transform:translateY(-10px) scale(.6)}}`,
  "m-pop": `.m-pop{transform-box:fill-box;transform-origin:center;animation:m-pop .32s ${EASE}}@keyframes m-pop{40%{transform:scale(1.14)}}`,
  "m-flash": `${INK$1("m-flash")}.m-flash{opacity:0;animation:m-flash 1.6s ease-out both}@keyframes m-flash{from{opacity:.14}to{opacity:0}}`,
  "m-from": `.m-from{transform-box:fill-box;transform-origin:left center;animation:m-from .32s ${EASE} both}@keyframes m-from{from{transform:scaleX(var(--m-from))}}`,
  "m-draw": `.m-draw{stroke-dasharray:1;animation:m-draw .32s ${EASE} .12s both}@keyframes m-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}`,
  "m-breathe": ".m-breathe{animation:m-breathe 1.8s steps(9,end) infinite}@keyframes m-breathe{50%{opacity:.4}}",
  "m-ring": ".m-ring{transform-box:fill-box;transform-origin:center;animation:m-ring 1.8s steps(18,end) infinite}@keyframes m-ring{from{opacity:.55;transform:scale(1)}to{opacity:0;transform:scale(2.8)}}",
  "m-scan": `.m-scan{animation:m-scan 1.6s steps(4,end) infinite}@keyframes m-scan{0%{opacity:0}20%,70%{opacity:1}to{opacity:0;transform:translateY(var(--m-scan,8px))}}`,
  "m-write": `.m-write{stroke-dasharray:1;animation:m-write 1.4s steps(8,end) infinite}@keyframes m-write{from{stroke-dashoffset:1}60%,to{stroke-dashoffset:0}}`,
  "m-caret": ".m-caret{animation:m-caret 1s steps(1) infinite}@keyframes m-caret{50%{opacity:0}}",
  "m-sweep": ".m-sweep{transform-box:fill-box;transform-origin:center;animation:m-sweep 1.6s steps(5,end) infinite}@keyframes m-sweep{25%{transform:rotate(-14deg)}75%{transform:rotate(14deg)}}",
  "m-ticks": `.m-ticks>*{animation:m-ticks 1.8s steps(3,end) infinite}.m-ticks>:nth-child(2){animation-delay:.288s}.m-ticks>:nth-child(3){animation-delay:.576s}@keyframes m-ticks{0%,8%{opacity:0;transform:translateY(2px)}24%,84%{opacity:1;transform:none}to{opacity:0}}`,
  "m-wash": `${INK$1("m-wash")}.m-wash{opacity:0;transition:opacity .12s ${EASE}}svg:hover .m-wash{opacity:.06}`,
  "m-tile": `.m-tile{transform-box:fill-box;transform-origin:center;transition:transform .12s ${EASE}}svg:hover .m-tile{transform:translateY(-1px) scale(1.06)}`
};
function motionRules(body) {
  const isNew = (name) => !body.includes(`@keyframes ${name}{`) && !body.includes(`.${name}{`);
  return Object.keys(RULES$1).filter((name) => new RegExp(`\\b${name}\\b`).test(body) && isNew(name)).map((name) => RULES$1[name]).join("");
}
Object.values(RULES$1).join("");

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

const WEB_DEPENDENCY = /"(next|react|vue|svelte|astro|nuxt|vite|@remix-run\/[a-z-]+)"\s*:/;
const GAME_WORD = /\b(game|oyun|oyunu|unity|godot|gameplay)\b/gi;
const GAME_MENTIONS = 3;
const GAME_DENSITY = 1 / 1000;
const README = "README.md";
const WRITING = /\.(md|mdx|txt|docx?|pdf|pptx?|xlsx?|csv|canvas)$/i;
const CODE = /\.(ts|tsx|js|jsx|py|go|rs|swift|dart|kt|java|cs|c|cpp|rb|sh|html)$/i;
const RULES = [
  ["claude", /^\.claude-plugin$/],
  ["game", /^(project\.godot|.+\.uproject|ProjectSettings|.+\.unity)$/],
  ["mobile", /^(pubspec\.yaml|.+\.xcodeproj|.+\.xcworkspace|android|ios)$/],
  ["web", /^((next|vite|astro|nuxt|svelte|tailwind)\.config\.[a-z]+|wrangler\.(toml|jsonc?)|supabase)$/],
  ["tool", /^(package\.json|Cargo\.toml|go\.mod|pyproject\.toml|requirements\.txt|setup\.py|Package\.swift|.+\.slnx?|Makefile|bin|src)$/]
];
const isAboutGame = (readme) => {
  const mentions = (readme.match(GAME_WORD) ?? []).length;
  return mentions >= GAME_MENTIONS && mentions / readme.length >= GAME_DENSITY;
};
function projectKindOf(names, { packageText = "", readmeText = "" } = {}) {
  const isLaid = (rule) => names.some((name) => rule.test(name));
  const found = RULES.find(([, rule]) => isLaid(rule))?.[0];
  if (found !== "tool" && found !== undefined)
    return found;
  if (names.includes("game") && names.includes("assets"))
    return "game";
  if (isAboutGame(readmeText))
    return "game";
  if (WEB_DEPENDENCY.test(packageText))
    return "web";
  if (found === "tool")
    return "tool";
  const shown = names.filter((name) => !name.startsWith("."));
  const writing = shown.filter((name) => WRITING.test(name)).length;
  if (writing > 0 && writing * 2 >= shown.length)
    return "writing";
  if (names.includes("index.html"))
    return "web";
  if (names.some((name) => CODE.test(name)))
    return "tool";
  return writing > 0 ? "writing" : "other";
}
const baseOf = (path) => path.split(/[\\/]+/).filter(Boolean).pop() ?? path;
async function projectKinds(paths, shown, io) {
  const kinds = {};
  for (const path of paths) {
    const name = baseOf(path);
    if (!shown.has(name) || kinds[name] !== undefined)
      continue;
    const names = await io.list(path).then((entries) => entries.map((entry) => entry.name)).catch(() => []);
    const textOf = (file) => names.includes(file) ? io.read(`${path}/${file}`).catch(() => "") : Promise.resolve("");
    kinds[name] = projectKindOf(names, { packageText: await textOf("package.json"), readmeText: await textOf(README) });
  }
  return kinds;
}
const LANGUAGES = {
  ts: "TypeScript",
  tsx: "React",
  js: "JavaScript",
  jsx: "React",
  py: "Python",
  go: "Go",
  rs: "Rust",
  swift: "Swift",
  dart: "Dart",
  kt: "Kotlin",
  java: "Java",
  cs: "C#",
  c: "C",
  cpp: "C++",
  rb: "Ruby",
  vue: "Vue",
  svelte: "Svelte",
  html: "HTML",
  gd: "GDScript",
  sql: "SQL",
  php: "PHP"
};
function fileKindOf(name) {
  const lower = name.toLowerCase();
  const extension = lower.includes(".") ? lower.split(".").pop() : "";
  const look = (kind) => ({ kind, language: null });
  if (/(^|[._-])(test|spec)([._-]|$)/.test(lower) || lower.startsWith("test_"))
    return look("test");
  if (/^(claude|agents|skill|memory|gemini)\.md$/.test(lower))
    return look("agent");
  if (/^(md|mdx|txt|rst|pdf|docx?)$/.test(extension))
    return look("doc");
  if (/^(css|scss|sass|less)$/.test(extension))
    return look("style");
  if (/^(csv|tsv|xlsx?|parquet|ipynb)$/.test(extension))
    return look("data");
  if (/^(sh|zsh|bash|ps1|bat)$/.test(extension))
    return look("script");
  if (/^(json|jsonc|ya?ml|toml|ini|lock|env|plist|xml)$/.test(extension) || lower.startsWith(".") || /^(dockerfile|makefile)$/.test(lower))
    return look("config");
  return { kind: "code", language: LANGUAGES[extension] ?? null };
}

const NIGHT_END_HOUR = 5;
const DAY_MS$1 = 86400000;
const PAD$1 = 2;
const NOVEL_TOKENS = 130000;
const SCRATCH = /^(\/private)?\/tmp\/|\/scratchpad\//;
const AGENT_TOOLS = new Set(["Agent", "Task"]);
const LIMITS = { commander: 0.25, owl: 0.3, marathoner: 25, director: 0.1, sprinter: 3 };
const pad$1 = (value) => String(value).padStart(PAD$1, "0");
function dayKey(ms) {
  const at = new Date(ms);
  return `${at.getFullYear()}-${pad$1(at.getMonth() + 1)}-${pad$1(at.getDate())}`;
}
function hourMs(key) {
  return Date.parse(`${key}:00:00Z`);
}
function topOf(table) {
  let top = null;
  for (const [name, count] of Object.entries(table))
    if (top === null || count > top.count)
      top = { name, count };
  return top;
}
const baseName = (path) => path.split(/[\\/]+/).filter(Boolean).pop() ?? path;
const foldName = (name) => name.normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
function projectNamer(places) {
  const best = new Map;
  for (const [path, count] of Object.entries(places)) {
    const name = baseName(path);
    const held = best.get(foldName(name));
    if (held === undefined || count > held.count)
      best.set(foldName(name), { name, count });
  }
  return (path) => best.get(foldName(baseName(path)))?.name ?? baseName(path);
}
function longestStreak(days) {
  const sorted = days.map((day) => Date.parse(`${day}T12:00:00Z`)).sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  let last = Number.NaN;
  for (const ms of sorted) {
    run = Math.round((ms - last) / DAY_MS$1) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    last = ms;
  }
  return best;
}
function personaOf(facts) {
  if (facts.nightShare >= LIMITS.owl)
    return "owl";
  if (facts.agentCalls / Math.max(1, facts.prompts) >= LIMITS.commander)
    return "commander";
  if (facts.stops / Math.max(1, facts.prompts) >= LIMITS.director)
    return "director";
  if (facts.average >= LIMITS.marathoner)
    return "marathoner";
  if (facts.average <= LIMITS.sprinter)
    return "sprinter";
  return "builder";
}
function clocked(promptsByHour) {
  const days = {};
  const hours = Array.from({ length: 24 }, () => 0);
  let night = 0;
  for (const [key, count] of Object.entries(promptsByHour)) {
    const ms = hourMs(key);
    if (Number.isNaN(ms))
      continue;
    const day = dayKey(ms);
    const hour = new Date(ms).getHours();
    days[day] = (days[day] ?? 0) + count;
    hours[hour] = (hours[hour] ?? 0) + count;
    if (hour < NIGHT_END_HOUR)
      night += count;
  }
  return { days, hours, night };
}
const AGENT_ROWS = 6;
const TOP_ROWS = 5;
const MONDAY_FIRST = 6;
const topRows = (table, name = (key) => key) => {
  const merged = {};
  for (const [key, count] of Object.entries(table))
    merged[name(key)] = (merged[name(key)] ?? 0) + count;
  return Object.entries(merged).map(([key, count]) => ({ name: key, count })).sort((a, b) => b.count - a.count).slice(0, TOP_ROWS);
};
function weekdaysOf(days) {
  const week = Array.from({ length: 7 }, () => 0);
  for (const [day, count] of Object.entries(days)) {
    const place = (new Date(`${day}T12:00:00Z`).getUTCDay() + MONDAY_FIRST) % 7;
    week[place] = (week[place] ?? 0) + count;
  }
  return week;
}
function modelLabel(id) {
  const parts = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2})(?!\d))?(?:-\d{8})?/.exec(id);
  if (parts === null)
    return id;
  const family = parts[1] ?? "";
  return `${family.charAt(0).toUpperCase()}${family.slice(1)} ${parts[2]}${parts[3] === undefined ? "" : `.${parts[3]}`}`;
}
function agentRows$1(raw) {
  return [...raw.agents].sort((a, b) => b.tools - a.tools || b.runs - a.runs).slice(0, AGENT_ROWS);
}
function topIn(rows, month) {
  let top = null;
  for (const row of rows)
    if (row.month === month && (top === null || row.count > top.count))
      top = row;
  return top?.name ?? null;
}
function monthsOf(raw) {
  const months = [...new Set([...raw.monthProjects, ...raw.monthAgents].map((row) => row.month))].sort();
  const nameOf = projectNamer(raw.places);
  return months.map((month) => {
    const project = topIn(raw.monthProjects, month);
    const inMonth = (rows) => sumOf(rows.filter((row) => row.month === month).map((row) => row.count));
    return { month, prompts: inMonth(raw.monthProjects), runs: inMonth(raw.monthAgents), project: project === null ? null : nameOf(project), agent: topIn(raw.monthAgents, month) };
  });
}
const sumOf = (values) => values.reduce((sum, value) => sum + value, 0);
function wrappedOf(raw, spec) {
  const { days, hours, night } = clocked(raw.promptsByHour);
  const prompts = sumOf(Object.values(days));
  if (prompts === 0)
    return null;
  const dayNames = Object.keys(days).sort();
  const sessions = raw.chats.length;
  const agentCalls = sumOf(Object.entries(raw.tools).filter(([name]) => AGENT_TOOLS.has(name)).map(([, count]) => count));
  const nightShare = night / prompts;
  const peak = Math.max(...hours);
  const files = topRows(Object.fromEntries(Object.entries(raw.files).filter(([path]) => !SCRATCH.test(path))), baseName);
  return {
    ...spec,
    firstDay: dayNames[0],
    lastDay: dayNames[dayNames.length - 1],
    prompts,
    sessions,
    replies: sumOf(Object.values(raw.repliesByHour)),
    outputTokens: raw.outputTokens,
    activeDays: dayNames.length,
    streak: longestStreak(dayNames),
    busiestDay: topOf(days),
    topHour: hours.indexOf(peak),
    nightShare,
    stops: raw.stops,
    rightCount: raw.rightCount,
    toolCalls: sumOf(Object.values(raw.tools)),
    agentCalls,
    topTool: topOf(raw.tools),
    topProject: topRows(raw.places, projectNamer(raw.places))[0] ?? null,
    longestChat: Math.max(0, ...raw.chats),
    linesAdded: raw.linesAdded,
    costUsd: raw.costUsd,
    days,
    hours,
    weekdays: weekdaysOf(days),
    projects: topRows(raw.places, projectNamer(raw.places)),
    tools: topRows(raw.tools),
    files,
    topFile: files[0] ?? null,
    models: topRows(raw.models, modelLabel),
    modelReplies: sumOf(Object.values(raw.models)),
    agentRuns: sumOf(raw.agents.map((agent) => agent.runs)),
    agentTools: sumOf(raw.agents.map((agent) => agent.tools)),
    agentTokens: sumOf(raw.agents.map((agent) => agent.tokens)),
    agents: agentRows$1(raw),
    hardest: raw.hardest,
    months: monthsOf(raw),
    projectKinds: {},
    persona: personaOf({ prompts, agentCalls, nightShare, average: prompts / Math.max(1, sessions), stops: raw.stops })
  };
}
function isWrapped(value) {
  const w = value;
  return typeof w === "object" && w !== null && typeof w.year === "number" && typeof w.prompts === "number" && typeof w.persona === "string" && typeof w.days === "object" && w.days !== null && Array.isArray(w.agents) && Array.isArray(w.months) && Array.isArray(w.projects) && Array.isArray(w.hours) && Array.isArray(w.models) && typeof w.projectKinds === "object" && w.projectKinds !== null;
}

const FAMILIES = ["fable", "mythos", "opus", "sonnet", "haiku"];
const familyOf = (model) => FAMILIES.find((family) => (model ?? "").toLowerCase().includes(family));
const toned = (hex, amount) => {
  const to = amount > 0 ? 255 : 0;
  const part = (at) => {
    const value = Number.parseInt(hex.slice(at, at + 2), 16);
    return Math.round(value + (to - value) * Math.abs(amount)).toString(16).padStart(2, "0");
  };
  return /^#[0-9a-f]{6}$/i.test(hex) ? `#${part(1)}${part(3)}${part(5)}` : hex;
};
const tonesOf = (shell) => ({ c: shell, hi: toned(shell, 0.24), lo: toned(shell, -0.26) });
function core(f, { c, hi, lo }) {
  f([8, 10, 14, 1], hi);
  f([7, 11, 16, 10], c);
  f([8, 21, 14, 1], lo);
}
function eyes(f, at) {
  if (at.face)
    return at.face.forEach((box) => f(box, INK));
  const isWide = at.kind === "wide";
  const y = at.kind === "tall" ? 11 : 12;
  const h = at.kind === "tall" ? 3 : 2;
  const left = isWide ? 8 : 9;
  const right = isWide ? 20 : 19;
  f([left, y, 2, h], INK);
  f([left, y, at.lid, 1], at.glint);
  if (at.kind === "wink")
    return f([19, 13, 2, 1], INK);
  f([right, y, 2, h], INK);
  f([right, y, at.lid, 1], at.glint);
}
function legs(f, c) {
  const pairs = [[7, "la"], [17, "la"], [11, "lb"], [21, "lb"]];
  for (const [x, cls] of pairs)
    f([x, 22, 2, 4], c, cls);
}
function holding(f, arm, rows, map) {
  stamp(f, { x: 23, y: 12 + (arm.front ?? 0), rows, map, ...arm.cls === undefined ? {} : { cls: arm.cls } });
}
const PINCER = ["h.hh..", "c..cc.", "c..cc.", "ccccc.", ".cccc.", "..cccc", "..cccc"];
const HOLDER = ["..h.h", "..c.c", ".cccc", "cccc.", "cccc."];
const BACK$2 = "bk";
const BODIES = {
  fable: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo };
    stamp(f, { x: 1, y: 10, rows: PINCER, map, cls: BACK$2 });
    holding(f, arm, HOLDER, map);
    core(f, tones);
    legs(f, tones.c);
  },
  mythos: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, a: AMBER.m };
    stamp(f, { x: 0, y: 5, rows: [".....aa", "....aac", "......c", "...aacc", "..aaacc", ".....cc", "..aaacc", ".aaaacc", ".....cc"], map, cls: BACK$2 });
    stamp(f, { x: 0, y: 14, rows: ["a......", "aa.....", "cc.....", "cc.....", "ccc....", ".cccccc", "..lllll"], map, cls: BACK$2 });
    holding(f, arm, [".....", "...h.", ".cccc", "cccc.", ".cc.."], map);
    core(f, tones);
    legs(f, tones.c);
  },
  opus: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, k: toned(tones.c, -0.6) };
    stamp(f, { x: 0, y: 15, rows: ["c......", "cc.....", "cchkhkh", "ccckckc", "ccckckc", "ccckckc", "cc.....", "c......"], map, cls: BACK$2 });
    stamp(f, { x: 0, y: 3, rows: ["c......", ".c.....", "..c....", "c..c...", ".c..c..", "..c..c.", "...c.c."], map, cls: BACK$2 });
    stamp(f, { x: 0, y: 8, rows: [".hh.h..", "ccc.cc.", "ccc.cc.", "cccccc.", ".ccccc.", "...ccc."], map, cls: BACK$2 });
    holding(f, arm, HOLDER, map);
    core(f, tones);
    legs(f, tones.c);
  },
  sonnet: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, s: "#EBD9B4", t: "#F6EAD0", b: WOOD.m, d: "#CDB78C" };
    const shell = ["..tttt..", ".ssssss.", "ssbbbbss", "sbssssbs", "sbsbbsbs", "sbsbssbs", "sbsbbbbs", "sbssssss", "ssbbbbbs", ".ssssss.", "..dddd.."];
    stamp(f, { x: 0, y: 7, rows: shell, map, cls: BACK$2 });
    stamp(f, { x: 3, y: 18, rows: ["ccc.", "ccc.", ".cc."], map, cls: BACK$2 });
    holding(f, arm, [".....", "..hh.", "cccc.", "cccc.", ".cc.."], map);
    core(f, tones);
    legs(f, tones.c);
  },
  haiku: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, w: WHITE };
    stamp(f, { x: 0, y: 5, rows: ["www....", "www....", ".ww....", ".ccl...", "..ccc..", "...clc.", "....ccc", "....ccc", ".....cc", "......c"], map, cls: BACK$2 });
    holding(f, arm, [".....", ".....", "ccc..", "ccc..", "....."], map);
    core(f, tones);
    const slim = [[8, "la"], [12, "lb"], [16, "la"], [20, "lb"]];
    for (const [x, cls] of slim)
      f([x, 22, 2, 3], tones.lo, cls);
  }
};
function creature(f, arm, look) {
  BODIES[look.kind](f, arm, tonesOf(look.shell));
  eyes(f, { kind: look.eyes, face: arm.face ?? look.face, ...look.kind === "mythos" ? { glint: AMBER.m, lid: 2 } : { glint: WHITE, lid: 1 } });
}

const INK = "#1F1E1D";
const stamp = (f, { x, y, rows, map, cls }) => rows.forEach((row, dy) => {
  for (const run of row.matchAll(/(.)\1*/g)) {
    const c = map[run[0][0] ?? ""];
    if (c)
      f([x + (run.index ?? 0), y + dy, run[0].length, 1], c, cls);
  }
});
const TIDE = { m: "#7FB6E8", d: "#23629C" };
const AMBER = { m: "#E9B949", d: "#7F5800" };
const FLARE = { m: "#F2727F", d: "#B32336" };
const WHITE = "#F4F3EE";
const EDGE = "#B4B2A6";
const WOOD = { m: "#B07A45", d: "#6E4421" };
const eyesOf = (f, kind) => {
  const isWide = kind === "wide";
  const isTall = kind === "tall";
  const y = isTall ? 11 : 12;
  const h = isTall ? 3 : 2;
  f([isWide ? 8 : 9, y, 2, h], INK);
  if (kind === "wink")
    f([19, 13, 2, 1], INK);
  else
    f([isWide ? 20 : 19, y, 2, h], INK);
};
const crabBody = (f, arm, look) => {
  if (look.kind !== undefined)
    return creature(f, arm, { ...look, kind: look.kind });
  const c = look.shell;
  f([7, 10, 16, 12], c);
  f([3, 14, 4, 4], c);
  f([23, 14 + (arm.front ?? 0), 4, 4], c, arm.cls);
  const face = arm.face ?? look.face;
  if (face)
    face.forEach((box) => f(box, INK));
  else
    eyesOf(f, look.eyes);
  f([7, 22, 2, 4], c, "la");
  f([17, 22, 2, 4], c, "la");
  f([11, 22, 2, 4], c, "lb");
  f([21, 22, 2, 4], c, "lb");
};

const SHELLS = ["#D97757", "#4FA3C7", "#6BB26F", "#B07CC6", "#E07A9A", "#7C93B8", "#4DB6A0", "#B8977A"];
const EYES = ["dot", "tall", "wide", "wink"];
const NAMES = ["Pip", "Mako", "Nori", "Kiko", "Kelp", "Fenn", "Coral", "Rio", "Zuzu", "Moss", "Dune", "Juno", "Otto", "Lumi", "Skip", "Nemo"];
const TIER_COLOR = { fable: "#7F77DD", heavy: "#D85A30", careful: "#BA7517", medium: "#378ADD", light: "#1D9E75", other: "#888780" };
const colorOf = (tier) => TIER_COLOR[tier] ?? "#888780";
const lookAt = (slot) => ({
  shell: SHELLS[slot % SHELLS.length] ?? "#D97757",
  eyes: EYES[Math.floor(slot / SHELLS.length) % EYES.length] ?? "dot",
  name: NAMES[slot % NAMES.length] ?? "Pip"
});
const BY_RANK = ["careful", "medium", "heavy", "light", "fable", "other"];
function costumeFor(type, rank) {
  const bare = type.replace(/^[^:]*:/, "");
  if (bare === "Explore")
    return "explore";
  const tier = bare.replace(/^savvy-/, "").toLowerCase();
  if (bare.startsWith("savvy-") && Object.hasOwn(COSTUMES, tier))
    return tier;
  return BY_RANK[rank % BY_RANK.length] ?? "other";
}
const COSTUMES = {
  fable: (f, t, look) => {
    crabBody(f, {}, look);
    f([6, 7, 18, 1], "#E6E8EE");
    f([5, 8, 1, 14], "#E6E8EE");
    f([24, 8, 1, 14], "#E6E8EE");
    f([6, 22, 18, 1], "#C9CCD2");
    f([6, 8, 18, 14], "rgba(169,214,245,.32)");
    f([8, 9, 2, 1], "#fff");
    f([8, 10, 1, 2], "#fff");
    f([14, 4, 2, 3], "#C9CCD2");
    f([14, 2, 2, 2], t, "ant");
    f([13, 18, 4, 2], t);
    f([27, 3, 1, 3], "#F5C542", "star");
    f([26, 4, 3, 1], "#F5C542", "star");
  },
  heavy: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp(f, { x: 6, y: 3, rows: ["......bbbbbb......", "....bbcbbcbbbb....", "...bbbbbbbbbbbb...", "..bcbbcbbcbbcbbb..", ".bbbbbbbbbbbbbbbb.", "dddddddddddddddddd"], map: { b: "#7A4A26", c: "#A0703F", d: "#5A3519" } });
    f([6, 9, 18, 1], t);
    stamp(f, { x: 23, y: 1, rows: [".kkk.", "k...k", "k...k", "k...k", ".kkk."], map: { k: "#3A3A3C" }, cls: "it" });
    f([24, 2, 3, 3], "rgba(169,214,245,.7)", "it");
    f([25, 6, 1, 4], "#7A4A26", "it");
    f([24, 2, 1, 1], "#fff", "gl");
  },
  careful: (f, t, look) => {
    crabBody(f, {}, look);
    stamp(f, { x: 6, y: 4, rows: [".....yyyyyyyy.....", "...yyyyyhhyyyyy...", "..yyyyyyhhyyyyyy..", "..yyyyyyhhyyyyyy..", ".yyyyyyyhhyyyyyyy.", "dddddddddddddddddd"], map: { y: "#F5C542", h: "#FBE08A", d: "#C99A1E" } });
    f([13, 5, 4, 2], t);
    stamp(f, { x: 0, y: 10, rows: [".s.s", "sss.", ".s..", ".s.."], map: { s: "#8E929A" }, cls: "it" });
  },
  medium: (f, t, look) => {
    crabBody(f, { front: -4, cls: "pan" }, look);
    stamp(f, { x: 6, y: 0, rows: ["........lll.......", ".......lllll......", ".wwwwgwwwwwwgwwwww", "wwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwww", "wwwwwgwwwwwggwwwww", ".wwwwgwwwwwggwwwww", ".dddbbbbbbbbbbbbb.", ".dddbbbbbbbbbbbbb.", ".dddbbbbbbbbbbbbb."], map: { w: "#F4F3EE", l: "#F7F6F2", g: "#D2D1C8", b: t, d: "#B45F43" } });
    f([22, 8, 7, 2], "#4A4A48", "pan");
    f([26, 10, 1, 1], "#4A4A48", "pan");
    f([24, 7, 3, 1], "#F5B731", "egg");
  },
  light: (f, t, look) => {
    crabBody(f, { front: -4 }, look);
    stamp(f, { x: 6, y: 5, rows: ["....rrrrrrrrrr....", "..rrrrrrwwrrrrrr..", ".rrrrrrrwwrrrrrrr.", ".rrrrrrrwwrrrrrrr.", ".rrrrrrrwwrrrrrrr.", ".kkkkkkkkkkkkkkkkr"], map: { r: t, w: "#F8F6F1", k: INK } });
    f([25, 1, 1, 9], "#8E929A");
    stamp(f, { x: 26, y: 1, rows: ["wkwk", "kwkw", "wkwk"], map: { w: "#F8F6F1", k: INK }, cls: "flag" });
  },
  explore: (f, _t, look) => {
    crabBody(f, {}, look);
    stamp(f, { x: 5, y: 3, rows: [".kk..............kk.", ".kkk....kkkk....kkk.", "..kkkkkkkwwkkkkkkk..", "..kkkkkkkkkkkkkkkk..", ".gggggggggggggggggg."], map: { k: "#55514C", w: "#F8F6F1", g: "#F5C542" } });
    f([7, 11, 11, 1], INK);
    f([18, 11, 4, 3], INK);
    f([27, 6, 1, 9], "#C9CCD2", "it");
    f([26, 15, 3, 1], "#7A4A26", "it");
  },
  other: (f, t, look) => {
    crabBody(f, { front: -4 }, look);
    stamp(f, { x: 7, y: 2, rows: [".......ww.......", "......wwww......", "....mmmmmmmm....", "..mmdmmdmmdmmd..", ".mmdmmdmmdmmdmm.", "mmdmmdmmdmmdmmdm", "mmmmmmmmmmmmmmmm", "cccccccccccccccc", "eeeeeeeeeeeeeeee"], map: { m: FLARE.m, d: FLARE.d, w: WHITE, c: WHITE, e: EDGE } });
    stamp(f, { x: 7, y: 14, rows: [".ss..........ss.", ".ss..........ss.", "..ss........ss..", "...dddddddddd...", "...dllttllld...", "dddddddddddddddd", "dddddddddddddddd", "llllllllllllllll"], map: { s: TIDE.d, d: TIDE.d, l: TIDE.m, t } });
    stamp(f, { x: 23, y: 4, rows: [".kkkk.", "ekkkke", "wwwwee", "wkkw.e", "wwwwee", "eeee.."], map: { k: "#6B3E1F", w: WHITE, e: EDGE } });
  }
};
const CELL_ROW = 'shape-rendering="crispEdges"';
function crab(x, y, o) {
  const groups = { bd: [], la: [], lb: [] };
  const f = ([cx, cy, w, h], c, cls = "bd") => {
    const name = cls === "la" || cls === "lb" ? cls : "bd";
    groups[name]?.push(`<rect x="${cx}" y="${cy}" width="${w}" height="${h}" fill="${c}"/>`);
  };
  const draw = COSTUMES[o.costume] ?? COSTUMES.other;
  draw?.(f, colorOf(o.costume), o.look);
  const isOdd = (o.step ?? 0) % 2 === 1;
  const shift = (cls, by) => `<g transform="translate(0 ${by})">${(groups[cls] ?? []).join("")}</g>`;
  return `<g transform="translate(${x} ${y}) scale(${o.scale})" ${CELL_ROW}>${shift("bd", isOdd ? 1 : 0)}${shift("la", isOdd ? -1 : 0)}${shift("lb", isOdd ? 0 : -1)}</g>`;
}

const CHARS = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~" + "çğıİöşüÇĞÖŞÜâîû·…—–≈−×’“”‘€₺°→←↑↓✓✕•";
new Map([...CHARS].map((char, i) => [char, i]));

let current = "en";
const langOf = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang(value) {
  current = langOf(value);
  return current;
}
const lang = () => current;
const pick = (table) => table[current];

const DECIMALS = 100;
const num = (value) => String(Math.round(value * DECIMALS) / DECIMALS);
const NOT_XML = /[\x00-\x08\x0B\x0C\x0E-\x1F]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
const escapeXml = (text) => text.replace(NOT_XML, "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
const SCHEME = ":root{color-scheme:light dark}";
function toPic(part) {
  const { width, height } = part;
  const source = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"`,
    ` role="img" aria-label="${escapeXml(part.alt)}"><style>${SCHEME}${svgStyle(part.body)}</style>${part.body}</svg>`
  ].join("");
  return { source, width, height, alt: part.alt };
}
const rectEl = (r, extra = "") => `<rect x="${num(r.x)}" y="${num(r.y)}" width="${num(Math.max(0, r.width))}" height="${num(r.height)}"${r.radius ? ` rx="${num(r.radius)}"` : ""} class="f-${r.paint}${r.className ? ` ${r.className}` : ""}"${extra}/>`;

const W = 540;
const H = 960;
const PAD = 40;
const INNER = W - 2 * PAD;
const SETTLED = 100;
const C$1 = { ink: "#16140F", clay: "#E2653A", violet: "#4B2FD6", moss: "#0E6B4A", sky: "#1677C9", amber: "#F5B81F", rose: "#E8467C", cream: "#F4EEDF", white: "#FFFFFF" };
const DISPLAY = "Arial Black,Arial,sans-serif";
const BODY = "Helvetica Neue,Helvetica,Arial,sans-serif";
const DISPLAY_EM = 0.74;
const BODY_EM = 0.54;
function txt(text, o) {
  const face = o.isDisplay === true ? DISPLAY : BODY;
  const bold = o.isBold === true ? ` stroke="${o.fill}" stroke-width="${(o.size * 0.022).toFixed(2)}"` : "";
  const opacity = o.opacity === undefined ? "" : ` fill-opacity="${o.opacity}"`;
  return `<text x="${o.x.toFixed(1)}" y="${o.y.toFixed(1)}" font-family="${face}" font-size="${o.size.toFixed(1)}" fill="${o.fill}"${opacity}${bold} text-anchor="${o.anchor ?? "start"}">${escapeXml(text)}</text>`;
}
const fitSize = (text, max, room) => Math.min(max, room / Math.max(1, [...text].length * DISPLAY_EM));
function fitBody(text, size, room) {
  const most = Math.floor(room / (size * BODY_EM));
  return [...text].length <= most ? text : `${[...text].slice(0, Math.max(1, most - 1)).join("")}…`;
}
function wrapBody(text, o) {
  const most = Math.floor(o.room / (o.size * BODY_EM));
  const out = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line !== "" && [...`${line} ${word}`].length > most) {
      out.push(line);
      line = word;
    } else
      line = line === "" ? word : `${line} ${word}`;
  }
  out.push(line);
  return [...out.slice(0, o.lines - 1), fitBody(out.slice(o.lines - 1).join(" "), o.size, o.room)].filter((part) => part !== "");
}
const BEAT_S = 0.5;
const pulse = (t) => t >= SETTLED ? 0 : Math.exp(-(t % BEAT_S / BEAT_S) * 5);
const sheet = (fill) => `<defs><radialGradient id="lit" cx="0.15" cy="0.08" r="1.1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.16"/><stop offset="0.55" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity="0.2"/></radialGradient></defs><rect width="${W}" height="${H}" fill="${fill}"/><rect width="${W}" height="${H}" fill="url(#lit)"/>`;
function dust(t, fill, count = 18) {
  const time = t >= SETTLED ? 0 : t;
  let body = "";
  for (let index = 0;index < count; index += 1) {
    const size = 6 + index % 3 * 5;
    const y = H - (index * 173.1 + time * (16 + index % 5 * 9)) % (H + size);
    body += `<rect x="${(index * 97.3 % W).toFixed(1)}" y="${y.toFixed(1)}" width="${size}" height="${size}" rx="1.5" fill="${fill}" fill-opacity="${(0.07 + index % 4 * 0.03).toFixed(2)}"/>`;
  }
  return body;
}
const POP_S = 0.5;
const BACK$1 = 1.70158;
function pop(body, t, o) {
  const raw = clamp((t - o.start) / POP_S);
  const scale = 0.6 + 0.4 * (1 + (BACK$1 + 1) * (raw - 1) ** 3 + BACK$1 * (raw - 1) ** 2);
  return `<g opacity="${clamp(raw * 3).toFixed(3)}" transform="translate(${o.x} ${o.y}) scale(${scale.toFixed(4)}) translate(${-o.x} ${-o.y})">${body}</g>`;
}
const BURST = { count: 36, fall: 520, life: 2.4 };
function burst(t, o) {
  const age = t - o.start;
  if (age < 0 || age > BURST.life)
    return "";
  const paints = [C$1.amber, C$1.rose, C$1.cream, C$1.sky, C$1.violet];
  let body = "";
  for (let index = 0;index < BURST.count; index += 1) {
    const turn = index * 2.399;
    const speed = 240 + index % 7 * 70;
    const x = o.x + Math.cos(turn) * speed * age;
    const y = o.y + Math.sin(turn) * speed * age + BURST.fall * age * age;
    body += `<rect x="-7" y="-7" width="14" height="14" rx="2" fill="${paints[index % paints.length]}" fill-opacity="${clamp(1 - age / BURST.life).toFixed(2)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((age * 300 + index * 40) % 360).toFixed(0)})"/>`;
  }
  return body;
}
const circle = (x, y, r, fill, opacity = 1) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${Math.max(0, r).toFixed(1)}" fill="${fill}" fill-opacity="${opacity}"/>`;
const box = (o) => `<rect x="${o.x.toFixed(1)}" y="${o.y.toFixed(1)}" width="${Math.max(0, o.w).toFixed(1)}" height="${Math.max(0, o.h).toFixed(1)}" rx="${o.r ?? 0}" fill="${o.fill}" fill-opacity="${o.opacity ?? 1}"/>`;
function rise(body, amount) {
  return `<g opacity="${amount.toFixed(3)}" transform="translate(0 ${((1 - amount) * 34).toFixed(2)})">${body}</g>`;
}
const GLYPHS = {
  "0": [".XXX.", "X...X", "X..XX", "X.X.X", "XX..X", "X...X", ".XXX."],
  "1": ["..X..", ".XX..", "..X..", "..X..", "..X..", "..X..", ".XXX."],
  "2": [".XXX.", "X...X", "....X", "...X.", "..X..", ".X...", "XXXXX"],
  "3": ["XXXX.", "....X", "....X", ".XXX.", "....X", "....X", "XXXX."],
  "4": ["...X.", "..XX.", ".X.X.", "X..X.", "XXXXX", "...X.", "...X."],
  "5": ["XXXXX", "X....", "XXXX.", "....X", "....X", "X...X", ".XXX."],
  "6": [".XXX.", "X....", "X....", "XXXX.", "X...X", "X...X", ".XXX."],
  "7": ["XXXXX", "....X", "...X.", "..X..", "..X..", "..X..", "..X.."],
  "8": [".XXX.", "X...X", "X...X", ".XXX.", "X...X", "X...X", ".XXX."],
  "9": [".XXX.", "X...X", "X...X", ".XXXX", "....X", "....X", ".XXX."],
  ".": [".", ".", ".", ".", ".", ".", "X"],
  k: ["X....", "X....", "X..X.", "X.X..", "XX...", "X.X..", "X..X."],
  K: ["X...X", "X..X.", "X.X..", "XX...", "X.X..", "X..X.", "X...X"],
  M: ["X...X", "XX.XX", "X.X.X", "X.X.X", "X...X", "X...X", "X...X"],
  m: [".....", ".....", "XX.X.", "X.X.X", "X.X.X", "X.X.X", "X.X.X"],
  o: [".....", ".....", ".XXX.", "X...X", "X...X", "X...X", ".XXX."],
  d: ["....X", "....X", ".XXXX", "X...X", "X...X", "X...X", ".XXXX"],
  z: [".....", ".....", "XXXXX", "...X.", "..X..", ".X...", "XXXXX"],
  O: [".XXX.", "X...X", "X...X", "X...X", "X...X", "X...X", ".XXX."],
  D: ["XXXX.", "X...X", "X...X", "X...X", "X...X", "X...X", "XXXX."],
  Z: ["XXXXX", "....X", "...X.", "..X..", ".X...", "X....", "XXXXX"],
  C: [".XXXX", "X....", "X....", "X....", "X....", "X....", ".XXXX"],
  L: ["X....", "X....", "X....", "X....", "X....", "X....", "XXXXX"],
  A: [".XXX.", "X...X", "X...X", "XXXXX", "X...X", "X...X", "X...X"],
  U: ["X...X", "X...X", "X...X", "X...X", "X...X", "X...X", ".XXX."],
  E: ["XXXXX", "X....", "X....", "XXXX.", "X....", "X....", "XXXXX"],
  x: [".....", ".....", "X...X", ".X.X.", "..X..", ".X.X.", "X...X"],
  " ": ["...", "...", "...", "...", "...", "...", "..."]
};
const GLYPH_GAP = 1;
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
function ease(t, start, span = 0.45) {
  const raw = clamp((t - start) / span);
  return 1 - (1 - raw) ** 3;
}
const glyphOf = (char) => GLYPHS[char] ?? GLYPHS[" "] ?? [];
function pixelWidth(text, cell) {
  const columns = [...text].reduce((sum, char) => sum + (glyphOf(char)[0]?.length ?? 0) + GLYPH_GAP, -GLYPH_GAP);
  return Math.max(0, columns) * cell;
}
function pixelText(text, o) {
  const size = o.cell * 0.88;
  let x = o.isCentered ? o.x - pixelWidth(text, o.cell) / 2 : o.x;
  let body = "";
  for (const char of text) {
    const glyph = glyphOf(char);
    glyph.forEach((row, rowAt) => {
      [...row].forEach((mark, columnAt) => {
        if (mark === "X")
          body += rectEl({ x: x + columnAt * o.cell, y: o.y + rowAt * o.cell, width: size, height: size, radius: o.cell * 0.18, paint: o.paint });
      });
    });
    x += ((glyph[0]?.length ?? 0) + GLYPH_GAP) * o.cell;
  }
  return body;
}
function agentCrab(agent, rank, o) {
  const look = { ...lookAt(rank), kind: familyOf(agent?.model) };
  return crab(o.x, o.y, { costume: costumeFor(agent?.type ?? "agent", rank), look, scale: o.scale, step: o.step });
}

const THOUSAND = 1000;
const MILLION = 1e6;
const tenths = (value) => value.toFixed(1).replace(/\.0$/, "").replace(".", lang() === "tr" ? "," : ".");
function compact(value) {
  if (value >= MILLION - THOUSAND / 2)
    return `${tenths(value / MILLION)}M`;
  if (value >= 10 * THOUSAND)
    return `${Math.round(value / THOUSAND)}k`;
  if (value >= THOUSAND)
    return `${tenths(value / THOUSAND)}k`;
  return String(Math.round(value));
}
const some = (value, one, other) => `${compact(value)} ${noun(value, one, other)}`;
const noun = (value, one, other) => Math.round(value) === 1 ? one : other;
const MONTHS$1 = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  tr: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"]
};
function shortDay(day) {
  const [, month, date] = day.split("-");
  const name = pick(MONTHS$1)[Number(month) - 1] ?? "";
  return pick({ en: `${name} ${Number(date)}`, tr: `${Number(date)} ${name}` });
}
const PERSONAS = {
  commander: {
    en: ["The Commander", "I rarely go alone. I send helper agents."],
    tr: ["Komutan", "Tek başıma gitmiyorum. Yardımcı ajan gönderiyorum."]
  },
  owl: {
    en: ["The Night Owl", "My best work starts after midnight."],
    tr: ["Gece Kuşu", "En iyi işlerim gece yarısından sonra başlıyor."]
  },
  marathoner: {
    en: ["The Marathoner", "I stay in one chat until it is done."],
    tr: ["Maratoncu", "Bir sohbete girince iş bitmeden çıkmıyorum."]
  },
  director: {
    en: ["The Director", "Cut. Again. My hand stays on the stop button."],
    tr: ["Yönetmen", "Kestik, baştan. Elim hep durdur düğmesinde."]
  },
  sprinter: {
    en: ["The Sprinter", "Ask, get it, close the chat. Next."],
    tr: ["Kısa Mesafeci", "Sor, al, sohbeti kapat. Sıradaki."]
  },
  builder: {
    en: ["The Builder", "Steady chats, steady work. Things get shipped."],
    tr: ["Yapıcı", "Düzenli sohbet, düzenli iş. Bir şeyler çıkıyor."]
  }
};
const personaName = (persona) => pick(PERSONAS[persona])[0];
const personaLine = (persona) => pick(PERSONAS[persona])[1];
const hourText = (hour) => `${String(hour).padStart(2, "0")}:00`;
const longMonths = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  tr: ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"]
};
const monthName = (month) => pick(longMonths)[Number(month.split("-")[1]) - 1] ?? month;
const dayText = (day) => {
  const [year, month, date] = day.split("-");
  return `${Number(date)} ${pick({ en: MONTHS$1.en, tr: longMonths.tr })[Number(month) - 1] ?? month} ${year}`;
};
const shortMonth = (month) => pick(MONTHS$1)[Number(month.split("-")[1]) - 1] ?? month;
const words = () => pick({
  en: {
    agentsTitle: "Helper agents",
    ownAgent: (nth) => nth === 1 ? "Your own agent" : `Your own agent ${nth}`,
    agentsLine: (runs, tools) => `${some(runs, "helper agent", "helper agents")}, ${some(tools, "tool call", "tool calls")}`,
    agentRun: (runs) => `${some(runs, "run", "runs")}`,
    agentMeta: (tools, tokens) => `${some(tools, "tool", "tools")} · ${some(tokens, "token", "tokens")}`,
    monthsTitle: "Month by month",
    monthMeta: (prompts, runs) => `${some(prompts, "prompt", "prompts")} · ${some(runs, "helper agent", "helper agents")}`,
    projectKind: (kind) => ({ claude: "Claude tool", game: "Game", mobile: "Mobile app", web: "Web app", tool: "Code tool", writing: "Research", other: "Project" })[kind],
    fileKind: ({ kind, language }) => language !== null ? `${language} file` : { test: "Test file", agent: "Agent instructions", doc: "Document", config: "Settings file", style: "Stylesheet", data: "Data file", script: "Shell script", code: "Code file" }[kind],
    filmMake: "Make the video",
    filmMaking: (made, total) => `Making the video: ${made}/${total} frames…`,
    filmReady: (path) => `Video saved: ${path}`,
    filmFailed: (reason) => `No video: ${reason}`,
    filmNoFfmpeg: "ffmpeg is needed (brew install ffmpeg); macOS draws the frames.",
    paneTitle: "Wrapped",
    pageTitle: "Wrapped",
    commandHelp: (canFilm) => `Your year with Claude Code: a card${canFilm ? " and a video" : " to share"}. /wrapped 2025 picks a year`,
    hubHint: "Your year with Claude Code on one card",
    hubDetail: (w) => `${w.year}: ${personaName(w.persona)}, ${some(w.prompts, "prompt", "prompts")}`,
    opened: "Wrapped pane opened.",
    busy: (year) => `Still reading ${year}: ask for another year when it is done.`,
    badYear: "Give a year like 2026, or nothing for this one.",
    reading: (year) => `Reading your ${year} transcripts…`,
    readingHint: "A few minutes at most on a big archive. You can keep working.",
    idle: "Nothing read yet.",
    empty: (year) => `No prompts from ${year} in the transcripts on this machine.`,
    emptyHint: "Claude Code removes old transcripts after 30 days unless cleanupPeriodDays in settings keeps them.",
    failed: "The transcripts could not be read",
    noRoot: "Their folder is not known yet: send a prompt, then try again.",
    title: (year) => `My ${year} with Claude Code`,
    range: (w) => `${shortDay(w.firstDay)} to ${shortDay(w.lastDay)}, from the transcripts on my machine`,
    prompts: (count) => noun(count, "prompt", "prompts"),
    sessions: (count) => noun(count, "chat", "chats"),
    activeDays: (count) => noun(count, "active day", "active days"),
    streak: "day streak",
    linesAdded: "lines added",
    apiValue: "at API prices",
    rightRow: "Claude said I was right",
    rightValue: (count) => `${some(count, "time", "times")}`,
    stopsRow: "I stopped Claude",
    stopsValue: (count) => `${some(count, "time", "times")}`,
    hourRow: "Busiest hour",
    hourValue: hourText,
    nightRow: "Prompts after midnight",
    percent: (value) => `${value}%`,
    toolRow: "Favorite tool",
    toolValue: (name, count) => `${name}, ${some(count, "time", "times")}`,
    novelsRow: "Claude wrote about",
    novelsValue: (count) => `${some(count, "novel", "novels")}`,
    fileRow: "Most-edited file",
    fileValue: (name, count) => `${name}, ${some(count, "edit", "edits")}`,
    projectRow: "Top project",
    projectValue: (name, count) => `${name}, ${some(count, "prompt", "prompts")}`,
    chatRow: "Longest chat",
    chatValue: (count) => `${some(count, "prompt", "prompts")}`,
    made: "made with MODZ",
    names: "Real names",
    namesOn: "shown",
    namesOff: "hidden",
    readAgain: "Read again",
    readAt: (when) => `Read on ${when}.`
  },
  tr: {
    agentsTitle: "Yardımcı ajanlar",
    ownAgent: (nth) => nth === 1 ? "Kendi ajanın" : `Kendi ajanın ${nth}`,
    agentsLine: (runs, tools) => `${compact(runs)} yardımcı ajan, ${compact(tools)} araç çağrısı`,
    agentRun: (runs) => `${compact(runs)} kez`,
    agentMeta: (tools, tokens) => `${compact(tools)} araç · ${compact(tokens)} token`,
    monthsTitle: "Ay ay",
    monthMeta: (prompts, runs) => `${compact(prompts)} mesaj · ${compact(runs)} yardımcı ajan`,
    projectKind: (kind) => ({ claude: "Claude aracı", game: "Oyun", mobile: "Mobil uygulama", web: "Web uygulaması", tool: "Kod aracı", writing: "Araştırma", other: "Proje" })[kind],
    fileKind: ({ kind, language }) => language !== null ? `${language} dosyası` : { test: "Test dosyası", agent: "Ajan talimatı", doc: "Doküman", config: "Ayar dosyası", style: "Stil dosyası", data: "Veri dosyası", script: "Kabuk betiği", code: "Kod dosyası" }[kind],
    filmMake: "Video yap",
    filmMaking: (made, total) => `Video yapılıyor: ${made}/${total} kare…`,
    filmReady: (path) => `Video kaydedildi: ${path}`,
    filmFailed: (reason) => `Video yok: ${reason}`,
    filmNoFfmpeg: "ffmpeg gerekiyor (brew install ffmpeg); kareleri macOS çiziyor.",
    paneTitle: "Yıl özeti",
    pageTitle: "Yıl özeti",
    commandHelp: (canFilm) => `Claude Code ile yılın: ${canFilm ? "kart ve video" : "paylaşılacak bir kart"}. /wrapped 2025 başka bir yılı seçer`,
    hubHint: "Claude Code ile yılın tek kartta",
    hubDetail: (w) => `${w.year}: ${personaName(w.persona)}, ${compact(w.prompts)} mesaj`,
    opened: "Wrapped paneli açıldı.",
    busy: (year) => `${year} yılı hâlâ okunuyor: bitince başka bir yılı iste.`,
    badYear: "Yılı 2026 gibi yaz; bu yıl için boş bırak.",
    reading: (year) => `${year} yılının kayıtları okunuyor…`,
    readingHint: "Büyük arşivde en fazla birkaç dakika sürer. Çalışmaya devam edebilirsin.",
    idle: "Henüz okunmadı.",
    empty: (year) => `Bu makinedeki kayıtlarda ${year} yılına ait mesaj yok.`,
    emptyHint: "Claude Code eski kayıtları 30 gün sonra siler; ayarlardaki cleanupPeriodDays bunu uzatır.",
    failed: "Kayıtlar okunamadı",
    noRoot: "Klasörleri henüz bilinmiyor: bir mesaj gönderip yeniden dene.",
    title: (year) => `Claude Code ile ${year} yılım`,
    range: (w) => `${shortDay(w.firstDay)} – ${shortDay(w.lastDay)}, makinemdeki kayıtlardan`,
    prompts: (_count) => "mesaj",
    sessions: (_count) => "sohbet",
    activeDays: (_count) => "aktif gün",
    streak: "gün üst üste",
    linesAdded: "satır eklendi",
    apiValue: "API fiyatıyla",
    rightRow: "Claude bana hak verdi",
    rightValue: (count) => `${compact(count)} kez`,
    stopsRow: "Claude'u durdurdum",
    stopsValue: (count) => `${compact(count)} kez`,
    hourRow: "En yoğun saat",
    hourValue: hourText,
    nightRow: "Gece yarısından sonra",
    percent: (value) => `%${value}`,
    toolRow: "En sevilen araç",
    toolValue: (name, count) => `${name}, ${compact(count)} kez`,
    novelsRow: "Claude şu kadar yazdı",
    novelsValue: (count) => `${compact(count)} roman`,
    fileRow: "En çok düzenlenen dosya",
    fileValue: (name, count) => `${name}, ${compact(count)} düzenleme`,
    projectRow: "Başlıca proje",
    projectValue: (name, count) => `${name}, ${compact(count)} mesaj`,
    chatRow: "En uzun sohbet",
    chatValue: (count) => `${compact(count)} mesaj`,
    made: "MODZ ile yapıldı",
    names: "Gerçek adlar",
    namesOn: "görünüyor",
    namesOff: "gizli",
    readAgain: "Yeniden oku",
    readAt: (when) => `${when} günü okundu.`
  }
});

const WEEKDAYS = {
  en: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  tr: ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"]
};
const DAY_SHORT = { en: ["M", "T", "W", "T", "F", "S", "S"], tr: ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pz"] };
const weekdayName = (index) => pick(WEEKDAYS)[index] ?? "";
const weekdayShort = (index) => pick(DAY_SHORT)[index] ?? "";
const storyWords = () => pick({
  en: {
    intro: "with Claude Code",
    introSub: (chats) => `${some(chats, "chat", "chats")} later, here is your year.`,
    prompts: (count) => noun(count, "prompt you sent this year", "prompts you sent this year"),
    promptsSub: (perDay) => `About ${compact(perDay)} a day. Claude never got bored.`,
    replies: (count) => `Claude answered ${some(count, "time", "times")}.`,
    day: "Your busiest day",
    dayCount: (count) => `${some(count, "prompt", "prompts")}`,
    daySub: (count) => count >= 200 ? "Did you eat that day?" : "A good day to have a good day.",
    weekday: "Your favorite day to build",
    streak: (days) => `${some(days, "day", "days")} in a row`,
    active: (days) => `${some(days, "active day", "active days")} in all`,
    hour: "Your busiest hour",
    night: (share) => `${share}% of your prompts came after midnight.`,
    projects: "Where you spent your year",
    promptsCount: (count) => `${some(count, "prompt", "prompts")}`,
    months: "How the year went",
    monthPeak: (project, count) => `${project}, ${some(count, "prompt", "prompts")}`,
    tools: "Your favorite tool",
    times: (count) => `${some(count, "time", "times")}`,
    lines: "lines added",
    file: "The file you could not leave alone",
    fileCount: (count) => `${some(count, "edit", "edits")}`,
    novels: (count) => `Claude wrote about ${some(count, "novel", "novels")} of text.`,
    crew: (count) => noun(count, "helper agent went to work", "helper agents went to work"),
    crewEach: (each) => `each crab is ${some(each, "helper agent", "helper agents")}`,
    crewMeta: (tools) => `${some(tools, "tool call", "tool calls")} between them`,
    runs: (count) => `${some(count, "run", "runs")}`,
    hardest: "Hardest single shift",
    hardestMeta: (tools, tokens) => `${noun(tools, "tool call", "tool calls")}, ${some(tokens, "token", "tokens")}, one helper agent`,
    model: "Who you talked to most",
    modelShare: (share) => `${share}% of all replies`,
    funRight: (count) => noun(count, "time Claude said you were right", "times Claude said you were right"),
    funStops: (count) => noun(count, "time you stopped Claude", "times you stopped Claude"),
    funChat: (count) => noun(count, "prompt in your longest chat", "prompts in your longest chat"),
    funCost: (_count) => "at API prices",
    persona: "This year you were",
    shareTitle: (year) => `My ${year} with Claude Code`,
    shareProjects: "Top projects",
    shareTools: "Top tools",
    stats: {
      prompts: (count) => noun(count, "prompt", "prompts"),
      chats: (count) => noun(count, "chat", "chats"),
      days: (count) => noun(count, "active day", "active days"),
      streak: (_count) => "day streak",
      lines: (count) => noun(count, "line added", "lines added"),
      agents: (count) => noun(count, "helper agent", "helper agents")
    }
  },
  tr: {
    intro: "Claude Code ile",
    introSub: (chats) => `${compact(chats)} sohbet sonra, işte yılın.`,
    prompts: (_count) => "mesaj gönderdin bu yıl",
    promptsSub: (perDay) => `Günde yaklaşık ${compact(perDay)} mesaj. Claude hiç sıkılmadı.`,
    replies: (count) => `Claude ${compact(count)} kez cevap verdi.`,
    day: "En yoğun günün",
    dayCount: (count) => `${compact(count)} mesaj`,
    daySub: (count) => count >= 200 ? "O gün yemek yedin mi?" : "İyi bir gün olmuş.",
    weekday: "En çok çalıştığın gün",
    streak: (days) => `${days} gün üst üste`,
    active: (days) => `toplam ${days} aktif gün`,
    hour: "En yoğun saatin",
    night: (share) => `Mesajlarının %${share} kadarı gece yarısından sonra.`,
    projects: "Yılın nereye gitti",
    promptsCount: (count) => `${compact(count)} mesaj`,
    months: "Yıl nasıl geçti",
    monthPeak: (project, count) => `${project}, ${compact(count)} mesaj`,
    tools: "En sevdiğin araç",
    times: (count) => `${compact(count)} kez`,
    lines: "satır eklendi",
    file: "Peşini bırakmadığın dosya",
    fileCount: (count) => `${compact(count)} düzenleme`,
    novels: (count) => `Claude yaklaşık ${compact(count)} roman yazdı.`,
    crew: (_count) => "yardımcı ajan işe çıktı",
    crewEach: (each) => `her yengeç ${compact(each)} yardımcı ajan`,
    crewMeta: (tools) => `aralarında ${compact(tools)} araç çağrısı`,
    runs: (count) => `${compact(count)} kez`,
    hardest: "En uzun tek mesai",
    hardestMeta: (_tools, tokens) => `araç çağrısı, ${compact(tokens)} token, tek yardımcı ajan`,
    model: "En çok kiminle konuştun",
    modelShare: (share) => `tüm cevapların %${share} kadarı`,
    funRight: (_count) => "kez Claude sana hak verdi",
    funStops: (_count) => "kez Claude'u durdurdun",
    funChat: (_count) => "mesaj en uzun sohbetinde",
    funCost: (_count) => "API fiyatıyla",
    persona: "Bu yıl şuydun",
    shareTitle: (year) => `Claude Code ile ${year} yılım`,
    shareProjects: "Başlıca projeler",
    shareTools: "Başlıca araçlar",
    stats: {
      prompts: (_count) => "mesaj",
      chats: (_count) => "sohbet",
      days: (_count) => "aktif gün",
      streak: (_count) => "gün üst üste",
      lines: (_count) => "satır",
      agents: (_count) => "yardımcı ajan"
    }
  }
});
const panelWords = () => pick({
  en: {
    copyImage: "Copy image",
    shareX: "Share on X",
    back: "Back",
    next: "Next",
    page: (at, of) => `${at} / ${of}`,
    namesShown: "Real project, file and agent names show on the pages and in what you share.",
    namesHidden: "Only kinds show, like Game or TypeScript file, and agents you named yourself read Your own agent, in the video and the image too. Real names stay on this computer.",
    makingImage: "Making the image…",
    copiedImage: (path) => `Copied: paste it anywhere. Also at ${path}`,
    copyFailed: (path) => `Could not copy; the image is at ${path}`,
    sharedX: (key) => `The post is ready in your browser: press ${key} there to add the image.`,
    reveal: "Show in Finder",
    post: (year, persona, prompts, days, agents) => `My ${year} with Claude Code: ${persona}. ${some(prompts, "prompt", "prompts")}, ${some(days, "active day", "active days")}, ${some(agents, "helper agent", "helper agents")}. Made with /wrapped from MODZ`
  },
  tr: {
    copyImage: "Görseli kopyala",
    shareX: "X'te paylaş",
    back: "Geri",
    next: "İleri",
    page: (at, of) => `${at} / ${of}`,
    namesShown: "Gerçek proje, dosya ve ajan adları sayfalarda ve paylaştığında görünür.",
    namesHidden: 'Yalnızca tür görünür, Oyun ya da TypeScript dosyası gibi; kendi adlandırdığın ajanlar "Kendi ajanın" olur. Video ve görselde de böyle. Gerçek adlar bu bilgisayarda kalır.',
    makingImage: "Görsel hazırlanıyor…",
    copiedImage: (path) => `Kopyalandı, istediğin yere yapıştır. Ayrıca: ${path}`,
    copyFailed: (path) => `Kopyalanamadı; görsel burada: ${path}`,
    sharedX: (key) => `Gönderi tarayıcıda hazır: görseli eklemek için orada ${key} yap.`,
    reveal: "Finder'da göster",
    post: (year, persona, prompts, days, agents) => `Claude Code ile ${year} yılım: ${persona}. ${compact(prompts)} mesaj, ${days} aktif gün, ${compact(agents)} yardımcı ajan. MODZ /wrapped ile yapıldı`
  }
});

const MID$2 = W / 2;
const COUNT_S = 1.3;
const DAY_MS = 86400000;
const CELL_MAX = 30;
const DAYS = 7;
const INTRO_RADIUS = 250;
function counted(value, t, span = COUNT_S) {
  return Math.round(value * ease(t, 0.2, span)).toLocaleString("en-US").replaceAll(",", pick({ en: ",", tr: "." }));
}
function quote(text, o) {
  const size = o.size ?? 25;
  const x = o.anchor === "middle" ? MID$2 : PAD;
  return wrapBody(text, { size, room: INNER, lines: o.lines ?? 2 }).map((line, index) => txt(line, { x, y: o.y + index * size * 1.28, size, fill: o.fill, anchor: o.anchor })).join("");
}
function introSlide({ w, t, step }) {
  const s = storyWords();
  const walkers = w.agents.slice(0, 4).map((agent, index) => {
    const x = PAD + 6 + index * 118 - (1 - ease(t, 0.5 + 0.14 * index, 1)) * W;
    return agentCrab(agent, index, { x, y: 760, scale: 3.3, step: step + index });
  });
  return [
    sheet(C$1.ink),
    dust(t, C$1.cream),
    circle(MID$2, 370, INTRO_RADIUS * ease(t, 0, 0.9) + pulse(t) * 12, C$1.clay),
    pop(txt(String(w.year), { x: MID$2, y: 420, size: fitSize(String(w.year), 190, INNER), fill: C$1.ink, isDisplay: true, anchor: "middle" }), t, { start: 0.25, x: MID$2, y: 370 }),
    rise(txt(s.intro, { x: MID$2, y: 480, size: 38, fill: C$1.ink, isBold: true, anchor: "middle" }), ease(t, 0.5)),
    rise(quote(s.introSub(w.sessions), { y: 720, fill: C$1.cream, anchor: "middle" }), ease(t, 0.8)),
    walkers.join("")
  ].join("");
}
function rings(cx, cy, t, fill) {
  return [0, 1, 2, 3].map((index) => `<circle cx="${cx}" cy="${cy}" r="${(120 + index * 110 + pulse(t + index * 0.125) * 16).toFixed(1)}" fill="none" stroke="${fill}" stroke-opacity="0.22" stroke-width="30"/>`).join("");
}
function promptsSlide({ w, t }) {
  const s = storyWords();
  const total = counted(w.prompts, t);
  return [
    sheet(C$1.clay),
    rings(W, H, t, C$1.ink),
    txt(total, { x: PAD, y: 400, size: fitSize(w.prompts.toLocaleString("en-US"), 170, INNER), fill: C$1.ink, isDisplay: true }),
    rise(txt(s.prompts(w.prompts), { x: PAD, y: 462, size: 34, fill: C$1.ink, isBold: true }), ease(t, 0.5)),
    rise(quote(s.promptsSub(Math.round(w.prompts / Math.max(1, w.activeDays))), { y: 590, fill: C$1.ink }), ease(t, 1.2)),
    rise(quote(s.replies(w.replies), { y: 680, fill: C$1.ink }), ease(t, 1.6))
  ].join("");
}
function calendar(c, o) {
  const { w, t } = c;
  const firstMs = Date.parse(`${w.firstDay}T12:00:00Z`);
  const lastMs = Date.parse(`${w.lastDay}T12:00:00Z`);
  const lead = (new Date(firstMs).getUTCDay() + 6) % DAYS;
  const weeks = Math.ceil(((lastMs - firstMs) / DAY_MS + lead + 1) / DAYS);
  const stride = Math.min(INNER / weeks, CELL_MAX);
  const most = w.busiestDay?.count ?? 1;
  let body = "";
  for (let place = lead;place < weeks * DAYS; place += 1) {
    const at = firstMs + (place - lead) * DAY_MS;
    if (at > lastMs)
      break;
    const key = new Date(at).toISOString().slice(0, 10);
    const count = w.days[key] ?? 0;
    const week = Math.floor(place / DAYS);
    const isPeak = key === w.busiestDay?.name;
    const shade = isPeak ? 1 : count === 0 ? 0.14 : 0.4 + 0.6 * Math.min(1, count / most);
    body += box({ x: PAD + week * stride, y: o.y + place % DAYS * stride, w: stride - 2, h: stride - 2, r: 2.5, fill: isPeak ? o.peak : o.on, opacity: shade * ease(t, 0.3 + week * 0.03, 0.3) });
  }
  return body;
}
function daySlide(c) {
  const { w, t } = c;
  const s = storyWords();
  const best = w.busiestDay;
  if (best === null)
    return sheet(C$1.violet);
  const day = shortDay(best.name);
  return [
    sheet(C$1.violet),
    circle(W - 40, 170, 150 + pulse(t) * 16, C$1.rose, 0.9),
    rise(txt(s.day, { x: PAD, y: 250, size: 34, fill: C$1.cream, isBold: true }), ease(t, 0)),
    pop(txt(day, { x: PAD, y: 400, size: fitSize(day, 128, INNER), fill: C$1.cream, isDisplay: true }), t, { start: 0.3, x: PAD, y: 400 }),
    rise(txt(s.dayCount(best.count), { x: PAD, y: 480, size: 54, fill: C$1.amber, isDisplay: true }), ease(t, 0.7)),
    rise(quote(s.daySub(best.count), { y: 545, fill: C$1.cream }), ease(t, 1.1)),
    calendar(c, { y: 620, on: C$1.cream, peak: C$1.amber })
  ].join("");
}
function weekdaySlide({ w, t }) {
  const s = storyWords();
  const peak = Math.max(1, ...w.weekdays);
  const best = w.weekdays.indexOf(Math.max(...w.weekdays));
  const name = weekdayName(best);
  const barW = INNER / DAYS;
  const bars = w.weekdays.map((count, index) => {
    const height = 230 * (count / peak) * ease(t, 0.5 + index * 0.08, 0.7);
    const fill = index === best ? C$1.amber : C$1.cream;
    return box({ x: PAD + index * barW, y: 640 - height, w: barW - 8, h: height, r: 6, fill }) + txt(weekdayShort(index), { x: PAD + index * barW + (barW - 8) / 2, y: 672, size: 21, fill: C$1.cream, anchor: "middle" });
  });
  return [
    sheet(C$1.moss),
    circle(W, 0, 200 + pulse(t) * 16, C$1.amber, 0.18),
    dust(t, C$1.cream),
    rise(txt(s.weekday, { x: PAD, y: 160, size: 32, fill: C$1.cream, isBold: true }), ease(t, 0)),
    pop(txt(name, { x: PAD, y: 280, size: fitSize(name, 96, INNER), fill: C$1.amber, isDisplay: true }), t, { start: 0.25, x: PAD, y: 280 }),
    bars.join(""),
    rise(txt(s.streak(w.streak), { x: PAD, y: 790, size: fitSize(s.streak(w.streak), 50, INNER), fill: C$1.cream, isDisplay: true }), ease(t, 1.3)),
    rise(txt(s.active(w.activeDays), { x: PAD, y: 840, size: 26, fill: C$1.cream }), ease(t, 1.5))
  ].join("");
}
const pad2 = (value) => String(value).padStart(2, "0");
const CLOCK = { x: MID$2, y: 450, inner: 112, reach: 128, width: 17 };
function hourSlide({ w, t }) {
  const s = storyWords();
  const peak = Math.max(1, ...w.hours);
  const best = w.hours.indexOf(Math.max(...w.hours));
  const spokes = w.hours.map((count, hour) => {
    const turn = hour / 24 * 2 * Math.PI - Math.PI / 2;
    const length = (10 + CLOCK.reach * (count / peak)) * ease(t, 0.3 + hour * 0.03, 0.6);
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const from = CLOCK.inner;
    const to = from + length;
    return `<line x1="${(CLOCK.x + cos * from).toFixed(1)}" y1="${(CLOCK.y + sin * from).toFixed(1)}" x2="${(CLOCK.x + cos * to).toFixed(1)}" y2="${(CLOCK.y + sin * to).toFixed(1)}" stroke="${hour === best ? C$1.amber : C$1.cream}" stroke-opacity="${hour === best ? 1 : 0.55}" stroke-width="${CLOCK.width}" stroke-linecap="round"/>`;
  });
  return [
    sheet(C$1.ink),
    dust(t, C$1.amber),
    circle(CLOCK.x, CLOCK.y, CLOCK.inner - 14 + pulse(t) * 8, C$1.violet, 0.5),
    rise(txt(s.hour, { x: PAD, y: 130, size: 34, fill: C$1.cream, isBold: true }), ease(t, 0)),
    spokes.join(""),
    rise(txt(`${pad2(best)}:00`, { x: CLOCK.x, y: CLOCK.y + 20, size: 58, fill: C$1.amber, isDisplay: true, anchor: "middle" }), ease(t, 0.9)),
    rise(quote(s.night(Math.round(w.nightShare * 100)), { y: 800, fill: C$1.cream, size: 27 }), ease(t, 1.5))
  ].join("");
}

const MID$1 = W / 2;
const CRAB_W$1 = 30;
const toolName = (name) => name.split("__").at(-1) ?? name;
function rankedRows(rows, t, o) {
  return rows.map((row, index) => {
    const y = o.y + index * o.rowH;
    const body = [
      txt(String(index + 1), { x: PAD, y: y + 40, size: 56, fill: o.rank, isDisplay: true }),
      txt(fitBody(row.title, 31, INNER - 76), { x: PAD + 76, y: y + 18, size: 31, fill: o.title, isBold: true }),
      txt(row.meta, { x: PAD + 76, y: y + 52, size: 23, fill: o.meta })
    ].join("");
    return rise(body, ease(t, o.start + index * 0.3));
  }).join("");
}
function projectsSlide({ w, t, isNamed }) {
  const s = storyWords();
  const labels = projectLabels(w, isNamed);
  const rows = w.projects.map((row) => ({ title: labels.get(row.name) ?? row.name, meta: s.promptsCount(row.count) }));
  return [
    sheet(C$1.cream),
    circle(W, 90, 170 + pulse(t) * 16, C$1.clay),
    circle(0, H, 120 + pulse(t + 0.25) * 12, C$1.amber),
    rise(txt(s.projects, { x: PAD, y: 200, size: fitSize(s.projects, 46, INNER), fill: C$1.ink, isDisplay: true }), ease(t, 0)),
    rankedRows(rows, t, { y: 275, rowH: 122, title: C$1.ink, meta: C$1.ink, rank: C$1.clay, start: 0.4 })
  ].join("");
}
function monthsSlide({ w, t, isNamed }) {
  const s = storyWords();
  const labels = projectLabels(w, isNamed);
  const most = Math.max(1, ...w.months.map((month) => month.prompts));
  const peak = w.months.find((month) => month.prompts === most);
  const each = INNER / Math.max(1, w.months.length);
  const bars = w.months.map((month, index) => {
    const height = 370 * (month.prompts / most) * ease(t, 0.4 + index * 0.1, 0.7);
    const x = PAD + index * each;
    return box({ x, y: 810 - height, w: each - 8, h: height, r: 8, fill: month === peak ? C$1.amber : C$1.cream }) + txt(shortMonth(month.month), { x: x + (each - 8) / 2, y: 846, size: 20, fill: C$1.cream, anchor: "middle" });
  });
  const name = peak === undefined ? "" : monthName(peak.month);
  const project = peak?.project === null || peak === undefined ? "—" : labels.get(peak.project) ?? "—";
  return [
    sheet(C$1.sky),
    circle(W, 60, 150 + pulse(t) * 16, C$1.violet, 0.45),
    dust(t, C$1.cream),
    rise(txt(s.months, { x: PAD, y: 130, size: 34, fill: C$1.cream, isBold: true }), ease(t, 0)),
    pop(txt(name, { x: PAD, y: 245, size: fitSize(name, 92, INNER), fill: C$1.amber, isDisplay: true }), t, { start: 0.25, x: PAD, y: 245 }),
    rise(txt(fitBody(s.monthPeak(project, peak?.prompts ?? 0), 27, INNER), { x: PAD, y: 300, size: 27, fill: C$1.cream }), ease(t, 0.5)),
    bars.join("")
  ].join("");
}
function toolsSlide({ w, t }) {
  const s = storyWords();
  const top = w.tools[0];
  const most = Math.max(1, w.tools[1]?.count ?? 1);
  const rows = w.tools.slice(1).map((row, index) => {
    const y = 470 + index * 92;
    const width = INNER * (row.count / most) * ease(t, 0.7 + index * 0.2, 0.7);
    return rise(txt(fitBody(toolName(row.name), 28, INNER - 110), { x: PAD, y, size: 28, fill: C$1.ink, isBold: true }) + txt(compact(row.count), { x: W - PAD, y, size: 25, fill: C$1.ink, anchor: "end" }), ease(t, 0.6 + index * 0.2)) + box({ x: PAD, y: y + 16, w: INNER, h: 16, r: 8, fill: C$1.ink, opacity: 0.15 }) + box({ x: PAD, y: y + 16, w: width, h: 16, r: 8, fill: C$1.ink });
  });
  const name = toolName(top?.name ?? "—");
  return [
    sheet(C$1.amber),
    circle(W, H, 190 + pulse(t) * 16, C$1.clay, 0.85),
    dust(t, C$1.ink),
    rise(txt(s.tools, { x: PAD, y: 150, size: 34, fill: C$1.ink, isBold: true }), ease(t, 0)),
    pop(txt(name, { x: PAD, y: 280, size: fitSize(name, 112, INNER), fill: C$1.ink, isDisplay: true }), t, { start: 0.25, x: PAD, y: 280 }),
    rise(txt(s.times(top?.count ?? 0), { x: PAD, y: 345, size: 36, fill: C$1.ink }), ease(t, 0.5)),
    rows.join("")
  ].join("");
}
function codeSlide({ w, t, isNamed }) {
  const s = storyWords();
  const file = w.files[0];
  const fileName = file === undefined ? "" : fileLabel(file.name, isNamed);
  return [
    sheet(C$1.rose),
    circle(0, H, 170 + pulse(t) * 16, C$1.violet),
    circle(W, 40, 110 + pulse(t + 0.25) * 12, C$1.amber, 0.9),
    txt(counted(w.linesAdded, t), { x: PAD, y: 300, size: fitSize(w.linesAdded.toLocaleString("en-US"), 120, INNER), fill: C$1.ink, isDisplay: true }),
    rise(txt(s.lines, { x: PAD, y: 360, size: 36, fill: C$1.ink, isBold: true }), ease(t, 0.6)),
    file === undefined ? "" : rise(txt(s.file, { x: PAD, y: 490, size: 28, fill: C$1.ink }) + txt(fitBody(fileName, 40, INNER), { x: PAD, y: 545, size: 40, fill: C$1.cream, isBold: true }) + txt(s.fileCount(file.count), { x: PAD, y: 590, size: 28, fill: C$1.ink }), ease(t, 1)),
    rise(quote(s.novels(Math.max(1, Math.round(w.outputTokens / NOVEL_TOKENS))), { y: 700, fill: C$1.ink, size: 27 }), ease(t, 1.5))
  ].join("");
}
const CREW = { max: 40, columns: 8 };
function crewSlide({ w, t, step, isNamed }) {
  const s = storyWords();
  const names = agentLabels(w, isNamed);
  const each = Math.max(1, Math.ceil(w.agentRuns / CREW.max));
  const shown = Math.ceil(w.agentRuns / each);
  const size = INNER / CREW.columns;
  const crabs = Array.from({ length: Math.ceil(shown * ease(t, 0.7, 1.8)) }, (_, index) => {
    const agent = w.agents[index % Math.max(1, w.agents.length)];
    return agentCrab(agent, index, { x: PAD + index % CREW.columns * size, y: 350 + Math.floor(index / CREW.columns) * size, scale: (size - 6) / CRAB_W$1, step: step + index });
  });
  const top = w.agents.slice(0, 3).map((agent, index) => txt(fitBody(`${names.get(agent.type) ?? agent.type}: ${s.runs(agent.runs)}`, 25, INNER), { x: PAD, y: 700 + index * 38, size: 25, fill: index === 0 ? C$1.amber : C$1.cream }));
  return [
    sheet(C$1.ink),
    dust(t, C$1.clay),
    txt(counted(w.agentRuns, t), { x: PAD, y: 220, size: fitSize(w.agentRuns.toLocaleString("en-US"), 120, INNER), fill: C$1.amber, isDisplay: true }),
    rise(txt(s.crew(w.agentRuns), { x: PAD, y: 280, size: 36, fill: C$1.cream, isBold: true }), ease(t, 0.5)),
    crabs.join(""),
    rise(top.join(""), ease(t, 2)),
    rise(txt(each > 1 ? `${s.crewEach(each)} · ${s.crewMeta(w.agentTools)}` : s.crewMeta(w.agentTools), { x: PAD, y: 860, size: 21, fill: C$1.cream, opacity: 0.7 }), ease(t, 2.2))
  ].join("");
}
function hardestSlide({ w, t, step, isNamed }) {
  const s = storyWords();
  const hardest = w.hardest;
  if (hardest === null)
    return sheet(C$1.clay);
  const rank = Math.max(0, w.agents.findIndex((agent) => agent.type === hardest.type));
  const scale = 8;
  const title = isNamed && hardest.description !== "" ? hardest.description : agentLabels(w, isNamed).get(hardest.type) ?? hardest.type;
  return [
    sheet(C$1.clay),
    circle(MID$1, 370, 250 + pulse(t) * 20, C$1.amber, 0.35),
    circle(MID$1, 370, 190 + pulse(t) * 14, C$1.amber),
    rise(txt(s.hardest, { x: MID$1, y: 130, size: 34, fill: C$1.ink, isBold: true, anchor: "middle" }), ease(t, 0)),
    rise(agentCrab(hardest, rank, { x: MID$1 - CRAB_W$1 * scale / 2, y: 262, scale, step }), ease(t, 0.2)),
    txt(counted(hardest.tools, t), { x: MID$1, y: 700, size: 110, fill: C$1.ink, isDisplay: true, anchor: "middle" }),
    rise(txt(s.hardestMeta(hardest.tools, hardest.tokens), { x: MID$1, y: 755, size: 25, fill: C$1.ink, anchor: "middle" }), ease(t, 1.2)),
    rise(quote(title, { y: 815, fill: C$1.ink, size: 25, anchor: "middle" }), ease(t, 1.5))
  ].join("");
}
function modelSlide({ w, t }) {
  const s = storyWords();
  const total = Math.max(1, w.modelReplies ?? 0, w.models.reduce((sum, row) => sum + row.count, 0));
  const top = w.models[0];
  const share = Math.round((top?.count ?? 0) / total * 100);
  const paints = [C$1.ink, C$1.clay, C$1.violet, C$1.moss, C$1.sky];
  let x = PAD;
  const stack = w.models.map((row, index) => {
    const width = INNER * row.count / total;
    const part = box({ x, y: 500, w: Math.max(0, width * ease(t, 0.7, 0.8) - 3), h: 54, fill: paints[index % paints.length], r: 6 });
    x += width;
    return part;
  });
  const rows = w.models.slice(0, 4).map((row, index) => txt(`${row.name} · ${words().percent(Math.round(row.count / total * 100))}`, { x: PAD, y: 625 + index * 44, size: 26, fill: C$1.ink }));
  return [
    sheet(C$1.cream),
    circle(W, 0, 180 + pulse(t) * 16, C$1.violet, 0.9),
    dust(t, C$1.ink),
    rise(txt(s.model, { x: PAD, y: 160, size: 34, fill: C$1.ink, isBold: true }), ease(t, 0)),
    pop(txt(top?.name ?? "—", { x: PAD, y: 300, size: fitSize(top?.name ?? "—", 92, INNER), fill: C$1.violet, isDisplay: true }), t, { start: 0.25, x: PAD, y: 300 }),
    rise(txt(s.modelShare(share), { x: PAD, y: 365, size: 30, fill: C$1.ink }), ease(t, 0.5)),
    stack.join(""),
    rise(rows.join(""), ease(t, 1.3))
  ].join("");
}

const PERCENT = 100;
const CARD_AGENTS = 4;
function namedRows(spec) {
  const { wrapped: w, isNamed } = spec;
  const t = words();
  const file = w.topFile;
  const project = w.topProject;
  const rows = [];
  if (file !== null)
    rows.push({ label: t.fileRow, value: t.fileValue(fileLabel(file.name, isNamed), file.count) });
  if (project !== null)
    rows.push({ label: t.projectRow, value: t.projectValue(projectLabels(w, isNamed).get(project.name) ?? project.name, project.count) });
  return rows;
}
function rowsOf(spec) {
  const { wrapped: w } = spec;
  const t = words();
  const rows = [
    { label: t.rightRow, value: t.rightValue(w.rightCount) },
    { label: t.stopsRow, value: t.stopsValue(w.stops) }
  ];
  if (w.topHour !== null)
    rows.push({ label: t.hourRow, value: t.hourValue(w.topHour) });
  rows.push({ label: t.nightRow, value: t.percent(Math.round(w.nightShare * PERCENT)) });
  if (w.topTool !== null)
    rows.push({ label: t.toolRow, value: t.toolValue(toolName(w.topTool.name), w.topTool.count) });
  if (w.outputTokens > 0)
    rows.push({ label: t.novelsRow, value: `~${t.novelsValue(Math.max(1, Math.round(w.outputTokens / NOVEL_TOKENS)))}` });
  rows.push({ label: t.chatRow, value: t.chatValue(w.longestChat) }, ...namedRows(spec));
  return rows;
}
function statsOf(w) {
  const t = words();
  const stats = [
    { value: compact(w.prompts), label: t.prompts(w.prompts) },
    { value: compact(w.sessions), label: t.sessions(w.sessions) },
    { value: String(w.activeDays), label: t.activeDays(w.activeDays) },
    { value: String(w.streak), label: t.streak }
  ];
  if (w.linesAdded > 0)
    stats.push({ value: compact(w.linesAdded), label: t.linesAdded });
  if (w.costUsd > 0)
    stats.push({ value: `~$${compact(w.costUsd)}`, label: t.apiValue });
  return stats;
}
const fileLabel = (name, isNamed) => isNamed ? name : words().fileKind(fileKindOf(name));
function projectLabels(w, isNamed) {
  const labels = new Map;
  const seen = new Map;
  for (const name of [w.topProject?.name ?? null, ...w.projects.map((row) => row.name), ...w.months.map((month) => month.project)]) {
    if (name === null || labels.has(name))
      continue;
    const kind = words().projectKind(w.projectKinds[name] ?? "other");
    const nth = (seen.get(kind) ?? 0) + 1;
    seen.set(kind, nth);
    labels.set(name, isNamed ? name : nth === 1 ? kind : `${kind} ${nth}`);
  }
  return labels;
}
const BUILT_IN_AGENTS = new Set([
  "agent",
  "general-purpose",
  "Explore",
  "Plan",
  "claude",
  "web-fetch",
  "workflow-subagent",
  "statusline-setup",
  "claude-code-guide",
  "output-style-setup",
  "fork",
  "savvy-flow:savvy-light",
  "savvy-flow:savvy-medium",
  "savvy-flow:savvy-careful",
  "savvy-flow:savvy-heavy",
  "savvy-flow:savvy-fable"
]);
function agentLabels(w, isNamed) {
  const labels = new Map;
  let own = 0;
  for (const type of [w.hardest?.type ?? null, ...w.agents.map((row) => row.type), ...w.months.map((month) => month.agent)]) {
    if (type === null || labels.has(type))
      continue;
    const isOwn = !isNamed && !BUILT_IN_AGENTS.has(type);
    if (isOwn)
      own += 1;
    labels.set(type, isOwn ? words().ownAgent(own) : type);
  }
  return labels;
}
function standalone(pic) {
  const vars = paintVars(false);
  const noStyle = pic.source.replace(/<style>[\s\S]*?<\/style>/, "").replace("<svg ", `<svg font-family="${FONT.replaceAll("'", "")}" `);
  return noStyle.replace(/class="f-([a-z-]+)( mono)?"/g, (whole, name) => vars[name] === undefined ? whole : `fill="${vars[name]}"`);
}
function cardText(spec) {
  const { wrapped: w } = spec;
  const t = words();
  const stats = statsOf(w).map((stat) => `${stat.value} ${stat.label}`).join(" · ");
  const rows = rowsOf(spec).map((row) => `${row.label}: ${row.value}`);
  const names = agentLabels(w, spec.isNamed);
  const agents = w.agents.slice(0, CARD_AGENTS).map((row) => `${names.get(row.type) ?? row.type}: ${t.agentRun(row.runs)}, ${t.agentMeta(row.tools, row.tokens)}`);
  const labels = projectLabels(w, spec.isNamed);
  const months = w.months.map((month) => `${monthName(month.month)}: ${month.project === null ? "—" : labels.get(month.project) ?? "—"}, ${t.monthMeta(month.prompts, month.runs)}`);
  const crew = w.agentRuns === 0 ? [] : [`${t.agentsTitle}: ${t.agentsLine(w.agentRuns, w.agentTools)}`, ...agents, ""];
  return [t.title(w.year), `${personaName(w.persona)}: ${personaLine(w.persona)}`, "", stats, "", ...rows, "", ...crew, t.monthsTitle, ...months, "", t.range(w)].join(`
`);
}

const RATE = 44100;
const TAU = 2 * Math.PI;
const ECHO_S = 0.375;
const ECHO_BACK = 0.34;
const DUCK = { depth: 0.42, fall: 9 };
const DRIVE$1 = 0.9;
const CEILING = 0.89;
const FADE_S = 1.6;
const BLOCK = 32;
const RELEASE = 0.06;
function bus(seconds, heard = new Map) {
  const count = Math.ceil(seconds * RATE);
  return { l: new Float32Array(count), r: new Float32Array(count), heard };
}
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
function blep(phase, step) {
  if (phase < step) {
    const x = phase / step;
    return x + x - x * x - 1;
  }
  if (phase > 1 - step) {
    const x = (phase - 1) / step;
    return x * x + x + x + 1;
  }
  return 0;
}
function osc(wave, phase, step) {
  if (wave === "sine")
    return Math.sin(TAU * phase);
  if (wave === "tri")
    return 1 - 4 * Math.abs(phase - 0.5);
  if (wave === "saw")
    return 2 * phase - 1 - blep(phase, step);
  return (phase < 0.5 ? 1 : -1) + blep(phase, step) - blep((phase + 0.5) % 1, step);
}
const sides = (gain, pan = 0) => ({ left: gain * Math.cos((pan + 1) * Math.PI / 4), right: gain * Math.sin((pan + 1) * Math.PI / 4) });
function once(heard, key, make) {
  const known = heard.get(key);
  if (known !== undefined)
    return known;
  const made = make();
  heard.set(key, made);
  return made;
}
function addTo(out, sound, o) {
  const { l, r } = out;
  const { l: fromL, r: fromR } = sound;
  const { left, right } = o;
  const count = Math.min(l.length - o.at, fromL.length);
  for (let i = 0, to = o.at;i < count; i += 1, to += 1) {
    l[to] = l[to] + fromL[i] * left;
    r[to] = r[to] + fromR[i] * right;
  }
}
function together(out, o, draw) {
  const sound = once(out.heard, o.key, () => {
    const alone = bus(o.len, out.heard);
    draw(alone);
    return { l: alone.l, r: alone.r };
  });
  addTo(out, sound, { at: Math.round(o.at * RATE), left: o.gain, right: o.gain });
}
function voice(n, { attack, release }) {
  const sound = new Float64Array(Math.round((n.len + release) * RATE));
  const { wave, len, cutoff } = n;
  const isSaw = wave === "saw";
  const isPair = n.detune !== undefined;
  const step = hz(n.midi - (n.detune ?? 0) / 100) / RATE;
  const step2 = hz(n.midi + (n.detune ?? 0) / 100) / RATE;
  let phase = 0;
  let phase2 = 0.37;
  let low = 0;
  let mix = 1;
  const fall = n.decay === undefined ? 1 : Math.exp(-n.decay / RATE);
  let faded = 1;
  for (let from = 0;from < sound.length; from += BLOCK) {
    const to = Math.min(sound.length, from + BLOCK);
    const isHeld = from / RATE >= attack && to / RATE <= len;
    if (cutoff !== undefined)
      mix = 1 - Math.exp(-TAU * cutoff * (1 + (n.sweep ?? 0) * Math.exp(-from / RATE * 14)) / RATE);
    for (let i = from;i < to; i += 1) {
      let value = isSaw && phase >= step && phase <= 1 - step ? 2 * phase - 1 : osc(wave, phase, step);
      phase += step;
      if (phase >= 1)
        phase -= 1;
      if (isPair) {
        value += isSaw && phase2 >= step2 && phase2 <= 1 - step2 ? 2 * phase2 - 1 : osc(wave, phase2, step2);
        phase2 += step2;
        if (phase2 >= 1)
          phase2 -= 1;
      }
      low += (value - low) * mix;
      sound[i] = isHeld ? low * faded : low * faded * edge(i / RATE, len, { attack, release });
      faded *= fall;
    }
  }
  return { l: sound, r: sound };
}
const edge = (t, len, { attack, release }) => Math.min(1, t / attack) * (t > len ? Math.max(0, 1 - (t - len) / release) : 1);
function play(out, n) {
  const shape = { attack: n.attack ?? 0.004, release: n.release ?? RELEASE };
  const { left, right } = sides(n.detune === undefined ? n.gain : n.gain / 2, n.pan);
  const key = [n.wave, n.midi, n.len, shape.attack, shape.release, n.detune, n.decay, n.cutoff, n.sweep].join(" ");
  addTo(out, once(out.heard, key, () => voice(n, shape)), { at: Math.round(n.at * RATE), left, right });
}
function hiss(out, n) {
  const { l, r } = out;
  const isRising = n.isRising === true;
  const start = Math.round(n.at * RATE);
  const count = Math.min(out.l.length - start, Math.round(n.len * RATE));
  const { left, right } = sides(n.gain, n.pan);
  const lowMix = 1 - Math.exp(-TAU * (n.low ?? 16000) / RATE);
  const highMix = 1 - Math.exp(-TAU * (n.high ?? 20) / RATE);
  let seed = start * 2654435761 >>> 0 || 1;
  let low = 0;
  let under = 0;
  const fall = Math.exp(-(n.decay ?? 0) / RATE);
  const closing = count * 0.95;
  let faded = 1;
  for (let i = 0;i < count; i += 1) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    seed >>>= 0;
    low += (seed / 2147483648 - 1 - low) * lowMix;
    under += (low - under) * highMix;
    const env = isRising ? (i / count) ** 2 : i > closing ? faded * (1 - i / count) * 20 : faded;
    faded *= fall;
    const sample = (low - under) * env;
    l[start + i] = l[start + i] + sample * left;
    r[start + i] = r[start + i] + sample * right;
  }
}
function thud(count) {
  const sound = new Float64Array(count);
  let phase = 0;
  for (let i = 0;i < count; i += 1) {
    const t = i / RATE;
    phase += (46 + 120 * Math.exp(-t * 36)) / RATE;
    sound[i] = Math.sin(TAU * phase) * Math.exp(-t * 9) * Math.min(1, (count - i) / 400);
  }
  return { l: sound, r: sound };
}
function kick(out, at, gain) {
  const from = Math.round(at * RATE);
  const count = Math.max(0, Math.min(out.l.length - from, Math.round(0.34 * RATE)));
  addTo(out, once(out.heard, `kick ${count}`, () => thud(count)), { at: from, left: gain, right: gain });
}
function echo(wet) {
  const gap = Math.round(ECHO_S * RATE);
  const { l, r } = wet;
  const { length } = l;
  for (let i = gap, from = 0;i < length; i += 1, from += 1) {
    l[i] = l[i] + r[from] * ECHO_BACK;
    r[i] = r[i] + l[from] * ECHO_BACK;
  }
}
function ducking(length, kicks) {
  const gain = new Float32Array(length).fill(1);
  for (const at of kicks) {
    const start = Math.round(at * RATE);
    const count = Math.min(length - start, Math.round(0.4 * RATE));
    for (let i = 0;i < count; i += 1)
      gain[start + i] = Math.min(gain[start + i], 1 - DUCK.depth * Math.exp(-i / RATE * DUCK.fall));
  }
  return gain;
}
function mixdown(m) {
  echo(m.wet);
  const length = m.music.l.length;
  const duck = ducking(length, m.kicks);
  const out = { l: new Float32Array(length), r: new Float32Array(length) };
  let peak = 0;
  for (const side of ["l", "r"]) {
    const [music, wet, drums, mixed] = [m.music[side], m.wet[side], m.drums[side], out[side]];
    for (let i = 0;i < length; i += 1) {
      const sample = Math.tanh(((music[i] + wet[i]) * duck[i] + drums[i]) * DRIVE$1);
      mixed[i] = sample;
      if (sample > peak)
        peak = sample;
      else if (-sample > peak)
        peak = -sample;
    }
  }
  const fade = Math.round(FADE_S * RATE);
  const scale = CEILING / Math.max(peak, 0.000001);
  for (const side of ["l", "r"]) {
    const mixed = out[side];
    for (let i = 0;i < length; i += 1)
      mixed[i] = mixed[i] * (length - i < fade ? scale * (length - i) / fade : scale);
  }
  return out;
}
const CHUNK = 24000;
function wavBase64(track) {
  const frames = track.l.length;
  const bytes = new Uint8Array(44 + frames * 4);
  const view = new DataView(bytes.buffer);
  const tag = (at, text) => [...text].forEach((char, index) => view.setUint8(at + index, char.charCodeAt(0)));
  tag(0, "RIFF");
  view.setUint32(4, 36 + frames * 4, true);
  tag(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  tag(36, "data");
  view.setUint32(40, frames * 4, true);
  const samples = new Int16Array(bytes.buffer, 44);
  const { l, r } = track;
  for (let i = 0;i < frames; i += 1) {
    samples[i * 2] = Math.round(l[i] * 32767);
    samples[i * 2 + 1] = Math.round(r[i] * 32767);
  }
  let text = "";
  for (let at = 0;at < bytes.length; at += CHUNK)
    text += btoa(String.fromCharCode.apply(null, bytes.subarray(at, at + CHUNK)));
  return text;
}

const BAR = BEAT_S * 4;
const STEP = BAR / 16;
const BAR_STEPS = 16;
const COUNT_STEPS = { from: 2, to: 12 };
const ARP_GAIN = 1.7;
const LEAD_GAIN = 1.6;
const AM = { bass: 33, tones: [57, 60, 64, 67] };
const F = { bass: 29, tones: [53, 57, 60, 64] };
const C = { bass: 36, tones: [55, 60, 64, 67] };
const G = { bass: 31, tones: [55, 59, 62, 67] };
const HOOK = [[0, 76, 2], [2, 79, 2], [4, 81, 3], [7, 79, 1], [8, 76, 4], [12, 74, 2], [14, 72, 2], [16, 74, 2], [18, 76, 2], [20, 79, 4], [24, 76, 6]];
const ANSWER = [[0, 81, 2], [2, 79, 2], [4, 76, 4], [8, 79, 2], [10, 81, 2], [12, 84, 4], [16, 81, 2], [18, 79, 2], [20, 76, 2], [22, 74, 2], [24, 72, 8]];
const PENTA = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93];
const FOUR = "x...x...x...x...";
const BACK = "....x.......x...";
const OFF = "..x...x...x...x.";
const OPEN = "..o...o...o...o.";
const EIGHT = "x.x.x.x.x.x.x.x.";
const SIXTEEN = "xxxxxxxxxxxxxxxx";
const BOUNCE = "x.o.x.o.x.o.x.o.";
const PUSH = "x..x..x...x..x..";
const UP = [0, 1, 2, 3];
const UP_DOWN = [0, 1, 2, 3, 2, 1];
const CLIMB = [0, 1, 2, 3, 4, 5, 6, 7];
const STYLES = {
  intro: { pad: 2, keys: 1.4, arp: { order: UP, span: 2, lift: 12, wave: "tri", gain: 0.3 }, end: "riser" },
  prompts: { kick: FOUR, hat: OFF, bass: EIGHT, pad: 0.6, arp: { order: UP_DOWN, lift: 12, wave: "saw", gain: 0.11 }, hasCount: true },
  day: { kick: FOUR, clap: BACK, hat: OFF, bass: EIGHT, pad: 0.7, arp: { order: [0, 2, 1, 3], span: 2, lift: 12, wave: "saw", gain: 0.09 }, lead: { tune: HOOK, wave: "tri", lift: 0, gain: 0.21 } },
  weekday: { kick: FOUR, clap: BACK, hat: SIXTEEN, bass: "x..x..x.x..x..x.", stab: "..x..x....x..x..", pad: 0.5 },
  hour: { kick: "x.........x.....", snare: "........x.......", hat: BACK, pad: 1, keys: 1, lead: { tune: ANSWER, wave: "sine", lift: -12, gain: 0.24 }, tone: 0.45 },
  projects: { kick: FOUR, clap: BACK, hat: OPEN, bass: BOUNCE, pad: 0.6, arp: { order: UP, lift: 24, wave: "saw", gain: 0.07 }, lead: { tune: HOOK, wave: "saw", lift: 0, gain: 0.12 } },
  months: { kick: FOUR, hat: EIGHT, bass: EIGHT, pad: 0.7, arp: { order: CLIMB, lift: 12, wave: "saw", gain: 0.1 }, end: "roll" },
  tools: { kick: PUSH, clap: BACK, hat: SIXTEEN, bass: PUSH, stab: "..x...x.....x.x.", pad: 0.4 },
  code: { kick: FOUR, hat: SIXTEEN, bass: EIGHT, arp: { order: [0, 4, 2, 5, 1, 4, 3, 6], lift: 12, wave: "square", gain: 0.07 }, hasCount: true },
  crew: { kick: FOUR, snare: "....x..x....x.xx", bass: BOUNCE, bassWave: "square", arp: { order: UP_DOWN, span: 2, lift: 12, wave: "square", gain: 0.06 }, lead: { tune: HOOK, wave: "square", lift: 0, gain: 0.11 }, hasCount: true },
  hardest: { kick: FOUR, clap: BACK, hat: OFF, bass: "xxx.xxx.xxx.xxo.", lead: { tune: ANSWER, wave: "saw", lift: -12, gain: 0.13 }, tone: 0.7, hasCount: true },
  model: { kick: "x.......x.......", hat: EIGHT, bass: "x.......x.......", pad: 1, keys: 1, lead: { tune: ANSWER, wave: "tri", lift: 0, gain: 0.19 } },
  fun: { kick: FOUR, clap: BACK, hat: "x.xxx.xxx.xxx.xx", bass: BOUNCE, stab: OFF, lead: { tune: ANSWER, wave: "square", lift: 0, gain: 0.1 } },
  persona: { from: 1, kick: FOUR, clap: BACK, hat: OPEN, bass: EIGHT, pad: 1.4, keys: 1, arp: { order: UP, lift: 24, wave: "saw", gain: 0.07 }, lead: { tune: HOOK, wave: "saw", lift: 0, gain: 0.13 } },
  summary: { kick: FOUR, clap: BACK, hat: OPEN, bass: BOUNCE, pad: 1, arp: { order: UP_DOWN, lift: 12, wave: "saw", gain: 0.09 }, lead: { tune: HOOK, wave: "tri", lift: 0, gain: 0.2 }, hasRing: true }
};
function chordsOf(key, index, bars) {
  const pair = key === "intro" ? [F, G] : key === "persona" ? [F, G, AM] : key === "summary" ? [F, G, C] : index % 2 === 1 ? [AM, F] : [C, G];
  return Array.from({ length: bars }, (_, bar) => pair[Math.min(bar, pair.length - 1)]);
}
const hits = (pattern, mark) => [...pattern ?? ""].flatMap((char, step) => char === mark ? [step] : []);
function drumBar(b, { at, style }) {
  for (const step of hits(style.kick, "x")) {
    kick(b.drums, at + step * STEP, 0.7);
    b.kicks.push(at + step * STEP);
  }
  for (const step of hits(style.snare, "x")) {
    hiss(b.drums, { at: at + step * STEP, len: 0.2, gain: 0.3, high: 1400, decay: 20 });
    play(b.drums, { at: at + step * STEP, len: 0.05, midi: 55, wave: "tri", gain: 0.22, decay: 30 });
  }
  for (const step of hits(style.clap, "x"))
    hiss(b.drums, { at: at + step * STEP, len: 0.22, gain: 0.34, high: 900, low: 5000, decay: 24 });
  for (const step of hits(style.hat, "x"))
    hiss(b.drums, { at: at + step * STEP, len: 0.05, gain: step % 4 === 0 ? 0.26 : 0.18, high: 7000, decay: 70, pan: 0.25 });
  for (const step of hits(style.hat, "o"))
    hiss(b.drums, { at: at + step * STEP, len: 0.22, gain: 0.18, high: 6000, decay: 13, pan: -0.25 });
}
function bassBar(b, { at, chord, style, tone }) {
  for (const mark of ["x", "o"]) {
    for (const step of hits(style.bass, mark)) {
      const midi = chord.bass + (mark === "o" ? 12 : 0);
      const wave = style.bassWave ?? "saw";
      together(b.music, { at: at + step * STEP, len: STEP * 1.5 + RELEASE, gain: 1, key: `bass ${midi} ${wave} ${tone}` }, (alone) => {
        play(alone, { at: 0, len: STEP * 1.5, midi: midi + 12, wave, gain: 0.26, cutoff: 750 * tone, sweep: 2.5 });
        play(alone, { at: 0, len: STEP * 1.5, midi, wave: "sine", gain: 0.2 });
      });
    }
  }
}
const panOf = (index) => (index - 1.5) * 0.4;
function chordBar(b, { at, chord, style, tone }) {
  const strike = (out, o, note) => {
    together(out, { at: o.at, len: note.len + (note.release ?? RELEASE), gain: o.gain, key: `${o.name} ${chord.tones.join(" ")} ${tone}` }, (alone) => {
      chord.tones.forEach((midi, index) => play(alone, { ...note, at: 0, midi: midi + note.lift, gain: 1, pan: note.side * panOf(index) }));
    });
  };
  if (style.pad !== undefined)
    strike(b.music, { name: "pad", at, gain: style.pad * 0.13 }, { len: BAR, lift: 0, side: 1, wave: "saw", attack: 0.25, release: 0.5, cutoff: 2600 * tone, detune: 9 });
  for (const step of style.keys === undefined ? [] : [0, 6, 10])
    strike(b.wet, { name: "keys", at: at + step * STEP, gain: (style.keys ?? 0) * 0.13 }, { len: 0.5, lift: 0, side: -1, wave: "tri", decay: 4, cutoff: 3200 * tone });
  for (const step of hits(style.stab, "x"))
    strike(b.wet, { name: "stab", at: at + step * STEP, gain: 0.15 }, { len: 0.12, lift: 12, side: -1, wave: "saw", decay: 12, cutoff: 3000 * tone, sweep: 3 });
}
function arpBar(b, { at, chord, tone }, o) {
  const span = o.arp.span ?? 1;
  for (let step = 0;step < BAR_STEPS; step += span) {
    const turn = (o.bar * BAR_STEPS + step) / span;
    const place = o.arp.order[turn % o.arp.order.length];
    const midi = chord.tones[place % chord.tones.length] + 12 * Math.floor(place / chord.tones.length) + o.arp.lift;
    play(b.wet, { at: at + step * STEP, len: STEP * span * 0.9, midi, wave: o.arp.wave, gain: o.arp.gain * ARP_GAIN, pan: turn % 2 === 0 ? -0.35 : 0.35, decay: 9 / span, cutoff: 2800 * tone, sweep: 4 });
  }
}
function leadFrom(b, o) {
  for (let loop = 0;loop * 2 * BAR_STEPS < o.steps; loop += 1) {
    for (const [step, midi, length] of o.lead.tune) {
      const place = loop * 2 * BAR_STEPS + step;
      if (place < o.steps)
        play(b.wet, { at: o.at + place * STEP, len: Math.min(length, o.steps - place) * STEP * 0.92, midi: midi + o.lead.lift, wave: o.lead.wave, gain: o.lead.gain * LEAD_GAIN, attack: 0.012, release: 0.09, cutoff: 4800 * o.tone });
    }
  }
}
function countUp(b, at) {
  for (let step = COUNT_STEPS.from;step < COUNT_STEPS.to; step += 1)
    play(b.wet, { at: at + step * STEP, len: 0.05, midi: PENTA[step - COUNT_STEPS.from], wave: "square", gain: 0.06 + step * 0.005, decay: 26, cutoff: 5000 });
  for (const midi of [84, 91])
    play(b.wet, { at: at + COUNT_STEPS.to * STEP, len: 0.7, midi, wave: "sine", gain: 0.13, decay: 5 });
}
function roll(b, at, steps) {
  for (let step = 0;step < steps; step += 1)
    hiss(b.drums, { at: at + step * STEP, len: 0.11, gain: 0.07 + 0.24 * (step / steps), high: 1400, decay: 26 });
}
function landing(b, at, gain) {
  hiss(b.drums, { at, len: 1.1, gain, high: 4500, decay: 5 });
}
function ring(b, at, chord) {
  kick(b.drums, at, 0.9);
  b.kicks.push(at);
  landing(b, at, 0.3);
  play(b.music, { at, len: BAR, midi: chord.bass, wave: "sine", gain: 0.34, release: 0.4 });
  chord.tones.forEach((midi, index) => {
    play(b.music, { at, len: BAR, midi, wave: "saw", gain: 0.1, pan: panOf(index), attack: 0.01, release: 0.3, cutoff: 2200, sweep: 2, detune: 9 });
    play(b.wet, { at: at + index * BEAT_S * 0.5, len: 1, midi: midi + 24, wave: "sine", gain: 0.14, decay: 3.5 });
  });
}
function pageInto(b, page, o) {
  const style = STYLES[page.key] ?? STYLES["day"];
  const steps = Math.round(page.dur / STEP);
  const bars = Math.ceil(steps / BAR_STEPS);
  const chords = chordsOf(page.key, o.index, bars);
  const from = style.from ?? 0;
  const tone = style.tone ?? 1;
  chords.forEach((chord, bar) => {
    const part = { at: o.at + bar * BAR, chord, style, tone };
    if (style.hasRing === true && bar === bars - 1)
      return ring(b, part.at, chord);
    chordBar(b, part);
    if (bar < from)
      return;
    drumBar(b, part);
    bassBar(b, part);
    if (style.arp !== undefined)
      arpBar(b, part, { arp: style.arp, bar });
  });
  if (o.index > 0)
    landing(b, o.at, 0.13);
  if (style.lead !== undefined)
    leadFrom(b, { at: o.at + from * BAR, steps: (bars - from - (style.hasRing === true ? 1 : 0)) * BAR_STEPS, lead: style.lead, tone });
  if (style.hasCount === true)
    countUp(b, o.at);
  if (from > 0) {
    hiss(b.drums, { at: o.at, len: from * BAR, gain: 0.2, high: 1800, isRising: true });
    roll(b, o.at + from * BAR - BAR / 2, BAR_STEPS / 2);
    landing(b, o.at + from * BAR, 0.3);
  }
  if (style.end === "riser")
    hiss(b.drums, { at: o.at + page.dur - BAR, len: BAR, gain: 0.2, high: 1800, isRising: true });
  if (style.end === "roll")
    roll(b, o.at + page.dur - BAR / 2, BAR_STEPS / 2);
}
function scoreFor(pages) {
  const total = pages.reduce((sum, page) => sum + page.dur, 0);
  const heard = new Map;
  const b = { music: bus(total, heard), wet: bus(total, heard), drums: bus(total, heard), kicks: [] };
  let at = 0;
  pages.forEach((page, index) => {
    pageInto(b, page, { at, index });
    at += page.dur;
  });
  return wavBase64(mixdown(b));
}

const MID = W / 2;
const CRAB_W = 30;
const SEGMENT = { y: 24, h: 5, gap: 4 };
const REVEAL_S = 2;
function funSlide({ w, t }) {
  const s = storyWords();
  const rows = [
    { value: compact(w.rightCount), label: s.funRight(w.rightCount), on: w.rightCount > 0 },
    { value: compact(w.stops), label: s.funStops(w.stops), on: w.stops > 0 },
    { value: compact(w.longestChat), label: s.funChat(w.longestChat), on: true },
    { value: `~$${compact(w.costUsd)}`, label: s.funCost(w.costUsd), on: w.costUsd > 0 }
  ].filter((row) => row.on);
  const body = rows.map((row, index) => {
    const y = 120 + index * 200;
    return rise(txt(row.value, { x: PAD, y: y + 100, size: fitSize(row.value, 96, INNER), fill: index % 2 === 0 ? C$1.amber : C$1.cream, isDisplay: true }) + txt(fitBody(row.label, 27, INNER), { x: PAD, y: y + 145, size: 27, fill: C$1.cream }), ease(t, 0.15 + index * 0.55));
  });
  return [sheet(C$1.violet), circle(W, H, 130 + pulse(t) * 16, C$1.rose), circle(0, 0, 90 + pulse(t + 0.25) * 10, C$1.sky, 0.55), body.join("")].join("");
}
function personaSlide({ w, t, step }) {
  const s = storyWords();
  const scale = 8;
  const name = personaName(w.persona);
  return [
    sheet(C$1.ink),
    dust(t, C$1.cream),
    circle(MID, 540, 480 * ease(t, 0.5, REVEAL_S - 0.5) + pulse(t) * 12, C$1.clay),
    rise(txt(s.persona, { x: MID, y: 90, size: 32, fill: C$1.cream, isBold: true, anchor: "middle" }), ease(t, 0)),
    pop(txt(name, { x: MID, y: 270, size: fitSize(name, 90, INNER), fill: C$1.ink, isDisplay: true, anchor: "middle" }), t, { start: REVEAL_S, x: MID, y: 240 }),
    rise(agentCrab(w.agents[0], 1, { x: MID - CRAB_W * scale / 2, y: 345, scale, step }), ease(t, REVEAL_S + 0.2)),
    rise(quote(personaLine(w.persona), { y: 690, fill: C$1.ink, size: 30, lines: 3, anchor: "middle" }), ease(t, REVEAL_S + 0.7)),
    burst(t, { start: REVEAL_S, x: MID, y: 300 })
  ].join("");
}
function statGrid(w, y) {
  const s = storyWords().stats;
  const stats = [
    { value: compact(w.prompts), label: s.prompts(w.prompts) },
    { value: compact(w.sessions), label: s.chats(w.sessions) },
    { value: String(w.activeDays), label: s.days(w.activeDays) },
    { value: String(w.streak), label: s.streak(w.streak) },
    { value: w.linesAdded > 0 ? compact(w.linesAdded) : "—", label: s.lines(w.linesAdded) },
    { value: compact(w.agentRuns), label: s.agents(w.agentRuns) }
  ];
  return stats.map((stat, index) => {
    const x = PAD + index % 3 * (INNER / 3);
    const top = y + Math.floor(index / 3) * 104;
    return txt(stat.value, { x, y: top + 44, size: fitSize(stat.value, 44, INNER / 3 - 12), fill: C$1.amber, isDisplay: true }) + txt(stat.label, { x, y: top + 76, size: 21, fill: C$1.cream });
  }).join("");
}
function topList(o) {
  const room = INNER / 2 - 14;
  const rows = o.rows.map((row, index) => txt(fitBody(`${index + 1}. ${row}`, 24, room), { x: o.x, y: o.y + 40 + index * 36, size: 24, fill: C$1.cream, isBold: index === 0 }));
  return txt(o.title, { x: o.x, y: o.y, size: 21, fill: C$1.cream, opacity: 0.65 }) + rows.join("");
}
function summarySlide({ w, t, isNamed, step }) {
  const s = storyWords();
  const labels = projectLabels(w, isNamed);
  const name = personaName(w.persona);
  const crabX = W - PAD - CRAB_W * 3.4;
  return [
    sheet(C$1.ink),
    box({ x: 0, y: 0, w: W, h: 330, fill: C$1.clay }),
    rise(txt(s.shareTitle(w.year), { x: PAD, y: 110, size: 27, fill: C$1.ink, isBold: true }), ease(t, 0)),
    rise(txt(name, { x: PAD, y: 205, size: fitSize(name, 72, INNER - 60), fill: C$1.ink, isDisplay: true }), ease(t, 0.2)),
    rise(quote(personaLine(w.persona), { y: 256, fill: C$1.ink, size: 23 }), ease(t, 0.4)),
    agentCrab(w.agents[0], 1, { x: crabX, y: 50, scale: 3.4, step }),
    burst(t, { start: 0.1, x: MID, y: 330 }),
    rise(statGrid(w, 365), ease(t, 0.6)),
    rise(topList({ x: PAD, y: 625, title: s.shareProjects, rows: w.projects.slice(0, 3).map((row) => labels.get(row.name) ?? row.name) }) + topList({ x: PAD + INNER / 2 + 14, y: 625, title: s.shareTools, rows: w.tools.slice(0, 3).map((row) => toolName(row.name)) }), ease(t, 0.9)),
    rise(pixelText("modz", { x: PAD, y: 860, cell: 4, paint: "edit" }) + txt("/wrapped", { x: W - PAD, y: 885, size: 25, fill: C$1.cream, anchor: "end" }), ease(t, 1.2))
  ].join("");
}
const hasAgents = (w) => w.agentRuns > 0;
const PAGE_S = 4;
const LONG_PAGE_S = 6;
const SLIDES = [
  { key: "intro", draw: introSlide, dur: PAGE_S },
  { key: "prompts", draw: promptsSlide, dur: PAGE_S },
  { key: "day", draw: daySlide, dur: PAGE_S, isFor: (w) => w.busiestDay !== null },
  { key: "weekday", draw: weekdaySlide, dur: PAGE_S },
  { key: "hour", draw: hourSlide, dur: PAGE_S },
  { key: "projects", isLight: true, draw: projectsSlide, dur: PAGE_S, isFor: (w) => w.projects.length > 0 },
  { key: "months", draw: monthsSlide, dur: PAGE_S, isFor: (w) => w.months.length > 1 },
  { key: "tools", isLight: true, draw: toolsSlide, dur: PAGE_S, isFor: (w) => w.tools.length > 0 },
  { key: "code", draw: codeSlide, dur: PAGE_S, isFor: (w) => w.linesAdded > 0 },
  { key: "crew", draw: crewSlide, dur: PAGE_S, isFor: hasAgents },
  { key: "hardest", draw: hardestSlide, dur: PAGE_S, isFor: (w) => w.hardest !== null },
  { key: "model", isLight: true, draw: modelSlide, dur: PAGE_S, isFor: (w) => w.models.length > 0 },
  { key: "fun", draw: funSlide, dur: PAGE_S },
  { key: "persona", draw: personaSlide, dur: LONG_PAGE_S },
  { key: "summary", draw: summarySlide, dur: LONG_PAGE_S }
];
const slidesFor = (w) => SLIDES.filter((slide) => slide.isFor === undefined || slide.isFor(w));
function segments(slides, at, share) {
  const count = slides.length;
  const width = (W - 2 * 16 - (count - 1) * SEGMENT.gap) / count;
  const fill = slides[at]?.isLight === true ? C$1.ink : C$1.white;
  let body = "";
  for (let index = 0;index < count; index += 1) {
    const x = 16 + index * (width + SEGMENT.gap);
    const done = index < at ? 1 : index === at ? share : 0;
    body += box({ x, y: SEGMENT.y, w: width, h: SEGMENT.h, r: 2.5, fill, opacity: 0.3 });
    if (done > 0)
      body += box({ x, y: SEGMENT.y, w: width * done, h: SEGMENT.h, r: 2.5, fill });
  }
  return body;
}
const PX_PER_COLUMN = 9;
const PX_PER_ROW = 18;
const UNSAID_ROOM_PX = 590;
const CONTROLS_PX = 190;
const PAGE_MIN = 180;
const PAGE_MAX = 400;
function pageWidth(columns, rows) {
  const across = Math.min(PAGE_MAX, columns * PX_PER_COLUMN);
  const room = (rows > 0 ? rows * PX_PER_ROW : UNSAID_ROOM_PX) - CONTROLS_PX;
  return Math.round(Math.min(across, Math.max(PAGE_MIN, room * W / H)));
}
function pagePic(spec, index, width) {
  const slides = slidesFor(spec.wrapped);
  const at = Math.max(0, Math.min(slides.length - 1, index));
  const slide = slides[at];
  const body = slide.draw({ w: spec.wrapped, isNamed: spec.isNamed, t: SETTLED, step: 0 }) + segments(slides, at, 1);
  const pic = toPic({ body, width: W, height: H, alt: words().title(spec.wrapped.year) });
  const height = Math.round(width * H / W);
  return { ...pic, width, height, source: pic.source.replace(`width="${W}" height="${H}"`, `width="${width}" height="${height}"`) };
}
const summaryPic = (spec) => toPic({ body: summarySlide({ w: spec.wrapped, isNamed: spec.isNamed, t: SETTLED, step: 0 }), width: W, height: H, alt: words().title(spec.wrapped.year) });

const FPS = 60;
const STEP_FPS = 8;
const SLIDE_S = 0.45;
const frameCount = (slides) => Math.round(slides.reduce((sum, slide) => sum + slide.dur, 0) * FPS);
function pageBody(spec, slide, t, step) {
  return slide.draw({ w: spec.wrapped, isNamed: spec.isNamed, t, step });
}
function frameBody(spec, slides, at) {
  const slide = slides[at.index];
  const page = pageBody(spec, slide, at.t, at.step);
  const before = slides[at.index - 1];
  const moved = before === undefined ? 1 : ease(at.t, 0, SLIDE_S);
  const layers = moved >= 1 || before === undefined ? page : `<g transform="translate(0 ${(-(H * 0.25) * moved).toFixed(2)})">${pageBody(spec, before, before.dur + at.t, at.step)}</g><g transform="translate(0 ${(H * (1 - moved)).toFixed(2)})">${page}</g>`;
  return layers + segments(slides, at.index, at.t / slide.dur);
}
function frameAt(spec, slides, frame) {
  let t = frame / FPS;
  let index = 0;
  while (index < slides.length - 1 && t >= slides[index].dur) {
    t -= slides[index].dur;
    index += 1;
  }
  const body = frameBody(spec, slides, { index, t: Math.min(t, slides[index].dur), step: Math.floor(frame * STEP_FPS / FPS) });
  return standalone(frameSvg(body));
}
function frameSvg(body) {
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="">${body}</svg>`;
  return { source, width: W, height: H, alt: "" };
}
const BATCH = 120;
const SCALE$1 = 2;
const pad = (value) => String(value).padStart(5, "0");
function fail(what, ran) {
  if (ran.exitCode !== 0)
    throw new Error(`${what}: ${ran.stderr.trim().slice(-160) || `exit ${ran.exitCode}`}`);
}
function* holdsOf(spec) {
  const slides = slidesFor(spec.wrapped);
  let last = null;
  for (let frame = 0;frame < frameCount(slides); frame += 1) {
    const source = frameAt(spec, slides, frame);
    if (last !== null && last.source === source) {
      last.frames += 1;
      continue;
    }
    if (last !== null)
      yield last;
    last = { source, frames: 1 };
  }
  if (last !== null)
    yield last;
}
async function flush(io, dir, paths) {
  if (paths.length > 0)
    fail("sips", await io.run(["sips", "-s", "format", "png", "-z", String(H * SCALE$1), String(W * SCALE$1), ...paths, "--out", dir]));
}
async function drawFrames(io, spec, dir) {
  const holds = [];
  const total = frameCount(slidesFor(spec.wrapped));
  let made = 0;
  const batch = { paths: [], start: 0 };
  for (const hold of holdsOf(spec)) {
    const path = `${dir}/f${pad(holds.length)}.svg`;
    await io.write(path, hold.source);
    holds.push({ frames: hold.frames });
    batch.paths.push(path);
    made += hold.frames;
    if (batch.paths.length < BATCH)
      continue;
    await flush(io, dir, batch.paths);
    batch.paths = [];
    await io.progress(made, total);
  }
  await flush(io, dir, batch.paths);
  return holds;
}
function concatList(dir, holds) {
  const lines = holds.flatMap((hold, index) => [`file '${dir}/f${pad(index)}.png'`, `duration ${(hold.frames / FPS).toFixed(5)}`]);
  const last = holds.length - 1;
  return [...lines, `file '${dir}/f${pad(last)}.png'`, ""].join(`
`);
}
async function makeFilm(io, spec, where) {
  const holds = await drawFrames(io, spec, where.dir);
  const list = `${where.dir}/list.txt`;
  await io.write(list, concatList(where.dir, holds));
  const sound = `${where.dir}/score.wav`;
  await io.write(`${sound}.b64`, scoreFor(slidesFor(spec.wrapped)));
  fail("base64", await io.run(["base64", "-d", "-i", `${sound}.b64`, "-o", sound]));
  const argv = ["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-i", sound, "-vf", `fps=${FPS},format=yuv420p`, "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", where.out];
  fail("ffmpeg", await io.run(argv));
}

function filmLine(film) {
  const t = words();
  if (film.status === "making")
    return t.filmMaking(film.made, film.total);
  return film.status === "ready" ? t.filmReady(film.path) : t.filmFailed(film.reason);
}

function stateTree(ui, lines) {
  const { Box, Text } = ui;
  return h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, h(Text, {
    bold: true
  }, lines.title), lines.hint !== undefined && h(Text, {
    dimColor: true
  }, lines.hint));
}
function linesOf(view) {
  const t = words();
  if (view.status === "reading")
    return { title: t.reading(view.year), hint: t.readingHint };
  if (view.status === "empty")
    return { title: t.empty(view.year), hint: t.emptyHint };
  if (view.status === "failed")
    return { title: t.failed, hint: view.reason };
  return { title: t.idle };
}

const EDITORS = ["Antigravity IDE", "Antigravity", "Cursor", "Visual Studio Code", "Zed", "TextEdit"];
const FILE_ONLY = new Set(["TextEdit"]);
const XCODE_NAME = /^xcode/i;
const XCODE_ID = "com.apple.dt.Xcode";
const BUNDLE = /\.(app|prefPane|saver|xcodeproj|xcworkspace|playground|xcassets|xcdatamodeld|docc)\/?$/i;
const PICTURE = /\.(png|jpe?g|gif|webp|heic|heif|tiff?|bmp|pdf|ico|icns|psd)$/i;
const MEDIA = /\.(mp4|mov|m4v|webm|mp3|m4a|wav|aiff?|flac|ogg)$/i;
const INSTALLER = /\.(pkg|mpkg|dmg)$/i;
const ARCHIVE = /\.(zip|gz|tgz|bz2|xz|7z|rar|tar)$/i;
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
  if (ARCHIVE.test(path))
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
const reveal = (path) => ["open", "-R", "--", path];
async function macArgv(io, req) {
  const { path } = req;
  if (isBundle(path))
    return { argv: reveal(path) };
  const kind = req.isDir ? "editor" : openerKind(path);
  if (kind === "installer")
    return { refused: "installer" };
  if (kind === "archive")
    return { argv: reveal(path) };
  if (kind === "picture")
    return { argv: ["open", "-a", "Preview", "--", path] };
  if (kind === "media")
    return { argv: ["open", "-a", "QuickTime Player", "--", path] };
  if (kind === "own")
    return { argv: ["open", "--", path] };
  const app = await editorFor(io, editorOrder(req.chosen, req.isDir));
  return app === null ? { argv: reveal(path), isShownOnly: true } : { argv: ["open", "-a", app, "--", path] };
}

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
const noteOf = (why) => pick(NOTES)[why];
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
    return { ok: false, why: "refused", note: noteOf("refused") };
  return { argv: plan.argv, init: { timeoutMs: OPEN_MS }, ..."isShownOnly" in plan ? { isShownOnly: true } : {} };
}
async function openPath(io, req) {
  const cmd = await openArgv(io, req);
  if ("ok" in cmd)
    return cmd;
  try {
    const run = await io.run(cmd.argv, cmd.init);
    if (run.exitCode === 0)
      return cmd.isShownOnly ? { ok: false, why: "shown", note: noteOf("shown") } : { ok: true };
    const detail = run.stderr.trim().split(`
`)[0] ?? "";
    return { ok: false, why: "failed", exitCode: run.exitCode, ...detail === "" ? {} : { detail } };
  } catch (error) {
    return { ok: false, why: "failed", detail: error instanceof Error ? error.message : String(error) };
  }
}

const NOT_OPENED = {
  en: (path) => `The video is ready but did not open by itself: ${path}`,
  tr: (path) => `Video hazır ama kendiliğinden açılmadı: ${path}`
};
async function openVideo($, path) {
  const io = { os: "darwin", run: (argv, init) => $.process.run(argv, init), stat: (p) => $.fs.stat(p) };
  const done = await openPath(io, { target: path });
  if (!done.ok)
    $.ui.toast(done.note ?? pick(NOT_OPENED)(path));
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

const DRIVE = /^[A-Za-z]:(?=[\\/]|$)/;
const UNC = /^\\\\[^\\/]+[\\/]/;
const isWindowsPath = (path) => DRIVE.test(path) || UNC.test(path);
const slashed = (path) => isWindowsPath(path) ? path.replace(/\\/g, "/") : path;
const homeFrom = async (get) => await get("HOME") || await get("USERPROFILE") || "";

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
const isAskedFor = (value, pane) => paneOf(value) === pane;
function isOffStage(value, pane) {
  const staged = paneOf(value);
  return staged !== null && staged !== pane;
}
const shownOf = (pane, at) => ({ pane, at });

const NOT_COPIED = 4;
const TIMEOUT_MS$1 = 60000;
const script = (width, height, scale) => `$ErrorActionPreference = 'Stop'
$svg = [IO.Path]::GetFullPath($env:WRAPPED_SVG)
$png = [IO.Path]::GetFullPath($env:WRAPPED_PNG)
$edge = @(\${env:ProgramFiles(x86)}, $env:ProgramFiles, $env:LOCALAPPDATA) | Where-Object { $_ } | ForEach-Object { Join-Path $_ 'Microsoft\\Edge\\Application\\msedge.exe' } | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $edge) { exit 3 }
if (Test-Path -LiteralPath $png) { Remove-Item -LiteralPath $png }
$own = Join-Path ([IO.Path]::GetTempPath()) ('wrapped-edge-' + $PID)
$q = [char]34
$flags = '--headless', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=${scale}', '--window-size=${width},${height}', ('--user-data-dir=' + $q + $own + $q), ('--screenshot=' + $q + $png + $q), ([Uri]$svg).AbsoluteUri
$run = Start-Process -FilePath $edge -ArgumentList $flags -WindowStyle Hidden -PassThru
[void]$run.WaitForExit(30000)
if (-not $run.HasExited) { $run.Kill() }
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$image = $null
for ($try = 0; $try -lt 20 -and -not $image; $try += 1) { try { $image = [Drawing.Image]::FromFile($png) } catch { Start-Sleep -Milliseconds 250 } }
Remove-Item -LiteralPath $own -Recurse -Force -ErrorAction SilentlyContinue
if (-not $image) { exit 3 }
try { [Windows.Forms.Clipboard]::SetImage($image) } catch { exit ${NOT_COPIED} } finally { $image.Dispose() }
exit 0`;
async function windowsImage(run, o) {
  const argv = ["powershell", "-NoProfile", "-NonInteractive", "-STA", "-Command", script(o.width, o.height, o.scale)];
  const ran = await run(argv, TIMEOUT_MS$1, { WRAPPED_SVG: o.svg, WRAPPED_PNG: o.png }).catch(() => null);
  if (ran?.exitCode === 0)
    return "copied";
  return ran?.exitCode === NOT_COPIED ? "saved" : "none";
}

const SCALE = 2;
const TIMEOUT_MS = 30000;
const REPO = "https://github.com/partalemre/MODZ";
const POST_URL = "https://x.com/intent/post";
const why$1 = (error) => error instanceof Error ? error.message : String(error);
async function macImage(io, stem) {
  const made = await io.run(["sips", "-s", "format", "png", "-z", String(H * SCALE), String(W * SCALE), `${stem}.svg`, "--out", `${stem}.png`], TIMEOUT_MS).catch(() => null);
  if (made?.exitCode !== 0)
    return { path: `${stem}.svg`, isCopied: false };
  const script = `set the clipboard to (read (POSIX file ${JSON.stringify(`${stem}.png`)}) as «class PNGf»)`;
  const ran = await io.run(["osascript", "-e", script], TIMEOUT_MS).catch(() => null);
  return { path: `${stem}.png`, isCopied: ran?.exitCode === 0 };
}
async function winImage(io, stem) {
  const done = await windowsImage(io.run, { svg: `${stem}.svg`, png: `${stem}.png`, width: W, height: H, scale: SCALE });
  return { path: `${stem}.${done === "none" ? "svg" : "png"}`, isCopied: done === "copied" };
}
async function savedImage(io, spec) {
  const home = await io.home();
  if (typeof home !== "string" || home === "")
    throw new Error("HOME is not set");
  const isWindows = await io.isWindows();
  const name = `wrapped-${spec.wrapped.year}`;
  const stem = isWindows ? `${home.replace(/\//g, "\\")}\\Downloads\\${name}` : `${home}/Downloads/${name}`;
  await io.write(`${stem}.svg`, standalone(summaryPic(spec)));
  return isWindows ? winImage(io, stem) : macImage(io, stem);
}
function postUrl(spec) {
  const w = spec.wrapped;
  const text = panelWords().post(w.year, personaName(w.persona), w.prompts, w.activeDays, w.agentRuns);
  return `${POST_URL}?text=${encodeURIComponent(text)}&url=${encodeURIComponent(REPO)}`;
}
async function copyImage(io, spec) {
  try {
    const { path, isCopied } = await savedImage(io, spec);
    return { kind: isCopied ? "copied" : "copyFailed", path };
  } catch (error) {
    return { kind: "failed", reason: why$1(error) };
  }
}
async function shareOnX(io, spec) {
  const copied = await copyImage(io, spec);
  if (copied.kind === "failed")
    return copied;
  const isWindows = await io.isWindows();
  const open = openCommand(isWindows ? "win32" : "darwin", postUrl(spec));
  const ran = await io.run(open.argv, open.init.timeoutMs, open.init.env).catch(() => null);
  return ran?.exitCode === 0 && copied.kind === "copied" ? { kind: "posted", path: copied.path, pasteKey: isWindows ? "Ctrl+V" : "Cmd+V" } : copied;
}
function sharedLine(shared) {
  const t = panelWords();
  if (shared.kind === "failed")
    return shared.reason;
  if (shared.kind === "making")
    return t.makingImage;
  if (shared.kind === "copied")
    return t.copiedImage(shared.path);
  return shared.kind === "posted" ? t.sharedX(shared.pasteKey) : t.copyFailed(shared.path);
}

const JSONL = ".jsonl";
const META$1 = ".meta.json";
const AWK = String.raw`
function grab(re, line) { return match(line, re) ? substr(line, RSTART, RLENGTH) : "" }
function value(frag) { sub(/^"[^"]*":"?/, "", frag); sub(/"$/, "", frag); return frag }
function hour(line) { return substr(value(grab("\"timestamp\":\"[^\"]*\"", line)), 1, 13) }
function isStop(line) { return index(line, "\"text\":\"[Request interrupted by user") || index(line, "\"content\":\"[Request interrupted by user") }
function isRight(line) { return index(line, "absolutely right") || index(line, "You\047re right") || index(line, "akl\304\261s\304\261n") }
function inYear(h) { return h >= B[1] && h < B[13] }
function monthOf(h,  i) { for (i = 12; i > 1; i--) if (h >= B[i]) break; return YEAR "-" sprintf("%02d", i) }
BEGIN { FS = "\n"; split(BOUNDS, B, ","); while ((getline path < "-") > 0) ARGV[ARGC++] = path }
FNR == 1 { inAgent = FILENAME ~ /\/subagents\// }
FILENAME ~ /\.meta\.json$/ {
  key = FILENAME; sub(/\.meta\.json$/, ".jsonl", key)
  typeOf[key] = value(grab("\"agentType\":\"[^\"]*\"", $0))
  d = grab("\"description\":\"([^\"\\\\]|\\\\.)*\"", $0); sub(/^"description":"/, "", d); sub(/"$/, "", d); descOf[key] = d
  next
}
index($0, "\"type\":\"cost-state\"") {
  start = value(grab("\"startTime\":[0-9]+", $0)); if (start == "") start = FILENAME
  cost = value(grab("\"totalCostUSD\":[0-9.]+", $0)) + 0; if (cost > costOf[start]) costOf[start] = cost
  add = value(grab("\"totalLinesAdded\":[0-9]+", $0)) + 0; if (add > addOf[start]) addOf[start] = add
  fileOf[start] = FILENAME
  next
}
index($0, "\"type\":\"user\"") {
  h = hour($0); if (!inYear(h)) next
  if (inAgent) { if (!(FILENAME in runMonth)) runMonth[FILENAME] = monthOf(h); next }
  if (index($0, "\"isSidechain\":true") || index($0, "\"isMeta\":true")) next
  id = value(grab("\"uuid\":\"[^\"]*\"", $0)); if (id != "" && seen[id]++) next
  if (isStop($0)) { stops++; next }
  if (index($0, "\"toolUseResult\"") || index($0, "\"tool_result\"") || index($0, "\"promptSource\":\"system\"")) next
  if (index($0, "\"origin\":{\"kind\":\"") && !index($0, "\"origin\":{\"kind\":\"human\"")) next
  prompts[h]++; promptsOf[FILENAME]++
  c = value(grab("\"cwd\":\"[^\"]*\"", $0)); if (c != "") { sub(/\/\.claude\/worktrees\/.*/, "", c); place[c]++; monthPlace[monthOf(h) SUBSEP c]++ }
  next
}
index($0, "\"type\":\"assistant\"") {
  h = hour($0); if (!inYear(h)) next
  isActive[FILENAME] = 1
  id = value(grab("\"id\":\"msg_[A-Za-z0-9]+\"", $0))
  if (id != "" && !seen[id]++) { replies[h]++; m = value(grab("\"model\":\"claude-[^\"]*\"", $0)); if (m != "") models[m]++; if (inAgent && m != "" && !(FILENAME in modelOf)) modelOf[FILENAME] = m; k = value(grab("\"output_tokens\":[0-9]+", $0)) + 0; out += k; if (inAgent) workTokens[FILENAME] += k }
  if (index($0, "\"content\":[{\"type\":\"text\",\"text\":\"") && !inAgent && isRight($0) && !said[id]++) right++
  rest = $0
  while (match(rest, /"type":"tool_use","id":"toolu_[A-Za-z0-9_-]+","name":"[^"]+"/)) {
    use = substr(rest, RSTART, RLENGTH); rest = substr(rest, RSTART + RLENGTH)
    t = use; sub(/^.*"id":"/, "", t); sub(/".*$/, "", t)
    if (seen[t]++) continue
    n = use; sub(/^.*"name":"/, "", n); sub(/"$/, "", n)
    tools[n]++
    if (inAgent) workTools[FILENAME]++
    if ((n == "Edit" || n == "Write" || n == "MultiEdit") && match(rest, /"file_path":"[^"]+"/) && RSTART < 60) files[value(substr(rest, RSTART, RLENGTH))]++
  }
}
END {
  for (s in costOf) if (isActive[fileOf[s]]) { cost += costOf[s]; added += addOf[s] }
  print "X\t" stops + 0 "\t" right + 0 "\t" cost + 0 "\t" added + 0 "\t" out + 0
  for (f in runMonth) {
    t = typeOf[f]; if (t == "") t = "agent"
    runs[t]++; typeTools[t] += workTools[f]; typeTokens[t] += workTokens[f]; monthRuns[runMonth[f] SUBSEP t]++
    if (f in modelOf) typeModel[t SUBSEP modelOf[f]]++
    if (best == "" || workTools[f] > workTools[best]) best = f
  }
  if (best != "") { t = typeOf[best]; if (t == "") t = "agent"; print "B\t" t "\t" workTools[best] + 0 "\t" workTokens[best] + 0 "\t" descOf[best] "\t" modelOf[best] }
  for (k in typeModel) { split(k, part, SUBSEP); if (typeModel[k] > topRuns[part[1]] || (typeModel[k] == topRuns[part[1]] && part[2] < topModel[part[1]])) { topRuns[part[1]] = typeModel[k]; topModel[part[1]] = part[2] } }
  for (t in runs) print "G\t" t "\t" runs[t] "\t" typeTools[t] + 0 "\t" typeTokens[t] + 0 "\t" topModel[t]
  for (m in monthRuns) { split(m, part, SUBSEP); print "N\t" part[1] "\t" part[2] "\t" monthRuns[m] }
  for (m in monthPlace) { split(m, part, SUBSEP); print "M\t" part[1] "\t" part[2] "\t" monthPlace[m] }
  for (h in prompts) print "P\t" h "\t" prompts[h]
  for (h in replies) print "R\t" h "\t" replies[h]
  for (n in tools) print "T\t" n "\t" tools[n]
  for (n in models) print "O\t" n "\t" models[n]
  for (c in place) print "C\t" c "\t" place[c]
  for (f in promptsOf) print "S\t" promptsOf[f]
  for (f in files) if (files[f] > 1) print "F\t" f "\t" files[f]
}
`;
const MONTHS = 12;
const utcHour = (ms) => new Date(ms).toISOString().slice(0, 13);
function yearBounds(year) {
  return Array.from({ length: MONTHS + 1 }, (_, month) => utcHour(new Date(year, month, 1).getTime()));
}
async function projectFiles(list, dir, sinceMs) {
  const entries = await list(dir);
  const paths = [];
  for (const entry of entries) {
    if (entry.kind === "file" && entry.name.endsWith(JSONL) && entry.mtimeMs >= sinceMs)
      paths.push(`${dir}/${entry.name}`);
    if (entry.kind !== "dir")
      continue;
    const inside = await list(`${dir}/${entry.name}/subagents`).catch(() => []);
    for (const agent of inside)
      if ((agent.name.endsWith(JSONL) || agent.name.endsWith(META$1)) && agent.mtimeMs >= sinceMs)
        paths.push(`${dir}/${entry.name}/subagents/${agent.name}`);
  }
  return paths;
}
async function transcriptPaths(list, root, sinceMs) {
  const paths = [];
  for (const project of await list(root))
    if (project.kind === "dir")
      paths.push(...await projectFiles(list, `${root}/${project.name}`, sinceMs));
  return [...paths.filter((path) => path.endsWith(META$1)), ...paths.filter((path) => !path.endsWith(META$1))];
}
const count = (text) => {
  const value = Number(text);
  return Number.isFinite(value) && value > 0 ? value : 0;
};
function unescaped(text) {
  try {
    return String(JSON.parse(`"${text}"`));
  } catch {
    return text;
  }
}
function readAgentLine(raw, [kind, first, second, third, fourth, fifth]) {
  if (first === undefined || first === "")
    return;
  const model = fifth === undefined || fifth === "" ? {} : { model: fifth };
  if (kind === "G")
    raw.agents.push({ type: first, runs: count(second), tools: count(third), tokens: count(fourth), ...model });
  if (kind === "B")
    raw.hardest = { type: first, tools: count(second), tokens: count(third), description: unescaped(fourth ?? ""), ...model };
  if (kind === "N" && second !== undefined)
    raw.monthAgents.push({ month: first, name: second, count: count(third) });
  if (kind === "M" && second !== undefined)
    raw.monthProjects.push({ month: first, name: second, count: count(third) });
}
function parseOutput(output) {
  const raw = { promptsByHour: {}, repliesByHour: {}, outputTokens: 0, tools: {}, files: {}, places: {}, chats: [], agents: [], hardest: null, monthProjects: [], monthAgents: [], stops: 0, rightCount: 0, costUsd: 0, linesAdded: 0, models: {} };
  const tables = { P: raw.promptsByHour, R: raw.repliesByHour, T: raw.tools, C: raw.places, F: raw.files, O: raw.models };
  for (const line of output.split(`
`)) {
    const [kind, first, second, third, fourth, fifth] = line.split("\t");
    if (kind === undefined)
      continue;
    readAgentLine(raw, line.split("\t"));
    const table = tables[kind];
    if (table !== undefined && first !== undefined && first !== "")
      table[first] = count(second);
    if (kind === "S")
      raw.chats.push(count(first));
    if (kind === "X")
      Object.assign(raw, { stops: count(first), rightCount: count(second), costUsd: count(third), linesAdded: count(fourth), outputTokens: count(fifth) });
  }
  return raw;
}
function rootOf(transcript) {
  if (!transcript.endsWith(JSONL))
    return "";
  const path = slashed(transcript);
  const folder = path.slice(0, Math.max(0, path.lastIndexOf("/")));
  return folder.slice(0, Math.max(0, folder.lastIndexOf("/")));
}

const USE = /"type":"tool_use","id":"(toolu_[A-Za-z0-9_-]+)","name":"([^"]+)"/g;
const FILE = /"file_path":"([^"]+)"/;
const FILE_WITHIN = 59;
const hasUse = (line) => line.includes('"type":"tool_use"');
function usesOf(line) {
  return [...line.matchAll(USE)].map((match) => {
    const rest = line.slice(match.index + match[0].length);
    const file = FILE.exec(rest);
    return { id: match[1] ?? "", name: match[2] ?? "", ...file !== null && file.index < FILE_WITHIN ? { file: file[1] } : {} };
  });
}

const TAB = "\t";
const HOUR_CHARS = 13;
const MONTH_DIGITS = 2;
const WORKTREE = /(?:\/|\\\\)\.claude(?:\/|\\\\)worktrees(?:\/|\\\\).*/;
const META = /\.meta\.json$/;
const RIGHT = ["absolutely right", "You're right", "aklısın"];
const STOP = ['"text":"[Request interrupted by user', '"content":"[Request interrupted by user'];
const NOT_TYPED = ['"toolUseResult"', '"tool_result"', '"promptSource":"system"'];
const TEXT_REPLY = '"content":[{"type":"text","text":"';
const ORIGIN = '"origin":{"kind":"';
const EDITS = new Set(["Edit", "Write", "MultiEdit"]);
const add = (counts, key, by = 1) => void counts.set(key, (counts.get(key) ?? 0) + by);
const textOf = (line, key) => new RegExp(`"${key}":"([^"]*)"`).exec(line)?.[1] ?? "";
const numberOf = (line, key) => Number(new RegExp(`"${key}":([0-9.]+)`).exec(line)?.[1] ?? 0);
const hasAny = (line, marks) => marks.some((mark) => line.includes(mark));

class YearCount {
  spec;
  tables = { P: new Map, R: new Map, T: new Map, O: new Map, C: new Map, S: new Map, F: new Map, M: new Map };
  agents = new Map;
  costs = new Map;
  active = new Set;
  seen = new Set;
  praised = new Set;
  stops = 0;
  tokens = 0;
  constructor(spec) {
    this.spec = spec;
  }
  line(path, text) {
    if (META.test(path))
      this.meta(path, text);
    else if (text.includes('"type":"cost-state"'))
      this.cost(path, text);
    else if (text.includes('"type":"user"'))
      this.prompt(path, text);
    else if (text.includes('"type":"assistant"'))
      this.reply(path, text);
  }
  isNew(id) {
    const isFirst = !this.seen.has(id);
    this.seen.add(id);
    return isFirst;
  }
  hourIn(text) {
    const hour = textOf(text, "timestamp").slice(0, HOUR_CHARS);
    const { bounds } = this.spec;
    return hour >= (bounds[0] ?? "") && hour < (bounds.at(-1) ?? "") ? hour : null;
  }
  monthOf(hour) {
    const month = Math.max(1, this.spec.bounds.slice(0, -1).filter((start) => hour >= start).length);
    return `${this.spec.year}-${String(month).padStart(MONTH_DIGITS, "0")}`;
  }
  agent(path) {
    const known = this.agents.get(path) ?? { type: "", tokens: 0, tools: 0, description: "" };
    this.agents.set(path, known);
    return known;
  }
  meta(path, text) {
    const description = /"description":"((?:[^"\\]|\\.)*)"/.exec(text)?.[1] ?? "";
    Object.assign(this.agent(path.replace(META, ".jsonl")), { type: textOf(text, "agentType"), description });
  }
  cost(path, text) {
    const start = /"startTime":(\d+)/.exec(text)?.[1] ?? path;
    const known = this.costs.get(start);
    this.costs.set(start, { cost: Math.max(known?.cost ?? 0, numberOf(text, "totalCostUSD")), added: Math.max(known?.added ?? 0, numberOf(text, "totalLinesAdded")), path });
  }
  prompt(path, text) {
    const hour = this.hourIn(text);
    if (hour === null)
      return;
    if (isAgentFile(path))
      return void (this.agent(path).month ??= this.monthOf(hour));
    if (hasAny(text, ['"isSidechain":true', '"isMeta":true']))
      return;
    const id = textOf(text, "uuid");
    if (id !== "" && !this.isNew(id))
      return;
    if (hasAny(text, STOP))
      return void (this.stops += 1);
    if (hasAny(text, NOT_TYPED) || text.includes(ORIGIN) && !text.includes(`${ORIGIN}human"`))
      return;
    add(this.tables.P, hour);
    add(this.tables.S, path);
    const place = textOf(text, "cwd").replace(WORKTREE, "");
    if (place === "")
      return;
    add(this.tables.C, place);
    add(this.tables.M, `${this.monthOf(hour)}${TAB}${place}`);
  }
  reply(path, text) {
    const hour = this.hourIn(text);
    if (hour === null)
      return;
    this.active.add(path);
    const id = /"id":"(msg_[A-Za-z0-9]+)"/.exec(text)?.[1] ?? "";
    if (id !== "" && this.isNew(id))
      this.answer(path, { hour, text });
    if (!isAgentFile(path) && text.includes(TEXT_REPLY) && hasAny(text, RIGHT))
      this.praised.add(id);
    if (hasUse(text))
      this.uses(path, text);
  }
  answer(path, at) {
    add(this.tables.R, at.hour);
    const model = /"model":"(claude-[^"]*)"/.exec(at.text)?.[1];
    const tokens = numberOf(at.text, "output_tokens");
    this.tokens += tokens;
    if (model !== undefined)
      add(this.tables.O, model);
    if (!isAgentFile(path))
      return;
    const agent = this.agent(path);
    agent.tokens += tokens;
    agent.model ??= model;
  }
  uses(path, text) {
    for (const use of usesOf(text)) {
      if (!this.isNew(use.id))
        continue;
      add(this.tables.T, use.name);
      if (isAgentFile(path))
        this.agent(path).tools += 1;
      if (EDITS.has(use.name) && use.file !== undefined)
        add(this.tables.F, use.file);
    }
  }
  rows() {
    const spent = [...this.costs.values()].filter((one) => this.active.has(one.path));
    const sum = (pick) => spent.reduce((total, one) => total + pick(one), 0);
    const { S, F, ...tables } = this.tables;
    return [
      ["X", this.stops, this.praised.size, sum((one) => one.cost), sum((one) => one.added), this.tokens].join(TAB),
      ...agentRows([...this.agents.values()].filter((agent) => agent.month !== undefined)),
      ...Object.entries(tables).flatMap(([kind, counts]) => [...counts].map(([key, count]) => [kind, key, count].join(TAB))),
      ...[...S.values()].map((count) => `S${TAB}${count}`),
      ...[...F].filter(([, count]) => count > 1).map(([file, count]) => ["F", file, count].join(TAB))
    ].join(`
`);
  }
}
const isAgentFile = (path) => path.includes("/subagents/");
function agentRows(agents) {
  const best = agents.reduce((top, agent) => top === null || agent.tools > top.tools ? agent : top, null);
  if (best === null)
    return [];
  const nameOf = (agent) => agent.type || "agent";
  const months = new Map;
  for (const agent of agents)
    add(months, `${agent.month}${TAB}${nameOf(agent)}`);
  const totals = [...new Set(agents.map(nameOf))].map((type) => {
    const runs = agents.filter((agent) => nameOf(agent) === type);
    const total = (pick) => runs.reduce((sum, agent) => sum + pick(agent), 0);
    return ["G", type, runs.length, total((a) => a.tools), total((a) => a.tokens), topModel(runs)].join(TAB);
  });
  return [
    ["B", nameOf(best), best.tools, best.tokens, best.description, best.model ?? ""].join(TAB),
    ...totals,
    ...[...months].map(([key, count]) => ["N", key, count].join(TAB))
  ];
}
function topModel(runs) {
  const models = new Map;
  for (const { model } of runs)
    if (model !== undefined)
      add(models, model);
  return [...models].sort(([a, x], [b, y]) => y - x || (a < b ? -1 : 1))[0]?.[0] ?? "";
}
const PIECE_BYTES = 4 * 1024 * 1024;
async function countYear(read, files, spec) {
  const year = new YearCount(spec);
  for (const { path, size } of files) {
    let rest = "";
    for (let offset = 0;offset < size; offset += PIECE_BYTES) {
      const piece = await read(path, { offset, length: Math.min(PIECE_BYTES, size - offset) }).catch(() => null);
      if (piece === null)
        break;
      const lines = `${rest}${piece}`.split(`
`);
      rest = lines.pop() ?? "";
      for (const line of lines)
        year.line(path, line);
    }
    if (rest !== "")
      year.line(path, rest);
  }
  return year.rows();
}

const SCAN_TIMEOUT_MS = 600000;
const REASON_CHARS = 200;
async function yearRows(io, at) {
  const bounds = yearBounds(at.year);
  const argv = ["awk", "-v", `YEAR=${at.year}`, "-v", `BOUNDS=${bounds.join(",")}`, AWK];
  const ran = await io.run(argv, { stdin: at.paths.join(`
`), timeoutMs: SCAN_TIMEOUT_MS }).catch((error) => {
    if (isMissing(error))
      return null;
    throw error;
  });
  if (ran === null) {
    const files = await Promise.all(at.paths.map(async (path) => ({ path, size: await io.sizeOf(path).catch(() => 0) })));
    return countYear(io.read, files, { year: at.year, bounds });
  }
  if (ran.exitCode !== 0)
    throw new Error(ran.stderr.trim().slice(0, REASON_CHARS) || `awk ended with ${ran.exitCode}`);
  return ran.stdout;
}
const isMissing = (error) => /ENOENT|not found/i.test(error instanceof Error ? error.message : String(error));

const PANE = "wrapped";
const IDLE = { status: "idle" };
const FILM_STEP_TIMEOUT_MS = 180000;
const YEAR = /^20\d\d$/;
const DEFAULT_COLUMNS = 40;
const viewAtom = atom({ plugin: "wrapped", key: "view" }, IDLE, { shape: "view-1" });
const rootAtom = atom({ plugin: "wrapped", key: "root" }, "");
const namedAtom = atom({ plugin: "wrapped", key: "isNamed" }, false, { shape: "names-2" });
const pageAtom = atom({ plugin: "wrapped", key: "page" }, 0);
const sharedAtom = atom({ plugin: "wrapped", key: "shared" }, null);
const filmAtom = atom({ plugin: "wrapped", key: "film" }, null);
const keyOf = (year) => `wrapped.${year}`;
const why = (error) => error instanceof Error ? error.message : String(error);
const yearOf = (ms) => new Date(ms).getFullYear();
async function writeHub($, wrapped) {
  const t = words();
  await $.state.set({ plugin: "wrapped", key: "hub" }, { pane: PANE, detail: wrapped === null ? "" : t.hubDetail(wrapped), tone: wrapped === null ? "idle" : "ok", at: await $.clock.now(), title: t.paneTitle, hint: t.hubHint, icon: "star", section: "meter" });
}
const scanIo = ($) => ({
  run: (argv, init) => $.process.run(argv, init),
  sizeOf: async (path) => (await $.fs.stat(path)).size,
  read: (path, range) => $.fs.read(path, range)
});
const homeOf = ($) => homeFrom((name) => name === "HOME" ? $.env.get("HOME") : $.env.get("USERPROFILE"));
async function scanYear($, year) {
  const root = await read($, rootAtom);
  if (root === "")
    throw new Error(words().noRoot);
  const paths = await transcriptPaths((dir) => $.fs.list(dir), root, new Date(year, 0, 1).getTime());
  const raw = parseOutput(await yearRows(scanIo($), { paths, year }));
  const wrapped = wrappedOf(raw, { year, readAt: await $.clock.now() });
  if (wrapped === null)
    return null;
  const shown = new Set([...wrapped.projects.map((row) => row.name), ...wrapped.months.flatMap((month) => month.project === null ? [] : [month.project])]);
  const places = [...new Set([...Object.keys(raw.places), ...raw.monthProjects.map((row) => row.name)])];
  return { ...wrapped, projectKinds: await projectKinds(places, shown, { list: (dir) => $.fs.list(dir), read: (path) => $.fs.read(path) }) };
}
function readYear($, year) {
  $.clock.after(1, async () => {
    try {
      const wrapped = await scanYear($, year);
      if (wrapped === null) {
        await update($, viewAtom, () => ({ status: "empty", year }));
        return;
      }
      await $.store.set(keyOf(year), wrapped).catch((error) => $.ui.log(`wrapped: reading not kept (${why(error)})`, { to: "debug" }));
      await update($, viewAtom, () => ({ status: "ready", wrapped }));
      await writeHub($, wrapped);
    } catch (error) {
      await update($, viewAtom, () => ({ status: "failed", year, reason: why(error) }));
    }
  });
}
async function hubFromStore($) {
  await writeHub($, await kept($, yearOf(await $.clock.now())));
}
async function kept($, year) {
  const saved = await $.store.get(keyOf(year)).catch(() => {
    return;
  });
  return isWrapped(saved) ? saved : null;
}
async function clearNotes($) {
  await update($, sharedAtom, () => null);
  await update($, pageAtom, () => 0);
  await update($, filmAtom, (film) => film?.status === "making" ? film : null);
}
async function showYear($, year) {
  const current = await read($, viewAtom);
  if (current.status === "reading")
    return;
  await clearNotes($);
  const wrapped = await kept($, year);
  if (wrapped !== null) {
    await update($, viewAtom, () => ({ status: "ready", wrapped }));
    return;
  }
  await update($, viewAtom, () => ({ status: "reading", year }));
  readYear($, year);
}
async function openPane($, year) {
  await showYear($, year);
  await $.ui.open({ id: PANE, title: words().paneTitle });
  try {
    if ((await $.state.get({ plugin: "modz", key: "isOn" })).value === true)
      await $.state.set({ plugin: "wrapped", key: "shown" }, shownOf(PANE, await $.clock.now()));
  } catch {
    $.ui.log("wrapped: could not tell the hub the pane is shown", { to: "debug" });
  }
}
function filmIo($) {
  return {
    write: (path, text) => $.fs.write(path, text),
    run: (argv) => $.process.run(argv, { timeoutMs: FILM_STEP_TIMEOUT_MS }),
    progress: (made, total) => update($, filmAtom, () => ({ status: "making", made, total }))
  };
}
async function runFilm($, spec) {
  const home = await homeOf($);
  const temp = await $.env.get("TMPDIR");
  const dir = `${(typeof temp === "string" && temp !== "" ? temp : "/tmp").replace(/\/+$/, "")}/wrapped-film-${spec.wrapped.year}`;
  const out = `${home}/Downloads/wrapped-${spec.wrapped.year}.mp4`;
  try {
    await $.process.run(["ffmpeg", "-version"]).catch(() => {
      throw new Error(words().filmNoFfmpeg);
    });
    await makeFilm(filmIo($), spec, { dir, out });
    await update($, filmAtom, () => ({ status: "ready", path: out }));
    await openVideo($, out);
  } catch (error) {
    await update($, filmAtom, () => ({ status: "failed", reason: why(error) }));
  } finally {
    await $.process.run(["rm", "-rf", dir]).catch(() => $.ui.log("wrapped: film frames not removed", { to: "debug" }));
  }
}
async function startFilm($, spec) {
  if ((await read($, filmAtom))?.status === "making")
    return;
  await update($, filmAtom, () => ({ status: "making", made: 0, total: 1 }));
  $.clock.after(1, () => runFilm($, spec));
}
const ENTER = "<style>:root{color-scheme:dark}body{margin:0}svg{display:block;animation:m-in .32s cubic-bezier(.22,1,.36,1)}@keyframes m-in{from{opacity:0;transform:translateY(10px)}}@media (prefers-reduced-motion: reduce){svg{animation:none}}</style>";
function navTree($, ui, view, count) {
  const { Box, Text, Button } = ui;
  const t = panelWords();
  const move = (by) => () => update($, pageAtom, (page) => Math.max(0, Math.min(count - 1, page + by)));
  return h(Box, {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 1
  }, h(Button, {
    key: "back",
    label: `‹ ${t.back}`,
    variant: "secondary",
    onPress: move(-1)
  }), h(Button, {
    key: "next",
    label: `${t.next} ›`,
    variant: "primary",
    onPress: move(1)
  }), h(Text, {
    dimColor: true
  }, t.page(view.page + 1, count)));
}
const isOnWindows = async ($) => await $.env.get("OS").catch(() => {
  return;
}) === "Windows_NT";
const shareIo = ($) => ({
  home: () => homeOf($),
  isWindows: () => isOnWindows($),
  write: (path, text) => $.fs.write(path, text),
  run: (argv, timeoutMs, env) => $.process.run(argv, { timeoutMs, ...env === undefined ? {} : { env } })
});
function shareTree($, ui, view) {
  const { Box, Text, Button } = ui;
  const { spec, shared, film, canFilm } = view;
  const t = words();
  const p = panelWords();
  const note = (press) => async () => {
    if ((await read($, sharedAtom))?.kind === "making")
      return;
    await update($, sharedAtom, () => ({ kind: "making" }));
    const done = await press(spec);
    await update($, sharedAtom, () => done);
  };
  return h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, h(Box, {
    flexDirection: "row",
    columnGap: 1,
    flexWrap: "wrap"
  }, h(Button, {
    key: "copy-image",
    label: p.copyImage,
    variant: "secondary",
    onPress: note((s) => copyImage(shareIo($), s))
  }), h(Button, {
    key: "share-x",
    label: p.shareX,
    variant: "secondary",
    onPress: note((s) => shareOnX(shareIo($), s))
  }), canFilm && h(Button, {
    key: "film",
    label: t.filmMake,
    variant: "secondary",
    onPress: () => startFilm($, spec)
  })), h(Box, {
    flexDirection: "row",
    columnGap: 1,
    flexWrap: "wrap",
    alignItems: "center"
  }, h(Button, {
    key: "again",
    label: t.readAgain,
    plain: true,
    dimColor: true,
    onPress: () => rereadYear($, spec.wrapped.year)
  }), h(Button, {
    key: "names",
    label: t.names,
    plain: true,
    dimColor: true,
    onPress: () => update($, namedAtom, (is) => !is)
  }), h(Text, {
    dimColor: true
  }, spec.isNamed ? t.namesOn : t.namesOff)), h(Text, {
    dimColor: true
  }, spec.isNamed ? p.namesShown : p.namesHidden), shared !== null && h(Text, {
    dimColor: true
  }, sharedLine(shared)), film !== null && h(Text, {
    dimColor: true
  }, filmLine(film)));
}
function readyTree($, ui, view) {
  const { Box, Text, Svg } = ui;
  const { spec, surface, columns, rows } = view;
  const canDraw = Svg !== undefined && surface !== "terminal";
  const count = slidesFor(spec.wrapped).length;
  const pic = pagePic(spec, view.page, pageWidth(columns || DEFAULT_COLUMNS, rows));
  return h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, canDraw ? h(Svg, {
    key: "wrapped-page",
    ...pic,
    source: pic.source.replace(/(<svg[^>]*>)/, `$1${ENTER}`),
    isInteractive: true
  }) : h(Text, null, cardText(spec)), canDraw && navTree($, ui, view, count), shareTree($, ui, view), h(Text, {
    dimColor: true
  }, words().readAt(dayText(dayKey(spec.wrapped.readAt)))));
}
async function rereadYear($, year) {
  await clearNotes($);
  await update($, viewAtom, () => ({ status: "reading", year }));
  readYear($, year);
}
async function goHome($) {
  try {
    await $.state.set({ plugin: "wrapped", key: "home" }, { at: await $.clock.now() });
  } catch {
    $.ui.log("wrapped: could not go back to the hub", { to: "debug" });
  }
}
const register = (on) => {
  on("session.start", async ($, e, next) => {
    setLang(await $.env.get("MODZ_LANG").catch(() => {
      return;
    }));
    await $.command.register({ name: "wrapped", description: words().commandHelp(!await isOnWindows($)) });
    await hubFromStore($).catch(() => $.ui.log("wrapped: no hub card", { to: "debug" }));
    return next(e);
  });
  on("classic.SessionStart", async ($, e, next) => {
    const root = rootOf(typeof e.transcript_path === "string" ? e.transcript_path : "");
    if (root !== "")
      await update($, rootAtom, () => root);
    return next(e);
  }).catch(($, e, next) => next(e));
  on("command.run", { command: "wrapped" }, async ($, e) => {
    const asked = e.args.trim();
    if (asked !== "" && !YEAR.test(asked))
      return { text: words().badYear };
    const year = asked === "" ? yearOf(await $.clock.now()) : Number(asked);
    const current = await read($, viewAtom);
    await openPane($, year);
    return { text: current.status === "reading" && current.year !== year ? words().busy(current.year) : words().opened };
  });
  on("state.set", { plugin: "modz", key: "open" }, async ($, e, next) => {
    const done = await next(e);
    if (isAskedFor(e.value, PANE))
      await openPane($, yearOf(await $.clock.now()));
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "modz", key: "stage" }, async ($, e, next) => {
    const done = await next(e);
    if (isOffStage(e.value, PANE))
      await $.ui.close({ id: PANE });
    return done;
  }).catch(($, e, next) => next(e));
  on("ui.render", { component: "Pane", requestId: PANE }, async ($, e) => {
    const ui = $.ui.resolve(e);
    const view = await read($, viewAtom);
    const isHubOn = (await $.state.get({ plugin: "modz", key: "isOn" }).catch(() => ({ value: false }))).value === true;
    const tree = view.status === "ready" ? readyTree($, ui, { spec: { wrapped: view.wrapped, isNamed: await read($, namedAtom) }, page: await read($, pageAtom), shared: await read($, sharedAtom), film: await read($, filmAtom), canFilm: !await isOnWindows($), surface: e.surface, columns: e.props.bodyColumns, rows: e.props.scroll?.bodyRows ?? 0 }) : stateTree(ui, linesOf(view));
    return pinned(e, withHome(ui, tree, { onHome: isHubOn ? () => goHome($) : null, title: words().pageTitle }));
  });
};

export { register };

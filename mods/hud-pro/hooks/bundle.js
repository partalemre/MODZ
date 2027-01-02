// Built by `bin/modz build` from the files beside it. Never edited by hand.
import { atom, update, read } from 'claude-code';

const MODES = ["auto", "always", "alerts"];
const isBandMode = (value) => typeof value === "string" && MODES.includes(value);
const BAND_KEY = "hud-pro.band";
const band = { setting: "auto", chosen: null };
const isAlertsOnly = (mode) => mode === "alerts";
function parseBand(args) {
  const [verb, mode, ...rest] = args.trim().toLowerCase().split(/\s+/);
  return verb === "band" && rest.length === 0 && isBandMode(mode) ? mode : null;
}

let current = "en";
const langOf = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang(value) {
  current = langOf(value);
  return current;
}
const lang = () => current;
const pick = (table) => table[current];

const SHORT = {
  en: { five_hour: "5h", seven_day: "week", spend_limit: "spend", context: "memory" },
  tr: { five_hour: "5sa", seven_day: "hafta", spend_limit: "harcama", context: "hafıza" }
};
const LONG = {
  en: { five_hour: "5-hour allowance", seven_day: "weekly allowance", spend_limit: "spend limit", context: "chat memory" },
  tr: { five_hour: "5 saatlik hak", seven_day: "haftalık hak", spend_limit: "harcama sınırı", context: "sohbet hafızası" }
};
const shortLabels = () => pick(SHORT);
const longLabels = () => pick(LONG);
const paceWords = () => pick({
  en: { ends: (time) => `at this pace runs out around ${time}`, lasts: "at this pace it lasts until it refills" },
  tr: { ends: (time) => `bu hızla ${time} civarı biter`, lasts: "bu hızla yenilenene kadar yetiyor" }
});
const UNITS = {
  en: { decimalMark: ".", percent: (rounded) => `${rounded}%`, full: "full", day: "d", hour: "h", minute: "m", billion: "B" },
  tr: { decimalMark: ",", percent: (rounded) => `%${rounded}`, full: "dolu", day: "g", hour: "sa", minute: "dk", billion: " milyar" }
};
const units = () => pick(UNITS);
const spacedUnits = () => pick({ en: UNITS.en, tr: { ...UNITS.tr, day: " gün", hour: " sa", minute: " dk" } });
const WEEKDAYS = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  tr: ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"]
};
const weekdays = () => pick(WEEKDAYS);
const CATEGORY_EN = {
  "System prompt": "Built-in instructions",
  "System tools": "Built-in tools",
  "MCP tools": "Connected tools (MCP)",
  "Custom agents": "Your agents",
  "Slash commands": "Commands"
};
const CATEGORY_TR = {
  "System prompt": "Yerleşik talimatlar",
  "System tools": "Yerleşik araçlar",
  "MCP tools": "Bağlı araçlar (MCP)",
  "MCP server instructions": "Araç sunucusu yönergeleri (MCP)",
  "Custom agents": "Senin ajanların",
  "Memory files": "Hafıza dosyaları",
  Skills: "Beceriler",
  "Slash commands": "Komutlar",
  Messages: "Mesajlar"
};
const categoryLabel = (name) => pick({ en: CATEGORY_EN[name] ?? name, tr: CATEGORY_TR[name] ?? name });
const plural$1 = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const EN$2 = {
  paneTitle: "Usage",
  refilled: "refilled",
  compact: "Summarize",
  session: "session",
  noReadings: "Nothing measured yet; the numbers arrive with the first answer.",
  hidden: "Usage line hidden.",
  shown: "Usage line shown.",
  commandFailed: "The /hud command did not work.",
  commandDescription: 'Show or hide the usage line above your message box; "/hud full" opens the details; "/hud band auto|always|alerts" picks when it shows',
  bandSet: (mode) => `Usage line: ${mode}. It is the terminal's: the desktop app shows nothing above the message box, and its allowances are on the Usage page.`,
  bandUsage: "Write one of: /hud band auto | always | alerts",
  hudUsage: "Write one of: /hud (show or hide the line) | /hud full | /hud band auto | always | alerts",
  readings: (count) => plural$1(count, "reading", "readings"),
  sessionAt: (cost) => `session ${cost}`,
  range: (low, high) => `range ${low}–${high}`,
  ahead: (points) => `${plural$1(points, "point", "points")} over even use`,
  pace: (percent) => `even use would be at ${percent}`,
  turn: (spec) => `last turn: read ${spec.input} · wrote ${spec.output} · ${spec.cache} reused · ${plural$1(spec.requests, "model call", "model calls")}`,
  resetsIn: (reset) => `refills in ${reset}`,
  resetsAfter: (reset) => `refills in ${reset}`,
  limitFull: (label) => `${label} used up`,
  limitAt: (label, value) => `${label}: ${value} used`,
  compactFailed: (message) => `Could not summarize the chat (compact): ${message}`,
  compactQueued: "Claude is working: the chat will be summarized when this turn ends",
  contextTitle: "Chat memory (context)",
  other: "Other",
  freeSpace: "Free",
  reserve: "Set aside",
  compactNow: "Summarize now",
  compacting: "Summarizing…",
  noBreakdown: "What fills it shows here after the first answer.",
  compacted: "Summarized",
  compactedFrom: (spec) => `Summarized ${spec.before} → ${spec.after}`,
  estimate: (used, total) => `~${used} / ${total}`,
  fullAt: (time) => `~full at ${time}`,
  fullAtShort: (time) => `~full ${time}`,
  turnsLeft: (count) => `~${plural$1(count, "turn", "turns")} left`,
  turnsShort: (count) => `~${plural$1(count, "turn", "turns")}`,
  lastTurns: (count) => `last ${plural$1(count, "turn", "turns")}`,
  pastTitle: "History",
  activeDays: "active days",
  sessions: "sessions",
  tokens: "tokens",
  topModel: "most used",
  rangeLabel: (days) => `${days} days`,
  lastDays: (days) => `last ${days} days`,
  pastLine: (spec) => [`${spec.active}/${spec.range} active days`, plural$1(spec.sessions, "session", "sessions"), `${spec.tokens} tokens read and written`, `${spec.cache} kept ready`, spec.model === null ? "" : `mostly ${spec.model}`].filter((part) => part !== "").join(" · "),
  dayTokens: (day, tokens) => `${day}: ${tokens} tokens`
};
const TR$2 = {
  paneTitle: "Kullanım",
  refilled: "sıfırlandı",
  compact: "Özetle",
  session: "oturum",
  noReadings: "Henüz ölçüm yok; sayılar ilk yanıtla gelir.",
  hidden: "Kullanım satırı gizlendi.",
  shown: "Kullanım satırı gösteriliyor.",
  commandFailed: "/hud komutu çalışmadı.",
  commandDescription: 'Mesaj kutusunun üstündeki kullanım satırını aç/kapat; "/hud full" ayrıntıları açar; "/hud band auto|always|alerts" ne zaman görüneceğini seçer',
  bandSet: (mode) => `Kullanım satırı: ${mode}. Bu satır terminalindir: masaüstü uygulaması mesaj kutusunun üstünde bir şey göstermez, haklar Kullanım sayfasındadır.`,
  bandUsage: "Şunlardan biri: /hud band auto | always | alerts",
  hudUsage: "Şunlardan biri: /hud (satırı göster ya da gizle) | /hud full | /hud band auto | always | alerts",
  readings: (count) => `${count} ölçüm`,
  sessionAt: (cost) => `oturum ${cost}`,
  range: (low, high) => `aralık ${low}–${high}`,
  ahead: (points) => `eşit harcamaya göre ${points} puan fazla`,
  pace: (percent) => `eşit harcansaydı ${percent} olurdu`,
  turn: (spec) => `son tur: okunan ${spec.input} · yazılan ${spec.output} · ${spec.cache} hazır sohbetten · ${spec.requests} model çağrısı`,
  resetsIn: (reset) => `yenilenme ${reset}`,
  resetsAfter: (reset) => `${reset} sonra yenilenir`,
  limitFull: (label) => `${label} doldu`,
  limitAt: (label, value) => `${label}: ${value} kullanıldı`,
  compactFailed: (message) => `Sohbet özetlenemedi (compact): ${message}`,
  compactQueued: "Claude şu an çalışıyor: sohbet bu tur bitince özetlenecek",
  contextTitle: "Sohbet hafızası (context)",
  other: "Diğer",
  freeSpace: "Boş",
  reserve: "Yedek pay",
  compactNow: "Şimdi özetle",
  compacting: "Özetleniyor…",
  noBreakdown: "Neyin yer kapladığı ilk yanıttan sonra burada görünür.",
  compacted: "Özetlendi",
  compactedFrom: (spec) => `Özetlendi: ${spec.before} → ${spec.after}`,
  estimate: (used, total) => `~${used} / ${total}`,
  fullAt: (time) => `~${time} civarında tükenir`,
  fullAtShort: (time) => `~${time} biter`,
  turnsLeft: (count) => `~${count} tur kaldı`,
  turnsShort: (count) => `~${count} tur`,
  lastTurns: (count) => `son ${count} tur`,
  pastTitle: "Geçmiş",
  activeDays: "kullanılan gün",
  sessions: "oturum",
  tokens: "token",
  topModel: "en çok",
  rangeLabel: (days) => `${days} gün`,
  lastDays: (days) => `son ${days} gün`,
  pastLine: (spec) => [`${spec.active}/${spec.range} kullanılan gün`, `${spec.sessions} oturum`, `${spec.tokens} token okunup yazıldı`, `${spec.cache} hazır tutulan`, spec.model === null ? "" : `çoğunlukla ${spec.model}`].filter((part) => part !== "").join(" · "),
  dayTokens: (day, tokens) => `${day}: ${tokens} token`
};
const WORDS = { en: EN$2, tr: TR$2 };
const words = () => pick(WORDS);

const THOUSAND = 1000;
const MILLION = 1e6;
const BILLION = 1e9;
const PERCENT$1 = 100;
const MS_PER_MINUTE = 60000;
const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 1440;
const MS_PER_HOUR = 3600000;
const HOURS_PER_DAY = 24;
const AHEAD_POINTS = 10;
const DANGER_PERCENT = 95;
const CONTEXT_WARN = 70;
const NO_PACE_WARN = 80;
const CONTEXT = "context";
const FIVE_HOUR = "five_hour";
const WINDOW_MS = {
  five_hour: 5 * MS_PER_HOUR,
  seven_day: 7 * HOURS_PER_DAY * MS_PER_HOUR
};
const labelOf = (id) => shortLabels()[id] ?? id.replace(/_/g, " ");
const longLabelOf = (id) => longLabels()[id] ?? id.replace(/_/g, " ");
function paceOf$1(gauge, nowMs) {
  const windowMs = WINDOW_MS[gauge.id];
  if (windowMs === undefined || gauge.resetsAt === null)
    return null;
  const resetMs = Date.parse(gauge.resetsAt);
  if (Number.isNaN(resetMs))
    return null;
  const elapsed = windowMs - Math.max(0, resetMs - nowMs);
  return Math.max(0, Math.min(PERCENT$1, elapsed / windowMs * PERCENT$1));
}
function toneOf(spec) {
  if (spec.percent >= DANGER_PERCENT)
    return "danger";
  if (spec.pace !== null)
    return spec.percent >= spec.pace + AHEAD_POINTS ? "warn" : "neutral";
  return spec.percent >= (spec.id === CONTEXT ? CONTEXT_WARN : NO_PACE_WARN) ? "warn" : "neutral";
}
const decimal = (value, digits) => value.toFixed(digits).replace(".", units().decimalMark);
const short = (value) => value.toFixed(1).replace(/\.0$/, "").replace(".", units().decimalMark);
const percentText = (percent) => units().percent(Math.round(percent));
const isFull = (percent) => percent >= PERCENT$1;
const valueText = (percent) => isFull(percent) ? units().full : percentText(percent);
const RESET_MARK = "↻";
const resetText = (reset) => `${RESET_MARK} ${reset}`;
const costText = (usd) => `≈$${decimal(usd, 2)}`;
function compact(count) {
  const tenths = (unit) => Math.round(count / unit * 10) / 10;
  if (tenths(MILLION) >= THOUSAND)
    return `${short(count / BILLION)}${units().billion}`;
  if (tenths(THOUSAND) >= THOUSAND)
    return `${short(count / MILLION)}M`;
  if (Math.round(count) >= THOUSAND)
    return `${short(count / THOUSAND)}k`;
  return String(Math.round(count));
}
function cachePercent(turn) {
  if (turn.input === 0)
    return 0;
  return Math.round(turn.cacheRead / turn.input * PERCENT$1);
}
function filledCells(percent, width) {
  const clamped = Math.max(0, Math.min(PERCENT$1, percent));
  if (clamped === 0)
    return 0;
  return Math.max(1, Math.round(clamped / PERCENT$1 * width));
}
function untilReset(resetsAt, nowMs, unit = units()) {
  if (resetsAt === null)
    return "";
  const resetMs = Date.parse(resetsAt);
  if (Number.isNaN(resetMs))
    return "";
  const minutes = Math.max(0, Math.round((resetMs - nowMs) / MS_PER_MINUTE));
  const days = Math.floor(minutes / MINUTES_PER_DAY);
  const hours = Math.floor(minutes % MINUTES_PER_DAY / MINUTES_PER_HOUR);
  if (days > 0)
    return `${days}${unit.day} ${hours}${unit.hour}`;
  if (hours > 0)
    return `${hours}${unit.hour} ${minutes % MINUTES_PER_HOUR}${unit.minute}`;
  return `${minutes}${unit.minute}`;
}
const SPARK_CELLS = 16;
const SPARK$1 = "▁▂▃▄▅▆▇█";
function sparkText(series, max) {
  if (series.length < 2 || max <= 0)
    return "";
  return series.slice(-SPARK_CELLS).map((value) => SPARK$1[Math.max(0, Math.min(SPARK$1.length - 1, Math.round(value / max * (SPARK$1.length - 1))))]).join("");
}

const PACE_MIN_SAMPLES = 3;
const PACE_MIN_SPAN_MS = 10 * 60000;
const PACE_LOOKBACK_MS = 60 * 60000;
const FULL_WARN_MS = 60 * 60000;
const TURNS_KEPT = 12;
const TURNS_MIN_SAMPLES = 3;
const TURNS_WARN = 5;
const TWO_DIGITS$1 = 2;
function pointsOf(history, id) {
  return history.flatMap((sample) => {
    const value = sample.percents[id];
    return value === undefined ? [] : [{ t: sample.t, value }];
  });
}
function sinceLastDrop(items, valueOf) {
  let start = 0;
  for (let index = 1;index < items.length; index += 1) {
    const item = items[index];
    const before = items[index - 1];
    if (item !== undefined && before !== undefined && valueOf(item) < valueOf(before))
      start = index;
  }
  return items.slice(start);
}
function slopeOf(points) {
  const meanT = points.reduce((sum, point) => sum + point.t, 0) / points.length;
  const meanV = points.reduce((sum, point) => sum + point.value, 0) / points.length;
  const top = points.reduce((sum, point) => sum + (point.t - meanT) * (point.value - meanV), 0);
  const bottom = points.reduce((sum, point) => sum + (point.t - meanT) ** 2, 0);
  return bottom === 0 ? 0 : top / bottom;
}
const recentOf = (spec) => sinceLastDrop(spec.points.filter((point) => spec.nowMs - point.t <= (spec.lookbackMs ?? PACE_LOOKBACK_MS)), (point) => point.value);
function burnOf(spec) {
  const recent = recentOf(spec);
  const first = recent[0];
  const last = recent[recent.length - 1];
  if (first === undefined || last === undefined || recent.length < PACE_MIN_SAMPLES)
    return null;
  return last.t - first.t < PACE_MIN_SPAN_MS ? null : slopeOf(recent);
}
function fullAtOf(spec) {
  const resetMs = spec.resetsAt === null ? Number.NaN : Date.parse(spec.resetsAt);
  if (Number.isNaN(resetMs) || spec.percent >= PERCENT$1)
    return null;
  const slope = burnOf(spec);
  if (slope === null || slope <= 0)
    return null;
  const fullAt = spec.nowMs + (PERCENT$1 - spec.percent) / slope;
  return fullAt < resetMs ? Math.round(fullAt) : null;
}
function turnsLeftOf(turns, limit) {
  const recent = sinceLastDrop(turns, (tokens) => tokens);
  const first = recent[0];
  const last = recent[recent.length - 1];
  if (first === undefined || last === undefined || recent.length < TURNS_MIN_SAMPLES)
    return null;
  const growth = (last - first) / (recent.length - 1);
  if (growth <= 0 || last >= limit)
    return null;
  return Math.max(1, Math.floor((limit - last) / growth));
}
const addTurn = (turns, tokens) => [...turns, tokens].slice(-TURNS_KEPT);
const pad$2 = (value) => String(value).padStart(TWO_DIGITS$1, "0");
function clockText(atMs, nowMs) {
  const at = new Date(atMs);
  const time = `${pad$2(at.getHours())}:${pad$2(at.getMinutes())}`;
  if (at.toDateString() === new Date(nowMs).toDateString())
    return time;
  return `${weekdays()[at.getDay()] ?? ""} ${time}`;
}

const EN$1 = {
  allowanceTitle: "Usage allowance",
  details: "Details",
  mark: (window, percent) => `The mark on the ${window}: with even use, ${percent} would be left now.`,
  left: "left",
  costName: "Cost",
  costHintPlan: "This chat at list prices, an estimate; on a subscription the allowance above is what counts.",
  costHintPaid: "This chat so far, at list prices.",
  toChange: "To change it, type one of these in your message box:",
  copy: "Copy",
  copied: "Copied: paste it into your message box.",
  notCopied: "Could not copy; select the line and copy it yourself.",
  worthSummarizing: "worth summarizing now",
  memoryFilling: "This chat’s memory is filling up. A summary makes room, and the chat goes on.",
  cacheRead: (tokens) => `Besides these, ${tokens} tokens were read from the chat kept ready (cache).`
};
const TR$1 = {
  allowanceTitle: "Kullanım hakkı",
  details: "Ayrıntılar",
  mark: (window, percent) => `${window} çubuğundaki işaret: eşit harcansaydı şimdi ${percent} kalırdı.`,
  left: "kaldı",
  costName: "Maliyet",
  costHintPlan: "Bu sohbetin liste fiyatıyla tahmini; abonelikte asıl ölçü yukarıdaki kullanım hakkıdır.",
  costHintPaid: "Bu sohbetin şimdiye kadarki tutarı, liste fiyatıyla.",
  toChange: "Değiştirmek için mesaj kutuna şunlardan birini yaz:",
  copy: "Kopyala",
  copied: "Kopyalandı: mesaj kutuna yapıştır.",
  notCopied: "Kopyalanamadı; satırı seçip kendin kopyala.",
  worthSummarizing: "özetlemek iyi olur",
  memoryFilling: "Sohbetin hafızası doluyor. Özetleyince yer açılır, sohbet kaldığı yerden sürer.",
  cacheRead: (tokens) => `Bunlara ek olarak ${tokens} token hazır tutulan sohbetten (cache) okundu.`
};
const pageWords = () => pick({ en: EN$1, tr: TR$1 });

const plural = (count, one) => `${count} ${one}${count === 1 ? "" : "s"}`;
const EN = {
  rate: (window, percent, rate) => `${window} ${percent} used · rising ${rate} an hour`,
  lasts: (window) => `At this pace the ${window} lasts until it refills`,
  allLast: "At this pace both allowances last until they refill",
  fills: (window, time) => `At this pace the ${window} runs out around ${time}, before it refills`,
  usedUp: (window) => `The ${window} is used up`,
  rateOnly: (window, rate) => `The ${window} is rising ${rate} an hour; when it refills is not known`,
  left: (window, percent) => `${percent} of the ${window} is left`,
  refilled: (window) => `The ${window} has refilled; its pace shows after a few turns`,
  tooFew: (count, needed, minutes) => `Not enough measurements to tell the pace yet: ${count} of ${needed}, over at least ${minutes} min. It shows after a few turns.`,
  tooShort: (minutes) => `The measurements so far span less than ${minutes} min, too short to tell the pace. It shows once they span ${minutes} min.`,
  weekNew: (percent) => `The week has only just begun; its pace shows once ${percent} of it has passed.`,
  refills: (window, when, wait) => `The ${window} refills ${when} · in ${wait}`,
  refill: (when, wait) => `refills ${when} · in ${wait}`,
  lastTurn: (share, window) => `Last turn used ${share} of the ${window}`,
  before: (shares) => `Turns before, newest first: ${shares}`,
  noShares: (count) => `The last ${plural(count, "turn")} took no share of it`,
  sharesNote: "A share is how much of the allowance went while the turn ran; your other chats on the account count too.",
  noTurns: "How much each turn used shows here once a turn ends.",
  today: "today",
  days: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  span: ({ days, hours, minutes }) => [days > 0 ? plural(days, "day") : "", hours > 0 ? plural(hours, "hour") : "", days === 0 && (minutes > 0 || hours === 0) ? plural(minutes, "minute") : ""].filter((part) => part !== "").join(" ")
};
const capital = (text) => `${text.charAt(0).toLocaleUpperCase("tr")}${text.slice(1)}`;
const TR = {
  rate: (window, percent, rate) => `${window} ${percent} kullanıldı · saatte ${rate} artıyor`,
  lasts: (window) => `Bu hızla ${window} yenilenene kadar yetiyor`,
  allLast: "Bu hızla iki hak da yenilenene kadar yetiyor",
  fills: (window, time) => `Bu hızla ${window} yetmeyecek: yaklaşık ${time} civarı biter`,
  usedUp: (window) => `${capital(window)} doldu`,
  rateOnly: (window, rate) => `${capital(window)} saatte ${rate} artıyor; ne zaman yenileneceği bilinmiyor`,
  left: (window, percent) => `${window}tan ${percent} kaldı`,
  refilled: (window) => `${capital(window)} yenilendi; hız birkaç turdan sonra görünür`,
  tooFew: (count, needed, minutes) => `Hızı söylemek için ölçüm az: ${needed} ölçümden ${count}, en az ${minutes} dk içinde. Birkaç turdan sonra görünür.`,
  tooShort: (minutes) => `Ölçümler henüz ${minutes} dakikayı bulmadı; hız için kısa. Ölçümler ${minutes} dakikayı geçince görünür.`,
  weekNew: (percent) => `Hafta yeni başladı; hızı, haftanın ${percent} kadarı geçince görünür.`,
  refills: (window, when, wait) => `${capital(window)} yenilenme: ${when} · ${wait} sonra`,
  refill: (when, wait) => `yenilenme: ${when} · ${wait} sonra`,
  lastTurn: (share, window) => `Son tur ${window}tan ${share} kullandı`,
  before: (shares) => `Önceki turlar, yeniden eskiye: ${shares}`,
  noShares: (count) => `Son ${count} turda kullanım hakkından pay gitmedi`,
  sharesNote: "Pay, tur sürerken kullanım hakkından ne kadar gittiğidir; hesaptaki öbür sohbetlerin de sayılır.",
  noTurns: "Bir tur bitince her turun ne kadar kullandığı burada görünür.",
  today: "bugün",
  days: ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"],
  span: ({ days, hours, minutes }) => [days > 0 ? `${days} gün` : "", hours > 0 ? `${hours} saat` : "", days === 0 && (minutes > 0 || hours === 0) ? `${minutes} dakika` : ""].filter((part) => part !== "").join(" ")
};
const usageWords = () => pick({ en: EN, tr: TR });

const HUB_PANE = "usage";
const SEVEN_DAY$1 = "seven_day";
const HUB_GAUGES = [FIVE_HOUR, SEVEN_DAY$1];
const WARN_PERCENT = 80;
const BAD_PERCENT = 95;
const EMPTY_HUB = { pane: HUB_PANE, detail: "", tone: "idle", at: 0 };
function hubTone(fivePercent) {
  if (fivePercent >= BAD_PERCENT)
    return "bad";
  return fivePercent >= WARN_PERCENT ? "warn" : "idle";
}
const QUARTER_MS = 15 * 60000;
function paceText(gauge, told) {
  const { pace } = told;
  if (pace === null || pace.gauge.id !== gauge.id || isFull(gauge.percent))
    return "";
  if (pace.fullAt !== null)
    return paceWords().ends(clockText(Math.round(pace.fullAt / QUARTER_MS) * QUARTER_MS, told.nowMs));
  return pace.perHour !== null && gauge.resetsAt !== null ? paceWords().lasts : "";
}
function hubOf(usage, told = { pace: null, nowMs: 0 }) {
  const gauges = HUB_GAUGES.flatMap((id) => usage?.gauges.filter((gauge) => gauge.id === id) ?? []);
  const detail = gauges.map((gauge) => {
    const label = longLabels()[gauge.id] ?? gauge.id.replace(/_/g, " ");
    const said = isFull(gauge.percent) ? words().limitFull(label) : usageWords().left(label, percentText(100 - Math.round(gauge.percent)));
    const pace = paceText(gauge, told);
    return pace === "" ? said : `${said}, ${pace}`;
  });
  const five = gauges.find((gauge) => gauge.id === FIVE_HOUR)?.percent ?? 0;
  const memory = memoryWarning(usage);
  return { detail: [...detail, ...memory === "" ? [] : [memory]].join(" · "), tone: hubTone(five) };
}
const upperFirst = (text) => text.slice(0, 1).toLocaleUpperCase(lang() === "tr" ? "tr" : "en") + text.slice(1);
function metersOf(usage) {
  return [FIVE_HOUR, SEVEN_DAY$1, CONTEXT].flatMap((id) => {
    const gauge = usage?.gauges.find((one) => one.id === id);
    if (gauge === undefined)
      return [];
    const used = Math.min(100, Math.max(0, Math.round(gauge.percent)));
    const memory = used >= CONTEXT_WARN ? "warn" : "idle";
    return [{ label: upperFirst(longLabels()[id] ?? id.replace(/_/g, " ")), left: 100 - used, tone: id === CONTEXT ? memory : hubTone(used) }];
  });
}
function askOf(usage, isCompacting) {
  if (isCompacting)
    return { label: words().compacting, act: "compact", isBusy: true };
  return memoryWarning(usage) === "" ? undefined : { label: words().compactNow, act: "compact", note: pageWords().memoryFilling };
}
function memoryWarning(usage) {
  const memory = usage?.gauges.find((gauge) => gauge.id === CONTEXT);
  if (memory === undefined || memory.percent < CONTEXT_WARN)
    return "";
  return `${longLabels()[CONTEXT] ?? CONTEXT} ${percentText(memory.percent)}, ${pageWords().worthSummarizing}`;
}
const isOwnOpen = (value) => typeof value === "object" && value !== null && value.pane === HUB_PANE;

const FILL = /<rect\b[^>]*\bdata-m-fill\b[^>]*>/g;
const DONE = /<path\b[^>]*\bdata-m-done\b[^>]*>/g;
const WIDTH = /\swidth="([\d.]+)"/;
const CLASS = /\sclass="([^"]*)"/;
const STYLE = /\sstyle="([^"]*)"/;
const MIN_RATIO_STEP = 0.02;
const RATIO_DIGITS = 3;
const widthOf = (tag) => Number(WIDTH.exec(tag)?.[1] ?? 0);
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
  const had = (before.match(DONE) ?? []).length;
  let index = 0;
  return now.replace(DONE, (tag) => index++ < had ? tag : withClass(tag, "m-draw", ' pathLength="1"'));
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

const motion = paneMotion();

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

const PANE$1 = "hud-pro";
const HIDDEN_KEY = "hud-pro.hidden";
const hiddenAtom$2 = atom({ plugin: "hud-pro", key: "isHidden" }, false);
const focusAtom$2 = atom({ plugin: "hud-pro", key: "focus" }, null);
const openAtom$1 = atom({ plugin: "hud-pro", key: "open" }, []);
const homeRef = { plugin: "hud-pro", key: "home" };
async function toggle($) {
  await update($, hiddenAtom$2, (isHidden) => !isHidden);
  const isHidden = await read($, hiddenAtom$2);
  await $.store.set(HIDDEN_KEY, isHidden);
  return { text: isHidden ? words().hidden : words().shown };
}
async function reportShown($) {
  try {
    if ((await $.state.get({ plugin: "modz", key: "isOn" })).value !== true)
      return;
    await $.state.set({ plugin: "hud-pro", key: "shown" }, shownOf(HUB_PANE, await $.clock.now()));
  } catch {
    $.ui.log("hud-pro: could not tell the hub the pane is shown", { to: "debug" });
  }
}
const SECTION_OF = { "session-budget": "budget", "cache-tax": "cache", "effort-router": "effort" };
const EFFORT_PANE = "effort";
async function openPane($, section = null) {
  await update($, focusAtom$2, () => section);
  if (section !== null)
    await update($, openAtom$1, (open) => open.includes(section) ? open : [...open, section]);
  const drawn = (await $.state.get({ plugin: "modz", key: "drawn" })).value;
  if (Array.isArray(drawn) && drawn.includes(HUB_PANE)) {
    const at = await $.clock.now();
    $.clock.after(0, () => void $.state.set(homeRef, { pane: HUB_PANE, at }).catch(() => $.ui.log("hud-pro: could not ask the hub for the Usage page", { to: "debug" })));
    return;
  }
  motion.reset();
  const opened = await $.ui.open({ id: PANE$1, title: words().paneTitle, focus: true, closeOnEscape: true });
  if (opened.isPlaced)
    await reportShown($);
}
async function setBand($, args) {
  const mode = parseBand(args);
  if (mode === null)
    return { text: words().bandUsage };
  band.chosen = mode;
  await $.store.set(BAND_KEY, mode);
  $.ui.invalidate("ui.render");
  return { text: words().bandSet(mode) };
}
async function runCommand($, args) {
  const arg = args.trim().toLowerCase();
  if (arg.startsWith("band"))
    return setBand($, args);
  if (arg === "")
    return toggle($);
  if (arg !== "full")
    return { text: words().hudUsage };
  await openPane($);
  return {};
}
function onCommand(on) {
  on("command.run", { command: "hud" }, async ($, e) => {
    try {
      return await runCommand($, e.args);
    } catch {
      return { text: words().commandFailed };
    }
  });
  on("state.set", { plugin: "modz", key: "open" }, async ($, e, next) => {
    const done = await next(e);
    if (isOwnOpen(e.value))
      await openPane($);
    else if (e.value?.pane === EFFORT_PANE && (await $.state.get({ plugin: "effort-router", key: "section" })).value !== undefined) {
      await openPane($, "effort");
    }
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "modz", key: "stage" }, async ($, e, next) => {
    const done = await next(e);
    if (isOffStage(e.value, HUB_PANE))
      await $.ui.close({ id: PANE$1 });
    return done;
  }).catch(($, e, next) => next(e));
  onUsageAsks(on);
}
function onUsageAsks(on) {
  on("state.set", { key: "openUsage" }, async ($, e, next) => {
    const done = await next(e);
    const section = SECTION_OF[e.plugin];
    if (section !== undefined)
      await openPane($, section);
    return done;
  }).catch(($, e, next) => next(e));
}

const TOP_CATEGORIES = 4;
const isCount = (value) => value !== undefined && Number.isFinite(value) && value > 0;
function figuresOf$1(breakdown, sums) {
  const used = isCount(breakdown.totalTokens) ? breakdown.totalTokens : sums.used;
  const window = isCount(breakdown.rawMaxTokens) ? breakdown.rawMaxTokens : sums.total;
  const percent = breakdown.percentage !== undefined && Number.isFinite(breakdown.percentage) ? Math.round(breakdown.percentage) : Math.round(used / window * PERCENT$1);
  return { usedTokens: used, window, percent };
}
const sumOf = (rows) => rows.reduce((sum, row) => sum + row.tokens, 0);
function tailSegments(categories) {
  const free = sumOf(categories.filter((row) => row.kind === "free"));
  const reserve = sumOf(categories.filter((row) => row.kind === "buffer"));
  return [
    ...free > 0 ? [{ label: words().freeSpace, tokens: free, kind: "free" }] : [],
    ...reserve > 0 ? [{ label: words().reserve, tokens: reserve, kind: "reserve" }] : []
  ];
}
function contextView(breakdown) {
  const used = breakdown.categories.filter((row) => row.kind === "used" && row.tokens > 0).sort((left, right) => right.tokens - left.tokens);
  const top = used.slice(0, TOP_CATEGORIES).map((row) => ({ label: categoryLabel(row.name), tokens: row.tokens, kind: "used" }));
  const rest = sumOf(used.slice(TOP_CATEGORIES));
  const segments = [...top, ...rest > 0 ? [{ label: words().other, tokens: rest, kind: "other" }] : [], ...tailSegments(breakdown.categories)];
  const total = sumOf(segments);
  if (total <= 0)
    return null;
  const threshold = breakdown.isAutoCompactEnabled ? breakdown.autoCompactThreshold : undefined;
  return { segments, total, ...figuresOf$1(breakdown, { used: sumOf(used), total }), compactAt: threshold ?? null };
}

const BREAKDOWN_REFRESH_MS = 20000;
let cached = null;
let compactAt = null;
function freshBreakdown(nowMs) {
  return cached !== null && nowMs - cached.at < BREAKDOWN_REFRESH_MS ? cached.view : undefined;
}
function keepBreakdown(nowMs, breakdown) {
  const view = breakdown === undefined ? null : contextView(breakdown);
  cached = { at: nowMs, view };
  if (view !== null)
    compactAt = view.compactAt;
  return view;
}
function forgetBreakdown() {
  cached = null;
}
function keepLast(nowMs) {
  cached = { at: nowMs, view: cached?.view ?? null };
  return cached.view;
}
const compactPoint = () => compactAt;
function forecastsFrom(input) {
  const limit = (input.compactAt === undefined ? compactAt : input.compactAt) ?? input.usage?.context?.window ?? null;
  return { history: input.history, turnsLeft: limit === null ? null : turnsLeftOf(input.turns, limit) };
}
function compactedOf(result, at) {
  if (result.skip !== undefined)
    return null;
  return { before: result.tokensBefore ?? null, after: result.tokensAfter ?? null, at };
}
const reasonOf = (error) => error instanceof Error ? error.message : String(error);

const NO_ESTIMATE = { forecast: "", alert: "" };
function estimateOf(gauge, nowMs, forecasts) {
  if (gauge.id === CONTEXT) {
    const turns = forecasts.turnsLeft;
    if (turns === null)
      return NO_ESTIMATE;
    return { forecast: words().turnsLeft(turns), alert: turns <= TURNS_WARN ? words().turnsShort(turns) : "" };
  }
  if (gauge.id !== FIVE_HOUR)
    return NO_ESTIMATE;
  const fullAt = fullAtOf({ points: pointsOf(forecasts.history, gauge.id), percent: gauge.percent, resetsAt: gauge.resetsAt, nowMs });
  if (fullAt === null)
    return NO_ESTIMATE;
  const time = clockText(fullAt, nowMs);
  return { forecast: words().fullAt(time), alert: fullAt - nowMs <= FULL_WARN_MS ? words().fullAtShort(time) : "" };
}
const isPastReset = (gauge, nowMs) => gauge.resetsAt !== null && Date.parse(gauge.resetsAt) <= nowMs;
function gaugeViews(usage, nowMs, forecasts) {
  return usage.gauges.map((gauge) => {
    const head = { id: gauge.id, short: labelOf(gauge.id), long: longLabelOf(gauge.id) };
    if (isPastReset(gauge, nowMs))
      return { ...head, percent: 0, pace: null, tone: "neutral", reset: "", ...NO_ESTIMATE, isReset: true };
    const pace = paceOf$1(gauge, nowMs);
    return {
      ...head,
      percent: gauge.percent,
      pace,
      tone: toneOf({ id: gauge.id, percent: gauge.percent, pace }),
      reset: untilReset(gauge.resetsAt, nowMs),
      ...forecasts === undefined ? NO_ESTIMATE : estimateOf(gauge, nowMs, forecasts),
      isReset: false
    };
  });
}
const isCritical = (gauge) => gauge.tone === "danger";
function hasReset(gauge, resets) {
  if (gauge.reset === "")
    return false;
  if (resets === "all" || isCritical(gauge))
    return true;
  return resets === "five" && gauge.id === FIVE_HOUR;
}
const gaugeValue = (gauge) => gauge.isReset ? words().refilled : valueText(gauge.percent);

const ink = (dark, light) => ({ dark: `rgba(255,255,255,${dark})`, light: `rgba(0,0,0,${light})` });
const NEUTRALS = {
  sheet: ink(0, 0),
  card: ink(0.05, 0.04),
  inset: ink(0.05, 0.04),
  line: ink(0.14, 0.14),
  strong: ink(0.24, 0.22),
  track: ink(0.1, 0.08),
  hi: ink(0.92, 0.9),
  mid: ink(0.72, 0.68),
  lo: ink(0.52, 0.56)
};
const HEX_RADIX = 16;
const alphaOf = (hex, alpha) => `rgba(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), HEX_RADIX)).join(",")},${alpha})`;
const TINT = { dark: 0.16, light: 0.1 };
const ROLE_LINE = { dark: 0.36, light: 0.32 };
const role = ([dark, light]) => ({
  fg: { dark, light },
  tint: { dark: alphaOf(dark, TINT.dark), light: alphaOf(light, TINT.light) },
  line: { dark: alphaOf(dark, ROLE_LINE.dark), light: alphaOf(light, ROLE_LINE.light) }
});
const ROLES = {
  read: role(["#7FB6E8", "#23629C"]),
  edit: role(["#E58A5F", "#9C4423"]),
  run: role(["#B19CF3", "#6243C4"]),
  ok: role(["#6FC593", "#1F6C42"]),
  warn: role(["#E9B949", "#7F5800"]),
  danger: role(["#F2727F", "#B32336"]),
  plan: role(["#E07BC0", "#A2317B"])
};
const TERMINAL_KEY = {
  read: "suggestion",
  edit: "claude",
  run: "permission",
  ok: "success",
  warn: "warning",
  danger: "error",
  plan: "merged"
};
const FONT = `-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, system-ui, sans-serif`;
const MONO = `ui-monospace, 'SF Mono', Menlo, monospace`;
function rules(scheme) {
  const neutral = Object.entries(NEUTRALS).map(([name, pair]) => `.f-${name}{fill:${pair[scheme]}}.s-${name}{stroke:${pair[scheme]}}`);
  const roles = Object.entries(ROLES).map(([name, colors]) => [
    `.f-${name}{fill:${colors.fg[scheme]}}.s-${name}{stroke:${colors.fg[scheme]}}`,
    `.f-${name}-t{fill:${colors.tint[scheme]}}.s-${name}-l{stroke:${colors.line[scheme]}}`
  ].join(""));
  return [...neutral, ...roles].join("");
}
function svgStyle(extra = "") {
  return [
    "<style>",
    `text{font-family:${FONT}}.num{font-family:${MONO};font-variant-numeric:tabular-nums}.tab{font-variant-numeric:tabular-nums}`,
    rules("dark"),
    `@media (prefers-color-scheme: light){${rules("light")}}`,
    extra,
    "@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}",
    "</style>"
  ].join("");
}
const fillOf = (tone, neutral = "hi") => tone === "neutral" ? `f-${neutral}` : `f-${tone}`;
const strokeOf = (tone, neutral = "mid") => tone === "neutral" ? `s-${neutral}` : `s-${tone}`;
const terminalColor = (tone) => tone === "neutral" ? undefined : TERMINAL_KEY[tone];

const BAR$2 = "━";
const TRACK = "─";
const TICK = "┊";
const GROUP_GAP = 3;
const WIDE_COLUMNS = 96;
const MEDIUM_COLUMNS = 52;
const WIDE$1 = { barWidth: 6, resets: "all", hasCost: true, hasAlert: true };
const MEDIUM = { barWidth: 0, resets: "five", hasCost: true, hasAlert: true };
const NARROW$1 = { barWidth: 0, resets: "critical", hasCost: false, hasAlert: false };
function layoutFor(columns) {
  if (columns >= WIDE_COLUMNS)
    return WIDE$1;
  return columns >= MEDIUM_COLUMNS ? MEDIUM : NARROW$1;
}
function toneText(ui, spec) {
  const { Text } = ui;
  const color = terminalColor(spec.tone);
  return color === undefined ? h(Text, {
    dimColor: true
  }, spec.text) : h(Text, {
    color
  }, spec.text);
}
function barTree(ui, spec) {
  const { Box, Text } = ui;
  const filled = filledCells(spec.gauge.percent, spec.width);
  const paceCell = spec.gauge.pace === null ? -1 : Math.min(spec.width - 1, Math.floor(spec.gauge.pace / 100 * spec.width));
  const track = Array.from({ length: spec.width - filled }, (_, index) => filled + index === paceCell ? TICK : TRACK).join("");
  return h(Box, {
    flexDirection: "row"
  }, filled > 0 && h(Text, {
    color: terminalColor(spec.gauge.tone)
  }, BAR$2.repeat(filled)), track !== "" && h(Text, {
    dimColor: true
  }, track));
}
function gaugeTree(ui, gauge, layout) {
  const { Box, Text } = ui;
  const showsReset = hasReset(gauge, layout.resets);
  const resetTone = isCritical(gauge) ? gauge.tone : "neutral";
  return h(Box, {
    key: `gauge-${gauge.id}`,
    flexDirection: "row",
    columnGap: 1
  }, h(Text, {
    dimColor: true
  }, gauge.short), layout.barWidth > 0 && barTree(ui, { gauge, width: layout.barWidth }), toneText(ui, { text: gaugeValue(gauge), tone: gauge.tone }), layout.hasAlert && gauge.alert !== "" && h(Text, null, gauge.alert), showsReset && toneText(ui, { text: resetText(gauge.reset), tone: resetTone }));
}
function lineTree(ui, input) {
  const { Box, Text } = ui;
  const alertColumns = input.gauges.reduce((sum, gauge) => sum + (gauge.alert === "" ? 0 : gauge.alert.length + 1), 0);
  const layout = layoutFor(input.columns - alertColumns);
  const hasCost = layout.hasCost && input.costUsd !== null;
  if (input.gauges.length === 0 && !hasCost)
    return null;
  return h(Box, {
    key: "hud-pro",
    flexDirection: "row",
    columnGap: GROUP_GAP
  }, input.gauges.map((gauge) => gaugeTree(ui, gauge, layout)), hasCost && input.costUsd !== null && h(Text, {
    dimColor: true
  }, costText(input.costUsd)));
}

const needsLook = (gauge) => gauge.tone !== "neutral" || gauge.alert !== "";
function shownGauges$1(input) {
  const gauges = gaugeViews(input.usage, input.nowMs, input.forecasts);
  if (input.isAlertsOnly !== true)
    return gauges;
  return gauges.filter(needsLook);
}
const shownCost = (input) => input.isAlertsOnly === true ? null : input.usage.costUsd;
const COMPACT_HOTKEY = "s";
function bandRow(ui, input) {
  const { Box, Button } = ui;
  const context = input.usage.gauges.find((gauge) => gauge.id === CONTEXT);
  const showsCompact = input.canCompact && input.isAlertsOnly !== true && context !== undefined && context.percent >= CONTEXT_WARN;
  const line = lineTree(ui, { gauges: shownGauges$1(input), costUsd: shownCost(input), columns: input.columns });
  if (line === null && !showsCompact)
    return null;
  return h(Box, {
    key: "hud-pro-row",
    flexDirection: "row",
    alignItems: "center",
    columnGap: 2
  }, line, showsCompact && h(Button, {
    key: "compact",
    label: words().compact,
    hotkey: COMPACT_HOTKEY,
    onPress: input.compact,
    plain: true
  }));
}

const SEVEN_DAY = "seven_day";
const HOUR_MS = 3600000;
const DAY_HOURS = 24;
const WEEK_HOURS = 7 * DAY_HOURS;
const WEEK_MIN_EVEN_PERCENT = 5;
const LOOKBACK_MS = { [FIVE_HOUR]: HOUR_MS, [SEVEN_DAY]: DAY_HOURS * HOUR_MS };
const SHARES_KEPT = 5;
function paceWindow(usage) {
  const gauges = usage?.gauges ?? [];
  return gauges.find((gauge) => gauge.id === FIVE_HOUR) ?? gauges.find((gauge) => gauge.id === SEVEN_DAY) ?? null;
}
function shareOf(before, after) {
  const isSameWindow = before !== null && before.id === after.id && before.resetsAt === after.resetsAt;
  return Math.max(0, isSameWindow ? after.percent - before.percent : after.percent);
}
const addShare = (shares, share) => [...shares, share].slice(-SHARES_KEPT);
function weekPaceOf(gauge, nowMs) {
  const even = paceOf$1(gauge, nowMs);
  if (even === null || even < WEEK_MIN_EVEN_PERCENT || gauge.resetsAt === null)
    return { perHour: null, fullAt: null };
  const perHour = gauge.percent / (even / PERCENT$1 * WEEK_HOURS);
  if (perHour <= 0 || gauge.percent >= PERCENT$1)
    return { perHour, fullAt: null };
  const fullAt = nowMs + (PERCENT$1 - gauge.percent) / perHour * HOUR_MS;
  return { perHour, fullAt: fullAt < Date.parse(gauge.resetsAt) ? Math.round(fullAt) : null };
}
function paceFor(gauge, spec) {
  if (gauge.resetsAt !== null && Date.parse(gauge.resetsAt) <= spec.nowMs)
    return { gauge, readings: 0, perHour: null, fullAt: null };
  const burn = { points: pointsOf(spec.history, gauge.id), nowMs: spec.nowMs, lookbackMs: LOOKBACK_MS[gauge.id] ?? HOUR_MS };
  const readings = recentOf(burn).length;
  if (gauge.id === SEVEN_DAY && gauge.resetsAt !== null)
    return { gauge, readings, ...weekPaceOf(gauge, spec.nowMs) };
  const slope = burnOf(burn);
  return {
    gauge,
    readings,
    perHour: slope === null ? null : slope * HOUR_MS,
    fullAt: fullAtOf({ ...burn, percent: gauge.percent, resetsAt: gauge.resetsAt })
  };
}
function paceOf(spec) {
  const gauge = paceWindow(spec.usage);
  return gauge === null ? null : paceFor(gauge, spec);
}
function pacesOf(spec) {
  const gauges = (spec.usage?.gauges ?? []).filter((gauge) => gauge.id === FIVE_HOUR || gauge.id === SEVEN_DAY);
  const rank = (gauge) => gauge.id === FIVE_HOUR ? 0 : 1;
  return [...gauges].sort((a, b) => rank(a) - rank(b)).map((gauge) => paceFor(gauge, spec));
}

function isSame$2(a, b) {
  if (Object.is(a, b))
    return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null)
    return false;
  if (Array.isArray(a) !== Array.isArray(b))
    return false;
  const left = a;
  const right = b;
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length)
    return false;
  return keys.every((key) => Object.prototype.hasOwnProperty.call(right, key) && isSame$2(left[key], right[key]));
}

const usageAtom$3 = atom({ plugin: "hud-pro", key: "usage" }, null);
const historyAtom$2 = atom({ plugin: "hud-pro", key: "history" }, []);
const compactingAtom$1 = atom({ plugin: "hud-pro", key: "isCompacting" }, false);
const hubAtom = atom({ plugin: "hud-pro", key: "hub" }, EMPTY_HUB);
async function writeHub($, usage, isFirst = false) {
  const nowMs = await $.clock.now();
  const fresh = hubOf(usage, { pace: paceOf({ usage, history: await read($, historyAtom$2), nowMs }), nowMs });
  const meters = metersOf(usage);
  const ask = askOf(usage, await read($, compactingAtom$1));
  const current = await read($, hubAtom);
  if (!isFirst && current.detail === fresh.detail && current.tone === fresh.tone && isSame$2(current.meters ?? [], meters) && isSame$2(current.ask ?? null, ask ?? null))
    return;
  await update($, hubAtom, () => ({ pane: HUB_PANE, ...fresh, ...meters.length === 0 ? {} : { meters }, ...ask === undefined ? {} : { ask }, at: nowMs }));
}
async function rewriteHub($) {
  const usage = await read($, usageAtom$3);
  if (usage !== null)
    await writeHub($, usage);
}

function memoryOf(spec) {
  const { view, context } = spec;
  if (view !== null) {
    const window = view.window ?? view.total;
    if (context !== null && context.tokens !== view.usedTokens)
      return { tokens: context.tokens, window, percent: Math.round(context.tokens / window * PERCENT$1) };
    return { tokens: view.usedTokens, window, percent: view.percent ?? Math.round(view.usedTokens / window * PERCENT$1) };
  }
  return context === null ? null : { tokens: context.tokens, window: null, percent: null };
}
function withMemory(usage, view) {
  const limits = usage.gauges.filter((gauge) => gauge.id !== CONTEXT);
  const memory = memoryOf({ view, context: usage.context });
  if (view === null || memory === null || memory.percent === null || memory.window === null)
    return { ...usage, gauges: limits };
  const gauge = { id: CONTEXT, label: labelOf(CONTEXT), percent: memory.percent, resetsAt: null };
  return { ...usage, gauges: [...limits, gauge], context: { tokens: memory.tokens, window: memory.window } };
}

const MINUTE_MS$2 = 60000;
const HOUR_MINUTES = 60;
const DAY_MINUTES = 1440;
const TWO_DIGITS = 2;
const pad$1 = (value) => String(value).padStart(TWO_DIGITS, "0");
function whenText(atMs, nowMs) {
  const at = new Date(atMs);
  const time = `${pad$1(at.getHours())}:${pad$1(at.getMinutes())}`;
  const day = at.toDateString() === new Date(nowMs).toDateString() ? usageWords().today : usageWords().days[at.getDay()] ?? "";
  return `${day} ${time}`;
}
function waitText(ms) {
  const total = Math.max(0, Math.round(ms / MINUTE_MS$2));
  return usageWords().span({ days: Math.floor(total / DAY_MINUTES), hours: Math.floor(total % DAY_MINUTES / HOUR_MINUTES), minutes: total % HOUR_MINUTES });
}

const MINUTE_MS$1 = 60000;
const TENTHS = 10;
const BEFORE_SEPARATOR = " · ";
function rateText(perHour) {
  const rate = Math.max(0, perHour);
  if (rate >= TENTHS)
    return percentText(rate);
  return units().percent(Math.round(rate * TENTHS) / TENTHS).replace(".", units().decimalMark);
}
const resetOf = (pace) => pace.gauge.resetsAt === null ? Number.NaN : Date.parse(pace.gauge.resetsAt);
const isRefilled = (pace, nowMs) => resetOf(pace) <= nowMs;
function whyNoPace(pace, nowMs) {
  const says = usageWords();
  const minutes = PACE_MIN_SPAN_MS / MINUTE_MS$1;
  if (isRefilled(pace, nowMs))
    return says.refilled(longLabelOf(pace.gauge.id));
  if (pace.gauge.id === SEVEN_DAY && pace.gauge.resetsAt !== null)
    return says.weekNew(percentText(WEEK_MIN_EVEN_PERCENT));
  if (pace.readings < PACE_MIN_SAMPLES)
    return says.tooFew(pace.readings, PACE_MIN_SAMPLES, minutes);
  return says.tooShort(minutes);
}
const riskiest = (paces) => [...paces].sort((a, b) => b.gauge.percent - a.gauge.percent)[0];
function verdictOf(paces, nowMs) {
  const says = usageWords();
  const live = paces.filter((pace) => !isRefilled(pace, nowMs));
  const full = live.find((pace) => pace.gauge.percent >= PERCENT$1);
  if (full !== undefined)
    return { verdict: says.usedUp(longLabelOf(full.gauge.id)), tone: "danger" };
  const first = live.filter((pace) => pace.fullAt !== null).sort((a, b) => (a.fullAt ?? 0) - (b.fullAt ?? 0))[0];
  if (first?.fullAt != null)
    return { verdict: says.fills(longLabelOf(first.gauge.id), whenText(first.fullAt, nowMs)), tone: "warn" };
  const blind = live.find((pace) => Number.isNaN(resetOf(pace)) && (pace.perHour ?? 0) > 0);
  if (blind !== undefined)
    return { verdict: says.rateOnly(longLabelOf(blind.gauge.id), rateText(blind.perHour ?? 0)), tone: "neutral" };
  const pace = riskiest(live) ?? paces[0];
  if (pace === undefined)
    return null;
  if (isRefilled(pace, nowMs))
    return { verdict: whyNoPace(pace, nowMs), tone: "neutral" };
  if (pace.perHour === null)
    return { verdict: capital(says.left(longLabelOf(pace.gauge.id), percentText(PERCENT$1 - Math.round(pace.gauge.percent)))), tone: "neutral", why: whyNoPace(pace, nowMs) };
  const isAll = live.length > 1 && live.every((each) => each.perHour !== null);
  return { verdict: isAll ? says.allLast : says.lasts(longLabelOf(pace.gauge.id)), tone: "neutral" };
}
function resetLines(paces, nowMs) {
  return paces.flatMap((pace) => {
    const resetMs = resetOf(pace);
    if (Number.isNaN(resetMs) || resetMs <= nowMs)
      return [];
    return [usageWords().refills(longLabelOf(pace.gauge.id), whenText(resetMs, nowMs), waitText(resetMs - nowMs))];
  });
}
function shareLines(pace, shares) {
  const says = usageWords();
  const mine = shares.filter((share) => share.window === pace.gauge.id);
  if (mine.length === 0)
    return [says.noTurns];
  const isSome = (share) => Math.round(share.share) > 0;
  const last = mine[mine.length - 1];
  const before = mine.slice(0, -1).reverse().filter(isSome).map((share) => percentText(share.share));
  const none = mine.filter((share) => !isSome(share)).length;
  const head = last !== undefined && isSome(last) ? [says.lastTurn(percentText(last.share), longLabelOf(last.window))] : [];
  return [...head, ...before.length === 0 ? [] : [says.before(before.join(BEFORE_SEPARATOR))], ...none === 0 ? [] : [says.noShares(none)], says.sharesNote];
}
function allowanceOf(spec) {
  const head = verdictOf(spec.paces, spec.nowMs);
  const measured = spec.paces[0];
  if (head === null || measured === undefined)
    return null;
  const { why, ...verdict } = head;
  const rates = spec.paces.flatMap((pace) => pace.perHour === null ? [] : [usageWords().rate(longLabelOf(pace.gauge.id), percentText(pace.gauge.percent), rateText(pace.perHour))]);
  return { ...verdict, resets: resetLines(spec.paces, spec.nowMs), details: [...why === undefined ? [] : [why], ...rates, ...shareLines(measured, spec.shares)] };
}

const HISTORY_MAX = 96;
const IDLE_SAMPLE_MS = 300000;
function percentsOf(usage) {
  const percents = {};
  for (const gauge of usage?.gauges ?? [])
    percents[gauge.id] = gauge.percent;
  return percents;
}
function isSame$1(left, right) {
  const keys = new Set([...Object.keys(left.percents), ...Object.keys(right.percents)]);
  return left.cost === right.cost && [...keys].every((key) => left.percents[key] === right.percents[key]);
}
function addSample(history, usage, nowMs) {
  const sample = { t: nowMs, percents: percentsOf(usage), ...usage.costUsd === null ? {} : { cost: usage.costUsd } };
  const last = history[history.length - 1];
  if (last !== undefined && isSame$1(last, sample) && nowMs - last.t < IDLE_SAMPLE_MS)
    return history;
  return [...history, sample].slice(-HISTORY_MAX);
}
function seriesOf(history, id) {
  return history.map((sample) => sample.percents[id]).filter((value) => value !== undefined);
}
function limitsOnly(sample) {
  const percents = Object.fromEntries(Object.entries(sample.percents).filter(([id]) => id !== CONTEXT));
  return Object.keys(percents).length === 0 ? null : { t: sample.t, percents };
}
const limitsOf = (history) => history.map(limitsOnly).filter((sample) => sample !== null);
const accountHistory = (saved) => limitsOf(saved);
function mergeHistory(stored, mine) {
  const byTime = new Map;
  for (const sample of [...limitsOf(stored), ...limitsOf(mine)])
    byTime.set(sample.t, sample);
  return [...byTime.values()].sort((a, b) => a.t - b.t).slice(-HISTORY_MAX);
}
function hasLimitsMoved(before, after) {
  const left = before === undefined ? null : limitsOnly(before);
  const right = after === undefined ? null : limitsOnly(after);
  if (right === null)
    return false;
  return left === null || !isSame$1(left, right);
}
function isHistory(value) {
  return Array.isArray(value) && value.every((item) => typeof item === "object" && item !== null && ("percents" in item) && ("t" in item));
}

const AREA_OPACITY = 0.12;
const LABEL_SIZE = 12;
const LABEL_WEIGHT = 600;
const PERCENT = 100;
const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const NARROW = "iljtf.,:;|!'` ·";
const WIDE = "mwMW@%";
const DIGIT_EM = 0.6;
function measure(text, size, isMono = false) {
  if (isMono)
    return [...text].length * size * 0.6;
  return [...text].reduce((sum, char) => {
    if (NARROW.includes(char))
      return sum + size * 0.3;
    if (WIDE.includes(char))
      return sum + size * 0.82;
    if (char >= "0" && char <= "9")
      return sum + size * DIGIT_EM;
    return sum + (char >= "A" && char <= "Z" ? size * 0.66 : size * 0.55);
  }, 0);
}
function svgDoc(spec) {
  const width = Math.ceil(spec.width);
  const height = Math.ceil(spec.height);
  const open = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;
  return { source: `${open}${svgStyle(spec.css)}${spec.body}</svg>`, alt: spec.alt, width, height };
}
const clampPercent = (value) => Math.max(0, Math.min(PERCENT, value));
const filledOf = (spec) => spec.percent <= 0 ? 0 : Math.max(spec.height, clampPercent(spec.percent) / PERCENT * spec.width);
function meter(spec) {
  const { x, y, width, height } = spec;
  const filled = filledOf(spec);
  const parts = [
    `<rect class="f-track" x="${x}" y="${y}" width="${width}" height="${height}" rx="${height / 2}"/>`,
    filled > 0 ? `<rect data-m-fill="" class="${fillOf(spec.tone, "mid")}" x="${x}" y="${y}" width="${filled.toFixed(1)}" height="${height}" rx="${height / 2}"/>` : ""
  ];
  if (spec.pace !== null) {
    const tickX = x + clampPercent(spec.pace) / PERCENT * width;
    parts.push(`<rect class="f-hi" x="${(tickX - 0.5).toFixed(1)}" y="${y - 2}" width="1.5" height="${height + 4}" rx=".75"/>`);
  }
  return parts.join("");
}
function sparkline(spec) {
  if (spec.values.length < 2 || spec.max <= 0)
    return "";
  const stepX = spec.width / (spec.values.length - 1);
  const points = spec.values.map((value, index) => {
    const ratio = Math.max(0, Math.min(1, value / spec.max));
    return `${(spec.x + index * stepX).toFixed(1)} ${(spec.y + spec.height - ratio * spec.height).toFixed(1)}`;
  });
  const bottom = spec.y + spec.height;
  const area = `M${spec.x} ${bottom} L${points.join(" L")} L${spec.x + spec.width} ${bottom} Z`;
  return [
    `<path class="${fillOf(spec.tone, "mid")}" fill-opacity="${AREA_OPACITY}" d="${area}"/>`,
    `<path class="${strokeOf(spec.tone)}" fill="none" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" d="M${points.join(" L")}"/>`
  ].join("");
}
function groupLabel(text, at) {
  return `<text class="f-lo" x="${at.x}" y="${at.y}" font-size="${LABEL_SIZE}" font-weight="${LABEL_WEIGHT}">${escape(text)}</text>`;
}
const FIGURE = { size: 18, unit: 13, gap: 5 };
function sizedFigure(spec, at) {
  const unitW = spec.unit === "" ? 0 : measure(spec.unit, FIGURE.unit) + FIGURE.gap;
  const value = `<text class="${fillOf(spec.tone)} num" x="${(at.end - unitW).toFixed(1)}" y="${at.y}" font-size="${FIGURE.size}" font-weight="650" text-anchor="end">${escape(spec.value)}</text>`;
  return spec.unit === "" ? value : `${value}<text class="f-lo" x="${at.end}" y="${at.y}" font-size="${FIGURE.unit}" text-anchor="end">${escape(spec.unit)}</text>`;
}

const PAD$2 = 0;
const LABEL_Y$1 = 13;
const BAR$1 = { y: 26, h: 8 };
const LEGEND = { top: 54, row: 18, size: 11.5, swatch: 8, gap: 16, inner: 6 };
const SPARK = { w: 120, h: 22, gap: 12 };
const NOTE_SIZE = 11.5;
const FOOT_H = 40;
const EMPTY_H = 22;
const BOTTOM_PAD$1 = 4;
const VALUE = { y: 40, size: 24, h: 34, unit: 13, gap: 6 };
const USED_OPACITY = [1, 0.72, 0.5, 0.34];
const OTHER_OPACITY = 0.2;
function paintOf(segment, rank, isSwatch = false) {
  if (segment.kind === "free")
    return isSwatch ? 'class="f-track s-strong"' : 'class="f-track"';
  if (segment.kind === "reserve")
    return 'class="f-strong"';
  const opacity = segment.kind === "other" ? OTHER_OPACITY : USED_OPACITY[rank] ?? OTHER_OPACITY;
  return `class="f-mid" fill-opacity="${opacity}"`;
}
function barSvg(view, width) {
  let x = PAD$2;
  const parts = view.segments.map((segment, rank) => {
    const share = segment.tokens / view.total * width;
    const drawn = `<rect ${paintOf(segment, rank)} x="${x.toFixed(1)}" y="${BAR$1.y}" width="${share.toFixed(1)}" height="${BAR$1.h}"/>`;
    x += share;
    return drawn;
  });
  const clip = `<clipPath id="ctx-bar"><rect x="${PAD$2}" y="${BAR$1.y}" width="${width}" height="${BAR$1.h}" rx="${BAR$1.h / 2}"/></clipPath>`;
  return `${clip}<g clip-path="url(#ctx-bar)"><rect class="f-track" x="${PAD$2}" y="${BAR$1.y}" width="${width}" height="${BAR$1.h}"/>${parts.join("")}</g>`;
}
function legendSvg(view, width) {
  let x = PAD$2;
  let row = 0;
  const body = view.segments.map((segment, rank) => {
    const label = `${segment.label} `;
    const value = compact(segment.tokens);
    const itemW = LEGEND.swatch + LEGEND.inner + measure(label, LEGEND.size) + measure(value, LEGEND.size, true);
    if (x > PAD$2 && x + itemW > PAD$2 + width) {
      row += 1;
      x = PAD$2;
    }
    const y = LEGEND.top + row * LEGEND.row;
    const swatch = `<rect ${paintOf(segment, rank, true)} x="${x + 0.5}" y="${y - LEGEND.swatch + 0.5}" width="${LEGEND.swatch - 1}" height="${LEGEND.swatch - 1}" rx="2"/>`;
    const textX = x + LEGEND.swatch + LEGEND.inner;
    const text = `<text x="${textX.toFixed(1)}" y="${y}" font-size="${LEGEND.size}"><tspan class="f-mid">${escape(label)}</tspan><tspan class="f-hi num">${value}</tspan></text>`;
    x += itemW + LEGEND.gap;
    return swatch + text;
  });
  return { body: body.join(""), rows: row + 1 };
}
function footSvg(spec, top) {
  const max = Math.max(...spec.turns, 1);
  const spark = sparkline({ x: PAD$2, y: top, width: SPARK.w, height: SPARK.h, values: spec.turns, max, tone: "neutral" });
  const hasSpark = spark !== "";
  const noteX = hasSpark ? PAD$2 + SPARK.w + SPARK.gap : PAD$2;
  const caption = spec.turns.length > 1 ? words().lastTurns(spec.turns.length) : "";
  const note = spec.forecast === "" ? "" : `<text class="f-hi" x="${noteX}" y="${top + 10}" font-size="${NOTE_SIZE}" font-weight="600">${escape(spec.forecast)}</text>`;
  const captionY = spec.forecast === "" ? top + 10 : top + SPARK.h + 2;
  const captionText = caption === "" ? "" : `<text class="f-lo" x="${noteX}" y="${captionY}" font-size="10.5">${escape(caption)}</text>`;
  return spark + note + captionText;
}
function headSvg(spec) {
  const value = spec.value === "" ? "" : `<text class="${fillOf(spec.tone)} num" x="${PAD$2}" y="${VALUE.y}" font-size="${VALUE.size}" font-weight="650">${escape(spec.value)}</text>`;
  const unitX = PAD$2 + measure(spec.value, VALUE.size, true) + VALUE.gap;
  const unit = spec.value === "" || spec.unit === undefined || spec.unit === "" ? "" : `<text class="f-lo" x="${unitX.toFixed(1)}" y="${VALUE.y}" font-size="${VALUE.unit}">${escape(spec.unit)}</text>`;
  return [
    groupLabel(words().contextTitle, { x: PAD$2, y: LABEL_Y$1 }),
    `<text class="f-lo num" x="${spec.width - PAD$2}" y="${LABEL_Y$1}" font-size="10.5" text-anchor="end">${escape(spec.meta)}</text>`,
    value,
    unit
  ].join("");
}
function contextSvg(spec) {
  const inner = spec.width - PAD$2 * 2;
  const dy = spec.value === "" ? 0 : VALUE.h;
  const legend = spec.view === null ? null : legendSvg(spec.view, inner);
  const middle = spec.view === null || legend === null ? `<text class="f-lo" x="${PAD$2}" y="${BAR$1.y + BAR$1.h}" font-size="${NOTE_SIZE}">${escape(words().noBreakdown)}</text>` : barSvg(spec.view, inner) + legend.body;
  const footTop = legend === null ? BAR$1.y + EMPTY_H : LEGEND.top + (legend.rows - 1) * LEGEND.row + LEGEND.row;
  const hasFoot = spec.turns.length > 1 || spec.forecast !== "";
  const height = (hasFoot ? footTop + FOOT_H : footTop) + BOTTOM_PAD$1 - LEGEND.row / 2 + dy;
  const foot = hasFoot ? footSvg(spec, footTop) : "";
  const alt = [words().contextTitle, [spec.value, spec.unit ?? ""].join(" ").trim(), spec.meta, ...spec.view?.segments.map((segment) => `${segment.label} ${compact(segment.tokens)}`) ?? [], spec.forecast].filter((part) => part !== "").join(" · ");
  const body = dy === 0 ? middle + foot : `<g transform="translate(0 ${dy})">${middle}${foot}</g>`;
  return svgDoc({ width: spec.width, height, body: headSvg(spec) + body, alt });
}

const BAR_MIN$1 = 16;
const BAR_MAX$1 = 48;
const BAR_CHROME = 4;
const USED_GLYPHS = ["█", "▓", "▒", "░"];
const OTHER_GLYPH = "░";
const FREE_GLYPH = "─";
const RESERVE_GLYPH = "┄";
function glyphOf(segment, rank) {
  if (segment.kind === "free")
    return FREE_GLYPH;
  if (segment.kind === "reserve")
    return RESERVE_GLYPH;
  return segment.kind === "other" ? OTHER_GLYPH : USED_GLYPHS[rank] ?? OTHER_GLYPH;
}
function cellsOf(view, width) {
  const cells = view.segments.map((segment) => Math.max(1, Math.round(segment.tokens / view.total * width)));
  const largest = cells.indexOf(Math.max(...cells));
  const drift = width - cells.reduce((sum, count) => sum + count, 0);
  if (largest >= 0)
    cells[largest] = Math.max(1, (cells[largest] ?? 0) + drift);
  return cells;
}
const isAccent = (segment) => segment.kind === "used";
function terminalBar(ui, view, columns) {
  const { Box, Text } = ui;
  const width = Math.max(BAR_MIN$1, Math.min(BAR_MAX$1, columns - BAR_CHROME));
  const cells = cellsOf(view, width);
  return h(Box, {
    flexDirection: "row"
  }, view.segments.map((segment, rank) => {
    const glyphs = glyphOf(segment, rank).repeat(cells[rank] ?? 0);
    return isAccent(segment) ? h(Text, {
      key: `bar-${rank}`
    }, glyphs) : h(Text, {
      key: `bar-${rank}`,
      dimColor: true
    }, glyphs);
  }));
}
function legendLines(view) {
  const entries = view.segments.map((segment, rank) => ({ segment, text: `${glyphOf(segment, rank)} ${segment.label} ${compact(segment.tokens)}` }));
  const isFilled = (segment) => segment.kind === "used" || segment.kind === "other";
  return [entries.filter((entry) => isFilled(entry.segment)), entries.filter((entry) => !isFilled(entry.segment))].map((group) => group.map((entry) => entry.text).join(" · ")).filter((line) => line !== "");
}
const WHOLE$1 = 100;
function figuresOf(card) {
  const memory = memoryOf(card);
  if (memory === null)
    return { meta: "", value: "", left: "", tone: "neutral" };
  const meta = memory.window === null ? compact(memory.tokens) : `${compact(memory.tokens)} / ${compact(memory.window)}`;
  const percent = memory.percent;
  return { meta, value: percent === null ? "" : percentText(percent), left: percent === null ? "" : percentText(Math.max(0, WHOLE$1 - percent)), tone: percent === null ? "neutral" : toneOf({ id: CONTEXT, percent, pace: null }) };
}
function compactedText(last) {
  if (last === null)
    return "";
  if (last.before === null || last.after === null)
    return words().compacted;
  return words().compactedFrom({ before: compact(last.before), after: compact(last.after) });
}
function actions(ui, card) {
  const { Box, Button, Text } = ui;
  const result = compactedText(card.lastCompact);
  if (card.context === null && result === "")
    return null;
  const tone = figuresOf(card).tone;
  const worth = tone === "neutral" || card.isCompacting ? null : terminalColor(tone);
  return h(Box, {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 2,
    flexWrap: "wrap"
  }, card.context !== null && !card.isCompacting && h(Button, {
    key: "compact-now",
    label: words().compactNow,
    onPress: card.compact
  }), card.isCompacting && h(Text, {
    dimColor: true
  }, words().compacting), worth !== null && h(Text, {
    color: worth
  }, pageWords().worthSummarizing), result !== "" && h(Text, {
    dimColor: true
  }, result));
}
function terminalCard$1(ui, card) {
  const { Box, Text } = ui;
  const spark = sparkText(card.turns, Math.max(...card.turns, 1));
  return h(Box, {
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row",
    justifyContent: "space-between"
  }, h(Text, {
    bold: true
  }, words().contextTitle), h(Text, {
    dimColor: true
  }, [figuresOf(card).value, figuresOf(card).meta].filter((part) => part !== "").join(" · "))), card.view === null ? h(Text, {
    dimColor: true
  }, words().noBreakdown) : terminalBar(ui, card.view, card.columns), card.view !== null && legendLines(card.view).map((line, index) => h(Text, {
    key: `legend-${index}`,
    dimColor: true
  }, line)), (spark !== "" || card.forecast !== "") && h(Box, {
    flexDirection: "row",
    columnGap: 1
  }, spark !== "" && h(Text, {
    dimColor: true
  }, `${words().lastTurns(card.turns.length)} ${spark}`), card.forecast !== "" && h(Text, null, card.forecast)));
}
function bodyOf(ui, card) {
  const Svg = card.svg;
  if (Svg === undefined || card.width === undefined)
    return terminalCard$1(ui, card);
  const figures = figuresOf(card);
  const spec = { view: card.view, turns: card.turns, forecast: card.forecast, width: card.width, ...figures, value: figures.left, unit: figures.left === "" ? "" : pageWords().left };
  return h(Svg, {
    key: "hud-context",
    ...motion.pic("hud-context", contextSvg(spec), { shows: spec })
  });
}
function contextCard(ui, card) {
  const { Box } = ui;
  return h(Box, {
    key: "context-card",
    flexDirection: "column",
    rowGap: 1
  }, bodyOf(ui, card), actions(ui, card));
}

const OPEN = "−";
const SHUT = "+";
const ROW_CHROME$1 = 4;
const toned = (ui, spec) => {
  const { Text } = ui;
  const color = terminalColor(spec.tone ?? "neutral");
  return color === undefined ? h(Text, {
    bold: spec.bold === true,
    wrap: "wrap"
  }, spec.text) : h(Text, {
    bold: spec.bold === true,
    color,
    wrap: "wrap"
  }, spec.text);
};
function foldHead(ui, spec) {
  const { Box, Button, Text } = ui;
  const isOpen = spec.folds.open.includes(spec.id);
  return h(Box, {
    key: `fold-row-${spec.id}`,
    flexDirection: "row",
    alignItems: "center"
  }, h(Button, {
    key: `fold-${spec.id}`,
    label: spec.name ?? pageWords().details,
    plain: true,
    dimColor: spec.name === undefined,
    onPress: () => spec.folds.fold(spec.id)
  }), h(Text, {
    dimColor: true
  }, isOpen ? OPEN : SHUT));
}
function commandsTree(ui, spec) {
  const { Box, Button, Text } = ui;
  const commands = spec.row.commands ?? [];
  if (commands.length === 0)
    return null;
  return h(Box, {
    key: `commands-${spec.id}`,
    flexDirection: "column",
    rowGap: 1
  }, h(Text, {
    dimColor: true,
    wrap: "wrap"
  }, pageWords().toChange), commands.map((command, index) => h(Box, {
    key: `command-${spec.id}-${index}`,
    flexDirection: "column"
  }, h(Text, {
    dimColor: true,
    wrap: "wrap"
  }, command.says), h(Box, {
    flexDirection: "row",
    columnGap: 1,
    alignItems: "center"
  }, h(Button, {
    key: `copy-${spec.id}-${index}`,
    label: pageWords().copy,
    variant: "secondary",
    onPress: (press) => spec.folds.copy(command.text, press)
  }), h(Text, null, command.text)))));
}
const dimLines = (ui, id, lines) => {
  const { Box, Text } = ui;
  return lines.length === 0 ? null : h(Box, {
    flexDirection: "column"
  }, lines.map((line, index) => h(Text, {
    key: `detail-${id}-${index}`,
    dimColor: true,
    wrap: "wrap"
  }, line)));
};
function detailsFold(ui, spec) {
  const { Box } = ui;
  if (spec.details.length === 0)
    return null;
  const isOpen = spec.folds.open.includes(spec.id);
  return h(Box, {
    key: `details-${spec.id}`,
    flexDirection: "column",
    rowGap: 1
  }, foldHead(ui, { id: spec.id, folds: spec.folds }), isOpen && dimLines(ui, spec.id, spec.details));
}
const isRowOpen = (spec) => spec.isLed === true || spec.folds.open.includes(spec.id);
function rowTree(ui, spec) {
  const { Box, Text } = ui;
  const { id, row, folds } = spec;
  const isOpen = isRowOpen(spec);
  const name = spec.isLed === true ? h(Text, {
    bold: true
  }, row.name) : foldHead(ui, { id, folds, name: row.name });
  const value = toned(ui, { text: row.value, tone: row.tone, bold: true });
  const isBeside = row.name.length + row.value.length + ROW_CHROME$1 <= folds.columns;
  const hasNote = row.note !== undefined && row.note !== "" && (isOpen || (row.tone ?? "neutral") !== "neutral");
  return h(Box, {
    key: `row-${id}`,
    flexDirection: "column"
  }, h(Box, {
    flexDirection: isBeside ? "row" : "column",
    ...isBeside ? { justifyContent: "space-between", alignItems: "center", columnGap: 2 } : {}
  }, name, value), hasNote && h(Text, {
    wrap: "wrap"
  }, row.note), isOpen && h(Box, {
    flexDirection: "column",
    rowGap: 1,
    marginBottom: 1
  }, h(Text, {
    dimColor: true,
    wrap: "wrap"
  }, row.hint), dimLines(ui, id, row.details ?? []), commandsTree(ui, { id, row, folds })));
}
const verdictLine = (ui, spec) => toned(ui, { ...spec, bold: true });
function refillsTree(ui, spec) {
  const { Box, Text } = ui;
  return h(Box, {
    key: `refills-${spec.id}`,
    flexDirection: "column"
  }, spec.resets.map((line, index) => h(Text, {
    key: `reset-${spec.id}-${index}`,
    dimColor: true,
    wrap: "wrap"
  }, line)), detailsFold(ui, { id: spec.id, details: spec.details, folds: spec.folds }));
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

const DAYS_KEPT = 30;
const LOG_VERSION = 2;
const EMPTY_LOG = { version: LOG_VERSION, at: 0, days: {}, files: {} };
const MESSAGE_ID = /^msg_[A-Za-z0-9]+$/;
const SESSION = /\/([^/]+?)(?:\/subagents\/[^/]+)?\.jsonl$/;
const SYNTHETIC = "<synthetic>";
const PAD$1 = 2;
const FNV_OFFSET = 2166136261;
const FNV_PRIME = 16777619;
const BASE36 = 36;
function hashOf(text) {
  let hash = FNV_OFFSET;
  for (let index = 0;index < text.length; index++)
    hash = Math.imul(hash ^ text.charCodeAt(index), FNV_PRIME) >>> 0;
  return hash.toString(BASE36);
}
const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const count = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
function recordOf(json) {
  try {
    const value = JSON.parse(json);
    return isRecord(value) ? value : null;
  } catch {
    return null;
  }
}
function parseLine(line) {
  const tab = line.indexOf("\t");
  const session = SESSION.exec(line.slice(0, Math.max(0, tab)))?.[1];
  const record = tab < 0 ? null : recordOf(line.slice(tab + 1));
  const usage = record?.usage;
  if (record === null || session === undefined || !isRecord(usage))
    return null;
  const { model, id } = record;
  const atMs = Date.parse(typeof record.timestamp === "string" ? record.timestamp : "");
  if (typeof model !== "string" || typeof id !== "string" || !MESSAGE_ID.test(id) || Number.isNaN(atMs))
    return null;
  const tokens = count(usage.input_tokens) + count(usage.output_tokens);
  const cache = count(usage.cache_creation_input_tokens) + count(usage.cache_read_input_tokens);
  if (model === SYNTHETIC || tokens + cache === 0)
    return null;
  return { session, model, id, atMs, tokens, cache };
}
const pad = (value) => String(value).padStart(PAD$1, "0");
function dayKey(ms) {
  const at = new Date(ms);
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
}
function dayStart(ms, back) {
  const at = new Date(ms);
  at.setHours(0, 0, 0, 0);
  at.setDate(at.getDate() - back);
  return at.getTime();
}
function openLog(days) {
  const open = new Map;
  for (const [key, day] of Object.entries(days)) {
    open.set(key, { tokens: day.tokens, cache: day.cache, models: new Map(Object.entries(day.models)), sessions: new Set(day.sessions), seen: new Set(day.seen) });
  }
  return open;
}
function addRow(open, row) {
  const key = dayKey(row.atMs);
  const day = open.get(key) ?? { tokens: 0, cache: 0, models: new Map, sessions: new Set, seen: new Set };
  open.set(key, day);
  const id = hashOf(row.id);
  if (day.seen.has(id))
    return;
  day.seen.add(id);
  day.tokens += row.tokens;
  day.cache += row.cache;
  day.models.set(row.model, (day.models.get(row.model) ?? 0) + 1);
  day.sessions.add(hashOf(row.session));
}
function closeLog(open, oldest) {
  const days = {};
  for (const [key, day] of open) {
    if (key < oldest)
      continue;
    days[key] = { tokens: day.tokens, cache: day.cache, models: Object.fromEntries(day.models), sessions: [...day.sessions], seen: [...day.seen] };
  }
  return days;
}
const isDay = (day) => isRecord(day) && typeof day.tokens === "number" && typeof day.cache === "number" && isRecord(day.models) && Array.isArray(day.sessions) && Array.isArray(day.seen);
function isLog(value) {
  if (!isRecord(value) || value.version !== LOG_VERSION || typeof value.at !== "number" || !isRecord(value.files) || !isRecord(value.days))
    return false;
  return Object.values(value.days).every(isDay);
}
function mergeLogs(one, other) {
  const days = { ...one.days };
  for (const [key, day] of Object.entries(other.days))
    if (day.seen.length > (days[key]?.seen.length ?? 0))
      days[key] = day;
  const files = Object.fromEntries(Object.entries(one.files).filter(([path, stamp]) => stamp.join() === other.files[path]?.join()));
  return { version: LOG_VERSION, at: Math.max(one.at, other.at), days, files };
}

const RANGES = [7, 30];
function pastViewOf(pasts, spec) {
  if (pasts === null)
    return null;
  return { past: spec.range === 30 ? pasts.month : pasts.week, choose: spec.choose };
}
const LEVELS = 4;
const MODEL = /^claude-([a-z]+)-(\d+(?:-\d{1,2})*)(?:-\d{8})?$/;
function modelName(id) {
  const found = MODEL.exec(id);
  if (found === null)
    return id;
  const family = found[1];
  return `${family.charAt(0).toUpperCase()}${family.slice(1)} ${found[2].replace(/-/g, ".")}`;
}
const rangeDays = (range, nowMs) => Array.from({ length: range }, (_, index) => dayStart(nowMs, range - 1 - index));
const levelOf = (tokens, max) => tokens <= 0 || max <= 0 ? 0 : Math.max(1, Math.ceil(tokens / max * LEVELS));
function topModel(counts) {
  const ranked = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return ranked[0] === undefined ? null : modelName(ranked[0][0]);
}
function pastOf(days, spec) {
  const starts = rangeDays(spec.range, spec.nowMs);
  const found = starts.map((start) => ({ start, key: dayKey(start), day: days[dayKey(start)] }));
  const max = Math.max(0, ...found.map((entry) => entry.day?.tokens ?? 0));
  const sessions = new Set;
  const models = new Map;
  for (const { day } of found) {
    for (const session of day?.sessions ?? [])
      sessions.add(session);
    for (const [model, count] of Object.entries(day?.models ?? {}))
      models.set(model, (models.get(model) ?? 0) + count);
  }
  const cells = found.map(({ start, key, day }) => ({ day: key, weekday: new Date(start).getDay(), tokens: day?.tokens ?? 0, level: levelOf(day?.tokens ?? 0, max) }));
  return {
    range: spec.range,
    activeDays: cells.filter((cell) => cell.tokens > 0).length,
    sessions: sessions.size,
    tokens: cells.reduce((sum, cell) => sum + cell.tokens, 0),
    cache: found.reduce((sum, entry) => sum + (entry.day?.cache ?? 0), 0),
    model: topModel(models),
    cells
  };
}
const pastsOf = (days, nowMs) => ({ week: pastOf(days, { range: 7, nowMs }), month: pastOf(days, { range: 30, nowMs }) });

const PAD = 0;
const LABEL_Y = 13;
const TOP = 28;
const STAT = { minW: 104, gap: 16, h: 48, value: 17, label: 10.5, labelY: 34 };
const STAT_COLUMNS = 2;
const CELL = { size: 11, gap: 3, radius: 2 };
const DAYS_PER_WEEK = 7;
const HEAT_GAP = 16;
const LETTER = { size: 10, gap: 4, descent: 3 };
const BOTTOM_PAD = 2;
const LEVEL_OPACITY = [0, 0.3, 0.5, 0.75, 1];
const stride = CELL.size + CELL.gap;
const weeksOf = (cells) => Math.ceil(((cells[0]?.weekday ?? 0) + cells.length) / DAYS_PER_WEEK);
function statsOf(past) {
  return [
    { value: `${past.activeDays}/${past.range}`, label: words().activeDays },
    { value: String(past.sessions), label: words().sessions },
    { value: compact(past.tokens), label: words().tokens },
    { value: past.model ?? "—", label: words().topModel }
  ];
}
function gridOf(past, width) {
  const widest = Math.max(...statsOf(past).map((stat) => Math.max(measure(stat.value, STAT.value, true), measure(stat.label, STAT.label))));
  const w = Math.max(STAT.minW, Math.ceil(widest + STAT.gap));
  return { columns: STAT_COLUMNS * w <= width ? STAT_COLUMNS : 1, w };
}
function statsSvg(past, spec) {
  const { top, grid } = spec;
  return statsOf(past).map((stat, index) => {
    const x = PAD + index % grid.columns * grid.w;
    const y = top + Math.floor(index / grid.columns) * STAT.h;
    const value = `<text class="f-hi num" x="${x}" y="${y + STAT.value + 2}" font-size="${STAT.value}" font-weight="620">${escape(stat.value)}</text>`;
    return `${value}<text class="f-lo" x="${x}" y="${y + STAT.labelY}" font-size="${STAT.label}">${escape(stat.label)}</text>`;
  }).join("");
}
function cellSvg(cell, at) {
  const paint = cell.level === 0 ? 'class="f-track"' : `class="f-mid" fill-opacity="${LEVEL_OPACITY[Math.min(LEVELS, cell.level)]}"`;
  const tip = escape(words().dayTokens(cell.day, compact(cell.tokens)));
  return `<rect ${paint} x="${at.x}" y="${at.y}" width="${CELL.size}" height="${CELL.size}" rx="${CELL.radius}"><title>${tip}</title></rect>`;
}
function weekHeat(cells) {
  const letterY = CELL.size + LETTER.gap + LETTER.size;
  const draw = (origin) => cells.map((cell, index) => {
    const x = origin.x + index * stride;
    const letter = (weekdays()[cell.weekday] ?? "").charAt(0);
    return `${cellSvg(cell, { x, y: origin.y })}<text class="f-lo" x="${x + CELL.size / 2}" y="${origin.y + letterY}" font-size="${LETTER.size}" text-anchor="middle">${escape(letter)}</text>`;
  }).join("");
  return { w: cells.length * stride - CELL.gap, h: letterY + LETTER.descent, draw };
}
function monthHeat(cells) {
  const first = cells[0]?.weekday ?? 0;
  const draw = (origin) => cells.map((cell, index) => {
    const place = first + index;
    const x = origin.x + Math.floor(place / DAYS_PER_WEEK) * stride;
    const y = origin.y + place % DAYS_PER_WEEK * stride;
    return cellSvg(cell, { x, y });
  }).join("");
  return { w: weeksOf(cells) * stride - CELL.gap, h: DAYS_PER_WEEK * stride - CELL.gap, draw };
}
const heatOf = (cells) => cells.length <= DAYS_PER_WEEK ? weekHeat(cells) : monthHeat(cells);
function pastSvg(spec) {
  const { past, width } = spec;
  const grid = gridOf(past, width);
  const statsW = grid.columns * grid.w;
  const heat = heatOf(past.cells);
  const isBeside = PAD + statsW + HEAT_GAP + heat.w + PAD <= width;
  const statsH = Math.ceil(statsOf(past).length / grid.columns) * STAT.h;
  const heatAt = isBeside ? { x: width - PAD - heat.w, y: TOP } : { x: PAD, y: TOP + statsH };
  const height = (isBeside ? TOP + Math.max(statsH, heat.h) : heatAt.y + heat.h) + BOTTOM_PAD;
  const range = words().lastDays(past.range);
  const head = [
    groupLabel(words().pastTitle, { x: PAD, y: LABEL_Y }),
    `<text class="f-lo" x="${width - PAD}" y="${LABEL_Y}" font-size="12" text-anchor="end">${escape(range)}</text>`
  ].join("");
  const alt = [words().pastTitle, range, ...statsOf(past).map((stat) => `${stat.label} ${stat.value}`)].join(" · ");
  return svgDoc({ width, height, body: head + statsSvg(past, { top: TOP, grid }) + heat.draw(heatAt), alt });
}

const LEVEL_GLYPHS = ["·", "░", "▒", "▓", "█"];
const lineOf = (past) => words().pastLine({ active: past.activeDays, range: past.range, sessions: past.sessions, tokens: compact(past.tokens), cache: compact(past.cache), model: past.model });
const stripOf = (past) => past.cells.map((cell) => LEVEL_GLYPHS[cell.level] ?? LEVEL_GLYPHS[0]).join("");
const cacheLine = (ui, past) => {
  const { Text } = ui;
  return past.cache > 0 ? h(Text, {
    key: "past-cache",
    dimColor: true,
    wrap: "wrap"
  }, pageWords().cacheRead(compact(past.cache))) : null;
};
function switchOf(ui, card) {
  const { Box, Button } = ui;
  return h(Box, {
    flexDirection: "row",
    columnGap: 1
  }, RANGES.map((range) => {
    const isShown = range === card.past.range;
    const look = isShown ? { variant: "secondary" } : { plain: true, dimColor: true };
    return h(Button, {
      key: `past-${range}`,
      label: words().rangeLabel(range),
      ...look,
      onPress: () => card.choose(range)
    });
  }));
}
function terminalCard(ui, card) {
  const { Box, Text } = ui;
  return h(Box, {
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row",
    columnGap: 1
  }, h(Text, {
    bold: true
  }, words().pastTitle), h(Text, {
    dimColor: true
  }, lineOf(card.past))), h(Box, {
    flexDirection: "row",
    columnGap: 2,
    alignItems: "center"
  }, h(Text, null, stripOf(card.past)), switchOf(ui, card)));
}
function pastCard(ui, card) {
  const { Box } = ui;
  const Svg = card.svg;
  if (Svg === undefined || card.width === undefined) {
    return h(Box, {
      key: "past-card"
    }, terminalCard(ui, card));
  }
  const spec = { past: card.past, width: card.width };
  return h(Box, {
    key: "past-card",
    flexDirection: "column"
  }, h(Svg, {
    key: "hud-past",
    ...motion.pic("hud-past", pastSvg(spec), { shows: spec })
  }), cacheLine(ui, card.past), h(Box, {
    marginTop: 1
  }, switchOf(ui, card)));
}

const ORDER = ["budget", "cache", "effort"];
const rankOf = (section) => {
  const rank = ORDER.indexOf(section.id);
  return rank === -1 ? ORDER.length : rank;
};
const TONES = ["neutral", "warn", "danger"];
const isText = (value) => typeof value === "string";
const isNamed = (value) => isText(value) && value.trim() !== "";
const isTexts = (value) => value === undefined || Array.isArray(value) && value.every(isText);
function isRow(value) {
  if (typeof value !== "object" || value === null)
    return false;
  const row = value;
  const commands = row.commands ?? [];
  const isCommand = (command) => typeof command === "object" && command !== null && isNamed(command.text) && isText(command.says);
  const hasTone = row.tone === undefined || TONES.includes(row.tone);
  return isNamed(row.id) && isNamed(row.name) && isText(row.value) && isText(row.hint) && hasTone && (row.note === undefined || isText(row.note)) && isTexts(row.details) && Array.isArray(commands) && commands.every(isCommand);
}
const rowsOf = (section) => Array.isArray(section.rows) ? section.rows.filter(isRow) : [];
function isSection(value) {
  if (typeof value !== "object" || value === null)
    return false;
  const section = value;
  const actions = section.actions ?? [];
  const isAction = (action) => typeof action === "object" && action !== null && isText(action.id) && isNamed(action.label);
  return isNamed(section.id) && isText(section.title) && Array.isArray(section.lines) && section.lines.every(isText) && TONES.includes(section.tone) && Array.isArray(actions) && actions.every(isAction);
}
const ordered = (sections) => [...sections].sort((a, b) => rankOf(a) - rankOf(b));
function actionsRow(ui, section, press) {
  const { Box, Button } = ui;
  const actions = section.actions ?? [];
  if (actions.length === 0)
    return null;
  return h(Box, {
    key: `usage-${section.id}-actions`,
    flexDirection: "row",
    columnGap: 1
  }, actions.map((action) => h(Button, {
    key: `usage-${section.id}-${action.id}`,
    label: action.label,
    variant: action.isOn === true ? "primary" : "secondary",
    onPress: () => press(section.id, action.id)
  })));
}
const foldIdOf = (section, row) => row.id === section.id ? section.id : `${section.id}-${row.id}`;
function linesTree(ui, section) {
  const { Box, Text } = ui;
  const color = terminalColor(section.tone);
  return h(Box, {
    flexDirection: "column"
  }, color === undefined ? h(Text, {
    bold: true
  }, section.title) : h(Text, {
    bold: true,
    color
  }, section.title), section.lines.map((line, index) => h(Text, {
    key: `usage-${section.id}-${index}`,
    dimColor: section.isEmpty === true || index > 0,
    wrap: "wrap"
  }, line)));
}
function sectionTree(ui, section, view, isLed = false) {
  const { Box } = ui;
  const rows = rowsOf(section).map((row) => ({ id: foldIdOf(section, row), row, folds: view.folds, isLed }));
  const hasActions = rows.length === 0 || rows.some(isRowOpen);
  return h(Box, {
    key: `usage-${section.id}`,
    flexDirection: "column"
  }, rows.length === 0 ? linesTree(ui, section) : rows.map((row) => rowTree(ui, row)), hasActions && actionsRow(ui, section, view.press));
}
function sectionsTree(ui, view) {
  const { Box } = ui;
  return h(Box, {
    flexDirection: "column"
  }, ordered(view.sections).map((section) => sectionTree(ui, section, view)));
}

const TILE = { minW: 190, maxW: 260, h: 48, notedH: 64, gap: 28, rowGap: 16, foot: 6 };
const BAR = { top: 22, height: 6 };
const LIVE = { r: 3, gap: 7 };
const BREATHE_CSS = ".breathe{animation:breathe 1.8s steps(9,end) infinite}@keyframes breathe{50%{opacity:.35}}";
const COLUMN_CHOICES = [4, 2, 1];
function columnsFor(count, maxWidth) {
  const fits = (cols) => cols * TILE.minW + (cols - 1) * TILE.gap <= maxWidth;
  const cols = Math.min(count, COLUMN_CHOICES.find(fits) ?? 1);
  const tileW = cols === 1 ? maxWidth : Math.min(TILE.maxW, (maxWidth - (cols - 1) * TILE.gap) / cols);
  return { cols, tileW: Math.max(TILE.minW, Math.floor(tileW)) };
}
const textAt = (spec) => `<text class="${spec.cls}" x="${spec.x}" y="${spec.y}" font-size="${spec.size}" font-weight="${spec.weight ?? 500}"${spec.anchor === undefined ? "" : ` text-anchor="${spec.anchor}"`}>${escape(spec.value)}</text>`;
const figureText = (tile) => tile.unit === "" ? tile.value : `${tile.value} ${tile.unit}`;
const isNoted = (tile) => tile.note !== "" && tile.noteTone !== "neutral";
function tileSvg(tile, { x, y, width }, isLive) {
  const bar = tile.arc === null ? "" : meter({ x, y: y + BAR.top, width, height: BAR.height, percent: tile.arc.percent, tone: tile.tone, pace: tile.arc.pace });
  return [
    isLive ? `<circle class="f-edit breathe" cx="${x + LIVE.r}" cy="${y + 9}" r="${LIVE.r}"/>` : "",
    groupLabel(tile.label, { x: isLive ? x + LIVE.r * 2 + LIVE.gap : x, y: y + 13 }),
    sizedFigure({ value: tile.value, unit: tile.unit, tone: tile.tone }, { end: x + width, y: y + 14 }),
    bar,
    textAt({ x, y: y + 44, cls: "f-lo", size: 11.5, value: tile.refill }),
    isNoted(tile) ? textAt({ x, y: y + 60, cls: fillOf(tile.noteTone, "lo"), size: 11.5, value: tile.note }) : ""
  ].join("");
}
function tilesSvg(spec) {
  const { cols, tileW } = columnsFor(spec.tiles.length, spec.maxWidth);
  const rows = Math.ceil(spec.tiles.length / cols);
  const width = cols * tileW + (cols - 1) * TILE.gap;
  const rowHeights = Array.from({ length: rows }, (_, row) => spec.tiles.slice(row * cols, (row + 1) * cols).some(isNoted) ? TILE.notedH : TILE.h);
  const rowTops = rowHeights.map((_, row) => rowHeights.slice(0, row).reduce((sum, h) => sum + h + TILE.rowGap, 0));
  const tiles = spec.tiles.map((tile, index) => tileSvg(tile, { x: index % cols * (tileW + TILE.gap), y: rowTops[Math.floor(index / cols)] ?? 0, width: tileW }, spec.isLive === true && index === 0));
  const alt = [spec.title, ...spec.tiles.map((tile) => `${tile.label} ${figureText(tile)} · ${[tile.refill, tile.note, tile.caption].filter((part) => part !== "").join(" · ")}`)].join("; ");
  return svgDoc({ width, height: (rowTops[rows - 1] ?? 0) + (rowHeights[rows - 1] ?? 0) + TILE.foot, body: tiles.join(""), alt, css: BREATHE_CSS });
}

const PX_PER_COLUMN = 9;
const BAR_MAX = 24;
const BAR_MIN = 8;
const ROW_CHROME = 48;
const LABEL_WIDTH = 7;
function rangeText(series) {
  if (series.length < 2)
    return "";
  return words().range(percentText(Math.min(...series)), percentText(Math.max(...series)));
}
const WHOLE = 100;
const leftOf = (used) => WHOLE - Math.min(WHOLE, Math.max(0, Math.round(used)));
function noteOf(gauge) {
  if (gauge.forecast !== "")
    return { note: gauge.forecast, noteTone: gauge.tone };
  if (gauge.pace === null)
    return { note: "", noteTone: "neutral" };
  const ahead = Math.round(gauge.percent - gauge.pace);
  if (ahead >= AHEAD_POINTS)
    return { note: words().ahead(ahead), noteTone: gauge.tone };
  return { note: pageWords().mark(gauge.long, percentText(leftOf(gauge.pace))), noteTone: "neutral" };
}
function refillOf(gauge, view) {
  const resetsAt = view.usage?.gauges.find((each) => each.id === gauge.id)?.resetsAt;
  const at = resetsAt === undefined || resetsAt === null ? Number.NaN : Date.parse(resetsAt);
  return Number.isNaN(at) || at <= view.nowMs ? "" : usageWords().refill(whenText(at, view.nowMs), waitText(at - view.nowMs));
}
function gaugeTile(gauge, view) {
  const series = seriesOf(view.history, gauge.id);
  return {
    label: gauge.long,
    refill: refillOf(gauge, view),
    value: gauge.isReset ? gaugeValue(gauge) : percentText(leftOf(gauge.percent)),
    unit: gauge.isReset ? "" : pageWords().left,
    ...noteOf(gauge),
    tone: gauge.tone,
    arc: { percent: leftOf(gauge.percent), pace: gauge.pace === null ? null : leftOf(gauge.pace) },
    caption: rangeText(series.map(leftOf))
  };
}
function stillTile(tile, gauge) {
  const isPaceNote = gauge !== undefined && gauge.pace !== null && tile.note !== gauge.forecast;
  return { ...tile, refill: "", note: isPaceNote ? "" : tile.note, arc: tile.arc?.percent ?? null };
}
const PLAN_WINDOWS = ["five_hour", "seven_day"];
const isSubscriber = (view) => view.usage?.gauges.some((gauge) => PLAN_WINDOWS.includes(gauge.id)) === true;
const turnText = (turn) => words().turn({ input: compact(turn.input), output: compact(turn.output), cache: percentText(cachePercent(turn)), requests: turn.requests });
const costRow = (view, usd) => ({
  id: "cost",
  name: pageWords().costName,
  value: costText(usd),
  hint: isSubscriber(view) ? pageWords().costHintPlan : pageWords().costHintPaid
});
const memoryDetails = (view) => view.turn === null || view.turn.requests === 0 ? [] : [turnText(view.turn)];
function terminalRow(ui, gauge, view) {
  const { Box, Text } = ui;
  const width = Math.max(BAR_MIN, Math.min(BAR_MAX, view.columns - ROW_CHROME));
  const series = seriesOf(view.history, gauge.id);
  const extras = [gauge.forecast, gauge.forecast === "" ? rangeText(series) : ""].filter((part) => part !== "");
  return h(Box, {
    key: `gauge-${gauge.id}`,
    flexDirection: "row",
    columnGap: 1
  }, h(Text, {
    dimColor: true
  }, gauge.short.padEnd(LABEL_WIDTH)), barTree(ui, { gauge, width }), toneText(ui, { text: gaugeValue(gauge), tone: gauge.tone }), extras.length > 0 && h(Text, {
    dimColor: true
  }, `· ${extras.join(" · ")}`), series.length > 1 && h(Text, {
    dimColor: true
  }, sparkText(series, 100)));
}
function cardOf(view, gauges, width) {
  const turnsLeft = view.forecasts.turnsLeft;
  const forecast = gauges.find((gauge) => gauge.id === CONTEXT)?.forecast ?? (turnsLeft === null ? "" : words().turnsLeft(turnsLeft));
  return {
    ...view.card,
    forecast,
    context: view.usage?.context ?? null,
    columns: view.columns,
    ...width === undefined || view.svg === undefined ? {} : { width, svg: view.svg }
  };
}
function metersTree(ui, view, limits) {
  const { Box, Text } = ui;
  if (limits.length === 0)
    return null;
  const meta = words().readings(view.history.length);
  const Svg = view.svg;
  if (Svg === undefined) {
    return h(Box, {
      key: "hud-meters",
      flexDirection: "column"
    }, h(Box, {
      flexDirection: "row",
      justifyContent: "space-between"
    }, h(Text, {
      bold: true
    }, pageWords().allowanceTitle), h(Text, {
      dimColor: true
    }, meta)), limits.map((gauge) => terminalRow(ui, gauge, view)));
  }
  const tiles = limits.map((gauge) => gaugeTile(gauge, view));
  const spec = { title: pageWords().allowanceTitle, tiles, maxWidth: view.columns * PX_PER_COLUMN };
  const shows = { ...spec, tiles: tiles.map((tile, index) => stillTile(tile, limits[index])) };
  return h(Svg, {
    key: "hud-tiles",
    ...motion.pic("hud-tiles", tilesSvg({ ...spec, isLive: view.isLive }), { shows })
  });
}
function body(ui, view, usage) {
  const { Box } = ui;
  const gauges = gaugeViews(usage, view.nowMs, view.forecasts);
  const width = view.svg === undefined ? undefined : view.columns * PX_PER_COLUMN;
  const folds = view.sections.folds;
  const allowance = view.allowance;
  const limits = gauges.filter((gauge) => gauge.id !== CONTEXT);
  const isDrawn = view.svg !== undefined;
  const marks = isDrawn ? limits.flatMap((gauge) => gauge.pace === null ? [] : [pageWords().mark(gauge.long, percentText(leftOf(gauge.pace)))]) : [];
  return h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, allowance !== null && verdictLine(ui, { text: allowance.verdict, tone: allowance.tone }), h(Box, {
    flexDirection: "column"
  }, metersTree(ui, view, limits), allowance !== null && refillsTree(ui, { id: "hud-pace", resets: isDrawn ? [] : allowance.resets, details: [...allowance.details, ...marks], folds })), h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, contextCard(ui, cardOf(view, gauges, width)), detailsFold(ui, { id: "hud-memory", details: memoryDetails(view), folds })), h(Box, {
    flexDirection: "column"
  }, usage.costUsd !== null && rowTree(ui, { id: "hud-cost", row: costRow(view, usage.costUsd), folds }), sectionsTree(ui, restOf(view))), view.past !== null && pastCard(ui, view.svg === undefined || width === undefined ? view.past : { ...view.past, width, svg: view.svg }));
}
const ledOf = (view) => view.sections.sections.find((section) => section.id === view.focus);
const restOf = (view) => ({ ...view.sections, sections: ordered(view.sections.sections).filter((section) => section !== ledOf(view)) });
const isUnreadOf = (usage) => usage === null || usage.gauges.length === 0 && usage.costUsd === null;
function paneTree(ui, view) {
  const { Box, Text } = ui;
  const usage = view.usage;
  const led = ledOf(view);
  const isUnread = isUnreadOf(usage);
  return h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, led !== undefined && sectionTree(ui, led, view.sections, true), isUnread || usage === null ? h(Text, {
    dimColor: true
  }, words().noReadings) : body(ui, view, usage), isUnread && sectionsTree(ui, restOf(view)));
}
function withHome(ui, spec) {
  const { Box } = ui;
  return h(Box, {
    flexDirection: "column"
  }, HomeButton(ui, spec.goHome, words().paneTitle), spec.tree);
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

const NOTICE_MS = 30000;
const shownAt = new Map;
function isLive(notice, nowMs) {
  if (notice === undefined || notice === null)
    return false;
  const expiresAt = notice.expiresAt;
  return typeof expiresAt !== "number" || expiresAt <= 0 || expiresAt > nowMs;
}
function headToDraw(queue, nowMs) {
  const head = queue[0];
  if (head === undefined)
    return null;
  if (!shownAt.has(head.id))
    shownAt.set(head.id, nowMs);
  return head;
}
function expired(queue, nowMs) {
  const head = queue[0];
  const since = head === undefined ? undefined : shownAt.get(head.id);
  if (head === undefined || since === undefined || nowMs - since < NOTICE_MS)
    return queue;
  shownAt.delete(head.id);
  return queue.slice(1);
}
function resetSlot() {
  shownAt.clear();
}

const NOTICE_PERCENT = 90;
function toUsage(measured) {
  const gauges = measured.rateLimits.map((limit) => ({
    id: limit.kind,
    label: labelOf(limit.kind),
    percent: limit.percentUsed,
    resetsAt: limit.resetsAt ?? null
  }));
  const { percent, tokens, window } = measured.context;
  if (percent !== undefined)
    gauges.push({ id: CONTEXT, label: labelOf(CONTEXT), percent, resetsAt: null });
  const context = tokens === undefined ? null : { tokens, window };
  return { gauges, costUsd: measured.cost?.usd ?? null, context };
}
function addUsage(turn, usage) {
  const inputSide = usage.input_tokens + usage.cache_read_input_tokens + usage.cache_creation_input_tokens;
  return {
    requests: turn.requests + 1,
    input: turn.input + inputSide,
    output: turn.output + usage.output_tokens,
    cacheRead: turn.cacheRead + usage.cache_read_input_tokens
  };
}
function newNotices(fresh, spec) {
  return fresh.gauges.filter((gauge) => gauge.id !== CONTEXT && gauge.percent >= NOTICE_PERCENT).flatMap((gauge) => {
    const id = `${gauge.id}:${gauge.resetsAt}`;
    if (spec.noticed.has(id))
      return [];
    spec.noticed.add(id);
    const reset = untilReset(gauge.resetsAt, spec.nowMs, spacedUnits());
    const label = longLabelOf(gauge.id);
    const head = isFull(gauge.percent) ? words().limitFull(label) : words().limitAt(label, valueText(gauge.percent));
    return [reset === "" ? head : `${head} · ${resetText(reset)}`];
  });
}

const usageAtom$2 = atom({ plugin: "hud-pro", key: "usage" }, null);
const turnAtom$1 = atom({ plugin: "hud-pro", key: "turn" }, { requests: 0, input: 0, output: 0, cacheRead: 0 });
const lastTurnAtom$1 = atom({ plugin: "hud-pro", key: "lastTurn" }, null);
const hiddenAtom$1 = atom({ plugin: "hud-pro", key: "isHidden" }, false);
const historyAtom$1 = atom({ plugin: "hud-pro", key: "history" }, []);
const compactingAtom = atom({ plugin: "hud-pro", key: "isCompacting" }, false);
const contextTurnsAtom$2 = atom({ plugin: "hud-pro", key: "contextTurns" }, []);
const lastCompactAtom = atom({ plugin: "hud-pro", key: "lastCompact" }, null);
const liveAtom$1 = atom({ plugin: "hud-pro", key: "isLive" }, false);
const pastAtom$1 = atom({ plugin: "hud-pro", key: "past" }, null);
const rangeAtom$1 = atom({ plugin: "hud-pro", key: "pastRange" }, 7);
const sharesAtom$1 = atom({ plugin: "hud-pro", key: "shares" }, []);
const noticesAtom$1 = atom({ plugin: "hud-pro", key: "notices" }, []);
const focusAtom$1 = atom({ plugin: "hud-pro", key: "focus" }, null);
const openAtom = atom({ plugin: "hud-pro", key: "open" }, []);
async function forecastsOf$1($, usage) {
  return forecastsFrom({ history: await read($, historyAtom$1), turns: await read($, contextTurnsAtom$2), usage });
}
let reading = null;
async function breakdownView($) {
  const nowMs = await $.clock.now();
  const fresh = freshBreakdown(nowMs);
  if (fresh !== undefined)
    return fresh;
  reading ??= readBreakdown($, nowMs).finally(() => {
    reading = null;
  });
  return reading;
}
async function readBreakdown($, nowMs) {
  try {
    return keepBreakdown(nowMs, (await $.session.usage({ breakdown: "summary" })).context.breakdown);
  } catch {
    $.ui.log("hud-pro: context breakdown failed", { to: "debug" });
    return keepLast(nowMs);
  }
}
const TURN_RUNNING = /a turn is running/i;
let owed = null;
function waitForTurn($, then) {
  owed = { then };
  $.ui.toast(words().compactQueued);
}
async function compactOnce($, then) {
  try {
    if (await read($, liveAtom$1))
      return waitForTurn($, then);
    const result = await $.session.compact();
    forgetBreakdown();
    const done = compactedOf(result, await $.clock.now());
    if (done !== null)
      await update($, lastCompactAtom, () => done);
    await then?.();
    const fresh = withMemory(toUsage(await $.session.usage()), await breakdownView($));
    await update($, usageAtom$2, () => fresh);
  } catch (error) {
    if (TURN_RUNNING.test(reasonOf(error)))
      waitForTurn($, then);
    else
      $.ui.toast(words().compactFailed(reasonOf(error)));
  } finally {
    await update($, compactingAtom, () => false);
    await rewriteHub($);
  }
}
function compactNow($, then) {
  update($, compactingAtom, () => true).then(() => rewriteHub($)).catch(() => $.ui.log("hud-pro: the card could not be written", { to: "debug" }));
  $.clock.after(1, () => void compactOnce($, then));
}
function compactOwed($) {
  if (owed === null)
    return;
  const { then } = owed;
  owed = null;
  compactNow($, then);
}
async function goHome($) {
  try {
    await $.state.set({ plugin: "hud-pro", key: "home" }, { at: await $.clock.now() });
  } catch {
    $.ui.log("hud-pro: could not go back to the hub", { to: "debug" });
  }
}
async function paneFacts($) {
  const [, turn, isOn, usage, history, nowMs, view, turns, lastCompact, isCompacting, live, past, range, focus, open, ...published] = await Promise.all([
    $.state.get({ plugin: "hud-pro", key: "beat" }),
    read($, turnAtom$1),
    $.state.get({ plugin: "modz", key: "isOn" }),
    read($, usageAtom$2),
    read($, historyAtom$1),
    $.clock.now(),
    breakdownView($),
    read($, contextTurnsAtom$2),
    read($, lastCompactAtom),
    read($, compactingAtom),
    read($, liveAtom$1),
    read($, pastAtom$1),
    read($, rangeAtom$1),
    read($, focusAtom$1),
    read($, openAtom),
    $.state.get({ plugin: "session-budget", key: "section" }).then((got) => got.value),
    $.state.get({ plugin: "cache-tax", key: "section" }).then((got) => got.value),
    $.state.get({ plugin: "effort-router", key: "section" }).then((got) => got.value)
  ]);
  const [shown, shares] = await Promise.all([turn.requests > 0 ? turn : read($, lastTurnAtom$1), isUnreadOf(usage) ? null : read($, sharesAtom$1)]);
  const allowance = shares === null ? null : allowanceOf({ paces: pacesOf({ usage, history, nowMs }), shares, nowMs });
  return { isHubOn: isOn.value === true, usage, history, turn: shown, nowMs, card: { view, turns, lastCompact, isCompacting }, isLive: live, past, range, focus, open, allowance, sections: published.filter(isSection) };
}
async function pressSection($, section, action) {
  try {
    await $.state.set({ plugin: "hud-pro", key: "press" }, { section, action, at: await $.clock.now() });
    $.ui.invalidate("ui.render");
  } catch {
    $.ui.log("hud-pro: a section press failed", { to: "debug" });
  }
}
async function toggleFold($, id) {
  await update($, openAtom, (open) => open.includes(id) ? open.filter((each) => each !== id) : [...open, id]);
}
async function copyLine($, text, press) {
  const surface = press?.surface;
  try {
    const done = await $.ui.copy(surface === undefined ? { text } : { text, surface });
    $.ui.toast(done.isCopied ? pageWords().copied : pageWords().notCopied);
  } catch {
    $.ui.log("hud-pro: a command could not be copied", { to: "debug" });
  }
}
function onPane(on) {
  on("ui.render", { component: "Pane", requestId: PANE$1 }, async ($, e) => {
    const ui = $.ui.resolve(e);
    const f = await paneFacts($);
    const card = { ...f.card, compact: () => compactNow($) };
    const tree = paneTree(ui, {
      usage: f.usage,
      history: f.history,
      turn: f.turn,
      columns: e.props.bodyColumns,
      nowMs: f.nowMs,
      card,
      isLive: f.isLive,
      forecasts: forecastsFrom({ history: f.history, turns: f.card.turns, usage: f.usage }),
      past: pastViewOf(f.past, { range: f.range, choose: (range) => void update($, rangeAtom$1, () => range) }),
      allowance: f.allowance,
      sections: {
        sections: f.sections,
        press: (section, action) => void pressSection($, section, action),
        folds: { columns: e.props.bodyColumns, open: f.open, fold: (id) => void toggleFold($, id), copy: (text, press) => void copyLine($, text, press) }
      },
      focus: f.focus,
      ...e.surface !== "terminal" && "Svg" in ui ? { svg: ui.Svg } : {}
    });
    return pinned(e, f.isHubOn ? withHome(ui, { tree, goHome: () => void goHome($) }) : tree);
  });
}
async function isOutranked($) {
  const nowMs = await $.clock.now();
  const values = [
    (await $.state.get({ plugin: "reflect", key: "notice" })).value,
    (await $.state.get({ plugin: "you-should-know", key: "notice" })).value,
    (await $.state.get({ plugin: "cache-tax", key: "notice" })).value,
    (await $.state.get({ plugin: "session-budget", key: "notice" })).value,
    (await $.state.get({ plugin: "effort-router", key: "notice" })).value
  ];
  return values.some((value) => isLive(value, nowMs));
}
async function noticeRow($, ui) {
  const queue = await read($, noticesAtom$1);
  if (queue.length === 0 || await isOutranked($))
    return null;
  const head = headToDraw(queue, await $.clock.now());
  const { Box, Text } = ui;
  return head === null ? null : h(Box, {
    key: "hud-pro-notice"
  }, h(Text, {
    dimColor: true,
    wrap: "wrap"
  }, head.text));
}
async function hudRow($, site) {
  const usage = await read($, usageAtom$2);
  if (usage === null || await read($, hiddenAtom$1))
    return null;
  if (site.surface !== "terminal" && "Svg" in site.ui)
    return null;
  return bandRow(site.ui, {
    usage,
    columns: site.columns,
    nowMs: await $.clock.now(),
    forecasts: await forecastsOf$1($, usage),
    canCompact: !site.isWorking && !await read($, compactingAtom),
    compact: () => compactNow($),
    isAlertsOnly: isAlertsOnly(band.chosen ?? band.setting)
  });
}
function onBand(on) {
  on("ui.render", { component: "AbovePrompt" }, async ($, e, next) => {
    const theirs = await next(e);
    try {
      if (e.props.hasSurvey)
        return theirs;
      await $.state.get({ plugin: "hud-pro", key: "beat" });
      const ui = $.ui.resolve(e);
      const notice = await noticeRow($, ui);
      const row = await hudRow($, { ui, surface: e.surface, columns: e.props.bodyColumns, isWorking: e.props.isWorking });
      if (notice === null && row === null)
        return theirs;
      const { Box } = ui;
      return h(Box, {
        flexDirection: "column"
      }, notice, theirs, row === null ? null : pinned(e, row));
    } catch {
      $.ui.log("hud-pro: band render failed", { to: "debug" });
      return theirs;
    }
  });
}
function onDraw(on) {
  onPane(on);
  onBand(on);
}

const LOG_KEY = "hud-pro.past";
const FOLDER = "modz-hud";
const why$1 = (error) => error instanceof Error ? error.message : String(error);
const pastPath = (root) => `${root.replace(/[\\/][^\\/]*$/, "")}/${FOLDER}/past.json`;
async function fileLog($, path) {
  try {
    const log = JSON.parse(await $.fs.read(path));
    return isLog(log) ? log : null;
  } catch {
    return null;
  }
}
let renames = null;
async function canRename($, path) {
  if (renames !== null)
    return renames;
  try {
    await $.fs.rename(`${path}.probe`, `${path}.probe`);
    renames = true;
  } catch (error) {
    renames = !(error instanceof TypeError);
  }
  return renames;
}
async function replace($, path, text) {
  if (!await canRename($, path))
    return $.fs.write(path, text);
  const temp = `${path}.${await $.clock.now()}.tmp`;
  await $.fs.write(temp, text);
  await $.fs.rename(temp, path);
}
async function keepLog($, root, log) {
  try {
    await replace($, pastPath(root), JSON.stringify(log));
  } catch (error) {
    $.ui.log(`hud-pro: history file not written (${why$1(error)})`, { to: "debug" });
    await $.store.set(LOG_KEY, log).catch((cause) => $.ui.log(`hud-pro: history not kept (${why$1(cause)})`, { to: "debug" }));
  }
}
const isKept = (stored) => stored !== undefined && stored !== null;
const hasStoredLog = async ($) => isKept(await $.store.get(LOG_KEY).catch(() => {
  return;
}));
async function keptLog($, root) {
  const [filed, stored] = await Promise.all([fileLog($, pastPath(root)), $.store.get(LOG_KEY).catch(() => {
    return;
  })]);
  if (!isLog(stored)) {
    if (isKept(stored))
      await $.store.delete(LOG_KEY).catch((error) => $.ui.log(`hud-pro: old history not dropped (${why$1(error)})`, { to: "debug" }));
    return filed;
  }
  const log = filed === null ? stored : mergeLogs(filed, stored);
  try {
    await replace($, pastPath(root), JSON.stringify(log));
    await $.store.delete(LOG_KEY);
  } catch (error) {
    $.ui.log(`hud-pro: history not moved to its file (${why$1(error)})`, { to: "debug" });
  }
  return log;
}

const SLICE_BYTES = 2 * 1024 * 1024;
const CUT_END = /\uFFFD+$/;
const CUT_MAX_BYTES = 3;
const ASSISTANT = '"type":"assistant"';
const bytesOf = (text) => new TextEncoder().encode(text).length;
function rowOfRecord(path, line) {
  if (!line.includes(ASSISTANT))
    return null;
  try {
    const { message, timestamp } = JSON.parse(line);
    return parseLine(`${path}	${JSON.stringify({ model: message?.model, id: message?.id, usage: message?.usage, timestamp })}`);
  } catch {
    return null;
  }
}
async function readReplies(read, path, onRow) {
  const take = (line) => {
    const row = rowOfRecord(path, line);
    if (row !== null)
      onRow(row);
  };
  let offset = 0;
  let rest = "";
  for (;; ) {
    const raw = await read(path, { offset, length: SLICE_BYTES });
    const size = bytesOf(raw);
    const isLast = size < SLICE_BYTES - CUT_MAX_BYTES || size > SLICE_BYTES + CUT_MAX_BYTES;
    const text = isLast ? raw : raw.replace(CUT_END, "");
    offset += bytesOf(text);
    const lines = (rest + text).split(`
`);
    rest = lines.pop() ?? "";
    lines.forEach(take);
    if (isLast || text === "")
      break;
  }
  if (rest !== "")
    take(rest);
}

const JSONL = ".jsonl";
const BATCH = 200;
const AWK = [
  "function last(s, key,   at, i) { at = 0; while ((i = index(substr(s, at + 1), key)) > 0) at += i; return at }",
  'index($0, "\\"type\\":\\"assistant\\"") {',
  '  if (!match($0, /"message":\\{"model":"[^"]*","id":"msg_[A-Za-z0-9]+"/)) next; head = substr($0, RSTART + 11, RLENGTH - 11)',
  '  u = last($0, "\\"usage\\":{"); t = last($0, "\\"timestamp\\":\\""); if (u == 0 || t == 0) next',
  "  rest = substr($0, u + 8); depth = 0; n = length(rest)",
  '  for (i = 1; i <= n; i++) { c = substr(rest, i, 1); if (c == "{") depth++; else if (c == "}" && --depth == 0) break }',
  '  if (depth != 0 || !match(substr($0, t), /^"timestamp":"[^"]*"/)) next',
  '  print FILENAME "\\t{" head "," substr($0, t, RLENGTH) ",\\"usage\\":" substr(rest, 1, i) "}"',
  "}"
].join(`
`);
const isRecent = (entry, sinceMs) => entry.kind === "file" && entry.name.endsWith(JSONL) && entry.mtimeMs >= sinceMs;
const stampOf = (dir, entry) => ({ path: `${dir}/${entry.name}`, size: entry.size, mtimeMs: entry.mtimeMs });
async function projectFiles(io, dir, sinceMs) {
  const entries = await io.list(dir);
  const folders = new Set(entries.filter((entry) => entry.kind === "dir").map((entry) => entry.name));
  const sessions = entries.filter((entry) => isRecent(entry, sinceMs));
  const files = sessions.map((entry) => stampOf(dir, entry));
  for (const session of sessions) {
    const id = session.name.slice(0, -JSONL.length);
    if (!folders.has(id))
      continue;
    const agents = `${dir}/${id}/subagents`;
    const inside = await io.list(agents).catch(() => []);
    files.push(...inside.filter((entry) => isRecent(entry, sinceMs)).map((entry) => stampOf(agents, entry)));
  }
  return files;
}
async function transcriptFiles(io, root, sinceMs) {
  const projects = (await io.list(root)).filter((entry) => entry.kind === "dir");
  const files = [];
  for (const project of projects)
    files.push(...await projectFiles(io, `${root}/${project.name}`, sinceMs));
  return files;
}

class NoAwk extends Error {
}
async function extract(io, paths, onRow) {
  let stream;
  let rest = "";
  const take = (line) => {
    const row = parseLine(line);
    if (row !== null)
      onRow(row);
  };
  let hasOutput = false;
  try {
    stream = io.spawn(["awk", AWK, ...paths]);
    for await (const chunk of stream) {
      hasOutput = true;
      if (chunk.stream !== "stdout")
        continue;
      const lines = (rest + chunk.text).split(`
`);
      rest = lines.pop() ?? "";
      lines.forEach(take);
    }
  } catch (cause) {
    throw hasOutput ? cause : new NoAwk("awk did not start", { cause });
  }
  if (rest !== "")
    take(rest);
  const { code } = await stream.result;
  if (code !== 0)
    throw new Error(`awk ended with ${code ?? "a signal"}`);
}
async function readAll(io, paths, onRow) {
  try {
    for (let index = 0;index < paths.length; index += BATCH)
      await extract(io, paths.slice(index, index + BATCH), onRow);
  } catch (error) {
    if (!(error instanceof NoAwk))
      throw error;
    for (const path of paths)
      await readReplies(io.read, path, onRow);
  }
}
const isSame = (kept, file) => kept !== undefined && kept[0] === file.size && kept[1] === file.mtimeMs;
async function scanLog(io, spec) {
  const sinceMs = dayStart(spec.nowMs, DAYS_KEPT - 1);
  const files = await transcriptFiles(io, spec.root, sinceMs);
  const changed = files.filter((file) => !isSame(spec.log.files[file.path], file));
  const open = openLog(spec.log.days);
  await readAll(io, changed.map((file) => file.path), (row) => addRow(open, row));
  return { version: LOG_VERSION, at: spec.nowMs, days: closeLog(open, dayKey(sinceMs)), files: Object.fromEntries(files.map((file) => [file.path, [file.size, file.mtimeMs]])) };
}

const PANE = "hud-pro";
const PAST_REFRESH_MS = 300000;
const MOVE_AFTER_MS = 5000;
const pastAtom = atom({ plugin: "hud-pro", key: "past" }, null);
const rootAtom = atom({ plugin: "hud-pro", key: "pastRoot" }, "");
const kept = { log: null, loading: null, isReading: false, timer: null, triedAt: Number.NEGATIVE_INFINITY };
function stopTicking() {
  kept.timer?.cancel();
  kept.timer = null;
}
const folderOf = (path) => path.slice(0, Math.max(0, Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\"))));
const rootOf = (transcript) => transcript.endsWith(".jsonl") ? folderOf(folderOf(transcript)) : "";
const why = (error) => error instanceof Error ? error.message : String(error);
function scanIo($) {
  return { list: (dir) => $.fs.list(dir), spawn: (argv) => $.process.spawn({ argv }), read: (path, range) => $.fs.read(path, range) };
}
async function loadLog($, root) {
  if (root === "")
    return;
  kept.loading ??= showKept($, root);
  await kept.loading;
}
async function showKept($, root) {
  const saved = await keptLog($, root);
  if (saved === null)
    return;
  kept.log = saved;
  const nowMs = await $.clock.now();
  await update($, pastAtom, () => pastsOf(saved.days, nowMs));
}
async function readTranscripts($, root) {
  try {
    const nowMs = await $.clock.now();
    const log = await scanLog(scanIo($), { root, log: kept.log ?? EMPTY_LOG, nowMs });
    kept.log = log;
    await update($, pastAtom, () => pastsOf(log.days, nowMs));
    await keepLog($, root, log);
  } catch (error) {
    $.ui.log(`hud-pro: transcripts not readable (${why(error)})`, { to: "debug" });
  } finally {
    kept.isReading = false;
  }
}
async function readIfOld($) {
  const root = await read($, rootAtom);
  await loadLog($, root);
  const nowMs = await $.clock.now();
  const lastMs = Math.max(kept.log?.at ?? Number.NEGATIVE_INFINITY, kept.triedAt);
  if (root === "" || kept.isReading || nowMs - lastMs < PAST_REFRESH_MS)
    return;
  kept.isReading = true;
  kept.triedAt = nowMs;
  $.clock.after(1, () => readTranscripts($, root));
}
async function tick($) {
  try {
    const stage = await $.state.get({ plugin: "modz", key: "stage" }).then((got) => got.value, () => {
      return;
    });
    const drawn = await $.state.get({ plugin: "modz", key: "drawn" }).then((got) => got.value, () => {
      return;
    });
    const isPage = stage?.pane === HUB_PANE && Array.isArray(drawn) && drawn.includes(HUB_PANE);
    if (isPage || (await $.ui.panes()).some((pane) => pane.id === PANE))
      return await readIfOld($);
    stopTicking();
  } catch (error) {
    $.ui.log(`hud-pro: history tick failed (${why(error)})`, { to: "debug" });
  }
}
async function startReading($) {
  try {
    await readIfOld($);
    kept.timer ??= $.clock.every(PAST_REFRESH_MS, () => void tick($));
  } catch (error) {
    $.ui.log(`hud-pro: history read not started (${why(error)})`, { to: "debug" });
  }
}
async function moveLog($, root) {
  if (kept.loading === null && await hasStoredLog($))
    await loadLog($, root);
}
function onPast(on) {
  on("classic.SessionStart", async ($, e, next) => {
    const root = rootOf(typeof e.transcript_path === "string" ? e.transcript_path : "");
    if (root !== "") {
      await update($, rootAtom, () => root);
      $.clock.after(MOVE_AFTER_MS, () => void moveLog($, root));
    }
    return next(e);
  }).catch(($, e, next) => next(e));
  on("session.end", ($, e, next) => {
    stopTicking();
    return next(e);
  });
  on("ui.open", async ($, e, next) => {
    const opened = await next(e);
    if (e.id === PANE)
      await startReading($);
    return opened;
  }).catch(($, e, next) => next(e));
}

function sectionPress(arg) {
  try {
    const pair = JSON.parse(String(arg));
    if (!Array.isArray(pair) || pair.length !== 2)
      return null;
    const [section, action] = pair;
    return typeof section === "string" && typeof action === "string" ? { kind: "press", section, action } : null;
  } catch {
    return null;
  }
}
function pagePressOf(value) {
  if (typeof value !== "object" || value === null)
    return null;
  const { page, action, arg } = value;
  if (page !== HUB_PANE)
    return null;
  if (action === "compact")
    return { kind: "compact" };
  if (action === "range") {
    const range = RANGES.find((each) => String(each) === arg);
    return range === undefined ? null : { kind: "range", range };
  }
  if (action === "fold")
    return typeof arg === "string" && arg !== "" ? { kind: "fold", id: arg } : null;
  return action === "press" ? sectionPress(arg) : null;
}

const breakdownAtom = atom({ plugin: "hud-pro", key: "breakdown" }, null);
const focusAtom = atom({ plugin: "hud-pro", key: "focus" }, null);
const rangeAtom = atom({ plugin: "hud-pro", key: "pastRange" }, 7);
async function isPageShown($) {
  const stage = (await $.state.get({ plugin: "modz", key: "stage" })).value;
  const drawn = (await $.state.get({ plugin: "modz", key: "drawn" })).value;
  return stage?.pane === HUB_PANE && Array.isArray(drawn) && drawn.includes(HUB_PANE);
}
async function keepPageBreakdown($, isForced = false) {
  const nowMs = await $.clock.now();
  if (!isForced && freshBreakdown(nowMs) !== undefined && await read($, breakdownAtom) !== null)
    return;
  let view;
  try {
    view = keepBreakdown(nowMs, (await $.session.usage({ breakdown: "summary" })).context.breakdown);
  } catch {
    $.ui.log("hud-pro: context breakdown failed", { to: "debug" });
    view = keepLast(nowMs);
  }
  await update($, breakdownAtom, () => ({ at: nowMs, view, compactAt: compactPoint() }));
}
async function onAct($, value) {
  const press = pagePressOf(value);
  if (press === null)
    return;
  if (press.kind === "compact")
    return compactNow($, () => keepPageBreakdown($, true));
  if (press.kind === "range")
    return void await update($, rangeAtom, () => press.range);
  if (press.kind === "fold")
    return toggleFold($, press.id);
  await pressSection($, press.section, press.action);
}
function onPage(on) {
  on("state.set", { plugin: "modz", key: "stage" }, async ($, e, next) => {
    const done = await next(e);
    if (await isPageShown($)) {
      await $.ui.close({ id: PANE$1 });
      await keepPageBreakdown($);
      await startReading($);
    } else if (e.value?.pane !== HUB_PANE && await read($, focusAtom) !== null)
      await update($, focusAtom, () => null);
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "modz", key: "act" }, async ($, e, next) => {
    const done = await next(e);
    const value = e.value;
    $.clock.after(0, () => void onAct($, value).catch(() => $.ui.log("hud-pro: a press on the hub's Usage page failed", { to: "debug" })));
    return done;
  }).catch(($, e, next) => next(e));
}

const EMPTY_TURN = { requests: 0, input: 0, output: 0, cacheRead: 0 };
const turnAtom = atom({ plugin: "hud-pro", key: "turn" }, EMPTY_TURN);
const lastTurnAtom = atom({ plugin: "hud-pro", key: "lastTurn" }, null);
const contextTurnsAtom$1 = atom({ plugin: "hud-pro", key: "contextTurns" }, []);
const liveAtom = atom({ plugin: "hud-pro", key: "isLive" }, false);
const usageAtom$1 = atom({ plugin: "hud-pro", key: "usage" }, null);
const sharesAtom = atom({ plugin: "hud-pro", key: "shares" }, []);
const running = { window: null };
async function recordShare($, measured) {
  const after = paceWindow(toUsage(measured));
  if (after === null)
    return;
  const share = { window: after.id, share: shareOf(running.window, after), percent: after.percent };
  await update($, sharesAtom, (shares) => addShare(shares, share));
}
function onTurns(on) {
  on("turn.start", async ($, e, next) => {
    const finished = await read($, turnAtom);
    if (finished.requests > 0)
      await update($, lastTurnAtom, () => finished);
    await update($, turnAtom, () => EMPTY_TURN);
    running.window = paceWindow(await read($, usageAtom$1));
    await update($, liveAtom, () => true);
    return next(e);
  });
  on("turn.complete", async ($, e, next) => {
    const done = await next(e);
    if (e.agentId !== undefined)
      return done;
    compactOwed($);
    await update($, liveAtom, () => false);
    const measured = await $.session.usage();
    await recordShare($, measured);
    const tokens = measured.context.tokens;
    if (tokens === undefined)
      return done;
    await update($, contextTurnsAtom$1, (turns) => addTurn(turns, tokens));
    return done;
  });
  on("turn.step", async function* ($, e, next) {
    const result = yield* next(e);
    const usage = result.usage;
    if (usage !== null && e.agentId === undefined)
      await update($, turnAtom, (turn) => addUsage(turn, usage));
    return result;
  });
}

const HISTORY_KEY = "hud-pro.history";
const REFRESH_MS = 60000;
const MINUTE_MS = 60000;
const usageAtom = atom({ plugin: "hud-pro", key: "usage" }, null);
const hiddenAtom = atom({ plugin: "hud-pro", key: "isHidden" }, false);
const historyAtom = atom({ plugin: "hud-pro", key: "history" }, []);
const contextTurnsAtom = atom({ plugin: "hud-pro", key: "contextTurns" }, []);
const noticesAtom = atom({ plugin: "hud-pro", key: "notices" }, []);
const paceAtom = atom({ plugin: "hud-pro", key: "pace" }, null);
const noticed = new Set;
let shownGauges = null;
async function record($, fresh) {
  const nowMs = await $.clock.now();
  const before = await read($, historyAtom);
  const after = addSample(before, fresh, nowMs);
  if (after === before)
    return;
  await update($, historyAtom, () => after);
  if (!hasLimitsMoved(before.at(-1), after.at(-1)))
    return;
  const stored = await $.store.get(HISTORY_KEY);
  await $.store.set(HISTORY_KEY, mergeHistory(isHistory(stored) ? stored : [], after));
}
async function noticeHigh($, fresh) {
  for (const text of newNotices(fresh, { nowMs: await $.clock.now(), noticed }))
    $.ui.toast(text);
}
async function noticeFill($, fresh) {
  const nowMs = await $.clock.now();
  const pace = paceOf({ usage: fresh, history: await read($, historyAtom), nowMs });
  const told = pace === null ? null : { window: pace.gauge.id, fullAt: pace.fullAt === null ? null : Math.round(pace.fullAt / MINUTE_MS) * MINUTE_MS };
  const before = await read($, paceAtom);
  if (before?.window !== told?.window || before?.fullAt !== told?.fullAt)
    await update($, paceAtom, () => told);
}
async function forecastsOf($, usage) {
  return forecastsFrom({ history: await read($, historyAtom), turns: await read($, contextTurnsAtom), usage });
}
async function redrawIfMoved($) {
  const nowMs = await $.clock.now();
  const queue = await read($, noticesAtom);
  const left = expired(queue, nowMs);
  if (left !== queue)
    await update($, noticesAtom, () => [...left]);
  const usage = await read($, usageAtom);
  const gauges = usage === null ? null : gaugeViews(usage, nowMs, await forecastsOf($, usage));
  if (isSame$2(gauges, shownGauges) && left === queue)
    return;
  shownGauges = gauges;
  await $.state.set({ plugin: "hud-pro", key: "beat" }, nowMs);
}
async function setup($) {
  await $.state.set({ plugin: "hud-pro", key: "host" }, true);
  resetSlot();
  const current = withMemory(toUsage(await $.session.usage()), await breakdownView($));
  await update($, usageAtom, () => current);
  shownGauges = gaugeViews(current, await $.clock.now(), await forecastsOf($, current));
  await writeHub($, current, true);
  await update($, hiddenAtom, () => false);
  if (await $.store.get(HIDDEN_KEY) === true)
    await update($, hiddenAtom, () => true);
  const saved = await $.store.get(HISTORY_KEY);
  if (isHistory(saved))
    await update($, historyAtom, () => accountHistory(saved));
  const chosen = await $.store.get(BAND_KEY);
  band.chosen = isBandMode(chosen) ? chosen : null;
  $.clock.every(REFRESH_MS, () => void redrawIfMoved($));
  await $.command.register({ name: "hud", description: words().commandDescription });
}
function onUsage(on) {
  on("session.start", async ($, e, next) => {
    setLang(await $.env.get("MODZ_LANG").catch(() => {
      return;
    }));
    await setup($).catch(() => $.ui.log("hud-pro: start failed", { to: "debug" }));
    return next(e);
  });
  on("session.compact", async ($, e, next) => {
    const result = await next(e);
    if (e.agentId === undefined && e.trigger !== "precompute") {
      forgetBreakdown();
      if (await isPageShown($))
        await keepPageBreakdown($, true);
    }
    return result;
  });
  on("session.measure", async ($, e, next) => {
    try {
      const fresh = withMemory(toUsage(e), await breakdownView($));
      if (!isSame$2(await read($, usageAtom), fresh))
        await update($, usageAtom, () => fresh);
      await noticeHigh($, fresh);
      await record($, fresh);
      await writeHub($, fresh);
      await noticeFill($, fresh);
      if (await isPageShown($))
        await keepPageBreakdown($);
    } catch {
      $.ui.log("hud-pro: measure failed", { to: "debug" });
    }
    return next(e);
  });
}
const register = (on, options) => {
  onUsage(on);
  onTurns(on);
  onPast(on);
  onCommand(on);
  band.setting = isBandMode(options?.band) ? options.band : "auto";
  onDraw(on);
  onPage(on);
};

export { register };

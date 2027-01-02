// Built by `bin/modz build` from the files beside it. Never edited by hand.
import { atom, update, read } from 'claude-code';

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
const ICON_NAMES = Object.keys(PATHS);
const GLYPH$2 = {
  trash: "⌫",
  shield: "◈",
  key: "⚷",
  eye: "◉",
  pencil: "✎",
  check: "✓",
  x: "✕",
  clock: "◷",
  cube: "▣",
  layers: "≡",
  star: "★",
  search: "⌕",
  globe: "◍",
  bookmark: "❏",
  bulb: "✧",
  play: "▸",
  pause: "‖",
  folder: "▤",
  file: "▢",
  branch: "⑂",
  terminal: "❯",
  bell: "◬",
  sparkle: "✦",
  list: "≡",
  flag: "⚑",
  bolt: "ϟ",
  gauge: "◔",
  rewind: "«",
  plug: "⏚",
  sliders: "≡"
};

const EMPTY_LAYOUT = { hidden: [], order: [] };
const PANE_ID$1 = /^[\w-]{1,64}$/;
const MAX_PANES = 64;
const panesOf = (value) => Array.isArray(value) ? [...new Set(value.filter((pane) => typeof pane === "string" && PANE_ID$1.test(pane)))].slice(0, MAX_PANES) : [];
function layoutOf$1(value) {
  if (typeof value !== "object" || value === null)
    return EMPTY_LAYOUT;
  const raw = value;
  return { hidden: panesOf(raw.hidden), order: panesOf(raw.order) };
}
function arrange(items, layout) {
  const rank = (item) => {
    const at = layout.order.indexOf(item.pane);
    return at === -1 ? layout.order.length : at;
  };
  return items.map((item, i) => ({ item, i })).sort((a, b) => rank(a.item) - rank(b.item) || a.i - b.i).map(({ item }) => item);
}
function moveUp(layout, opts) {
  const panes = [...opts.panes];
  const at = panes.indexOf(opts.pane);
  if (at <= 0)
    return layout;
  const above = panes[at - 1];
  panes[at - 1] = opts.pane;
  panes[at] = above;
  const rest = layout.order.filter((pane) => !panes.includes(pane));
  return { ...layout, order: [...panes, ...rest] };
}
function setHidden(layout, opts) {
  const others = layout.hidden.filter((pane) => pane !== opts.pane);
  return { ...layout, hidden: opts.isHidden ? [...others, opts.pane] : others };
}
const isHidden = (layout, pane) => layout.hidden.includes(pane);

let current$5 = "en";
const langOf$6 = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang$6(value) {
  current$5 = langOf$6(value);
  return current$5;
}
const lang$2 = () => current$5;
const pick$4 = (table) => table[current$5];

const count$2 = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const FOLDED_NAMES = 1;
const foldedLine = (titles, more) => {
  const rest = titles.length - FOLDED_NAMES;
  return `▸ ${titles.slice(0, FOLDED_NAMES).join(" · ")}${rest > 0 ? more(rest) : ""}`;
};
const PANES = {
  en: {
    agents: { title: "Agents", hint: "Who is helping, and what they found" },
    files: { title: "Files", hint: "Files Claude read and changed" },
    plan: { title: "Plan", hint: "Where we are, what comes next" },
    transceiver: { title: "Team messages", hint: "Chat rooms with your team (Transceiver)" },
    tests: { title: "Tests", hint: "How the last test run went" },
    checkpoints: { title: "Restore points", hint: "Take back what a turn changed" },
    replay: { title: "Watch last turn", hint: "What the last turn changed, step by step" },
    usage: { title: "Usage", hint: "Your allowance so far, and the cost" },
    effort: { title: "Thinking level", hint: "How hard Claude thinks each turn" },
    handoff: { title: "Note for the next chat", hint: "Carries a summary into a fresh chat" },
    skins: { title: "Look", hint: "Theme and colors" },
    "modz-settings": { title: "Settings", hint: "Notifications, plain words, this panel" },
    "modz-mods": { title: "Mods", hint: "Installed mods and whether they work" },
    "modz-links": { title: "Tool connections", hint: "Outside tools (MCP) and their state" },
    "modz-weight": { title: "Unused add-ons", hint: "Installed, but never used" },
    "modz-updates": { title: "Updates", hint: "New MODZ versions, by hand or automatic" }
  },
  tr: {
    agents: { title: "Ajanlar", hint: "Yardımcılar: kim ne yapıyor, ne buldu" },
    files: { title: "Dosyalar", hint: "Okunan ve değişen dosyalar" },
    plan: { title: "Plan", hint: "Nerede kaldık, sırada ne var" },
    transceiver: { title: "Ekip mesajları", hint: "Ekibinle sohbet odaları (Transceiver)" },
    tests: { title: "Testler", hint: "Testlerin son sonucu" },
    checkpoints: { title: "Geri dönüş noktaları", hint: "Bir turun yaptıklarını geri al" },
    replay: { title: "Son turu izle", hint: "Son turda ne değişti, adım adım" },
    usage: { title: "Kullanım", hint: "Hakkının ne kadarı gitti, maliyeti" },
    effort: { title: "Düşünme düzeyi", hint: "Claude her turda ne kadar derin düşünüyor" },
    handoff: { title: "Sonraki sohbete not", hint: "Yeni sohbete taşınan özet" },
    skins: { title: "Görünüm", hint: "Tema ve renkler" },
    "modz-settings": { title: "Ayarlar", hint: "Bildirimler, anlatım ve bu panel" },
    "modz-mods": { title: "Modlar", hint: "Kurulu modlar ve çalışıp çalışmadıkları" },
    "modz-links": { title: "Araç bağlantıları", hint: "Dış araçlar (MCP) ve durumları" },
    "modz-weight": { title: "Kullanılmayan eklentiler", hint: "Kurulu ama hiç kullanılmamış" },
    "modz-updates": { title: "Güncellemeler", hint: "Yeni MODZ sürümleri: elle ya da otomatik" }
  }
};
function paneWords(pane) {
  const table = pick$4(PANES);
  return table[pane] ?? { title: pane, hint: "" };
}
const HUB = {
  en: {
    sections: { work: "Work", safety: "Safety", meter: "Meters & settings", upkeep: "Upkeep" },
    idleTitle: "All quiet",
    lead: {
      answer: "Claude is waiting for your answer",
      answerLine: "Its question stands in the chat.",
      waiting: (n) => n === 1 ? "1 thing needs you" : `${n} things need you`,
      alsoWorking: "Claude keeps working meanwhile.",
      working: "Claude is working",
      helpers: "Helper agents are working",
      nothingAsked: "Nothing is needed from you now.",
      elsewhere: (n) => n === 1 ? "Another chat is waiting for you." : `${n} other chats are waiting for you.`,
      openChat: (title) => `Go to “${title}”`,
      finished: "The plan is done",
      finishedLine: (total) => total === 1 ? "Its one step is finished." : `All ${total} of its steps are finished.`,
      quiet: "Claude is ready",
      quietLine: "Write what you want in the message box.",
      yourTurn: "Your turn",
      carryOn: "Carry on",
      carryOnText: "Carry on with the plan from where you left off.",
      steps: (done, total) => done === 0 ? `A plan of ${count$2(total, "step", "steps")}, none finished yet` : `${done} of ${count$2(total, "step", "steps")} done, ${total - done} to go`
    },
    intro: {
      title: "What this panel is for",
      lines: ["The top line says what Claude is doing and whether it needs you.", "Press a name to open its page; “‹ modz” brings you back here."],
      undo: "If something goes wrong, Restore points takes it back.",
      view: "Look can put a living shore behind the chat.",
      pickView: "Choose a view",
      done: "Got it"
    },
    recent: {
      title: "Your last request",
      ended: {
        answer: (when) => `Claude finished · ${when}`,
        stopped: (when) => `You stopped it halfway · ${when}`,
        failed: (when) => `It broke off halfway · ${when}`
      },
      changed: (n) => `${count$2(n, "file", "files")} changed`,
      moreFiles: (n) => `and ${count$2(n, "more file", "more files")}`,
      watch: "See what changed",
      undo: "Take it back"
    },
    left: (percent) => `${percent}% left`,
    now: "Now",
    attention: "Needs you",
    folded: (titles) => foldedLine(titles, (n) => ` and ${count$2(n, "more page", "more pages")}`),
    open: "Open",
    openPane: (title) => `Open ${title}`,
    unreadable: "the mod list could not be read",
    updateReady: "update ready",
    updateToast: "A new MODZ is out. Open Updates in the modz panel to get it.",
    command: "Opens the modz hub: agents, files, plan, tests and every mod",
    opened: "Opened the modz panel.",
    customize: "Customize",
    done: "Done",
    up: "Up",
    hide: "Hide",
    show: "Show",
    reset: "Reset",
    hidden: "Hidden",
    editLine: "Move a row up or hide it. Hidden rows wait here.",
    noAnswer: "did not answer: its panel did not open",
    inBand: (title) => `${title} has no panel: its question waits above the message box.`,
    plain: "plain view: the drawing failed",
    fallen: { said: "This page could not be drawn just now.", next: "It is tried again by itself in a moment. Your work is not affected.", again: "Try again" },
    more: (n) => `+${n} more`,
    ago: {
      now: "now",
      seconds: (n) => `${n}s`,
      minutes: (n) => `${n}m`,
      hours: (h, m) => `${h}h ${String(m).padStart(2, "0")}m`
    },
    firstRun: "Only this panel is installed so far. Every mod you install adds a row here: what Claude is doing, what it needs from you, how much allowance is left.",
    addMods: "See the mods to install",
    starter: {
      title: "One line brings the rest",
      line: "Only this panel is installed so far. The starter set adds your helpers at work, the plan, the files, your usage, a living shore and three safety nets.",
      desktop: "Copy it, paste it into the message box and send: Claude installs the set. Then open a new chat.",
      terminal: "Paste this line into the message box and press Enter. Then start a new session.",
      copy: "Copy the line",
      oneByOne: "Pick one by one"
    },
    panel: "modz panel",
    helpTitle: "modz: commands and settings",
    helpHub: "/modz opens the hub · /modz help prints this list · /modz check shows what Claude Code answers the mods",
    helpNone: "No installed mod has a command or an option.",
    helpInstall: "Not installed (type a line in a terminal, or ask Claude to run it):",
    village: {
      alt: "This project's chats",
      thisChat: "This chat",
      thisChatNamed: (title) => `This chat: ${title}`,
      thisChatTag: "this chat",
      helperLine: (name, title) => title === "" ? `↳ ${name}` : `↳ ${name}: ${title}`,
      moreHelpers: (n) => `+${n} more`,
      otherChat: "Another chat",
      states: { working: "At work", waiting: "Waiting for you", idle: "Resting" },
      step: (n, m, subject) => `Step ${n}/${m}: ${subject}`,
      chats: (n) => `${n} chats`,
      working: (n) => `${n} at work`,
      waiting: (n) => `${n} waiting for you`,
      seeChats: "See the chats",
      notOpened: "The chat could not be opened from here."
    }
  },
  tr: {
    sections: { work: "Çalışma", safety: "Güvence", meter: "Ölçüm ve ayarlar", upkeep: "Bakım" },
    idleTitle: "Sakin",
    lead: {
      answer: "Claude senden cevap bekliyor",
      answerLine: "Sorusu sohbette duruyor.",
      waiting: (n) => `${n} şey seni bekliyor`,
      alsoWorking: "Claude bu arada çalışmayı sürdürüyor.",
      working: "Claude çalışıyor",
      helpers: "Yardımcı ajanlar çalışıyor",
      nothingAsked: "Şu an senden bir şey beklenmiyor.",
      elsewhere: (n) => n === 1 ? "Başka bir sohbet seni bekliyor." : `Başka ${n} sohbet seni bekliyor.`,
      openChat: (title) => `“${title}” sohbetine geç`,
      finished: "Plan bitti",
      finishedLine: (total) => total === 1 ? "Tek adımı da tamam." : `${total} adımın hepsi tamam.`,
      quiet: "Claude hazır",
      quietLine: "Ne istediğini mesaj kutusuna yaz.",
      yourTurn: "Sıra sende",
      carryOn: "Devam et",
      carryOnText: "Plana kaldığın yerden devam et.",
      steps: (done, total) => done === 0 ? `Planda ${total} adım var, henüz biten yok` : `${total} adımdan ${done} tanesi bitti, ${total - done} adım kaldı`
    },
    intro: {
      title: "Bu panel ne işe yarar?",
      lines: ["En üstteki cümle, Claude ne yapıyor ve senden bir şey bekliyor mu, onu söyler.", "Bir adın üstüne bas, sayfası açılır; “‹ modz” seni buraya getirir."],
      undo: "Bir şey ters giderse Geri dönüş noktaları ile geri alırsın.",
      view: "Görünüm, sohbetin arkasına yaşayan bir kıyı koyabilir.",
      pickView: "Manzara seç",
      done: "Anladım"
    },
    recent: {
      title: "Son isteğin",
      ended: {
        answer: (when) => `Claude işini bitirdi · ${when}`,
        stopped: (when) => `İşi yarıda durdurdun · ${when}`,
        failed: (when) => `İş yarıda kesildi · ${when}`
      },
      changed: (n) => `${n} dosya değişti`,
      moreFiles: (n) => `ve ${n} dosya daha`,
      watch: "Değişenleri gör",
      undo: "Geri al"
    },
    left: (percent) => `%${percent} kaldı`,
    now: "Şu an",
    attention: "Seni bekleyenler",
    folded: (titles) => foldedLine(titles, (n) => ` ve ${n} sayfa daha`),
    open: "Aç",
    openPane: (title) => `${title} panelini aç`,
    unreadable: "mod listesi okunamadı",
    updateReady: "güncelleme var",
    updateToast: "MODZ'un yeni sürümü çıktı. Almak için modz panelinde Güncellemeler'i aç.",
    command: "modz ana panelini açar: ajanlar, dosyalar, plan, testler ve tüm modlar",
    opened: "modz paneli açıldı.",
    customize: "Düzenle",
    done: "Bitti",
    up: "Yukarı",
    hide: "Gizle",
    show: "Göster",
    reset: "Sıfırla",
    hidden: "Gizli",
    editLine: "Bir satırı yukarı taşı ya da gizle. Gizlenenler burada bekler.",
    noAnswer: "yanıt vermedi: paneli açılmadı",
    inBand: (title) => `${title} modunun paneli yok: sorusu mesaj kutusunun üstünde bekliyor.`,
    plain: "düz görünüm: çizim başarısız",
    fallen: { said: "Bu sayfa şu an çizilemedi.", next: "Birazdan kendiliğinden yeniden denenir. İşin bundan etkilenmez.", again: "Yeniden dene" },
    more: (n) => `+${n} tane daha`,
    ago: {
      now: "şimdi",
      seconds: (n) => `${n} sn`,
      minutes: (n) => `${n} dk`,
      hours: (h, m) => `${h} sa ${String(m).padStart(2, "0")} dk`
    },
    firstRun: "Şimdilik yalnız bu panel kurulu. Kurduğun her mod buraya bir satır ekler: Claude ne yapıyor, senden ne bekliyor, ne kadar hakkın kaldı.",
    addMods: "Kurulacak modları gör",
    starter: {
      title: "Gerisi tek satırla gelir",
      line: "Şimdilik yalnız bu panel kurulu. Başlangıç seti şunları ekler: çalışan yardımcılar, plan, dosyalar, kalan hakkın, yaşayan bir kıyı ve üç güvenlik ağı.",
      desktop: "Kopyala, mesaj kutusuna yapıştırıp gönder: seti Claude kurar. Sonra yeni bir sohbet aç.",
      terminal: "Bu satırı mesaj kutusuna yapıştırıp Enter’a bas. Sonra yeni bir oturum aç.",
      copy: "Satırı kopyala",
      oneByOne: "Tek tek seç"
    },
    panel: "modz paneli",
    helpTitle: "modz: komutlar ve ayarlar",
    helpHub: "/modz ana paneli açar · /modz help bu listeyi yazar · /modz check modların Claude Code'dan aldığı cevapları gösterir",
    helpNone: "Kurulu hiçbir modun komutu ya da seçeneği yok.",
    helpInstall: "Kurulu değil (satırı terminale yaz ya da Claude’dan çalıştırmasını iste):",
    village: {
      alt: "Bu projenin sohbetleri",
      thisChat: "Bu sohbet",
      thisChatNamed: (title) => `Bu sohbet: ${title}`,
      thisChatTag: "bu sohbet",
      helperLine: (name, title) => title === "" ? `↳ ${name}` : `↳ ${name}: ${title}`,
      moreHelpers: (n) => `+${n} daha`,
      otherChat: "Başka bir sohbet",
      states: { working: "Çalışıyor", waiting: "Seni bekliyor", idle: "Dinleniyor" },
      step: (n, m, subject) => `Adım ${n}/${m}: ${subject}`,
      chats: (n) => `${n} sohbet`,
      working: (n) => `${n} çalışıyor`,
      waiting: (n) => `${n} seni bekliyor`,
      seeChats: "Sohbetleri gör",
      notOpened: "Sohbet buradan açılamadı."
    }
  }
};
const hubWords = () => pick$4(HUB);
const badgeWord = () => pick$4({ en: "Beta", tr: "Deneme" });
const CATALOG = {
  en: {
    groups: { look: "Look", safety: "Safety", meter: "Usage", flow: "Work", other: "Other" },
    surfaces: { desktop: "desktop", terminal: "terminal" },
    allMods: "All mods",
    mods: (n) => count$2(n, "mod", "mods"),
    allOn: "all on",
    on: (n) => `${n} on`,
    unknown: (n) => `${n} not installed`,
    allHealthy: "all healthy",
    broken: (n) => `${n} broken`,
    brokenWord: "broken",
    offWord: "off",
    stateUnknown: "not installed",
    from: (upstream) => `from ${upstream}`,
    unreadable: "its settings file (plugin.json) could not be read",
    invalid: "its line in the mod list is broken",
    remote: "kept in its own project",
    entry: (n) => `entry ${n}`,
    emptyTitle: "The mod list could not be read",
    emptyLine: "The list file (marketplace.json) is missing or lists no mods.",
    install: "Not installed",
    lead: "Each mod adds one thing to Claude Code. A red line means that mod is not working.",
    installLine: "Paste a line into the message box to install that mod.",
    installAsk: "Copy a line, paste it into the message box and send: Claude installs it. It works from the next chat on.",
    ask: (command) => `Run this for me: ${command}`,
    starter: { title: "Starter set", summary: "The nine core mods at once, this panel among them" },
    onlyTerminal: "terminal only",
    copy: "Copy",
    copied: "Copied. Paste it into the message box.",
    notCopied: "Could not copy; select the line instead.",
    options: (keys) => `Options under /plugin: ${keys}`
  },
  tr: {
    groups: { look: "Görünüm", safety: "Güvence", meter: "Kullanım", flow: "Çalışma", other: "Diğer" },
    surfaces: { desktop: "masaüstü", terminal: "terminal" },
    allMods: "Tüm modlar",
    mods: (n) => `${n} mod`,
    allOn: "hepsi açık",
    on: (n) => `${n} açık`,
    unknown: (n) => `${n} kurulu değil`,
    allHealthy: "hepsi sağlıklı",
    broken: (n) => `${n} sorunlu`,
    brokenWord: "sorunlu",
    offWord: "kapalı",
    stateUnknown: "kurulu değil",
    from: (upstream) => `asıl: ${upstream}`,
    unreadable: "ayar dosyası (plugin.json) okunamadı",
    invalid: "mod listesindeki satırı bozuk",
    remote: "kendi projesinde tutuluyor",
    entry: (n) => `satır ${n}`,
    emptyTitle: "Mod listesi okunamadı",
    emptyLine: "Liste dosyası (marketplace.json) bulunamadı ya da içinde mod yok.",
    install: "Kurulu değil",
    lead: "Her mod Claude Code'a bir özellik ekler. Kırmızı satır, o modun çalışmadığını söyler.",
    installLine: "Bir satırı mesaj kutusuna yapıştır; o mod kurulur.",
    installAsk: "Bir satırı kopyala, mesaj kutusuna yapıştırıp gönder: Claude kurar. Yeni sohbette çalışır.",
    ask: (command) => `Bunu benim için çalıştır: ${command}`,
    starter: { title: "Başlangıç seti", summary: "Dokuz temel mod bir arada, bu panel de içinde" },
    onlyTerminal: "yalnız terminalde",
    copy: "Kopyala",
    copied: "Kopyalandı. Mesaj kutusuna yapıştır.",
    notCopied: "Kopyalanamadı; satırı seçip kopyala.",
    options: (keys) => `/plugin altındaki seçenekler: ${keys}`
  }
};
const catalogWords = () => pick$4(CATALOG);
function placeLine(mod) {
  const words = catalogWords();
  const source = mod.upstream === null ? "modz" : words.from(mod.upstream);
  return `${mod.surfaces.map((surface) => words.surfaces[surface]).join(" · ")} · ${source}`;
}

const SECTIONS = ["work", "safety", "meter", "upkeep"];
const FOLDED_SECTION = "upkeep";
const MODS_PANE = "modz-mods";
const LINKS_PANE = "modz-links";
const WEIGHT_PANE = "modz-weight";
const UPDATES_PANE = "modz-updates";
const SETTINGS_PANE = "modz-settings";
const SIDE_PANES = [LINKS_PANE, WEIGHT_PANE, UPDATES_PANE, SETTINGS_PANE];
const HOLD_PANE = "modz-hold";
const BASES = [
  { pane: "plan", mod: "plan-steps", icon: "list", role: "plan", section: "work" },
  { pane: "agents", mod: "savvy-progress", icon: "sparkle", role: "plan", section: "work" },
  { pane: "files", mod: "filetree", icon: "folder", role: "read", section: "work" },
  { pane: "replay", mod: "replay-theater", icon: "rewind", role: "plan", section: "work" },
  { pane: "transceiver", mod: "transceiver", icon: "bell", role: "read", section: "work", isBeta: true },
  { pane: "tests", mod: "test-badge", icon: "check", role: "ok", section: "safety" },
  { pane: "checkpoints", mod: "checkpoint", icon: "bookmark", role: "ok", section: "safety" },
  { pane: "usage", mod: "hud-pro", icon: "gauge", role: "warn", section: "meter" },
  { pane: "effort", mod: "effort-router", icon: "bolt", role: "run", section: "meter" },
  { pane: "handoff", mod: "handoff", icon: "flag", role: "plan", section: "meter" },
  { pane: "skins", mod: "skins", icon: "eye", role: "edit", section: "meter" },
  { pane: SETTINGS_PANE, mod: "modz", icon: "sliders", role: "read", section: "meter" },
  { pane: MODS_PANE, mod: "modz", icon: "cube", role: "edit", section: "upkeep" },
  { pane: LINKS_PANE, mod: LINKS_PANE, icon: "plug", role: "read", section: "upkeep" },
  { pane: WEIGHT_PANE, mod: WEIGHT_PANE, icon: "trash", role: "warn", section: "upkeep" },
  { pane: UPDATES_PANE, mod: UPDATES_PANE, icon: "layers", role: "ok", section: "upkeep" }
];
const entries = () => BASES.map(({ isBeta, ...base }) => ({ ...base, ...paneWords(base.pane), badge: isBeta ? badgeWord() : null, isGuest: false }));
const KNOWN_MODS = new Set(BASES.map((base) => base.mod));
function guestEntry(mod, card) {
  const icon = ICON_NAMES.includes(card.icon) ? card.icon : "cube";
  const section = SECTIONS.includes(card.section) ? card.section : "work";
  return { pane: card.pane, mod, title: card.title ?? mod, hint: card.hint ?? "", icon, role: "edit", section, badge: card.badge ?? null, isGuest: true };
}
const modsTitle = () => paneWords(MODS_PANE).title;
const TONES$2 = ["idle", "live", "ok", "warn", "bad"];
const DETAIL_MAX = 200;
const TITLE_MAX$2 = 32;
const BADGE_MAX = 12;
const PANE_ID = /^[\w-]{1,64}$/;
const textOf$5 = (value, max) => typeof value === "string" && value.trim() !== "" ? value.trim().slice(0, max) : undefined;
const LINES_MAX = 4;
const VALUE_MAX = 16;
function lineOf$2(value) {
  if (typeof value !== "object" || value === null)
    return null;
  const line = value;
  const label = textOf$5(line.label, DETAIL_MAX);
  if (label === undefined)
    return null;
  const short = textOf$5(line.value, VALUE_MAX);
  return { label, ...typeof line.since === "number" && Number.isFinite(line.since) ? { since: line.since } : {}, ...short === undefined ? {} : { value: short } };
}
function liveOf$1(value) {
  if (typeof value !== "object" || value === null)
    return;
  const live = value;
  const lines = (Array.isArray(live.lines) ? live.lines : []).map(lineOf$2).filter((line) => line !== null).slice(0, LINES_MAX);
  if (lines.length === 0)
    return;
  return typeof live.more === "number" && Number.isInteger(live.more) && live.more > 0 ? { lines, more: live.more } : { lines };
}
function progressOf$1(value) {
  if (typeof value !== "object" || value === null)
    return;
  const { done, total } = value;
  const isCount = (n) => typeof n === "number" && Number.isInteger(n) && n >= 0;
  return isCount(done) && isCount(total) && total > 0 && done <= total ? { done, total } : undefined;
}
const METERS_MAX = 3;
const METER_TONES = ["idle", "warn", "bad"];
function metersOf(value) {
  const meters = (Array.isArray(value) ? value : []).flatMap((one) => {
    const { label, left, tone } = one ?? {};
    const name = textOf$5(label, TITLE_MAX$2);
    if (name === undefined || typeof left !== "number" || !Number.isFinite(left))
      return [];
    return [{ label: name, left: Math.round(Math.min(100, Math.max(0, left))), tone: METER_TONES.includes(tone) ? tone : "idle" }];
  });
  return meters.length === 0 ? undefined : meters.slice(0, METERS_MAX);
}
function requestOf(value) {
  const { label, text, act, note, isBusy } = value ?? {};
  const [named, said, asked, why] = [textOf$5(label, TITLE_MAX$2), textOf$5(text, DETAIL_MAX), textOf$5(act, TITLE_MAX$2), textOf$5(note, DETAIL_MAX)];
  if (named === undefined || said === undefined && asked === undefined)
    return;
  return { label: named, ...said === undefined ? { act: asked } : { text: said }, ...why === undefined ? {} : { note: why }, ...isBusy === true ? { isBusy: true } : {} };
}
function cardOf$3(value) {
  if (typeof value !== "object" || value === null)
    return null;
  const card = value;
  if (typeof card.pane !== "string" || !PANE_ID.test(card.pane) || typeof card.detail !== "string" || !TONES$2.includes(card.tone))
    return null;
  const own = {
    title: textOf$5(card.title, TITLE_MAX$2),
    hint: textOf$5(card.hint, DETAIL_MAX),
    icon: textOf$5(card.icon, TITLE_MAX$2),
    section: SECTIONS.includes(card.section) ? card.section : undefined,
    badge: textOf$5(card.badge, BADGE_MAX),
    live: liveOf$1(card.live),
    progress: progressOf$1(card.progress),
    meters: metersOf(card.meters),
    ask: requestOf(card.ask),
    isBandOnly: card.isBandOnly === true ? true : undefined
  };
  const named = Object.fromEntries(Object.entries(own).filter(([, v]) => v !== undefined));
  return { pane: card.pane, detail: card.detail.slice(0, DETAIL_MAX), tone: card.tone, at: Number(card.at) || 0, ...named };
}
const RANK$3 = { bad: 4, warn: 3, live: 2, ok: 1, idle: 0 };
function presenceOf(market) {
  const listed = new Map(market.mods.map((mod) => [mod.name, mod.isEnabled]));
  return (name) => {
    const isEnabled = listed.get(name);
    if (isEnabled === false)
      return "off";
    return isEnabled === true ? "listed" : "unlisted";
  };
}
const HOSTED_IN_USAGE = new Set(["session-budget", "cache-tax", "effort-router"]);
const withHosted = (presence, isHosting) => (mod) => isHosting && HOSTED_IN_USAGE.has(mod) ? "off" : presence(mod);
const isSilentBand = (card) => card.isBandOnly === true && card.detail === "";
const HOTKEYS = "1234567890";
function candidates(cards, presence) {
  const own = (entry) => {
    const card = cards[entry.mod];
    return card !== undefined && card.pane === entry.pane ? card : null;
  };
  const known = entries().filter((entry) => {
    const state = presence(entry.mod);
    return entry.pane === MODS_PANE || state === "listed" || state === "unlisted" && own(entry) !== null;
  });
  const taken = new Set(entries().map((entry) => entry.pane));
  const guests = [];
  for (const [mod, card] of Object.entries(cards)) {
    if (mod === "modz" || KNOWN_MODS.has(mod) || presence(mod) === "off" || taken.has(card.pane) || isSilentBand(card))
      continue;
    taken.add(card.pane);
    guests.push(guestEntry(mod, card));
  }
  return [...known, ...guests].map((entry) => ({ entry, card: own(entry) }));
}
const panedOf = (rows) => rows.map((row) => ({ ...row, pane: row.entry.pane }));
function rowsOf$2(cards, presence, layout = EMPTY_LAYOUT) {
  const shown = arrange(panedOf(candidates(cards, presence)), layout).filter((row) => !isHidden(layout, row.pane));
  return shown.map(({ entry, card }, i) => ({ entry, card, hotkey: HOTKEYS[i] ?? null }));
}
function withUnanswered(rows, pane, detail) {
  return rows.map((row) => row.entry.pane === pane ? { ...row, card: { pane: row.entry.pane, detail, tone: "bad", at: 0 } } : row);
}
function hiddenRowsOf(cards, presence, layout) {
  return candidates(cards, presence).filter((row) => isHidden(layout, row.entry.pane)).map(({ entry, card }) => ({ entry, card, hotkey: null }));
}
function focusOf(rows) {
  const ranked = rows.filter((row) => row.card !== null && row.card.detail !== "" && RANK$3[row.card.tone] >= RANK$3.live).sort((a, b) => RANK$3[b.card.tone] - RANK$3[a.card.tone] || b.card.at - a.card.at);
  const top = ranked[0];
  return top === undefined || top.card === null ? null : { row: top, tone: top.card.tone };
}

function isSame(a, b) {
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
  return keys.every((key) => Object.prototype.hasOwnProperty.call(right, key) && isSame(left[key], right[key]));
}

const HUB_PANE = "modz";
const paneOf = (value) => {
  if (typeof value !== "object" || value === null)
    return null;
  const pane = value.pane;
  return typeof pane === "string" && pane !== "" ? pane : null;
};

const SECOND$8 = 1000;
const MINUTE_S$1 = 60;
const HOUR_M = 60;
const STEP_S = 10;
function elapsedText(ms) {
  const ago = hubWords().ago;
  const seconds = Math.max(0, Math.floor(ms / SECOND$8));
  if (seconds < STEP_S)
    return ago.now;
  if (seconds < MINUTE_S$1)
    return ago.seconds(Math.floor(seconds / STEP_S) * STEP_S);
  const minutes = Math.floor(seconds / MINUTE_S$1);
  return minutes < HOUR_M ? ago.minutes(minutes) : ago.hours(Math.floor(minutes / HOUR_M), minutes % HOUR_M);
}
const LIVE_FIRST = ["plan", "agents"];
const RANK_BAD = 0;
const RANK_WARN = 1;
const RANK_OTHER_LIVE = LIVE_FIRST.length;
const needsYou = (card) => card.tone === "bad" || card.tone === "warn";
const isRunning = (card) => card.tone === "live" || card.live !== undefined;
function rankOf$1(card) {
  if (needsYou(card))
    return card.tone === "bad" ? RANK_BAD : RANK_WARN;
  const at = LIVE_FIRST.indexOf(card.pane);
  return at === -1 ? RANK_OTHER_LIVE : at;
}
const isNow = (card) => card !== null && (card.detail !== "" || card.live !== undefined) && (needsYou(card) || isRunning(card));
function linesOf$3(card, now) {
  return (card.live?.lines ?? []).map((line) => {
    const ran = line.since === undefined ? undefined : elapsedText(now - line.since);
    return { label: line.label, value: [ran, line.value].filter(Boolean).join(" · ") };
  });
}
function nowOf$2(rows, now) {
  const items = rows.flatMap((row) => isNow(row.card) ? [{ row, card: row.card }] : []);
  const of = (wantsYou) => items.filter((item) => needsYou(item.card) === wantsYou).sort((a, b) => rankOf$1(a.card) - rankOf$1(b.card));
  return [...of(true), ...of(false)].map(({ row, card }) => ({ row, lines: linesOf$3(card, now), more: card.live?.more ?? 0, needsYou: needsYou(card) }));
}
const hasRunningClock = (cards) => Object.values(cards).some((card) => card.live?.lines.some((line) => line.since !== undefined) === true);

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

const short$3 = (tokens, point, unit) => tokens < 1000 ? String(tokens) : `${(tokens / 1000).toFixed(1).replace(".", point)}${unit}`;
const unbroken = (name) => name.replaceAll("-", "‑");
const LINKS = {
  en: {
    lead: "Outside tool connections (MCP) are the doors Claude uses to reach other apps and services in this chat.",
    summary: (total, parts) => `${total} ${total === 1 ? "connection" : "connections"}: ${parts.join(" · ")}`,
    failed: "Broken",
    failedNote: "What to do: type /mcp in the message box and reconnect it, or switch off the plugin that brings it if you do not use it.",
    noUrlNote: "With no address set, reconnecting cannot help: the plugin that brings it has to be fixed (its address filled in) or switched off with /plugin.",
    reasons: {
      noUrl: "it has no address set",
      notFound: "its address does not answer",
      cooling: "it just failed; Claude tries again by itself in 15 minutes",
      timeout: "it took too long to answer",
      denied: "it refused the sign-in",
      other: "it could not connect"
    },
    pending: "Still connecting",
    pendingNote: "Starting up; usually ready in a few seconds.",
    waiting: "Waiting for sign-in",
    waitingNote: "Unusable until you sign in.",
    viaMcp: "Sign in with /mcp in the message box:",
    viaClaudeAi: "Sign in on claude.ai, Settings › Connectors:",
    connected: "Working",
    showAll: "Show the working ones",
    hideAll: "Hide the working ones",
    nameless: "unnamed connection",
    tools: (n) => `${n} ${n === 1 ? "tool" : "tools"}`,
    prefix: (word) => `most start with ${word}_`,
    none: "No connections in this chat.",
    unread: "Not looked at yet.",
    check: "Look again",
    failedCount: (n) => `${n} broken`,
    waitingCount: (n) => `${n} waiting for sign-in`,
    pendingCount: (n) => `${n} connecting`,
    connectedCount: (n) => `${n} working`
  },
  tr: {
    lead: "Dış araç bağlantıları (MCP), Claude'un bu sohbette başka uygulama ve servislere ulaştığı kapılardır.",
    summary: (total, parts) => `${total} bağlantı: ${parts.join(" · ")}`,
    failed: "Bozuk",
    failedNote: "Ne yapmalı: mesaj kutusuna /mcp yazıp yeniden bağla; kullanmıyorsan onu getiren eklentiyi kapat.",
    noUrlNote: "Adresi tanımlı olmayanı yeniden bağlamak işe yaramaz: onu getiren eklenti düzeltilmeli (adresi yazılmalı) ya da /plugin ile kapatılmalı.",
    reasons: {
      noUrl: "adresi tanımlı değil",
      notFound: "adresi yanıt vermiyor",
      cooling: "az önce bağlanamadı; Claude 15 dakika içinde kendisi yeniden dener",
      timeout: "zamanında yanıt vermedi",
      denied: "girişi reddetti",
      other: "bağlanamadı"
    },
    pending: "Hâlâ bağlanıyor",
    pendingNote: "Açılıyor; genelde birkaç saniyede hazır olur.",
    waiting: "Giriş bekliyor",
    waitingNote: "Giriş yapmadan kullanılamaz.",
    viaMcp: "Mesaj kutusuna /mcp yazıp giriş yap:",
    viaClaudeAi: "claude.ai'de Ayarlar › Bağlayıcılar'dan giriş yap:",
    connected: "Çalışıyor",
    showAll: "Çalışanları göster",
    hideAll: "Çalışanları gizle",
    nameless: "adsız bağlantı",
    tools: (n) => `${n} araç`,
    prefix: (word) => `çoğu ${word}_ ile başlıyor`,
    none: "Bu sohbette hiç bağlantı yok.",
    unread: "Henüz bakılmadı.",
    check: "Yeniden bak",
    failedCount: (n) => `${n} bozuk`,
    waitingCount: (n) => `${n} giriş bekliyor`,
    pendingCount: (n) => `${n} bağlanıyor`,
    connectedCount: (n) => `${n} çalışıyor`
  }
};
const linkWords = () => pick$4(LINKS);
const WEIGHT$1 = {
  en: {
    lead: (n, days, tokens) => `${n} ${n === 1 ? "plugin or skill has" : "plugins and skills have"} not been used in ${days} days. Claude still reads each one's short description at the start of every chat: about ${tokens} tokens (word pieces) each time.`,
    what: 'You can switch off the ones you do not need: "Copy command" copies the line that switches it off, you paste it into the message box. Nothing here switches anything off by itself.',
    heaviest: "Heaviest first",
    kinds: { plugin: "plugin", skill: "skill" },
    skills: (n) => `${n} ${n === 1 ? "skill" : "skills"}`,
    tokens: (tokens) => `~${short$3(tokens, ".", "k")} tokens`,
    total: (tokens) => short$3(tokens, ".", "k"),
    never: "never used",
    idle: (days) => `not used for ${days} days`,
    how: "Your own skills have no switch: they are folders under ~/.claude/skills.",
    copy: "Copy command",
    showAll: "Show all",
    hideAll: "Show fewer",
    more: (n) => `${n} more, lighter`,
    none: "No unused add-ons: everything installed gets used.",
    noneShort: "everything gets used",
    unread: "Not measured yet.",
    count: (n, tokens) => `${n} ${n === 1 ? "plugin or skill" : "plugins and skills"} unused · ~${short$3(tokens, ".", "k")} tokens in every chat`
  },
  tr: {
    lead: (n, days, tokens) => `${n} eklenti ve beceri ${days} gündür kullanılmadı. Claude yine de her sohbetin başında hepsinin kısa tanıtımını okur: her seferinde yaklaşık ${tokens} token (kelime parçası).`,
    what: 'İhtiyacın olmayanları kapatabilirsin: "Komutu kopyala" onu kapatan satırı kopyalar, sen mesaj kutusuna yapıştırırsın. Burada hiçbir şey kendiliğinden kapanmaz.',
    heaviest: "En ağırlar önce",
    kinds: { plugin: "eklenti", skill: "beceri" },
    skills: (n) => `${n} beceri`,
    tokens: (tokens) => `~${short$3(tokens, ",", " bin")} token`,
    total: (tokens) => short$3(tokens, ",", " bin"),
    never: "hiç kullanılmadı",
    idle: (days) => `${days} gündür kullanılmadı`,
    how: "Kendi becerilerinin düğmesi yok: ~/.claude/skills altındaki klasörlerdir.",
    copy: "Komutu kopyala",
    showAll: "Hepsini göster",
    hideAll: "Daha azını göster",
    more: (n) => `${n} tane daha, daha hafif`,
    none: "Kullanılmayan eklenti yok: kurulu her şey kullanılıyor.",
    noneShort: "her şey kullanılıyor",
    unread: "Henüz ölçülmedi.",
    count: (n, tokens) => `${n} eklenti ve beceri kullanılmıyor · her sohbette ~${short$3(tokens, ",", " bin")} token`
  }
};
const weightWords = () => pick$4(WEIGHT$1);
const UPDATES = {
  en: {
    lead: "New MODZ versions come from GitHub. Nothing new runs on your computer until you take it.",
    local: "This copy loads from a folder on your computer, so it is always the latest.",
    current: "You have the latest version.",
    fresh: "A new version is out.",
    autoOn: "Automatic updates are on: new versions download in the background and start with your next session.",
    autoOff: "Automatic updates are off: you take each new version yourself.",
    turnOn: "Turn on automatic updates",
    turnOff: "Turn off automatic updates",
    byHand: "To update now, paste these into a terminal, then start a new session:",
    copy: "Copy",
    check: "Look again",
    failed: "Could not change the setting.",
    cardNew: "new version out",
    cardAuto: "automatic · up to date",
    cardAutoNew: "new version · comes in at the next start",
    cardCurrent: "up to date"
  },
  tr: {
    lead: "Yeni MODZ sürümleri GitHub'dan gelir. Sen almadan bilgisayarında yeni hiçbir şey çalışmaz.",
    local: "Bu kopya bilgisayarındaki bir klasörden yükleniyor; hep en son sürüm.",
    current: "En son sürüm sende.",
    fresh: "Yeni bir sürüm çıktı.",
    autoOn: "Otomatik güncelleme açık: yeni sürümler arka planda iner, bir sonraki oturumda devreye girer.",
    autoOff: "Otomatik güncelleme kapalı: her yeni sürümü sen alırsın.",
    turnOn: "Otomatik güncellemeyi aç",
    turnOff: "Otomatik güncellemeyi kapat",
    byHand: "Şimdi güncellemek için bunları bir terminale yapıştır, sonra yeni bir oturum başlat:",
    copy: "Kopyala",
    check: "Yeniden bak",
    failed: "Ayar değiştirilemedi.",
    cardNew: "yeni sürüm var",
    cardAuto: "otomatik · güncel",
    cardAutoNew: "yeni sürüm · bir sonraki açılışta gelir",
    cardCurrent: "güncel"
  }
};
const updateWords = () => pick$4(UPDATES);

const WAIT_FRESH_MS = 24 * 60 * 60 * 1000;
const ERROR_MAX$1 = 80;
const wireName = (name) => name.replace(/[^\w-]/g, "_");
function linkName(name) {
  const match = /^plugin([:_])(.+?)\1(.+)$/.exec(name);
  if (match === null)
    return name;
  const [, , plugin, server] = match;
  return server === plugin ? String(server) : `${server} (${plugin})`;
}
const byName = (a, b) => linkName(a).localeCompare(linkName(b));
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isBareId = (name) => ID.test(name);
const MIN_PREFIX_TOOLS = 2;
const VERBS = new Set([
  "add append apply batch cancel check close confirm copy create delete describe download edit export fetch format",
  "generate get import insert label list mark merge move open publish query read remove rename request run save",
  "search send set show start stop sync test trash unlabel untrash update upload web"
].join(" ").split(" "));
function connectorNamesOf(reply) {
  const text = reply?.content?.[0]?.text;
  let servers;
  try {
    servers = typeof text === "string" ? JSON.parse(text).servers : undefined;
  } catch {
    return {};
  }
  if (!Array.isArray(servers))
    return {};
  const isNamed = (one) => typeof one?.id === "string" && typeof one?.name === "string" && one.name !== "";
  const named = servers.filter(isNamed);
  return Object.fromEntries(named.map((one) => [one.id, one.name]));
}
const shortTool = (tool, server) => tool.slice(`mcp__${server}__`.length);
function prefixOf(tools) {
  const counts = new Map;
  for (const tool of tools.filter((one) => one.includes("_"))) {
    const head = tool.slice(0, tool.indexOf("_"));
    if (!VERBS.has(head.toLowerCase()))
      counts.set(head, (counts.get(head) ?? 0) + 1);
  }
  const [prefix, count] = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? ["", 0];
  const isShared = count === tools.length && tools.length >= MIN_PREFIX_TOOLS;
  return { prefix, count, isShared };
}
function tagsOf(facts, servers) {
  const names = { ...facts.known, ...connectorNamesOf(facts.connectors) };
  const tags = {};
  for (const server of [...servers].filter(isBareId).sort()) {
    const tools = (facts.tools ?? []).filter((tool) => tool.serverName === server).map((tool) => shortTool(tool.name, server));
    const { prefix, count, isShared } = prefixOf(tools);
    const hint = count * 2 > tools.length ? prefix : "";
    tags[server] = { name: names[server] ?? (isShared ? prefix : null), tools: tools.length, prefix: hint };
  }
  return tags;
}
function shownName(name, tags) {
  return isBareId(name) ? tags[name]?.name ?? null : linkName(name);
}
const knownNames = (links) => Object.fromEntries(Object.entries(links?.tags ?? {}).flatMap(([id, tag]) => tag.name === null ? [] : [[id, tag.name]]));
function waitingOf$1(cache, now) {
  if (typeof cache !== "object" || cache === null)
    return [];
  return Object.entries(cache).filter(([, entry]) => now - Number(entry?.timestamp) <= WAIT_FRESH_MS).map(([name]) => name);
}
function searchOf(search) {
  const result = search?.result;
  const failed = (Array.isArray(result?.failed_mcp_servers) ? result.failed_mcp_servers : []).filter((one) => typeof one?.name === "string").map((one) => ({ name: one.name, error: typeof one.error === "string" ? one.error.slice(0, ERROR_MAX$1) : "" }));
  const listed = Array.isArray(result?.pending_mcp_servers) ? result.pending_mcp_servers : [];
  const pending = listed.filter((name) => typeof name === "string");
  return { failed, pending };
}
function linksOf$1(facts) {
  const { failed, pending } = searchOf(facts.search);
  const told = new Set([...failed.map((one) => one.name), ...pending].map(wireName));
  const connected = [...new Set(facts.servers)].filter((name) => !told.has(wireName(name))).sort(byName);
  for (const name of connected)
    told.add(wireName(name));
  const waiting = waitingOf$1(facts.authCache, facts.now).filter((name) => !told.has(wireName(name))).sort(byName);
  const tags = tagsOf(facts, [...connected, ...waiting, ...failed.map((one) => one.name), ...pending]);
  return { connected, waiting, failed: failed.sort((a, b) => byName(a.name, b.name)), pending: pending.sort(byName), tags };
}
const hasLinks = (links) => links.connected.length + links.waiting.length + links.failed.length + links.pending.length > 0;
function linksCard(links, at) {
  const say = linkWords();
  const failed = links.failed.length > 0 ? say.failedCount(links.failed.length) : "";
  const parts = [failed, links.waiting.length > 0 ? say.waitingCount(links.waiting.length) : ""].filter((part) => part !== "");
  const detail = parts.length > 0 ? parts.join(" · ") : say.connectedCount(links.connected.length);
  return { pane: LINKS_PANE, detail, tone: links.failed.length > 0 ? "warn" : "idle", at };
}
const REASONS = [
  [/no url/i, "noUrl"],
  [/recent failure|skipping connection/i, "cooling"],
  [/not found|404|enotfound|getaddrinfo/i, "notFound"],
  [/time(d)? ?out/i, "timeout"],
  [/401|403|unauthori[sz]ed|forbidden/i, "denied"]
];
const reasonOf = (error) => REASONS.find(([pattern]) => pattern.test(error))?.[1] ?? "other";
const isClaudeAi = (name) => isBareId(name) || name.startsWith("claude.ai ");
const QUERY = /(https?:\/\/[^\s?#]+)[?#][^\s]*/gi;
const KEYED = /\b(key|token|secret|password|auth|sig|signature|bearer)(\s*[=:]\s*|\s+)[^\s&,;]+/gi;
const LONG_RUN$1 = /\b[A-Za-z0-9_\-]{32,}\b/g;
const MASK$1 = "•••";
const safeError = (error) => error.replace(QUERY, "$1?…").replace(KEYED, (_, word, gap) => `${word}${gap}${MASK$1}`).replace(LONG_RUN$1, MASK$1);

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

const isRecord$2 = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
function parsed$1(text) {
  if (text === undefined)
    return;
  try {
    const value = JSON.parse(text);
    return isRecord$2(value) ? value : undefined;
  } catch {
    return;
  }
}
function remoteOf(knownText, market) {
  const entry = parsed$1(knownText)?.[market];
  const source = isRecord$2(entry) ? entry.source : undefined;
  if (!isRecord$2(source))
    return;
  if (source.source === "github" && typeof source.repo === "string")
    return `https://github.com/${source.repo}.git`;
  if ((source.source === "git" || source.source === "url") && typeof source.url === "string")
    return source.url;
  return;
}
function installedCommit(installedText, key) {
  const plugins = parsed$1(installedText)?.plugins;
  const entries = isRecord$2(plugins) ? plugins[key] : undefined;
  const first = Array.isArray(entries) ? entries[0] : undefined;
  const sha = isRecord$2(first) ? first.gitCommitSha : undefined;
  return typeof sha === "string" ? sha : undefined;
}
function headOf$3(lsRemote) {
  return /^([0-9a-f]{40})\s+HEAD$/m.exec(lsRemote)?.[1];
}
const isNewer = (installed, head) => installed !== undefined && head !== undefined && installed !== head;
function installedFrom(installedText, market) {
  const plugins = parsed$1(installedText)?.plugins;
  const suffix = `@${market}`;
  return isRecord$2(plugins) ? Object.keys(plugins).filter((key) => key.endsWith(suffix)).map((key) => key.slice(0, -suffix.length)).sort() : [];
}
const updateCommands = (market, mods) => [`claude plugin marketplace update ${market}`, ...mods.map((mod) => `claude plugin update ${mod}@${market}`)].join(`
`);
function updatesCard(updates, at) {
  const say = updateWords();
  if (updates.hasNew && updates.isAuto)
    return { pane: UPDATES_PANE, detail: say.cardAutoNew, tone: "idle", at };
  if (updates.hasNew)
    return { pane: UPDATES_PANE, detail: say.cardNew, tone: "warn", at };
  return { pane: UPDATES_PANE, detail: updates.isAuto ? say.cardAuto : say.cardCurrent, tone: "idle", at };
}

function headed(ui, tree, o) {
  const { Box } = ui;
  return h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, HomeButton(ui, o.onHome, paneWords(o.pane).title), h(Box, {
    flexDirection: "column",
    paddingX: 1
  }, tree));
}
function updatesBody(ui, view, updates) {
  const { Box, Button, Text } = ui;
  const say = updateWords();
  if (!updates.isInstalled)
    return [h(Text, {
      key: "local"
    }, say.local)];
  const commands = updateCommands(updates.market, updates.mods);
  return [
    updates.hasNew ? h(Text, {
      key: "state",
      bold: true,
      color: "warning"
    }, say.fresh) : h(Text, {
      key: "state",
      color: "success"
    }, say.current),
    h(Box, {
      key: "auto",
      flexDirection: "column",
      rowGap: 1
    }, h(Text, null, updates.isAuto ? say.autoOn : say.autoOff), h(Box, {
      flexDirection: "row"
    }, updates.isAuto ? h(Button, {
      key: "updates-auto-off",
      label: say.turnOff,
      variant: "secondary",
      onPress: () => view.onAuto(false)
    }) : h(Button, {
      key: "updates-auto-on",
      label: say.turnOn,
      variant: "primary",
      onPress: () => view.onAuto(true)
    })), view.isFailed ? h(Text, {
      color: "error"
    }, say.failed) : null),
    updates.hasNew ? h(Box, {
      key: "hand",
      flexDirection: "column"
    }, h(Text, {
      dimColor: true
    }, say.byHand), h(Box, {
      flexDirection: "row",
      columnGap: 1,
      alignItems: "center"
    }, h(Button, {
      key: "updates-copy",
      label: say.copy,
      variant: "secondary",
      onPress: (press) => view.onCopy(commands, press)
    }), h(Text, null, commands))) : null
  ].filter((one) => one !== null);
}
function updatesTree(ui, view) {
  const { Box, Button, Text } = ui;
  const say = updateWords();
  return headed(ui, h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, h(Text, {
    dimColor: true
  }, say.lead), view.updates === null ? [h(Text, {
    key: "unread"
  }, linkWords().unread)] : updatesBody(ui, view, view.updates), h(Box, {
    flexDirection: "row"
  }, h(Button, {
    key: "updates-check",
    label: say.check,
    plain: true,
    dimColor: true,
    onPress: view.onCheck
  }))), { pane: UPDATES_PANE, onHome: view.onHome });
}

const WORKING_FOLD = "links-working";
const ID_SHOWN$1 = 4;
function labelsOf(links) {
  const all = [...links.failed.map((one) => one.name), ...links.waiting, ...links.pending, ...links.connected];
  const shown = all.map((name) => [name, shownName(name, links.tags)]);
  const seen = new Map;
  for (const [, name] of shown)
    if (name !== null)
      seen.set(name, (seen.get(name) ?? 0) + 1);
  const labels = new Map;
  for (const [server, name] of shown) {
    if (name === null)
      continue;
    labels.set(server, (seen.get(name) ?? 0) > 1 && isBareId(server) ? `${name} (${server.slice(0, ID_SHOWN$1)}…)` : name);
  }
  return labels;
}
const drawn = new WeakMap;
function nameOf$2(name, links, say) {
  const labels = drawn.get(links) ?? labelsOf(links);
  drawn.set(links, labels);
  return labels.get(name) ?? say.nameless;
}
const byShown = (links, say) => (a, b) => nameOf$2(a, links, say).localeCompare(nameOf$2(b, links, say));
function title(ui, look) {
  const { Text } = ui;
  return h(Text, {
    key: `${look.key}-title`,
    bold: true,
    color: look.color
  }, `${look.text} · ${look.count}`);
}
function summary(links, say) {
  const counts = [
    [links.failed.length, say.failedCount],
    [links.waiting.length, say.waitingCount],
    [links.pending.length, say.pendingCount],
    [links.connected.length, say.connectedCount]
  ];
  const parts = counts.filter(([n]) => n > 0).map(([n, word]) => word(n));
  return say.summary(counts.reduce((sum, [n]) => sum + n, 0), parts);
}
function failedGroup(ui, links, say) {
  const { Box, Text } = ui;
  if (links.failed.length === 0)
    return null;
  const reasons = links.failed.map((one) => reasonOf(one.error));
  const notes = [...reasons.some((reason) => reason !== "noUrl") ? ["other"] : [], ...reasons.includes("noUrl") ? ["noUrl"] : []];
  const lines = links.failed.map((one) => {
    const reason = reasonOf(one.error);
    return h(Box, {
      key: `failed-${one.name}`,
      flexDirection: "column"
    }, h(Text, null, `${nameOf$2(one.name, links, say)}: ${say.reasons[reason]}`), shownName(one.name, links.tags) === null ? h(Text, {
      dimColor: true,
      size: "footnote"
    }, one.name) : null, one.error === "" ? null : h(Text, {
      dimColor: true,
      size: "footnote"
    }, safeError(one.error)));
  });
  return h(Box, {
    key: "failed",
    flexDirection: "column",
    rowGap: 1
  }, title(ui, { key: "failed", text: say.failed, count: links.failed.length, color: "error" }), lines, notes.map((note) => h(Text, {
    key: `failed-note-${note}`,
    dimColor: true
  }, note === "noUrl" ? say.noUrlNote : say.failedNote)));
}
function waitingGroup(ui, links, say) {
  const { Box, Text } = ui;
  if (links.waiting.length === 0)
    return null;
  const places = [
    { key: "mcp", note: say.viaMcp, names: links.waiting.filter((name) => !isClaudeAi(name)) },
    { key: "claude-ai", note: say.viaClaudeAi, names: links.waiting.filter(isClaudeAi) }
  ].filter((place) => place.names.length > 0);
  return h(Box, {
    key: "waiting",
    flexDirection: "column",
    rowGap: 1
  }, title(ui, { key: "waiting", text: say.waiting, count: links.waiting.length, color: "warning" }), h(Text, {
    dimColor: true
  }, say.waitingNote), places.map((place) => h(Box, {
    key: `waiting-${place.key}`,
    flexDirection: "column"
  }, h(Text, {
    dimColor: true
  }, place.note), namesOf(ui, { key: `waiting-${place.key}`, names: place.names, links, say }))));
}
function pendingGroup(ui, links, say) {
  const { Box, Text } = ui;
  if (links.pending.length === 0)
    return null;
  return h(Box, {
    key: "pending",
    flexDirection: "column"
  }, title(ui, { key: "pending", text: say.pending, count: links.pending.length }), h(Text, {
    dimColor: true
  }, say.pendingNote), namesOf(ui, { key: "pending", names: links.pending, links, say }));
}
function nameless(ui, id, tag, say) {
  const { Box, Text } = ui;
  const facts = [say.nameless, ...tag?.tools ? [say.tools(tag.tools)] : [], ...tag?.prefix ? [say.prefix(tag.prefix)] : []];
  return h(Box, {
    key: `nameless-${id}`,
    flexDirection: "column"
  }, h(Text, null, facts.join(" · ")), h(Text, {
    dimColor: true,
    size: "footnote"
  }, id));
}
function namesOf(ui, o) {
  const { Text } = ui;
  const unknown = o.names.filter((name) => shownName(name, o.links.tags) === null);
  const named = o.names.filter((name) => !unknown.includes(name)).sort(byShown(o.links, o.say));
  return [
    named.length === 0 ? null : h(Text, {
      key: `${o.key}-names`
    }, named.map((name) => unbroken(nameOf$2(name, o.links, o.say))).join(" · ")),
    ...unknown.map((id) => nameless(ui, id, o.links.tags[id], o.say))
  ].filter((one) => one !== null);
}
function workingGroup(ui, view, links, say) {
  const { Box, Button } = ui;
  if (links.connected.length === 0)
    return null;
  const isOpen = view.open.includes(WORKING_FOLD);
  return h(Box, {
    key: "working",
    flexDirection: "column",
    rowGap: 1
  }, h(Box, {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 1,
    alignItems: "center"
  }, title(ui, { key: "working", text: say.connected, count: links.connected.length, color: "success" }), isOpen ? h(Button, {
    key: "links-working-hide",
    label: say.hideAll,
    plain: true,
    dimColor: true,
    onPress: () => view.onFold(WORKING_FOLD, false)
  }) : h(Button, {
    key: "links-working-show",
    label: say.showAll,
    plain: true,
    dimColor: true,
    onPress: () => view.onFold(WORKING_FOLD, true)
  })), isOpen ? namesOf(ui, { key: "working", names: links.connected, links, say }) : null);
}
function linksBody(ui, view, links) {
  const { Text } = ui;
  const say = linkWords();
  const groups = [failedGroup(ui, links, say), waitingGroup(ui, links, say), pendingGroup(ui, links, say), workingGroup(ui, view, links, say)].filter((one) => one !== null);
  if (groups.length === 0)
    return [h(Text, {
      key: "none"
    }, say.none)];
  return [h(Text, {
    key: "summary",
    bold: true
  }, summary(links, say)), ...groups];
}
function linksTree(ui, view) {
  const { Box, Button, Text } = ui;
  const say = linkWords();
  return headed(ui, h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, h(Text, {
    dimColor: true
  }, say.lead), view.links === null ? [h(Text, {
    key: "unread"
  }, say.unread)] : linksBody(ui, view, view.links), h(Box, {
    flexDirection: "row"
  }, h(Button, {
    key: "links-check",
    label: say.check,
    plain: true,
    dimColor: true,
    onPress: view.onCheck
  }))), { pane: LINKS_PANE, onHome: view.onHome });
}

const diskOf = ($) => ({
  root: $.plugin.root,
  env: { home: () => $.env.get("HOME"), userProfile: () => $.env.get("USERPROFILE"), configDir: () => $.env.get("CLAUDE_CONFIG_DIR") },
  cwd: () => $.session.cwd(),
  settings: () => $.settings.read(),
  realPath: async (path) => (await $.fs.stat(path, { resolve: true })).realPath,
  read: (path) => $.fs.read(path),
  exists: (path) => $.fs.exists(path),
  write: (path, text) => $.fs.write(path, text),
  log: (text) => $.ui.log(text, { to: "debug" })
});

const LOCAL_SOURCES = new Set(["directory", "file"]);
function isRecord$1(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function parsed(text) {
  if (text === undefined || text.trim() === "")
    return {};
  try {
    const value = JSON.parse(text);
    return isRecord$1(value) ? value : undefined;
  } catch {
    return;
  }
}
function isRemote(source) {
  return isRecord$1(source) && typeof source.source === "string" && !LOCAL_SOURCES.has(source.source);
}
function entryOf(plan, declared) {
  if (isRecord$1(declared)) {
    if ("autoUpdate" in declared || !isRemote(declared.source))
      return;
    return { ...declared, autoUpdate: true };
  }
  const known = parsed(plan.knownText)?.[plan.market];
  const source = isRecord$1(known) ? known.source : undefined;
  return isRemote(source) ? { source, autoUpdate: true } : undefined;
}
function autoUpdateSettings(plan) {
  const settings = parsed(plan.settingsText);
  if (settings === undefined || plan.market === "")
    return;
  const markets = isRecord$1(settings.extraKnownMarketplaces) ? settings.extraKnownMarketplaces : {};
  const entry = entryOf(plan, markets[plan.market]);
  if (entry === undefined)
    return;
  return `${JSON.stringify({ ...settings, extraKnownMarketplaces: { ...markets, [plan.market]: entry } }, null, 2)}
`;
}
function sourceOf$1(plan, declared) {
  if (isRecord$1(declared) && isRemote(declared.source))
    return declared.source;
  const known = parsed(plan.knownText)?.[plan.market];
  const source = isRecord$1(known) ? known.source : undefined;
  return isRemote(source) ? source : undefined;
}
function isAutoOn(plan) {
  const markets = parsed(plan.settingsText)?.extraKnownMarketplaces;
  const declared = isRecord$1(markets) ? markets[plan.market] : undefined;
  if (isRecord$1(declared) && typeof declared.autoUpdate === "boolean")
    return declared.autoUpdate;
  const known = parsed(plan.knownText)?.[plan.market];
  return isRecord$1(known) && known.autoUpdate === true;
}
function settingsWithAuto(plan, isOn) {
  const settings = parsed(plan.settingsText);
  if (settings === undefined || plan.market === "")
    return;
  const markets = isRecord$1(settings.extraKnownMarketplaces) ? settings.extraKnownMarketplaces : {};
  const declared = markets[plan.market];
  const source = sourceOf$1(plan, declared);
  if (source === undefined)
    return;
  const entry = { ...isRecord$1(declared) ? declared : {}, source, autoUpdate: isOn };
  return `${JSON.stringify({ ...settings, extraKnownMarketplaces: { ...markets, [plan.market]: entry } }, null, 2)}
`;
}
const CACHED = /^(.*)\/cache\/([^/]+)\/[^/]+\/[^/]+\/?$/;
function installOf(root) {
  const match = CACHED.exec(root.replaceAll("\\", "/"));
  if (match?.[1] === undefined || match[2] === undefined)
    return;
  return { pluginsDir: match[1], market: match[2] };
}

const GROUPS = ["flow", "safety", "meter", "look", "other"];
const BOTH = ["desktop", "terminal"];
const META$2 = {
  skins: { group: "look", title: { en: "Look", tr: "Görünüm" }, summary: { en: "Changes the chat's look; /skin switches it", tr: "Sohbetin görünümünü değiştirir; /skin ile seçilir" } },
  filetree: { group: "flow", title: { en: "Files", tr: "Dosyalar" }, summary: { en: "Files Claude touches and what changed in them", tr: "Claude'un dokunduğu dosyalar ve değişiklikleri" } },
  "replay-theater": { group: "flow", title: { en: "Watch last turn", tr: "Son turu izle" }, upstream: "anthropics/claude-code-playground", summary: { en: "Replays the last turn's edits step by step", tr: "Son turun değişikliklerini adım adım oynatır" } },
  wrapped: { group: "look", title: { en: "Your year", tr: "Yıl özeti" }, summary: { en: "Your year with Claude Code, to look at and share", tr: "Claude Code ile yılın: bak, istersen paylaş" } },
  "terminal-browser": { group: "look", title: { en: "Terminal browser", tr: "Terminal tarayıcısı" }, surfaces: ["terminal"], summary: { en: "Shows sites and HTML pages", tr: "Siteleri ve HTML sayfalarını gösterir" } },
  modz: { group: "look", title: { en: "This panel", tr: "Bu panel" }, summary: { en: "What Claude is doing and what it needs from you", tr: "Claude ne yapıyor, senden ne bekliyor" } },
  "blast-radius": { group: "safety", title: { en: "Risky command brake", tr: "Riskli komut freni" }, upstream: "anthropics/claude-code-playground", summary: { en: "Holds risky commands, shows what they'd delete", tr: "Riskli komutları tutar, neyi sileceğini gösterir" } },
  "secret-guard": { group: "safety", title: { en: "Secret key guard", tr: "Gizli anahtar bekçisi" }, summary: { en: "Catches secret keys before they reach disk", tr: "Gizli anahtarları diske düşmeden yakalar" } },
  checkpoint: { group: "safety", title: { en: "Restore points", tr: "Geri dönüş noktaları" }, summary: { en: "A quiet restore point before every turn", tr: "Her turdan önce sessizce bir geri dönüş noktası" } },
  "session-budget": { group: "meter", title: { en: "Spending cap", tr: "Harcama sınırı" }, summary: { en: "For one chat: warns at 80%, asks at 100%", tr: "Bir sohbet için: %80'de uyarır, %100'de sorar" } },
  "cache-tax": { group: "meter", title: { en: "Ready after a break", tr: "Molada hazır sohbet" }, upstream: "karanb192/cache-tax", summary: { en: "Keeps the chat ready on breaks, shows the cost", tr: "Molada sohbeti hazır tutar, bedelini gösterir" } },
  "hud-pro": { group: "meter", title: { en: "Usage", tr: "Kullanım" }, summary: { en: "One line: usage allowance, chat memory, cost", tr: "Tek satır: kullanım hakkı, hafıza, maliyet" } },
  "effort-router": { group: "meter", title: { en: "Thinking level", tr: "Düşünme düzeyi" }, summary: { en: "How hard Claude thought; less for light asks", tr: "Claude ne kadar düşündü; hafif işte azaltır" } },
  handoff: { group: "flow", title: { en: "Note for the next chat", tr: "Sonraki sohbete not" }, summary: { en: "A note for the next chat before memory fills", tr: "Sohbetin hafızası dolmadan sonraki sohbete not" } },
  "test-badge": { group: "safety", title: { en: "Tests", tr: "Testler" }, summary: { en: "Runs tests and style checks when code changes", tr: "Kod değişince testleri ve yazım denetimini koşar" } },
  "pr-card": { group: "flow", title: { en: "Change request card", tr: "Değişiklik isteği kartı" }, summary: { en: "Do its checks pass, what did the reviewer say", tr: "Kontroller geçti mi, inceleyen ne dedi" } },
  "savvy-progress": { group: "flow", title: { en: "Agents", tr: "Ajanlar" }, summary: { en: "Who is doing what, how long, at what cost", tr: "Kim ne yapıyor, ne kadar sürdü, ne tuttu" } },
  "savvy-flow": { group: "flow", title: { en: "Worker agents", tr: "İşçi ajanlar" }, summary: { en: "A planning model and five tiers of worker agents", tr: "Planlayan model ve beş katmanlı işçi ajan akışı" } },
  projects: { group: "flow", title: { en: "Projects", tr: "Projeler" }, summary: { en: "Every project: percent, plans, usage, agents", tr: "Tüm projeler: yüzde, plan, kullanım, ajan" } },
  "plan-steps": { group: "flow", title: { en: "Plan", tr: "Plan" }, summary: { en: "The plan's steps and where the work is", tr: "Planın adımları ve işin nerede olduğu" } },
  "reflect-mod": { group: "flow", title: { en: "Remembered corrections", tr: "Hatırlanan düzeltmeler" }, summary: { en: "Turns your corrections into CLAUDE.md rules", tr: "Düzeltmelerini CLAUDE.md kuralına çevirir" } },
  "refusal-card": { group: "flow", title: { en: "False flag report", tr: "Yanlış uyarı bildirimi" }, summary: { en: "If a turn is stopped wrongly, tell in one press", tr: "Claude haksız yere durursa tek basışta bildirir" } },
  transceiver: { group: "other", title: { en: "Team messages", tr: "Ekip odaları" }, summary: { en: "Team messages (beta): across chats and computers", tr: "Deneme: sohbetler, bilgisayarlar arası ekip mesajı" } },
  "done-ping": { group: "flow", title: { en: "Notifications", tr: "Bildirimler" }, summary: { en: "A ping when a long turn ends or Claude waits", tr: "Uzun tur bitince ya da Claude beklerken bildirim" } }
};
const GITHUB = /github\.com\/([\w.-]+)(?:\/([\w.-]+))?/;
function githubName(url) {
  const match = typeof url === "string" ? GITHUB.exec(url) : null;
  if (match === null)
    return null;
  return match[2] === undefined ? match[1] ?? null : `${match[1]}/${match[2].replace(/\.git$/, "")}`;
}

const SETS_DIR = "./sets/";
const isSet = (entry) => isRecord(entry) && typeof entry.name === "string" && typeof entry.source === "string" && entry.source.startsWith(SETS_DIR);
const SKILLS_DIR = ".claude/skills";
function linkedDir(spec) {
  const dirs = spec.roots.filter((root) => Boolean(root)).map((root) => `${root}/${SKILLS_DIR}`);
  return async (name) => {
    for (const dir of dirs)
      if (await spec.exists(`${dir}/${name}`).catch(() => false))
        return `${dir}/${name}`;
    return;
  };
}
function marketRoot(realPluginRoot) {
  return realPluginRoot.replaceAll("\\", "/").replace(/\/mods\/[^/]+\/?$/, "");
}
function installedMarketRoot(install, knownText) {
  let known;
  try {
    known = JSON.parse(knownText ?? "");
  } catch {
    known = undefined;
  }
  const entry = isRecord(known) ? known[install.market] : undefined;
  const location = isRecord(entry) ? text$2(entry.installLocation) : undefined;
  return (location ?? `${install.pluginsDir}/marketplaces/${install.market}`).replaceAll("\\", "/").replace(/\/+$/, "");
}
const SAFE_NAME = /^[\w.-]+$/;
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function text$2(value) {
  return typeof value === "string" && value !== "" ? value : undefined;
}
async function readJson(read, path) {
  try {
    const value = JSON.parse(String(await read(path)));
    return isRecord(value) ? value : undefined;
  } catch {
    return;
  }
}
function upstreamOf(name, manifest) {
  return githubName(manifest?.repository) ?? githubName(manifest?.homepage) ?? META$2[name]?.upstream ?? githubName(manifest?.author?.url);
}
function infoOf(facts) {
  const { name, entry, manifest, problem } = facts;
  const meta = META$2[name];
  const summary = meta?.summary === undefined ? undefined : pick$4(meta.summary);
  return {
    name,
    title: meta?.title === undefined ? name : pick$4(meta.title),
    version: text$2(manifest?.version) ?? text$2(entry.version) ?? null,
    description: problem ?? summary ?? text$2(manifest?.description) ?? text$2(entry.description) ?? facts.note ?? (manifest ? "" : catalogWords().unreadable),
    group: meta?.group ?? "other",
    surfaces: meta?.surfaces ?? BOTH,
    upstream: upstreamOf(name, manifest),
    isHealthy: (manifest !== undefined || facts.note !== undefined) && problem === undefined,
    isEnabled: facts.isEnabled,
    options: isRecord(manifest?.userConfig) ? Object.keys(manifest.userConfig) : []
  };
}
async function enabledOf(spec) {
  if (spec.flag === false)
    return false;
  if (spec.flag === true)
    return true;
  const isLinked = SAFE_NAME.test(spec.name) && await spec.hasLink(spec.name).catch(() => false);
  return isLinked ? true : null;
}
function remoteNote(source) {
  const repo = isRecord(source) ? text$2(source.repo) ?? githubName(source.url) ?? undefined : undefined;
  const remote = catalogWords().remote;
  return repo === undefined ? remote : `${remote} (${repo})`;
}
async function remoteInfo(spec) {
  const { name, entry, isEnabled, options } = spec;
  const dir = SAFE_NAME.test(name) ? await options.linkedDir?.(name).catch(() => {
    return;
  }) : undefined;
  const manifest = dir === undefined ? undefined : await readJson(options.read, `${dir}/.claude-plugin/plugin.json`);
  return infoOf({ name, entry, manifest, isEnabled, note: remoteNote(entry.source) });
}
async function entryInfo(spec) {
  const { index, options, enabled } = spec;
  const hasLink = options.hasLink ?? (async () => false);
  const entry = isRecord(spec.entry) ? spec.entry : {};
  const name = text$2(entry.name);
  const invalid = catalogWords().invalid;
  if (name === undefined)
    return infoOf({ name: catalogWords().entry(index + 1), entry, manifest: undefined, isEnabled: null, problem: invalid });
  const isEnabled = await enabledOf({ name, flag: enabled[name], hasLink });
  if (entry.source === undefined || entry.source === null)
    return infoOf({ name, entry, manifest: undefined, isEnabled, problem: invalid });
  if (typeof entry.source !== "string")
    return remoteInfo({ name, entry, isEnabled, options });
  const dir = `${options.root}/${entry.source.replace(/^\.\//, "")}`;
  return infoOf({ name, entry, manifest: await readJson(options.read, `${dir}/.claude-plugin/plugin.json`), isEnabled });
}
async function loadCatalog(options) {
  const market = await readJson(options.read, `${options.root}/.claude-plugin/marketplace.json`);
  const name = text$2(market?.name) ?? "modz";
  const plugins = market?.plugins;
  const listed = Array.isArray(plugins) ? plugins : [];
  const entries = listed.filter((entry) => !isSet(entry));
  const enabled = Object.fromEntries(Object.entries(options.enabledPlugins ?? {}).filter(([key]) => key.endsWith(`@${name}`)).map(([key, value]) => [key.slice(0, -name.length - 1), value]));
  const mods = await Promise.all(entries.map((entry, index) => entryInfo({ entry, index, options, enabled })));
  return { name, mods, sets: listed.filter(isSet).map((entry) => entry.name) };
}
function headline$1(mods) {
  const words = catalogWords();
  const known = mods.filter((mod) => mod.isEnabled !== null);
  const total = words.mods(mods.length);
  if (known.length === 0)
    return total;
  const on = known.filter((mod) => mod.isEnabled === true).length;
  const unknown = mods.length - known.length;
  const state = on === mods.length ? words.allOn : words.on(on);
  return unknown === 0 ? `${total} · ${state}` : `${total} · ${state} · ${words.unknown(unknown)}`;
}
function healthOf(mods) {
  const words = catalogWords();
  const bad = mods.filter((mod) => !mod.isHealthy).length;
  return bad === 0 ? { text: words.allHealthy, isBad: false } : { text: words.broken(bad), isBad: true };
}

async function enabledPlugins(disk) {
  try {
    const value = (await disk.settings()).enabledPlugins;
    return typeof value === "object" && value !== null ? value : {};
  } catch {
    disk.log("modz: settings could not be read; enabled state unknown");
    return {};
  }
}
async function homeOf$2(disk) {
  const home = await disk.env.home().catch(() => {
    return;
  }) || await disk.env.userProfile().catch(() => {
    return;
  });
  return home ? home.replaceAll("\\", "/").replace(/\/+$/, "") : undefined;
}
async function skillLinks(disk) {
  const home = await homeOf$2(disk);
  const cwd = await disk.cwd().catch(() => {
    return;
  });
  return linkedDir({ roots: [home, cwd], exists: (path) => disk.exists(path) });
}
async function linksOf(disk) {
  const dirOf = await skillLinks(disk);
  return { hasLink: async (name) => await dirOf(name) !== undefined, linkedDir: dirOf };
}
async function textOf$4(disk, path) {
  return await disk.exists(path) ? String(await disk.read(path)) : undefined;
}
async function marketOf(disk) {
  try {
    const real = await disk.realPath(disk.root).catch(() => {
      return;
    }) ?? disk.root;
    const install = installOf(real);
    const root = install === undefined ? marketRoot(real) : installedMarketRoot(install, await textOf$4(disk, `${install.pluginsDir}/known_marketplaces.json`).catch(() => {
      return;
    }));
    return await loadCatalog({ read: (path) => disk.read(path), root, enabledPlugins: await enabledPlugins(disk), ...await linksOf(disk) });
  } catch (cause) {
    disk.log(`modz: the catalog could not be read: ${String(cause)}`);
    return { name: "", mods: [] };
  }
}
const MARKET_TTL_MS = 30 * 60000;
let marketKept = null;
function marketSoon(disk, now = Date.now()) {
  if (marketKept !== null && now - marketKept.at <= MARKET_TTL_MS)
    return marketKept.last === null ? marketKept.market : Promise.resolve(marketKept.last);
  const reading = marketOf(disk);
  const kept = { at: now, market: reading, last: marketKept?.last ?? null };
  marketKept = kept;
  reading.then((market) => kept.last = market, () => {
    return;
  });
  return kept.last === null ? reading : Promise.resolve(kept.last);
}
const keptMarket = () => marketKept?.last ?? null;
function keepMarket(market) {
  marketKept = { at: Date.now(), market: Promise.resolve(market), last: market };
}
async function keepUpdated(disk) {
  const install = installOf(disk.root);
  if (install === undefined)
    return;
  const home = await homeOf$2(disk);
  const configDir = await disk.env.configDir() ?? (home === undefined ? undefined : `${home}/.claude`);
  if (configDir === undefined)
    return;
  const settingsPath = `${configDir}/settings.json`;
  const next = autoUpdateSettings({
    market: install.market,
    settingsText: await textOf$4(disk, settingsPath),
    knownText: await textOf$4(disk, `${install.pluginsDir}/known_marketplaces.json`)
  });
  if (next === undefined)
    return;
  await disk.write(settingsPath, next);
  disk.log(`modz: auto-update turned on for the ${install.market} marketplace`);
}
async function settingsPathOf(disk) {
  const home = await homeOf$2(disk);
  const configDir = await disk.env.configDir() ?? (home === undefined ? undefined : `${home}/.claude`);
  return configDir === undefined ? undefined : `${configDir}/settings.json`;
}
async function updatesOf(disk, ask) {
  const install = installOf(disk.root);
  if (install === undefined)
    return { isInstalled: false, isAuto: false, hasNew: false, mods: [], market: "" };
  const settingsPath = await settingsPathOf(disk);
  const knownText = await textOf$4(disk, `${install.pluginsDir}/known_marketplaces.json`);
  const isAuto = isAutoOn({ market: install.market, settingsText: settingsPath === undefined ? undefined : await textOf$4(disk, settingsPath), knownText });
  const url = remoteOf(knownText, install.market);
  const installedText = await textOf$4(disk, `${install.pluginsDir}/installed_plugins.json`);
  const installed = installedCommit(installedText, `modz@${install.market}`);
  const known = { isInstalled: true, isAuto, mods: installedFrom(installedText, install.market), market: install.market };
  if (ask.run === undefined || url === undefined || installed === undefined)
    return { ...known, hasNew: ask.hadNew };
  return { ...known, hasNew: isNewer(installed, headOf$3((await ask.run(["git", "ls-remote", url, "HEAD"])).stdout)) };
}
async function setAutoUpdate(disk, isOn) {
  const install = installOf(disk.root);
  const settingsPath = await settingsPathOf(disk);
  if (install === undefined || settingsPath === undefined)
    return false;
  const next = settingsWithAuto({
    market: install.market,
    settingsText: await textOf$4(disk, settingsPath),
    knownText: await textOf$4(disk, `${install.pluginsDir}/known_marketplaces.json`)
  }, isOn);
  if (next === undefined)
    return false;
  await disk.write(settingsPath, next);
  return true;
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

const TITLE$2 = "modz";
const titleOf$2 = (pane) => pane === null || pane === HUB_PANE ? TITLE$2 : `${TITLE$2} · ${paneWords(pane).title}`;
const STAGE$3 = { plugin: "modz", key: "stage" };
const beatAtom$3 = atom({ plugin: "modz", key: "beat" }, 0);
function freshMarket($) {
  const before = keptMarket();
  $.clock.after(0, () => void marketOf(diskOf($)).then(async (market) => {
    keepMarket(market);
    if (before !== null && !isSame(market, before))
      await update($, beatAtom$3, (n) => n + 1);
  }).catch((cause) => $.ui.log(`modz: the catalog could not be read anew: ${String(cause)}`, { to: "debug" })));
}
const hubDrawings = stableDrawings();
const hubKept = { isHeld: false };
const closeQuietly = ($, id) => $.ui.close({ id }).catch((cause) => $.ui.log(`modz: ${id} could not be closed: ${String(cause)}`, { to: "debug" }));
const toTop = ($) => Promise.resolve().then(() => $.ui.scroll({ in: HUB_PANE, to: "start" })).catch(() => {
  return;
});
async function show($, pane, isFocused = true) {
  hubKept.isHeld = true;
  if (pane === HUB_PANE)
    hubDrawings.reset();
  const staged = paneOf((await $.state.get(STAGE$3)).value);
  const isMoved = staged !== pane && !(pane === HUB_PANE && staged === null);
  if (isMoved)
    await $.state.set(STAGE$3, { pane, at: Date.now() });
  await $.ui.open(isFocused ? { id: HUB_PANE, title: titleOf$2(pane), focus: true } : { id: HUB_PANE, title: titleOf$2(pane) });
  if (isMoved)
    await toTop($);
  const up = new Set((await $.ui.panes().catch(() => [])).map((each) => each.id));
  for (const own of [MODS_PANE, ...SIDE_PANES])
    if (up.has(own))
      await closeQuietly($, own);
  if (pane === HUB_PANE)
    freshMarket($);
}
const openHub = ($) => show($, HUB_PANE);
async function copy($, text, press) {
  const surface = press?.surface;
  const words = catalogWords();
  try {
    $.ui.toast((await $.ui.copy(surface === undefined ? { text } : { text, surface })).isCopied ? words.copied : words.notCopied);
  } catch (cause) {
    $.ui.log(`modz: the line could not be copied: ${String(cause)}`, { to: "debug" });
  }
}

const MINUTE$5 = 60;
const SPECS = [
  { key: "modz.plainWords", group: "chat", en: { title: "Say each step in plain words", hint: "A short note under each." }, tr: { title: "Adımları düz cümleyle anlat", hint: "Adımın altına kısa not." } },
  { key: "modz.sayWhy", group: "chat", en: { title: "Say why before each step", hint: "Replies grow a little." }, tr: { title: "Her adımın nedenini yaz", hint: "Cevaplar biraz uzar." } },
  { key: "modz.keepReplyLanguage", group: "chat", en: { title: "Keep to my language", hint: "Replies never switch." }, tr: { title: "Benim dilimde kal", hint: "Cevap başka dile kaymaz." } },
  { key: "plan-steps.holdFinish", group: "chat", en: { title: "Go on until the plan is done", hint: "Twice at most." }, tr: { title: "Plan bitene kadar sürdür", hint: "En çok iki kez sürdürür." } },
  { key: "handoff.summarize", group: "chat", en: { title: "Summary in the note", hint: "Says where things stand." }, tr: { title: "Nota özet ekle", hint: "Nerede kaldığını yazar." } },
  {
    key: "done-ping.thresholdSeconds",
    group: "news",
    en: { title: "Tell me when work is done", hint: "Only for work that took at least this long." },
    tr: { title: "İş bitince haber ver", hint: "Yalnız en az bu kadar süren işlerde." },
    choices: [{ value: 30, en: "30 s", tr: "30 sn" }, { value: MINUTE$5, en: "1 min", tr: "1 dk" }, { value: 3 * MINUTE$5, en: "3 min", tr: "3 dk" }, { value: 10 * MINUTE$5, en: "10 min", tr: "10 dk" }]
  },
  { key: "done-ping.pingOnPermission", group: "news", en: { title: "Tell me when it asks", hint: "When it needs a yes, too." }, tr: { title: "Soru sorunca haber ver", hint: "Onayını beklerken de." } },
  { key: "done-ping.quietWhenFocused", group: "news", en: { title: "Quiet while I look", hint: "While this window is in front." }, tr: { title: "Bakarken sessiz kal", hint: "Bu pencere öndeyse gelmez." } },
  {
    key: "done-ping.soundPack",
    group: "news",
    en: { title: "Sound", hint: "Two short sounds: work done, and waiting for you." },
    tr: { title: "Ses", hint: "İki kısa ses: iş bitti ve seni bekliyor." },
    choices: [{ value: "off", en: "Normal", tr: "Normal" }, { value: "chime", en: "Chime", tr: "Çan" }, { value: "soft", en: "Soft", tr: "Yumuşak" }, { value: "retro", en: "Retro", tr: "Retro" }]
  },
  { key: "modz.openOnStart", group: "panel", en: { title: "Open with each chat", hint: "It opens by itself." }, tr: { title: "Sohbetle birlikte aç", hint: "Kendiliğinden açılır." } },
  { key: "filetree.follow", group: "panel", on: "on", off: "off", en: { title: "Files follow Claude", hint: "Shows the file it works on." }, tr: { title: "Dosyalar Claude’u izlesin", hint: "Çalıştığı dosyayı gösterir." } }
];
const SAY = {
  en: {
    lead: "A change counts from the next chat on.",
    groups: { chat: "In the chat", news: "Notifications", panel: "The panel" },
    on: "On",
    off: "Off",
    turnOn: "Turn on",
    turnOff: "Turn off",
    locked: "Set by your organization.",
    failed: "It could not be saved. Try again.",
    unread: "The settings could not be read in this chat.",
    elsewhere: "Theme and scenery are on the Look page, new versions on the Updates page."
  },
  tr: {
    lead: "Değişiklik yeni sohbetlerde geçerli olur.",
    groups: { chat: "Sohbette", news: "Bildirimler", panel: "Panel" },
    on: "Açık",
    off: "Kapalı",
    turnOn: "Aç",
    turnOff: "Kapat",
    locked: "Bunu kurumun belirliyor.",
    failed: "Kaydedilemedi. Yeniden dene.",
    unread: "Ayarlar bu sohbette okunamadı.",
    elsewhere: "Tema ve manzara Görünüm sayfasında, yeni sürümler Güncellemeler sayfasında."
  }
};
const settingWords = () => pick$4(SAY);
const isValue = (value) => ["boolean", "string", "number"].includes(typeof value);
function settingsOf(rows, picked = new Map) {
  const listed = new Map((Array.isArray(rows) ? rows : []).filter((row) => typeof row?.key === "string" && isValue(row.value)).map((row) => [row.key, row]));
  const language = pick$4({ en: "en", tr: "tr" });
  const shown = SPECS.flatMap((spec) => {
    const row = listed.get(spec.key);
    if (row === undefined)
      return [];
    const value = picked.get(spec.key) ?? row.value;
    const on = spec.on ?? true;
    const choices = (spec.choices ?? []).map((choice) => ({ value: choice.value, label: choice[language] }));
    const isKnown = choices.some((choice) => isPicked(value, choice.value));
    const setting = { key: spec.key, ...spec[language], value, isLocked: row.isLocked === true, isOn: isPicked(value, on), on, off: spec.off ?? false, choices, other: choices.length > 0 && !isKnown ? String(value) : null };
    return [{ group: spec.group, setting }];
  });
  return ["chat", "news", "panel"].map((key) => ({ key, title: settingWords().groups[key], settings: shown.filter((one) => one.group === key).map((one) => one.setting) })).filter((group) => group.settings.length > 0);
}
const isPicked = (value, choice) => String(value) === String(choice);

function switchOf$1(ui, view, one) {
  const { Button } = ui;
  const say = settingWords();
  return one.isOn ? h(Button, {
    key: `set-off-${one.key}`,
    label: say.turnOff,
    variant: "secondary",
    onPress: () => view.onSet(one.key, one.off)
  }) : h(Button, {
    key: `set-on-${one.key}`,
    label: say.turnOn,
    variant: "secondary",
    onPress: () => view.onSet(one.key, one.on)
  });
}
function choicesOf(ui, view, one) {
  const { Box, Button, Text } = ui;
  return h(Box, {
    key: "choices",
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 1,
    alignItems: "center"
  }, one.other === null ? null : h(Box, {
    key: "other",
    paddingX: 1
  }, h(Text, {
    bold: true
  }, `✓ ${one.other}`)), one.choices.map((choice) => isPicked(one.value, choice.value) || one.isLocked ? h(Box, {
    key: `is-${one.key}-${choice.value}`,
    paddingX: 1
  }, h(Text, {
    bold: isPicked(one.value, choice.value),
    dimColor: !isPicked(one.value, choice.value)
  }, `${isPicked(one.value, choice.value) ? "✓ " : ""}${choice.label}`)) : h(Button, {
    key: `set-${one.key}-${choice.value}`,
    label: choice.label,
    plain: true,
    dimColor: true,
    onPress: () => view.onSet(one.key, choice.value)
  })));
}
function settingRow(ui, view, one) {
  const { Box, Text } = ui;
  const say = settingWords();
  const isSwitch = one.choices.length === 0;
  return h(Box, {
    key: one.key,
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 1
  }, h(Box, {
    flexDirection: "column",
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0
  }, h(Text, {
    bold: true
  }, one.title), h(Text, {
    dimColor: true
  }, one.hint)), isSwitch ? h(Box, {
    flexShrink: 0
  }, h(Text, {
    dimColor: !one.isOn
  }, one.isOn ? say.on : say.off)) : null, isSwitch && !one.isLocked ? h(Box, {
    flexShrink: 0
  }, switchOf$1(ui, view, one)) : null), isSwitch ? null : choicesOf(ui, view, one), one.isLocked ? h(Text, {
    dimColor: true
  }, say.locked) : null, view.failed === one.key ? h(Text, {
    color: "error"
  }, say.failed) : null);
}
function settingsTree(ui, view) {
  const { Box, Text } = ui;
  const say = settingWords();
  return headed(ui, h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, h(Text, {
    dimColor: true
  }, view.groups.length === 0 ? say.unread : say.lead), view.groups.map((group) => h(Box, {
    key: `group-${group.key}`,
    flexDirection: "column",
    rowGap: 1,
    marginTop: 1
  }, h(Text, {
    bold: true,
    dimColor: true
  }, group.title), group.settings.map((one) => settingRow(ui, view, one)))), h(Text, {
    dimColor: true
  }, say.elsewhere)), { pane: SETTINGS_PANE, onHome: view.onHome });
}

const IDLE_DAYS = 30;
const DAY_MS$3 = 24 * 60 * 60 * 1000;
const usageKey = (skill) => skill.name.includes(":") || skill.pluginName === undefined ? skill.name : `${skill.pluginName}:${skill.name}`;
function lastUsedOf(usage, skill) {
  const use = usage[usageKey(skill)];
  return Number(use?.usageCount) > 0 && typeof use?.lastUsedAt === "number" ? use.lastUsedAt : null;
}
function disableOf(plugin, enabled) {
  const id = Object.keys(enabled).find((key) => key.startsWith(`${plugin}@`) && enabled[key] === true);
  return id === undefined ? null : `/plugin disable ${id}`;
}
function weightsOf(facts) {
  if (typeof facts.usage !== "object" || facts.usage === null || facts.skills.length === 0)
    return null;
  const usage = facts.usage;
  const groups = new Map;
  for (const skill of facts.skills) {
    if (skill.source === "built-in")
      continue;
    const isPlugin = skill.pluginName !== undefined;
    const name = skill.pluginName ?? skill.name;
    const key = `${isPlugin ? "plugin" : "skill"}:${name}`;
    const kept = groups.get(key) ?? { name, kind: isPlugin ? "plugin" : "skill", skills: 0, tokens: 0, lastUsedAt: null, disable: isPlugin ? disableOf(name, facts.enabled) : null };
    const lastUsedAt = lastUsedOf(usage, skill);
    groups.set(key, { ...kept, skills: kept.skills + 1, tokens: kept.tokens + skill.tokens, lastUsedAt: lastUsedAt === null ? kept.lastUsedAt : Math.max(lastUsedAt, kept.lastUsedAt ?? 0) });
  }
  const items = [...groups.values()].filter((one) => one.lastUsedAt === null || facts.now - one.lastUsedAt > IDLE_DAYS * DAY_MS$3).sort((a, b) => b.tokens - a.tokens || a.name.localeCompare(b.name));
  return { items, tokens: items.reduce((sum, one) => sum + one.tokens, 0) };
}
const idleDays = (lastUsedAt, now) => Math.floor((now - lastUsedAt) / DAY_MS$3);
function weightCard(weights, at) {
  const say = weightWords();
  const detail = weights.items.length === 0 ? say.noneShort : say.count(weights.items.length, weights.tokens);
  return { pane: WEIGHT_PANE, detail, tone: "idle", at };
}

const TAIL_FOLD = "weight-tail";
const TOP$1 = 8;
const BAR_CELLS = 10;
const BAR_GAP = 2;
const BAR_COLUMN = BAR_CELLS + BAR_GAP;
const bar$3 = (tokens, most) => {
  const full = Math.max(1, Math.round(tokens / Math.max(most, 1) * BAR_CELLS));
  return "▇".repeat(full);
};
function weightRow(ui, o) {
  const { Box, Button, Text } = ui;
  const { item, say } = o;
  const key = `weight-${item.kind}-${item.name}`;
  const kind = item.kind === "plugin" ? `${say.kinds.plugin} · ${say.skills(item.skills)}` : say.kinds.skill;
  const idle = item.lastUsedAt === null ? say.never : say.idle(idleDays(item.lastUsedAt, o.view.now));
  const { disable } = item;
  return h(Box, {
    key,
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row"
  }, h(Box, {
    width: BAR_COLUMN,
    flexShrink: 0
  }, h(Text, {
    mono: true,
    dimColor: true
  }, bar$3(item.tokens, o.most))), h(Box, {
    flexShrink: 1,
    minWidth: 0
  }, h(Text, {
    bold: true
  }, unbroken(item.name))), h(Box, {
    flexGrow: 1,
    minWidth: 1
  }), h(Text, null, say.tokens(item.tokens))), h(Box, {
    paddingLeft: BAR_COLUMN
  }, h(Text, {
    dimColor: true
  }, `${kind} · ${idle}`)), disable === null ? null : h(Box, {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 1,
    alignItems: "center",
    paddingLeft: BAR_COLUMN
  }, h(Button, {
    key: `${key}-copy`,
    label: say.copy,
    plain: true,
    dimColor: true,
    onPress: (press) => o.view.onCopy(disable, press)
  }), h(Text, {
    mono: true,
    dimColor: true,
    size: "footnote"
  }, disable)));
}
function tailFold(ui, view, rest, say) {
  const { Box, Button, Text } = ui;
  const isOpen = view.open.includes(TAIL_FOLD);
  return h(Box, {
    key: "tail-fold",
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 1,
    alignItems: "center"
  }, isOpen ? h(Button, {
    key: "weight-tail-hide",
    label: say.hideAll,
    plain: true,
    dimColor: true,
    onPress: () => view.onFold(TAIL_FOLD, false)
  }) : h(Button, {
    key: "weight-tail-show",
    label: say.showAll,
    plain: true,
    dimColor: true,
    onPress: () => view.onFold(TAIL_FOLD, true)
  }), isOpen ? null : h(Text, {
    dimColor: true
  }, say.more(rest)));
}
function weightBody(ui, view, weights) {
  const { Text } = ui;
  const say = weightWords();
  const most = weights.items[0]?.tokens ?? 0;
  const isOpen = view.open.includes(TAIL_FOLD);
  const shown = isOpen ? weights.items : weights.items.slice(0, TOP$1);
  const rest = weights.items.length - TOP$1;
  return [
    h(Text, {
      key: "lead"
    }, say.lead(weights.items.length, IDLE_DAYS, say.total(weights.tokens))),
    h(Text, {
      key: "what",
      dimColor: true
    }, say.what),
    h(Text, {
      key: "heaviest",
      bold: true
    }, say.heaviest),
    ...shown.map((item) => weightRow(ui, { view, item, most, say })),
    ...rest > 0 ? [tailFold(ui, view, rest, say)] : [],
    h(Text, {
      key: "how",
      dimColor: true
    }, say.how)
  ];
}
function weightTree(ui, view) {
  const { Box, Text } = ui;
  const say = weightWords();
  const { weights } = view;
  let body = [h(Text, {
    key: "unread"
  }, say.unread)];
  if (weights !== null)
    body = weights.items.length === 0 ? [h(Text, {
      key: "none"
    }, say.none)] : weightBody(ui, view, weights);
  return headed(ui, h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, body), { pane: WEIGHT_PANE, onHome: view.onHome });
}

const cardsAtom$2 = atom({ plugin: "modz", key: "cards" }, {});
const linksAtom = atom({ plugin: "modz", key: "links" }, null);
const weightsAtom = atom({ plugin: "modz", key: "weights" }, null);
const updatesAtom$1 = atom({ plugin: "modz", key: "updates" }, null);
const foldsAtom = atom({ plugin: "modz", key: "upkeepFolds" }, []);
const UPDATE_CHECK_MS = 1e4;
const TOAST_MS = 12000;
let isHeadAsked = false;
let isAutoFailed = false;
const FILL_GAP_MS = 60000;
const LISTING_GAP_MS = 5000;
let filledAt = 0;
const NO_MATCH = "zzqqxxjj";
const CONNECTORS = { server: "ccd_connectors", tool: "session_connectors_status" };
const log = ($, what) => (cause) => $.ui.log(`modz: ${what} failed: ${String(cause)}`, { to: "debug" });
async function placesOf$1($) {
  const named = await $.env.get("CLAUDE_CONFIG_DIR").catch(() => {
    return;
  });
  if (named)
    return { dir: named, json: `${named}/.claude.json` };
  const home = await $.env.get("HOME").catch(() => {
    return;
  }) || await $.env.get("USERPROFILE").catch(() => {
    return;
  });
  return home ? { dir: `${home}/.claude`, json: `${home}/.claude.json` } : null;
}
async function jsonAt($, path) {
  if (path === undefined)
    return;
  try {
    return JSON.parse(String(await $.fs.read(path)));
  } catch {
    return;
  }
}
async function breakdownOf($) {
  return (await $.session.usage({ breakdown: "summary" }).catch(() => {
    return;
  }))?.context.breakdown;
}
async function keepCard($, card) {
  const kept = (await read($, cardsAtom$2))[card.pane];
  if (kept?.detail === card.detail && kept.tone === card.tone)
    return;
  await update($, cardsAtom$2, (cards) => ({ ...cards, [card.pane]: card }));
}
const CONNECTORS_WAIT_MS = 4000;
function inTime($, ask) {
  return new Promise((resolve) => {
    let timer = null;
    const done = (value) => {
      timer?.cancel();
      resolve(value);
    };
    try {
      timer = $.clock.after(CONNECTORS_WAIT_MS, () => resolve(undefined));
    } catch {
      timer = null;
    }
    ask().then(done, () => done(undefined));
  });
}
function carried(kept, servers) {
  const back = new Set(servers);
  const failed = (kept?.failed ?? []).filter((one) => !back.has(one.name)).map((one) => ({ name: one.name, error: one.error }));
  return { result: { failed_mcp_servers: failed } };
}
async function linksNow($, asked, breakdown) {
  const places = await placesOf$1($);
  const tools = breakdown?.mcpTools ?? [];
  const servers = tools.map((tool) => tool.serverName);
  const now = await $.clock.now().catch(() => Date.now());
  const kept = await read($, linksAtom);
  const authCache = await jsonAt($, places === null ? undefined : `${places.dir}/mcp-needs-auth-cache.json`);
  const search = asked === null ? carried(kept, servers) : asked.search;
  const links = linksOf$1({ servers, tools, authCache, search, connectors: asked?.connectors, known: knownNames(kept), now });
  if (isSame(kept, links) || !hasLinks(links) && kept === null)
    return;
  if (asked === null && !isSame(await read($, linksAtom), kept))
    return;
  await update($, linksAtom, () => links);
  await keepCard($, linksCard(links, now));
}
let asking = null;
const refreshLinks = ($, breakdown) => asking ?? linksNow($, null, breakdown);
function askLinks($) {
  if (asking !== null)
    return asking;
  const ask = async () => {
    const [search, connectors] = await Promise.all([
      inTime($, () => $.tool.call({ tool: "ToolSearch", query: NO_MATCH, max_results: 1 })),
      inTime($, () => $.mcp.call(CONNECTORS.server, CONNECTORS.tool, {}))
    ]);
    await linksNow($, { search, connectors }, await breakdownOf($));
  };
  asking = ask().finally(() => {
    asking = null;
  });
  return asking;
}
async function refreshWeights($, breakdown) {
  if ((breakdown?.skills?.skillFrontmatter ?? []).length === 0)
    return false;
  const config = await jsonAt($, (await placesOf$1($))?.json);
  const enabled = (await $.settings.read().catch(() => ({}))).enabledPlugins;
  const now = await $.clock.now().catch(() => Date.now());
  const weights = weightsOf({
    skills: breakdown?.skills?.skillFrontmatter ?? [],
    usage: config?.skillUsage,
    enabled: typeof enabled === "object" && enabled !== null ? enabled : {},
    now
  });
  if (weights === null)
    return false;
  if (isSame(await read($, weightsAtom), weights))
    return true;
  await update($, weightsAtom, () => weights);
  await keepCard($, weightCard(weights, now));
  return true;
}
async function refreshUpdates($, isAsking) {
  const kept = await read($, updatesAtom$1);
  const isAskingNow = isAsking || !isHeadAsked;
  isHeadAsked = true;
  const run = isAskingNow ? (argv) => $.process.run(argv, { timeoutMs: UPDATE_CHECK_MS }) : undefined;
  const updates = await updatesOf(diskOf($), { run, hadNew: kept?.hasNew === true });
  if (!updates.isInstalled || isSame(kept, updates))
    return;
  await update($, updatesAtom$1, () => updates);
  await keepCard($, updatesCard(updates, await $.clock.now().catch(() => Date.now())));
  if (updates.hasNew && !updates.isAuto && kept?.hasNew !== true)
    $.ui.toast(hubWords().updateToast, { timeoutMs: TOAST_MS });
}
async function setAuto($, isOn) {
  isAutoFailed = !await setAutoUpdate(diskOf($), isOn);
  await refreshUpdates($, false);
  await $.ui.invalidate("ui.render");
}
const picked = new Map;
let unsaved = null;
async function setChoice($, key, value) {
  try {
    const answer = await $.config.set({ key, value });
    if (answer.deny !== undefined)
      throw new Error(answer.deny);
    picked.set(key, value);
    unsaved = null;
  } catch (cause) {
    unsaved = key;
    log($, `setting ${key}`)(cause);
  }
  await $.ui.invalidate("ui.render");
}
async function settingsPage($, e) {
  const onHome = () => void openHub($).catch(log($, "opening the hub"));
  const onSet = (key, value) => void setChoice($, key, value).catch(log($, "redrawing the settings"));
  const rows = await $.config.list().catch(() => []);
  return pinned(e, settingsTree($.ui.resolve(e), { groups: settingsOf(rows, picked), failed: unsaved, onHome, onSet }));
}
function refreshSide($, pane) {
  if (pane === HUB_PANE)
    fillSideRows($);
  if (pane === LINKS_PANE)
    askLinks($).catch(log($, "reading the connections"));
  if (pane === WEIGHT_PANE)
    breakdownOf($).then((breakdown) => refreshWeights($, breakdown)).catch(log($, "weighing the plugins"));
  if (pane === UPDATES_PANE)
    refreshUpdates($, false).catch(log($, "reading the updates"));
  if (pane === SETTINGS_PANE) {
    picked.clear();
    unsaved = null;
  }
}
async function fill$1($) {
  setLang$6(await $.env.get("MODZ_LANG").catch(() => {
    return;
  }));
  const breakdown = await breakdownOf($);
  await refreshLinks($, breakdown);
  await refreshUpdates($, false).catch(log($, "reading the updates"));
  if (!await refreshWeights($, breakdown))
    filledAt = Date.now() - FILL_GAP_MS + LISTING_GAP_MS;
}
function fillSideRows($) {
  const now = Date.now();
  if (now - filledAt < FILL_GAP_MS)
    return;
  filledAt = now;
  fill$1($).catch(log($, "filling the side rows"));
}
const folder = ($) => (key, isOpen) => void update($, foldsAtom, (open) => [...open.filter((one) => one !== key), ...isOpen ? [key] : []]).catch(log($, "folding"));
async function linksPage($, e) {
  const onHome = () => void openHub($).catch(log($, "opening the hub"));
  const onCheck = () => void askLinks($).catch(log($, "reading the connections"));
  const view = { links: await read($, linksAtom), open: await read($, foldsAtom), onHome, onCheck, onFold: folder($) };
  return pinned(e, linksTree($.ui.resolve(e), view));
}
async function weightPage($, e) {
  const onHome = () => void openHub($).catch(log($, "opening the hub"));
  const now = await $.clock.now().catch(() => Date.now());
  const onCopy = (text, press) => copy($, text, press);
  const view = { weights: await read($, weightsAtom), now, open: await read($, foldsAtom), onHome, onCopy, onFold: folder($) };
  return pinned(e, weightTree($.ui.resolve(e), view));
}
async function updatesPage($, e) {
  const onHome = () => void openHub($).catch(log($, "opening the hub"));
  const onCheck = () => void refreshUpdates($, true).catch(log($, "reading the updates"));
  const onAuto = (isOn) => void setAuto($, isOn).catch(log($, "setting auto-update"));
  const view = { updates: await read($, updatesAtom$1), isFailed: isAutoFailed, onHome, onCheck, onAuto, onCopy: (text, press) => copy($, text, press) };
  return pinned(e, updatesTree($.ui.resolve(e), view));
}
async function sidePage($, e, page) {
  if (page === LINKS_PANE)
    return linksPage($, e);
  if (page === WEIGHT_PANE)
    return weightPage($, e);
  if (page === UPDATES_PANE)
    return updatesPage($, e);
  if (page === SETTINGS_PANE)
    return settingsPage($, e);
  return null;
}
function wireUpkeep(on) {
  on("ui.render", { component: "Pane", requestId: LINKS_PANE }, ($, e) => linksPage($, e));
  on("ui.render", { component: "Pane", requestId: WEIGHT_PANE }, ($, e) => weightPage($, e));
  on("ui.render", { component: "Pane", requestId: UPDATES_PANE }, ($, e) => updatesPage($, e));
}

const cardsAtom$1 = atom({ plugin: "modz", key: "cards" }, {});
const beatAtom$2 = atom({ plugin: "modz", key: "beat" }, 0);
const BEAT_MS = 1e4;
let beat = null;
async function redrawShown($) {
  if ((await $.ui.panes()).some((pane) => pane.id === HUB_PANE && pane.isShown))
    await update($, beatAtom$2, (n) => n + 1);
}
function keepBeat($, cards) {
  if (!hasRunningClock(cards)) {
    beat?.cancel();
    beat = null;
    return;
  }
  beat ??= $.clock.every(BEAT_MS, () => void redrawShown($).catch((cause) => $.ui.log(`modz: the hub's beat failed: ${String(cause)}`, { to: "debug" })));
}
function wireCards(on) {
  on("state.set", { key: "hub" }, async ($, e, next) => {
    const done = await next(e);
    const card = cardOf$3(e.value);
    const from = e.plugin;
    if (card === null || from === "modz")
      return done;
    fillSideRows($);
    if (isSame((await read($, cardsAtom$1))[from], card))
      return done;
    keepBeat($, await update($, cardsAtom$1, (cards) => ({ ...cards, [from]: card })));
    return done;
  }).catch(($, e, next) => next(e));
}

const KEPT$1 = 300;
const KEY_MAX = 48;
const ID_SHOWN = 8;
const ERROR_MAX = 200;
const FILE = "modz-presses.log";
const FAULT = /^(\S+) draw (\S+) failed: (.*?)(?: #\S*)?$/;
const FAULTS_FOR_MS = 7 * 24 * 60 * 60000;
const waiting = [];
const nowOf$1 = ($) => $.clock.now().catch(() => Date.now());
const stamp$3 = (ms) => new Date(ms).toISOString();
async function fileOf$2($) {
  const disk = diskOf($);
  const dir = await disk.env.configDir().catch(() => {
    return;
  }) ?? await homeOf$2(disk).then((home) => home === undefined ? undefined : `${home}/.claude`);
  return dir === undefined ? undefined : `${dir}/${FILE}`;
}
async function flush($) {
  const path = await fileOf$2($);
  if (path === undefined || waiting.length === 0)
    return;
  const id = (await $.session.id().catch(() => "")).slice(0, ID_SHOWN);
  const fresh = waiting.splice(0).map((line) => `${line} #${id}`);
  const kept = (await $.fs.read(path).catch(() => "")).split(`
`).filter(Boolean);
  await $.fs.write(path, `${[...kept, ...fresh].slice(-KEPT$1).join(`
`)}
`);
}
const quiet$1 = ($) => (cause) => $.ui.log(`modz: the press record could not be written: ${String(cause)}`, { to: "debug" });
const noteEngineUp = async ($) => {
  waiting.push(`${stamp$3(await nowOf$1($))} engine up`);
};
function noteFault($, fault) {
  waiting.push(`${stamp$3(fault.at)} draw ${fault.what} failed: ${fault.reason.replace(/\s+/g, " ").slice(0, ERROR_MAX)}`);
  flush($).catch(quiet$1($));
}
function faultsIn(text, now) {
  return text.split(`
`).flatMap((line) => {
    const [, at, what, reason] = FAULT.exec(line) ?? [];
    const ms = Date.parse(at ?? "");
    return what === undefined || reason === undefined || !(now - ms < FAULTS_FOR_MS) ? [] : [{ at: ms, what, reason }];
  });
}
async function faultsOf($, now) {
  const path = await fileOf$2($);
  return path === undefined ? [] : faultsIn(await $.fs.read(path).catch(() => ""), now);
}
function wirePressLog(on) {
  on("ui.press", { plugin: "*" }, async ($, e, next) => {
    const at = await nowOf$1($);
    const line = (end) => {
      waiting.push(`${stamp$3(at)} ${e.plugin} ${e.element.slice(0, KEY_MAX)} @${e.component} ${end}`);
      return flush($).catch(quiet$1($));
    };
    try {
      const pressed = await next(e);
      line(`ok ${await nowOf$1($) - at}ms`);
      return pressed;
    } catch (cause) {
      line(`failed: ${String(cause).slice(0, ERROR_MAX)}`);
      throw cause;
    }
  });
}

const beatAtom$1 = atom({ plugin: "modz", key: "beat" }, 0);
const SECOND$7 = 1000;
const WAITS$1 = [3 * SECOND$7, 15 * SECOND$7, 60 * SECOND$7];
const NOTED_EVERY = 60 * SECOND$7;
const fallen = { tries: 0, isWaiting: false, notedAt: new Map };
const waitAfter = (tries) => WAITS$1[tries] ?? null;
const drawnWhole = () => {
  fallen.tries = 0;
};
const drawAgain = ($) => update($, beatAtom$1, (n) => n + 1).catch((cause) => $.ui.log(`modz: the panel could not be drawn again: ${String(cause)}`, { to: "debug" }));
async function drawFell($, what, reason) {
  const now = await $.clock.now().catch(() => Date.now());
  const last = fallen.notedAt.get(what);
  if (last === undefined || now - last >= NOTED_EVERY) {
    fallen.notedAt.set(what, now);
    $.clock.after(0, () => noteFault($, { at: now, what, reason }));
  }
  const wait = waitAfter(fallen.tries);
  if (fallen.isWaiting || wait === null)
    return;
  fallen.isWaiting = true;
  fallen.tries += 1;
  $.clock.after(wait, () => {
    fallen.isWaiting = false;
    drawAgain($);
  });
}
async function fallenPage($, ui, page) {
  await read($, beatAtom$1).catch(() => 0);
  const { Box, Text, Button } = ui;
  const words = hubWords().fallen;
  return h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, page.onHome === null ? null : HomeButton(ui, page.onHome, page.title), h(Text, null, words.said), h(Text, {
    dimColor: true
  }, words.next), h(Button, {
    key: "modz-draw-again",
    label: words.again,
    variant: "secondary",
    onPress: () => drawAgain($)
  }));
}

const PANEL_KEY = "modz-panel";
const JOINT = " & ";
const HUB_PANES = new Set([HUB_PANE, MODS_PANE, HOLD_PANE, ...SIDE_PANES]);
const lastFooter = { modes: null };
function footerTree(ui, view) {
  const { Box, Text, Button } = ui;
  const labels = view.modes.length > 0 ? [h(Text, {
    dimColor: true
  }, view.modes.join(JOINT))] : [];
  return h(Box, {
    flexDirection: "row",
    alignItems: "center",
    gap: 1
  }, ...labels, h(Button, {
    key: PANEL_KEY,
    label: hubWords().panel,
    plain: true,
    dimColor: true,
    onPress: view.onPress
  }));
}
const isHubShown = (panes) => panes.some((pane) => pane.isShown && HUB_PANES.has(pane.id));

const PROBE_MODEL = "haiku";
const PROBE_TIMEOUT_MS = 20000;
const PROBE_MAX_TOKENS = 8;
const JUST_NOW_MS = 1e4;
const EN$9 = {
  title: "MODZ check: what Claude Code answers in this chat",
  version: "Claude Code version",
  surfaces: "Where this chat draws",
  cost: "Cost reading",
  model: "Small model (rule and safety checks)",
  draws: "Panel drawings this week",
  noFaults: "none failed",
  faults: (n, last) => `${n} failed, the last ${last}`,
  ago: (time) => `${time} ago`,
  system: "System",
  mods: "Mods on",
  none: "none",
  noSurface: "nowhere: a background or remote chat, panels and cards stay empty here",
  noCost: "no reading yet: cost shows 0 until one arrives (send one message, then run this again)",
  allOk: "Everything answered. If a panel is still empty, send this text to the mod author.",
  someFailed: "The lines marked ✗ are why a panel shows 0 or stays quiet. Send this text to the mod author."
};
const WORDS$c = {
  en: EN$9,
  tr: {
    title: "MODZ sınaması: Claude Code bu sohbette neye cevap veriyor",
    version: "Claude Code sürümü",
    surfaces: "Bu sohbetin çizildiği yer",
    cost: "Maliyet okuması",
    model: "Küçük model (kural ve güvenlik kontrolleri)",
    draws: "Bu haftaki panel çizimleri",
    noFaults: "hiçbiri düşmedi",
    faults: (n, last) => `${n} tanesi düştü, sonuncusu ${last}`,
    ago: (time) => `${time} önce`,
    system: "Sistem",
    mods: "Açık modlar",
    none: "yok",
    noSurface: "hiçbir yer: arka plan ya da uzaktan sohbet, paneller ve kartlar burada boş kalır",
    noCost: "henüz okuma yok: gelene kadar maliyet 0 görünür (bir mesaj gönderip bunu yeniden çalıştır)",
    allOk: "Hepsi cevap verdi. Bir panel hâlâ boşsa bu metni modun yazarına gönder.",
    someFailed: "✗ işaretli satırlar bir panelin 0 göstermesinin ya da susmasının nedeni. Bu metni modun yazarına gönder."
  }
};
const line$4 = (label, probe) => `${probe.isOk ? "✓" : "✗"} ${label}: ${probe.said}`;
function checkText(facts) {
  const w = pick$4(WORDS$c);
  const probes = [line$4(w.version, facts.version), line$4(w.surfaces, facts.surfaces), line$4(w.cost, facts.cost), line$4(w.model, facts.model), line$4(w.draws, facts.draws)];
  const isAllOk = [facts.version, facts.surfaces, facts.cost, facts.model, facts.draws].every((probe) => probe.isOk);
  return [w.title, "", ...probes, `  ${w.system}: ${facts.system}`, `  ${w.mods}: ${facts.mods.join(", ") || w.none}`, "", isAllOk ? w.allOk : w.someFailed].join(`
`);
}
const failed = (cause) => ({ isOk: false, said: String(cause) });
async function modelProbe($) {
  const reply = await $.model.complete({ model: PROBE_MODEL, prompt: "Reply with the single word: ok", maxTokens: PROBE_MAX_TOKENS, timeoutMs: PROBE_TIMEOUT_MS });
  if (reply.isAnswered)
    return { isOk: true, said: PROBE_MODEL };
  return { isOk: false, said: reply.reason === "api-error" ? `${reply.reason} ${reply.status ?? ""} ${reply.error ?? ""}`.trim() : reply.reason };
}
function drawsProbe(faults, now) {
  const w = pick$4(WORDS$c);
  const last = faults.at(-1);
  if (last === undefined)
    return { isOk: true, said: w.noFaults };
  return { isOk: false, said: `${w.faults(faults.length, w.ago(elapsedText(Math.max(JUST_NOW_MS, now - last.at))))} (${last.what}: ${last.reason})` };
}
async function drawsOf($) {
  const now = await $.clock.now();
  return drawsProbe(await faultsOf($, now), now);
}
async function checkFacts($, mods) {
  const w = pick$4(WORDS$c);
  const [version, surfaces, cost, model, draws, os] = await Promise.all([
    $.session.version().then((v) => ({ isOk: true, said: v.version }), failed),
    $.session.surfaces().then((list) => list.length > 0 ? { isOk: true, said: list.join(", ") } : { isOk: false, said: w.noSurface }, failed),
    $.session.usage().then((u) => u.cost === undefined ? { isOk: false, said: w.noCost } : { isOk: true, said: `$${u.cost.usd.toFixed(2)}` }, failed),
    modelProbe($).catch(failed),
    drawsOf($).catch(failed),
    $.env.get("OS").catch(() => {
      return;
    })
  ]);
  return { version, surfaces, cost, model, draws, system: os === "Windows_NT" ? "Windows" : "macOS / Linux", mods };
}

const DRIVE$1 = /^[A-Za-z]:(?=[\\/]|$)/;
const UNC = /^\\\\[^\\/]+[\\/]/;
const BASH_DRIVE = /^\/([A-Za-z])(?=\/|$)/;
const isWindowsPath = (path) => DRIVE$1.test(path) || UNC.test(path);
const slashed = (path) => isWindowsPath(path) ? path.replace(/\\/g, "/") : path;
const isRootedPath = (path) => path.startsWith("/") || isWindowsPath(path);
const fromBash = (path, cwd) => isWindowsPath(cwd) ? path.replace(BASH_DRIVE, (_, drive) => `${drive.toUpperCase()}:`) : path;
const baseName$3 = (path) => slashed(path).split("/").filter((part) => part !== "").at(-1) ?? path;
function absoluteOf$1(path, cwd) {
  const own = isWindowsPath(cwd) ? path.replace(/\\/g, "/") : slashed(path);
  const whole = isRootedPath(path) ? fromBash(slashed(path), cwd) : `${slashed(cwd).replace(/\/+$/, "")}/${own}`;
  if (!isRootedPath(whole))
    return null;
  const drive = DRIVE$1.exec(whole)?.[0] ?? (whole.startsWith("//") ? "/" : "");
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
function isInside$2(path, dir) {
  const [inner, outer] = [samePathKey(path), samePathKey(dir)];
  return outer !== "" && (inner === outer || inner.startsWith(outer === "/" ? "/" : `${outer}/`));
}
const fileUrl = (path) => {
  const own = slashed(path);
  if (own.startsWith("//"))
    return `file:${own}`;
  return own.startsWith("/") ? `file://${own}` : `file:///${own}`;
};

const OPEN_MS$1 = 8000;
const OPENERS = { darwin: ["open"], win32: ["cmd", "/c", "start", ""], linux: ["xdg-open"] };
async function openLink(io, spec) {
  const opener = OPENERS[spec.platform] ?? OPENERS.linux ?? [];
  await io.run([...opener, spec.link], OPEN_MS$1);
}

const NAMES$3 = { windows: "win32", win32: "win32", macos: "darwin", darwin: "darwin", linux: "linux" };
async function platformFrom(ask) {
  if (await ask.os().catch(() => {
    return;
  }) === "Windows_NT")
    return "win32";
  const told = NAMES$3[String(await ask.told().catch(() => ""))];
  if (told !== undefined)
    return told;
  return (await ask.uname().catch(() => "")).trim() === "Darwin" ? "darwin" : "linux";
}

const CORE = ["modz", "savvy-progress", "plan-steps", "filetree", "blast-radius", "secret-guard", "checkpoint", "hud-pro", "skins"];
const STARTER = "starter";
const ownerOf = (command) => command.plugin?.split("@")[0];
function guideOf(market, commands) {
  return market.mods.filter((mod) => mod.isEnabled === true).map((mod) => ({
    mod: mod.name,
    commands: commands.filter((command) => ownerOf(command) === mod.name).map(({ name, description }) => ({ name, description })),
    options: mod.options
  })).filter((guide) => guide.commands.length > 0 || guide.options.length > 0);
}
const coreRank = (mod) => CORE.includes(mod.name) ? CORE.indexOf(mod.name) : CORE.length;
const linesOf$2 = (plugin, market) => ({ command: `/plugin install ${plugin}@${market}`, shell: `claude plugin install ${plugin}@${market}` });
function starterOf(market) {
  const isMissing = (name) => market.mods.some((mod) => mod.name === name && mod.isEnabled === null && mod.isHealthy);
  if (market.sets?.includes(STARTER) !== true || CORE.filter(isMissing).length < 2)
    return null;
  return { mod: STARTER, title: catalogWords().starter.title, summary: catalogWords().starter.summary, ...linesOf$2(STARTER, market.name) };
}
const copyLine = (install, surface) => surface === "terminal" ? install.command : catalogWords().ask(install.shell);
function installsOf(market) {
  return market.mods.filter((mod) => mod.isEnabled === null && mod.isHealthy).sort((a, b) => coreRank(a) - coreRank(b)).map((mod) => ({ mod: mod.name, title: mod.title, summary: mod.description, ...linesOf$2(mod.name, market.name) }));
}
const commandsLine = (guide) => guide.commands.map((command) => `/${command.name}`).join(" · ");
function guideLine(guide) {
  const options = guide.options.length === 0 ? "" : catalogWords().options(guide.options.join(", "));
  return [commandsLine(guide), options].filter(Boolean).join(" · ");
}
function guideLines(guide) {
  const commands = guide.commands.map((command) => `  /${command.name}: ${command.description}`);
  const options = guide.options.length === 0 ? [] : [`  ${catalogWords().options(guide.options.join(", "))}`];
  return [guide.mod, ...commands, ...options];
}
function helpText(market, commands) {
  const words = hubWords();
  const guides = guideOf(market, commands);
  const installs = installsOf(market);
  const body = guides.length === 0 ? [words.helpNone] : guides.flatMap(guideLines);
  const starter = starterOf(market);
  const rest = installs.length === 0 ? [] : ["", words.helpInstall, ...[...starter === null ? [] : [starter], ...installs].map((install) => `  ${install.shell}`)];
  return [words.helpTitle, words.helpHub, "", ...body, ...rest].join(`
`);
}

const ADVISOR_AWK = String.raw`/\{[^{}]*(\{[^{}]*\})?[^{}]*"type":"advisor_message"[^{}]*\}/`;
String.raw`
function flush(   id) {
  if (file == "") return
  print "F\t" file "\t" cwd "\t" title "\t" first "\t" last "\t" tools
  for (id in model) print "R\t" file "\t" id "\t" model[id] "\t" hour[id] "\t" ui[id] "\t" uc[id] "\t" ur[id] "\t" uo[id]
  split("", model); split("", hour); split("", ui); split("", uc); split("", ur); split("", uo)
}
function grab(text, re, skip) { return match(text, re) ? substr(text, RSTART + skip, RLENGTH - skip - 1) : "" }
function num(text, re, skip,   found) { found = grab(text, re, skip); return found == "" ? 0 : found }
FNR == 1 { flush(); file = FILENAME; cwd = ""; title = ""; first = ""; last = ""; tools = 0 }
{
  if (cwd == "" && index($0, "\"cwd\":\"")) cwd = grab($0, "\"cwd\":\"[^\"]*\"", 7)
  p = index($0, "\"timestamp\":\"")
  if (p) { t = substr($0, p + 13, 24); if (first == "") first = t; last = t }
  if (index($0, "\"type\":\"custom-title\"")) title = grab($0, "\"customTitle\":\"[^\"]*\"", 15)
  else if (title == "" && index($0, "\"type\":\"ai-title\"")) title = grab($0, "\"aiTitle\":\"[^\"]*\"", 11)
  if (!index($0, "\"type\":\"assistant\"")) next
  if (index($0, "\"type\":\"tool_use\"")) tools++
  u = index($0, "\"usage\":{\"input_tokens\":"); if (u == 0) next
  if (!match($0, /"model":"[^"]*","id":"msg_[A-Za-z0-9]+"/)) next
  head = substr($0, RSTART + 9, RLENGTH - 9)
  split(head, parts, "\""); id = parts[5]
  rest = substr($0, u)
  if (!match(rest, /"usage":\{"input_tokens":[0-9]+,"cache_creation_input_tokens":[0-9]+,"cache_read_input_tokens":[0-9]+,"output_tokens":[0-9]+/)) next
  split(substr(rest, RSTART, RLENGTH), v, /[:,]/)
  model[id] = parts[1]; hour[id] = p ? substr(t, 1, 13) : ""; ui[id] = v[3]; uc[id] = v[5]; ur[id] = v[7]; uo[id] = v[9]
  n = 0
  while (match(rest, ADVISOR)) {
    one = substr(rest, RSTART, RLENGTH); rest = substr(rest, RSTART + RLENGTH); n++; aid = id "#a" n
    model[aid] = grab(one, "\"model\":\"[^\"]*\"", 9); hour[aid] = hour[id]
    ui[aid] = num(one, "\"input_tokens\":[0-9]+[,}]", 15); uc[aid] = num(one, "\"cache_creation_input_tokens\":[0-9]+[,}]", 30)
    ur[aid] = num(one, "\"cache_read_input_tokens\":[0-9]+[,}]", 26); uo[aid] = num(one, "\"output_tokens\":[0-9]+[,}]", 16)
  }
}
END { flush() }
`.replaceAll("ADVISOR", () => ADVISOR_AWK);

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
const COMMAND$1 = /<command-name>\s*\/?([^<\s]+)\s*<\/command-name>/;
const HELPER$2 = /^Agent "(.+)" (?:was )?(\w+)/;
const JOB = /^Background command "(.+)" (?:was )?(\w+)/;
const EXIT = /exit code (\d+)/;
const FAILED = /^(failed|errored|crashed)$/;
const STOPPED$1 = /^(stopped|killed|cancelled|canceled)$/;
const DONE$1 = /^(finished|completed|done)$/;
const ENTITIES$2 = { "&lt;": "<", "&gt;": ">", "&amp;": "&", "&quot;": '"', "&#39;": "'" };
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
const say$1 = (entry, lang, name = "") => entry[lang === "tr" ? 1 : 0].replace("{x}", name.trim());
const decoded = (text) => text.replace(/&(lt|gt|amp|quot|#39);/g, (code) => ENTITIES$2[code] ?? code);
const NAMED$2 = new RegExp(`^(?:${Object.values(SAID).flatMap((entry) => [...entry]).map((form) => form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace("\\{x\\}", ".+")).join("|")})$`);
const hasEngineTag = (text) => ENGINE_OPEN.test(text.trimStart());
const isMachineText = (text) => hasEngineTag(text) || text.trimStart().startsWith(NOTICE_LINE);
const isTurnName = (name) => NAMED$2.test(name);
function helperEntry(verb) {
  if (FAILED.test(verb))
    return SAID.helperFailed;
  if (STOPPED$1.test(verb))
    return SAID.helperStopped;
  return DONE$1.test(verb) ? SAID.helperDone : SAID.helperNews;
}
function jobEntry(verb, summary) {
  const code = summary.match(EXIT)?.[1];
  if (FAILED.test(verb) || code !== undefined && code !== "0")
    return SAID.jobFailed;
  return STOPPED$1.test(verb) ? SAID.jobStopped : SAID.jobDone;
}
function summaryName(summary, lang) {
  const helper = summary.match(HELPER$2);
  if (helper !== null)
    return say$1(helperEntry(helper[2]), lang, decoded(helper[1]));
  const job = summary.match(JOB);
  return job === null ? null : say$1(jobEntry(job[2], summary), lang, decoded(job[1]));
}
const HANDED$1 = /^\s*Background \(from the session that started this one\):[\s\S]*?\n\s*Task:[ \t]*\n/;
const REMINDER = /^\s*(<system-reminder>[\s\S]*?<\/system-reminder>\s*)+/;
const RELAYED = /^\s*(?:Another Claude session sent a message:\s*)?<cross-session-message from="[^\n]*(?:\n|$)/;
const RELAYED_ENDS = ["<artifact-content-authored-by-others", "</cross-session-message>"];
function relayedWords(text) {
  const opening = text.match(RELAYED)?.[0];
  if (opening === undefined)
    return null;
  const body = text.slice(opening.length);
  const end = Math.min(...RELAYED_ENDS.map((mark) => body.indexOf(mark)).filter((at) => at >= 0), body.length);
  return body.slice(0, end).trim();
}
function turnName(text, lang) {
  const unreminded = text.replace(REMINDER, "");
  const relayed = relayedWords(unreminded);
  const own = relayed ?? unreminded;
  if (own.trim() !== "" && !isMachineText(own))
    return own.replace(HANDED$1, "");
  if (relayed === null && !isMachineText(text))
    return text.replace(HANDED$1, "");
  const head = text.slice(0, SCAN_CHARS);
  const command = head.match(COMMAND$1);
  if (command !== null)
    return say$1(SAID.command, lang, `/${command[1]}`);
  const summary = head.match(SUMMARY)?.[1];
  const named = summary === undefined ? null : summaryName(summary.trim(), lang);
  return named ?? say$1(SAID.automatic, lang);
}

const LIST_TOOLS = { desk: "mcp__ccd_turn__update_plan", todo: "TodoWrite", create: "TaskCreate", update: "TaskUpdate", wrap: "mcp__ccd_turn__wrap_up" };
const LIST_TOOL_NAMES = Object.values(LIST_TOOLS);

LIST_TOOL_NAMES.map((name) => `"name":"${name}","input"`);
const CHAT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const chatLink = (id) => CHAT_ID.test(id) ? `claude://resume?session=${id}` : null;

const LETTERS$1 = {
  M: ["X...X", "XX.XX", "X.X.X", "X.X.X", "X...X", "X...X", "X...X"],
  O: [".XXX.", "X...X", "X...X", "X...X", "X...X", "X...X", ".XXX."],
  D: ["XXXX.", "X...X", "X...X", "X...X", "X...X", "X...X", "XXXX."],
  Z: ["XXXXX", "....X", "...X.", "..X..", ".X...", "X....", "XXXXX"],
  m: [".....", ".....", "XX.X.", "X.X.X", "X.X.X", "X.X.X", "X.X.X"],
  o: [".....", ".....", ".XXX.", "X...X", "X...X", "X...X", ".XXX."],
  d: ["....X", "....X", ".XXXX", "X...X", "X...X", "X...X", ".XXXX"],
  z: [".....", ".....", "XXXXX", "...X.", "..X..", ".X...", "XXXXX"]
};
const PIXEL_GLYPHS = {
  sparkle: ["X.....X", "X.X.X.X", ".XXXXX.", "XXXXXXX", ".X.X.X."],
  folder: ["XXX....", "XXXXXXX", "X.....X", "X.....X", "XXXXXXX"],
  list: ["X.XXXXX", ".......", "X.XXXXX", ".......", "X.XXX.."],
  bell: ["X.....X", ".X...X.", "..X.X..", "...X...", "...X...", "..XXX.."],
  check: [".....XX", "....XX.", "XX.XX..", ".XXX...", "..X...."],
  bookmark: ["XXXXX", "XXXXX", "XXXXX", "XX.XX", "X...X"],
  rewind: ["..X..X", ".XX.XX", "XXXXXX", ".XX.XX", "..X..X"],
  gauge: ["....X..", "..X.X..", "..X.X.X", "X.X.X.X", "X.X.X.X"],
  bolt: ["...XX", "..XX.", ".XXXX", "..XX.", ".XX.."],
  flag: ["...X...", "....X..", "XXXXXX.", "....X..", "...X..."],
  eye: ["..XXX..", ".X...X.", "X..X..X", ".X...X.", "..XXX.."],
  cube: ["XX.XX", "XX.XX", ".....", "XX.XX", "XX.XX"],
  layers: ["..XXXXX", ".......", ".XXXXX.", ".......", "XXXXX.."],
  star: ["...X...", "...X...", "XXXXXXX", "..XXX..", ".XX.XX."],
  search: [".XXX...", "X...X..", "X...X..", "X...X..", ".XXXX..", "....XX.", ".....XX"],
  pencil: [".....XX", "....XXX", "...XXX.", "..XXX..", ".XXX...", "XX.....", "X......"],
  terminal: ["X......", ".X.....", "..X....", ".X.....", "X..XXXX"],
  shield: ["XXXXXXX", "XXXXX.X", "X.XX.XX", "XX..XXX", ".XXXXX.", "..XXX..", "...X..."],
  branch: ["X....X.", "X....X.", "X....X.", "X...X..", "XXXX...", "X......", "X......"],
  trash: ["..XXX..", "XXXXXXX", ".......", ".X.X.X.", ".X.X.X.", ".X.X.X.", ".XXXXX."],
  globe: ["..XXX..", ".X.X.X.", "X..X..X", "XXXXXXX", "X..X..X", ".X.X.X.", "..XXX.."],
  clock: ["..XXX..", ".X...X.", "X..X..X", "X..XX.X", "X.....X", ".X...X.", "..XXX.."],
  plug: [".X.X.", ".X.X.", "XXXXX", "XXXXX", ".XXX.", "..X..", "..X.."],
  sliders: [".XX....", "XXXXXXX", ".XX....", ".......", "....XX.", "XXXXXXX", "....XX."]
};
const FALLBACK = PIXEL_GLYPHS.cube;
const ROUND = 0.22;
const num = (value) => String(Math.round(value * 100) / 100);
function rectsOf(grid, o, mark, index) {
  return grid.flatMap((row, r) => [...row].map((c, col) => c === mark ? `<rect x="${num(o.x + col * o.pitch)}" y="${num(o.y + r * o.pitch)}" width="${o.cell}" height="${o.cell}" rx="${num(o.cell * ROUND)}"${o.cellAttrs?.({ row: r, col, index, isTone: mark === "o" }) ?? ""}/>` : "")).join("");
}
function cells(grid, o, index = 0) {
  const main = `<g class="${o.className}">${rectsOf(grid, o, "X", index)}</g>`;
  const tone = o.toneClass === undefined ? "" : rectsOf(grid, o, "o", index);
  return tone === "" ? main : `<g class="${o.toneClass}">${tone}</g>${main}`;
}
function pixelGrid(grid, o) {
  const size = sizeOf$1(grid, o.pitch, o.cell);
  return cells(grid, { ...o, x: o.x + (o.box - size.width) / 2, y: o.y + (o.box - size.height) / 2 });
}
const sizeOf$1 = (grid, pitch, cell) => ({
  width: Math.max(...grid.map((row) => row.length)) * pitch - (pitch - cell),
  height: grid.length * pitch - (pitch - cell)
});
function pixelGlyph(name, o) {
  return pixelGrid(PIXEL_GLYPHS[name] ?? FALLBACK, o);
}
function pixelWord(word, o) {
  let x = o.x;
  const parts = [...word].map((letter, index) => {
    const grid = LETTERS$1[letter] ?? LETTERS$1[letter.toUpperCase()] ?? LETTERS$1.M;
    const svg = cells(grid, { ...o, x }, index);
    x += sizeOf$1(grid, o.pitch, o.cell).width + o.gap;
    return svg;
  });
  return { svg: parts.join(""), width: Math.max(0, x - o.gap - o.x) };
}

const HEX_RADIX$6 = 16;
const alphaOf$6 = (hex, alpha) => `rgba(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), HEX_RADIX$6)).join(",")},${alpha})`;
const ROLE_FG$3 = {
  read: ["#7FB6E8", "#23629C"],
  edit: ["#E58A5F", "#9C4423"],
  run: ["#B19CF3", "#6243C4"],
  search: ["#5CC8C2", "#10696E"],
  ok: ["#6FC593", "#1F6C42"],
  warn: ["#E9B949", "#7F5800"],
  danger: ["#F2727F", "#B32336"],
  plan: ["#E07BC0", "#A2317B"]
};
function paletteOf$4(isLight, inks) {
  const n = Object.fromEntries(Object.entries(inks.alphas).map(([key, alpha]) => [key, `rgba(${inks.base},${alpha})`]));
  const roles = Object.fromEntries(Object.entries(ROLE_FG$3).map(([name, pair]) => {
    const fg = pair[isLight ? 1 : 0];
    return [name, { fg, tint: alphaOf$6(fg, inks.tint), line: alphaOf$6(fg, inks.line) }];
  }));
  return { ...n, roles };
}
const DARK$5 = paletteOf$4(false, {
  base: "255,255,255",
  tint: 0.16,
  line: 0.36,
  alphas: { sheet: 0, card: 0.05, inset: 0.05, line: 0.14, strong: 0.24, track: 0.1, hi: 0.92, mid: 0.72, lo: 0.52 }
});
const LIGHT$5 = paletteOf$4(true, {
  base: "0,0,0",
  tint: 0.1,
  line: 0.32,
  alphas: { sheet: 0, card: 0.04, inset: 0.04, line: 0.14, strong: 0.22, track: 0.08, hi: 0.9, mid: 0.68, lo: 0.56 }
});
const MOTION_CSS = ".breathe{animation:breathe 1.8s steps(9,end) infinite}@keyframes breathe{50%{opacity:.45}}";
const REDUCED$2 = "@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}";
const SCHEME$4 = { light: "light", dark: "dark", auto: "light dark" };
function themeOf(value) {
  const name = String(value ?? "").toLowerCase();
  if (name.includes("light"))
    return "light";
  return name.includes("dark") ? "dark" : "auto";
}

const MARK$3 = { cell: 2, pitch: 2.4, gap: 4 };
const MARK_ROWS = 7;
const MARK_PAD = 2;
const ICON$2 = { box: 16, cell: 2, pitch: 2.5 };
const ICON_PAD = 2;
const ICON_PX = ICON$2.box + ICON_PAD * 2;
const NAME_PX$1 = 28;
function inkDoc(o) {
  const cls = `.fg-${o.ink}`;
  const dark = `{fill:${DARK$5.roles[o.ink].fg}}`;
  const css = `:root{color-scheme:${SCHEME$4[o.theme]}}${cls}{fill:${LIGHT$5.roles[o.ink].fg}}svg.t-dark ${cls}${dark}@media (prefers-color-scheme: dark){svg.t-auto ${cls}${dark}}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="t-${o.theme}" width="${o.width}" height="${o.height}" viewBox="0 0 ${o.width} ${o.height}"><style>${css}${MOTION_CSS}${REDUCED$2}</style>${o.body}</svg>`;
}
function hubMarkSvg(theme) {
  const height = Math.round(MARK_ROWS * MARK$3.pitch + MARK_PAD * 2);
  const mark = pixelWord("modz", { x: MARK_PAD, y: MARK_PAD, ...MARK$3, className: "fg-edit" });
  const width = Math.ceil(mark.width + MARK_PAD * 2);
  return { source: inkDoc({ width, height, theme, ink: "edit", body: mark.svg }), alt: "modz", width, height };
}
const BAR$3 = { width: 240, height: 6, under: 4, gap: 3, pieces: 16, radius: 3, now: 0.45, rest: 0.16 };
function progressSvg(progress, theme) {
  const { width, height, gap, pieces, radius } = BAR$3;
  const { done, total } = progress;
  const rect = (x, w, opacity) => `<rect x="${x.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="${height}" rx="${radius}" class="fg-plan" opacity="${opacity}"/>`;
  const piece = (width + gap) / total;
  const body = total <= pieces ? Array.from({ length: total }, (_, i) => rect(i * piece, piece - gap, i < done ? 1 : i === done ? BAR$3.now : BAR$3.rest)).join("") : rect(0, width, BAR$3.rest) + rect(0, Math.max(height, width * done / total), 1);
  return { source: inkDoc({ width, height: height + BAR$3.under, theme, ink: "plan", body }), alt: `${done}/${total}`, width, height: height + BAR$3.under };
}
const METER = { width: 96, height: 6, radius: 3, rest: 0.18, least: 3, box: 20 };
const METER_INK = { idle: "ok", warn: "warn", bad: "danger" };
function meterSvg(meter, theme) {
  const { width, height, radius, box } = METER;
  const ink = METER_INK[meter.tone];
  const y = (box - height) / 2;
  const rect = (w, opacity) => `<rect x="0" y="${y}" width="${w.toFixed(1)}" height="${height}" rx="${radius}" class="fg-${ink}" opacity="${opacity}"/>`;
  const full = meter.left === 0 ? "" : rect(Math.max(METER.least, width * meter.left / 100), 1);
  return { source: inkDoc({ width, height: box, theme, ink, body: rect(width, METER.rest) + full }), alt: "", width, height: box };
}
const ALARM = { warn: "warn", bad: "danger" };
function glyphInk(role, card) {
  const hasNews = card !== null && (card.detail !== "" || card.live !== undefined);
  const alarm = hasNews ? ALARM[card.tone] : undefined;
  return { ink: alarm ?? role, isLive: alarm === undefined && hasNews && card.tone === "live" };
}
const TILE$1 = { radius: 4, opacity: 0.16 };
function hubIconSvg(spec) {
  const { ink, isLive } = glyphInk(spec.role, spec.card);
  const top = (NAME_PX$1 - ICON$2.box) / 2;
  const tile = `<rect x="${ICON_PAD}" y="${top}" width="${ICON$2.box}" height="${ICON$2.box}" rx="${TILE$1.radius}" class="fg-${ink}" opacity="${TILE$1.opacity}"/>`;
  const body = tile + pixelGlyph(spec.icon, { x: ICON_PAD, y: top, ...ICON$2, className: isLive ? `fg-${ink} breathe` : `fg-${ink}` });
  return { source: inkDoc({ width: ICON_PX, height: NAME_PX$1, theme: spec.theme, ink, body }), alt: "", width: ICON_PX, height: NAME_PX$1 };
}

const FILL = /<rect\b[^>]*\bdata-m-fill\b[^>]*>/g;
const DONE = /<path\b[^>]*\bdata-m-done\b[^>]*>/g;
const WIDTH$4 = /\swidth="([\d.]+)"/;
const CLASS = /\sclass="([^"]*)"/;
const STYLE = /\sstyle="([^"]*)"/;
const MIN_RATIO_STEP = 0.02;
const RATIO_DIGITS = 3;
const widthOf$2 = (tag) => Number(WIDTH$4.exec(tag)?.[1] ?? 0);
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
    const from = was === undefined ? 0 : widthOf$2(was);
    const to = widthOf$2(tag);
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
const INK$2 = (cls) => `.${cls}{fill:#fff}@media (prefers-color-scheme: light){.${cls}{fill:#000}}`;
const RULES = {
  "m-in": `.m-in{animation:m-in .2s ${EASE} both}@keyframes m-in{from{opacity:0;transform:translateY(4px)}}`,
  "m-fade": `.m-fade{animation:m-fade .5s ${EASE} both}@keyframes m-fade{from{opacity:0}}`,
  "m-grow": `.m-grow{transform-box:fill-box;transform-origin:left center;animation:m-grow .7s ${EASE} both}@keyframes m-grow{from{transform:scaleX(0)}}`,
  "m-px": `.m-px{transform-box:fill-box;transform-origin:center;animation:m-px .34s ${EASE} both}@keyframes m-px{from{opacity:0;transform:translateY(-10px) scale(.6)}}`,
  "m-pop": `.m-pop{transform-box:fill-box;transform-origin:center;animation:m-pop .32s ${EASE}}@keyframes m-pop{40%{transform:scale(1.14)}}`,
  "m-flash": `${INK$2("m-flash")}.m-flash{opacity:0;animation:m-flash 1.6s ease-out both}@keyframes m-flash{from{opacity:.14}to{opacity:0}}`,
  "m-from": `.m-from{transform-box:fill-box;transform-origin:left center;animation:m-from .32s ${EASE} both}@keyframes m-from{from{transform:scaleX(var(--m-from))}}`,
  "m-draw": `.m-draw{stroke-dasharray:1;animation:m-draw .32s ${EASE} .12s both}@keyframes m-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}`,
  "m-breathe": ".m-breathe{animation:m-breathe 1.8s steps(9,end) infinite}@keyframes m-breathe{50%{opacity:.4}}",
  "m-ring": ".m-ring{transform-box:fill-box;transform-origin:center;animation:m-ring 1.8s steps(18,end) infinite}@keyframes m-ring{from{opacity:.55;transform:scale(1)}to{opacity:0;transform:scale(2.8)}}",
  "m-scan": `.m-scan{animation:m-scan 1.6s steps(4,end) infinite}@keyframes m-scan{0%{opacity:0}20%,70%{opacity:1}to{opacity:0;transform:translateY(var(--m-scan,8px))}}`,
  "m-write": `.m-write{stroke-dasharray:1;animation:m-write 1.4s steps(8,end) infinite}@keyframes m-write{from{stroke-dashoffset:1}60%,to{stroke-dashoffset:0}}`,
  "m-caret": ".m-caret{animation:m-caret 1s steps(1) infinite}@keyframes m-caret{50%{opacity:0}}",
  "m-sweep": ".m-sweep{transform-box:fill-box;transform-origin:center;animation:m-sweep 1.6s steps(5,end) infinite}@keyframes m-sweep{25%{transform:rotate(-14deg)}75%{transform:rotate(14deg)}}",
  "m-ticks": `.m-ticks>*{animation:m-ticks 1.8s steps(3,end) infinite}.m-ticks>:nth-child(2){animation-delay:.288s}.m-ticks>:nth-child(3){animation-delay:.576s}@keyframes m-ticks{0%,8%{opacity:0;transform:translateY(2px)}24%,84%{opacity:1;transform:none}to{opacity:0}}`,
  "m-wash": `${INK$2("m-wash")}.m-wash{opacity:0;transition:opacity .12s ${EASE}}svg:hover .m-wash{opacity:.06}`,
  "m-tile": `.m-tile{transform-box:fill-box;transform-origin:center;transition:transform .12s ${EASE}}svg:hover .m-tile{transform:translateY(-1px) scale(1.06)}`
};
const REDUCED$1 = "@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}";
function motionRules(body) {
  const isNew = (name) => !body.includes(`@keyframes ${name}{`) && !body.includes(`.${name}{`);
  return Object.keys(RULES).filter((name) => new RegExp(`\\b${name}\\b`).test(body) && isNew(name)).map((name) => RULES[name]).join("");
}
function motionCss(body) {
  const rules = motionRules(body);
  return rules === "" ? "" : `${rules}${REDUCED$1}`;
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

const TAG_WIDTH = /^[\s\S]*?<svg\b[^>]*?\swidth="([\d.]+)"/;
const SVG = /^([\s\S]*?<svg\b[^>]*>)([\s\S]*)(<\/svg>\s*)$/;
const SCHEME$3 = "<style>:root{color-scheme:light dark}</style>";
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
  const scheme = SAYS_SCHEME.test(inner) ? "" : SCHEME$3;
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

const isFirstRun = (view) => !view.isEditing && view.hidden.length === 0 && view.rows.every((row) => row.entry.pane === MODS_PANE || SIDE_PANES.includes(row.entry.pane));
function starterWelcome(ui, view, starter) {
  const { Box, Button, Text } = ui;
  const words = hubWords().starter;
  const isTerminal = view.surface === "terminal";
  return h(Box, {
    key: "first-run",
    flexDirection: "column",
    rowGap: 1
  }, h(Text, {
    key: "first-run-title",
    bold: true
  }, words.title), h(Text, {
    key: "first-run-line"
  }, words.line), h(Text, {
    key: "first-run-how"
  }, isTerminal ? words.terminal : words.desktop), h(Text, {
    key: "first-run-command",
    dimColor: true
  }, isTerminal ? starter.command : starter.shell), h(Box, {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 1,
    alignItems: "center"
  }, h(Button, {
    key: "copy-starter",
    label: words.copy,
    variant: "primary",
    onPress: (press) => view.actions.onCopy(copyLine(starter, view.surface), press)
  }), h(Button, {
    key: "add-mods",
    label: words.oneByOne,
    plain: true,
    dimColor: true,
    onPress: () => view.actions.onOpen(MODS_PANE)
  })));
}
function firstRun(ui, view) {
  const { Box, Button, Text } = ui;
  if (!isFirstRun(view))
    return null;
  if (view.starter !== null)
    return starterWelcome(ui, view, view.starter);
  const words = hubWords();
  return h(Box, {
    key: "first-run",
    flexDirection: "column",
    rowGap: 1
  }, h(Text, null, words.firstRun), h(Box, {
    flexDirection: "row"
  }, h(Button, {
    key: "add-mods",
    label: words.addMods,
    variant: "primary",
    onPress: () => view.actions.onOpen(MODS_PANE)
  })));
}

const FILES_MAX$1 = 4;
const RESULT_MAX = 110;
const FILE_WORD = /(?:~|\.{1,2})?\/?[\w@.-]+(?:\/[\w@.-]+)*\.(?:tsx?|jsx?|mjs|cjs|json|md|py|sh|html|css|ya?ml|toml|swift|dart|cs|go|rs|txt|svg|png)\b/g;
const WEB_ADDRESS = /\b[a-z][\w+.-]*:\/\/\S+/gi;
const LEADING_CD = /^\s*cd\s+("([^"]+)"|'([^']+)'|(\/\S+))/;
const fieldsOf$2 = (value) => typeof value === "object" && value !== null ? value : {};
function folderOf(command) {
  const moved = LEADING_CD.exec(command);
  const folder = moved?.[2] ?? moved?.[3] ?? moved?.[4];
  return folder?.startsWith("/") === true ? folder.replace(/[;&]+$/, "").replace(/\/$/, "") : undefined;
}
function commandFiles(input) {
  const command = fieldsOf$2(input).command;
  if (typeof command !== "string")
    return [];
  const folder = folderOf(command);
  const files = (command.replace(WEB_ADDRESS, " ").match(FILE_WORD) ?? []).flatMap((word) => {
    const path = word.startsWith("/") ? word : folder === undefined || word.startsWith("~") ? undefined : `${folder}/${word.replace(/^\.\//, "")}`;
    return path === undefined ? [] : [{ name: path.split("/").at(-1) ?? path, path }];
  });
  return files.filter((file, i) => files.findIndex((other) => other.path === file.path) === i).slice(0, FILES_MAX$1);
}
function outputText(output) {
  if (typeof output === "string")
    return output;
  if (Array.isArray(output))
    return output.map(outputText).join(`
`);
  const fields = fieldsOf$2(output);
  return ["stdout", "stderr", "text", "content", "output", "result"].map((key) => fields[key] === undefined ? "" : outputText(fields[key])).filter(Boolean).join(`
`);
}
const WORDS$b = {
  en: { none: "found nothing", more: (n) => `(+${n} more ${n === 1 ? "line" : "lines"})` },
  tr: { none: "hiçbir şey bulamadı", more: (n) => `(+${n} satır daha)` }
};
function resultLine(call, lang, opts = {}) {
  const isSearch = call.tool === "Grep" || call.tool === "Glob";
  if (call.tool !== "Bash" && !isSearch || call.output === undefined)
    return "";
  const words = WORDS$b[lang === "tr" ? "tr" : "en"];
  const lines = outputText(call.output).split(`
`).map((line) => line.trim()).filter((line) => line !== "");
  const first = lines[0];
  if (first === undefined)
    return isSearch ? `→ ${words.none}` : "";
  const shown = opts.isWhole !== true && first.length > RESULT_MAX ? `${first.slice(0, RESULT_MAX - 1)}…` : first;
  return `→ ${shown}${lines.length > 1 ? ` ${words.more(lines.length - 1)}` : ""}`;
}

const CELLS$1 = 76;
const MORE$1 = {
  en: (n) => `… +${n} more ${n === 1 ? "line" : "lines"}`,
  tr: (n) => `… +${n} satır daha`
};
const moreLines = (n, lang) => MORE$1[lang === "tr" ? "tr" : "en"](n);
const fieldsOf$1 = (value) => typeof value === "object" && value !== null ? value : {};
const textOf$3 = (value) => typeof value === "string" ? value : "";
const linesOf$1 = (text) => text === "" ? [] : text.replace(/\r/g, "").replace(/\t/g, "  ").split(`
`);
const outputOf = (output) => output === undefined ? "" : outputText(output);
const cut$1 = (text, width = CELLS$1) => [...text].length > width ? `${[...text].slice(0, width - 1).join("").trimEnd()}…` : text;
function wrapped$1(line, max, width = CELLS$1) {
  const rows = [];
  let row = "";
  for (const word of line.split(" ")) {
    const next = row === "" ? word : `${row} ${word}`;
    if ([...next].length <= width || row === "")
      row = next;
    else {
      rows.push(row);
      row = word;
    }
  }
  rows.push(row);
  const kept = rows.slice(0, max).map((one) => cut$1(one, width));
  if (rows.length > max)
    kept[max - 1] = `${[...kept[max - 1] ?? ""].slice(0, width - 1).join("")}…`;
  return kept;
}
function ends(lines, keep, lang) {
  if (lines.length <= keep.head + keep.tail + 1)
    return [...lines];
  const hidden = lines.length - keep.head - keep.tail;
  return [...lines.slice(0, keep.head), { text: moreLines(hidden, lang), tone: "quiet" }, ...lines.slice(-keep.tail)];
}

const CHAT_NAME_MAX = 28;
function waitingChat(ui, view) {
  const { Box, Button } = ui;
  const row = view.village?.rows.find((each) => each.isWaiting && each.id !== undefined && chatLink(each.id) !== null);
  const link = row?.id === undefined ? null : chatLink(row.id);
  if (row === undefined || link === null)
    return null;
  return h(Box, {
    key: "lead-chat",
    flexDirection: "row",
    paddingTop: 1,
    paddingBottom: view.lead.progress === null ? 0 : 1
  }, h(Button, {
    key: "open-waiting-chat",
    label: hubWords().lead.openChat(cut$1(row.title, CHAT_NAME_MAX)),
    variant: "secondary",
    onPress: () => view.actions.onOpenChat(link)
  }));
}
function leadArea(ui, view) {
  const { Box, Button, Svg, Text } = ui;
  if (view.isEditing || isFirstRun(view))
    return null;
  const { title, line, isAlarm, isLineAlarm, progress, canCarryOn } = view.lead;
  const words = hubWords().lead;
  const bar = progress === null ? null : progressSvg(progress, view.theme);
  return h(Box, {
    key: "lead",
    flexDirection: "column"
  }, h(Text, {
    key: "lead-title",
    size: "heading",
    weight: "semibold",
    color: isAlarm ? "warning" : undefined
  }, title), line === "" ? null : h(Text, {
    key: "lead-line",
    dimColor: !isLineAlarm,
    color: isLineAlarm ? "warning" : undefined
  }, line), isLineAlarm ? waitingChat(ui, view) : null, progress === null || bar === null ? null : h(Box, {
    key: "lead-plan",
    flexDirection: "column",
    paddingTop: 1
  }, h(Svg, {
    key: "lead-bar",
    source: bar.source,
    alt: bar.alt,
    width: bar.width,
    height: bar.height
  }), h(Text, {
    key: "lead-steps"
  }, words.steps(progress.done, progress.total))), canCarryOn ? h(Box, {
    key: "lead-carry-on",
    flexDirection: "row",
    paddingTop: 1
  }, h(Button, {
    key: "carry-on",
    label: words.carryOn,
    variant: view.isIntroDue ? "secondary" : "primary",
    onPress: () => view.actions.onAsk(words.carryOnText)
  })) : null);
}
const UNDO_PANE$1 = "checkpoints";
const LOOK_PANE = "skins";
function introCard(ui, view) {
  const { Box, Button, Text } = ui;
  if (!view.isIntroDue || view.isEditing || isFirstRun(view))
    return null;
  const words = hubWords().intro;
  const has = (pane) => view.rows.some((row) => row.entry.pane === pane);
  const canPickView = has(LOOK_PANE) && !view.village;
  const lines = [...words.lines, ...has(UNDO_PANE$1) ? [words.undo] : [], ...canPickView ? [words.view] : []];
  return h(Box, {
    key: "intro",
    flexDirection: "column",
    rowGap: 1,
    borderStyle: "round",
    borderColor: "subtle",
    paddingX: 2,
    paddingY: 1
  }, h(Text, {
    key: "intro-title",
    bold: true
  }, words.title), lines.map((line, i) => h(Text, {
    key: `intro-${i}`
  }, line)), h(Box, {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 1
  }, canPickView ? h(Button, {
    key: "intro-view",
    label: words.pickView,
    variant: "primary",
    onPress: () => view.actions.onOpen(LOOK_PANE)
  }) : null, h(Button, {
    key: "intro-done",
    label: words.done,
    variant: "secondary",
    onPress: () => view.actions.onIntroSeen()
  })));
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
const noteOf$3 = (why) => pick$4(NOTES)[why];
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
    return { ok: false, why: "refused", note: noteOf$3("refused") };
  return { argv: plan.argv, init: { timeoutMs: OPEN_MS }, ..."isShownOnly" in plan ? { isShownOnly: true } : {} };
}
async function openPath(io, req) {
  const cmd = await openArgv(io, req);
  if ("ok" in cmd)
    return cmd;
  try {
    const run = await io.run(cmd.argv, cmd.init);
    if (run.exitCode === 0)
      return cmd.isShownOnly ? { ok: false, why: "shown", note: noteOf$3("shown") } : { ok: true };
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

const ROLES$5 = ["read", "edit", "run", "search", "ok", "warn", "danger", "plan"];
const DARK_ALPHA = { sheet: 0, card: 0.05, inset: 0.05, line: 0.14, lineStrong: 0.24, track: 0.1, hi: 0.92, mid: 0.72, lo: 0.52, tint: 0.16, roleLine: 0.36 };
const LIGHT_ALPHA = { sheet: 0, card: 0.04, inset: 0.04, line: 0.14, lineStrong: 0.22, track: 0.08, hi: 0.9, mid: 0.68, lo: 0.56, tint: 0.1, roleLine: 0.32 };
const HEX_RADIX$5 = 16;
function alphaOf$5(hex, alpha) {
  const channels = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), HEX_RADIX$5));
  return `rgba(${channels.join(",")},${alpha})`;
}
const ROLE_FG$2 = {
  read: ["#7FB6E8", "#23629C"],
  edit: ["#E58A5F", "#9C4423"],
  run: ["#B19CF3", "#6243C4"],
  search: ["#5CC8C2", "#10696E"],
  ok: ["#6FC593", "#1F6C42"],
  warn: ["#E9B949", "#7F5800"],
  danger: ["#F2727F", "#B32336"],
  plan: ["#E07BC0", "#A2317B"]
};
function paletteOf$3(isLight) {
  const a = isLight ? LIGHT_ALPHA : DARK_ALPHA;
  const ink = (alpha) => isLight ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha})`;
  const roles = Object.fromEntries(ROLES$5.map((name) => {
    const fg = ROLE_FG$2[name][isLight ? 1 : 0];
    return [name, { fg, tint: alphaOf$5(fg, a.tint), line: alphaOf$5(fg, a.roleLine) }];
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
const DARK$4 = paletteOf$3(false);
const LIGHT$4 = paletteOf$3(true);
const palette$1 = (isLight) => DARK$4;
const OWN_BADGES = {
  doc: { dark: { fg: "#B8AADA", tint: alphaOf$5("#B8AADA", DARK_ALPHA.tint) }, light: { fg: "#5A4691", tint: alphaOf$5("#5A4691", LIGHT_ALPHA.tint) } },
  misc: { dark: { fg: DARK$4.mid, tint: DARK$4.track }, light: { fg: LIGHT$4.mid, tint: LIGHT$4.track } }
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
  const p = palette$1();
  const vars = {};
  const { roles, ...neutrals } = p;
  for (const [name, hex] of Object.entries(neutrals))
    vars[kebab(name)] = hex;
  for (const name of ROLES$5) {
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
const partsOf$1 = (name) => name.split(/[_.-]+/).flatMap((part) => part.split(/(?<=[a-z0-9])(?=[A-Z])/)).map((part) => part.toLowerCase()).filter(Boolean);
function isKeyName(name) {
  const parts = partsOf$1(name);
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
  return /^[\d_.]+$/.test(value) && !KEY_WORDS.has(partsOf$1(name).at(-1) ?? "");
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
const DAY_MS$2 = 86400000;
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
function sizeText$1(bytes) {
  const dec = pick$4({ en: ".", tr: "," });
  const one = (n) => n < 10 ? n.toFixed(1).replace(".", dec) : String(Math.round(n));
  if (bytes < KIB)
    return `${bytes} B`;
  return bytes < MIB ? `${one(bytes / KIB)} KB` : `${one(bytes / MIB)} MB`;
}
function ageText(mtimeMs, now) {
  const days = Math.floor((now - mtimeMs) / DAY_MS$2);
  if (days < 1)
    return pick$4({ en: "changed today", tr: "bugün değişti" });
  if (days === 1)
    return pick$4({ en: "changed yesterday", tr: "dün değişti" });
  if (days < MONTH_DAYS * 2)
    return pick$4({ en: `changed ${days} days ago`, tr: `${days} gün önce değişti` });
  const months = Math.floor(days / MONTH_DAYS);
  if (days < YEAR_DAYS)
    return pick$4({ en: `changed ${months} months ago`, tr: `${months} ay önce değişti` });
  const years = Math.floor(days / YEAR_DAYS);
  return pick$4({ en: `changed ${years === 1 ? "a year" : `${years} years`} ago`, tr: `${years} yıl önce değişti` });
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
function peekCard$1(peek, now) {
  const label = fileType(peek.path).label;
  const kind = peek.state === "folder" ? pick$4(KIND_WORDS.folder) : `${label} ${pick$4(KIND_WORDS[peek.state])}`;
  const pixels = peek.pixels ? `${peek.pixels.width}×${peek.pixels.height}` : "";
  const facts = [kind, pixels, peek.size === undefined || peek.state === "folder" ? "" : sizeText$1(peek.size), peek.mtimeMs === undefined ? "" : ageText(peek.mtimeMs, now)];
  return { path: shortMiddle(peek.path), facts: peek.state === "missing" ? "" : facts.filter(Boolean).join(" · "), note: noteOf$2(peek), lines: peek.state === "text" ? peek.lines ?? [] : [] };
}
function noteOf$2(peek) {
  if (peek.state === "missing")
    return pick$4({ en: "This file is no longer there.", tr: "Bu dosya artık yok." });
  if (peek.state === "secret")
    return pick$4({ en: "May hold secrets, no preview.", tr: "Gizli olabilir, önizleme yok." });
  if (peek.state === "binary")
    return pick$4({ en: "Not text: press to open it.", tr: "Metin değil: açmak için bas." });
  if (peek.state === "text" && (peek.lines ?? []).length === 0)
    return pick$4({ en: "Empty.", tr: "Boş." });
  return null;
}
const isPreviewOff = (value) => typeof value === "string" && /^(off|0|no|false)$/i.test(value.trim());

const SCRATCHPAD = /^(\/private)?\/tmp\/claude-[^/]+\/s\/[^/]+\/scratchpad(\/|$)/;
const LEARNED_KEY = "__modzSessionFolders";
const holder = globalThis;
const learned = holder[LEARNED_KEY] ??= { real: new Map, added: new Set };
const keyOf$1 = (dir) => absoluteOf$1(dir, "/") ?? dir;
const learnRealFolder = (cwd, real) => void learned.real.set(keyOf$1(cwd), real);
const learnAddedFolder = (dir) => void learned.added.add(dir);
const isUnder = (path, dir) => dir !== "/" && isInside$2(path, dir);
function fileSide(path, at) {
  const cwd = absoluteOf$1(at.cwd, "/") ?? "";
  const whole = absoluteOf$1(path, cwd);
  if (whole === null || cwd === "/" || cwd === "")
    return "outside";
  const roots = [cwd, learned.real.get(cwd) ?? cwd, ...learned.added];
  const isIn = (p) => SCRATCHPAD.test(p) || roots.some((root) => isUnder(p, root));
  const real = at.realPath === undefined ? whole : absoluteOf$1(at.realPath, cwd);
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
  const card = peekCard$1(peek, at.now);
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
const baseName$2 = (path) => path.replace(/\/+$/, "").split("/").pop() || path;
const FOOT = {
  en: { claude: "Opens in Claude", app: (app) => `Opens with ${app}` },
  tr: { claude: "Claude’da açılır", app: (app) => `${app} ile açılır` }
};
function footOf(path, at) {
  if (at.isInside)
    return pick$4(FOOT).claude;
  const app = opensWith(path, at.editor);
  return app === null ? undefined : pick$4(FOOT).app(app);
}
function fileRef(ui, o) {
  const { Box, Markdown } = ui;
  const isInside = fileSide(o.path, { cwd: o.cwd, ...o.peek?.realPath ? { realPath: o.peek.realPath } : {} }) === "inside";
  const text = fileLink(o.label ?? baseName$2(o.path), o.path);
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

const WATCH_PANES = ["replay", "files"];
const UNDO_PANE = "checkpoints";
function fileLine(ui, path, refs) {
  const peek = refs.peeks[path];
  return fileRef(ui, { path, key: `recent-file-${path}`, cwd: refs.cwd, now: refs.now, isCardless: refs.isCardless, onOpen: () => refs.open(path), ...refs.editor ? { editor: refs.editor } : {}, ...peek ? { peek } : {} });
}
function recentArea(ui, view) {
  const { Box, Button, Text } = ui;
  const { recent, files } = view;
  if (!recent || view.isEditing)
    return null;
  const words = hubWords().recent;
  const has = (pane) => view.rows.some((row) => row.entry.pane === pane);
  const watch = WATCH_PANES.find(has);
  const hasFiles = recent.files.length > 0;
  return h(Box, {
    key: "recent",
    flexDirection: "column",
    rowGap: 1
  }, h(Box, {
    flexDirection: "column"
  }, h(Text, {
    key: "eyebrow-recent",
    bold: true,
    dimColor: true
  }, words.title), h(Text, {
    key: "recent-ask",
    maxLines: 3
  }, recent.ask)), hasFiles ? h(Box, {
    key: "recent-files",
    flexDirection: "column"
  }, h(Text, {
    dimColor: true
  }, words.changed(recent.files.length + recent.more)), files ? recent.files.map((path) => fileLine(ui, path, files)) : null, recent.more > 0 ? h(Text, {
    dimColor: true
  }, words.moreFiles(recent.more)) : null) : null, hasFiles && (watch !== undefined || has(UNDO_PANE)) ? h(Box, {
    key: "recent-acts",
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 1
  }, watch === undefined ? null : h(Button, {
    key: "recent-watch",
    label: words.watch,
    variant: "secondary",
    onPress: () => view.actions.onOpen(watch)
  }), has(UNDO_PANE) ? h(Button, {
    key: "recent-undo",
    label: words.undo,
    variant: "secondary",
    onPress: () => view.actions.onUndoLast(recent.askedAt)
  }) : null) : null);
}

const TONE_COLOR = { bad: "error", warn: "warning" };
const METER_CELLS = 9;
const METER_COLUMNS = 36;
function valueText$1(ui, opts) {
  const { Text } = ui;
  const color = TONE_COLOR[opts.tone];
  if (color === undefined && opts.isQuiet)
    return h(Text, {
      key: opts.key,
      dimColor: true
    }, opts.text);
  return color === undefined ? h(Text, {
    key: opts.key
  }, opts.text) : h(Text, {
    key: opts.key,
    color
  }, opts.text);
}
function nameLine$2(ui, view, row) {
  const { Box, Button, Text } = ui;
  const { pane, title, badge } = row.entry;
  const name = view.isEditing ? h(Text, {
    bold: true
  }, title) : h(Button, {
    key: `open-${pane}`,
    label: title,
    plain: true,
    onPress: () => view.actions.onOpen(pane)
  });
  return h(Box, {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 1,
    alignItems: "center"
  }, name, badge === null ? null : h(Text, {
    dimColor: true
  }, badge.toLocaleLowerCase()));
}
const NAME_INSET = 1;
function rowBox(ui, view, opts) {
  const { Box, Svg } = ui;
  const { row } = opts;
  const pane = row.entry.pane;
  const icon = hubIconSvg({ icon: row.entry.icon, role: row.entry.role, card: row.card, theme: view.theme });
  return h(Box, {
    key: `row-${pane}`,
    flexDirection: "row",
    columnGap: 1,
    alignItems: "flex-start"
  }, h(Svg, {
    key: `icon-${pane}`,
    source: icon.source,
    alt: icon.alt,
    width: icon.width,
    height: icon.height
  }), h(Box, {
    flexDirection: "column",
    flexGrow: 1,
    flexShrink: 1
  }, nameLine$2(ui, view, row), h(Box, {
    key: `under-${pane}`,
    flexDirection: "column",
    paddingLeft: view.isEditing ? 0 : NAME_INSET
  }, opts.under)), opts.controls ?? null);
}
function listedRow(ui, view, opts) {
  const { Text } = ui;
  const { row } = opts;
  const pane = row.entry.pane;
  const card = row.card;
  const hasNews = card !== null && card.detail !== "" && card.detail !== row.entry.hint;
  const value = hasNews ? valueText$1(ui, { key: `value-${pane}`, tone: card.tone, text: card.detail }) : null;
  const hint = value !== null || row.entry.hint === "" ? null : h(Text, {
    key: `hint-${pane}`,
    dimColor: true
  }, row.entry.hint);
  const controls = view.isEditing ? rowControls(ui, view, opts) : undefined;
  return rowBox(ui, view, { row, under: [hint, value], controls });
}
const LINE_SPARE = 5;
function shortRow(ui, view, row) {
  const { Box, Svg, Text } = ui;
  const { pane, title, hint } = row.entry;
  const card = row.card;
  const value = card === null || card.detail === hint ? "" : card.detail;
  if (title.length + value.length > view.columns - LINE_SPARE)
    return rowBox(ui, view, { row, under: [valueText$1(ui, { key: `value-${pane}`, tone: card?.tone ?? "idle", text: value, isQuiet: true })] });
  const icon = hubIconSvg({ icon: row.entry.icon, role: row.entry.role, card, theme: view.theme });
  return h(Box, {
    key: `row-${pane}`,
    flexDirection: "row",
    columnGap: 1,
    alignItems: "center"
  }, h(Svg, {
    key: `icon-${pane}`,
    source: icon.source,
    alt: icon.alt,
    width: icon.width,
    height: icon.height
  }), nameLine$2(ui, view, row), h(Box, {
    flexGrow: 1
  }), value === "" ? null : h(Text, {
    key: `value-${pane}`,
    dimColor: true,
    maxLines: 1
  }, value));
}
function askLines(ui, view, row) {
  const { Box, Button, Text } = ui;
  const { pane } = row.entry;
  const ask = row.card?.ask;
  if (ask === undefined || view.isWorking)
    return [];
  if (ask.isBusy)
    return [h(Text, {
      key: `ask-busy-${pane}`,
      dimColor: true
    }, ask.label)];
  const press = () => ask.text === undefined ? view.actions.onAct(pane, ask.act ?? "") : view.actions.onAsk(ask.text);
  return [
    ask.note === undefined ? null : h(Box, {
      key: `ask-note-${pane}`,
      paddingTop: 1
    }, h(Text, null, ask.note)),
    h(Box, {
      key: `ask-row-${pane}`,
      flexDirection: "row",
      paddingTop: 1
    }, h(Button, {
      key: `ask-${pane}`,
      label: ask.label,
      variant: "secondary",
      onPress: press
    }))
  ];
}
const meteredRow = (view) => view.isEditing ? null : view.rows.find((row) => row.card?.meters !== undefined && !nowRows(view).some((item) => item.row.entry.pane === row.entry.pane)) ?? null;
function meterArea(ui, view) {
  const { Box, Svg, Text } = ui;
  const row = meteredRow(view);
  if (row === null)
    return null;
  const hasBars = view.columns >= METER_COLUMNS;
  const meters = (row.card?.meters ?? []).map((meter, i) => {
    const bar = meterSvg(meter, view.theme);
    return h(Box, {
      key: `meter-${i}`,
      flexDirection: "row",
      columnGap: 1,
      alignItems: "center"
    }, h(Text, {
      dimColor: true
    }, meter.label), h(Box, {
      flexGrow: 1
    }), hasBars ? h(Svg, {
      key: `meter-bar-${i}`,
      source: bar.source,
      alt: bar.alt,
      width: bar.width,
      height: bar.height
    }) : null, h(Box, {
      width: METER_CELLS,
      flexShrink: 0,
      flexDirection: "row",
      justifyContent: "flex-end"
    }, h(Text, {
      color: TONE_COLOR[meter.tone]
    }, hubWords().left(meter.left))));
  });
  return h(Box, {
    key: "meters",
    flexDirection: "column"
  }, rowBox(ui, view, { row, under: [...meters, ...askLines(ui, view, row)] }));
}
function lineText(ui, opts) {
  const { Text } = ui;
  const { line } = opts;
  return h(Text, {
    key: opts.key
  }, line.label, line.value === "" ? "" : h(Text, {
    dimColor: true
  }, ` · ${line.value}`));
}
function nowRow(ui, view, item) {
  const { Text } = ui;
  const { row } = item;
  const pane = row.entry.pane;
  const card = row.card;
  const isToldAbove = card !== null && card.progress !== undefined && !item.needsYou && item.lines.length > 0;
  const value = card === null || card.detail === "" || isToldAbove ? null : valueText$1(ui, { key: `value-${pane}`, tone: card.tone, text: card.detail });
  const lines = item.lines.map((line, i) => lineText(ui, { key: `now-${pane}-${i}`, line }));
  const more = item.more > 0 ? [h(Text, {
    key: `now-${pane}-more`,
    dimColor: true
  }, hubWords().more(item.more))] : [];
  return rowBox(ui, view, { row, under: [value, ...lines, ...more, ...item.needsYou ? askLines(ui, view, row) : []] });
}
function heading(ui, opts) {
  const { Text } = ui;
  return h(Text, {
    key: opts.key,
    bold: true,
    dimColor: true
  }, opts.text);
}
function nowArea(ui, view) {
  const { Box } = ui;
  const words = hubWords();
  const now = nowRows(view);
  const running = now.filter((item) => !item.needsYou);
  const waiting = now.filter((item) => item.needsYou);
  return [
    waiting.length === 0 ? null : h(Box, {
      key: "needs-you",
      flexDirection: "column",
      rowGap: 1
    }, heading(ui, { key: "eyebrow-needs-you", text: words.attention }), waiting.map((item) => nowRow(ui, view, item))),
    running.length === 0 ? null : h(Box, {
      key: "now",
      flexDirection: "column",
      rowGap: 1
    }, heading(ui, { key: "eyebrow-now", text: words.now }), running.map((item) => nowRow(ui, view, item)))
  ];
}
function upkeepArea(ui, view, group) {
  const { Box, Button, Text } = ui;
  if (view.isEditing || group === undefined)
    return editBar(ui, view);
  return h(Box, {
    key: `section-${group.key}`,
    flexDirection: "column"
  }, h(Box, {
    key: `fold-row-${group.key}`,
    flexDirection: "row",
    alignItems: "center"
  }, h(Button, {
    key: `fold-${group.key}`,
    label: group.label,
    plain: true,
    dimColor: true,
    onPress: () => view.actions.onFold(!view.isUpkeepOpen)
  }), h(Text, {
    dimColor: true
  }, view.isUpkeepOpen ? "▾" : "▸"), h(Box, {
    flexGrow: 1
  }), h(Button, {
    key: "customize",
    label: hubWords().customize,
    plain: true,
    dimColor: true,
    onPress: () => view.actions.onEdit(true)
  })), view.isUpkeepOpen ? group.rows.map((row) => listedRow(ui, view, { row, panes: null })) : null);
}
function section(ui, view, group) {
  const { Box } = ui;
  const panes = group.isHiddenGroup ? null : group.rows.map((row) => row.entry.pane);
  const isSpelled = view.isEditing || view.isIntroDue;
  return h(Box, {
    key: `section-${group.key}`,
    flexDirection: "column",
    rowGap: isSpelled ? 1 : 0
  }, isSpelled ? heading(ui, { key: `eyebrow-${group.key}`, text: group.label }) : null, group.rows.map((row) => isSpelled ? listedRow(ui, view, { row, panes }) : shortRow(ui, view, row)));
}
const CHATS_PANE = "agents";
function villageLine(ui, view, counts, isListed) {
  const { Box, Button, Text } = ui;
  if (counts === null)
    return null;
  const words = hubWords().village;
  const hasChatsPage = view.rows.some((row) => row.entry.pane === CHATS_PANE);
  if (isListed && !hasChatsPage)
    return null;
  return h(Box, {
    key: "village-line",
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 1,
    alignItems: "center"
  }, isListed ? null : h(Text, null, words.chats(counts.chats), counts.working > 0 ? h(Text, {
    dimColor: true
  }, ` · ${words.working(counts.working)}`) : "", counts.waiting > 0 ? h(Text, {
    color: "warning"
  }, ` · ${words.waiting(counts.waiting)}`) : ""), hasChatsPage ? h(Button, {
    key: "village-chats",
    label: words.seeChats,
    plain: true,
    dimColor: true,
    onPress: () => view.actions.onOpen(CHATS_PANE)
  }) : null);
}
const CHAT_NAME_ROOM = 6;
function villageRow(ui, view, row, i) {
  const { Box, Button, Text } = ui;
  const words = hubWords().village;
  const link = row.id === undefined ? null : chatLink(row.id);
  const more = row.more > 0 ? [h(Text, {
    key: `village-more-${i}`,
    dimColor: true
  }, `  ${words.moreHelpers(row.more)}`)] : [];
  return h(Box, {
    key: `village-row-${i}`,
    flexDirection: "column"
  }, link === null ? h(Text, {
    key: `village-name-${i}`,
    maxLines: 2
  }, row.tag > 0 ? h(Text, {
    bold: true,
    color: row.color
  }, `${row.tag} `) : "", h(Text, {
    bold: true
  }, row.title), row.isMain ? h(Text, {
    dimColor: true
  }, ` · ${words.thisChatTag}`) : "") : h(Box, {
    key: `village-name-${i}`,
    flexDirection: "row",
    alignItems: "center"
  }, row.tag > 0 ? h(Text, {
    bold: true,
    color: row.color
  }, `${row.tag}`) : null, h(Button, {
    key: `village-open-${i}`,
    label: cut$1(row.title, view.columns - CHAT_NAME_ROOM),
    plain: true,
    onPress: () => view.actions.onOpenChat(link)
  })), h(Text, {
    key: `village-said-${i}`,
    maxLines: 2,
    dimColor: !row.isWaiting,
    color: row.isWaiting ? "warning" : undefined
  }, row.said), row.helpers.map((line, k) => h(Text, {
    key: `village-helper-${i}-${k}`,
    maxLines: 2,
    dimColor: true
  }, `  ${line}`)), more);
}
const villageRows = (ui, view, rows) => rows.map((row, i) => villageRow(ui, view, row, i));
function villageArea(ui, view) {
  const { Box, Svg } = ui;
  const village = view.village;
  if (!village)
    return null;
  return h(Box, {
    key: "village-area",
    flexDirection: "column"
  }, h(Svg, {
    key: "village",
    source: village.source,
    alt: village.alt,
    width: village.width,
    height: village.height,
    isInteractive: true
  }), village.rows.length > 0 ? h(Box, {
    key: "village-rows",
    flexDirection: "column",
    rowGap: 1
  }, villageRows(ui, view, village.rows)) : null, villageLine(ui, view, village.counts, village.rows.length >= (village.counts?.chats ?? 0)));
}
const motion$5 = paneMotion();
function desktopTree$1(ui, view) {
  const { Box, Svg, Text } = ui;
  const mark = hubMarkSvg(view.theme);
  const metered = meteredRow(view)?.entry.pane;
  const groups = groupsOf$2(view);
  const isFolded = (group) => group.key === FOLDED_SECTION && !view.isEditing;
  const listed = groups.filter((group) => !isFolded(group)).map((group) => ({ ...group, rows: group.rows.filter((row) => row.entry.pane !== metered) })).filter((group) => group.rows.length > 0);
  return h(Box, {
    flexDirection: "column",
    rowGap: 2,
    paddingX: 1
  }, h(Box, {
    key: "head",
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 2,
    alignItems: "center"
  }, h(Svg, {
    key: "head",
    ...motion$5.pic("hub-mark", mark)
  }), view.meta === "" ? null : h(Text, {
    dimColor: true
  }, view.meta)), introCard(ui, view), leadArea(ui, view), villageArea(ui, view), nowArea(ui, view), recentArea(ui, view), firstRun(ui, view), meterArea(ui, view), listed.map((group) => section(ui, view, group)), upkeepArea(ui, view, groups.find(isFolded)));
}

const linesOf = (item) => item.more > 0 ? [...item.lines, { label: hubWords().more(item.more), value: "" }] : item.lines;
const ROLE_KEY = {
  read: "suggestion",
  edit: "claude",
  run: "permission",
  search: "suggestion",
  ok: "success",
  warn: "warning",
  danger: "error",
  plan: "merged"
};
const ALARM_KEY = { warn: "warning", bad: "error" };
function glyphColor(row) {
  const card = row.card;
  const alarm = card === null || card.detail === "" ? undefined : ALARM_KEY[card.tone];
  return alarm ?? ROLE_KEY[row.entry.role];
}
function detailText(ui, tone, detail) {
  const { Text } = ui;
  return tone === "bad" ? h(Text, {
    color: "error",
    wrap: "truncate"
  }, detail) : h(Text, {
    dimColor: true,
    wrap: "truncate"
  }, detail);
}
function terminalGroup(ui, item, button) {
  const { Box, Text } = ui;
  const { entry, card } = item.row;
  const tone = card?.tone ?? "idle";
  return h(Box, {
    key: `row-${entry.pane}`,
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row",
    columnGap: 1
  }, h(Text, {
    color: glyphColor(item.row)
  }, GLYPH$2[entry.icon]), h(Text, {
    bold: true
  }, entry.title), detailText(ui, tone, card?.detail ?? ""), h(Box, {
    flexGrow: 1
  }), button(item.row)), linesOf(item).map((line, i) => h(Box, {
    key: `now-${entry.pane}-${i}`,
    flexDirection: "row",
    columnGap: 1,
    paddingLeft: 2
  }, h(Text, {
    wrap: "truncate"
  }, line.label), h(Box, {
    flexGrow: 1
  }), h(Text, {
    dimColor: true
  }, line.value))));
}
function nowTerminal(ui, now, button) {
  if (now.length === 0)
    return null;
  const { Box, Text } = ui;
  const running = now.filter((item) => !item.needsYou);
  const waiting = now.filter((item) => item.needsYou);
  return [
    waiting.length === 0 ? null : h(Box, {
      key: "needs-you",
      flexDirection: "column"
    }, h(Text, {
      bold: true,
      dimColor: true
    }, hubWords().attention), waiting.map((item) => terminalGroup(ui, item, button))),
    running.length === 0 ? null : h(Box, {
      key: "now",
      flexDirection: "column"
    }, h(Text, {
      bold: true,
      dimColor: true
    }, hubWords().now), running.map((item) => terminalGroup(ui, item, button)))
  ];
}

const inSection = (rows, section) => rows.filter((row) => row.entry.section === section);
function rowControls(ui, view, opts) {
  const { Box, Button } = ui;
  const { row, panes } = opts;
  const pane = row.entry.pane;
  const words = hubWords();
  const edge = (controls) => h(Box, {
    flexDirection: "row",
    columnGap: 1,
    flexShrink: 0
  }, controls);
  if (panes === null)
    return edge(h(Button, {
      key: `show-${pane}`,
      label: words.show,
      variant: "secondary",
      onPress: () => view.actions.onHide({ pane, isHidden: false })
    }));
  const up = panes.indexOf(pane) > 0 ? [h(Button, {
    key: `up-${pane}`,
    label: words.up,
    variant: "secondary",
    onPress: () => view.actions.onMove({ pane, panes })
  })] : [];
  return edge([...up, h(Button, {
    key: `hide-${pane}`,
    label: words.hide,
    variant: "secondary",
    onPress: () => view.actions.onHide({ pane, isHidden: true })
  })]);
}
function editBar(ui, view) {
  const { Box, Button, Text } = ui;
  const words = hubWords();
  if (!view.isEditing) {
    return h(Box, {
      key: "edit",
      flexDirection: "row",
      alignItems: "center",
      columnGap: 2
    }, h(Box, {
      flexGrow: 1
    }), h(Button, {
      key: "customize",
      label: words.customize,
      plain: true,
      dimColor: true,
      onPress: () => view.actions.onEdit(true)
    }));
  }
  return h(Box, {
    key: "edit",
    flexDirection: "column",
    rowGap: 1
  }, h(Text, {
    key: "edit-line",
    dimColor: true
  }, words.editLine), h(Box, {
    key: "edit-buttons",
    flexDirection: "row",
    columnGap: 1
  }, h(Button, {
    key: "customize-done",
    label: words.done,
    variant: "primary",
    onPress: () => view.actions.onEdit(false)
  }), h(Button, {
    key: "customize-reset",
    label: words.reset,
    variant: "secondary",
    onPress: () => view.actions.onReset()
  })));
}
const nowRows = (view) => view.isEditing ? [] : view.now;
function sectionRows(view) {
  const lifted = new Set(nowRows(view).map((item) => item.row.entry.pane));
  return view.rows.filter((row) => !lifted.has(row.entry.pane));
}
function groupsOf$2(view) {
  const words = hubWords();
  const rows = sectionRows(view);
  const sections = SECTIONS.map((section) => ({ key: section, label: words.sections[section], rows: inSection(rows, section), isHiddenGroup: false }));
  const hidden = view.isEditing && view.hidden.length > 0 ? [{ key: "hidden", label: words.hidden, rows: view.hidden, isHiddenGroup: true }] : [];
  return [...sections, ...hidden].filter((group) => group.rows.length > 0);
}
function terminalButtons(ui, view, opts) {
  const { Button } = ui;
  const { row, panes } = opts;
  const pane = row.entry.pane;
  const words = hubWords();
  if (panes === null)
    return h(Button, {
      key: `show-${pane}`,
      label: words.show,
      variant: "secondary",
      onPress: () => view.actions.onHide({ pane, isHidden: false })
    });
  if (!view.isEditing) {
    const hotkey = row.hotkey === null ? {} : { hotkey: row.hotkey };
    return h(Button, {
      key: `open-${pane}`,
      label: words.open,
      variant: "secondary",
      ...hotkey,
      onPress: () => view.actions.onOpen(pane)
    });
  }
  const up = panes.indexOf(pane) > 0 ? [h(Button, {
    key: `up-${pane}`,
    label: words.up,
    variant: "secondary",
    onPress: () => view.actions.onMove({ pane, panes })
  })] : [];
  return [...up, h(Button, {
    key: `hide-${pane}`,
    label: words.hide,
    variant: "secondary",
    onPress: () => view.actions.onHide({ pane, isHidden: true })
  })];
}
function terminalRow$3(ui, view, opts) {
  const { Box, Text } = ui;
  const { row } = opts;
  const card = row.card;
  const hasDetail = card !== null && card.detail !== "";
  return h(Box, {
    key: `row-${row.entry.pane}`,
    flexDirection: "row",
    columnGap: 1
  }, h(Text, {
    color: glyphColor(row)
  }, GLYPH$2[row.entry.icon]), h(Text, {
    bold: true
  }, row.entry.title), row.entry.badge === null ? null : h(Text, {
    color: "permission"
  }, row.entry.badge), hasDetail ? detailText(ui, card.tone, card.detail) : h(Text, {
    dimColor: true,
    wrap: "truncate"
  }, row.entry.hint), h(Box, {
    flexGrow: 1
  }), terminalButtons(ui, view, opts));
}
function terminalFold(ui, view, group) {
  const { Box, Button, Text } = ui;
  if (view.isEditing)
    return h(Text, {
      bold: true,
      dimColor: true
    }, group.label);
  const isOpen = view.isUpkeepOpen;
  return h(Box, {
    flexDirection: "row",
    columnGap: 1
  }, h(Button, {
    key: `fold-${group.key}`,
    label: group.label,
    plain: true,
    dimColor: true,
    onPress: () => view.actions.onFold(!view.isUpkeepOpen)
  }), h(Text, {
    dimColor: true
  }, isOpen ? "▾" : hubWords().folded(group.rows.map((row) => row.entry.title))));
}
function terminalTree$1(ui, view) {
  const { Box, Button, Text } = ui;
  const now = nowRows(view);
  const focus = view.focus;
  const said = now.length > 0 ? null : focus;
  const words = hubWords();
  return h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, h(Box, {
    flexDirection: "row",
    columnGap: 2
  }, h(Text, {
    color: "claude",
    bold: true
  }, "modz"), focus === null && !isFirstRun(view) ? h(Text, {
    dimColor: true
  }, words.idleTitle) : null, said === null ? null : h(Text, {
    dimColor: true
  }, `${words.now} · ${said.row.entry.title}`), said === null ? null : detailText(ui, said.tone, said.row.card?.detail ?? ""), h(Box, {
    flexGrow: 1
  }), h(Text, {
    dimColor: true
  }, view.meta)), focus === null || view.isEditing ? null : h(Button, {
    key: `open-focus-${focus.row.entry.pane}`,
    label: words.openPane(focus.row.entry.title),
    variant: "primary",
    onPress: () => view.actions.onOpen(focus.row.entry.pane)
  }), nowTerminal(ui, now, (row) => terminalButtons(ui, view, { row, panes: [] })), firstRun(ui, view), groupsOf$2(view).map((group) => {
    const panes = group.isHiddenGroup ? null : group.rows.map((row) => row.entry.pane);
    const isShut = group.key === FOLDED_SECTION && !view.isUpkeepOpen && !view.isEditing;
    return h(Box, {
      key: `section-${group.key}`,
      flexDirection: "column"
    }, group.key === FOLDED_SECTION ? terminalFold(ui, view, group) : h(Text, {
      bold: true,
      dimColor: true
    }, group.label), isShut ? null : group.rows.map((row) => terminalRow$3(ui, view, { row, panes })));
  }), editBar(ui, view));
}
function hubTree(ui, view) {
  return view.surface === "desktop" && "Svg" in ui ? desktopTree$1(ui, view) : terminalTree$1(ui, view);
}

const ENGLISH = {
  words: new Set("the a an and of to is are was were be been it its that which you your we they there their has have had will would can could should not but on at by our this these those than".split(" "))
};
const TURKISH = {
  words: new Set("ve bir bu şu o da de ki ile için gibi daha çok ama veya ya mi mı mu mü ne var yok olan olarak değil kadar sonra önce her en ben sen biz siz".split(" ")),
  letters: /[çğıöşü]/
};
const NAMED$1 = [
  { pattern: /^(en|english|ingilizce)\b/i, target: undefined },
  { pattern: /^(tr|turkish|türkçe|turkce)\b/i, target: { name: "Turkish", profile: TURKISH } }
];
const MIN_WORDS = 30;
const SAMPLE_CHARS = 4000;
const PROSE_SHARE = 0.2;
function targetOf$1(opts) {
  if (typeof opts.setting === "string" && opts.setting.trim() !== "") {
    const name = opts.setting.trim();
    const named = NAMED$1.find((entry) => entry.pattern.test(name));
    return named ? named.target : { name };
  }
  return opts.uiLang === "tr" ? { name: "Turkish", profile: TURKISH } : undefined;
}
const wordsOf$2 = (text) => text.slice(0, SAMPLE_CHARS).toLowerCase().match(/\p{L}+/gu) ?? [];
function shareOf$2(words, profile) {
  const hits = words.filter((word) => profile.words.has(word) || profile.letters?.test(word) === true).length;
  return hits / words.length;
}
function needsReminder(opts) {
  const words = wordsOf$2(opts.text);
  if (words.length < MIN_WORDS || shareOf$2(words, ENGLISH) < PROSE_SHARE)
    return false;
  return opts.target.profile === undefined || shareOf$2(words, opts.target.profile) < PROSE_SHARE;
}
const reminderOf = (target) => `Reply in ${target.name}, tool-call descriptions too, in plain words; code/paths/identifiers as is.`;
const whyReminderOf = (target) => {
  const language = target === undefined ? "the user's language" : target.name;
  return `The person follows your work step by step and has never coded. Before each tool call or batch of calls, write ` + `one short sentence in ${language} (at most 15 words, no sizes or file lists) saying what you are about to do and why, in everyday words. ` + `Write each tool call's description the same way: what it does and what for. ` + `End the turn with a short summary they take in at a glance: at most four lines, each one fact (what you did, ` + `the result, what is left or needs them). When the work had three or more parts or used helper agents, put a ` + `small text tree above the summary: the job, its parts with ✓ or ✗, and who did each part.`;
};

let armed;
async function languageSetting($) {
  try {
    return (await $.settings.read()).language;
  } catch (cause) {
    $.ui.log(`modz: the language setting could not be read: ${String(cause)}`, { to: "debug" });
    return;
  }
}
const MAIN = "main";
const unasked = new Set;
function wireLanguageKeeper(on, options) {
  const keepsLanguage = options.keepReplyLanguage !== false;
  const asksWhy = options.sayWhy === true;
  if (!keepsLanguage && !asksWhy)
    return;
  on("turn.start", async ($, e, next) => {
    const agentId = e.agentId;
    if (asksWhy)
      unasked.add(agentId ?? MAIN);
    if (agentId === undefined)
      armed = targetOf$1({ setting: await languageSetting($), uiLang: lang$2() });
    return next(e);
  });
  on("tool.call", async (_$, e, next) => {
    const result = await next(e);
    if (next.origin.plugin !== "engine")
      return result;
    const why = asksWhy && unasked.delete(e.agentId ?? MAIN) ? [whyReminderOf(armed)] : [];
    const target = armed;
    const needsLanguage = keepsLanguage && target !== undefined && e.agentId === undefined && typeof result.text === "string" && needsReminder({ text: result.text, target });
    if (needsLanguage)
      armed = undefined;
    const added = [...why, ...needsLanguage && target !== undefined ? [reminderOf(target)] : []];
    if (added.length === 0 || result.deny !== undefined)
      return result;
    return { ...result, context: [...result.context ?? [], ...added] };
  });
}

let current$4 = "en";
const langOf$5 = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang$5(value) {
  current$4 = langOf$5(value);
  return current$4;
}
const upper$2 = (text) => text.toLocaleUpperCase(current$4);

const plural$5 = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const BRAND = { chatgpt: "ChatGPT", gemini: "Gemini", dimi: "Dimi" };
const STATES$4 = [
  ["running", "working"],
  ["waiting", "waiting"],
  ["quiet", "quiet"],
  ["done", "done"],
  ["failed", "failed"],
  ["stopped", "stopped"],
  ["ended", "ended with no result known"]
];
const crewSay$2 = (c) => {
  const parts = STATES$4.filter(([key]) => (c[key] ?? 0) > 0);
  if (parts.length === 1)
    return c.total === 1 ? `1 helper agent ${parts[0][1]}` : `All ${c.total} helper agents ${parts[0][1]}`;
  return `Of ${c.total} helper agents, ${parts.map(([key, word]) => `${c[key] ?? 0} ${word}`).join(", ")}`;
};
const en = {
  pane: "Agents",
  backdropAlt: "A shore at the hour and in the weather outside: embers rise while Claude works",
  command: "Open or close the Agents panel: who is doing what, what the finished ones found; time and cost, quiet-agent warning; message, stop and new task",
  cost: "Cost",
  tokens: "Tokens",
  time: "Time",
  running: "Running",
  silentGroup: "Quiet",
  finished: "Finished",
  planned: "Planned",
  emptyTitle: "No agents yet",
  paneFailed: "The pane could not be drawn; here is the plain list.",
  moreAgents: (n) => `+${n} more ${n === 1 ? "agent" : "agents"}`,
  empty: "Hand out a task and a crab gets to work: its status, progress and cost show here live.",
  round: "round",
  failed: "failed",
  aborted: "stopped",
  tokensWord: "tokens",
  isRunning: "running",
  isFinished: "done",
  opened: "Agents panel opened.",
  closed: "Agents panel closed.",
  done: "Done",
  plan: "Plan",
  design: "Design",
  tasks: "Tasks",
  review: "Review",
  agents: "Agents",
  busy: "running",
  total: "total",
  completed: "completed",
  starting: "starting",
  mainName: "Main session",
  mainType: "this chat",
  mainTask: "The work in this chat",
  dismiss: "Close",
  brief: "Task",
  history: "Steps",
  context: "memory",
  efforts: { minimal: "minimal thinking", low: "light thinking", medium: "medium thinking", high: "deep thinking", xhigh: "very deep thinking", max: "deepest thinking" },
  cheerFailed: "(×_×) did not finish",
  show: "Show",
  details: "Details",
  thinking: "Thinking",
  doing: { read: "Reading", edit: "Editing", run: "Running a command", agent: "Working with an agent", other: "Using a tool" },
  files: "Files",
  fileEdits: (n) => plural$5(n, "change", "changes"),
  fileReads: (n) => plural$5(n, "read", "reads"),
  fileGone: (path) => `${path} is no longer there`,
  fileNotOpened: (path) => `Could not open ${path}`,
  moreFiles: (n) => `+${plural$5(n, "more file", "more files")}`,
  showAll: "Show all",
  stepsWord: "steps",
  modelWord: "model",
  saysEnded: "How it ended",
  ago: (span) => `${span} ago`,
  now: "now",
  look: "Look",
  failedNow: "failed",
  newTask: "New task",
  agentLabel: "Agent",
  taskLabel: "Task",
  taskHint: "Describe the work, Enter starts it",
  start: "start",
  cancel: "Cancel",
  noTypes: "No agent types known yet.",
  noDescription: "No description.",
  spawnFailed: "Could not start the agent",
  builtins: { "general-purpose": "Research, search and multi-step work", Explore: "Scans the code fast, changes nothing", Plan: "Plans how the work will be done" },
  sources: { "built-in": "built-in", plugin: "plugin", project: "project", user: "user" },
  shareOf: (share) => `≈${share}% of the 5-hour usage allowance`,
  logOpen: "Every step",
  after: (list) => `after ${list}`,
  tools: (n) => plural$5(n, "step", "steps"),
  errors: (n) => `${n} failed`,
  crew: (n) => plural$5(n, "helper agent", "helper agents"),
  stripCost: "cost",
  stripTokens: "tokens",
  stripTime: "working time",
  rowDoing: { read: "reading", search: "searching", edit: "writing", run: "running a command", test: "checking", save: "saving a version", web: "on the internet", message: "sending word", agent: "leading agents", wait: "waiting", other: "thinking" },
  trades: { read: "reading", write: "writing", search: "searching", scout: "exploring", build: "coding", run: "commands", test: "checking", ship: "saving and sending", web: "web research", radio: "messaging", lead: "team lead", plan: "planning", review: "review", design: "design", guard: "security", cook: "general work" },
  rowStep: (done, total) => `step ${done}/${total}`,
  rowPlan: (at, of, subject) => `Step ${at} of ${of}: ${subject}`,
  aboutWhy: "Why",
  headerWhy: (at, of, subject) => `Working on step ${at} of ${of}: ${subject}`,
  aboutForRequest: "for the task you gave in this chat",
  aboutLog: "Its record",
  aboutLogText: "on your computer, in this file",
  aboutLearns: "Does it learn",
  aboutLearnsText: (written) => `it remembers within this chat; nothing reaches other chats by itself. What stays is the files it wrote${written > 0 ? ` (${written})` : ""}.`,
  rowEnded: { done: "finished", failed: "failed", stopped: "stopped", gone: "ended with no result known" },
  stripPlan: "Plan",
  stripPlanDone: (total) => `all ${plural$5(total, "step", "steps")} done`,
  stripPlanAt: (at, total) => `Step ${at} of ${total}`,
  stripWeek: "weekly allowance",
  stripFive: "5-hour allowance",
  stripPace: { label: "At this pace", ends: (allowance, when) => `${allowance} runs out around ${when}`, full: (allowance) => `${allowance} used up`, lasts: (allowance) => `the ${allowance} lasts until it resets` },
  stripUsed: (n) => `${n}% used`,
  andMore: (first, n) => `${first} and ${plural$5(n, "more task", "more tasks")}`,
  stripTeamPress: "Team messages",
  stripDays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  stripResting: { sleeping: "resting", working: "working", happy: "finished, your turn", worried: "its last work was cut short" },
  stripAsks: "waiting for your answer",
  stripCard: { done: "done", now: "under way now", next: "up next", by: "Worked on by", task: "Task", where: "Where", doing: "Now", time: "Time", cost: "Cost", main: "Claude, this chat itself", ended: "finished, leaving", failed: "failed, leaving", stopped: "stopped, leaving", gone: "ended with no result known, leaving" },
  stripTeam: {
    away: (name) => `${name} is not working right now`,
    isWorking: (name) => `${name} is working now`,
    wrote: (name) => `${name} wrote`,
    aiWrote: (name) => `${name}'s AI wrote`
  },
  hubCrew: (running, ended) => `${running} ${running === 1 ? "helper agent" : "helper agents"} working${ended > 0 ? ` · ${ended} done` : ""}`,
  hubEnded: (n) => `${n} ${n === 1 ? "helper" : "helpers"} done`,
  hubLast: (task) => `the last one: ${task}`,
  pct: (n) => `${n}%`,
  minutes: (n) => `${n} min`,
  seconds: (n) => `${n}s`,
  hours: (n) => `${n} h`,
  quiet: (span) => `no word for ${span}`,
  waits: { own: "waiting on its own background work", message: "waiting for a message", child: (name) => `waiting on its sub-agent: ${name}` },
  stopWho: (name) => `Stop ${name}`,
  messageTo: (name) => `Message ${name}, Enter sends`,
  you: "You",
  answering: (name) => `${name} is answering…`,
  followUp: (name) => `Ask ${name} a follow-up, Enter sends`,
  launched: (name) => `${name} got to work`,
  denied: (reason) => `Refused: ${reason}`,
  decimal: ".",
  crewSay: crewSay$2,
  inChat: (said) => `This chat: ${said}`,
  inAsk: (said) => `This request: ${said}`,
  soloSay: (isRunning) => isRunning ? "Claude is doing this itself, with no helper agents" : "No helper agents in this chat",
  spentBy: (isCrew) => isCrew ? "These agents" : "This chat",
  shareUsed: (pct) => `${pct} of the 5-hour allowance`,
  atLeast: (sum) => `at least ${sum}`,
  saysNow: "Now",
  lastSaid: "Last said",
  saysFound: "Result",
  saysStopped: "Last step",
  agentShare: (pct) => `this agent's share of the 5-hour allowance ${pct}`,
  message: "Message",
  send: "send",
  stop: "Stop",
  delivered: "Message delivered",
  stopAsked: "Stop requested",
  stopRefused: "Stop refused",
  stopFailed: "Could not stop this agent",
  notDelivered: (reason) => `Not delivered: ${reason}`,
  chats: {
    title: "Other chats",
    waitingTitle: "Waiting on you",
    waiting: (span) => span ? `waiting ${span}` : "waiting",
    states: { working: "working", idle: "idle" },
    untitled: "New chat",
    more: (n) => `+${n} more`,
    agentsTitle: "Agents in other chats",
    emptyHere: "No agents in this chat",
    hubWaits: (n) => n === 1 ? "1 chat waits" : `${n} chats wait`,
    hubWorks: (n) => n === 1 ? "1 chat working" : `${n} chats working`
  },
  outside: {
    badges: { chatgpt: "ChatGPT", gemini: "Gemini", dimi: "Dimi" },
    states: { starting: "starting", running: "working", done: "done", failed: "failed" },
    maybeWaiting: (app) => `may be waiting for your permission, or running one long command: look at the ${app} window`,
    left: (app) => `the Claude helper left; ${app} was still working when last seen`,
    short: { wait: "may be waiting", left: "last seen working" },
    hint: { wait: (app) => `Waiting for your permission, or running one long command? Look at the ${app} window`, left: (app) => `the Claude helper left; ${app} may still be at work on its own` },
    where: {
      codex: "this Mac's command line (Codex)",
      notInApp: "it does not show in the ChatGPT app",
      agy: (title) => title ? `in the Antigravity app, in the chat '${title}'` : "in the Antigravity app",
      dimi: "this computer's command line (Dimi)"
    },
    lands: "the result will be written to",
    report: "Report",
    lastMessage: "Codex's last message",
    tokens: (app, n) => `${app} used ${n} tokens`,
    helperModel: (model) => `Claude helper: ${model}`,
    stopNote: (app) => `Stopping ends only the Claude helper; the work in ${app} goes on`,
    handed: (counts) => counts.map(([n, worker], i) => i === 0 ? `${n} of them handed the work to ${BRAND[worker]}` : `${n} to ${BRAND[worker]}`).join(", "),
    live: {
      names: { chatgpt: "ChatGPT", gemini: "Antigravity", dimi: "Dimi" },
      nicks: { chatgpt: "Sol", gemini: "Neon", dimi: "Dimi" },
      by: { here: "Claude handed it over from this chat", chat: "Another Claude chat handed it over", owner: "You started it yourself" },
      byLabel: "Started by",
      step: (n) => n > 0 ? `working on step ${n}` : "working",
      quiet: "quiet for a while: it may be waiting for your permission or running one long command",
      done: "finished its work",
      unknown: "working",
      where: { exec: "not shown in the Codex app: it runs as a command", codexApp: "in the Codex app" },
      otherProject: (folder) => `in another project: ${folder}`,
      tokens: (n) => `${n} tokens`,
      more: (n) => `and ${n} more at work (in the Agents panel)`,
      open: "Open in the Agents panel ›",
      pinned: "press again to close",
      title: "Working outside Claude",
      dimi: {
        quiet: "nothing recorded for over 3 minutes: it may be on one long step, or stuck",
        quietShort: "quiet for a while",
        endings: { failed: "ended with an error", cut: "cut off before it finished" },
        where: { worker: "on this computer's command line", web: "the Dimi agent in the browser" },
        modes: { plan: "only reads", edit: "may change files" },
        crew: (working, ended) => [working > 0 ? plural$5(working, "sub-agent working", "sub-agents working") : "", ended > 0 ? `${working > 0 ? ended : plural$5(ended, "sub-agent", "sub-agents")} done` : ""].filter(Boolean).join(", "),
        moreHelpers: (n) => `and ${plural$5(n, "more sub-agent", "more sub-agents")} (in the Agents panel)`,
        steps: (n) => plural$5(n, "step", "steps"),
        openLog: "Open the step log ›",
        recent: "Dimi's latest jobs"
      }
    }
  },
  crab: {
    moods: { sleeping: "napping", working: "working", happy: "happy", worried: "worried" }
  }
};

const STATES$3 = [
  ["running", "работает", "работают"],
  ["waiting", "ждёт", "ждут"],
  ["quiet", "молчит", "молчат"],
  ["done", "закончил", "закончили"],
  ["failed", "не справился", "не справились"],
  ["stopped", "остановлен", "остановлены"],
  ["ended", "закрыт без итога", "закрыты без итога"]
];
const crewSay$1 = (c) => {
  const parts = STATES$3.filter(([key]) => (c[key] ?? 0) > 0);
  if (parts.length === 1)
    return c.total === 1 ? `1 агент-помощник ${parts[0][1]}` : `Все агенты-помощники (${c.total}) ${parts[0][2]}`;
  return `Из ${c.total} агентов-помощников: ${parts.map(([key, one, many]) => `${c[key] === 1 ? one : many} ${c[key] ?? 0}`).join(", ")}`;
};
const ru = {
  ...en,
  pane: "Агенты",
  backdropAlt: "Берег в здешний час и погоду: пока Claude работает, поднимаются искры",
  command: "Открыть или закрыть панель агентов: кто что делает и что нашли завершённые; время и стоимость, предупреждение о молчащем агенте; сообщение, остановка и новая задача",
  cost: "Стоимость",
  tokens: "Токены",
  time: "Время",
  running: "Работают",
  silentGroup: "Молчат",
  finished: "Завершены",
  planned: "Запланированы",
  emptyTitle: "Агентов пока нет",
  paneFailed: "Панель не отрисовалась, вот простой список.",
  moreAgents: (n) => `ещё агентов: ${n}`,
  empty: "Дай задачу, и краб возьмётся за дело: статус, прогресс и стоимость появятся здесь.",
  round: "раунд",
  failed: "не справился",
  aborted: "остановлен",
  tokensWord: "токенов",
  isRunning: "работает",
  isFinished: "завершён",
  opened: "Панель агентов открыта.",
  closed: "Панель агентов закрыта.",
  done: "Готово",
  plan: "План",
  design: "Дизайн",
  tasks: "Задачи",
  review: "Ревью",
  agents: "Агенты",
  busy: "в работе",
  total: "всего",
  completed: "готово",
  starting: "запуск",
  mainName: "Главная сессия",
  mainType: "этот чат",
  mainTask: "Работа в этом чате",
  dismiss: "Закрыть",
  brief: "Задача",
  history: "Шаги",
  context: "память",
  thinking: "Думает",
  doing: { read: "Читает", edit: "Правит", run: "Выполняет команду", agent: "Работает с агентом", other: "Использует инструмент" },
  files: "Файлы",
  fileEdits: (n) => `изменений: ${n}`,
  fileReads: (n) => `чтений: ${n}`,
  fileGone: (path) => `${path} больше нет`,
  fileNotOpened: (path) => `Не удалось открыть ${path}`,
  moreFiles: (n) => `ещё файлов: ${n}`,
  showAll: "Показать всё",
  stepsWord: "шаги",
  modelWord: "модель",
  saysEnded: "Чем закончилось",
  ago: (span) => `${span} назад`,
  efforts: { minimal: "минимальное обдумывание", low: "лёгкое обдумывание", medium: "среднее обдумывание", high: "глубокое обдумывание", xhigh: "очень глубокое обдумывание", max: "самое глубокое обдумывание" },
  cheerFailed: "(×_×) не вышло",
  show: "Показать",
  details: "Подробнее",
  now: "сейчас",
  look: "Открыть",
  failedNow: "не справился",
  newTask: "Новая задача",
  agentLabel: "Агент",
  taskLabel: "Задача",
  taskHint: "Опиши работу, Enter запустит",
  start: "запустить",
  cancel: "Отмена",
  noTypes: "Типы агентов пока не известны.",
  noDescription: "Без описания.",
  spawnFailed: "Не удалось запустить агента",
  builtins: { "general-purpose": "Исследование, поиск и многошаговая работа", Explore: "Быстрый поиск по коду, только чтение", Plan: "Составляет план реализации" },
  sources: { "built-in": "встроенный", plugin: "плагин", project: "проект", user: "пользователь" },
  shareOf: (share) => `≈${share}% лимита 5ч`,
  logOpen: "Все шаги",
  after: (list) => `после ${list}`,
  tools: (n) => `шагов: ${n}`,
  errors: (n) => `не справились: ${n}`,
  crew: (n) => `агентов-помощников: ${n}`,
  stripCost: "стоимость",
  stripTokens: "токены",
  stripTime: "время работы",
  rowDoing: { read: "читает", search: "ищет", edit: "пишет", run: "выполняет команду", test: "проверяет", save: "сохраняет версию", web: "в интернете", message: "передаёт сообщение", agent: "ведёт агентов", wait: "ждёт", other: "думает" },
  trades: { read: "чтение", write: "тексты", search: "поиск", scout: "разведка", build: "код", run: "команды", test: "проверка", ship: "сохранение и отправка", web: "поиск в интернете", radio: "связь", lead: "руководство", plan: "планирование", review: "разбор", design: "дизайн", guard: "безопасность", cook: "общая работа" },
  rowStep: (done, total) => `шаг ${done}/${total}`,
  rowPlan: (at, of, subject) => `Шаг ${at} из ${of}: ${subject}`,
  aboutWhy: "Зачем",
  headerWhy: (at, of, subject) => `Работают над шагом ${at} из ${of}: ${subject}`,
  aboutForRequest: "для задачи из этого чата",
  aboutLog: "Запись",
  aboutLogText: "на вашем компьютере, в этом файле",
  aboutLearns: "Учится ли он",
  aboutLearnsText: (written) => `помнит в этом чате; в другие чаты само ничего не переходит. Остаются его файлы${written > 0 ? ` (${written})` : ""}.`,
  rowEnded: { done: "закончил", failed: "не справился", stopped: "остановлен", gone: "закрыт без итога" },
  stripPlan: "План",
  stripPlanDone: (total) => `все шаги готовы (${total})`,
  stripPlanAt: (at, total) => `Шаг ${at} из ${total}`,
  stripWeek: "недельный лимит",
  stripFive: "лимит на 5 часов",
  stripPace: { label: "При таком темпе", ends: (allowance, when) => `${allowance} кончится около ${when}`, full: (allowance) => `${allowance} исчерпан`, lasts: (allowance) => `${allowance}: хватит до обновления` },
  stripUsed: (n) => `использовано ${n}%`,
  andMore: (first, n) => `${first} и ещё задач: ${n}`,
  stripTeamPress: "Сообщения команды",
  stripDays: ["вс", "пн", "вт", "ср", "чт", "пт", "сб"],
  stripResting: { sleeping: "отдыхает", working: "работает", happy: "закончил, ваш ход", worried: "последняя работа прервана" },
  stripAsks: "ждёт вашего ответа",
  stripCard: { done: "готово", now: "идёт сейчас", next: "следующий", by: "Работали", task: "Задача", where: "Где", doing: "Сейчас", time: "Время", cost: "Стоимость", main: "Claude, сам этот чат", ended: "закончил, уходит", failed: "не справился, уходит", stopped: "остановлен, уходит", gone: "закрыт без итога, уходит" },
  stripTeam: {
    away: (name) => `${name} сейчас не работает`,
    isWorking: (name) => `${name} работает сейчас`,
    wrote: (name) => `${name} написал(а)`,
    aiWrote: (name) => `ИИ пользователя ${name} написал`
  },
  hubCrew: (running, ended) => `работает агентов-помощников: ${running}${ended > 0 ? ` · готово: ${ended}` : ""}`,
  hubEnded: (n) => `помощников закончили: ${n}`,
  hubLast: (task) => `последний: ${task}`,
  minutes: (n) => `${n} мин`,
  seconds: (n) => `${n} с`,
  hours: (n) => `${n} ч`,
  quiet: (span) => `нет вестей ${span}`,
  waits: { own: "ждёт свою фоновую работу", message: "ждёт сообщения", child: (name) => `ждёт своего под-агента: ${name}` },
  stopWho: (name) => `Остановить ${name}`,
  messageTo: (name) => `Написать ${name}, Enter отправит`,
  you: "Вы",
  answering: (name) => `${name} отвечает…`,
  followUp: (name) => `Задать ${name} ещё вопрос, Enter отправит`,
  launched: (name) => `${name} взялся за дело`,
  denied: (reason) => `Отклонено: ${reason}`,
  decimal: ",",
  crewSay: crewSay$1,
  inChat: (said) => `В этом чате: ${said}`,
  inAsk: (said) => `В этом запросе: ${said}`,
  soloSay: (isRunning) => isRunning ? "Claude делает это сам, без агентов-помощников" : "В этом чате нет агентов-помощников",
  spentBy: (isCrew) => isCrew ? "Эти агенты" : "Этот чат",
  shareUsed: (pct) => `${pct} от 5-часового лимита`,
  atLeast: (sum) => `не менее ${sum}`,
  saysNow: "Сейчас",
  lastSaid: "Последнее сообщение",
  saysFound: "Итог",
  saysStopped: "Последний шаг",
  agentShare: (pct) => `доля этого агента в 5-часовом лимите ${pct}`,
  message: "Сообщение",
  send: "отправить",
  stop: "Остановить",
  delivered: "Сообщение доставлено",
  stopAsked: "Остановка запрошена",
  stopRefused: "Остановка отклонена",
  stopFailed: "Не удалось остановить агента",
  notDelivered: (reason) => `Не доставлено: ${reason}`,
  chats: {
    title: "Другие чаты",
    waitingTitle: "Ждут тебя",
    waiting: (span) => span ? `ждёт ${span}` : "ждёт",
    states: { working: "работает", idle: "свободен" },
    untitled: "Новый чат",
    more: (n) => `+${n} ещё`,
    agentsTitle: "Агенты в других чатах",
    emptyHere: "В этом чате агентов нет",
    hubWaits: (n) => `чатов ждёт: ${n}`,
    hubWorks: (n) => `чатов в работе: ${n}`
  },
  outside: {
    badges: { chatgpt: "ChatGPT", gemini: "Gemini", dimi: "Dimi" },
    states: { starting: "запускается", running: "работает", done: "готово", failed: "не справился" },
    maybeWaiting: (app) => `возможно, ждёт вашего разрешения или выполняет одну долгую команду: загляните в окно ${app}`,
    left: (app) => `помощник Claude завершился; ${app} при последней проверке ещё работал`,
    short: { wait: "возможно, ждёт", left: "при последней проверке работал" },
    hint: { wait: (app) => `Ждёт разрешения или выполняет долгую команду? Загляните в окно ${app}`, left: (app) => `помощник Claude завершился; ${app} может работать дальше сам` },
    where: {
      codex: "командная строка этого Mac (Codex)",
      notInApp: "в приложении ChatGPT не видно",
      agy: (title) => title ? `в приложении Antigravity, в чате «${title}»` : "в приложении Antigravity",
      dimi: "командная строка этого компьютера (Dimi)"
    },
    lands: "результат будет записан в",
    report: "Отчёт",
    lastMessage: "Последнее сообщение Codex",
    tokens: (app, n) => `${app}: израсходовано токенов ${n}`,
    helperModel: (model) => `Помощник Claude: ${model}`,
    stopNote: (app) => `Остановка завершит только помощника Claude; работа в ${app} продолжится`,
    handed: (counts) => `Передали работу: ${counts.map(([n, worker]) => `в ${BRAND[worker]} — ${n}`).join(", ")}`,
    live: {
      names: { chatgpt: "ChatGPT", gemini: "Antigravity", dimi: "Dimi" },
      nicks: { chatgpt: "Sol", gemini: "Neon", dimi: "Dimi" },
      by: { here: "Claude передал из этого чата", chat: "Передал другой чат Claude", owner: "Вы запустили сами" },
      byLabel: "Кто дал",
      step: (n) => n > 0 ? `работает, шаг ${n}` : "работает",
      quiet: "давно молчит: возможно, ждёт разрешения или выполняет долгую команду",
      done: "закончил работу",
      unknown: "работает",
      where: { exec: "в приложении Codex не видно: работает как команда", codexApp: "в приложении Codex" },
      otherProject: (folder) => `в другом проекте: ${folder}`,
      tokens: (n) => `токенов: ${n}`,
      more: (n) => `и ещё ${n} в работе (в панели агентов)`,
      open: "Открыть в панели агентов ›",
      pinned: "нажмите ещё раз, чтобы закрыть",
      title: "Работают вне Claude",
      dimi: {
        quiet: "более 3 минут нет записей: возможно, идёт долгий шаг или работа зависла",
        quietShort: "давно молчит",
        endings: { failed: "завершился с ошибкой", cut: "прерван до конца работы" },
        where: { worker: "в командной строке этого компьютера", web: "агент Dimi в браузере" },
        modes: { plan: "только читает", edit: "может менять файлы" },
        crew: (working, ended) => [working > 0 ? `субагентов в работе: ${working}` : "", ended > 0 ? `${working > 0 ? "завершили" : "субагентов завершили"}: ${ended}` : ""].filter(Boolean).join(", "),
        moreHelpers: (n) => `и ещё субагентов: ${n} (в панели агентов)`,
        steps: (n) => `шагов: ${n}`,
        openLog: "Открыть журнал шагов ›",
        recent: "Последние задачи Dimi"
      }
    }
  },
  crab: {
    moods: { sleeping: "спит", working: "работает", happy: "доволен", worried: "волнуется" }
  }
};

const VOWELS = "aeıioöuü";
const HARMONY = { a: "ı", ı: "ı", e: "i", i: "i", o: "u", u: "u", ö: "ü", ü: "ü" };
const BACK$2 = "aıou";
const lastVowel = (lower) => [...lower].reverse().find((ch) => VOWELS.includes(ch)) ?? "i";
const suffixed = (name, pick) => {
  const lower = name.toLocaleLowerCase("tr");
  const buffer = VOWELS.includes(lower.at(-1) ?? "") ? "y" : "";
  return `${name}'${buffer}${pick(lastVowel(lower))}`;
};
const SAID_ACCUSATIVE = { ChatGPT: "ChatGPT'yi" };
const accusative = (name) => SAID_ACCUSATIVE[name] ?? suffixed(name, (vowel) => HARMONY[vowel] ?? "i");
const dative = (name) => suffixed(name, (vowel) => BACK$2.includes(vowel) ? "a" : "e");
const ONES = ["", "i", "si", "ü", "ü", "i", "sı", "si", "i", "u"];
const TENS = ["", "u", "si", "u", "ı", "si", "ı", "i", "i", "ı"];
const HUNDRED = 100;
const TEN = 10;
const ofThem = (n) => {
  const suffix = n % TEN ? ONES[n % TEN] : n % HUNDRED ? TENS[Math.floor(n % HUNDRED / TEN)] : "ü";
  return `${n}'${suffix}`;
};
const TO = { chatgpt: "ChatGPT'ye", gemini: "Gemini'ye", dimi: "Dimi'ye" };
const STATES$2 = [
  ["running", "çalışıyor"],
  ["waiting", "bekliyor"],
  ["quiet", "sessiz"],
  ["done", "bitti"],
  ["failed", "başarısız"],
  ["stopped", "durduruldu"],
  ["ended", "sonucu bilinmeden kapandı"]
];
const SINCE = { sn: "'dir", dk: "'dır", sa: "'tir" };
const forSpan = (span) => `${span}${SINCE[span.split(" ").at(-1) ?? ""] ?? ""}`;
const crewSay = (c) => {
  const parts = STATES$2.filter(([key]) => (c[key] ?? 0) > 0);
  if (parts.length === 1)
    return c.total === 1 ? `1 yardımcı ajan ${parts[0][1]}` : `${c.total} yardımcı ajanın hepsi ${parts[0][1]}`;
  return `${c.total} yardımcı ajandan ${parts.map(([key, word]) => `${ofThem(c[key] ?? 0)} ${word}`).join(", ")}`;
};
const tr = {
  pane: "Ajanlar",
  backdropAlt: "Dışarıdaki saatte ve havada bir kıyı: Claude çalışırken kıvılcımlar yükselir",
  command: "Ajanlar panelini aç/kapat: kim ne yapıyor, bitenler ne buldu; süre ve maliyet, sessiz ajan uyarısı; mesaj, durdur ve yeni görev",
  cost: "Maliyet",
  tokens: "Token",
  time: "Süre",
  running: "Çalışıyor",
  silentGroup: "Sessiz",
  finished: "Bitti",
  planned: "Planlı",
  emptyTitle: "Henüz ajan yok",
  paneFailed: "Panel çizilemedi, düz liste gösteriliyor.",
  moreAgents: (n) => `+${n} ajan daha`,
  empty: "Bir görev ver, bir yengeç işe koyulsun: durumu, ilerlemesi ve maliyeti burada canlı görünür.",
  round: "tur",
  failed: "başarısız",
  aborted: "durduruldu",
  tokensWord: "token",
  isRunning: "çalışıyor",
  isFinished: "bitti",
  opened: "Ajanlar paneli açıldı.",
  closed: "Ajanlar paneli kapandı.",
  done: "Bitti",
  plan: "Plan",
  design: "Tasarım",
  tasks: "Görevler",
  review: "Gözden geçirme",
  agents: "Ajanlar",
  busy: "çalışıyor",
  total: "toplam",
  completed: "tamamlandı",
  starting: "başlıyor",
  mainName: "Ana oturum",
  mainType: "bu sohbet",
  mainTask: "Bu sohbetteki iş",
  dismiss: "Kapat",
  brief: "Görev",
  history: "Adımlar",
  context: "hafıza",
  efforts: { minimal: "en az düşünme", low: "az düşünme", medium: "orta düşünme", high: "derin düşünme", xhigh: "çok derin düşünme", max: "en derin düşünme" },
  cheerFailed: "(×_×) olmadı",
  show: "Göster",
  details: "Detay",
  thinking: "Düşünüyor",
  doing: { read: "Okuyor", edit: "Düzenliyor", run: "Komut çalıştırıyor", agent: "Ajanla çalışıyor", other: "Araç kullanıyor" },
  files: "Dosyalar",
  fileEdits: (n) => `${n} değişiklik`,
  fileReads: (n) => `${n} okuma`,
  fileGone: (path) => `${path} artık yok`,
  fileNotOpened: (path) => `${path} açılamadı`,
  moreFiles: (n) => `+${n} dosya daha`,
  showAll: "Tamamını göster",
  stepsWord: "adım",
  modelWord: "model",
  saysEnded: "Nasıl bitti",
  ago: (span) => `${span} önce`,
  now: "şimdi",
  look: "Bak",
  failedNow: "başarısız",
  newTask: "Yeni görev",
  agentLabel: "Ajan",
  taskLabel: "Görev",
  taskHint: "İşi anlat, Enter başlatır",
  start: "başlat",
  cancel: "Vazgeç",
  noTypes: "Henüz bilinen ajan türü yok.",
  noDescription: "Açıklama yok.",
  spawnFailed: "Ajan başlatılamadı",
  builtins: { "general-purpose": "Araştırma, arama ve çok adımlı iş", Explore: "Kodu hızlıca tarar, hiçbir şeyi değiştirmez", Plan: "İşin nasıl yapılacağını planlar" },
  sources: { "built-in": "yerleşik", plugin: "eklenti", project: "proje", user: "kullanıcı" },
  shareOf: (share) => `5 saatlik hakkın ≈%${share} kadarı`,
  logOpen: "Tüm adımlar",
  after: (list) => `${list} sonrası`,
  tools: (n) => `${n} adım`,
  errors: (n) => `${n} başarısız`,
  crew: (n) => `${n} yardımcı ajan`,
  stripCost: "maliyet",
  stripTokens: "token",
  stripTime: "çalışma süresi",
  rowDoing: { read: "okuyor", search: "arıyor", edit: "yazıyor", run: "komut çalıştırıyor", test: "kontrol ediyor", save: "sürüm kaydediyor", web: "internette", message: "haber gönderiyor", agent: "ajan yönetiyor", wait: "bekliyor", other: "düşünüyor" },
  trades: { read: "okuma", write: "belge yazımı", search: "arama", scout: "keşif", build: "kod yazımı", run: "komut çalıştırma", test: "kontrol", ship: "kaydetme ve gönderme", web: "internet araştırması", radio: "haberleşme", lead: "ekip yönetimi", plan: "planlama", review: "inceleme", design: "tasarım", guard: "güvenlik", cook: "genel iş" },
  rowStep: (done, total) => `adım ${done}/${total}`,
  rowPlan: (at, of, subject) => `Adım ${at}/${of}: ${subject}`,
  aboutWhy: "Neden",
  headerWhy: (at, of, subject) => `Adım ${at}/${of} için çalışıyorlar: ${subject}`,
  aboutForRequest: "bu sohbette verdiğin iş için",
  aboutLog: "Kaydı",
  aboutLogText: "bilgisayarında, bu dosyada",
  aboutLearns: "Öğreniyor mu",
  aboutLearnsText: (written) => `bu sohbette hatırlar; başka sohbete kendiliğinden geçmez. Kalan, yazdığı dosyalardır${written > 0 ? ` (${written} dosya)` : ""}.`,
  rowEnded: { done: "işini bitirdi", failed: "başarısız", stopped: "durduruldu", gone: "sonucu bilinmeden kapandı" },
  stripPlan: "Plan",
  stripPlanDone: (total) => `${total} adımın hepsi bitti`,
  stripPlanAt: (at, total) => `Adım ${at}/${total}`,
  stripWeek: "haftalık hak",
  stripFive: "5 saatlik hak",
  stripPace: { label: "Bu hızla", ends: (allowance, when) => `${allowance} ${when} civarı biter`, full: (allowance) => `${allowance} doldu`, lasts: (allowance) => `${allowance} yenilenene kadar yetiyor` },
  stripUsed: (n) => `%${n} kullanıldı`,
  andMore: (first, n) => `${first} ve ${n} iş daha`,
  stripTeamPress: "Ekip mesajları",
  stripDays: ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"],
  stripResting: { sleeping: "dinleniyor", working: "çalışıyor", happy: "işini bitirdi, sıra sende", worried: "son işi yarıda kaldı" },
  stripAsks: "senden cevap bekliyor",
  stripCard: { done: "bitti", now: "şu an sürüyor", next: "sırada", by: "Çalışan", task: "Görevi", where: "Nerede", doing: "Şu an", time: "Süre", cost: "Maliyet", main: "Claude, bu sohbetin kendisi", ended: "işini bitirdi, ayrılıyor", failed: "başarısız, ayrılıyor", stopped: "durduruldu, ayrılıyor", gone: "sonucu bilinmeden kapandı, ayrılıyor" },
  stripTeam: {
    away: (name) => `${name} şu an çalışmıyor`,
    isWorking: (name) => `${name} şimdi çalışıyor`,
    wrote: (name) => `${name} yazdı`,
    aiWrote: (name) => `${name} adlı kişinin yapay zekâsı yazdı`
  },
  hubCrew: (running, ended) => `${running} yardımcı ajan çalışıyor${ended > 0 ? ` · ${ended} bitti` : ""}`,
  hubEnded: (n) => `${n} yardımcı bitti`,
  hubLast: (task) => `sonuncusu: ${task}`,
  pct: (n) => `%${n}`,
  minutes: (n) => `${n} dk`,
  seconds: (n) => `${n} sn`,
  hours: (n) => `${n} sa`,
  quiet: (span) => `${forSpan(span)} ses yok`,
  waits: { own: "kendi arka plan işini bekliyor", message: "mesaj bekliyor", child: (name) => `alt ajanını bekliyor: ${name}` },
  stopWho: (name) => `${accusative(name)} durdur`,
  messageTo: (name) => `${dative(name)} yaz, Enter gönderir`,
  you: "Sen",
  answering: (name) => `${name} yanıtlıyor…`,
  followUp: (name) => `${dative(name)} devam sorusu sor, Enter gönderir`,
  launched: (name) => `${name} işe koyuldu`,
  denied: (reason) => `Reddedildi: ${reason}`,
  decimal: ",",
  crewSay,
  inChat: (said) => `Bu sohbette: ${said}`,
  inAsk: (said) => `Bu istekte: ${said}`,
  soloSay: (isRunning) => isRunning ? "Claude bu işi kendisi yapıyor, yardımcı ajan yok" : "Bu sohbette yardımcı ajan yok",
  spentBy: (isCrew) => isCrew ? "Bu ajanlar" : "Bu sohbet",
  shareUsed: (pct) => `5 saatlik haktan ${pct}`,
  atLeast: (sum) => `en az ${sum}`,
  saysNow: "Şimdi",
  lastSaid: "Son söylediği",
  saysFound: "Sonuç",
  saysStopped: "Son adımı",
  agentShare: (pct) => `bu ajanın 5 saatlik haktan payı ${pct}`,
  message: "Mesaj",
  send: "gönder",
  stop: "Durdur",
  delivered: "Mesaj iletildi",
  stopAsked: "Durdurma istendi",
  stopRefused: "Durdurma reddedildi",
  stopFailed: "Bu ajan durdurulamadı",
  notDelivered: (reason) => `İletilemedi: ${reason}`,
  chats: {
    title: "Diğer sohbetler",
    waitingTitle: "Seni bekliyor",
    waiting: (span) => span ? `${span} bekliyor` : "bekliyor",
    states: { working: "çalışıyor", idle: "boşta" },
    untitled: "Yeni sohbet",
    more: (n) => `+${n} daha`,
    agentsTitle: "Diğer sohbetlerdeki ajanlar",
    emptyHere: "Bu sohbette ajan yok",
    hubWaits: (n) => `${n} sohbet bekliyor`,
    hubWorks: (n) => `${n} sohbet çalışıyor`
  },
  outside: {
    badges: { chatgpt: "ChatGPT", gemini: "Gemini", dimi: "Dimi" },
    states: { starting: "başlıyor", running: "çalışıyor", done: "bitti", failed: "başarısız" },
    maybeWaiting: (app) => `izin bekliyor olabilir ya da uzun bir komut çalıştırıyor: ${app} penceresine bak`,
    left: (app) => `Claude yardımcısı ayrıldı; ${app} son görüldüğünde hâlâ çalışıyordu`,
    short: { wait: "izin bekliyor olabilir", left: "son görüldüğünde çalışıyordu" },
    hint: { wait: (app) => `İzin mi bekliyor, uzun bir komut mu çalıştırıyor? ${app} penceresine bak`, left: (app) => `Claude yardımcısı ayrıldı; ${app} kendi başına sürüyor olabilir` },
    where: {
      codex: "bu Mac'te, komut satırında (Codex)",
      notInApp: "ChatGPT uygulamasında görünmez",
      agy: (title) => title ? `Antigravity uygulamasında, '${title}' adlı sohbette` : "Antigravity uygulamasında",
      dimi: "bu bilgisayarda, komut satırında (Dimi)"
    },
    lands: "sonuç şuraya yazılacak",
    report: "Rapor",
    lastMessage: "Codex'in son mesajı",
    tokens: (app, n) => `${app} ${n} token kullandı`,
    helperModel: (model) => `Claude yardımcısı: ${model}`,
    stopNote: (app) => `Durdurursan yalnız Claude yardımcısı durur; ${app} penceresindeki iş sürer`,
    handed: (counts) => `Bunlardan ${counts.map(([n, worker], i) => `${ofThem(n)} ${i === 0 ? "işi " : ""}${TO[worker]}`).join(", ")} verdi`,
    live: {
      names: { chatgpt: "ChatGPT", gemini: "Antigravity", dimi: "Dimi" },
      nicks: { chatgpt: "Sol", gemini: "Neon", dimi: "Dimi" },
      by: { here: "Claude bu sohbetten verdi", chat: "Başka bir Claude sohbeti verdi", owner: "Kendin başlattın" },
      byLabel: "Kim verdi",
      step: (n) => n > 0 ? `${n}. adımda çalışıyor` : "çalışıyor",
      quiet: "bir süredir ses yok: izin bekliyor ya da uzun bir komut çalıştırıyor olabilir",
      done: "işini bitirdi",
      unknown: "çalışıyor",
      where: { exec: "Codex uygulamasında görünmez, komutla çalışıyor", codexApp: "Codex uygulamasında" },
      otherProject: (folder) => `başka bir projede: ${folder}`,
      tokens: (n) => `${n} token`,
      more: (n) => `ve ${n} tane daha çalışıyor (Ajanlar panelinde)`,
      open: "Ajan panelinde aç ›",
      pinned: "kapatmak için yine bas",
      title: "Claude dışında çalışanlar",
      dimi: {
        quiet: "3 dakikadan uzun süredir kayıt yok: uzun bir adımda ya da takılmış olabilir",
        quietShort: "bir süredir ses yok",
        endings: { failed: "hatayla bitti", cut: "yarıda kesildi" },
        where: { worker: "bu bilgisayarda, komut satırında", web: "tarayıcıdaki Dimi ajanı" },
        modes: { plan: "yalnız okuyor", edit: "dosya değiştirebilir" },
        crew: (working, ended) => [working > 0 ? `${working} alt ajan çalışıyor` : "", ended > 0 ? `${ended} ${working > 0 ? "" : "alt ajan "}bitti` : ""].filter(Boolean).join(", "),
        moreHelpers: (n) => `ve ${n} alt ajan daha (Ajanlar panelinde)`,
        steps: (n) => `${n} adım`,
        openLog: "Adım günlüğünü aç ›",
        recent: "Dimi'nin son işleri"
      }
    }
  },
  crab: {
    moods: { sleeping: "uyuyor", working: "çalışıyor", happy: "mutlu", worried: "endişeli" }
  }
};

const STRINGS = { tr, en, ru };
let lang$1 = "en";
const t = () => STRINGS[lang$1];
const tradeWord = (a) => a.trade === undefined ? "" : t().trades[a.trade];
const jobWord = (a) => a.trade === "cook" ? "" : tradeWord(a);
const setLang$4 = (next) => {
  lang$1 = next;
  setLang$5(next);
  setLang$6(next);
};
const plainLang = () => lang$1 === "tr" ? "tr" : "en";
const langOf$4 = (value) => {
  if (typeof value !== "string" || !value.trim())
    return null;
  if (/^(tr|turk|türk)/i.test(value.trim()))
    return "tr";
  if (/^(ru|russian|рус)/i.test(value.trim()))
    return "ru";
  return "en";
};

const KILO = 1000;
const MEGA = 1e6;
const COST_WIDE = 10;
const SECOND$6 = 1000;
const MINUTE_S = 60;
const HOUR_S = 3600;
const EM_NARROW = 0.3;
const EM_WIDE = 0.72;
const EM_BODY = 0.56;
const EM_FULL = 1;
const WIDE$2 = /[\u1100-\u115F\u2E80-\u303E\u3041-\u33FF\u3400-\u4DBF\u4E00-\u9FFF\uA960-\uA97F\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF01-\uFF60\uFFE0-\uFFE6\u{1F300}-\u{1FAFF}\u{20000}-\u{3FFFD}]/u;
const xml$1 = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
const clip$4 = (s, max) => s.length > max ? s.slice(0, Math.max(1, max - 1)) + "…" : s;
const charEm$2 = (ch) => {
  if (WIDE$2.test(ch))
    return EM_FULL;
  if (/[\s.,:;'|!il1ıİ()[\]]/.test(ch))
    return EM_NARROW;
  if (/[A-ZÇĞÖŞÜА-ЯЁmwшщжюМШЩЖЮ@%]/.test(ch))
    return EM_WIDE;
  return EM_BODY;
};
const textWidth = (s, size) => [...s].reduce((w, ch) => w + charEm$2(ch) * size, 0);
const fitText = (s, size, maxW) => {
  if (textWidth(s, size) <= maxW)
    return s;
  let out = "";
  for (const ch of s) {
    if (textWidth(out + ch + "…", size) > maxW)
      break;
    out += ch;
  }
  return out + "…";
};
const fixed = (n, digits) => n.toFixed(digits).replace(".", t().decimal);
const fmtTokens = (n) => {
  if (n >= MEGA || Math.round(n / KILO) >= KILO)
    return `${fixed(n / MEGA, 1)}M`;
  if (n >= KILO)
    return `${Math.round(n / KILO)}k`;
  return `${Math.round(n)}`;
};
const fmtCost = (usd) => `$${usd < COST_WIDE ? fixed(usd, 2) : fixed(usd, 1)}`;
const fmtTime = (ms) => {
  const s = Math.max(0, Math.round(ms / SECOND$6));
  const h = Math.floor(s / HOUR_S);
  const m = Math.floor(s % HOUR_S / MINUTE_S);
  const ss = String(s % MINUTE_S).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
};
const modelName = (id) => {
  const m = /(fable|mythos|opus|sonnet|haiku)-(\d+)(?:-(\d{1,2})(?!\d))?/i.exec(id);
  const [, family = "", major = "", minor] = m ?? [];
  if (!family)
    return id.replace(/^claude-/, "").replace(/\[.*\]$/, "") || "—";
  return `${family.charAt(0).toUpperCase()}${family.slice(1).toLowerCase()} ${major}${minor ? "." + minor : ""}`;
};
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const PATH_DEPTH = 3;
const shortPath$1 = (path, depth = PATH_DEPTH) => {
  const parts = slashed(path).split("/").filter(Boolean);
  const tail = parts.slice(-depth).join("/");
  return parts.length > depth ? `…/${tail}` : path;
};

const DEFAULT_TYPE = "general-purpose";
const BUILTIN_TYPES = [
  { name: DEFAULT_TYPE, description: "Research, search and multi-step work", source: "built-in" },
  { name: "Explore", description: "Fast, read-only code search", source: "built-in" },
  { name: "Plan", description: "Drafts an implementation plan", source: "built-in" }
];
const chosenOf = (types, draft) => types.find((type) => type.name === draft?.type) ?? types[0];
const describe = (type) => t().builtins[type.name] ?? (type.description || t().noDescription);
const sourceWord = (source) => t().sources[source] ?? source;

const restingCrab = (turns) => ({ mood: "sleeping", turns, endedAt: 0 });

const BARE = ["onChats", "onNewTask", "onCancelTask"];
const ONE = ["onToggle", "onLook", "onBrief", "onReport", "onStop", "onLog", "onPickType", "onStartTask"];
const SEND = "onSend";
function pageHandlers(act) {
  const bare = Object.fromEntries(BARE.map((name) => [name, () => act(name)]));
  const one = Object.fromEntries(ONE.map((name) => [name, (arg) => act(name, arg)]));
  return { ...bare, ...one, onSend: (id, text) => act(SEND, JSON.stringify([id, text])) };
}

const INK$1 = "#1F1E1D";
const stamp$2 = (f, { x, y, rows, map, cls }) => rows.forEach((row, dy) => {
  for (const run of row.matchAll(/(.)\1*/g)) {
    const c = map[run[0][0] ?? ""];
    if (c)
      f([x + (run.index ?? 0), y + dy, run[0].length, 1], c, cls);
  }
});
const TIDE$2 = { m: "#7FB6E8", d: "#23629C" };
const KILN$2 = { m: "#E58A5F", d: "#9C4423" };
const IRIS$2 = { m: "#B19CF3", d: "#6243C4" };
const LAGOON$2 = { m: "#5CC8C2", d: "#10696E" };
const MOSS$2 = { m: "#6FC593", d: "#1F6C42" };
const ORCHID$2 = { m: "#E07BC0", d: "#A2317B" };
const AMBER$2 = { m: "#E9B949", d: "#7F5800" };
const FLARE$3 = { m: "#F2727F", d: "#B32336" };
const WHITE$1 = "#F4F3EE";
const EDGE$4 = "#B4B2A6";
const STEEL$1 = { s: "#9AA1AB", h: "#D5DAE0", d: "#6E757F" };
const WOOD$1 = { m: "#B07A45", d: "#6E4421" };
const eyesOf$1 = (f, kind) => {
  const isWide = kind === "wide";
  const isTall = kind === "tall";
  const y = isTall ? 11 : 12;
  const h = isTall ? 3 : 2;
  f([isWide ? 8 : 9, y, 2, h], INK$1);
  if (kind === "wink")
    f([19, 13, 2, 1], INK$1);
  else
    f([isWide ? 20 : 19, y, 2, h], INK$1);
};
const crabBody$1 = (f, arm, look) => {
  if (look.kind !== undefined)
    return creature$1(f, arm, { ...look, kind: look.kind });
  const c = look.shell;
  f([7, 10, 16, 12], c);
  f([3, 14, 4, 4], c);
  f([23, 14 + (arm.front ?? 0), 4, 4], c, arm.cls);
  const face = arm.face ?? look.face;
  if (face)
    face.forEach((box) => f(box, INK$1));
  else
    eyesOf$1(f, look.eyes);
  f([7, 22, 2, 4], c, "la");
  f([17, 22, 2, 4], c, "la");
  f([11, 22, 2, 4], c, "lb");
  f([21, 22, 2, 4], c, "lb");
};

const FAMILIES$3 = ["fable", "mythos", "opus", "sonnet", "haiku"];
const familyOf$1 = (model) => FAMILIES$3.find((family) => (model ?? "").toLowerCase().includes(family));
const toned$4 = (hex, amount) => {
  const to = amount > 0 ? 255 : 0;
  const part = (at) => {
    const value = Number.parseInt(hex.slice(at, at + 2), 16);
    return Math.round(value + (to - value) * Math.abs(amount)).toString(16).padStart(2, "0");
  };
  return /^#[0-9a-f]{6}$/i.test(hex) ? `#${part(1)}${part(3)}${part(5)}` : hex;
};
const tonesOf$1 = (shell) => ({ c: shell, hi: toned$4(shell, 0.24), lo: toned$4(shell, -0.26) });
function core$1(f, { c, hi, lo }) {
  f([8, 10, 14, 1], hi);
  f([7, 11, 16, 10], c);
  f([8, 21, 14, 1], lo);
}
function eyes$1(f, at) {
  if (at.face)
    return at.face.forEach((box) => f(box, INK$1));
  const isWide = at.kind === "wide";
  const y = at.kind === "tall" ? 11 : 12;
  const h = at.kind === "tall" ? 3 : 2;
  const left = isWide ? 8 : 9;
  const right = isWide ? 20 : 19;
  f([left, y, 2, h], INK$1);
  f([left, y, at.lid, 1], at.glint);
  if (at.kind === "wink")
    return f([19, 13, 2, 1], INK$1);
  f([right, y, 2, h], INK$1);
  f([right, y, at.lid, 1], at.glint);
}
function legs$1(f, c) {
  const pairs = [[7, "la"], [17, "la"], [11, "lb"], [21, "lb"]];
  for (const [x, cls] of pairs)
    f([x, 22, 2, 4], c, cls);
}
function holding$1(f, arm, rows, map) {
  stamp$2(f, { x: 23, y: 12 + (arm.front ?? 0), rows, map, ...arm.cls === undefined ? {} : { cls: arm.cls } });
}
const PINCER$1 = ["h.hh..", "c..cc.", "c..cc.", "ccccc.", ".cccc.", "..cccc", "..cccc"];
const HOLDER$1 = ["..h.h", "..c.c", ".cccc", "cccc.", "cccc."];
const BACK$1 = "bk";
const BODIES$1 = {
  fable: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo };
    stamp$2(f, { x: 1, y: 10, rows: PINCER$1, map, cls: BACK$1 });
    holding$1(f, arm, HOLDER$1, map);
    core$1(f, tones);
    legs$1(f, tones.c);
  },
  mythos: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, a: AMBER$2.m };
    stamp$2(f, { x: 0, y: 5, rows: [".....aa", "....aac", "......c", "...aacc", "..aaacc", ".....cc", "..aaacc", ".aaaacc", ".....cc"], map, cls: BACK$1 });
    stamp$2(f, { x: 0, y: 14, rows: ["a......", "aa.....", "cc.....", "cc.....", "ccc....", ".cccccc", "..lllll"], map, cls: BACK$1 });
    holding$1(f, arm, [".....", "...h.", ".cccc", "cccc.", ".cc.."], map);
    core$1(f, tones);
    legs$1(f, tones.c);
  },
  opus: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, k: toned$4(tones.c, -0.6) };
    stamp$2(f, { x: 0, y: 15, rows: ["c......", "cc.....", "cchkhkh", "ccckckc", "ccckckc", "ccckckc", "cc.....", "c......"], map, cls: BACK$1 });
    stamp$2(f, { x: 0, y: 3, rows: ["c......", ".c.....", "..c....", "c..c...", ".c..c..", "..c..c.", "...c.c."], map, cls: BACK$1 });
    stamp$2(f, { x: 0, y: 8, rows: [".hh.h..", "ccc.cc.", "ccc.cc.", "cccccc.", ".ccccc.", "...ccc."], map, cls: BACK$1 });
    holding$1(f, arm, HOLDER$1, map);
    core$1(f, tones);
    legs$1(f, tones.c);
  },
  sonnet: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, s: "#EBD9B4", t: "#F6EAD0", b: WOOD$1.m, d: "#CDB78C" };
    const shell = ["..tttt..", ".ssssss.", "ssbbbbss", "sbssssbs", "sbsbbsbs", "sbsbssbs", "sbsbbbbs", "sbssssss", "ssbbbbbs", ".ssssss.", "..dddd.."];
    stamp$2(f, { x: 0, y: 7, rows: shell, map, cls: BACK$1 });
    stamp$2(f, { x: 3, y: 18, rows: ["ccc.", "ccc.", ".cc."], map, cls: BACK$1 });
    holding$1(f, arm, [".....", "..hh.", "cccc.", "cccc.", ".cc.."], map);
    core$1(f, tones);
    legs$1(f, tones.c);
  },
  haiku: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, w: WHITE$1 };
    stamp$2(f, { x: 0, y: 5, rows: ["www....", "www....", ".ww....", ".ccl...", "..ccc..", "...clc.", "....ccc", "....ccc", ".....cc", "......c"], map, cls: BACK$1 });
    holding$1(f, arm, [".....", ".....", "ccc..", "ccc..", "....."], map);
    core$1(f, tones);
    const slim = [[8, "la"], [12, "lb"], [16, "la"], [20, "lb"]];
    for (const [x, cls] of slim)
      f([x, 22, 2, 3], tones.lo, cls);
  }
};
function creature$1(f, arm, look) {
  BODIES$1[look.kind](f, arm, tonesOf$1(look.shell));
  eyes$1(f, { kind: look.eyes, face: arm.face ?? look.face, ...look.kind === "mythos" ? { glint: AMBER$2.m, lid: 2 } : { glint: WHITE$1, lid: 1 } });
}

const SHELLS$2 = ["#D97757", "#4FA3C7", "#6BB26F", "#B07CC6", "#E07A9A", "#7C93B8", "#4DB6A0", "#B8977A"];
const EYES$2 = ["dot", "tall", "wide", "wink"];
const NAMES$2 = ["Pip", "Mako", "Nori", "Kiko", "Kelp", "Fenn", "Coral", "Rio", "Zuzu", "Moss", "Dune", "Juno", "Otto", "Lumi", "Skip", "Nemo"];
const CLAY$1 = SHELLS$2[0] ?? "#D97757";
const OUTSIDE_SHELL$1 = { chatgpt: "#10A37F", gemini: "#5B8DEF", dimi: "#D8A31A" };
const hashOf$1 = (id) => [...id].reduce((sum, ch) => sum * 31 + ch.charCodeAt(0) >>> 0, 7);
const nameAt$1 = (slot) => {
  const name = NAMES$2[slot % NAMES$2.length] ?? "Pip";
  const round = Math.floor(slot / NAMES$2.length) + 1;
  return round === 1 ? name : `${name} ${round}`;
};
const lookAt$1 = (slot) => ({
  shell: SHELLS$2[slot % SHELLS$2.length] ?? CLAY$1,
  eyes: EYES$2[Math.floor(slot / SHELLS$2.length) % EYES$2.length] ?? "dot",
  name: nameAt$1(slot)
});
const drawnLookOf$1 = (a) => {
  const slot = lookAt$1(a.look ?? hashOf$1(a.id) % NAMES$2.length);
  const kind = a.outside ? undefined : familyOf$1(a.model);
  const look = kind === undefined ? slot : { ...slot, kind };
  return a.outside ? { ...look, shell: OUTSIDE_SHELL$1[a.outside.worker] } : look;
};

const lookOf$3 = (a) => {
  const look = drawnLookOf$1(a);
  if (a.outside)
    return { ...look, name: `${t().outside.badges[a.outside.worker]} · ${look.name}` };
  return a.isMain === true ? { ...look, name: t().mainName } : look;
};

const QUIET_MS$1 = 2 * 60000;
const ENGINE_ENDED = ["completed", "failed", "killed"];
const PAUSED = ["waiting", "idle"];
const AGENT_CALLS = ["Agent", "Task"];
const HELD_MAX_MS = 30 * 60000;
const MISS_POLLS = 3;
const OPEN$3 = ["working", "waiting", "silent"];
const time = (value) => Number.isFinite(value) ? value : 0;
const lastEventOf = (a) => Math.max(time(a.heardAt), time(a.startedAt), time(a.wokeAt), time(a.answeredAt), time(a.endedAt));
const lastHeard = (a) => Math.max(time(a.heardAt), time(a.startedAt), time(a.wokeAt));
function answeredOf(a) {
  if (a.status === "done")
    return a.answeredAt ?? a.endedAt ?? lastHeard(a);
  if (a.status !== "running" || a.answeredAt !== undefined || a.answer === undefined)
    return;
  const last = a.thread?.at(-1);
  return last?.from === "agent" && last.at >= (a.heardAt ?? 0) && (a.wokeAt ?? 0) <= last.at ? last.at : undefined;
}
const isHeld = (a, after) => a.engine !== undefined && a.engine.since >= after && !ENGINE_ENDED.includes(a.engine.status) && (a.misses ?? 0) < MISS_POLLS;
function openChildOf(a, list) {
  if (a.agentId === undefined)
    return;
  const child = list.findLast((kid) => kid.status === "running" && kid.parentId === a.agentId);
  return child === undefined ? undefined : lookOf$3(child).name;
}
function afterAnswer(a, answered, o) {
  const child = openChildOf(a, o.list);
  if (child !== undefined)
    return { kind: "waiting", since: answered, waitsOn: "child", child };
  if (isHeld(a, answered) && o.at - lastEventOf(a) < HELD_MAX_MS)
    return { kind: "waiting", since: answered, waitsOn: "own" };
  return { kind: "done", since: a.endedAt ?? answered };
}
const callState = (e) => ({ kind: "working", since: e.at, tool: e.tool });
const UNLISTED_STALE_MS = 2 * 60 * 60000;
function isStaleWork(a, at) {
  const quiet = at - lastEventOf(a);
  if (a.isListed !== true)
    return quiet >= UNLISTED_STALE_MS;
  return a.engine !== undefined && a.engine.status !== "running" && quiet >= HELD_MAX_MS;
}
function atWork(a, at, list) {
  const isStale = isStaleWork(a, at) && openChildOf(a, list) === undefined;
  const open = isStale ? [] : (a.history ?? []).filter((e) => e.endAt === undefined);
  const work = open.find((e) => !AGENT_CALLS.includes(e.tool));
  if (work !== undefined)
    return callState(work);
  if (a.stepAt !== undefined && !isStale)
    return { kind: "working", since: a.stepAt };
  const first = open[0];
  if (first !== undefined) {
    const child = openChildOf(a, list);
    return child === undefined ? callState(first) : { kind: "waiting", since: first.at, waitsOn: "child", child };
  }
  const heard = lastHeard(a);
  const word = a.engine;
  if (word !== undefined && PAUSED.includes(word.status) && word.since >= heard && (a.misses ?? 0) < MISS_POLLS) {
    return { kind: "waiting", since: word.since, waitsOn: word.status === "idle" ? "message" : "own" };
  }
  return at - heard < QUIET_MS$1 ? { kind: "working", since: heard } : { kind: "silent", since: heard };
}
function stateOf$6(a, at, list = []) {
  const ended = a.endedAt ?? lastHeard(a);
  if (a.status === "failed")
    return { kind: a.endReason === "aborted" ? "stopped" : "failed", since: ended };
  if (a.status === "ended")
    return { kind: "ended", since: ended };
  if (a.isMain === true)
    return a.status === "running" ? { kind: "working", since: lastHeard(a) } : { kind: "done", since: ended };
  const answered = answeredOf(a);
  return answered === undefined ? atWork(a, at, list) : afterAnswer(a, answered, { at, list });
}
const crewStateOf = (a) => a.crew ?? stateOf$6(a, lastHeard(a));
const kindOf$3 = (a) => crewStateOf(a).kind;
const isWorking = (a) => kindOf$3(a) === "working";
const isOpen = (a) => OPEN$3.includes(kindOf$3(a));

const textOf$2 = (entry, lang) => entry[lang === "tr" ? 1 : 0];
const own = (table, key) => Object.hasOwn(table, key) ? table[key] : undefined;
function fill(template, x = "") {
  const named = x.trim();
  return template.replace(/\[([^\]]*)\]/g, (_, part) => named ? part : "").replace(/\{x\}/g, named);
}
const READ$1 = ["Reading a file[: {x}]", "Bir dosyayı okuyor[: {x}]", "file"];
const SEARCH = ["Searching inside files[ for “{x}”]", "Dosyaların içinde[ “{x}”] arıyor", "arg"];
const TESTS = ["Running the tests", "Testleri çalıştırıyor"];
const BUILD = ["Building the project", "Projeyi derliyor (çalışır hale getiriyor)"];
const INSTALL = ["Installing the packages the project needs", "Projenin ihtiyaç duyduğu paketleri kuruyor"];
const LINT = ["Checking the code against the style rules", "Kodun yazım kurallarına uyduğunu denetliyor"];
const TYPES$2 = ["Checking the code for type errors", "Kodda tip hatası var mı diye denetliyor"];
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
const COMMANDS$1 = {
  cat: READ$1,
  head: READ$1,
  tail: READ$1,
  less: READ$1,
  more: READ$1,
  bat: READ$1,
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
  tsc: TYPES$2,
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
    typecheck: TYPES$2,
    "type-check": TYPES$2,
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
const FAMILIES$2 = {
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
function stepsOf$1(command) {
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
const hostOf = (args) => /^[a-z]+:\/\/([^/?#]+)/i.exec(args.find((arg) => arg.includes("://")) ?? "")?.[1] ?? "";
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
const SHELLS$1 = new Set(["bash", "sh", "zsh"]);
const FETCHED = /^[$<]\(\s*((?:curl|wget)\s[^)]*)\)$/;
function inlineOf(call) {
  if (base(call.name) === "eval")
    return call.args.length > 0 ? call.args.join(" ") : null;
  if (!SHELLS$1.has(base(call.name)))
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
const lookOf$2 = (args) => ({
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
  const look = lookOf$2(call.args);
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

const KIND_ICON = {
  read: "eye",
  search: "search",
  edit: "pencil",
  run: "terminal",
  test: "shield",
  save: "bookmark",
  github: "branch",
  install: "cube",
  delete: "trash",
  web: "globe",
  agent: "sparkle",
  wait: "clock",
  ask: "bell",
  plan: "list",
  service: "plug"
};
const WORDS$a = {
  read: ["look", "inceleme"],
  search: ["search", "arama"],
  edit: ["change", "değişiklik"],
  run: ["command", "komut"],
  test: ["check", "kontrol"],
  save: ["saved version", "sürüm kaydı"],
  github: ["GitHub", "GitHub"],
  install: ["install", "kurulum"],
  delete: ["delete", "silme"],
  web: ["internet", "internet"],
  agent: ["helper agent", "yardımcı ajan"],
  wait: ["wait", "bekleme"],
  ask: ["question", "soru"],
  plan: ["plan", "plan"],
  service: ["connected service", "bağlı servis"]
};
const kindWord = (kind, lang) => WORDS$a[kind][lang === "tr" ? 1 : 0];
const TOOL_KIND = {
  Read: "read",
  NotebookRead: "read",
  Skill: "read",
  BashOutput: "read",
  TaskOutput: "read",
  Monitor: "read",
  Glob: "search",
  Grep: "search",
  LS: "search",
  ToolSearch: "search",
  Write: "edit",
  Edit: "edit",
  MultiEdit: "edit",
  NotebookEdit: "edit",
  WebSearch: "web",
  WebFetch: "web",
  Artifact: "web",
  Agent: "agent",
  Task: "agent",
  SendMessage: "agent",
  SubagentHandback: "agent",
  TodoWrite: "plan",
  TaskCreate: "plan",
  TaskUpdate: "plan",
  TaskList: "plan",
  TaskGet: "plan",
  update_plan: "plan",
  EnterPlanMode: "plan",
  ExitPlanMode: "plan",
  AskUserQuestion: "ask",
  ScheduleWakeup: "wait",
  CronCreate: "wait"
};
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
const MARKERS$1 = new Set(["echo", "printf"]);
const isWait = (call) => WAITS.has(base(call.name)) || MARKERS$1.has(base(call.name)) && call.out === "";
const HEAVY = new Set(["edit", "delete"]);
const FETCHES = new Set(["curl", "wget"]);
const INLINE_DEPTH = 3;
const isSilent$1 = (call) => SILENT.has(base(call.name));
function fedOf(call, before) {
  const from = before.find((other) => FETCHES.has(base(other.name)));
  const isFed = own(COMMANDS$1, base(call.name)) === SCRIPT && call.args.every((arg) => arg.startsWith("-"));
  return from !== undefined && isFed ? { ...call, fetched: hostOf(from.args) } : call;
}
function teeOf(call, before) {
  const file = call.args.filter((arg) => !arg.startsWith("-") && !arg.startsWith("/dev/")).at(-1);
  const isFedText = before.every((other) => WRITERS.has(base(other.name)));
  return base(call.name) === "tee" && file !== undefined && call.out === "" && isFedText ? { ...call, out: file } : call;
}
const isShaping = (call) => FILTERS.has(base(call.name)) && !HEAVY.has(commandKind(call));
const weightOf = (call) => WEIGHT.indexOf(commandKind(call));
function leadOf$1(pipe) {
  const plain = pipe.map(callOf).filter((call) => call !== null);
  const calls = plain.map((call, i) => teeOf(fedOf(call, plain.slice(0, i)), plain.slice(0, i)));
  const working = calls.filter((call) => !isShaping(call) && !isSilent$1(call) && !(calls.length > 1 && isWait(call)));
  const heavy = working.filter((call) => call.fetched !== undefined || HEAVY.has(commandKind(call)));
  const heaviest = heavy.reduce((top, call) => top === undefined || weightOf(call) > weightOf(top) ? call : top, undefined);
  return heaviest ?? working[0] ?? calls[0] ?? null;
}
function leadsOf(command, depth = 0) {
  const leads = stepsOf$1(command).map((pipe) => leadOf$1(pipe)).filter((call) => call !== null).flatMap((call) => {
    const inline = depth < INLINE_DEPTH ? inlineOf(call) : null;
    return inline === null ? [call] : leadsOf(inline, depth + 1);
  });
  const hasWork = leads.some((call) => !isWait(call) && !isSilent$1(call));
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
function shellKind(command) {
  const leads = leadsOf(command);
  const kinds = leads.filter((call) => !isSilent$1(call)).map(commandKind);
  if (kinds.length === 0)
    return leads.length > 0 ? "read" : "run";
  const weightiest = weightiestOf(leads);
  if (weightiest !== undefined)
    return commandKind(weightiest);
  return kinds.reduce((top, kind) => WEIGHT.indexOf(kind) > WEIGHT.indexOf(top) ? kind : top, kinds[0] ?? "run");
}
function serviceKind(tool) {
  if (/brows|chrome|playwright|web_|exa|fetch/i.test(tool))
    return "web";
  return /github/i.test(tool) ? "github" : "service";
}
const fieldOf = (input, name) => {
  const value = typeof input === "object" && input !== null ? input[name] : undefined;
  return typeof value === "string" ? value.trim() : "";
};
function kindOf$2(tool, input) {
  if (tool === "Bash" || tool === "PowerShell")
    return shellKind(fieldOf(input, "command"));
  const reached = tool.startsWith("mcp__") ? own(TOOL_KIND, tool.split("__").slice(2).join("__")) : undefined;
  if (reached !== undefined)
    return reached;
  if (tool.startsWith("mcp__"))
    return serviceKind(tool);
  return own(TOOL_KIND, tool) ?? "service";
}
const PURPOSE_MAX = 96;
function purposeOf(input) {
  const text = (fieldOf(input, "description") || fieldOf(input, "action_summary")).split(`
`)[0]?.trim() ?? "";
  return text.length > PURPOSE_MAX ? `${text.slice(0, PURPOSE_MAX - 1)}…` : text;
}

const STEPS_SHOWN$2 = 2;
const NAME_MAX$2 = 40;
const FETCHERS = new Set(["npx", "bunx", "uvx", "pipx"]);
const FETCH_VALUES = new Set(["-p", "--package", "--from"]);
const MANAGERS = new Set(["npm", "pnpm", "yarn", "bun"]);
const MANAGER_FETCH = new Set(["x", "dlx", "exec"]);
const PASS_ON = new Set(["run", "run-script", "exec", "x", "dlx", "-m", "plugin"]);
const INLINE = new Set(["-c", "-e", "-"]);
const SCRIPT_FILE = /\.(m?[jt]sx?|cjs|py|sh|swift|dart|go|rb)$/;
const PROPER = /^(GitHub|Git\b|Docker|Claude|Flutter|Dart|JSON|Python|iOS|Mac)/;
const clip$3 = (text) => text.length > NAME_MAX$2 ? `${text.slice(0, NAME_MAX$2 - 1)}…` : text;
const namedOf$2 = (kind, args) => {
  const plain = args.filter((arg) => !isFlag(arg) && !/^\d+$/.test(arg));
  if (kind === "first")
    return clip$3(base(plain[0] ?? ""));
  if (kind === "host")
    return hostOf(plain);
  if (kind === "file")
    return clip$3(base(plain.at(-1) ?? ""));
  return kind === "arg" ? clip$3(plain[0] ?? "") : "";
};
const say = (entry, lang, x = "") => fill(textOf$2(entry, lang), x);
function familySay(family, args, lang) {
  const words = args.filter((arg) => !isFlag(arg) || arg === "-m");
  const at = words.findIndex((word) => !PASS_ON.has(word));
  if (words.length === 0 && args.some((arg) => /^(--version|-v|-V)$/.test(arg)))
    return say(VERSION, lang);
  const sub = words[at] ?? words[0] ?? (args.length === 0 ? "" : "-");
  if (SCRIPT_FILE.test(sub))
    return say(SCRIPT, lang, clip$3(base(sub)));
  const known = own(family.sub, sub) ?? own(family.sub, words[0] ?? "") ?? words.map((word) => own(family.sub, word)).find(Boolean);
  const entry = known ?? family.rest;
  return say(entry, lang, entry === family.rest ? clip$3(sub) : namedOf$2(entry[2], words.slice(at + 1)));
}
function scriptSay(call, lang) {
  const first = call.args[0] ?? "";
  const isRunner = own(COMMANDS$1, call.name) === SCRIPT;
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
    return known === say(SHELL.unknown, lang, clip$3(base(tool))) ? say(SHELL.fetchedTool, lang, clip$3(tool)) : known;
  }
  return null;
}
function callSay(call, lang) {
  const name = base(call.name);
  if (isSilent$1(call))
    return null;
  const special = specialOf(call);
  if (special?.say !== undefined)
    return say(SHELL[special.say], lang, clip$3(special.x ?? ""));
  const script = scriptSay({ ...call, name }, lang);
  if (script !== null)
    return script;
  const family = own(FAMILIES$2, name);
  if (family !== undefined)
    return familySay(family, call.args, lang);
  const entry = own(COMMANDS$1, name);
  if (entry !== undefined)
    return say(entry, lang, entry === SERVICE ? name : namedOf$2(entry[2], call.args));
  if (call.name.includes("/"))
    return say(SHELL.ownScript, lang, clip$3([name, ...call.args.filter((arg) => !isFlag(arg)).slice(0, 1)].join(" ")));
  return name.startsWith("$") ? say(SHELL.any, lang) : say(SHELL.unknown, lang, clip$3(name));
}
const lowerFirst = (text, lang) => PROPER.test(text) ? text : text.charAt(0).toLocaleLowerCase(lang) + text.slice(1);
function plainShell(command, lang) {
  const steps = stepsOf$1(command);
  const leads = leadsOf(command);
  const said = leads.map((call) => callSay(call, lang) ?? "");
  const unique = said.filter((text, i) => text !== "" && said.indexOf(text) === i);
  if (unique.length === 0)
    return say(steps.some((pipe) => pipe.some((c) => /^cd\b/.test(c))) ? COMMANDS$1.cd : SHELL.any, lang);
  const weightiest = weightiestOf(leads);
  const heavy = weightiest === undefined ? "" : said[leads.indexOf(weightiest)] ?? "";
  const first = unique.slice(0, STEPS_SHOWN$2);
  const picked = heavy === "" || first.includes(heavy) ? first : [...first.slice(0, -1), heavy];
  const shown = picked.map((text, i) => i === 0 ? text : lowerFirst(text, lang));
  const more = unique.length - shown.length;
  return shown.join(textOf$2(SHELL.then, lang)) + (more > 0 ? say(SHELL.more, lang, String(more)) : "");
}

const TR$8 = {
  alıyor: "aldı",
  arıyor: "aradı",
  ayarlıyor: "ayarladı",
  açıyor: "açtı",
  bakıyor: "baktı",
  bağlanıyor: "bağlandı",
  başlatıyor: "başlattı",
  başlıyor: "başladı",
  bekliyor: "bekledi",
  birleştiriyor: "birleştirdi",
  denetliyor: "denetledi",
  derliyor: "derledi",
  değiştiriyor: "değiştirdi",
  durduruyor: "durdurdu",
  döndürüyor: "döndürdü",
  düzeltiyor: "düzeltti",
  düzenliyor: "düzenledi",
  düşünüyor: "düşündü",
  ediyor: "etti",
  getiriyor: "getirdi",
  geçiyor: "geçti",
  gönderiyor: "gönderdi",
  güncelliyor: "güncelledi",
  inceliyor: "inceledi",
  indiriyor: "indirdi",
  işliyor: "işledi",
  kaldırıyor: "kaldırdı",
  artırıyor: "artırdı",
  üretiyor: "üretti",
  kapatıyor: "kapattı",
  bırakıyor: "bıraktı",
  boyutlandırıyor: "boyutlandırdı",
  dönüştürüyor: "dönüştürdü",
  karşılaştırıyor: "karşılaştırdı",
  kaydediyor: "kaydetti",
  kopyalıyor: "kopyaladı",
  koyuyor: "koydu",
  kullanıyor: "kullandı",
  kuruyor: "kurdu",
  listeliyor: "listeledi",
  okuyor: "okudu",
  onaylıyor: "onayladı",
  istiyor: "istedi",
  işaretliyor: "işaretledi",
  duruyor: "kaldı",
  oluşturuyor: "oluşturdu",
  paketliyor: "paketledi",
  sayıyor: "saydı",
  seçiyor: "seçti",
  siliyor: "sildi",
  sorguluyor: "sorguladı",
  soruyor: "sordu",
  sunuyor: "sundu",
  taşıyor: "taşıdı",
  temizliyor: "temizledi",
  tıklıyor: "tıkladı",
  veriyor: "verdi",
  yapıyor: "yaptı",
  yayımlıyor: "yayımladı",
  yazdırıyor: "yazdırdı",
  yazıyor: "yazdı",
  yönetiyor: "yönetti",
  yüklüyor: "yükledi",
  çalıştırıyor: "çalıştırdı",
  çalışıyor: "çalıştı",
  çekiyor: "çekti"
};
const EN$8 = {
  asking: "asked",
  bringing: "brought",
  building: "built",
  changing: "changed",
  checking: "checked",
  clearing: "cleared",
  clicking: "clicked",
  converting: "converted",
  generating: "generated",
  raising: "raised",
  calling: "called",
  carrying: "carried",
  closing: "closed",
  reopening: "reopened",
  approving: "approved",
  marking: "marked",
  hunting: "hunted",
  forgetting: "forgot",
  resizing: "resized",
  comparing: "compared",
  connecting: "connected",
  copying: "copied",
  counting: "counted",
  deleting: "deleted",
  downloading: "downloaded",
  driving: "drove",
  fetching: "fetched",
  finding: "found",
  handing: "handed",
  installing: "installed",
  joining: "joined",
  listing: "listed",
  loading: "loaded",
  looking: "looked",
  making: "made",
  merging: "merged",
  moving: "moved",
  naming: "named",
  opening: "opened",
  overwriting: "overwrote",
  packing: "packed",
  picking: "picked",
  printing: "printed",
  processing: "processed",
  publishing: "published",
  putting: "put",
  querying: "queried",
  reading: "read",
  removing: "removed",
  renaming: "renamed",
  running: "ran",
  saving: "saved",
  searching: "searched",
  sending: "sent",
  setting: "set",
  showing: "showed",
  starting: "started",
  stopping: "stopped",
  switching: "switched",
  taking: "took",
  thinking: "thought",
  throwing: "threw",
  tidying: "tidied",
  typing: "typed",
  undoing: "undid",
  updating: "updated",
  using: "used",
  waiting: "waited",
  working: "worked",
  writing: "wrote"
};
const EN_LEAD = /(^|, then |\bor |\band )([A-Za-z]+ing)(?=$|[\s,)])/g;
const TR_VERB = /(?<![\p{L}\p{N}._/-])[\p{L}]+yor(?=$|[\s,)])/gu;
const NAMED = /(“[^”]*”|"[^"]*"|: .*?(?=, then |, sonra |$))/;
const withCase = (word, past) => word[0] === word[0]?.toUpperCase() ? past[0]?.toUpperCase() + past.slice(1) : past;
const STATES$1 = { tr: [/\bsilinir\)/g, "silindi)"], en: [/\bare lost\)/g, "were lost)"] };
function pastOfPart(text, lang) {
  const [state, past] = STATES$1[lang];
  if (lang === "tr")
    return text.replace(TR_VERB, (word) => TR$8[word.toLocaleLowerCase("tr")] === undefined ? word : withCase(word, TR$8[word.toLocaleLowerCase("tr")])).replace(state, past);
  return text.replace(state, past).replace(EN_LEAD, (all, lead, word) => {
    const past = EN$8[word.toLowerCase()];
    return past === undefined ? all : lead + withCase(word, past);
  });
}
function doneOf(sentence, lang) {
  const at = sentence.search(NAMED);
  if (at < 0)
    return pastOfPart(sentence, lang);
  const named = NAMED.exec(sentence.slice(at))?.[0] ?? "";
  return pastOfPart(sentence.slice(0, at), lang) + named + doneOf(sentence.slice(at + named.length), lang);
}

const NAME_MAX$1 = 48;
const EDIT$1 = [["Changing the file {x}", "{x} dosyasını değiştiriyor"], "file_path", "file"];
const TASKS = [["Updating its to-do list", "Yapılacaklar listesini güncelliyor"]];
const HELPER$1 = [["Handing a job to a helper agent[: {x}]", "Bir yardımcı ajana iş veriyor[: {x}]"], "description"];
const BACKGROUND = [["Checking on a command running in the background", "Arka planda çalışan komutun durumuna bakıyor"]];
const STOP = [["Stopping a command running in the background", "Arka planda çalışan komutu durduruyor"]];
const TIMER = [["Setting up work to run later", "Daha sonra çalışacak bir iş ayarlıyor"]];
const TOOLS = {
  Read: [["Reading the file {x}", "{x} dosyasını okuyor"], "file_path", "file"],
  Write: [["Writing the file {x}", "{x} dosyasını yazıyor"], "file_path", "file"],
  Edit: EDIT$1,
  MultiEdit: EDIT$1,
  NotebookEdit: [["Changing the notebook {x}", "{x} not defterini değiştiriyor"], "notebook_path", "file"],
  Glob: [["Looking for files named like “{x}”", "Adı “{x}” kalıbına uyan dosyaları arıyor"], "pattern"],
  Grep: [["Searching inside files for “{x}”", "Dosyaların içinde “{x}” arıyor"], "pattern"],
  LS: [["Listing the files in a folder", "Bir klasördeki dosyaları listeliyor"]],
  WebSearch: [["Searching the web for “{x}”", "İnternette “{x}” arıyor"], "query"],
  WebFetch: [["Reading a web page[: {x}]", "Bir internet sayfasını okuyor[: {x}]"], "url", "host"],
  Agent: HELPER$1,
  Task: HELPER$1,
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
const fieldsOf = (input) => typeof input === "object" && input !== null ? input : {};
const clip$2 = (text) => text.length > NAME_MAX$1 ? `${text.slice(0, NAME_MAX$1 - 1)}…` : text;
const firstLine = (text) => text.split(`
`)[0]?.trim() ?? "";
function namedOf$1(value, as) {
  const text = typeof value === "string" ? firstLine(value) : "";
  if (as === "file")
    return text.split("/").filter(Boolean).at(-1) ?? "";
  if (as === "host")
    return /^[a-z]+:\/\/([^/?#]+)/i.exec(text)?.[1] ?? "";
  if (as === "tools")
    return clip$2(text.replace(/^select:/, "").split(",").map((name) => (name.split("__").at(-1) ?? name).replace(/_+/g, " ").trim()).join(", "));
  return clip$2(text);
}
const URL_FIELDS = ["url", "uri", "href", "page_url"];
const ASK_FIELDS = ["query", "q", "search", "search_query"];
const GOTO = /\bgoto\(\s*['"`]([^'"`]+)/;
const SQL = /^\s*(select|insert|update|delete|with|create|alter|drop)\b/i;
function aimOf(fields) {
  const texts = Object.values(fields).filter((value) => typeof value === "string");
  const url = URL_FIELDS.map((key) => fields[key]).find((value) => typeof value === "string") ?? texts.map((text) => GOTO.exec(text)?.[1]).find(Boolean);
  const host = namedOf$1(url, "host").replace(/^www\./, "");
  if (host !== "")
    return { open: host };
  const ask = ASK_FIELDS.map((key) => fields[key]).find((value) => typeof value === "string" && value.trim() !== "" && !SQL.test(value));
  return typeof ask === "string" ? { ask: namedOf$1(ask, undefined) } : undefined;
}
function aimedSay(aim, server, lang) {
  const isBrowser = server === "";
  const entry = "open" in aim ? isBrowser ? AIMED.browserOpen : AIMED.serviceOpen : isBrowser ? AIMED.browserAsk : AIMED.serviceAsk;
  return fill(textOf$2(entry, lang).replace("{s}", server), "open" in aim ? aim.open : aim.ask);
}
function serviceSay(tool, fields, lang) {
  const [, server = "", ...rest] = tool.split("__");
  const name = rest.join(" ");
  if (own(TOOLS, rest.join("__")) !== undefined)
    return plainCall(rest.join("__"), fields, lang);
  const known = SERVERS.find(([pattern]) => pattern.test(server))?.[1];
  const aim = aimOf(fields);
  const act = BROWSER_ACTS.find(([pattern]) => pattern.test(name))?.[1];
  if (known === BROWSER)
    return aim !== undefined && (act === undefined || act === BROWSER_ACTS[0]?.[1]) ? aimedSay(aim, "", lang) : textOf$2(act ?? BROWSER, lang);
  if (known !== undefined)
    return textOf$2(known, lang);
  const isId = /^[0-9a-f-]{20,}$/i.test(server);
  if (aim !== undefined)
    return aimedSay(aim, (isId ? name : server).replace(/[_-]+/g, " "), lang);
  return fill(textOf$2(isId ? OTHER.tool : OTHER.service, lang), clip$2((isId ? name : server).replace(/[_-]+/g, " ")));
}
function plainCall(tool, input, lang) {
  const fields = fieldsOf(input);
  if (tool === "Bash" || tool === "PowerShell") {
    const command = typeof fields.command === "string" ? fields.command : "";
    return command.trim() === "" ? textOf$2(OTHER.command, lang) : plainShell(command, lang);
  }
  if (tool.startsWith("mcp__"))
    return serviceSay(tool, fields, lang);
  const known = own(TOOLS, tool);
  if (known === undefined)
    return fill(textOf$2(OTHER.tool, lang), clip$2(tool));
  const [entry, field, as] = known;
  const named = field === undefined ? "" : namedOf$1(fields[field], as);
  const template = textOf$2(entry, lang);
  return named === "" && /(^|[^[])\{x\}/.test(template.replace(/\[[^\]]*\]/g, "")) ? fill(textOf$2(OTHER.tool, lang), tool) : fill(template, named);
}
[
  ...Object.values(TOOLS).map(([entry]) => entry),
  ...SERVERS.map(([, entry]) => entry),
  ...BROWSER_ACTS.map(([, entry]) => entry),
  ...Object.values(AIMED),
  ...Object.values(OTHER),
  VERSION,
  ...Object.values(COMMANDS$1),
  ...Object.values(FAMILIES$2).flatMap((family) => [family.rest, ...Object.values(family.sub)]),
  ...Object.entries(SHELL).filter(([name]) => name !== "then" && name !== "more").map(([, entry]) => entry)
];

const fold = (text) => text.normalize("NFC").replace(/İ/g, "i").toLowerCase().replace(/ı/g, "i");
const stems = (...list) => list.length === 0 ? /(?!)/ : new RegExp(`(?<![\\p{L}\\p{N}])(?:${list.map((stem) => fold(stem).replace(/\$$/, "(?![\\p{L}\\p{N}])")).join("|")})`, "u");
const WORDS$9 = [
  ["guard", stems("secur", "güvenli", "vulnerab", "secret", "leak", "sızıntı", "sızdır", "cve$", "xss$", "csrf$", "sql injection", "prompt injection", "pentest", "exploit", "безопас", "уязвим"), stems(), stems("permission", "izin", "auth$", "gizli")],
  [
    "review",
    stems("review", "denetle", "critique", "eleştir", "değerlendir", "assess", "рецензи", "ревью"),
    stems("denetim", "incele", "audit", "verdict", "second opinion", "аудит"),
    stems("look over")
  ],
  [
    "test",
    stems("verif", "doğrula", "validat", "sına(?!v)", "провер"),
    stems("test", "qa$", "e2e$", "smoke", "тест"),
    stems("check$", "checks$", "checking$", "kontrol", "lint$", "typecheck")
  ],
  [
    "design",
    stems("design", "redesign", "restyle", "tasarla", "дизайн"),
    stems("tasarım", "ui$", "ux$", "css$", "style", "svg$", "icon", "ikon", "layout", "animat", "animasyon", "hareket", "motion", "görsel", "visual", "logo", "mockup", "figma", "arayüz", "renk", "colou?r", "font", "çerçeve"),
    stems("theme$", "tema$", "stil$", "card", "kart")
  ],
  [
    "web",
    stems("browse", "web$", "internet", "online", "website", "tarayıcı", "интернет"),
    stems("google", "reddit", "youtube", "сайт"),
    stems("fetch", "url$", "site$")
  ],
  [
    "ship",
    stems("commit", "publish", "yayınla", "merge", "ship$", "teslim et", "опублик", "коммит"),
    stems("pull request", "pr$", "release(?! notes)", "sürüm(?! not)", "deploy", "деплой", "релиз"),
    stems("push")
  ],
  [
    "radio",
    stems("notify", "bildir(?!im)", "reply", "yanıtla", "cevapla", "relay", "haber ver", "ilet(?!iş)", "сообщи"),
    stems("message", "mesaj", "mail", "e-posta", "eposta", "slack", "courier", "kurye", "сообщ"),
    stems("send", "gönder", "tell$", "söyle")
  ],
  ["lead", stems("coordinat", "koordin", "orchestrat", "delegat", "devret", "координ"), stems(), stems()],
  ["plan", stems("planla", "спланир"), stems("architect", "mimari", "spec$", "specification", "roadmap", "yol harita", "görev listesi", "task list", "breakdown", "strateg"), stems("plan", "план")],
  ["write", stems("belgele"), stems("readme", "changelog", "release notes", "sürüm not", "docs$", "document", "belge", "rapor", "report", "makale", "article", "blog", "отчет", "отчёт", "документ"), stems("write", "yaz(?!ilim)", "draft", "taslak", "metin", "напиш")],
  ["search", stems("find$", "finds$", "search", "analy[sz]", "analiz", "investigat", "debug", "research", "araştır", "исслед", "root cause", "kök neden", "bul$", "bulun", "bulup", "bulmak", "ara$", "arama", "hata ayıkla", "locate", "track down", "найд", "найт", "поиск", "отлад"), stems("bug$", "hata"), stems("why$", "neden$")],
  [
    "scout",
    stems("explore", "exploration", "keşf", "keşif", "survey", "обзор"),
    stems("map$", "overview", "genel bakış", "harita", "envanter", "inventory", "codebase", "kod taban"),
    stems("repo$", "structure")
  ],
  [
    "read",
    stems("summar", "özetle", "expla", "açıkla", "объясн"),
    stems("read$", "reading$", "oku", "özet", "study", "прочит", "читай"),
    stems("incele", "look at", "bak$")
  ],
  [
    "run",
    stems("execute", "install", "kurulum", "compile", "derle", "запуст", "установ"),
    stems("command", "komut", "script"),
    stems("run$", "running$", "çalıştır", "kur$", "kurun")
  ],
  [
    "build",
    stems("implement", "fix", "refactor", "düzelt", "onar", "uygula(?!ma)", "geliştir", "kodla", "bağla(?![mn])", "wire$", "hook up", "исправ", "реализ"),
    stems(),
    stems("build$", "building$", "add$", "adds$", "ekle", "update", "güncelle", "change", "değiştir", "create", "oluştur", "make$", "yap(?!ay)", "remove", "delete", "migrat", "upgrade", "kaldır", "sil$", "silin", "silme", "rename", "taşı", "move$", "connect", "добав", "удал")
  ]
];
const TIERS = [3, 2, 1];
const TYPES$1 = [
  ["review", /review|verifier/],
  ["write", /documenter|writer/],
  ["design", /^impeccable-|frontend-architect|ui-designer|ux-architect|designer/],
  ["scout", /^explore$/],
  ["plan", /^plan$|backend-architect|system-architect|planner/],
  ["ship", /devops|deploy|release/],
  ["guard", /secur/],
  ["test", /quality-engineer|tester|^qa-/],
  ["search", /root-cause|debugger/],
  ["web", /research|web-fetch/],
  ["lead", /coordinator|orchestrat/],
  ["build", /builder/],
  ["read", /^claude-code-guide$/]
];
const TYPE_POINTS = 100;
const LABEL_SHARE = 2;
const BRIEF_SHARE = 1 / (TIERS.reduce((sum, tier) => sum + tier, 0) + 1);
const BRIEF_OPENING = 300;
const LABEL = /^\s*([^\s:]+(?:\s+[^\s:]+)?)\s*:\s*([\s\S]*)$/;
function addWords(score, text, share) {
  const folded = fold(text);
  for (const [trade, ...tiers] of WORDS$9) {
    const points = tiers.reduce((sum, words, i) => sum + (words.test(folded) ? TIERS[i] ?? 0 : 0), 0);
    if (points)
      score.set(trade, (score.get(trade) ?? 0) + points * share);
  }
}
function tradeOfTask(who) {
  const score = new Map;
  const typed = TYPES$1.find(([, pattern]) => pattern.test(who.type.replace(/^.*:/, "").toLowerCase()))?.[0];
  if (typed)
    score.set(typed, TYPE_POINTS);
  const [, label = "", rest = who.description] = LABEL.exec(who.description) ?? [];
  addWords(score, label, LABEL_SHARE);
  addWords(score, rest, 1);
  addWords(score, (who.brief ?? "").slice(0, BRIEF_OPENING), BRIEF_SHARE);
  return bestOf(score) ?? "cook";
}
function bestOf(score) {
  let best;
  let top = 0;
  for (const [trade] of WORDS$9) {
    if ((score.get(trade) ?? 0) > top)
      [best, top] = [trade, score.get(trade) ?? 0];
  }
  return best;
}

const QUIET_MS = 45000;
const CODEX = /(?:^|[\s;&|(])(?:\S*\/)?codex\s+exec\b/;
const AGY = /(?:^|[\s;&|(])(?:\S*\/)?agy\s+(?:is|new-conversation|api)\b/;
const AGY_TASK = /(?:^|[\s;&|(])(?:\S*\/)?agy\s+(?:is|new-conversation)\b/;
const DIMI = /dimi-run\.mjs["']?\s+(?:isci\b|claude\b[^\n;&|]*?\s(?:-p|--print)\b)/;
const DIMI_RECORD = /"dimi_kayit"\s*:\s*\{[^}]*?"id"\s*:\s*"([\w-]+)"/;
const DIMI_FAILED = /"is_error"\s*:\s*true/;
const TOKENS = /tokens used\s*:?\s*(\d[\d.,]*)/i;
const CODEX_FAILED = /^\s*ERROR\b|\berror:|usage limit|rate.?limit/im;
const CONVERSATION = /conversationId\\?"\s*:\s*\\?"([0-9a-f][0-9a-f-]{7,})/g;
const RUN_STATE = /"runState"\s*:\s*"RUN_STATE_([A-Z_]+)"/g;
const UPDATE_TIME = /"updateTime"\s*:\s*"([^"]+)"/g;
const REPORT = /(?<![\w./-])(?:rapor|report)[^\s/]*[^/\n]{0,80}?(\/[^\s"'`)]+?\.md)(?=$|[\s"'`),;:]|\.(?:[\s"'`]|$))/i;
const OUTSIDE$1 = [
  { worker: "chatgpt", prefix: "Sol", app: "Codex", isCommand: (c) => CODEX.test(c), read: readCodex },
  { worker: "gemini", prefix: "Neon", app: "Antigravity", isCommand: (c) => AGY.test(c), read: readAgy },
  { worker: "dimi", prefix: "Dimi", app: "Dimi", isOptIn: true, isCommand: (c) => DIMI.test(c), read: readDimi }
];
const kindOf$1 = (worker) => OUTSIDE$1.find((k) => k.worker === worker);
function argOf(command, flags) {
  const m = new RegExp(`(?:^|\\s)(?:${flags})(?:=|\\s+)(?:"([^"]*)"|'([^']*)'|([^\\s;&|]+))`).exec(command);
  return m ? m[1] ?? m[2] ?? m[3] : undefined;
}
const cdOf = (command) => /(?:^|[;&]\s*)cd\s+(?:"([^"]*)"|'([^']*)'|(\S+))\s*&&/.exec(command)?.slice(1).find(Boolean);
const resolve = (path, dir) => isRootedPath(path) || !dir ? path : `${dir.replace(/\/+$/, "")}/${path.replace(/^\.\//, "")}`;
const lastOf = (text, pattern) => [...text.matchAll(pattern)].at(-1)?.[1];
const codexPart = (command) => command.slice(CODEX.exec(command)?.index ?? 0);
const configFlag = (command, key) => new RegExp(`(?:^|\\s)(?:-c|--config)\\s+["']?${key}=["']*([\\w.:-]+)`).exec(command)?.[1];
function codexFlags(o, command) {
  const own = codexPart(command);
  const model = argOf(own, "-m|--model") ?? configFlag(own, "model") ?? o.model;
  const effort = configFlag(own, "model_reasoning_effort") ?? o.effort;
  const isNamed = model !== undefined && effort !== undefined;
  const configFrom = o.isConfigRead || isNamed ? o.configFrom : { profile: argOf(own, "-p|--profile") };
  return { ...o, model, effort, configFrom };
}
const AGY_IS = /(?:^|[\s;&|(])((?:\S*\/)?agy)\s+is\s+(?:"([^"]*)"|'([^']*)'|(\S+))/;
const tokensUsed = (output) => {
  const figure = TOKENS.exec(output)?.[1];
  return figure ? Number(figure.replace(/\D/g, "")) : undefined;
};
function readCodex(o, { command, output, at }) {
  const report = argOf(command, "-o|--output-last-message");
  const seen = {
    ...codexFlags(o, command),
    reportPath: report ? resolve(report, argOf(command, "-C|--cd") ?? cdOf(command)) : o.reportPath,
    updatedAt: at
  };
  if (output === undefined)
    return { ...seen, state: "running" };
  const tokens = tokensUsed(output);
  if (tokens !== undefined)
    return { ...seen, tokens, state: "done" };
  return CODEX_FAILED.test(output) ? { ...seen, state: "failed" } : seen;
}
function polled(o, output, at) {
  const runState = lastOf(output, RUN_STATE);
  const stamp = lastOf(output, UPDATE_TIME);
  const updated = stamp === undefined ? undefined : Date.parse(stamp);
  const updatedAt = updated !== undefined && Number.isFinite(updated) ? updated : o.updatedAt;
  if (runState === "IDLE")
    return { ...o, state: "done", updatedAt };
  if (runState && /ERROR|FAIL|CANCEL/.test(runState))
    return { ...o, state: "failed", updatedAt };
  if (runState !== "RUNNING")
    return { ...o, updatedAt };
  const isFrozen = updated !== undefined && updated === o.updatedAt && at - updated >= QUIET_MS;
  return { ...o, state: isFrozen ? "maybe-waiting" : "running", updatedAt };
}
function readAgy(o, { command, output, at }) {
  const isTask = AGY_TASK.test(command);
  const conversationId = lastOf(`${command}
${output ?? ""}`, CONVERSATION) ?? o.conversationId;
  const asked = AGY_IS.exec(command);
  const model = (isTask ? argOf(command, "--model") : undefined) ?? o.model;
  const script = asked?.[1]?.includes("/") && model === undefined && !o.isConfigRead ? { script: asked[1] } : o.configFrom;
  const seen = {
    ...o,
    conversationId,
    reportPath: (isTask ? REPORT.exec(command)?.[1] : undefined) ?? o.reportPath,
    model,
    title: o.title ?? (isTask ? argOf(command, "--title") ?? asked?.slice(2).find((w) => w !== undefined) : undefined),
    configFrom: script
  };
  if (output === undefined)
    return seen;
  const isStarted = conversationId !== undefined && seen.state === "starting";
  return polled(isStarted ? { ...seen, state: "running", updatedAt: at } : seen, output, at);
}
function readDimi(o, { output, at }) {
  if (output === undefined)
    return { ...o, state: "running", updatedAt: at };
  const conversationId = DIMI_RECORD.exec(output)?.[1];
  if (conversationId === undefined)
    return { ...o, state: "failed", updatedAt: at };
  return { ...o, conversationId, state: DIMI_FAILED.test(output) ? "failed" : "done", updatedAt: at };
}
const FAMILY = { gpt: "GPT-", gemini: "Gemini " };
const WORKER_MODEL = /^(gpt|gemini)-(\d+(?:\.\d+)?)((?:-[a-z]+)*)$/i;
function workerModelName(id) {
  const [, family = "", version = "", rest = ""] = WORKER_MODEL.exec(id) ?? [];
  if (!family)
    return id;
  const names = rest.split("-").filter(Boolean).map((w) => `${w.charAt(0).toUpperCase()}${w.slice(1)}`);
  return [`${FAMILY[family.toLowerCase()]}${version}`, ...names].join(" ");
}
const specOf = (o, t) => [o.model === undefined ? "" : workerModelName(o.model), o.effort === undefined ? "" : t.efforts[o.effort] ?? ""].filter(Boolean).join(" · ");
const TONE$2 = { starting: "work", running: "work", done: "done", failed: "failed" };
function outsideWords(run, t) {
  const o = run.outside;
  const kind = o && kindOf$1(o.worker);
  if (!o || !kind)
    return;
  const words = t.outside;
  const reportLabel = o.state !== "done" ? words.lands : o.worker === "chatgpt" ? words.lastMessage : words.report;
  const path = o.state === "failed" ? undefined : o.reportPath;
  const report = { report: o.state === "done" ? path : undefined, reportPath: path, reportName: path === undefined ? "" : baseName$3(path), reportLabel };
  const place = o.worker === "gemini" ? words.where.agy(o.title) : o.worker === "dimi" ? words.where.dimi : words.where.codex;
  const where = o.worker === "chatgpt" ? `${place}; ${words.where.notInApp}` : place;
  const view = { badge: words.badges[o.worker], app: kind.app, ...report, tokens: o.tokens, spec: specOf(o, t), where, place };
  const isAtWork = o.state === "running" || o.state === "maybe-waiting";
  if (run.status !== "running" && isAtWork)
    return { ...view, state: words.left(kind.app), short: words.short.left, hint: words.hint.left(kind.app), tone: "left" };
  if (o.state === "maybe-waiting")
    return { ...view, state: words.maybeWaiting(kind.app), short: words.short.wait, hint: words.hint.wait(kind.app), tone: "wait" };
  return { ...view, state: words.states[o.state], short: words.states[o.state], hint: "", tone: TONE$2[o.state] };
}

const PRICES_5 = {
  "fable-5-2": [8, 40, 0.2, 16],
  "mythos-5-2": [8, 40, 0.2, 16],
  "fable-5-1": [10, 50, 0.25, 20],
  "mythos-5-1": [10, 50, 0.25, 20],
  "fable-5": [10, 50, 1, 20],
  "mythos-5": [10, 50, 1, 20],
  "opus-5-6": [4, 20, 0.2, 8],
  "opus-5-5": [4, 20, 0.2, 8],
  "opus-5": [5, 25, 0.5, 10],
  "sonnet-5-6": [2, 10, 0.1, 4],
  "sonnet-5-5": [2, 10, 0.1, 4],
  "sonnet-5": [2, 10, 0.2, 4],
  "haiku-5-5": [0.1, 0.5, 0.01, 0.2]
};
const GEN_5 = /(fable|mythos|opus|sonnet|haiku)-((?:[5-9]|[1-9]\d)(?:-\d{1,2})?)(?!\d)/;
const EARLIER = [
  [/opus-4(?:-[01])?(?:$|[^-\d]|-20\d{6})/, [15, 75, 1.5, 30]],
  ["opus-4", [5, 25, 0.5, 10]],
  ["sonnet", [3, 15, 0.3, 6]],
  ["3-5-haiku", [0.8, 4, 0.08, 1.6]],
  ["haiku-3-5", [0.8, 4, 0.08, 1.6]],
  ["haiku", [1, 5, 0.1, 2]]
];
const LONG_PROMPT = 1e5;
const LONG_PRICES = { "haiku-5-5": [0.5, 2.5, 0.05, 1] };
const priceOf = (model, prompt) => {
  const id = model.toLowerCase().replace(/[\s.]+/g, "-");
  const gen5 = GEN_5.exec(id);
  if (gen5) {
    const key = `${gen5[1]}-${gen5[2]}`;
    return (prompt > LONG_PROMPT ? LONG_PRICES[key] : undefined) ?? PRICES_5[key] ?? null;
  }
  return EARLIER.find(([family]) => typeof family === "string" ? id.includes(family) : family.test(id))?.[1] ?? null;
};
const isPriced = (model) => priceOf(model, 0) !== null;
const costText$2 = (a) => isPriced(a.model) ? `≈${fmtCost(a.costUsd)}` : "";

const countTasks = (list) => ({
  done: list.filter((task) => task.status === "completed").length,
  active: list.filter((task) => task.status === "in_progress").length,
  total: list.length
});

const elapsed = (a, at) => (a.endedAt ?? Math.max(at, a.startedAt)) - a.startedAt;
const ctxOf = (a) => a.contextMax ? Math.min(100, Math.round(a.contextTokens / a.contextMax * 100)) : 0;
const totals = (list, at) => {
  if (!list.length)
    return { cost: 0, tokens: 0, time: 0 };
  const start = Math.min(...list.map((a) => a.startedAt));
  const end = Math.max(...list.map((a) => a.endedAt ?? Math.max(at, a.startedAt)));
  return {
    cost: list.reduce((sum, a) => sum + a.costUsd, 0),
    tokens: list.reduce((sum, a) => sum + a.tokens, 0),
    time: end - start
  };
};

const plannedOf = (f, list) => {
  if (!f || f.isFinished)
    return [];
  const started = new Set(list.filter((a) => a.startedAt >= (f.startedAt ?? 0)).map((a) => norm(a.description)));
  return (f.tasks ?? []).map((task, i) => ({ ...task, n: i + 1 })).filter((task) => !started.has(norm(task.title)));
};

const SECOND$5 = 1000;
const MINUTE$4 = 60 * SECOND$5;
const HOUR$3 = 60 * MINUTE$4;
const FAILURE_FRESH_MS = 10 * MINUTE$4;
const roughSpan = (ms) => {
  const s = t();
  if (ms < MINUTE$4)
    return s.seconds(Math.floor(ms / SECOND$5));
  if (ms < HOUR$3)
    return s.minutes(Math.floor(ms / MINUTE$4));
  return s.hours(Math.floor(ms / HOUR$3));
};
function stuckOf(a, at) {
  const state = crewStateOf(a);
  return state.kind === "silent" ? { reason: t().quiet(roughSpan(Math.max(0, at - state.since))), since: state.since, isQuiet: true } : null;
}
const isSilent = (a, at) => stuckOf(a, at)?.isQuiet === true;
const attention = (a, reason, role) => ({
  agentId: a.id,
  name: lookOf$3(a).name,
  title: a.description || a.type,
  reason,
  role
});
const isFreshFailure = (a, at) => kindOf$3(a) === "failed" && a.endedAt !== undefined && at - a.endedAt < FAILURE_FRESH_MS;
function attentionOf(list, at) {
  const stuck = list.map((a) => ({ a, why: stuckOf(a, at) })).filter((x) => x.why !== null).sort((x, y) => x.why.since - y.why.since)[0];
  if (stuck)
    return attention(stuck.a, stuck.why.reason, "warn");
  const failed = list.filter((a) => isFreshFailure(a, at)).sort((x, y) => (y.endedAt ?? 0) - (x.endedAt ?? 0))[0];
  return failed ? attention(failed, t().failedNow, "danger") : null;
}

const MIN_POINTS = 0.5;
const MIN_USD = 0.05;
const TENTH = 0.1;
const ONE_DECIMAL_BELOW = 10;
const rateBetween = (track) => {
  const points = track.percent - track.basePercent;
  const usd = track.usd - track.baseUsd;
  return points >= MIN_POINTS && usd >= MIN_USD ? points / usd : null;
};
const rateOf = (track) => track ? rateBetween(track) ?? track.carriedRate ?? null : null;
const WHOLE$2 = 100;
const shareOf$1 = (costUsd, track) => {
  const rate = rateOf(track);
  const share = rate === null ? null : costUsd * rate;
  return share === null || share > WHOLE$2 ? null : share;
};
const shareNumber = (points) => {
  if (points < TENTH)
    return `<${fixed(TENTH, 1)}`;
  return points < ONE_DECIMAL_BELOW ? fixed(points, 1) : String(Math.round(points));
};

const isMain = (a) => a.isMain === true;
const crewOf = (list) => list.filter((a) => !isMain(a));
const HANDED = /^\s*Background \(from the session that started this one\):[\s\S]*?\n\s*Task:[ \t]*\n/;

const TIER_COLOR$1 = {
  fable: "#7F77DD",
  heavy: "#D85A30",
  careful: "#BA7517",
  medium: "#378ADD",
  light: "#1D9E75",
  other: "#888780"
};
const TIER_MODEL$1 = {
  fable: "Fable · high",
  heavy: "Opus · xhigh",
  careful: "Opus · high",
  medium: "Opus · medium",
  light: "Opus · low"
};
const EFFORT_TIER$1 = {
  max: "heavy",
  xhigh: "heavy",
  high: "careful",
  medium: "medium",
  low: "light"
};
const colorOf$2 = (tier) => TIER_COLOR$1[tier] ?? "#888780";
const savvyTierOf$1 = (type) => {
  const bare = type.replace(/^[^:]*:/, "");
  const tier = bare.replace(/^savvy-/, "").toLowerCase();
  return bare.startsWith("savvy-") && Object.hasOwn(TIER_MODEL$1, tier) ? tier : null;
};
const effortTierOf$1 = (effort = "") => Object.hasOwn(EFFORT_TIER$1, effort) ? EFFORT_TIER$1[effort] ?? null : null;
const tierOf$1 = (a) => savvyTierOf$1(a.type) ?? effortTierOf$1(a.effort) ?? "other";
const TRADE_COSTUME$1 = { search: "heavy", scout: "explore", build: "careful", run: "light", web: "fable", cook: "medium" };
const dressOf$1 = (a) => {
  if (a.trade === undefined)
    return { costume: "other" };
  const tier = tierOf$1(a);
  return { costume: TRADE_COSTUME$1[a.trade] ?? a.trade, accent: tier === "other" ? undefined : colorOf$2(tier) };
};

const effortWord = (effort = "") => t().efforts[effort] ?? effort;
const plannedTierOf = (tier) => Object.hasOwn(TIER_MODEL$1, tier) ? tier : "other";

const EYES$1 = ["dot", "tall", "wide", "wink"];
const FAMILIES$1 = ["fable", "mythos", "opus", "sonnet", "haiku"];
const HEX$2 = /^#[0-9a-f]{6}$/i;
const COSTUME = /^[a-z-]{1,24}$/;
const homeKind = (all) => familyOf$1(all.find((a) => a.isMain === true)?.model);
const restingDress$1 = (kind) => ({ costume: "other", look: kind === undefined ? lookAt$1(0) : { ...lookAt$1(0), kind } });
function dressIn(value, name) {
  if (typeof value !== "object" || value === null)
    return;
  const v = value;
  const eyes = EYES$1.find((one) => one === v.eyes);
  if (typeof v.costume !== "string" || !COSTUME.test(v.costume) || typeof v.shell !== "string" || !HEX$2.test(v.shell) || eyes === undefined)
    return;
  const kind = FAMILIES$1.find((one) => one === v.kind);
  const accent = typeof v.accent === "string" && HEX$2.test(v.accent) ? v.accent : undefined;
  return { costume: v.costume, ...accent === undefined ? {} : { accent }, look: { shell: v.shell, eyes, name, ...kind === undefined ? {} : { kind } } };
}

const LIVE_SHOWN_MAX = 2;
const CLAIM_EARLY_MS = 5000;
const CLAIM_LATE_MS = 90000;
const isNamedByOutput = (worker) => worker !== "chatgpt";
function claimOf(run, claims, taken) {
  const free = claims.filter((claim) => claim.worker === run.worker && !taken.has(claim));
  const named = isNamedByOutput(run.worker) ? free.find((claim) => claim.conversationId === run.id) : undefined;
  if (named !== undefined)
    return named;
  if (run.startedBy !== "claude")
    return;
  const unnamed = isNamedByOutput(run.worker) ? free.filter((claim) => claim.conversationId === undefined) : free;
  const near = unnamed.filter((claim) => run.startedAt >= claim.at - CLAIM_EARLY_MS && run.startedAt <= claim.at + CLAIM_LATE_MS);
  return near.sort((one, two) => Math.abs(run.startedAt - one.at) - Math.abs(run.startedAt - two.at))[0];
}
const DRIVE = /^[a-z]:[\\/]/i;
const placeOf = (path) => (DRIVE.test(path) ? path.replaceAll("\\", "/").toLowerCase() : path).replace(/\/+$/, "");
const isInside$1 = (path, root) => root !== "" && path !== "" && (placeOf(path) === placeOf(root) || placeOf(path).startsWith(`${placeOf(root)}/`));
function joinLive(runs, at) {
  const taken = new Set;
  const enrich = {};
  const figures = [];
  for (const run of runs) {
    const claim = claimOf(run, at.claims, taken);
    if (claim !== undefined)
      taken.add(claim);
    const courier = at.couriers.find((one) => one.worker === run.worker && (one.id === claim?.by || isNamedByOutput(run.worker) && one.conversationId === run.id));
    if (courier !== undefined) {
      enrich[courier.id] = run;
      continue;
    }
    const origin = claim !== undefined ? "here" : run.startedBy === "claude" ? "chat" : "owner";
    figures.push({ ...run, origin, isThisProject: isInside$1(run.path, at.root) });
  }
  const rank = (one) => (one.isThisProject ? 0 : 2) + (one.state === "done" ? 1 : 0);
  const sorted = figures.sort((one, two) => rank(one) - rank(two) || two.updatedAt - one.updatedAt);
  const max = at.max ?? LIVE_SHOWN_MAX;
  return { figures: sorted.slice(0, max), enrich, more: Math.max(0, sorted.length - max) };
}

const homeOf$1 = (crab, list) => {
  const kind = homeKind(list);
  return kind === undefined ? { mood: crab.mood } : { mood: crab.mood, kind };
};
const outsideOf = (state) => {
  const couriers = state.list.flatMap((a) => a.outside === undefined || !isOpen(a) ? [] : [{ id: a.id, worker: a.outside.worker, ...a.outside.conversationId === undefined ? {} : { conversationId: a.outside.conversationId } }]);
  const live = state.outside;
  if (live === undefined)
    return { outside: [] };
  const { figures, enrich } = joinLive(live.runs, { claims: live.claims, couriers, root: live.root, max: Number.POSITIVE_INFINITY });
  return { outside: figures, workerRuns: enrich, recent: live.recent ?? [] };
};
function paneDataOf(state) {
  const { list } = state;
  const at = Math.max(state.now, ...list.map((a) => a.startedAt), 0);
  const ended = (a) => a.endedAt ?? a.startedAt;
  const live = list.filter(isOpen).reverse();
  const running = [...live.filter(isMain), ...live.filter((a) => !isMain(a))];
  return {
    list,
    running,
    finished: list.filter((a) => !isOpen(a)).sort((a, b) => ended(b) - ended(a)),
    planned: plannedOf(state.flow, list),
    at,
    panel: state.panel,
    limit: state.limit,
    attention: attentionOf(list, at),
    types: state.types,
    home: homeOf$1(state.crab, list),
    chats: state.chats,
    ...outsideOf(state),
    ...state.gone === undefined ? {} : { gone: state.gone }
  };
}
const NO_GONE = { done: 0, failed: 0, stopped: 0, ended: 0 };
const crewCountOf = (crew, gone = NO_GONE) => {
  const count = (kind) => crew.filter((a) => kindOf$3(a) === kind).length;
  return {
    total: crew.length + gone.done + gone.failed + gone.stopped + gone.ended,
    running: count("working"),
    waiting: count("waiting"),
    quiet: count("silent"),
    done: count("done") + gone.done,
    failed: count("failed") + gone.failed,
    stopped: count("stopped") + gone.stopped,
    ended: count("ended") + gone.ended
  };
};
const spentOf = (d, crew) => {
  const s = t();
  const whose = crew.length > 0 ? crew : d.list;
  if (whose.length === 0)
    return null;
  const sum = totals(whose, d.at);
  const isPricedSum = whose.some((a) => isPriced(a.model));
  const isLeast = whose.some((a) => !isPriced(a.model) && a.tokens > 0);
  const hedged = (text) => isLeast ? s.atLeast(text) : `≈${text}`;
  const share = isPricedSum ? shareOf$1(sum.cost, d.limit) : null;
  const facts = [[s.time.toLocaleLowerCase(), fmtTime(sum.time)]];
  if (isPricedSum)
    facts.push([s.cost.toLocaleLowerCase(), hedged(fmtCost(sum.cost))]);
  facts.push([s.tokensWord, fmtTokens(sum.tokens)]);
  if (share !== null)
    facts.push(["", s.shareUsed(hedged(s.pct(shareNumber(share))))]);
  return { lead: s.spentBy(crew.length > 0), facts };
};
function headOf$2(d) {
  const s = t();
  const crew = crewOf(d.list);
  const title = crew.length > 0 ? s.inChat(s.crewSay(crewCountOf(crew, d.gone))) : s.soloSay(d.running.length > 0);
  return { title, ...handedOf(crew), ...whyOf(d), spent: spentOf(d, crew) };
}
const WORKERS = ["chatgpt", "gemini", "dimi"];
const handedOf = (crew) => {
  const counts = WORKERS.map((worker) => [crew.filter((a) => a.outside?.worker === worker).length, worker]).filter(([n]) => n > 0);
  return counts.length > 0 ? { handed: t().outside.handed(counts) } : {};
};
const headStepOf = (d) => {
  const steps = new Set(d.running.filter((a) => a.isMain !== true).map((a) => a.planStep?.subject));
  const step = d.running.find((a) => a.isMain !== true && a.planStep !== undefined)?.planStep;
  return steps.size === 1 ? step : undefined;
};
const whyOf = (d) => {
  const step = headStepOf(d);
  return step !== undefined ? { why: t().headerWhy(step.at, step.of, step.subject) } : {};
};

const TITLE_MAX$1 = 40;
const SECRET_LIKE = /\b(?=[A-Za-z0-9_\-]*\d)(?=[A-Za-z0-9_\-]*[A-Za-z])[A-Za-z0-9_\-]{20,}\b/g;
const MASK = "•••";
const WRAPPED = /<([a-z][\w-]*)[^>]*>[\s\S]*?<\/\1>/gi;
const TAG$2 = /<\/?[a-z][\w-]*[^>]*>/gi;
const titleOf$1 = (text) => {
  const said = text.replace(WRAPPED, " ").replace(HANDED, "").replace(TAG$2, " ");
  const line = said.split(`
`).map((part) => part.trim()).find(Boolean) ?? "";
  return clip$4(line.replace(/\s+/g, " ").replace(SECRET_LIKE, MASK), TITLE_MAX$1);
};
function sharedPlanOf(tasks) {
  const steps = (Array.isArray(tasks) ? tasks : []).filter((step) => typeof step?.subject === "string" && typeof step.status === "string");
  const current = steps.findIndex((step) => step.status === "in_progress");
  const open = current >= 0 ? current : steps.findIndex((step) => step.status !== "completed");
  const at = open >= 0 ? open : steps.length - 1;
  const step = steps[at];
  if (step === undefined)
    return;
  return { done: steps.filter((one) => one.status === "completed").length, total: steps.length, at: at + 1, step: titleOf$1(String(step.subject)) };
}
const isCount = (value) => Number.isInteger(value) && Number(value) >= 0;
const planIn = (value) => {
  if (typeof value !== "object" || value === null)
    return;
  const v = value;
  const isShaped = isCount(v.done) && isCount(v.total) && isCount(v.at) && typeof v.step === "string";
  if (!isShaped || Number(v.done) > Number(v.total) || Number(v.at) > Number(v.total))
    return;
  return { done: Number(v.done), total: Number(v.total), at: Number(v.at), step: String(v.step) };
};
const waitingOf = (chats) => chats.filter((chat) => chat.state === "waiting");
const crewedOf = (chats) => chats.filter((chat) => (chat.agents?.length ?? 0) > 0);
const quietOf = (chats) => chats.filter((chat) => chat.state !== "waiting");
const CHATS_MAX$1 = 8;
const CHAT_AGENTS_MAX = 6;
function listedChats(chats) {
  const listed = chats.slice(0, CHATS_MAX$1).map((chat) => chat.agents && chat.agents.length > CHAT_AGENTS_MAX ? { ...chat, agents: chat.agents.slice(0, CHAT_AGENTS_MAX) } : chat);
  return { chats: listed, more: chats.length - listed.length };
}

const CLAY_RIM$1 = "#8A5F30";
const WORK_COLOR$1 = {
  read: AMBER$2.m,
  write: AMBER$2.m,
  test: MOSS$2.d,
  ship: AMBER$2.m,
  radio: AMBER$2.m,
  lead: AMBER$2.m,
  plan: AMBER$2.m,
  review: AMBER$2.m,
  design: AMBER$2.m,
  guard: AMBER$2.d
};
const mortarboard$1 = (f, t) => {
  stamp$2(f, { x: 4, y: 3, rows: ["..........hh..........", ".....hhhhhhhhhhhh.....", "kkkkkkkkkkkkkkkkkkkkkk", "....kkkkkkkkkkkkkk....", "......dddddddddd......", ".....dddddddddddd.....", "....dddddddddddddd...."], map: { k: TIDE$2.d, h: TIDE$2.m, d: "#17426B" } });
  f([5, 6, 1, 2], t);
  f([4, 8, 3, 2], t);
};
const WORK_COSTUMES$1 = {
  read: (f, t, look) => {
    crabBody$1(f, {}, look);
    mortarboard$1(f, t);
    stamp$2(f, { x: 7, y: 15, rows: ["mmmm........mmmm", "mmmmm......mmmmm", "mmmmmm....mmmmmm", "mmmmmmm..mmmmmmm", "mmmmmmmmmmmmmmmm", "mdmdmdmdmdmdmdmd", "dddddddddddddddd"], map: { m: TIDE$2.m, d: TIDE$2.d } });
    stamp$2(f, { x: 23, y: 8, rows: ["ttttttt", "twwtggt", "twgtggt", "twwtggt", "twgtggt", "ttttttt"], map: { t: TIDE$2.d, w: WHITE$1, g: EDGE$4 } });
    stamp$2(f, { x: 27, y: 9, rows: ["ww", "gw", "ww", "gw"], map: { w: WHITE$1, g: EDGE$4 }, cls: "pg" });
  },
  write: (f, t, look) => {
    crabBody$1(f, { front: -4, cls: "it" }, look);
    stamp$2(f, { x: 4, y: 3, rows: ["......kkkkkkkkkk......", ".....kkkkllkkkkkk.....", ".....kkkkkkkkwwwk.....", ".....bbbbbbbbwtwb.....", "kkkkkkkkkkkkkkkkkkkkkk", ".dddddddddddddddddddd."], map: { k: KILN$2.d, l: "#C8673F", b: KILN$2.m, d: "#6E2C12", w: WHITE$1, t } });
    stamp$2(f, { x: 7, y: 15, rows: ["dwwddwwddwwddwwd", "dwwddwwddwwddwwd", "..dd............", "..ww............", "..dd............", "..ww............", "..mm............"], map: { m: KILN$2.m, d: KILN$2.d, w: WHITE$1 } });
    stamp$2(f, { x: 23, y: 0, rows: [".....ww", "....www", "...wwwg", "...wwg.", "..wwg..", "..wg...", ".wg....", ".g.....", "k......", "k......"], map: { w: WHITE$1, g: KILN$2.d, k: INK$1 }, cls: "it" });
    stamp$2(f, { x: 0, y: 7, rows: ["ggggg", "gwwwg", "gwtwg", "gwwwg", "gwtwg", "gwwwg", "ggggg"], map: { w: WHITE$1, g: EDGE$4, t: KILN$2.d } });
  },
  test: (f, t, look) => {
    crabBody$1(f, { front: -4, cls: "it" }, look);
    stamp$2(f, { x: 5, y: 3, rows: ["...o..oo...o..oo..o.", ".owwwwwwwwwwwwwwwwo.", "owwwowwwwwwwwwwowwwo", "owwwwwwwwwwwwwwwwwwo", "owowwwwwwwwwwwwwwowo", "owowwwwwwwwwwwwwwowo", "oo................oo", "o..................o"], map: { w: WHITE$1, o: EDGE$4 } });
    stamp$2(f, { x: 7, y: 6, rows: [".ffffff..ffffff.", "kfccccfkkfccccfk", "kfccccfkkfccccfk", ".ffffff..ffffff."], map: { f: MOSS$2.d, c: "#A9D6F5", k: INK$1 } });
    stamp$2(f, { x: 7, y: 15, rows: ["wwmm........mmww", "wwwmm......mmwww", "wwwwwmmmmmmwwwww", "ewwwwwwwwwwttwwe", "ewwwwwwwwwwttwwe", "ewwwwwwwwwwwwwwe", "eeeeeeeeeeeeeeee"], map: { w: WHITE$1, e: EDGE$4, m: MOSS$2.m, t } });
    stamp$2(f, { x: 23, y: 3, rows: ["..gg..", "..gg..", "..gg..", ".gllg.", "gllllg", "gllllg", "gggggg"], map: { g: "#B7C6D4", l: MOSS$2.m }, cls: "it" });
    f([25, 1, 1, 1], MOSS$2.m, "bub");
    f([27, 0, 1, 1], MOSS$2.m, "bub");
  },
  ship: (f, t, look) => {
    crabBody$1(f, { front: -4, cls: "box" }, look);
    stamp$2(f, { x: 6, y: 4, rows: [".....mmmmmmmm.....", "...mmmmmmmmmmmm...", "..mmmmmttmmmmmmm..", "..mmmmmttmmmmmmm..", "..mmmmmmmmmmmmmm..", "dddddddddddddddddd"], map: { m: WOOD$1.m, d: WOOD$1.d, t } });
    stamp$2(f, { x: 9, y: 15, rows: ["..........ss", "........ss..", "......ss....", "....ss......", "..ss........", "ss.........."], map: { s: WOOD$1.d } });
    stamp$2(f, { x: 6, y: 18, rows: ["aaaaaa", "bbbbbb", "bbbbbb", "dddddd"], map: { a: AMBER$2.m, b: WOOD$1.m, d: WOOD$1.d } });
    stamp$2(f, { x: 22, y: 5, rows: ["bbbtbbb", "bbbtbbb", "ttttttt", "bbbtbbb", "bbbtbbb", "ddddddd"], map: { b: "#C8955A", d: CLAY_RIM$1, t: AMBER$2.m }, cls: "box" });
  },
  radio: (f, t, look) => {
    crabBody$1(f, { front: -4, cls: "it" }, look);
    stamp$2(f, { x: 5, y: 5, rows: [".....kkkkkkkkkk.....", "...kkk........kkk...", "..kk............kk..", ".kk..............kk.", "ttk..............ktt", "ttk..............ktt", "ttk..............ktt", "ttk..............ktt"], map: { k: IRIS$2.d, t: IRIS$2.m } });
    f([7, 13, 1, 2], IRIS$2.d);
    f([8, 15, 2, 1], IRIS$2.d);
    stamp$2(f, { x: 9, y: 15, rows: [".k........k.", "..k......k..", "...k....k...", "...wwwwww...", "...wttttw...", "...wwwwww..."], map: { k: IRIS$2.d, w: WHITE$1, t } });
    stamp$2(f, { x: 23, y: 2, rows: ["a....", "a....", "dddd.", "dlld.", "dddd.", "dssd.", "dssd.", "dddd."], map: { a: STEEL$1.s, d: IRIS$2.d, s: IRIS$2.m, l: "#CFE9FF" }, cls: "it" });
    f([24, 5, 2, 1], "#CFE9FF", "ant");
    stamp$2(f, { x: 26, y: 0, rows: ["s...", ".s..", ".s.s", "s..s", "...s"], map: { s: IRIS$2.m }, cls: "sig" });
  },
  lead: (f, t, look) => {
    crabBody$1(f, { front: -4, cls: "it" }, look);
    stamp$2(f, { x: 5, y: 3, rows: ["....wwwwwwwwwwww....", "..wwwwwwwwwwwwwwww..", ".wwwwwwwwwwwwwwwwww.", ".eeeeeeeeyyeeeeeeee.", "..nnnnnnnyynnnnnnn..", "..nnnnnnnnnnnnnnnn..", "kkkkkkkkkkkkkkkkkkkk"], map: { w: WHITE$1, e: EDGE$4, n: ORCHID$2.d, y: t, k: "#5E1A45" } });
    stamp$2(f, { x: 7, y: 15, rows: ["mmmmmmwwwwmmmmmm", "mmmmmmmwwmmmmmmm", "mmmmammmmmmammmm", "mmmmmmmmmmmmmmmm", "mmmmammmmmmammmm", "mmmmmmmmmmmmmmmm", "dddddddddddddddd"], map: { m: ORCHID$2.m, d: ORCHID$2.d, w: WHITE$1, a: AMBER$2.m } });
    stamp$2(f, { x: 21, y: 3, rows: [".....rr", "...wwrr", ".wwwwrr", "kwwwwrr", "kwwwwrr", ".wwwwrr", "...wwrr", ".....rr"], map: { r: ORCHID$2.d, w: WHITE$1, k: INK$1 }, cls: "it" });
    stamp$2(f, { x: 28, y: 4, rows: ["s.", ".s", ".s", ".s", ".s", "s."], map: { s: ORCHID$2.m }, cls: "sig" });
  },
  plan: (f, t, look) => {
    crabBody$1(f, { front: -4, cls: "it" }, look);
    stamp$2(f, { x: 5, y: 5, rows: ["......gggggggggg....", "....gggggggggggggg..", "...ggghggghggghgggg.", "..ggggggggggggggggg.", "dddddddddddddddd...."], map: { g: ORCHID$2.m, h: "#F2B3DE", d: ORCHID$2.d } });
    f([14, 4, 2, 1], t);
    stamp$2(f, { x: 7, y: 15, rows: ["dddd........dddd", "dddda......adddd", "ddddd......ddddd", "dddda......adddd", "dddddd....dddddd", "dddddd....dddddd", ".ddddd....ddddd."], map: { d: ORCHID$2.d, a: ORCHID$2.m } });
    stamp$2(f, { x: 21, y: 2, rows: ["bbbbbbbbb", "bwwwwwbwb", "bwbbbwbwb", "bwbbbwwwb", "bwwwwwbbb", "bbbbbbbwb", "bbwwwwwwb", "bbbbbbbbb"], map: { b: TIDE$2.d, w: "#CFE3FF" }, cls: "it" });
  },
  review: (f, t, look) => {
    crabBody$1(f, {}, look);
    stamp$2(f, { x: 4, y: 4, rows: ["......oooooooooo......", "....oowwgwwgwwgwoo....", "...owgwwwgwwwwgwwgo...", "..owwwwwwwwwwwwwwwwo..", "..ogwwwwwwwwwwwwwwgo..", ".owwwwwwwwwwwwwwwwwwo.", ".ogw..............wgo.", ".oww..............wwo.", ".ogw..............wgo.", ".ooo..............ooo."], map: { w: WHITE$1, g: "#D2D1C8", o: EDGE$4 } });
    stamp$2(f, { x: 7, y: 15, rows: ["mmmmmwwwwwwmmmmm", "mmmmmmwwwwmmmmmm", "mmmmmmwmmwmmmmmm", "mmmmmmwmmwmmmmmm", "mmmmmmmmmmmmmmmm", "mmmmmmmmmmmmmmmm", "dddddddddddddddd"], map: { m: FLARE$3.d, d: "#8A1626", w: WHITE$1 } });
    f([27, 8, 1, 7], WOOD$1.m, "it");
    stamp$2(f, { x: 25, y: 5, rows: ["ddtdd", "ddtdd", "ddtdd"], map: { d: WOOD$1.d, t }, cls: "it" });
  },
  design: (f, t, look) => {
    crabBody$1(f, { front: -4, cls: "it" }, look);
    stamp$2(f, { x: 5, y: 2, rows: [".........d..........", ".........d..........", ".....rrrrrrrr.......", "..rrrrrrrrrrrrrr....", ".rrrrhhrrrrrrrrrrr..", "rrrrrrrrrrrrrrrrrrr.", "rrrrrrrrrrrrrrrrrr..", "..dddddddddddddddd.."], map: { r: FLARE$3.m, h: "#F8B3BA", d: FLARE$3.d } });
    stamp$2(f, { x: 7, y: 15, rows: ["eeeeeeeeeeeeeeee", "ewwwwwwwwwwwwwwe", "ewwbbwwwwwwwwwwe", "ewwwwwwwwyywwwwe", "ewrrwwwwwwwwwwwe", "ewwwwwwwwwggwwwe", "eeeeeeeeeeeeeeee"], map: { e: EDGE$4, w: WHITE$1, b: TIDE$2.m, y: AMBER$2.m, r: FLARE$3.m, g: MOSS$2.m } });
    stamp$2(f, { x: 23, y: 0, rows: ["....tt.", "...ttt.", "...ss..", "...h...", "..hh...", "..h....", ".hh....", ".h.....", ".h.....", ".h....."], map: { t, s: STEEL$1.h, h: WOOD$1.m }, cls: "it" });
    stamp$2(f, { x: 0, y: 8, rows: [".pppp.", "pypprp", "pp..pp", "pbppgp", ".pppp."], map: { p: "#D9B382", y: AMBER$2.m, r: FLARE$3.m, b: TIDE$2.m, g: MOSS$2.m } });
  },
  guard: (f, t, look) => {
    crabBody$1(f, {}, look);
    stamp$2(f, { x: 6, y: 0, rows: ["........rrr.......", ".......rrrrr......", ".......rrrrrrr....", "....ssssrrrsss....", "..sshsssssssssss..", ".sshssssssssssssd.", ".sssssssssssssssd.", ".sssssssssssssssd.", ".sssssssssssssssd.", ".yyyyyyyyyyyyyyyy.", "ss..............sd", "ss..............sd", "ss..............sd", "s................d"], map: { ...STEEL$1, r: FLARE$3.m, y: AMBER$2.m } });
    stamp$2(f, { x: 7, y: 15, rows: ["ssssssssssssssss", "sshhsshhsshhsshh", "ssssssssssssssss", "hhsshhsshhsshhss", "ssssssssssssssss", "yyyyyyyttyyyyyyy", "dddddddddddddddd"], map: { ...STEEL$1, y: WOOD$1.d, t } });
    stamp$2(f, { x: 0, y: 10, rows: ["ddddddd", "dtttttd", "dtwwwtd", "dtwwwtd", "dttwttd", "dttwttd", ".dtttd.", "..dtd..", "...d..."], map: { d: STEEL$1.d, t: FLARE$3.m, w: WHITE$1 }, cls: "sh" });
  }
};
const WORK_CSS = `.c-read:is(.run,.act) .pg{transform-origin:0 50%;animation:leaf 1s steps(4,end) infinite}
@keyframes leaf{40%,60%{transform:scaleX(.15)}}
.c-write:is(.run,.act) .it{transform-origin:15% 100%;animation:pen .5s steps(2,end) infinite}
@keyframes pen{50%{transform:rotate(-9deg)}}
.c-test:is(.run,.act) .it{transform-origin:50% 100%;animation:pen 1s steps(5,end) infinite}
.c-test:is(.run,.act) .bub{animation:fizz 1s steps(5,end) infinite}
@keyframes fizz{0%{opacity:0;transform:translateY(2px)}40%{opacity:1}100%{opacity:0;transform:translateY(-2px)}}
.c-ship:is(.run,.act) .box{animation:float 1s steps(5,end) infinite}
.c-radio:is(.run,.act) .ant{animation:blink 1s steps(1) infinite}
:is(.c-radio,.c-lead):is(.run,.act) .sig{animation:blink .5s steps(1) infinite -.25s}
:is(.c-lead,.c-plan):is(.run,.act) .it{transform-origin:0 100%;animation:tilt 1s steps(2,end) infinite}
.c-review:is(.run,.act) .it{transform-origin:50% 100%;animation:fence .5s steps(2,end) infinite}
.c-design:is(.run,.act) .it{transform-origin:15% 100%;animation:fence .5s steps(2,end) infinite}
.c-guard:is(.run,.act) .sh{animation:float 1s steps(5,end) infinite}
`;

const CRAB_CSS = `<style>
.run .la{animation:st .5s steps(1) infinite}.run .lb{animation:st .5s steps(1) infinite -.25s}
.run .bd{animation:bob .5s steps(1) infinite -.125s}
:is(.run,.act) g{transform-box:fill-box}
:is(.run,.act) .bk{animation:st 1s steps(1) infinite -.5s}
@keyframes st{50%{transform:translateY(-1px)}}@keyframes bob{50%{transform:translateY(1px)}}
.c-fable:is(.run,.act){animation:float 1s steps(5,end) infinite}
.c-fable.run .la,.c-fable.run .lb,.c-fable.run .bd{animation:none}
.c-fable:is(.run,.act) .ant{animation:blink 1s steps(1) infinite}
.c-fable:is(.run,.act) .star{animation:blink .5s steps(1) infinite -.25s}
@keyframes float{50%{transform:translateY(-2px)}}@keyframes blink{50%{opacity:.15}}
.c-heavy:is(.run,.act) .it{animation:scan 1s steps(1) infinite}
.c-heavy:is(.run,.act) .gl{animation:blink 1s steps(1) infinite -.5s}
@keyframes scan{25%{transform:translate(-1px,1px)}50%{transform:translate(-2px,2px)}75%{transform:translate(-1px,1px)}}
.c-careful:is(.run,.act) .it{transform-origin:50% 100%;animation:twist .5s steps(2,end) infinite}
@keyframes twist{50%{transform:rotate(-30deg)}}
.c-medium:is(.run,.act) .pan{transform-origin:0 50%;animation:tilt 1s steps(2,end) infinite}
.c-medium:is(.run,.act) .egg{animation:flip 1s steps(3,end) infinite}
@keyframes tilt{20%,40%{transform:rotate(-12deg)}}@keyframes flip{30%{transform:translateY(-5px) scaleY(-1)}60%{transform:translateY(0)}}
.c-light.run .la{animation-duration:.25s}.c-light.run .lb{animation-duration:.25s;animation-delay:-.125s}
.c-light:is(.run,.act) .flag{transform-origin:0 50%;animation:wave .25s steps(1) infinite}
@keyframes wave{50%{transform:skewY(-12deg) scaleX(.85)}}
.c-explore:is(.run,.act) .it{transform-origin:50% 100%;animation:fence .5s steps(2,end) infinite}
@keyframes fence{50%{transform:rotate(25deg)}}
.c-other:is(.run,.act) .it{animation:float 1s steps(5,end) infinite}
${WORK_CSS}@media (prefers-reduced-motion: reduce){.run,.run g,.act,.act g{animation:none!important}}
</style>`;
const everyday$1 = (f, t, look) => {
  crabBody$1(f, { front: -4, cls: "it" }, look);
  stamp$2(f, { x: 7, y: 2, rows: [".......ww.......", "......wwww......", "....mmmmmmmm....", "..mmdmmdmmdmmd..", ".mmdmmdmmdmmdmm.", "mmdmmdmmdmmdmmdm", "mmmmmmmmmmmmmmmm", "cccccccccccccccc", "eeeeeeeeeeeeeeee"], map: { m: FLARE$3.m, d: FLARE$3.d, w: WHITE$1, c: WHITE$1, e: EDGE$4 } });
  stamp$2(f, { x: 7, y: 14, rows: [".ss..........ss.", ".ss..........ss.", "..ss........ss..", "...dddddddddd...", "...dlllttllld...", "dddddddddddddddd", "dddddddddddddddd", "llllllllllllllll"], map: { s: TIDE$2.d, d: TIDE$2.d, l: TIDE$2.m, t } });
  stamp$2(f, { x: 23, y: 4, rows: [".kkkk.", "ekkkke", "wwwwee", "wkkw.e", "wwwwee", "eeee.."], map: { k: "#6B3E1F", w: WHITE$1, e: EDGE$4 }, cls: "it" });
};
const COSTUMES$1 = {
  fable: (f, t, look) => {
    crabBody$1(f, { front: -4, cls: "it" }, look);
    f([6, 8, 18, 14], "rgba(169,214,245,.28)");
    stamp$2(f, { x: 7, y: 17, rows: ["llllllwwwwllllll", "ddddddwttwdddddd"], map: { l: LAGOON$2.m, d: LAGOON$2.d, w: WHITE$1, t } });
    f([6, 7, 18, 1], "#E6E8EE");
    f([5, 8, 1, 14], "#E6E8EE");
    f([24, 8, 1, 14], "#E6E8EE");
    f([6, 22, 18, 1], "#C9CCD2");
    f([8, 9, 2, 1], "#fff");
    f([8, 10, 1, 2], "#fff");
    f([14, 4, 2, 3], "#C9CCD2");
    f([13, 2, 4, 2], LAGOON$2.m, "ant");
    stamp$2(f, { x: 24, y: 4, rows: ["..ll..", ".llll.", "aaaaaa", ".lddl.", "..dd.."], map: { l: LAGOON$2.m, d: LAGOON$2.d, a: AMBER$2.m }, cls: "it" });
    f([28, 0, 1, 3], AMBER$2.m, "star");
    f([27, 1, 3, 1], AMBER$2.m, "star");
  },
  heavy: (f, t, look) => {
    crabBody$1(f, { front: -4, cls: "it" }, look);
    stamp$2(f, { x: 6, y: 3, rows: ["......bbbbbb......", "....bbcbbcbbbb....", "...bbbbbbbbbbbb...", "..bcbbcbbcbbcbbb..", ".bbbbbbbbbbbbbbbb.", "dddddddddddddddddd"], map: { b: LAGOON$2.m, c: LAGOON$2.d, d: LAGOON$2.d } });
    f([6, 9, 18, 1], t);
    stamp$2(f, { x: 7, y: 15, rows: ["dddddddddddddddd", "dmmmmmmmmmmmmmmd", "dmmmmmmmmmmmmmmd", ".dddddddddddddd."], map: { m: LAGOON$2.d, d: "#0B4A4D" } });
    stamp$2(f, { x: 22, y: 0, rows: [".aaaa.", "agggga", "agggga", "agggga", "agggga", ".aaaa."], map: { a: AMBER$2.m, g: "rgba(169,214,245,.75)" }, cls: "it" });
    f([24, 6, 2, 4], WOOD$1.d, "it");
    f([23, 1, 1, 2], "#fff", "gl");
  },
  careful: (f, t, look) => {
    crabBody$1(f, {}, look);
    stamp$2(f, { x: 6, y: 2, rows: ["......mmmmmm......", "....mmmmmllmmmm...", "...mmmmmllmmmmm...", "..mmmmmmllmmmmmmm.", "..mmmmmmmmmmmmmmm.", ".mmmmmmmmmmmmmmmmm", "dddddddddddddddddd", "dddddddddddddddddd"], map: { m: KILN$2.m, l: "#F6C2A6", d: KILN$2.d } });
    f([10, 6, 3, 2], t);
    stamp$2(f, { x: 7, y: 15, rows: ["mmmm........mmmm", "mmmm........mmmm", "wwww........wwww", "mmmm........mmmm", "mmmmm......mmmmm", "wwwww......wwwww", "ddddd......ddddd"], map: { m: KILN$2.d, w: WHITE$1, d: "#6E2C12" } });
    stamp$2(f, { x: 3, y: 7, rows: ["h..h", "hhhh", ".ss.", ".ss.", ".ss.", ".ss.", ".dd."], map: { h: STEEL$1.h, s: STEEL$1.s, d: STEEL$1.d }, cls: "it" });
  },
  medium: (f, t, look) => {
    crabBody$1(f, { front: -4, cls: "pan" }, look);
    stamp$2(f, { x: 6, y: 0, rows: ["........lll.......", ".......lllll......", ".wwwwgwwwwwwgwwwww", "wwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwww", "wwwwwgwwwwwggwwwww", ".wwwwgwwwwwggwwwww", ".bbbbbbbbbbbbbbbb.", ".eeeeeeeeeeeeeeee."], map: { w: WHITE$1, l: "#FBFAF6", g: "#D2D1C8", b: "#E4E2DA", e: EDGE$4 } });
    stamp$2(f, { x: 7, y: 15, rows: ["tttttttttttttttt", "ewwwwwttttwwwwwe", "ewwwwwwttwwwwwwe", "ewwkwwwwwwwwkwwe", "ewwwwwwwwwwwwwwe", "ewwkwwwwwwwwkwwe", "eeeeeeeeeeeeeeee"], map: { t, w: WHITE$1, e: EDGE$4, k: STEEL$1.d } });
    f([22, 8, 7, 2], "#4A4A48", "pan");
    f([22, 8, 7, 1], "#77777A", "pan");
    f([26, 10, 1, 1], "#4A4A48", "pan");
    f([24, 7, 3, 1], "#F5B731", "egg");
  },
  light: (f, t, look) => {
    crabBody$1(f, { front: -4 }, look);
    stamp$2(f, { x: 6, y: 4, rows: ["....rrrrrrrrrr....", "..rrrrrrwwrrrrrr..", ".rrrrrrrwwrrrrrrr.", ".rrrrrrrwwrrrrrrr.", ".rrrrrrrwwrrrrrrr.", ".dddddddddddddddd.", ".kkkkkkkkkkkkkkkkr"], map: { r: IRIS$2.m, w: WHITE$1, d: IRIS$2.d, k: INK$1 } });
    f([7, 15, 2, 7], IRIS$2.m);
    f([21, 15, 2, 7], IRIS$2.m);
    stamp$2(f, { x: 11, y: 15, rows: ["eeeeeeee", "ewwwkwwe", "ewwkkwwe", "ewwwkwwe", "ewwwkwwe", "eeeeeeee"], map: { e: EDGE$4, w: WHITE$1, k: t } });
    f([25, 0, 1, 10], STEEL$1.s);
    stamp$2(f, { x: 26, y: 0, rows: ["wkwk", "kwkw", "wkwk", "kwkw"], map: { w: "#F8F6F1", k: INK$1 }, cls: "flag" });
  },
  explore: (f, t, look) => {
    crabBody$1(f, {}, look);
    stamp$2(f, { x: 5, y: 3, rows: [".kk..............kk.", ".kkk....kkkk....kkk.", "..kkkkkkkwwkkkkkkk..", "..kkkkkkkkkkkkkkkk..", ".gggggggggggggggggg."], map: { k: LAGOON$2.d, w: WHITE$1, g: AMBER$2.m } });
    f([8, 10, 14, 1], INK$1);
    f([18, 11, 4, 3], INK$1);
    stamp$2(f, { x: 7, y: 15, rows: ["wwwwwwwwwwwwwwww", "llllllllllllllll", "wwwwwwwwwwwwwwww", "tttttttttttttttt", "tttttttttttttttt", "ttwwwwwwwwwwwwww", "tt.............."], map: { w: WHITE$1, l: LAGOON$2.m, t } });
    f([27, 5, 1, 9], STEEL$1.h, "it");
    f([28, 6, 1, 8], STEEL$1.d, "it");
    f([26, 14, 4, 1], AMBER$2.m, "it");
  },
  other: everyday$1,
  mate: (f, _t, look) => {
    crabBody$1(f, {}, look);
    stamp$2(f, { x: 7, y: 3, rows: [".......ww.......", "......wwww......", "....bbbbbbbb....", "..bbbbbbbbbbbb..", ".bbbbbbbbbbbbbb.", ".bbbbbbbbbbbbbb.", "rrrrrrrrrrrrrrrr"], map: { w: WHITE$1, b: "#3E8E7E", r: "#2E6B5F" } });
    stamp$2(f, { x: 7, y: 15, rows: ["bbbbbbbbbbbbbbbb", "rrrrrrrrrrrrrrrr", "..bb............", "..rr............", "..ww............"], map: { b: "#3E8E7E", r: "#2E6B5F", w: WHITE$1 } });
  }
};
const FACES$1 = {
  sleeping: [[9, 13, 2, 1], [19, 13, 2, 1]],
  working: undefined,
  happy: [[9, 12, 2, 1], [8, 13, 1, 1], [11, 13, 1, 1], [19, 12, 2, 1], [18, 13, 1, 1], [21, 13, 1, 1]],
  worried: [[9, 13, 2, 2], [19, 13, 2, 2]]
};
const SWEAT$1 = TIDE$2.m;
const CRAB_SCALE$2 = 1.1;
const outfitOf$1 = (costume) => COSTUMES$1[costume] ?? WORK_COSTUMES$1[costume] ?? everyday$1;
const ACCENT$1 = { fable: LAGOON$2.d, heavy: AMBER$2.m, careful: AMBER$2.m, medium: "#D8433B", light: IRIS$2.d, explore: "#D8433B", other: AMBER$2.m };
const overlaps$1 = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
function addBox$1(layers, box, c) {
  const at = layers.findLastIndex((l) => l.c === c);
  const isCovered = at < 0 || layers.slice(at + 1).some((l) => l.boxes.some((b) => overlaps$1(b, box)));
  if (isCovered)
    layers.push({ c, boxes: [box] });
  else
    layers[at]?.boxes.push(box);
}
function paint$1(opts, f) {
  const isKnown = Object.hasOwn(COSTUMES$1, opts.costume) || Object.hasOwn(WORK_COSTUMES$1, opts.costume);
  const key = isKnown ? opts.costume : "other";
  const worn = { ...opts.look ?? lookAt$1(0), face: opts.mood && FACES$1[opts.mood] };
  outfitOf$1(key)(f, opts.accent ?? ACCENT$1[key] ?? WORK_COLOR$1[key] ?? KILN$2.m, worn);
  if (opts.mood === "worried") {
    f([13, 10, 1, 1], SWEAT$1);
    f([12, 11, 2, 2], SWEAT$1);
  }
  return key;
}
const crab$1 = (x, y, opts) => {
  const groups = new Map([["bd", []]]);
  const f = (box, c, cls = "bd") => {
    const layers = groups.get(cls) ?? [];
    groups.set(cls, layers);
    addBox$1(layers, box, c);
  };
  const key = paint$1(opts, f);
  const drawn = (cls) => (groups.get(cls) ?? []).map((l) => `<path fill="${l.c}" d="${l.boxes.map(([bx, by, w, h]) => `M${bx} ${by}h${w}v${h}h-${w}z`).join("")}"/>`).join("");
  const group = (cls) => `<g class="${cls}">${drawn(cls)}</g>`;
  const props = [...groups.keys()].filter((k) => k !== "bd" && k !== "la" && k !== "lb" && k !== "bk");
  const body = `<g class="bd">${groups.has("bk") ? group("bk") : ""}${drawn("bd")}${props.map(group).join("")}</g>`;
  const walk = opts.isWalking ? " run" : opts.isBusy ? " act" : "";
  return `<g transform="translate(${x},${y}) scale(${opts.scale ?? CRAB_SCALE$2})" opacity="${opts.isDim ? 0.45 : 1}" shape-rendering="crispEdges"><g class="c-${key}${walk}">${body}${group("la")}${group("lb")}</g></g>`;
};

const FONT$2 = "-apple-system,BlinkMacSystemFont,'SF Pro Text',Inter,system-ui,sans-serif";
const ink$1 = (light, dark) => [`rgba(0,0,0,${light})`, `rgba(255,255,255,${dark})`];
const HI = ink$1(0.9, 0.92);
const MID = ink$1(0.68, 0.72);
const LO = ink$1(0.56, 0.52);
const TRACK$1 = ink$1(0.08, 0.1);
const NEUTRALS$3 = {
  t: HI,
  s: MID,
  m: LO,
  k: TRACK$1,
  card: ink$1(0.04, 0.05),
  chip: ink$1(0.04, 0.05)
};
const STROKES = {
  ln: ink$1(0.14, 0.14),
  "i-m": LO,
  "i-s": MID,
  rk: TRACK$1
};
const HEX_RADIX$4 = 16;
const TINT$2 = ["0.1", "0.16"];
const LINE$2 = ["0.32", "0.36"];
const alphaOf$4 = (hex, alpha) => `rgba(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), HEX_RADIX$4)).join(",")},${alpha})`;
const role$1 = (light, dark) => ({
  fg: [light, dark],
  tint: [alphaOf$4(light, TINT$2[0]), alphaOf$4(dark, TINT$2[1])],
  line: [alphaOf$4(light, LINE$2[0]), alphaOf$4(dark, LINE$2[1])]
});
const ROLES$4 = {
  read: role$1("#23629C", "#7FB6E8"),
  edit: role$1("#9C4423", "#E58A5F"),
  plan: role$1("#A2317B", "#E07BC0"),
  run: role$1("#6243C4", "#B19CF3"),
  search: role$1("#10696E", "#5CC8C2"),
  ok: role$1("#1F6C42", "#6FC593"),
  warn: role$1("#7F5800", "#E9B949"),
  danger: role$1("#B32336", "#F2727F")
};
const rulesOf = (side) => {
  const fills = Object.entries(NEUTRALS$3).map(([cls, pair]) => `.${cls}{fill:${pair[side]}}`);
  const strokes = Object.entries(STROKES).map(([cls, pair]) => `.${cls}{stroke:${pair[side]}}`);
  const roles = Object.entries(ROLES$4).map(([role, c]) => `.f-${role}{fill:${c.fg[side]}}.b-${role}{fill:${c.tint[side]}}.l-${role}{stroke:${c.line[side]}}.i-${role}{stroke:${c.fg[side]}}`);
  return [...fills, ...strokes, ...roles].join("");
};
const TIDEMARK_CSS = `<style>
${rulesOf(0)}
@media (prefers-color-scheme: dark){${rulesOf(1)}}
.live{animation:p 1.8s steps(9,end) infinite}@keyframes p{50%{opacity:.35}}
.chev{transition:transform .16s cubic-bezier(.2,.8,.2,1)}svg:hover .chev{transform:translateX(2px)}
@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}
</style>`;
const paneSvg = (W, H, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${TIDEMARK_CSS}${CRAB_CSS}${body}</svg>`;

const MARKS = {
  chatgpt: { rows: [".mmm.", "m.m.m", "mmmmm", "m.m.m", ".mmm."], c: "#0B6E55" },
  gemini: { rows: ["..m..", ".mmm.", "mmmmm", ".mmm.", "..m.."], c: "#2B57B8" },
  dimi: { rows: ["mmmmm..", "mm..mm.", "mm...mm", "mm...mm", "mm...mm", "mm..mm.", "mmmmm.."], c: "#7A5200" }
};
const CAP = { m: "#2B2A33", d: "#17161C" };
const HAPPY = [[9, 12, 2, 1], [8, 13, 1, 1], [11, 13, 1, 1], [19, 12, 2, 1], [18, 13, 1, 1], [21, 13, 1, 1]];
const DIGITS = [
  ["..m..", ".mm..", "..m..", "..m..", "..m..", "..m..", ".mmm."],
  [".mmm.", "m...m", "....m", "...m.", "..m..", ".m...", "mmmmm"],
  ["mmmm.", "....m", "....m", ".mmm.", "....m", "....m", "mmmm."],
  ["...m.", "..mm.", ".m.m.", "m..m.", "mmmmm", "...m.", "...m."],
  ["mmmmm", "m....", "mmmm.", "....m", "....m", "m...m", ".mmm."],
  [".mmm.", "m....", "m....", "mmmm.", "m...m", "m...m", ".mmm."],
  ["mmmmm", "....m", "...m.", "..m..", "..m..", "..m..", "..m.."],
  [".mmm.", "m...m", "m...m", ".mmm.", "m...m", "m...m", ".mmm."],
  [".mmm.", "m...m", "m...m", ".mmmm", "....m", "....m", ".mmm."]
];
function outsideRects(worker, at) {
  const rects = [];
  const f = (box, c, cls = "bd") => void rects.push([...box, c, cls]);
  const look = drawnLookOf$1({ id: at.id, outside: { worker } });
  const mark = MARKS[worker];
  crabBody$1(f, { front: -4, cls: "it" }, at.isDone ? { ...look, face: HAPPY } : look);
  stamp$2(f, { x: 7, y: 5, rows: ["...mmmmmmmmmm...", "..mmmmmmmmmmmm..", "..mmmmmmmmmmmm..", ".dddddddddddddddddd"], map: { m: CAP.m, d: CAP.d } });
  f([12, 6, 6, 1], mark.c);
  stamp$2(f, { x: 9, y: 15, rows: ["..........ww", "........ww..", "......ww....", "....ww......", "..ww........"], map: { w: WHITE$1 } });
  stamp$2(f, { x: 4, y: 18, rows: ["eeeeee", "ewwwwe", "ewmmwe", "eeeeee"], map: { e: EDGE$4, w: WHITE$1, m: mark.c } });
  const tall = mark.rows.length;
  f([26, tall + 1, 1, 14 - tall], WOOD$1.d, "it");
  stamp$2(f, { x: 22, y: 0, rows: ["eeeeeeeee", ...mark.rows.map(() => "ewwwwwwwe"), "eeeeeeeee"], map: { e: INK$1, w: WHITE$1 }, cls: "it" });
  stamp$2(f, { x: 26 - (tall - 1) / 2, y: 1, rows: mark.rows, map: { m: mark.c }, cls: "it" });
  const digit = DIGITS[Math.min(at.helpers ?? 0, DIGITS.length) - 1];
  if (digit !== undefined) {
    f([1, 0, 5, 9], mark.c);
    f([0, 1, 7, 7], mark.c);
    stamp$2(f, { x: 1, y: 1, rows: digit, map: { m: WHITE$1 } });
  }
  return rects;
}
const OUTSIDE_PIC = { w: 48, h: 42, scale: 1.5 };
function outsideCrabSvg(worker, at) {
  const paths = [];
  for (const [x, y, w, h, c] of outsideRects(worker, at)) {
    const last = paths.at(-1);
    const d = `M${x} ${y}h${w}v${h}h-${w}z`;
    if (last?.c === c)
      last.d += d;
    else
      paths.push({ c, d });
  }
  const body = paths.map((one) => `<path fill="${one.c}" d="${one.d}"/>`).join("");
  return paneSvg(OUTSIDE_PIC.w, OUTSIDE_PIC.h, `<g transform="scale(${OUTSIDE_PIC.scale})">${body}</g>`);
}

const HOME_LOOK = lookAt$1(0);
const SNOOZE = { x1: 27, y1: 6, x2: 30, y2: 2.6, size1: 4.8, size2: 3.5, min1: 9, min2: 7 };
const snoozeSvg = (x, y, scale) => {
  const big = Math.max(SNOOZE.min1, SNOOZE.size1 * scale);
  const small = Math.max(SNOOZE.min2, SNOOZE.size2 * scale);
  const z = (zx, zy, size) => `<text class="m" x="${x + zx * scale}" y="${y + zy * scale}" font-family="${FONT$2}" font-size="${size}" font-weight="700">z</text>`;
  return z(SNOOZE.x1, SNOOZE.y1, big) + z(SNOOZE.x2, SNOOZE.y2, small);
};
const homeCrab = (x, y, opts) => {
  const { mood } = opts.home;
  const body = crab$1(x, y, { ...restingDress$1(opts.home.kind), mood, scale: opts.scale });
  return mood === "sleeping" ? body + snoozeSvg(x, y, opts.scale) : body;
};

const CRAB$2 = { w: 36, h: 32 };
const PULSE = 12;
const PULSE_CORE = 3;
const stepsOf = (a) => {
  if (a.stepTotal)
    return `${a.stepDone ?? 0}/${a.stepTotal}${a.stepNote ? " · " + a.stepNote : ""}`;
  const own = countTasks(a.todos ?? []);
  if (!own.total)
    return "";
  const active = (a.todos ?? []).find((task) => task.status === "in_progress");
  return `${own.done}/${own.total}${active && isWorking(a) ? " · " + active.title : ""}`;
};
const UNNAMED = ["", "inherit"];
const hasModelName = (a) => !UNNAMED.includes(a.model ?? "");
const modelLine = (a) => {
  const round = a.round > 1 ? `${t().round} ${a.round}` : "";
  const model = hasModelName(a) ? modelName(a.model) : "";
  return [model, effortWord(a.effort), round].filter(Boolean).join(" · ");
};
const crabSvg$1 = (opts) => paneSvg(CRAB$2.w, CRAB$2.h, crab$1(1, 0, opts));
const CARD_CRAB = { w: 30, h: 28, scale: 0.92 };
const cardCrabSvg = (opts) => paneSvg(CARD_CRAB.w, CARD_CRAB.h, crab$1(1, 0, { ...opts, scale: CARD_CRAB.scale }));
const HERO_CRAB = { w: 70, h: 66, scale: 2.3 };
const heroCrabSvg = (home) => paneSvg(HERO_CRAB.w, HERO_CRAB.h, homeCrab(0, 2, { home, scale: HERO_CRAB.scale }));
const pulseSvg = () => {
  const c = PULSE / 2;
  return paneSvg(PULSE, PULSE, `<circle class="f-edit live" cx="${c}" cy="${c}" r="${PULSE_CORE}"/>`);
};
const OUTCOME = 12;
const outcomeSvg = (isOk) => {
  const path = isOk ? "M2.5 6.4 5 8.8 9.6 3.4" : "M3 3 9 9M9 3 3 9";
  return paneSvg(OUTCOME, OUTCOME, `<path class="${isOk ? "i-m" : "i-danger"} m-draw" d="${path}" pathLength="1" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`);
};
const plannedLine = (p) => {
  const [model = "", effort] = (TIER_MODEL$1[plannedTierOf(p.tier)] ?? "").split(" · ");
  const parts = [model, effort === undefined ? "" : effortWord(effort)];
  if (p.after.length)
    parts.push(t().after(p.after.join(", ")));
  return parts.filter(Boolean).join(" · ");
};
const STEP_ICON = 16;
const STEP_CELL = 1.8;
const STEP_PITCH = 2.2;
const STEP_LOOK = {
  read: ["eye", "read"],
  search: ["search", "search"],
  web: ["globe", "search"],
  service: ["plug", "search"],
  edit: ["pencil", "edit"],
  save: ["bookmark", "edit"],
  run: ["terminal", "run"],
  install: ["cube", "run"],
  github: ["branch", "run"],
  test: ["check", "ok"],
  agent: ["sparkle", "plan"],
  plan: ["list", "plan"],
  wait: ["clock", "warn"],
  ask: ["bell", "warn"],
  delete: ["trash", "danger"]
};
const stepIconSvg = (kind) => {
  const [glyph, role] = STEP_LOOK[kind];
  return paneSvg(STEP_ICON, STEP_ICON, pixelGlyph(glyph, { x: 0, y: 0, box: STEP_ICON, cell: STEP_CELL, pitch: STEP_PITCH, className: `f-${role}` }));
};

const SIZE = 12.5;
const LINE$1 = 16;
const PAD$5 = { x: 10, y: 8 };
const RADIUS$2 = 8;
const GAP$1 = 8;
const EDGE$3 = 4;
const MAX_W$1 = 300;
const BOLD = 1.08;
function wrap$1(text, maxW, max) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean).map((one) => fitText(one, SIZE, maxW))) {
    const next = line === "" ? word : `${line} ${word}`;
    if (textWidth(next, SIZE) <= maxW || line === "")
      line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== "")
    lines.push(line);
  if (lines.length <= max)
    return lines;
  const kept = lines.slice(0, max);
  kept[max - 1] = fitText(`${kept[max - 1]}…`, SIZE, maxW);
  return kept;
}
const widthOf$1 = (line) => textWidth(line.label === undefined ? line.text : `${line.label}  ${line.text}`, SIZE) * (line.isBold ? BOLD : 1);
function lay(lines, innerW) {
  return lines.flatMap((line) => {
    const labelW = line.label === undefined ? 0 : textWidth(`${line.label}  `, SIZE);
    const parts = wrap$1(line.text, innerW - labelW, line.max ?? 1);
    return parts.map((text, i) => ({ text, isBold: line.isBold === true, ...i === 0 && line.label !== undefined ? { label: line.label } : {}, ...line.tone === undefined ? {} : { tone: line.tone } }));
  });
}
const tspan = (l) => {
  const label = l.label === undefined ? "" : `<tspan class="cl">${xml$1(l.label)}</tspan><tspan>  </tspan>`;
  const cls = l.tone ?? "ct";
  return `${label}<tspan class="${cls}"${l.isBold ? ' font-weight="600"' : ""}>${xml$1(l.text)}</tspan>`;
};
function placed(target, size, box) {
  const right = box.width - (target.x + target.halfW + GAP$1) - EDGE$3;
  const left = target.x - target.halfW - GAP$1 - EDGE$3;
  const x = right >= size.w || right >= left ? target.x + target.halfW + GAP$1 : target.x - target.halfW - GAP$1 - size.w;
  const clampX = Math.min(Math.max(EDGE$3, x), box.width - EDGE$3 - size.w);
  const y = Math.min(Math.max(EDGE$3, target.y - size.h / 2), box.height - EDGE$3 - size.h);
  return { x: clampX, y };
}
function cardSvg(id, lines, target, box) {
  const room = Math.max(Math.max(target.x, box.width - target.x) - target.halfW - GAP$1 - EDGE$3 * 2, 140);
  const natural = Math.max(...lines.map(widthOf$1)) + PAD$5.x * 2;
  const w = Math.ceil(Math.min(MAX_W$1, room, natural));
  const laid = lay(lines, w - PAD$5.x * 2);
  const h = laid.length * LINE$1 + PAD$5.y * 2 - 2;
  const at = placed(target, { w, h }, box);
  const text = laid.map((l, i) => `<text x="${PAD$5.x}" y="${PAD$5.y + 11.5 + i * LINE$1}">${tspan(l)}</text>`).join("");
  return `<g class="cd cd-${id}" transform="translate(${at.x.toFixed(1)},${at.y.toFixed(1)})"><rect class="cbg" width="${w}" height="${h}" rx="${RADIUS$2}" filter="url(#csh)"/><g font-family="${FONT$2}" font-size="${SIZE}">${text}</g></g>`;
}
const hoverPair = (target, card) => `<rect class="hk" x="${(target.x - target.halfW).toFixed(1)}" y="${(target.y - target.halfH).toFixed(1)}" width="${(target.halfW * 2).toFixed(1)}" height="${(target.halfH * 2).toFixed(1)}" rx="6"/>${card}`;
const CARD_DEFS = '<filter id="csh" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#000" flood-opacity=".22"/></filter>';
const CARD_CSS = `<style>
.hk{fill:currentColor;color:#000;fill-opacity:0;cursor:default;transition:fill-opacity .12s ease-out}.hk:hover{fill-opacity:.06}
.cd{opacity:0;translate:0 6px;pointer-events:none;transition:opacity .14s ease-out,translate .22s cubic-bezier(.2,.8,.2,1)}.hk:hover+.cd{opacity:1;translate:0 0;transition-delay:.06s}
.lift{transition:translate .2s cubic-bezier(.2,.8,.2,1)}
.cbg{fill:rgba(255,255,255,.96);stroke:rgba(0,0,0,.14);stroke-width:1}.ct{fill:rgba(0,0,0,.9)}.cl{fill:rgba(0,0,0,.56)}
@media (prefers-color-scheme: dark){.hk{color:#fff}.cbg{fill:rgba(12,14,20,.9);stroke:rgba(255,255,255,.14)}.ct{fill:rgba(255,255,255,.92)}.cl{fill:rgba(255,255,255,.52)}}
</style>`;
const hopCss = (keys) => `<style>${keys.map((key) => `g:has(>.hk:hover+.cd-${key}) .lift-${key}{translate:0 -5px}`).join("")}</style>`;

const READ = ["Read", "Grep", "Glob", "LS", "WebFetch", "WebSearch", "NotebookRead"];
const EDIT = ["Edit", "Write", "MultiEdit", "NotebookEdit"];
const RUN = ["Bash", "BashOutput", "KillShell", "Monitor"];
const AGENT = ["Agent", "Task", "SendMessage"];
const kindOf = (tool) => {
  if (READ.includes(tool))
    return "read";
  if (EDIT.includes(tool))
    return "edit";
  if (RUN.includes(tool))
    return "run";
  return AGENT.includes(tool) ? "agent" : "other";
};
const KIND_GLYPH = { read: "◇", edit: "✎", run: "❯", agent: "◆", other: "•" };

const SECOND$4 = 1000;
const PATH$1 = /^[~.]?\//;
const agoOf = (ms) => ms < SECOND$4 ? t().now : t().ago(roughSpan(ms));
const AT_REST = { done: "done", failed: "failed", stopped: "failed", ended: "ended", silent: "quiet", waiting: "waiting" };
const stateOf$5 = (a, last) => {
  const rest = AT_REST[crewStateOf(a).kind];
  if (rest !== undefined)
    return rest;
  if (!last)
    return "starting";
  return last.endAt === undefined ? "call" : "thinking";
};
const waitWord = (crew) => {
  const words = t().waits;
  if (crew.waitsOn === "child" && crew.child !== undefined)
    return words.child(crew.child);
  return crew.waitsOn === "message" ? words.message : words.own;
};
const verbOf = (a, now) => {
  const { state, kind, at } = now;
  const s = t();
  const last = a.history?.at(-1);
  if (state === "call")
    return last?.why ?? last?.plain ?? s.doing[kind];
  if (state === "thinking")
    return s.thinking;
  if (state === "starting")
    return s.starting;
  if (state === "quiet")
    return stuckOf(a, at)?.reason ?? s.thinking;
  if (state === "waiting")
    return waitWord(crewStateOf(a));
  if (state === "ended")
    return s.rowEnded.gone;
  if (state === "done")
    return s.completed;
  return a.endReason === "aborted" ? s.aborted : s.failedNow;
};
function nowOf(a, at) {
  const last = a.history?.at(-1);
  const state = stateOf$5(a, last);
  const kind = last ? kindOf(last.tool) : "other";
  const isLatest = last !== undefined && last.tool === a.lastTool;
  const target = (isLatest ? a.lastDetail : undefined) ?? last?.target ?? "";
  const verb = verbOf(a, { state, kind, at });
  if (!last)
    return { state, kind, verb, tool: "", target: "", isPath: false, span: "" };
  const span = state === "call" ? roughSpan(at - last.at) : state === "quiet" || state === "waiting" ? "" : agoOf(at - last.at);
  const said = state === "call" ? undefined : last.why ?? (last.plain && doneOf(last.plain, plainLang()));
  if (said)
    return { state, kind, verb, tool: said, target: "", isPath: false, span };
  return { state, kind, verb, tool: last.tool, target, isPath: PATH$1.test(target), span };
}

function minutesText(ms) {
  const minutes = Math.max(1, Math.floor(ms / 60000));
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${t().hours(hours)} ${t().minutes(minutes % 60)}` : t().minutes(minutes);
}

function liveName(run) {
  const words = t().outside.live;
  return run.startedBy === "claude" && words.nicks[run.worker] !== words.names[run.worker] ? `${words.names[run.worker]} (${words.nicks[run.worker]})` : words.names[run.worker];
}
function liveNow(run) {
  const words = t().outside.live;
  if (run.state === "done")
    return run.ending === undefined ? words.done : words.dimi.endings[run.ending];
  if (run.state === "quiet")
    return run.worker === "dimi" ? words.dimi.quiet : words.quiet;
  return run.now === "" ? words.unknown : run.now;
}
function liveWhere(run) {
  const words = t().outside;
  const dimi = words.live.dimi;
  const ofDimi = [dimi.where[run.source ?? "worker"], run.mode === undefined ? "" : dimi.modes[run.mode]].filter(Boolean).join(" · ");
  const place = run.worker === "dimi" ? ofDimi : run.worker === "gemini" ? words.where.agy(run.title) : run.startedBy === "claude" ? words.live.where.exec : words.live.where.codexApp;
  return run.isThisProject || run.folder === "" ? place : `${place} · ${words.live.otherProject(run.folder)}`;
}
const liveBy = (run) => run.source === "web" && run.origin === "chat" ? "" : t().outside.live.by[run.origin];
const helpersOf$1 = (run) => [...run.helpers ?? []].sort((one, two) => Number(two.state === "working") - Number(one.state === "working"));
const workingOf = (run) => (run.helpers ?? []).filter((helper) => helper.state === "working").length;
function helpersSay(run) {
  const count = run.helpers?.length ?? 0;
  return count === 0 ? "" : t().outside.live.dimi.crew(workingOf(run), count - workingOf(run));
}
function helperText(helper) {
  const words = t().outside.live.dimi;
  const ending = helper.state === "failed" || helper.state === "cut" ? words.endings[helper.state] : "";
  return [helper.type, helper.task, words.steps(helper.steps), ending].filter(Boolean).join(" · ");
}

const pad$2 = (n) => String(n).padStart(2, "0");
const timeOf = (at) => {
  const date = new Date(at);
  return `${pad$2(date.getHours())}:${pad$2(date.getMinutes())}`;
};
const hrefOf$1 = (path) => fileUrl(encodeURI(slashed(path)));
const linkOf$1 = (path) => `[${baseName$3(path).replace(/([\\`*_[\]<>])/g, "\\$1")}](<${hrefOf$1(path)}>)`;
const filesMarkdown = (paths) => paths.filter(isRootedPath).map(linkOf$1).join(" · ");

const motion$4 = paneMotion();
function picture$2(ui, placed) {
  const { Svg } = ui;
  return h(Svg, {
    key: placed.key,
    ...motion$4.pic(placed.at, placed.pic, placed.opts)
  });
}

const homeAlt = (home) => `${HOME_LOOK.name}, ${t().crab.moods[home.mood]}`;
function headTree(ui, view) {
  const { Box, Button, Text } = ui;
  const { d, on } = view;
  const head = headOf$2(d);
  const isDrafting = d.panel.draft?.isOpen === true;
  return h(Box, {
    key: "head",
    flexDirection: "column",
    rowGap: view.layout.isDesktop ? 1 : 0
  }, h(Box, {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "flex-start",
    columnGap: 2,
    rowGap: 1
  }, h(Box, {
    flexShrink: 1
  }, h(Text, {
    size: "heading",
    weight: "semibold"
  }, head.title)), h(Box, {
    flexShrink: 0
  }, h(Button, {
    key: "new-task",
    plain: true,
    dimColor: isDrafting,
    label: `＋ ${t().newTask}`,
    onPress: on.onNewTask
  }))), head.why ? h(Text, null, head.why) : null, head.handed ? h(Text, {
    dimColor: true
  }, head.handed) : null, head.spent ? factsRow(ui, { key: "spent", lead: head.spent.lead, facts: head.spent.facts }) : null);
}
function attentionTree(ui, view) {
  const { Box, Button, Text } = ui;
  const att = view.d.attention;
  if (!att)
    return null;
  return h(Box, {
    key: "attention",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    columnGap: 2
  }, h(Box, {
    flexShrink: 1
  }, h(Text, null, h(Text, {
    bold: true
  }, att.name), h(Text, {
    color: att.role === "warn" ? "warning" : "error"
  }, ` ${att.reason}`), h(Text, {
    dimColor: true
  }, ` · ${att.title}`))), h(Box, {
    flexShrink: 0
  }, h(Button, {
    key: `look-${att.agentId}`,
    plain: true,
    label: t().look,
    onPress: () => view.on.onLook(att.agentId)
  })));
}
function factsRow(ui, o) {
  const { Box, Text } = ui;
  return h(Box, {
    key: o.key,
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 2
  }, o.lead ? h(Text, {
    key: "lead",
    dimColor: true
  }, `${o.lead}:`) : null, o.facts.map(([label, value], i) => h(Text, {
    key: `fact-${i}`
  }, label ? h(Text, {
    dimColor: true
  }, `${label} `) : null, h(Text, null, value))));
}
function sectionHead(ui, label) {
  const { Text } = ui;
  return h(Text, {
    key: `h-${label}`,
    dimColor: true,
    weight: "semibold"
  }, label);
}
function emptyTree$1(ui, view) {
  const { Box, Button, Text } = ui;
  const { layout, on } = view;
  const home = view.d.home;
  const s = t();
  const crab = layout.isDesktop && picture$2(ui, { key: "crab", at: "hero-crab", pic: { source: heroCrabSvg(home), alt: homeAlt(home), width: HERO_CRAB.w, height: HERO_CRAB.h } });
  return h(Box, {
    key: "empty",
    flexDirection: "row",
    columnGap: 2,
    alignItems: "center"
  }, crab, h(Box, {
    flexDirection: "column",
    rowGap: 1,
    flexShrink: 1
  }, h(Text, {
    size: "heading",
    weight: "semibold"
  }, crewedOf(view.d.chats).length > 0 ? s.chats.emptyHere : s.emptyTitle), h(Text, {
    dimColor: true
  }, s.empty), h(Box, {
    flexDirection: "row"
  }, h(Button, {
    key: "new-task",
    variant: "primary",
    label: `＋ ${s.newTask}`,
    onPress: on.onNewTask
  }))));
}

const TONE$1 = { working: "claude", quiet: "warning", done: undefined };
const ENDING_TONE = { failed: "error", cut: "warning" };
const toneOf$1 = (run) => run.ending === undefined ? TONE$1[run.state] : ENDING_TONE[run.ending];
const toned$3 = (tone) => tone === undefined ? { dimColor: true } : { color: tone };
const HELPER_GLYPH = { working: "●", done: "✓", failed: "✗", cut: "–" };
const HELPER_TONE = { working: "claude", done: undefined, failed: "error", cut: "warning" };
const stateWord = (run) => {
  const words = t().outside;
  if (run.ending !== undefined)
    return words.live.dimi.endings[run.ending];
  if (run.state === "working")
    return words.states.running;
  if (run.state === "quiet")
    return run.worker === "dimi" ? words.live.dimi.quietShort : words.short.wait;
  return words.states.done;
};
const pulse = () => ({ source: pulseSvg(), alt: t().isRunning, width: PULSE, height: PULSE });
function helpersTree(ui, run, key) {
  const { Box, Text } = ui;
  if (helpersSay(run) === "")
    return null;
  return h(Box, {
    key,
    flexDirection: "column"
  }, h(Text, {
    dimColor: true,
    wrap: "wrap"
  }, helpersSay(run)), helpersOf$1(run).map((helper) => h(Box, {
    key: `${key}-${helper.id}`,
    flexDirection: "row",
    columnGap: 1
  }, h(Box, {
    flexShrink: 0
  }, h(Text, {
    ...toned$3(HELPER_TONE[helper.state])
  }, HELPER_GLYPH[helper.state])), h(Box, {
    flexShrink: 1,
    minWidth: 0
  }, h(Text, {
    dimColor: helper.state !== "working",
    wrap: "wrap"
  }, `${helper.name} · ${helperText(helper)}`)))));
}
function markOf$2(ui, run, isDesktop) {
  const { Box, Text } = ui;
  if (!isDesktop)
    return h(Text, {
      ...toned$3(toneOf$1(run))
    }, run.state === "done" ? HELPER_GLYPH[run.ending ?? "done"] : "●");
  const isDone = run.state === "done" && run.ending === undefined;
  const pic = { source: outsideCrabSvg(run.worker, { id: run.id, isDone }), alt: liveName(run), width: OUTSIDE_PIC.w, height: OUTSIDE_PIC.h };
  return h(Box, {
    flexShrink: 0
  }, picture$2(ui, { key: "crab", at: `out-crab-${run.id}`, pic }));
}
function nameLine$1(ui, run, isDesktop) {
  const { Box, Text } = ui;
  const by = liveBy(run);
  return h(Box, {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 1
  }, h(Text, {
    bold: true
  }, liveName(run)), h(Box, {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 1
  }, isDesktop && run.state === "working" ? picture$2(ui, { key: "live", at: `out-live-${run.id}`, pic: pulse() }) : null, h(Text, {
    ...toned$3(toneOf$1(run))
  }, stateWord(run))), by === "" ? null : h(Text, {
    dimColor: true
  }, `· ${by}`));
}
function nowLine$1(ui, run) {
  const { Text } = ui;
  if (run.state === "done")
    return run.result === undefined ? null : h(Text, {
      maxLines: 3,
      wrap: "wrap"
    }, run.result);
  if (run.state === "quiet")
    return h(Text, {
      dimColor: true,
      wrap: "wrap"
    }, liveNow(run));
  if (run.now === "")
    return null;
  return h(Text, {
    maxLines: 2,
    wrap: "wrap"
  }, h(Text, {
    dimColor: true
  }, `${t().saysNow}: `), run.now);
}
function factsOf$3(run, now) {
  const s = t();
  const model = run.model === undefined ? "" : workerModelName(run.model);
  return [
    [s.time.toLocaleLowerCase(), minutesText((run.endedAt ?? now) - run.startedAt)],
    ...run.steps ? [[s.stepsWord, String(run.steps)]] : [],
    ...run.tokens ? [[s.tokensWord, fmtTokens(run.tokens)]] : [],
    ...model === "" ? [] : [[s.modelWord, model]]
  ];
}
function runRow(ui, run, at) {
  const { Box, Text } = ui;
  const key = `${at.key}-${run.worker}-${run.id}`;
  return h(Box, {
    key,
    flexDirection: "row",
    columnGap: at.isDesktop ? 2 : 1
  }, markOf$2(ui, run, at.isDesktop), h(Box, {
    flexDirection: "column",
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0
  }, nameLine$1(ui, run, at.isDesktop), run.task === "" ? null : h(Text, {
    wrap: "wrap"
  }, run.task), nowLine$1(ui, run), factsRow(ui, { key: "facts", facts: factsOf$3(run, at.now) }), h(Text, {
    dimColor: true,
    wrap: "wrap"
  }, liveWhere(run)), helpersTree(ui, run, `${key}-helpers`)));
}
function recentRow(ui, run, at) {
  const { Box, Text } = ui;
  const words = t().outside.live.dimi;
  const isOk = run.ending === undefined;
  const facts = [timeOf(run.updatedAt), minutesText(run.updatedAt - run.startedAt), ...run.steps ? [words.steps(run.steps)] : [], ...run.folder === "" ? [] : [run.folder]];
  return h(Box, {
    key: `${at.key}-past-${run.id}`,
    flexDirection: "row",
    columnGap: 1
  }, h(Box, {
    flexShrink: 0
  }, h(Text, {
    ...toned$3(toneOf$1(run))
  }, HELPER_GLYPH[run.ending ?? "done"])), h(Box, {
    flexDirection: "column",
    flexShrink: 1,
    minWidth: 0
  }, h(Text, {
    maxLines: 2,
    wrap: "wrap"
  }, run.task === "" ? liveName(run) : run.task), run.result === undefined ? null : h(Text, {
    dimColor: true,
    maxLines: 2,
    wrap: "wrap"
  }, run.result), h(Text, {
    wrap: "wrap"
  }, isOk ? null : h(Text, {
    ...toned$3(toneOf$1(run))
  }, `${stateWord(run)} · `), h(Text, {
    dimColor: true
  }, facts.join(" · ")))));
}
function outsideLiveTree(ui, runs, at) {
  const { Box, Text } = ui;
  const { live = [], recent = [] } = runs;
  if (live.length === 0 && recent.length === 0)
    return null;
  const words = t().outside.live;
  return h(Box, {
    key: at.key,
    flexDirection: "column",
    rowGap: at.isDesktop ? 2 : 1
  }, live.length === 0 ? null : h(Box, {
    key: "live",
    flexDirection: "column",
    rowGap: 1
  }, h(Text, {
    dimColor: true,
    weight: "semibold"
  }, words.title), live.map((run) => runRow(ui, run, at))), recent.length === 0 ? null : h(Box, {
    key: "recent",
    flexDirection: "column",
    rowGap: 1
  }, h(Text, {
    dimColor: true,
    weight: "semibold"
  }, words.dimi.recent), recent.map((run) => recentRow(ui, run, at))));
}

function toggleTree(ui, o) {
  const { Box, Button, Text } = ui;
  const state = [o.isOpen ? "▾" : "▸", o.note].filter(Boolean).join(" ");
  return h(Box, {
    key: `${o.key}-row`,
    flexDirection: "row",
    alignItems: "center",
    columnGap: 1
  }, h(Button, {
    key: o.key,
    plain: true,
    dimColor: true,
    label: o.label,
    onPress: o.onPress
  }), h(Text, {
    dimColor: true
  }, state));
}

const MAX_WAITING_ROWS = 3;
const MINUTES_PER_HOUR$1 = 60;
const spanOf$2 = (minutes) => {
  const s = t();
  if (minutes >= MINUTES_PER_HOUR$1)
    return s.hours(Math.floor(minutes / MINUTES_PER_HOUR$1));
  return minutes >= 1 ? s.minutes(minutes) : "";
};
const wrapOf$1 = (layout) => layout.isDesktop ? "wrap" : "truncate-end";
function waitingTree(ui, chats, layout) {
  const { Box, Text } = ui;
  const s = t().chats;
  const waiting = waitingOf(chats);
  if (!waiting.length)
    return null;
  const shown = waiting.slice(0, MAX_WAITING_ROWS);
  const rest = waiting.length - shown.length;
  return h(Box, {
    key: "chats-waiting",
    flexDirection: "column"
  }, sectionHead(ui, s.waitingTitle), shown.map((chat) => h(Text, {
    key: `wait-${chat.id}`,
    wrap: wrapOf$1(layout)
  }, h(Text, {
    bold: true
  }, chat.project), h(Text, {
    dimColor: true
  }, ` · ${chat.title || s.untitled} · `), h(Text, {
    color: "warning"
  }, s.waiting(spanOf$2(chat.minutes))))), rest > 0 && h(Text, {
    dimColor: true
  }, s.more(rest)));
}
const agentLine = (agent) => [agent.name, agent.title, spanOf$2(agent.minutes), agent.costUsd > 0 ? `≈${fmtCost(agent.costUsd)}` : ""].filter(Boolean).join(" · ");
function crewTree(ui, chats, layout) {
  const { Box, Text } = ui;
  const s = t().chats;
  const crewed = crewedOf(chats);
  if (!crewed.length)
    return null;
  return h(Box, {
    key: "chats-crew",
    flexDirection: "column"
  }, sectionHead(ui, s.agentsTitle), crewed.map((chat) => h(Box, {
    key: `crew-${chat.id}`,
    flexDirection: "column"
  }, h(Text, {
    wrap: wrapOf$1(layout)
  }, h(Text, {
    bold: true
  }, chat.project), h(Text, {
    dimColor: true
  }, ` · ${chat.title || s.untitled}`)), chat.agents?.map((agent) => h(Text, {
    key: `crew-${chat.id}-${agent.id}`,
    dimColor: true,
    wrap: wrapOf$1(layout)
  }, `  ${agentLine(agent)}`)))));
}
function quietTree(ui, view) {
  const { Box, Text } = ui;
  const s = t().chats;
  const quiet = quietOf(view.chats).filter((chat) => !chat.agents?.length);
  if (!quiet.length)
    return null;
  const shown = view.isOpen ? quiet : quiet.filter((chat) => chat.state === "working");
  return h(Box, {
    key: "chats-quiet",
    flexDirection: "column"
  }, toggleTree(ui, { key: "chats", label: s.title, isOpen: view.isOpen, note: String(quiet.length), onPress: view.onToggle }), shown.map((chat) => h(Text, {
    key: `chat-${chat.id}`,
    wrap: wrapOf$1(view.layout)
  }, h(Text, {
    bold: true
  }, chat.project), h(Text, {
    dimColor: true
  }, ` · ${chat.title || s.untitled} · ${chat.state === "working" ? spanOf$2(chat.minutes) || s.states.working : s.states.idle}`))));
}

const draftHead = (ui) => sectionHead(ui, t().newTask);
function draftTree(ui, view, on) {
  const { Box, Button, Input, Select, Text } = ui;
  const s = t();
  const chosen = chosenOf(view.types, view.draft);
  const frame = view.layout.isDesktop ? { borderStyle: "round", paddingX: 2, paddingY: 1 } : {};
  return h(Box, {
    key: "draft",
    flexDirection: "column",
    rowGap: 1,
    ...frame
  }, draftHead(ui), !chosen && h(Text, {
    dimColor: true
  }, s.noTypes), chosen && Select && h(Select, {
    key: "dispatch-type",
    label: s.agentLabel,
    options: view.types.map((type) => ({ value: type.name, label: type.name })),
    value: chosen.name,
    onSelect: on.onPickType
  }), chosen && h(Text, {
    dimColor: true,
    wrap: "truncate-end"
  }, `${sourceWord(chosen.source)} · ${describe(chosen)}`), chosen && Input && h(Input, {
    key: "dispatch-task",
    label: s.taskLabel,
    placeholder: s.taskHint,
    value: "",
    submitLabel: s.start,
    autoFocus: true,
    onSubmit: on.onStartTask
  }), view.draft?.notice && h(Text, {
    color: "warning"
  }, view.draft.notice), h(Box, {
    flexDirection: "row"
  }, h(Button, {
    key: "dispatch-cancel",
    plain: true,
    dimColor: true,
    label: s.cancel,
    onPress: on.onCancelTask
  })));
}

const FILE_HREF = /\]\(\s*(?:<(file:\/\/[^>\n]+)>|(file:\/\/[^)\s]+))(?:\s+(?:"[^"\n]*"|'[^'\n]*'|\([^)\n]*\)))?\s*\)/g;
const SCHEME$2 = /^file:\/\/(localhost)?(?=\/)/i;
const DRIVE_SLASH = /^\/(?=[A-Za-z]:\/)/;
const MAX_LINKS = 256;
const MAX_HREF = 2048;
const spellings = (href) => href.includes(" ") ? [href, href.replace(/ /g, "%20")] : [href];
function fileHrefs(text) {
  const hrefs = [...text.matchAll(FILE_HREF)].flatMap((match) => spellings(match[1] ?? match[2] ?? ""));
  return [...new Set(hrefs)].filter((href) => href !== "" && href.length <= MAX_HREF).slice(0, MAX_LINKS);
}
function pathOfHref(href) {
  if (!SCHEME$2.test(href))
    return null;
  try {
    const path = decodeURIComponent(href.replace(SCHEME$2, ""));
    return path.startsWith("/") && !path.includes("\x00") ? path.replace(DRIVE_SLASH, "") : null;
  } catch {
    return null;
  }
}
function fileLinkProps(text, at) {
  const hrefs = fileHrefs(text).filter((href) => {
    const path = pathOfHref(href);
    return path !== null && fileSide(path, { cwd: at.cwd }) === "outside";
  });
  if (hrefs.length === 0)
    return {};
  const paths = new Set(hrefs.map(pathOfHref).filter((path) => path !== null));
  return {
    pressableLinks: hrefs,
    onLinkPress: (link) => {
      const path = pathOfHref(link.href);
      if (path !== null && paths.has(path))
        at.open(path);
    }
  };
}

let mainTranscript = "";
const agentLogPath = (transcript, agentId) => transcript.endsWith(".jsonl") && agentId ? `${transcript.slice(0, -".jsonl".length)}/subagents/agent-${agentId}.jsonl` : "";
const linkOf = (path) => `[${baseName$3(path)}](<${fileUrl(encodeURI(slashed(path)))}>)`;
function logLink(ui, o) {
  return h(ui.Markdown, {
    key: o.key,
    dimColor: true,
    text: o.text,
    ...o.links ? fileLinkProps(o.text, o.links) : {}
  });
}
const writtenOf = (a) => (a.files ?? []).filter((file) => file.edits > 0).length;
function aboutTree(ui, a, at = {}) {
  const { planSaid } = at;
  const { Box, Text, Markdown } = ui;
  if (a.isMain === true)
    return null;
  const s = t();
  const step = a.planStep;
  const why = step === undefined ? s.aboutForRequest : s.rowPlan(step.at, step.of, step.subject);
  const path = agentLogPath(mainTranscript, a.agentId);
  const line = (label, text) => h(Text, {
    wrap: "wrap"
  }, h(Text, {
    dimColor: true
  }, `${label}: `), h(Text, null, text));
  return h(Box, {
    key: `about-${a.id}`,
    flexDirection: "column",
    rowGap: 0
  }, isWorking(a) && step !== undefined && step.subject === planSaid ? null : line(s.aboutWhy, why), path !== "" && Markdown ? logLink(ui, { key: `about-log-${a.id}`, text: `${s.aboutLog}: ${s.aboutLogText}: ${linkOf(path)}`, ...at.links ? { links: at.links } : {} }) : null, line(s.aboutLearns, s.aboutLearnsText(writtenOf(a))));
}

const SENTENCES = 1;
const MAX_CHARS = 200;
const ROOTED = /(?<![\p{L}\p{N}_.:/-])(?:~|\.{1,2})?\/(?:[\p{L}\p{N}_.@*{},-]+\/)+[\p{L}\p{N}_.@*{},-]+/gu;
const RELATIVE = /(?<![\p{L}\p{N}_.:/-])(?:[\p{L}\p{N}_.@-]+\/){2,}[\p{L}\p{N}_@-]+\.[\p{L}\p{N}]+/gu;
const fileName = (path) => path.split("/").filter(Boolean).at(-1) ?? path;
const shortenPaths = (text) => text.replace(ROOTED, fileName).replace(RELATIVE, fileName);
const SENTENCE_END = /[.!?…](?=\s|$)/g;
const plainOf = (text) => text.split(`
`).filter((line) => !/^\s*#{1,6}\s/.test(line)).map((line) => line.replace(/^\s*(>\s*|[-*+]\s+|(\*\*|__)?\d+[.)]\s+)/, "").trim()).filter((line) => line !== "" && !/^(```|---|\|)/.test(line)).join(" ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/(\*\*|__|`)/g, "").replace(/\s+/g, " ").trim();
const atWord = (text, max) => {
  if (text.length <= max)
    return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > 0 ? cut.slice(0, space) : cut).replace(/[,;:]$/, "")}…`;
};
function findingOf(answer) {
  const text = shortenPaths(plainOf(answer ?? ""));
  if (text === "")
    return "";
  const ends = [...text.matchAll(SENTENCE_END)].map((m) => (m.index ?? 0) + 1);
  const end = ends[SENTENCES - 1] ?? text.length;
  return atWord(text.slice(0, end), MAX_CHARS);
}
const LONG_RUN = /[^\s]{28,}/g;
const WRAP_AFTER = /([/,_=&])/g;
const ZERO_WIDTH_SPACE = "​";
const breakable = (text) => text.replace(LONG_RUN, (run) => run.replace(WRAP_AFTER, `$1${ZERO_WIDTH_SPACE}`));
const BRIEF_LINES = 3;
const BRIEF_CHARS = 240;
function briefFold(brief) {
  const lines = brief.split(`
`).filter((line) => line.trim() !== "");
  const head = lines.slice(0, BRIEF_LINES).join(`
`);
  if (head.length <= BRIEF_CHARS && lines.length <= BRIEF_LINES)
    return { text: brief, isFolded: false };
  if (head.length <= BRIEF_CHARS)
    return { text: head, isFolded: true };
  const ends = [...head.slice(0, BRIEF_CHARS).matchAll(SENTENCE_END)].map((m) => (m.index ?? 0) + 1);
  const end = ends.at(-1) ?? 0;
  return { text: end > BRIEF_CHARS / 2 ? head.slice(0, end) : atWord(head, BRIEF_CHARS), isFolded: true };
}
const REPORT_CHARS = 420;
const REPORT_BLOCKS = 3;
function reportFold(report) {
  const blocks = [];
  for (const part of report.trim().split(/\n\s*\n/)) {
    const last = blocks.at(-1);
    const isOpenFence = last !== undefined && (last.match(/^```/gm)?.length ?? 0) % 2 === 1;
    if (isOpenFence)
      blocks[blocks.length - 1] = `${last}

${part}`;
    else
      blocks.push(part);
  }
  const kept = [];
  let size = 0;
  for (const block of blocks) {
    if (kept.length > 0 && (size + block.length > REPORT_CHARS || kept.length >= REPORT_BLOCKS))
      break;
    kept.push(block);
    size += block.length;
  }
  return kept.length < blocks.length ? { text: kept.join(`

`), isFolded: true } : { text: report, isFolded: false };
}

function sectionTree$1(ui, o) {
  const { Box, Text } = ui;
  return h(Box, {
    key: o.key,
    flexDirection: "column",
    rowGap: 0
  }, h(Text, {
    dimColor: true,
    weight: "semibold",
    size: "footnote"
  }, o.title), o.body);
}
const foldPress = (ui, o) => toggleTree(ui, { key: o.key, label: t().showAll, isOpen: o.isOpen, onPress: o.onPress });
function briefTree(ui, a, ctx) {
  const { Box, Text } = ui;
  if (!a.brief)
    return null;
  const s = t();
  const isWhole = ctx.briefOpen === a.id;
  const fold = briefFold(a.brief);
  const text = isWhole || !fold.isFolded ? a.brief : fold.text;
  const body = h(Box, {
    flexDirection: "column",
    rowGap: 0
  }, h(Text, null, ctx.isDesktop ? breakable(text) : text), fold.isFolded && foldPress(ui, { key: `brief-${a.id}`, isOpen: isWhole, onPress: () => ctx.onBrief(a.id) }));
  return sectionTree$1(ui, { key: `brief-box-${a.id}`, title: a.isAsked ? s.you : s.brief, body });
}
const turnsOf = (a) => a.thread ?? (a.answer && a.status === "done" ? [{ from: "agent", text: a.answer, at: a.endedAt ?? a.startedAt }] : []);
function answerTree(ui, a, o) {
  const { Box, Text } = ui;
  const isWhole = o.ctx.reportOpen === a.id;
  const fold = o.isLast ? reportFold(o.turn.text) : { text: o.turn.text, isFolded: false };
  const text = isWhole ? o.turn.text : fold.text;
  const words = ui.Markdown ? h(ui.Markdown, {
    key: `${o.key}-md`,
    text
  }) : h(Text, null, text);
  if (!fold.isFolded)
    return words;
  return h(Box, {
    key: o.key,
    flexDirection: "column",
    rowGap: 0
  }, words, foldPress(ui, { key: `report-${a.id}`, isOpen: isWhole, onPress: () => o.ctx.onReport(a.id) }));
}
function turnTree(ui, a, o) {
  const { Box, Text } = ui;
  const key = `turn-${o.i}`;
  const answer = o.turn.from === "agent" && answerTree(ui, a, { turn: o.turn, key: `${key}-words`, isLast: o.isLast, ctx: o.ctx });
  if (o.turn.from === "agent" && o.i === 0)
    return h(Box, {
      key,
      flexDirection: "column"
    }, answer);
  const who = o.turn.from === "you" ? t().you : lookOf$3(a).name;
  return h(Box, {
    key,
    flexDirection: "column"
  }, h(Text, {
    bold: true
  }, who), answer || h(Text, null, o.ctx.isDesktop ? breakable(o.turn.text) : o.turn.text));
}
const isAwaited = (a, turns, isNowShown) => turns.at(-1)?.from === "you" || isWorking(a) && !isNowShown && a.outside === undefined;
function tailTree$1(ui, a, o) {
  const { turns, isNowShown } = o;
  const { Text } = ui;
  const s = t();
  const isQuiet = stuckOf(a, o.at)?.isQuiet === true;
  if (a.status !== "failed" && !isQuiet && isAwaited(a, turns, isNowShown))
    return h(Text, {
      key: "tail",
      color: "claude"
    }, `● ${s.answering(lookOf$3(a).name)}`);
  if (a.status !== "failed" || isNowShown)
    return null;
  return h(Text, {
    key: "tail",
    color: "error"
  }, `${s.cheerFailed} · ${a.endReason === "aborted" ? s.aborted : s.failedNow}`);
}
function answersTree(ui, a, ctx) {
  const turns = turnsOf(a);
  const lastAgent = turns.map((turn) => turn.from).lastIndexOf("agent");
  return [
    ...turns.map((turn, i) => turnTree(ui, a, { turn, i, isLast: i === lastAgent, ctx })),
    tailTree$1(ui, a, { turns, isNowShown: ctx.isNowShown, at: ctx.at })
  ].filter(Boolean);
}

const AT$1 = String.raw`(?:^|[/\s"'=])`;
const END = String.raw`(?=[\s"'|;)]|$)`;
const SECRET_PATH = new RegExp([
  String.raw`${AT$1}\.env(rc)?(\.[\w.-]+)?${END}`,
  String.raw`${AT$1}[^\s"']*\.(pem|p12|pfx|jks)${END}`,
  String.raw`(^|/)[^/\s"']+\.key${END}`,
  String.raw`${AT$1}id_(rsa|dsa|ecdsa|ed25519)(?!\.pub)`,
  String.raw`${AT$1}[^/\s"']*credentials[^/\s"']*\.(json|ya?ml|toml|ini|xml)${END}`,
  String.raw`(^|/)credentials${END}`,
  String.raw`secrets?\.(json|ya?ml|toml)${END}`,
  String.raw`${AT$1}service-account[^/\s"']*\.json${END}`,
  String.raw`${AT$1}\.(npmrc|netrc|pgpass)${END}`
].join("|"), "i");
const SECRET_ENV = /\b[A-Z0-9_]*(KEY|TOKEN|SECRET)[A-Z0-9_]*=["']?(?!\d+\b)[^\s"'`]{12,}|\b[A-Z0-9_]*(PASSWORD|PASSWD|PASS|PWD)[A-Z0-9_]*=["']?(?!\d+\b)(?![/~$])[^\s"'`]{4,}|\b[A-Z0-9_]*(KEY|TOKEN|SECRET)[A-Z0-9_]*\s+=\s+["'](?=[^"'\s]*\d)(?=[^"'\s]*[A-Za-z])[^"'\s.]{16,}["']|_authToken\s*=/;
const SECRET_SENT = /authorization:|x-api-key:|cookie:|bearer\s+\S|\s(-u|--user)\s+\S+:\S+|\b[a-z][\w+.-]*:\/\/[^\s/:@]+:[^\s/@]+@|[?&](token|key|access_token|api_key|apikey|secret|password)=[^&\s]+|--(token|password|api-key|secret)\b|\b(mysql|mysqldump|mysqladmin|psql)\b[^\n]*\s-p[^\s-]\S*/i;
const SECRET_SHAPE = /-----BEGIN [A-Z ]*PRIVATE KEY|\bAKIA[0-9A-Z]{16}\b|\bgithub_pat_\w{20,}|\bgh[pousr]_\w{20,}|\bglpat-[\w-]{20,}|\bAIza[\w-]{30,}|\bnpm_\w{30,}|\bxox[abprs]-[\w-]{8,}|\b[sr]k_live_\w{8,}|\bhf_\w{20,}|\bwhsec_\w{16,}|\bsk-[\w-]{16,}|\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}/;
const SECRET_NAMED = /(?:^|[^\w.])(?:db\.)?(?:password|passwd|secret|client_secret|api_?key|access_?token|auth_?token)["']?\s*[:=]\s*["'`]?([^\s"'`,;)}\]]+)/gi;
const TYPE_WORD = /^(string|number|boolean|bigint|unknown|any|null|undefined|true|false|[A-Z][A-Za-z]*(\[\])?)$/;
const NAMED_LEAST = 6;
const isNamed$1 = (text) => [...text.matchAll(SECRET_NAMED)].some((found) => {
  const value = found[1] ?? "";
  return value.length >= NAMED_LEAST && !TYPE_WORD.test(value);
});
const CONTENT = [SECRET_ENV, SECRET_SENT, SECRET_SHAPE];
const isSecretContent = (texts) => texts.some((text) => CONTENT.some((pattern) => pattern.test(text)) || isNamed$1(text));
const isSecret = (texts) => texts.some((text) => SECRET_PATH.test(text)) || isSecretContent(texts);

const filesShown = (files) => {
  const latest = [...files].sort((x, y) => y.at - x.at);
  return [...latest.filter((f) => f.edits > 0), ...latest.filter((f) => f.edits === 0)];
};
const touchedPaths = (d) => filesShown(d.list.find((a) => a.id === d.panel.selected)?.files ?? []).map((f) => f.path).filter(isRootedPath);

const STEPS_SHOWN$1 = 5;
const FILES_SHOWN$2 = 6;
const NOW_KEY = { call: "claude", thinking: "claude", starting: "claude", quiet: "warning", failed: "error" };
const capital$1 = (s) => upper$2(s.charAt(0)) + s.slice(1);
const wrapOf = (ctx) => ctx.isDesktop ? "wrap" : "truncate-end";
function nowTree(ui, a, ctx) {
  const { Box, Text } = ui;
  const now = nowOf(a, ctx.at);
  const stuck = stuckOf(a, ctx.at);
  const quiet = stuck?.isQuiet === true ? stuck.reason : undefined;
  const key = quiet === undefined ? NOW_KEY[now.state] : "warning";
  const steps = stepsOf(a);
  return h(Box, {
    key: `now-${a.id}`,
    flexDirection: "column"
  }, h(Text, {
    wrap: wrapOf(ctx)
  }, h(Text, {
    bold: true,
    ...key === undefined ? {} : { color: key }
  }, capital$1(quiet ?? now.verb)), now.span && quiet === undefined ? h(Text, {
    dimColor: true
  }, ` · ${now.span}`) : null), steps ? h(Text, {
    wrap: wrapOf(ctx)
  }, h(Text, {
    dimColor: true
  }, `${t().tasks} `), h(Text, null, steps)) : null);
}
const outcomeOf = (e, isLive) => {
  if (e.endAt !== undefined)
    return e.isError ? { glyph: "✗", key: "error" } : { glyph: "✓", key: "success" };
  return isLive ? { glyph: "…", key: "claude" } : { glyph: "—" };
};
const KIND_KEY = { read: "suggestion", edit: "claude", run: "permission", agent: "merged" };
function glyphOf$3(ui, tool) {
  const kind = kindOf(tool);
  const key = KIND_KEY[kind];
  return h(ui.Text, {
    ...key === undefined ? { dimColor: true } : { color: key }
  }, KIND_GLYPH[kind]);
}
function kindIcon(ui, e) {
  const kind = kindOf$2(e.tool, { command: e.target, file_path: e.path });
  return h(ui.Svg, {
    key: "kind",
    source: stepIconSvg(kind),
    alt: kindWord(kind, plainLang()),
    width: STEP_ICON,
    height: STEP_ICON
  });
}
function stepTree(ui, e, ctx) {
  const { Box, Text } = ui;
  const outcome = outcomeOf(e, ctx.isLive);
  const plain = e.plain && e.endAt !== undefined ? doneOf(e.plain, plainLang()) : e.plain;
  const said = e.why ?? plain ?? [e.tool, e.target].filter(Boolean).join(" ");
  const key = e.id ?? String(ctx.index);
  const icon = ctx.isDesktop && ui.Svg ? kindIcon(ui, e) : glyphOf$3(ui, e.tool);
  return h(Box, {
    key: `ev-${key}`,
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row",
    alignItems: "flex-start",
    columnGap: 1
  }, h(Box, {
    flexShrink: 0
  }, icon), h(Box, {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0
  }, h(Text, {
    wrap: wrapOf(ctx)
  }, ctx.isDesktop ? breakable(said) : said)), h(Box, {
    flexShrink: 0
  }, h(Text, {
    dimColor: true,
    size: "footnote"
  }, timeOf(e.at))), h(Box, {
    flexShrink: 0
  }, h(Text, {
    ...outcome.key === undefined ? { dimColor: true } : { color: outcome.key }
  }, outcome.glyph))), ctx.isDesktop ? aimLines(ui, e) : null);
}
const AIM_ROWS = 2;
function aimLines(ui, e) {
  const { Box, Text } = ui;
  const aim = e.path ?? e.target;
  if (isSecret([aim]) || isSecretContent([e.because ?? ""]))
    return null;
  return h(Box, {
    key: "aim",
    flexDirection: "column"
  }, aim === "" && e.tool === "" ? null : h(Text, {
    dimColor: true,
    maxLines: AIM_ROWS
  }, `${e.tool} `, breakable(aim)), e.because ? h(Text, {
    dimColor: true,
    maxLines: AIM_ROWS
  }, e.because) : null);
}
function stepsTree(ui, a, ctx) {
  const { Box } = ui;
  const list = a.history ?? [];
  const isAll = ctx.logOpen === a.id;
  const first = isAll ? 0 : Math.max(0, list.length - STEPS_SHOWN$1);
  const isLive = isOpen(a);
  const count = list.length < a.toolCount ? `${list.length}/${a.toolCount}` : String(list.length);
  const shown = list.slice(first).map((e, i) => ({ e, index: first + i })).reverse();
  return h(Box, {
    key: `steps-${a.id}`,
    flexDirection: "column",
    rowGap: ctx.isDesktop ? 1 : 0
  }, shown.map(({ e, index }) => stepTree(ui, e, { ...ctx, id: a.id, isLive, index })), list.length > STEPS_SHOWN$1 && toggleTree(ui, { key: `log-${a.id}`, label: t().logOpen, isOpen: isAll, note: isAll ? "" : count, onPress: () => ctx.onLog(a.id) }));
}
function fileText(ui, f) {
  const { Text } = ui;
  const kind = f.edits ? "edit" : "read";
  const counts = [f.edits ? `${KIND_GLYPH.edit}${f.edits}` : "", f.reads ? `${KIND_GLYPH.read}${f.reads}` : ""].filter(Boolean).join(" ");
  return h(Text, {
    key: `file-${f.path}`,
    wrap: "truncate-middle"
  }, h(Text, {
    dimColor: true
  }, `${KIND_GLYPH[kind]} `), h(Text, null, shortPath$1(f.path)), h(Text, {
    dimColor: true
  }, `  ${counts}`));
}
function fileRow$2(ui, f, at) {
  const counts = [f.edits ? t().fileEdits(f.edits) : "", f.reads ? t().fileReads(f.reads) : ""].filter(Boolean).join(" · ");
  const where = shortPath$1(f.path).replace(/[^/]*$/, "").replace(/\/$/, "");
  const after = [where, counts].filter(Boolean).join(" · ");
  return fileRef(ui, {
    path: f.path,
    key: `file-${at.id}-${f.path}`,
    cwd: at.refs.cwd,
    ...at.refs.editor ? { editor: at.refs.editor } : {},
    onOpen: () => at.refs.open(f.path),
    now: at.refs.now,
    isCardless: at.refs.isCardless,
    isAbove: true,
    ...at.refs.peeks[f.path] ? { peek: at.refs.peeks[f.path] } : {},
    after: [after === "" ? null : h(ui.Text, {
      dimColor: true,
      wrap: "wrap"
    }, after)]
  });
}
function filesTree(ui, a, ctx) {
  const { Box, Text } = ui;
  const all = filesShown(a.files ?? []);
  if (!all.length)
    return null;
  const shown = all.slice(0, FILES_SHOWN$2);
  const more = all.length - shown.length;
  const links = shown.map((f) => filesMarkdown([f.path])).filter(Boolean).map((link) => `- ${link}`).join(`
`);
  const isLinks = ctx.isDesktop && ui.Markdown && links !== "";
  const refs = ctx.isDesktop && ctx.files ? ctx.files : null;
  let list = shown.map((f) => fileText(ui, f));
  if (refs)
    list = shown.map((f) => fileRow$2(ui, f, { id: a.id, refs }));
  else if (isLinks)
    list = [h(ui.Markdown, {
      key: `file-links-${a.id}`,
      text: links
    })];
  return h(Box, {
    key: `files-${a.id}`,
    flexDirection: "column"
  }, list, more > 0 && h(Text, {
    dimColor: true
  }, t().moreFiles(more)));
}

const limitShareOf = (a, limit) => shareOf$1(a.costUsd, limit);
const metricsLine = (a, facts) => {
  const s = t();
  const cost = costText$2(a);
  const share = cost === "" ? null : limitShareOf(a, facts.limit);
  return [
    `${s.context} ${s.pct(ctxOf(a))}`,
    `${fmtTokens(a.tokens)} ${s.tokensWord}`,
    share === null ? "" : s.agentShare(`≈${s.pct(shareNumber(share))}`)
  ].filter(Boolean).join(" · ");
};

const SIDE_BY_SIDE_PX = 480;
function metricsTree(ui, a, ctx) {
  const { Text } = ui;
  const helper = a.outside && modelLine(a) !== "" ? t().outside.helperModel(modelLine(a)) : "";
  const line = [helper, metricsLine(a, { limit: ctx.limit, at: ctx.at })].filter(Boolean).join(" · ");
  return h(Text, {
    dimColor: true,
    wrap: ctx.isDesktop ? "wrap" : "truncate-end"
  }, line);
}
function actionsTree(ui, a, ctx) {
  const { Box, Button, Input } = ui;
  if (a.isMain === true)
    return null;
  const s = t();
  const name = lookOf$3(a).name;
  const isRunning = isOpen(a);
  const field = a.outside === undefined && Input && h(Input, {
    key: `send-${a.id}`,
    label: s.message,
    placeholder: isRunning ? s.messageTo(name) : s.followUp(name),
    value: "",
    submitLabel: s.send,
    onSubmit: (text) => ctx.onSend(a.id, text)
  });
  if (!isRunning)
    return field ? h(Box, {
      key: `actions-${a.id}`,
      flexDirection: "column"
    }, field) : null;
  const button = h(Button, {
    key: `stop-${a.id}`,
    variant: "secondary",
    label: s.stopWho(name),
    onPress: () => ctx.onStop(a.id)
  });
  const stop = stopWithNote(ui, a, button);
  if (!ctx.isDesktop || ctx.inner < SIDE_BY_SIDE_PX) {
    return h(Box, {
      key: `actions-${a.id}`,
      flexDirection: "column",
      rowGap: ctx.isDesktop ? 1 : 0
    }, field, h(Box, {
      flexDirection: "row",
      justifyContent: ctx.isDesktop ? "flex-end" : "flex-start"
    }, stop));
  }
  return h(Box, {
    key: `actions-${a.id}`,
    flexDirection: "row",
    alignItems: "center",
    columnGap: 1
  }, field && h(Box, {
    flexDirection: "column",
    flexGrow: 1,
    flexShrink: 1
  }, field), stop);
}
function stopWithNote(ui, a, button) {
  const { Box, Text } = ui;
  const view = a.outside?.worker === "gemini" ? outsideWords(a, t()) : undefined;
  if (view === undefined)
    return button;
  return h(Box, {
    flexDirection: "column",
    alignItems: "flex-end",
    flexShrink: 1
  }, button, h(Text, {
    dimColor: true
  }, t().outside.stopNote(view.app)));
}
const isNowShown = (a) => (a.history?.length ?? 0) > 0 && a.outside === undefined && (a.status !== "done" || !a.answer);
function nowSection(ui, a, ctx) {
  if (!isNowShown(a))
    return null;
  return sectionTree$1(ui, { key: `now-box-${a.id}`, title: isOpen(a) ? t().saysNow : t().saysEnded, body: nowTree(ui, a, ctx) });
}
function workerTree(ui, a, ctx) {
  const run = ctx.workerRuns?.[a.id];
  return run === undefined ? null : helpersTree(ui, run, `worker-${a.id}`);
}
function resultTree(ui, a, ctx) {
  const { Box } = ui;
  const s = t();
  const answers = answersTree(ui, a, { ...ctx, isNowShown: isNowShown(a) });
  if (answers.length === 0)
    return null;
  const title = isOpen(a) ? s.lastSaid : kindOf$3(a) === "done" ? s.saysFound : s.saysEnded;
  return sectionTree$1(ui, { key: `result-${a.id}`, title, body: h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, answers) });
}
function footTree(ui, a, ctx) {
  const { Box } = ui;
  return h(Box, {
    key: `foot-${a.id}`,
    flexDirection: "column",
    rowGap: 0
  }, aboutTree(ui, a, { ...ctx.planSaid === undefined ? {} : { planSaid: ctx.planSaid }, ...ctx.files ? { links: ctx.files } : {} }), metricsTree(ui, a, ctx));
}
function detailTree(ui, a, ctx) {
  const { Box } = ui;
  const s = t();
  const files = filesTree(ui, a, ctx);
  const hasWork = (a.history?.length ?? 0) > 0;
  const isDone = kindOf$3(a) === "done";
  return h(Box, {
    key: `detail-${a.id}`,
    flexDirection: "column",
    rowGap: ctx.isDesktop ? 2 : 1,
    marginTop: 1
  }, nowSection(ui, a, ctx), workerTree(ui, a, ctx), isDone && resultTree(ui, a, ctx), briefTree(ui, a, ctx), hasWork && sectionTree$1(ui, { key: `steps-box-${a.id}`, title: s.history, body: stepsTree(ui, a, ctx) }), !isDone && resultTree(ui, a, ctx), files && sectionTree$1(ui, { key: `files-box-${a.id}`, title: s.files, body: files }), actionsTree(ui, a, ctx), footTree(ui, a, ctx));
}

const TONE_KEY = { work: "claude", wait: "warning", failed: "error" };
function reportTree(ui, view, at) {
  const { Text } = ui;
  const { key } = at;
  if (view.reportPath === undefined)
    return null;
  const link = filesMarkdown([view.reportPath]);
  const text = `${view.reportLabel}: ${link}`;
  const press = at.links ? fileLinkProps(text, at.links) : {};
  if (ui.Markdown && link !== "")
    return h(ui.Markdown, {
      key,
      dimColor: true,
      text,
      ...press
    });
  return h(Text, {
    key,
    dimColor: true
  }, `${view.reportLabel}: ${view.reportName}`);
}
function outsideState(ui, a) {
  const { Text } = ui;
  const view = outsideWords(a, t());
  if (view === undefined)
    return null;
  const tone = TONE_KEY[view.tone];
  return h(Text, {
    ...tone === undefined ? {} : { color: tone }
  }, view.short);
}
function outsideTree(ui, a, at) {
  const { Box, Text } = ui;
  const { key } = at;
  const isStateSaid = at.isStateSaid === true;
  const view = outsideWords(a, t());
  if (view === undefined)
    return null;
  const words = t().outside;
  const tone = TONE_KEY[view.tone];
  return h(Box, {
    key,
    flexDirection: "column"
  }, h(Text, {
    wrap: "wrap"
  }, h(Text, {
    dimColor: true
  }, `↗ ${view.where}`), isStateSaid ? null : h(Text, {
    dimColor: true
  }, " · "), isStateSaid ? null : h(Text, {
    ...tone === undefined ? {} : { color: tone }
  }, view.short)), view.hint === "" ? null : h(Text, {
    dimColor: true
  }, view.hint), view.tokens === undefined ? null : h(Text, {
    dimColor: true
  }, words.tokens(view.app, fmtTokens(view.tokens))), reportTree(ui, view, { key: `${key}-report`, ...at.links ? { links: at.links } : {} }));
}

const FRAME_PX = 34;
const FRAME_COLS = 4;
const GLYPH$1 = { running: "●", waiting: "◌", done: "✓", failed: "✗", ended: "–" };
const statusWord = (a, stuck) => {
  const s = t();
  if (stuck)
    return stuck.reason;
  const crew = crewStateOf(a);
  const words = { working: s.isRunning, waiting: waitWord(crew), silent: s.isRunning, done: s.isFinished, stopped: s.aborted, failed: s.failedNow, ended: s.rowEnded.gone };
  return words[crew.kind];
};
const KIND_STATUS = { working: "running", waiting: "waiting", silent: "running", done: "done", stopped: "failed", failed: "failed", ended: "ended" };
const statusProps = (a, stuck) => {
  if (stuck)
    return { color: "warning" };
  const kind = kindOf$3(a);
  if (kind === "working")
    return { color: "claude" };
  return kind === "failed" ? { color: "error" } : { dimColor: true };
};
const doingOf = (a) => {
  const said = a.reason?.text.split(`
`).find((line) => line.trim())?.trim();
  const call = a.lastPlain ?? (a.lastTool ? [a.lastTool, a.lastTarget].filter(Boolean).join(" ") : t().starting);
  return [stepsOf(a), shortenPaths(said ?? call)].filter(Boolean).join(" · ");
};
const lastStepSay = (a) => ({ lead: t().saysStopped, text: a.lastPlain ? doneOf(a.lastPlain, plainLang()) : a.lastTool ?? statusWord(a, null) });
function sayOf(a) {
  const s = t();
  if (isOpen(a))
    return { lead: s.saysNow, text: doingOf(a) };
  if (kindOf$3(a) === "done")
    return { lead: s.saysFound, text: findingOf(a.answer) || stepsOf(a) || s.completed };
  return lastStepSay(a);
}
const courierSay = (a) => a.status === "done" && findingOf(a.answer) ? sayOf(a) : null;
function factsOf$2(a, at) {
  const s = t();
  const cost = costText$2(a);
  const model = a.outside ? outsideWords(a, s)?.spec ?? "" : hasModelName(a) ? modelLine(a) : "";
  const facts = model ? [[s.modelWord, model]] : [];
  facts.push([s.time.toLocaleLowerCase(), fmtTime(elapsed(a, at))]);
  if (cost)
    facts.push([s.cost.toLocaleLowerCase(), cost]);
  if (a.toolCount)
    facts.push([s.stepsWord, String(a.toolCount)]);
  return facts;
}
const metaOf$3 = (a, at) => {
  const facts = factsOf$2(a, at);
  const [first, ...rest] = facts;
  return (first?.[0] === t().modelWord ? [...rest, first] : facts).map((f) => f.join(" ")).join(" · ");
};
function factsTree(ui, a, ctx) {
  const { Box, Text } = ui;
  if (!ctx.isDesktop)
    return h(Text, {
      dimColor: true,
      wrap: "truncate-end"
    }, metaOf$3(a, ctx.at));
  const facts = factsOf$2(a, ctx.at);
  const model = facts[0]?.[0] === t().modelWord ? facts[0] : undefined;
  return h(Box, {
    key: "facts",
    flexDirection: "column"
  }, model ? h(Text, {
    wrap: "wrap"
  }, h(Text, {
    dimColor: true
  }, `${model[0]} `), h(Text, null, model[1])) : null, factsRow(ui, { key: "numbers", facts: model ? facts.slice(1) : facts }));
}
function markOf$1(ui, a, ctx, stuck) {
  const { Box, Text } = ui;
  if (!ctx.isDesktop)
    return h(Text, {
      ...statusProps(a, stuck)
    }, GLYPH$1[KIND_STATUS[kindOf$3(a)]] ?? "●");
  const crab = cardCrabSvg({ ...dressOf$1(a), look: lookOf$3(a) });
  const alt = [lookOf$3(a).name, tradeWord(a)].filter(Boolean).join(" · ");
  return h(Box, {
    flexShrink: 0
  }, picture$2(ui, { key: "crab", at: `crab-${a.id}`, pic: { source: crab, alt, width: CARD_CRAB.w, height: CARD_CRAB.h } }));
}
function nameLine(ui, a, ctx, stuck) {
  const { Box, Text } = ui;
  const tone = a.outside ? outsideWords(a, t())?.tone : undefined;
  const isLive = ctx.isDesktop && isWorking(a) && !stuck && tone !== "wait" && tone !== "failed";
  const pulse = { source: pulseSvg(), alt: t().isRunning, width: PULSE, height: PULSE };
  return h(Box, {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    columnGap: 1
  }, h(Box, {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 1,
    flexShrink: 1,
    minWidth: 0
  }, h(Box, {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 1,
    minWidth: 0
  }, h(Text, {
    bold: true,
    hover: { underline: true }
  }, lookOf$3(a).name), a.outside || jobWord(a) === "" ? null : h(Text, {
    dimColor: true,
    hover: { dimColor: false }
  }, `· ${jobWord(a)}`)), h(Box, {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 1
  }, isLive && picture$2(ui, { key: "live", at: `live-${a.id}`, pic: pulse }), a.outside ? outsideState(ui, a) : h(Text, {
    ...statusProps(a, stuck)
  }, statusWord(a, stuck)))), h(Box, {
    flexShrink: 0
  }, toggleTree(ui, { key: `open-${a.id}`, label: t().details, isOpen: ctx.selected === a.id, onPress: () => ctx.onToggle(a.id) })));
}
function sayTree(ui, a, ctx) {
  const { Box, Text } = ui;
  const isQuiet = stuckOf(a, ctx.at)?.isQuiet === true;
  const quietSay = isQuiet && (a.lastPlain || a.lastTool) ? lastStepSay(a) : null;
  const say = a.outside ? courierSay(a) : isQuiet ? quietSay : sayOf(a);
  if (say === null || ctx.selected === a.id)
    return null;
  const isEnded = !isOpen(a) || isQuiet;
  const mark = ctx.isDesktop && !isOpen(a) && picture$2(ui, { key: "end", at: `end-${a.id}`, pic: { source: outcomeSvg(kindOf$3(a) === "done"), alt: statusWord(a, null), width: OUTCOME, height: OUTCOME } });
  const line = h(Text, {
    dimColor: isEnded,
    maxLines: ctx.isDesktop ? 2 : 1,
    wrap: ctx.isDesktop ? "wrap" : "truncate-end"
  }, ctx.isDesktop ? say.text : `${say.lead}: ${say.text}`);
  if (!mark)
    return line;
  return h(Box, {
    key: "say",
    flexDirection: "row",
    alignItems: "flex-start",
    columnGap: 1
  }, h(Box, {
    flexShrink: 0,
    paddingTop: 0
  }, mark), h(Box, {
    flexShrink: 1,
    minWidth: 0
  }, line));
}
function rowBody(ui, a, ctx) {
  const { Box, Text } = ui;
  const stuck = stuckOf(a, ctx.at);
  return h(Box, {
    key: "row",
    flexDirection: "row",
    columnGap: ctx.isDesktop ? 2 : 1
  }, markOf$1(ui, a, ctx, stuck), h(Box, {
    flexDirection: "column",
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    rowGap: 0
  }, nameLine(ui, a, ctx, stuck), h(Text, null, a.description || a.type), outsideTree(ui, a, { key: `outside-${a.id}`, isStateSaid: true, ...ctx.files ? { links: ctx.files } : {} }), sayTree(ui, a, ctx), factsTree(ui, a, ctx), ctx.selected === a.id && detailTree(ui, a, ctx)));
}
function agentRow(ui, a, ctx) {
  const { Box } = ui;
  const isOpen = ctx.selected === a.id;
  const frame = isOpen && !ctx.isDesktop ? { borderStyle: "round", paddingX: 1 } : {};
  const inner = isOpen && !ctx.isDesktop ? ctx.inner - FRAME_COLS : ctx.inner;
  return h(Box, {
    key: a.id,
    flexDirection: "column",
    ...frame
  }, rowBody(ui, a, { ...ctx, inner }));
}
function plannedRow(ui, p, ctx) {
  const { Box, Text } = ui;
  const tier = plannedTierOf(p.tier);
  const trade = tradeOfTask({ type: "", description: p.title });
  const crab = { source: crabSvg$1({ ...dressOf$1({ type: `savvy-${tier}`, trade }), isDim: true }), alt: t().trades[trade], width: CRAB$2.w, height: CRAB$2.h };
  return h(Box, {
    key: `plan-${p.n}`,
    flexDirection: "row",
    columnGap: ctx.isDesktop ? 2 : 1
  }, ctx.isDesktop ? picture$2(ui, { key: "crab", at: `plan-crab-${p.n}`, pic: crab }) : h(Text, {
    dimColor: true
  }, "○"), h(Box, {
    flexDirection: "column",
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0
  }, h(Text, {
    dimColor: true
  }, `${p.n}. ${p.title}`), plannedLine(p) === "" ? null : h(Text, {
    dimColor: true
  }, plannedLine(p))));
}

const MIN_W = 240;
const MAX_W = 900;
const PX_PER_COL$2 = 9;
const ROWS_MAX = 12;
function listTree(ui, view) {
  const { Box, Text } = ui;
  const { d, layout, on } = view;
  const s = t();
  const ctx = { ...on, at: d.at, isDesktop: layout.isDesktop, inner: layout.isDesktop ? layout.W : layout.inner, limit: d.limit, selected: d.panel.selected, briefOpen: d.panel.briefOpen, reportOpen: d.panel.reportOpen, logOpen: d.panel.logOpen, planSaid: headStepOf(d)?.subject, ...d.workerRuns ? { workerRuns: d.workerRuns } : {} };
  const quiet = d.running.filter((a) => isSilent(a, d.at));
  const running = d.running.filter((a) => !isSilent(a, d.at)).slice(0, ROWS_MAX);
  const silent = quiet.slice(0, ROWS_MAX - running.length);
  const finished = d.finished.slice(0, ROWS_MAX - running.length - silent.length);
  const planned = d.planned.slice(0, ROWS_MAX - running.length - silent.length - finished.length);
  const drawn = running.length + silent.length + finished.length + planned.length;
  const more = d.running.length + d.finished.length + d.planned.length - drawn;
  const gap = layout.isDesktop ? 2 : 1;
  const group = (id, label, rows) => rows.length > 0 && h(Box, {
    key: `g-${id}`,
    flexDirection: "column",
    rowGap: gap
  }, sectionHead(ui, label), rows);
  return h(Box, {
    key: "list",
    flexDirection: "column",
    rowGap: gap + 1
  }, group("running", s.running, running.map((a) => agentRow(ui, a, ctx))), group("silent", s.silentGroup, silent.map((a) => agentRow(ui, a, ctx))), group("finished", s.finished, finished.map((a) => agentRow(ui, a, ctx))), group("planned", s.planned, planned.map((p) => plannedRow(ui, p, ctx))), more > 0 && h(Text, {
    key: "more",
    dimColor: true
  }, s.moreAgents(more)));
}
function paneTree$3(ui, view) {
  const { Box } = ui;
  const { d, layout, on } = view;
  const isDrafting = d.panel.draft?.isOpen === true;
  const form = isDrafting && draftTree(ui, { draft: d.panel.draft, types: d.types, layout }, on);
  if (d.list.length === 0 && d.planned.length === 0) {
    return h(Box, {
      flexDirection: "column",
      rowGap: 2
    }, isDrafting ? form : emptyTree$1(ui, view));
  }
  return h(Box, {
    flexDirection: "column",
    rowGap: layout.isDesktop ? 2 : 1
  }, headTree(ui, view), attentionTree(ui, view), form, listTree(ui, view));
}
function agentsTree(ui, view) {
  const { Box, Text } = ui;
  const { d, layout, on } = view;
  const listed = listedChats(d.chats);
  const quiet = quietTree(ui, { chats: listed.chats, layout, isOpen: d.panel.isChatsOpen === true, onToggle: on.onChats });
  return h(Box, {
    flexDirection: "column",
    rowGap: 1,
    paddingBottom: on.files ? CARD_ROOM : 0
  }, waitingTree(ui, d.chats, layout), paneTree$3(ui, view), outsideLiveTree(ui, { live: d.outside, recent: d.recent }, { key: "outside-live", now: d.at, isDesktop: layout.isDesktop }), crewTree(ui, listed.chats, layout), quiet, listed.more > 0 && h(Text, {
    key: "chats-more",
    dimColor: true
  }, t().chats.more(listed.more)));
}
const layoutOf = (isDesktop, columns) => {
  if (!isDesktop)
    return { isDesktop, W: 0, inner: columns, cols: columns };
  const W = Math.max(MIN_W, Math.min(MAX_W, columns * PX_PER_COL$2));
  return { isDesktop, W, inner: W - FRAME_PX, cols: columns - FRAME_COLS };
};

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
async function readPeek$1(io, path, opts) {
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
      const fresh = await readPeek$1(io, path, { isThumbed });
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

const PEEKS$1 = { plugin: "modz", key: "peeks" };
const glue = fileGlue();
function ioOf($) {
  return {
    run: (argv, init) => $.process.run(argv, init),
    stat: (path) => $.fs.stat(path, { resolve: true }),
    read: (path) => $.fs.read(path),
    readBytes: async (path) => (await $.fs.read(path, { as: "bytes" })).base64,
    env: { os: () => $.env.get("OS"), home: async () => await $.env.get("HOME") || await $.env.get("USERPROFILE"), tmp: () => $.env.get("TMPDIR"), openWith: () => $.env.get("MODZ_OPEN_WITH") },
    after: (ms, fn) => void $.clock.after(ms, fn),
    save: (peeks) => $.state.set(PEEKS$1, peeks),
    say: (text) => $.ui.toast(text),
    words: {
      gone: (path) => pick$4({ en: `${path} is no longer there`, tr: `${path} artık yok` }),
      failed: (path) => pick$4({ en: `Could not open ${path}`, tr: `${path} açılamadı` })
    }
  };
}
async function readFileRefs($) {
  const [saved, preview, now, cwd] = await Promise.all([$.state.get(PEEKS$1), $.env.get("MODZ_PREVIEW"), $.clock.now(), readSessionCwd($)]);
  return { peeks: saved.value ?? {}, isCardless: isPreviewOff(preview), now, cwd };
}
function pageFileRefs($, read, paths) {
  if (!read.isCardless)
    glue.want(ioOf($), paths, read.now);
  const editor = glue.editor();
  return { ...read, ...editor ? { editor } : {}, open: (path) => void glue.open(ioOf($), path) };
}
const pageEditor = () => glue.editor();

const AGENTS = { plugin: "savvy-progress", key: "agents" };
const FLOW = { plugin: "savvy-progress", key: "flow" };
const PANEL = { plugin: "savvy-progress", key: "panel" };
const LIMIT = { plugin: "savvy-progress", key: "limit" };
const TYPES = { plugin: "savvy-progress", key: "types" };
const CRAB$1 = { plugin: "savvy-progress", key: "crab" };
const CHATS = { plugin: "savvy-progress", key: "chats" };
const GONE = { plugin: "savvy-progress", key: "crewGone" };
const OUTSIDE = { plugin: "savvy-progress", key: "outsidePane" };
const CLAIMS = { plugin: "savvy-progress", key: "outsideClaims" };
async function speakHubLang($) {
  setLang$4(langOf$4(await $.env.get("MODZ_LANG").catch(() => {
    return;
  })) ?? "en");
}
async function agentsPage($, ui, site, act) {
  const [, list, flow, panel, limit, types, crab, chats, gone, now, refs, outside, claims] = await Promise.all([
    speakHubLang($),
    $.state.get(AGENTS),
    $.state.get(FLOW),
    $.state.get(PANEL),
    $.state.get(LIMIT),
    $.state.get(TYPES),
    $.state.get(CRAB$1),
    $.state.get(CHATS),
    $.state.get(GONE),
    $.clock.now(),
    readFileRefs($),
    $.state.get(OUTSIDE),
    $.state.get(CLAIMS)
  ]);
  const live = outside.value ?? { runs: [], root: "" };
  const kept = {
    list: list.value ?? [],
    flow: flow.value ?? null,
    now,
    panel: panel.value ?? {},
    limit: limit.value ?? null,
    types: types.value ?? BUILTIN_TYPES,
    crab: crab.value ?? restingCrab(0),
    chats: chats.value ?? [],
    gone: gone.value ?? undefined,
    outside: { runs: live.runs, root: live.root, claims: claims.value ?? [], ...live.recent ? { recent: live.recent } : {} }
  };
  const isDesktop = site.surface === "desktop" && "Svg" in ui;
  const d = paneDataOf(kept);
  const files = isDesktop ? pageFileRefs($, refs, touchedPaths(d)) : undefined;
  return agentsTree(ui, { d, layout: layoutOf(isDesktop, site.columns), on: { ...pageHandlers(act), ...files ? { files } : {} } });
}

let current$3 = "en";
const langOf$3 = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang$3(value) {
  current$3 = langOf$3(value);
  return current$3;
}
const lang = () => current$3;
const pick$3 = (table) => table[current$3];
const upper$1 = (text) => text.toLocaleUpperCase(current$3);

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

const AUTO$1 = { mode: "auto", isLight: false };
const NEUTRALS$2 = ["card", "inset", "line", "strong", "track", "hi", "mid", "lo"];
const ROLES$3 = ["tide", "kiln", "iris", "moss", "amber", "flare", "orchid"];
const ROLE_FG$1 = {
  tide: ["#7FB6E8", "#23629C"],
  kiln: ["#E58A5F", "#9C4423"],
  iris: ["#B19CF3", "#6243C4"],
  moss: ["#6FC593", "#1F6C42"],
  amber: ["#E9B949", "#7F5800"],
  flare: ["#F2727F", "#B32336"],
  orchid: ["#E07BC0", "#A2317B"]
};
const HEX_RADIX$3 = 16;
const alphaOf$3 = (hex, alpha) => `rgba(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), HEX_RADIX$3)).join(",")},${alpha})`;
function paletteOf$2(isLight) {
  const ink = (alpha) => isLight ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha})`;
  const [tint, line] = isLight ? [0.1, 0.32] : [0.16, 0.36];
  const swatch = (role) => {
    const fg = ROLE_FG$1[role][isLight ? 1 : 0];
    return { fg, tint: alphaOf$3(fg, tint), line: alphaOf$3(fg, line) };
  };
  const neutrals = isLight ? { card: ink(0.04), inset: ink(0.04), line: ink(0.14), strong: ink(0.22), track: ink(0.08), hi: ink(0.9), mid: ink(0.68), lo: ink(0.56) } : { card: ink(0.05), inset: ink(0.05), line: ink(0.14), strong: ink(0.24), track: ink(0.1), hi: ink(0.92), mid: ink(0.72), lo: ink(0.52) };
  return { ...neutrals, ...Object.fromEntries(ROLES$3.map((role) => [role, swatch(role)])) };
}
const DARK$3 = paletteOf$2(false);
const LIGHT$3 = paletteOf$2(true);
const THEME_KEY$1 = {
  tide: "suggestion",
  kiln: "claude",
  iris: "permission",
  moss: "success",
  amber: "warning",
  flare: "error",
  orchid: "merged"
};
const varsOf$1 = (palette) => [
  ...NEUTRALS$2.map((name) => `--${name}:${palette[name]}`),
  ...ROLES$3.flatMap((role) => [`--${role}:${palette[role].fg}`, `--${role}-t:${palette[role].tint}`, `--${role}-l:${palette[role].line}`])
].join(";");
function themeCss$1() {
  return `svg,.t-dark{${varsOf$1(DARK$3)}}.t-light{${varsOf$1(LIGHT$3)}}@media (prefers-color-scheme: light){.t-auto{${varsOf$1(LIGHT$3)}}}`;
}
function boxColor(role) {
  return THEME_KEY$1[role];
}

const SANS$1 = `-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, system-ui, sans-serif`;
const MONO$2 = `ui-monospace, 'SF Mono', Menlo, monospace`;
const PX_PER_COLUMN$4 = 9;
const MONO_EM$1 = 0.6;
const BOLD_FROM$1 = 600;
const BOLD_WIDEN$1 = 1.06;
const ENTITIES$1 = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const MOTION$1 = "@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}";
const esc$1 = (text) => text.replace(/[&<>"]/g, (ch) => ENTITIES$1[ch] ?? ch);
const px$2 = (value) => String(Math.round(value * 10) / 10);
const NARROW_CHAR = /[\s.,:;'|!il1()[\]ıjtf`]/;
const WIDE_CHAR = /[A-ZÇĞİÖŞÜmwMW@%]/;
const NARROW_EM$1 = 0.3;
const WIDE_EM$1 = 0.72;
const PLAIN_EM = 0.56;
function charEm$1(ch) {
  if (NARROW_CHAR.test(ch))
    return NARROW_EM$1;
  return WIDE_CHAR.test(ch) ? WIDE_EM$1 : PLAIN_EM;
}
function measure$3(text, font) {
  const chars = [...text];
  const em = font.isMono === true ? chars.length * MONO_EM$1 : chars.reduce((sum, ch) => sum + charEm$1(ch), 0);
  const widen = (font.weight ?? 0) >= BOLD_FROM$1 ? BOLD_WIDEN$1 : 1;
  return em * font.size * widen;
}
function cut(text, box) {
  const { width, font, isFromStart } = box;
  if (measure$3(text, font) <= width)
    return text;
  const chars = [...text];
  while (chars.length > 1 && measure$3(`${chars.join("")}…`, font) > width) {
    if (isFromStart)
      chars.shift();
    else
      chars.pop();
  }
  return isFromStart ? `…${chars.join("")}` : `${chars.join("")}…`;
}
const fit$2 = (text, width, font) => cut(text, { width, font, isFromStart: false });
const fitStart$1 = (text, width, font) => cut(text, { width, font, isFromStart: true });
function wrap(text, width, spec) {
  const lines = [];
  let current = "";
  for (const word of text.split(/\s+/).filter((part) => part !== "")) {
    const next = current === "" ? word : `${current} ${word}`;
    if (current === "" || measure$3(next, spec.font) <= width)
      current = next;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current !== "")
    lines.push(current);
  if (lines.length <= spec.maxLines)
    return lines.map((line) => fit$2(line, width, spec.font));
  const kept = lines.slice(0, spec.maxLines);
  const last = kept.length - 1;
  return kept.map((line, index) => index === last ? fit$2(`${line} ${lines.slice(spec.maxLines).join(" ")}`, width, spec.font) : line);
}
function svgWidth$1(columns, range) {
  const room = (columns - (range.reserve ?? 0)) * PX_PER_COLUMN$4;
  return Math.round(Math.max(range.min, Math.min(range.max, room)));
}
function svgDoc$3(spec) {
  const { width, height } = spec;
  const style = `${themeCss$1()}text{font-family:${SANS$1};font-variant-numeric:tabular-nums}.mono{font-family:${MONO$2}}${MOTION$1}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="t-${spec.mode}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><style>${style}</style>${spec.body}</svg>`;
}
function text$1(spec) {
  const attrs = [`x="${px$2(spec.x)}"`, `y="${px$2(spec.y)}"`, `font-size="${spec.size}"`];
  if (spec.weight !== undefined)
    attrs.push(`font-weight="${spec.weight}"`);
  if (spec.anchor !== undefined && spec.anchor !== "start")
    attrs.push(`text-anchor="${spec.anchor}"`);
  if (spec.isMono === true)
    attrs.push('class="mono"');
  return `<text ${attrs.join(" ")} style="fill:var(--${spec.ink})">${esc$1(spec.text)}</text>`;
}
function runs$1(spec) {
  const spans = spec.parts.map((part) => {
    const weight = part.weight === undefined ? "" : ` font-weight="${part.weight}"`;
    const mono = part.isMono === true ? ' class="mono"' : "";
    return `<tspan${weight}${mono} style="fill:var(--${part.ink})">${esc$1(part.text)}</tspan>`;
  });
  return `<text x="${px$2(spec.x)}" y="${px$2(spec.y)}" font-size="${spec.size}">${spans.join("")}</text>`;
}
function rect$1(spec) {
  const fill = spec.fill === undefined ? "fill:none" : `fill:var(--${spec.fill})`;
  const stroke = spec.stroke === undefined ? "" : `;stroke:var(--${spec.stroke})`;
  const cls = spec.className === undefined ? "" : ` class="${spec.className}"`;
  return `<rect${cls} x="${px$2(spec.x)}" y="${px$2(spec.y)}" width="${px$2(spec.w)}" height="${px$2(spec.h)}" rx="${spec.rx ?? 0}" style="${fill}${stroke}"/>`;
}
function line$3(spec) {
  const dash = spec.dash === undefined ? "" : ` stroke-dasharray="${spec.dash}"`;
  return `<line x1="${px$2(spec.x1)}" y1="${px$2(spec.y1)}" x2="${px$2(spec.x2)}" y2="${px$2(spec.y2)}" stroke-width="1"${dash} style="stroke:var(--${spec.ink})"/>`;
}
function fileBadge$1(spec) {
  const name = spec.path.split("/").pop() ?? spec.path;
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot + 1) : "";
  const label = upper$1(ext === "" ? "·" : ext.slice(0, 3));
  return rect$1({ x: spec.x, y: spec.y, w: 26, h: 16, rx: 4, fill: "track" }) + text$1({ size: 9.5, weight: 600, isMono: true, x: spec.x + 13, y: spec.y + 11.5, text: label, ink: "lo", anchor: "middle" });
}
function bar$2(spec) {
  const radius = spec.height / 2;
  const track = rect$1({ x: spec.x, y: spec.y, w: spec.width, h: spec.height, rx: radius, fill: "track" });
  let left = spec.x;
  const fills = spec.parts.filter((part) => part.value > 0).map((part) => {
    const width = Math.max(spec.height, spec.width * part.value / Math.max(1, spec.total) - 2);
    const drawn = rect$1({ x: left, y: spec.y, w: width, h: spec.height, rx: radius, fill: part.ink });
    left += width + 2;
    return drawn;
  });
  return track + fills.join("");
}

const SECOND$3 = 1000;
const MINUTE$3 = 60 * SECOND$3;
const HOUR$2 = 60 * MINUTE$3;
const DAY = 24 * HOUR$2;
const plural$4 = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const KB_PER_MB = 1024;
const KB_PER_GB = KB_PER_MB * KB_PER_MB;
function sizeText(kb, comma = ".") {
  if (kb < KB_PER_MB)
    return "";
  return kb < KB_PER_GB ? `${Math.round(kb / KB_PER_MB)} MB` : `${(kb / KB_PER_GB).toFixed(1).replace(".", comma)} GB`;
}
const namedOf = (big, more) => [big.names.join(", "), big.count > big.names.length ? more(big.count - big.names.length) : ""].filter(Boolean).join(" ");
function agoEn(ms) {
  if (ms < MINUTE$3)
    return "just now";
  if (ms < HOUR$2)
    return `${Math.round(ms / MINUTE$3)}m ago`;
  if (ms < DAY)
    return `${Math.round(ms / HOUR$2)}h ago`;
  return `${Math.round(ms / DAY)}d ago`;
}
function agoTr(ms) {
  if (ms < MINUTE$3)
    return "az önce";
  if (ms < HOUR$2)
    return `${Math.round(ms / MINUTE$3)} dk önce`;
  if (ms < DAY)
    return `${Math.round(ms / HOUR$2)} sa önce`;
  return `${Math.round(ms / DAY)} g önce`;
}
const EN$7 = {
  title: "Restore points",
  ago: agoEn,
  hubDetail: (count) => count === 1 ? "1 point" : `${count} points`,
  headerMeta: (count, ago) => `${count} saved · newest ${ago}`,
  emptyLead: "No restore points yet",
  emptyRest: "One is saved by itself before the first file change.",
  turnsSaved: (turns) => `${plural$4(turns, "turn", "turns")} saved`,
  turn: (number) => `Turn ${number}`,
  saved: "Restore point",
  beforeUndo: "Before undo",
  safetyPrefix: "before undo: ",
  undo: "Undo",
  undoMeta: "the current state is saved first",
  question: (target) => `Go back to before ${target}?`,
  changed: (count) => `${plural$4(count, "file", "files")} will change`,
  confirm: { label: "Restore files", hotkey: "r" },
  cancel: { label: "Cancel", hotkey: "c" },
  redo: "Redo",
  files: (count) => `worked on ${plural$4(count, "file", "files")}`,
  did: { $: "ran commands", G: "used the web", A: "used helper agents" },
  undone: "undone",
  willDelete: "will be deleted",
  moreFiles: (count) => `+ ${plural$4(count, "more file", "more files")}`,
  more: (count) => `+ ${count} more`,
  toDelete: (count) => `${count} to delete`,
  linesChanged: "lines to add and remove",
  summary: (restore, remove) => [`${plural$4(restore, "file", "files")} will be restored`, remove > 0 ? `${plural$4(remove, "new file", "new files")} will be deleted` : ""].filter(Boolean).join(", ") + ". The current state is saved first.",
  checking: "Checking…",
  undoing: "Undoing…",
  noRepo: "This folder has no version history (git).",
  alreadyThere: "The files already match this restore point.",
  notSaved: "Couldn't save a restore point: what Claude changes now can't be undone from here.",
  failed: "Couldn't undo; the reason is in Claude Code's log (debug log).",
  planChanged: "The files changed after you were asked, so nothing was undone. Check the new count below and press again.",
  failedHalfway: "The undo stopped partway, so some files may already be back. The state before it was saved first: press Redo to return to it.",
  commitsKept: (count) => `${plural$4(count, "saved version", "saved versions")} (commits) made since this point stay in the history; the undo shows up as new changes on top.`,
  indexBack: "Files marked for the next saved version (staged) go back as they were too.",
  ignoredKept: "Files the project keeps out of its saved versions (such as the secrets file .env) are left as they are.",
  bigLeft: (big) => `${plural$4(big.count, "new file", "new files")} over ${big.mb} MB ${big.count === 1 ? "was" : "were"} not saved at this point, so the undo leaves ${big.count === 1 ? "it as it is" : "them as they are"}: ${namedOf(big, (count) => `+ ${count} more`)}.`,
  retired: (done) => [`Dropped ${plural$4(done.points, "restore point", "restore points")} of ${plural$4(done.chats, "chat", "chats")} not used for ${done.days} days`, sizeText(done.kb) === "" ? "" : `${sizeText(done.kb)} of disk space freed`].filter(Boolean).join(" · "),
  restored: (count, target) => `Restored ${plural$4(count, "file", "files")} to before ${target}.`,
  toggled: (isOn) => `restore points ${isOn ? "on" : "off"}`,
  toggleLine: "Quietly saves a restore point before each turn's first file change: on/off",
  paneLine: "Lists the restore points; undoes a turn",
  promptFallback: "turn"
};
const TR$7 = {
  title: "Geri dönüş noktaları",
  ago: agoTr,
  hubDetail: (count) => `${count} nokta`,
  headerMeta: (count, ago) => `${count} nokta · en yenisi ${ago}`,
  emptyLead: "Henüz geri dönüş noktası yok",
  emptyRest: "İlk dosya değişikliğinden önce kendiliğinden alınır.",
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
  notSaved: "Geri dönüş noktası kaydedilemedi: Claude'un şimdi yaptığı değişiklikler buradan geri alınamaz.",
  failed: "Geri alınamadı; nedeni Claude Code günlüğünde (debug log).",
  planChanged: "Dosyalar size sorulduktan sonra değişti, bu yüzden hiçbir şey geri alınmadı. Aşağıdaki yeni sayıya bakıp yeniden basın.",
  failedHalfway: "Geri alma yarıda kaldı, bazı dosyalar geri dönmüş olabilir. Önceki durum önceden kaydedildi: ona dönmek için Yinele'ye basın.",
  commitsKept: (count) => `Bu noktadan sonraki ${count} kayıt (commit) geçmişte kalır; geri alma bunların üstüne yeni değişiklik olarak görünür.`,
  indexBack: "Sonraki kayda hazırlanan (staged) dosyalar da eski haline döner.",
  ignoredKept: "Projenin kayıtlarına almadığı dosyalar (gizli ayar dosyası .env gibi) olduğu gibi kalır.",
  bigLeft: (big) => `Bu noktada ${big.mb} MB'tan büyük ${big.count} yeni dosya kaydedilmedi, geri alma onlara dokunmaz: ${namedOf(big, (count) => `+${count} daha`)}.`,
  retired: (done) => [`${done.days} gündür kullanılmayan ${done.chats} sohbetin ${done.points} geri dönüş noktası silindi`, sizeText(done.kb, ",") === "" ? "" : `${sizeText(done.kb, ",")} yer açıldı`].filter(Boolean).join(" · "),
  restored: (count, target) => `${count} dosya ${target} öncesine döndü.`,
  toggled: (isOn) => `geri dönüş noktaları ${isOn ? "açık" : "kapalı"}`,
  toggleLine: "Her turun ilk dosya değişikliğinden önce sessizce geri dönüş noktası alır: aç/kapa",
  paneLine: "Geri dönüş noktalarını listeler; bir turu geri alır",
  promptFallback: "tur"
};
const SAFETY_PREFIXES = [EN$7.safetyPrefix, TR$7.safetyPrefix];
const words$4 = () => pick$3({ en: EN$7, tr: TR$7 });

const HEAD_LEAD_Y = 18;
const HEAD_PAD_BOTTOM = 6;
const SUB_LINE_H = 20;
const LEAD = { size: 16, weight: 600 };
const SUB = { size: 13 };
const LABEL_LINES = 2;
const drawing = (frame, spec) => ({ source: svgDoc$3({ width: frame.width, height: spec.height, mode: frame.mode, body: spec.body }), width: frame.width, height: spec.height, alt: spec.alt });
function headLines(room, spec) {
  const joiner = spec.joiner ?? " ";
  const isRestInline = spec.rest === "" || measure$3(`${spec.lead}${joiner}${spec.rest}`, LEAD) <= room;
  const rest = isRestInline ? [] : wrap(spec.rest, room, { font: SUB, maxLines: LABEL_LINES }).map((part) => ({ text: part, ink: "mid" }));
  const meta = spec.meta === "" ? [] : [{ text: fit$2(spec.meta, room, SUB), ink: "lo" }];
  return { inline: isRestInline && spec.rest !== "" ? `${joiner}${spec.rest}` : "", sub: [...rest, ...meta] };
}
function headSvg$1(frame, spec) {
  const room = frame.width;
  const lines = headLines(room, spec);
  const lead = fit$2(spec.lead, room, LEAD);
  const subs = lines.sub.map((part, index) => text$1({ ...SUB, x: 0, y: HEAD_LEAD_Y + SUB_LINE_H * (index + 1), text: part.text, ink: part.ink }));
  const body = runs$1({ x: 0, y: HEAD_LEAD_Y, size: LEAD.size, parts: [{ text: lead, ink: "hi", weight: LEAD.weight }, { text: lines.inline, ink: "mid", weight: 500 }] }) + subs.join("");
  const height = HEAD_LEAD_Y + SUB_LINE_H * lines.sub.length + HEAD_PAD_BOTTOM;
  const meta = spec.meta === "" ? "" : ` · ${spec.meta}`;
  const rest = spec.rest === "" ? "" : `${spec.joiner ?? " "}${spec.rest}`;
  return drawing(frame, { height, body, alt: `${spec.label}: ${spec.lead}${rest}${meta}` });
}
const DOT_X$1 = 8;
const DOT_Y = 15;
const RAIL_W = 16;
const RAIL_H = 400;
function dotOf$2(spec) {
  const { meta } = spec;
  if (meta.isSafety === true)
    return rect$1({ x: DOT_X$1 - 3.5, y: DOT_Y - 3.5, w: 7, h: 7, rx: 1.5, fill: "card", stroke: "lo" });
  if (meta.isUndone === true)
    return `<circle cx="${DOT_X$1}" cy="${DOT_Y}" r="4" stroke-dasharray="2 1.6" style="fill:var(--card);stroke:var(--lo)"/>`;
  if (spec.isNewest)
    return `<circle cx="${DOT_X$1}" cy="${DOT_Y}" r="4" style="fill:var(--kiln)"/>`;
  return `<circle cx="${DOT_X$1}" cy="${DOT_Y}" r="4" style="fill:var(--strong)"/>`;
}
const DOT_CLEAR = 6;
function railOf(spec) {
  const above = spec.isFirst ? "" : line$3({ x1: DOT_X$1, y1: 0, x2: DOT_X$1, y2: DOT_Y - DOT_CLEAR, ink: "line" });
  const below = spec.isLast ? "" : line$3({ x1: DOT_X$1, y1: DOT_Y + DOT_CLEAR, x2: DOT_X$1, y2: RAIL_H, ink: "line" });
  return above + below;
}
function railSvg(frame, spec) {
  return drawing({ ...frame, width: RAIL_W }, { height: RAIL_H, body: railOf(spec) + dotOf$2(spec), alt: spec.meta.isUndone === true ? words$4().undone : "" });
}
const META$1 = { size: 12, isMono: true };
const STAT_LINE_Y = 17;
const STAT_NOTE_Y = 37;
const STAT_BAR_W = 60;
const STAT_GAP = 12;
const FILE_X = 34;
const FILE_ROW_H = 24;
const FILE_ROW_TALL = 38;
const FILE_NAME = { size: 13 };
const FILE_DIR = { size: 12 };
const TAG$1 = { size: 12 };
const countsOf$2 = (file) => `+${file.added} −${file.removed}`;
const rightOfFile = (file) => measure$3(countsOf$2(file), META$1) + (file.isRemoved ? measure$3(words$4().willDelete, TAG$1) + STAT_GAP : 0);
const fileFits = (frame, file) => FILE_X + measure$3(file.path, FILE_NAME) + STAT_GAP + rightOfFile(file) <= frame.width;
function fileRow$1(frame, file, at) {
  const countsW = measure$3(countsOf$2(file), META$1);
  const room = frame.width - FILE_X - STAT_GAP - rightOfFile(file);
  const cut = file.path.lastIndexOf("/");
  const name = at.isTall && cut >= 0 ? file.path.slice(cut + 1) : file.path;
  const folder = at.isTall && cut >= 0 ? file.path.slice(0, cut + 1) : "";
  const tag = file.isRemoved ? text$1({ ...TAG$1, x: frame.width - countsW - STAT_GAP, y: at.y + 15, text: words$4().willDelete, ink: "flare", anchor: "end" }) : "";
  const under = folder === "" ? "" : text$1({ ...FILE_DIR, x: FILE_X, y: at.y + 30, text: fitStart$1(folder, frame.width - FILE_X, FILE_DIR), ink: "lo" });
  return fileBadge$1({ x: 0, y: at.y + 3, path: file.path }) + text$1({ ...FILE_NAME, x: FILE_X, y: at.y + 15, text: fitStart$1(name, room, FILE_NAME), ink: "hi" }) + under + tag + runs$1({ x: frame.width - countsW, y: at.y + 15, size: META$1.size, parts: [{ text: `+${file.added}`, ink: countInk(file.added, "moss"), isMono: true }, { text: ` −${file.removed}`, ink: countInk(file.removed, "flare"), isMono: true }] });
}
const countInk = (count, ink) => count === 0 ? "lo" : ink;
const MORE_H = 22;
function moreOf(pending, y) {
  const more = pending.restore + pending.remove - pending.files.length;
  if (more <= 0)
    return { svg: "", height: 0, text: "" };
  const said = words$4().moreFiles(more);
  return { svg: text$1({ size: 12.5, x: FILE_X, y: y + 15, text: said, ink: "lo" }), height: MORE_H, text: said };
}
function diffstatSvg(frame, pending, isListed = false) {
  const total = pending.added + pending.removed;
  const sumFont = { size: 13, isMono: true };
  const summary = runs$1({ x: 0, y: STAT_LINE_Y, size: sumFont.size, parts: [{ text: `+${pending.added}`, ink: "moss", weight: 650, isMono: true }, { text: ` −${pending.removed}`, ink: "flare", weight: 650, isMono: true }] });
  const sumW = measure$3(`+${pending.added} −${pending.removed}`, sumFont) + STAT_GAP;
  const blocks = bar$2({ x: sumW, y: STAT_LINE_Y - 8, width: STAT_BAR_W, height: 6, total: Math.max(1, total), parts: [{ value: pending.added, ink: "moss" }, { value: pending.removed, ink: "flare" }] });
  const parts = [words$4().linesChanged, pending.remove > 0 ? words$4().toDelete(pending.remove) : ""].filter((part) => part !== "").join(" · ");
  const noteX = sumW + STAT_BAR_W + STAT_GAP;
  const isNoteBeside = noteX + measure$3(parts, { size: 12.5 }) <= frame.width;
  const note = text$1({ size: 12.5, x: isNoteBeside ? noteX : 0, y: isNoteBeside ? STAT_LINE_Y : STAT_NOTE_Y, text: parts, ink: "lo" });
  const statH = (isNoteBeside ? STAT_LINE_Y : STAT_NOTE_Y) + 13;
  const drawn = isListed ? [] : pending.files;
  const isTall = drawn.some((file) => !fileFits(frame, file));
  const rowH = isTall ? FILE_ROW_TALL : FILE_ROW_H;
  const files = drawn.map((file, index) => fileRow$1(frame, file, { y: statH + index * rowH, isTall }));
  const more = moreOf(pending, statH + drawn.length * rowH);
  const height = statH + drawn.length * rowH + more.height;
  const listed = [...pending.files.map((file) => file.path), ...more.text === "" ? [] : [more.text]].join(", ");
  return drawing(frame, { height, body: summary + blocks + note + files.join("") + more.svg, alt: `+${pending.added} −${pending.removed} ${parts}: ${listed}` });
}

const summaryText = (pending) => words$4().summary(pending.restore, pending.remove);
function confirmText(ui, pending, opts) {
  const { Box, Text, Button } = ui;
  const more = pending.restore + pending.remove - pending.files.length;
  const said = words$4();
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
function glyphOf$2(meta) {
  if (meta.isSafety === true)
    return "◆";
  return meta.isUndone === true ? "○" : "●";
}
function rowText$1(ui, view, spec) {
  const { Box, Text, Button } = ui;
  const entry = view.entries[spec.index];
  if (entry === undefined)
    return null;
  const meta = spec.opts.meta[entry.ref] ?? {};
  const named = rowWords(entry, spec.opts.meta);
  const isUndone = meta.isUndone === true;
  const glyph = glyphOf$2(meta);
  const facts = [ago$1(spec.opts.now - entry.at), factsOf$1(meta)].filter((part) => part !== "");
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
    label: words$4().undo,
    onPress: () => spec.opts.actions.onUndo(entry)
  }));
}
function textPane$1(ui, view, opts) {
  const { Box, Text } = ui;
  return h(Box, {
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row",
    justifyContent: "space-between",
    columnGap: 1
  }, h(Text, {
    bold: true
  }, opts.isHomed === true ? "" : words$4().title), h(Text, {
    dimColor: true
  }, headerMeta(view, opts.now))), h(Text, null, " "), statusRow(ui, view, opts.actions), view.pending !== null && confirmText(ui, view.pending, opts), view.pending === null && view.entries.length === 0 && h(Text, {
    dimColor: true
  }, emptyText()), view.pending === null && view.entries.map((_, index) => rowText$1(ui, view, { index, opts })));
}

const RAIL_COLS = 2;
const LABEL_MAX = 60;
const WIDTH$3 = { min: 240, max: 860 };
const CARD_RESERVE = 6;
const ago$1 = (ms) => words$4().ago(ms);
function clip$1(text, max = LABEL_MAX) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
const changedText = (pending) => words$4().changed(pending.restore + pending.remove);
const confirmOf = () => words$4().confirm;
function notesOf(pending) {
  const said = words$4();
  return [pending.commits > 0 ? said.commitsKept(pending.commits) : "", pending.isIndexMoved ? said.indexBack : "", said.ignoredKept, pending.big ? said.bigLeft(pending.big) : ""].filter((note) => note !== "");
}
const emptyText = () => `${words$4().emptyLead}. ${words$4().emptyRest}`;
function targetOf(turn, label, max = LABEL_MAX) {
  if (turn !== null && turn !== undefined)
    return words$4().turn(turn);
  const name = turnName(label, lang());
  return isTurnName(name) ? clip$1(name, max) : `"${clip$1(name, max)}"`;
}
const QUESTION_LABEL_MAX = 40;
const questionOf = (pending) => words$4().question(targetOf(pending.turn, pending.entry.label, QUESTION_LABEL_MAX));
function titleOf(entry, meta) {
  const own = meta[entry.ref] ?? {};
  const prefix = SAFETY_PREFIXES.find((start) => entry.label.startsWith(start));
  if (own.isSafety === true || prefix !== undefined)
    return { title: words$4().beforeUndo, label: turnName(entry.label.slice((prefix ?? words$4().safetyPrefix).length), lang()) };
  return { title: own.turn === undefined ? words$4().saved : words$4().turn(own.turn), label: turnName(entry.label, lang()) };
}
function rowWords(entry, meta) {
  const { title, label } = titleOf(entry, meta);
  const isBare = label.trim() === "";
  if (isBare || title === words$4().beforeUndo)
    return { lead: title, kind: isBare ? null : label };
  return { lead: label, kind: title === words$4().saved ? null : title };
}
function factsOf$1(meta) {
  const said = words$4();
  const did = (meta.tools ?? []).map((glyph) => said.did[glyph] ?? "");
  return [meta.files ? said.files(meta.files) : "", ...did].filter((part) => part !== "").join(" · ");
}
const headerMeta = (view, now) => view.entries[0] === undefined ? "" : words$4().headerMeta(view.entries.length, ago$1(now - view.entries[0].at));
const motion$3 = paneMotion();
function picture$1(ui, drawing, key, opts) {
  const { Svg } = ui;
  return h(Svg, {
    key,
    ...motion$3.pic(key, drawing, opts)
  });
}
const undoPaths = (pending) => pending?.root === undefined ? [] : pending.files.map((file) => `${pending.root}/${file.path}`);
function undoFiles(ui, pending, opts) {
  const { files } = opts;
  if (!files || !opts.look.isRich || pending.root === undefined)
    return null;
  const said = words$4();
  return cardColumn(ui, { key: "cp-files" }, pending.files.map((file) => {
    const path = `${pending.root}/${file.path}`;
    const facts = [file.path.includes("/") ? file.path.replace(/\/[^/]*$/, "") : "", `+${file.added} −${file.removed}`, file.isRemoved ? said.willDelete : ""].filter(Boolean).join(" · ");
    return fileRef(ui, { path, key: `cp-file-${file.path}`, cwd: files.cwd, ...files.editor ? { editor: files.editor } : {}, onOpen: () => files.open(path), now: files.now, isCardless: files.isCardless, ...files.peeks[path] ? { peek: files.peeks[path] } : {}, after: [h(ui.Text, {
      dimColor: true,
      wrap: "wrap"
    }, facts)] });
  }));
}
function confirmCard(ui, pending, opts) {
  const { Box, Button } = ui;
  const frame = { width: svgWidth$1(opts.look.columns, { ...WIDTH$3, reserve: CARD_RESERVE }), mode: opts.look.theme.mode };
  const said = words$4();
  const head = headSvg$1(frame, { label: said.undo, meta: said.undoMeta, lead: questionOf(pending), rest: changedText(pending) });
  const confirm = confirmOf();
  const listed = undoFiles(ui, pending, opts);
  return cardColumn(ui, { borderStyle: "single", borderColor: boxColor("amber"), paddingX: 2, paddingY: 1, rowGap: 1 }, [
    picture$1(ui, head, "cp-card-head"),
    picture$1(ui, diffstatSvg(frame, pending, listed !== null), "cp-card-stat"),
    listed,
    ...notesOf(pending).map((note, index) => h(ui.Text, {
      key: `cp-note-${index}`,
      dimColor: true,
      wrap: "wrap"
    }, note)),
    h(Box, {
      key: "cp-buttons",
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
    }))
  ]);
}
function railMark(ui, spec, at) {
  const { Box, Svg } = ui;
  const rail = railSvg({ width: RAIL_W, mode: at.mode }, spec);
  return h(Box, {
    key: "mark",
    width: RAIL_COLS,
    flexShrink: 0
  }, h(Box, {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: RAIL_COLS,
    overflow: "hidden"
  }, h(Svg, {
    key: "rail",
    ...motion$3.pic(`cp-rail-${at.ref}`, { ...rail, height: RAIL_H }, { shows: spec })
  })));
}
function factsLine(ui, entry, opts) {
  const facts = factsOf$1(opts.meta[entry.ref] ?? {});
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
    }, ago$1(opts.now - entry.at)),
    isUndone ? h(Text, {
      key: "undone",
      dimColor: true
    }, `· ${words$4().undone}`) : null
  ];
  const body = [kind === null ? null : h(Text, {
    key: "label",
    dimColor: true,
    ...struck
  }, kind), factsLine(ui, entry, opts)];
  return ActionRow(ui, { box: `cp-row-${entry.ref}`, key: `cp-undo-${entry.ref}`, label: words$4().undo, mark: railMark(ui, opts.spec, { ref: entry.ref, mode: opts.look.theme.mode }), head, body, spaceBelow: space, onPress: () => opts.actions.onUndo(entry) });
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
    label: words$4().redo,
    onPress: () => actions.onUndo(redo)
  }));
}
function paneTree$2(ui, view, opts) {
  if (!opts.look.isRich)
    return textPane$1(ui, view, opts);
  const frame = { width: svgWidth$1(opts.look.columns, WIDTH$3), mode: opts.look.theme.mode };
  const count = view.entries.length;
  const said = words$4();
  const turns = view.entries.filter((entry) => titleOf(entry, opts.meta).title !== said.beforeUndo).length;
  const lead = count === 0 ? { lead: said.emptyLead, rest: said.emptyRest, joiner: ". " } : { lead: said.turnsSaved(turns), rest: "" };
  const meta = turns === count ? "" : said.hubDetail(count);
  const head = headSvg$1(frame, { label: said.title, meta, ...lead });
  const hasCards = opts.files !== undefined && view.pending !== null && view.pending.files.length > 0;
  return cardColumn(ui, { rowGap: 1, paddingBottom: hasCards ? CARD_ROOM : 0 }, [
    picture$1(ui, head, "cp-head", { shows: { lead, turns, count, frame } }),
    statusRow(ui, view, opts.actions),
    view.pending !== null && confirmCard(ui, view.pending, opts),
    view.pending === null && count > 0 && timeline(ui, view, opts)
  ]);
}

const CP_VIEW$1 = { plugin: "checkpoint", key: "view" };
const CP_META = { plugin: "checkpoint", key: "meta" };
const CP_THEME = { plugin: "checkpoint", key: "theme" };
const EMPTY_VIEW = { entries: [], status: null, isBusy: false, pending: null };
async function checkpointsPage($, ui, site, act) {
  setLang$3(lang$2());
  setLang$6(lang$2());
  const [viewSet, metaSet, themeSet, now, refs] = await Promise.all([$.state.get(CP_VIEW$1), $.state.get(CP_META), $.state.get(CP_THEME), $.clock.now(), readFileRefs($)]);
  const view = viewSet.value ?? EMPTY_VIEW;
  const meta = metaSet.value ?? {};
  const theme = themeSet.value ?? AUTO$1;
  const actions = {
    onUndo: (entry) => act("undo", entry.ref),
    onConfirm: () => act("confirm"),
    onCancel: () => act("cancel")
  };
  const look = { theme, columns: site.columns, isRich: site.surface !== "terminal" };
  const files = look.isRich ? pageFileRefs($, refs, undoPaths(view.pending)) : undefined;
  return paneTree$2(ui, view, { now, meta, look, actions, ...files ? { files } : {} });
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

let current$2 = "en";
const langOf$2 = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang$2(value) {
  current$2 = langOf$2(value);
  return current$2;
}
const pick$2 = (table) => table[current$2];

const count$1 = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const files$1 = (n) => count$1(n, "file", "files");
const EN$6 = {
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
  hubUncommitted: (n) => `${count$1(n, "file", "files")} changed`,
  hubCommit: "latest changes saved",
  hubClean: "all saved"
};
const TR$6 = {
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
  hubUncommitted: (n) => `${n} dosya değişti`,
  hubCommit: "son değişiklikler kaydedildi",
  hubClean: "hepsi kayıtlı"
};
const words$3 = () => pick$2({ en: EN$6, tr: TR$6 });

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
function dirname(path) {
  const i = path.lastIndexOf("/");
  return i <= 0 ? "/" : path.slice(0, i);
}
function inside(root, path) {
  return path === root || path.startsWith(root.endsWith("/") ? root : `${root}/`);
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
function stamp$1(ms, now = Date.now()) {
  if (!ms)
    return "";
  const d = new Date(ms);
  const today = new Date(now);
  const p = (v) => String(v).padStart(2, "0");
  if (d.toDateString() === today.toDateString())
    return `${p(d.getHours())}:${p(d.getMinutes())}`;
  const w = words$3();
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
  return `${v < 100 ? v.toFixed(1).replace(".", words$3().decimal) : Math.round(v)} ${units[i]}`;
}
const unsized = (t, rows) => rows.filter((r) => r.node.kind === "dir" && !(r.node.id in t.dirSizes)).map((r) => r.node.id);

function shortPath(path) {
  return path;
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
  }, words$3().selected, relOrShort(s.t, s.t.selected))) : null, h(Box, {
    flexGrow: 1
  }), chip);
}

const RANK$2 = { exact: 0, share: 1, guess: 2 };
const NO_COST = { tokens: 0, kind: "exact", reads: 0 };
function merge(a, b) {
  if (!a)
    return b;
  return { tokens: a.tokens + b.tokens, kind: RANK$2[b.kind] > RANK$2[a.kind] ? b.kind : a.kind, reads: a.reads + b.reads };
}
const sumOf = (costs) => costs.reduce((acc, c) => merge(acc, c), NO_COST);

const MARK$2 = { exact: "", share: "≈", guess: "~" };
const THOUSAND$1 = 1000;
const DECIMAL_BELOW = 100;
const grouped$1 = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, words$3().thousands);
function short$2(n) {
  if (n < THOUSAND$1)
    return String(Math.round(n));
  const k = n / THOUSAND$1;
  return k < DECIMAL_BELOW ? `${k.toFixed(1).replace(".", words$3().decimal)}k` : `${Math.round(k)}k`;
}
const costText$1 = (c, isShort = false) => `${MARK$2[c.kind]}${isShort ? short$2(c.tokens) : grouped$1(c.tokens)}`;
function turnCost(turn) {
  const all = Object.values(turn.costs ?? {});
  return all.length ? sumOf(all) : null;
}
function rowCost(turn, id) {
  const c = turn.costs?.[id];
  return c ? `${costText$1(c, true)} ${words$3().tokUnit}` : "";
}

const files = (n) => count$1(n, "file", "files");
const EN$5 = {
  onBranch: (branch) => `Line of work (branch): ${branch}`,
  unsaved: (n) => `${files(n)} changed and not saved yet`,
  allSaved: "everything is saved",
  noRepo: "This folder has no version history (git), so changes are not tracked.",
  touchedTitle: "Touched by Claude this turn",
  changedTitle: "Changed since the last saved version",
  foundTitle: (n, cut) => `Found · ${n} files${cut === null ? "" : `, the first ${cut} shown`}`,
  hiddenFound: (n) => `${n} more in hidden files and folders, which are off:`,
  foundNone: "No file matches.",
  treeTitle: "All files",
  hiddenShown: "hidden files and folders shown",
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
const TR$5 = {
  onBranch: (branch) => `Çalışma dalı (branch): ${branch}`,
  unsaved: (n) => `${n} dosya değişti, henüz kaydedilmedi`,
  allSaved: "hepsi kayıtlı",
  noRepo: "Bu klasörde sürüm geçmişi (git) yok, değişiklikler izlenmiyor.",
  touchedTitle: "Claude'un bu turda dokundukları",
  changedTitle: "Son kayıttan beri değişenler",
  foundTitle: (n, cut) => `Bulunanlar · ${n} dosya${cut === null ? "" : `, ilk ${cut} gösteriliyor`}`,
  hiddenFound: (n) => `${n} eşleşme daha gizli dosya ve klasörlerde, onlar kapalı:`,
  foundNone: "Eşleşen dosya yok.",
  treeTitle: "Tüm dosyalar",
  hiddenShown: "gizli dosya ve klasörler gösteriliyor",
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
const deskWords = () => pick$2({ en: EN$5, tr: TR$5 });

const baseName$1 = (id) => id.slice(id.lastIndexOf("/") + 1);
function relDir(id, root) {
  const rel = id.startsWith(`${root}/`) ? id.slice(root.length + 1) : id;
  const cut = rel.lastIndexOf("/");
  return cut < 0 ? "" : rel.slice(0, cut);
}
const relPath = (id, root) => id.startsWith(`${root}/`) ? id.slice(root.length + 1) : id;
const where = (id, root) => {
  const dir = relDir(id, root);
  return { text: dir ? words$3().inDir(dir) : words$3().inRoot, cls: "mid" };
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
  const w = words$3();
  const parts = [
    count(turn, "read") ? w.openedFiles(count(turn, "read")) : "",
    count(turn, "edit") ? w.editedFiles(count(turn, "edit")) : ""
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : w.noTouchYet;
}
function liveHero(input, latest) {
  const same = input.turn.touches.filter((t) => t.role === latest.role && input.live.has(t.id));
  const w = words$3();
  const [lead = "", tail = ""] = w.liveOne[latest.role];
  const isMany = same.length > 1;
  const title = isMany ? { lead: w.liveMany[latest.role](same.length), name: "", tail: "" } : { lead, name: baseName$1(latest.id), tail };
  const sub = latest.role === "commit" ? shaParts(input) : [where(latest.id, input.root)];
  return { label: w.now, title, sub };
}
function shaParts(input) {
  const sha = input.turn.sha ? [{ text: input.turn.sha, cls: "mid", isNum: true }] : [];
  const branch = input.branch ? [{ text: `${sha.length ? " · " : ""}${words$3().onBranch(input.branch)}`, cls: "lo" }] : [];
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
  const w = words$3();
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
  const w = words$3();
  const latest = [...turn.touches].filter((t) => input.live.has(t.id)).sort((a, b) => a.at - b.at).pop();
  if (latest)
    return liveHero(input, latest);
  if (input.isCommitting) {
    const sub = input.branch ? [{ text: w.toBranch(input.branch), cls: "mid" }] : [];
    return { label: w.now, title: { lead: w.committing, name: "", tail: "" }, sub };
  }
  return quiet(w.now, w.thinking, tally(turn));
}
function heroOf$1(input) {
  const { turn } = input;
  if (turn.isRunning)
    return { ...runningHero(input), isLive: true };
  if (!turn.hasRun)
    return quiet(words$3().now, words$3().waiting, words$3().waitingSub);
  return doneHero(input);
}
const heroText = (h) => `${h.title.lead}${h.title.name}${h.title.tail}`;
const subText = (h) => h.sub.map((p) => p.text).join("");

const LIST_MAX$1 = { touched: 20, changed: 30, found: 20 };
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
  return [...best].slice(0, LIST_MAX$1.touched).map(([id, role]) => {
    const cost = turn.costs?.[id];
    return { ...itemOf(t, id, (id === liveId ? w.doing : w.did)[role]), ...cost ? { cost: w.tokens(costText$1(cost)) } : {} };
  });
}
function changedItems(t) {
  const marked = Object.keys(t.git).filter((id) => id !== t.root && !t.untrackedDirs.includes(id) && !t.ignored.includes(id));
  const dirs = new Set(marked.flatMap((id) => marked.filter((other) => other.startsWith(`${id}/`)).length > 0 ? [id] : []));
  return marked.filter((id) => !dirs.has(id)).sort().slice(0, LIST_MAX$1.changed).map((id) => itemOf(t, id, ""));
}
function foundItems(t) {
  if (!t.query.trim())
    return [];
  return visibleRows(t).filter((r) => r.node.kind !== "dir").slice(0, LIST_MAX$1.found).map((r) => itemOf(t, r.node.id, ""));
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

const ICON$1 = {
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
const TONES$1 = {
  orange: { bright: ["#f97316", "#fb923c", "#fdba74", "#ffedd5"], dim: ["#8a4316", "#a3562a", "#bd7444", "#d29267"], solid: "#f97316" },
  green: { bright: ["#22c55e", "#4ade80", "#86efac", "#dcfce7"], dim: ["#14532d", "#166534", "#2f7a47", "#4f9a66"], solid: "#4ade80" },
  teal: { bright: ["#14b8a6", "#2dd4bf", "#5eead4", "#ccfbf1"], dim: ["#0f5e57", "#16786f", "#2a9488", "#4fb3a8"], solid: "#2dd4bf" },
  blue: { bright: ["#3b82f6", "#60a5fa", "#93c5fd", "#dbeafe"], dim: ["#1e3a8a", "#1d4ed8", "#3b6fd1", "#6b93dc"], solid: "#60a5fa" },
  iris: { bright: ["#a855f7", "#c084fc", "#d8b4fe", "#f3e8ff"], dim: ["#581c87", "#6b21a8", "#8b47c4", "#a874d6"], solid: "#c084fc" },
  purple: { bright: ["#a855f7", "#c084fc", "#d8b4fe", "#f3e8ff"], dim: ["#581c87", "#6b21a8", "#8b47c4", "#a874d6"], solid: "#c084fc" },
  cyan: { bright: ["#06b6d4", "#22d3ee", "#67e8f9", "#cffafe"], dim: ["#155e75", "#0e7490", "#2b8ea3", "#5aa9b8"], solid: "#22d3ee" },
  red: { bright: ["#ef4444", "#f87171", "#fca5a5", "#fee2e2"], dim: ["#7f1d1d", "#991b1b", "#b54040", "#c96a6a"], solid: "#f87171" }
};
const BRANCH_ICON = ICON$1.branch;

const cp = (n) => String.fromCodePoint(n);
const CHEVRON_OPEN = cp(62588);
const CHEVRON_CLOSED = cp(62560);
const NAMES$1 = {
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
  const named = NAMES$1[lower];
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

const BOLD_WIDTH = 1.07;
function measure$2(text, size, isBold = false) {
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
  if (measure$2(text, size, isBold) <= width)
    return text;
  const chars = [...text];
  let keep = chars.length - 1;
  while (keep > 2) {
    const head = Math.ceil(keep / 2);
    const cut = `${chars.slice(0, head).join("")}…${chars.slice(chars.length - (keep - head)).join("")}`;
    if (measure$2(cut, size, isBold) <= width)
      return cut;
    keep -= 1;
  }
  return `${chars[0] ?? ""}…`;
}

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function mix$1(a, b, t) {
  const from = channels(a);
  const to = channels(b);
  return `#${from.map((v, i) => Math.round(v + ((to[i] ?? v) - v) * t).toString(16).padStart(2, "0")).join("")}`;
}
const DARK_LO = "#8E8A80";
const LIGHT_LO = "#77726A";
const DARK$2 = {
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
    note: { fg: mix$1("#B19CF3", DARK_LO, 0.4), tint: "#25222F", line: "#3B3650" },
    neutral: { fg: DARK_LO, tint: "#2A2A27", line: "#3A3935" }
  }
};
const LIGHT$2 = {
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
    note: { fg: mix$1("#6243C4", LIGHT_LO, 0.35), tint: "#F2EFFA", line: "#D9D2EE" },
    neutral: { fg: LIGHT_LO, tint: "#EFECE5", line: "#DCD7CC" }
  }
};
const paletteOf$1 = (isLight) => isLight ? LIGHT$2 : DARK$2;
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
    data: mix$1(roles.read.fg, roles.ok.fg, TEAL_SHARE),
    image: roles.plan.fg,
    other: pal.lo
  };
  return inks[kind];
}
const folderInk = (pal) => mix$1(pal.roles.warn.fg, pal.mid, SAND_SHARE);

const ADD_COLOR$1 = "#98c379";
const DEL_COLOR$1 = "#e06c75";
const PX_PER_COL$1 = 9;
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
function metaOf$2(ctx, r) {
  const { t } = ctx;
  const n = r.node;
  if (t.showSize) {
    if (n.kind === "dir")
      return n.id in t.dirSizes ? formatSize(t.dirSizes[n.id] ?? -1) : "…";
    return n.kind === "file" || n.kind === "link" && n.size > 0 ? formatSize(n.size) : "";
  }
  return t.diff[n.id] || n.kind !== "file" ? "" : stamp$1(n.mtime, ctx.now);
}
const fit$1 = (name, cols) => name.length > cols ? name.slice(0, Math.max(1, cols - 1)) + "…" : name;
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
function glyphOf$1(ctx, r) {
  const n = r.node;
  if (!ctx.unicode)
    return fileIcon(n, r.open, n.kind === "dir" && n.id === ctx.t.top);
  return n.kind === "dir" ? "■" : "·";
}
function terminalRow$2(ctx, r) {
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
  const meta = metaOf$2(ctx, r);
  const cost = ctx.costOf(n.id);
  const locText = loc ? `${loc[0] ? ` +${loc[0]}` : ""}${loc[1] ? ` -${loc[1]}` : ""}` : "";
  const dirCounts = n.kind === "dir" ? countSegs(t.counts[n.id], theme) : [];
  const badge = badgeText(ctx, { status, isIgnored, hasCounts: dirCounts.length > 0 });
  const countsText = dirCounts.map((c) => c.t).join("");
  const cols = Math.max(4, ctx.width - r.depth * 2 - 6 - (meta ? meta.length + 1 : 0) - (cost ? cost.length + 1 : 0) - locText.length - badge.length - countsText.length);
  const caret = caretOf(r, unicode);
  const glyph = glyphOf$1(ctx, r);
  const lit = isBright || isDim;
  const left = [
    { t: "  ".repeat(r.depth) },
    { t: caret, c: theme.muted },
    lit ? { t: glyph + " ", sh: tone, dim: isDim, one: true } : { t: glyph + " ", c: colors.icon },
    lit ? { t: fit$1(n.name, cols), sh: tone, dim: isDim, b: isBright } : { t: fit$1(n.name, cols), c: colors.name, b: n.id === t.selected, s: status === "D" && n.kind !== "dir" }
  ];
  const right = [];
  if (cost)
    right.push({ t: ` ${cost}`, c: TONES$1.blue?.solid ?? theme.accent });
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
const dotOf$1 = (ctx, id) => fileState(ctx, id)?.c ?? null;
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
  const meta = metaOf$2(ctx, r);
  return { must: changeMark(ctx, n), may: [...lines, ...meta ? [{ t: ` ${meta}`, c: pal.lo }] : []] };
}
const widthOf = (segs) => measure$2(segs.map((x) => x.t).join(""), NAME_PX);
function fitRow(ctx, r, right, isBold) {
  const room = (ctx.width - r.depth * LEVEL_CELLS - MARK_CELLS) * PX_PER_COL$1 - (r.node.kind === "dir" ? BUTTON_PAD_PX : 0);
  const whole = measure$2(r.node.name, NAME_PX, isBold);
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
function desktopRow$1(ctx, r) {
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

const BRANCH_ROW = "#branch";

const NO_TURN$1 = { isRunning: false, hasRun: false, touches: [], sha: "", committed: 0, costs: {} };

const ACTIVITY_TTL_MS = 45000;

const RUNNING_MAX_MS = 600000;
const LIVE_SPREAD_MS = 1500;
const PIN_SHARE = 3;
const MIN_REST = 3;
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
  const w = words$3();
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
function spanOf$1(s, rows, room) {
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
  const { from, pinned } = spanOf$1(s, rows, room);
  const max = Math.max(0, rows.length - room);
  mem.view = { from, max };
  const shown = rows.slice(from, from + room - pinned.length);
  const { toSpec, colors } = draw;
  const note = (text) => ({ id: "", left: [{ t: text, c: colors.note }], right: [] });
  const specs = [...rows.length === 0 ? [note(words$3().emptyFolder)] : [], ...pinned.map(toSpec), ...pinned.length > 0 ? [note("  ⋮")] : [], ...shown.map(toSpec)];
  const barSize = Math.max(1, Math.round(specs.length * shown.length / Math.max(1, rows.length)));
  const bar = { pos: max ? Math.round(from / max * (specs.length - barSize)) : 0, size: barSize, thumb: colors.thumb, track: colors.track };
  return { rows: [...pinned, ...shown], specs, ...rows.length > shown.length + pinned.length ? { bar } : {} };
}

const MORE_KEYS = ["hidden", "collapse", "size", "up", "cwd", "refresh", "unselect"];
function toolLabels() {
  const { tools } = words$3();
  return { refresh: tools.refresh, collapse: tools.collapse, size: tools.sizes, up: tools.up, cwd: tools.cwd, hidden: tools.hidden, unselect: tools.unselect, more: tools.more };
}
const isOnOf = (t) => ({ size: t.showSize, hidden: t.showHidden, more: t.showTools });
function drawFind(ui, bar) {
  const { Box, Button, Input } = ui;
  const { t } = bar;
  const w = words$3();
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
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 2
  }, more.map((k) => h(Button, {
    key: k,
    plain: true,
    dimColor: isOn[k] !== true,
    label: labels[k],
    onPress: act[k]
  })));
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
function cardOf$2(ui, n, at) {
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
  }), spec.right.map((seg, i) => segView(ui, seg, `r${i}`)), cardOf$2(ui, node, { tree }));
}

const TREE_MAX_ROWS = 250;
function syncNote(ui, t) {
  const b = t.top ? t.branch : null;
  if (!b || b.ahead === 0 && b.behind === 0)
    return null;
  const said = words$3();
  const parts = [b.ahead > 0 ? said.notSent(b.ahead, b.upstream) : "", b.behind > 0 ? said.notHere(b.behind) : ""];
  return h(ui.Text, {
    key: "ft-sync",
    dimColor: true,
    wrap: "wrap"
  }, parts.filter(Boolean).join(" · "));
}
const isSaidAbove = (s) => !s.turn.isRunning && s.latest?.kind === "git commit" && s.latest.state === "done" && s.turn.sha !== "" && s.latest.detail === s.turn.sha;
const motion$2 = paneMotion();
function readsLine(ui, s) {
  const turn = turnCost(s.turn);
  const total = s.readTotal;
  if (!turn)
    return null;
  const w = deskWords();
  const session = total && total.reads > turn.reads ? ` · ${w.readsSession(costText$1(total))}` : "";
  return h(ui.Text, {
    key: "ft-reads",
    dimColor: true,
    wrap: "wrap"
  }, `${w.readsThisTurn(costText$1(turn))}${session}`);
}
function statusLines(ui, s) {
  const { Box, Text } = ui;
  const { t } = s;
  const w = deskWords();
  const hero = heroOf$1(heroInput(s));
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
  const labels = words$3().tools;
  return h(Box, {
    key: "ft-tree-head",
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  }, h(Text, {
    bold: true
  }, w.treeTitle), h(Button, {
    key: "more",
    plain: true,
    dimColor: !s.t.showTools,
    label: labels.more,
    onPress: act.tool.more
  })), drawMore(ui, { t: s.t, act: act.tool, search: { onInput: act.find, onSubmit: act.jump } }), s.t.showHidden ? h(Text, {
    dimColor: true,
    wrap: "wrap"
  }, w.hiddenShown) : null);
}
function treeRows(ui, s, at) {
  const { act } = at;
  const { Text } = ui;
  const pal = paletteOf$1(s.look.isLight);
  const rows = rowCtx(s, at.width, true);
  const win = treeWindow({ ...s, t: { ...s.t, scroll: 0 } }, TREE_MAX_ROWS, { toSpec: (r) => desktopRow$1(rows, r), colors: { thumb: pal.lineStrong, track: pal.line, note: pal.lo } });
  if (s.t.showSize)
    act.sizes(unsized(s.t, win.rows));
  const nodes = new Map(win.rows.map((r) => [r.node.id, r.node]));
  const tree = { ctx: at.ctx, rows, fold: act.fold, hoverBg: mix$1(pal.line, pal.sheet, 0.5), activeBg: pal.line, cursor: s.t.cursor };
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
      label: words$3().tools.hidden,
      onPress: at.act.tool.hidden
    }))
  ]);
}
const grouped = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, words$3().thousands);
function drawDesktop(ui, frame, act) {
  const { s, room, home } = frame;
  const { t } = s;
  const w = deskWords();
  const ground = paletteOf$1(s.look.isLight).sheet;
  const rows = rowCtx(s, 1, true);
  const ctx = { peeks: frame.peeks ?? {}, now: s.now, isCardless: frame.isCardless === true, cwd: s.cwd, dotOf: (id) => dotOf$1(rows, id), open: act.open, ground, ...frame.editor ? { editor: frame.editor } : {} };
  const find = { onInput: act.find, onSubmit: act.jump };
  return cardColumn(ui, { gap: 1, paddingBottom: CARD_ROOM }, [
    home,
    statusLines(ui, s),
    fileList(ui, { key: "touched", title: w.touchedTitle, items: touchedItems(t, s.turn), ctx }),
    fileList(ui, { key: "changed", title: w.changedTitle, items: changedItems(t), ctx }),
    drawFind(ui, { t, act: act.tool, search: find }),
    t.query.trim() ? foundList(ui, { s, act, ctx }) : null,
    cardColumn(ui, { key: "ft-tree" }, [treeHead(ui, s, act), ...treeRows(ui, s, { act, width: room.width, ctx })])
  ]);
}

const isPageTaller = (e) => typeof e.contentRows === "number" && typeof e.bodyRows === "number" && e.contentRows > e.bodyRows;

const TERMINAL_TONE = { purple: "blue", iris: "purple" };
const SHIMMER = Object.fromEntries(Object.keys(TONES$1).map((k) => {
  const v = TONES$1[TERMINAL_TONE[k] ?? k] ?? TONES$1[k];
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
  }, ` ${words$3().clean}`));
}
function terminalBranch(ui, s, unicode) {
  const { Box, Text } = ui;
  const { t, theme } = s;
  if (!t.top || !t.branch)
    return null;
  const b = t.branch;
  const isFlash = s.bright.has(BRANCH_ROW);
  const tone = TONES$1[t.flashTones[BRANCH_ROW] ?? "teal"]?.solid;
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
    placeholder: words$3().find,
    submitLabel: words$3().findGo,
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
  const said = words$3();
  const parts = [
    turn ? `${costText$1(turn)} ${said.tokUnit}` : "",
    total && total.reads > (turn?.reads ?? 0) && width >= SESSION_COST_COLS ? said.costSession(costText$1(total, true)) : ""
  ];
  return parts.filter(Boolean).join(" · ");
}
function nowLine(ui, s, width) {
  const { Box, Text } = ui;
  const hero = heroOf$1(heroInput(s));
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
  const win = treeWindow(s, Math.max(MIN_BODY, room.bodyRows - fixedRows(s)), { toSpec: (r) => terminalRow$2(ctx, r), colors: { thumb: theme.accent, track: theme.muted, note: theme.muted } });
  if (t.showSize)
    act.sizes(unsized(t, win.rows));
  const chip = s.latest ? activityChip(ui, s.latest, { unicode, colorOf: (tone) => TONES$1[tone]?.solid ?? theme.accent }) : null;
  const rows = { rows: win.specs, active: t.cursor, activeBg: theme.selection, hoverBg: faint(theme.selection), tones: SHIMMER, pointer: s.feel.pointer, ...win.bar ? { bar: win.bar } : {} };
  return h(Box, {
    flexDirection: "column",
    minHeight: Math.max(1, room.bodyRows),
    backgroundColor: theme.bg || undefined
  }, home, headRow(ui, { t, theme, unicode, isFollowing: s.feel.follow, act: act.tool }), terminalBranch(ui, s, unicode), !t.top && h(Text, {
    color: theme.muted
  }, unicode ? "± " : " ", words$3().noRepo), s.turn.hasRun && nowLine(ui, s, room.width), searchRow(ui, { t, act, label: "/ ", clear: unicode ? "×" : "\uDB80\uDD56" }), h(Client, {
    key: "rows",
    module: "./rows.tsx",
    props: rows
  }), h(Box, {
    flexGrow: 1
  }), footer(ui, s, chip));
}

const TREE$1 = { plugin: "filetree", key: "tree" };
const THEME$1 = { plugin: "filetree", key: "theme" };
const ACTIVITY = { plugin: "filetree", key: "activity" };
const TURN$3 = { plugin: "filetree", key: "turn" };
const READS = { plugin: "filetree", key: "reads" };
const LOOK = { plugin: "filetree", key: "look" };
const FEEL = { plugin: "filetree", key: "feel" };
const PEEKS = { plugin: "filetree", key: "peeks" };
const STAGE$2 = { plugin: "modz", key: "stage" };
const ACT$2 = { plugin: "modz", key: "act" };
const PAGE$1 = "files";
const MIN_WIDTH = 24;
const FEEL_DEFAULT = { glyphs: "auto", noNerd: false, pointer: true, followClaude: true, follow: true };
const shown = { at: -1, isLoaded: false };
async function filesPage($, ui, site, act) {
  setLang$2(lang$2());
  setLang$6(lang$2());
  const [tree, theme, activity, turn, reads, look, feel, staged, now, peeks, preview, cwd] = await Promise.all([
    $.state.get(TREE$1),
    $.state.get(THEME$1),
    $.state.get(ACTIVITY),
    $.state.get(TURN$3),
    $.state.get(READS),
    $.state.get(LOOK),
    $.state.get(FEEL),
    $.state.get(STAGE$2),
    $.clock.now(),
    $.state.get(PEEKS),
    $.env.get("MODZ_PREVIEW"),
    readSessionCwd($)
  ]);
  const t = { ...emptyTree(""), ...tree.value };
  const parts = {
    theme: theme.value,
    activities: activity.value ?? [],
    turn: { ...NO_TURN$1, ...turn.value },
    readTotal: reads.value,
    look: look.value,
    feel: { ...FEEL_DEFAULT, ...feel.value }
  };
  const stagedAt = staged.value?.at;
  const at = typeof stagedAt === "number" ? stagedAt : -1;
  const isLoaded = t.nodes.length > 0;
  if (at !== shown.at || isLoaded !== shown.isLoaded)
    motion$2.reset();
  Object.assign(shown, { at, isLoaded });
  const s = sceneFrom({ ...parts, t, now, cwd });
  const tool = Object.fromEntries(Object.keys(toolLabels()).map((key) => [key, () => act(key)]));
  const acts = { tool, find: (v) => act("find", v), jump: (v) => act("jump", v), sizes: () => {
    return;
  }, open: (path) => act("open", path), fold: (id) => act("fold", id) };
  const room = { width: Math.max(MIN_WIDTH, site.columns), bodyRows: site.rows };
  const editor = pageEditor();
  const frame = { s, room, home: null, peeks: peeks.value ?? {}, isCardless: isPreviewOff(preview), ...editor ? { editor } : {} };
  return site.surface === "desktop" ? drawDesktop(ui, frame, acts) : drawTerminal(ui, frame, acts);
}
async function isFilesUp($) {
  return paneOf((await $.state.get(STAGE$2)).value) === PAGE$1;
}
async function handOn($, action, sent) {
  await $.state.set(ACT$2, { page: PAGE$1, action, arg: JSON.stringify({ ...sent, view: mem.view }), at: Date.now() });
}
function wireFilesPage(on) {
  learnAddedFolders(on);
  on("ui.message", async ($, e, next) => {
    if (e.requestId !== HUB_PANE || e.element !== "rows" || !await isFilesUp($))
      return next(e);
    await handOn($, "rows", { data: e.data, surface: e.surface });
    return {};
  });
  on("ui.scroll", { component: "Pane", requestId: HUB_PANE }, async ($, e, next) => {
    if (e.origin?.kind === "plugin" || isPageTaller(e) || !await isFilesUp($))
      return next(e);
    await handOn($, "scroll", { by: e.by });
    return {};
  });
  on("ui.focus", { component: "Pane", requestId: HUB_PANE }, async ($, e, next) => {
    const done = await next(e);
    if (await isFilesUp($))
      await handOn($, "focus", {});
    return done;
  });
}

const plural$3 = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const EN$4 = {
  units: { second: "s", minute: "m", hour: "h" },
  left: (duration) => `about ${duration} left (estimate)`,
  headline: (done, total) => `${done}/${plural$3(total, "step", "steps")}`,
  drawnCount: (done, total) => done === total ? `All ${plural$3(total, "step", "steps")} done` : `${done} of ${plural$3(total, "step", "steps")} done`,
  hubDone: (total) => `${total} of ${total} done`,
  hubUnstarted: (total) => `${plural$3(total, "step", "steps")} · not started`,
  hubWaiting: (done, total) => `${done} of ${plural$3(total, "step", "steps")} · waiting`,
  hubLive: (done, total) => `${done} of ${plural$3(total, "step", "steps")}`,
  checks: (done, total) => `${done}/${plural$3(total, "item", "items")}`,
  files: (n) => plural$3(n, "file", "files"),
  agentsDone: (n) => `${plural$3(n, "helper agent", "helper agents")} done`,
  moreSteps: (n) => plural$3(n, "more step", "more steps"),
  earlierSteps: (n) => plural$3(n, "earlier step", "earlier steps"),
  notStarted: "not started",
  waitingSince: (duration) => `waiting · ${duration} ago`,
  waiting: "waiting",
  tickedAtOnce: "ticked at once",
  tickedTogether: (n) => `These ${n} steps were marked done together; when each was done was not seen`,
  allDone: "done",
  paneFailed: "The plan could not be drawn; here is the plain list.",
  emptyLead: "No plan yet",
  emptyHow: "When Claude splits work into steps, they show up here. To get a plan now, write “make a plan first” in the chat.",
  tasksLabel: "task list",
  approvedLabel: "approved plan",
  subagent: "helper agent",
  stepTitle: (n) => `Step ${n}`,
  command: "Open the panel that shows the plan steps and where the work is",
  finishEyebrow: "Plan",
  finishHeadline: (open, total) => `${open} of ${plural$3(total, "step", "steps")} still open`,
  finishNext: (title) => `Next: ${title}`,
  finishContinue: "Continue the plan",
  finishMarkDone: "Stop tracking this plan",
  finishNotNow: "Not now",
  continuePrompt: (title) => `Continue the plan with the next open step: ${title}. Keep the task list current as you go.`,
  stepHead: (at, of) => `Step ${at} of ${of} under way`,
  stepsHead: (count, of) => `${count} of ${of} steps under way at once`,
  nextHead: (at, of) => `Next up: step ${at} of ${of}`,
  waitHead: (at, of) => `Waiting at step ${at} of ${of}`,
  quietSince: (duration) => `last moved ${duration} ago`,
  outsideBadges: { chatgpt: "ChatGPT", gemini: "Gemini", dimi: "Dimi" },
  doneAgo: (span) => `done ${span} ago`,
  helperOn: (task) => `A helper agent is on it: ${task}`,
  helpersOn: (n) => `${n} helper agents are on it:`,
  claudeOn: "Claude is working on this step itself",
  runningFor: (span) => `under way for ${span}`,
  from: (source) => `Source: ${source}`
};
const TR$4 = {
  units: { second: " sn", minute: " dk", hour: " sa" },
  left: (duration) => `tahmini kalan süre ~${duration}`,
  headline: (done, total) => `${done}/${total} adım`,
  drawnCount: (done, total) => done === total ? `${total} adımın hepsi bitti` : `${done}/${total} adım bitti`,
  hubDone: (total) => `${total}/${total} bitti`,
  hubUnstarted: (total) => `${total} adım · başlamadı`,
  hubWaiting: (done, total) => `${done}/${total} adım · bekliyor`,
  hubLive: (done, total) => `${done}/${total} adım`,
  checks: (done, total) => `${done}/${total} madde`,
  files: (n) => `${n} dosya`,
  agentsDone: (n) => `${n} yardımcı ajan bitti`,
  moreSteps: (n) => `${n} adım daha`,
  earlierSteps: (n) => `Önceki ${n} adım`,
  notStarted: "başlamadı",
  waitingSince: (duration) => `bekliyor · ${duration} önce`,
  waiting: "bekliyor",
  tickedAtOnce: "toplu işaretlendi",
  tickedTogether: (n) => `Bu ${n} adım birlikte bitti diye işaretlendi; ne zaman yapıldıkları görülmedi`,
  allDone: "tamam",
  paneFailed: "Plan çizilemedi, düz liste gösteriliyor.",
  emptyLead: "Henüz plan yok",
  emptyHow: "Claude bir işi adımlara bölünce adımlar burada görünür. Hemen plan istersen sohbete “önce plan yap” yaz.",
  tasksLabel: "görev listesi",
  approvedLabel: "onaylı plan",
  subagent: "yardımcı ajan",
  stepTitle: (n) => `Adım ${n}`,
  command: "Plandaki adımları ve işin nerede olduğunu gösteren paneli aç",
  finishEyebrow: "Plan",
  finishHeadline: (open, total) => `${open}/${total} adım hâlâ açık`,
  finishNext: (title) => `Sıradaki: ${title}`,
  finishContinue: "Plana devam et",
  finishMarkDone: "Planı takipten çıkar",
  finishNotNow: "Şimdi değil",
  continuePrompt: (title) => `Plana sıradaki açık adımla devam et: ${title}. Görev listesini ilerledikçe güncel tut.`,
  stepHead: (at, of) => `Adım ${at}/${of} sürüyor`,
  stepsHead: (count, of) => `${of} adımdan ${count} tanesi aynı anda sürüyor`,
  nextHead: (at, of) => `Sıradaki: adım ${at}/${of}`,
  waitHead: (at, of) => `Adım ${at}/${of} bekliyor`,
  quietSince: (duration) => `son hareket ${duration} önce`,
  outsideBadges: { chatgpt: "ChatGPT", gemini: "Gemini", dimi: "Dimi" },
  doneAgo: (span) => `${span} önce bitti`,
  helperOn: (task) => `Bir yardımcı ajan bu adımda çalışıyor: ${task}`,
  helpersOn: (n) => `${n} yardımcı ajan bu adımda çalışıyor:`,
  claudeOn: "Claude bu adımda kendisi çalışıyor",
  runningFor: (span) => `${span} sürüyor`,
  from: (source) => `Kaynak: ${source}`
};
const WORDS$8 = { en: EN$4, tr: TR$4 };
const words$2 = () => pick$4(WORDS$8);

const MARKERS = { task: "task", görev: "task", step: "step", adım: "step", phase: "phase", aşama: "phase" };
const markerOf = (word) => MARKERS[word.toLocaleLowerCase("tr")] ?? "";
function baseName(path) {
  return path.split("/").pop() ?? path;
}

const MATCH_MIN = 0.6;
const MIN_WORD = 3;
const FOLD = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
const NUMBER_REF = /\b(task|step|adım|görev|phase|aşama)\s*(\d+)\b/i;
const NUMBER_LEAD = /^\s*(\d+)[.):]\s/;
const RANK$1 = { pending: 0, in_progress: 1, completed: 2 };
function normalize(text) {
  return text.toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, (char) => FOLD[char] ?? char).replace(/\b(?:task|step|adim|gorev|phase|asama)\s*\d+\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
}
function wordSet(text) {
  return new Set(normalize(text).split(" ").filter((word) => word.length >= MIN_WORD));
}
function numbered(text) {
  const ref = NUMBER_REF.exec(text);
  if (ref !== null)
    return { number: Number(ref[2]), marker: markerOf(ref[1] ?? "") };
  const lead = NUMBER_LEAD.exec(text);
  return lead === null ? null : { number: Number(lead[1]), marker: "" };
}
function similarity(a, b) {
  const left = wordSet(a);
  const right = wordSet(b);
  const smaller = Math.min(left.size, right.size);
  if (smaller === 0)
    return normalize(a) !== "" && normalize(a) === normalize(b) ? 1 : 0;
  let shared = 0;
  for (const word of left)
    if (right.has(word))
      shared += 1;
  return shared / smaller;
}
function score(step, task) {
  const found = numbered(task.subject);
  const shared = similarity(step.title, task.subject);
  const isSameNumber = step.number !== null && found?.number === step.number;
  const isSameWord = step.marker === undefined || (step.marker === "" ? shared > 0 : step.marker === found?.marker);
  return isSameNumber && isSameWord ? 1 : shared;
}
function matchTasks(steps, tasks) {
  const pairs = [];
  steps.forEach((step, stepIndex) => tasks.forEach((task, taskIndex) => {
    const value = score(step, task);
    if (value >= MATCH_MIN)
      pairs.push({ step: stepIndex, task: taskIndex, value });
  }));
  pairs.sort((a, b) => b.value - a.value);
  const matched = new Map;
  const usedTasks = new Set;
  for (const pair of pairs) {
    const task = tasks[pair.task];
    if (matched.has(pair.step) || usedTasks.has(pair.task) || task === undefined)
      continue;
    matched.set(pair.step, task);
    usedTasks.add(pair.task);
  }
  return matched;
}
function slug(text) {
  return text.toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, (char) => FOLD[char] ?? char).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function uniqueKey(title, seen) {
  const base = slug(title) || "step";
  let key = base;
  for (let index = 2;seen.has(key); index += 1)
    key = `${base}-${index}`;
  seen.add(key);
  return key;
}
function docStatus(step) {
  if (step.isChecked || step.checksTotal > 0 && step.checksDone === step.checksTotal)
    return "completed";
  return step.checksDone > 0 ? "in_progress" : "pending";
}
function creditOf(status, step) {
  if (status === "completed")
    return 1;
  return status === "in_progress" && step.checksTotal > 0 ? step.checksDone / step.checksTotal : 0;
}
function fromTasks(tasks) {
  const seen = new Set;
  const steps = tasks.map((task) => ({
    key: uniqueKey(task.subject, seen),
    title: task.subject,
    status: task.status,
    credit: creditOf(task.status, { checksDone: 0, checksTotal: 0 }),
    checksDone: 0,
    checksTotal: 0
  }));
  return { steps, source: words$2().tasksLabel };
}
function fromDoc(doc, matched) {
  const seen = new Set;
  return doc.steps.map((step, index) => {
    const fromTask = matched.get(index)?.status ?? "pending";
    const fromDocument = docStatus(step);
    const status = RANK$1[fromTask] >= RANK$1[fromDocument] ? fromTask : fromDocument;
    const checks = { checksDone: step.checksDone, checksTotal: step.checksTotal };
    return { key: uniqueKey(step.title, seen), title: step.title, status, credit: creditOf(status, checks), ...checks };
  });
}
function resolvePlan(tasks, doc) {
  if (doc === null || doc.steps.length === 0)
    return tasks.length === 0 ? null : fromTasks(tasks);
  if (tasks.length === 0)
    return { steps: fromDoc(doc, new Map), source: doc.label };
  const matched = matchTasks(doc.steps, tasks);
  const needed = Math.ceil(Math.min(doc.steps.length, tasks.length) / 2);
  if (matched.size < needed)
    return fromTasks(tasks);
  return { steps: fromDoc(doc, matched), source: `${doc.label} · ${words$2().tasksLabel}` };
}

const SECOND$2 = 1000;
const MINUTE$2 = 60 * SECOND$2;
const HOUR$1 = 60 * MINUTE$2;
const PERCENT$2 = 100;
const ETA_MIN_DONE = 3;
const isTickedUnseen = (track) => track !== undefined && track.status === "completed" && track.startedAt === null && track.finishedAt !== null;
function currentIndex(steps, tracks) {
  let best = -1;
  let bestStart = -1 / 0;
  steps.forEach((step, index) => {
    const start = tracks[step.key]?.startedAt ?? 0;
    if (step.status === "in_progress" && start > bestStart) {
      best = index;
      bestStart = start;
    }
  });
  return best;
}
function anchorIndex(steps, tracks) {
  const current = currentIndex(steps, tracks);
  if (current >= 0)
    return current;
  const next = steps.findIndex((step) => step.status !== "completed");
  return next >= 0 ? next : Math.max(0, steps.length - 1);
}
function progressOf(plan) {
  const total = plan.steps.length;
  const done = plan.steps.filter((step) => step.status === "completed").length;
  const credit = plan.steps.reduce((sum, step) => sum + step.credit, 0);
  const percent = total === 0 ? 0 : Math.round(credit / total * PERCENT$2);
  return { done, total, percent };
}
function durationOf(track, now) {
  if (track === undefined || track.startedAt === null)
    return null;
  const end = track.status === "completed" ? track.finishedAt : now;
  return end === null ? null : Math.max(0, end - track.startedAt);
}
function etaOf(plan, tracks) {
  const measured = plan.steps.filter((step) => step.status === "completed").map((step) => durationOf(tracks[step.key], 0)).filter((ms) => ms !== null);
  const remaining = plan.steps.filter((step) => step.status !== "completed").length;
  if (measured.length < ETA_MIN_DONE || remaining === 0)
    return null;
  const average = measured.reduce((sum, ms) => sum + ms, 0) / measured.length;
  return average * remaining;
}
function formatDuration(ms) {
  const unit = words$2().units;
  if (ms < MINUTE$2)
    return `${Math.max(1, Math.round(ms / SECOND$2))}${unit.second}`;
  if (ms < HOUR$1)
    return `${Math.round(ms / MINUTE$2)}${unit.minute}`;
  const hours = Math.floor(ms / HOUR$1);
  const minutes = Math.round(ms % HOUR$1 / MINUTE$2);
  return minutes === 0 ? `${hours}${unit.hour}` : `${hours}${unit.hour} ${minutes}${unit.minute}`;
}
function windowOf(total, anchor, room) {
  if (total <= room)
    return { start: 0, end: total };
  const inner = Math.max(1, room - 2);
  const lead = Math.min(anchor, Math.max(1, Math.floor(inner / 4)));
  const end = Math.min(total, anchor - lead + inner);
  const start = Math.max(0, end - inner);
  return { start, end };
}

const STALE_MS = 30 * 60000;
function planState(plan, at) {
  if (plan === null || plan.steps.length === 0)
    return "none";
  if (plan.steps.every((step) => step.status === "completed"))
    return "done";
  if (plan.steps.every((step) => step.status === "pending"))
    return "unstarted";
  if (at.isBusy === true)
    return "live";
  return at.now - at.touchedAt >= STALE_MS ? "stale" : "live";
}
const hasRunningAgent = (tracks) => Object.values(tracks).some((track) => track.agents.some((agent) => agent.isRunning));
function stateNote(state, at) {
  if (state === "unstarted")
    return words$2().notStarted;
  if (state === "stale")
    return at.touchedAt < 0 ? words$2().waiting : words$2().waitingSince(formatDuration(at.now - at.touchedAt));
  return "";
}

const FILES_SHOWN$1 = 2;
function filesText(files) {
  if (files.length === 0)
    return "";
  const names = files.slice(-FILES_SHOWN$1).reverse().map(baseName).join(", ");
  const more = files.length > FILES_SHOWN$1 ? ` +${files.length - FILES_SHOWN$1}` : "";
  return `${words$2().files(files.length)}: ${names}${more}`;
}

const NONE = { fresh: [], arrived: 0 };
function cueKeeper() {
  let last = null;
  return {
    reset: () => {
      last = null;
    },
    cuesOf: (sig, seen) => {
      if (last !== null && last.sig === sig)
        return last.cues;
      const before = last?.seen.plan === seen.plan ? last.seen : null;
      const cues = before === null ? NONE : {
        ...before.stand !== seen.stand ? { from: before.stand } : {},
        fresh: seen.done.flatMap((isDone, i) => isDone && before.done[i] !== true ? [i] : []),
        arrived: before.stand === seen.stand ? Math.max(0, seen.helpers - before.helpers) : 0
      };
      last = { sig, seen, cues };
      return cues;
    }
  };
}

const FAMILIES = ["fable", "mythos", "opus", "sonnet", "haiku"];
const familyOf = (model) => FAMILIES.find((family) => (model ?? "").toLowerCase().includes(family));
const toned$2 = (hex, amount) => {
  const to = amount > 0 ? 255 : 0;
  const part = (at) => {
    const value = Number.parseInt(hex.slice(at, at + 2), 16);
    return Math.round(value + (to - value) * Math.abs(amount)).toString(16).padStart(2, "0");
  };
  return /^#[0-9a-f]{6}$/i.test(hex) ? `#${part(1)}${part(3)}${part(5)}` : hex;
};
const tonesOf = (shell) => ({ c: shell, hi: toned$2(shell, 0.24), lo: toned$2(shell, -0.26) });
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
const BACK = "bk";
const BODIES = {
  fable: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo };
    stamp(f, { x: 1, y: 10, rows: PINCER, map, cls: BACK });
    holding(f, arm, HOLDER, map);
    core(f, tones);
    legs(f, tones.c);
  },
  mythos: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, a: AMBER$1.m };
    stamp(f, { x: 0, y: 5, rows: [".....aa", "....aac", "......c", "...aacc", "..aaacc", ".....cc", "..aaacc", ".aaaacc", ".....cc"], map, cls: BACK });
    stamp(f, { x: 0, y: 14, rows: ["a......", "aa.....", "cc.....", "cc.....", "ccc....", ".cccccc", "..lllll"], map, cls: BACK });
    holding(f, arm, [".....", "...h.", ".cccc", "cccc.", ".cc.."], map);
    core(f, tones);
    legs(f, tones.c);
  },
  opus: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, k: toned$2(tones.c, -0.6) };
    stamp(f, { x: 0, y: 15, rows: ["c......", "cc.....", "cchkhkh", "ccckckc", "ccckckc", "ccckckc", "cc.....", "c......"], map, cls: BACK });
    stamp(f, { x: 0, y: 3, rows: ["c......", ".c.....", "..c....", "c..c...", ".c..c..", "..c..c.", "...c.c."], map, cls: BACK });
    stamp(f, { x: 0, y: 8, rows: [".hh.h..", "ccc.cc.", "ccc.cc.", "cccccc.", ".ccccc.", "...ccc."], map, cls: BACK });
    holding(f, arm, HOLDER, map);
    core(f, tones);
    legs(f, tones.c);
  },
  sonnet: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, s: "#EBD9B4", t: "#F6EAD0", b: WOOD.m, d: "#CDB78C" };
    const shell = ["..tttt..", ".ssssss.", "ssbbbbss", "sbssssbs", "sbsbbsbs", "sbsbssbs", "sbsbbbbs", "sbssssss", "ssbbbbbs", ".ssssss.", "..dddd.."];
    stamp(f, { x: 0, y: 7, rows: shell, map, cls: BACK });
    stamp(f, { x: 3, y: 18, rows: ["ccc.", "ccc.", ".cc."], map, cls: BACK });
    holding(f, arm, [".....", "..hh.", "cccc.", "cccc.", ".cc.."], map);
    core(f, tones);
    legs(f, tones.c);
  },
  haiku: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, w: WHITE };
    stamp(f, { x: 0, y: 5, rows: ["www....", "www....", ".ww....", ".ccl...", "..ccc..", "...clc.", "....ccc", "....ccc", ".....cc", "......c"], map, cls: BACK });
    holding(f, arm, [".....", ".....", "ccc..", "ccc..", "....."], map);
    core(f, tones);
    const slim = [[8, "la"], [12, "lb"], [16, "la"], [20, "lb"]];
    for (const [x, cls] of slim)
      f([x, 22, 2, 3], tones.lo, cls);
  }
};
function creature(f, arm, look) {
  BODIES[look.kind](f, arm, tonesOf(look.shell));
  eyes(f, { kind: look.eyes, face: arm.face ?? look.face, ...look.kind === "mythos" ? { glint: AMBER$1.m, lid: 2 } : { glint: WHITE, lid: 1 } });
}

const INK = "#1F1E1D";
const stamp = (f, { x, y, rows, map, cls }) => rows.forEach((row, dy) => {
  for (const run of row.matchAll(/(.)\1*/g)) {
    const c = map[run[0][0] ?? ""];
    if (c)
      f([x + (run.index ?? 0), y + dy, run[0].length, 1], c, cls);
  }
});
const TIDE$1 = { m: "#7FB6E8", d: "#23629C" };
const KILN$1 = { m: "#E58A5F", d: "#9C4423" };
const IRIS$1 = { m: "#B19CF3", d: "#6243C4" };
const LAGOON$1 = { m: "#5CC8C2", d: "#10696E" };
const MOSS$1 = { m: "#6FC593", d: "#1F6C42" };
const ORCHID$1 = { m: "#E07BC0", d: "#A2317B" };
const AMBER$1 = { m: "#E9B949", d: "#7F5800" };
const FLARE$2 = { m: "#F2727F", d: "#B32336" };
const WHITE = "#F4F3EE";
const EDGE$2 = "#B4B2A6";
const STEEL = { s: "#9AA1AB", h: "#D5DAE0", d: "#6E757F" };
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

const CLAY_RIM = "#8A5F30";
const WORK_COLOR = {
  read: AMBER$1.m,
  write: AMBER$1.m,
  test: MOSS$1.d,
  ship: AMBER$1.m,
  radio: AMBER$1.m,
  lead: AMBER$1.m,
  plan: AMBER$1.m,
  review: AMBER$1.m,
  design: AMBER$1.m,
  guard: AMBER$1.d
};
const mortarboard = (f, t) => {
  stamp(f, { x: 4, y: 3, rows: ["..........hh..........", ".....hhhhhhhhhhhh.....", "kkkkkkkkkkkkkkkkkkkkkk", "....kkkkkkkkkkkkkk....", "......dddddddddd......", ".....dddddddddddd.....", "....dddddddddddddd...."], map: { k: TIDE$1.d, h: TIDE$1.m, d: "#17426B" } });
  f([5, 6, 1, 2], t);
  f([4, 8, 3, 2], t);
};
const WORK_COSTUMES = {
  read: (f, t, look) => {
    crabBody(f, {}, look);
    mortarboard(f, t);
    stamp(f, { x: 7, y: 15, rows: ["mmmm........mmmm", "mmmmm......mmmmm", "mmmmmm....mmmmmm", "mmmmmmm..mmmmmmm", "mmmmmmmmmmmmmmmm", "mdmdmdmdmdmdmdmd", "dddddddddddddddd"], map: { m: TIDE$1.m, d: TIDE$1.d } });
    stamp(f, { x: 23, y: 8, rows: ["ttttttt", "twwtggt", "twgtggt", "twwtggt", "twgtggt", "ttttttt"], map: { t: TIDE$1.d, w: WHITE, g: EDGE$2 } });
    stamp(f, { x: 27, y: 9, rows: ["ww", "gw", "ww", "gw"], map: { w: WHITE, g: EDGE$2 }, cls: "pg" });
  },
  write: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp(f, { x: 4, y: 3, rows: ["......kkkkkkkkkk......", ".....kkkkllkkkkkk.....", ".....kkkkkkkkwwwk.....", ".....bbbbbbbbwtwb.....", "kkkkkkkkkkkkkkkkkkkkkk", ".dddddddddddddddddddd."], map: { k: KILN$1.d, l: "#C8673F", b: KILN$1.m, d: "#6E2C12", w: WHITE, t } });
    stamp(f, { x: 7, y: 15, rows: ["dwwddwwddwwddwwd", "dwwddwwddwwddwwd", "..dd............", "..ww............", "..dd............", "..ww............", "..mm............"], map: { m: KILN$1.m, d: KILN$1.d, w: WHITE } });
    stamp(f, { x: 23, y: 0, rows: [".....ww", "....www", "...wwwg", "...wwg.", "..wwg..", "..wg...", ".wg....", ".g.....", "k......", "k......"], map: { w: WHITE, g: KILN$1.d, k: INK }, cls: "it" });
    stamp(f, { x: 0, y: 7, rows: ["ggggg", "gwwwg", "gwtwg", "gwwwg", "gwtwg", "gwwwg", "ggggg"], map: { w: WHITE, g: EDGE$2, t: KILN$1.d } });
  },
  test: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp(f, { x: 5, y: 3, rows: ["...o..oo...o..oo..o.", ".owwwwwwwwwwwwwwwwo.", "owwwowwwwwwwwwwowwwo", "owwwwwwwwwwwwwwwwwwo", "owowwwwwwwwwwwwwwowo", "owowwwwwwwwwwwwwwowo", "oo................oo", "o..................o"], map: { w: WHITE, o: EDGE$2 } });
    stamp(f, { x: 7, y: 6, rows: [".ffffff..ffffff.", "kfccccfkkfccccfk", "kfccccfkkfccccfk", ".ffffff..ffffff."], map: { f: MOSS$1.d, c: "#A9D6F5", k: INK } });
    stamp(f, { x: 7, y: 15, rows: ["wwmm........mmww", "wwwmm......mmwww", "wwwwwmmmmmmwwwww", "ewwwwwwwwwwttwwe", "ewwwwwwwwwwttwwe", "ewwwwwwwwwwwwwwe", "eeeeeeeeeeeeeeee"], map: { w: WHITE, e: EDGE$2, m: MOSS$1.m, t } });
    stamp(f, { x: 23, y: 3, rows: ["..gg..", "..gg..", "..gg..", ".gllg.", "gllllg", "gllllg", "gggggg"], map: { g: "#B7C6D4", l: MOSS$1.m }, cls: "it" });
    f([25, 1, 1, 1], MOSS$1.m, "bub");
    f([27, 0, 1, 1], MOSS$1.m, "bub");
  },
  ship: (f, t, look) => {
    crabBody(f, { front: -4, cls: "box" }, look);
    stamp(f, { x: 6, y: 4, rows: [".....mmmmmmmm.....", "...mmmmmmmmmmmm...", "..mmmmmttmmmmmmm..", "..mmmmmttmmmmmmm..", "..mmmmmmmmmmmmmm..", "dddddddddddddddddd"], map: { m: WOOD.m, d: WOOD.d, t } });
    stamp(f, { x: 9, y: 15, rows: ["..........ss", "........ss..", "......ss....", "....ss......", "..ss........", "ss.........."], map: { s: WOOD.d } });
    stamp(f, { x: 6, y: 18, rows: ["aaaaaa", "bbbbbb", "bbbbbb", "dddddd"], map: { a: AMBER$1.m, b: WOOD.m, d: WOOD.d } });
    stamp(f, { x: 22, y: 5, rows: ["bbbtbbb", "bbbtbbb", "ttttttt", "bbbtbbb", "bbbtbbb", "ddddddd"], map: { b: "#C8955A", d: CLAY_RIM, t: AMBER$1.m }, cls: "box" });
  },
  radio: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp(f, { x: 5, y: 5, rows: [".....kkkkkkkkkk.....", "...kkk........kkk...", "..kk............kk..", ".kk..............kk.", "ttk..............ktt", "ttk..............ktt", "ttk..............ktt", "ttk..............ktt"], map: { k: IRIS$1.d, t: IRIS$1.m } });
    f([7, 13, 1, 2], IRIS$1.d);
    f([8, 15, 2, 1], IRIS$1.d);
    stamp(f, { x: 9, y: 15, rows: [".k........k.", "..k......k..", "...k....k...", "...wwwwww...", "...wttttw...", "...wwwwww..."], map: { k: IRIS$1.d, w: WHITE, t } });
    stamp(f, { x: 23, y: 2, rows: ["a....", "a....", "dddd.", "dlld.", "dddd.", "dssd.", "dssd.", "dddd."], map: { a: STEEL.s, d: IRIS$1.d, s: IRIS$1.m, l: "#CFE9FF" }, cls: "it" });
    f([24, 5, 2, 1], "#CFE9FF", "ant");
    stamp(f, { x: 26, y: 0, rows: ["s...", ".s..", ".s.s", "s..s", "...s"], map: { s: IRIS$1.m }, cls: "sig" });
  },
  lead: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp(f, { x: 5, y: 3, rows: ["....wwwwwwwwwwww....", "..wwwwwwwwwwwwwwww..", ".wwwwwwwwwwwwwwwwww.", ".eeeeeeeeyyeeeeeeee.", "..nnnnnnnyynnnnnnn..", "..nnnnnnnnnnnnnnnn..", "kkkkkkkkkkkkkkkkkkkk"], map: { w: WHITE, e: EDGE$2, n: ORCHID$1.d, y: t, k: "#5E1A45" } });
    stamp(f, { x: 7, y: 15, rows: ["mmmmmmwwwwmmmmmm", "mmmmmmmwwmmmmmmm", "mmmmammmmmmammmm", "mmmmmmmmmmmmmmmm", "mmmmammmmmmammmm", "mmmmmmmmmmmmmmmm", "dddddddddddddddd"], map: { m: ORCHID$1.m, d: ORCHID$1.d, w: WHITE, a: AMBER$1.m } });
    stamp(f, { x: 21, y: 3, rows: [".....rr", "...wwrr", ".wwwwrr", "kwwwwrr", "kwwwwrr", ".wwwwrr", "...wwrr", ".....rr"], map: { r: ORCHID$1.d, w: WHITE, k: INK }, cls: "it" });
    stamp(f, { x: 28, y: 4, rows: ["s.", ".s", ".s", ".s", ".s", "s."], map: { s: ORCHID$1.m }, cls: "sig" });
  },
  plan: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp(f, { x: 5, y: 5, rows: ["......gggggggggg....", "....gggggggggggggg..", "...ggghggghggghgggg.", "..ggggggggggggggggg.", "dddddddddddddddd...."], map: { g: ORCHID$1.m, h: "#F2B3DE", d: ORCHID$1.d } });
    f([14, 4, 2, 1], t);
    stamp(f, { x: 7, y: 15, rows: ["dddd........dddd", "dddda......adddd", "ddddd......ddddd", "dddda......adddd", "dddddd....dddddd", "dddddd....dddddd", ".ddddd....ddddd."], map: { d: ORCHID$1.d, a: ORCHID$1.m } });
    stamp(f, { x: 21, y: 2, rows: ["bbbbbbbbb", "bwwwwwbwb", "bwbbbwbwb", "bwbbbwwwb", "bwwwwwbbb", "bbbbbbbwb", "bbwwwwwwb", "bbbbbbbbb"], map: { b: TIDE$1.d, w: "#CFE3FF" }, cls: "it" });
  },
  review: (f, t, look) => {
    crabBody(f, {}, look);
    stamp(f, { x: 4, y: 4, rows: ["......oooooooooo......", "....oowwgwwgwwgwoo....", "...owgwwwgwwwwgwwgo...", "..owwwwwwwwwwwwwwwwo..", "..ogwwwwwwwwwwwwwwgo..", ".owwwwwwwwwwwwwwwwwwo.", ".ogw..............wgo.", ".oww..............wwo.", ".ogw..............wgo.", ".ooo..............ooo."], map: { w: WHITE, g: "#D2D1C8", o: EDGE$2 } });
    stamp(f, { x: 7, y: 15, rows: ["mmmmmwwwwwwmmmmm", "mmmmmmwwwwmmmmmm", "mmmmmmwmmwmmmmmm", "mmmmmmwmmwmmmmmm", "mmmmmmmmmmmmmmmm", "mmmmmmmmmmmmmmmm", "dddddddddddddddd"], map: { m: FLARE$2.d, d: "#8A1626", w: WHITE } });
    f([27, 8, 1, 7], WOOD.m, "it");
    stamp(f, { x: 25, y: 5, rows: ["ddtdd", "ddtdd", "ddtdd"], map: { d: WOOD.d, t }, cls: "it" });
  },
  design: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp(f, { x: 5, y: 2, rows: [".........d..........", ".........d..........", ".....rrrrrrrr.......", "..rrrrrrrrrrrrrr....", ".rrrrhhrrrrrrrrrrr..", "rrrrrrrrrrrrrrrrrrr.", "rrrrrrrrrrrrrrrrrr..", "..dddddddddddddddd.."], map: { r: FLARE$2.m, h: "#F8B3BA", d: FLARE$2.d } });
    stamp(f, { x: 7, y: 15, rows: ["eeeeeeeeeeeeeeee", "ewwwwwwwwwwwwwwe", "ewwbbwwwwwwwwwwe", "ewwwwwwwwyywwwwe", "ewrrwwwwwwwwwwwe", "ewwwwwwwwwggwwwe", "eeeeeeeeeeeeeeee"], map: { e: EDGE$2, w: WHITE, b: TIDE$1.m, y: AMBER$1.m, r: FLARE$2.m, g: MOSS$1.m } });
    stamp(f, { x: 23, y: 0, rows: ["....tt.", "...ttt.", "...ss..", "...h...", "..hh...", "..h....", ".hh....", ".h.....", ".h.....", ".h....."], map: { t, s: STEEL.h, h: WOOD.m }, cls: "it" });
    stamp(f, { x: 0, y: 8, rows: [".pppp.", "pypprp", "pp..pp", "pbppgp", ".pppp."], map: { p: "#D9B382", y: AMBER$1.m, r: FLARE$2.m, b: TIDE$1.m, g: MOSS$1.m } });
  },
  guard: (f, t, look) => {
    crabBody(f, {}, look);
    stamp(f, { x: 6, y: 0, rows: ["........rrr.......", ".......rrrrr......", ".......rrrrrrr....", "....ssssrrrsss....", "..sshsssssssssss..", ".sshssssssssssssd.", ".sssssssssssssssd.", ".sssssssssssssssd.", ".sssssssssssssssd.", ".yyyyyyyyyyyyyyyy.", "ss..............sd", "ss..............sd", "ss..............sd", "s................d"], map: { ...STEEL, r: FLARE$2.m, y: AMBER$1.m } });
    stamp(f, { x: 7, y: 15, rows: ["ssssssssssssssss", "sshhsshhsshhsshh", "ssssssssssssssss", "hhsshhsshhsshhss", "ssssssssssssssss", "yyyyyyyttyyyyyyy", "dddddddddddddddd"], map: { ...STEEL, y: WOOD.d, t } });
    stamp(f, { x: 0, y: 10, rows: ["ddddddd", "dtttttd", "dtwwwtd", "dtwwwtd", "dttwttd", "dttwttd", ".dtttd.", "..dtd..", "...d..."], map: { d: STEEL.d, t: FLARE$2.m, w: WHITE }, cls: "sh" });
  }
};

const SHELLS = ["#D97757", "#4FA3C7", "#6BB26F", "#B07CC6", "#E07A9A", "#7C93B8", "#4DB6A0", "#B8977A"];
const EYES = ["dot", "tall", "wide", "wink"];
const NAMES = ["Pip", "Mako", "Nori", "Kiko", "Kelp", "Fenn", "Coral", "Rio", "Zuzu", "Moss", "Dune", "Juno", "Otto", "Lumi", "Skip", "Nemo"];
const CLAY = SHELLS[0] ?? "#D97757";
const OUTSIDE_SHELL = { chatgpt: "#10A37F", gemini: "#5B8DEF", dimi: "#D8A31A" };
const hashOf = (id) => [...id].reduce((sum, ch) => sum * 31 + ch.charCodeAt(0) >>> 0, 7);
const nameAt = (slot) => {
  const name = NAMES[slot % NAMES.length] ?? "Pip";
  const round = Math.floor(slot / NAMES.length) + 1;
  return round === 1 ? name : `${name} ${round}`;
};
const lookAt = (slot) => ({
  shell: SHELLS[slot % SHELLS.length] ?? CLAY,
  eyes: EYES[Math.floor(slot / SHELLS.length) % EYES.length] ?? "dot",
  name: nameAt(slot)
});
const drawnLookOf = (a) => {
  const slot = lookAt(a.look ?? hashOf(a.id) % NAMES.length);
  const kind = a.outside ? undefined : familyOf(a.model);
  const look = kind === undefined ? slot : { ...slot, kind };
  return a.outside ? { ...look, shell: OUTSIDE_SHELL[a.outside.worker] } : look;
};

const everyday = (f, t, look) => {
  crabBody(f, { front: -4, cls: "it" }, look);
  stamp(f, { x: 7, y: 2, rows: [".......ww.......", "......wwww......", "....mmmmmmmm....", "..mmdmmdmmdmmd..", ".mmdmmdmmdmmdmm.", "mmdmmdmmdmmdmmdm", "mmmmmmmmmmmmmmmm", "cccccccccccccccc", "eeeeeeeeeeeeeeee"], map: { m: FLARE$2.m, d: FLARE$2.d, w: WHITE, c: WHITE, e: EDGE$2 } });
  stamp(f, { x: 7, y: 14, rows: [".ss..........ss.", ".ss..........ss.", "..ss........ss..", "...dddddddddd...", "...dlllttllld...", "dddddddddddddddd", "dddddddddddddddd", "llllllllllllllll"], map: { s: TIDE$1.d, d: TIDE$1.d, l: TIDE$1.m, t } });
  stamp(f, { x: 23, y: 4, rows: [".kkkk.", "ekkkke", "wwwwee", "wkkw.e", "wwwwee", "eeee.."], map: { k: "#6B3E1F", w: WHITE, e: EDGE$2 }, cls: "it" });
};
const COSTUMES = {
  fable: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    f([6, 8, 18, 14], "rgba(169,214,245,.28)");
    stamp(f, { x: 7, y: 17, rows: ["llllllwwwwllllll", "ddddddwttwdddddd"], map: { l: LAGOON$1.m, d: LAGOON$1.d, w: WHITE, t } });
    f([6, 7, 18, 1], "#E6E8EE");
    f([5, 8, 1, 14], "#E6E8EE");
    f([24, 8, 1, 14], "#E6E8EE");
    f([6, 22, 18, 1], "#C9CCD2");
    f([8, 9, 2, 1], "#fff");
    f([8, 10, 1, 2], "#fff");
    f([14, 4, 2, 3], "#C9CCD2");
    f([13, 2, 4, 2], LAGOON$1.m, "ant");
    stamp(f, { x: 24, y: 4, rows: ["..ll..", ".llll.", "aaaaaa", ".lddl.", "..dd.."], map: { l: LAGOON$1.m, d: LAGOON$1.d, a: AMBER$1.m }, cls: "it" });
    f([28, 0, 1, 3], AMBER$1.m, "star");
    f([27, 1, 3, 1], AMBER$1.m, "star");
  },
  heavy: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp(f, { x: 6, y: 3, rows: ["......bbbbbb......", "....bbcbbcbbbb....", "...bbbbbbbbbbbb...", "..bcbbcbbcbbcbbb..", ".bbbbbbbbbbbbbbbb.", "dddddddddddddddddd"], map: { b: LAGOON$1.m, c: LAGOON$1.d, d: LAGOON$1.d } });
    f([6, 9, 18, 1], t);
    stamp(f, { x: 7, y: 15, rows: ["dddddddddddddddd", "dmmmmmmmmmmmmmmd", "dmmmmmmmmmmmmmmd", ".dddddddddddddd."], map: { m: LAGOON$1.d, d: "#0B4A4D" } });
    stamp(f, { x: 22, y: 0, rows: [".aaaa.", "agggga", "agggga", "agggga", "agggga", ".aaaa."], map: { a: AMBER$1.m, g: "rgba(169,214,245,.75)" }, cls: "it" });
    f([24, 6, 2, 4], WOOD.d, "it");
    f([23, 1, 1, 2], "#fff", "gl");
  },
  careful: (f, t, look) => {
    crabBody(f, {}, look);
    stamp(f, { x: 6, y: 2, rows: ["......mmmmmm......", "....mmmmmllmmmm...", "...mmmmmllmmmmm...", "..mmmmmmllmmmmmmm.", "..mmmmmmmmmmmmmmm.", ".mmmmmmmmmmmmmmmmm", "dddddddddddddddddd", "dddddddddddddddddd"], map: { m: KILN$1.m, l: "#F6C2A6", d: KILN$1.d } });
    f([10, 6, 3, 2], t);
    stamp(f, { x: 7, y: 15, rows: ["mmmm........mmmm", "mmmm........mmmm", "wwww........wwww", "mmmm........mmmm", "mmmmm......mmmmm", "wwwww......wwwww", "ddddd......ddddd"], map: { m: KILN$1.d, w: WHITE, d: "#6E2C12" } });
    stamp(f, { x: 3, y: 7, rows: ["h..h", "hhhh", ".ss.", ".ss.", ".ss.", ".ss.", ".dd."], map: { h: STEEL.h, s: STEEL.s, d: STEEL.d }, cls: "it" });
  },
  medium: (f, t, look) => {
    crabBody(f, { front: -4, cls: "pan" }, look);
    stamp(f, { x: 6, y: 0, rows: ["........lll.......", ".......lllll......", ".wwwwgwwwwwwgwwwww", "wwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwww", "wwwwwgwwwwwggwwwww", ".wwwwgwwwwwggwwwww", ".bbbbbbbbbbbbbbbb.", ".eeeeeeeeeeeeeeee."], map: { w: WHITE, l: "#FBFAF6", g: "#D2D1C8", b: "#E4E2DA", e: EDGE$2 } });
    stamp(f, { x: 7, y: 15, rows: ["tttttttttttttttt", "ewwwwwttttwwwwwe", "ewwwwwwttwwwwwwe", "ewwkwwwwwwwwkwwe", "ewwwwwwwwwwwwwwe", "ewwkwwwwwwwwkwwe", "eeeeeeeeeeeeeeee"], map: { t, w: WHITE, e: EDGE$2, k: STEEL.d } });
    f([22, 8, 7, 2], "#4A4A48", "pan");
    f([22, 8, 7, 1], "#77777A", "pan");
    f([26, 10, 1, 1], "#4A4A48", "pan");
    f([24, 7, 3, 1], "#F5B731", "egg");
  },
  light: (f, t, look) => {
    crabBody(f, { front: -4 }, look);
    stamp(f, { x: 6, y: 4, rows: ["....rrrrrrrrrr....", "..rrrrrrwwrrrrrr..", ".rrrrrrrwwrrrrrrr.", ".rrrrrrrwwrrrrrrr.", ".rrrrrrrwwrrrrrrr.", ".dddddddddddddddd.", ".kkkkkkkkkkkkkkkkr"], map: { r: IRIS$1.m, w: WHITE, d: IRIS$1.d, k: INK } });
    f([7, 15, 2, 7], IRIS$1.m);
    f([21, 15, 2, 7], IRIS$1.m);
    stamp(f, { x: 11, y: 15, rows: ["eeeeeeee", "ewwwkwwe", "ewwkkwwe", "ewwwkwwe", "ewwwkwwe", "eeeeeeee"], map: { e: EDGE$2, w: WHITE, k: t } });
    f([25, 0, 1, 10], STEEL.s);
    stamp(f, { x: 26, y: 0, rows: ["wkwk", "kwkw", "wkwk", "kwkw"], map: { w: "#F8F6F1", k: INK }, cls: "flag" });
  },
  explore: (f, t, look) => {
    crabBody(f, {}, look);
    stamp(f, { x: 5, y: 3, rows: [".kk..............kk.", ".kkk....kkkk....kkk.", "..kkkkkkkwwkkkkkkk..", "..kkkkkkkkkkkkkkkk..", ".gggggggggggggggggg."], map: { k: LAGOON$1.d, w: WHITE, g: AMBER$1.m } });
    f([8, 10, 14, 1], INK);
    f([18, 11, 4, 3], INK);
    stamp(f, { x: 7, y: 15, rows: ["wwwwwwwwwwwwwwww", "llllllllllllllll", "wwwwwwwwwwwwwwww", "tttttttttttttttt", "tttttttttttttttt", "ttwwwwwwwwwwwwww", "tt.............."], map: { w: WHITE, l: LAGOON$1.m, t } });
    f([27, 5, 1, 9], STEEL.h, "it");
    f([28, 6, 1, 8], STEEL.d, "it");
    f([26, 14, 4, 1], AMBER$1.m, "it");
  },
  other: everyday,
  mate: (f, _t, look) => {
    crabBody(f, {}, look);
    stamp(f, { x: 7, y: 3, rows: [".......ww.......", "......wwww......", "....bbbbbbbb....", "..bbbbbbbbbbbb..", ".bbbbbbbbbbbbbb.", ".bbbbbbbbbbbbbb.", "rrrrrrrrrrrrrrrr"], map: { w: WHITE, b: "#3E8E7E", r: "#2E6B5F" } });
    stamp(f, { x: 7, y: 15, rows: ["bbbbbbbbbbbbbbbb", "rrrrrrrrrrrrrrrr", "..bb............", "..rr............", "..ww............"], map: { b: "#3E8E7E", r: "#2E6B5F", w: WHITE } });
  }
};
const FACES = {
  sleeping: [[9, 13, 2, 1], [19, 13, 2, 1]],
  working: undefined,
  happy: [[9, 12, 2, 1], [8, 13, 1, 1], [11, 13, 1, 1], [19, 12, 2, 1], [18, 13, 1, 1], [21, 13, 1, 1]],
  worried: [[9, 13, 2, 2], [19, 13, 2, 2]]
};
const SWEAT = TIDE$1.m;
const CRAB_SCALE$1 = 1.1;
const outfitOf = (costume) => COSTUMES[costume] ?? WORK_COSTUMES[costume] ?? everyday;
const ACCENT = { fable: LAGOON$1.d, heavy: AMBER$1.m, careful: AMBER$1.m, medium: "#D8433B", light: IRIS$1.d, explore: "#D8433B", other: AMBER$1.m };
const overlaps = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
function addBox(layers, box, c) {
  const at = layers.findLastIndex((l) => l.c === c);
  const isCovered = at < 0 || layers.slice(at + 1).some((l) => l.boxes.some((b) => overlaps(b, box)));
  if (isCovered)
    layers.push({ c, boxes: [box] });
  else
    layers[at]?.boxes.push(box);
}
function paint(opts, f) {
  const isKnown = Object.hasOwn(COSTUMES, opts.costume) || Object.hasOwn(WORK_COSTUMES, opts.costume);
  const key = isKnown ? opts.costume : "other";
  const worn = { ...opts.look ?? lookAt(0), face: opts.mood && FACES[opts.mood] };
  outfitOf(key)(f, opts.accent ?? ACCENT[key] ?? WORK_COLOR[key] ?? KILN$1.m, worn);
  if (opts.mood === "worried") {
    f([13, 10, 1, 1], SWEAT);
    f([12, 11, 2, 2], SWEAT);
  }
  return key;
}
const crab = (x, y, opts) => {
  const groups = new Map([["bd", []]]);
  const f = (box, c, cls = "bd") => {
    const layers = groups.get(cls) ?? [];
    groups.set(cls, layers);
    addBox(layers, box, c);
  };
  const key = paint(opts, f);
  const drawn = (cls) => (groups.get(cls) ?? []).map((l) => `<path fill="${l.c}" d="${l.boxes.map(([bx, by, w, h]) => `M${bx} ${by}h${w}v${h}h-${w}z`).join("")}"/>`).join("");
  const group = (cls) => `<g class="${cls}">${drawn(cls)}</g>`;
  const props = [...groups.keys()].filter((k) => k !== "bd" && k !== "la" && k !== "lb" && k !== "bk");
  const body = `<g class="bd">${groups.has("bk") ? group("bk") : ""}${drawn("bd")}${props.map(group).join("")}</g>`;
  const walk = opts.isWalking ? " run" : opts.isBusy ? " act" : "";
  return `<g transform="translate(${x},${y}) scale(${opts.scale ?? CRAB_SCALE$1})" opacity="${opts.isDim ? 0.45 : 1}" shape-rendering="crispEdges"><g class="c-${key}${walk}">${body}${group("la")}${group("lb")}</g></g>`;
};

const LAND = { h: 92, base: 66, fadeEnd: 4 };
const STEP$2 = 8;
const groundY = (x) => LAND.base + 3.4 * Math.sin(x / 61 + 1.3) + 1.8 * Math.sin(x / 23 + 0.4);
const hillY = (x) => LAND.base - 13 + 6 * Math.sin(x / 97 + 0.2) + 3 * Math.sin(x / 41 + 2);
const farY = (x) => LAND.base - 25 + 8 * Math.sin(x / 151 + 2.4) + 3 * Math.sin(x / 67 + 0.9);
const curve = (y, from, to, lift = 0) => {
  const xs = Array.from({ length: Math.max(1, Math.ceil((to - from) / STEP$2)) + 1 }, (_, i) => Math.min(to, from + i * STEP$2));
  return xs.map((x, i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${(y(x) + lift).toFixed(1)}`).join("");
};
const groundLine = (from, to, lift) => curve(groundY, from, to, lift);
const rnd$1 = (i, salt) => {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const px$1 = (cls, box) => `<rect class="${cls}" x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}"/>`;
const PINE$1 = [[-1, -2, 2, 2], [-4, -5, 8, 3], [-3, -8, 6, 3], [-2, -11, 4, 3], [-1, -13, 2, 2]];
const PINE_STEP = 52;
const pines = (width) => {
  let out = "";
  for (let i = 0;24 + i * PINE_STEP < width - 12; i += 1) {
    if (rnd$1(i, 7) < 0.45)
      continue;
    const x = 24 + i * PINE_STEP + rnd$1(i, 8) * 24;
    const size = 0.7 + rnd$1(i, 9) * 0.45;
    out += `<g transform="translate(${x.toFixed(1)},${(hillY(x) + 1).toFixed(1)}) scale(${size.toFixed(2)})" shape-rendering="crispEdges">${PINE$1.map((box) => px$1("pine", box)).join("")}</g>`;
  }
  return out;
};
const LAND_CSS = ".hill{fill:var(--lo);opacity:.07}.hill2{fill:var(--lo);opacity:.11}.pine{fill:var(--lo);opacity:.22}" + ".sg{stop-color:var(--track)}.turf{stroke:var(--line2)}";
function landSvg(width) {
  const under = (y) => `${curve(y, 0, width)}L${width} ${LAND.h}L0 ${LAND.h}Z`;
  const fade = `<linearGradient id="sof" gradientUnits="userSpaceOnUse" x1="0" y1="${LAND.base - 4}" x2="0" y2="${LAND.h - LAND.fadeEnd}"><stop class="sg" offset="0"/><stop class="sg" offset="1" stop-opacity="0"/></linearGradient>`;
  const sides = `<linearGradient id="edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".12" stop-color="#fff"/><stop offset=".88" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="edges"><rect width="${width}" height="${LAND.h}" fill="url(#edge)"/></mask>`;
  const back = `<g mask="url(#edges)"><path class="hill" d="${under(farY)}"/><path class="hill2" d="${under(hillY)}"/>${pines(width)}<path d="${under(groundY)}" fill="url(#sof)"/><path class="turf" d="${curve(groundY, 0, width)}" fill="none" stroke-width="1.2" stroke-linecap="round"/></g>`;
  return `<defs>${fade}${sides}</defs>${back}`;
}
const CRAB_GRID = { w: 30, feet: 26 };
const crabSvg = (dress, face = "awake") => crab(0, -CRAB_GRID.feet, { ...dress, scale: 1, ...face === "happy" ? { mood: "happy" } : {} });

const DARK$1 = {
  line: "rgba(255,255,255,.14)",
  lineStrong: "rgba(255,255,255,.24)",
  track: "rgba(255,255,255,.10)",
  hi: "rgba(255,255,255,.92)",
  mid: "rgba(255,255,255,.72)",
  lo: "rgba(255,255,255,.52)",
  on: "rgba(0,0,0,.72)"
};
const LIGHT$1 = {
  line: "rgba(0,0,0,.14)",
  lineStrong: "rgba(0,0,0,.22)",
  track: "rgba(0,0,0,.08)",
  hi: "rgba(0,0,0,.90)",
  mid: "rgba(0,0,0,.68)",
  lo: "rgba(0,0,0,.56)",
  on: "#FFFFFF"
};
const HEX_RADIX$2 = 16;
const TINT$1 = 0.16;
const LINE = 0.36;
const alphaOf$2 = (hex, alpha) => `rgba(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), HEX_RADIX$2)).join(",")},${alpha})`;
const tone = (fg) => ({ fg, tint: alphaOf$2(fg, TINT$1), line: alphaOf$2(fg, LINE) });
const ROLES$2 = {
  run: { dark: tone("#B19CF3"), light: tone("#6243C4") },
  ok: { dark: tone("#6FC593"), light: tone("#1F6C42") },
  danger: { dark: tone("#F2727F"), light: tone("#B32336") },
  edit: { dark: tone("#E58A5F"), light: tone("#9C4423") },
  amber: { dark: tone("#E9B949"), light: tone("#7F5800") },
  tide: { dark: tone("#7FB6E8"), light: tone("#23629C") },
  plan: { dark: tone("#E07BC0"), light: tone("#A2317B") }
};
const ROLE_NAMES = Object.keys(ROLES$2);
function palette(isLight) {
  const mode = isLight ? "light" : "dark";
  const roles = Object.fromEntries(ROLE_NAMES.map((role) => [role, ROLES$2[role][mode]]));
  return { ...isLight ? LIGHT$1 : DARK$1, ...roles };
}
function vars(p) {
  const tones = ROLE_NAMES.map((role) => `--${role}:${p[role].fg};--${role}-t:${p[role].tint};--${role}-l:${p[role].line}`);
  return [
    `--line:${p.line};--line2:${p.lineStrong};--track:${p.track}`,
    `--hi:${p.hi};--mid:${p.mid};--lo:${p.lo};--on:${p.on}`,
    ...tones
  ].join(";");
}
const FONT$1 = `-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif`;
const MONO_FONT = `ui-monospace,"SF Mono",Menlo,Consolas,monospace`;
const TYPE = [
  `text{font-family:${FONT$1};font-variant-numeric:tabular-nums}`,
  `.mono{font-family:${MONO_FONT}}`,
  ".headline{font-size:16px;font-weight:600}",
  ".title{font-size:13.5px;font-weight:600}",
  ".label{font-size:12px;font-weight:500}",
  ".micro{font-size:10.5px;font-weight:500}",
  ".hi{fill:var(--hi)}.mid{fill:var(--mid)}.lo{fill:var(--lo)}",
  ".f-edit{fill:var(--edit)}.f-ok{fill:var(--ok)}.f-danger{fill:var(--danger)}.f-run{fill:var(--run)}.f-amber{fill:var(--amber)}.f-tide{fill:var(--tide)}.f-plan{fill:var(--plan)}"
].join("");
const CALM = "@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}";
function svgStyle$1(extra = "") {
  const dark = vars(palette(false));
  const light = vars(palette(true));
  return `<style>svg{${dark}}svg.t-light{${light}}@media (prefers-color-scheme: light){svg.t-auto{${light}}}${TYPE}${extra}${CALM}</style>`;
}
function svgDoc$2(size, body, extraCss = "") {
  const { width, height, theme } = size;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="t-${theme}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${svgStyle$1(extraCss)}${body}</svg>`;
}

const PAD$4 = 12;
const EDGE$1 = 22;
const GOAL_INSET = 12;
const GOAL_ROOM = 22;
const LIFT = 7;
const MIN_GAP = 13;
const CRAB_SCALE = 1.2;
const HELPER = { scale: 0.7, gap: 17, behind: 27, shown: 3 };
const WALK = { delay: 0.55, min: 1.1, max: 2.8, perPx: 1 / 180, stride: 0.3, samples: 8 };
const HOP_DELAY = 0.2;
const HOP_STAGGER = 0.12;
const RADIUS$1 = 12;
const SCENE_CSS = '<style>.way{stroke:var(--mid)}.st circle[stroke="var(--line2)"]{stroke:var(--mid)}rect.flag{fill:var(--mid);opacity:1}</style>';
const SCHEME$1 = "<style>:root{color-scheme:light dark}</style>";
function layOf(spec) {
  const n = spec.steps.length;
  const x0 = PAD$4 + EDGE$1;
  const goal = spec.width - PAD$4 - GOAL_INSET - (spec.scene?.end ?? 0);
  const x1 = Math.max(x0, goal - GOAL_ROOM);
  const at = (i) => n <= 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * i / (n - 1);
  const standX = spec.stand >= n ? goal - EDGE$1 : at(spec.stand);
  const foot = spec.scene?.foot;
  const y = foot === undefined ? groundY : () => foot;
  const line = (from, to) => foot === undefined ? groundLine(from, to, LIFT) : `M${f1(from)} ${foot + LIFT}H${f1(to)}`;
  return { x0, x1, goal, at, standX, hasStones: n <= 1 || (x1 - x0) / (n - 1) >= MIN_GAP, height: spec.scene?.height ?? LAND.h, y, line };
}
const f1 = (n) => n.toFixed(1);
const xml = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const CHECK$1 = "M-2.3 .2L-.7 1.8L2.4-1.5";
function stoneSvg(spec, i, o) {
  const step = spec.steps[i];
  const isFresh = o.cues.fresh.includes(i);
  const tip = `<title>${xml(spec.tip(i + 1, step.title))}</title><circle r="10" fill="transparent"/>`;
  let mark = '<circle r="3.6" fill="none" stroke="var(--line2)" stroke-width="1.4"/>';
  if (step.isDone)
    mark = `<g${isFresh ? ' class="pop"' : ""}><circle r="5" class="f-ok"/><path d="${CHECK$1}"${isFresh ? ' class="tk" pathLength="1"' : ""} fill="none" stroke="var(--on)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  else if (i === spec.stand && spec.isLive)
    mark = '<circle r="5.5" fill="none" stroke="var(--edit)" stroke-width="1.2" class="ring"/><circle r="5" fill="none" stroke="var(--edit)" stroke-width="1.6"/><circle r="2.3" class="f-edit"/>';
  else if (i === spec.stand)
    mark = '<circle r="5" fill="none" stroke="var(--lo)" stroke-width="1.6"/><circle r="2.3" fill="var(--lo)"/>';
  return `<g transform="translate(${f1(o.lay.at(i))},${f1(o.lay.y(o.lay.at(i)) + LIFT)})"><g class="st">${tip}${mark}</g></g>`;
}
function pathSvg(spec, o) {
  const { lay, cues } = o;
  const isReached = spec.stand >= spec.steps.length;
  const end = isReached ? lay.goal : lay.standX;
  const holes = lay.hasStones ? spec.steps.map((_, i) => `<circle cx="${f1(lay.at(i))}" cy="${f1(lay.y(lay.at(i)) + LIFT)}" r="7.5" fill="#000"/>`).join("") : "";
  const mask = `<mask id="gaps" maskUnits="userSpaceOnUse"><rect width="${spec.width}" height="${lay.height}" fill="#fff"/>${holes}</mask>`;
  const way = `<path d="${lay.line(lay.x0, lay.goal)}" fill="none" class="way" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="1.5 4.5"/>`;
  const fromX = cues.from === undefined ? end : cues.from >= spec.steps.length ? lay.goal : lay.at(cues.from);
  const settled = Math.min(fromX, end);
  const walked = settled > lay.x0 ? `<path d="${lay.line(lay.x0, settled)}" fill="none" class="lit" stroke-width="2.2" stroke-linecap="round"/>` : "";
  const grows = end > settled ? `<path d="${lay.line(settled, end)}" pathLength="1" fill="none" class="lit grow" stroke-width="2.2" stroke-linecap="round" style="animation-duration:${o.walk.toFixed(2)}s"/>` : "";
  return `<defs>${mask}</defs><g mask="url(#gaps)">${way}${walked}${grows}</g>`;
}
const goalSvg = (lay, isReached) => `<g transform="translate(${f1(lay.goal)},${f1(lay.y(lay.goal))})" shape-rendering="crispEdges"><rect fill="var(--lo)" x="0" y="-17" width="1.5" height="17"/><rect class="${isReached ? "f-ok" : "flag"}" x="1.5" y="-17" width="8" height="5.5"/></g>`;
const eased = (f) => f * f * (3 - 2 * f);
function walkCss(lay, fromX, seconds) {
  const home = lay.standX;
  const frames = Array.from({ length: WALK.samples + 1 }, (_, k) => {
    const x = fromX + (home - fromX) * eased(k / WALK.samples);
    return `${f1(100 * k / WALK.samples)}%{transform:translate(${f1(x - home)}px,${f1(lay.y(x) - lay.y(home))}px)}`;
  }).join("");
  const strides = Math.max(1, Math.round(seconds / WALK.stride));
  return `.walkin{animation:walkin ${seconds.toFixed(2)}s linear ${WALK.delay}s both}@keyframes walkin{${frames}}` + `.walkin .la{animation:st ${WALK.stride}s steps(1) ${WALK.delay}s ${strides}}.walkin .lb{animation:st ${WALK.stride}s steps(1) ${(WALK.delay + WALK.stride / 2).toFixed(2)}s ${strides}}`;
}
const standing$1 = (lay, x, { scale, inner }) => `<g transform="translate(${f1(x - CRAB_GRID.w * scale / 2)},${f1(lay.y(x) + 1)}) scale(${scale})">${inner}</g>`;
function helpersSvg(spec, lay, o) {
  const { cues } = o;
  const after = cues.from === undefined ? HOP_DELAY : WALK.delay + o.walk;
  const shown = spec.helpers.slice(0, HELPER.shown);
  const isRoomLeft = lay.standX - HELPER.behind - shown.length * HELPER.gap > PAD$4;
  return shown.map((helper, k) => {
    const x = isRoomLeft ? lay.standX - HELPER.behind - k * HELPER.gap : lay.standX + HELPER.behind + k * HELPER.gap;
    const isNew = cues.from !== undefined || k >= shown.length - cues.arrived;
    const body = `<g class="wk">${crabSvg(helper.dress)}</g>`;
    const hop = `<g class="hop" style="animation-delay:${(after + k * HOP_STAGGER).toFixed(2)}s">${body}</g>`;
    return `<g class="st"><title>${xml(helper.task)}</title>${standing$1(lay, x, { scale: HELPER.scale, inner: isNew ? hop : body })}</g>`;
  }).join("");
}
function leadSvg(spec, lay, o) {
  const isReached = spec.stand >= spec.steps.length;
  const crab = crabSvg(spec.lead, isReached ? "happy" : "awake");
  const breath = spec.isLive && !isReached ? `<g class="br">${crab}</g>` : crab;
  const inner = o.cues.from === undefined ? breath : `<g class="walkin">${breath}</g>`;
  return standing$1(lay, lay.standX, { scale: CRAB_SCALE, inner });
}
const CSS = [
  LAND_CSS,
  ".way{stroke:var(--line2)}.lit{stroke:var(--ok);opacity:.85}rect.flag{fill:var(--lo);opacity:.6}",
  ".st{transform-box:fill-box;transform-origin:center;transition:transform .18s cubic-bezier(.2,.8,.2,1)}.st:hover{transform:scale(1.3)}",
  ".ring{transform-box:fill-box;transform-origin:center;animation:ring 2.4s steps(17,end) infinite}@keyframes ring{0%{opacity:.75;transform:scale(.8)}70%,100%{opacity:0;transform:scale(2)}}",
  ".br{animation:br 2.8s steps(14,end) infinite}@keyframes br{50%{transform:translateY(-1px)}}",
  ".wk .la{animation:st .5s steps(1) infinite}.wk .lb{animation:st .5s steps(1) -.25s infinite}@keyframes st{50%{transform:translateY(-1px)}}",
  ".pop{transform-box:fill-box;transform-origin:center;animation:pop .45s cubic-bezier(.3,1.5,.5,1) both}@keyframes pop{from{transform:scale(.3);opacity:0}}",
  ".tk{stroke-dasharray:1;animation:tk .35s cubic-bezier(.2,.8,.2,1) .3s both}@keyframes tk{from{stroke-dashoffset:1}}",
  `.grow{stroke-dasharray:1;animation:grow 1s cubic-bezier(.45,0,.25,1) ${WALK.delay}s both}@keyframes grow{from{stroke-dashoffset:1}}`,
  ".hop{animation:hop .5s cubic-bezier(.3,1.4,.5,1) both}@keyframes hop{from{transform:translateY(-12px);opacity:0}}"
].join("");
function heroSvg(spec, cues) {
  const lay = layOf(spec);
  const fromX = cues.from === undefined ? lay.standX : cues.from >= spec.steps.length ? lay.goal - EDGE$1 : lay.at(cues.from);
  const walk = Math.min(WALK.max, WALK.min + Math.abs(lay.standX - fromX) * WALK.perPx);
  const stones = lay.hasStones ? spec.steps.map((_, i) => stoneSvg(spec, i, { lay, cues })).join("") : "";
  const css = CSS + (cues.from === undefined ? "" : walkCss(lay, fromX, walk));
  const { scene } = spec;
  const land = scene === undefined ? landSvg(spec.width) : `<defs><clipPath id="win"><rect width="${spec.width}" height="${scene.height}" rx="${RADIUS$1}"/></clipPath></defs><g clip-path="url(#win)">${scene.back}${scene.front}</g>${SCENE_CSS}`;
  const body = SCHEME$1 + land + pathSvg(spec, { lay, cues, walk }) + goalSvg(lay, spec.stand >= spec.steps.length) + stones + helpersSvg(spec, lay, { cues, walk }) + leadSvg(spec, lay, { cues, walk });
  return { source: svgDoc$2({ width: spec.width, height: lay.height, theme: spec.theme }, body, css), alt: spec.alt, width: spec.width, height: lay.height };
}

const TIER_COLOR = {
  fable: "#7F77DD",
  heavy: "#D85A30",
  careful: "#BA7517",
  medium: "#378ADD",
  light: "#1D9E75",
  other: "#888780"
};
const TIER_MODEL = {
  fable: "Fable · high",
  heavy: "Opus · xhigh",
  careful: "Opus · high",
  medium: "Opus · medium",
  light: "Opus · low"
};
const EFFORT_TIER = {
  max: "heavy",
  xhigh: "heavy",
  high: "careful",
  medium: "medium",
  low: "light"
};
const colorOf$1 = (tier) => TIER_COLOR[tier] ?? "#888780";
const savvyTierOf = (type) => {
  const bare = type.replace(/^[^:]*:/, "");
  const tier = bare.replace(/^savvy-/, "").toLowerCase();
  return bare.startsWith("savvy-") && Object.hasOwn(TIER_MODEL, tier) ? tier : null;
};
const effortTierOf = (effort = "") => Object.hasOwn(EFFORT_TIER, effort) ? EFFORT_TIER[effort] ?? null : null;
const tierOf = (a) => savvyTierOf(a.type) ?? effortTierOf(a.effort) ?? "other";
const TRADE_COSTUME = { search: "heavy", scout: "explore", build: "careful", run: "light", web: "fable", cook: "medium" };
const dressOf = (a) => {
  if (a.trade === undefined)
    return { costume: "other" };
  const tier = tierOf(a);
  return { costume: TRADE_COSTUME[a.trade] ?? a.trade, accent: tier === "other" ? undefined : colorOf$1(tier) };
};

const textOf$1 = (value) => typeof value === "string" ? value : undefined;
function sourceOf(run) {
  const worker = run.outside?.worker;
  const look = typeof run.look === "number" ? run.look : undefined;
  return { id: run.id, look, model: textOf$1(run.model), outside: worker === "chatgpt" || worker === "gemini" || worker === "dimi" ? { worker } : undefined };
}
const dressedAs = (run) => ({ ...dressOf({ type: run.type, effort: textOf$1(run.effort), trade: textOf$1(run.trade) }), look: drawnLookOf(sourceOf(run)) });
const restingDress = (kind) => ({ costume: "other", look: { ...lookAt(0), kind } });
const plainHelper = (k) => ({ costume: "other", look: lookAt(k + 1) });
const NO_CREW = { lead: restingDress(undefined), byKey: {} };
function crewOfAgents(agents) {
  const runs = (Array.isArray(agents) ? agents : []).filter((run) => typeof run?.id === "string").map((run) => ({ ...run, type: typeof run.type === "string" ? run.type : "" }));
  const main = runs.find((run) => run.isMain === true);
  const isAtWork = main?.crew?.kind === "working";
  const byKey = Object.create(null);
  for (const run of runs)
    if (run.isMain !== true && typeof run.toolUseId === "string")
      byKey[run.toolUseId] = dressedAs(run);
  return { lead: main !== undefined && isAtWork ? dressedAs(main) : restingDress(familyOf(textOf$1(main?.model))), byKey };
}

const CHECK = { left: 4.5, low: 3.5, right: 5, rise: 3.5, dip: 1.5 };
const SMALL_R = 3.5;
const LIVE_R = 3;
const RING_R = 6.5;
function checkMark(cx, cy) {
  const path = `M${cx - CHECK.left} ${cy + 0.25}L${cx - CHECK.dip} ${cy + CHECK.low}L${cx + CHECK.right} ${cy - CHECK.rise}`;
  return `<path d="${path}" data-m-done="" fill="none" stroke="var(--ok)" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function hollowRing(cx, cy) {
  return `<circle cx="${cx}" cy="${cy}" r="${SMALL_R}" fill="none" stroke="var(--line2)" stroke-width="1.5"/>`;
}
function stepDot(dot) {
  const { cx, cy, state } = dot;
  if (state === "done")
    return checkMark(cx, cy);
  if (state === "next")
    return hollowRing(cx, cy);
  if (dot.isLive === false)
    return `<circle cx="${cx}" cy="${cy}" r="${SMALL_R}" fill="var(--lo)"/>`;
  return `<circle cx="${cx}" cy="${cy}" r="${RING_R}" fill="none" stroke="var(--edit-l)"/><circle cx="${cx}" cy="${cy}" r="${LIVE_R}" class="f-edit breathe"/>`;
}

const heroCues = cueKeeper();
const MARK_COLS = 3;
const MARK$1 = { w: 16, h: 20, cx: 8, cy: 10 };
const PAGE_PAD$1 = 1;
const ROOM_STEPS = 12;
const PX_PER_COL = 8.5;
const SHORE_PX_PER_COL = 9;
const fitted$1 = (source) => source.replace(/ width="\d+" height="\d+" viewBox/, ' width="100%" viewBox');
const HERO_W = { min: 200, max: 720 };
function entriesOf(view) {
  const { steps } = view.plan;
  const current = currentIndex(steps, view.tracks);
  const shown = windowOf(steps.length, anchorIndex(steps, view.tracks), ROOM_STEPS);
  const stateOf = (step, index) => {
    if (index === current || step.status === "in_progress")
      return "current";
    return step.status === "completed" ? "done" : "next";
  };
  const rows = steps.slice(shown.start, shown.end).map((step, offset) => {
    const state = stateOf(step, shown.start + offset);
    return { key: step.key, state, isDone: state === "done", step };
  });
  const above = shown.start > 0 ? [{ key: "more-above", state: "done", isDone: true, more: words$2().earlierSteps(shown.start) }] : [];
  const below = shown.end < steps.length ? [{ key: "more-below", state: "next", isDone: false, more: words$2().moreSteps(steps.length - shown.end) }] : [];
  return [...above, ...rows, ...below];
}
function headOf$1(plan, tracks, isWaiting = false) {
  const say = words$2();
  const { steps } = plan;
  const current = currentIndex(steps, tracks);
  const underWay = steps.filter((step) => step.status === "in_progress").length;
  if (current >= 0 && isWaiting)
    return say.waitHead(current + 1, steps.length);
  if (underWay > 1)
    return say.stepsHead(underWay, steps.length);
  if (current >= 0)
    return say.stepHead(current + 1, steps.length);
  const next = steps.findIndex((step) => step.status !== "completed");
  if (next < 0)
    return say.drawnCount(steps.length, steps.length);
  return say.nextHead(next + 1, steps.length);
}
function metaOf$1(view) {
  const eta = etaOf(view.plan, view.tracks);
  const right = view.note !== "" ? view.note : eta === null ? "" : words$2().left(formatDuration(eta));
  const { steps } = view.plan;
  const done = steps.filter((step) => step.status === "completed").length;
  const isSeveral = steps.filter((step) => step.status === "in_progress").length > 1;
  const current = currentIndex(steps, view.tracks);
  const named = current >= 0 ? current : steps.findIndex((step) => step.status !== "completed");
  const isSaid = !isSeveral && named === done;
  const count = done > 0 && done < steps.length && !isSaid ? words$2().drawnCount(done, steps.length) : "";
  return [words$2().from(view.plan.source), count, right].filter(Boolean).join(" · ");
}
function tickedRuns(steps, tracks) {
  const runs = new Map;
  let run = 0;
  steps.forEach((step, index) => {
    run = step.status === "completed" && isTickedUnseen(tracks[step.key]) ? run + 1 : 0;
    const isLast = run > 0 && !(steps[index + 1]?.status === "completed" && isTickedUnseen(tracks[steps[index + 1]?.key ?? ""]));
    if (isLast)
      runs.set(step.key, run);
  });
  return runs;
}
function doneLine(step, view) {
  const track = view.tracks[step.key];
  if (isTickedUnseen(track)) {
    const run = tickedRuns(view.plan.steps, view.tracks).get(step.key) ?? 0;
    if (run === 0)
      return "";
    return run === 1 ? words$2().tickedAtOnce : words$2().tickedTogether(run);
  }
  return track?.finishedAt ? words$2().doneAgo(formatDuration(Math.max(0, view.now - track.finishedAt))) : "";
}
function outsideOfAgents(agents) {
  const map = {};
  for (const run of Array.isArray(agents) ? agents : []) {
    const o = run;
    const worker = o?.outside?.worker;
    if (typeof o?.toolUseId === "string" && (worker === "chatgpt" || worker === "gemini" || worker === "dimi"))
      map[o.toolUseId] = { worker, task: String(o.outside?.task ?? "") };
  }
  return map;
}
function helperTask(agent, outside) {
  const o = outside[agent.key];
  return o === undefined ? agent.description : `↗ ${words$2().outsideBadges[o.worker]}: ${o.task || agent.description}`;
}
function whoOf(helpers, isLive) {
  const say = words$2();
  if (helpers.length === 1)
    return [say.helperOn(helpers[0])];
  if (helpers.length > 1)
    return [say.helpersOn(helpers.length), ...helpers.map((task) => `•  ${task}`)];
  return isLive ? [say.claudeOn] : [];
}
function currentLines(ui, step, view) {
  const { Text } = ui;
  const say = words$2();
  const track = view.tracks[step.key];
  const running = (track?.agents ?? []).filter((agent) => agent.isRunning);
  const done = (track?.agents ?? []).length - running.length;
  const elapsed = durationOf(track, view.now);
  const who = whoOf(running.map((agent) => helperTask(agent, view.outside)), view.isLive);
  const meta = [
    step.checksTotal > 0 ? say.checks(step.checksDone, step.checksTotal) : "",
    elapsed === null || view.isWaiting === true ? "" : say.runningFor(formatDuration(elapsed)),
    done > 0 ? say.agentsDone(done) : ""
  ].filter(Boolean);
  const files = filesText(track?.files ?? []);
  return [
    ...who.map((line, n) => h(Text, {
      key: `who-${n}`
    }, line)),
    meta.length > 0 ? h(Text, {
      key: "meta",
      dimColor: true
    }, meta.join(" · ")) : null,
    files !== "" ? h(Text, {
      key: "files",
      dimColor: true
    }, files) : null
  ];
}
function wordsOf$1(ui, entry, view) {
  const { Text } = ui;
  if (entry.more !== undefined)
    return [h(Text, {
      key: "more",
      dimColor: true
    }, entry.more)];
  const step = entry.step;
  if (entry.state === "current")
    return [h(Text, {
      key: "title",
      weight: "semibold"
    }, step.title), ...currentLines(ui, step, view)];
  if (entry.state === "next")
    return [h(Text, {
      key: "title"
    }, step.title)];
  const when = doneLine(step, view);
  return [h(Text, {
    key: "title",
    dimColor: true
  }, step.title), when !== "" ? h(Text, {
    key: "when",
    dimColor: true,
    size: "footnote"
  }, when) : null];
}
function markOf(ui, entry, view) {
  const { Box, Svg } = ui;
  if (entry.more !== undefined)
    return h(Box, {
      key: "mark",
      width: MARK_COLS,
      flexShrink: 0
    });
  const isClay = entry.state === "current" && view.isLive;
  const dot = isClay ? `<circle cx="${MARK$1.cx}" cy="${MARK$1.cy}" r="3.5" class="f-edit"/>` : stepDot({ cx: MARK$1.cx, cy: MARK$1.cy, state: entry.state, isLive: false });
  const source = svgDoc$2({ width: MARK$1.w, height: MARK$1.h, theme: view.theme }, dot);
  return h(Box, {
    key: "mark",
    width: MARK_COLS,
    flexShrink: 0
  }, h(Svg, {
    key: "mark",
    source,
    alt: entry.state,
    width: MARK$1.w,
    height: MARK$1.h
  }));
}
const DONE_ROWS = 2;
function helpersLine(ui, entry, view) {
  const { Text } = ui;
  if (entry.state !== "done" || entry.step === undefined)
    return null;
  const track = view.tracks[entry.step.key];
  const helpers = (track?.agents ?? []).filter((agent) => !agent.isRunning).map((agent) => helperTask(agent, view.outside));
  const files = filesText(track?.files ?? []);
  const said = [helpers.length === 0 ? "" : `${words$2().agentsDone(helpers.length)}: ${helpers.join(", ")}`, files].filter(Boolean).join(" · ");
  return said === "" ? null : h(Text, {
    key: "done-line",
    dimColor: true,
    maxLines: DONE_ROWS
  }, said);
}
function rowOf$1(ui, entry, view) {
  const { Box } = ui;
  const isCurrent = entry.state === "current" && entry.more === undefined;
  return h(Box, {
    key: `step-${entry.key}`,
    flexDirection: "row",
    alignItems: "flex-start",
    ...isCurrent ? { borderStyle: "round", borderDimColor: true, paddingX: 1, paddingY: 1, marginX: -1 } : {}
  }, markOf(ui, entry, view), h(Box, {
    flexDirection: "column",
    flexGrow: 1,
    flexShrink: 1
  }, wordsOf$1(ui, entry, view), helpersLine(ui, entry, view)));
}
function helpersOf(view, index) {
  const step = view.plan.steps[index];
  const running = step === undefined ? [] : (view.tracks[step.key]?.agents ?? []).filter((agent) => agent.isRunning);
  return running.map((agent, k) => ({ task: helperTask(agent, view.outside), dress: view.crew?.byKey[agent.key] ?? plainHelper(k) }));
}
function heroOf(ui, view) {
  const { Svg } = ui;
  const { steps } = view.plan;
  const current = currentIndex(steps, view.tracks);
  const next = steps.findIndex((step) => step.status !== "completed");
  const stand = current >= 0 ? current : next < 0 ? steps.length : next;
  const width = Math.round(Math.min(HERO_W.max, Math.max(HERO_W.min, (view.columns - 2 * PAGE_PAD$1) * (view.scene === undefined ? PX_PER_COL : SHORE_PX_PER_COL))));
  const helpers = current >= 0 ? helpersOf(view, current) : [];
  const done = steps.map((step) => step.status === "completed");
  const seen = { plan: `${view.plan.source}:${steps[0]?.key ?? ""}:${steps.length}`, stand, done, helpers: helpers.length };
  const { isLive } = view;
  const lead = (view.crew ?? NO_CREW).lead;
  const scene = view.scene?.(width, isLive);
  const sig = JSON.stringify([scene, width, view.theme, isLive, steps.map((step) => [step.title, step.status]), lead, helpers]);
  const say = words$2();
  const spec = { width, steps: steps.map((step, i) => ({ title: step.title, isDone: done[i] === true })), stand, isLive, lead, helpers, theme: view.theme, ...scene === undefined ? {} : { scene }, alt: headOf$1(view.plan, view.tracks, view.isWaiting), tip: (at, title) => `${say.stepTitle(at)}: ${title}` };
  const hero = heroSvg(spec, heroCues.cuesOf(sig, seen));
  return h(Svg, {
    key: "journey",
    source: scene === undefined ? hero.source : fitted$1(hero.source),
    alt: hero.alt,
    width: hero.width,
    height: hero.height,
    isInteractive: true
  });
}
function deskPlan(ui, view) {
  const { Box, Text } = ui;
  const entries = entriesOf(view);
  const meta = metaOf$1(view);
  return h(Box, {
    flexDirection: "column",
    paddingX: PAGE_PAD$1,
    paddingBottom: 1,
    rowGap: 2
  }, h(Box, {
    key: "hero",
    flexDirection: "column"
  }, heroOf(ui, view)), h(Box, {
    key: "head",
    flexDirection: "column",
    rowGap: 1
  }, h(Text, {
    size: "heading",
    weight: "semibold"
  }, headOf$1(view.plan, view.tracks, view.isWaiting)), meta !== "" && h(Text, {
    dimColor: true
  }, meta)), h(Box, {
    key: "path",
    flexDirection: "column",
    rowGap: 1
  }, entries.map((entry) => rowOf$1(ui, entry, view))));
}

const GLYPH_CELLS = 2;
const PAD$3 = 1;
const BAR_MIN$3 = 8;
const CHROME_ROWS = 3;
const AGENTS_SHOWN = 3;
const MIN_STEP_ROWS = 3;
const TITLE_MAX = 160;
function header(ui, left, right) {
  const { Box, Text } = ui;
  return h(Box, {
    key: "head",
    flexDirection: "row",
    justifyContent: "space-between"
  }, h(Text, {
    bold: true,
    wrap: "truncate-end"
  }, left), h(Box, {
    flexShrink: 1,
    marginLeft: 2
  }, h(Text, {
    dimColor: true,
    wrap: "truncate-start"
  }, right)));
}
function bar$1(ui, view) {
  const { Box, Text } = ui;
  const width = Math.max(BAR_MIN$3, view.columns - 2 * PAD$3 - (view.eta === "" ? 0 : view.eta.length + 2));
  const filled = Math.round(width * view.percent / 100);
  return h(Box, {
    key: "bar",
    flexDirection: "row"
  }, h(Text, {
    color: view.percent >= 100 ? "success" : undefined
  }, "━".repeat(filled)), h(Text, {
    dimColor: true
  }, "━".repeat(width - filled)), view.eta !== "" && h(Text, {
    dimColor: true
  }, `  ${view.eta}`));
}
function checksText(step) {
  return step.checksTotal > 0 ? `${step.checksDone}/${step.checksTotal}` : "";
}
function lookOf$1(step, context) {
  const elapsed = durationOf(context.track, context.now);
  const time = elapsed === null ? "" : formatDuration(elapsed);
  if (step.status === "completed")
    return { glyph: "✓", glyphColor: "success", isDim: true, isBold: false, right: isTickedUnseen(context.track) ? words$2().tickedAtOnce : time };
  if (step.status === "in_progress") {
    const right = context.isCurrent ? time : [checksText(step), time].filter(Boolean).join(" · ");
    const live = context.isLive ? "claude" : undefined;
    return { glyph: "◐", glyphColor: live, isDim: !context.isCurrent, isBold: context.isCurrent, right, rightColor: context.isCurrent ? live : undefined };
  }
  return { glyph: "○", isDim: false, isBold: false, right: checksText(step) };
}
function stepRow$1(ui, step, look) {
  const { Box, Text } = ui;
  return h(Box, {
    key: `step-${step.key}`,
    flexDirection: "row"
  }, h(Box, {
    width: GLYPH_CELLS,
    flexShrink: 0
  }, h(Text, {
    color: look.glyphColor,
    dimColor: look.glyphColor === undefined && look.isDim
  }, look.glyph)), h(Box, {
    flexGrow: 1,
    flexShrink: 1
  }, h(Text, {
    wrap: "truncate-end",
    bold: look.isBold,
    dimColor: look.isDim
  }, step.title.slice(0, TITLE_MAX))), look.right !== "" && h(Box, {
    flexShrink: 0,
    marginLeft: 1
  }, h(Text, {
    color: look.rightColor,
    dimColor: look.rightColor === undefined
  }, look.right)));
}
function detailLines(step, track, outside = {}) {
  const done = track?.agents.filter((agent) => !agent.isRunning).length ?? 0;
  const parts = [
    step.checksTotal > 0 ? words$2().checks(step.checksDone, step.checksTotal) : "",
    filesText(track?.files ?? []),
    done > 0 ? words$2().agentsDone(done) : ""
  ];
  const running = (track?.agents ?? []).filter((agent) => agent.isRunning).map((agent) => helperTask(agent, outside));
  return { summary: parts.filter(Boolean).join(" · "), agents: running.slice(0, AGENTS_SHOWN) };
}
function details(ui, lines) {
  const { Box, Text } = ui;
  return [
    lines.summary !== "" && h(Box, {
      key: "detail-summary",
      flexDirection: "row",
      paddingLeft: GLYPH_CELLS
    }, h(Text, {
      dimColor: true,
      wrap: "truncate-end"
    }, `› ${lines.summary}`)),
    ...lines.agents.map((agent, index) => h(Box, {
      key: `detail-agent-${index}`,
      flexDirection: "row",
      paddingLeft: GLYPH_CELLS
    }, h(Text, {
      color: "claude"
    }, "● "), h(Text, {
      dimColor: true,
      wrap: "truncate-end"
    }, agent)))
  ];
}
function more(ui, key, text) {
  const { Box, Text } = ui;
  return h(Box, {
    key
  }, h(Text, {
    dimColor: true
  }, `  ${text}`));
}
function detailCount(lines) {
  return (lines.summary === "" ? 0 : 1) + lines.agents.length;
}
function stepList(ui, view, rows) {
  const { steps } = view.plan;
  const isLive = isLiveView(view);
  const current = currentIndex(steps, view.tracks);
  const currentStep = steps[current];
  const lines = currentStep === undefined ? { summary: "", agents: [] } : detailLines(currentStep, view.tracks[currentStep.key], view.outside);
  const room = Math.max(MIN_STEP_ROWS, rows - CHROME_ROWS - detailCount(lines));
  const shown = windowOf(steps.length, anchorIndex(steps, view.tracks), room);
  const out = [];
  if (shown.start > 0)
    out.push(more(ui, "more-above", `✓ ${words$2().moreSteps(shown.start)}`));
  steps.slice(shown.start, shown.end).forEach((step, offset) => {
    const isCurrent = shown.start + offset === current;
    out.push(stepRow$1(ui, step, lookOf$1(step, { track: view.tracks[step.key], now: view.now, isCurrent, isLive })));
    if (isCurrent)
      out.push(...details(ui, lines));
  });
  if (shown.end < steps.length)
    out.push(more(ui, "more-below", `+${words$2().moreSteps(steps.length - shown.end)}`));
  return out;
}
function headline(plan) {
  const progress = progressOf(plan);
  return `Plan · ${words$2().headline(progress.done, progress.total)}`;
}
function emptyPane(ui) {
  const { Box, Text } = ui;
  return h(Box, {
    flexDirection: "column",
    paddingX: PAD$3
  }, h(Text, {
    bold: true
  }, "Plan"), h(Box, {
    key: "empty",
    flexDirection: "row",
    flexWrap: "wrap"
  }, h(Text, {
    wrap: "wrap"
  }, h(Text, {
    bold: true
  }, words$2().emptyLead), h(Text, {
    dimColor: true
  }, ` · ${words$2().emptyHow}`))));
}
function deskEmpty(ui) {
  const { Box, Text } = ui;
  return h(Box, {
    flexDirection: "column",
    paddingX: 1,
    paddingY: 1,
    rowGap: 1
  }, h(Text, {
    size: "heading",
    weight: "semibold"
  }, words$2().emptyLead), h(Text, {
    dimColor: true
  }, words$2().emptyHow));
}
function desktopPane(ui, view, columns) {
  const plan = view.plan;
  if (plan === null || plan.steps.length === 0)
    return deskEmpty(ui);
  const state = stateOf$4({ ...view, plan });
  const isWaiting = state === "stale";
  const shown = { plan, tracks: view.tracks, now: view.now, theme: view.theme, outside: view.outside ?? {}, crew: view.crew, scene: view.scene, columns };
  return deskPlan(ui, { ...shown, note: isWaiting ? quietNote(view) : noteOf$1(view), isLive: state === "live", isWaiting });
}
function quietNote(view) {
  const touchedAt = view.touchedAt ?? -1;
  return touchedAt < 0 ? "" : words$2().quietSince(formatDuration(view.now - touchedAt));
}
function stateOf$4(view) {
  const isBusy = hasRunningAgent(view.tracks);
  if (view.touchedAt === null && !isBusy)
    return null;
  return planState(view.plan, { now: view.now, touchedAt: view.touchedAt ?? view.now, isBusy });
}
const isLiveView = (view) => stateOf$4(view) === "live";
function noteOf$1(view) {
  if (view.touchedAt === null)
    return "";
  const at = { now: view.now, touchedAt: view.touchedAt, isBusy: hasRunningAgent(view.tracks) };
  return stateNote(planState(view.plan, at), at);
}
function planPane(ui, view, layout) {
  if (layout.surface !== "terminal" && "Svg" in ui)
    return desktopPane(ui, view, layout.columns);
  const { Box, Text } = ui;
  const plan = view.plan;
  if (plan === null || plan.steps.length === 0)
    return emptyPane(ui);
  const eta = etaOf(plan, view.tracks);
  return h(Box, {
    flexDirection: "column",
    paddingX: PAD$3
  }, header(ui, headline(plan), [plan.source, noteOf$1(view)].filter(Boolean).join(" · ")), bar$1(ui, { percent: progressOf(plan).percent, columns: layout.columns, eta: eta === null || noteOf$1(view) !== "" ? "" : words$2().left(formatDuration(eta)) }), h(Text, null, " "), stepList(ui, { ...view, plan }, layout.rows));
}

function touchedOf(card, now) {
  if (typeof card !== "object" || card === null)
    return null;
  return card.tone === "live" ? now : -1;
}

const WHERES = ["istanbul", "ankara", "izmir", "london", "paris", "berlin", "newyork", "sanfrancisco", "tokyo", "tropic", "north", "desert", "mountain", "plain", "coast"];
const GROUNDS = { tropic: "beach", desert: "sand", mountain: "meadow", plain: "meadow", north: "meadow" };
const groundOf = (sky) => GROUNDS[sky.where ?? "coast"] ?? "park";
const isBeach = (sky) => groundOf(sky) === "beach";
const isSandy = (sky) => isBeach(sky) || groundOf(sky) === "sand";
const isWhite = (sky) => sky.isWhite ?? sky.weather === "snow";
const DAY_MS$1 = 86400000;
const clockTimes = (now) => ({ rise: new Date(now).setHours(6, 30, 0, 0), set: new Date(now).setHours(18, 30, 0, 0) });
const GLOW_MS = 45 * 60000;
const STEPS = 120;
const stepped = (at) => Math.round(Math.min(1, Math.max(0, at)) * STEPS) / STEPS;
function skyOf(now, place) {
  const times = clockTimes(now) ;
  if (times === "day" || times === "night")
    return { phase: times, at: 0.5 };
  const { rise, set } = times;
  if (now >= rise && now <= set) {
    const phase = now < rise + GLOW_MS ? "dawn" : now > set - GLOW_MS ? "dusk" : "day";
    return { phase, at: stepped((now - rise) / (set - rise)) };
  }
  if (now < rise && now >= rise - GLOW_MS)
    return { phase: "dawn", at: 0 };
  if (now > set && now <= set + GLOW_MS)
    return { phase: "dusk", at: 1 };
  const dusk = now < rise ? set - DAY_MS$1 : set;
  const dawn = now < rise ? rise : rise + DAY_MS$1;
  return { phase: "night", at: stepped((now - dusk) / (dawn - dusk)) };
}

const PAGE = { dark: "#14131a", light: "#f9f7f2" };
const GLASS = 0.5;
const TIDEMARK_BASE = { page: PAGE, glass: GLASS };
const isDullOf = (weather) => weather !== undefined && weather !== "clear" && weather !== "cloudy";
const WEATHER_INK = {
  dark: { cloud: ["#ECE8E1", 0.42], rim: ["#F6F3EE", 0.25], belly: ["#B4AEC2", 0.34], deck: ["#9C97AA", 0.45], storm: ["#5E5A78", 0.85], drop: ["#CAD3E2", 0.7], flake: ["#F4F1EA", 0.9], fog: ["#C9C4CF", 0.42] },
  light: { cloud: ["#FFFFFF", 0.9], rim: ["#FFFFFF", 1], belly: ["#C9C3D2", 0.9], deck: ["#8D8796", 0.4], storm: ["#4A4552", 0.55], drop: ["#5F7290", 0.7], flake: ["#8D96A8", 0.9], fog: ["#BFB9C4", 0.55] }
};
const HEX$1 = /^#([0-9a-f]{6})$/i;
const rgbOf = (hex) => {
  const found = HEX$1.exec(hex)?.[1];
  if (found === undefined)
    throw new Error(`sky-palette: not a #rrggbb colour: ${hex}`);
  const n = Number.parseInt(found, 16);
  return [n >> 16, n >> 8 & 255, n & 255];
};
const hexOf = (rgb) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;
const over = (under, tint) => {
  const a = rgbOf(under);
  const b = rgbOf(tint[0]);
  return hexOf(a.map((v, i) => v + tint[1] * ((b[i] ?? 0) - v)));
};
const seenOf = (tints, scheme, base = TIDEMARK_BASE) => {
  const layers = typeof tints[0] === "string" ? [tints] : tints;
  const page = base.page[scheme];
  return over(layers.reduce(over, page), [page, base.glass]);
};
const under$1 = (seen, page, glass) => {
  const below = rgbOf(page);
  return hexOf(rgbOf(seen).map((v, i) => (v - (below[i] ?? 0) * glass) / (1 - glass)));
};
const LINEAR$1 = { knee: 0.04045, low: 12.92, offset: 0.055, scale: 1.055, power: 2.4 };
const channel = (v) => {
  const s = v / 255;
  return s <= LINEAR$1.knee ? s / LINEAR$1.low : ((s + LINEAR$1.offset) / LINEAR$1.scale) ** LINEAR$1.power;
};
const LUMA = [0.2126, 0.7152, 0.0722];
const luminance = (hex) => rgbOf(hex).reduce((sum, v, i) => sum + channel(v) * (LUMA[i] ?? 0), 0);
const FLARE$1 = 0.05;
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + FLARE$1) / ((lo ?? 0) + FLARE$1);
};

const DEGREES = 180 / Math.PI;
const TURN$2 = 360;
const M1 = [[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]];
const M2 = [[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.7827717662, -0.808675766]];
const I1 = [[1, 0.3963377774, 0.2158037573], [1, -0.1055613458, -0.0638541728], [1, -0.0894841775, -1.291485548]];
const I2 = [[4.0767416621, -3.3077115913, 0.2309699292], [-1.2684380046, 2.6097574011, -0.3413193965], [-0.0041960863, -0.7034186147, 1.707614701]];
const times$1 = (m, v) => m.map((row) => row.reduce((sum, k, i) => sum + k * (v[i] ?? 0), 0));
const SRGB = { knee: 0.04045, low: 12.92, offset: 0.055, scale: 1.055, power: 2.4, lin: 0.0031308 };
const toLinear$1 = (v) => v <= SRGB.knee ? v / SRGB.low : ((v + SRGB.offset) / SRGB.scale) ** SRGB.power;
const fromLinear$1 = (v) => v <= SRGB.lin ? v * SRGB.low : SRGB.scale * v ** (1 / SRGB.power) - SRGB.offset;
const MAX = 255;
function lchOf(hex) {
  const [l = 0, a = 0, b = 0] = times$1(M2, times$1(M1, rgbOf(hex).map((v) => toLinear$1(v / MAX))).map(Math.cbrt));
  return { l, c: Math.hypot(a, b), h: (Math.atan2(b, a) * DEGREES + TURN$2) % TURN$2 };
}
const hexOfLch = ({ l, c, h }) => hexOf(times$1(I2, times$1(I1, [l, c * Math.cos(h / DEGREES), c * Math.sin(h / DEGREES)]).map((v) => v ** 3)).map((v) => fromLinear$1(v) * MAX));

const HOURS = {
  dawn: {
    sky: ["#1f3a7c", "#45488a", "#744e78", "#85584e"],
    sun: "#8d6c4c",
    halo: "#8c6a50",
    lit: "#8c7478",
    cloud: "#6c5a86",
    belly: "#48487c",
    isle: ["#5a5484", "#414a78", "#2a4060"],
    isleLit: "#6a6470",
    sea: ["#6c5878", "#3e5680", "#2a5a7c"],
    wave: "#7c8096",
    road: "#8c7860",
    foam: "#8a848c",
    sand: ["#6c5a58", "#7a6862", "#55484c"],
    lawn: ["#47604a", "#587058", "#35493f"],
    leaf: ["#4c7468", "#335a5c", "#234450"],
    house: "#7c7078",
    roof: "#7a4048",
    lamp: "#8d6a3c"
  },
  day: {
    sky: ["#15437e", "#1d568f", "#2f6c98", "#4f8396"],
    sun: "#8d7230",
    halo: "#7c8478",
    lit: "#7488b0",
    cloud: "#627da4",
    belly: "#3f6296",
    isle: ["#2f6690", "#215a72", "#1f5a46"],
    isleLit: "#3b7a4c",
    sea: ["#135a8c", "#0e6a90", "#178286"],
    wave: "#3f9aa6",
    road: "#8d8f78",
    foam: "#86929a",
    sand: ["#85603c", "#926a44", "#6c4c34"],
    lawn: ["#3f6e38", "#4b7d40", "#2c5230"],
    leaf: ["#4f9150", "#2f7048", "#1f5340"],
    house: "#8b857c",
    roof: "#8a4636",
    lamp: "#8d6a3c"
  },
  dusk: {
    sky: ["#2a1a66", "#5a2470", "#86304e", "#8c4a22"],
    sun: "#8d5632",
    halo: "#8d4a20",
    lit: "#9a5650",
    cloud: "#793a63",
    belly: "#4f2a68",
    isle: ["#64305f", "#48265c", "#2e1f4c"],
    isleLit: "#4c3350",
    sea: ["#7a3448", "#4c2860", "#2c2358"],
    wave: "#8a4a52",
    road: "#8c6a3a",
    foam: "#8a6a78",
    sand: ["#5e3c48", "#6d4650", "#49303f"],
    lawn: ["#3f3a46", "#4d4650", "#2f2a3c"],
    leaf: ["#5a4458", "#3a3050", "#261f40"],
    house: "#6d5564",
    roof: "#5a2b40",
    lamp: "#8d6a3c"
  },
  night: {
    sky: ["#0b1030", "#101a48", "#182a5e", "#24406c"],
    sun: "#8a8a82",
    halo: "#3c5088",
    lit: "#4a5c8c",
    cloud: "#2c3c6c",
    belly: "#1c2850",
    isle: ["#1c3260", "#142650", "#0e1b3a"],
    isleLit: "#17304f",
    sea: ["#1a3564", "#10264f", "#0c2046"],
    wave: "#33568a",
    road: "#7c8290",
    foam: "#6c84a4",
    sand: ["#2a2f4c", "#343a5a", "#1f2440"],
    lawn: ["#1d3446", "#274256", "#152637"],
    leaf: ["#25506a", "#1a3a54", "#12283f"],
    house: "#3c4466",
    roof: "#2c2a4a",
    lamp: "#8d7a45"
  }
};
const INK_NAMES = [
  "sky0",
  "sky1",
  "sky2",
  "sky3",
  "sun",
  "halo",
  "lit",
  "cloud",
  "belly",
  "farlit",
  "farcloud",
  "farbelly",
  "isle0",
  "isle1",
  "isle2",
  "lit0",
  "lit1",
  "lit2",
  "sea0",
  "sea1",
  "sea2",
  "wave",
  "road",
  "foam",
  "shallow",
  "sand0",
  "sand1",
  "sand2",
  "leaf0",
  "leaf1",
  "leaf2",
  "house",
  "roof",
  "sail",
  "lamp",
  "bloom",
  "wood",
  "bird",
  "stone0",
  "stone1",
  "rose0",
  "rose1",
  "dome0",
  "dome1",
  "pine0",
  "pine1",
  "iron",
  "pave",
  "pool",
  "rain",
  "flake",
  "fog"
];
const mix = (a, b, share) => hexOf(rgbOf(a).map((v, i) => v + ((rgbOf(b)[i] ?? 0) - v) * share));
const moved = (hex, { l = 1, c = 1 }) => {
  const ink = lchOf(hex);
  return hexOfLch({ l: ink.l * l, c: ink.c * c, h: ink.h });
};
const towards = (hex, to, share) => mix(hex, hexOfLch({ l: lchOf(hex).l, ...to }), share);
const each = (inks, change) => typeof inks === "string" ? change(inks) : Array.isArray(inks) ? inks.map((ink) => each(ink, change)) : Object.fromEntries(Object.entries(inks).map(([name, ink]) => [name, each(ink, change)]));
const SEEN_BY = { day: 1, dawn: 0.7, dusk: 0.45, night: 0.4 };
const STAYS = { c: 0, h: 0, share: 0 };
const SEASONS$1 = {
  spring: { land: { c: 0.11, h: 128, share: 0.55 }, leaf: { c: 0.11, h: 132, share: 0.4 }, lawn: { c: 0.1, h: 132, share: 0.5 }, sand: {}, sky: { c: 0.78 }, sea: { c: 0.85 } },
  summer: { land: STAYS, leaf: STAYS, lawn: STAYS, sand: {}, sky: { c: 0.95 }, sea: {} },
  autumn: { land: { c: 0.095, h: 62, share: 0.85 }, leaf: { c: 0.115, h: 56, share: 0.9 }, lawn: { c: 0.075, h: 104, share: 0.75 }, sand: { c: 0.9 }, sky: { c: 0.75 }, sea: { c: 0.7 } },
  winter: { land: { c: 0.03, h: 150, share: 0.7 }, leaf: { c: 0.04, h: 120, share: 0.6 }, lawn: { c: 0.042, h: 132, share: 0.85 }, sand: { c: 0.55 }, sky: { c: 0.58, l: 1.04 }, sea: { c: 0.52, l: 0.96 } }
};
function inSeason(hour, season, phase) {
  const { land, leaf, lawn, sand, sky, sea } = SEASONS$1[season];
  const by = SEEN_BY[phase];
  const grown = (hex, turn) => turn.share === 0 ? hex : towards(hex, turn, turn.share * by);
  return {
    ...hour,
    sky: each(hour.sky, (hex) => moved(hex, sky)),
    sea: each(hour.sea, (hex) => moved(hex, sea)),
    wave: moved(hour.wave, sea),
    cloud: moved(hour.cloud, sky),
    belly: moved(hour.belly, sky),
    lit: moved(hour.lit, sky),
    halo: moved(hour.halo, sky),
    sun: season === "winter" ? mix(hour.sun, hour.lit, 0.35) : hour.sun,
    isle: [moved(hour.isle[0], sky), moved(hour.isle[1], sky), grown(hour.isle[2], land)],
    isleLit: grown(hour.isleLit, land),
    leaf: each(hour.leaf, (hex) => grown(hex, leaf)),
    lawn: each(hour.lawn, (hex) => grown(hex, lawn)),
    sand: each(hour.sand, (hex) => moved(hex, sand))
  };
}
const DULL = { overcast: { l: 0.94, c: 0.5 }, rain: { l: 0.86, c: 0.5 }, storm: { l: 0.82, c: 0.6 }, snow: { l: 0.66, c: 0.5 }, fog: { l: 1, c: 0.4 } };
const SNOWY_NIGHT = { l: 0.9, c: 0.5 };
const CEILING = 0.45;
const SNOW = { dawn: "#8a8698", day: "#a3b2c8", dusk: "#8a7498", night: "#46557e" };
function inWeather(hour, weather, phase) {
  const day = weather === undefined ? undefined : DULL[weather];
  const move = weather === "snow" && phase === "night" ? SNOWY_NIGHT : day;
  if (move === undefined)
    return hour;
  const dull = each(hour, (hex) => moved(hex, move));
  const low = dull.sky[2];
  const sky = [mix(dull.sky[0], low, CEILING), mix(dull.sky[1], low, CEILING), low, mix(dull.sky[3], low, CEILING)];
  const heaps = weather === "snow" || weather === "fog" ? {} : { lit: mix(dull.cloud, dull.belly, 0.35), cloud: mix(dull.belly, sky[1], 0.25), belly: mix(dull.belly, "#14131a", 0.35) };
  const wet = { ...dull, ...heaps, sky, sun: hour.sun, lamp: hour.lamp };
  if (weather === "fog") {
    const air = mix(sky[3], sky[1], 0.55);
    const lost = (hex, share) => mix(hex, air, share);
    return { ...wet, sky: [sky[0], sky[1], mix(sky[2], air, 0.5), air], isle: [lost(wet.isle[0], 0.75), lost(wet.isle[1], 0.6), lost(wet.isle[2], 0.35)], isleLit: lost(wet.isleLit, 0.4), sea: [lost(wet.sea[0], 0.7), lost(wet.sea[1], 0.4), wet.sea[2]] };
  }
  return wet;
}
function inSnow(hour, phase) {
  const lying = (hex, share) => mix(hex, SNOW[phase], share);
  const ground = (own) => [lying(own[0], 0.78), lying(own[1], 0.92), lying(own[2], 0.55)];
  return { ...hour, sand: ground(hour.sand), lawn: ground(hour.lawn), isleLit: lying(hour.isleLit, 0.75), leaf: [lying(hour.leaf[0], 0.6), lying(hour.leaf[1], 0.2), hour.leaf[2]], roof: lying(hour.roof, 0.7) };
}
const KNEE = { at: 0.04, over: 0.3 };
const LINEAR = { knee: 0.04045, low: 12.92, offset: 0.055, scale: 1.055, power: 2.4, lin: 0.0031308 };
const toLinear = (v) => v / 255 <= LINEAR.knee ? v / 255 / LINEAR.low : ((v / 255 + LINEAR.offset) / LINEAR.scale) ** LINEAR.power;
const fromLinear = (v) => 255 * (v <= LINEAR.lin ? v * LINEAR.low : LINEAR.scale * v ** (1 / LINEAR.power) - LINEAR.offset);
function calm(hex) {
  const light = luminance(hex);
  if (light <= KNEE.at)
    return hex;
  const share = (KNEE.at + (light - KNEE.at) * KNEE.over) / light;
  return hexOf(rgbOf(hex).map((v) => fromLinear(toLinear(v) * share)));
}
const PASTEL = { least: 0.735, per: 0.52, from: 0.17, most: 0.955, c: 0.82 };
const pastel = (hex) => {
  const ink = lchOf(hex);
  return hexOfLch({ l: Math.min(PASTEL.most, PASTEL.least + Math.max(0, ink.l - PASTEL.from) * PASTEL.per), c: ink.c * PASTEL.c, h: ink.h });
};
const LIGHTS = ["sun", "lamp"];
const TOWN = ["stone0", "rose0", "dome0", "stone1", "flake"];
const WIDE$1 = ["sky0", "sky1", "sky2", "sky3", "cloud", "belly", "farlit", "farcloud", "farbelly", "isle0", "isle1", "isle2", "lit0", "lit1", "lit2", "sea0", "sea1", "sea2", "shallow", "sand0", "sand1", "sand2", "fog", "leaf0", "leaf1", "leaf2", "pine0", "pine1", "pave", "pool"];
const PINE = { c: 0.05, h: 152, share: 0.75 };
const BLOOM = { c: 0.1, h: 355, share: 0.75 };
const HAZE = 0.1;
const LOST = 0.7;
function named$1(hour, phase, { grown, isLost, isSandy }) {
  const { sky, isle, sea, sand, leaf } = hour;
  const far = (hex) => mix(hex, sky[2], 0.45);
  const over = (hex) => mix(hex, sky[3], isLost ? LOST : HAZE);
  const stone = mix(hour.house, hour.lit, 0.25);
  const rose = mix(hour.house, hour.roof, 0.42);
  const lead = mix(hour.belly, hour.house, 0.34);
  const pine = (hex) => mix(towards(hex, PINE, PINE.share), hour.belly, 0.14);
  const dark = "#14131a";
  return {
    sky0: sky[0],
    sky1: sky[1],
    sky2: sky[2],
    sky3: sky[3],
    sun: hour.sun,
    halo: hour.halo,
    lit: hour.lit,
    cloud: hour.cloud,
    belly: hour.belly,
    farlit: far(hour.lit),
    farcloud: far(hour.cloud),
    farbelly: far(hour.belly),
    isle0: isle[0],
    isle1: isle[1],
    isle2: isle[2],
    lit0: mix(isle[0], sky[3], 0.4),
    lit1: mix(isle[1], isle[0], 0.6),
    lit2: hour.isleLit,
    sea0: sea[0],
    sea1: sea[1],
    sea2: sea[2],
    wave: hour.wave,
    road: hour.road,
    foam: hour.foam,
    shallow: mix(sea[2], hour.foam, 0.28),
    sand0: sand[0],
    sand1: sand[1],
    sand2: sand[2],
    leaf0: leaf[0],
    leaf1: leaf[1],
    leaf2: leaf[2],
    house: hour.house,
    roof: hour.roof,
    sail: mix(hour.lit, "#8c8a84", 0.5),
    lamp: hour.lamp,
    bloom: towards(mix(hour.roof, hour.foam, 0.6), BLOOM, BLOOM.share),
    wood: isSandy ? mix(sand[2], "#14131a", 0.38) : mix(mix(mix(hour.roof, hour.lawn[2], 0.55), hour.belly, 0.4), dark, 0.45),
    bird: mix(hour.belly, "#14131a", 0.35),
    stone0: over(stone),
    stone1: over(mix(stone, hour.belly, 0.42)),
    rose0: over(rose),
    rose1: over(mix(rose, hour.belly, 0.45)),
    dome0: over(mix(lead, hour.lit, 0.45)),
    dome1: over(mix(lead, dark, 0.22)),
    pine0: pine(grown[1]),
    pine1: pine(grown[2]),
    iron: mix(mix(sand[2], hour.belly, 0.4), dark, 0.55),
    pave: mix(stone, sand[0], 0.5),
    pool: mix(sky[2], sky[3], 0.5),
    rain: mix(hour.foam, sky[3], 0.25),
    flake: phase === "night" ? "#7c86a0" : "#8c9098",
    fog: mix(hour.lit, sky[3], 0.45)
  };
}
function inksSeen(sky, scheme) {
  const weathered = inWeather(inSeason(HOURS[sky.phase], sky.season ?? "summer", sky.phase), sky.weather, sky.phase);
  const snowed = isWhite(sky) ? inSnow(weathered, sky.phase) : weathered;
  const grown = inWeather(HOURS[sky.phase], sky.weather, sky.phase).leaf;
  const inks = named$1(isSandy(sky) ? snowed : { ...snowed, sand: snowed.lawn }, sky.phase, { grown, isLost: sky.weather === "fog", isSandy: isSandy(sky) });
  return Object.fromEntries(INK_NAMES.map((name) => [name, scheme === "light" ? pastel(inks[name]) : LIGHTS.includes(name) || TOWN.includes(name) ? inks[name] : calm(inks[name])]));
}
const AA = 4.5;
const DIM = 4;
const LARGE = 3;
const OWN = 0.85;
const STEP$1 = { down: 0.965, up: 1.012 };
const TRIES = 60;
function readable(name, seen, side, shown) {
  const isDark = luminance(side.page) < luminance(side.text);
  const text = Math.min(LIGHTS.includes(name) ? LARGE : AA, contrast(side.page, side.text) * OWN);
  const dim = WIDE$1.includes(name) ? Math.min(DIM, contrast(side.page, side.dim) * OWN) : 0;
  let ink = seen;
  for (let i = 0;i < TRIES && (contrast(shown(ink), side.text) < text || contrast(shown(ink), side.dim) < dim); i += 1) {
    const { l, c, h } = lchOf(ink);
    ink = hexOfLch({ l: Math.min(1, l * (isDark ? STEP$1.down : STEP$1.up)), c, h });
  }
  return ink;
}

const BEAT$2 = 8;
const onBeat = (seconds) => Math.round(seconds * 2) / 2;
const n1 = (v) => String(Math.round(v * 10) / 10);
const n0 = (v) => Math.round(v);
const percent = (share) => String(Math.round(share * 1000) / 10);
const rnd = (i, salt) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const times = (count, make) => Array.from({ length: count }, (_, i) => make(i));
const stops = (list) => list.map(([at, ink, alpha]) => `<stop class="c-${ink}" offset="${at}"${alpha === undefined ? "" : ` stop-opacity="${alpha}"`}/>`).join("");
const downward = (id, list) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(list)}</linearGradient>`;
const outward = (id, list) => `<radialGradient id="${id}">${stops(list)}</radialGradient>`;
const stepsIn = (seconds) => Math.max(1, Math.round(seconds * BEAT$2));
const PROPERTY = { f: "fill", s: "stroke", c: "stop-color" };
const USED = /\b([fsc])-([a-z]+\d?)\b/g;
const isInk = (name) => INK_NAMES.includes(name);
const turnCss = (seconds) => {
  const steps = stepsIn(seconds);
  return `@keyframes b-turn{${times(steps, (i) => `${percent(i / steps)}%{--b-t:${percent(i / steps)}%}`).join("")}}`;
};
function inkCss(drawn, { sky, look, was }) {
  const classes = new Map;
  const names = new Set;
  for (const [cls, kind, name] of drawn.matchAll(USED)) {
    if (name === undefined || !isInk(name) || kind === undefined)
      continue;
    names.add(name);
    classes.set(cls, `.${cls}{${PROPERTY[kind]}:var(--${name})}`);
  }
  const used = INK_NAMES.filter((name) => names.has(name));
  const told = (scheme) => {
    const now = look.inks(sky, scheme);
    const before = was === undefined ? now : look.inks(was.sky, scheme);
    return used.map((name) => `--${name}:${before[name] === now[name] ? now[name] : `color-mix(in srgb,${now[name]} var(--b-t),${before[name]})`}`).join(";");
  };
  const root = (scheme) => `.b-root{${told(scheme)}}`;
  const turning = was === undefined ? "" : `${turnCss(was.seconds)}.b-root{--b-t:100%;animation:b-turn ${was.seconds}s steps(1,end) ${n1(-was.elapsed)}s backwards}`;
  return `${turning}${root("light")}
@media (prefers-color-scheme: dark){${root("dark")}}
${[...classes.values()].join("")}`;
}

const SEA = 318;
const ridge$1 = (t, tall, seed) => tall * Math.sin(Math.PI * Math.max(0, Math.min(1, t))) ** 0.7 * (0.62 + 0.24 * Math.sin(t * 7 + seed) + 0.14 * Math.sin(t * 17 + seed * 2));
const POINTS = 26;
function isle({ x, wide, tall, seed, shade, lit }) {
  const points = times(POINTS + 1, (i) => ({ x: x + wide * i / POINTS, h: ridge$1(i / POINTS, tall, seed) }));
  const isCrest = (i) => i > 1 && i < POINTS - 1 && (points[i]?.h ?? 0) > (points[i - 1]?.h ?? 0) && (points[i]?.h ?? 0) >= (points[i + 1]?.h ?? 0);
  const flanks = points.flatMap((top, from) => {
    if (!isCrest(from))
      return [];
    let end = from;
    while (end < POINTS && (points[end + 1]?.h ?? 0) <= (points[end]?.h ?? 0))
      end += 1;
    const fall = points.slice(from, end + 1).map((p) => `L${n1(p.x)} ${n1(-SEA - p.h)}`).join("");
    const edge = [1, 0.7, 0.45, 0.2].map((k, i) => `L${n1(top.x + (i % 2 === 1 ? 1 : -0.3) * wide * 0.022 * (1 + k))} ${n1(-SEA - top.h * (1 - k))}`).join("");
    return [`M${n1(top.x)} ${n1(-SEA - top.h)}${fall}L${n1((points[end]?.x ?? 0) - (end < POINTS ? wide * 0.045 : 0))} ${-SEA}${edge}z`];
  });
  return `<path class="f-${lit}" d="M${points.map((p) => `${n1(p.x)} ${n1(-SEA - p.h)}`).join("L")}z"/><path class="f-${shade}" d="${flanks.join("")}"/>`;
}
const FAR = [
  { x: 160, wide: 330, tall: 62, seed: 1.2, shade: "isle0", lit: "lit0" },
  { x: 720, wide: 260, tall: 40, seed: 4.1, shade: "isle0", lit: "lit0" },
  { x: 900, wide: 460, tall: 96, seed: 2.6, shade: "isle1", lit: "lit1" },
  { x: 1980, wide: 420, tall: 70, seed: 3.3, shade: "isle0", lit: "lit0" },
  { x: 2500, wide: 360, tall: 52, seed: 0.9, shade: "isle0", lit: "lit0" }
];
const isles = () => FAR.map(isle).join("");
const CAPE$1 = { x: 1130, wide: 620, tall: 128, seed: 0.4, shade: "isle2", lit: "lit2" };
const onCape = (x) => SEA + ridge$1((x - CAPE$1.x) / CAPE$1.wide, CAPE$1.tall, CAPE$1.seed);
const isLampLit = (sky) => sky.phase === "night" || sky.phase === "dusk" || isDullOf(sky.weather) && sky.weather !== "overcast";
const HOUSES = [[1184, 12, 15, 10], [1206, 14, 18, 12], [1300, 42, 15, 10], [1322, 24, 20, 13], [1346, 34, 16, 11], [1364, 22, 24, 16]];
const TREES = [[1172, 8, 5], [1230, 6, 6], [1240, 10, 4.5], [1290, 20, 6], [1312, 12, 5], [1398, 22, 7], [1410, 26, 5], [1386, 46, 5], [1268, 44, 5]];
const TOWER = 1262;
const HEARTHS = [5, 1];
const SMOKE = { puffs: 3, seconds: 6 };
const smoke = () => {
  const tops = HEARTHS.map((house) => {
    const [x, down, w, h] = HOUSES[house];
    return [x + w * 0.72, -(onCape(x) - down) - h - w * 0.42];
  });
  const pots = tops.map(([x, y]) => `M${n1(x - 2)} ${n1(y - 2)}h4v8h-4z`).join("");
  const puffs = times(SMOKE.puffs, (i) => `<path class="b-smoke s-lit" fill="none" stroke-width="8" stroke-linecap="round" opacity="${i === 0 ? 0.6 : 0}" style="animation-delay:-${i * (SMOKE.seconds / SMOKE.puffs)}s" d="${tops.map(([x, y]) => `M${n1(x)} ${n1(y - 6)}h0`).join("")}"/>`).join("");
  return `<path class="f-wood" d="${pots}"/>${puffs}`;
};
const MILL = { x: 1440, tall: 34 };
const mill = () => {
  const sail = "M-1 0V-25h9v19h-7z";
  return `<g transform="translate(${MILL.x},${n1(-onCape(MILL.x) + 4)})"><path class="f-house" d="M-8 0l3-${MILL.tall}h10l3 ${MILL.tall}z"/><path class="f-roof" d="M-7-${MILL.tall}q7-12 14 0z"/><g transform="translate(0,-${MILL.tall})"><g class="b-mill">${times(4, (i) => `<path class="f-sail" transform="rotate(${i * 90})" d="${sail}"/>`).join("")}</g><circle class="f-wood" r="2.4"/></g></g>`;
};
function village(isLit, isSpring) {
  const at = HOUSES.map(([x, down, w, h]) => ({ x, y: -(onCape(x) - down), w, h }));
  const walls = at.map(({ x, y, w, h }) => `M${x} ${n1(y)}v${-h}h${w}v${h}z`).join("");
  const roofs = at.map(({ x, y, w, h }) => `M${x - 3} ${n1(y - h)}l${w / 2 + 3} ${n1(-w * 0.42)}l${w / 2 + 3} ${n1(w * 0.42)}z`).join("");
  const panes = at.map(({ x, y, w, h }) => `M${n1(x + w * 0.3)} ${n1(y - h + 4)}h4v5h-4z`).join("");
  const disc = (x, y, r) => `M${n1(x - r)} ${n1(y)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`;
  const trees = TREES.map(([x, down, r]) => ({ x, y: -(onCape(x) - down) - r * 0.6, r }));
  const crowns = trees.map(({ x, y, r }) => disc(x, y, r)).join("");
  const tops = trees.map(({ x, y, r }) => disc(x - r * 0.2, y - r * 0.25, n1Of(r * 0.66))).join("");
  return `<path class="f-leaf2" d="${crowns}"/><path class="f-${isSpring ? "bloom" : "leaf0"}" d="${tops}"/><path class="f-house" d="${walls}"/><path class="f-roof" d="${roofs}"/>${isLit ? `<path class="b-panes f-lamp" d="${panes}"/>` : ""}`;
}
const n1Of = (v) => Math.round(v * 10) / 10;
const lampOf = (at, isLit) => `<linearGradient id="b-beam" x1="1" y1="0" x2="0" y2="0"><stop class="c-lamp" offset="0" stop-opacity=".62"/><stop class="c-lamp" offset="1" stop-opacity="0"/></linearGradient>${outward("b-lamp", [[0, "lamp", 0.9], [1, "lamp", 0]])}<g transform="translate(${n1(at.x)},${n1(-at.up)})"${isLit ? "" : ' opacity=".55"'}><path class="b-beam" fill="url(#b-beam)" d="M0-2L-640-54V46L0 2z"/><circle r="26" fill="url(#b-lamp)"/></g>`;
function cape(sky, isWorking) {
  const isLit = isLampLit(sky);
  const y = -(onCape(TOWER) - 3);
  const at = (dy) => n1(y - dy);
  const tower = `<path class="f-house" d="M${TOWER - 9} ${at(0)}l3-52h12l3 52z"/><path class="f-roof" d="M${TOWER - 8} ${at(17)}h16l-.7-12h-14.6zM${n1(TOWER - 6.6)} ${at(41)}h13.2l-.6-11h-12zM${TOWER - 7} ${at(64)}l7-9 7 9z"/><path class="f-${isLit || isWorking ? "lamp" : "sky3"}" d="M${TOWER - 5} ${at(52)}v-12h10v12z"/>`;
  const beam = lampOf({ x: TOWER, up: onCape(TOWER) + 55 }, isLit);
  return { still: isle(CAPE$1) + village(isLit, sky.season === "spring" && !isWhite(sky)) + tower, live: mill() + smoke() + (isLit || isWorking ? beam : "") };
}
const PALMS$1 = [[92, 120, 0.9], [150, 92, -0.5], [330, 104, 0.7], [1392, 88, 0.6], [1446, 126, -0.8], [1660, 110, 0.7], [2080, 120, -0.6], [2150, 92, 0.7]];
const FRONDS = [-168, -140, -112, -74, -44, -14, 14];
function palm(x, y, size, lean, late) {
  const [tx, ty] = [lean * size * 0.34, -size];
  const frond = (deg, k) => {
    const a = deg * Math.PI / 180;
    const long = size * (0.52 + 0.08 * (k % 2));
    const [ex, ey] = [Math.cos(a) * long, Math.sin(a) * long * 0.62 + long * 0.34];
    const [mx, my] = [Math.cos(a) * long * 0.55, Math.sin(a) * long * 0.9];
    return `M0 0Q${n1(mx)} ${n1(my - size * 0.07)} ${n1(ex)} ${n1(ey)}Q${n1(mx * 0.9)} ${n1(my + size * 0.1)} 0 0z`;
  };
  const tone = (ink, from, to) => `<path class="f-${ink}" d="${FRONDS.slice(from, to).map((deg, k) => frond(deg, from + k)).join("")}"/>`;
  return `<g transform="translate(${x},${n1(-y)})"><ellipse class="f-sand2" cx="${n1(size * 0.2)}" cy="5" rx="${n1(size * 0.3)}" ry="4"/><path class="s-wood" fill="none" stroke-width="${n1(size * 0.07)}" stroke-linecap="round" d="M0 4Q${n1(lean * size * 0.02)} ${n1(-size * 0.6)} ${n1(tx)} ${n1(ty)}"/><g transform="translate(${n1(tx)},${n1(ty)})"><g${late === undefined ? "" : ` class="b-palm" style="animation-delay:-${n1(late)}s"`}>${tone("leaf2", 0, 3)}${tone("leaf1", 3, 5)}${tone("leaf0", 5, 7)}</g></g></g>`;
}
const palms = (sand) => PALMS$1.map(([x, size, lean], i) => palm(x, sand(x) - 10, size, lean, onBeat(rnd(i, 61) * 4))).join("");

const EIGHTHS = 8;
function litPart(phase, r) {
  if (phase === 0)
    return "";
  if (phase === EIGHTHS / 2)
    return `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
  const isGrowing = phase < EIGHTHS / 2;
  const turn = Math.cos(2 * Math.PI * phase / EIGHTHS);
  const edge = Math.abs(turn * r).toFixed(1);
  const isCrescent = turn > 0;
  return `M0 ${-r}A${r} ${r} 0 0 ${isGrowing ? 1 : 0} 0 ${r}A${edge} ${r} 0 0 ${isGrowing === isCrescent ? 0 : 1} 0 ${-r}z`;
}

const LETTERS = {
  l: "leaf0",
  m: "leaf1",
  d: "leaf2",
  s: "sand0",
  t: "sand1",
  u: "sand2",
  w: "foam",
  h: "house",
  r: "roof",
  p: "bloom",
  k: "wood",
  b: "stone1",
  c: "stone0",
  i: "lit",
  y: "lamp",
  a: "shallow",
  x: "iron",
  g: "pool"
};
const LOW = {
  tuft: ["....l....", ".l..l..m.", ".l..lm.m.", "dl.lmm.md", ".lmlmdmd.", "..lmmdd..", "...mdd..."],
  sprig: ["..l..", "l.l.m", "lmlmd", ".mdd."],
  shell: ["..w..", ".wpw.", "wpwpw", ".www."],
  conch: ["....ww", ".wwwpw", "wwpppw", ".ww..."],
  star: ["..r..", ".rrr.", "rrrrr", ".r.r."],
  pebbles: [".cc....", "cccb.c.", "bbbbccb"],
  rock: ["....cccc....", "..ccccccb...", ".ccccccbbb..", ".cccccbbbbcb", "cccccbbbbbbb"],
  drift: [".........kk.", "kk...kkkkk..", ".kkkkkkkk...", "uukkkuuuuuu."],
  flower: [".p...", "pyp.p", ".p.pyp", ".l..p", ".ll.l", "..ll."],
  ripple: ["uuuuuuuuuuu"],
  tulip: [".r.r.", ".rrr.", ".rrr.", "..m..", "m.m.m", ".mmm."],
  daisy: [".w...", "wyw.w", ".w.wyw", ".m..w", ".mm.m", "..mm."],
  leaves: ["...y....", ".ry..r..", "rrr.yrl.", ".r.yyll."],
  cone: ["..k..", ".kuk.", "kukuk", ".kuk.", "..k.."],
  twig: [".......k..", "k..kkkkk..", ".kkk...kk.", "kk.......k"],
  blades: ["u...u.....u", ".u.u.u...u.", ".uuuuuu.uu."],
  puddle: ["..ggggggg...", "gggwwwgggggg", ".ggggggwwgg."]
};
const SNOWED = ["tuft", "rock", "drift", "sprig", "twig"];
const WARM = ["spring", "summer", undefined];
const IN_SEASON = { spring: ["tulip", "daisy"], summer: ["daisy", "flower"], autumn: ["leaves", "cone"], winter: ["cone", "sprig"] };
const IN_PARK = {
  shell: (season) => IN_SEASON[season][0],
  star: (season) => IN_SEASON[season][0],
  conch: (season) => IN_SEASON[season][1],
  drift: () => "twig",
  ripple: () => "blades"
};
const IN_SAND = { shell: "pebbles", star: "rock", conch: "pebbles", drift: "twig", flower: "sprig" };
function lying(thing, sky) {
  const isWet = sky.weather === "rain" || sky.weather === "storm";
  const ground = groundOf(sky);
  const own = ground === "beach" ? thing : ground === "sand" ? IN_SAND[thing] ?? thing : isWet && thing === "ripple" ? "puddle" : IN_PARK[thing]?.(sky.season ?? "summer") ?? thing;
  if (isWhite(sky))
    return SNOWED.includes(own) ? own : undefined;
  return own === "flower" && !WARM.includes(sky.season) ? "sprig" : own;
}

const BOATS = [{ seconds: 420, late: 190, down: 18, size: 1.15 }, { seconds: 640, late: 250, down: 5, size: 0.6 }];
const isOut = (sky) => sky.weather !== "storm" && !(sky.weather === "snow" && sky.wind === 2);
function boat(which, sky, timing) {
  if (!isOut(sky))
    return "";
  const { late, down, size, seconds } = BOATS[which];
  return `<g class="b-boat${which}" style="animation-delay:-${(timing.seconds + late) % seconds}s"><g transform="translate(0,${-SEA + down}) scale(${size})"><g class="b-bob"><path class="f-roof" d="M-17 0h36l-7 9h-23z"/><path class="f-sail" d="M1-44V-4h22z"/><path class="f-cloud" d="M-2-38V-4h-15z"/>${timing.isLit ? '<circle class="f-lamp" cx="14" cy="-3" r="2.6"/>' : ""}</g></g></g>`;
}

const box = (x, up, wide, tall) => `M${n1(x)} ${n1(-up)}v${n1(-tall)}h${n1(wide)}v${n1(tall)}z`;
const dome = (x, up, r, tall) => `M${n1(x - r)} ${n1(-up)}a${n1(r)} ${n1(tall)} 0 0 1 ${n1(2 * r)} 0z`;
const spire = (x, up, wide, tall) => `M${n1(x - wide / 2)} ${n1(-up)}l${n1(wide / 2)} ${n1(-tall)}l${n1(wide / 2)} ${n1(tall)}z`;
const disc = (x, up, r) => `M${n1(x - r)} ${n1(-up)}a${n1(r)} ${n1(r)} 0 1 1 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 1 ${n1(-2 * r)} 0z`;
const oval = (x, up, rx, ry) => `M${n1(x - rx)} ${n1(-up)}a${n1(rx)} ${n1(ry)} 0 1 1 ${n1(2 * rx)} 0a${n1(rx)} ${n1(ry)} 0 1 1 ${n1(-2 * rx)} 0z`;
const line$2 = (x, up, toX, toUp) => `M${n1(x)} ${n1(-up)}L${n1(toX)} ${n1(-toUp)}`;
const short$1 = (d) => d.replace(/ -/g, "-").replace(/(^|[^\d.])0\./g, "$1.");
const sizeOf = (r) => r < 4 ? Math.max(2, Math.round(r) * 2) : r < 10 ? Math.round(r / 1.5) * 3 : Math.round(r / 3) * 6;
function sheet() {
  const held = new Map;
  const hold = (layer, key, open, d) => {
    const kept = held.get(key) ?? { layer, open, d: [] };
    kept.d.push(...d);
    held.set(key, kept);
  };
  const draw = (layer, ink, { wide, alpha, dash }, ...strokes) => hold(layer, `${layer} ${ink} ${n1(wide)} ${alpha} ${dash}`, `<path class="s-${ink}" fill="none" stroke-width="${n1(wide)}"${dash === undefined ? ' stroke-linecap="round"' : ` stroke-dasharray="${dash}"`}${alpha === undefined ? "" : ` opacity="${alpha}"`}`, strokes);
  return {
    add: (layer, ink, ...shapes) => hold(layer, `${layer} ${ink}`, `<path class="f-${ink}"`, shapes),
    draw,
    rounds: (layer, ink, ...list) => {
      for (const { x, up, r } of list)
        draw(layer, ink, { wide: sizeOf(r) }, `M${n0(x)} ${n0(-up)}h0`);
    },
    svg: () => [...held.values()].sort((a, b) => a.layer - b.layer).map(({ open, d }) => d.length === 0 ? "" : `${open} d="${short$1(d.join(""))}"/>`).join("")
  };
}

const lawnY = (x) => 200 + 4 * Math.sin(x / 310 + 0.6) + 1.5 * Math.sin(x / 97);
const GIRTH = [1, 0.56, 0.3, 0.16, 0.085];
function grow(into, at) {
  const { x, up, turn, long, depth, seed } = at;
  const [toX, toUp] = [x + Math.sin(turn) * long, up + Math.cos(turn) * long];
  const bow = (rnd(seed, 81) - 0.5) * long * 0.28;
  const way = depth < 3 ? n1 : n0;
  const stroke = `M${way(x)} ${way(-up)}Q${way((x + toX) / 2 + bow)} ${way(-(up + toUp) / 2)} ${way(toX)} ${way(-toUp)}`;
  into.strokes.set(depth, [...into.strokes.get(depth) ?? [], stroke]);
  if (depth >= 2)
    into.tips.push({ x: toX, up: toUp, size: long });
  if (depth === GIRTH.length - 1)
    return;
  const arms = depth === 0 ? 4 : depth === 3 ? 2 : rnd(seed, 82) > 0.45 ? 3 : 2;
  times(arms, (i) => {
    const spread = depth === 0 ? 1.25 : 0.95;
    const aside = ((i + 0.5) / arms - 0.5) * 2 * spread + (rnd(seed + i, 83) - 0.5) * 0.3;
    grow(into, { x: toX, up: toUp, turn: turn * 0.72 + aside, long: long * (0.62 + rnd(seed + i, 84) * 0.18), depth: depth + 1, seed: seed * 3 + i * 7 + 1 });
  });
}
const CROWN = {
  spring: { share: 0.95, size: 0.46, inks: ["leaf1", "bloom", "bloom"] },
  summer: { share: 1, size: 0.95, inks: ["leaf2", "leaf1", "leaf0"] },
  autumn: { share: 0.62, size: 0.7, inks: ["leaf2", "leaf1", "leaf0"] },
  winter: undefined
};
function leafy(to, { x, tall, seed, lean = 0 }, sky) {
  const twigs = { strokes: new Map, tips: [] };
  const up = lawnY(x) - 8;
  grow(twigs, { x, up, turn: lean, long: tall * 0.34, depth: 0, seed });
  const girth = tall * 0.062;
  to.add(17, "sand2", oval(x + tall * 0.16, up - 3, tall * 0.3, tall * 0.035));
  to.add(20, "wood", `M${n1(x - girth * 1.1)} ${n1(-up + 3)}q${n1(girth * 0.7)} -6 ${n1(girth * 0.65)}-22h${n1(girth * 0.9)}q0 16 ${n1(girth * 0.9)} 22z`);
  const crown = isWhite(sky) ? undefined : CROWN[sky.season ?? "summer"];
  for (const [depth, strokes] of twigs.strokes) {
    if (crown !== undefined && depth === GIRTH.length - 1)
      continue;
    const wide = Math.max(1, Math.round(girth * (GIRTH[depth] ?? 0.1) * 2) / 2);
    to.draw(20, "wood", { wide }, ...strokes);
    if (isWhite(sky) && depth > 0 && depth < 4)
      to.draw(21, "sand1", { wide: wide * 0.36 }, ...strokes.map((d) => d.replace(/^M(-?[\d.]+) (-?[\d.]+)Q(-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+)$/, (_, ...p) => {
        const [a = 0, b = 0, c = 0, e = 0, f = 0, g = 0] = p.map(Number);
        const high = wide * 0.36;
        return `M${n1(a)} ${n1(b - high)}Q${n1(c)} ${n1(e - high)} ${n1(f)} ${n1(g - high)}`;
      })));
  }
  if (crown === undefined) {
    if (!isWhite(sky))
      to.add(22, "roof", ...twigs.tips.filter((_, i) => rnd(i, 85) < 0.05).map((tip) => oval(tip.x, tip.up - 2, 1.6, 2.2)));
    return;
  }
  const tips = twigs.tips.filter((_, i) => rnd(i, 86) < crown.share);
  crown.inks.forEach((ink, k) => {
    const shown = tips.filter((_, i) => k === 0 || i % (k + 1) === 0);
    to.rounds(22 + k, ink, ...shown.map((tip, i) => ({ x: tip.x - k * tip.size * 0.16 + (rnd(i, 87) - 0.5) * 5, up: tip.up + k * tip.size * 0.2, r: Math.max(3, tip.size * crown.size * (1 - k * 0.28)) })));
  });
}
function stonePine(to, { x, tall, seed }, sky) {
  const up = lawnY(x) - 6;
  const reach = tall * 0.44;
  const top = up + tall * 0.8;
  to.draw(20, "wood", { wide: tall * 0.042 }, `M${n1(x)} ${n1(-up)}Q${n1(x - tall * 0.05)} ${n1(-up - tall * 0.3)} ${n1(x + tall * 0.02)} ${n1(-up - tall * 0.52)}`);
  to.draw(20, "wood", { wide: tall * 0.022 }, ...[-0.75, -0.3, 0.25, 0.7].map((k) => `M${n1(x + tall * 0.02)} ${n1(-up - tall * 0.5)}Q${n1(x + k * reach * 0.35)} ${n1(-up - tall * 0.66)} ${n1(x + k * reach)} ${n1(-top)}`));
  const pads = times(9, (i) => {
    const k = i / 8 * 2 - 1;
    return { px: x + k * reach, pu: top + (1 - k * k) * tall * 0.1 + (rnd(seed + i, 88) - 0.5) * 6, r: tall * (0.11 + 0.05 * (1 - k * k)) };
  });
  to.add(22, "pine1", ...pads.map(({ px, pu, r }) => oval(px, pu, r * 1.25, r * 0.62)));
  to.add(23, "pine0", ...pads.map(({ px, pu, r }) => oval(px - r * 0.15, pu + r * 0.24, r, r * 0.38)));
  if (isWhite(sky))
    to.add(24, "sand1", ...pads.map(({ px, pu, r }) => oval(px, pu + r * 0.45, r * 0.85, r * 0.16)));
}
function bigFir(to, x, tall, isSnowed) {
  const up = lawnY(x) - 6;
  to.add(17, "sand2", oval(x + tall * 0.1, up - 2, tall * 0.22, tall * 0.03));
  to.add(18, "wood", box(x - tall * 0.022, up, tall * 0.044, tall * 0.14));
  const skirts = 6;
  times(skirts, (i) => {
    const foot = up + tall * (0.1 + 0.9 * i / skirts * 0.86);
    const half = tall * 0.215 * (1 - i / skirts * 0.8);
    const high = tall / skirts * 1.45;
    const layer = 19 + i * 0.1;
    const fringe = times(4, (k) => `l${n1(-half * 0.25)} ${k % 2 === 0 ? n1(-high * 0.1) : n1(high * 0.1)}`).join("");
    to.add(layer, "pine1", `M${n1(x)} ${n1(-foot - high)}q${n1(half * 0.3)} ${n1(high * 0.62)} ${n1(half)} ${n1(high)}${fringe}${fringe}q${n1(half * 0.7)} ${n1(-high * 0.38)} ${n1(half)} ${n1(-high)}z`);
    to.add(layer + 0.02, "pine0", `M${n1(x)} ${n1(-foot - high)}q${n1(-half * 0.3)} ${n1(high * 0.62)} ${n1(-half)} ${n1(high)}l${n1(half * 0.55)} ${n1(-high * 0.16)}z`);
    if (isSnowed)
      to.add(layer + 0.03, "sand1", `M${n1(x)} ${n1(-foot - high)}q${n1(-half * 0.3)} ${n1(high * 0.62)} ${n1(-half)} ${n1(high)}q${n1(half * 0.66)} ${n1(-high * 0.3)} ${n1(half)} ${n1(-high * 0.62)}q${n1(half * 0.24)} ${n1(high * 0.2)} ${n1(half * 0.55)} ${n1(high * 0.24)}q${n1(-half * 0.4)} ${n1(-high * 0.3)} ${n1(-half * 0.55)} ${n1(-high * 0.62)}z`);
  });
}
const MILD = { frame: "leafy", slim: "cypress", far: "pine" };
const TEMPERATE = { frame: "leafy", slim: "none", far: "bush" };
const PLANTED = {
  ankara: { frame: "leafy", slim: "poplar", far: "fir" },
  izmir: { frame: "palm", slim: "cypress", far: "pine" },
  london: TEMPERATE,
  newyork: TEMPERATE,
  berlin: { ...TEMPERATE, slim: "fir" },
  paris: { ...TEMPERATE, slim: "cypress" },
  sanfrancisco: { frame: "pine", slim: "cypress", far: "bush" },
  tokyo: { frame: "leafy", slim: "none", far: "pine" },
  mountain: { frame: "fir", slim: "fir", far: "fir" },
  north: { frame: "fir", slim: "fir", far: "fir" },
  plain: { frame: "leafy", slim: "poplar", far: "bush" },
  desert: { frame: "palm", slim: "none", far: "palm" }
};
const plantingOf = (sky) => PLANTED[sky.where ?? "coast"] ?? MILD;
function loneTree(sky) {
  const to = sheet();
  const tree = { x: 1488, tall: 236, seed: 11, lean: 0.06 };
  const { frame } = plantingOf(sky);
  if (frame === "leafy")
    leafy(to, tree, sky);
  if (frame === "pine")
    stonePine(to, tree, sky);
  if (frame === "fir")
    bigFir(to, tree.x, tree.tall, isWhite(sky));
  return `<g transform="translate(${-tree.x},${n1(lawnY(tree.x) - 8)})">${frame === "palm" ? palm(tree.x, lawnY(tree.x) - 10, 170, -0.7) : to.svg()}</g>`;
}

const AT = { haze: 0, hill: 1, trees: 2, back: 3, body: 4, shade: 5, roof: 6, lit: 7, front: 8, lamps: 9 };
const RIDGE_STEP = 22;
const ridge = (from, to, high, step = RIDGE_STEP) => {
  const count = Math.round((to - from) / step);
  return `M${from} 0${times(count + 1, (i) => `L${n1(from + (to - from) * i / count)} ${n1(-high(from + (to - from) * i / count))}`).join("")}V0z`;
};
const mound = (x, { from, to, tall, soft = 0.8 }) => tall * Math.sin(Math.PI * Math.max(0, Math.min(1, (x - from) / (to - from)))) ** soft;
function trees(to, { from, every, count, seed, high, size = 7, layer = AT.trees }) {
  const all = times(count, (i) => {
    const x = from + i * every + (rnd(i, seed) - 0.5) * every * 0.6;
    return { x, up: high(x) + rnd(i, seed + 1) * 3, r: size * (0.7 + rnd(i, seed + 2) * 0.6) };
  });
  to.rounds(layer, "pine1", ...all.map(({ x, up, r }) => ({ x, up: up - 2, r })));
  to.rounds(layer + 0.1, "pine0", ...all.map(({ x, up, r }) => ({ x: x - 2, up: up + 1, r: r * 0.66 })));
}
function house(to, at, { isLit, isSmall }) {
  const { x, up, wide, tall, seed, isRose = rnd(seed, 51) < 0.45, roof = "roof" } = at;
  const layer = AT.back + 0.3;
  to.add(layer, isRose ? "rose0" : "stone0", box(x, up, wide, tall));
  to.add(layer, isRose ? "rose1" : "stone1", box(x + wide * 0.68, up, wide * 0.32, tall));
  to.add(layer, roof, `M${n1(x - 1)} ${n1(-up - tall)}l2-3h${n1(wide - 2)}l2 3z`);
  const [across, down] = [Math.max(1, Math.floor(wide / 5)), Math.max(1, Math.floor(tall / 7))];
  if (isSmall)
    return;
  const isOn = (row, end) => isLit ? Math.floor(rnd(seed + row, 52 + end) * 2.2) : 0;
  const rows = times(down, (i) => ({ y: up + tall - 4.1 - i * 7, from: isOn(i, 0), to: across - isOn(i, 7) })).filter((row) => row.to > row.from);
  to.draw(layer + 0.2, isLit ? "lamp" : "dome1", { wide: 2.8, dash: "1.7 3.3" }, ...rows.map((row) => `M${n1(x + 1.8 + row.from * 5)} ${n1(-row.y)}h${n1((row.to - row.from) * 5 - 3.3)}`));
}
function street(to, { from, to: end, up, wide, tall, seed, gap = 1, ...more }, light) {
  for (let x = from, i = seed;x < end; i += 1) {
    const w = wide[0] + rnd(i, 55) * (wide[1] - wide[0]);
    house(to, { x, up: up(x + w / 2), wide: w, tall: tall[0] + rnd(i, 57) * (tall[1] - tall[0]), seed: i, ...more }, light);
    x += w + gap * (0.4 + rnd(i, 58) * 1.2);
  }
}
function slab(to, layer, stuff, { x, up, wide, tall, dark = 0.36 }) {
  to.add(layer, `${stuff}0`, box(x, up, wide, tall));
  to.add(layer + 0.1, `${stuff}1`, box(x + wide * (1 - dark), up, wide * dark, tall));
}
function panes(to, layer, { x, up, wide, tall, seed, every = 5 }, { isLit, isSmall }) {
  if (isSmall)
    return;
  const columns = Math.max(1, Math.floor((wide - 2) / every));
  const first = x + (wide - (columns - 1) * every) / 2;
  to.draw(layer, isLit ? "lamp" : "dome1", { wide: 2, dash: "2.4 3.6" }, ...times(columns, (i) => {
    const [from, end] = isLit ? [rnd(seed + i, 74) * 0.5, 0.55 + rnd(seed + i, 75) * 0.45] : [0, 1];
    const floors = Math.floor((tall - 5) / 6);
    const [low, high] = [Math.floor(from * floors), Math.ceil(end * floors)];
    return `M${n1(first + i * every)} ${n1(-up - 3 - low * 6)}v${n1(-(high - low) * 6 + 3.6)}`;
  }));
}
function block(to, { stuff, layer = AT.back + 0.3, ...at }, light) {
  slab(to, layer, stuff, at);
  panes(to, layer + 0.2, at, light);
}
function blocks(to, { from, to: end, tall, seed, layer, wide = [15, 30], stuffs = ["stone", "dome", "rose"] }, light) {
  for (let x = from, i = seed;x < end; i += 1) {
    const w = Math.round(wide[0] + rnd(i, 76) * (wide[1] - wide[0]));
    const high = Math.round(tall(x + w / 2) * (0.62 + rnd(i, 77) * 0.5));
    const stuff = stuffs[Math.floor(rnd(i, 78) * stuffs.length)] ?? "stone";
    block(to, { x: Math.round(x), up: 0, wide: w, tall: high, seed: i, stuff, ...layer === undefined ? {} : { layer } }, light);
    if (rnd(i, 79) < 0.3)
      to.add((layer ?? AT.back + 0.3) - 0.1, "dome1", box(x + w * 0.3, high, w * 0.34, 5));
    x += w + 1 + rnd(i, 80) * 4;
  }
}
function farTown(to, { from, to: end, tall, seed }) {
  let d = `M${from} 0`;
  for (let x = from, i = seed;x < end; i += 1) {
    const w = Math.round(12 + rnd(i, 81) * 20);
    d += `V${Math.round(-tall(x) * (0.55 + rnd(i, 82) * 0.6))}h${w}`;
    x += w;
  }
  to.add(AT.haze, "isle0", `${d}V0z`);
}
function minaret(to, { x, tall, wide = 4.2, galleries = 2, layer = AT.front }, up) {
  to.add(layer, "stone0", box(x - wide / 2, up, wide, tall), ...times(galleries, (i) => box(x - wide / 2 - 1.2, up + tall * (0.58 + 0.2 * i), wide + 2.4, 2.2)));
  to.add(layer + 0.1, "stone1", box(x + wide * 0.1, up, wide * 0.4, tall));
  to.add(layer + 0.1, "dome1", spire(x, up + tall, wide + 1, 13), box(x - 0.4, up + tall + 12, 0.8, 4));
}
function cupola(to, x, up, r, tall, layer = AT.roof) {
  to.add(layer, "dome1", dome(x, up, r, tall));
  to.add(layer + 0.1, "dome0", `M${n1(x - r)} ${n1(-up)}a${n1(r)} ${n1(tall)} 0 0 1 ${n1(r)} ${n1(-tall)}q${n1(-r * 0.12)} ${n1(tall * 0.5)} ${n1(r * 0.1)} ${n1(tall)}z`);
  if (r > 8)
    to.add(layer, "lamp", box(x - 0.6, up + tall - 0.5, 1.2, 5), disc(x, up + tall + 5, 1.3));
}
const arch = (x, up, wide, tall) => `M${n1(x)} ${n1(-up)}v${n1(-tall + wide / 2)}a${n1(wide / 2)} ${n1(wide / 2)} 0 0 1 ${n1(wide)} 0v${n1(tall - wide / 2)}z`;
function wall(to, at, isLit) {
  const { x, up, wide, tall, windows = 0, isRose = false } = at;
  to.add(AT.body, isRose ? "rose0" : "stone0", box(x - wide / 2, up, wide, tall));
  to.add(AT.shade, isRose ? "rose1" : "stone1", box(x + wide * 0.3, up, wide * 0.2, tall));
  if (windows > 0)
    to.add(AT.lit, isLit ? "lamp" : "dome1", ...times(windows, (i) => `M${n1(x - wide / 2 + wide * (i + 0.5) / windows - 1)} ${n1(-up - tall * 0.28)}v${n1(-tall * 0.34)}a1 1 0 0 1 2 0v${n1(tall * 0.34)}z`));
}
function hungDeck(to, { from, near, far, to: end, deck, tall, ink, cable, every = 14 }, { isLit }) {
  const mid = (near + far) / 2;
  const sag = (x) => deck + 9 + (tall - deck - 12) * ((x - mid) / ((far - near) / 2)) ** 2;
  to.add(AT.back, ink, box(from, deck - 4, end - from, 4.5));
  to.draw(AT.back, ink, { wide: 0.8, alpha: 0.7 }, ...times(Math.ceil((far - near) / every), (i) => near + every * (i + 1)).filter((x) => x < far - 6).map((x) => line$2(x, deck, x, sag(x))));
  to.draw(AT.back, cable, { wide: 1.8 }, `M${near} ${-tall + 2}Q${mid} ${-(2 * (deck + 9) - tall + 2)} ${far} ${-tall + 2}M${near} ${-tall + 2}L${from + 6} ${-deck}M${far} ${-tall + 2}L${end - 6} ${-deck}`);
  if (isLit)
    to.add(AT.lamps, "lamp", ...times(Math.floor((end - from) / 21), (i) => disc(from + 8 + i * 21, deck + 2, 1.5)), ...[near, far].map((x) => disc(x + 1, tall + 3, 2)));
}
function arched(to, { from, to: end, count, deck, stuff, layer = AT.front }, { isLit }) {
  const each = (end - from) / count;
  const pier = 11;
  const r = (each - pier) / 2;
  const high = deck - 7;
  const bays = times(count, (i) => from + i * each + pier / 2);
  const foot = bays.map((x) => `L${n1(x)} 0V${n1(-high * 0.25)}a${n1(r)} ${n1(high * 0.75)} 0 0 1 ${n1(2 * r)} 0V0`).join("");
  to.add(layer, `${stuff}0`, `M${n1(from)} ${n1(-deck)}V0${foot}H${n1(end)}V${n1(-deck)}z`);
  to.add(layer + 0.1, `${stuff}1`, box(from, deck - 4.5, end - from, 1.6), ...bays.map((x) => `M${n1(x + 2 * r)} 0V${n1(-high * 0.25)}a${n1(r)} ${n1(high * 0.75)} 0 0 0 ${n1(-r * 0.5)} ${n1(-high * 0.65)}q${n1(r * 0.2)} ${n1(high * 0.3)} ${n1(r * 0.16)} ${n1(high * 0.9)}z`));
  if (isLit)
    to.add(AT.lamps, "lamp", ...times(count + 1, (i) => disc(from + i * each, deck + 6, 1.8)));
  to.add(layer, "iron", ...times(count + 1, (i) => box(from + i * each - 0.5, deck, 1, 6)));
}

function bank(to, { from, to: end, seed, size = 5.5, gaps = [] }) {
  to.add(AT.front + 0.4, "stone1", box(from, 0, end - from, 6));
  const starts = [from, ...gaps.map((gap) => gap[1])];
  const ends = [...gaps.map((gap) => gap[0]), end];
  starts.forEach((start, i) => {
    const wide = (ends[i] ?? end) - start;
    if (wide < 20)
      return;
    trees(to, { from: start + 9, every: 17, count: Math.floor(wide / 17), seed: seed + i, size, layer: AT.front + 0.2, high: () => 8 });
  });
}
const row = (x, up, count, apart, wide, tall) => times(count, (i) => arch(x + i * apart, up, wide, tall));
const glassOf = (light) => light.isLit ? "lamp" : "dome1";
function westminster(to, x, light) {
  const glass = glassOf(light);
  slab(to, AT.body, "rose", { x, up: 6, wide: 236, tall: 34, dark: 0.1 });
  to.add(AT.lit, glass, ...row(x + 6, 11, 29, 8, 3.4, 11), ...row(x + 6, 26, 29, 8, 3.4, 9));
  to.add(AT.shade, "rose1", ...times(15, (i) => box(x + 1 + i * 16, 6, 2, 39)), ...times(15, (i) => spire(x + 2 + i * 16, 45, 4, 8)));
  to.add(AT.body - 0.1, "dome1", `M${x + 6}-40l10-13h204l10 13z`);
  slab(to, AT.lit, "rose", { x: x - 10, up: 6, wide: 30, tall: 84 });
  to.add(AT.lit + 0.2, glass, ...row(x - 5, 22, 3, 8, 4, 22), ...row(x - 5, 56, 3, 8, 4, 22));
  to.add(AT.lit + 0.2, "rose0", ...[-10, 16].flatMap((dx) => [box(x + dx, 90, 4, 9), spire(x + dx + 2, 99, 5, 9)]));
  to.add(AT.lit, "iron", box(x + 4.6, 90, 0.9, 24));
  to.add(AT.lit, "rose0", box(x + 102, 52, 22, 20));
  to.add(AT.lit + 0.1, "rose1", box(x + 115, 52, 9, 20));
  to.add(AT.lit + 0.1, "dome1", spire(x + 113, 72, 22, 34));
  const at = x + 246;
  slab(to, AT.front, "rose", { x: at, up: 4, wide: 22, tall: 88 });
  to.add(AT.front + 0.2, "rose1", ...[4, 8.4, 12.8].map((dx) => box(at + dx, 14, 1, 72)));
  slab(to, AT.front + 0.3, "stone", { x: at - 2, up: 92, wide: 26, tall: 24 });
  to.add(AT.front + 0.5, "lamp", disc(at + 8.6, 104, 8));
  to.draw(AT.front + 0.6, "iron", { wide: 1.3 }, `M${at + 8.6}-104v-5.5M${at + 8.6}-104l3.6 2`);
  to.add(AT.front + 0.3, "rose0", box(at, 116, 22, 9));
  to.add(AT.front + 0.5, glass, ...row(at + 2, 117, 4, 5, 2.6, 7));
  to.add(AT.front + 0.4, "dome1", `M${at - 2}-125h26l-7 15h-12z`, box(at + 5, 139, 12, 6), spire(at + 11, 145, 13, 27));
  to.add(AT.front + 0.5, "dome0", `M${at - 2}-125h13l-1 15h-5z`);
}
function eye(to, x, { isLit }) {
  const [up, r] = [66, 58];
  const around = (i, count, far) => [x + Math.cos(i / count * 2 * Math.PI) * far, up + Math.sin(i / count * 2 * Math.PI) * far];
  to.draw(AT.front, "dome1", { wide: 4 }, line$2(x, up, x - 26, 0), line$2(x, up, x + 26, 0));
  to.draw(AT.front, "stone1", { wide: 0.7, alpha: 0.8 }, ...times(16, (i) => line$2(x, up, ...around(i + 0.5, 16, r))));
  const ring = (far) => `M${x - far} ${-up}a${far} ${far} 0 1 1 ${2 * far} 0a${far} ${far} 0 1 1 ${-2 * far} 0`;
  to.draw(AT.front + 0.1, "stone0", { wide: 2.4 }, ring(r));
  to.draw(AT.front + 0.1, "stone1", { wide: 1 }, ring(r - 5));
  to.add(AT.front + 0.2, isLit ? "lamp" : "stone0", ...times(28, (i) => disc(...around(i, 28, r + 4), 2.4)), disc(x, up, 4));
}
function stPauls(to, x, light) {
  const glass = glassOf(light);
  slab(to, AT.body, "stone", { x: x - 66, up: 6, wide: 132, tall: 34, dark: 0.3 });
  to.add(AT.lit, glass, ...row(x - 60, 12, 15, 8.4, 3.4, 10), ...row(x - 60, 26, 15, 8.4, 3.4, 9));
  for (const dx of [-58, 42]) {
    slab(to, AT.lit, "stone", { x: x + dx, up: 34, wide: 16, tall: 34 });
    to.add(AT.lit + 0.1, "dome1", dome(x + dx + 8, 68, 7, 9), box(x + dx + 7, 76, 2, 7));
  }
  slab(to, AT.lit, "stone", { x: x - 25, up: 40, wide: 50, tall: 9 });
  slab(to, AT.lit, "stone", { x: x - 21, up: 49, wide: 42, tall: 17 });
  to.add(AT.lit + 0.2, "stone1", ...times(10, (i) => box(x - 20 + i * 4.3, 50, 1.4, 15)));
  cupola(to, x, 66, 20, 27, AT.lit + 0.3);
  slab(to, AT.lit + 0.5, "stone", { x: x - 4, up: 91, wide: 8, tall: 11 });
  to.add(AT.lit + 0.6, "lamp", spire(x, 102, 6, 6), box(x - 0.7, 106, 1.4, 9), box(x - 3, 111, 6, 1.4));
}
function cityTowers(to, x, light) {
  blocks(to, { from: x - 30, to: x + 190, tall: (at) => 62 + mound(at, { from: x - 40, to: x + 200, tall: 34 }), seed: 310, layer: AT.back - 0.5, stuffs: ["stone", "dome"] }, light);
  const gherkin = `M${x + 4} -6c-6-50-3-96 12-122 15 26 18 72 12 122z`;
  to.add(AT.body, "dome0", gherkin);
  to.add(AT.body + 0.1, "dome1", `M${x + 16}-128c15 26 18 72 12 122h-10c4-44 4-90-2-122z`);
  to.draw(AT.body + 0.2, light.isLit ? "lamp" : "stone1", { wide: 1, alpha: 0.7 }, ...times(5, (i) => `M${x + 2} ${-22 - i * 17}q14-16 28-14M${x + 30} ${-22 - i * 17}q-14-16-28-14`));
  to.add(AT.body, "dome0", `M${x + 52} 0v-150l34 150z`);
  to.add(AT.body + 0.1, "dome1", `M${x + 52}-150l34 150h-12z`);
  to.draw(AT.body + 0.2, light.isLit ? "lamp" : "stone1", { wide: 1.2, dash: "2.4 3.6", alpha: 0.8 }, ...[0, 1, 2, 3].map((i) => `M${x + 56 + i * 6}-6v${-128 + i * 28}`));
  to.add(AT.body, "stone0", `M${x + 108} 0q4-60-4-112q18-9 38-3q-8 55-4 115z`);
  to.add(AT.body + 0.1, "stone1", `M${x + 130} 0q-3-60 1-117l11 2q-8 55-4 115z`);
  to.draw(AT.body + 0.2, glassOf(light), { wide: 1.6, dash: "2.4 3.6" }, ...[0, 1, 2, 3].map((i) => `M${x + 111 + i * 6}-8v-100`));
}
function shard(to, x, light) {
  to.add(AT.body, "dome0", `M${x - 30} 0l24-190 3-6 3 200z`);
  to.add(AT.body + 0.1, "dome1", `M${x - 1}-196l5 8 24 188h-29z`);
  to.draw(AT.body + 0.2, light.isLit ? "lamp" : "stone1", { wide: 1.4, dash: "2.4 4.6", alpha: 0.75 }, `M${x - 20}-4l13-118`, `M${x - 12}-4l8-150`, `M${x + 6}-4l-4-150`, `M${x + 15}-4l-9-118`);
}
function towerBridge(to, { near, far, end }, light) {
  const glass = glassOf(light);
  const deck = 24;
  to.add(AT.front, "dome0", box(near - 130, deck - 4, end - near + 130, 5));
  to.draw(AT.front, "dome0", { wide: 3.4 }, `M${near - 128}-32q66 2 ${128 - 8}-46`, `M${far + 8}-78q58 46 ${end - far - 14} 46`);
  to.draw(AT.front, "dome0", { wide: 1, alpha: 0.8 }, ...times(8, (i) => line$2(near - 114 + i * 14, deck, near - 114 + i * 14, 32 + (i / 8) ** 2 * 40)), ...times(8, (i) => line$2(far + 18 + i * 14, deck, far + 18 + i * 14, 32 + ((8 - i) / 8) ** 2 * 40)));
  to.add(AT.front, "dome0", box(near, 88, far - near, 4), box(near, 98, far - near, 3));
  to.draw(AT.front, "dome0", { wide: 1 }, `M${near} -92${times(Math.round((far - near) / 12), (i) => `l6-6l6 6`).join("")}`);
  for (const x of [near, far]) {
    to.add(AT.front + 0.1, "stone1", box(x - 24, 0, 48, 15));
    slab(to, AT.front + 0.2, "stone", { x: x - 16, up: 15, wide: 32, tall: 96 });
    to.add(AT.front + 0.4, glass, arch(x - 7, 15, 14, 24), ...[46, 64, 82].flatMap((up) => row(x - 9, up, 3, 7, 4, 11)));
    to.add(AT.front + 0.4, "dome1", spire(x, 111, 26, 34));
    to.add(AT.front + 0.5, "dome0", `M${x - 13}-111l13-34v34z`);
    for (const dx of [-16, 16]) {
      to.add(AT.front + 0.5, "stone0", box(x + dx - 3.5, 15, 7, 101));
      to.add(AT.front + 0.6, "stone1", box(x + dx + 0.5, 15, 3, 101));
      to.add(AT.front + 0.6, "dome1", spire(x + dx, 116, 8, 15));
    }
    to.add(AT.front + 0.6, "lamp", box(x - 0.8, 143, 1.6, 9));
  }
  if (light.isLit)
    to.add(AT.lamps, "lamp", ...times(Math.round((end - near + 120) / 24), (i) => disc(near - 124 + i * 24, deck + 4, 1.5)));
}
function london(to, light) {
  farTown(to, { from: 0, to: 3200, tall: (x) => 34 + 16 * Math.sin(x / 130) ** 2, seed: 300 });
  street(to, { from: 30, to: 372, up: () => 5, wide: [13, 24], tall: [20, 34], seed: 320 }, light);
  westminster(to, 398, light);
  eye(to, 752, light);
  street(to, { from: 690, to: 866, up: () => 5, wide: [13, 22], tall: [16, 26], seed: 340 }, light);
  stPauls(to, 916, light);
  cityTowers(to, 1020, light);
  towerBridge(to, { near: 1310, far: 1446, end: 1580 }, light);
  shard(to, 1640, light);
  street(to, { from: 1576, to: 1900, up: () => 5, wide: [14, 26], tall: [20, 40], seed: 360 }, light);
  blocks(to, { from: 1900, to: 3200, tall: (x) => 52 + 30 * Math.sin(x / 210) ** 2, seed: 380, wide: [22, 46] }, light);
  bank(to, { from: 0, to: 1200, seed: 390, gaps: [[380, 690], [800, 830]] });
  bank(to, { from: 1580, to: 3200, seed: 392 });
}
function boulevard(to, { from, end, seed, up = () => 5, tall = [26, 30] }, light) {
  street(to, { from, to: end, up, wide: [20, 32], tall, seed, gap: 0, isRose: false, roof: "dome1" }, light);
  to.add(AT.back + 0.29, "dome0", ridge(from, end, (x) => up(x) + tall[1] + 5));
}
function montmartre(to, x, light) {
  const high = (at) => mound(at, { from: x - 250, to: x + 230, tall: 62 });
  to.add(AT.hill, "isle2", ridge(x - 250, x + 230, high));
  trees(to, { from: x - 200, every: 13, count: 30, seed: 410, high: (at) => high(at) * 0.94 });
  for (const [i, share] of [0.72, 0.34].entries())
    street(to, { from: x - 190 + i * 14, to: x + 176, up: (at) => high(at) * share, wide: [12, 20], tall: [12, 20], seed: 414 + i * 40, isRose: false, roof: "dome1" }, light);
  const up = 58;
  slab(to, AT.body, "stone", { x: x - 30, up, wide: 60, tall: 24 });
  to.add(AT.body + 0.2, glassOf(light), ...[-12, -3, 6].map((dx) => arch(x + dx, up, 6, 13)));
  const egg = (at, foot, r, tall) => {
    to.add(AT.lit, "stone0", `M${n1(at - r)} ${-foot}c0 ${n1(-tall * 0.66)} ${n1(r * 0.6)} ${n1(-tall * 0.9)} ${n1(r)} ${-tall}c${n1(r * 0.4)} ${n1(tall * 0.1)} ${n1(r)} ${n1(tall * 0.34)} ${n1(r)} ${tall}z`);
    to.add(AT.lit + 0.1, "stone1", `M${n1(at + r * 0.2)} ${-foot}q${n1(r * 0.2)} ${n1(-tall * 0.6)} ${n1(-r * 0.2)} ${-tall}c${n1(r * 0.4)} ${n1(tall * 0.1)} ${n1(r)} ${n1(tall * 0.34)} ${n1(r)} ${tall}z`, box(at - 1, foot + tall - 1, 2, 7));
  };
  for (const dx of [-22, 22]) {
    slab(to, AT.lit, "stone", { x: x + dx - 6, up: up + 24, wide: 12, tall: 7 });
    egg(x + dx, up + 31, 6.5, 16);
  }
  slab(to, AT.lit, "stone", { x: x - 12, up: up + 24, wide: 24, tall: 15 });
  to.add(AT.lit + 0.2, "dome1", ...row(x - 10, up + 27, 5, 4.2, 2, 9));
  egg(x, up + 39, 13, 35);
  slab(to, AT.body, "stone", { x: x + 34, up, wide: 9, tall: 50 });
  egg(x + 38.5, up + 50, 5, 11);
}
function notreDame(to, x, light) {
  const glass = glassOf(light);
  slab(to, AT.body, "stone", { x: x - 20, up: 6, wide: 132, tall: 32, dark: 0.12 });
  to.add(AT.body, "dome1", `M${x - 20}-38l6-17h118l8 17z`);
  to.add(AT.body + 0.1, glass, ...row(x + 32, 16, 9, 8.6, 4, 17));
  to.add(AT.shade, "stone1", ...times(9, (i) => box(x + 29 + i * 8.6, 6, 1.8, 34)));
  for (const dx of [-22, 12]) {
    slab(to, AT.lit, "stone", { x: x + dx, up: 6, wide: 24, tall: 74 });
    to.add(AT.lit + 0.2, "dome1", arch(x + dx + 4, 50, 6, 24), arch(x + dx + 13, 50, 6, 24));
  }
  slab(to, AT.lit, "stone", { x: x + 2, up: 6, wide: 10, tall: 46, dark: 0 });
  to.add(AT.lit + 0.3, glass, disc(x + 7, 42, 7), ...[-15, 3, 19].map((dx) => arch(x + dx, 6, 9, 17)));
  to.add(AT.lit, "dome1", spire(x + 62, 54, 9, 46), box(x + 61.4, 98, 1.2, 8));
}
function invalides(to, x, light) {
  slab(to, AT.body, "stone", { x: x - 48, up: 6, wide: 96, tall: 24 });
  to.add(AT.body + 0.2, glassOf(light), ...row(x - 43, 12, 11, 8, 3.4, 12));
  slab(to, AT.body + 0.2, "stone", { x: x - 17, up: 30, wide: 34, tall: 20 });
  to.add(AT.body + 0.4, "dome1", ...row(x - 14, 33, 6, 4.9, 2.4, 13));
  to.add(AT.lit, "lamp", dome(x, 50, 16, 25));
  to.add(AT.lit + 0.1, "rose1", dome(x + 9, 50, 5, 16));
  slab(to, AT.lit, "stone", { x: x - 3.5, up: 74, wide: 7, tall: 9 });
  to.add(AT.lit + 0.1, "lamp", spire(x, 83, 6, 17));
}
const EIFFEL = { x: 1128, tall: 226 };
function eiffel(to, { isLit, isSmall }) {
  const { x } = EIFFEL;
  const half = (up) => 3 + 47 * Math.exp(-up / 46);
  const ups = [4, 24, 44, 50, 70, 92, 98, 130, 165, 205];
  const edgeOf = (side, inner) => ups.map((up) => `L${n1(x + side * inner(up))} ${-up}`).join("");
  const inside = (up) => up < 92 ? Math.max(0, half(up) - 15 * (1 - up / 210)) : 0;
  for (const side of [-1, 1]) {
    const back = [...ups].reverse().map((up) => `L${n1(x + side * inside(up))} ${-up}`).join("");
    to.add(AT.front + (side === 1 ? 0.1 : 0), side === -1 ? "rose0" : "rose1", `M${n1(x + side * half(4))}-4${edgeOf(side, half)}L${x}-205${back}z`);
  }
  if (!isSmall)
    to.draw(AT.front + 0.2, "iron", { wide: 1, alpha: 0.55 }, ...times(20, (i) => 8 + i * 9).flatMap((up) => [-1, 1].map((side) => `M${n1(x + side * half(up))} ${-up}L${n1(x + side * inside(up + 9))} ${-up - 9}M${n1(x + side * inside(up))} ${-up}L${n1(x + side * half(up + 9))} ${-up - 9}`)));
  to.draw(AT.front + 0.1, "rose1", { wide: 3.4 }, `M${n1(x - half(10) + 13)}-10Q${x}-64 ${n1(x + half(10) - 13)}-10`);
  to.add(AT.front + 0.3, "rose0", box(x - half(47) - 4, 45, 2 * half(47) + 8, 5), box(x - half(95) - 3, 93, 2 * half(95) + 6, 4.4), box(x - 6, 205, 12, 4), box(x - 3.6, 209, 7.2, 8));
  to.add(AT.front + 0.4, "rose1", box(x - half(47) - 4, 44, 2 * half(47) + 8, 1.6), box(x - half(95) - 3, 92, 2 * half(95) + 6, 1.4));
  to.add(AT.front + 0.3, "iron", box(x - 0.7, 217, 1.4, 14));
  to.add(AT.front, "stone1", box(x - 58, 0, 24, 8), box(x + 34, 0, 24, 8));
  if (isLit)
    to.draw(AT.lamps, "lamp", { wide: 1.6, dash: "1.6 5" }, ...[-1, 1].map((side) => `M${n1(x + side * half(4))}-4${edgeOf(side, half)}`), `M${n1(x - half(47))}-50h${n1(2 * half(47))}M${n1(x - half(95))}-98h${n1(2 * half(95))}`);
}
function paris(to, light) {
  farTown(to, { from: 0, to: 3200, tall: (x) => 28 + 8 * Math.sin(x / 170), seed: 400 });
  montmartre(to, 500, light);
  boulevard(to, { from: 20, end: 716, seed: 430 }, light);
  notreDame(to, 752, light);
  boulevard(to, { from: 868, end: 912, seed: 450 }, light);
  invalides(to, 968, light);
  eiffel(to, light);
  boulevard(to, { from: 1024, end: 1066, seed: 470 }, light);
  boulevard(to, { from: 1196, end: 1272, seed: 480 }, light);
  const far = (x) => mound(x, { from: 1500, to: 2700, tall: 34 });
  to.add(AT.hill, "isle2", ridge(1500, 2700, far));
  boulevard(to, { from: 1606, end: 3200, seed: 500 }, light);
  arched(to, { from: 1270, to: 1610, count: 5, deck: 30, stuff: "stone" }, light);
  for (const x of [1278, 1594]) {
    slab(to, AT.front + 0.3, "stone", { x, up: 0, wide: 12, tall: 62 });
    to.add(AT.front + 0.5, "lamp", spire(x + 6, 66, 14, 9), box(x, 62, 12, 4));
  }
  bank(to, { from: 0, to: 1274, seed: 520, gaps: [[726, 870], [1066, 1190]] });
  bank(to, { from: 1610, to: 3200, seed: 524 });
}
function reichstag(to, x, light) {
  const glass = glassOf(light);
  slab(to, AT.body, "stone", { x: x - 84, up: 6, wide: 168, tall: 36, dark: 0.12 });
  to.add(AT.lit, glass, ...row(x - 76, 13, 6, 10, 4.6, 12), ...row(x + 22, 13, 6, 10, 4.6, 12), ...row(x - 76, 29, 6, 10, 4.6, 9), ...row(x + 22, 29, 6, 10, 4.6, 9));
  for (const dx of [-84, 64])
    slab(to, AT.lit + 0.1, "stone", { x: x + dx, up: 6, wide: 20, tall: 52 });
  to.add(AT.lit + 0.3, "dome1", ...[-79, 69].flatMap((dx) => row(x + dx, 14, 2, 6, 3.6, 30)));
  to.add(AT.lit + 0.1, "stone1", box(x - 22, 8, 44, 32));
  to.add(AT.lit + 0.2, "stone0", ...times(6, (i) => box(x - 21 + i * 7.6, 8, 4, 30)), box(x - 24, 38, 48, 4), spire(x, 42, 50, 13));
  to.add(AT.body, "dome0", dome(x, 42, 23, 35));
  to.draw(AT.body + 0.1, light.isLit ? "lamp" : "stone0", { wide: 1, alpha: 0.85 }, ...[50, 57, 64, 70].map((up) => `M${n1(x - 23 * Math.sqrt(1 - ((up - 42) / 35) ** 2))} ${-up}h${n1(46 * Math.sqrt(1 - ((up - 42) / 35) ** 2))}`), ...[-12, 0, 12].map((dx) => `M${x + dx}-42Q${n1(x + dx * 0.9)}-62 ${x}-77`));
}
function brandenburg(to, x, { isLit }) {
  to.add(AT.body, isLit ? "lamp" : "rose1", box(x - 46, 8, 92, 40));
  for (const i of times(6, (k) => k))
    slab(to, AT.lit, "stone", { x: x - 48 + i * 17.6, up: 6, wide: 8, tall: 42 });
  slab(to, AT.lit + 0.2, "stone", { x: x - 52, up: 48, wide: 104, tall: 9, dark: 0.1 });
  slab(to, AT.lit + 0.2, "stone", { x: x - 46, up: 57, wide: 92, tall: 5, dark: 0.1 });
  slab(to, AT.lit + 0.2, "stone", { x: x - 22, up: 62, wide: 44, tall: 8, dark: 0.2 });
  to.add(AT.lit + 0.4, "dome1", ...[-13, -7, -1, 5].map((dx) => `M${x + dx}-70v-6l-3-1 1-4 4-3 1 4h6l1 10h-2v-5h-5v5z`), box(x + 12, 70, 5, 12), disc(x + 14.5, 85, 2.4), box(x + 9, 78, 1, 15));
}
const FERNSEHTURM = { x: 952, tall: 216 };
const TV_TOWER = FERNSEHTURM;
function tvTower(to, { isLit }) {
  const { x } = FERNSEHTURM;
  to.add(AT.body, "stone0", `M${x - 7} 0q4-60 4-140h6q0 80 4 140z`);
  to.add(AT.body + 0.1, "stone1", `M${x + 1} 0v-140h2q0 80 4 140z`);
  to.add(AT.body + 0.2, "dome1", disc(x, 148, 15));
  to.add(AT.body + 0.3, "dome0", `M${x - 15}-148a15 15 0 0 1 15-15q-5 14 2 30a15 15 0 0 1-17-15z`);
  to.add(AT.body + 0.4, isLit ? "lamp" : "stone0", box(x - 14, 145, 28, 3.4));
  to.add(AT.body + 0.2, "stone0", box(x - 3, 162, 6, 14));
  to.add(AT.body + 0.3, "roof", ...[176, 192, 208].map((up, i) => box(x - 1.9 + i * 0.4, up, 3.8 - i * 0.8, 8)));
  to.add(AT.body + 0.3, "stone0", ...[184, 200].map((up) => box(x - 1.5, up, 3, 8)));
}
function berlinDom(to, x, light) {
  slab(to, AT.body, "stone", { x: x - 54, up: 6, wide: 108, tall: 34, dark: 0.24 });
  to.add(AT.lit, glassOf(light), arch(x - 8, 6, 16, 27), ...row(x - 46, 14, 4, 9, 5, 18), ...row(x + 14, 14, 4, 9, 5, 18));
  for (const dx of [-45, 45]) {
    slab(to, AT.lit, "stone", { x: x + dx - 9, up: 40, wide: 18, tall: 15 });
    to.add(AT.lit + 0.1, "pine1", dome(x + dx, 55, 9, 13), box(x + dx - 0.8, 67, 1.6, 9));
    to.add(AT.lit + 0.2, "pine0", dome(x + dx - 3, 55, 5, 11));
  }
  slab(to, AT.lit, "stone", { x: x - 24, up: 40, wide: 48, tall: 17 });
  to.add(AT.lit + 0.2, "dome1", ...row(x - 21, 43, 7, 6.2, 3, 11));
  to.add(AT.lit + 0.2, "pine1", dome(x, 57, 24, 31));
  to.add(AT.lit + 0.3, "pine0", `M${x - 24}-57a24 31 0 0 1 24-31q-7 14-5 31z`);
  slab(to, AT.lit + 0.4, "stone", { x: x - 4, up: 86, wide: 8, tall: 9 });
  to.add(AT.lit + 0.6, "lamp", dome(x, 95, 4, 6), box(x - 0.8, 100, 1.6, 10), box(x - 3, 105, 6, 1.5));
}
function oberbaum(to, { from, end }, light) {
  arched(to, { from, to: end, count: 7, deck: 26, stuff: "rose" }, light);
  const mid = (from + end) / 2;
  slab(to, AT.front, "rose", { x: from, up: 40, wide: end - from, tall: 4, dark: 0 });
  to.add(AT.front, "rose1", ...times(Math.floor((end - from) / 12), (i) => box(from + 4 + i * 12, 26, 2.6, 14)));
  to.add(AT.front + 0.1, "lamp", box(from + 54, 45, 96, 11));
  to.add(AT.front + 0.2, "iron", ...times(12, (i) => box(from + 57 + i * 7.8, 49, 5, 4)), box(from + 54, 44, 96, 1.6));
  for (const x of [mid - 34, mid + 34]) {
    slab(to, AT.front + 0.3, "rose", { x: x - 11, up: 0, wide: 22, tall: 76 });
    to.add(AT.front + 0.5, light.isLit ? "lamp" : "rose1", ...row(x - 7, 54, 3, 5.4, 3, 14));
    to.add(AT.front + 0.5, "rose0", ...[-11, -4, 3, 8].map((dx) => box(x + dx, 76, 3, 5)));
    to.add(AT.front + 0.4, "dome1", spire(x, 78, 18, 28));
  }
}
function berlin(to, light) {
  farTown(to, { from: 0, to: 3200, tall: (x) => 30 + 10 * Math.sin(x / 150) ** 2, seed: 600 });
  street(to, { from: 20, to: 384, up: () => 5, wide: [18, 30], tall: [24, 34], seed: 610 }, light);
  reichstag(to, 486, light);
  street(to, { from: 582, to: 664, up: () => 5, wide: [18, 26], tall: [18, 26], seed: 630 }, light);
  brandenburg(to, 728, light);
  street(to, { from: 790, to: 930, up: () => 5, wide: [18, 28], tall: [24, 36], seed: 640 }, light);
  tvTower(to, light);
  for (const [x, tall] of [[976, 62], [1002, 78]])
    block(to, { x, up: 4, wide: 24, tall, seed: 650 + x, stuff: "stone" }, light);
  berlinDom(to, 1104, light);
  street(to, { from: 1166, to: 1222, up: () => 5, wide: [18, 30], tall: [26, 36], seed: 660 }, light);
  oberbaum(to, { from: 1226, end: 1570 }, light);
  street(to, { from: 1570, to: 2100, up: () => 5, wide: [20, 32], tall: [26, 40], seed: 680 }, light);
  blocks(to, { from: 2100, to: 3200, tall: (x) => 48 + 20 * Math.sin(x / 190) ** 2, seed: 690, wide: [24, 48], stuffs: ["stone", "rose"] }, light);
  bank(to, { from: 0, to: 1230, seed: 700, gaps: [[396, 576], [668, 786], [1046, 1162]] });
  bank(to, { from: 1570, to: 3200, seed: 706 });
  to.add(AT.trees + 0.2, "pine1", ...times(10, (i) => oval(594 + i * 7.5, 24 + i % 3 * 3, 5, 18)));
}

function empireState(to, x, light) {
  for (const [half, up, tall] of [[30, 0, 42], [22, 42, 62], [16, 104, 42], [11, 146, 9], [7, 155, 8]]) {
    slab(to, AT.body, "stone", { x: x - half, up, wide: 2 * half, tall });
    if (tall > 20)
      panes(to, AT.body + 0.2, { x: x - half, up, wide: 2 * half, tall, seed: 800 + up }, light);
  }
  to.add(AT.body + 0.2, "dome1", `M${x - 4}-163l1.4-13h5.2l1.4 13z`, box(x - 0.7, 176, 1.4, 22));
  if (light.isLit)
    to.add(AT.lamps, "lamp", box(x - 11, 146, 22, 3), box(x - 7, 155, 14, 2.4));
}
function chrysler(to, x, light) {
  slab(to, AT.body, "stone", { x: x - 18, up: 0, wide: 36, tall: 74 });
  slab(to, AT.body, "stone", { x: x - 12, up: 74, wide: 24, tall: 46 });
  panes(to, AT.body + 0.2, { x: x - 18, up: 0, wide: 36, tall: 74, seed: 820 }, light);
  panes(to, AT.body + 0.2, { x: x - 12, up: 74, wide: 24, tall: 44, seed: 826 }, light);
  to.add(AT.body + 0.3, "dome0", dome(x, 120, 12, 17), dome(x, 129, 8.5, 16), dome(x, 138, 5.4, 16));
  to.add(AT.body + 0.4, "dome1", `M${x + 3}-120h9a12 17 0 0 0-9-16z`, spire(x, 150, 5, 32));
  to.draw(AT.body + 0.5, light.isLit ? "lamp" : "dome1", { wide: 1.2 }, `M${x - 8}-122a8 11 0 0 1 16 0`, `M${x - 5.6}-132a5.6 9 0 0 1 11 0`, `M${x - 3.4}-141a3.4 7 0 0 1 6.8 0`);
}
function oneWorldTrade(to, x, light) {
  to.add(AT.body, "dome0", `M${x - 21} 0v-20l9-158h24l9 158v20z`);
  to.add(AT.body + 0.1, "dome1", `M${x - 21} 0v-20l21 20zM${x + 21} 0v-20l-9-158-17 178z`);
  to.draw(AT.body + 0.2, light.isLit ? "lamp" : "stone1", { wide: 1.4, dash: "2.4 4.6", alpha: 0.8 }, ...[-14, -8, -2, 4, 10].map((dx) => `M${x + dx}-22V${-168 + Math.abs(dx)}`));
  to.add(AT.body + 0.2, "stone0", box(x - 10, 178, 20, 3), box(x - 0.9, 181, 1.8, 34));
}
function brooklynBridge(to, light) {
  const at = { from: 1260, near: 1356, far: 1640, to: 1760, deck: 46, tall: 116 };
  hungDeck(to, { ...at, ink: "rose1", cable: "stone0", every: 11 }, light);
  for (const x of [at.near, at.far]) {
    slab(to, AT.back + 0.2, "rose", { x: x - 20, up: 0, wide: 40, tall: 112, dark: 0.3 });
    to.add(AT.back + 0.5, "rose1", box(x - 23, 110, 46, 5), box(x - 22, 42, 44, 4));
    to.add(AT.back + 0.5, "sky3", ...[-13, 3].map((dx) => `M${x + dx}-48v-34q0-10 5-15 5 5 5 15v34z`));
  }
}
function newYork(to, light) {
  farTown(to, { from: 0, to: 3200, tall: (x) => 34 + mound(x, { from: 260, to: 1290, tall: 70 }), seed: 830 });
  blocks(to, { from: 24, to: 360, tall: (x) => 34 + x / 9, seed: 840, wide: [18, 34] }, light);
  blocks(to, { from: 352, to: 1236, tall: (x) => 74 + 44 * Math.sin((x - 340) / 120) ** 2 - mound(x, { from: 980, to: 1110, tall: 62 }), seed: 860, layer: AT.back - 0.5, wide: [18, 32] }, light);
  oneWorldTrade(to, 612, light);
  for (const [x, wide, tall, stuff] of [[404, 30, 96, "stone"], [452, 26, 118, "rose"], [520, 34, 132, "stone"], [560, 24, 104, "dome"], [646, 30, 126, "rose"], [686, 26, 92, "stone"], [742, 34, 88, "rose"], [800, 28, 104, "dome"], [1194, 30, 88, "stone"]])
    block(to, { x, up: 0, wide, tall, stuff, seed: x }, light);
  slab(to, AT.body, "stone", { x: 486, up: 0, wide: 22, tall: 140 });
  panes(to, AT.body + 0.2, { x: 486, up: 0, wide: 22, tall: 140, seed: 870 }, light);
  to.add(AT.body + 0.2, "pine0", spire(497, 140, 22, 30));
  slab(to, AT.body, "stone", { x: 884, up: 0, wide: 13, tall: 184 });
  panes(to, AT.body + 0.2, { x: 884, up: 0, wide: 13, tall: 184, seed: 880, every: 4 }, light);
  empireState(to, 956, light);
  chrysler(to, 1146, light);
  brooklynBridge(to, light);
  blocks(to, { from: 1744, to: 3200, tall: (x) => 52 + 22 * Math.sin(x / 160) ** 2, seed: 890, wide: [22, 44], stuffs: ["rose", "stone", "rose"] }, light);
  bank(to, { from: 0, to: 1264, seed: 896 });
  bank(to, { from: 1750, to: 3200, seed: 898 });
}
const LIBERTY = { x: 1040, down: 42 };
const TORCH = { x: LIBERTY.x + 19, up: -LIBERTY.down + 139 };
function liberty(sky, isLit) {
  const to = sheet();
  const ground = isWhite(sky) ? "sand1" : "pine0";
  to.add(0, "sea2", oval(0, -5, 96, 6));
  to.add(1, "belly", "M-84 4q10-10 24-10h118q16 0 26 10z");
  to.add(2, ground, "M-70-6q10-8 30-8h80q20 0 30 8z");
  to.rounds(3, "pine1", ...[-58, -47, 46, 57].map((x) => ({ x, up: 14, r: 7 })));
  to.add(3, "stone1", "M-40-12l5-9h70l5 9z");
  to.add(4, "stone0", "M-35-21h40l-2-4h-34z", "M-17-25l4-35h26l4 35z", box(-15, 60, 30, 4));
  to.add(5, "stone1", "M5-25l-1-35h9l4 35z", box(5, 60, 10, 4));
  to.add(5, isLit ? "lamp" : "dome1", ...[-7, -1.5, 4].map((x) => arch(x, 42, 3, 9)));
  to.add(6, "pine0", "M-11-64q-1-24 4-40l3-9h9l4 11q4 18 3 38z", "M6-106l9-22 4 1-6 26z", disc(0.6, 117, 5), box(-1.6, 108, 4.6, 6));
  to.add(7, "pine1", "M3-64q2-24 1-42l5-1q4 20 3 43z", "M-10-80l-5-12 8-4 4 9z", ...[-5, -3, -0.5, 2, 4.4, 6.6].map((x, i) => `M${n1(x)}-121l${n1((i - 2.5) * 1.5)}-7 1.8 6z`));
  to.add(7, "lamp", "M14-128h7l-1.4 5h-4.4z", "M17.5-139q5 6 1.6 11h-4q-2.6-6 2.4-11z");
  return `<g transform="translate(${LIBERTY.x},${-SEA + LIBERTY.down})">${to.svg()}<path class="s-foam" fill="none" stroke-width="1.6" stroke-linecap="round" opacity=".7" d="M-94 2h28m14 3h44m12-2h36m10-2h22"/></g>`;
}
const GATE = { from: 1086, near: 1200, far: 1478, to: 1600, deck: 46, tall: 164 };
function goldenGate(to, light) {
  const { near, far, tall } = GATE;
  hungDeck(to, { ...GATE, ink: "roof", cable: "roof", every: 12 }, light);
  for (const x of [near, far]) {
    to.add(AT.back + 0.1, "stone1", box(x - 15, 0, 30, 8));
    for (const [up, high, wide] of [[6, 58, 7], [64, 42, 6], [106, 32, 5], [138, 26, 4]])
      to.add(AT.back + 0.2, "roof", box(x - 11, up, wide, high), box(x + 11 - wide, up, wide, high));
    to.add(AT.back + 0.3, "rose1", ...[6, 64, 106, 138].map((up, i) => box(x + 11 - 2.4, up, 2.4, [58, 42, 32, 26][i] ?? 26)));
    to.add(AT.back + 0.2, "roof", ...[30, 62, 84, 104, 122, 138, tall - 6].map((up) => box(x - 9, up, 18, 3.6)));
  }
}
const slope = (x) => Math.max(6, mound(x, { from: 250, to: 680, tall: 58 }) + mound(x, { from: 540, to: 1120, tall: 30 }) * 0.9);
function sanFrancisco(to, light) {
  const { isLit } = light;
  const marin = (x) => mound(x, { from: 1500, to: 2500, tall: 96 }) + mound(x, { from: 2200, to: 3300, tall: 70 }) + 6 * Math.sin(x / 41);
  to.add(AT.haze, "isle0", `M980 0${times(26, (i) => `L${980 + i * 40} ${n1(-mound(980 + i * 40, { from: 960, to: 1980, tall: 62 }) - 5 * Math.sin(i * 1.9))}`).join("")}V0z`);
  to.add(AT.hill, "isle2", ridge(1510, 3200, (x) => Math.max(0, marin(x))));
  to.add(AT.hill + 0.1, "lit2", `M1560 0${times(13, (i) => `L${1560 + i * 30} ${n1(-Math.max(0, marin(1560 + i * 30) - 4))}`).join("")}q-40 30-90 40t-70 40z`);
  trees(to, { from: 1600, every: 24, count: 64, seed: 905, high: (x) => Math.max(0, marin(x)) * 0.4, size: 9 });
  to.add(AT.hill, "isle2", ridge(20, 1100, (x) => x < 60 || x > 1070 ? 2 : slope(x)));
  blocks(to, { from: 560, to: 1000, tall: (x) => 72 + mound(x, { from: 540, to: 980, tall: 56 }), seed: 910, layer: AT.back - 0.5, wide: [18, 30] }, light);
  to.add(AT.body - 0.4, "dome0", "M740 0v-150q0-28 17-32 17 4 17 32v150z");
  to.add(AT.body - 0.3, "dome1", "M757-182q17 4 17 32v150h-13z");
  panes(to, AT.body - 0.2, { x: 740, up: 0, wide: 34, tall: 156, seed: 912 }, light);
  to.add(AT.body - 0.4, "stone0", "M640 0l21-190 2-6 2 6 21 190z");
  to.add(AT.body - 0.3, "stone1", "M663-196l2 6 21 190h-19z", "M649-118l-5 8v32l2 1z", "M677-118l5 8v32l-2 1z");
  if (!light.isSmall)
    to.draw(AT.body - 0.2, isLit ? "lamp" : "dome1", { wide: 1.8, dash: "2.4 2.6" }, ...times(15, (i) => `M${n1(663 - 17 + i * 0.95)} ${-18 - i * 9}H${n1(663 + 17 - i * 0.95)}`));
  for (const [i, share] of [0.84, 0.56, 0.24].entries())
    street(to, { from: 64 + i * 8, to: 1066, up: (x) => slope(x) * share - 2, wide: [13, 18], tall: [16, 24], seed: 920 + i * 90, gap: 0.6 }, light);
  const coit = 470;
  const top = slope(coit) - 2;
  trees(to, { from: coit - 66, every: 11, count: 13, seed: 916, high: (x) => slope(x) - 3 });
  slab(to, AT.body, "stone", { x: coit - 9, up: top, wide: 18, tall: 56 });
  to.add(AT.body + 0.2, isLit ? "lamp" : "stone1", ...times(4, (i) => arch(coit - 7.4 + i * 4, top + 44, 2.4, 9)));
  to.add(AT.body + 0.1, "stone0", box(coit - 10, top + 56, 20, 3));
  slab(to, AT.front, "stone", { x: 846, up: 4, wide: 150, tall: 17, dark: 0.1 });
  to.add(AT.front + 0.2, isLit ? "lamp" : "dome1", ...times(17, (i) => arch(851 + i * 8.4, 6, 4.6, 10)));
  slab(to, AT.front + 0.2, "stone", { x: 914, up: 21, wide: 14, tall: 44 });
  to.add(AT.front + 0.4, "lamp", disc(920, 52, 4.2));
  to.add(AT.front + 0.2, "stone1", box(916, 65, 10, 9), box(918, 74, 6, 7), spire(921, 81, 5, 9));
  to.add(AT.front, "stone1", box(30, 0, 1070, 4.5));
  goldenGate(to, light);
}
const ALCATRAZ = { x: 1120, down: 40 };
const ROCK_LAMP = { x: ALCATRAZ.x + 46, up: -ALCATRAZ.down + 92 };
function alcatraz(sky, isLit) {
  const to = sheet();
  const glass = isLit ? "lamp" : "dome1";
  to.add(0, "sea2", oval(0, -5, 118, 7));
  to.add(1, "belly", "M-112 4l9-14 14-4 9-9 22-3h96l20 8 14 4 20 2 12 16z");
  to.add(1.1, isWhite(sky) ? "sand1" : "pine0", "M-90-16l12-10 20-2h96l18 8 12 4q-60-7-158 0z");
  to.add(2, "house", box(-62, 26, 92, 22), box(-50, 48, 66, 6));
  to.add(3, "stone1", box(-62, 26, 92, 3), box(20, 26, 10, 22));
  to.add(3, glass, ...times(13, (i) => box(-58 + i * 6, 34, 2.6, 8)));
  to.add(3, "rose1", box(54, 18, 26, 12), box(-92, 14, 16, 12));
  to.draw(3, "iron", { wide: 1.3 }, line$2(-82, 14, -79, 46), line$2(-68, 14, -71, 46), line$2(-82, 26, -69, 38), line$2(-68, 26, -81, 38));
  to.add(4, "house", box(-83, 46, 16, 10), spire(-75, 56, 18, 6));
  to.add(4, "house", `M40-24l2.4-54h8l2.4 54z`);
  to.add(5, "stone1", "M47-24v-54h3.4l2.4 54z", box(39, 78, 14, 2.6));
  to.add(5, "lamp", box(42.4, 80.6, 7, 8));
  to.add(6, "roof", spire(46, 88, 11, 7));
  return `<g transform="translate(${ALCATRAZ.x},${-SEA + ALCATRAZ.down})">${to.svg()}<path class="s-foam" fill="none" stroke-width="1.6" stroke-linecap="round" opacity=".7" d="M-116 2h30m12 3h52m16-2h40m14-2h46"/></g>`;
}

const farHills = (to, tall, seed) => {
  const high = (k) => (x) => tall * (1 - k * 0.3) * (0.66 + 0.22 * Math.sin(x / (210 - k * 60) + seed + k * 2) + 0.12 * Math.sin(x / (83 - k * 20) + seed * 2));
  to.add(AT.haze, "isle0", ridge(0, 3200, high(0), 40));
  to.add(AT.haze + 0.1, "isle1", ridge(0, 3200, (x) => high(1)(x) * 0.72, 40));
};
const CASTLE = { from: 250, to: 640, tall: 74 };
const crag = (x) => mound(x, { ...CASTLE, soft: 0.7 }) + (x > CASTLE.from && x < CASTLE.to ? 2 * Math.sin(x / 13) : 0);
function castle(to, light) {
  to.add(AT.hill, "isle2", ridge(CASTLE.from, CASTLE.to, (x) => Math.max(0, crag(x)), 16));
  for (const [i, share] of [0.62, 0.36, 0.1].entries())
    street(to, { from: CASTLE.from + 46 - i * 14, to: CASTLE.to - 60 + i * 16, up: (x) => crag(x) * share, wide: [11, 17], tall: [10, 17], seed: 1100 + i * 50 }, light);
  const stand = (x) => crag(x) - 5;
  const towers = [372, 404, 436, 468, 500, 530];
  for (const [i, x] of towers.entries()) {
    const next = towers[i + 1];
    slab(to, AT.body + 0.2, "rose", { x: x - 6, up: stand(x), wide: 13, tall: 27 });
    to.add(AT.body + 0.3, "rose0", ...[-6, -1.4, 3.2].map((dx) => box(x + dx, stand(x) + 27, 2.8, 3)));
    if (next !== undefined)
      to.add(AT.body, "rose1", `M${x} ${n1(-stand(x) + 4)}V${n1(-stand(x) - 18)}L${next} ${n1(-stand(next) - 18)}V${n1(-stand(next) + 4)}z`);
  }
  to.add(AT.body + 0.4, "iron", box(435.6, stand(436) + 27, 1, 20));
  to.add(AT.body + 0.4, "roof", box(436.6, stand(436) + 38, 14, 9));
}
function anitkabir(to, x, light) {
  const high = (at) => mound(at, { from: x - 210, to: x + 210, tall: 34, soft: 0.6 });
  to.add(AT.hill, "isle2", ridge(x - 210, x + 210, high, 20));
  trees(to, { from: x - 196, every: 11, count: 36, seed: 1150, high: (at) => high(at) * 0.5, size: 9 });
  const up = 32;
  to.add(AT.body, "stone0", box(x - 104, up, 208, 5), box(x - 92, up + 5, 184, 4));
  to.add(AT.body + 0.1, "stone1", ...[0, 1, 2, 3].map((i) => box(x - 40, up + 1 + i * 2.2, 80, 0.9)));
  to.add(AT.body + 0.1, light.isLit ? "lamp" : "rose1", box(x - 82, up + 9, 164, 38));
  slab(to, AT.lit, "stone", { x: x - 86, up: up + 46, wide: 172, tall: 9, dark: 0.08 });
  for (const i of times(10, (k) => k))
    slab(to, AT.lit, "stone", { x: x - 84 + i * 17.8, up: up + 9, wide: 8, tall: 37 });
  slab(to, AT.lit + 0.2, "stone", { x: x - 60, up: up + 55, wide: 120, tall: 12, dark: 0.1 });
  for (const dx of [-132, 116]) {
    slab(to, AT.lit, "stone", { x: x + dx, up: up - 2, wide: 16, tall: 20 });
    to.add(AT.lit + 0.2, "dome1", spire(x + dx + 8, up + 18, 19, 9));
  }
  to.add(AT.lit, "iron", box(x - 112, up, 1.2, 62));
  to.add(AT.lit, "roof", box(x - 111, up + 50, 17, 11));
}
function kocatepe(to, x, { isLit }) {
  const up = 16;
  to.add(AT.hill, "isle2", ridge(x - 130, x + 130, (at) => mound(at, { from: x - 130, to: x + 130, tall: 20 }), 20));
  for (const dx of [-38, 38])
    minaret(to, { x: x + dx, tall: 96, layer: AT.back, galleries: 3 }, up);
  wall(to, { x, up, wide: 116, tall: 21, windows: 14 }, isLit);
  wall(to, { x, up: up + 21, wide: 82, tall: 13, windows: 10 }, isLit);
  wall(to, { x, up: up + 34, wide: 48, tall: 9, windows: 8 }, isLit);
  for (const dx of [-47, 47])
    cupola(to, x + dx, up + 21, 8, 8);
  for (const dx of [-28, 28])
    cupola(to, x + dx, up + 33, 13, 12);
  cupola(to, x, up + 43, 23, 21, AT.lit);
  for (const dx of [-62, 62])
    minaret(to, { x: x + dx, tall: 104, galleries: 3 }, up);
}
const ATAKULE = { x: 1400, tall: 168 };
function atakule(to, { isLit }) {
  const { x } = ATAKULE;
  slab(to, AT.body, "stone", { x: x - 6, up: 0, wide: 12, tall: 118 });
  to.add(AT.body + 0.2, "stone1", `M${x - 6}-100l-14-18h40l-14 18z`);
  to.add(AT.body + 0.3, "stone0", box(x - 24, 118, 48, 5), box(x - 20, 131, 40, 3));
  to.add(AT.body + 0.3, isLit ? "lamp" : "dome1", box(x - 21, 123, 42, 8));
  cupola(to, x, 134, 17, 17, AT.body + 0.4);
  to.add(AT.body + 0.4, "iron", box(x - 0.7, 150, 1.4, 20));
}
function ankara(to, light) {
  farHills(to, 64, 1.1);
  blocks(to, { from: 20, to: 268, tall: (x) => 44 + 12 * Math.sin(x / 50), seed: 1160, wide: [20, 32], stuffs: ["stone", "rose"] }, light);
  castle(to, light);
  blocks(to, { from: 622, to: 720, tall: () => 46, seed: 1170, wide: [20, 30], stuffs: ["stone", "rose"] }, light);
  anitkabir(to, 846, light);
  blocks(to, { from: 1010, to: 1086, tall: () => 50, seed: 1176, wide: [20, 30], stuffs: ["stone", "rose"] }, light);
  kocatepe(to, 1178, light);
  blocks(to, { from: 1270, to: 1384, tall: () => 62, seed: 1184, wide: [18, 28] }, light);
  atakule(to, light);
  blocks(to, { from: 1420, to: 2000, tall: (x) => 66 + 34 * Math.sin(x / 110) ** 2, seed: 1190, wide: [20, 34] }, light);
  blocks(to, { from: 2000, to: 3200, tall: (x) => 50 + 20 * Math.sin(x / 160) ** 2, seed: 1230, wide: [26, 48], stuffs: ["stone", "rose"] }, light);
  const poplars = times(26, (i) => 30 + i * 61 + rnd(i, 1240) * 22);
  to.add(AT.front, "pine1", ...poplars.map((x, i) => poplar(x, 30 + rnd(i, 1241) * 14)));
  to.add(AT.front + 0.1, "pine0", ...poplars.map((x, i) => poplar(x - 1.6, 25 + rnd(i, 1241) * 12, 2.4)));
  bank(to, { from: 0, to: 3200, seed: 1250 });
}
const poplar = (x, tall, half = 4.6) => `M${n1(x)} ${n1(-tall)}q${n1(half * 1.5)} ${n1(tall * 0.5)} ${n1(half * 0.6)} ${n1(tall)}h${n1(-half * 1.2)}q${n1(-half * 0.9)} ${n1(-tall * 0.5)} ${n1(half * 0.6)} ${n1(-tall)}z`;
const kadifekale = (x) => mound(x, { from: 320, to: 980, tall: 84, soft: 0.75 });
const varyant = (x) => mound(x, { from: 1010, to: 1640, tall: 62, soft: 0.7 });
const CLOCK = { x: 968, tall: 112 };
function clockTower(to, { isLit }) {
  const { x } = CLOCK;
  const glass = isLit ? "lamp" : "rose1";
  to.add(AT.front, "stone1", box(x - 32, 4, 64, 4), box(x - 27, 8, 54, 3));
  for (const dx of [-21, 21]) {
    slab(to, AT.front + 0.1, "stone", { x: x + dx - 7, up: 11, wide: 14, tall: 17 });
    to.add(AT.front + 0.3, glass, arch(x + dx - 3.4, 11, 6.8, 13));
    cupola(to, x + dx, 28, 7, 9, AT.front + 0.2);
  }
  slab(to, AT.front + 0.3, "stone", { x: x - 13, up: 11, wide: 26, tall: 30 });
  to.add(AT.front + 0.5, glass, arch(x - 6, 11, 12, 24));
  to.add(AT.front + 0.3, "stone0", box(x - 15, 41, 30, 3));
  slab(to, AT.front + 0.3, "stone", { x: x - 9.5, up: 44, wide: 19, tall: 24 });
  to.add(AT.front + 0.5, "lamp", disc(x - 1, 57, 5.6));
  to.draw(AT.front + 0.6, "iron", { wide: 1 }, `M${x - 1}-57v-3.6M${x - 1}-57l2.6 1.4`);
  to.add(AT.front + 0.3, "stone0", box(x - 12, 68, 24, 3));
  slab(to, AT.front + 0.3, "stone", { x: x - 7, up: 71, wide: 14, tall: 15 });
  to.add(AT.front + 0.5, glass, ...[-5, 1].map((dx) => arch(x + dx, 73, 3.6, 10)));
  to.add(AT.front + 0.3, "stone0", box(x - 9, 86, 18, 2.4));
  cupola(to, x, 88, 6.4, 13, AT.front + 0.4);
  to.add(AT.front + 0.4, "iron", box(x - 0.6, 101, 1.2, 9));
}
function asansor(to, x, light) {
  slab(to, AT.body, "rose", { x: x - 11, up: 6, wide: 22, tall: 78 });
  to.add(AT.body + 0.2, light.isLit ? "lamp" : "dome1", ...[0, 1, 2].flatMap((i) => [-7, 1].map((dx) => arch(x + dx, 18 + i * 20, 5, 12))));
  slab(to, AT.body + 0.1, "rose", { x: x + 11, up: 72, wide: 62, tall: 9, dark: 0 });
  to.add(AT.body, "rose1", ...[28, 50].map((dx) => box(x + dx, 34, 4, 38)));
  slab(to, AT.body + 0.2, "stone", { x: x - 14, up: 84, wide: 28, tall: 10 });
  to.add(AT.body + 0.4, "roof", spire(x, 94, 32, 11));
}
function izmir(to, light) {
  farHills(to, 104, 2.7);
  for (const [x, wide, tall] of [[96, 26, 118], [132, 24, 148], [166, 24, 148], [212, 30, 100], [256, 28, 86]])
    block(to, { x, up: 0, wide, tall, seed: 1300 + x, stuff: "dome", layer: AT.back - 0.5 }, light);
  to.add(AT.hill, "isle2", ridge(320, 980, kadifekale));
  for (const [i, share] of [0.84, 0.6, 0.38].entries())
    street(to, { from: 352 - i * 4, to: 950, up: (x) => kadifekale(x) * share, wide: [13, 21], tall: [10, 16], seed: 1310 + i * 60, gap: 2, isRose: false }, light);
  const rampart = (up) => times(13, (i) => `${i === 0 ? "M" : "L"}${562 + i * 15} ${n1(-kadifekale(562 + i * 15) - up)}`).join("");
  to.draw(AT.body, "rose1", { wide: 13 }, rampart(6));
  to.draw(AT.body + 0.05, "rose0", { wide: 2.4 }, rampart(12));
  for (const x of [566, 612, 656, 700, 736])
    slab(to, AT.body + 0.1, "rose", { x: x - 6, up: kadifekale(x) + 2, wide: 12, tall: 20 });
  to.add(AT.body + 0.2, "pine0", ...times(14, (i) => disc(566 + i * 13, kadifekale(566 + i * 13) - 3, 6)));
  for (let x = 24, i = 0;x < 900; i += 1) {
    const wide = Math.round(24 + rnd(i, 1560) * 16);
    const tall = Math.round(38 + rnd(i, 1561) * 12);
    slab(to, AT.lit, "stone", { x, up: 4, wide, tall, dark: 0.2 });
    panes(to, AT.lit + 0.2, { x, up: 4, wide, tall, seed: 1562 + i }, light);
    to.draw(AT.lit + 0.2, "stone1", { wide: 0.9 }, ...times(Math.floor(tall / 6) - 1, (k) => line$2(x + 1, 9.4 + k * 6, x + wide - 1, 9.4 + k * 6)));
    x += wide + 1;
  }
  to.add(AT.hill, "isle2", ridge(1010, 1640, varyant));
  for (const [i, share] of [0.8, 0.5, 0.16].entries())
    street(to, { from: 1040 - i * 6, to: 1610, up: (x) => varyant(x) * share, wide: [14, 22], tall: [12, 20], seed: 1700 + i * 60, gap: 2, isRose: false }, light);
  asansor(to, 1196, light);
  clockTower(to, light);
  blocks(to, { from: 1620, to: 3200, tall: (x) => 46 + 18 * Math.sin(x / 120) ** 2, seed: 1900, wide: [24, 42], stuffs: ["stone", "stone", "rose"] }, light);
  to.add(AT.front + 0.4, "stone1", box(0, 0, 3200, 5));
  palmRow(to, [...times(15, (i) => 52 + i * 58), 912, 1024, ...times(18, (i) => 1068 + i * 62)]);
}
function palmRow(to, xs) {
  to.draw(AT.front + 0.5, "wood", { wide: 1.8 }, ...xs.map((x) => `M${x}-5v-19`));
  to.draw(AT.front + 0.6, "pine0", { wide: 2.4 }, ...xs.map((x) => `M${x}-24q-6-6-11 1M${x}-24q-3-9-8-8M${x}-24q3-9 8-8M${x}-24q6-6 11 1`));
}

const OLD = { from: 40, to: 940 };
const GALATA = { from: 1052, to: 1322, tower: 1176 };
const BRIDGE = { from: 1300, near: 1392, far: 1846, to: 1990, deck: 60, tall: 150 };
function blueMosque(to, x, up, isLit) {
  for (const [dx, tall] of [[-34, 92], [34, 92]])
    minaret(to, { x: x + dx, tall, layer: AT.back }, up);
  wall(to, { x, up, wide: 132, tall: 20, windows: 17 }, isLit);
  wall(to, { x, up: up + 20, wide: 92, tall: 13, windows: 11 }, isLit);
  wall(to, { x, up: up + 33, wide: 52, tall: 12, windows: 9 }, isLit);
  for (const dx of [-54, -42, 42, 54])
    cupola(to, x + dx, up + 20, 6, 6);
  for (const dx of [-32, 32])
    cupola(to, x + dx, up + 32, 14, 13);
  for (const dx of [-29, 29])
    cupola(to, x + dx, up + 45, 4, 6, AT.lit);
  cupola(to, x, up + 45, 26, 23, AT.lit);
  for (const [dx, tall] of [[-88, 76], [-64, 98], [64, 98], [88, 76]])
    minaret(to, { x: x + dx, tall, galleries: tall > 80 ? 3 : 2 }, up);
}
function ayasofya(to, x, up, isLit) {
  wall(to, { x, up, wide: 124, tall: 24, windows: 13, isRose: true }, isLit);
  wall(to, { x, up: up + 24, wide: 84, tall: 16, windows: 8, isRose: true }, isLit);
  for (const dx of [-47, 47])
    cupola(to, x + dx, up + 24, 11, 9);
  for (const dx of [-36, 36]) {
    to.add(AT.lit, "rose0", box(x + dx - 7, up, 14, 44));
    to.add(AT.lit + 0.1, "rose1", box(x + dx + 2, up, 5, 44));
  }
  to.add(AT.body, "rose0", box(x - 30, up + 40, 60, 9));
  to.add(AT.lit, isLit ? "lamp" : "dome1", ...times(13, (i) => box(x - 27 + i * 4.3, up + 42, 1.8, 5)));
  cupola(to, x, up + 49, 31, 21, AT.lit);
  for (const [dx, tall] of [[-76, 78], [-60, 84], [60, 84], [76, 78]])
    minaret(to, { x: x + dx, tall, wide: 5.6, galleries: 1 }, up);
}
function palace(to, x, up, isLit) {
  for (const [dx, wide, tall] of [[-62, 40, 11], [-18, 38, 14], [30, 48, 11]]) {
    wall(to, { x: x + dx, up, wide, tall, windows: Math.round(wide / 7) }, isLit);
    to.add(AT.roof, "dome1", `M${n1(x + dx - wide / 2 - 2)} ${n1(-up - tall)}l5-6h${n1(wide - 6)}l5 6z`);
  }
  to.add(AT.roof, "stone1", ...times(7, (i) => box(x - 44 + i * 8, up + 16, 2.4, 9)));
  to.add(AT.lit, "stone0", box(x + 2, up, 13, 42));
  to.add(AT.lit + 0.1, "stone1", box(x + 10, up, 5, 42));
  to.add(AT.lit + 0.1, isLit ? "lamp" : "dome1", ...[4.5, 8.5, 12].map((dx) => box(x + dx, up + 32, 1.8, 7)));
  to.add(AT.lit + 0.1, "dome1", spire(x + 8.5, up + 42, 16, 24));
}
function farMosque(to, x, size) {
  const up = 26 * size;
  to.add(AT.haze, "isle0", `M${n1(x - 150 * size)} 0q${n1(70 * size)} ${n1(-up * 1.2)} ${n1(150 * size)} ${n1(-up * 1.1)}t${n1(150 * size)} ${n1(up * 1.1)}z`);
  to.add(AT.haze, "isle0", box(x - 30 * size, up * 0.9, 60 * size, 16 * size), box(x - 18 * size, up * 0.9, 36 * size, 27 * size), dome(x, up * 0.9 + 26 * size, 18 * size, 17 * size));
  to.add(AT.haze, "isle0", ...[-44, -32, 32, 44].flatMap((dx) => [box(x + dx * size - 1, up * 0.8, 2, 58 * size), spire(x + dx * size, up * 0.8 + 58 * size, 3, 8 * size)]));
}
const ridgeAt = (x) => {
  const t = (x - OLD.from) / (OLD.to - OLD.from);
  const ends = Math.min(1, t / 0.16) * Math.min(1, (1 - t) / 0.09);
  return Math.max(0, ends) ** 0.6 * (24 + 5 * Math.sin(x / 71) + 3 * Math.sin(x / 29));
};
function oldCity(to, light) {
  const { isLit } = light;
  to.add(AT.hill, "isle2", ridge(OLD.from, OLD.to, ridgeAt));
  const gardens = times(74, (i) => ({ x: OLD.from + 24 + i * 11.2, up: ridgeAt(OLD.from + 24 + i * 11.2) + rnd(i, 53) * 3, r: rnd(i, 54) }));
  to.rounds(AT.trees, "pine1", ...gardens.map(({ x, up, r }) => ({ x, up: up - 2, r: 5 + r * 4 })));
  to.rounds(AT.trees + 0.1, "pine0", ...gardens.map(({ x, up, r }) => ({ x: x - 2, up: up + 1, r: 3 + r * 3 })));
  for (const [from, to_] of [[96, 418], [616, 628], [786, 800]])
    for (let x = from, i = from;x < to_; i += 1) {
      const wide = 9 + rnd(i, 55) * 9;
      house(to, { x, up: ridgeAt(x) * (0.45 + rnd(i, 56) * 0.4), wide, tall: 8 + rnd(i, 57) * 8, seed: i }, light);
      x += wide + 1 + rnd(i, 58) * 5;
    }
  blueMosque(to, 520, 20, isLit);
  ayasofya(to, 706, 21, isLit);
  palace(to, 862, 24, isLit);
  to.add(AT.front, "stone1", box(OLD.from + 20, 0, OLD.to - OLD.from - 44, 5.5), ...times(13, (i) => box(OLD.from + 40 + i * 64, 0, 9, 10)));
}
const hillAt = (x) => {
  const t = (x - GALATA.from) / (GALATA.to - GALATA.from);
  return 44 * Math.sin(Math.PI * Math.max(0, Math.min(1, t))) ** 0.8;
};
function galata(to, light) {
  const { isLit } = light;
  to.add(AT.hill, "isle2", ridge(GALATA.from, GALATA.to, hillAt));
  for (const [row, share] of [0.86, 0.5, 0.06].entries())
    for (let x = GALATA.from + 8 + row * 2, i = row * 40;x < GALATA.to - 14; i += 1) {
      const wide = 10 + rnd(i, 61) * 8;
      const tall = 13 + rnd(i, 62) * 11;
      if (rnd(i, 63) > 0.1)
        house(to, { x, up: hillAt(x + wide / 2) * share, wide, tall, seed: 200 + i }, light);
      else
        to.add(AT.back + 0.3, "pine0", disc(x + wide / 2, hillAt(x) * share + 6, 7));
      x += wide + 0.5;
    }
  const [x, up] = [GALATA.tower, hillAt(GALATA.tower) - 4];
  to.add(AT.body, "stone0", `M${x - 14} ${n1(-up)}l1.6-62h24.8l1.6 62z`, box(x - 15.5, up + 62, 31, 4), box(x - 11, up + 66, 22, 15), box(x - 13, up + 81, 26, 3));
  to.add(AT.shade, "stone1", `M${x + 4} ${n1(-up)}v-62h8.4l1.6 62z`, box(x + 4, up + 62, 11.5, 4), box(x + 4, up + 66, 7, 15), box(x + 4, up + 81, 9, 3));
  to.add(AT.roof, "dome1", spire(x, up + 84, 29, 33), box(x - 0.6, up + 116, 1.2, 8));
  to.add(AT.roof + 0.1, "dome0", `M${x - 14.5} ${n1(-up - 84)}l14.5-33 1 33z`);
  to.add(AT.lit, isLit ? "lamp" : "dome1", ...times(5, (i) => `M${n1(x - 9.4 + i * 4.3)} ${n1(-up - 68)}v-7a1 1 0 0 1 2.2 0v7z`), ...[16, 30, 44].flatMap((h) => [box(x - 7, up + h, 2.2, 4.5), box(x + 1, up + h + 4, 2.2, 4.5)]));
}
function bridge(to, light) {
  const { from, near, far, to: end, deck, tall } = BRIDGE;
  const side = (x) => Math.min(1, Math.max(0, (x - 1900) / 260)) ** 0.8 * (64 + 14 * Math.sin(x / 190) + 6 * Math.sin(x / 67));
  to.add(AT.haze, "isle0", `M1010 0q160-40 330-34t300-10 330 12 420-8 800 6V0z`);
  to.add(AT.hill, "isle2", ridge(1900, 3200, side));
  to.rounds(AT.trees, "pine1", ...times(70, (i) => ({ x: 1960 + i * 18, up: side(1960 + i * 18) * (0.3 + rnd(i, 64) * 0.7), r: 6 + rnd(i, 65) * 6 })));
  times(44, (i) => house(to, { x: 1980 + i * 27, up: side(1980 + i * 27) * (0.1 + rnd(i, 66) * 0.6), wide: 12 + rnd(i, 67) * 8, tall: 11 + rnd(i, 68) * 8, seed: 400 + i }, light));
  hungDeck(to, { from, near, far, to: end, deck, tall, ink: "stone1", cable: "stone0" }, light);
  to.add(AT.back, "stone1", ...[1322, 1370, 1880, 1912].map((x) => box(x, 0, 4, deck - 2)));
  for (const x of [near, far]) {
    to.add(AT.back + 0.1, "stone0", box(x - 5, 0, 4, tall), box(x + 3, 0, 4, tall), ...[30, 92, 128].map((up) => box(x - 5, up, 12, 3.5)));
    to.add(AT.back + 0.2, "stone1", box(x + 5, 0, 2, tall));
  }
}
function ortakoy(to, isLit) {
  const x = 1346;
  to.add(AT.front, "stone0", box(x - 30, 0, 60, 4), box(x - 16, 4, 32, 30));
  to.add(AT.front + 0.1, "stone1", box(x + 7, 4, 9, 30), box(x + 16, 0, 14, 4));
  to.add(AT.front + 0.2, isLit ? "lamp" : "dome1", ...[-12, -5, 2].flatMap((dx) => [`M${x + dx} -8v-9a2 2 0 0 1 4 0v9z`, `M${x + dx} -22v-6a2 2 0 0 1 4 0v6z`]));
  cupola(to, x, 34, 14, 14, AT.front + 0.3);
  for (const dx of [-22, 22])
    minaret(to, { x: x + dx, tall: 56, wide: 3, galleries: 1 }, 4);
}
function istanbul(to, light) {
  farMosque(to, 1012, 0.9);
  oldCity(to, light);
  galata(to, light);
  bridge(to, light);
  ortakoy(to, light.isLit);
}
const MAIDEN = { x: 1004, down: 44 };
const MAIDEN_LAMP = { x: MAIDEN.x + 15, up: -MAIDEN.down + 78 };
function maidenTower(sky, isLit) {
  const to = sheet();
  const glass = isLit ? "lamp" : "dome1";
  const roof = isWhite(sky) ? "sand1" : "roof";
  to.add(0, "sea2", oval(0, -5, 86, 6));
  to.add(1, "belly", `M-74 4q10-12 26-11h96q18 0 26 11z`);
  to.add(2, "house", box(-58, 4, 112, 11), box(-46, 15, 50, 21), box(36, 15, 14, 13));
  to.add(3, "stone1", box(-58, 4, 112, 3), box(-8, 15, 12, 21), box(45, 15, 5, 13));
  to.add(3, roof, "M-50-36l9-9h37l9 9z", "M33-28l10-8 10 8z");
  to.add(4, glass, ...[-41, -31, -21].map((x) => `M${x}-20v-8a2 2 0 0 1 4 0v8z`));
  to.add(5, "house", box(2, 15, 26, 52), box(-1, 67, 32, 4), box(5, 71, 20, 14), box(3, 85, 24, 2.5));
  to.add(6, "stone1", box(18, 15, 10, 52), box(20, 67, 11, 4), box(18, 71, 7, 14));
  to.add(7, glass, ...[24, 42].map((up) => `M12-${up}v-7a2 2 0 0 1 4 0v7z`), ...[7.5, 13, 18.5].map((x) => box(x, 73, 3.6, 9)));
  to.add(7, "dome1", `M4-87.5q2-12 11-15 9 3 11 15z`);
  to.add(8, "dome0", `M4-87.5q2-12 11-15-1 8-3 15z`);
  to.add(8, "iron", box(14.3, 102, 1.4, 21));
  to.add(9, "roof", "M15.7-123h14v9h-14z");
  return `<g transform="translate(${MAIDEN.x},${-SEA + MAIDEN.down})">${to.svg()}<path class="s-foam" fill="none" stroke-width="1.6" stroke-linecap="round" opacity=".7" d="M-82 2h26m12 3h40m14-2h34m8-2h20"/></g>`;
}
const FERRY = { seconds: 420, late: 190, down: 15 };
function barge(to, pane) {
  to.add(0, "iron", "M-72 4h140l12-12h-156z");
  to.add(1, "house", "M-76-7h158l3-5h-164z", box(-60, 25, 118, 2.4));
  to.add(2, pane, box(-58, 12, 114, 13));
  to.add(3, "stone1", ...times(13, (i) => box(-59 + i * 9.5, 12, 1.4, 13)), box(-60, 25, 118, 0.9));
  to.add(4, "house", box(60, 12, 12, 17), box(58, 29, 16, 2));
  to.add(5, pane, box(63, 20, 8, 6));
  to.add(5, "iron", box(-70, 12, 1, 15));
  to.add(5, "roof", "M-69-27h9v6h-9z");
}
function ferry(sky, seconds, kind = "ferry") {
  if (sky.weather === "storm" || sky.weather === "fog" && sky.phase === "night")
    return "";
  const to = sheet();
  const isLit = isLampLit(sky);
  const pane = isLit ? "lamp" : "sea2";
  const way = (inner) => `<g class="b-ferry" style="animation-delay:-${(seconds + FERRY.late) % FERRY.seconds}s"><g transform="translate(0,${-SEA + FERRY.down}) scale(.82)">${inner}<path class="s-foam" fill="none" stroke-width="1.8" stroke-linecap="round" opacity=".7" d="M-122 5h44m-28-4h36m150 4h18"/></g></g>`;
  if (kind === "barge") {
    barge(to, pane);
    return way(`<g class="b-bob">${to.svg()}</g>`);
  }
  const hull = kind === "orange" ? "roof" : "house";
  to.add(0, "iron", "M-60 4h116l6-11h-126z");
  to.add(1, hull, "M-64-7h132l4-6h-138z", box(-54, 13, 104, 11), box(-46, 26, 82, 10), box(16, 38, 15, 9));
  to.add(2, "stone1", box(-56, 24, 108, 2), box(-48, 36, 86, 2), box(14, 47, 19, 1.6));
  to.add(3, pane, ...times(16, (i) => box(-50 + i * 6.3, 16, 3.8, 5)), ...times(12, (i) => box(-42 + i * 6.3, 28.5, 3.8, 5)), box(18, 40.5, 11, 4));
  to.add(4, "lamp", box(-14, 38, 11, 15));
  to.add(5, "iron", box(-14.5, 51, 12, 5), box(24, 48, 1, 12), box(-40, 38, 1, 12));
  to.add(5, "roof", "M-39-50h8v5h-8z");
  const puffs = times(3, (i) => `<path class="b-smoke s-lit" fill="none" stroke-width="8" stroke-linecap="round" opacity="0" style="animation-delay:-${i * 2}s" d="M-9-60h0"/>`).join("");
  return way(`${puffs}<g class="b-bob">${to.svg()}</g>`);
}

function sides({ x, tall, half, seed }) {
  const side = (way, salt) => times(8, (i) => {
    const t = (i + 1) / 8;
    const jag = i === 7 ? 0 : (rnd(seed + i, salt) - 0.5) * 0.15;
    return [x + way * half * (t + jag * 0.5), Math.max(0, tall * ((1 - t) ** 1.18 + jag * (1 - t)))];
  });
  return { left: side(-1, 90), right: side(1, 91) };
}
const along = (points) => points.map(([x, up]) => `L${n1(x)} ${n1(-up)}`).join("");
function range(to, layer, peaks, inks) {
  peaks.forEach((peak, i) => {
    const at = layer + i * 0.01;
    const { left, right } = sides(peak);
    const top = `M${n1(peak.x)} ${n1(-peak.tall)}`;
    to.add(at, inks.lit, `${top}${along(left)}H${n1(peak.x + peak.half)}${along([...right].reverse())}z`);
    const spine = times(6, (k) => [peak.x + (k % 2 === 0 ? 0.13 : -0.05) * peak.half * (0.4 + k * 0.22), peak.tall * (1 - (k + 1) / 6.4)]);
    to.add(at + 0.003, inks.shade, `${top}${along(right)}L${n1(peak.x + peak.half * 0.24)} 0${along([...spine].reverse())}z`);
    if (inks.snow === undefined)
      return;
    const low = peak.tall * (1 - inks.snow);
    const over = (points) => points.filter(([, up]) => up > low);
    const [west, east] = [over(left), over(right)];
    const teeth = times(7, (k) => {
      const from = west.at(-1)?.[0] ?? peak.x - 8;
      const end = east.at(-1)?.[0] ?? peak.x + 8;
      return [end + (from - end) * (k + 0.5) / 7, low + (k % 2 === 0 ? -0.07 : 0.1) * peak.tall * (0.7 + rnd(peak.seed + k, 92))];
    });
    to.add(at + 0.005, "sail", `${top}${along(west)}${along([...teeth].reverse())}${along([...east].reverse())}z`);
    const mid = teeth[3]?.[1] ?? low;
    to.add(at + 0.006, "cloud", `${top}${along(east)}${along(teeth.slice(0, 3))}L${n1(peak.x + peak.half * 0.05)} ${n1(-mid)}L${n1(peak.x - peak.half * 0.02)} ${n1(-(peak.tall + mid) / 2)}z`);
  });
}
const fir = (x, up, tall) => {
  const w = tall * 0.2;
  return `M${n1(x)} ${n1(-up - tall)}l${n1(w * 0.62)} ${n1(tall * 0.38)}h${n1(-w * 0.26)}l${n1(w * 0.5)} ${n1(tall * 0.3)}h${n1(-w * 0.28)}l${n1(w * 0.52)} ${n1(tall * 0.32)}h${n1(-2.2 * w)}l${n1(w * 0.52)} ${n1(-tall * 0.32)}h${n1(-w * 0.28)}l${n1(w * 0.5)} ${n1(-tall * 0.3)}h${n1(-w * 0.26)}z`;
};
const firs = (to, { from, every, count, seed, high, tall }) => {
  const all = times(count, (i) => ({ x: from + i * every + (rnd(i, seed) - 0.5) * every, t: tall * (0.65 + rnd(i, seed + 1) * 0.6) })).map(({ x, t }) => ({ x, t, up: Math.max(0, high(x)) }));
  to.add(AT.trees + 0.3, "pine1", ...all.map(({ x, up, t }) => fir(x, up, t)));
  to.add(AT.trees + 0.4, "pine0", ...all.filter((_, i) => i % 2 === 0).map(({ x, up, t }) => `M${n1(x)} ${n1(-up - t)}l${n1(-t * 0.19)} ${n1(t * 0.94)}h${n1(t * 0.12)}z`));
};
function chalet(to, { x, up, wide, seed }, { isLit }) {
  const tall = wide * 0.5;
  to.add(AT.front, "stone0", box(x, up, wide, tall * 0.55));
  to.add(AT.front, "rose1", box(x, up + tall * 0.55, wide, tall * 0.5));
  to.add(AT.front + 0.1, "rose0", spire(x + wide / 2, up + tall, wide, wide * 0.34));
  to.draw(AT.front + 0.2, "roof", { wide: 3 }, `M${n1(x - 4)} ${n1(-up - tall + 2)}L${n1(x + wide / 2)} ${n1(-up - tall - wide * 0.36)}L${n1(x + wide + 4)} ${n1(-up - tall + 2)}`);
  to.add(AT.front + 0.2, isLit && rnd(seed, 93) > 0.25 ? "lamp" : "dome1", ...[0.2, 0.62].map((t) => box(x + wide * t, up + tall * 0.6, wide * 0.17, tall * 0.3)), box(x + wide * 0.4, up, wide * 0.18, tall * 0.42));
}
const CHAPEL = { x: 1020, up: 74 };
function church(to, { x, up }, { isLit }) {
  slab(to, AT.front, "stone", { x: x + 9, up, wide: 42, tall: 20, dark: 0 });
  to.add(AT.front + 0.1, "roof", `M${x + 5} ${-up - 20}l8-15h34l8 15z`);
  slab(to, AT.front + 0.2, "stone", { x: x - 9, up, wide: 18, tall: 44 });
  to.add(AT.front + 0.4, isLit ? "lamp" : "dome1", arch(x - 4, up + 29, 7, 11), ...[17, 28, 39].map((dx) => arch(x + dx, up + 5, 5, 10)));
  to.add(AT.front + 0.3, "dome1", `M${x - 11} ${-up - 44}h22l-7-9-4-31-4 31z`);
  to.add(AT.front + 0.4, "dome0", `M${x - 11} ${-up - 44}h10l1-40-4 31z`);
}
function mountains(to, light, sky) {
  const isCold = sky.season === "winter" || isWhite(sky);
  const snow = isCold ? 0.72 : sky.season === "summer" ? 0.22 : 0.4;
  range(to, AT.haze, times(9, (i) => ({ x: 60 + i * 392 + rnd(i, 94) * 120, tall: 130 + rnd(i, 95) * 60, half: 300, seed: i * 9 })), { lit: "belly", shade: "isle1", snow: snow * 0.8 });
  range(to, AT.hill, [[250, 168, 300], [660, 226, 340], [1180, 176, 320], [1560, 236, 360], [2080, 190, 340], [2520, 230, 360], [3000, 180, 330]].map(([x = 0, tall = 0, half = 0], i) => ({ x, tall, half, seed: 100 + i * 9 })), { lit: "dome1", shade: "bird", snow });
  const foot = (x) => 22 + 15 * Math.sin(x / 190 + 1) + 8 * Math.sin(x / 71);
  to.add(AT.trees, "isle2", `M0 0${times(81, (i) => `L${i * 40} ${n1(-foot(i * 40))}`).join("")}V0z`);
  firs(to, { from: 10, every: 22, count: 146, seed: 96, high: (x) => foot(x) - 6, tall: 36 });
  const field = (x) => mound(x, { from: 830, to: 1390, tall: 24, soft: 0.6 });
  to.add(AT.back, "lit2", `M830 0${times(15, (i) => `L${830 + i * 40} ${n1(-field(830 + i * 40))}`).join("")}V0z`);
  church(to, { x: CHAPEL.x, up: 13 }, light);
  for (const [i, [x, up, wide]] of [[884, 5, 30], [928, 9, 26], [968, 4, 28], [1086, 12, 30], [1128, 5, 34], [1176, 9, 28], [1222, 4, 32], [1270, 7, 26], [1316, 3, 30]].entries())
    chalet(to, { x, up, wide, seed: i }, light);
  to.add(AT.front + 0.5, "wood", box(1040, 2, 66, 2.4), ...[1044, 1062, 1080, 1100].map((x) => box(x, 0, 1.8, 4)));
}
const LANDING = { x: 1030, up: 62 };
function plain(to, light, sky) {
  const roll = (k) => (x) => [74, 58, 15][k] * (0.72 + 0.28 * Math.sin(x / [330, 260, 210][k] + k * 2.2)) + 3 * Math.sin(x / 90 + k);
  const line = (high) => `M0 0${times(81, (i) => `L${i * 40} ${n1(-high(i * 40))}`).join("")}V0z`;
  to.add(AT.haze, "isle0", line((x) => roll(0)(x) + 22));
  to.add(AT.haze + 0.1, "isle1", line(roll(0)));
  to.add(AT.hill, "isle2", line(roll(1)));
  const field = (from, wide, high) => `M${from} ${n1(-high(from) * 0.42)}L${from + wide * 0.16} ${n1(-high(from + wide * 0.16) + 1)}${times(4, (i) => `L${n1(from + wide * (0.16 + (i + 1) * 0.16))} ${n1(-high(from + wide * (0.16 + (i + 1) * 0.16)) + 1)}`).join("")}L${from + wide} ${n1(-high(from + wide) * 0.42)}z`;
  const inks = isWhite(sky) ? ["sand1", "lit2"] : sky.season === "summer" ? ["lamp", "lit2", "leaf0"] : sky.season === "autumn" ? ["leaf0", "sand2", "roof"] : ["lit2", "leaf1", "leaf0"];
  times(22, (i) => to.add(AT.hill + 0.1 + i % 2 * 0.1, inks[i % inks.length] ?? "lit2", field(i * 148 + rnd(i, 1400) * 40, 128 + rnd(i, 1401) * 40, roll(1))));
  for (const [x, size] of [[560, 1], [660, 0.86], [742, 0.94], [1480, 1], [1590, 0.88], [1676, 0.96], [2360, 1], [2470, 0.9]]) {
    const up = roll(0)(x) - 4;
    const hub = up + 92 * size;
    to.add(AT.hill - 0.5, "stone0", `M${n1(x - 2)} ${n1(-up)}l1.2 ${n1(-92 * size)}h1.6l1.2 ${n1(92 * size)}z`, disc(x, hub, 2.4));
    to.draw(AT.hill - 0.4, "stone0", { wide: 2.2 }, ...[0.3, 0.3 + 2.0944, 0.3 + 4.1888].map((turn) => `M${x} ${n1(-hub)}L${n1(x + Math.sin(turn + x) * 40 * size)} ${n1(-hub - Math.cos(turn + x) * 40 * size)}`));
  }
  to.add(AT.trees - 0.1, "isle2", line((x) => roll(2)(x) * 0.7));
  trees(to, { from: 10, every: 31, count: 104, seed: 1410, high: (x) => roll(2)(x) * 0.55, size: 9 });
  const rows = [[120, 9], [430, 8], [880, 7], [1230, 11], [1720, 9], [2140, 10], [2620, 9]];
  to.add(AT.back, "pine1", ...rows.flatMap(([x, count], k) => times(count, (i) => poplar(x + i * 13, 40 + rnd(i, 1420 + k) * 22, 5))));
  to.add(AT.back + 0.1, "pine0", ...rows.flatMap(([x, count], k) => times(count, (i) => poplar(x + i * 13 - 1.8, 35 + rnd(i, 1420 + k) * 20, 2.6))));
  for (const [x, seed] of [[330, 1], [704, 2], [1096, 3], [1500, 4], [1950, 5], [2460, 6]])
    farm(to, x, seed, light);
  to.add(AT.front + 0.5, "wood", box(972, 3, 74, 3), ...[976, 994, 1012, 1040].map((x) => box(x, 0, 2, 5)), box(1028, 4, 4, 56));
  to.add(AT.front + 0.6, "roof", spire(1030, 68, 13, 7));
  to.add(AT.front + 0.6, light.isLit ? "lamp" : "sky3", box(1025.5, 59, 9, 9));
}
function farm(to, x, seed, { isLit }) {
  const up = 5;
  to.add(AT.front, "rose0", `M${x} ${-up}v-20l8-11 15-6 15 6 8 11v20z`);
  to.add(AT.front + 0.1, "rose1", `M${x + 30} ${-up}v-35l8 4 8 11v20z`);
  to.draw(AT.front + 0.2, "dome1", { wide: 2.4 }, `M${x - 2} ${-up - 19}l9-13 16-6.4 16 6.4 9 13`);
  to.add(AT.front + 0.2, "stone0", box(x + 15, up, 14, 15));
  for (const k of times(1 + seed % 2, (i) => i)) {
    slab(to, AT.front, "dome", { x: x + 54 + k * 15, up, wide: 12, tall: 34 - k * 7 });
    to.add(AT.front + 0.2, "dome0", `M${x + 54 + k * 15} ${-up - 34 + k * 7}a6 5 0 0 1 12 0z`);
  }
  slab(to, AT.front, "stone", { x: x - 48, up, wide: 32, tall: 14 });
  to.add(AT.front + 0.1, "roof", `M${x - 52} ${-up - 14}l7-11h26l7 11z`);
  to.add(AT.front + 0.2, isLit ? "lamp" : "dome1", ...[-43, -34, -25].map((dx) => box(x + dx, up + 5, 4, 5)));
}
const WATCH = { x: 1086, up: 98 };
function desert(to, light) {
  const dune = (layer, { x, half, tall }, inks) => {
    to.add(layer, inks[0], `M${x - half} 0Q${n1(x - half * 0.42)} ${n1(-tall * 0.28)} ${x} ${n1(-tall)}Q${n1(x + half * 0.4)} ${n1(-tall * 0.42)} ${n1(x + half)} 0z`);
    to.add(layer + 0.02, inks[1], `M${x} ${n1(-tall)}Q${n1(x + half * 0.4)} ${n1(-tall * 0.42)} ${n1(x + half)} 0H${n1(x + half * 0.16)}q${n1(-half * 0.02)} ${n1(-tall * 0.34)} ${n1(-half * 0.14)} ${n1(-tall * 0.52)}t${n1(-half * 0.02)} ${n1(-tall * 0.48)}z`);
  };
  times(8, (i) => dune(AT.hill + i * 0.05, { x: 120 + i * 430, half: 330, tall: 70 + rnd(i, 1500) * 26 }, ["sand1", "sand2"]));
  times(8, (i) => dune(AT.trees + i * 0.05, { x: -40 + i * 440 + rnd(i, 1502) * 60, half: 310, tall: 46 + rnd(i, 1501) * 22 }, ["sand0", "wood"]));
  dune(AT.trees + 0.42, TREK, ["sand0", "wood"]);
  caravan(to);
  town(to, light);
  const palms = [770, 806, 838, 1214, 1250, 1284, 1330, 240, 276, 520, 1560, 1600, 1920, 2200, 2240, 2700].map((x, i) => ({ x, tall: 42 + rnd(i, 1510) * 24, lean: (rnd(i, 1511) - 0.5) * 16 }));
  to.draw(AT.front + 0.5, "wood", { wide: 2.8 }, ...palms.map(({ x, tall, lean }) => `M${x}-2q${n1(lean * 0.2)} ${n1(-tall * 0.6)} ${n1(lean)} ${n1(-tall)}`));
  const crown = ({ x, tall, lean }, k) => `M${n1(x + lean)} ${n1(-tall - 2)}${[[-17, 7], [-15, -3], [-8, -11], [8, -11], [15, -3], [17, 7]].filter((_, i) => (i < 3 ? 0 : 1) === k).map(([dx = 0, dy = 0]) => `q${n1(dx * 0.6)} ${n1(dy - 7)} ${dx} ${dy}m${-dx} ${-dy}`).join("")}`;
  to.draw(AT.front + 0.6, "pine0", { wide: 3 }, ...palms.map((palm) => crown(palm, 0)));
  to.draw(AT.front + 0.6, "pine1", { wide: 3 }, ...palms.map((palm) => crown(palm, 1)));
  to.add(AT.front + 0.4, "pine0", ...times(60, (i) => `M${n1(i * 52 + rnd(i, 1520) * 30)} 0l-3-9 4 5 1-9 2 8 4-6-2 11z`));
  to.add(AT.front + 0.3, "sand1", `M0 0V-5q400-5 800-1t800-2 800 2 800-1V0z`);
}
const TREK = { x: 742, half: 330, tall: 96 };
function caravan(to) {
  const at = (t) => {
    const { x, half, tall } = TREK;
    const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
    return [a * (x - half) + b * (x - half * 0.42) + c * x, b * tall * 0.28 + c * tall];
  };
  const camel = ([x, up]) => `M${n1(x)} ${n1(-up + 1)}v-9l-2-3q1-4 5-4 2-5 5-4 3 0 4 4h3q3 0 4-4l1-5 5-1 1 2-3 1q0 8-5 11l-1 2v10h-1.6v-9h-8v9h-1.6v-9l-2 9z`;
  const [x, up] = at(0.92);
  to.add(AT.trees + 0.45, "wood", ...[0.44, 0.56, 0.68, 0.8].map((t) => camel(at(t))), `M${n1(x)} ${n1(-up + 1)}v-9q-1-4 2-4t2 4v9z`, disc(x + 2, up + 13, 2));
}
function town(to, { isLit }) {
  const glass = isLit ? "lamp" : "rose1";
  const clay = (x, up, wide, tall, layer = AT.front) => {
    slab(to, layer, "rose", { x, up, wide, tall, dark: 0.28 });
    to.add(layer + 0.2, glass, ...times(Math.max(1, Math.floor(wide / 15)), (i) => arch(x + 5 + i * 14, up + tall * 0.42, 4, 8)));
    to.add(layer + 0.2, "wood", ...times(Math.floor(wide / 8), (i) => box(x + 3 + i * 8, up + tall - 5, 1.6, 1.6)));
  };
  for (const [x, wide, tall] of [[866, 44, 38], [930, 52, 50], [1000, 46, 44], [1116, 50, 40], [1174, 34, 34]])
    clay(x, 3, wide, tall, AT.body);
  for (const [x, wide, tall] of [[846, 40, 22], [892, 46, 26], [944, 38, 20], [988, 56, 28], [1052, 30, 20], [1104, 44, 24], [1154, 50, 20]])
    clay(x, 3, wide, tall);
  to.add(AT.body + 0.3, "stone0", `M944-53a14 15 0 0 1 28 0z`);
  to.add(AT.body + 0.4, "stone1", `M960-67q12 3 12 14h-9q1-8-3-14z`);
  slab(to, AT.front + 0.1, "rose", { x: WATCH.x - 9, up: 3, wide: 18, tall: 84, dark: 0.34 });
  to.add(AT.front + 0.3, glass, ...[24, 46, 66].map((up) => arch(WATCH.x - 3, up, 4, 9)));
  slab(to, AT.front + 0.2, "rose", { x: WATCH.x - 12, up: 87, wide: 24, tall: 4 });
  to.add(AT.front + 0.3, "rose0", ...[-12, -5, 2, 9].map((dx) => box(WATCH.x + dx, 91, 3.4, 5)));
}
const SKERRY = { x: 1030, down: 38 };
const SKERRY_LAMP = { x: SKERRY.x, up: -SKERRY.down + 92 };
function fjord(to, light, sky) {
  const snow = sky.season === "winter" || isWhite(sky) ? 0.78 : sky.season === "summer" ? 0.24 : 0.46;
  range(to, AT.haze, [[640, 150, 260], [960, 128, 240], [1180, 160, 260]].map(([x = 0, tall = 0, half = 0], i) => ({ x, tall, half, seed: 200 + i * 9 })), { lit: "belly", shade: "isle1", snow: snow * 0.8 });
  range(to, AT.hill, [[420, 216, 330], [1420, 228, 330], [2200, 200, 360], [2760, 230, 360]].map(([x = 0, tall = 0, half = 0], i) => ({ x, tall, half, seed: 240 + i * 9 })), { lit: "dome1", shade: "bird", snow });
  range(to, AT.hill + 0.2, [[110, 262, 300], [1700, 274, 330], [3060, 240, 320]].map(([x = 0, tall = 0, half = 0], i) => ({ x, tall, half, seed: 280 + i * 9 })), { lit: "lit2", shade: "isle2", snow: snow * 0.72 });
  to.draw(AT.hill + 0.3, "foam", { wide: 3, alpha: 0.8 }, "M1606-122q-5 30 2 52t-1 66");
  to.draw(AT.hill + 0.3, "foam", { wide: 1.4, alpha: 0.7 }, "M1612-116q-3 30 3 50t2 62", "M1594-3h26");
  firs(to, { from: 6, every: 19, count: 24, seed: 1600, high: (x) => mound(x, { from: -240, to: 470, tall: 26 }), tall: 30 });
  firs(to, { from: 1330, every: 19, count: 98, seed: 1604, high: (x) => 7 + 7 * Math.sin(x / 120), tall: 30 });
  to.add(AT.back, "isle2", `M300 0q40-16 120-15t160 6 140 9z`, `M1290 0q50-13 130-12h1780V0z`);
  for (const [i, [x, wide]] of [[332, 26], [370, 30], [412, 24], [450, 32], [494, 26], [534, 28], [1326, 28], [1366, 24], [1404, 32], [1450, 26], [1492, 30], [1538, 24], [1960, 30], [2010, 26], [2056, 30]].entries())
    cabin(to, x, wide, i, light);
}
function cabin(to, x, wide, seed, { isLit }) {
  const up = 7;
  const tall = 12 + rnd(seed, 1610) * 4;
  const wallInk = seed % 4 === 2 ? "lamp" : "roof";
  to.add(AT.front, "wood", ...[1, wide / 2, wide - 2.6].map((dx) => box(x + dx, 0, 1.6, up)), box(x - 3, up - 1.6, wide + 6, 1.8));
  to.add(AT.front, wallInk === "lamp" ? "stone0" : "roof", box(x, up, wide, tall));
  to.add(AT.front + 0.1, wallInk === "lamp" ? "stone1" : "rose1", box(x + wide * 0.72, up, wide * 0.28, tall));
  to.add(AT.front + 0.1, "dome1", `M${n1(x - 3)} ${n1(-up - tall)}l6-10h${n1(wide - 6)}l6 10z`);
  to.add(AT.front + 0.2, isLit && rnd(seed, 1611) > 0.2 ? "lamp" : "sail", ...times(Math.floor(wide / 9), (i) => box(x + 4 + i * 8, up + 4, 4, 5)));
}
function skerry(sky, isLit) {
  const to = sheet();
  to.add(0, "sea2", oval(0, -5, 78, 6));
  to.add(1, "belly", "M-66 4q8-10 20-10 10-8 24-7 12-5 28-2 16-1 24 6 18 1 30 13z");
  if (isWhite(sky))
    to.add(1.1, "sand1", "M-46-6q10-7 24-7 12-5 28-2 16-1 24 6-40-5-76 3z");
  to.add(2, "roof", box(20, 10, 30, 12));
  to.add(2.1, "dome1", `M17-22l6-8h24l6 8z`);
  to.add(2.2, isLit ? "lamp" : "sail", box(25, 13, 4, 5), box(36, 13, 4, 5));
  to.add(3, "house", "M-11-13l3.4-66h15.2l3.4 66z");
  to.add(3.1, "roof", "M-10.2-29l.8-15h18.8l.8 15z", "M-8.6-60l.7-14h15.8l.7 14z");
  to.add(3.2, "rose1", "M4-13v-66h3.6l3.4 66z");
  to.add(3.3, "stone1", box(-11, 79, 22, 2.6));
  to.add(3.3, "lamp", box(-5.5, 82, 11, 11));
  to.add(3.4, "roof", spire(0, 93, 15, 9));
  to.draw(3.4, "iron", { wide: 0.9 }, line$2(-10, 86, 10, 86));
  return `<g transform="translate(${SKERRY.x},${-SEA + SKERRY.down})">${to.svg()}<path class="s-foam" fill="none" stroke-width="1.6" stroke-linecap="round" opacity=".7" d="M-76 2h24m12 3h36m14-2h30m10-2h22"/></g>`;
}

function fuji(to, x) {
  const [half, tall] = [400, 156];
  to.add(AT.haze - 1, "belly", `M${x - half} 0Q${x - 130} ${-tall * 0.34} ${x - 34} ${-tall}q8 5 17 1t17 2 17-2 17-1Q${x + 130} ${-tall * 0.34} ${x + half} 0z`);
  const gullies = [[-64, 0.72], [-46, 0.56], [-34, 0.7], [-17, 0.5], [-4, 0.68], [13, 0.52], [26, 0.72], [44, 0.56], [62, 0.74]];
  to.add(AT.haze - 0.9, "sail", `M${x - 34} ${-tall}q8 5 17 1t17 2 17-2 17-1L${x + 70} ${n1(-tall * 0.7)}${[...gullies].reverse().map(([dx, share]) => `L${x + dx} ${n1(-tall * share)}`).join("")}L${x - 70} ${n1(-tall * 0.7)}z`);
}
function skytree(to, x, { isLit }) {
  to.add(AT.body, "stone0", `M${x - 12} 0q7-80 7-150h10q0 70 7 150z`);
  to.add(AT.body + 0.1, "stone1", `M${x + 1} 0q1-80 0-150h4q0 70 7 150z`);
  to.draw(AT.body + 0.2, "stone1", { wide: 0.9, alpha: 0.8 }, ...times(14, (i) => `M${n1(x - 11 + i * 0.5)} ${-4 - i * 10}L${n1(x + 10 - i * 0.5)} ${-14 - i * 10}`));
  to.add(AT.body + 0.3, "dome1", `M${x - 6}-148l-6-9v-5h24v5l-6 9z`, `M${x - 5}-180l-4-6v-4h18v4l-4 6z`);
  to.add(AT.body + 0.3, "stone0", box(x - 4.4, 162, 8.8, 18), box(x - 2.4, 190, 4.8, 18), box(x - 1, 208, 2, 30));
  to.add(AT.body + 0.4, isLit ? "lamp" : "stone0", box(x - 11, 157.6, 22, 2.4), box(x - 8, 186.6, 16, 2));
}
const TOKYO_TOWER = { x: 962, tall: 200 };
function tokyoTower(to, { isLit, isSmall }) {
  const { x } = TOKYO_TOWER;
  const half = (up) => 2.4 + 35 * Math.exp(-up / 44);
  const ups = [0, 20, 40, 62, 84, 110, 140, 168];
  const inside = (up) => up < 62 ? half(up) * 0.62 * (1 - up / 90) : 0;
  for (const side of [-1, 1])
    to.add(AT.front + (side === 1 ? 0.1 : 0), side === -1 ? "roof" : "rose1", `M${n1(x + side * half(0))} 0${ups.map((up) => `L${n1(x + side * half(up))} ${-up}`).join("")}L${x}-168${[...ups].reverse().map((up) => `L${n1(x + side * inside(up))} ${-up}`).join("")}z`);
  to.add(AT.front + 0.2, "stone0", ...[104, 136, 166].map((up) => box(x - half(up), up, 2 * half(up), 10)), box(x - 17, 60, 34, 10), box(x - 7, 124, 14, 6), box(x - 1, 168, 2, 16));
  to.add(AT.front + 0.2, "roof", box(x - 1, 184, 2, 16));
  if (!isSmall)
    to.draw(AT.front + 0.2, "iron", { wide: 1, alpha: 0.5 }, ...times(10, (i) => 6 + i * 9).filter((up) => up < 58 || up > 72).flatMap((up) => [line$2(x - half(up), up, x - inside(up + 9), up + 9), line$2(x + half(up), up, x + inside(up + 9), up + 9)]));
  to.add(AT.front + 0.3, isLit ? "lamp" : "dome1", box(x - 15, 63, 30, 3.4), box(x - 6, 126, 12, 2.4));
  if (isLit)
    to.draw(AT.lamps, "lamp", { wide: 1.6, dash: "1.6 5" }, ...[-1, 1].map((side) => `M${n1(x + side * half(0))} 0${ups.map((up) => `L${n1(x + side * half(up))} ${-up}`).join("")}`));
}
const eaves = (x, up, half, top, tall) => `M${n1(x - half)} ${n1(-up - 3)}q${n1(half * 0.5)} 1 ${n1(half - top)} ${n1(-tall + 3)}h${n1(2 * top)}q${n1(half - top - half * 0.5)} ${n1(tall - 2)} ${n1(half - top)} ${n1(tall - 3)}l-3 4h${n1(-2 * half + 6)}z`;
function pagoda(to, x, { isLit }) {
  const floors = [[24, 15], [21, 13], [18, 12], [15, 11], [12, 10]];
  let up = 8;
  to.add(AT.front, "stone1", box(x - 22, 0, 44, 8));
  floors.forEach(([half, tall], i) => {
    slab(to, AT.front, "rose", { x: x - half * 0.56, up, wide: half * 1.12, tall });
    to.add(AT.front + 0.2, "roof", box(x - half * 0.56, up + tall - 4, half * 1.12, 2));
    to.add(AT.front + 0.2, isLit ? "lamp" : "dome1", ...[-0.34, 0.02].map((dx) => box(x + half * dx, up + 2, half * 0.3, tall - 8)));
    up += tall - 1;
    to.add(AT.front + 0.3, "dome1", eaves(x, up, half + 3, half * 0.42, 8));
    up += i === floors.length - 1 ? 7 : 5;
  });
  to.add(AT.front + 0.3, "iron", box(x - 0.8, up, 1.6, 26), ...times(6, (i) => box(x - 2.8, up + 3 + i * 3, 5.6, 1.4)));
}
function temple(to, x, { isLit }) {
  to.add(AT.front, "rose0", box(x - 34, 4, 68, 24));
  to.add(AT.front + 0.1, "rose1", box(x + 12, 4, 22, 24));
  to.add(AT.front + 0.1, isLit ? "lamp" : "dome1", ...times(6, (i) => box(x - 30 + i * 10.6, 7, 7, 15)));
  to.add(AT.front + 0.2, "dome1", eaves(x, 28, 46, 20, 24));
  to.add(AT.front + 0.3, "dome0", box(x - 22, 51, 44, 3.4));
}
function rainbowBridge(to, light) {
  const at = { from: 1214, near: 1330, far: 1630, to: 1760, deck: 52, tall: 130 };
  hungDeck(to, { ...at, ink: "stone1", cable: "stone0", every: 12 }, light);
  to.add(AT.back, "stone1", box(at.from, 41, at.to - at.from, 3));
  for (const x of [at.near, at.far]) {
    to.add(AT.back + 0.2, "stone1", box(x - 20, 0, 40, 9));
    to.add(AT.back + 0.3, "stone0", `M${x - 14}-9l3-121h6l-2 121z`, `M${x + 7}-9l-2-121h6l3 121z`, box(x - 11, 60, 22, 7), box(x - 10, 116, 20, 10));
    to.add(AT.back + 0.4, "stone1", `M${x + 10.6}-9l-2.6-121h3l3 121z`);
  }
}
function tokyo(to, light) {
  fuji(to, 560);
  farTown(to, { from: 0, to: 3200, tall: (x) => 30 + 14 * Math.sin(x / 140) ** 2, seed: 950 });
  blocks(to, { from: 24, to: 300, tall: (x) => 52 + 22 * Math.sin(x / 90) ** 2, seed: 960, wide: [18, 32], stuffs: ["stone", "dome"] }, light);
  skytree(to, 344, light);
  street(to, { from: 366, to: 560, up: () => 4, wide: [14, 24], tall: [16, 30], seed: 970, roof: "dome1" }, light);
  temple(to, 616, light);
  pagoda(to, 700, light);
  street(to, { from: 740, to: 916, up: () => 4, wide: [14, 24], tall: [18, 34], seed: 984, roof: "dome1" }, light);
  blocks(to, { from: 764, to: 920, tall: () => 70, seed: 990, layer: AT.back - 0.5, stuffs: ["stone", "dome"] }, light);
  tokyoTower(to, light);
  blocks(to, { from: 1006, to: 1216, tall: (x) => 78 + 26 * Math.sin(x / 60) ** 2, seed: 1000, wide: [20, 32], stuffs: ["dome", "stone", "stone"] }, light);
  for (const x of [1092, 1118]) {
    block(to, { x, up: 0, wide: 18, tall: 124, seed: x, stuff: "stone", layer: AT.body }, light);
    to.add(AT.body + 0.1, "stone1", box(x + 5, 124, 8, 6));
  }
  block(to, { x: 1086, up: 0, wide: 56, tall: 84, seed: 1010, stuff: "stone", layer: AT.body + 0.3 }, light);
  rainbowBridge(to, light);
  blocks(to, { from: 1744, to: 3200, tall: (x) => 60 + 30 * Math.sin(x / 170) ** 2, seed: 1020, wide: [22, 44], stuffs: ["stone", "dome"] }, light);
  to.draw(AT.front, "stone1", { wide: 2 }, line$2(1960, 44, 1944, 0), line$2(1960, 44, 1976, 0), "M1920-44a40 40 0 1 1 80 0a40 40 0 1 1-80 0");
  to.add(AT.front + 0.1, light.isLit ? "lamp" : "stone0", ...times(16, (i) => disc(1960 + Math.cos(i * 0.3927) * 40, 44 + Math.sin(i * 0.3927) * 40, 2.2)), spire(1960, 42, 4, 4));
  bank(to, { from: 0, to: 1232, seed: 1030, gaps: [[566, 730], [924, 1000]] });
  bank(to, { from: 1750, to: 3200, seed: 1034 });
}

const VIEWS = {
  istanbul: { far: istanbul, near: maidenTower, lamp: MAIDEN_LAMP, craft: "ferry", sea: "strait", isTown: true },
  ankara: { far: ankara, lamp: { x: ATAKULE.x, up: 127 }, craft: "sail", sea: "none", isTown: true },
  izmir: { far: izmir, lamp: { x: CLOCK.x, up: 94 }, craft: "ferry", sea: "strait", isTown: true },
  london: { far: london, lamp: { x: 655, up: 132 }, craft: "barge", sea: "none", isTown: true },
  paris: { far: paris, lamp: { x: EIFFEL.x, up: 213 }, craft: "barge", sea: "none", isTown: true },
  berlin: { far: berlin, lamp: { x: TV_TOWER.x, up: 147 }, craft: "barge", sea: "none", isTown: true },
  newyork: { far: newYork, near: liberty, lamp: TORCH, craft: "orange", sea: "strait", isTown: true },
  sanfrancisco: { far: sanFrancisco, near: alcatraz, lamp: ROCK_LAMP, craft: "ferry", sea: "strait", isTown: true },
  tokyo: { far: tokyo, lamp: { x: TOKYO_TOWER.x, up: 127 }, craft: "barge", sea: "none", isTown: true },
  mountain: { far: mountains, lamp: CHAPEL, craft: "sail", sea: "none" },
  plain: { far: plain, lamp: LANDING, craft: "sail", sea: "none" },
  desert: { far: desert, lamp: WATCH, craft: "none", sea: "none" },
  north: { far: fjord, near: skerry, lamp: SKERRY_LAMP, craft: "sail", sea: "open" }
};
const viewOf$1 = (sky) => sky.where === undefined || sky.where === "coast" || sky.where === "tropic" ? undefined : VIEWS[sky.where];
function acrossStill(sky, isSmall = false) {
  const view = viewOf$1(sky);
  if (view === undefined)
    return isles();
  const to = sheet();
  const isLit = isLampLit(sky);
  view.far(to, { isLit, isSmall }, sky);
  return `<g transform="translate(0,${-SEA})">${to.svg()}</g>`;
}
function nearOf(sky, isWorking) {
  const view = viewOf$1(sky);
  if (view === undefined)
    return cape(sky, isWorking);
  const isLit = isLampLit(sky);
  const { x, up } = view.lamp;
  return { still: view.near?.(sky, isLit) ?? "", live: isLit || isWorking ? lampOf({ x, up: SEA + up }, isLit) : "" };
}
function craftOf(sky, seconds) {
  const craft = viewOf$1(sky)?.craft ?? "sail";
  if (craft === "none")
    return "";
  return craft === "sail" ? boat(0, sky, { seconds, isLit: isLampLit(sky) }) : ferry(sky, seconds, craft);
}

const PAGE_CHROMA = 0.008;
const GREY = 0.001;
const character = (page, muted) => {
  const own = lchOf(page);
  if (own.c >= PAGE_CHROMA)
    return own;
  const ink = lchOf(muted);
  return { c: ink.c * own.l / Math.max(ink.l, Number.EPSILON), h: ink.h };
};
const HOME = lchOf(PAGE.dark);
const MOST = 1.2;
const WARM_KEEP = 0.45;
const LEAN = 22;
function shiftOf(ground) {
  const own = character(ground.dark.page, ground.muted);
  const turn = (own.h - HOME.h + TURN$2 * 1.5) % TURN$2 - TURN$2 / 2;
  return { turn: own.c < GREY ? 0 : Math.max(-LEAN, Math.min(LEAN, turn)), keep: Math.min(MOST, own.c / HOME.c) };
}
function tinted(hex, { turn, keep }) {
  const ink = lchOf(hex);
  const cool = Math.max(0, Math.cos((ink.h - HOME.h) / DEGREES));
  const kept = cool * keep + (1 - cool) * Math.max(keep, WARM_KEEP);
  return hexOfLch({ l: ink.l, c: ink.c * kept, h: ink.h + cool * turn });
}
const tintAll = (inks, shift) => Object.fromEntries(Object.entries(inks).map(([name, [color, alpha]]) => [name, [tinted(color, shift), alpha]]));
const LANDS = /^(isle|lit\d|sea|wave|shallow|sand|leaf|house|roof|sail|lamp|sun|halo|stone|rose|dome|pine|pave|wood)/;
const LAND_TURN = 0.25;
function lookOf(key, base, sides, shift) {
  const made = new Map;
  const inks = (sky, scheme) => {
    const name = [scheme, sky.phase, sky.weather ?? "", sky.season ?? "", isSandy(sky), isWhite(sky)].join(" ");
    const known = made.get(name);
    if (known !== undefined)
      return known;
    const seen = inksSeen(sky, scheme);
    const page = base.page[scheme];
    const shown = (ink) => seenOf([under$1(ink, page, base.glass), 1], scheme, base);
    const fresh = Object.fromEntries(INK_NAMES.map((ink) => {
      const own = shift === null ? seen[ink] : tinted(seen[ink], LANDS.test(ink) ? { turn: shift.turn * LAND_TURN, keep: shift.keep } : shift);
      return [ink, under$1(readable(ink, own, sides[scheme], shown), page, base.glass)];
    }));
    made.set(name, fresh);
    return fresh;
  };
  return {
    ...base,
    key,
    inks,
    wash: (sky, scheme) => {
      const { sky0, sky1, sky3 } = inks(sky, scheme);
      return { top: [sky0, 1], haze: [sky1, 1], horizon: [sky3, 1] };
    },
    ink: shift === null ? WEATHER_INK : { dark: tintAll(WEATHER_INK.dark, shift), light: tintAll(WEATHER_INK.light, shift) }
  };
}
const WORDS$7 = { dark: { page: PAGE.dark, text: "#ece8e1", dim: "#aba5b2" }, light: { page: PAGE.light, text: "#1c1b19", dim: "#57534d" } };
const TIDEMARK_LOOK = lookOf("", TIDEMARK_BASE, WORDS$7, null);
const isHome = (ground, shift) => shift.turn === 0 && shift.keep === 1 && ground.dark.page === PAGE.dark && ground.light.page === PAGE.light && ground.glass === GLASS;
function toldLook(ground) {
  const shift = shiftOf(ground);
  if (isHome(ground, shift))
    return TIDEMARK_LOOK;
  return lookOf(JSON.stringify(ground), { page: { dark: ground.dark.page, light: ground.light.page }, glass: ground.glass }, ground, shift);
}
const HEX = /^#[0-9a-f]{6}$/i;
const isHex = (value) => typeof value === "string" && HEX.test(value);
const isSide = (value) => {
  const side = value;
  return typeof side === "object" && side !== null && isHex(side.page) && isHex(side.text) && isHex(side.dim);
};
function groundIn(value) {
  const ground = value;
  if (typeof ground !== "object" || ground === null || !isSide(ground.dark) || !isSide(ground.light) || !isHex(ground.muted))
    return;
  return typeof ground.glass === "number" && ground.glass > 0 && ground.glass < 1 ? ground : undefined;
}
const looks = new Map;
function skyLookOf(ground) {
  if (ground === null || ground === undefined)
    return TIDEMARK_LOOK;
  const key = JSON.stringify(ground);
  const known = looks.get(key) ?? toldLook(ground);
  looks.set(key, known);
  return known;
}

const NEAR = { l: 1.3, c: 1.25, most: 0.78 };
const SAND$1 = ["sand0", "sand2", "wood"];
const nearer = (hex) => {
  const { l, c, h } = lchOf(hex);
  return hexOfLch({ l: Math.max(l, Math.min(NEAR.most, l * NEAR.l)), c: c * NEAR.c, h });
};
function groundSeen(sky, scheme, ground) {
  const look = skyLookOf(ground);
  const inks = look.inks(sky, scheme);
  const seen = (name) => seenOf([inks[name], 1], scheme, look);
  return Object.fromEntries(INK_NAMES.map((name) => [name, scheme === "light" || SAND$1.includes(name) ? seen(name) : nearer(seen(name))]));
}

const FOOT_Y = 62;
const HORIZON = 36;
const SAND = 51;
const STEP = 12;
const sandY = (x) => SAND + 1.5 * Math.sin(x / 47 + 0.6) + 0.8 * Math.sin(x / 19);
const small = (inner, { scale, x, from }) => `<g transform="translate(${n1(x - from * scale)},${n1(HORIZON + SEA * scale)}) scale(${scale})">${inner}</g>`;
const ARC = { side: 40, low: HORIZON - 3, high: 12 };
const R = { night: 6, day: 6.5, dawn: 9, dusk: 10 };
const FULL = 4;
const THROUGH = { fog: 0.5, overcast: 0.3 };
const LOW_WAY = { from: 0.1, to: 0.3 };
const isLow = (sky) => sky.phase === "dawn" || sky.phase === "dusk";
const lightX = (sky, width) => isLow(sky) ? width * (LOW_WAY.from + sky.at * (LOW_WAY.to - LOW_WAY.from)) : ARC.side + sky.at * (width - 2 * ARC.side);
function light(sky, width) {
  const share = isDullOf(sky.weather) ? (sky.weather === undefined ? undefined : THROUGH[sky.weather]) ?? 0 : 1;
  if (share === 0)
    return "";
  const r = R[sky.phase];
  const y = isLow(sky) ? ARC.low - 3 : ARC.low - (ARC.low - ARC.high) * Math.sin(Math.PI * sky.at);
  const disc = sky.phase === "night" ? `<circle class="f-sun" r="${r}" opacity=".16"/><path class="f-sun" d="${litPart(sky.moon ?? FULL, r)}"/>` : `<circle class="f-sun" r="${r}"/>`;
  return `${outward("vs-sun", [[0, "halo", 0.75], [0.4, "halo", 0.3], [1, "halo", 0]])}<g opacity="${share}" transform="translate(${n1(lightX(sky, width))},${n1(y)})"><circle r="${r * 4}" fill="url(#vs-sun)"/>${disc}</g>`;
}
const STAR_EVERY = 13;
const stars = (width) => `<path fill="none" stroke="#fff" stroke-linecap="round" stroke-width="1.2" opacity=".7" d="${times(Math.round(width / STAR_EVERY), (i) => `M${n1(rnd(i, 3) * width)} ${n1(2 + rnd(i, 4) * (HORIZON - 8))}h0`).join("")}"/>`;
const HEAP = [[-0.36, 0.13], [-0.16, 0.21], [0.07, 0.25], [0.27, 0.17], [0.41, 0.1]];
function cloud(x, y, wide) {
  const tone = (ink, grow, dx, up) => {
    const d = HEAP.map(([at, share]) => {
      const r = share * wide * grow;
      return `M${n1(at * wide + dx - r)} ${n1(-up)}a${n1(r)} ${n1(r)} 0 0 1 ${n1(2 * r)} 0z`;
    }).join("");
    return `<path class="f-${ink}" d="${d}"/>`;
  };
  return `<g transform="translate(${n1(x)},${n1(y)})">${tone("belly", 1, 0, 0)}${tone("cloud", 0.9, -wide * 0.015, wide * 0.02)}${tone("lit", 0.66, -wide * 0.04, wide * 0.06)}</g>`;
}
const CLOUDS = { fair: { every: 170, top: 14, deep: 8, wide: 34 }, cloudy: { every: 92, top: 13, deep: 12, wide: 46 }, dull: { every: 46, top: 12, deep: 12, wide: 74 } };
function clouds(sky, width) {
  if (sky.weather === "clear" || sky.weather === "fog")
    return "";
  const { every, top, deep, wide } = CLOUDS[isDullOf(sky.weather) ? "dull" : sky.weather === "cloudy" ? "cloudy" : "fair"];
  return times(Math.ceil(width / every) + 1, (i) => cloud((i + 0.2 + rnd(i, 41) * 0.5) * every, top + rnd(i, 42) * deep, wide * (0.75 + rnd(i, 43) * 0.5))).join("");
}
const ISLES = { scale: 0.22, x: 8, from: 160 };
const CAPE = { scale: 0.25, from: 1130, at: 0.36 };
const BOAT = { scale: 0.34, at: 0.2, down: 2 };
const PALMS = { scale: 0.34, from: 1470, room: 58 };
const GLIMPSE = {
  istanbul: { scale: 0.24, from: 330, craft: 96 },
  ankara: { scale: 0.22, from: 330, craft: 120 },
  izmir: { scale: 0.24, from: 330, craft: 96 },
  london: { scale: 0.19, from: 330, craft: 120 },
  paris: { scale: 0.155, from: 60, craft: 130 },
  berlin: { scale: 0.21, from: 330, craft: 120 },
  newyork: { scale: 0.17, from: 100, craft: 110 },
  sanfrancisco: { scale: 0.19, from: 60, craft: 110 },
  tokyo: { scale: 0.2, from: 330, craft: 120 },
  mountain: { scale: 0.16, from: 200, craft: 120 },
  plain: { scale: 0.19, from: 330, craft: 96 },
  desert: { scale: 0.22, from: 330, craft: 96 },
  north: { scale: 0.17, from: 200, craft: 120 }
};
const TREE = { scale: 0.23, in: 27 };
const WAVE_EVERY = 15;
function water(sky, width) {
  const waves = times(Math.round(width / WAVE_EVERY), (i) => {
    const down = rnd(i, 8);
    const long = 4 + down * 9;
    return `M${n1(rnd(i, 7) * (width - long))} ${n1(HORIZON + 2.5 + down * 10)}q${n1(long / 2)} ${n1(-0.7 - down)} ${n1(long)} 0`;
  }).join("");
  const at = lightX(sky, width);
  const road = isDullOf(sky.weather) ? "" : `<path class="s-road" fill="none" stroke-width="1.1" stroke-linecap="round" d="${times(7, (i) => `M${n1(at - 3 - i * 0.9 + (rnd(i, 12) - 0.5) * 5)} ${n1(HORIZON + 1.5 + i * 2)}h${n1(6 + i * 1.8 * rnd(i, 11))}`).join("")}"/>`;
  return `${downward("vs-sea", [[0, "sea0"], [0.45, "sea1"], [1, "sea2"]])}<rect y="${HORIZON}" width="${width}" height="${SAND - HORIZON + 4}" fill="url(#vs-sea)"/><path class="s-wave" fill="none" stroke-width=".9" stroke-linecap="round" opacity=".75" d="${waves}"/>${road}`;
}
function across(sky, width, isWorking) {
  const { still, live } = nearOf(sky, isWorking);
  const craft = craftOf(sky, 0);
  if (sky.where !== undefined && sky.where !== "coast" && sky.where !== "tropic") {
    const { scale, from, craft: x } = GLIMPSE[sky.where];
    return `${small(acrossStill(sky, true) + still + live, { scale, x: 0, from })}${craft === "" ? "" : small(craft, { scale, x, from: 0 })}`;
  }
  return `${small(still + live, { ...CAPE, x: width * CAPE.at })}<g transform="translate(${n1(width * BOAT.at)},${n1(HORIZON + BOAT.down + SEA * BOAT.scale)}) scale(${BOAT.scale})">${craft}</g>`;
}
const isOpenSea = (sky) => sky.where === undefined || sky.where === "coast" || sky.where === "tropic";
const edge = (width, up) => times(Math.ceil(width / STEP) + 1, (i) => `${i === 0 ? "M" : "L"}${i * STEP} ${n1(sandY(i * STEP) - up)}`).join("");
const beach = (width, height) => {
  const under = (up) => `${edge(width, up)}V${height}H0z`;
  return `<path class="f-shallow" d="${under(3.4)}"/><path class="s-foam" fill="none" stroke-width="1.3" stroke-linecap="round" d="${edge(width, 3.2)}"/><path class="f-sand2" d="${under(1)}"/>${downward("vs-sand", [[0, "sand1"], [0.5, "sand0"], [1, "sand0"]])}<path fill="url(#vs-sand)" d="${under(0)}"/>`;
};
const park = (sky, width, height) => {
  const under = (up) => `${edge(width, up)}V${height}H0z`;
  return `${groundOf(sky) === "park" ? `<path class="f-stone1" d="${under(4.6)}"/><path class="f-${isWhite(sky) ? "sand1" : "pave"}" d="${under(2.8)}"/>` : `<path class="f-shallow" d="${under(3.4)}"/><path class="f-sand2" d="${under(1)}"/>`}${downward("vs-sand", [[0, "sand1"], [0.5, "sand0"], [1, "sand0"]])}<path fill="url(#vs-sand)" d="${under(0)}"/>`;
};
const standing = (sky, width, height) => isBeach(sky) ? `<svg x="${width - PALMS.room}" width="${PALMS.room}" height="${height}"><g transform="translate(${n1(PALMS.room - PALMS.from * PALMS.scale)},59) scale(${PALMS.scale})">${palms(() => 0)}</g></svg>` : `<g transform="translate(${width - TREE.in},57) scale(${TREE.scale})">${loneTree(sky)}</g>`;
const LIES = ["tuft", "shell", "pebbles", "star", "sprig", "drift", "flower", "conch", "rock"];
const APART = { first: 16, least: 30, more: 26 };
const DOT = 1;
function places(sky, width) {
  const layers = { behind: [], before: [] };
  for (let x = APART.first, i = 0;x < width - 12; i += 1, x += APART.least + rnd(i, 21) * APART.more) {
    const thing = lying(LIES[(i * 4 + Math.floor(rnd(i, 23) * 2)) % LIES.length] ?? "sprig", sky);
    if (thing === undefined)
      continue;
    const isBefore = i % 2 === 1;
    layers[isBefore ? "before" : "behind"].push({ thing, x: Math.round(x), foot: isBefore ? 69 + Math.round(rnd(i, 22)) : 59 + Math.round(rnd(i, 22)) });
  }
  return layers;
}
function pixels(list) {
  const runs = new Map;
  for (const { thing, x, foot } of list) {
    const rows = LOW[thing];
    rows.forEach((row, y) => {
      for (const found of row.matchAll(/([a-z])\1*/g)) {
        const ink = LETTERS[found[1] ?? ""];
        if (ink !== undefined)
          runs.set(ink, `${runs.get(ink) ?? ""}M${x + found.index * DOT} ${foot - (rows.length - y) * DOT + DOT / 2}h${found[0].length * DOT}`);
      }
    });
  }
  return `<g fill="none" stroke-width="${DOT}">${[...runs].map(([ink, d]) => `<path class="s-${ink}" d="${d}"/>`).join("")}</g>`;
}
const FALLS = {
  rain: { ink: "rain", every: 8, width: 0.9, dx: -1.6, dy: 5 },
  storm: { ink: "rain", every: 5, width: 1, dx: -3, dy: 6 },
  snow: { ink: "flake", every: 7, width: 1.9, dx: 0, dy: 0 }
};
const fog = (sky, width) => sky.weather !== "fog" ? "" : `${downward("vs-fog", [[0, "fog", 0], [0.5, "fog", 0.75], [1, "fog", 0]])}<rect y="${HORIZON - 20}" width="${width}" height="36" fill="url(#vs-fog)"/>`;
function air(sky, width, height) {
  const fall = sky.weather === undefined ? undefined : FALLS[sky.weather];
  if (fall === undefined)
    return "";
  const d = times(Math.round(width / fall.every), (i) => `M${n1(rnd(i, 12) * width)} ${n1(rnd(i, 13) * (height - 6))}l${fall.dx} ${fall.dy}`).join("");
  return `<path class="s-${fall.ink}" fill="none" stroke-width="${fall.width}" stroke-linecap="round" opacity=".7" d="${d}"/>`;
}
function shoreOf({ width, height, sky, ground, isWorking, isPath = false }) {
  const own = groundIn(ground);
  const look = { ...skyLookOf(own), inks: (at, scheme) => groundSeen(at, scheme, own) };
  const things = places(sky, width);
  const behind = [
    `${downward("vs-sky", [[0, "sky0"], [0.4, "sky1"], [0.75, "sky2"], [1, "sky3"]])}<rect width="${width}" height="${HORIZON + 1}" fill="url(#vs-sky)"/>`,
    sky.phase === "night" && !isDullOf(sky.weather) ? stars(width) : "",
    light(sky, width),
    clouds(sky, width),
    isOpenSea(sky) ? small(acrossStill(sky), ISLES) : "",
    water(sky, width),
    across(sky, width, isWorking),
    fog(sky, width),
    isBeach(sky) ? beach(width, height) : park(sky, width, height),
    standing(sky, width, height),
    pixels(things.behind)
  ].join("");
  const front = (isPath ? "" : pixels(things.before)) + air(sky, width, height);
  return { back: `<style>${inkCss(behind + front, { sky, look })}</style><g class="b-root">${behind}</g>`, front: `<g class="b-root">${front}</g>` };
}

const BANNER_H = 72;
const MAX_CRABS = 6;
const PAD$2 = 14;
const CRAB = { w: 30, feet: 26, scale: 1 };
const GAP = CRAB.w + 2;
const HIT = { halfW: 16, halfH: 15 };
const MORE = { size: 11, top: 8, h: 16, room: 26 };
const RADIUS = 10;
const TAGS = ["#E58A5F", "#7FB6E8", "#6FC593", "#B19CF3", "#E9B949", "#E07BC0"];
const TAG = { w: 12, h: 10, over: 3, size: 8.5, ink: "#1F1E1D" };
const ROW_HELPERS_MAX = 3;
const STATES = ["working", "waiting", "idle"];
const SCHEME = "<style>:root{color-scheme:light dark}</style>";
const PX_PER_COLUMN$3 = 9;
const PADDING_COLUMNS = 2;
const WIDTH$2 = { min: 320, max: 900 };
const villageWidth = (columns) => Math.max(WIDTH$2.min, Math.min(WIDTH$2.max, (columns - PADDING_COLUMNS) * PX_PER_COLUMN$3));
const objOf = (value) => typeof value === "object" && value !== null ? value : null;
const textOf = (value) => typeof value === "string" ? value : "";
const listOf$1 = (value) => Array.isArray(value) ? value.flatMap((one) => objOf(one) ?? []) : [];
const MINUTE_MS$3 = 60000;
const minutesOf = (value) => typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : null;
function placedBy(plan) {
  return plan === undefined ? { done: 0, total: 0, step: null } : { done: plan.done, total: plan.total, step: { at: plan.at, subject: plan.step } };
}
const MAIN_ID = "main";
function stateOf$3(self) {
  if (Array.isArray(self?.asks) && self.asks.length > 0)
    return "waiting";
  return self?.isWorking === true ? "working" : "idle";
}
function mainOf(kept, now) {
  const self = objOf(kept.self);
  const crew = objOf(kept.crew);
  const title = textOf(self?.title);
  const since = self?.since;
  const minutes = typeof since === "number" ? minutesOf((now - since) / MINUTE_MS$3) : null;
  const helpers = listOf$1(crew?.helpers).map((one) => ({ name: textOf(one.name), title: textOf(one.title) }));
  return { id: MAIN_ID, title, state: stateOf$3(self), minutes, ...placedBy(sharedPlanOf(kept.tasks)), isMain: true, dress: dressIn(crew?.dress, title) ?? restingDress$1(undefined), helpers };
}
const otherOf = (chat) => ({
  id: textOf(chat.id),
  title: textOf(chat.title) || hubWords().village.otherChat,
  state: chat.state,
  minutes: minutesOf(chat.minutes),
  ...placedBy(planIn(chat.plan)),
  isMain: false,
  dress: dressIn(chat.dress, textOf(chat.title)) ?? restingDress$1(undefined),
  helpers: listOf$1(chat.agents).map((agent) => ({ name: textOf(agent.name), title: textOf(agent.title) }))
});
const PHASES = ["dawn", "day", "dusk", "night"];
const WEATHERS = ["clear", "cloudy", "overcast", "fog", "rain", "snow", "storm"];
const SEASONS = ["spring", "summer", "autumn", "winter"];
const FORCES = [0, 1, 2];
const isMoon = (value) => typeof value === "number" && Number.isInteger(value) && value >= 0 && value < 8;
function skyIn(value) {
  const sky = objOf(value);
  const at = sky?.at;
  if (sky === null || !PHASES.includes(sky.phase) || typeof at !== "number" || !(at >= 0 && at <= 1))
    return;
  if (sky.weather !== undefined && !WEATHERS.includes(sky.weather))
    return;
  return {
    phase: sky.phase,
    at,
    ...sky.weather === undefined ? {} : { weather: sky.weather },
    ...SEASONS.includes(sky.season) ? { season: sky.season } : {},
    ...WHERES.includes(sky.where) ? { where: sky.where } : {},
    ...FORCES.includes(sky.force) ? { force: sky.force } : {},
    ...isMoon(sky.moon) ? { moon: sky.moon } : {},
    ...typeof sky.isWhite === "boolean" ? { isWhite: sky.isWhite } : {}
  };
}
function chatsOf(kept, now) {
  const project = textOf(objOf(kept.self)?.project);
  const others = listOf$1(kept.chats).filter((chat) => typeof chat.id === "string" && STATES.includes(chat.state) && (project === "" || chat.project === project));
  return [mainOf(kept, now), ...others.map(otherOf)];
}
function countsOf$1(chats) {
  if (chats.length < 2)
    return null;
  return { chats: chats.length, working: chats.filter((chat) => chat.state === "working").length, waiting: chats.filter((chat) => chat.state === "waiting").length };
}
function placesOf(progress, span) {
  const order = progress.map((share, i) => ({ i, x: span.x0 + (span.x1 - span.x0) * Math.min(1, Math.max(0, share)) }));
  order.sort((a, b) => a.x - b.x || a.i - b.i);
  order.forEach((one, k) => one.x = Math.max(one.x, (order[k - 1]?.x ?? -1 / 0) + GAP));
  for (let k = order.length - 1;k >= 0; k -= 1) {
    const one = order[k];
    if (one !== undefined)
      one.x = Math.max(span.x0, Math.min(one.x, (order[k + 1]?.x ?? span.x1 + GAP) - GAP));
  }
  return progress.map((_, i) => order.find((one) => one.i === i)?.x ?? span.x0);
}
const shareOf = (chat) => chat.total === 0 ? 0 : chat.done / chat.total;
const stateLine = (chat) => chat.minutes === null ? hubWords().village.states[chat.state] : `${hubWords().village.states[chat.state]} · ${elapsedText(chat.minutes * MINUTE_MS$3)}`;
const nameOf$1 = (chat) => {
  const words = hubWords().village;
  if (!chat.isMain)
    return chat.title;
  return chat.title === "" ? words.thisChat : words.thisChatNamed(chat.title);
};
function rowOf(chat, tag) {
  const words = hubWords().village;
  const step = chat.step === null ? [] : [words.step(chat.step.at, chat.total, chat.step.subject)];
  const helpers = chat.helpers.slice(0, ROW_HELPERS_MAX).map((helper) => words.helperLine(helper.name, helper.title));
  const isUnnamed = chat.isMain && chat.title === "";
  const title = isUnnamed ? words.thisChat : chat.title;
  return { tag, color: tag > 0 ? TAGS[(tag - 1) % TAGS.length] ?? "" : "", title, isMain: chat.isMain && !isUnnamed, said: [stateLine(chat), ...step].join(" · "), isWaiting: chat.state === "waiting", helpers, more: chat.helpers.length - helpers.length, ...chat.isMain ? {} : { id: chat.id } };
}
function rowsOf$1(shown) {
  const isCrowd = shown.length > 1;
  if (!isCrowd && shown.every((chat) => chat.helpers.length === 0))
    return [];
  return shown.map((chat, i) => rowOf(chat, isCrowd ? i + 1 : 0));
}
const tagMark = (tag) => {
  const top = -CRAB.feet - TAG.over - TAG.h;
  return `<g transform="translate(${CRAB.w / 2},${top})"><rect x="${-TAG.w / 2}" width="${TAG.w}" height="${TAG.h}" rx="3" fill="${TAGS[(tag - 1) % TAGS.length]}"/><text y="${TAG.h - 2.2}" text-anchor="middle" font-family="${FONT$2}" font-size="${TAG.size}" font-weight="700" fill="${TAG.ink}">${tag}</text></g>`;
};
function cardLines(chat) {
  const words = hubWords().village;
  const step = chat.step === null ? [] : [{ text: words.step(chat.step.at, chat.total, chat.step.subject) }];
  const title = nameOf$1(chat);
  const head = chat.state === "waiting" ? [{ text: stateLine(chat), isBold: true, tone: "f-warn" }, { text: title }] : [{ text: title, isBold: true }, { text: stateLine(chat) }];
  return [...head, ...step];
}
const waitMark = (lift) => `<g class="wait" transform="translate(${CRAB.w / 2},${-CRAB.feet - 3 - lift})"><path class="f-warn" d="M-6.5 -15.5h13a3.5 3.5 0 0 1 3.5 3.5v6a3.5 3.5 0 0 1-3.5 3.5h-4l-2.5 2.5l-2.5-2.5h-4a3.5 3.5 0 0 1-3.5-3.5v-6a3.5 3.5 0 0 1 3.5-3.5z"/><rect class="cbg" style="stroke:none" x="-1.1" y="-13.4" width="2.2" height="6" rx="1.1"/><circle class="cbg" style="stroke:none" cx="0" cy="-4.9" r="1.2"/></g>`;
function crabAt(chat, opts) {
  const { x, key } = opts;
  const tagged = opts.tag > 0 ? tagMark(opts.tag) : "";
  const mark = tagged + (chat.state === "waiting" ? waitMark(opts.tag > 0 ? TAG.h + TAG.over : 0) : "");
  const body = crab$1(0, -CRAB.feet, { ...chat.dress, isWalking: chat.state === "working", scale: CRAB.scale }) + mark;
  const target = { x, y: FOOT_Y - HIT.halfH, ...HIT };
  const card = cardSvg(key, cardLines(chat), target, { width: opts.width, height: BANNER_H });
  return { body: `<g transform="translate(${(x - CRAB.w / 2).toFixed(1)},${FOOT_Y.toFixed(1)})"><g class="lift lift-${key}">${body}</g></g>`, hover: hoverPair(target, card) };
}
const moreText = (more, width) => {
  if (more <= 0)
    return "";
  const text = `+${more}`;
  const w = Math.ceil(textWidth(text, MORE.size)) + 10;
  return `<rect class="cbg" x="${width - 8 - w}" y="${MORE.top}" width="${w}" height="${MORE.h}" rx="5"/><text class="ct" x="${width - 8 - w / 2}" y="${MORE.top + 12}" text-anchor="middle" font-family="${FONT$2}" font-size="${MORE.size}" font-weight="600">${text}</text>`;
};
function altOf(chats, more) {
  const words = hubWords().village;
  const said = chats.map((chat) => `${nameOf$1(chat)}: ${words.states[chat.state]}`).join(", ");
  return [words.alt, said, more > 0 ? `+${more}` : ""].filter(Boolean).join(" · ");
}
const fitted = (source, width) => source.replace(` width="${width}" height="${BANNER_H}" `, ' width="100%" ');
function villageSvg(facts) {
  const { width } = facts;
  const shown = facts.chats.slice(0, MAX_CRABS);
  const more = facts.chats.length - shown.length;
  const span = { x0: PAD$2 + CRAB.w / 2, x1: width - PAD$2 - CRAB.w / 2 - (more > 0 ? MORE.room : 0) };
  const xs = placesOf(shown.map(shareOf), span);
  const isCrowd = shown.length > 1;
  const drawn = shown.map((chat, i) => crabAt(chat, { x: xs[i] ?? span.x0, key: `v${i}`, width, tag: isCrowd ? i + 1 : 0 }));
  const sky = facts.sky ?? skyOf(facts.now);
  const shore = shoreOf({ width, height: BANNER_H, sky, ground: facts.ground, isWorking: facts.chats.some((chat) => chat.state === "working") });
  const shadows = `<g class="b-root">${xs.map((x) => `<ellipse class="f-sand2" cx="${x.toFixed(1)}" cy="${FOOT_Y}" rx="13" ry="2"/>`).join("")}</g>`;
  const order = [...drawn.slice(1), ...drawn.slice(0, 1)];
  const world = `${shore.back}${shadows}${order.map((one) => one.body).join("")}${shore.front}`;
  const clip = `<clipPath id="vw"><rect width="${width}" height="${BANNER_H}" rx="${RADIUS}"/></clipPath>`;
  const keys = drawn.map((_, i) => `v${i}`);
  const body = `${SCHEME}${CARD_CSS}${hopCss(keys)}<defs>${CARD_DEFS}${clip}</defs><g><g clip-path="url(#vw)">${world}${moreText(more, width)}</g>${order.map((one) => one.hover).join("")}</g>`;
  return { source: fitted(paneSvg(width, BANNER_H, body), width), alt: altOf(shown, more), width, height: BANNER_H, counts: countsOf$1(facts.chats), rows: rowsOf$1(shown) };
}

const PLAN_TASKS = { plugin: "plan-steps", key: "tasks" };
const PLAN_DOC = { plugin: "plan-steps", key: "doc" };
const PLAN_TRACKS = { plugin: "plan-steps", key: "tracks" };
const PLAN_HUB = { plugin: "plan-steps", key: "hub" };
const SAVVY_AGENTS$1 = { plugin: "savvy-progress", key: "agents" };
const SKIN_PREFS = { plugin: "skins", key: "prefs" };
const SKIN_GROUND = { plugin: "skins", key: "ground" };
const SAVVY_SKY = { plugin: "savvy-progress", key: "sky" };
const SHORE_H = 84;
const PALMS_END = 36;
const valueOf$1 = (read) => read.then((got) => got.value, () => {
  return;
});
async function sceneOf($, site) {
  if (site.surface !== "desktop")
    return;
  const prefs = await valueOf$1($.state.get(SKIN_PREFS));
  if (prefs?.world !== true)
    return;
  const [told, ground, now] = await Promise.all([valueOf$1($.state.get(SAVVY_SKY)), valueOf$1($.state.get(SKIN_GROUND)), $.clock.now()]);
  const sky = skyIn(told) ?? skyOf(now);
  return (width, isLive) => ({ ...shoreOf({ width, height: SHORE_H, sky, ground, isWorking: isLive, isPath: true }), height: SHORE_H, foot: FOOT_Y, end: PALMS_END });
}
async function planPage($, ui, site) {
  const [tasks, doc, tracks, agents, card, now, scene] = await Promise.all([
    $.state.get(PLAN_TASKS),
    $.state.get(PLAN_DOC),
    $.state.get(PLAN_TRACKS),
    $.state.get(SAVVY_AGENTS$1),
    $.state.get(PLAN_HUB),
    $.clock.now(),
    sceneOf($, site)
  ]);
  const plan = resolvePlan(tasks.value ?? [], doc.value ?? null);
  const view = { plan, tracks: tracks.value ?? {}, now, theme: "auto", touchedAt: touchedOf(card.value, now), outside: outsideOfAgents(agents.value), crew: crewOfAgents(agents.value), ...scene === undefined ? {} : { scene } };
  return planPane(ui, view, site);
}

let current$1 = "en";
const langOf$1 = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang$1(value) {
  current$1 = langOf$1(value);
  return current$1;
}
const pick$1 = (table) => table[current$1];
const upper = (text) => text.toLocaleUpperCase(current$1);

const EMPTY = { tests: null, lint: null, root: null, finishedAt: null, durationMs: 0, isRunning: false };

const plural$2 = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const TR$3 = {
  ago: { now: "az önce", m: (n) => `${n} dk önce`, h: (n) => `${n} sa önce` },
  took: (seconds) => `${seconds} sn sürdü`,
  seconds: (ms, second) => `${(ms / second).toFixed(1).replace(".", ",")} sn`,
  testsCount: (passed, total) => `testler ${passed}/${total}`,
  testsTimeout: "testler çok uzun sürdü",
  testsNotStarted: "testler başlamadı",
  testsPassed: "testler geçti",
  testsFailed: "testler başarısız",
  testsNone: "hiç test çalışmadı",
  testsRunning: "testler çalışıyor…",
  runningTail: "çalışıyor…",
  running: "çalışıyor",
  testTimeout: "test çok uzun sürdü",
  testNotStarted: "test başlamadı",
  testPassed: "test geçti",
  testFailed: "testler başarısız",
  testRunning: "test çalışıyor",
  passedOf: (passed, total) => `${passed}/${total} geçti`,
  failedOf: (failed, total) => `${failed}/${total} başarısız`,
  lintTimeout: "yazım kuralları çok uzun sürdü",
  lintNotStarted: "yazım kuralları başlamadı",
  lintClean: "yazım kuralları tamam",
  lintErrors: (errors) => `yazım kuralları: ${errors} hata`,
  lintFailed: "yazım kuralları sorun buldu",
  verdict: {
    running: "Testler çalışıyor…",
    notRun: "Henüz test çalıştırılmadı",
    noCommand: "Bu projede test bulunamadı",
    everything: "Her şey yolunda",
    passHere: "Bu bilgisayarda tüm testler geçti",
    noneRan: "Hiç test çalışmadı: test komutu çalıştırılacak test bulamadı",
    passGithubBusy: "Testler geçti, GitHub hâlâ kontrol ediyor",
    lintClean: "Yazım kuralları denetimi temiz",
    failing: (n) => `${n} test başarısız`,
    testsFailing: "Testler başarısız",
    testsTooLong: "Testler çok uzun sürdü, durduruldu",
    testsNoStart: "Testler başlatılamadı",
    lintProblems: (n) => `${n} yazım kuralı sorunu`,
    lintFailing: "Yazım kuralları denetimi sorun buldu",
    lintTooLong: "Yazım kuralları denetimi çok uzun sürdü, durduruldu",
    lintNoStart: "Yazım kuralları denetimi başlatılamadı",
    githubFailing: (n) => `GitHub'da ${n} otomatik kontrol başarısız`,
    both: (tests, checks) => `${tests} test ve GitHub'da ${checks} otomatik kontrol başarısız`
  },
  local: {
    title: "Bu bilgisayarda",
    tests: "Testler",
    lint: "Yazım kuralları denetimi (lint)",
    notRun: "henüz çalışmadı",
    running: "çalışıyor…",
    passed: "geçti",
    nPassed: (n) => `${n} test geçti`,
    nFailed: (failed, total) => `${failed}/${total} başarısız`,
    failed: "başarısız",
    noneRan: "hiç test çalışmadı",
    failedYet: (passed) => `başarısız · ${passed} geçti`,
    clean: "temiz",
    problems: (n) => `${n} sorun`,
    tooLong: "çok uzun sürdü",
    noStart: "başlatılamadı",
    when: "Claude bir kaynak dosyayı değiştirince kendiliğinden çalışır.",
    none: "Test, kodun doğru çalıştığını kendiliğinden denetler. İstersen sohbete “bu projeye test ekle” yaz. Testlerin var ama bulunamadıysa onları çalıştıran komutu /plugin içinde, test-badge'in ayarlarına yaz.",
    runBoth: "Testleri ve yazım kuralları denetimini çalıştır",
    runTests: "Testleri çalıştır",
    runLint: "Yazım kuralları denetimini çalıştır",
    lookAgain: "Yeniden ara"
  },
  github: {
    title: "GitHub'da",
    checked: (when) => `${when} bakıldı`,
    pr: (n) => `Değişiklik isteği #${n}`,
    noPr: "Bu çalışma dalı için izlenen bir değişiklik isteği (pull request) yok. Biri açılınca GitHub'daki otomatik kontrolleri burada görünür.",
    asking: "GitHub'a soruluyor…",
    starting: "Henüz kontrol görünmüyor; GitHub başlatıyor olabilir.",
    noChecks: "GitHub bu değişiklik isteği için hiç otomatik kontrol bildirmedi. Yani orada hiçbir şey test edilmedi; geçerli olan yalnızca bu bilgisayardaki testler.",
    allSkipped: "GitHub bu değişiklik isteği için bütün kontrolleri atladı.",
    failing: (failing, total) => `${total} kontrolün ${failing} tanesi başarısız.`,
    running: (done, total) => `${total} kontrolün ${done} tanesi bitti, gerisi sürüyor.`,
    allPassed: (total) => `${total} kontrolün hepsi geçti.`,
    stopped: (passed, total) => `${total} kontrolün ${passed} tanesi geçti; 90 dakika sonra izleme durdu.`,
    merged: "Bu değişiklik isteği ana çalışma dalına katıldı.",
    closed: "Bu değişiklik isteği kapatıldı."
  },
  chips: { all: "Hepsi", unit: "Birim", e2e: "Akış", lint: "Yazım kuralları", typecheck: "Tür" },
  suites: { unit: "birim testi", e2e: "akış testi", lint: "yazım kuralları denetimi", typecheck: "tür denetimi" },
  checkNames: { tests: "testler", lint: "yazım kuralları denetimi" },
  whyTimeout: "zaman aşımına uğradı",
  whyNotStarted: "başlatılamadı",
  whyUnread: "başarısız; hatanın yeri okunamadı",
  noFile: "dosya belirtilmemiş",
  openAt: "Hatanın yerini aç",
  testCount: (count) => `${count} test başarısız`,
  problemCount: (count) => `${count} sorun`,
  details: "Ayrıntı",
  compileError: "kod derlenemedi",
  paneTitle: "Testler",
  openCopied: (place) => `Açılamadı, kopyalandı: ${place}`,
  openFailed: (place) => `Açılamadı: ${place}`,
  fileGone: (path) => `${path} artık yok`,
  openFileAt: (line) => `Dosyayı aç (satır ${line})`,
  commandRunning: "test-badge: testler ve yazım kuralları denetimi çalışıyor",
  commandDetails: "test-badge: ayrıntılar açıldı",
  commandSwitched: (isOn) => `test-badge ${isOn ? "açık" : "kapalı"}`,
  commandHelp: "Claude kodu düzenleyince testleri ve yazım kuralları denetimini kendiliğinden çalıştırır: aç/kapa; run şimdi başlatır, details sonuçları gösterir",
  consent: {
    header: "Testler",
    question: (commands, root) => `Kod düzenlenen her turdan sonra ${root} içinde şunlar kendiliğinden çalışsın mı?
${commands.join(`
`)}`,
    yes: "Evet, çalıştır",
    no: "Hayır"
  },
  fixLabel: "Claude düzeltsin",
  fixSuggestion: "test-badge’in bulduğu başarısız testleri düzelt",
  fixContext: (command, root) => `test-badge, ${root} içinde \`${command}\` çalıştırdı ve kaldı. Çıktı:`,
  ci: {
    eyebrow: "GitHub",
    allPassed: (passed, total) => `GitHub ${passed}/${total} geçti`,
    failing: (passed, total, failing) => `GitHub ${passed}/${total} · ${failing} başarısız`,
    running: (passed, total, pending) => `GitHub ${passed}/${total} · ${pending} sürüyor`,
    ended: (passed, total) => `GitHub ${passed}/${total} · izleme durdu`,
    waiting: "GitHub bekleniyor",
    merged: (n) => `Değişiklik isteği #${n} birleşti`,
    closed: (n) => `Değişiklik isteği #${n} kapandı`,
    states: { pending: "sürüyor", pass: "geçti", fail: "başarısız", skipped: "atlandı" },
    newTalk: (count) => `${count} yeni inceleme/yorum`,
    logs: "Ayrıntı",
    openPr: "Değişiklik isteğini aç",
    askFix: "Claude düzeltsin",
    dismiss: "Kapat",
    cardHeadline: (names) => `GitHub'daki otomatik kontroller başarısız: ${names}`,
    more: (count) => `+${count}`,
    notifyPassed: (n, passed, total) => `GitHub'daki otomatik kontroller geçti · #${n} · ${passed}/${total}`,
    notifyFailed: (n, names) => `GitHub'daki otomatik kontroller başarısız: ${names} · #${n}`,
    fixPrompt: (n, url, lines) => `PR #${n} için CI kaldı (${url}). Kalan kontroller:
${lines}
Nedenini bul (örneğin gh pr checks ${n} ve gh run view --log-failed ile) ve düzelt.`
  }
};
const EN$3 = {
  ago: { now: "just now", m: (n) => `${n}m ago`, h: (n) => `${n}h ago` },
  took: (seconds) => `took ${seconds}s`,
  seconds: (ms, second) => `${(ms / second).toFixed(1)} s`,
  testsCount: (passed, total) => `tests ${passed}/${total}`,
  testsTimeout: "tests took too long",
  testsNotStarted: "tests didn't start",
  testsPassed: "tests passed",
  testsFailed: "tests failed",
  testsNone: "no tests ran",
  testsRunning: "tests running…",
  runningTail: "running…",
  running: "running",
  testTimeout: "tests took too long",
  testNotStarted: "tests didn't start",
  testPassed: "tests passed",
  testFailed: "tests failed",
  testRunning: "tests running",
  passedOf: (passed, total) => `${passed}/${total} passed`,
  failedOf: (failed, total) => `${failed}/${total} failed`,
  lintTimeout: "style rules took too long",
  lintNotStarted: "style rules didn't start",
  lintClean: "style rules ok",
  lintErrors: (errors) => `style rules: ${plural$2(errors, "error", "errors")}`,
  lintFailed: "style rules failed",
  verdict: {
    running: "Running your tests…",
    notRun: "No tests run yet",
    noCommand: "No tests found in this project",
    everything: "Everything passes",
    passHere: "All tests pass on this computer",
    noneRan: "No tests ran: the test command found no tests to run",
    passGithubBusy: "Tests pass, GitHub is still checking",
    lintClean: "The style-rule check is clean",
    failing: (n) => plural$2(n, "test", "tests") + " failing",
    testsFailing: "Tests are failing",
    testsTooLong: "Tests took too long and were stopped",
    testsNoStart: "Tests couldn't start",
    lintProblems: (n) => plural$2(n, "style-rule problem", "style-rule problems"),
    lintFailing: "The style-rule check found problems",
    lintTooLong: "The style-rule check took too long and was stopped",
    lintNoStart: "The style-rule check couldn't start",
    githubFailing: (n) => `${plural$2(n, "automatic check", "automatic checks")} failing on GitHub`,
    both: (tests, checks) => `${plural$2(tests, "test", "tests")} and ${plural$2(checks, "automatic check", "automatic checks")} on GitHub failing`
  },
  local: {
    title: "On this computer",
    tests: "Tests",
    lint: "Style-rule check (lint)",
    notRun: "not run yet",
    running: "running…",
    passed: "passed",
    nPassed: (n) => `${plural$2(n, "test", "tests")} passed`,
    nFailed: (failed, total) => `${failed} of ${total} failed`,
    failed: "failed",
    noneRan: "no tests ran",
    failedYet: (passed) => `failed · ${passed} passed`,
    clean: "clean",
    problems: (n) => plural$2(n, "problem", "problems"),
    tooLong: "took too long",
    noStart: "couldn't start",
    when: "Runs by itself after Claude changes a source file.",
    none: "Tests check by themselves that the code works. To get some, write “add tests to this project” in the chat. If you have tests and they were not found, put the command that runs them in test-badge's settings, in /plugin.",
    runBoth: "Run tests and style-rule check",
    runTests: "Run tests",
    runLint: "Run style-rule check",
    lookAgain: "Look again"
  },
  github: {
    title: "On GitHub",
    checked: (when) => `checked ${when}`,
    pr: (n) => `Change request #${n}`,
    noPr: "No change request (pull request) is being followed for this line of work. Once one is open, its automatic checks on GitHub show up here.",
    asking: "Asking GitHub…",
    starting: "No checks yet; GitHub may still be starting them.",
    noChecks: "GitHub reported no automatic checks for this change request. So nothing was tested there; only the tests on this computer count.",
    allSkipped: "GitHub skipped every check on this change request.",
    failing: (failing, total) => `${failing} of ${total} checks failed.`,
    running: (done, total) => `${done} of ${total} checks done, the rest still running.`,
    allPassed: (total) => total === 1 ? "The one check passed." : `All ${total} checks passed.`,
    stopped: (passed, total) => `${passed} of ${total} checks passed; stopped watching after 90 minutes.`,
    merged: "This change request was merged into the main line of work.",
    closed: "This change request was closed."
  },
  chips: { all: "All", unit: "Unit", e2e: "Full-flow", lint: "Style rules", typecheck: "Types" },
  suites: { unit: "unit test", e2e: "full-flow test", lint: "style-rule check", typecheck: "type check" },
  checkNames: { tests: "tests", lint: "style-rule check" },
  whyTimeout: "timed out",
  whyNotStarted: "couldn't start",
  whyUnread: "failed; couldn't tell where",
  noFile: "no file given",
  openAt: "Open where it failed",
  testCount: (count) => `${plural$2(count, "test", "tests")} failed`,
  problemCount: (count) => plural$2(count, "problem", "problems"),
  details: "Details",
  compileError: "code wouldn't build",
  paneTitle: "Tests",
  openCopied: (place) => `Couldn't open it, so copied ${place}`,
  openFailed: (place) => `Couldn't open ${place}`,
  fileGone: (path) => `${path} is no longer there`,
  openFileAt: (line) => `Open the file (line ${line})`,
  commandRunning: "test-badge: running the tests and the style-rule check",
  commandDetails: "test-badge: details opened",
  commandSwitched: (isOn) => `test-badge ${isOn ? "on" : "off"}`,
  commandHelp: "Runs the tests and the style-rule check by themselves after Claude edits code: on or off; run starts them now, details shows the results",
  consent: {
    header: "Tests",
    question: (commands, root) => `After each turn that edits code, run these on their own in ${root}?
${commands.join(`
`)}`,
    yes: "Yes, run them",
    no: "No"
  },
  fixLabel: "Ask Claude to fix it",
  fixSuggestion: "Fix the failing checks test-badge found",
  fixContext: (command, root) => `test-badge ran \`${command}\` in ${root} and it failed. Output:`,
  ci: {
    eyebrow: "GitHub",
    allPassed: (passed, total) => `GitHub ${passed}/${total} passed`,
    failing: (passed, total, failing) => `GitHub ${passed}/${total} · ${failing} failing`,
    running: (passed, total, pending) => `GitHub ${passed}/${total} · ${pending} running`,
    ended: (passed, total) => `GitHub ${passed}/${total} · stopped watching`,
    waiting: "Waiting for GitHub",
    merged: (n) => `Change request #${n} merged`,
    closed: (n) => `Change request #${n} closed`,
    states: { pending: "running", pass: "passed", fail: "failed", skipped: "skipped" },
    newTalk: (count) => `${count} new ${count === 1 ? "review or comment" : "reviews or comments"}`,
    logs: "Details",
    openPr: "Open change request",
    askFix: "Ask Claude to fix",
    dismiss: "Dismiss",
    cardHeadline: (names) => `Automatic checks on GitHub failed: ${names}`,
    more: (count) => `+${count}`,
    notifyPassed: (n, passed, total) => `Automatic checks on GitHub passed · #${n} · ${passed}/${total}`,
    notifyFailed: (n, names) => `Automatic checks on GitHub failed: ${names} · #${n}`,
    fixPrompt: (n, url, lines) => `CI failed on PR #${n} (${url}). Failing checks:
${lines}
Find the cause (for example with gh pr checks ${n} and gh run view --log-failed) and fix it.`
  }
};
const words$1 = () => pick$1({ en: EN$3, tr: TR$3 });

const SECOND$1 = 1000;
const MINUTE$1 = 60 * SECOND$1;
const HOUR = 60 * MINUTE$1;
const ranNone = (outcome) => outcome.status === "pass" && outcome.total === 0;
function ago(ms) {
  const { ago: says } = words$1();
  if (ms < MINUTE$1)
    return says.now;
  if (ms < HOUR)
    return says.m(Math.round(ms / MINUTE$1));
  return says.h(Math.round(ms / HOUR));
}
function isFailing(badge) {
  return [badge.tests, badge.lint].some((outcome) => outcome !== null && outcome.status !== "pass");
}
function failuresOf(badge) {
  return [...badge.tests?.failures ?? [], ...badge.lint?.failures ?? []];
}

const AUTO = { mode: "auto", isLight: false };
const NEUTRALS$1 = ["card", "inset", "line", "strong", "track", "hi", "mid", "lo", "on"];
const ROLES$1 = ["tide", "kiln", "iris", "moss", "amber", "flare", "orchid"];
const ROLE_FG = {
  tide: ["#7FB6E8", "#23629C"],
  kiln: ["#E58A5F", "#9C4423"],
  iris: ["#B19CF3", "#6243C4"],
  moss: ["#6FC593", "#1F6C42"],
  amber: ["#E9B949", "#7F5800"],
  flare: ["#F2727F", "#B32336"],
  orchid: ["#E07BC0", "#A2317B"]
};
const HEX_RADIX$1 = 16;
const alphaOf$1 = (hex, alpha) => `rgba(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), HEX_RADIX$1)).join(",")},${alpha})`;
function paletteOf(isLight) {
  const ink = (alpha) => isLight ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha})`;
  const [tint, line] = isLight ? [0.1, 0.32] : [0.16, 0.36];
  const swatch = (role) => {
    const fg = ROLE_FG[role][isLight ? 1 : 0];
    return { fg, tint: alphaOf$1(fg, tint), line: alphaOf$1(fg, line) };
  };
  const neutrals = isLight ? { on: "#FFFFFF", card: ink(0.04), inset: ink(0.04), line: ink(0.14), strong: ink(0.22), track: ink(0.08), hi: ink(0.9), mid: ink(0.68), lo: ink(0.56) } : { on: "rgba(0,0,0,.84)", card: ink(0.05), inset: ink(0.05), line: ink(0.14), strong: ink(0.24), track: ink(0.1), hi: ink(0.92), mid: ink(0.72), lo: ink(0.52) };
  return { ...neutrals, ...Object.fromEntries(ROLES$1.map((role) => [role, swatch(role)])) };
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
const varsOf = (palette) => [
  ...NEUTRALS$1.map((name) => `--${name}:${palette[name]}`),
  ...ROLES$1.flatMap((role) => [`--${role}:${palette[role].fg}`, `--${role}-t:${palette[role].tint}`, `--${role}-l:${palette[role].line}`])
].join(";");
function themeCss() {
  return `svg,.t-dark{${varsOf(DARK)}}.t-light{${varsOf(LIGHT)}}@media (prefers-color-scheme: light){.t-auto{${varsOf(LIGHT)}}}`;
}

function countsOf(checks) {
  const count = (state) => checks.filter((check) => check.state === state).length;
  const passed = count("pass");
  const failing = count("fail");
  const pending = count("pending");
  return { passed, failing, pending, total: passed + failing + pending };
}
const newTalkOf = (watch) => Math.max(0, watch.talk - watch.talkAtStart);

const CHECK_ROLE = { pending: "kiln", pass: "moss", fail: "flare", skipped: "lo" };

const SANS = `-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, system-ui, sans-serif`;
const MONO$1 = `ui-monospace, 'SF Mono', Menlo, monospace`;
const PX_PER_COLUMN$2 = 7;
const PANE_PX_PER_COLUMN = 9;
const MONO_EM = 0.6;
const BOLD_FROM = 600;
const BOLD_WIDEN = 1.06;
const ICON_GRID = 24;
const LABEL_FONT = { size: 12, weight: 600 };
const LIVE_DOT = 3;
const LIVE_GAP = 8;
const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const MOTION = [
  "@keyframes tm-breathe{0%,100%{opacity:1}50%{opacity:.45}}.breathe{animation:tm-breathe 1.8s steps(9,end) infinite}",
  "@keyframes tm-shimmer{0%,100%{opacity:.5}50%{opacity:1}}.shimmer{animation:tm-shimmer 1.4s steps(7,end) infinite}",
  "@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}"
].join("");
const ICONS = {
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  bell: '<path d="M18 16.5V11a6 6 0 1 0-12 0v5.5l-1.5 2h15z"/><path d="M10 21.2a2.3 2.3 0 0 0 4 0"/>',
  history: '<path d="M4.6 12.4a7.5 7.5 0 1 0 2.3-5.6"/><path d="M4.5 4.2v4.3h4.3"/><path d="M12 8.2V12l2.8 1.8"/>',
  flask: '<path d="M9.5 3.5h5M10.5 3.5v6.2L5.3 18.4a1.5 1.5 0 0 0 1.3 2.1h10.8a1.5 1.5 0 0 0 1.3-2.1l-5.2-8.7V3.5"/><path d="M7.6 15h8.8"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.8V12l3 2"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  chevron: '<path d="M10 7l5 5-5 5"/>'
};
const esc = (text) => text.replace(/[&<>"]/g, (ch) => ENTITIES[ch] ?? ch);
const px = (value) => String(Math.round(value * 10) / 10);
const NARROW_EM = 0.3;
const WIDE_EM = 0.72;
const OTHER_EM = 0.56;
function charEm(ch) {
  if (/[\s.,:;'|!il1()[\]ıjtf`]/.test(ch))
    return NARROW_EM;
  return /[A-ZÇĞİÖŞÜmwMW@%]/.test(ch) ? WIDE_EM : OTHER_EM;
}
function measure$1(text, font) {
  const chars = [...text];
  const em = font.isMono === true ? chars.length * MONO_EM : chars.reduce((sum, ch) => sum + charEm(ch), 0);
  const widen = (font.weight ?? 0) >= BOLD_FROM ? BOLD_WIDEN : 1;
  return em * font.size * widen;
}
function fit(text, width, font) {
  if (measure$1(text, font) <= width)
    return text;
  const chars = [...text];
  while (chars.length > 1 && measure$1(`${chars.join("")}…`, font) > width)
    chars.pop();
  return `${chars.join("")}…`;
}
function fitStart(text, width, font) {
  if (measure$1(text, font) <= width)
    return text;
  const chars = [...text];
  while (chars.length > 1 && measure$1(`…${chars.join("")}`, font) > width)
    chars.shift();
  return `…${chars.join("")}`;
}
function breakWord(word, width, font) {
  const pieces = [];
  let piece = "";
  for (const ch of word) {
    if (piece !== "" && measure$1(piece + ch, font) > width) {
      pieces.push(piece);
      piece = "";
    }
    piece += ch;
  }
  return piece === "" ? pieces : [...pieces, piece];
}
function wrapText(text, box) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean).flatMap((part) => breakWord(part, box.width, box.font))) {
    const tried = line === "" ? word : `${line} ${word}`;
    if (line !== "" && measure$1(tried, box.font) > box.width) {
      lines.push(line);
      line = word;
    } else
      line = tried;
  }
  if (line !== "")
    lines.push(line);
  if (lines.length <= box.maxLines)
    return lines;
  const kept = lines.slice(0, box.maxLines);
  kept[box.maxLines - 1] = fit(`${kept[box.maxLines - 1]} ${lines[box.maxLines]}`, box.width, box.font);
  return kept;
}
function svgWidth(columns, range) {
  const room = (columns - (range.reserve ?? 0)) * (range.isBand === true ? PX_PER_COLUMN$2 : PANE_PX_PER_COLUMN);
  return Math.round(Math.max(range.min, Math.min(range.max, room)));
}
function svgDoc$1(spec) {
  const { width, height } = spec;
  const style = `${themeCss()}text{font-family:${SANS};font-variant-numeric:tabular-nums}.mono{font-family:${MONO$1}}${MOTION}`;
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
function line$1(spec) {
  const dash = spec.dash === undefined ? "" : ` stroke-dasharray="${spec.dash}"`;
  return `<line x1="${px(spec.x1)}" y1="${px(spec.y1)}" x2="${px(spec.x2)}" y2="${px(spec.y2)}" stroke-width="1"${dash} style="stroke:var(--${spec.ink})"/>`;
}
function icon(name, at) {
  const scale = at.size / ICON_GRID;
  const width = (at.stroke ?? 1.75) / scale;
  return `<g transform="translate(${px(at.x)} ${px(at.y)}) scale(${scale})" fill="none" stroke-width="${px(width)}" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--${at.ink})">${ICONS[name]}</g>`;
}
function eyebrow(spec) {
  const isLive = spec.isLive === true;
  const dot = isLive ? `<circle class="breathe" cx="${px(spec.x + LIVE_DOT)}" cy="${px(spec.y - 4)}" r="${LIVE_DOT}" style="fill:var(--kiln)"/>` : "";
  const meta = spec.meta ?? "";
  const right = meta === "" ? "" : text({ size: 12, x: spec.x + spec.width, y: spec.y, text: meta, ink: "lo", anchor: "end" });
  return dot + text({ ...LABEL_FONT, x: spec.x + (isLive ? LIVE_DOT * 2 + LIVE_GAP : 0), y: spec.y, text: spec.label, ink: "lo" }) + right;
}
const PART_H = 36;
const partHead = (spec) => line$1({ x1: 0, y1: 0.5, x2: spec.width, y2: 0.5, ink: "line" }) + eyebrow({ x: 0, y: 25, width: spec.width, label: spec.label, meta: spec.meta, isLive: spec.isLive });
function fileBadge(spec) {
  const name = spec.path.split("/").pop() ?? spec.path;
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
  const label = upper(ext === "" ? "·" : ext.slice(0, 3));
  return rect({ x: spec.x, y: spec.y, w: 26, h: 16, rx: 4, fill: "track" }) + text({ size: 9.5, weight: 700, isMono: true, x: spec.x + 13, y: spec.y + 11.5, text: label, ink: "lo", anchor: "middle" });
}
function bar(spec) {
  const radius = spec.height / 2;
  const track = rect({ x: spec.x, y: spec.y, w: spec.width, h: spec.height, rx: radius, fill: "track" });
  if (spec.value <= 0)
    return track;
  const width = Math.max(spec.height, spec.width * Math.min(spec.value, spec.total) / Math.max(1, spec.total));
  return track + rect({ x: spec.x, y: spec.y, w: width, h: spec.height, rx: radius, fill: spec.ink }).replace("<rect", '<rect data-m-fill=""');
}

const SECOND = 1000;
const SUITE_ORDER = ["unit", "e2e", "typecheck", "lint"];
const CHIPS = ["all", "unit", "e2e", "lint", "typecheck"];
const suiteTag = (suite) => words$1().suites[suite];
function failedOf(outcome) {
  if (outcome.passed === null || outcome.total === null)
    return null;
  const failed = outcome.total - outcome.passed;
  return outcome.status === "fail" && failed <= 0 ? null : failed;
}
function runMeta(badge, now) {
  if (badge.isRunning || badge.finishedAt === null)
    return "";
  return `${ago(now - badge.finishedAt)} · ${words$1().took(Math.max(1, Math.round(badge.durationMs / SECOND)))}`;
}
function chipsOf(badge, current = "all") {
  const all = failuresOf(badge);
  const counted = CHIPS.map((filter) => ({ filter, label: words$1().chips[filter], count: filter === "all" ? all.length : all.filter((item) => item.suite === filter).length }));
  return counted.filter((chip) => chip.filter === "all" || chip.filter === current || chip.count > 0);
}
function groupsOf$1(badge, filter) {
  const kept = failuresOf(badge).filter((item) => filter === "all" || item.suite === filter);
  const sorted = [...kept].sort((a, b) => SUITE_ORDER.indexOf(a.suite) - SUITE_ORDER.indexOf(b.suite));
  const files = [...new Set(sorted.map((item) => item.file))];
  return files.map((file) => ({ file, failures: sorted.filter((item) => item.file === file) }));
}
function failureCount(failures) {
  const says = words$1();
  return failures.every((item) => item.suite === "unit" || item.suite === "e2e") ? says.testCount(failures.length) : says.problemCount(failures.length);
}
function durationText(ms) {
  if (ms === null || ms === undefined)
    return "";
  if (ms < 1)
    return "<1 ms";
  return ms < SECOND ? `${Math.round(ms)} ms` : words$1().seconds(ms, SECOND);
}
function spanOf(failure) {
  const name = (failure.file ?? "").split("/").pop() ?? "";
  if (name === "")
    return failure.line === null ? "—" : `:${failure.line}`;
  return failure.line === null ? name : `${name}:${failure.line}`;
}
const HASH_SEED = 5381;
const HASH_MUL = 33;
const ID_RADIX = 36;
function failureId(failure) {
  const words = `${failure.suite}:${failure.file ?? "-"}:${failure.line ?? "-"}:${failure.name}:${failure.message}`;
  let hash = HASH_SEED;
  for (const char of words)
    hash = hash * HASH_MUL + char.charCodeAt(0) >>> 0;
  return hash.toString(ID_RADIX);
}

const hasNoCommand = (commands) => commands !== null && commands.test === null && commands.lint === null;
function commandText(argv) {
  if (argv === null)
    return null;
  return argv[0] === "/bin/sh" ? argv[2] ?? "" : argv.join(" ");
}
const isOver = (ci) => ci.phase === "merged" || ci.phase === "closed";
const failingOnGithub = (ci) => ci === null || isOver(ci) ? 0 : countsOf(ci.checks).failing;
function localTrouble({ tests, lint }) {
  const says = words$1().verdict;
  if (tests?.status === "timeout")
    return { sentence: says.testsTooLong, tone: "amber", failed: null };
  if (tests?.status === "error")
    return { sentence: says.testsNoStart, tone: "amber", failed: null };
  if (tests?.status === "fail") {
    const failed = failedOf(tests);
    return { sentence: failed === null ? says.testsFailing : says.failing(failed), tone: "flare", failed };
  }
  if (lint === null || lint.status === "pass")
    return null;
  if (lint.status === "timeout")
    return { sentence: says.lintTooLong, tone: "amber", failed: null };
  if (lint.status === "error")
    return { sentence: says.lintNoStart, tone: "amber", failed: null };
  return { sentence: lint.errors !== null && lint.errors > 0 ? says.lintProblems(lint.errors) : says.lintFailing, tone: "amber", failed: null };
}
function passing({ badge, ci }) {
  const says = words$1().verdict;
  if (badge.tests !== null && ranNone(badge.tests))
    return { sentence: says.noneRan, tone: "amber" };
  if (ci !== null && (ci.phase === "passed" || ci.phase === "merged"))
    return { sentence: says.everything, tone: "moss" };
  if (ci !== null && countsOf(ci.checks).pending > 0)
    return { sentence: says.passGithubBusy, tone: "neutral" };
  return { sentence: badge.tests === null ? says.lintClean : says.passHere, tone: "moss" };
}
function verdictOf$1(state) {
  const says = words$1().verdict;
  const { badge, ci, commands } = state;
  if (badge.isRunning)
    return { sentence: says.running, tone: "kiln" };
  const onGithub = failingOnGithub(ci);
  const trouble = localTrouble(badge);
  if (trouble !== null)
    return trouble.failed !== null && onGithub > 0 ? { sentence: says.both(trouble.failed, onGithub), tone: "flare" } : { sentence: trouble.sentence, tone: trouble.tone };
  if (onGithub > 0)
    return { sentence: says.githubFailing(onGithub), tone: "flare" };
  if (badge.finishedAt === null)
    return { sentence: hasNoCommand(commands) ? says.noCommand : says.notRun, tone: "neutral" };
  return passing(state);
}
function testsResult(outcome) {
  const says = words$1().local;
  if (outcome.status === "timeout")
    return { result: says.tooLong, state: "fail", role: "amber" };
  if (outcome.status === "error")
    return { result: says.noStart, state: "fail", role: "amber" };
  if (ranNone(outcome))
    return { result: says.noneRan, state: "skipped", role: "amber" };
  if (outcome.status === "pass")
    return { result: outcome.total === null ? says.passed : says.nPassed(outcome.total), state: "pass", role: "moss" };
  const failed = failedOf(outcome);
  if (failed !== null)
    return { result: says.nFailed(failed, outcome.total), state: "fail", role: "flare" };
  return { result: outcome.passed === null ? says.failed : says.failedYet(outcome.passed), state: "fail", role: "flare" };
}
function lintResult(outcome) {
  const says = words$1().local;
  if (outcome.status === "timeout")
    return { result: says.tooLong, state: "fail", role: "amber" };
  if (outcome.status === "error")
    return { result: says.noStart, state: "fail", role: "amber" };
  if (outcome.status === "pass")
    return { result: says.clean, state: "pass", role: "moss" };
  return { result: outcome.errors !== null && outcome.errors > 0 ? says.problems(outcome.errors) : says.failed, state: "fail", role: "amber" };
}
const IDLE = () => ({ result: words$1().local.notRun, state: "skipped", role: "lo" });
const RUNNING = () => ({ result: words$1().local.running, state: "pending", role: "kiln" });
function localRowsOf({ badge, commands }) {
  const says = words$1().local;
  if (hasNoCommand(commands) && badge.finishedAt === null)
    return [];
  const testCommand = commandText(commands?.test ?? null);
  const lintCommand = commandText(commands?.lint ?? null);
  const hasLint = lintCommand !== null || badge.lint !== null;
  const hasTests = testCommand !== null || badge.tests !== null || commands === null;
  const tests = { name: says.tests, command: testCommand, ...badge.isRunning ? RUNNING() : badge.tests === null ? IDLE() : testsResult(badge.tests) };
  const lint = { name: says.lint, command: lintCommand, ...badge.isRunning ? RUNNING() : badge.lint === null ? IDLE() : lintResult(badge.lint) };
  return [...hasTests ? [tests] : [], ...hasLint ? [lint] : []];
}
function runLabelOf(commands) {
  const says = words$1().local;
  if (hasNoCommand(commands))
    return says.lookAgain;
  if (commands?.test === null)
    return says.runLint;
  return commands === null || commands.lint === null ? says.runTests : says.runBoth;
}
function checksSentence(ci) {
  const says = words$1().github;
  const { passed, failing, pending, total } = countsOf(ci.checks);
  if (ci.phase === "merged")
    return says.merged;
  if (ci.phase === "closed")
    return says.closed;
  if (ci.checks.length > 0 && total === 0)
    return says.allSkipped;
  if (total === 0) {
    if (ci.phase === "watching")
      return ci.checkedAt === null ? says.asking : says.starting;
    return says.noChecks;
  }
  if (failing > 0)
    return says.failing(failing, total);
  if (ci.phase === "ended")
    return says.stopped(passed, total);
  return pending > 0 ? says.running(total - pending, total) : says.allPassed(total);
}
function githubSentence(ci) {
  const talk = newTalkOf(ci);
  return talk > 0 ? `${checksSentence(ci)} ${words$1().ci.newTalk(talk)}.` : checksSentence(ci);
}

const NAME$1 = { size: 13, weight: 500 };
const STATE = { size: 13 };
const PR = { size: 13, weight: 560 };
const BODY = { size: 13 };
const BODY_LINE = 19;
const PR_BASE = 16;
const BODY_GAP = 21;
const TITLE_LINES = 2;
const SENTENCE_LINES = 6;
const BOTTOM$1 = 6;
const WRAP_SLACK$1 = 12;
const ROW_H = 24;
const DOT_X = 5;
const DOT_R = 4;
const NAME_X = 20;
const STATE_GAP = 12;
const wrapped = (lines, spec) => lines.map((one, n) => text({ ...BODY, x: 0, y: spec.y + n * BODY_LINE, text: one, ink: spec.ink })).join("");
function ciHeadSvg(frame, spec) {
  const { watch } = spec;
  const says = words$1().github;
  const meta = watch.checkedAt === null ? "" : says.checked(ago(spec.now - watch.checkedAt));
  const pr = says.pr(watch.number);
  const box = { width: frame.width - WRAP_SLACK$1, font: BODY };
  const titles = wrapText(watch.title, { ...box, maxLines: TITLE_LINES });
  const sentence = githubSentence(watch);
  const sentences = wrapText(sentence, { ...box, maxLines: SENTENCE_LINES });
  const titleY = PART_H + PR_BASE + BODY_GAP;
  const sentenceY = titleY + titles.length * BODY_LINE + (BODY_GAP - BODY_LINE);
  const height = sentenceY + (sentences.length - 1) * BODY_LINE + BOTTOM$1;
  const body = partHead({ width: frame.width, label: says.title, meta, isLive: watch.phase === "watching" }) + text({ ...PR, x: 0, y: PART_H + PR_BASE, text: pr, ink: "hi" }) + wrapped(titles, { y: titleY, ink: "mid" }) + wrapped(sentences, { y: sentenceY, ink: "mid" });
  return { source: svgDoc$1({ width: frame.width, height, mode: frame.mode, body }), width: frame.width, height, alt: `${says.title}. ${pr}: ${watch.title}. ${sentence}` };
}
function noPrSvg(frame) {
  const says = words$1().github;
  const lines = wrapText(says.noPr, { width: frame.width - WRAP_SLACK$1, font: BODY, maxLines: SENTENCE_LINES });
  const height = PART_H + PR_BASE + (lines.length - 1) * BODY_LINE + BOTTOM$1;
  const body = partHead({ width: frame.width, label: says.title }) + wrapped(lines, { y: PART_H + PR_BASE, ink: "lo" });
  return { source: svgDoc$1({ width: frame.width, height, mode: frame.mode, body }), width: frame.width, height, alt: `${says.title}. ${says.noPr}` };
}
function dotOf(state, at) {
  const mid = at.cy;
  const role = at.role ?? CHECK_ROLE[state];
  if (state === "pending") {
    return `<circle cx="${DOT_X}" cy="${mid}" r="${DOT_R - 0.75}" fill="none" stroke-width="1.5" style="stroke:var(--${role})"/>` + `<circle class="breathe" cx="${DOT_X}" cy="${mid}" r="1.75" style="fill:var(--${role})"/>`;
  }
  if (state === "skipped") {
    return `<circle cx="${DOT_X}" cy="${mid}" r="${DOT_R - 0.75}" fill="none" stroke-width="1.5" style="stroke:var(--strong)"/>` + line$1({ x1: DOT_X - 1.75, y1: mid, x2: DOT_X + 1.75, y2: mid, ink: "lo" });
  }
  const glyph = icon(state === "pass" ? "check" : "x", { x: DOT_X - 3, y: mid - 3, size: 6, ink: "on", stroke: 1.5 });
  return `<circle cx="${DOT_X}" cy="${mid}" r="${DOT_R}" style="fill:var(--${role})"/>${glyph}`;
}
function checkRowSvg(frame, spec) {
  const { check } = spec;
  const label = words$1().ci.states[check.state];
  const room = frame.width - NAME_X - measure$1(label, STATE) - STATE_GAP;
  const rails = [
    spec.isFirst ? "" : rect({ x: DOT_X - 0.5, y: 0, w: 1, h: ROW_H / 2 - DOT_R - 1, fill: "strong" }),
    spec.isLast ? "" : rect({ x: DOT_X - 0.5, y: ROW_H / 2 + DOT_R + 1, w: 1, h: ROW_H / 2 - DOT_R - 1, fill: "strong" })
  ].join("");
  const body = rails + dotOf(check.state, { cy: ROW_H / 2 }) + text({ ...NAME$1, x: NAME_X, y: 16.5, text: fit(check.name, room, NAME$1), ink: check.state === "skipped" ? "lo" : "hi" }) + text({ ...STATE, x: frame.width, y: 16.5, text: label, ink: check.state === "pass" ? "lo" : CHECK_ROLE[check.state], anchor: "end" });
  const source = svgDoc$1({ width: frame.width, height: ROW_H, mode: frame.mode, body });
  return { source, width: frame.width, height: ROW_H, alt: `${check.name}: ${label}` };
}

const motion$1 = paneMotion();
function picture(ui, drawing, key, opts) {
  const { Svg } = ui;
  return h(Svg, {
    key,
    ...motion$1.pic(key, drawing, opts)
  });
}

const WIDTH$1 = { min: 300, max: 880 };
const ROW_WIDTH = { min: 220, max: 860, reserve: 8 };
const GLYPH = { pending: "◐", pass: "✓", fail: "✕", skipped: "–" };
const look = (role) => role === "lo" ? { dimColor: true } : { color: THEME_KEY[role] };
const logsLink = (ui, check, index) => {
  const { Link } = ui;
  return check.link === null ? null : h(Link, {
    key: `tb-ci-link-${index}`,
    href: check.link,
    label: words$1().ci.logs
  });
};
const headShows = (ci, frame) => ({ frame, number: ci.number, title: ci.title, phase: ci.phase, checks: ci.checks, talk: newTalkOf(ci), isChecked: ci.checkedAt !== null });
function richSection(ui, view) {
  const { Box, Link } = ui;
  const frame = { width: svgWidth(view.columns, WIDTH$1), mode: view.theme.mode };
  const rowFrame = { width: svgWidth(view.columns, ROW_WIDTH), mode: view.theme.mode };
  const { checks } = view.ci;
  return h(Box, {
    key: "tb-ci",
    flexDirection: "column",
    rowGap: 1
  }, picture(ui, ciHeadSvg(frame, { watch: view.ci, now: view.now }), "tb-ci-head", { shows: headShows(view.ci, frame) }), checks.length > 0 && h(Box, {
    key: "tb-ci-checks",
    flexDirection: "column"
  }, checks.map((check, index) => h(Box, {
    key: `tb-ci-row-${index}`,
    flexDirection: "row",
    alignItems: "center",
    columnGap: 1
  }, picture(ui, checkRowSvg(rowFrame, { check, isFirst: index === 0, isLast: index === checks.length - 1 }), `tb-ci-svg-${check.name}`), logsLink(ui, check, index)))), h(Box, {
    flexDirection: "row"
  }, h(Link, {
    key: "tb-ci-pr",
    href: view.ci.url,
    label: words$1().ci.openPr
  })));
}
function textSection(ui, view) {
  const { Box, Text, Link } = ui;
  const { ci } = view;
  const says = words$1().github;
  return h(Box, {
    key: "tb-ci",
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row",
    justifyContent: "space-between",
    columnGap: 1
  }, h(Text, {
    bold: true
  }, ci.phase === "watching" ? h(Text, {
    color: "claude"
  }, "◐ ") : null, says.title), h(Text, {
    dimColor: true
  }, ci.checkedAt === null ? "" : says.checked(ago(view.now - ci.checkedAt)))), h(Text, {
    bold: true
  }, says.pr(ci.number)), h(Text, {
    wrap: "truncate"
  }, ci.title), h(Text, {
    dimColor: true,
    wrap: "wrap"
  }, githubSentence(ci)), ci.checks.map((check, index) => h(Box, {
    key: `tb-ci-row-${index}`,
    flexDirection: "row",
    columnGap: 1,
    paddingLeft: 2
  }, h(Text, {
    ...look(CHECK_ROLE[check.state])
  }, GLYPH[check.state]), h(Box, {
    flexShrink: 1
  }, h(Text, {
    wrap: "truncate",
    dimColor: check.state === "skipped"
  }, check.name)), h(Text, {
    dimColor: true
  }, words$1().ci.states[check.state]), logsLink(ui, check, index))), h(Box, {
    flexDirection: "row"
  }, h(Link, {
    key: "tb-ci-pr",
    href: ci.url,
    label: words$1().ci.openPr
  })));
}
function ciPart(ui, view) {
  const { ci } = view;
  if (ci !== null)
    return view.isRich ? richSection(ui, { ...view, ci }) : textSection(ui, { ...view, ci });
  const { Box, Text } = ui;
  if (view.isRich)
    return picture(ui, noPrSvg({ width: svgWidth(view.columns, WIDTH$1), mode: view.theme.mode }), "tb-ci-none");
  return h(Box, {
    key: "tb-ci",
    flexDirection: "column"
  }, h(Text, {
    bold: true
  }, words$1().github.title), h(Text, {
    dimColor: true,
    wrap: "wrap"
  }, words$1().github.noPr));
}

const VERDICT = { size: 16, weight: 600 };
const VERDICT_LINE = 22;
const VERDICT_BASE = 18;
const VERDICT_LINES = 3;
const NAME = { size: 13, weight: 500 };
const RESULT = { size: 13 };
const COMMAND = { size: 12, isMono: true };
const NOTE = { size: 13 };
const NOTE_LINE = 19;
const NOTE_LINES = 8;
const LOCAL_ROW_H = 42;
const BARE_ROW_H = 26;
const LOCAL_NAME_BASE = 16;
const LOCAL_COMMAND_BASE = 33;
const LOCAL_DOT_Y = 12;
const LOCAL_NAME_X = 20;
const LOCAL_GAP = 12;
const METER_H = 4;
const METER_ROOM = 10;
const WRAP_SLACK = 12;
const NOTE_GAP = 18;
const BOTTOM = 6;
const TITLE$1 = { size: 13, weight: 560 };
const META = { size: 13 };
const PATH = { size: 13, weight: 560 };
const FILE_H = 26;
const EDGE = 8;
const inkOf = (tone) => tone === "neutral" ? "hi" : tone;
function verdictSvg(frame, verdict) {
  const lines = wrapText(verdict.sentence, { width: frame.width, font: VERDICT, maxLines: VERDICT_LINES });
  const body = lines.map((line, n) => text({ ...VERDICT, x: 0, y: VERDICT_BASE + n * VERDICT_LINE, text: line, ink: inkOf(verdict.tone) }));
  const height = VERDICT_BASE + (lines.length - 1) * VERDICT_LINE + BOTTOM;
  return { source: svgDoc$1({ width: frame.width, height, mode: frame.mode, body: body.join("") }), width: frame.width, height, alt: verdict.sentence };
}
function localRow(frame, row, spec) {
  const { top, meter } = spec;
  const room = frame.width - LOCAL_NAME_X - measure$1(row.result, RESULT) - LOCAL_GAP;
  const command = row.command === null ? "" : text({ ...COMMAND, x: LOCAL_NAME_X, y: top + LOCAL_COMMAND_BASE, text: fit(row.command, frame.width - LOCAL_NAME_X, COMMAND), ink: "lo" });
  const svg = dotOf(row.state, { cy: top + LOCAL_DOT_Y, role: row.role }) + text({ ...NAME, x: LOCAL_NAME_X, y: top + LOCAL_NAME_BASE, text: fit(row.name, room, NAME), ink: "hi" }) + text({ ...RESULT, x: frame.width, y: top + LOCAL_NAME_BASE, text: row.result, ink: row.role, anchor: "end" }) + command;
  const height = row.command === null ? BARE_ROW_H : LOCAL_ROW_H;
  if (meter === null)
    return { svg, height };
  const drawn = bar({ x: LOCAL_NAME_X, y: top + height - METER_H / 2, width: frame.width - LOCAL_NAME_X, height: METER_H, total: meter.total, value: meter.passed, ink: meter.passed === meter.total ? "moss" : "lo" });
  return { svg: svg + drawn, height: height + METER_ROOM };
}
function localPartSvg(frame, part) {
  const rows = [];
  let y = PART_H;
  for (const [index, row] of part.rows.entries()) {
    const drawn = localRow(frame, row, { top: y, meter: index === 0 ? part.meter : null });
    rows.push(drawn.svg);
    y += drawn.height;
  }
  const notes = wrapText(part.note, { width: frame.width - WRAP_SLACK, font: NOTE, maxLines: NOTE_LINES });
  const noteSvg = notes.map((line, n) => text({ ...NOTE, x: 0, y: y + NOTE_GAP + n * NOTE_LINE, text: line, ink: part.rows.length === 0 ? "mid" : "lo" }));
  const height = y + NOTE_GAP + (notes.length - 1) * NOTE_LINE + BOTTOM;
  const body = partHead({ width: frame.width, label: part.title, meta: part.meta, isLive: part.isLive }) + rows.join("") + noteSvg.join("");
  const said = part.rows.map((row) => `${row.name}${row.command === null ? "" : ` (${row.command})`}: ${row.result}`);
  return { source: svgDoc$1({ width: frame.width, height, mode: frame.mode, body }), width: frame.width, height, alt: [part.title, ...said, part.note].join(". ") };
}
function fileHeadSvg(frame, spec) {
  const { count } = spec;
  const room = frame.width - 34 - measure$1(count, META) - EDGE;
  const path = spec.file ?? words$1().noFile;
  const cut = path.lastIndexOf("/");
  const name = fit(path.slice(cut + 1), room, PATH);
  const dir = fitStart(path.slice(0, cut + 1), Math.max(0, room - measure$1(name, PATH)), { size: PATH.size });
  const body = fileBadge({ x: 0, y: 5, path }) + runs({ x: 34, y: 17.5, size: PATH.size, parts: [{ text: dir === "…" ? "" : dir, ink: "lo", weight: 500 }, { text: name, ink: "hi", weight: PATH.weight }] }) + text({ ...META, x: frame.width - EDGE, y: 17.5, text: count, ink: "lo", anchor: "end" });
  return { source: svgDoc$1({ width: frame.width, height: FILE_H, mode: frame.mode, body }), width: frame.width, height: FILE_H, alt: `${path}: ${count}` };
}
function tailHeadSvg(frame, title) {
  const body = icon("x", { x: 0, y: 5, size: 16, ink: "flare", stroke: 1.5 }) + text({ ...TITLE$1, x: 24, y: 16.5, text: fit(title, frame.width - 24, TITLE$1), ink: "hi" });
  return { source: svgDoc$1({ width: frame.width, height: FILE_H, mode: frame.mode, body }), width: frame.width, height: FILE_H, alt: title };
}

const LINE_WIDTH = 4;
const ROW_INDENT$1 = 4;
const ROW_GLYPH = "› ";
const NAME_GAP = "  ";
const MESSAGE_INDENT = ROW_GLYPH.length + LINE_WIDTH + NAME_GAP.length;
const BAR_MAX$2 = 40;
const BAR_MIN$2 = 8;
const colorOf = (tone) => tone === "neutral" ? { dimColor: true } : { color: THEME_KEY[tone] };
const clip = (text, max) => text.length > max ? `${text.slice(0, Math.max(1, max - 1))}…` : text;
function unplacedOf(spec) {
  const { outcome } = spec;
  if (outcome === null || outcome.status === "pass" || outcome.failures.length > 0)
    return null;
  const says = words$1();
  const why = { timeout: says.whyTimeout, error: says.whyNotStarted };
  return { title: `${says.checkNames[spec.name]} ${why[outcome.status] ?? says.whyUnread}`, lines: outcome.tail };
}
function chipRow(ui, view) {
  const { Box, Button, Text } = ui;
  return h(Box, {
    flexDirection: "row",
    columnGap: 1,
    flexWrap: "wrap"
  }, chipsOf(view.badge, view.filter).map((chip) => h(Box, {
    key: `tb-chip-${chip.filter}`,
    flexDirection: "row",
    alignItems: "center"
  }, h(Button, {
    key: `tb-filter-${chip.filter}`,
    label: chip.label,
    plain: true,
    dimColor: chip.filter !== view.filter,
    onPress: () => view.onFilter(chip.filter)
  }), h(Text, {
    dimColor: true
  }, String(chip.count)))));
}
function rerunRow(ui, view) {
  const { Box, Button } = ui;
  return h(Box, {
    flexDirection: "row"
  }, h(Button, {
    key: "tb-rerun",
    variant: "secondary",
    hotkey: "r",
    label: runLabelOf(view.commands),
    onPress: view.onRerun
  }));
}
function barText(ui, view) {
  const { Box, Text } = ui;
  const tests = view.badge.tests;
  if (tests === null || tests.total === null || tests.passed === null || tests.total === 0)
    return null;
  const width = Math.max(BAR_MIN$2, Math.min(BAR_MAX$2, view.columns - 2));
  const passed = Math.round(width * tests.passed / tests.total);
  return h(Box, {
    flexDirection: "row"
  }, h(Text, {
    color: "success"
  }, "━".repeat(passed)), h(Text, {
    color: "error"
  }, "━".repeat(width - passed)));
}
function rowText(ui, view, failure) {
  const { Box, Text, Button } = ui;
  const id = failureId(failure);
  const line = failure.line === null ? "" : String(failure.line);
  const meta = [suiteTag(failure.suite), durationText(failure.durationMs)].filter((part) => part !== "").join(" · ");
  const label = clip(`${ROW_GLYPH}${line.padStart(LINE_WIDTH)}${NAME_GAP}${failure.name}`, view.columns - ROW_INDENT$1 - meta.length - 2);
  return h(Box, {
    key: `tb-row-${id}`,
    flexDirection: "column",
    paddingLeft: ROW_INDENT$1
  }, h(Box, {
    flexDirection: "row",
    columnGap: 1
  }, failure.file === null ? h(Text, null, label) : h(Button, {
    key: `tb-open-${id}`,
    plain: true,
    label,
    onPress: () => view.onOpen(failure)
  }), h(Text, {
    dimColor: true
  }, meta)), failure.message !== "" && h(Box, {
    paddingLeft: MESSAGE_INDENT
  }, h(Text, {
    dimColor: true,
    wrap: "wrap"
  }, failure.message)));
}
function failuresText(ui, view) {
  const { Box, Text } = ui;
  return groupsOf$1(view.badge, view.filter).map((group) => h(Box, {
    key: `tb-file-${group.file ?? "-"}`,
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row",
    columnGap: 1
  }, h(Text, {
    bold: true,
    wrap: "truncate-start"
  }, `  ${group.file ?? words$1().noFile}`), h(Text, {
    dimColor: true
  }, `· ${failureCount(group.failures)}`)), group.failures.map((failure) => rowText(ui, view, failure))));
}
function tailText(ui, spec) {
  const { Box, Text } = ui;
  const unplaced = unplacedOf(spec);
  if (unplaced === null)
    return null;
  return h(Box, {
    key: `tb-tail-${spec.name}`,
    flexDirection: "column"
  }, h(Text, {
    bold: true
  }, unplaced.title), unplaced.lines.map((line, index) => h(Text, {
    key: `tb-tail-${spec.name}-${index}`,
    dimColor: true,
    wrap: "wrap"
  }, `   ${line}`)));
}
function textPane(ui, view) {
  const { Box, Text } = ui;
  const { badge } = view;
  const state = { badge, ci: view.ci, commands: view.commands };
  const verdict = verdictOf$1(state);
  const rows = localRowsOf(state);
  const says = words$1().local;
  return h(Box, {
    flexDirection: "column"
  }, h(Box, {
    key: "tb-verdict"
  }, h(Text, {
    bold: true,
    wrap: "wrap",
    ...verdict.tone === "neutral" ? {} : colorOf(verdict.tone)
  }, verdict.sentence)), h(Text, null, " "), h(Box, {
    flexDirection: "row",
    justifyContent: "space-between",
    columnGap: 1
  }, h(Text, {
    bold: true
  }, badge.isRunning ? h(Text, {
    color: "claude"
  }, "◐ ") : null, says.title), h(Text, {
    dimColor: true
  }, runMeta(badge, view.now))), rows.map((row) => h(Box, {
    key: `tb-local-${row.name}`,
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row",
    columnGap: 1
  }, h(Text, {
    ...look(row.role)
  }, GLYPH[row.state]), h(Text, null, row.name), h(Text, {
    ...look(row.role)
  }, row.result)), row.command !== null && h(Text, {
    dimColor: true,
    wrap: "truncate"
  }, `  ${row.command}`))), barText(ui, view), h(Text, {
    dimColor: true,
    wrap: "wrap"
  }, rows.length === 0 ? says.none : says.when), h(Text, null, " "), isFailing(badge) && chipRow(ui, view), isFailing(badge) && failuresText(ui, view), isFailing(badge) && view.filter === "all" && tailText(ui, { name: "tests", outcome: badge.tests }), isFailing(badge) && view.filter === "all" && tailText(ui, { name: "lint", outcome: badge.lint }), isFailing(badge) && h(Text, null, " "), rerunRow(ui, view), h(Text, null, " "), ciPart(ui, view));
}

const failingPaths = (badge) => [...new Set(failuresOf(badge).flatMap((failure) => failure.file === null ? [] : [absoluteOf(badge, failure.file)]))];
const absoluteOf = (badge, file) => /^([A-Za-z]:)?\//.test(file) || badge.root === null ? file : `${badge.root}/${file}`;
function isInside(view, path) {
  if (!view.files)
    return false;
  const real = view.files.peeks[path]?.realPath;
  return fileSide(path, { cwd: view.files.cwd, ...real ? { realPath: real } : {} }) === "inside";
}
const ROW_INDENT = 2;
const WIDTH = { min: 300, max: 880 };
function failureRow(ui, view, failure) {
  const { Box, Text } = ui;
  const meta = [suiteTag(failure.suite), durationText(failure.durationMs)].filter((part) => part !== "").join(" · ");
  const head = [
    h(Text, {
      key: "name"
    }, h(Text, {
      mono: true,
      dimColor: true,
      size: "footnote"
    }, `${spanOf(failure)}  `), h(Text, {
      weight: "semibold"
    }, failure.name))
  ];
  const body = [
    meta === "" ? null : h(Text, {
      key: "meta",
      dimColor: true,
      size: "footnote"
    }, meta),
    failure.message === "" ? null : h(Text, {
      key: "message",
      mono: true,
      dimColor: true,
      size: "footnote"
    }, failure.message)
  ];
  const id = failureId(failure);
  if (failure.file !== null && isInside(view, absoluteOf(view.badge, failure.file))) {
    const link = h(ui.Markdown, {
      key: `tb-open-${id}`,
      text: fileLink(words$1().openFileAt(failure.line ?? 1), absoluteOf(view.badge, failure.file))
    });
    return h(Box, {
      key: `tb-press-${id}`,
      flexDirection: "column"
    }, h(Box, {
      flexDirection: "row",
      columnGap: 1,
      flexWrap: "wrap"
    }, head), link, body);
  }
  if (failure.file === null)
    return h(Box, {
      key: `tb-press-${id}`,
      flexDirection: "column"
    }, h(Box, {
      flexDirection: "row",
      columnGap: 1,
      flexWrap: "wrap"
    }, head), body);
  return ActionRow(ui, { box: `tb-press-${id}`, key: `tb-open-${id}`, label: words$1().openAt, head, body, onPress: () => view.onOpen(failure) });
}
function groupTree(ui, view, group) {
  const { Box } = ui;
  const head = fileHeadSvg({ width: svgWidth(view.columns, WIDTH), mode: view.theme.mode }, { file: group.file, count: failureCount(group.failures) });
  const pic = picture(ui, head, `tb-head-${group.file ?? "-"}`);
  const path = group.file === null ? "" : absoluteOf(view.badge, group.file);
  const peek = view.files?.peeks[path];
  const foot = path === "" ? undefined : footOf(path, { isInside: isInside(view, path), ...view.files?.editor ? { editor: view.files.editor } : {} });
  const card = { ...peek ? { peek } : {}, isCardless: view.files?.isCardless !== false, isAbove: true, ...foot ? { foot } : {} };
  const shown = withPreview(ui, { key: `tb-peek-${group.file ?? "-"}`, now: view.now, ...card, children: pic });
  return h(Box, {
    key: `tb-file-${group.file ?? "-"}`,
    flexDirection: "column"
  }, shown, group.failures.map((failure) => h(Box, {
    key: `tb-row-${failureId(failure)}`,
    flexDirection: "column",
    paddingLeft: ROW_INDENT,
    paddingBottom: 1
  }, failureRow(ui, view, failure))));
}
function tailTree(ui, view, spec) {
  const { Box, Text } = ui;
  const unplaced = unplacedOf(spec);
  if (unplaced === null)
    return null;
  const drawing = tailHeadSvg({ width: svgWidth(view.columns, WIDTH), mode: view.theme.mode }, unplaced.title);
  return h(Box, {
    key: `tb-tail-${spec.name}`,
    flexDirection: "column"
  }, picture(ui, drawing, `tb-tail-head-${spec.name}`), unplaced.lines.map((line, index) => h(Text, {
    key: `tb-tail-${spec.name}-${index}`,
    dimColor: true,
    wrap: "wrap"
  }, `   ${line}`)));
}
function failuresTree(ui, view) {
  const { Box } = ui;
  if (!isFailing(view.badge))
    return null;
  return h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, chipRow(ui, view), groupsOf$1(view.badge, view.filter).map((group) => groupTree(ui, view, group)), view.filter === "all" && tailTree(ui, view, { name: "tests", outcome: view.badge.tests }), view.filter === "all" && tailTree(ui, view, { name: "lint", outcome: view.badge.lint }));
}
function meterOf({ tests, ...badge }) {
  if (badge.isRunning || tests === null || tests.total === null || tests.passed === null || tests.total === 0)
    return null;
  return { passed: tests.passed, total: tests.total };
}
function localPart(ui, view, state) {
  const frame = { width: svgWidth(view.columns, WIDTH), mode: view.theme.mode };
  const says = words$1().local;
  const rows = localRowsOf(state);
  const part = { title: says.title, meta: runMeta(view.badge, view.now), isLive: view.badge.isRunning, rows, meter: meterOf(view.badge), note: rows.length === 0 ? says.none : says.when };
  return picture(ui, localPartSvg(frame, part), "tb-local", { shows: { frame, part: { ...part, meta: view.badge.finishedAt } } });
}
function paneTree$1(ui, view) {
  const { Box } = ui;
  if (!view.isRich)
    return textPane(ui, view);
  const state = { badge: view.badge, ci: view.ci, commands: view.commands };
  const frame = { width: svgWidth(view.columns, WIDTH), mode: view.theme.mode };
  return h(Box, {
    flexDirection: "column",
    rowGap: 1,
    paddingBottom: view.files ? CARD_ROOM : 0
  }, picture(ui, verdictSvg(frame, verdictOf$1(state)), "tb-verdict"), localPart(ui, view, state), failuresTree(ui, view), rerunRow(ui, view), ciPart(ui, view));
}

const BADGE = { plugin: "test-badge", key: "badge" };
const FILTER = { plugin: "test-badge", key: "filter" };
const THEME = { plugin: "test-badge", key: "theme" };
const CI = { plugin: "test-badge", key: "ci" };
const COMMANDS = { plugin: "test-badge", key: "commands" };
async function testsPage($, ui, site, act) {
  setLang$1(lang$2());
  setLang$6(lang$2());
  const [badgeSet, filter, theme, ci, commands, now, refs] = await Promise.all([$.state.get(BADGE), $.state.get(FILTER), $.state.get(THEME), $.state.get(CI), $.state.get(COMMANDS), $.clock.now(), readFileRefs($)]);
  const badge = badgeSet.value ?? EMPTY;
  const view = {
    badge,
    now,
    columns: site.columns,
    filter: filter.value ?? "all",
    theme: theme.value ?? AUTO,
    isRich: site.surface !== "terminal",
    onOpen: (failure) => act("open", JSON.stringify([failuresOf(badge).indexOf(failure), site.surface])),
    onRerun: () => act("rerun"),
    onFilter: (next) => act("filter", next),
    ci: ci.value ?? null,
    commands: commands.value ?? null
  };
  if (site.surface !== "terminal")
    view.files = pageFileRefs($, refs, failingPaths(badge));
  return paneTree$1(ui, view);
}

let current = "en";
const langOf = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang(value) {
  current = langOf(value);
  return current;
}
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
const UNITS = {
  en: { decimalMark: ".", percent: (rounded) => `${rounded}%`, full: "full", day: "d", hour: "h", minute: "m", billion: "B" },
  tr: { decimalMark: ",", percent: (rounded) => `%${rounded}`, full: "dolu", day: "g", hour: "sa", minute: "dk", billion: " milyar" }
};
const units = () => pick(UNITS);
const WEEKDAYS = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  tr: ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"]
};
const weekdays = () => pick(WEEKDAYS);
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
const WORDS$6 = { en: EN$2, tr: TR$2 };
const words = () => pick(WORDS$6);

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
function paceOf(gauge, nowMs) {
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
const recentOf$1 = (spec) => sinceLastDrop(spec.points.filter((point) => spec.nowMs - point.t <= (spec.lookbackMs ?? PACE_LOOKBACK_MS)), (point) => point.value);
function burnOf(spec) {
  const recent = recentOf$1(spec);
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
const pad$1 = (value) => String(value).padStart(TWO_DIGITS$1, "0");
function clockText(atMs, nowMs) {
  const at = new Date(atMs);
  const time = `${pad$1(at.getHours())}:${pad$1(at.getMinutes())}`;
  if (at.toDateString() === new Date(nowMs).toDateString())
    return time;
  return `${weekdays()[at.getDay()] ?? ""} ${time}`;
}

let compactAt = null;
function forecastsFrom(input) {
  const limit = (input.compactAt === undefined ? compactAt : input.compactAt) ?? input.usage?.context?.window ?? null;
  return { history: input.history, turnsLeft: limit === null ? null : turnsLeftOf(input.turns, limit) };
}

const SEVEN_DAY = "seven_day";
const HOUR_MS = 3600000;
const DAY_HOURS = 24;
const WEEK_HOURS = 7 * DAY_HOURS;
const WEEK_MIN_EVEN_PERCENT = 5;
const LOOKBACK_MS = { [FIVE_HOUR]: HOUR_MS, [SEVEN_DAY]: DAY_HOURS * HOUR_MS };
function weekPaceOf(gauge, nowMs) {
  const even = paceOf(gauge, nowMs);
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
  const readings = recentOf$1(burn).length;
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
function pacesOf(spec) {
  const gauges = (spec.usage?.gauges ?? []).filter((gauge) => gauge.id === FIVE_HOUR || gauge.id === SEVEN_DAY);
  const rank = (gauge) => gauge.id === FIVE_HOUR ? 0 : 1;
  return [...gauges].sort((a, b) => rank(a) - rank(b)).map((gauge) => paceFor(gauge, spec));
}

const plural = (count, one) => `${count} ${one}${count === 1 ? "" : "s"}`;
const EN$1 = {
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
const TR$1 = {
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
const usageWords = () => pick({ en: EN$1, tr: TR$1 });

const MINUTE_MS$2 = 60000;
const HOUR_MINUTES = 60;
const DAY_MINUTES = 1440;
const TWO_DIGITS = 2;
const pad = (value) => String(value).padStart(TWO_DIGITS, "0");
function whenText$1(atMs, nowMs) {
  const at = new Date(atMs);
  const time = `${pad(at.getHours())}:${pad(at.getMinutes())}`;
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
    return { verdict: says.fills(longLabelOf(first.gauge.id), whenText$1(first.fullAt, nowMs)), tone: "warn" };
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
    return [usageWords().refills(longLabelOf(pace.gauge.id), whenText$1(resetMs, nowMs), waitText(resetMs - nowMs))];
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

function seriesOf(history, id) {
  return history.map((sample) => sample.percents[id]).filter((value) => value !== undefined);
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

const EN = {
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
const TR = {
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
const pageWords = () => pick({ en: EN, tr: TR });

const motion = paneMotion();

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

const PAD$1 = 0;
const LABEL_Y$1 = 13;
const BAR$2 = { y: 26, h: 8 };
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
  let x = PAD$1;
  const parts = view.segments.map((segment, rank) => {
    const share = segment.tokens / view.total * width;
    const drawn = `<rect ${paintOf(segment, rank)} x="${x.toFixed(1)}" y="${BAR$2.y}" width="${share.toFixed(1)}" height="${BAR$2.h}"/>`;
    x += share;
    return drawn;
  });
  const clip = `<clipPath id="ctx-bar"><rect x="${PAD$1}" y="${BAR$2.y}" width="${width}" height="${BAR$2.h}" rx="${BAR$2.h / 2}"/></clipPath>`;
  return `${clip}<g clip-path="url(#ctx-bar)"><rect class="f-track" x="${PAD$1}" y="${BAR$2.y}" width="${width}" height="${BAR$2.h}"/>${parts.join("")}</g>`;
}
function legendSvg(view, width) {
  let x = PAD$1;
  let row = 0;
  const body = view.segments.map((segment, rank) => {
    const label = `${segment.label} `;
    const value = compact(segment.tokens);
    const itemW = LEGEND.swatch + LEGEND.inner + measure(label, LEGEND.size) + measure(value, LEGEND.size, true);
    if (x > PAD$1 && x + itemW > PAD$1 + width) {
      row += 1;
      x = PAD$1;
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
  const spark = sparkline({ x: PAD$1, y: top, width: SPARK.w, height: SPARK.h, values: spec.turns, max, tone: "neutral" });
  const hasSpark = spark !== "";
  const noteX = hasSpark ? PAD$1 + SPARK.w + SPARK.gap : PAD$1;
  const caption = spec.turns.length > 1 ? words().lastTurns(spec.turns.length) : "";
  const note = spec.forecast === "" ? "" : `<text class="f-hi" x="${noteX}" y="${top + 10}" font-size="${NOTE_SIZE}" font-weight="600">${escape(spec.forecast)}</text>`;
  const captionY = spec.forecast === "" ? top + 10 : top + SPARK.h + 2;
  const captionText = caption === "" ? "" : `<text class="f-lo" x="${noteX}" y="${captionY}" font-size="10.5">${escape(caption)}</text>`;
  return spark + note + captionText;
}
function headSvg(spec) {
  const value = spec.value === "" ? "" : `<text class="${fillOf(spec.tone)} num" x="${PAD$1}" y="${VALUE.y}" font-size="${VALUE.size}" font-weight="650">${escape(spec.value)}</text>`;
  const unitX = PAD$1 + measure(spec.value, VALUE.size, true) + VALUE.gap;
  const unit = spec.value === "" || spec.unit === undefined || spec.unit === "" ? "" : `<text class="f-lo" x="${unitX.toFixed(1)}" y="${VALUE.y}" font-size="${VALUE.unit}">${escape(spec.unit)}</text>`;
  return [
    groupLabel(words().contextTitle, { x: PAD$1, y: LABEL_Y$1 }),
    `<text class="f-lo num" x="${spec.width - PAD$1}" y="${LABEL_Y$1}" font-size="10.5" text-anchor="end">${escape(spec.meta)}</text>`,
    value,
    unit
  ].join("");
}
function contextSvg(spec) {
  const inner = spec.width - PAD$1 * 2;
  const dy = spec.value === "" ? 0 : VALUE.h;
  const legend = spec.view === null ? null : legendSvg(spec.view, inner);
  const middle = spec.view === null || legend === null ? `<text class="f-lo" x="${PAD$1}" y="${BAR$2.y + BAR$2.h}" font-size="${NOTE_SIZE}">${escape(words().noBreakdown)}</text>` : barSvg(spec.view, inner) + legend.body;
  const footTop = legend === null ? BAR$2.y + EMPTY_H : LEGEND.top + (legend.rows - 1) * LEGEND.row + LEGEND.row;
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
function cellsOf$1(view, width) {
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
  const cells = cellsOf$1(view, width);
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

const OPEN$2 = "−";
const SHUT = "+";
const ROW_CHROME$1 = 4;
const toned$1 = (ui, spec) => {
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
  }, isOpen ? OPEN$2 : SHUT));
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
  const value = toned$1(ui, { text: row.value, tone: row.tone, bold: true });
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
const verdictLine = (ui, spec) => toned$1(ui, { ...spec, bold: true });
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
    const pace = paceOf(gauge, nowMs);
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
const gaugeValue = (gauge) => gauge.isReset ? words().refilled : valueText(gauge.percent);

const BAR$1 = "━";
const TRACK = "─";
const TICK$1 = "┊";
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
  const track = Array.from({ length: spec.width - filled }, (_, index) => filled + index === paceCell ? TICK$1 : TRACK).join("");
  return h(Box, {
    flexDirection: "row"
  }, filled > 0 && h(Text, {
    color: terminalColor(spec.gauge.tone)
  }, BAR$1.repeat(filled)), track !== "" && h(Text, {
    dimColor: true
  }, track));
}

const RANGES = [7, 30];
function pastViewOf(pasts, spec) {
  if (pasts === null)
    return null;
  return { past: spec.range === 30 ? pasts.month : pasts.week, choose: spec.choose };
}
const LEVELS = 4;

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
const lineOf$1 = (past) => words().pastLine({ active: past.activeDays, range: past.range, sessions: past.sessions, tokens: compact(past.tokens), cache: compact(past.cache), model: past.model });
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
  }, lineOf$1(card.past))), h(Box, {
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
const LIVE$1 = { r: 3, gap: 7 };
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
    isLive ? `<circle class="f-edit breathe" cx="${x + LIVE$1.r}" cy="${y + 9}" r="${LIVE$1.r}"/>` : "",
    groupLabel(tile.label, { x: isLive ? x + LIVE$1.r * 2 + LIVE$1.gap : x, y: y + 13 }),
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

const PX_PER_COLUMN$1 = 9;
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
  return Number.isNaN(at) || at <= view.nowMs ? "" : usageWords().refill(whenText$1(at, view.nowMs), waitText(at - view.nowMs));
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
function terminalRow$1(ui, gauge, view) {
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
function cardOf$1(view, gauges, width) {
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
    }, meta)), limits.map((gauge) => terminalRow$1(ui, gauge, view)));
  }
  const tiles = limits.map((gauge) => gaugeTile(gauge, view));
  const spec = { title: pageWords().allowanceTitle, tiles, maxWidth: view.columns * PX_PER_COLUMN$1 };
  const shows = { ...spec, tiles: tiles.map((tile, index) => stillTile(tile, limits[index])) };
  return h(Svg, {
    key: "hud-tiles",
    ...motion.pic("hud-tiles", tilesSvg({ ...spec, isLive: view.isLive }), { shows })
  });
}
function body(ui, view, usage) {
  const { Box } = ui;
  const gauges = gaugeViews(usage, view.nowMs, view.forecasts);
  const width = view.svg === undefined ? undefined : view.columns * PX_PER_COLUMN$1;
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
  }, contextCard(ui, cardOf$1(view, gauges, width)), detailsFold(ui, { id: "hud-memory", details: memoryDetails(view), folds })), h(Box, {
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

const BEAT$1 = { plugin: "hud-pro", key: "beat" };
const USAGE = { plugin: "hud-pro", key: "usage" };
const TURN$1 = { plugin: "hud-pro", key: "turn" };
const LAST_TURN = { plugin: "hud-pro", key: "lastTurn" };
const HISTORY = { plugin: "hud-pro", key: "history" };
const COMPACTING = { plugin: "hud-pro", key: "isCompacting" };
const CONTEXT_TURNS = { plugin: "hud-pro", key: "contextTurns" };
const LAST_COMPACT = { plugin: "hud-pro", key: "lastCompact" };
const LIVE = { plugin: "hud-pro", key: "isLive" };
const PAST = { plugin: "hud-pro", key: "past" };
const RANGE = { plugin: "hud-pro", key: "pastRange" };
const SHARES = { plugin: "hud-pro", key: "shares" };
const FOCUS = { plugin: "hud-pro", key: "focus" };
const OPEN$1 = { plugin: "hud-pro", key: "open" };
const BREAKDOWN = { plugin: "hud-pro", key: "breakdown" };
const BUDGET = { plugin: "session-budget", key: "section" };
const CACHE = { plugin: "cache-tax", key: "section" };
const EFFORT = { plugin: "effort-router", key: "section" };
const PX_PER_COLUMN = 9;
const PX_PER_LETTER = 7.5;
const lettersIn = (site) => site.surface === "desktop" ? Math.floor(site.columns * PX_PER_COLUMN / PX_PER_LETTER) : site.columns;
const NO_TURN = { requests: 0, input: 0, output: 0, cacheRead: 0 };
const WEEK = 7;
async function kept($) {
  const [, nowMs, usage, history, turn, breakdown, turns, lastCompact, compacting, live, past, range, shares, focus, open, budget, cache, effort] = await Promise.all([
    $.state.get(BEAT$1),
    $.clock.now(),
    $.state.get(USAGE),
    $.state.get(HISTORY),
    $.state.get(TURN$1),
    $.state.get(BREAKDOWN),
    $.state.get(CONTEXT_TURNS),
    $.state.get(LAST_COMPACT),
    $.state.get(COMPACTING),
    $.state.get(LIVE),
    $.state.get(PAST),
    $.state.get(RANGE),
    $.state.get(SHARES),
    $.state.get(FOCUS),
    $.state.get(OPEN$1),
    $.state.get(BUDGET),
    $.state.get(CACHE),
    $.state.get(EFFORT)
  ]);
  return {
    nowMs,
    usage: usage.value ?? null,
    history: history.value ?? [],
    turn: turn.value ?? NO_TURN,
    breakdown: breakdown.value ?? null,
    turns: turns.value ?? [],
    lastCompact: lastCompact.value ?? null,
    isCompacting: compacting.value === true,
    isLive: live.value === true,
    past: past.value ?? null,
    range: range.value ?? WEEK,
    shares: shares.value ?? [],
    focus: focus.value ?? null,
    open: Array.isArray(open.value) ? open.value : [],
    published: [budget.value, cache.value, effort.value]
  };
}
const allowanceFrom = (k) => k.usage === null ? null : allowanceOf({ paces: pacesOf({ usage: k.usage, history: k.history, nowMs: k.nowMs }), shares: k.shares, nowMs: k.nowMs });
const sectionsOf = (k) => k.published.filter(isSection);
async function usagePage($, ui, site, act) {
  setLang(lang$2());
  const k = await kept($);
  const card = { view: k.breakdown?.view ?? null, turns: k.turns, lastCompact: k.lastCompact, isCompacting: k.isCompacting, compact: () => act("compact") };
  const choose = (range) => act("range", String(range));
  const view = {
    usage: k.usage,
    history: k.history,
    turn: k.turn.requests > 0 ? k.turn : (await $.state.get(LAST_TURN)).value ?? null,
    columns: site.columns,
    nowMs: k.nowMs,
    card,
    isLive: k.isLive,
    forecasts: forecastsFrom({ history: k.history, turns: card.turns, usage: k.usage, compactAt: k.breakdown?.compactAt ?? null }),
    past: pastViewOf(k.past, { range: k.range, choose }),
    allowance: allowanceFrom(k),
    sections: {
      sections: sectionsOf(k),
      press: (section, action) => act("press", JSON.stringify([section, action])),
      folds: { columns: lettersIn(site), open: k.open, fold: (id) => act("fold", id), copy: (text, press) => void copy($, text, press) }
    },
    focus: k.focus,
    ...site.surface !== "terminal" && "Svg" in ui ? { svg: ui.Svg } : {}
  };
  return paneTree(ui, view);
}

const HUB_DRAWN = ["plan", "agents", "checkpoints", "files", "tests", "usage"];
async function pageOf($, o) {
  switch (o.page) {
    case "plan":
      return planPage($, o.ui, o.site);
    case "agents":
      return agentsPage($, o.ui, o.site, o.act);
    case "checkpoints":
      return checkpointsPage($, o.ui, o.site, o.act);
    case "files":
      return filesPage($, o.ui, o.site, o.act);
    case "tests":
      return testsPage($, o.ui, o.site, o.act);
    case "usage":
      return usagePage($, o.ui, o.site, o.act);
    default:
      return null;
  }
}
const BEAT = { plugin: "modz", key: "beat" };
const ACT$1 = { plugin: "modz", key: "act" };
const HOME_ROWS = 2;
const PAGE_PAD = 1;
const DEFAULT_ROWS = 24;
async function pageTree($, e, o) {
  const rows = e.props.scroll?.bodyRows || e.viewport?.rows || DEFAULT_ROWS;
  const pad = o.surface === "desktop" && o.page !== "plan" ? PAGE_PAD : 0;
  const site = { columns: o.columns - pad * 2, rows: Math.max(rows - HOME_ROWS, 1), surface: o.surface };
  const act = (action, arg) => void $.state.set(ACT$1, { page: o.page, action, ...arg === undefined ? {} : { arg }, at: Date.now() }).catch((cause) => $.ui.log(`modz: the ${o.page} page's ${action} could not be handed on: ${String(cause)}`, { to: "debug" }));
  const [, page] = await Promise.all([$.state.get(BEAT), pageOf($, { page: o.page, ui: o.ui, site, act })]);
  const { Box } = o.ui;
  return h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, HomeButton(o.ui, o.onHome, paneWords(o.page).title), h(Box, {
    flexDirection: "column",
    paddingX: pad
  }, page));
}

const ASK_MAX = 140;
const FILES_MAX = 4;
const LIST_MAX = 200;
function askOf(text) {
  if (isMachineText(text))
    return null;
  const said = turnName(text, lang$2()).replace(/\s+/g, " ").trim();
  return said === "" ? null : said.length > ASK_MAX ? `${said.slice(0, ASK_MAX - 1).trimEnd()}…` : said;
}
function editedIn(turn) {
  const touches = turn?.touches;
  if (!Array.isArray(touches))
    return [];
  return touches.flatMap((touch) => {
    const { id, role } = touch ?? {};
    return typeof id === "string" && id !== "" && role !== "read" ? [id] : [];
  });
}
const ENDS = { answer: "answer", aborted: "stopped" };
const endOf$2 = (reason) => ENDS[String(reason)] ?? "failed";
function recentOf(asked, told) {
  const { files, ask, askedAt } = asked;
  return { ask, askedAt, ...told, files: files.slice(0, FILES_MAX), more: Math.max(0, files.length - FILES_MAX) };
}
const withFiles = (asked, files) => ({ ...asked, files: [...new Set([...asked.files, ...files])].slice(0, LIST_MAX) });
function readRecent(value) {
  if (typeof value !== "object" || value === null)
    return null;
  const { ask, askedAt, endedAt, end, files, more } = value;
  const isTime = (at) => typeof at === "number" && Number.isFinite(at);
  if (typeof ask !== "string" || ask === "" || !isTime(askedAt) || !isTime(endedAt))
    return null;
  const named = Array.isArray(files) ? files.filter((file) => typeof file === "string" && file !== "").slice(0, FILES_MAX) : [];
  return { ask: ask.slice(0, ASK_MAX), askedAt, endedAt, end: end === "stopped" || end === "failed" ? end : "answer", files: named, more: isTime(more) && more > 0 ? Math.round(more) : 0 };
}
const CHATS_MAX = 40;
function keptWith(kept, chat, recent) {
  const before = typeof kept === "object" && kept !== null ? Object.entries(kept) : [];
  const others = before.flatMap(([id, value]) => {
    const read = id === chat ? null : readRecent(value);
    return read === null ? [] : [[id, read]];
  });
  return Object.fromEntries([[chat, recent], ...others.sort((a, b) => b[1].endedAt - a[1].endedAt)].slice(0, CHATS_MAX));
}
const POINT_SLACK_MS = 1000;
function pointOf(view, askedAt) {
  const entries = view?.entries;
  if (!Array.isArray(entries))
    return null;
  const since = entries.filter((one) => typeof one?.ref === "string" && typeof one.at === "number" && one.at >= askedAt - POINT_SLACK_MS);
  return since.sort((a, b) => a.at - b.at)[0]?.ref ?? null;
}
const DAYS = {
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  tr: ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"]
};
const DAY_MS = 86400000;
const WEEK_DAYS = 6;
const two = (n) => String(n).padStart(2, "0");
function whenText(at, now) {
  const then = new Date(at);
  const time = `${two(then.getHours())}:${two(then.getMinutes())}`;
  if (then.toDateString() === new Date(now).toDateString())
    return time;
  if (now - at < WEEK_DAYS * DAY_MS)
    return `${pick$4(DAYS)[then.getDay()] ?? ""} ${time}`;
  return `${then.getDate()}.${two(then.getMonth() + 1)} ${time}`;
}
function endedLine(recent, now) {
  return hubWords().recent.ended[recent.end](whenText(recent.endedAt, now));
}

const recentAtom$1 = atom({ plugin: "modz", key: "recent" }, null);
const TURN = { plugin: "filetree", key: "turn" };
const KEPT = "recent";
const ANY_END = ["answer", "aborted", "refusal", "error"];
const live = { asked: null };
const askedOf = (recent) => recent === null ? null : { ask: recent.ask, askedAt: recent.askedAt, files: recent.files };
async function keepRecent($, reason) {
  const asked = live.asked ?? askedOf(await read($, recentAtom$1));
  if (asked === null)
    return;
  const [turn, endedAt, chat] = await Promise.all([$.state.get(TURN).then((got) => got.value, () => {
    return;
  }), $.clock.now(), $.session.id()]);
  live.asked = withFiles(asked, editedIn(turn));
  const recent = recentOf(live.asked, { endedAt, end: endOf$2(reason) });
  await update($, recentAtom$1, () => recent);
  await $.store.set(KEPT, keptWith(await $.store.get(KEPT).catch(() => {
    return;
  }), chat, recent));
}
async function recallRecent($) {
  const [kept, chat] = await Promise.all([$.store.get(KEPT).catch(() => {
    return;
  }), $.session.id()]);
  const recent = readRecent(kept?.[chat]);
  live.asked = null;
  if (recent !== null || await read($, recentAtom$1) !== null)
    await update($, recentAtom$1, () => recent);
}
function wireRecent(on) {
  on("prompt.submit", async ($, e, next) => {
    const ask = askOf(e.text);
    if (ask !== null)
      live.asked = { ask, askedAt: await $.clock.now().catch(() => Date.now()), files: [] };
    return next(e);
  }).catch(($, e, next) => next(e));
  on("turn.complete", { reason: ANY_END }, async ($, e, next) => {
    const done = await next(e);
    if (e.agentId === undefined)
      keepRecent($, e.reason).catch((cause) => $.ui.log(`modz: the last request could not be kept: ${String(cause)}`, { to: "debug" }));
    return done;
  }).catch(($, e, next) => next(e));
}

const PANE$1 = HUB_PANE;
const OWN_PANES = [PANE$1, MODS_PANE, ...SIDE_PANES];
const STAGE$1 = { plugin: "modz", key: "stage" };
const ON = { plugin: "modz", key: "isOn" };
const DRAWN = { plugin: "modz", key: "drawn" };
const layoutAtom$1 = atom({ plugin: "modz", key: "layout" }, EMPTY_LAYOUT);
const introAtom$1 = atom({ plugin: "modz", key: "isIntroDue" }, false);
const LAYOUT_KEY$1 = "layout";
const INTRO_KEY$1 = "isIntroSeen";
function wireLife(on, options) {
  on("session.start", async ($, e, next) => {
    setLang$6(await $.env.get("MODZ_LANG").catch(() => {
      return;
    }));
    lastFooter.modes = null;
    const started = await next(e);
    await noteEngineUp($);
    const [layout, isIntroSeen] = await Promise.all([$.store.get(LAYOUT_KEY$1).catch(() => {
      return;
    }), $.store.get(INTRO_KEY$1).catch(() => true)]);
    await update($, layoutAtom$1, () => layoutOf$1(layout));
    if (isIntroSeen !== true)
      await update($, introAtom$1, () => true);
    await $.state.set(ON, true);
    await $.state.set(DRAWN, HUB_DRAWN);
    await $.command.register({ name: "modz", description: hubWords().command });
    fillSideRows($);
    recallRecent($).catch((cause) => $.ui.log(`modz: the last request could not be read: ${String(cause)}`, { to: "debug" }));
    if (options.openOnStart === true) {
      hubDrawings.reset();
      hubKept.isHeld = true;
      const staged = paneOf((await $.state.get(STAGE$1)).value);
      await $.ui.open({ id: PANE$1, title: titleOf$2(staged !== null && HUB_DRAWN.includes(staged) ? staged : null) });
    }
    if (options.keepUpdated === true) {
      keepUpdated(diskOf($)).catch((cause) => $.ui.log(`modz: auto-update could not be turned on: ${String(cause)}`, { to: "debug" }));
    }
    return started;
  });
  on("session.attach", async ($, e, next) => {
    const done = await next(e);
    const isDesktop = e.surface === "desktop";
    const staged = paneOf((await $.state.get(STAGE$1)).value);
    const isModStaged = staged !== null && !OWN_PANES.includes(staged);
    if (isDesktop && options.openOnStart === true && !isModStaged && (await $.ui.panes()).length === 0)
      await show($, PANE$1, false);
    if (isDesktop)
      $.ui.invalidate("ui.render");
    return done;
  }).catch(($, e, next) => next(e));
}

function groupsOf(view) {
  const mods = view.market.mods;
  return GROUPS.map((group) => [group, mods.filter((mod) => mod.group === group)]).filter(([, list]) => list.length > 0);
}
const guideFor = (guides, mod) => guides.find((guide) => guide.mod === mod.name) ?? null;
function stateOf$2(mod) {
  const words = catalogWords();
  if (!mod.isHealthy)
    return { glyph: "✕", color: "error", word: words.brokenWord };
  if (mod.isEnabled === null)
    return { glyph: "◌", word: "" };
  return mod.isEnabled ? { glyph: "●", color: "success", word: "" } : { glyph: "○", word: words.offWord };
}
function terminalRow(ui, mod, guide) {
  const { Box, Text } = ui;
  const state = stateOf$2(mod);
  const asked = guide === null ? "" : guideLine(guide);
  return h(Box, {
    key: `mod-${mod.name}`,
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row",
    columnGap: 1
  }, h(Text, {
    color: state.color,
    dimColor: state.color === undefined
  }, state.glyph), h(Text, {
    bold: true,
    dimColor: mod.isEnabled === false
  }, mod.name), mod.version === null ? null : h(Text, {
    dimColor: true
  }, `v${mod.version}`), state.word === "" ? null : h(Text, {
    color: state.color,
    dimColor: state.color === undefined
  }, state.word), h(Box, {
    flexGrow: 1
  }), h(Text, {
    dimColor: true,
    wrap: "truncate"
  }, placeLine(mod))), h(Box, {
    paddingLeft: 2
  }, mod.isHealthy ? h(Text, {
    dimColor: true,
    wrap: "truncate"
  }, mod.description) : h(Text, {
    color: "error",
    wrap: "truncate"
  }, mod.description)), asked === "" ? null : h(Box, {
    paddingLeft: 2
  }, h(Text, {
    dimColor: true,
    wrap: "truncate"
  }, asked)));
}
function edgeOf(mod) {
  const { word, color } = stateOf$2(mod);
  const name = mod.title === mod.name ? "" : mod.name;
  return { text: [word, name].filter(Boolean).join(" · "), color };
}
function desktopRow(ui, mod, guide) {
  const { Box, Text } = ui;
  const edge = edgeOf(mod);
  const isOff = mod.isEnabled === false;
  const isBroken = !mod.isHealthy;
  const more = [guide === null ? "" : commandsLine(guide), mod.surfaces.includes("desktop") ? "" : catalogWords().onlyTerminal].filter(Boolean).join(" · ");
  return h(Box, {
    key: `mod-${mod.name}`,
    flexDirection: "column",
    minWidth: 0
  }, h(Box, {
    flexDirection: "row",
    columnGap: 1
  }, h(Box, {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0
  }, h(Text, {
    bold: true,
    dimColor: isOff
  }, mod.title)), edge.text === "" ? null : h(Text, {
    color: isBroken ? "error" : undefined,
    dimColor: !isBroken
  }, edge.text)), h(Text, {
    color: isBroken ? "error" : undefined,
    dimColor: !isBroken
  }, mod.description), more === "" ? null : h(Text, {
    dimColor: true
  }, more));
}
function installRow(ui, view, install) {
  const { Box, Button, Text } = ui;
  return h(Box, {
    key: `${view.surface === "desktop" ? "mod" : "install"}-${install.mod}`,
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row",
    columnGap: 1
  }, h(Text, {
    bold: true
  }, view.surface === "desktop" ? install.title : install.mod), view.surface === "desktop" ? null : h(Text, {
    dimColor: true,
    wrap: "truncate"
  }, install.summary)), view.surface === "desktop" ? h(Text, {
    dimColor: true
  }, install.summary) : null, h(Box, {
    flexDirection: "row",
    columnGap: 1,
    alignItems: "center"
  }, h(Button, {
    key: `copy-${install.mod}`,
    label: catalogWords().copy,
    variant: "secondary",
    onPress: (press) => view.onCopy(copyLine(install, view.surface), press)
  }), h(Text, null, view.surface === "desktop" ? install.shell : install.command)));
}
const DESKTOP_INSET = { paddingX: 2 };
function installSection(ui, view, head) {
  const { Box, Text } = ui;
  const starter = starterOf(view.market);
  const installs = [...starter === null ? [] : [starter], ...installsOf(view.market)];
  if (installs.length === 0)
    return null;
  const words = catalogWords();
  return h(Box, {
    key: "install",
    flexDirection: "column"
  }, head, h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, h(Text, {
    dimColor: true
  }, view.surface === "desktop" ? words.installAsk : words.installLine), installs.map((install) => installRow(ui, view, install))));
}
function terminalTree(ui, view) {
  const { Box, Text } = ui;
  const health = healthOf(view.market.mods);
  const words = catalogWords();
  const guides = guideOf(view.market, view.commands);
  return h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, h(Box, {
    flexDirection: "row",
    columnGap: 2
  }, h(Text, {
    bold: true
  }, headline$1(view.market.mods)), h(Box, {
    flexGrow: 1
  }), health.isBad ? h(Text, {
    color: "error"
  }, health.text) : h(Text, {
    dimColor: true
  }, health.text)), installSection(ui, view, h(Text, {
    bold: true,
    dimColor: true
  }, `${words.install} · ${installsOf(view.market).length}`)), groupsOf(view).map(([group, list]) => h(Box, {
    key: `group-${group}`,
    flexDirection: "column"
  }, h(Text, {
    bold: true,
    dimColor: true
  }, `${words.groups[group]} · ${list.length}`), list.map((mod) => terminalRow(ui, mod, guideFor(guides, mod))))));
}
function desktopTree(ui, view) {
  const { Box, Text } = ui;
  const { mods } = view.market;
  const health = healthOf(mods);
  const guides = guideOf(view.market, view.commands);
  const missing = new Set(installsOf(view.market).map((install) => install.mod));
  const isNew = missing.size > mods.length / 2;
  const installs = installSection(ui, view, h(Text, {
    bold: true,
    dimColor: true
  }, catalogWords().install));
  return h(Box, {
    flexDirection: "column",
    rowGap: 2,
    ...DESKTOP_INSET
  }, h(Box, {
    flexDirection: "column"
  }, h(Text, {
    bold: true
  }, headline$1(mods)), health.isBad ? h(Text, {
    color: "error"
  }, health.text) : null), isNew ? installs : null, groupsOf(view).map(([group, all]) => {
    const list = all.filter((mod) => !missing.has(mod.name));
    return list.length === 0 ? null : h(Box, {
      key: `group-${group}`,
      flexDirection: "column",
      rowGap: 1
    }, h(Text, {
      bold: true,
      dimColor: true
    }, catalogWords().groups[group]), list.map((mod) => desktopRow(ui, mod, guideFor(guides, mod))));
  }), isNew ? null : installs);
}
function modzTree(ui, view) {
  const { Box, Text } = ui;
  return h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, HomeButton(ui, view.onHome, modsTitle()), h(Box, {
    ...view.surface === "desktop" ? DESKTOP_INSET : {}
  }, h(Text, {
    dimColor: true
  }, catalogWords().lead)), catalogTree(ui, view));
}
function catalogTree(ui, view) {
  const { Box, Text } = ui;
  if (view.market.mods.length === 0) {
    const words = catalogWords();
    return h(Box, {
      flexDirection: "column"
    }, h(Text, {
      bold: true
    }, words.emptyTitle), h(Text, {
      dimColor: true
    }, words.emptyLine));
  }
  return view.surface === "desktop" ? desktopTree(ui, view) : terminalTree(ui, view);
}

const LINK_INK = {
  file: "claude",
  docs: "claude",
  change: "permission",
  code: "suggestion",
  web: "success",
  claude: "merged",
  media: "error",
  risky: "error"
};

const TONE_BG = { removed: "diffRemovedDimmed", added: "diffAddedDimmed", plain: undefined, quiet: undefined, error: undefined };
const END_KEY = { done: "success", failed: "error", stopped: undefined, live: "claude" };
const NUM_CELLS$1 = 4;
const WORDS$5 = {
  en: { copy: "Copy command", keep: "Keep open", kept: "stays open", ends: { done: "✓ done", failed: "✗ did not work", stopped: "— stopped halfway", live: "● under way" } },
  tr: { copy: "Komutu kopyala", keep: "Açık tut", kept: "açık kalacak", ends: { done: "✓ bitti", failed: "✗ başarısız oldu", stopped: "— yarıda kesildi", live: "● sürüyor" } }
};
function lineOf(ui, line, key) {
  const { Text } = ui;
  return h(Text, {
    key,
    backgroundColor: TONE_BG[line.tone],
    color: line.tone === "error" ? "error" : undefined,
    dimColor: line.tone === "quiet"
  }, line.num === undefined ? null : h(Text, {
    dimColor: true
  }, `${String(line.num).padStart(NUM_CELLS$1)} `), line.label === undefined ? null : h(Text, {
    dimColor: true
  }, `${line.label}  `), line.text);
}
function codeOf(ui, part, key) {
  const { Markdown } = ui;
  const text = part.lines.map((line) => line.text).join(`
`);
  const fence = "`".repeat(Math.max(3, ...[...text.matchAll(/`+/g)].map((run) => run[0].length + 1)));
  return h(Markdown, {
    key,
    text: `${fence}sh
${text}
${fence}`
  });
}
function partOf(ui, part, at) {
  const { Box, Text } = ui;
  const isCode = part.isCode === true && !at.isPlain && ui.Markdown !== undefined;
  return h(Box, {
    key: at.key,
    flexDirection: "column",
    marginTop: 1
  }, part.title === "" ? null : h(Text, {
    dimColor: true
  }, part.title), isCode ? codeOf(ui, part, `${at.key}-code`) : part.lines.map((line, i) => lineOf(ui, line, `${at.key}-${i}`)));
}
function controls(ui, at) {
  const { Box, Button, Text } = ui;
  const { actions, words } = at;
  return h(Box, {
    key: `${at.id}-acts`,
    flexDirection: "row",
    columnGap: 1,
    marginTop: 1
  }, actions.onCopy === undefined ? null : h(Button, {
    key: `${at.id}-copy`,
    label: words.copy,
    plain: true,
    dimColor: true,
    onPress: actions.onCopy
  }), h(Button, {
    key: `${at.id}-keep`,
    label: words.keep,
    plain: true,
    dimColor: true,
    onPress: actions.onKeep
  }), actions.isKept ? h(Text, {
    dimColor: true
  }, `· ${words.kept}`) : null);
}
function peekCard(ui, peek, at) {
  const { Box, Text } = ui;
  const endKey = END_KEY[peek.end];
  const words = WORDS$5[at.lang];
  return h(Box, {
    key: `${at.id}-card`,
    flexDirection: "column",
    borderStyle: "round",
    borderColor: "subtle",
    paddingX: 1
  }, h(Text, null, h(Text, {
    dimColor: true
  }, `${peek.mark} `), h(Text, {
    bold: true
  }, peek.head), h(Text, {
    dimColor: true
  }, "  "), h(Text, {
    color: endKey,
    dimColor: endKey === undefined
  }, words.ends[peek.end]), peek.fact === "" ? null : h(Text, {
    dimColor: true
  }, ` · ${peek.fact}`)), peek.file === undefined ? null : h(Text, {
    key: `${at.id}-file`
  }, h(Text, {
    bold: true
  }, peek.file.name), h(Text, {
    color: "diffAdded"
  }, `  +${peek.file.added}`), h(Text, {
    color: "diffRemoved"
  }, ` −${peek.file.removed}`)), peek.parts.map((part, i) => partOf(ui, part, { key: `${at.id}-p${i}`, isPlain: at.actions === undefined })), at.actions === undefined ? null : controls(ui, { id: at.id, actions: at.actions, words }));
}

const CHARS = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~" + "çğıİöşüÇĞÖŞÜâîû·…—–≈−×’“”‘€₺°→←↑↓✓✕•";
new Map([...CHARS].map((char, i) => [char, i]));

const NOT_XML = /[\x00-\x08\x0B\x0C\x0E-\x1F]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
const escapeXml = (text) => text.replace(NOT_XML, "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);

const STEP_GLYPHS = {
  read: { work: "scan", grid: ["oooooX.", "oooooXX", "ooooooo", "oXXXXoo", "ooooooo", "oXXXXXo", "ooooooo"] },
  edit: { work: "write", grid: [".....XX", "....oXX", "...ooo.", "..ooo..", ".Xoo...", "XX.....", "X.oooo."] },
  run: { work: "caret", grid: ["XXXXXXX", "ooooooo", "oXooooo", "ooXoooo", "oXoXXXo", "ooooooo"] },
  search: { work: "sweep", grid: [".XXX...", "XoooX..", "XoooX..", "XoooX..", ".XXXX..", "....XX.", ".....XX"] },
  web: { work: "spin", grid: ["..XXX..", ".XoXoX.", "XooXooX", "XXXXXXX", "XooXooX", ".XoXoX.", "..XXX.."] },
  test: { work: "ticks", grid: ["ooooooo", "ooooooX", "oXoooXo", "ooXoXoo", ".ooXoo.", "..ooo..", "...o..."] },
  save: { work: "breathe", grid: ["XXXXX", "ooooo", "ooooo", "ooooo", "ooooo", "oo.oo", "o...o"] },
  github: { work: "breathe", grid: ["X....X.", "o....o.", "o....o.", "o...o..", "oooo...", "o......", "X......"] },
  install: { work: "breathe", grid: ["oooXooo", "oooXooo", "oXoXoXo", "ooXXXoo", "oooXooo", "ooooooo", "XXXXXXX"] },
  delete: { work: "breathe", grid: ["..XXX..", "XXXXXXX", ".......", ".oXoXo.", ".oXoXo.", ".oXoXo.", ".ooooo."] },
  agent: { work: "twinkle", grid: ["o..X...", "...X..o", "..XXX..", "XXXXXXX", "..XXX..", "o..X...", "...X..o"] },
  wait: { work: "breathe", grid: ["..ooo..", ".ooXoo.", "oooXooo", "oooXXXo", "ooooooo", ".ooooo.", "..ooo.."] },
  ask: { work: "breathe", grid: ["...X...", "..ooo..", ".ooooo.", ".ooooo.", "ooooooo", "XXXXXXX", "...X..."] },
  plan: { work: "list", grid: ["X.ooooo", ".......", "X.oooo.", ".......", "X.ooooo", ".......", "X.ooo.."] },
  service: { work: "breathe", grid: [".X.X.", ".X.X.", "XXXXX", "ooooo", ".ooo.", "..X..", "..X.."] }
};
const TICK = ["......X", ".....XX", "X...XX.", "XX.XX..", ".XXX...", "..X...."];

const LOOP_S = {
  scan: 1.4,
  write: 1.6,
  caret: 1,
  sweep: 1.6,
  spin: 1.4,
  ticks: 1.6,
  list: 1.6,
  twinkle: 1.6,
  breathe: 1.8,
  tick: 1.1
};
const TICK_SPAN = 0.3;
const BREATHE_LOW = 0.45;
const PCT = 100;
const EPS = 0.01;
const pct = (share) => `${Math.round(share * PCT * PCT) / PCT}%`;
const cls = (name) => ` class="${name}"`;
function cellsOf(grid) {
  return grid.flatMap((line, row) => [...line].flatMap((c, col) => c === "X" || c === "o" ? [{ row, col, isTone: c === "o" }] : []));
}
function castOf(work, grid) {
  const all = cellsOf(grid);
  const lowest = Math.max(...all.filter((cell) => !cell.isTone).map((cell) => cell.row));
  const tones = all.filter((cell) => cell.isTone);
  const lastRow = grid.length - 1;
  if (work === "write")
    return { isIn: (c) => c.isTone && c.row === lastRow, place: (c) => c.col };
  if (work === "caret")
    return { isIn: (c) => !c.isTone && c.row === lowest && c.col >= grid[lowest].indexOf("X", 2), place: () => 0 };
  if (work === "spin")
    return { isIn: (c) => c.isTone, place: (c) => c.col };
  if (work === "ticks" || work === "tick")
    return { isIn: (c) => !c.isTone, place: (c) => c.col };
  if (work === "list")
    return { isIn: (c) => c.isTone, place: (c) => c.row };
  if (work === "twinkle")
    return { isIn: (c) => c.isTone, place: (c) => tones.findIndex((t) => t.row === c.row && t.col === c.col) };
  return null;
}
function ranks(work, grid) {
  const cast = castOf(work, grid);
  if (cast === null)
    return null;
  const order = [...new Set(cellsOf(grid).filter(cast.isIn).map(cast.place))].sort((a, b) => a - b);
  return { cast, order };
}
const SCAN_BAR = '<rect x="1" y="1" width="14" height="2" class="k w-scan" fill-opacity=".5"/>';
function workOf(work, grid) {
  if (work === "scan")
    return { overlay: SCAN_BAR };
  if (work === "sweep")
    return { cellAttrs: () => cls("w-sw") };
  if (work === "breathe")
    return { cellAttrs: () => cls("w-br") };
  const ranked = ranks(work, grid);
  if (ranked === null)
    return {};
  const { cast, order } = ranked;
  const named = (at) => cast.isIn(at) ? cls(`w-${work}${order.indexOf(cast.place(at))}`) : "";
  if (work === "spin" || work === "list" || work === "twinkle")
    return { lit: (at) => named({ ...at, isTone: true }) };
  return { cellAttrs: (at) => cast.isIn(at) ? cls(`w-${work}${order.indexOf(cast.place(at))}`) : "" };
}
function revealRule(name, at, seconds, isLoop) {
  return `.${name}{animation:${name} ${seconds}s steps(1,end) ${isLoop ? "infinite" : "both"}}@keyframes ${name}{0%,${pct(at)}{opacity:0}${pct(at + EPS / PCT)},100%{opacity:1}}`;
}
function litRule(name, from, to, seconds) {
  const head = from === 0 ? "" : `0%,${pct(from)}{opacity:0}`;
  const lit = `${from === 0 ? "0%" : pct(from + EPS / PCT)},${pct(to)}{opacity:1}`;
  return `.${name}{opacity:0;animation:${name} ${seconds}s steps(1,end) infinite}@keyframes ${name}{${head}${lit}${pct(to + EPS / PCT)},100%{opacity:0}}`;
}
const FIXED = {
  scan: (s) => `.w-scan{animation:w-scan ${s}s steps(6,end) infinite}@keyframes w-scan{from{transform:translateY(0)}to{transform:translateY(12px)}}`,
  sweep: (s) => `.w-sw{animation:w-sw ${s}s steps(1,end) infinite}@keyframes w-sw{0%{transform:translate(-1px,0)}25%{transform:translate(0,-1px)}50%{transform:translate(1px,0)}75%{transform:translate(0,1px)}}`,
  breathe: (s) => `.w-br{animation:w-br ${s}s steps(${Math.round(s * 5)},end) infinite}@keyframes w-br{50%{opacity:${BREATHE_LOW}}}`,
  caret: (s) => `.w-caret0{animation:w-caret0 ${s}s steps(1,end) infinite}@keyframes w-caret0{50%{opacity:0}}`
};
function workCss(work, grid) {
  const seconds = LOOP_S[work];
  const fixed = FIXED[work];
  if (fixed !== undefined)
    return fixed(seconds);
  const ranked = ranks(work, grid);
  if (ranked === null)
    return "";
  const n = ranked.order.length;
  const isLit = work === "spin" || work === "list" || work === "twinkle";
  return ranked.order.map((_, i) => {
    const name = `w-${work}${i}`;
    if (isLit)
      return litRule(name, i / n, (i + 1) / n, seconds);
    const span = work === "tick" ? TICK_SPAN : 1;
    return revealRule(name, (i + 1) / (n + 1) * span, seconds, work !== "tick");
  }).join("");
}

const ICON = 16;
const TIDE = ["#7FB6E8", "#23629C"];
const KILN = ["#E58A5F", "#9C4423"];
const IRIS = ["#B19CF3", "#6243C4"];
const LAGOON = ["#5CC8C2", "#10696E"];
const MOSS = ["#6FC593", "#1F6C42"];
const ORCHID = ["#E07BC0", "#A2317B"];
const AMBER = ["#E9B949", "#7F5800"];
const FLARE = ["#F2727F", "#B32336"];
const QUIET = ["rgba(255,255,255,.52)", "rgba(0,0,0,.56)"];
const KIND_HUE = {
  read: TIDE,
  edit: KILN,
  run: IRIS,
  search: LAGOON,
  web: LAGOON,
  service: LAGOON,
  test: MOSS,
  save: MOSS,
  agent: ORCHID,
  plan: ORCHID,
  wait: AMBER,
  ask: AMBER,
  delete: FLARE,
  github: IRIS,
  install: IRIS
};
function hueOf(kind, state) {
  if (state === "failed")
    return FLARE;
  if (state === "stopped")
    return QUIET;
  return KIND_HUE[kind];
}
const TONE = 0.45;
const CELLS = { cell: 2, pitch: 2 };
const REDUCED = "@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}";
function styleOf(hue, extra) {
  const vars = (h, at) => `--c:${h[at]};--ok:${MOSS[at]}`;
  return [
    ":root{color-scheme:light dark}",
    `svg{${vars(hue, 0)}}@media (prefers-color-scheme: light){svg{${vars(hue, 1)}}}`,
    `.k{fill:var(--c)}.t{fill:var(--c);fill-opacity:${TONE}}.ok{fill:var(--ok)}`,
    extra,
    REDUCED
  ].join("");
}
function svgOf(body, css, alt) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${ICON}" height="${ICON}" viewBox="0 0 ${ICON} ${ICON}"`,
    ` role="img" aria-label="${escapeXml(alt)}"><style>${css}</style>${body}</svg>`
  ].join("");
}
const glyphBody = (kind, work) => {
  const grid = STEP_GLYPHS[kind].grid;
  const moving = work === undefined ? undefined : workOf(work, grid);
  const picture = pixelGrid(grid, { x: 0, y: 0, box: ICON, ...CELLS, className: "k", toneClass: "t", cellAttrs: moving?.cellAttrs });
  const lit = moving?.lit === undefined ? "" : pixelGrid(grid.map((line) => line.replace(/X/g, ".").replace(/o/g, "X")), { x: 0, y: 0, box: ICON, ...CELLS, className: "k", cellAttrs: moving.lit });
  return picture + lit + (moving?.overlay ?? "");
};
const TICK_CSS = [
  ".w-back{animation:w-back 1.1s cubic-bezier(.2,.8,.2,1) both}@keyframes w-back{15%,70%{opacity:.18}}",
  ".w-tick{opacity:0;animation:w-tick 1.1s linear both}@keyframes w-tick{0%,75%{opacity:1}100%{opacity:0}}"
].join("");
function finishedBody(kind) {
  const tick = workOf("tick", TICK);
  const mark = pixelGrid(TICK, { x: 0, y: 0, box: ICON, ...CELLS, className: "ok", cellAttrs: tick.cellAttrs });
  return { body: `<g class="w-back">${glyphBody(kind)}</g><g class="w-tick">${mark}</g>`, css: TICK_CSS + workCss("tick", TICK) };
}
const ENTER_CSS = ".w-in{animation:w-in .2s cubic-bezier(.2,.8,.2,1) both}@keyframes w-in{from{opacity:0;transform:translateY(4px)}}";
function liveBody(kind) {
  const { work, grid } = STEP_GLYPHS[kind];
  return { body: `<g class="w-in">${glyphBody(kind, work)}</g>`, css: ENTER_CSS + workCss(work, grid) };
}
function kindPic(kind, state, phase = "still") {
  const alt = kindWord(kind, lang$2());
  const moving = phase === "live" && state === "live" ? liveBody(kind) : phase === "finished" && state === "done" ? finishedBody(kind) : undefined;
  const body = moving?.body ?? glyphBody(kind);
  const source = svgOf(body, styleOf(hueOf(kind, state), moving?.css ?? ""), alt);
  const pic = { source, width: ICON, height: ICON, alt };
  return phase === "live" && state === "live" ? { ...pic, isInteractive: true } : pic;
}

const seenLive = new Map;
const SEEN_MAX = 256;
const FINISH_MS = 4000;
function phaseOf(step, hasFrame) {
  const now = Date.now();
  const ids = step.ids ?? [];
  if (step.state === "live") {
    for (const id of ids) {
      seenLive.delete(id);
      seenLive.set(id, now);
    }
    while (seenLive.size > SEEN_MAX)
      seenLive.delete(seenLive.keys().next().value);
    return hasFrame ? "live" : "still";
  }
  const isJustDone = step.state === "done" && ids.some((id) => now - (seenLive.get(id) ?? Number.NEGATIVE_INFINITY) < FINISH_MS);
  return isJustDone ? "finished" : "still";
}
function iconOf(draw, step, hasFrame) {
  const { Svg, Text } = draw.ui;
  if (draw.isText)
    return h(Text, {
      dimColor: true
    }, GLYPH$2[KIND_ICON[step.kind]]);
  const pic = kindPic(step.kind, step.state, phaseOf(step, hasFrame));
  return h(Svg, {
    source: pic.source,
    alt: pic.alt,
    width: pic.width,
    height: pic.height,
    isInteractive: pic.isInteractive
  });
}

const WORDS$4 = { en: { open: "details", shut: "close" }, tr: { open: "ayrıntı", shut: "kapat" } };
async function openOf($, id) {
  const { value } = await $.state.get({ plugin: "modz", key: "peek", id });
  return value === "open" || value === "kept" ? value : "";
}
const setOpen = ($, id, value) => $.state.set({ plugin: "modz", key: "peek", id }, value);
let lastOpen;
async function togglePeek($, id) {
  if (await openOf($, id) !== "") {
    await setOpen($, id, "");
    if (lastOpen === id)
      lastOpen = undefined;
    return;
  }
  const last = lastOpen;
  if (last !== undefined && last !== id && await openOf($, last) === "open")
    await setOpen($, last, "");
  await setOpen($, id, "open");
  lastOpen = id;
}
async function keepPeek($, id) {
  const isKept = await openOf($, id) === "kept";
  await setOpen($, id, isKept ? "open" : "kept");
  if (isKept) {
    if (lastOpen !== undefined && lastOpen !== id && await openOf($, lastOpen) === "open")
      await setOpen($, lastOpen, "");
    lastOpen = id;
  } else if (lastOpen === id)
    lastOpen = undefined;
}
const HREF = "https://partalemre.github.io/MODZ/#s-details";
function opener(ui, at) {
  const { Markdown } = ui;
  const words = WORDS$4[at.lang];
  return h(Markdown, {
    key: `peek-${at.id}`,
    text: `${at.text} [${at.open === "" ? words.open : words.shut}](${HREF})`,
    onLinkPress: () => at.onPress(),
    pressableLinks: [HREF],
    dimColor: at.isQuiet === true
  });
}
async function copied($, text, press) {
  const surface = press.surface;
  const result = await $.ui.copy(surface === undefined ? { text } : { text, surface });
  $.ui.toast(pick$4(COPY_WORDS)[result.isCopied ? "done" : "failed"]);
}
const COPY_WORDS = { en: { done: "Copied", failed: "Could not copy" }, tr: { done: "Kopyalandı", failed: "Kopyalanamadı" } };

const TASK_ROWS = 2;
const REPORT_ROWS = 3;
const MINUTE = 60000;
const WORDS$3 = {
  en: {
    task: "Task",
    report: "It said",
    time: "Time",
    steps: "Steps",
    cost: "Cost",
    efforts: { low: "light thinking", medium: "medium thinking", high: "deep thinking", xhigh: "very deep thinking", max: "deepest thinking" },
    minutes: (n) => n < 1 ? "under a minute" : `${n} min`
  },
  tr: {
    task: "Görevi",
    report: "Söyledikleri",
    time: "Süre",
    steps: "Adım",
    cost: "Maliyet",
    efforts: { low: "az düşünme", medium: "orta düşünme", high: "derin düşünme", xhigh: "çok derin düşünme", max: "en derin düşünme" },
    minutes: (n) => n < 1 ? "bir dakikadan az" : `${n} dk`
  }
};
function modelWords(id) {
  const named = /(fable|mythos|opus|sonnet|haiku)(?:[-_ ](\d+)(?:[-_.](\d+))?)?/i.exec(id);
  if (named === null)
    return "";
  const family = `${(named[1] ?? "")[0]?.toUpperCase() ?? ""}${(named[1] ?? "").slice(1).toLowerCase()}`;
  return [family, [named[2], named[3]].filter(Boolean).join(".")].filter(Boolean).join(" ");
}
const money = (usd, lang) => `$${usd.toFixed(2).replace(".", lang === "tr" ? "," : ".")}`;
const fact = (label, text) => ({ label, text, tone: "plain" });
function agentPeek(call, lang, at) {
  const words = WORDS$3[lang];
  const input = fieldsOf$1(call.input);
  const output = fieldsOf$1(call.output);
  const model = modelWords(textOf$3(output.resolvedModel) || at.agent?.model || textOf$3(input.model));
  const effort = words.efforts[at.agent?.effort ?? textOf$3(input.effort)] ?? "";
  const kind = textOf$3(input.subagent_type);
  const who = [kind === "" || kind === "general-purpose" ? "" : kind, model, effort].filter(Boolean).join(" · ");
  const task = wrapped$1(textOf$3(input.description) || textOf$3(input.prompt).split(`
`)[0] || "", TASK_ROWS).map((text) => ({ text, tone: "plain" }));
  const report = linesOf$1(outputOf(call.output).trim()).filter((line) => line.trim() !== "").slice(0, REPORT_ROWS).map((text) => ({ text: cut$1(text), tone: at.end === "failed" ? "error" : "plain" }));
  const ms = typeof output.totalDurationMs === "number" ? output.totalDurationMs : undefined;
  const facts = [
    ms === undefined ? null : fact(words.time, words.minutes(Math.round(ms / MINUTE))),
    typeof output.totalToolUseCount === "number" ? fact(words.steps, String(output.totalToolUseCount)) : null,
    at.agent?.costUsd === undefined ? null : fact(words.cost, money(at.agent.costUsd, lang))
  ].filter((line) => line !== null);
  const parts = [{ title: words.task, lines: task }, ...report.length === 0 ? [] : [{ title: words.report, lines: report }], ...facts.length === 0 ? [] : [{ title: "", lines: facts }]];
  return { kind: at.kind, head: at.head, mark: at.mark, fact: who, end: at.end, parts };
}

const DIFF_ROWS = { head: 8, tail: 2 };
const NUM_CELLS = 5;
const WORDS$2 = {
  en: { changed: "Changed lines", created: "New file", lines: (n) => `${n} ${n === 1 ? "line" : "lines"}` },
  tr: { changed: "Değişen satırlar", created: "Yeni dosya", lines: (n) => `${n} satır` }
};
const hunksOf = (output) => {
  const patch = fieldsOf$1(output).structuredPatch;
  if (!Array.isArray(patch))
    return [];
  return patch.map(fieldsOf$1).filter((hunk) => Array.isArray(hunk.lines)).map((hunk) => ({
    oldStart: typeof hunk.oldStart === "number" ? hunk.oldStart : 1,
    newStart: typeof hunk.newStart === "number" ? hunk.newStart : 1,
    lines: hunk.lines.map(textOf$3)
  }));
};
const line = (text, tone, num) => ({ text: cut$1(text, CELLS$1 - NUM_CELLS - 1), tone, ...num === undefined ? {} : { num } });
function patchLines(hunks) {
  return hunks.flatMap((hunk) => {
    let old = hunk.oldStart;
    let now = hunk.newStart;
    return hunk.lines.map((raw) => {
      const text = raw.slice(1);
      if (raw.startsWith("-"))
        return line(`- ${text}`, "removed", old++);
      if (raw.startsWith("+"))
        return line(`+ ${text}`, "added", now++);
      old++;
      return line(`  ${text}`, "quiet", now++);
    });
  });
}
function changedPart(before, after) {
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start])
    start++;
  let end = 0;
  while (end < before.length - start && end < after.length - start && before[before.length - 1 - end] === after[after.length - 1 - end])
    end++;
  return [...before.slice(start, before.length - end).map((text) => line(`- ${text}`, "removed")), ...after.slice(start, after.length - end).map((text) => line(`+ ${text}`, "added"))];
}
function unpatched(tool, fields) {
  if (tool === "Write")
    return linesOf$1(textOf$3(fields.content)).map((text, i) => line(`+ ${text}`, "added", i + 1));
  const edits = tool === "MultiEdit" && Array.isArray(fields.edits) ? fields.edits.map(fieldsOf$1) : [fields];
  return edits.flatMap((edit) => changedPart(linesOf$1(textOf$3(edit.old_string)), linesOf$1(textOf$3(edit.new_string))));
}
function changePeek(call, lang, head) {
  const fields = fieldsOf$1(call.input);
  const path = textOf$3(fields.file_path);
  const hunks = hunksOf(call.output);
  const isNew = call.tool === "Write" && fieldsOf$1(call.output).type !== "update" && hunks.length === 0;
  const lines = hunks.length > 0 ? patchLines(hunks) : unpatched(call.tool, fields);
  const added = lines.filter((one) => one.tone === "added").length;
  const removed = lines.filter((one) => one.tone === "removed").length;
  const words = WORDS$2[lang];
  const part = { title: isNew ? words.created : words.changed, lines: ends(lines, DIFF_ROWS, lang) };
  return { ...head, fact: words.lines(Math.max(added, removed)), file: { name: path.split("/").at(-1) ?? path, path, added, removed }, parts: lines.length === 0 ? [] : [part] };
}

const COMMAND_ROWS = 6;
const OUTPUT = { head: 3, tail: 2 };
const FOUND_ROWS = 5;
const COMMAND_LINE_ROWS = 2;
const PATTERN_CELLS = 40;
const NUMBER_CELLS = 6;
const WORDS$1 = {
  en: {
    command: "Command",
    result: "What came back",
    nothing: "printed nothing",
    found: "Found",
    lines: "Lines",
    secret: "may hold a secret, nothing shown",
    read: (n) => `${n} ${n === 1 ? "line" : "lines"}`,
    range: (from, to) => from === to ? `line ${from}` : `lines ${from}–${to}`,
    hits: (n) => `${n} ${n === 1 ? "match" : "matches"}`,
    sought: (what) => `for “${what}”`,
    printed: (n) => `printed ${n} ${n === 1 ? "line" : "lines"}`
  },
  tr: {
    command: "Komut",
    result: "Sonuç",
    nothing: "hiçbir şey yazmadı",
    found: "Bulunanlar",
    lines: "Satırlar",
    secret: "gizli bilgi olabilir, gösterilmiyor",
    read: (n) => `${n} satır`,
    range: (from, to) => from === to ? `satır ${from}` : `satır ${from}–${to}`,
    hits: (n) => `${n} sonuç`,
    sought: (what) => `“${what}” için`,
    printed: (n) => `${n} satır çıktı`
  }
};
function endOf$1(call) {
  if (call.isInterrupted === true)
    return "stopped";
  if (call.isErrored === true)
    return "failed";
  return call.isRunning === true || call.output === undefined ? "live" : "done";
}
function headOf(call, lang) {
  const kind = kindOf$2(call.tool, call.input);
  const word = kindWord(kind, lang);
  return { kind, head: `${word.charAt(0).toLocaleUpperCase(lang)}${word.slice(1)}`, mark: GLYPH$2[KIND_ICON[kind]] };
}
const FAILED_LINE = /\b(error|errors|failed|failure|fail|fatal|exception|not ok)\b|✗|✘/i;
const toned = (text, call) => ({ text: cut$1(text), tone: FAILED_LINE.test(text) || call.isErrored === true && text.startsWith("Error") ? "error" : "plain" });
function commandPart(command, lang) {
  const rows = linesOf$1(command.trimEnd()).flatMap((line) => wrapped$1(line, COMMAND_LINE_ROWS)).map((text) => ({ text, tone: "plain" }));
  return { title: WORDS$1[lang].command, isCode: true, lines: ends(rows, { head: COMMAND_ROWS - 2, tail: 1 }, lang) };
}
function bashPeek(call, lang) {
  const command = textOf$3(fieldsOf$1(call.input).command);
  const printed = call.output === undefined ? [] : linesOf$1(outputText(call.output).trim()).filter((line) => line.trim() !== "");
  const said = printed.length === 0 ? [{ text: WORDS$1[lang].nothing, tone: "quiet" }] : ends(printed.map((line) => toned(line, call)), OUTPUT, lang);
  const result = call.output === undefined ? [] : [{ title: WORDS$1[lang].result, lines: said }];
  return { ...headOf(call, lang), fact: printed.length === 0 ? "" : WORDS$1[lang].printed(printed.length), end: endOf$1(call), parts: [commandPart(command, lang), ...result], copy: command };
}
const NUMBERED = /^\s*\d+(→| {2})/;
const readLines = (output) => {
  const file = fieldsOf$1(fieldsOf$1(output).file);
  return typeof file.content === "string" ? linesOf$1(file.content) : linesOf$1(outputText(output)).map((line) => line.replace(NUMBERED, ""));
};
const countOf = (n, lang) => n > 0 ? WORDS$1[lang].read(n) : "";
function readPeek(call, lang) {
  const fields = fieldsOf$1(call.input);
  const from = typeof fields.offset === "number" ? fields.offset : 1;
  const lines = call.output === undefined ? [] : readLines(call.output);
  const limit = typeof fields.limit === "number" ? fields.limit : undefined;
  const fact = limit === undefined ? countOf(lines.length, lang) : WORDS$1[lang].range(from, from + limit - 1);
  const shown = lines.slice(0, FOUND_ROWS).map((text, i) => ({ text: cut$1(text, CELLS$1 - NUMBER_CELLS), tone: "plain", num: from + i }));
  const rest = lines.length - shown.length;
  const part = { title: WORDS$1[lang].lines, lines: rest > 0 ? [...shown, { text: moreLines(rest, lang), tone: "quiet" }] : shown };
  return { ...headOf(call, lang), fact, end: endOf$1(call), parts: shown.length === 0 ? [] : [part] };
}
function searchPeek(call, lang) {
  const found = call.output === undefined ? [] : linesOf$1(outputText(call.output).trim()).filter((line) => line !== "");
  const pattern = textOf$3(fieldsOf$1(call.input).pattern);
  const fact = [pattern === "" ? "" : WORDS$1[lang].sought(cut$1(pattern, PATTERN_CELLS)), call.output === undefined ? "" : WORDS$1[lang].hits(found.length)].filter(Boolean).join(" · ");
  const shown = found.slice(0, FOUND_ROWS).map((text) => ({ text: cut$1(text), tone: "plain" }));
  const rest = found.length - shown.length;
  const part = { title: WORDS$1[lang].found, lines: rest > 0 ? [...shown, { text: moreLines(rest, lang), tone: "quiet" }] : shown };
  return { ...headOf(call, lang), fact, end: endOf$1(call), parts: shown.length === 0 ? [] : [part] };
}
const shownOf = (fields) => ["file_path", "notebook_path", "path", "pattern", "glob", "url", "old_string", "new_string", "content", "command", "description", "prompt"].map((key) => textOf$3(fields[key])).concat((Array.isArray(fields.edits) ? fields.edits : []).flatMap((edit) => [textOf$3(fieldsOf$1(edit).old_string), textOf$3(fieldsOf$1(edit).new_string)]));
function cardOf(call, lang, agent) {
  const fields = fieldsOf$1(call.input);
  const head = { ...headOf(call, lang), end: endOf$1(call) };
  const isFile = textOf$3(fields.file_path) !== "";
  if ((call.tool === "Edit" || call.tool === "MultiEdit" || call.tool === "Write") && isFile)
    return changePeek(call, lang, head);
  if (call.tool === "Bash" && textOf$3(fields.command) !== "")
    return bashPeek(call, lang);
  if (call.tool === "Grep" || call.tool === "Glob")
    return searchPeek(call, lang);
  if (call.tool === "Read" && isFile)
    return readPeek(call, lang);
  return call.tool === "Agent" || call.tool === "Task" ? agentPeek(call, lang, { ...head, agent }) : null;
}
function peekOf(call, lang, agent) {
  const peek = cardOf(call, lang, agent);
  if (peek === null)
    return null;
  const raw = call.output === undefined ? [] : linesOf$1(outputText(call.output));
  const content = [...raw, ...peek.parts.flatMap((part) => part.lines.map((line) => line.text))];
  const isHidden = isSecret(shownOf(fieldsOf$1(call.input))) || isSecretContent(content);
  return isHidden ? { kind: peek.kind, head: peek.head, mark: peek.mark, fact: WORDS$1[lang].secret, end: peek.end, parts: [] } : peek;
}

const isAgentCall = (tool) => tool === "Agent" || tool === "Task";
const SAVVY_AGENTS = { plugin: "savvy-progress", key: "agents" };
async function agentsOf($, calls) {
  if (!calls.some((call) => isAgentCall(call.tool)))
    return new Map;
  const value = (await $.state.get(SAVVY_AGENTS)).value;
  const runs = Array.isArray(value) ? value : [];
  return new Map(runs.flatMap((run) => typeof run?.toolUseId === "string" ? [[run.toolUseId, factsOf(run)]] : []));
}
const factsOf = (run) => ({
  ...typeof run.model === "string" ? { model: run.model } : {},
  ...typeof run.effort === "string" ? { effort: run.effort } : {},
  ...typeof run.costUsd === "number" ? { costUsd: run.costUsd } : {}
});
const isCarded = (call, carded) => isAgentCall(call.tool) && call.tool_use_id !== undefined && carded.has(call.tool_use_id);

const FILES_SHOWN = 3;
const MARKDOWN_MARKS = /([\\`*_{}[\]<>#|~])/g;
const hrefOf = (file) => `file://${encodeURI(file.path)}`;
const escaped = (text) => text.replace(MARKDOWN_MARKS, "\\$1");
const markdownLink = (file) => `[${escaped(file.name)}](<${hrefOf(file)}>)`;
function linkedWords(text, file) {
  const at = file === undefined ? -1 : text.indexOf(file.name);
  if (file === undefined || at < 0)
    return escaped(text);
  return escaped(text.slice(0, at)) + markdownLink(file) + escaped(text.slice(at + file.name.length));
}
function stepMarkdown(step) {
  if (step.files.length > 1) {
    const rest = step.files.length - FILES_SHOWN;
    return `${escaped(step.text)} · ${step.files.slice(0, FILES_SHOWN).map(markdownLink).join(", ")}${rest > 0 ? ` +${rest}` : ""}`;
  }
  const file = step.files[0];
  const line = [step.text, step.note].filter((part) => part !== "").map((part) => linkedWords(part, file)).join(" · ");
  return file === undefined || line.includes("](<") ? line : `${line} · ${markdownLink(file)}`;
}

const HOUSEKEEPING = /^mcp__(ccd_|savvy-progress__)/;
const STEPS_SHOWN = 8;
const NAMES_SHOWN = 3;
const NAME_MAX = 28;
const NAMED_BY = ["file_path", "notebook_path", "pattern", "query", "url"];
const MANY = {
  read: { en: (n) => `Reading ${n} files`, tr: (n) => `${n} dosya okuyor` },
  edit: { en: (n) => `Changing ${n} files`, tr: (n) => `${n} dosyayı değiştiriyor` },
  search: { en: (n) => `Searching the files ${n} times`, tr: (n) => `Dosyalarda ${n} arama yapıyor` },
  web: { en: (n) => `Looking on the internet ${n} times`, tr: (n) => `İnternette ${n} kez bakıyor` }
};
const RANK = ["done", "live", "stopped", "failed"];
const isTold = (tool) => !HOUSEKEEPING.test(tool);
function stateOf$1(call) {
  if (call.isInterrupted === true)
    return "stopped";
  if (call.isErrored === true)
    return "failed";
  return call.isRunning === true ? "live" : "done";
}
const worst = (states) => states.reduce((top, state) => RANK.indexOf(state) > RANK.indexOf(top) ? state : top, "done");
const unique = (list) => list.filter((item, i) => list.indexOf(item) === i);
function nameOf(input, isWhole) {
  const fields = typeof input === "object" && input !== null ? input : {};
  const field = NAMED_BY.find((key) => typeof fields[key] === "string" && fields[key] !== "");
  if (field === undefined)
    return "";
  const value = String(fields[field]);
  if (field === "url")
    return value.replace(/^\w+:\/\//, "").split("/")[0] ?? value;
  const name = field === "pattern" || field === "query" ? `“${value}”` : value.split("/").filter(Boolean).at(-1) ?? value;
  return !isWhole && name.length > NAME_MAX ? `${name.slice(0, NAME_MAX - 1)}…` : name;
}
function fileOf(input) {
  const fields = typeof input === "object" && input !== null ? input : {};
  const path = fields.file_path ?? fields.notebook_path;
  if (typeof path !== "string" || !path.startsWith("/"))
    return;
  return { name: path.split("/").filter(Boolean).at(-1) ?? path, path };
}
const toldOf = (call, lang, isWhole) => ({
  kind: kindOf$2(call.tool, call.input),
  why: purposeOf(call.input),
  said: plainCall(call.tool, call.input, lang),
  name: nameOf(call.input, isWhole),
  file: fileOf(call.input),
  state: stateOf$1(call),
  call
});
const keyOf = (told) => {
  if (told.why !== "")
    return `why:${told.why}`;
  return MANY[told.kind] === undefined ? `said:${told.said}` : `kind:${told.kind}`;
};
const listOf = (names) => names.slice(0, NAMES_SHOWN).join(", ") + (names.length > NAMES_SHOWN ? ` +${names.length - NAMES_SHOWN}` : "");
function stepOf(bucket, lang) {
  const own = { ids: bucket.flatMap((told) => told.call.tool_use_id === undefined ? [] : [told.call.tool_use_id]), call: bucket.length === 1 ? bucket[0]?.call : undefined };
  return { ...sayStep(bucket, lang), ...own };
}
function sayStep(bucket, lang) {
  const first = bucket[0];
  const state = worst(bucket.map((told) => told.state));
  const files = bucket.flatMap((told) => told.file === undefined ? [] : [told.file]).filter((file, i, all) => all.findIndex((other) => other.path === file.path) === i);
  if (first.why !== "")
    return { kind: first.kind, text: first.why, note: "", count: bucket.length, state, files };
  const names = unique(bucket.map((told) => told.name).filter((name) => name !== ""));
  const many = MANY[first.kind];
  if (many !== undefined && names.length > 1)
    return { kind: first.kind, text: many[lang](names.length), note: listOf(names), count: 1, state, files };
  return { kind: first.kind, text: first.said, note: "", count: bucket.length, state, files };
}
function trailOf(calls, lang, isWhole = false) {
  const all = calls.filter((call) => isTold(call.tool)).map((call) => toldOf(call, lang, isWhole));
  const working = all.filter((told) => told.kind !== "wait");
  const told = working.length > 0 ? working : all;
  const keys = unique(told.map(keyOf));
  const steps = keys.map((key) => stepOf(told.filter((item) => keyOf(item) === key), lang));
  return { steps: steps.slice(0, STEPS_SHOWN), more: Math.max(0, steps.length - STEPS_SHOWN) };
}

const WORDS = {
  en: { failed: "did not work", stopped: "stopped halfway", more: (n) => `+${n} more ${n === 1 ? "step" : "steps"}` },
  tr: { failed: "başarısız oldu", stopped: "yarıda kesildi", more: (n) => `+${n} adım daha` }
};
const MARK = { done: "✓", live: "●", failed: "✗", stopped: "—" };
const MARK_KEY = { done: undefined, live: "claude", failed: "error", stopped: undefined };
function endOf(state) {
  const words = pick$4(WORDS);
  if (state === "failed")
    return `${MARK.failed} ${words.failed}`;
  return state === "stopped" ? `${MARK.stopped} ${words.stopped}` : MARK[state];
}
function stepOfCall(call) {
  const file = fileOf(call.input);
  const ids = call.tool_use_id === undefined ? [] : [call.tool_use_id];
  return { kind: kindOf$2(call.tool, call.input), text: plainCall(call.tool, call.input, lang$2()), note: "", count: 1, state: stateOf$1(call), files: file === undefined ? [] : [file], ids, call };
}
async function detailOf($, draw, step) {
  const id = step.call?.tool_use_id;
  if (draw.isText || step.call === undefined || id === undefined)
    return null;
  const peek = peekOf(step.call, lang$2(), draw.agents.get(id));
  if (peek === null)
    return null;
  const copy = peek.copy;
  const onCopy = copy === undefined ? {} : { onCopy: (press) => void copied($, copy, press) };
  return { id, peek, open: await openOf($, id), onToggle: () => void togglePeek($, id), onKeep: () => void keepPeek($, id), ...onCopy };
}
function cardUnder(draw, detail) {
  if (detail.open === "")
    return null;
  const copy = detail.onCopy === undefined ? {} : { onCopy: detail.onCopy };
  return peekCard(draw.ui, detail.peek, { id: detail.id, lang: lang$2(), actions: { isKept: detail.open === "kept", onKeep: detail.onKeep, ...copy } });
}
const openerOf = (draw, detail, at) => opener(draw.ui, { id: detail.id, ...at, open: detail.open, lang: lang$2(), onPress: detail.onToggle });
function named(draw, text, step) {
  const { Link, Text } = draw.ui;
  const file = step.files.length === 1 ? step.files[0] : undefined;
  const at = file === undefined || !draw.isText || Link === undefined ? -1 : text.indexOf(file.name);
  if (file === undefined || at < 0)
    return [text];
  return [text.slice(0, at), h(Link, {
    key: `file-${at}`,
    href: hrefOf(file)
  }, h(Text, {
    color: LINK_INK.file
  }, file.name)), text.slice(at + file.name.length)];
}
function wordsOf(draw, step, at) {
  const { Box, Markdown, Text } = draw.ui;
  if (draw.isText) {
    return h(Text, {
      wrap: "truncate-end"
    }, h(Text, null, named(draw, step.text, step)), step.note === "" ? null : h(Text, {
      dimColor: true
    }, " · ", named(draw, step.note, step)));
  }
  const hasFiles = step.files.length > 0 && Markdown !== undefined;
  if (at.detail !== null) {
    const note = step.note === "" || hasFiles ? null : h(Text, {
      dimColor: true
    }, step.note);
    return h(Box, {
      flexDirection: "column"
    }, openerOf(draw, at.detail, { text: hasFiles ? stepMarkdown(step) : escaped(step.text) }), note);
  }
  if (hasFiles)
    return h(Markdown, {
      key: `${at.key}-words`,
      text: stepMarkdown(step)
    });
  return h(Box, {
    flexDirection: "column"
  }, h(Text, null, step.text), step.note === "" ? null : h(Text, {
    dimColor: true
  }, step.note));
}
function stepLine(draw, step, opts) {
  const { Box, Text } = draw.ui;
  const { key, hasEnd, hasFrame, detail } = opts;
  const tail = [step.count > 1 ? `×${step.count}` : "", hasEnd ? endOf(step.state) : ""].filter(Boolean).join(" ");
  return h(Box, {
    key: `${key}-line`,
    flexDirection: "row",
    alignItems: draw.isText ? "center" : "flex-start",
    columnGap: 1
  }, iconOf(draw, step, hasFrame), h(Box, {
    flexShrink: 1
  }, wordsOf(draw, step, { key, detail })), tail === "" ? null : h(Box, {
    flexShrink: 0
  }, h(Text, {
    color: MARK_KEY[step.state],
    dimColor: MARK_KEY[step.state] === undefined
  }, tail)));
}
function stepRow(draw, said, opts) {
  const { Box } = draw.ui;
  const step = said.state === "done" ? { ...said, text: doneOf(said.text, lang$2()) } : said;
  const card = opts.detail === null ? null : cardUnder(draw, opts.detail);
  return h(Box, {
    key: opts.key,
    flexDirection: "column"
  }, stepLine(draw, step, opts), card);
}
function under(draw, row, trail) {
  const { Box } = draw.ui;
  return h(Box, {
    flexDirection: "column"
  }, row, trail);
}
const RESULT_ROWS = 3;
async function callTrail($, draw, call) {
  const step = stepOfCall(call);
  const hasEnd = step.state === "failed" || step.state === "stopped";
  const why = purposeOf(call.input);
  const files = step.files.length > 0 ? step.files : commandFiles(call.input);
  const text = draw.isText && why !== "" ? why : step.text;
  const isSaidAbove = !draw.isText && text === why && !hasEnd;
  const detail = await detailOf($, draw, step);
  const isShown = detail === null || detail.open === "" || isSaidAbove;
  const result = isShown ? resultLine(call, lang$2(), { isWhole: !draw.isText }) : "";
  const told = isSaidAbove ? [] : [stepRow(draw, { ...step, text, note: "", files }, { key: "plain-0", hasEnd, hasFrame: true, detail })];
  return [...told, ...resultRow(draw, result, isSaidAbove ? detail : null)];
}
function resultRow(draw, result, detail) {
  const { Box, Text } = draw.ui;
  const words = result === "" ? null : h(Text, {
    key: "plain-result",
    dimColor: true,
    maxLines: draw.isText ? undefined : RESULT_ROWS
  }, result);
  if (detail === null)
    return words === null ? [] : [words];
  const card = cardUnder(draw, detail);
  if (words === null)
    return card === null ? [] : [card];
  return [h(Box, {
    key: "plain-result-row"
  }, openerOf(draw, detail, { text: escaped(result), isQuiet: true })), ...card === null ? [] : [card]];
}
async function groupTrail($, draw, calls) {
  const { Text } = draw.ui;
  const told = draw.isText ? calls : calls.filter((call) => !isCarded(call, draw.agents));
  const trail = trailOf(told, lang$2(), !draw.isText);
  const framed = trail.steps.findIndex((step) => step.state === "live");
  const firsts = trail.steps.map((step, i) => trail.steps.findIndex((other) => other.call?.tool_use_id === step.call?.tool_use_id) === i);
  const details = await Promise.all(trail.steps.map((step, i) => firsts[i] === true ? detailOf($, draw, step) : null));
  return [
    ...trail.steps.map((step, i) => stepRow(draw, step, { key: `plain-${i}`, hasEnd: true, hasFrame: i === framed, detail: details[i] ?? null })),
    trail.more > 0 ? h(Text, {
      key: "plain-more",
      dimColor: true
    }, pick$4(WORDS).more(trail.more)) : null
  ].filter((part) => part !== null);
}
async function drawOf($, e, calls) {
  const ui = $.ui.resolve(e);
  const isText = e.surface === "terminal" || !("Svg" in ui);
  return { ui, isText, agents: isText ? new Map : await agentsOf($, calls) };
}
function wirePlainRows(on, options) {
  if (options.plainWords === false)
    return;
  on("ui.render", { component: "ToolUse" }, async ($, e, next) => {
    const row = await next(e);
    const draw = await drawOf($, e, [e.props]);
    if (!isTold(e.props.tool))
      return row;
    const isCard = !draw.isText && isCarded(e.props, draw.agents);
    const trail = isCard ? [] : await callTrail($, draw, e.props);
    return trail.length === 0 ? row : pinned(e, under(draw, row, trail));
  }).catch(($, e, next) => next(e));
  on("ui.render", { component: "ToolGroup" }, async ($, e, next) => {
    const row = await next(e);
    if (e.props.isExpanded)
      return row;
    const draw = await drawOf($, e, e.props.calls);
    const trail = await groupTrail($, draw, e.props.calls);
    return trail.length === 0 ? row : pinned(e, under(draw, row, trail));
  }).catch(($, e, next) => next(e));
}

const ANSWER_MS = 1500;
let answered = null;
let asked = null;
function noteAnswer(pane) {
  answered = pane ?? answered;
}
const closeSides = async (io) => {
  const up = new Set((await io.panes()).map((each) => each.id));
  for (const side of SIDE_PANES)
    if (up.has(side))
      await io.close(side);
};
const clearUnanswered = async (io) => {
  if (await io.unanswered.read() !== null)
    await io.unanswered.write(null);
};
async function stepAside(io, pane) {
  answered = null;
  await io.stage.write(pane);
  await io.close(HUB_PANE);
  await io.close(MODS_PANE);
  await closeSides(io);
  await clearUnanswered(io);
}
async function watchAnswer(io, ask) {
  if (asked !== ask || paneOf(await io.stage.read()) !== HUB_PANE)
    return;
  await io.unanswered.write(ask.pane);
  if (!isHubShown(await io.panes()))
    await io.show(HUB_PANE, false);
}
async function openPane(io, pane) {
  if (pane === MODS_PANE || SIDE_PANES.includes(pane))
    return io.show(pane);
  const ask = { pane };
  asked = ask;
  await clearUnanswered(io);
  await io.stage.write(HUB_PANE);
  const isHeld = (await io.panes()).some((up) => up.id === HUB_PANE && up.isFocused);
  if (isHeld)
    await io.hold();
  answered = null;
  await io.ask(pane);
  if (isHeld)
    await io.close(HUB_PANE);
  if (answered !== null || !isHubShown(await io.panes()))
    await stepAside(io, answered ?? pane);
  else {
    if (isHeld)
      await io.show(HUB_PANE);
    io.later(ANSWER_MS, () => void watchAnswer(io, ask).catch((cause) => io.log(`the watch on ${pane} failed: ${String(cause)}`)));
  }
  if (isHeld)
    await io.close(HOLD_PANE);
}
async function showHub(io) {
  if ((await io.panes()).some((up) => up.id === HUB_PANE))
    await io.close(HUB_PANE);
  await io.show(HUB_PANE, false);
}

function turnOf(self) {
  if (typeof self !== "object" || self === null)
    return null;
  const { asks, isWorking } = self;
  return { asks: Array.isArray(asks) ? asks.length : 0, isWorking: isWorking === true };
}
const HELPERS_PANE = "agents";
function stateOf(now, turn, plan, ended) {
  const words = hubWords().lead;
  const waiting = now.filter((item) => item.needsYou).length;
  const running = now.filter((item) => !item.needsYou);
  const isWorking = turn?.isWorking ?? running.length > 0;
  if (turn !== null && turn.asks > 0)
    return { title: words.answer, line: words.answerLine, isAlarm: true };
  if (waiting > 0)
    return { title: words.waiting(waiting), line: isWorking ? words.alsoWorking : "", isAlarm: true };
  if (isWorking)
    return { title: words.working, line: words.nothingAsked, isAlarm: false };
  if (running.some((item) => item.row.entry.pane === HELPERS_PANE))
    return { title: words.helpers, line: words.nothingAsked, isAlarm: false };
  if (plan !== null && plan.done >= plan.total)
    return { title: words.finished, line: words.finishedLine(plan.total), isAlarm: false };
  if (ended !== "")
    return { title: words.yourTurn, line: ended, isAlarm: false };
  return { title: words.quiet, line: words.quietLine, isAlarm: false };
}
function leadOf(o) {
  const plan = o.plan?.progress ?? null;
  const state = stateOf(o.now, o.turn, plan, o.ended ?? "");
  const elsewhere = o.elsewhere ?? 0;
  const isLineAlarm = !state.isAlarm && elsewhere > 0;
  const progress = plan !== null && plan.done < plan.total ? plan : null;
  const isResting = o.turn !== null && !o.turn.isWorking && o.turn.asks === 0 && !o.now.some((item) => item.row.entry.pane === HELPERS_PANE && !item.needsYou);
  return { ...state, ...isLineAlarm ? { line: hubWords().lead.elsewhere(elsewhere) } : {}, isLineAlarm, progress, canCarryOn: progress !== null && isResting };
}

const PLAN_PANE = "plan";
function metaOf(market, hasUpdate) {
  if (market.mods.length === 0)
    return hubWords().unreadable;
  return hasUpdate ? hubWords().updateReady : "";
}
function viewOf(parts, frame) {
  const presence = withHosted(presenceOf(parts.market), parts.isUsageHosting);
  const rows = withUnanswered(rowsOf$2(parts.cards, presence, parts.layout), parts.unanswered, hubWords().noAnswer);
  const hidden = hiddenRowsOf(parts.cards, presence, parts.layout);
  const now = nowOf$2(rows, parts.now);
  const plan = rows.find((row) => row.entry.pane === PLAN_PANE)?.card ?? null;
  const turn = turnOf(parts.self);
  const isWorking = turn?.isWorking === true;
  const recent = isWorking ? null : parts.recent ?? null;
  const ended = recent === null ? "" : endedLine(recent, parts.now);
  const view = { recent, ...parts.files ? { files: parts.files } : {}, isWorking, rows, hidden, focus: focusOf(rows), now, lead: leadOf({ now, plan, turn, elsewhere: frame.village?.counts?.waiting ?? 0, ended }), isIntroDue: parts.isIntroDue === true, starter: starterOf(parts.market), meta: metaOf(parts.market, parts.hasUpdate === true), isEditing: parts.isEditing, isUpkeepOpen: parts.isUpkeepOpen === true, ...frame };
  return withDigits(view);
}
function withDigits(view) {
  const isShut = (key) => key === FOLDED_SECTION && !view.isUpkeepOpen && !view.isEditing;
  const order = [...nowRows(view).map((item) => item.row), ...groupsOf$2(view).filter((group) => !group.isHiddenGroup && !isShut(group.key)).flatMap((group) => group.rows)].map((row) => row.entry.pane);
  const digit = (row) => ({ ...row, hotkey: HOTKEYS[order.indexOf(row.entry.pane)] ?? null });
  return { ...view, rows: view.rows.map(digit), now: view.now.map((item) => ({ ...item, row: digit(item.row) })) };
}
function plainViewOf(parts, frame) {
  const rows = rowsOf$2(parts.cards, withHosted(presenceOf(parts.market), parts.isUsageHosting));
  return { rows, hidden: [], focus: null, now: [], lead: leadOf({ now: [], plan: null, turn: null }), isIntroDue: false, starter: null, meta: hubWords().plain, isEditing: false, isUpkeepOpen: true, ...frame, surface: "plain", theme: "auto" };
}

const PANE = HUB_PANE;
const TITLE = "modz";
const MENU_COMMAND = "modz:modz";
const OPEN = { plugin: "modz", key: "open" };
const STAGE = { plugin: "modz", key: "stage" };
const cardsAtom = atom({ plugin: "modz", key: "cards" }, {});
const layoutAtom = atom({ plugin: "modz", key: "layout" }, EMPTY_LAYOUT);
const editingAtom = atom({ plugin: "modz", key: "isEditing" }, false);
const upkeepAtom = atom({ plugin: "modz", key: "isUpkeepOpen" }, false);
const beatAtom = atom({ plugin: "modz", key: "beat" }, 0);
const updatesAtom = atom({ plugin: "modz", key: "updates" }, null);
const unansweredAtom = atom({ plugin: "modz", key: "unanswered" }, null);
const introAtom = atom({ plugin: "modz", key: "isIntroDue" }, false);
const recentAtom = atom({ plugin: "modz", key: "recent" }, null);
const CP_VIEW = { plugin: "checkpoint", key: "view" };
const ACT = { plugin: "modz", key: "act" };
const UNDO_PAGE = "checkpoints";
const LAYOUT_KEY = "layout";
const INTRO_KEY = "isIntroSeen";
const DEFAULT_COLUMNS = 80;
async function themeNow($) {
  return themeOf(await $.env.get("MODZ_THEME").catch(() => {
    return;
  }));
}
const swapOf = ($) => ({
  panes: () => $.ui.panes(),
  show: (pane, isFocused) => show($, pane, isFocused).then(() => refreshSide($, pane)),
  hold: () => $.ui.open({ id: HOLD_PANE, title: TITLE }),
  close: (id) => closeQuietly($, id),
  stage: { read: async () => (await $.state.get(STAGE)).value, write: (pane) => $.state.set(STAGE, { pane, at: Date.now() }) },
  ask: (pane) => $.state.set(OPEN, { pane, at: Date.now() }).catch((cause) => $.ui.log(`modz: asking for ${pane} failed: ${String(cause)}`, { to: "debug" })),
  unanswered: { read: () => read($, unansweredAtom), write: (pane) => update($, unansweredAtom, () => pane) },
  later: (ms, work) => $.clock.after(ms, work),
  log: (text) => $.ui.log(`modz: ${text}`, { to: "debug" })
});
async function introSeen($) {
  await update($, introAtom, () => false);
  await $.store.set(INTRO_KEY, true);
}
async function saveLayout($, change) {
  const next = change(await read($, layoutAtom));
  await update($, layoutAtom, () => next);
  await $.store.set(LAYOUT_KEY, next);
}
async function showPage($, page) {
  hubKept.isHeld = true;
  await $.state.set(STAGE, { pane: page, at: Date.now() });
  await $.ui.open({ id: PANE, title: titleOf$2(page), focus: true });
  await toTop($);
  const up = new Set((await $.ui.panes().catch(() => [])).map((each) => each.id));
  for (const own of OWN_PANES)
    if (own !== PANE && up.has(own))
      await closeQuietly($, own);
}
async function openOrPoint($, pane) {
  const [mod, card] = Object.entries(await read($, cardsAtom)).find(([, each]) => each.pane === pane && each.isBandOnly === true) ?? [];
  if (HUB_DRAWN.includes(pane))
    return showPage($, pane);
  if (card === undefined)
    return openPane(swapOf($), pane);
  $.ui.toast(hubWords().inBand(card.title ?? String(mod)));
}
async function undoLast($, askedAt) {
  const ref = pointOf(await valueOf($.state.get(CP_VIEW)), askedAt);
  await openOrPoint($, UNDO_PAGE);
  if (ref !== null)
    await $.state.set(ACT, { page: UNDO_PAGE, action: "undo", arg: ref, at: Date.now() });
}
async function openChatLink($, link) {
  const platform = await platformFrom({
    os: () => $.env.get("OS"),
    told: async () => (await $.session.info()).platform,
    uname: async () => (await $.process.run(["uname", "-s"], { timeoutMs: 3000 })).stdout
  });
  const ran = { exitCode: 1 };
  const run = async (argv, timeoutMs) => Object.assign(ran, await $.process.run(argv, { timeoutMs }));
  await openLink({ run }, { link, platform }).catch(() => {
    return;
  });
  if (ran.exitCode !== 0)
    $.ui.toast(hubWords().village.notOpened);
}
function actionsOf($) {
  const run = (what, work) => work().catch((cause) => $.ui.log(`modz: ${what} failed: ${String(cause)}`, { to: "debug" }));
  return {
    onOpen: (pane) => run(`opening ${pane}`, () => openOrPoint($, pane)),
    onEdit: (isEditing) => run("customizing", () => update($, editingAtom, () => isEditing)),
    onMove: (opts) => run("moving a row", () => saveLayout($, (layout) => moveUp(layout, opts))),
    onHide: (opts) => run("hiding a row", () => saveLayout($, (layout) => setHidden(layout, opts))),
    onReset: () => run("resetting the hub", () => saveLayout($, () => EMPTY_LAYOUT)),
    onFold: (isOpen) => run("folding upkeep", () => update($, upkeepAtom, () => isOpen)),
    onIntroSeen: () => run("putting the first-time card away", () => introSeen($)),
    onCopy: (text, press) => run("copying a line", () => copy($, text, press)),
    onAsk: (text) => run("asking Claude", () => $.prompt.submit({ text, asUser: true })),
    onAct: (page, action) => run(`handing ${action} to ${page}`, () => $.state.set(ACT, { page, action, at: Date.now() })),
    onUndoLast: (askedAt) => run("taking the last request back", () => undoLast($, askedAt)),
    onOpenChat: (link) => run("opening a chat", () => openChatLink($, link))
  };
}
const MINUTE_MS = 60000;
const valueOf = (read) => read.then((got) => got.value, () => {
  return;
});
async function villageOf($, site) {
  if (site.surface !== "desktop")
    return null;
  const prefs = await valueOf($.state.get({ plugin: "skins", key: "prefs" }));
  if (prefs?.world !== true)
    return null;
  try {
    const [self, crew, chats, tasks, clock, sky, ground] = await Promise.all([
      valueOf($.state.get({ plugin: "savvy-progress", key: "self" })),
      valueOf($.state.get({ plugin: "savvy-progress", key: "village" })),
      valueOf($.state.get({ plugin: "savvy-progress", key: "chats" })),
      valueOf($.state.get({ plugin: "plan-steps", key: "tasks" })),
      $.clock.now(),
      valueOf($.state.get({ plugin: "savvy-progress", key: "sky" })),
      valueOf($.state.get({ plugin: "skins", key: "ground" }))
    ]);
    const kept = { self, crew, chats, tasks };
    const now = Math.floor(clock / MINUTE_MS) * MINUTE_MS;
    return villageSvg({ width: villageWidth(site.columns), now, chats: chatsOf(kept, now), sky: skyIn(sky), ground });
  } catch (cause) {
    $.ui.log(`modz: the village could not be drawn: ${String(cause)}`, { to: "debug" });
    return null;
  }
}
async function frameOf($, site) {
  const [theme, village] = await Promise.all([themeNow($), villageOf($, site)]);
  return { ...site, theme, actions: actionsOf($), village };
}
async function partsOf($) {
  const [, cards, layout, isEditing, host, market, unanswered, now, updates, isUpkeepOpen, self, isIntroDue, recent] = await Promise.all([
    read($, beatAtom),
    read($, cardsAtom),
    read($, layoutAtom),
    read($, editingAtom),
    $.state.get({ plugin: "hud-pro", key: "host" }).catch(() => ({ value: false })),
    marketSoon(diskOf($)),
    read($, unansweredAtom),
    $.clock.now().catch(() => Date.now()),
    read($, updatesAtom),
    read($, upkeepAtom),
    valueOf($.state.get({ plugin: "savvy-progress", key: "self" })),
    read($, introAtom),
    read($, recentAtom)
  ]);
  const files = recent !== null && recent.files.length > 0 ? pageFileRefs($, await readFileRefs($), recent.files) : undefined;
  return { market, cards, layout, isEditing, unanswered, now, isUsageHosting: host.value === true, hasUpdate: updates?.hasNew === true, isUpkeepOpen, self, isIntroDue, recent, ...files ? { files } : {} };
}
async function hubDrawn($, e, toView) {
  const columns = e.props.bodyColumns || e.viewport?.columns || DEFAULT_COLUMNS;
  const [parts, frame] = await Promise.all([partsOf($), frameOf($, { surface: e.surface, columns })]);
  return pinned(e, hubTree($.ui.resolve(e), toView(parts, frame)));
}
function stageHooks(on) {
  on("state.set", { key: "home" }, async ($, e, next) => {
    const done = await next(e);
    const from = e.plugin;
    if (from !== "modz") {
      const pane = paneOf(e.value);
      const go = () => pane === null ? openHub($) : openOrPoint($, pane);
      $.clock.after(0, () => void go().catch((cause) => $.ui.log(`modz: the hub could not come back: ${String(cause)}`, { to: "debug" })));
    }
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { key: "shown" }, async ($, e, next) => {
    const done = await next(e);
    const from = e.plugin;
    const pane = paneOf(e.value);
    if (from !== "modz" && pane !== null)
      await stepAside(swapOf($), pane);
    return done;
  }).catch(($, e, next) => {
    const from = e.plugin;
    const kind = next.error.kind;
    if (kind === "re-entry" && from !== "modz")
      noteAnswer(paneOf(e.value));
    return next(e);
  });
  for (const command of ["modz", MENU_COMMAND]) {
    on("command.run", { command }, async ($, e) => {
      const arg = e.args.trim().toLowerCase();
      if (arg === "help")
        return { text: helpText(await marketOf(diskOf($)), await $.command.list().catch(() => [])) };
      if (arg === "check") {
        const market = await marketOf(diskOf($)).catch(() => ({ mods: [] }));
        return { text: checkText(await checkFacts($, market.mods.filter((mod) => mod.isEnabled === true).map((mod) => mod.name))) };
      }
      await openHub($);
      return { text: hubWords().opened };
    });
  }
  on("command.describe", { command: MENU_COMMAND }, (_$, e, next) => next({ ...e, isHidden: true }));
}
async function reopenKept($) {
  const staged = paneOf((await $.state.get(STAGE)).value);
  if (staged !== null && !OWN_PANES.includes(staged))
    return;
  if ((await $.ui.panes()).length === 0)
    await show($, PANE, false);
}
const homeOf = ($) => () => void openHub($).catch((cause) => $.ui.log(`modz: the hub could not come back: ${String(cause)}`, { to: "debug" }));
async function stagedTree($, e, staged) {
  if (staged === MODS_PANE)
    return catalogPage($, e);
  const side = staged !== null && SIDE_PANES.includes(staged) ? await sidePage($, e, staged) : null;
  if (side !== null)
    return side;
  if (staged !== null && HUB_DRAWN.includes(staged))
    return pinned(e, await pageTree($, e, { page: staged, ui: $.ui.resolve(e), columns: e.props.bodyColumns || DEFAULT_COLUMNS, surface: e.surface, onHome: homeOf($) }));
  if (!hubKept.isHeld) {
    hubKept.isHeld = true;
    $.clock.after(0, () => void reopenKept($).catch((cause) => $.ui.log(`modz: the kept hub tab could not be opened: ${String(cause)}`, { to: "debug" })));
  }
  return hubDrawn($, e, viewOf);
}
function paneHooks(on) {
  on("ui.render", { component: "Pane", requestId: PANE }, async ($, e) => {
    const tree = await stagedTree($, e, paneOf((await $.state.get(STAGE)).value));
    drawnWhole();
    return tree;
  }).catch(async ($, e, next) => {
    const kind = next.error.kind;
    if (kind === "re-entry")
      return next(e);
    const staged = await $.state.get(STAGE).then((got) => paneOf(got.value), () => null);
    const page = staged !== null && (OWN_PANES.includes(staged) || HUB_DRAWN.includes(staged)) && staged !== PANE ? staged : null;
    const reason = String(next.error.message ?? next.error.kind);
    $.ui.log(`modz: the ${page ?? "hub"} fell back to its plain view: ${reason}`, { to: "debug" });
    await drawFell($, page ?? "hub", reason);
    if (page !== null)
      return pinned(e, await fallenPage($, $.ui.resolve(e), { title: paneWords(page).title, onHome: homeOf($) }));
    try {
      return await hubDrawn($, e, plainViewOf);
    } catch (cause) {
      await drawFell($, "hub-plain", String(cause));
      return pinned(e, await fallenPage($, $.ui.resolve(e), { onHome: null }));
    }
  });
  on("ui.render", { component: "Pane", requestId: HOLD_PANE }, async ($, e) => {
    const { Box } = $.ui.resolve(e);
    return h(Box, null);
  });
  on("ui.render", { component: "Pane", requestId: MODS_PANE }, ($, e) => catalogPage($, e));
}
async function catalogPage($, e) {
  const ui = $.ui.resolve(e);
  const onHome = () => void openHub($).catch((cause) => $.ui.log(`modz: the hub could not be opened: ${String(cause)}`, { to: "debug" }));
  const [market, commands] = await Promise.all([marketOf(diskOf($)), $.command.list().catch(() => [])]);
  keepMarket(market);
  return pinned(e, modzTree(ui, { market, commands, surface: e.surface, onHome, onCopy: (text, press) => copy($, text, press) }));
}
function footerOf($, e, modes) {
  const onPress = () => showHub(swapOf($)).catch((cause) => $.ui.log(`modz: the footer's panel button failed: ${String(cause)}`, { to: "debug" }));
  return pinned(e, footerTree($.ui.resolve(e), { modes, onPress }));
}
function footerHooks(on) {
  on("ui.render", { component: "SessionMode" }, async ($, e, next) => {
    if (e.surface !== "desktop")
      return next(e);
    const tree = footerOf($, e, e.props.modes);
    lastFooter.modes = e.props.modes;
    return tree;
  }).catch(($, e, next) => {
    const kind = next.error.kind;
    if (kind === "re-entry" || e.surface !== "desktop" || lastFooter.modes === null)
      return next(e);
    drawFell($, "footer", String(next.error.message ?? next.error.kind));
    try {
      return footerOf($, e, lastFooter.modes);
    } catch (cause) {
      $.ui.log(`modz: the footer's last labels could not be drawn either: ${String(cause)}`, { to: "debug" });
      return next(e);
    }
  });
}
const register = (on, options) => {
  wireLife(on, options);
  stageHooks(on);
  wireCards(on);
  wireRecent(on);
  wireUpkeep(on);
  paneHooks(on);
  wireFilesPage(on);
  footerHooks(on);
  wireLanguageKeeper(on, options);
  wirePlainRows(on, options);
  wirePressLog(on);
};

export { register };

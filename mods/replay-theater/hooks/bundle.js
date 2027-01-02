// Built by `bin/modz build` from the files beside it. Never edited by hand.
import { atom, read, update } from 'claude-code';

const MAX_LCS_LINES = 400;
const SPAN_SHARE_MAX = 0.7;
function splitLines(text) {
  if (text === undefined || text === null || text === "")
    return [];
  const lines = String(text).split(`
`);
  if (lines.length > 1 && lines[lines.length - 1] === "")
    lines.pop();
  return lines;
}
function lcsTable(a, b) {
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1;i >= 0; i--) {
    for (let j = b.length - 1;j >= 0; j--) {
      const row = dp[i];
      row[j] = a[i] === b[j] ? (dp[i + 1]?.[j + 1] ?? 0) + 1 : Math.max(dp[i + 1]?.[j] ?? 0, row[j + 1] ?? 0);
    }
  }
  return dp;
}
function sharedEnds(a, b) {
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head])
    head++;
  let tail = 0;
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail])
    tail++;
  return { head, tail };
}
function middleDiff(a, b) {
  if (a.length > MAX_LCS_LINES || b.length > MAX_LCS_LINES) {
    return [...a.map((t) => ({ op: "-", t })), ...b.map((t) => ({ op: "+", t }))];
  }
  const dp = lcsTable(a, b);
  const out = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out.push({ op: " ", t: a[i] });
      i++;
      j++;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0))
      out.push({ op: "-", t: a[i++] });
    else
      out.push({ op: "+", t: b[j++] });
  }
  while (i < a.length)
    out.push({ op: "-", t: a[i++] });
  while (j < b.length)
    out.push({ op: "+", t: b[j++] });
  return out;
}
function diffLines(oldText, newText, around = 1) {
  const a = splitLines(oldText);
  const b = splitLines(newText);
  const { head, tail } = sharedEnds(a, b);
  const same = (t) => ({ op: " ", t });
  const out = [
    ...a.slice(0, head).map(same),
    ...middleDiff(a.slice(head, a.length - tail), b.slice(head, b.length - tail)),
    ...a.slice(a.length - tail).map(same)
  ];
  return withSpans(trimContext(out, around));
}
const isChange = (line) => line !== undefined && line.op !== " ";
function trimContext(lines, around = 1) {
  if (!lines.some(isChange))
    return lines;
  const out = [];
  let skipped = false;
  lines.forEach((line, k) => {
    if (lines.slice(Math.max(0, k - around), k + around + 1).some(isChange)) {
      if (skipped && out.length > 0)
        out.push({ op: "~", t: "⋯" });
      out.push(line);
      skipped = false;
    } else
      skipped = true;
  });
  return out;
}
function countChanges(diff) {
  return {
    add: diff.filter((line) => line.op === "+").length,
    del: diff.filter((line) => line.op === "-").length
  };
}
const isWord = (char) => char !== undefined && /[\p{L}\p{N}_$]/u.test(char);
function changedSpans(before, after) {
  let head = 0;
  while (head < before.length && head < after.length && before[head] === after[head])
    head++;
  while (head > 0 && isWord(before[head - 1]) && (isWord(before[head]) || isWord(after[head])))
    head--;
  let tail = 0;
  const room = Math.min(before.length, after.length) - head;
  while (tail < room && before[before.length - 1 - tail] === after[after.length - 1 - tail])
    tail++;
  const endOf = (text) => text.length - tail;
  while (tail > 0 && isWord(before[endOf(before)]) && (isWord(before[endOf(before) - 1]) || isWord(after[endOf(after) - 1])))
    tail--;
  const longest = Math.max(before.length, after.length);
  const changed = Math.max(endOf(before) - head, endOf(after) - head);
  if (longest === 0 || changed / longest > SPAN_SHARE_MAX || head + tail === 0)
    return null;
  return { before: { start: head, end: endOf(before) }, after: { start: head, end: endOf(after) } };
}
function withSpans(lines) {
  const out = lines.map((line) => ({ ...line }));
  let k = 0;
  while (k < out.length) {
    let removed = 0;
    while (out[k + removed]?.op === "-")
      removed++;
    let added = 0;
    while (out[k + removed + added]?.op === "+")
      added++;
    if (removed > 0 && removed === added)
      pairSpans(out, { from: k, count: removed });
    k += Math.max(1, removed + added);
  }
  return out;
}
function pairSpans(lines, run) {
  for (let n = 0;n < run.count; n++) {
    const before = lines[run.from + n];
    const after = lines[run.from + run.count + n];
    const spans = changedSpans(before.t, after.t);
    if (spans === null)
      continue;
    before.span = spans.before;
    after.span = spans.after;
  }
}

let current$1 = "en";
const langOf$1 = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang$1(value) {
  current$1 = langOf$1(value);
  return current$1;
}
const lang = () => current$1;
const pick$1 = (table) => table[current$1];
const upper = (text) => text.toLocaleUpperCase(current$1);

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const EN$1 = {
  title: "Watch last turn",
  command: 'Replay: step through the file edits of the last turn; "turns" or "sessions" to go back further',
  commandCount: (n) => `Replay: ${count(n, "edit", "edits")}`,
  commandEmpty: "Replay: no edits yet.",
  justNow: "just now",
  minutesAgo: (n) => `${n}m ago`,
  hoursAgo: (n) => `${n}h ago`,
  daysAgo: (n) => `${n}d ago`,
  prev: "Previous",
  next: "Next",
  finish: "Finish",
  close: "Close",
  unknownFile: "(unknown file)",
  replaceAll: "replaced everywhere",
  editOf: (k, total) => `edit ${k}/${total}`,
  newFile: "new file",
  rewrite: "rewrite",
  emptyLead: "No edits yet",
  emptyRest: "When Claude finishes a turn that edits files, its steps play here.",
  editsInFiles: (edits, files) => `${count(edits, "edit", "edits")} in ${count(files, "file", "files")}`,
  nowOn: (k, name) => `now on edit ${k}: ${name}`,
  diffAlt: "Change: removed and added lines",
  editsAndFiles: (edits, files) => `${count(edits, "edit", "edits")} · ${count(files, "file", "files")}`,
  hubLastTurn: (facts) => `last turn with edits: ${facts}`,
  byCommands: (n) => `${count(n, "command", "commands")} in this turn may have changed files; those changes cannot be replayed.`,
  explaining: "explaining",
  planStep: (index, total) => `Plan step ${index}/${total}`,
  projectRoot: "main project folder",
  editNumber: (k, total) => `Edit ${k} / ${total}`,
  moreLines: (n) => `… ${count(n, "more line", "more lines")}`,
  noLineChanges: "no line changes",
  removed: "Removed",
  added: "Added",
  changedWord: "Changed word",
  unchanged: "Unchanged",
  linesAdded: (n) => `${count(n, "line", "lines")} added`,
  removedCount: (n) => `${n} removed`,
  earlier: (n) => `↑ ${n} earlier`,
  moreEdits: (n) => `↓ ${count(n, "more edit", "more edits")}`,
  turns: "Turns",
  pastSessions: "Past sessions",
  thisSession: "This session",
  watchTurn: "Watch",
  openSession: "Open",
  more: "More",
  turnsTitle: "Turns with edits",
  sessionsTitle: "Past sessions",
  sessionsSub: (n) => `This project · ${count(n, "session", "sessions")}`,
  older: (n) => `${count(n, "older session", "older sessions")} not listed`,
  turnN: (n) => `Turn ${n}`,
  turnsAndEdits: (turns, edits) => `${count(turns, "turn", "turns")} · ${count(edits, "edit", "edits")}`,
  noEdits: "no edits",
  turnCount: (n) => count(n, "turn", "turns"),
  unreadable: "saved conversation not readable",
  reading: "Reading the saved conversation…",
  readingSessions: "Reading sessions…",
  unavailableLead: "No saved conversations to read",
  unavailableRest: "This session keeps no record of the conversation on this computer (transcript), so earlier turns and sessions cannot be read here.",
  noTurnsLead: "No edits in this session",
  noTurnsRest: "None of its turns changed a file.",
  cut: "only the newest part of a very long conversation was read",
  untitled: "(no message)",
  spanOnly: "edited part only",
  beforeUnknown: "whole file; earlier text not in the saved conversation",
  newCell: "new notebook cell",
  cellDeleted: "notebook cell deleted; its text not recorded",
  cellReplaced: "notebook cell replaced; old text not recorded",
  months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  date: (month, day, time) => `${month} ${day}, ${time}`,
  explainAsk: "Say what each file change does in one English sentence of at most 10 words.",
  explainForm: 'Write only "<number>: <explanation>" lines and nothing else.'
};
const TR$1 = {
  title: "Son turu izle",
  command: 'Tekrar: son turdaki dosya düzenlemelerini adım adım izle; daha gerisi için "turns" ya da "sessions"',
  commandCount: (n) => `Tekrar: ${n} düzenleme`,
  commandEmpty: "Tekrar: henüz düzenleme yok.",
  justNow: "az önce",
  minutesAgo: (n) => `${n} dk önce`,
  hoursAgo: (n) => `${n} sa önce`,
  daysAgo: (n) => `${n} gün önce`,
  prev: "Önceki",
  next: "Sonraki",
  finish: "Bitir",
  close: "Kapat",
  unknownFile: "(bilinmeyen dosya)",
  replaceAll: "her yerde değiştirildi",
  editOf: (k, total) => `düzenleme ${k}/${total}`,
  newFile: "yeni dosya",
  rewrite: "yeniden yazım",
  emptyLead: "Henüz düzenleme yok",
  emptyRest: "Claude dosya düzenleyen bir turu bitirince adımlar burada oynatılır.",
  editsInFiles: (edits, files) => `${files} dosyada ${edits} düzenleme`,
  nowOn: (k, name) => `şu an ${k}. düzenleme: ${name}`,
  diffAlt: "Değişiklik: silinen ve eklenen satırlar",
  editsAndFiles: (edits, files) => `${edits} düzenleme · ${files} dosya`,
  hubLastTurn: (facts) => `düzenleme yapan son tur: ${facts}`,
  byCommands: (n) => `Bu turda çalışan ${n} komut dosyalarda değişiklik yapmış olabilir; bu değişiklikler tekrar oynatılamaz.`,
  explaining: "açıklanıyor",
  planStep: (index, total) => `Plan adımı ${index}/${total}`,
  projectRoot: "proje ana klasörü",
  editNumber: (k, total) => `Düzenleme ${k} / ${total}`,
  moreLines: (n) => `… ${n} satır daha`,
  noLineChanges: "satır değişikliği yok",
  removed: "Silindi",
  added: "Eklendi",
  changedWord: "Değişen kelime",
  unchanged: "Değişmedi",
  linesAdded: (n) => `${n} satır eklendi`,
  removedCount: (n) => `${n} silindi`,
  earlier: (n) => `↑ ${n} önceki`,
  moreEdits: (n) => `↓ ${n} düzenleme daha`,
  turns: "Turlar",
  pastSessions: "Geçmiş oturumlar",
  thisSession: "Bu oturum",
  watchTurn: "İzle",
  openSession: "Aç",
  more: "Daha fazla",
  turnsTitle: "Düzenleme yapan turlar",
  sessionsTitle: "Geçmiş oturumlar",
  sessionsSub: (n) => `Bu proje · ${n} oturum`,
  older: (n) => `${n} eski oturum listelenmedi`,
  turnN: (n) => `Tur ${n}`,
  turnsAndEdits: (turns, edits) => `${turns} tur · ${edits} düzenleme`,
  noEdits: "düzenleme yok",
  turnCount: (n) => `${n} tur`,
  unreadable: "sohbet kaydı okunamadı",
  reading: "Sohbet kaydı okunuyor…",
  readingSessions: "Oturumlar okunuyor…",
  unavailableLead: "Okunacak sohbet kaydı yok",
  unavailableRest: "Bu oturum bu bilgisayarda sohbet kaydı (transcript) tutmuyor; önceki turlar ve oturumlar burada okunamıyor.",
  noTurnsLead: "Bu oturumda düzenleme yok",
  noTurnsRest: "Turlarının hiçbiri bir dosyayı değiştirmedi.",
  cut: "çok uzun sohbetin yalnızca son kısmı okundu",
  untitled: "(mesaj yok)",
  spanOnly: "yalnızca düzenlenen kısım",
  beforeUnknown: "tüm dosya; önceki metin sohbet kaydında yok",
  newCell: "yeni not defteri hücresi",
  cellDeleted: "not defteri hücresi silindi; metni kayıtlı değil",
  cellReplaced: "not defteri hücresi değişti; eski metni kayıtlı değil",
  months: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"],
  date: (month, day, time) => `${day} ${month} ${time}`,
  explainAsk: "Her dosya değişikliğinin ne işe yaradığını Türkçe, en fazla 10 kelimelik tek bir cümleyle yaz.",
  explainForm: 'Yalnızca "<numara>: <açıklama>" satırları yaz, başka hiçbir şey yazma.'
};
const words = () => pick$1({ en: EN$1, tr: TR$1 });

const EDIT_TOOLS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
function relPath(cwd, path) {
  if (path === undefined || path === "")
    return words().unknownFile;
  if (cwd !== "" && path.startsWith(`${cwd}/`))
    return path.slice(cwd.length + 1);
  return path;
}
function writeNote(old) {
  const w = words();
  if (old.isKnown === false)
    return w.beforeUnknown;
  return old.isNew ? w.newFile : w.rewrite;
}
function notebookNote(mode) {
  const w = words();
  if (mode === "insert")
    return w.newCell;
  return mode === "delete" ? w.cellDeleted : w.cellReplaced;
}
const AROUND = 3;
const lineOf = (text, at) => text.slice(0, at).split(`
`).length - 1;
function inFile(text, change) {
  const at = text === null || typeof change.old !== "string" || change.old === "" ? -1 : text.indexOf(change.old);
  if (text === null || at < 0 || typeof change.old !== "string")
    return { diff: diffLines(change.old, change.new), text: null };
  const after = `${text.slice(0, at)}${String(change.new ?? "")}${text.slice(at + change.old.length)}`;
  const first = Math.max(0, lineOf(text, at) - AROUND);
  const last = lineOf(text, at + change.old.length) + AROUND;
  const grown = lineOf(after, at + String(change.new ?? "").length) - lineOf(text, at + change.old.length);
  const window = (whole, end) => whole.split(`
`).slice(first, end + 1).join(`
`);
  return { diff: diffLines(window(text, last), window(after, last + grown), AROUND), text: after };
}
const knownText = (old) => old.isKnown === false || old.isNew ? null : old.text;
function multiSteps(base, edits, start) {
  let text = start;
  return edits.map((edit, k) => {
    const made = inFile(text, { old: edit.old_string, new: edit.new_string });
    text = made.text;
    return { ...base, diff: made.diff, note: words().editOf(k + 1, edits.length), hasContext: made.text !== null };
  });
}
async function stepsFor(io, e) {
  const file = relPath(io.cwd, e.tool === "NotebookEdit" ? e.notebook_path : e.file_path);
  const said = typeof e.description === "string" && e.description.trim() !== "" ? e.description.trim() : undefined;
  const base = { tool: e.tool, file, toolUseId: e.tool_use_id, agentId: e.agentId, ...said === undefined ? {} : { said } };
  const w = words();
  if (e.tool === "Edit") {
    const made = inFile(e.replace_all === true ? null : knownText(await io.before(e.file_path)), { old: e.old_string, new: e.new_string });
    return [{ ...base, diff: made.diff, note: e.replace_all === true ? w.replaceAll : "", hasContext: made.text !== null }];
  }
  if (e.tool === "MultiEdit" && Array.isArray(e.edits))
    return multiSteps(base, e.edits, knownText(await io.before(e.file_path)));
  if (e.tool === "Write") {
    const old = await io.before(e.file_path);
    return [{ ...base, diff: diffLines(old.text, e.content), note: writeNote(old) }];
  }
  if (e.tool === "NotebookEdit") {
    return [{ ...base, diff: e.edit_mode === "delete" ? [] : diffLines("", e.new_source), note: notebookNote(e.edit_mode) }];
  }
  return [];
}
const CHANGING = [
  />>?\s*(?!&|\/dev\/null)[^\s|&;]/,
  /(^|[\s;&|(])(sed|perl)\s+(-\w+\s+)*-\w*i/,
  /(^|[\s;&|(])(mv|cp|rm|touch|tee|patch|truncate|ln)\s/,
  /(^|[\s;&|(])git\s+(apply|checkout|restore|reset|stash|merge|rebase|cherry-pick|am|pull|mv|rm)\b/,
  /\s--(write|fix)\b/
];
const isChangingCommand = (command) => CHANGING.some((pattern) => pattern.test(command));
function isAnswered(result) {
  return result.deny === undefined && result.isError !== true;
}

const EXPLAIN_MODEL = "haiku";
const MAX_MODEL_STEPS = 20;
const NOTE_MAX = 90;
const SAID_MAX = 480;
const DIFF_PER_STEP = 600;
const TOKENS_PER_STEP = 40;
function shortLine(text, max = NOTE_MAX) {
  const line = text.split(`
`).map((part) => part.replace(/^[\s#>*-]+/, "").trim()).find((part) => part !== "") ?? "";
  const plain = line.replace(/[*_`]/g, "");
  const sentence = (plain.match(/^(.+?[.!?])(\s|$)/)?.[1] ?? plain).replace(/[.:;,]+$/, "").trim();
  return sentence.length > max ? `${sentence.slice(0, max - 1).trimEnd()}…` : sentence;
}
function isPrompt(message) {
  return message.role === "user" && message.text.trim() !== "" && (message.toolResults ?? []).length === 0;
}
function notesFromMessages(messages, ids) {
  const notes = new Map;
  let pending = "";
  for (const message of messages) {
    if (isPrompt(message))
      pending = "";
    if (message.role !== "assistant")
      continue;
    if (message.text.trim() !== "")
      pending = shortLine(message.text, SAID_MAX);
    for (const use of message.toolUses) {
      if (ids.has(use.tool_use_id) && pending !== "")
        notes.set(use.tool_use_id, pending);
    }
    if (message.toolUses.some((use) => !EDIT_TOOLS.has(use.tool)))
      pending = "";
  }
  return notes;
}
function idsOfLoop(steps, agentId) {
  return new Set(steps.flatMap((step) => step.agentId === agentId && step.toolUseId !== undefined ? [step.toolUseId] : []));
}
function unexplained(steps) {
  return steps.flatMap((step, index) => step.said === undefined && step.diff.length > 0 ? [index] : []).slice(0, MAX_MODEL_STEPS);
}
function diffText(step) {
  return step.diff.map((line) => `${line.op === "~" ? " " : line.op}${line.t}`).join(`
`).slice(0, DIFF_PER_STEP);
}
function buildPrompt(steps, indexes) {
  const blocks = indexes.map((index, n) => {
    const step = steps[index];
    return `### ${n + 1}: ${step.file}
${diffText(step)}`;
  });
  const w = words();
  const prompt = [
    w.explainAsk,
    w.explainForm,
    "",
    ...blocks
  ].join(`
`);
  return { prompt, maxTokens: TOKENS_PER_STEP * indexes.length };
}
function parseReply(text, indexes) {
  const notes = new Map;
  for (const line of text.split(`
`)) {
    const found = line.match(/^\s*(\d+)\s*[:.)-]\s*(.+)$/);
    const index = found === null ? undefined : indexes[Number(found[1]) - 1];
    const note = found === null ? "" : shortLine(found[2], SAID_MAX);
    if (index !== undefined && note !== "")
      notes.set(index, note);
  }
  return notes;
}
function withNotes(steps, noteOf) {
  return steps.map((step, index) => {
    const said = step.said ?? noteOf(step, index);
    return said === undefined ? step : { ...step, said };
  });
}

const MODEL_TIMEOUT_MS = 20000;
function why(error) {
  return error instanceof Error ? error.message : "bilinmiyor";
}
async function transcriptNotes(io, steps) {
  const notes = new Map;
  for (const agentId of new Set(steps.map((step) => step.agentId))) {
    const ids = idsOfLoop(steps, agentId);
    if (ids.size === 0)
      continue;
    try {
      const found = await io.messages(agentId);
      if (Array.isArray(found))
        notesFromMessages(found, ids).forEach((note, id) => notes.set(id, note));
    } catch (error) {
      io.log(`replay-theater: transcript not readable (${why(error)})`);
    }
  }
  return notes;
}
async function modelNotes(io, steps) {
  const indexes = unexplained(steps);
  if (indexes.length === 0)
    return new Map;
  const { prompt, maxTokens } = buildPrompt(steps, indexes);
  const reply = await io.complete({ model: EXPLAIN_MODEL, prompt, maxTokens, effort: "low", timeoutMs: MODEL_TIMEOUT_MS });
  if (reply.isAnswered)
    return parseReply(reply.text, indexes);
  io.log(`replay-theater: no explanation from the model (${reply.reason})`);
  return new Map;
}
async function explainReplay(io, id) {
  const replay = await io.replay();
  if (replay === null || replay.id !== id || replay.explain !== "none")
    return;
  await io.change(id, (current) => ({ ...current, explain: "pending" }));
  try {
    const said = await transcriptNotes(io, replay.steps);
    await io.change(id, (current) => ({ ...current, steps: withNotes(current.steps, (step) => step.toolUseId === undefined ? undefined : said.get(step.toolUseId)) }));
    const fresh = await io.replay();
    const guessed = fresh === null || fresh.id !== id ? new Map : await modelNotes(io, fresh.steps);
    await io.change(id, (current) => ({ ...current, steps: withNotes(current.steps, (_, index) => guessed.get(index)) }));
  } catch (error) {
    io.log(`replay-theater: explaining failed (${why(error)})`);
  } finally {
    await io.change(id, (current) => ({ ...current, explain: "done" }));
  }
}

const PLAN_TOOLS = ["TodoWrite", "TaskCreate", "TaskUpdate", "TaskList"];
function asStatus(value) {
  return value === "pending" || value === "in_progress" || value === "completed" ? value : null;
}
function asItems(list, titleKey) {
  if (!Array.isArray(list))
    return [];
  return list.flatMap((raw, index) => {
    const status = asStatus(raw?.status);
    const title = raw?.[titleKey];
    if (status === null || typeof title !== "string")
      return [];
    const id = typeof raw.id === "string" ? raw.id : String(index + 1);
    return [{ id, title, status }];
  });
}
function created(items, input, result) {
  if (typeof input.subject !== "string")
    return items;
  const task = result?.task;
  const id = typeof task?.id === "string" ? task.id : String(items.length + 1);
  return [...items, { id, title: input.subject, status: "pending" }];
}
function updated(items, input) {
  if (input.status === "deleted")
    return items.filter((item) => item.id !== input.taskId);
  return items.map((item) => {
    if (item.id !== input.taskId)
      return item;
    const title = typeof input.subject === "string" ? input.subject : item.title;
    return { ...item, title, status: asStatus(input.status) ?? item.status };
  });
}
function planAfter(items, input, result) {
  const fields = result ?? undefined;
  switch (input.tool) {
    case "TodoWrite":
      return asItems(input.todos, "content");
    case "TaskCreate":
      return created(items, input, fields);
    case "TaskUpdate":
      return updated(items, input);
    case "TaskList":
      return Array.isArray(fields?.tasks) ? asItems(fields.tasks, "subject") : items;
    default:
      return items;
  }
}
function currentStep(items) {
  const index = items.findIndex((item) => item.status === "in_progress");
  const item = items[index];
  return item === undefined ? null : { index: index + 1, total: items.length, title: item.title };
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
const COMMAND$1 = /<command-name>\s*\/?([^<\s]+)\s*<\/command-name>/;
const HELPER$1 = /^Agent "(.+)" (?:was )?(\w+)/;
const JOB = /^Background command "(.+)" (?:was )?(\w+)/;
const EXIT = /exit code (\d+)/;
const FAILED = /^(failed|errored|crashed)$/;
const STOPPED$1 = /^(stopped|killed|cancelled|canceled)$/;
const DONE$1 = /^(finished|completed|done)$/;
const ENTITIES = { "&lt;": "<", "&gt;": ">", "&amp;": "&", "&quot;": '"', "&#39;": "'" };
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
const decoded = (text) => text.replace(/&(lt|gt|amp|quot|#39);/g, (code) => ENTITIES[code] ?? code);
const NAMED$1 = new RegExp(`^(?:${Object.values(SAID).flatMap((entry) => [...entry]).map((form) => form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace("\\{x\\}", ".+")).join("|")})$`);
const hasEngineTag = (text) => ENGINE_OPEN.test(text.trimStart());
const isMachineText = (text) => hasEngineTag(text) || text.trimStart().startsWith(NOTICE_LINE);
const isTurnName = (name) => NAMED$1.test(name);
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
  const helper = summary.match(HELPER$1);
  if (helper !== null)
    return say$1(helperEntry(helper[2]), lang, decoded(helper[1]));
  const job = summary.match(JOB);
  return job === null ? null : say$1(jobEntry(job[2], summary), lang, decoded(job[1]));
}
const HANDED = /^\s*Background \(from the session that started this one\):[\s\S]*?\n\s*Task:[ \t]*\n/;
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
    return own.replace(HANDED, "");
  if (relayed === null && !isMachineText(text))
    return text.replace(HANDED, "");
  const head = text.slice(0, SCAN_CHARS);
  const command = head.match(COMMAND$1);
  if (command !== null)
    return say$1(SAID.command, lang, `/${command[1]}`);
  const summary = head.match(SUMMARY)?.[1];
  const named = summary === undefined ? null : summaryName(summary.trim(), lang);
  return named ?? say$1(SAID.automatic, lang);
}

const MAIN = "";
const AGENT_TOOLS = new Set(["Agent", "Task"]);
const KEPT_TOOLS = new Set([...EDIT_TOOLS, ...PLAN_TOOLS, ...AGENT_TOOLS]);
const ROLE = /"type":\s*"(user|assistant)"/;
const RESULT_ID = /"tool_use_id":\s*"([^"]+)"/g;
const COMMAND = /<command-name>([^<]*)<\/command-name>/;
const COMMAND_ARGS = /<command-args>([^<]*)<\/command-args>/;
const INTERRUPTED = "[Request interrupted";
const newReader = (agent) => ({ agent, wanted: new Set, lastAt: "", skipped: 0 });
const isFields = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const textOf$1 = (value) => typeof value === "string" ? value : "";
const WRAPPED = /^<([a-z][\w-]*)\b[^>]*>[\s\S]*<\/\1>$/;
function promptText(raw) {
  const text = raw.trim();
  const command = text.match(COMMAND);
  if (command !== null)
    return [command[1], text.match(COMMAND_ARGS)?.[1] ?? ""].join(" ").trim();
  const relayed = relayedWords(text);
  if (relayed !== null)
    return relayed;
  if (hasEngineTag(text) || WRAPPED.test(text) || text.startsWith(INTERRUPTED))
    return "";
  return text;
}
function isWorthParsing(line, reader) {
  const role = line.match(ROLE)?.[1];
  if (role === undefined)
    return false;
  if (role === "assistant" || !line.includes('"tool_use_id"'))
    return true;
  return [...line.matchAll(RESULT_ID)].some((found) => reader.wanted.has(found[1]));
}
function assistantEvents({ record, at }, content, reader) {
  const agent = record.isSidechain === true && reader.agent === MAIN ? `side:${textOf$1(record.agentId)}` : reader.agent;
  return content.flatMap((block) => {
    if (!isFields(block))
      return [];
    if (block.type === "text" && textOf$1(block.text).trim() !== "")
      return [{ kind: "said", at, agent, text: textOf$1(block.text) }];
    const id = textOf$1(block.id);
    const tool = textOf$1(block.name);
    if (block.type !== "tool_use" || id === "" || !KEPT_TOOLS.has(tool) || !isFields(block.input))
      return [];
    reader.wanted.add(id);
    return [{ kind: "use", at, agent, id, tool, input: block.input }];
  });
}
function userEvents({ record, at }, content, reader) {
  const blocks = Array.isArray(content) ? content.filter(isFields) : [];
  const results = blocks.filter((block) => block.type === "tool_result" && reader.wanted.has(textOf$1(block.tool_use_id)));
  const detail = results.length === 1 && isFields(record.toolUseResult) ? record.toolUseResult : undefined;
  if (blocks.some((block) => block.type === "tool_result")) {
    return results.map((block) => ({ kind: "result", at, id: textOf$1(block.tool_use_id), isError: block.is_error === true, detail }));
  }
  if (record.isMeta === true || record.isSidechain === true || reader.agent !== MAIN)
    return [];
  const raw = typeof content === "string" ? content : blocks.map((block) => block.type === "text" ? textOf$1(block.text) : "").join(`
`);
  const text = promptText(raw);
  return text === "" ? [] : [{ kind: "prompt", at, text }];
}
function parsed(line, reader) {
  try {
    const record = JSON.parse(line);
    return isFields(record) ? record : null;
  } catch {
    reader.skipped += 1;
    return null;
  }
}
function eventsOfLine(line, reader) {
  if (line.trim() === "" || !isWorthParsing(line, reader))
    return [];
  const record = parsed(line, reader);
  const message = record === null ? undefined : record.message;
  if (record === null || !isFields(message))
    return [];
  const stamp = textOf$1(record.timestamp);
  const at = stamp === "" ? reader.lastAt : stamp;
  reader.lastAt = at;
  if (record.type === "assistant" && Array.isArray(message.content))
    return assistantEvents({ record, at }, message.content, reader);
  return record.type === "user" ? userEvents({ record, at }, message.content, reader) : [];
}

const stringOr = (value) => typeof value === "string" ? value : undefined;
const isPlanTool = (tool) => PLAN_TOOLS.includes(tool);
const timeOf = (at) => {
  const ms = Date.parse(at);
  return Number.isFinite(ms) ? ms : 0;
};
function earlier(a, b) {
  if (a.event.at === b.event.at)
    return a.k - b.k;
  return a.event.at < b.event.at ? -1 : 1;
}
function inTimeOrder(events) {
  return events.map((event, k) => ({ event, k })).sort(earlier).map((item) => item.event);
}
function beforeOf(tool, result) {
  if (tool !== "Write" && tool !== "Edit" && tool !== "MultiEdit")
    return;
  const detail = result?.detail;
  if (detail?.type === "create")
    return { text: "", isNew: true };
  if (typeof detail?.originalFile === "string")
    return { text: detail.originalFile, isNew: false };
  return { text: "", isNew: false, isKnown: false };
}
function turnFor(fold, agent) {
  const owner = fold.owners.get(agent);
  const owned = owner === undefined ? undefined : fold.turnOfUse.get(owner);
  return owned ?? fold.turns[fold.turns.length - 1];
}
function opened(fold, at, ask) {
  const turn = { n: fold.turns.length + 1, ask, at: timeOf(at), edits: [] };
  fold.turns.push(turn);
  return turn;
}
function onUse(fold, event) {
  const result = fold.results.get(event.id);
  const isAnswered = result === undefined || !result.isError;
  if (AGENT_TOOLS.has(event.tool))
    fold.turnOfUse.set(event.id, fold.turns[fold.turns.length - 1] ?? opened(fold, event.at, ""));
  if (isPlanTool(event.tool) && isAnswered && !(event.tool === "TodoWrite" && event.agent !== MAIN)) {
    fold.plan = planAfter(fold.plan, { ...event.input, tool: event.tool }, result?.detail);
  }
  if (!EDIT_TOOLS.has(event.tool)) {
    fold.said.delete(event.agent);
    return;
  }
  if (!isAnswered)
    return;
  const turn = turnFor(fold, event.agent) ?? opened(fold, event.at, "");
  const said = fold.said.get(event.agent);
  const plan = currentStep(fold.plan) ?? undefined;
  const before = beforeOf(event.tool, result);
  turn.edits.push({ id: event.id, agent: event.agent, tool: event.tool, input: event.input, ...said === undefined ? {} : { said }, ...plan === undefined ? {} : { plan }, ...before === undefined ? {} : { before } });
}
function foldSession(events, owners) {
  const results = new Map(events.flatMap((event) => event.kind === "result" ? [[event.id, event]] : []));
  const fold = { turns: [], plan: [], said: new Map, turnOfUse: new Map, owners, results };
  let prompts = 0;
  let title = "";
  for (const event of events) {
    if (event.kind === "prompt") {
      prompts += 1;
      title = title === "" ? shortLine(event.text) : title;
      opened(fold, event.at, shortLine(event.text));
      fold.said.clear();
    } else if (event.kind === "said")
      fold.said.set(event.agent, shortLine(event.text, SAID_MAX));
    else if (event.kind === "use")
      onUse(fold, event);
  }
  return { title, prompts, turns: fold.turns.filter((turn) => turn.edits.length > 0) };
}
const filesOf = (turn) => new Set(turn.edits.map((edit) => stringOr(edit.input.file_path) ?? stringOr(edit.input.notebook_path) ?? "")).size;
const editCount = (session) => session.turns.reduce((sum, turn) => sum + turn.edits.length, 0);
const turnIdOf = (turn) => turn.edits[0]?.id ?? "";
function turnRows(session) {
  return session.turns.map((turn) => ({ n: turn.n, id: turnIdOf(turn), ask: turn.ask, at: turn.at, edits: turn.edits.length, files: filesOf(turn) })).reverse();
}
function spanNote(step) {
  if (step.tool !== "Edit" && step.tool !== "MultiEdit" || step.hasContext === true)
    return step;
  return { ...step, note: [words().spanOnly, step.note].filter(Boolean).join(" · ") };
}
function callOf$1(edit) {
  const input = edit.input;
  const edits = Array.isArray(input.edits) ? input.edits.filter((one) => typeof one === "object" && one !== null) : undefined;
  return {
    tool: edit.tool,
    tool_use_id: edit.id,
    ...edit.agent === MAIN ? {} : { agentId: edit.agent },
    file_path: stringOr(input.file_path),
    notebook_path: stringOr(input.notebook_path),
    old_string: input.old_string,
    new_string: input.new_string,
    content: input.content,
    new_source: input.new_source,
    replace_all: input.replace_all === true,
    edit_mode: input.edit_mode,
    description: input.description,
    edits
  };
}
async function stepsOfTurn(turn, cwd) {
  const steps = [];
  for (const edit of turn.edits) {
    const call = callOf$1(edit);
    const unknown = { text: "", isNew: false, isKnown: false };
    const made = await stepsFor({ cwd, before: async () => edit.before ?? unknown }, call);
    const extra = { ...edit.said === undefined ? {} : { said: edit.said }, ...edit.plan === undefined ? {} : { plan: edit.plan } };
    steps.push(...made.map((step) => spanNote({ ...extra, ...step })));
  }
  return steps;
}

const SLICE_BYTES = 2 * 1024 * 1024;
const CUT_END = /\uFFFD+$/;
const CUT_MAX_BYTES = 3;
const PIECE = 256;
const ONE_BYTE = /^[\0-\x7f]*$/;
function bytesOf(text) {
  let bytes = text.length;
  for (let from = 0;from < text.length; from += PIECE) {
    const piece = text.slice(from, from + PIECE);
    if (!ONE_BYTE.test(piece))
      bytes += extraOf(piece);
  }
  return bytes;
}
function extraOf(piece) {
  let extra = 0;
  for (let index = 0;index < piece.length; index += 1) {
    const code = piece.charCodeAt(index);
    if (code >= 128)
      extra += code < 2048 || code >= 55296 && code <= 57343 ? 1 : 2;
  }
  return extra;
}
async function readLines(read, path, offset, onLines) {
  let at = offset;
  let rest = "";
  for (;; ) {
    const raw = await read(path, { offset: at, length: SLICE_BYTES });
    const size = bytesOf(raw);
    const isLast = size < SLICE_BYTES - CUT_MAX_BYTES || size > SLICE_BYTES + CUT_MAX_BYTES;
    const text = isLast ? raw : raw.replace(CUT_END, "");
    at += text === raw ? size : bytesOf(text);
    rest += text;
    const cut = rest.lastIndexOf(`
`) + 1;
    if (cut > 0) {
      if (!onLines(rest.slice(0, cut)))
        return "";
      rest = rest.slice(cut);
    }
    if (isLast || text === "")
      return rest;
  }
}

const MIB$1 = 1024 * 1024;
const FS_READ_MAX = 4 * MIB$1;
const READ_CAP_BLOCKS = 48;
const KEPT_MAX = 3;
const SUBAGENTS_MAX = 64;
const SESSION_FILE = /^(.+)\.jsonl$/;
const AGENT_FILE = /^agent-(.+)\.jsonl$/;
const folderOf$1 = (path) => path.slice(0, Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\")));
function whereOf(transcript, cwd) {
  const dir = transcript === "" ? "" : folderOf$1(transcript);
  return { dir, current: transcript.slice(dir.length + 1).replace(SESSION_FILE, "$1"), cwd };
}
async function sessionFiles(io, dir) {
  const entries = await io.list(dir);
  return entries.flatMap((entry) => {
    const found = entry.kind === "file" ? entry.name.match(SESSION_FILE) : null;
    return found === null ? [] : [{ id: found[1], path: `${dir}/${entry.name}`, size: entry.size, mtimeMs: entry.mtimeMs }];
  }).sort((a, b) => b.mtimeMs - a.mtimeMs);
}
async function sliceLines(io, file, onLine) {
  const skip = Math.max(0, Math.ceil(file.size / MIB$1) - READ_CAP_BLOCKS);
  const isCut = skip > 0;
  let isHead = isCut;
  const take = (line) => {
    if (isHead)
      isHead = false;
    else
      onLine(line);
  };
  const rest = await readLines(io.readRange, file.path, skip * MIB$1, (text) => {
    for (const line of text.slice(0, -1).split(`
`))
      take(line);
    return true;
  });
  if (rest !== "")
    take(rest);
  return isCut;
}
async function eachLine(io, file, onLine) {
  if (file.size <= FS_READ_MAX) {
    const text = await io.read(file.path).catch((error) => {
      io.log(`replay-theater: ${file.path} read whole failed, reading it in slices (${why(error)})`);
      return null;
    });
    if (text !== null) {
      for (const line of text.split(`
`))
        onLine(line);
      return false;
    }
  }
  return sliceLines(io, file, onLine);
}
async function ownerOf(io, path) {
  try {
    const meta = JSON.parse(await io.read(path));
    const owner = typeof meta === "object" && meta !== null ? meta.toolUseId : undefined;
    return typeof owner === "string" ? owner : undefined;
  } catch (error) {
    io.log(`replay-theater: ${path} not readable (${why(error)})`);
    return;
  }
}
async function subagentFiles(io, dir, id) {
  const folder = `${dir}/${id}/subagents`;
  const entries = await io.list(folder).catch(() => []);
  const names = new Set(entries.map((entry) => entry.name));
  const files = entries.flatMap((entry) => {
    const found = entry.kind === "file" ? entry.name.match(AGENT_FILE) : null;
    return found === null ? [] : [{ agent: found[1], path: `${folder}/${entry.name}`, size: entry.size }];
  });
  const out = [];
  for (const file of files.slice(0, SUBAGENTS_MAX)) {
    const meta = `agent-${file.agent}.meta.json`;
    const owner = names.has(meta) ? await ownerOf(io, `${folder}/${meta}`) : undefined;
    out.push(owner === undefined ? file : { ...file, owner });
  }
  return out;
}
async function readEvents(io, file, reader) {
  const events = [];
  const isCut = await eachLine(io, file, (line) => {
    for (const event of eventsOfLine(line, reader))
      events.push(event);
  });
  if (reader.skipped > 0)
    io.log(`replay-theater: ${reader.skipped} unreadable lines skipped in ${file.path}`);
  return { events, isCut };
}
async function readSession$1(io, file, dir) {
  const { events, isCut } = await readEvents(io, file, newReader(MAIN));
  const owners = new Map;
  for (const sub of await subagentFiles(io, dir, file.id)) {
    try {
      events.push(...(await readEvents(io, sub, newReader(sub.agent))).events);
      if (sub.owner !== undefined)
        owners.set(sub.agent, sub.owner);
    } catch (error) {
      io.log(`replay-theater: subagent ${sub.agent} not readable (${why(error)})`);
    }
  }
  return { ...foldSession(inTimeOrder(events), owners), isCut };
}
async function sessionOf(io, file, dir) {
  const hit = io.kept.get(file.id);
  if (hit !== undefined && hit.size === file.size && hit.mtimeMs === file.mtimeMs)
    return hit.session;
  const session = await readSession$1(io, file, dir);
  io.kept.delete(file.id);
  io.kept.set(file.id, { size: file.size, mtimeMs: file.mtimeMs, session });
  const oldest = io.kept.keys().next().value;
  if (io.kept.size > KEPT_MAX && oldest !== undefined)
    io.kept.delete(oldest);
  return session;
}

const SESSIONS_MAX = 20;
const isCount = (n) => typeof n === "number" && Number.isFinite(n);
function isSummary(value) {
  const s = value;
  return typeof s === "object" && s !== null && isCount(s.size) && isCount(s.mtimeMs) && typeof s.title === "string" && isCount(s.turns) && isCount(s.edits) && typeof s.isCut === "boolean";
}
async function readKept(io) {
  const raw = await io.kept.get().catch((error) => {
    io.archive.log(`replay-theater: kept session lines not readable (${why(error)})`);
    return;
  });
  if (typeof raw !== "object" || raw === null)
    return {};
  return Object.fromEntries(Object.entries(raw).filter(([, value]) => isSummary(value)));
}
function rowOf(file, summary, current) {
  const isFresh = summary !== undefined && summary.size === file.size && summary.mtimeMs === file.mtimeMs;
  const base = { id: file.id, at: file.mtimeMs, isCurrent: file.id === current };
  if (!isFresh)
    return { ...base, title: "", turns: null, edits: null, isCut: false };
  return { ...base, title: summary.title, turns: summary.turns, edits: summary.edits, isCut: summary.isCut };
}
async function filesIn(io) {
  const dir = io.where().dir;
  if (dir === "")
    return null;
  try {
    return await sessionFiles(io.archive, dir);
  } catch (error) {
    io.archive.log(`replay-theater: transcripts not listable (${why(error)})`);
    return null;
  }
}
async function summarize(io, file) {
  try {
    const session = await sessionOf(io.archive, file, io.where().dir);
    return { size: file.size, mtimeMs: file.mtimeMs, title: session.title, turns: session.prompts, edits: editCount(session), isCut: session.isCut };
  } catch (error) {
    io.archive.log(`replay-theater: ${file.path} not readable (${why(error)})`);
    return null;
  }
}
async function listSessions(io) {
  await io.sessions.set((current) => ({ ...current, status: "loading" }));
  const files = await filesIn(io);
  if (files === null) {
    await io.sessions.set(() => ({ status: "unavailable", rows: [], older: 0 }));
    return;
  }
  const current = io.where().current;
  const listed = files.slice(0, SESSIONS_MAX);
  const kept = await readKept(io);
  const isKnown = (file) => rowOf(file, kept[file.id], current).turns !== null;
  await io.sessions.set(() => ({ status: "ready", rows: listed.map((file) => rowOf(file, kept[file.id], current)), older: files.length - listed.length }));
  const fresh = {};
  for (const file of listed) {
    const summary = isKnown(file) ? kept[file.id] : await summarize(io, file);
    if (summary !== null)
      fresh[file.id] = summary;
    const row = summary === null ? { ...rowOf(file, undefined, current), isUnreadable: true } : rowOf(file, summary, current);
    if (!isKnown(file))
      await io.sessions.set((list) => ({ ...list, rows: list.rows.map((one) => one.id === file.id ? row : one) }));
  }
  await io.kept.set(fresh).catch((error) => io.archive.log(`replay-theater: session lines not kept (${why(error)})`));
}
async function readSession(io, id) {
  const file = (await filesIn(io))?.find((one) => one.id === id);
  if (file === undefined)
    return null;
  try {
    return await sessionOf(io.archive, file, io.where().dir);
  } catch (error) {
    io.archive.log(`replay-theater: session ${id} not readable (${why(error)})`);
    return null;
  }
}
async function loadTurns(io, id) {
  const isCurrent = id === io.where().current;
  await io.turns.set(() => ({ session: id, status: "loading", title: "", isCurrent, isCut: false, prompts: 0, rows: [] }));
  const session = await readSession(io, id);
  await io.turns.set((turns) => {
    if (turns?.session !== id)
      return turns;
    if (session === null)
      return { ...turns, status: "unavailable" };
    return { ...turns, status: "ready", title: session.title, isCut: session.isCut, prompts: session.prompts, rows: turnRows(session) };
  });
}
async function loadPast(io, ref) {
  const session = await readSession(io, ref.session);
  const turn = session?.turns.find((one) => turnIdOf(one) === ref.turn);
  if (session === null || turn === undefined)
    return false;
  const steps = await stepsOfTurn(turn, io.where().cwd);
  const origin = { session: ref.session, turn: turn.n, title: session.title };
  await io.past.set(() => ({ id: `${ref.session}:${ref.turn}`, steps, explain: "done", quote: "", ask: turn.ask, at: turn.at, origin }));
  await io.index.set(() => 0);
  return true;
}

const LIST_PAGE = 8;
const PANE_ROWS_MAX = 30;

const BAND_RELEASE_MS = 200;
const PANE_ROWS_BASE = 12;
const LIST_ROWS_MAX = 8;
const DIFF_ROWS_MAX = 13;
const EMPTY_ROWS = 8;
function paneRows(steps) {
  const longest = Math.max(0, ...steps.map((step) => step.diff.length));
  return Math.min(PANE_ROWS_MAX, PANE_ROWS_BASE + Math.min(steps.length, LIST_ROWS_MAX) + Math.min(longest, DIFF_ROWS_MAX));
}
async function openReplay(io) {
  const replay = await io.replay.get();
  const steps = replay?.steps ?? [];
  const hasEdits = steps.length > 0;
  await io.browse.set(() => ({ mode: "replay", source: "live", shown: LIST_PAGE }));
  if (hasEdits)
    await io.index.set(() => 0);
  await io.view.set((view) => ({ ...view, isOpen: true, inBand: false }));
  await io.sleep(BAND_RELEASE_MS);
  const isPlaced = await io.open(hasEdits ? paneRows(steps) : EMPTY_ROWS);
  if (!isPlaced)
    await io.view.set((view) => ({ ...view, isOpen: hasEdits, inBand: hasEdits }));
  if (hasEdits && replay !== null)
    io.explain(replay.id);
  return { hasEdits, isPlaced };
}
async function bringReplay(io) {
  const view = await io.view.get();
  if (view.isOpen && !view.inBand)
    await io.open();
  else
    await openReplay(io);
}
async function openList(io, list) {
  await io.browse.set(() => ({ mode: list.mode, source: "live", shown: LIST_PAGE }));
  const reading = list.mode === "sessions" ? listSessions(io) : loadTurns(io, list.session ?? io.where().current);
  reading.catch((error) => io.archive.log(`replay-theater: reading failed (${why(error)})`));
  if ((await io.view.get()).isOpen)
    return;
  await io.view.set((view) => ({ ...view, isOpen: true, inBand: false }));
  await io.sleep(BAND_RELEASE_MS);
  if (!await io.open(PANE_ROWS_MAX))
    await io.view.set((view) => ({ ...view, inBand: true }));
}
async function watchTurn(io, turn) {
  const session = (await io.turns.get())?.session ?? io.where().current;
  if (await loadPast(io, { session, turn }))
    await io.browse.set((browse) => ({ ...browse, mode: "replay", source: "past" }));
}
async function closeReplay(io) {
  const view = await io.view.get();
  await io.view.set((current) => ({ ...current, isOpen: false, inBand: false }));
  if (!view.inBand)
    await io.close();
}
async function step(io, delta) {
  const browse = await io.browse.get();
  const replay = browse.source === "past" ? await io.past.get() : await io.replay.get();
  const total = replay?.steps.length ?? 0;
  await io.index.set((index) => Math.max(0, Math.min(index + delta, total - 1)));
}
async function turnsOfShown(io) {
  const browse = await io.browse.get();
  const past = browse.source === "past" ? await io.past.get() : null;
  await openList(io, { mode: "turns", session: past?.origin?.session ?? io.where().current });
}
function handlersOf(io, browse) {
  const turns = () => void turnsOfShown(io);
  const close = () => void closeReplay(io);
  return {
    onPrev: () => step(io, -1),
    onNext: () => step(io, 1),
    onFinish: browse.source === "past" ? turns : close,
    onTurns: turns,
    onSessions: () => openList(io, { mode: "sessions" }),
    onThisSession: () => openList(io, { mode: "turns", session: io.where().current }),
    onSession: (id) => openList(io, { mode: "turns", session: id }),
    onTurn: (id) => watchTurn(io, id),
    onMore: () => io.browse.set((current) => ({ ...current, shown: current.shown + LIST_PAGE })),
    onClose: close
  };
}

const pendingAtom$1 = atom({ plugin: "replay-theater", key: "pending" }, []);
const planAtom$1 = atom({ plugin: "replay-theater", key: "plan" }, []);
const commandsAtom$1 = atom({ plugin: "replay-theater", key: "commands" }, 0);
async function readBefore($, path) {
  try {
    if (path !== undefined && await $.fs.exists(path))
      return { text: await $.fs.read(path), isNew: false };
  } catch (error) {
    $.ui.log(`replay-theater: ${path} not readable, shown as new (${why(error)})`, { to: "debug" });
  }
  return { text: "", isNew: true };
}
async function recordEdit($, call, run) {
  const { e, where } = call;
  let steps = [];
  try {
    steps = await stepsFor({ cwd: where.cwd, before: (path) => readBefore($, path) }, e);
  } catch (error) {
    $.ui.log(`replay-theater: could not read an edit (${why(error)})`, { to: "debug" });
  }
  const result = await run();
  if (steps.length === 0 || !isAnswered(result))
    return result;
  const plan = currentStep(await read($, planAtom$1)) ?? undefined;
  await update($, pendingAtom$1, (pending) => [...pending, ...steps.map((one) => plan === undefined ? one : { ...one, plan })]);
  return result;
}
async function trackPlan($, e, run) {
  const result = await run();
  if (!isAnswered(result) || e.tool === "TodoWrite" && e.agentId !== undefined)
    return result;
  await update($, planAtom$1, (items) => planAfter(items, e, result.result));
  return result;
}
async function countCommand($, e, run) {
  const result = await run();
  if (isAnswered(result) && isChangingCommand(String(e.command ?? "")))
    await update($, commandsAtom$1, (n) => n + 1);
  return result;
}
function hookEdits(on, where) {
  on("tool.call", async ($, e, next) => {
    const call = e;
    if (EDIT_TOOLS.has(call.tool))
      return recordEdit($, { e: call, where }, () => next(e));
    if (call.tool === "Bash")
      return countCommand($, call, () => next(e));
    if (PLAN_TOOLS.includes(call.tool))
      return trackPlan($, call, () => next(e));
    return next(e);
  }).catch(($, e, next) => next(e));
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
const ARCHIVE$1 = ["Working with an archive file", "Arşiv (sıkıştırılmış) dosyasıyla çalışıyor"];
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
  tar: ARCHIVE$1,
  zip: ARCHIVE$1,
  unzip: ARCHIVE$1,
  gzip: ARCHIVE$1,
  gunzip: ARCHIVE$1,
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
function realOf(name, args) {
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
  return first === undefined || first.startsWith("#") ? null : { ...realOf(first, args), out: unquote(ungroup(out)) };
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
const fileOf = (plain) => base(plain.filter((arg) => !/^\d+$/.test(arg)).at(-1) ?? "");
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
    return { say: "untrack", kind: "save", x: fileOf(plain.slice(1)) };
  return verb === "rm" ? { say: "gitRm", kind: "delete", x: fileOf(plain.slice(1)) } : null;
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
    return { say: "deleteFolder", kind: "delete", x: fileOf(look.plain) };
  if (name === "docker" && look.plain.includes("prune"))
    return { say: "dockerPrune", kind: "delete" };
  if (name === "docker" && (look.verb === "rm" || look.verb === "rmi"))
    return { kind: "delete" };
  if (name === "find" && look.has("-delete"))
    return { say: "findDelete", kind: "delete" };
  if (name === "sed" && call.args.some((arg) => arg === "--in-place" || arg.startsWith("-i")))
    return { say: "editInPlace", kind: "edit", x: look.plain.length > 1 ? fileOf(look.plain) : "" };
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
  return from !== undefined && isFed ? { ...call, fetched: hostOf(from.args) } : call;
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
const NAME_MAX$1 = 40;
const FETCHERS = new Set(["npx", "bunx", "uvx", "pipx"]);
const FETCH_VALUES = new Set(["-p", "--package", "--from"]);
const MANAGERS = new Set(["npm", "pnpm", "yarn", "bun"]);
const MANAGER_FETCH = new Set(["x", "dlx", "exec"]);
const PASS_ON = new Set(["run", "run-script", "exec", "x", "dlx", "-m", "plugin"]);
const INLINE = new Set(["-c", "-e", "-"]);
const SCRIPT_FILE = /\.(m?[jt]sx?|cjs|py|sh|swift|dart|go|rb)$/;
const PROPER = /^(GitHub|Git\b|Docker|Claude|Flutter|Dart|JSON|Python|iOS|Mac)/;
const clip$1 = (text) => text.length > NAME_MAX$1 ? `${text.slice(0, NAME_MAX$1 - 1)}…` : text;
const namedOf$1 = (kind, args) => {
  const plain = args.filter((arg) => !isFlag(arg) && !/^\d+$/.test(arg));
  if (kind === "first")
    return clip$1(base(plain[0] ?? ""));
  if (kind === "host")
    return hostOf(plain);
  if (kind === "file")
    return clip$1(base(plain.at(-1) ?? ""));
  return kind === "arg" ? clip$1(plain[0] ?? "") : "";
};
const say = (entry, lang, x = "") => fill(textOf(entry, lang), x);
function familySay(family, args, lang) {
  const words = args.filter((arg) => !isFlag(arg) || arg === "-m");
  const at = words.findIndex((word) => !PASS_ON.has(word));
  if (words.length === 0 && args.some((arg) => /^(--version|-v|-V)$/.test(arg)))
    return say(VERSION, lang);
  const sub = words[at] ?? words[0] ?? (args.length === 0 ? "" : "-");
  if (SCRIPT_FILE.test(sub))
    return say(SCRIPT, lang, clip$1(base(sub)));
  const known = own(family.sub, sub) ?? own(family.sub, words[0] ?? "") ?? words.map((word) => own(family.sub, word)).find(Boolean);
  const entry = known ?? family.rest;
  return say(entry, lang, entry === family.rest ? clip$1(sub) : namedOf$1(entry[2], words.slice(at + 1)));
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
    return known === say(SHELL.unknown, lang, clip$1(base(tool))) ? say(SHELL.fetchedTool, lang, clip$1(tool)) : known;
  }
  return null;
}
function callSay(call, lang) {
  const name = base(call.name);
  if (isSilent(call))
    return null;
  const special = specialOf(call);
  if (special?.say !== undefined)
    return say(SHELL[special.say], lang, clip$1(special.x ?? ""));
  const script = scriptSay({ ...call, name }, lang);
  if (script !== null)
    return script;
  const family = own(FAMILIES, name);
  if (family !== undefined)
    return familySay(family, call.args, lang);
  const entry = own(COMMANDS, name);
  if (entry !== undefined)
    return say(entry, lang, entry === SERVICE ? name : namedOf$1(entry[2], call.args));
  if (call.name.includes("/"))
    return say(SHELL.ownScript, lang, clip$1([name, ...call.args.filter((arg) => !isFlag(arg)).slice(0, 1)].join(" ")));
  return name.startsWith("$") ? say(SHELL.any, lang) : say(SHELL.unknown, lang, clip$1(name));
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

const TR = {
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
const EN = {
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
const STATES = { tr: [/\bsilinir\)/g, "silindi)"], en: [/\bare lost\)/g, "were lost)"] };
function pastOfPart(text, lang) {
  const [state, past] = STATES[lang];
  if (lang === "tr")
    return text.replace(TR_VERB, (word) => TR[word.toLocaleLowerCase("tr")] === undefined ? word : withCase(word, TR[word.toLocaleLowerCase("tr")])).replace(state, past);
  return text.replace(state, past).replace(EN_LEAD, (all, lead, word) => {
    const past = EN[word.toLowerCase()];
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

const NAME_MAX = 48;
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
const fieldsOf = (input) => typeof input === "object" && input !== null ? input : {};
const clip = (text) => text.length > NAME_MAX ? `${text.slice(0, NAME_MAX - 1)}…` : text;
const firstLine = (text) => text.split(`
`)[0]?.trim() ?? "";
function namedOf(value, as) {
  const text = typeof value === "string" ? firstLine(value) : "";
  if (as === "file")
    return text.split("/").filter(Boolean).at(-1) ?? "";
  if (as === "host")
    return /^[a-z]+:\/\/([^/?#]+)/i.exec(text)?.[1] ?? "";
  if (as === "tools")
    return clip(text.replace(/^select:/, "").split(",").map((name) => (name.split("__").at(-1) ?? name).replace(/_+/g, " ").trim()).join(", "));
  return clip(text);
}
const URL_FIELDS = ["url", "uri", "href", "page_url"];
const ASK_FIELDS = ["query", "q", "search", "search_query"];
const GOTO = /\bgoto\(\s*['"`]([^'"`]+)/;
const SQL = /^\s*(select|insert|update|delete|with|create|alter|drop)\b/i;
function aimOf(fields) {
  const texts = Object.values(fields).filter((value) => typeof value === "string");
  const url = URL_FIELDS.map((key) => fields[key]).find((value) => typeof value === "string") ?? texts.map((text) => GOTO.exec(text)?.[1]).find(Boolean);
  const host = namedOf(url, "host").replace(/^www\./, "");
  if (host !== "")
    return { open: host };
  const ask = ASK_FIELDS.map((key) => fields[key]).find((value) => typeof value === "string" && value.trim() !== "" && !SQL.test(value));
  return typeof ask === "string" ? { ask: namedOf(ask, undefined) } : undefined;
}
function aimedSay(aim, server, lang) {
  const isBrowser = server === "";
  const entry = "open" in aim ? isBrowser ? AIMED.browserOpen : AIMED.serviceOpen : isBrowser ? AIMED.browserAsk : AIMED.serviceAsk;
  return fill(textOf(entry, lang).replace("{s}", server), "open" in aim ? aim.open : aim.ask);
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
    return aim !== undefined && (act === undefined || act === BROWSER_ACTS[0]?.[1]) ? aimedSay(aim, "", lang) : textOf(act ?? BROWSER, lang);
  if (known !== undefined)
    return textOf(known, lang);
  const isId = /^[0-9a-f-]{20,}$/i.test(server);
  if (aim !== undefined)
    return aimedSay(aim, (isId ? name : server).replace(/[_-]+/g, " "), lang);
  return fill(textOf(isId ? OTHER.tool : OTHER.service, lang), clip((isId ? name : server).replace(/[_-]+/g, " ")));
}
function plainCall(tool, input, lang) {
  const fields = fieldsOf(input);
  if (tool === "Bash" || tool === "PowerShell") {
    const command = typeof fields.command === "string" ? fields.command : "";
    return command.trim() === "" ? textOf(OTHER.command, lang) : plainShell(command, lang);
  }
  if (tool.startsWith("mcp__"))
    return serviceSay(tool, fields, lang);
  const known = own(TOOLS, tool);
  if (known === undefined)
    return fill(textOf(OTHER.tool, lang), clip(tool));
  const [entry, field, as] = known;
  const named = field === undefined ? "" : namedOf(fields[field], as);
  const template = textOf(entry, lang);
  return named === "" && /(^|[^[])\{x\}/.test(template.replace(/\[[^\]]*\]/g, "")) ? fill(textOf(OTHER.tool, lang), tool) : fill(template, named);
}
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

const NARROW = "iljtf.,:;|!'` ()[]";
const WIDE = "mwMW@%";
const NARROW_EM = 0.3;
const WIDE_EM = 0.82;
const CAPITAL_EM = 0.64;
const LOWER_EM = 0.55;
const MONO_EM = 0.6;
function escape(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function measure(text, size, isMono = false) {
  if (isMono)
    return [...text].length * size * MONO_EM;
  return [...text].reduce((sum, char) => {
    if (NARROW.includes(char))
      return sum + size * NARROW_EM;
    if (WIDE.includes(char))
      return sum + size * WIDE_EM;
    return sum + size * (char >= "A" && char <= "Z" ? CAPITAL_EM : LOWER_EM);
  }, 0);
}
function fit(text, width, size) {
  if (measure(text, size) <= width)
    return text;
  const chars = [...text];
  while (chars.length > 0 && measure(`${chars.join("")}…`, size) > width)
    chars.pop();
  return chars.length === 0 ? "" : `${chars.join("").trimEnd()}…`;
}
function wrap(text, box) {
  const lines = [];
  let line = "";
  const words = text.split(/\s+/).filter(Boolean);
  for (const [index, word] of words.entries()) {
    const tried = line === "" ? word : `${line} ${word}`;
    if (measure(tried, box.size) <= box.width || line === "") {
      line = tried;
      continue;
    }
    lines.push(line);
    line = word;
    if (lines.length === box.maxLines - 1) {
      line = words.slice(index).join(" ");
      break;
    }
  }
  if (line !== "")
    lines.push(line);
  return lines.map((part) => fit(part, box.width, box.size));
}

const DOT_RADIUS = 11;
const CHECK = { left: 4.4, low: 3.3, right: 4.6, rise: 3.4, dip: 1.2 };
const NUMBER_DROP = 4;
function check(cx, cy, stroke) {
  const path = `M${cx - CHECK.left} ${cy + 0.2}L${cx - CHECK.dip} ${cy + CHECK.low}L${cx + CHECK.right} ${cy - CHECK.rise}`;
  return `<path d="${path}" fill="none" stroke="${stroke}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function number(dot, cls) {
  return `<text x="${dot.cx}" y="${dot.cy + NUMBER_DROP}" text-anchor="middle" class="${cls}">${dot.n}</text>`;
}
function stepDot(dot) {
  const { cx, cy, state } = dot;
  const r = DOT_RADIUS;
  if (state === "current") {
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--hi)"/>${number(dot, "dot-n on-hi")}`;
  }
  if (state === "done" && dot.tone === "moss") {
    return `<circle cx="${cx}" cy="${cy}" r="${r - 0.5}" fill="var(--ok-t)" stroke="var(--ok-l)"/>${check(cx, cy, "var(--ok)")}`;
  }
  if (state === "done")
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--track)"/>${check(cx, cy, "var(--mid)")}`;
  return `<circle cx="${cx}" cy="${cy}" r="${r - 0.75}" fill="none" stroke="var(--line2)" stroke-width="1.5"/>${number(dot, "dot-n lo")}`;
}
function stepRail(cx, fromCy, toCy) {
  const top = fromCy + DOT_RADIUS + 1.5;
  const bottom = toCy - DOT_RADIUS - 1.5;
  if (bottom <= top)
    return "";
  return `<line x1="${cx}" y1="${top}" x2="${cx}" y2="${bottom}" stroke="var(--line2)" stroke-width="1.5" stroke-linecap="round"/>`;
}
const DOT_CSS = ".dot-n{font-size:11px;font-weight:700}.on-hi{fill:var(--sheet)}";

const DARK$1 = {
  sheet: "#191917",
  card: "#1F1F1C",
  inset: "#171715",
  line: "#2E2E2A",
  lineStrong: "#45443F",
  track: "#34332F",
  hi: "#F0EEE8",
  mid: "#C2BEB4",
  lo: "#8E8A80"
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
  lo: "#77726A"
};
const ROLES$1 = {
  run: { dark: { fg: "#B19CF3", tint: "#29243D", line: "#4A3F75" }, light: { fg: "#6243C4", tint: "#F0ECFC", line: "#CFC3F3" } },
  ok: { dark: { fg: "#6FC593", tint: "#1B2F25", line: "#2F5A42" }, light: { fg: "#1F6C42", tint: "#E4F4EA", line: "#B5DEC4" } },
  danger: { dark: { fg: "#F2727F", tint: "#3B2023", line: "#74343C" }, light: { fg: "#B32336", tint: "#FCE8EA", line: "#F1B9C0" } }
};
function palette$1(isLight) {
  const mode = isLight ? "light" : "dark";
  return {
    ...isLight ? LIGHT$1 : DARK$1,
    ok: ROLES$1.ok[mode],
    danger: ROLES$1.danger[mode],
    run: ROLES$1.run[mode]
  };
}
function themeOf(value) {
  const name = typeof value === "string" ? value.toLowerCase() : "";
  if (name.includes("light"))
    return "light";
  return name.includes("dark") ? "dark" : "auto";
}
function vars(p) {
  const tones = ["ok", "danger", "run"].map((role) => `--${role}:${p[role].fg};--${role}-t:${p[role].tint};--${role}-l:${p[role].line}`);
  return [
    `--sheet:${p.sheet};--card:${p.card};--inset:${p.inset};--line:${p.line};--line2:${p.lineStrong};--track:${p.track}`,
    `--hi:${p.hi};--mid:${p.mid};--lo:${p.lo}`,
    ...tones
  ].join(";");
}
const FONT = `-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif`;
const MONO_FONT = `ui-monospace,"SF Mono",Menlo,Consolas,monospace`;
const TYPE = [
  `text{font-family:${FONT};font-variant-numeric:tabular-nums}`,
  `.mono{font-family:${MONO_FONT}}`,
  ".group{font-size:12px;font-weight:600}",
  ".headline{font-size:17px;font-weight:620}",
  ".title{font-size:13px;font-weight:560}",
  ".label{font-size:12px;font-weight:500}",
  ".micro{font-size:10.5px;font-weight:500}",
  ".hi{fill:var(--hi)}.mid{fill:var(--mid)}.lo{fill:var(--lo)}",
  ".f-ok{fill:var(--ok)}.f-danger{fill:var(--danger)}.f-run{fill:var(--run)}"
].join("");
const CALM = "@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}";
function svgStyle(extra = "") {
  const dark = vars(palette$1(false));
  const light = vars(palette$1(true));
  return `<style>svg{${dark}}svg.t-light{${light}}@media (prefers-color-scheme: light){svg.t-auto{${light}}}${TYPE}${extra}${CALM}</style>`;
}
function svgDoc(size, body, extraCss = "") {
  const { width, height, theme } = size;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="t-${theme}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${svgStyle(extraCss)}${body}</svg>`;
}

const ROW = 32;
const ROWS_MAX = 8;
const LIST_TOP = 2;
const DOT_X = 16;
const NAME_X = 38;
const COUNT_SIZE = 11.5;
const CSS = `${DOT_CSS}.row-on{fill:var(--track)}`;
const SHIMMER_CSS = ".shimmer{animation:sh 1.4s steps(7,end) infinite}@keyframes sh{50%{opacity:.45}}";
const SHIMMER = { h: 10, share: 0.55 };
const baseName$1 = (file) => file.split("/").pop() ?? file;
const folderOf = (file) => file.includes("/") ? file.slice(0, file.lastIndexOf("/")) : "";
function totals(steps) {
  const counts = steps.map((step) => countChanges(step.diff));
  return {
    add: counts.reduce((sum, c) => sum + c.add, 0),
    del: counts.reduce((sum, c) => sum + c.del, 0),
    files: new Set(steps.map((step) => step.file)).size
  };
}
function windowOf(total, current) {
  if (total <= ROWS_MAX)
    return { start: 0, end: total };
  const start = Math.max(0, Math.min(current - 2, total - ROWS_MAX));
  return { start, end: start + ROWS_MAX };
}
function counts(step, right, cy) {
  const { add, del } = countChanges(step.diff);
  const minus = `−${del}`;
  const plus = `+${add}`;
  const plusEnd = right - measure(minus, COUNT_SIZE, true) - 8;
  const svg = `<text x="${plusEnd}" y="${cy + 4}" text-anchor="end" class="mono micro f-ok">${plus}</text><text x="${right}" y="${cy + 4}" text-anchor="end" class="mono micro f-danger">${minus}</text>`;
  return { svg, width: right - plusEnd + measure(plus, COUNT_SIZE, true) };
}
function stateOf(k, index) {
  if (k === index)
    return "current";
  return k < index ? "done" : "next";
}
function row(model, k, cy) {
  const step = model.steps[k];
  const state = stateOf(k, model.index);
  const right = counts(step, model.width - 10, cy);
  const room = model.width - NAME_X - right.width - 14;
  const name = fit(baseName$1(step.file), room, 13);
  const nameCls = state === "current" ? "title hi" : "label mid";
  const folder = folderOf(step.file);
  const folderRoom = room - measure(name, 13) - 10;
  const dim = folder === "" || folderRoom < 24 ? "" : `<tspan dx="8" class="label lo">${escape(fit(folder, folderRoom, 12))}</tspan>`;
  const label = `<text x="${NAME_X}" y="${cy + 4.5}"><tspan class="${nameCls}">${escape(name)}</tspan>${dim}</text>`;
  return `${stepDot({ cx: DOT_X, cy, n: k + 1, state })}${label}${right.svg}`;
}
function overviewSvg(model) {
  const shown = windowOf(model.steps.length, model.index);
  const centers = Array.from({ length: shown.end - shown.start }, (_, n) => LIST_TOP + n * ROW + ROW / 2);
  const rails = centers.slice(1).map((cy, n) => stepRail(DOT_X, centers[n], cy));
  const rows = centers.map((cy, n) => row(model, shown.start + n, cy));
  const at = model.index - shown.start;
  const tint = at >= 0 && at < centers.length ? `<rect x="0" y="${centers[at] - 15}" width="${model.width}" height="30" rx="8" class="row-on"/>` : "";
  const more = moreLines(model.steps.length, shown, LIST_TOP + centers.length * ROW);
  const height = LIST_TOP + centers.length * ROW + more.height + 4;
  return { source: svgDoc({ width: model.width, height, theme: model.theme }, [tint, ...rails, ...rows, more.svg].join(""), CSS), height };
}
function moreLines(total, shown, top) {
  const w = words();
  const parts = [shown.start > 0 ? w.earlier(shown.start) : "", shown.end < total ? w.moreEdits(total - shown.end) : ""].filter(Boolean);
  if (parts.length === 0)
    return { svg: "", height: 0 };
  return { svg: `<text x="${NAME_X}" y="${top + 14}" class="micro lo">${parts.join(" · ")}</text>`, height: 20 };
}
function pendingSvg(width, theme) {
  const bar = `<rect x="0" y="0" width="${Math.round(width * SHIMMER.share)}" height="${SHIMMER.h}" rx="${SHIMMER.h / 2}" fill="var(--track)" class="shimmer"/>`;
  return { source: svgDoc({ width, height: SHIMMER.h, theme }, bar, SHIMMER_CSS), height: SHIMMER.h };
}
const doingOf = (step) => doneOf(plainCall(step.tool, { file_path: step.file, notebook_path: step.file }, lang()), lang());

function editFacts(steps) {
  const names = [...new Set(steps.map((step) => baseName$1(step.file)))];
  const fileCount = new Set(steps.map((step) => step.file)).size;
  return { title: words().editsAndFiles(steps.length, fileCount), files: names.join(" · ") };
}

const HUB_PANE = "replay";
function hubOf(replay) {
  if (replay === null || replay.steps.length === 0)
    return { detail: "", tone: "idle" };
  return { detail: words().hubLastTurn(editFacts(replay.steps).title), tone: "ok" };
}
function isOpenFor(value, pane) {
  return typeof value === "object" && value !== null && value.pane === pane;
}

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

const MINUTE_MS = 60000;
const HOUR_MINUTES = 60;
const DAY_HOURS = 24;
function ageText$1(at, now) {
  if (at === undefined || !Number.isFinite(at) || now < at)
    return "";
  const minutes = Math.floor((now - at) / MINUTE_MS);
  const w = words();
  if (minutes < 1)
    return w.justNow;
  if (minutes < HOUR_MINUTES)
    return w.minutesAgo(minutes);
  const hours = Math.floor(minutes / HOUR_MINUTES);
  return hours < DAY_HOURS ? w.hoursAgo(hours) : w.daysAgo(Math.floor(hours / DAY_HOURS));
}
const twoDigits = (n) => String(n).padStart(2, "0");
function dateText(at) {
  if (!Number.isFinite(at) || at <= 0)
    return "";
  const day = new Date(at);
  const w = words();
  return w.date(w.months[day.getMonth()] ?? "", day.getDate(), `${twoDigits(day.getHours())}:${twoDigits(day.getMinutes())}`);
}

const TITLE_SIZE = 13;
const META_SIZE = 12;
const LINE_H = 18;
const NOTE_SIZE = 13;
const NOTE_LINES_MAX = 3;
function headSvg(head) {
  const metaWidth = head.meta === "" ? 0 : measure(head.meta, META_SIZE) + 12;
  const quote = head.quote === undefined || head.quote === "" ? "" : `<text x="0" y="42" class="mid" font-size="12.5" font-style="italic">${escape(fit(`“${head.quote}”`, head.width, 12.5))}</text>`;
  const top = quote === "" ? 40 : 62;
  const lines = head.lines.map((line, n) => `<text x="0" y="${top + n * LINE_H}" class="label lo">${escape(fit(line, head.width, META_SIZE))}</text>`);
  const body = [
    `<text x="0" y="20" class="headline hi">${escape(fit(head.title, head.width - metaWidth, 17))}</text>`,
    head.meta === "" ? "" : `<text x="${head.width}" y="20" text-anchor="end" class="label lo">${escape(head.meta)}</text>`,
    quote,
    ...lines
  ];
  const last = head.lines.length > 0 ? top + (head.lines.length - 1) * LINE_H : top - LINE_H - 2;
  const height = last + 8;
  return { source: svgDoc({ width: head.width, height, theme: head.theme }, body.join("")), height, alt: [head.title, head.quote ?? "", ...head.lines].filter(Boolean).join(". ") };
}
function noteSvg(note) {
  const rest = wrap(note.rest, { width: note.width, size: NOTE_SIZE, maxLines: NOTE_LINES_MAX });
  const lead = `<text x="0" y="16" class="title hi">${escape(fit(note.lead, note.width, TITLE_SIZE))}</text>`;
  const lines = rest.map((part, n) => `<text x="0" y="${16 + (n + 1) * LINE_H}" class="mid" font-size="${NOTE_SIZE}">${escape(part)}</text>`);
  const height = 22 + rest.length * LINE_H;
  return { source: svgDoc({ width: note.width, height, theme: note.theme }, lead + lines.join("")), height, alt: [note.lead, note.rest].filter(Boolean).join(". ") };
}
function turnTitle(row) {
  if (row.ask === "")
    return words().untitled;
  const name = turnName(row.ask, lang());
  return isTurnName(name) ? name : `“${name}”`;
}
const turnMeta = (row, now) => [words().turnN(row.n), words().editsAndFiles(row.edits, row.files), ageText$1(row.at, now)].filter(Boolean).join(" · ");
function sessionFacts(row) {
  const w = words();
  if (row.isUnreadable === true)
    return w.unreadable;
  if (row.turns === null || row.edits === null)
    return w.reading;
  const facts = row.edits === 0 ? `${w.turnCount(row.turns)} · ${w.noEdits}` : w.turnsAndEdits(row.turns, row.edits);
  return row.isCut ? `${facts} · ${w.cut}` : facts;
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

const HOTKEYS = 9;
const COMPACT_CHROME_ROWS = 4;
const isDesktop = (ui, site) => site.surface !== "terminal" && !site.isCompact && ("Svg" in ui);
function noteOf$4(status, notes) {
  const w = words();
  if (status === "loading")
    return { lead: notes.loading, rest: "" };
  if (status === "unavailable")
    return { lead: w.unavailableLead, rest: w.unavailableRest };
  return notes.isEmpty ? notes.empty : null;
}
function turnsBody(turns, view) {
  const w = words();
  const rows = turns.rows.slice(0, view.shown).map((row) => {
    const text = { title: turnTitle(row), meta: turnMeta(row, view.now) };
    return { key: `rt-turn-${row.n}`, text, button: { label: w.watchTurn, onPress: () => view.site.on.onTurn(row.id) } };
  });
  const edits = turns.rows.reduce((sum, row) => sum + row.edits, 0);
  const facts = [turns.status === "ready" ? w.turnsAndEdits(turns.prompts, edits) : "", turns.isCut ? w.cut : ""].filter(Boolean);
  const head = { width: view.site.width, theme: view.site.theme, title: w.turnsTitle, meta: turns.isCurrent ? w.thisSession : "", quote: turnName(turns.title, lang()), lines: facts };
  const note = noteOf$4(turns.status, { loading: w.reading, empty: { lead: w.noTurnsLead, rest: w.noTurnsRest }, isEmpty: turns.rows.length === 0 });
  const other = { key: "rt-sessions", label: w.pastSessions, hotkey: "s", onPress: view.site.on.onSessions };
  return { head, note, rows, more: Math.max(0, turns.rows.length - view.shown), other };
}
function sessionsBody(sessions, view) {
  const w = words();
  const rows = sessions.rows.slice(0, view.shown).map((row) => {
    const hasEdits = row.edits === null || row.edits > 0;
    const button = hasEdits ? { label: w.openSession, onPress: () => view.site.on.onSession(row.id) } : null;
    const meta = [row.isCurrent ? w.thisSession : "", dateText(row.at), sessionFacts(row)].filter(Boolean).join(" · ");
    return { key: `rt-session-${row.id}`, text: { title: row.title === "" ? w.untitled : turnName(row.title, lang()), meta }, button };
  });
  const lines = [w.sessionsSub(sessions.rows.length + sessions.older), sessions.older > 0 ? w.older(sessions.older) : ""].filter(Boolean);
  const head = { width: view.site.width, theme: view.site.theme, title: w.sessionsTitle, meta: "", lines };
  const note = noteOf$4(sessions.status, { loading: w.readingSessions, empty: { lead: w.unavailableLead, rest: "" }, isEmpty: sessions.rows.length === 0 });
  const other = { key: "rt-this-session", label: w.thisSession, hotkey: "t", onPress: view.site.on.onThisSession };
  return { head, note, rows, more: Math.max(0, sessions.rows.length - view.shown), other };
}
function bottomRow(ui, body, on) {
  const { Box, Button, Text } = ui;
  const w = words();
  return h(Box, {
    key: "rt-list-buttons",
    flexDirection: "row",
    columnGap: 2,
    alignItems: "center"
  }, h(Button, {
    key: body.other.key,
    variant: "secondary",
    hotkey: body.other.hotkey,
    label: body.other.label,
    onPress: body.other.onPress
  }), body.more > 0 && h(Button, {
    key: "rt-more",
    plain: true,
    dimColor: true,
    hotkey: "m",
    label: w.more,
    onPress: on.onMore
  }), body.more > 0 && h(Text, {
    key: "rt-more-count",
    dimColor: true
  }, `(${body.more})`), h(Box, {
    flexGrow: 1
  }), h(Button, {
    key: "rt-close",
    plain: true,
    dimColor: true,
    hotkey: "c",
    label: w.close,
    onPress: on.onClose
  }));
}
const hotkeyOf = (k) => k < HOTKEYS ? { hotkey: String(k + 1) } : {};
function desktopRow(ui, row) {
  const { Box, Text } = ui;
  const head = [h(Text, {
    key: "title",
    weight: "semibold"
  }, row.text.title)];
  const body = [h(Text, {
    key: "meta",
    dimColor: true,
    size: "footnote"
  }, row.text.meta)];
  if (row.button === null)
    return h(Box, {
      key: row.key,
      flexDirection: "column",
      paddingBottom: 1
    }, head, body);
  return ActionRow(ui, { box: row.key, key: `${row.key}-open`, label: row.button.label, head, body, spaceBelow: 1, onPress: row.button.onPress });
}
function desktopList(ui, body, site) {
  const { Box, Svg } = ui;
  const draw = (drawing, key, opts = {}) => {
    const { width = site.width, ...moves } = opts;
    return h(Svg, {
      key,
      ...motion.pic(key, { source: drawing.source, alt: drawing.alt, width, height: drawing.height }, moves)
    });
  };
  const head = headSvg(body.head);
  const note = body.note === null ? null : noteSvg({ width: site.width, theme: site.theme, ...body.note });
  return h(Box, {
    key: "rt-list",
    flexDirection: "column",
    gap: 1,
    paddingX: 1,
    paddingY: 1
  }, draw(head, "rt-list-head"), note !== null && draw(note, "rt-list-note"), body.rows.length > 0 && h(Box, {
    key: "rt-list-rows",
    flexDirection: "column"
  }, body.rows.map((row) => desktopRow(ui, row))), bottomRow(ui, body, site.on));
}
function terminalRow(ui, row, k) {
  const { Box, Text, Button } = ui;
  return h(Box, {
    key: row.key,
    flexDirection: "row",
    columnGap: 1
  }, h(Box, {
    flexShrink: 1
  }, h(Text, {
    bold: true,
    wrap: "truncate-end"
  }, row.text.title)), h(Text, {
    dimColor: true,
    wrap: "truncate-end"
  }, row.text.meta), h(Box, {
    flexGrow: 1
  }), row.button !== null && h(Button, {
    key: `${row.key}-open`,
    variant: "secondary",
    label: row.button.label,
    onPress: row.button.onPress,
    ...hotkeyOf(k)
  }));
}
function terminalList(ui, body, site) {
  const { Box, Text } = ui;
  const rows = site.isCompact ? body.rows.slice(0, Math.max(1, site.maxRows - COMPACT_CHROME_ROWS)) : body.rows;
  const facts = [body.head.quote === undefined || body.head.quote === "" ? "" : `“${body.head.quote}”`, ...body.head.lines].filter(Boolean).join(" · ");
  return h(Box, {
    key: "rt-list",
    flexDirection: "column",
    paddingX: 1
  }, h(Box, {
    key: "rt-list-title",
    flexDirection: "row",
    columnGap: 1
  }, h(Text, {
    bold: true,
    dimColor: true
  }, body.head.title), body.head.meta !== "" && h(Text, {
    dimColor: true
  }, `· ${body.head.meta}`)), facts !== "" && h(Text, {
    key: "rt-list-facts",
    dimColor: true,
    wrap: "truncate-end"
  }, facts), body.note !== null && h(Text, {
    key: "rt-list-lead",
    bold: true
  }, body.note.lead), body.note !== null && body.note.rest !== "" && h(Text, {
    key: "rt-list-rest",
    dimColor: true
  }, body.note.rest), rows.map((row, k) => terminalRow(ui, row, k)), bottomRow(ui, body, site.on));
}
function listView(ui, body, site) {
  return isDesktop(ui, site) ? desktopList(ui, body, site) : terminalList(ui, body, site);
}
function turnsView(ui, turns, view) {
  return listView(ui, turnsBody(turns, view), view.site);
}
function sessionsView(ui, sessions, view) {
  return listView(ui, sessionsBody(sessions, view), view.site);
}

function buttons(ui, model, on) {
  const { Box, Button } = ui;
  const isFirst = model.index === 0;
  const isLast = model.index >= model.steps.length - 1;
  const w = words();
  return h(Box, {
    key: "rt-buttons",
    flexDirection: "row",
    columnGap: 2,
    alignItems: "center"
  }, h(Button, {
    key: "rt-prev",
    variant: "secondary",
    hotkey: "p",
    label: w.prev,
    dimColor: isFirst,
    onPress: on.onPrev
  }), isLast ? h(Button, {
    key: "rt-finish",
    variant: "primary",
    hotkey: "n",
    label: w.finish,
    autoFocus: true,
    onPress: on.onFinish
  }) : h(Button, {
    key: "rt-next",
    variant: "primary",
    hotkey: "n",
    label: w.next,
    autoFocus: true,
    onPress: on.onNext
  }), h(Button, {
    key: "rt-turns",
    variant: "secondary",
    hotkey: "t",
    label: w.turns,
    onPress: on.onTurns
  }), h(Box, {
    flexGrow: 1
  }), h(Button, {
    key: "rt-close",
    plain: true,
    dimColor: true,
    hotkey: "c",
    label: w.close,
    onPress: on.onClose
  }));
}

const MAX_DIFF_LINES = 12;
const CODE_SIZE = 12.5;
const CHAR = CODE_SIZE * MONO_EM;
const ROW_H = 20;
const PAD_Y = 6;
const SIGN_X = 12;
const CODE_X = 28;
const LEGEND_GAP = 18;
const SWATCH = 11;
const TAB$1 = "  ";
const CODE_PAD_RIGHT = 12;
const WRAP_ROWS_MAX = 4;
const TINT = { "-": "var(--danger-t)", "+": "var(--ok-t)" };
const WORD = { "-": "var(--danger-l)", "+": "var(--ok-l)" };
const SIGN = { "-": "−", "+": "+" };
const SIGN_CLS = { "-": "f-danger", "+": "f-ok" };
const isHighHalf = (text, at) => /[\uD800-\uDBFF]/.test(text.charAt(at));
const whole = (text, end) => end > 0 && end < text.length && isHighHalf(text, end - 1) ? end - 1 : end;
function rowEnd(plain, at, maxChars) {
  const cut = whole(plain, Math.min(plain.length, at + maxChars));
  if (cut >= plain.length)
    return cut;
  const space = plain.lastIndexOf(" ", cut - 1);
  const indent = plain.search(/\S/);
  return space > at + maxChars / 2 && space > indent ? space + 1 : Math.max(cut, at + 1);
}
function piecesOf(text, maxChars) {
  const plain = text.replace(/\t/g, TAB$1);
  const rows = [];
  let at = 0;
  while (at < plain.length && rows.length < WRAP_ROWS_MAX) {
    const end = rowEnd(plain, at, maxChars);
    rows.push({ text: plain.slice(at, end), from: at });
    at = end;
  }
  const last = rows.at(-1);
  if (last === undefined)
    return [{ text: "", from: 0 }];
  if (at < plain.length)
    last.text = `${last.text.slice(0, whole(last.text, maxChars - 1))}…`;
  return rows;
}
function wordRect(line, y, row) {
  if (line.span === undefined)
    return "";
  const start = Math.max(0, Math.min(line.span.start - row.from, row.chars));
  const end = Math.max(0, Math.min(line.span.end - row.from, row.chars));
  if (end <= start)
    return "";
  return `<rect x="${CODE_X + start * CHAR - 1}" y="${y + 2}" width="${(end - start) * CHAR + 2}" height="${ROW_H - 4}" rx="3" fill="${WORD[line.op]}"/>`;
}
function diffRow$1(line, y, inner) {
  if (line.op === "~")
    return { svg: `<text x="${CODE_X}" y="${y + 14}" class="lo micro">⋯</text>`, rows: 1 };
  const pieces = piecesOf(line.t, inner.maxChars);
  const isKept = line.op === " ";
  const code = pieces.map((piece, k) => {
    const rowY = y + k * ROW_H;
    const word = isKept ? "" : wordRect(line, rowY, { from: piece.from, chars: piece.text.length });
    return `${word}<text x="${CODE_X}" y="${rowY + 14.5}" class="mono ${isKept ? "lo" : "hi"}" font-size="${CODE_SIZE}" xml:space="preserve">${escape(piece.text)}</text>`;
  });
  if (isKept)
    return { svg: code.join(""), rows: pieces.length };
  const tint = `<rect x="1" y="${y}" width="${inner.width - 2}" height="${ROW_H * pieces.length}" fill="${TINT[line.op]}"/>`;
  const sign = `<text x="${SIGN_X}" y="${y + 14.5}" class="mono ${SIGN_CLS[line.op]}" font-size="${CODE_SIZE}">${SIGN[line.op]}</text>`;
  return { svg: `${tint}${sign}${code.join("")}`, rows: pieces.length };
}
const SWATCHES = [
  { label: (w) => w.removed, svg: (x, y) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="${SWATCH - 1}" height="${SWATCH - 1}" rx="2.5" fill="var(--danger-t)" stroke="var(--danger-l)"/>` },
  { label: (w) => w.added, svg: (x, y) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="${SWATCH - 1}" height="${SWATCH - 1}" rx="2.5" fill="var(--ok-t)" stroke="var(--ok-l)"/>` },
  {
    label: (w) => w.changedWord,
    svg: (x, y) => `<rect x="${x}" y="${y}" width="${SWATCH / 2}" height="${SWATCH}" fill="var(--danger-l)"/><rect x="${x + SWATCH / 2}" y="${y}" width="${SWATCH / 2}" height="${SWATCH}" fill="var(--ok-l)"/>`
  },
  { label: (w) => w.unchanged, svg: (x, y) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="${SWATCH - 1}" height="${SWATCH - 1}" rx="2.5" fill="none" stroke="var(--line2)"/>` }
];
function legend(width, top) {
  let x = 0;
  let y = top;
  const w = words();
  const parts = SWATCHES.map((item) => {
    const label = item.label(w);
    const itemWidth = SWATCH + 6 + measure(label, 11.5);
    if (x > 0 && x + itemWidth > width) {
      x = 0;
      y += LEGEND_GAP;
    }
    const svg = `${item.svg(x, y)}<text x="${x + SWATCH + 6}" y="${y + 9.5}" class="lo" font-size="11.5">${escape(label)}</text>`;
    x += itemWidth + 16;
    return svg;
  });
  return { svg: parts.join(""), height: y - top + SWATCH };
}
function noteOf$3(shownCount, hidden) {
  const w = words();
  if (shownCount === 0)
    return `${upper(w.noLineChanges.slice(0, 1))}${w.noLineChanges.slice(1)}.`;
  return hidden > 0 ? w.moreLines(hidden) : "";
}
function diffSvg(model) {
  const shown = model.lines.slice(0, MAX_DIFF_LINES);
  const hidden = model.lines.slice(MAX_DIFF_LINES).filter((line) => line.op !== "~").length;
  const extra = hidden > 0 || shown.length === 0 ? 1 : 0;
  const width = model.width;
  const inner = { width, maxChars: Math.max(1, Math.floor((width - CODE_X - CODE_PAD_RIGHT) / CHAR)) };
  const rows = [];
  let used = 0;
  for (const line of shown) {
    const row = diffRow$1(line, PAD_Y + used * ROW_H, inner);
    rows.push(row.svg);
    used += row.rows;
  }
  const boxH = PAD_Y * 2 + (used + extra) * ROW_H;
  const tail = PAD_Y + used * ROW_H + 14;
  const note = noteOf$3(shown.length, hidden);
  const noteSvg = note === "" ? "" : `<text x="${CODE_X}" y="${tail}" class="lo" font-size="11.5">${note}</text>`;
  const box = `<rect x="0.5" y="0.5" width="${width - 1}" height="${boxH - 1}" rx="8" fill="var(--inset)" stroke="var(--line)"/>`;
  const key = legend(width, boxH + 14);
  const height = boxH + 14 + key.height + 2;
  const body = `${box}<g>${rows.join("")}</g>${noteSvg}${key.svg}`;
  return { source: svgDoc({ width, height, theme: model.theme }, body), height, hidden };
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
const noteOf$2 = (why) => pick(NOTES)[why];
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
    return { ok: false, why: "refused", note: noteOf$2("refused") };
  return { argv: plan.argv, init: { timeoutMs: OPEN_MS }, ..."isShownOnly" in plan ? { isShownOnly: true } : {} };
}
async function openPath(io, req) {
  const cmd = await openArgv(io, req);
  if ("ok" in cmd)
    return cmd;
  try {
    const run = await io.run(cmd.argv, cmd.init);
    if (run.exitCode === 0)
      return cmd.isShownOnly ? { ok: false, why: "shown", note: noteOf$2("shown") } : { ok: true };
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
  return { path: shortMiddle(peek.path), facts: peek.state === "missing" ? "" : facts.filter(Boolean).join(" · "), note: noteOf$1(peek), lines: peek.state === "text" ? peek.lines ?? [] : [] };
}
function noteOf$1(peek) {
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
const keyOf = (dir) => absoluteOf(dir, "/") ?? dir;
const learnRealFolder = (cwd, real) => void learned.real.set(keyOf(cwd), real);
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
PEEK.lines + CARD_FRAME_ROWS;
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

function askLine(ui, ask) {
  const { Text } = ui;
  if (ask === "")
    return null;
  return isTurnName(ask) ? h(Text, {
    key: "rt-ask"
  }, ask) : h(Text, {
    key: "rt-ask",
    italic: true
  }, `“${ask}”`);
}
function headTree(ui, model) {
  const { Box, Text } = ui;
  const w = words();
  const sum = totals(model.steps);
  const facts = [`${w.linesAdded(sum.add)}, ${w.removedCount(sum.del)}`, model.age ?? ""].filter(Boolean).join(" · ");
  const ask = model.ask ?? "";
  return h(Box, {
    key: "rt-head",
    flexDirection: "column"
  }, h(Text, {
    size: "heading",
    weight: "semibold"
  }, w.editsInFiles(model.steps.length, sum.files)), h(Text, {
    dimColor: true
  }, facts), askLine(ui, ask));
}
function noteOf(ui, model, step) {
  const { Svg, Text } = ui;
  if (step.said !== undefined)
    return h(Text, {
      key: "rt-said"
    }, step.said);
  if (model.explain !== "pending")
    return null;
  const bar = pendingSvg(model.width, model.theme);
  return h(Svg, {
    key: "rt-pending",
    ...motion.pic("rt-pending", { source: bar.source, alt: words().explaining, width: model.width, height: bar.height })
  });
}
const stepPath = (file, cwd) => isRootedPath(file) ? file : `${cwd.replace(/[\\/]$/, "")}/${file}`;
function fileName(ui, step, files) {
  if (files === undefined)
    return h(ui.Text, {
      size: "heading",
      weight: "semibold"
    }, baseName$1(step.file));
  const path = stepPath(step.file, files.cwd);
  const peek = files.peeks[path];
  return fileRef(ui, { path, key: "rt-file", cwd: files.cwd, ...files.editor ? { editor: files.editor } : {}, onOpen: () => files.open(path), now: files.now, isCardless: files.isCardless, isAbove: true, ...peek ? { peek } : {} });
}
function stepTree(ui, model, at) {
  const { step } = at;
  const { Box, Text } = ui;
  const w = words();
  const { add, del } = countChanges(step.diff);
  const meta = [doingOf(step), folderOf(step.file) || w.projectRoot, step.note, step.tool].filter(Boolean).join(" · ");
  return h(Box, {
    key: "rt-step",
    flexDirection: "column",
    rowGap: 1
  }, h(Box, {
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row",
    justifyContent: "space-between",
    columnGap: 2
  }, h(Text, {
    dimColor: true,
    weight: "semibold"
  }, w.editNumber(model.index + 1, model.steps.length)), h(Text, null, h(Text, {
    color: "success"
  }, `+${add}`), h(Text, {
    color: "error"
  }, `  −${del}`))), fileName(ui, step, at.files), h(Text, {
    dimColor: true
  }, meta)), noteOf(ui, model, step), step.plan === undefined ? null : h(Text, {
    key: "rt-plan"
  }, h(Text, {
    bold: true
  }, w.planStep(step.plan.index, step.plan.total)), step.plan.title === "" ? null : h(Text, {
    dimColor: true
  }, ` · ${step.plan.title}`)));
}

const BAND_CHROME_ROWS = 7;
const MIN_DIFF_ROWS = 3;
const ROW_BG = { "-": "diffRemoved", "+": "diffAdded" };
const WORD_BG = { "-": "diffRemovedWord", "+": "diffAddedWord" };
function glyphOf(k, index) {
  if (k === index)
    return { glyph: "●" };
  return k < index ? { glyph: "✓", color: "subtle" } : { glyph: "○" };
}
function stepRow(ui, step, at) {
  const { Box, Text } = ui;
  const { add, del } = countChanges(step.diff);
  const look = glyphOf(at.k, at.index);
  const isCurrent = at.k === at.index;
  return h(Box, {
    key: `rt-row-${at.k}`,
    flexDirection: "row",
    columnGap: 1
  }, h(Text, {
    color: look.color,
    bold: isCurrent,
    dimColor: look.color === undefined && !isCurrent
  }, look.glyph), h(Box, {
    flexShrink: 1
  }, h(Text, {
    bold: isCurrent,
    dimColor: at.k < at.index,
    wrap: "truncate-end"
  }, `${at.k + 1}. ${baseName$1(step.file)}`)), folderOf(step.file) !== "" && h(Text, {
    dimColor: true,
    wrap: "truncate-start"
  }, folderOf(step.file)), h(Box, {
    flexGrow: 1
  }), h(Text, {
    color: "success"
  }, `+${add}`), h(Text, {
    color: "error"
  }, `−${del}`));
}
function diffRow(ui, line, key) {
  const { Text } = ui;
  if (line.op === "~" || line.op === " ")
    return h(Text, {
      key,
      dimColor: true,
      wrap: "truncate-end"
    }, `  ${line.op === "~" ? "⋯" : line.t}`);
  const sign = line.op === "-" ? "−" : "+";
  const span = line.span;
  const parts = span === undefined ? [line.t] : [line.t.slice(0, span.start), line.t.slice(span.start, span.end), line.t.slice(span.end)];
  return h(Text, {
    key,
    backgroundColor: ROW_BG[line.op],
    wrap: "truncate-end"
  }, `${sign} ${parts[0]}`, parts.length > 1 && h(Text, {
    backgroundColor: WORD_BG[line.op]
  }, parts[1]), parts.length > 1 && parts[2]);
}
function contextRows(ui, step, isPending) {
  const { Text } = ui;
  const w = words();
  const rows = [];
  if (step.said !== undefined)
    rows.push(h(Text, {
      key: "rt-said",
      wrap: "wrap"
    }, `› ${step.said}`));
  else if (isPending)
    rows.push(h(Text, {
      key: "rt-said",
      dimColor: true
    }, `◐ ${w.explaining}`));
  if (step.plan !== undefined) {
    rows.push(h(Text, {
      key: "rt-plan",
      wrap: "truncate-end"
    }, h(Text, {
      bold: true
    }, `◆ ${w.planStep(step.plan.index, step.plan.total)}`), h(Text, {
      dimColor: true
    }, ` · ${step.plan.title}`)));
  }
  return rows;
}
function header(ui, model) {
  const { Box, Text } = ui;
  const sum = totals(model.steps);
  const ask = model.ask ?? "";
  return h(Box, {
    key: "rt-head",
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row",
    columnGap: 1
  }, h(Text, {
    bold: true
  }, words().editsInFiles(model.steps.length, sum.files)), (model.age ?? "") !== "" && h(Text, {
    dimColor: true
  }, `· ${model.age}`), h(Box, {
    flexGrow: 1
  }), h(Text, {
    color: "success"
  }, `+${sum.add}`), h(Text, {
    color: "error"
  }, `−${sum.del}`)), ask !== "" && h(Text, {
    dimColor: true,
    italic: !isTurnName(ask),
    wrap: "truncate-end"
  }, isTurnName(ask) ? ask : `“${ask}”`));
}
function terminalView(ui, model, site) {
  const { Box, Text } = ui;
  const step = model.steps[model.index];
  const shown = windowOf(model.steps.length, model.index);
  const maxDiff = site.isCompact ? Math.max(MIN_DIFF_ROWS, Math.min(MAX_DIFF_LINES, site.maxRows - BAND_CHROME_ROWS)) : MAX_DIFF_LINES;
  const lines = step.diff.slice(0, maxDiff);
  const hidden = step.diff.slice(maxDiff).filter((line) => line.op !== "~").length;
  const w = words();
  const meta = [doingOf(step), folderOf(step.file) || w.projectRoot, step.note, step.tool].filter(Boolean).join(" · ");
  return h(Box, {
    key: "rt-pane",
    flexDirection: "column",
    paddingX: 1
  }, !site.isCompact && header(ui, model), !site.isCompact && model.steps.slice(shown.start, shown.end).map((one, n) => stepRow(ui, one, { k: shown.start + n, index: model.index })), h(Box, {
    key: "rt-label",
    marginTop: site.isCompact ? 0 : 1
  }, h(Text, {
    bold: true,
    dimColor: true
  }, w.editNumber(model.index + 1, model.steps.length))), h(Box, {
    key: "rt-file",
    flexDirection: "row",
    columnGap: 1
  }, h(Text, {
    bold: true
  }, baseName$1(step.file)), h(Text, {
    dimColor: true,
    wrap: "truncate-end"
  }, meta)), contextRows(ui, step, model.explain === "pending"), h(Box, {
    key: "rt-diff",
    flexDirection: "column"
  }, lines.map((line, n) => diffRow(ui, line, `rt-d${n}`)), hidden > 0 && h(Text, {
    key: "rt-more",
    dimColor: true
  }, `  ${w.moreLines(hidden)}`), step.diff.length === 0 && h(Text, {
    key: "rt-empty",
    dimColor: true
  }, `  (${w.noLineChanges})`)), buttons(ui, model, site.on));
}

const PANE_GUTTER_COLUMNS = 3;
const PANE_PX_PER_COLUMN = 9;
const BAND_PX_PER_COLUMN = 7.6;
const PANE_PX = { min: 280, max: 720 };
function altOf(model) {
  const sum = totals(model.steps);
  const step = model.steps[model.index];
  const w = words();
  return `${w.editsInFiles(model.steps.length, sum.files)}; ${w.nowOn(model.index + 1, step === undefined ? "" : baseName$1(step.file))}`;
}
function stepKey(steps, index) {
  const step = steps[index];
  if (step === undefined)
    return "none";
  if (step.toolUseId !== undefined)
    return step.toolUseId;
  const before = steps.slice(0, index).filter((other) => other.file === step.file).length;
  return `${step.file}#${before}`;
}
function desktopView(ui, model, on) {
  const { Box, Svg } = ui;
  const overview = overviewSvg(model);
  const step = model.steps[model.index];
  const id = stepKey(model.steps, model.index);
  const diff = diffSvg({ lines: step.diff, width: model.width, theme: model.theme });
  const overviewPic = motion.pic("rt-overview", { source: overview.source, alt: altOf(model), width: model.width, height: overview.height });
  const diffPic = motion.pic(`rt-diff-${id}`, { source: diff.source, alt: words().diffAlt, width: model.width, height: diff.height });
  return h(Box, {
    key: "rt-pane",
    flexDirection: "column",
    rowGap: 2,
    paddingX: 1,
    paddingY: 1
  }, h(Box, {
    key: "rt-turn",
    flexDirection: "column",
    rowGap: 1
  }, headTree(ui, model), h(Svg, {
    key: "rt-overview",
    ...overviewPic
  })), h(Box, {
    key: `rt-edit-${id}`,
    flexDirection: "column",
    rowGap: 1
  }, stepTree(ui, model, { step, ...on.files ? { files: on.files } : {} }), h(Svg, {
    key: `rt-diff-${id}`,
    ...diffPic
  })), buttons(ui, model, on));
}
function emptyView(ui, spec) {
  const { Box, Text, Button } = ui;
  const w = words();
  const isTerminal = spec.surface === "terminal" || !("Svg" in ui);
  const close = h(Button, {
    key: "rt-close",
    plain: true,
    dimColor: true,
    hotkey: "c",
    label: w.close,
    onPress: spec.on.onClose
  });
  const sessions = h(Button, {
    key: "rt-sessions",
    variant: "secondary",
    hotkey: "s",
    label: w.pastSessions,
    onPress: spec.on.onSessions
  });
  return h(Box, {
    key: "rt-empty",
    flexDirection: "column",
    gap: 1,
    paddingX: 1,
    paddingY: isTerminal ? 0 : 1
  }, isTerminal && spec.isHomed !== true ? h(Text, {
    bold: true,
    dimColor: true
  }, w.title) : null, h(Box, {
    flexDirection: "column"
  }, isTerminal ? h(Text, {
    bold: true
  }, w.emptyLead) : h(Text, {
    size: "heading",
    weight: "semibold"
  }, w.emptyLead), h(Text, {
    dimColor: true
  }, w.emptyRest)), h(Box, {
    flexDirection: "row",
    columnGap: 2
  }, sessions, h(Box, {
    flexGrow: 1
  }), close));
}
function paneWidth(site) {
  const perColumn = site.inBand ? BAND_PX_PER_COLUMN : PANE_PX_PER_COLUMN;
  return Math.max(PANE_PX.min, Math.min(PANE_PX.max, Math.floor((site.columns - PANE_GUTTER_COLUMNS) * perColumn)));
}
function replayView(ui, model, site) {
  const view = stepsView(ui, model, site);
  const count = model.byCommands ?? 0;
  if (count === 0)
    return view;
  const { Box, Text } = ui;
  return h(Box, {
    key: "rt-with-commands",
    flexDirection: "column",
    gap: 1
  }, h(Box, {
    key: "rt-commands",
    paddingX: 1
  }, h(Text, {
    color: "warning",
    wrap: "wrap"
  }, words().byCommands(count))), view);
}
function stepsView(ui, model, site) {
  const width = paneWidth(site);
  if (model.steps.length === 0)
    return emptyView(ui, { surface: site.surface, on: site.on, isHomed: site.isHomed });
  const index = Math.max(0, Math.min(model.index, model.steps.length - 1));
  const full = { ...model, index, width };
  if (site.surface === "terminal" || site.inBand || !("Svg" in ui)) {
    return terminalView(ui, full, { isCompact: site.inBand, maxRows: site.maxRows, on: site.on });
  }
  return desktopView(ui, full, site.on);
}

const NO_TURNS = { session: "", status: "loading", title: "", isCurrent: true, isCut: false, prompts: 0, rows: [] };
function ageOf(replay, now) {
  const age = ageText$1(replay?.at, now);
  if (replay?.origin === undefined)
    return age;
  return [words().turnN(replay.origin.turn), age].filter(Boolean).join(" · ");
}
function bodyView(ui, snap, view) {
  const { site, on } = view;
  const { browse, now } = snap;
  const theme = snap.view.theme;
  if (browse.mode !== "replay") {
    const listSite = { surface: site.surface, width: paneWidth(site), theme, isCompact: site.inBand, maxRows: site.maxRows, on };
    if (browse.mode === "sessions")
      return sessionsView(ui, snap.sessions, { shown: browse.shown, site: listSite });
    return turnsView(ui, snap.turns ?? NO_TURNS, { shown: browse.shown, now, site: listSite });
  }
  const replay = browse.source === "past" ? snap.past : snap.replay;
  const model = { steps: replay?.steps ?? [], index: snap.index, explain: replay?.explain ?? "none", theme, ask: turnName(replay?.ask ?? "", lang()), age: ageOf(replay, now), byCommands: replay?.byCommands ?? 0 };
  return replayView(ui, model, { ...site, on });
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

const PEEKS = { plugin: "replay-theater", key: "peeks" };
const glue = fileGlue();
function ioOf($) {
  return {
    run: (argv, init) => $.process.run(argv, init),
    stat: (path) => $.fs.stat(path, { resolve: true }),
    read: (path) => $.fs.read(path),
    readBytes: async (path) => (await $.fs.read(path, { as: "bytes" })).base64,
    env: { os: () => $.env.get("OS"), home: async () => await $.env.get("HOME") || $.env.get("USERPROFILE"), tmp: () => $.env.get("TMPDIR"), openWith: () => $.env.get("MODZ_OPEN_WITH") },
    after: (ms, fn) => void $.clock.after(ms, fn),
    save: (peeks) => $.state.set(PEEKS, peeks),
    say: (text) => $.ui.toast(text),
    words: { gone: (path) => pick$1({ en: `${path} is no longer there`, tr: `${path} artık yok` }), failed: (path) => pick$1({ en: `Could not open ${path}`, tr: `${path} açılamadı` }) }
  };
}
async function readStepFiles($) {
  const [saved, preview, cwd] = await Promise.all([$.state.get(PEEKS), $.env.get("MODZ_PREVIEW"), readSessionCwd($)]);
  return { peeks: saved.value ?? {}, isCardless: isPreviewOff(preview), cwd };
}
const openStepFile = ($, path) => glue.open(ioOf($), path);
function stepFiles($, read, at) {
  const path = at.file === undefined ? null : stepPath(at.file, read.cwd);
  if (path !== null && !read.isCardless)
    glue.want(ioOf($), [path], at.now);
  const editor = glue.editor();
  return { ...read, now: at.now, ...editor ? { editor } : {}, open: (file) => void openStepFile($, file) };
}

const pendingAtom = atom({ plugin: "replay-theater", key: "pending" }, []);
const replayAtom = atom({ plugin: "replay-theater", key: "replay" }, null);
const indexAtom = atom({ plugin: "replay-theater", key: "index" }, 0);
const commandsAtom = atom({ plugin: "replay-theater", key: "commands" }, 0);
const viewAtom = atom({ plugin: "replay-theater", key: "view" }, { isOpen: false, inBand: false, theme: "auto" });
const planAtom = atom({ plugin: "replay-theater", key: "plan" }, []);
const browseAtom = atom({ plugin: "replay-theater", key: "browse" }, { mode: "replay", source: "live", shown: LIST_PAGE });
const sessionsAtom = atom({ plugin: "replay-theater", key: "sessions" }, { status: "loading", rows: [], older: 0 });
const turnsAtom = atom({ plugin: "replay-theater", key: "turns" }, null);
const pastAtom = atom({ plugin: "replay-theater", key: "past" }, null);
const PANE_ID = "replay-theater";
const HUB = { plugin: "replay-theater", key: "hub" };
const HOME = { plugin: "replay-theater", key: "home" };
const KEPT_KEY = "sessions";
const PANE_COLUMNS = 64;
const flags = { cwd: "", ask: "", transcript: "" };
const kept = new Map;
function explainIo($) {
  return {
    replay: () => read($, replayAtom),
    change: (id, change) => update($, replayAtom, (replay) => replay !== null && replay.id === id ? change(replay) : replay),
    messages: (agentId) => $.session.messages(agentId === undefined ? {} : { agentId }),
    complete: (request) => $.model.complete(request),
    log: (line) => $.ui.log(line, { to: "debug" })
  };
}
function archiveIo($) {
  return { list: (dir) => $.fs.list(dir), read: (path) => $.fs.read(path), readRange: (path, range) => $.fs.read(path, range), log: (line) => $.ui.log(line, { to: "debug" }), kept };
}
async function reportShown($) {
  try {
    if ((await $.state.get({ plugin: "modz", key: "isOn" })).value !== true)
      return;
    await $.state.set({ plugin: "replay-theater", key: "shown" }, shownOf(HUB_PANE, await $.clock.now()));
  } catch (error) {
    $.ui.log(`replay-theater: shown failed (${why(error)})`, { to: "debug" });
  }
}
function paneIo($) {
  const title = words().title;
  return {
    browse: { get: () => read($, browseAtom), set: (change) => update($, browseAtom, change) },
    view: { get: () => read($, viewAtom), set: (change) => update($, viewAtom, change) },
    index: { get: () => read($, indexAtom), set: (change) => update($, indexAtom, change) },
    replay: { get: () => read($, replayAtom), set: (change) => update($, replayAtom, change) },
    past: { get: () => read($, pastAtom), set: (change) => update($, pastAtom, change) },
    turns: { get: () => read($, turnsAtom), set: (change) => update($, turnsAtom, change) },
    sessions: { get: () => read($, sessionsAtom), set: (change) => update($, sessionsAtom, change) },
    kept: { get: () => $.store.get(KEPT_KEY), set: (value) => $.store.set(KEPT_KEY, value) },
    open: async (rows) => {
      const size = rows === undefined ? {} : { closeOnEscape: true, rows, columns: PANE_COLUMNS };
      motion.reset();
      const isPlaced = (await $.ui.open({ id: PANE_ID, title, focus: true, ...size })).isPlaced !== false;
      if (isPlaced)
        await reportShown($);
      return isPlaced;
    },
    close: () => $.ui.close({ id: PANE_ID }),
    sleep: (ms) => $.clock.sleep(ms),
    explain: (id) => void explainReplay(explainIo($), id),
    archive: archiveIo($),
    where: () => whereOf(flags.transcript, flags.cwd)
  };
}
async function drawn($, ui, site) {
  const [browse, view, replay, past, index, sessions, turns, now, hub, cards] = await Promise.all([
    read($, browseAtom),
    read($, viewAtom),
    read($, replayAtom),
    read($, pastAtom),
    read($, indexAtom),
    read($, sessionsAtom),
    read($, turnsAtom),
    $.clock.now(),
    $.state.get({ plugin: "modz", key: "isOn" }),
    readStepFiles($)
  ]);
  const snap = { browse, view, replay, past, index, sessions, turns, now };
  const isHomed = !site.inBand && hub.value === true;
  const files = site.surface === "desktop" ? stepFiles($, cards, { file: snap.replay?.steps[snap.index]?.file, now }) : undefined;
  return { body: bodyView(ui, snap, { site: { ...site, isHomed }, on: { ...handlersOf(paneIo($), snap.browse), ...files ? { files } : {} } }), isHomed };
}
async function refreshTheme($) {
  try {
    const rows = await $.config.list();
    const theme = themeOf(rows.find((row) => row.key === "theme")?.value);
    await update($, viewAtom, (view) => ({ ...view, theme }));
  } catch (error) {
    $.ui.log(`replay-theater: theme not readable (${why(error)})`, { to: "debug" });
  }
}
async function writeHub($) {
  const shown = hubOf(await read($, replayAtom));
  const { value } = await $.state.get(HUB);
  if (value !== undefined && value.detail === shown.detail && value.tone === shown.tone)
    return;
  const card = { pane: HUB_PANE, ...shown, section: "work", at: await $.clock.now() };
  await $.state.set(HUB, card);
}
function hookSession(on) {
  on("session.start", async ($, e, next) => {
    const language = await $.env.get("MODZ_LANG").catch(() => {
      return;
    });
    setLang$1(language);
    setLang(language);
    const r = await next(e);
    flags.cwd = e.cwd.replace(/\/$/, "");
    await $.command.register({ name: "replay", description: words().command, argumentHint: "[turns|sessions]" });
    await refreshTheme($);
    await writeHub($);
    return r;
  });
  on("session.end", async ($, e, next) => {
    if (e.reason === "clear")
      await update($, planAtom, () => []);
    return next(e);
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "modz", key: "open" }, async ($, e, next) => {
    const done = await next(e);
    if (isOpenFor(e.value, HUB_PANE))
      await bringReplay(paneIo($));
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "modz", key: "stage" }, async ($, e, next) => {
    const done = await next(e);
    const view = await read($, viewAtom);
    if (isOffStage(e.value, HUB_PANE) && view.isOpen && !view.inBand)
      await $.ui.close({ id: PANE_ID });
    return done;
  }).catch(($, e, next) => next(e));
}
function hookCommand(on) {
  on("classic.SessionStart", async ($, e, next) => {
    flags.transcript = typeof e.transcript_path === "string" ? e.transcript_path : "";
    return next(e);
  }).catch(($, e, next) => next(e));
  on("command.run", { command: "replay" }, async ($, e) => {
    const list = String(e.args ?? "").trim().toLowerCase();
    if (list === "turns" || list === "sessions") {
      await openList(paneIo($), { mode: list });
      return {};
    }
    const opened = await openReplay(paneIo($));
    const count = (await read($, replayAtom))?.steps.length ?? 0;
    if (opened.hasEdits)
      return { text: words().commandCount(count) };
    return opened.isPlaced ? {} : { text: words().commandEmpty };
  });
}
function hookRecording(on) {
  hookEdits(on, flags);
  on("turn.start", async ($, e, next) => {
    if (e.agentId === undefined) {
      flags.ask = typeof e.text === "string" ? e.text : "";
      await update($, pendingAtom, () => []);
      await update($, commandsAtom, () => 0);
    }
    return next(e);
  });
  on("turn.complete", async ($, e, next) => {
    const r = await next(e);
    const pending = await read($, pendingAtom);
    const byCommands = await read($, commandsAtom);
    if (e.agentId !== undefined || pending.length === 0 && byCommands === 0)
      return r;
    if (pending.length === 0 && ((await read($, replayAtom))?.steps.length ?? 0) > 0) {
      await update($, commandsAtom, () => 0);
      return r;
    }
    const turn = { quote: shortLine(e.answer ?? ""), ask: shortLine(turnName(flags.ask, lang())), at: await $.clock.now(), ...byCommands > 0 ? { byCommands } : {} };
    await update($, replayAtom, () => ({ id: e.turnId, steps: pending, explain: "none", ...turn }));
    await update($, pendingAtom, () => []);
    await update($, commandsAtom, () => 0);
    await update($, indexAtom, () => 0);
    await refreshTheme($);
    await writeHub($);
    return r;
  });
}
function hookBand(on) {
  on("ui.render", { component: "AbovePrompt" }, async ($, e, next) => {
    if (e.props.hasSurvey)
      return next(e);
    const theirs = await next(e);
    const view = await read($, viewAtom);
    if (!view.isOpen || !view.inBand)
      return theirs;
    const ui = $.ui.resolve(e);
    const { body } = await drawn($, ui, { surface: e.surface, columns: e.props.bodyColumns, inBand: true, maxRows: e.props.maxRows });
    return pinned(e, h(ui.Box, {
      flexDirection: "column"
    }, body, theirs));
  });
}
function hookPane(on) {
  on("ui.render", { component: "Pane", requestId: PANE_ID }, async ($, e) => {
    const site = { surface: e.surface, columns: e.props.bodyColumns, inBand: false, maxRows: e.props.scroll?.bodyRows ?? PANE_ROWS_MAX };
    const goHome = () => void $.clock.now().then((at) => $.state.set(HOME, { at })).catch(() => $.ui.log("replay-theater: could not go back to MODZ", { to: "debug" }));
    const ui = $.ui.resolve(e);
    const { body, isHomed } = await drawn($, ui, site);
    return pinned(e, withHome(ui, body, { onHome: isHomed ? goHome : null, title: words().title }));
  });
  on("ui.close", { id: PANE_ID }, async ($, e, next) => {
    await update($, viewAtom, (view) => ({ ...view, isOpen: false, inBand: false }));
    return next(e);
  }).catch(($, e, next) => next(e));
}
const register = (on) => {
  learnAddedFolders(on);
  hookSession(on);
  hookCommand(on);
  hookRecording(on);
  hookBand(on);
  hookPane(on);
};

export { register };

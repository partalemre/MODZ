// Built by `bin/modz build` from the files beside it. Never edited by hand.
import { atom, read, update } from 'claude-code';

let current = "en";
const langOf = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang(value) {
  current = langOf(value);
  return current;
}
const pick = (table) => table[current];

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const EN = {
  units: { second: "s", minute: "m", hour: "h" },
  left: (duration) => `about ${duration} left (estimate)`,
  headline: (done, total) => `${done}/${plural(total, "step", "steps")}`,
  drawnCount: (done, total) => done === total ? `All ${plural(total, "step", "steps")} done` : `${done} of ${plural(total, "step", "steps")} done`,
  hubDone: (total) => `${total} of ${total} done`,
  hubUnstarted: (total) => `${plural(total, "step", "steps")} · not started`,
  hubWaiting: (done, total) => `${done} of ${plural(total, "step", "steps")} · waiting`,
  hubLive: (done, total) => `${done} of ${plural(total, "step", "steps")}`,
  checks: (done, total) => `${done}/${plural(total, "item", "items")}`,
  files: (n) => plural(n, "file", "files"),
  agentsDone: (n) => `${plural(n, "helper agent", "helper agents")} done`,
  moreSteps: (n) => plural(n, "more step", "more steps"),
  earlierSteps: (n) => plural(n, "earlier step", "earlier steps"),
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
  finishHeadline: (open, total) => `${open} of ${plural(total, "step", "steps")} still open`,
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
const TR = {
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
const WORDS = { en: EN, tr: TR };
const words = () => pick(WORDS);

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const PERCENT = 100;
const ETA_MIN_DONE = 3;
const FILES_MAX = 50;
const AGENTS_MAX = 20;
function emptyTrack(status) {
  return { status, startedAt: null, finishedAt: null, files: [], agents: [] };
}
function moved(track, status, now) {
  if (status === "in_progress")
    return { ...track, status, startedAt: track.startedAt ?? now, finishedAt: null };
  if (status === "completed")
    return { ...track, status, finishedAt: now };
  return { ...track, status, startedAt: null, finishedAt: null };
}
const KEEP_SHARE = 0.5;
function isNewList(before, after) {
  const titles = new Set(after.map((task) => task.subject.trim()));
  const kept = before.filter((task) => titles.has(task.subject.trim())).length;
  if (kept === before.length)
    return false;
  const wasDone = before.every((task) => task.status === "completed");
  return wasDone || kept < before.length * KEEP_SHARE;
}
const freshTracks = (tracks) => Object.fromEntries(Object.entries(tracks).filter(([, track]) => track.agents.some((agent) => agent.isRunning)));
const isTickedUnseen = (track) => track !== undefined && track.status === "completed" && track.startedAt === null && track.finishedAt !== null;
function observe(tracks, steps, now) {
  const next = { ...tracks };
  for (const step of steps) {
    const track = next[step.key];
    if (track === undefined) {
      next[step.key] = step.status === "in_progress" ? moved(emptyTrack("pending"), "in_progress", now) : emptyTrack(step.status);
    } else if (track.status !== step.status) {
      next[step.key] = moved(track, step.status, now);
    }
  }
  return next;
}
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
  const percent = total === 0 ? 0 : Math.round(credit / total * PERCENT);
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
  const unit = words().units;
  if (ms < MINUTE)
    return `${Math.max(1, Math.round(ms / SECOND))}${unit.second}`;
  if (ms < HOUR)
    return `${Math.round(ms / MINUTE)}${unit.minute}`;
  const hours = Math.floor(ms / HOUR);
  const minutes = Math.round(ms % HOUR / MINUTE);
  return minutes === 0 ? `${hours}${unit.hour}` : `${hours}${unit.hour} ${minutes}${unit.minute}`;
}
function addFile(track, path) {
  const files = [...track.files.filter((file) => file !== path), path].slice(-FILES_MAX);
  return { ...track, files };
}
function addAgent(track, agent) {
  return { ...track, agents: [...track.agents.filter((one) => one.key !== agent.key), agent].slice(-AGENTS_MAX) };
}
function settleAgents(tracks, isMatch, patch) {
  const next = {};
  for (const [key, track] of Object.entries(tracks)) {
    next[key] = { ...track, agents: track.agents.map((agent) => isMatch(agent) ? { ...agent, ...patch } : agent) };
  }
  return next;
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
const WORD_CUT_SHARE = 0.6;
function clip(text, max) {
  if (text.length <= max)
    return text;
  const cut = text.slice(0, Math.max(1, max - 1));
  const space = cut.lastIndexOf(" ");
  return `${(space >= max * WORD_CUT_SHARE ? cut.slice(0, space) : cut).trimEnd()}…`;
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
const isShown = (state) => state === "live" || state === "done";
function stateNote(state, at) {
  if (state === "unstarted")
    return words().notStarted;
  if (state === "stale")
    return at.touchedAt < 0 ? words().waiting : words().waitingSince(formatDuration(at.now - at.touchedAt));
  return "";
}

const MAX_AGE_MS = 24 * 60 * 60000;
const SECTION_MAX = 600;
const SECTION_ID = "plan-steps:open-plan";
const STORE_KEY = "plans";
const STEP_TITLE_MAX = 80;
const FNV_OFFSET = 2166136261;
const FNV_PRIME = 16777619;
const HEX = 16;
const RESTORED = "stored-";
const LEAD = {
  compact: "The conversation was just compacted, so the plan it was following is no longer in view.",
  clear: "The conversation was cleared while a plan in this project was still open.",
  fresh: "A plan from an earlier session in this project is still open."
};
const TAIL = "Pick up from the first open step unless the person asks for something else, and keep the task list current.";
function signatureOf(steps) {
  let hash = FNV_OFFSET;
  for (const char of steps.map((step) => step.title.trim().toLowerCase()).join(`
`)) {
    hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), FNV_PRIME) >>> 0;
  }
  return hash.toString(HEX);
}
const isOpen = (steps) => steps.some((step) => step.status !== "completed");
const stepsOf = (plan) => plan.steps.map((step) => ({ title: step.title, status: step.status }));
const sameSteps = (a, b) => a.length === b.length && a.every((step, k) => step.title === b[k]?.title && step.status === b[k]?.status);
function plansOf(value) {
  if (typeof value !== "object" || value === null)
    return {};
  const read = Object.entries(value).map(([at, kept]) => {
    if (typeof kept !== "object" || kept === null || !Array.isArray(kept.steps))
      return [at, null];
    return [at, typeof kept.root === "string" ? kept : { ...kept, root: at }];
  });
  return Object.fromEntries(read.filter((entry) => entry[1] !== null));
}
function withoutPlan(plans, session) {
  return Object.fromEntries(Object.entries(plans).filter(([at]) => at !== session));
}
function pruned(plans, now) {
  return Object.fromEntries(Object.entries(plans).filter(([, kept]) => now - kept.at <= MAX_AGE_MS));
}
const isYoungOpen = (kept, now) => kept !== undefined && now - kept.at <= MAX_AGE_MS && isOpen(kept.steps);
function withoutTwins(plans, owner, signature) {
  const isTwin = ([at, kept]) => at !== owner.session && kept.root === owner.root && (kept.endedAt !== undefined || at === kept.root) && signatureOf(kept.steps) === signature;
  return Object.fromEntries(Object.entries(plans).filter((entry) => !isTwin(entry)));
}
function keptPlans(plans, seen) {
  const { plan, owner } = seen;
  if (plan === null || plan.steps.length === 0)
    return pruned(plans, seen.now);
  const steps = stepsOf(plan);
  const young = pruned(plans, seen.now);
  const next = young[owner.session] === undefined ? withoutTwins(young, owner, signatureOf(steps)) : young;
  const before = next[owner.session];
  if (seen.dismissed === signatureOf(steps) || !isOpen(steps))
    return withoutPlan(next, owner.session);
  if (before !== undefined && sameSteps(before.steps, steps)) {
    const alive = { ...before, root: owner.root };
    delete alive.endedAt;
    return { ...next, [owner.session]: alive };
  }
  return { ...next, [owner.session]: { title: plan.source, steps, at: seen.now, root: owner.root } };
}
function ownPlan(plans, at) {
  const kept = plans[at.session];
  return isYoungOpen(kept, at.now) ? kept : null;
}
function freshPlan(plans, at) {
  const found = Object.entries(plans).filter(([, kept]) => kept.root === at.root && kept.endedAt !== undefined && isYoungOpen(kept, at.now)).sort(([, a], [, b]) => b.at - a.at)[0];
  return found === undefined ? null : { session: found[0], plan: found[1] };
}
function movedPlan(plans, move) {
  const kept = plans[move.from];
  if (kept === undefined)
    return plans;
  const alive = { ...kept };
  delete alive.endedAt;
  return { ...withoutPlan(plans, move.from), [move.to]: alive };
}
function endedPlans(plans, at) {
  const kept = plans[at.session];
  return kept === undefined ? plans : { ...plans, [at.session]: { ...kept, endedAt: at.now } };
}
function stepLine(step) {
  return `
- ${clip(step.title, STEP_TITLE_MAX)}${step.status === "in_progress" ? " (in progress)" : ""}`;
}
function sectionText(plan, cause) {
  const done = plan.steps.filter((step) => step.status === "completed").length;
  const open = plan.steps.filter((step) => step.status !== "completed");
  const head = `${LEAD[cause]}
Plan: ${clip(plan.title, STEP_TITLE_MAX)}, ${done} of ${plan.steps.length} steps done. Open steps:`;
  const tail = `
${TAIL}`;
  const lines = [];
  for (const [k, step] of open.entries()) {
    const more = `
- and ${open.length - k - 1} more`;
    const line = stepLine(step);
    const reserve = k === open.length - 1 ? 0 : more.length;
    if (head.length + lines.join("").length + line.length + reserve + tail.length > SECTION_MAX) {
      lines.push(`
- and ${open.length - k} more`);
      break;
    }
    lines.push(line);
  }
  return head + lines.join("") + tail;
}
function restoredTasks(plan) {
  return plan.steps.map((step, k) => ({ id: `${RESTORED}${k}`, subject: step.title, status: step.status }));
}
const withoutRestored = (tasks) => tasks.filter((task) => !task.id.startsWith(RESTORED));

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

const PLAN_PATH = /(^|\/)(docs\/(.+\/)?plans\/[^/]+\.md|PLAN\.md|[^/]+\.plan\.md)$/i;
const MARKDOWN = /\.(md|markdown)$/i;
const FENCE = /^\s*(```|~~~)/;
const STEP_HEADING = /^#{2,4}\s+(?:(task|step|adım|görev|phase|aşama)\s*(\d+)\b\s*[:.)\-–—]?\s*(.*)|(\d+)[.)]\s+(.+))$/i;
const CHECKBOX = /^(\s*)[-*+]\s+\[([ xX])\]\s+(.*)$/;
const NUMBERED = /^(\d+)[.)]\s+(.+)$/;
const NESTED_INDENT = 2;
const MIN_STEPS = 2;
const MIN_LOOSE_CHECKBOXES = 3;
const MARKERS = { task: "task", görev: "task", step: "step", adım: "step", phase: "phase", aşama: "phase" };
const markerOf = (word) => MARKERS[word.toLocaleLowerCase("tr")] ?? "";
function isPlanPath(path) {
  return PLAN_PATH.test(path);
}
function isMarkdownPath(path) {
  return MARKDOWN.test(path);
}
function cleanTitle(text) {
  return text.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`]+/g, "").replace(/\s+/g, " ").trim().replace(/[:.]$/, "").trim();
}
function visibleLines(markdown) {
  const lines = [];
  let isInFence = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (FENCE.test(line))
      isInFence = !isInFence;
    else if (!isInFence)
      lines.push(line);
  }
  return lines;
}
function newStep(title, number, marker = "") {
  return { title, number, ...number === null ? {} : { marker }, isChecked: false, checksDone: 0, checksTotal: 0 };
}
function count(step, mark) {
  step.checksTotal += 1;
  if (mark !== " ")
    step.checksDone += 1;
}
function fromHeadings(lines) {
  const steps = [];
  let current = null;
  for (const line of lines) {
    const heading = STEP_HEADING.exec(line.trim());
    if (heading !== null) {
      const number = Number(heading[2] ?? heading[4]);
      const title = cleanTitle(heading[3] ?? heading[5] ?? "");
      current = newStep(title === "" ? words().stepTitle(number) : title, number, markerOf(heading[1] ?? ""));
      steps.push(current);
    } else if (/^#{1,3}\s/.test(line.trim())) {
      current = null;
    } else if (current !== null) {
      const box = CHECKBOX.exec(line);
      if (box !== null)
        count(current, box[2] ?? " ");
    }
  }
  return steps;
}
function fromCheckboxes(lines) {
  const steps = [];
  for (const line of lines) {
    const box = CHECKBOX.exec(line);
    if (box === null)
      continue;
    const indent = (box[1] ?? "").replace(/\t/g, "  ").length;
    const mark = box[2] ?? " ";
    const parent = steps[steps.length - 1];
    if (indent >= NESTED_INDENT && parent !== undefined) {
      count(parent, mark);
    } else {
      const step = newStep(cleanTitle(box[3] ?? ""), null);
      step.isChecked = mark !== " ";
      steps.push(step);
    }
  }
  return steps;
}
function fromNumbered(lines) {
  let best = [];
  let run = [];
  for (const line of lines) {
    const item = NUMBERED.exec(line);
    if (item === null) {
      if (/^#{1,6}\s/.test(line.trim()))
        run = [];
      continue;
    }
    const number = Number(item[1]);
    if (number === 1)
      run = [];
    else if (number !== run.length + 1)
      continue;
    run.push(newStep(cleanTitle(item[2] ?? ""), number));
    if (run.length > best.length)
      best = run;
  }
  return best;
}
function parsePlan(markdown) {
  const lines = visibleLines(markdown);
  const headed = fromHeadings(lines);
  const named = headed.filter((step) => step.marker !== "").length;
  if (headed.length >= MIN_STEPS)
    return { steps: headed, isStructured: named >= MIN_STEPS };
  const boxed = fromCheckboxes(lines);
  const boxCount = boxed.reduce((sum, step) => sum + 1 + step.checksTotal, 0);
  if (boxed.length >= MIN_STEPS) {
    return { steps: boxed, isStructured: boxCount >= MIN_LOOSE_CHECKBOXES };
  }
  const numbered = fromNumbered(lines);
  return numbered.length >= MIN_STEPS ? { steps: numbered, isStructured: false } : null;
}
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
  return { steps, source: words().tasksLabel };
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
  return { steps: fromDoc(doc, matched), source: `${doc.label} · ${words().tasksLabel}` };
}

const carriedAtom$1 = atom({ plugin: "plan-steps", key: "carried" }, null);
const dismissedAtom$1 = atom({ plugin: "plan-steps", key: "dismissed" }, null);
const docAtom$4 = atom({ plugin: "plan-steps", key: "doc" }, null);
const tasksAtom$4 = atom({ plugin: "plan-steps", key: "tasks" }, []);
const reason$1 = (error) => error instanceof Error ? error.message : "unknown";
const isOpenPlan = (plan) => plan !== null && plan.steps.some((step) => step.status !== "completed");
async function currentPlan$3($) {
  return resolvePlan(await read($, tasksAtom$4), await read($, docAtom$4));
}
async function ownerOf($) {
  try {
    return { root: await $.session.root(), session: await $.session.id() };
  } catch (error) {
    $.ui.log(`plan-steps: no session or project root (${reason$1(error)})`, { to: "debug" });
    return null;
  }
}
async function readPlans($) {
  return plansOf(await $.store.get(STORE_KEY));
}
async function changePlans($, change) {
  try {
    const before = await readPlans($);
    const next = change(before);
    if (!isSame(before, next))
      await $.store.set(STORE_KEY, next);
  } catch (error) {
    $.ui.log(`plan-steps: could not keep the plan (${reason$1(error)})`, { to: "debug" });
  }
}
async function keepPlan($, written) {
  const owner = await ownerOf($);
  if (owner === null)
    return;
  const plan = resolvePlan(written.tasks ?? await read($, tasksAtom$4), written.doc === undefined ? await read($, docAtom$4) : written.doc);
  const seen = { owner, plan, dismissed: await read($, dismissedAtom$1), now: await $.clock.now() };
  await changePlans($, (plans) => keptPlans(plans, seen));
}
async function arm($, plan, cause) {
  const signature = signatureOf(plan.steps);
  if (await read($, dismissedAtom$1) === signature)
    return;
  const carried = { text: sectionText(plan, cause), signature, at: await $.clock.now() };
  await update($, carriedAtom$1, () => carried);
}
async function planToTake($, owner, from) {
  const plans = await readPlans($);
  const now = await $.clock.now();
  if (from === null)
    return freshPlan(plans, { root: owner.root, now });
  const at = [from, owner.root].find((session) => ownPlan(plans, { session, now }) !== null);
  return at === undefined ? null : { session: at, plan: plans[at] };
}
async function wake($) {
  const owner = await ownerOf($);
  if (owner !== null)
    await changePlans($, (plans) => movedPlan(plans, { from: owner.session, to: owner.session }));
}
async function restore($, cause, from = null) {
  const owner = await ownerOf($);
  if (owner === null)
    return;
  try {
    const taken = await planToTake($, owner, from);
    if (taken === null || await read($, dismissedAtom$1) === signatureOf(taken.plan.steps))
      return;
    await changePlans($, (plans) => movedPlan(plans, { from: taken.session, to: owner.session }));
    await update($, tasksAtom$4, () => restoredTasks(taken.plan));
    await arm($, taken.plan, cause);
  } catch (error) {
    $.ui.log(`plan-steps: could not bring the plan back (${reason$1(error)})`, { to: "debug" });
  }
}
async function isEmptyConversation($) {
  try {
    return await $.session.turns() === 0 && await currentPlan$3($) === null;
  } catch (error) {
    $.ui.log(`plan-steps: turns not readable (${reason$1(error)})`, { to: "debug" });
    return false;
  }
}
async function leavePlan($, session) {
  const now = await $.clock.now();
  await changePlans($, (plans) => endedPlans(plans, { session, now }));
}
function keeping(on) {
  on("state.set", { plugin: "plan-steps", key: "tasks" }, async ($, e, next) => {
    const done = await next(e);
    await keepPlan($, { tasks: e.value });
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "plan-steps", key: "doc" }, async ($, e, next) => {
    const done = await next(e);
    await keepPlan($, { doc: e.value });
    return done;
  }).catch(($, e, next) => next(e));
}
function bringingBack(on) {
  on("session.start", { isInteractive: true }, async ($, e, next) => {
    const done = await next(e);
    if (await isEmptyConversation($))
      await restore($, "fresh");
    else
      await wake($);
    return done;
  }).catch(($, e, next) => next(e));
  on("session.end", { reason: "resume" }, async ($, e, next) => {
    const done = await next(e);
    await wake($);
    return done;
  }).catch(($, e, next) => next(e));
  on("session.end", { reason: "clear" }, async ($, e, next) => {
    const done = await next(e);
    await restore($, "clear", e.sessionId);
    return done;
  }).catch(($, e, next) => next(e));
  on("session.compact", async ($, e, next) => {
    const result = await next(e);
    if (e.agentId !== undefined || e.trigger === "precompute" || result.messages === undefined)
      return result;
    const plan = await currentPlan$3($);
    if (isOpenPlan(plan))
      await arm($, { title: plan.source, steps: plan.steps }, "compact");
    return result;
  }).catch(($, e, next) => next(e));
}
function wireCarry(on) {
  keeping(on);
  bringingBack(on);
  on("prompt.compose", async ($, e, next) => {
    const composed = await next(e);
    const carried = await read($, carriedAtom$1);
    if (carried === null)
      return composed;
    const plan = await currentPlan$3($);
    if (!isOpenPlan(plan) || signatureOf(plan.steps) !== carried.signature)
      return composed;
    if (await read($, dismissedAtom$1) === carried.signature)
      return composed;
    return { sections: [...composed.sections, { id: SECTION_ID, text: carried.text, scope: "session" }] };
  }).catch(($, e, next) => next(e));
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
function fitText(text, max, measure) {
  if (Number.isNaN(max) || measure(text) <= max)
    return text;
  const chars = [...text];
  while (chars.length > 0 && measure(`${chars.join("").trimEnd()}…`) > max)
    chars.pop();
  return chars.length === 0 ? "" : `${chars.join("").trimEnd()}…`;
}
function wrapText(text, o) {
  const { max, measure } = o;
  const maxLines = Math.max(1, o.maxLines);
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const [i, word] of words.entries()) {
    const next = line ? `${line} ${word}` : word;
    if (measure(next) <= max || !line) {
      line = next;
      continue;
    }
    if (lines.length === maxLines - 1)
      return [...lines, fitText(`${line} ${words.slice(i).join(" ")}`, max, measure)];
    lines.push(fitText(line, max, measure));
    line = word;
  }
  return line ? [...lines, fitText(line, max, measure)] : lines;
}

const EASE = "cubic-bezier(.2,.8,.2,1)";
const INK$1 = (cls) => `.${cls}{fill:#fff}@media (prefers-color-scheme: light){.${cls}{fill:#000}}`;
const RULES = {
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
  return Object.keys(RULES).filter((name) => new RegExp(`\\b${name}\\b`).test(body) && isNew(name)).map((name) => RULES[name]).join("");
}
Object.values(RULES).join("");

const ROLES$1 = ["read", "edit", "run", "search", "ok", "warn", "danger", "plan"];
const DARK_ALPHA = { sheet: 0, card: 0.05, inset: 0.05, line: 0.14, lineStrong: 0.24, track: 0.1, hi: 0.92, mid: 0.72, lo: 0.52, tint: 0.16, roleLine: 0.36 };
const LIGHT_ALPHA = { sheet: 0, card: 0.04, inset: 0.04, line: 0.14, lineStrong: 0.22, track: 0.08, hi: 0.9, mid: 0.68, lo: 0.56, tint: 0.1, roleLine: 0.32 };
const HEX_RADIX$1 = 16;
function alphaOf$1(hex, alpha) {
  const channels = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), HEX_RADIX$1));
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
  const roles = Object.fromEntries(ROLES$1.map((name) => {
    const fg = ROLE_FG[name][isLight ? 1 : 0];
    return [name, { fg, tint: alphaOf$1(fg, a.tint), line: alphaOf$1(fg, a.roleLine) }];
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
const DARK$1 = paletteOf(false);
const LIGHT$1 = paletteOf(true);
const palette$1 = (isLight) => isLight ? LIGHT$1 : DARK$1;
const OWN_BADGES = {
  doc: { dark: { fg: "#B8AADA", tint: alphaOf$1("#B8AADA", DARK_ALPHA.tint) }, light: { fg: "#5A4691", tint: alphaOf$1("#5A4691", LIGHT_ALPHA.tint) } },
  misc: { dark: { fg: DARK$1.mid, tint: DARK$1.track }, light: { fg: LIGHT$1.mid, tint: LIGHT$1.track } }
};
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
const LINE_KEY = "subtle";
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
  const p = palette$1(isLight);
  const vars = {};
  const { roles, ...neutrals } = p;
  for (const [name, hex] of Object.entries(neutrals))
    vars[kebab(name)] = hex;
  for (const name of ROLES$1) {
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
const FONT$1 = `-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, 'Segoe UI', system-ui, sans-serif`;
const MONO = `ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Consolas, monospace`;
const REDUCED = "@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}";
const varBlock = (vars, names) => `svg{${names.map((name) => `--${name}:${vars[name]}`).join(";")}}`;
function svgStyle$1(body) {
  const used = body === undefined ? PAINTS : PAINTS.filter((name) => new RegExp(`[fs]-${name}\\b(?!-)`).test(body));
  const rules = used.map((name) => `.f-${name}{fill:var(--${name})}.s-${name}{stroke:var(--${name})}`).join("");
  const loops = Object.keys(LOOPS).filter((name) => body === undefined || body.includes(name)).map((name) => LOOPS[name]).join("");
  return [
    varBlock(paintVars(false), used),
    `@media (prefers-color-scheme: light){${varBlock(paintVars(true), used)}}`,
    `text{font-family:${FONT$1}}.mono{font-family:${MONO};font-variant-numeric:tabular-nums}`,
    rules,
    loops,
    body === undefined ? "" : motionRules(body),
    REDUCED
  ].join("");
}
const LIGHT_ANSI_BACKGROUNDS = [7, 15];
const named = (value) => {
  const name = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (name.includes("light"))
    return true;
  return name.includes("dark") ? false : undefined;
};
const terminalLight = (colorfgbg) => {
  const background = Number(colorfgbg?.split(";").at(-1));
  return colorfgbg === undefined || Number.isNaN(background) ? undefined : LIGHT_ANSI_BACKGROUNDS.includes(background);
};
const resolveLight = (hints) => named(hints.override) ?? named(hints.theme) ?? terminalLight(hints.colorfgbg) ?? (hints.systemDark === undefined ? false : !hints.systemDark);

const STROKE = 1.75;
const CAP_EM = 0.7;
const DECIMALS = 100;
const SCALE_DIGITS = 4;
const TYPE$1 = {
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
const baseline = (top, height, size) => Math.round(top + height / 2 + size * CAP_EM / 2);
const SCHEME$1 = ":root{color-scheme:light dark}";
function toPic(part) {
  const { width, height } = part;
  const source = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"`,
    ` role="img" aria-label="${escapeXml(part.alt)}"><style>${SCHEME$1}${svgStyle$1(part.body)}</style>${part.body}</svg>`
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

const EYEBROW_H = 16;
const DOT$1 = 6;
const DOT_GAP = 7;
const META_GAP = 12;
const META = TYPE$1.label;
const eyebrowTracking = () => TYPE$1.eyebrow.size * TYPE$1.eyebrow.tracking;
const eyebrowWidth = (label) => sans(TYPE$1.eyebrow.size, TYPE$1.eyebrow.weight)(label) + [...label].length * eyebrowTracking();
function eyebrowPart(o) {
  const y = baseline(0, EYEBROW_H, TYPE$1.eyebrow.size);
  const left = o.hasDot ? DOT$1 + DOT_GAP : 0;
  const meta = o.meta ? fitText(o.meta, o.width / 2, sans(META.size, META.weight)) : "";
  const metaW = meta ? sans(META.size, META.weight)(meta) + META_GAP : 0;
  const label = fitText(o.text, o.width - left - metaW, eyebrowWidth);
  const parts = [
    o.hasDot ? `<circle cx="${DOT$1 / 2}" cy="${EYEBROW_H / 2}" r="${DOT$1 / 2}" class="f-${o.role ?? "lo"}"/>` : "",
    textEl({ x: left, y, text: label, paint: "lo", ...TYPE$1.eyebrow, tracking: eyebrowTracking() }),
    meta ? textEl({ x: o.width, y, text: meta, paint: "lo", ...META, anchor: "end" }) : ""
  ];
  return { body: parts.join(""), width: o.width, height: EYEBROW_H, alt: [label, meta].filter(Boolean).join(" · ") };
}
const MARK_PAD = 3;
const MARK_RADIUS = 4;
const MARK_INSET = 1;
const LINE_RATIO = 1.3;
function markSpans(lines, text, mark) {
  const flat = text.split(/\s+/).filter(Boolean).join(" ");
  const start = mark ? flat.indexOf(mark.trim()) : -1;
  const end = start + (mark?.trim().length ?? 0);
  let offset = 0;
  return lines.map((line) => {
    const shown = line.endsWith("…") ? line.slice(0, -1) : line;
    const found = flat.indexOf(shown, offset);
    const at = found < 0 ? offset : found;
    const from = Math.max(start, at) - at;
    const to = Math.min(end, at + shown.length) - at;
    offset = at + shown.length;
    return start >= 0 && to > from ? { from, to } : null;
  });
}
function lineMarkup(o) {
  const { line, span, top, opts } = o;
  const measure = sans(opts.size, opts.weight);
  const y = baseline(top, opts.lineHeight, opts.size);
  const role = opts.markRole ?? "warn";
  const font = `font-size="${opts.size}" font-weight="${opts.weight}"`;
  if (span === null)
    return textEl({ x: 0, y, text: line, size: opts.size, weight: opts.weight, paint: opts.paint });
  const x0 = measure(line.slice(0, span.from));
  const x1 = measure(line.slice(0, span.to));
  const rect = rectEl({ x: x0 - MARK_PAD, y: top + MARK_INSET, width: x1 - x0 + MARK_PAD * 2, height: opts.lineHeight - MARK_INSET * 2, radius: MARK_RADIUS, paint: `${role}-tint` });
  const pieces = [line.slice(0, span.from), line.slice(span.from, span.to), line.slice(span.to)].map(escapeXml);
  return `${rect}<text x="0" y="${y}" class="f-${opts.paint}" ${font}>${pieces[0]}<tspan class="f-${role}">${pieces[1]}</tspan>${pieces[2]}</text>`;
}
function linesPart(o) {
  const size = o.size ?? TYPE$1.headline.size;
  const opts = {
    ...o,
    size,
    weight: o.weight ?? TYPE$1.headline.weight,
    lineHeight: o.lineHeight ?? Math.round(size * LINE_RATIO),
    paint: o.paint ?? "hi",
    maxLines: o.maxLines ?? 2
  };
  const lines = wrapText(o.text, { max: o.width - MARK_PAD, maxLines: opts.maxLines, measure: sans(size, opts.weight) });
  const spans = markSpans(lines, o.text, o.mark);
  const body = lines.map((line, i) => lineMarkup({ line, span: spans[i] ?? null, top: i * opts.lineHeight, opts })).join("");
  return { body, width: o.width, height: lines.length * opts.lineHeight, alt: o.text };
}
const bodyPart = (o) => linesPart({ size: TYPE$1.body.size, weight: TYPE$1.body.weight, lineHeight: TYPE$1.body.line, paint: "mid", ...o });

const TILE$1 = 36;
const TILE_ICON = 18;
const SMALL_TILE = 32;
const SMALL_ICON_RATIO = 0.5;
function iconTilePart(o) {
  const size = o.size ?? TILE$1;
  const glyph = size >= SMALL_TILE ? TILE_ICON : Math.round(size * SMALL_ICON_RATIO);
  const body = iconEl({ name: o.icon, x: (size - glyph) / 2, y: (size - glyph) / 2, size: glyph, paint: o.role ?? "mid" });
  return { body, width: size, height: size, alt: o.icon };
}

const TILE = 36;
const TILE_GAP = 12;
const EYEBROW_TO_HEADLINE = 4;
const HEADLINE_TO_SUB = 4;
function headerPart(o) {
  const textX = o.icon ? TILE + TILE_GAP : 0;
  const textW = o.width - textX;
  const tile = o.icon ? iconTilePart({ icon: o.icon, role: o.role, size: TILE }) : null;
  const eyebrow = eyebrowPart({ text: o.eyebrow, width: textW, role: o.role, meta: o.meta, hasDot: o.hasDot });
  const headlineTop = EYEBROW_H + EYEBROW_TO_HEADLINE;
  const title = o.headline ? linesPart({ text: o.headline, width: textW, mark: o.mark, markRole: o.role }) : null;
  const subTop = headlineTop + (title ? title.height + HEADLINE_TO_SUB : 0);
  const sub = o.sub ? bodyPart({ text: o.sub, width: textW }) : null;
  const titleBottom = title ? headlineTop + title.height : EYEBROW_H;
  const bottom = sub ? subTop + sub.height : titleBottom;
  const body = [
    tile ? tile.body : "",
    place(eyebrow.body, textX, 0),
    title ? place(title.body, textX, headlineTop) : "",
    sub ? place(sub.body, textX, subTop) : ""
  ];
  const alt = [eyebrow.alt, o.headline, o.sub].filter(Boolean).join(" — ");
  return { body: body.join(""), width: o.width, height: Math.max(tile ? TILE : 0, bottom), alt };
}
const headerSvg = (o) => toPic(headerPart(o));

const RANK = { primary: 0, secondary: 1, plain: 2 };
const ASCII = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
function letterFor(label, taken) {
  for (const char of label.toLocaleLowerCase("tr")) {
    const letter = ASCII[char] ?? char;
    if (/^[a-z]$/.test(letter) && !taken.has(letter))
      return letter;
  }
  return;
}
function demote(buttons, isDanger) {
  let hasPrimary = false;
  return buttons.map((button) => {
    const wantsPrimary = (button.variant ?? "secondary") === "primary" && !(isDanger && button.isDestructive);
    const fallback = button.variant === "plain" ? "plain" : "secondary";
    const variant = wantsPrimary && !hasPrimary ? "primary" : fallback;
    hasPrimary = hasPrimary || variant === "primary";
    return { ...button, variant };
  });
}
function focusIndex(buttons, isDanger) {
  if (!isDanger)
    return -1;
  const safe = buttons.findIndex((button) => button.isSafe);
  return safe >= 0 ? safe : buttons.findIndex((button) => !button.isDestructive);
}
function planButtons(buttons, isDanger = false) {
  const ordered = demote(buttons, isDanger).map((button, i) => ({ button, i })).sort((a, b) => RANK[a.button.variant ?? "secondary"] - RANK[b.button.variant ?? "secondary"] || a.i - b.i).map(({ button }) => button);
  const focus = focusIndex(ordered, isDanger);
  const taken = new Set(ordered.map((button) => button.hotkey).filter((key) => key !== undefined));
  return ordered.map((button, i) => {
    const hotkey = button.hotkey ?? (isDanger && button.isDestructive ? letterFor(button.label, taken) : undefined);
    if (hotkey)
      taken.add(hotkey);
    return { ...button, variant: button.variant ?? "secondary", hotkey, isFocused: i === focus };
  });
}

const PX_PER_CELL = 8;
const CARD_PAD_X = 2;
const CARD_PAD_Y = 1;
const CARD_BORDER_CELLS = 2;
const MIN_INNER = 160;
const isTextSurface = (ui, surface) => surface === "terminal" || !("Svg" in ui);
const cardInnerWidth = (columns) => Math.max(MIN_INNER, (columns - CARD_PAD_X * 2 - CARD_BORDER_CELLS) * PX_PER_CELL);
function svgOf(draw, site, pic) {
  const { ui, motion } = draw;
  if (!("Svg" in ui))
    return null;
  const { Svg } = ui;
  if (motion !== undefined)
    return h(Svg, {
      ...motion.pic(site.key, pic, { shows: site.shows })
    });
  return h(Svg, {
    source: pic.source,
    alt: pic.alt,
    width: pic.width,
    height: pic.height
  });
}
function HeaderBlock(draw, o) {
  const { ui, surface } = draw;
  const { Box, Text } = ui;
  if (!isTextSurface(ui, surface))
    return svgOf(draw, { key: `header:${o.eyebrow}`, shows: { ...o, meta: o.meta !== undefined } }, headerSvg(o)) ?? h(Box, null);
  return h(Box, {
    flexDirection: "column"
  }, h(Box, {
    flexDirection: "row",
    justifyContent: "space-between"
  }, h(Text, {
    dimColor: true,
    bold: true
  }, o.eyebrow), o.meta ? h(Text, {
    dimColor: true
  }, o.meta) : null), o.headline ? h(Text, {
    bold: true
  }, o.headline) : null, o.sub ? h(Text, null, o.sub) : null);
}
function Card(draw, o) {
  const { ui } = draw;
  const { Box } = ui;
  const role = o.isDanger ? "danger" : o.role;
  const borderColor = role ? ROLE_KEY[role] : LINE_KEY;
  const header = o.header ? HeaderBlock(draw, { role, ...o.header }) : null;
  return h(Box, {
    flexDirection: "column",
    borderStyle: o.isDanger ? "single" : "round",
    borderColor,
    paddingX: CARD_PAD_X,
    paddingY: CARD_PAD_Y,
    gap: 1
  }, header, o.children);
}
const BUTTON_VARIANT = { primary: "primary", secondary: "secondary", plain: undefined };
function ButtonRow(draw, o) {
  const { Box, Button } = draw.ui;
  const planned = planButtons(o.buttons, o.isDanger);
  return h(Box, {
    flexDirection: "row",
    gap: 1,
    flexWrap: "wrap"
  }, planned.map((b) => h(Button, {
    key: b.key ?? b.label,
    label: b.label,
    onPress: b.onPress,
    variant: BUTTON_VARIANT[b.variant],
    plain: b.variant === "plain" ? true : undefined,
    dimColor: b.variant === "plain" ? true : undefined,
    hotkey: b.hotkey,
    autoFocus: b.isFocused ? true : undefined
  })));
}

const DOT = 8;
const PITCH = 24;
const DOTS_H = 12;
const RING_STROKE = 1.5;
const CORE_R = 1.75;
const LINK_GAP = 3;
const LINK_DONE_OPACITY = 0.55;
const DASH = "1.6 1.6";
const CAPTION_GAP = 12;
const MARK$2 = 3;
const ringR = DOT / 2 - RING_STROKE / 2;
function dot(state, cx, role) {
  const cy = DOTS_H / 2;
  const ring = (paint, extra = "") => `<circle cx="${cx}" cy="${cy}" r="${ringR}" class="s-${paint}" stroke-width="${RING_STROKE}" fill="none"${extra}/>`;
  if (state === "done")
    return `<circle cx="${cx}" cy="${cy}" r="${DOT / 2}" class="f-ok"/>`;
  if (state === "active")
    return ring(role) + `<circle cx="${cx}" cy="${cy}" r="${CORE_R}" class="f-${role} breathe"/>`;
  if (state === "pending")
    return ring("line-strong");
  if (state === "skipped")
    return ring("line-strong", ` stroke-dasharray="${DASH}"`);
  return `<path d="M${cx - MARK$2} ${cy - MARK$2}l${MARK$2 * 2} ${MARK$2 * 2}M${cx + MARK$2} ${cy - MARK$2}l${-MARK$2 * 2} ${MARK$2 * 2}" class="s-danger" stroke-width="${RING_STROKE + 0.25}" stroke-linecap="round"/>`;
}
function link(from, isDone) {
  const x = from + DOT / 2 + LINK_GAP;
  const width = PITCH - DOT - LINK_GAP * 2;
  return rectEl({ x, y: DOTS_H / 2, width, height: 1, paint: isDone ? "ok" : "line-strong" }, isDone ? ` fill-opacity="${LINK_DONE_OPACITY}"` : "");
}
function stepDotsPart(o) {
  const role = o.role ?? "run";
  const centers = o.steps.map((_, i) => DOT / 2 + i * PITCH);
  const links = centers.slice(1).map((_, i) => link(centers[i] ?? 0, o.steps[i] === "done" && o.steps[i + 1] === "done"));
  const dots = o.steps.map((state, i) => dot(state, centers[i] ?? 0, role));
  const end = (centers[centers.length - 1] ?? 0) + DOT / 2;
  const caption = o.caption ?? "";
  const captionX = end + CAPTION_GAP;
  const width = Math.ceil(caption ? captionX + sans(TYPE$1.label.size, TYPE$1.label.weight)(caption) : end);
  const text = caption ? textEl({ x: captionX, y: baseline(0, DOTS_H, TYPE$1.label.size), text: caption, paint: "mid", ...TYPE$1.label }) : "";
  const done = o.steps.filter((state) => state === "done").length;
  return { body: links.join("") + dots.join("") + text, width, height: DOTS_H, alt: `${done}/${o.steps.length}${caption ? ` · ${caption}` : ""}` };
}
const stepDots = (o) => toPic(stepDotsPart(o));

const NEXT_MAX = 72;
const CARD_CELLS = 6;
const DOT_DONE = "●";
const DOT_OPEN = "○";
const LINK = "─";
function runsOf(marks, link) {
  const runs = [];
  for (const [k, mark] of marks.entries()) {
    const text = `${k === 0 ? "" : link}${mark === "done" ? DOT_DONE : DOT_OPEN}`;
    const last = runs[runs.length - 1];
    if (last !== undefined && last.mark === mark)
      last.text += text;
    else
      runs.push({ mark, text });
  }
  return runs;
}
function textDots(draw, notice, room) {
  const { Box, Text } = draw.ui;
  const caption = ` ${notice.done}/${notice.total}`;
  const linked = notice.marks.length * 2 - 1 + caption.length <= room;
  if (!linked && notice.marks.length + caption.length > room)
    return null;
  const runs = runsOf(notice.marks, linked ? LINK : "");
  return h(Box, {
    key: "plan-dots",
    flexDirection: "row"
  }, runs.map((run, k) => h(Text, {
    key: `dots-${k}`,
    dimColor: run.mark === "open" ? true : undefined
  }, run.text)), h(Text, {
    dimColor: true
  }, caption));
}
function svgDots(draw, notice, width) {
  if (!("Svg" in draw.ui))
    return null;
  const { Svg } = draw.ui;
  const pic = stepDots({ steps: notice.marks.map((mark) => mark === "done" ? "done" : "pending"), caption: `${notice.done}/${notice.total}` });
  return pic.width > width ? null : h(Svg, {
    key: "plan-dots",
    ...pic
  });
}
function finishCard(draw, view) {
  const say = words();
  const { notice, actions } = view;
  const isText = isTextSurface(draw.ui, draw.surface);
  const width = cardInnerWidth(view.columns);
  const dots = isText ? textDots(draw, notice, view.columns - CARD_CELLS) : svgDots(draw, notice, width);
  const buttons = ButtonRow(draw, {
    buttons: [
      { key: "plan-continue", label: say.finishContinue, variant: "primary", onPress: actions.onContinue },
      { key: "plan-done", label: say.finishMarkDone, variant: "secondary", onPress: actions.onMarkDone },
      { key: "plan-later", label: say.finishNotNow, variant: "plain", onPress: actions.onNotNow }
    ]
  });
  const header = {
    icon: "list",
    eyebrow: say.finishEyebrow,
    meta: notice.source,
    headline: say.finishHeadline(notice.total - notice.done, notice.total),
    sub: notice.next === "" ? undefined : say.finishNext(clip(notice.next, NEXT_MAX)),
    width
  };
  return Card(draw, { header, children: dots === null ? [buttons] : [dots, buttons] });
}

const MAX_AUTO_CONTINUES = 2;
const openSteps = (plan) => plan.steps.filter((step) => step.status !== "completed");
function isGuarded(facts) {
  const { plan } = facts;
  if (plan === null || !facts.isTouched || openSteps(plan).length === 0)
    return false;
  if (plan.steps.every((step) => step.status === "pending"))
    return false;
  return facts.dismissed !== signatureOf(plan.steps);
}
const heldKey = (plan) => `${signatureOf(plan.steps)}:${plan.steps.length - openSteps(plan).length}`;
function heldCount(held, signature) {
  return held !== null && held.signature === signature ? held.count : 0;
}
function finishCall(facts) {
  if (!isGuarded(facts))
    return "none";
  if (!facts.isStrict)
    return "card";
  return heldCount(facts.held, heldKey(facts.plan)) < MAX_AUTO_CONTINUES ? "continue" : "card";
}
const LIVE_AGENT$1 = ["pending", "running", "waiting"];
const isAgentLive = (status) => LIVE_AGENT$1.includes(String(status));
const notifiedIds = (text) => typeof text === "string" ? [...text.matchAll(/<task-id>\s*([^<\s]+)\s*<\/task-id>/g)].map((found) => found[1] ?? "") : [];
const SHELL_DEFAULT_MS = 30 * 60 * 1000;
const shellBudget = (timeout) => typeof timeout === "number" && timeout > 0 ? timeout : SHELL_DEFAULT_MS;
function nextStep(plan) {
  const open = openSteps(plan);
  return (open.find((step) => step.status === "in_progress") ?? open[0])?.title ?? "";
}
function noticeOf(plan, at) {
  return {
    signature: signatureOf(plan.steps),
    done: plan.steps.length - openSteps(plan).length,
    total: plan.steps.length,
    marks: plan.steps.map((step) => step.status === "completed" ? "done" : "open"),
    next: nextStep(plan),
    source: plan.source,
    at
  };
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

const carriedAtom = atom({ plugin: "plan-steps", key: "carried" }, null);
const dismissedAtom = atom({ plugin: "plan-steps", key: "dismissed" }, null);
const docAtom$3 = atom({ plugin: "plan-steps", key: "doc" }, null);
const heldAtom = atom({ plugin: "plan-steps", key: "held" }, null);
const noticeAtom = atom({ plugin: "plan-steps", key: "notice" }, null);
const tasksAtom$3 = atom({ plugin: "plan-steps", key: "tasks" }, []);
const cacheTaxNotice = { plugin: "cache-tax", key: "notice" };
const knowNotice = { plugin: "you-should-know", key: "notice" };
const reflectNotice = { plugin: "reflect", key: "notice" };
const budgetNotice = { plugin: "session-budget", key: "notice" };
const testBadgeNotice = { plugin: "test-badge", key: "notice" };
const handoffNotice = { plugin: "handoff", key: "notice" };
const turn = { startedAt: 0, isLight: false };
const reason = (error) => error instanceof Error ? error.message : "unknown";
async function currentPlan$2($) {
  return resolvePlan(await read($, tasksAtom$3), await read($, docAtom$3));
}
async function hasLouderNotice($) {
  const others = [
    await $.state.get(cacheTaxNotice),
    await $.state.get(knowNotice),
    await $.state.get(reflectNotice),
    await $.state.get(budgetNotice),
    await $.state.get(testBadgeNotice),
    await $.state.get(handoffNotice)
  ];
  return others.some((other) => other.value !== undefined && other.value !== null);
}
async function clearNotice($) {
  if (await read($, noticeAtom) !== null)
    await update($, noticeAtom, () => null);
}
function submit($, title) {
  $.prompt.submit({ text: words().continuePrompt(title) }).catch((error) => {
    $.ui.log(`plan-steps: could not continue the plan (${reason(error)})`, { to: "debug" });
  });
}
async function refreshLook($) {
  try {
    turn.isLight = resolveLight({ theme: (await $.config.list()).find((row) => row.key === "theme")?.value });
  } catch (error) {
    $.ui.log(`plan-steps: theme not readable (${reason(error)})`, { to: "debug" });
  }
}
const background = { stopTasks: 0, shells: new Map };
async function hasBackgroundWork($) {
  if (background.stopTasks > 0)
    return true;
  const now = await $.clock.now();
  if ([...background.shells.values()].some((until) => until > now))
    return true;
  try {
    return (await $.agent.list()).some((agent) => isAgentLive(agent.status));
  } catch (error) {
    $.ui.log(`plan-steps: the agents could not be listed (${reason(error)})`, { to: "debug" });
    return false;
  }
}
async function guard($, ctx) {
  if (await hasBackgroundWork($))
    return;
  const plan = await currentPlan$2($);
  const facts = { plan, isTouched: ctx.touchedAt() >= turn.startedAt, dismissed: await read($, dismissedAtom), held: await read($, heldAtom), isStrict: ctx.isStrict };
  const call = finishCall(facts);
  if (call === "none" || plan === null)
    return;
  if (call === "card") {
    await refreshLook($);
    const notice = noticeOf(plan, await $.clock.now());
    await update($, noticeAtom, () => notice);
    return;
  }
  const signature = heldKey(plan);
  await update($, heldAtom, (held) => ({ signature, count: heldCount(held, signature) + 1 }));
  submit($, nextStep(plan));
}
async function markDone($, signature) {
  await update($, dismissedAtom, () => signature);
  if (await read($, carriedAtom) !== null)
    await update($, carriedAtom, () => null);
  try {
    const session = await $.session.id();
    const plans = plansOf(await $.store.get(STORE_KEY));
    if (plans[session] !== undefined)
      await $.store.set(STORE_KEY, withoutPlan(plans, session));
  } catch (error) {
    $.ui.log(`plan-steps: could not drop the kept plan (${reason(error)})`, { to: "debug" });
  }
}
function actionsFor($) {
  return {
    onContinue: () => (async () => {
      const notice = await read($, noticeAtom);
      await clearNotice($);
      if (notice !== null)
        submit($, notice.next);
    })(),
    onMarkDone: () => (async () => {
      const notice = await read($, noticeAtom);
      await clearNotice($);
      if (notice !== null)
        await markDone($, notice.signature);
    })(),
    onNotNow: () => clearNotice($)
  };
}
function wireFinish(on, ctx) {
  on("turn.start", async ($, e, next) => {
    turn.startedAt = await $.clock.now();
    background.stopTasks = 0;
    for (const id of notifiedIds(e.text))
      background.shells.delete(id);
    await clearNotice($);
    return next(e);
  }).catch(($, e, next) => next(e));
  on("tool.call", { tool: "Bash" }, async ($, e, next) => {
    const ran = await next(e);
    const id = ran.result?.backgroundTaskId;
    if (typeof id === "string")
      background.shells.set(id, await $.clock.now() + shellBudget(e.timeout));
    return ran;
  }).catch(($, e, next) => next(e));
  on("classic.Stop", async ($, e, next) => {
    background.stopTasks = e.background_tasks?.length ?? 0;
    return next(e);
  }).catch(($, e, next) => next(e));
  on("turn.complete", { reason: "answer" }, async ($, e, next) => {
    const done = await next(e);
    if (e.agentId === undefined)
      await guard($, ctx);
    return done;
  }).catch(($, e, next) => next(e));
  on("ui.render", { component: "AbovePrompt" }, async ($, e, next) => {
    if (e.props.hasSurvey)
      return next(e);
    const theirs = await next(e);
    const notice = await read($, noticeAtom);
    if (notice === null || e.props.isWorking || await hasLouderNotice($))
      return theirs;
    const ui = $.ui.resolve(e);
    const card = finishCard({ ui, surface: e.surface, isLight: turn.isLight }, { notice, columns: e.props.bodyColumns, actions: actionsFor($) });
    const { Box } = ui;
    return pinned(e, h(Box, {
      flexDirection: "column",
      gap: 1
    }, card, theirs));
  });
}

const HUB_PANE = "plan";
const STEP_MAX = 60;
function hubOf(progress, state, current = null) {
  if (progress === null || progress.total === 0)
    return { detail: "", tone: "idle" };
  const say = words();
  const count = { progress: { done: progress.done, total: progress.total } };
  if (progress.done >= progress.total)
    return { detail: say.hubDone(progress.total), tone: "ok", ...count };
  if (state === "unstarted")
    return { detail: say.hubUnstarted(progress.total), tone: "idle", ...count };
  if (state === "stale")
    return { detail: say.hubWaiting(progress.done, progress.total), tone: "idle", ...count };
  const shown = { detail: say.hubLive(progress.done, progress.total), tone: "live", ...count };
  if (current === null)
    return shown;
  const line = { label: clip(current.title, STEP_MAX), ...current.startedAt === null ? {} : { since: current.startedAt } };
  return { ...shown, live: { lines: [line] } };
}
const isShowing = (card, shown) => card !== undefined && card.detail === shown.detail && card.tone === shown.tone && JSON.stringify([card.live, card.progress]) === JSON.stringify([shown.live, shown.progress]);
function isOpenFor(value, pane) {
  return typeof value === "object" && value !== null && value.pane === pane;
}

const NUDGE_CALLS = 15;
const NUDGE_SECOND_CALLS = 45;
const NUDGE_LATER_GAP = 90;
const DESK_PLAN$1 = "mcp__ccd_turn__update_plan";
const docAtom$2 = atom({ plugin: "plan-steps", key: "doc" }, null);
const tasksAtom$2 = atom({ plugin: "plan-steps", key: "tasks" }, []);
let calls = 0;
let dueCalls = 0;
let dueId = null;
async function currentPlan$1($) {
  return resolvePlan(await read($, tasksAtom$2), await read($, docAtom$2));
}
const resetNudge = () => {
  calls = 0;
  dueCalls = 0;
  dueId = null;
};
async function noteCall($, call) {
  if (call.tool === DESK_PLAN$1 || typeof call.tool_use_id !== "string")
    return;
  const plan = await currentPlan$1($).catch(() => null);
  const isOpen = plan !== null && plan.steps.some((step) => step.status !== "completed");
  const isMainLoop = call.agentId === undefined;
  if (countCall(isMainLoop, isOpen)) {
    dueId = call.tool_use_id;
    dueCalls = calls;
  } else if (dueId !== null && isMainLoop && isOpen)
    dueId = call.tool_use_id;
}
const nudgeText = (runCalls) => `Plan check: ${runCalls} calls, list unmoved. Tick done steps now: ` + "update_plan advance/done/start, else TodoWrite/TaskUpdate; one at a time.";
const isDueAt = (runCalls) => runCalls === NUDGE_CALLS || runCalls === NUDGE_SECOND_CALLS || runCalls > NUDGE_SECOND_CALLS && (runCalls - NUDGE_SECOND_CALLS) % NUDGE_LATER_GAP === 0;
function countCall(isMainLoop, isOpenPlan) {
  if (!isMainLoop || !isOpenPlan)
    return false;
  calls += 1;
  return isDueAt(calls);
}
function wireNudge(on) {
  on("classic.PostToolUse", async ($, e, next) => {
    const result = await next(e);
    if (dueId === null || e.tool_use_id !== dueId)
      return result;
    dueId = null;
    return { ...result, additionalContext: [...result.additionalContext ?? [], nudgeText(dueCalls)] };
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
  }), h(Text, {
    key: "modz-page-title",
    weight: "semibold"
  }, title));
}

const paneKept = () => ({ isHeld: false, needsDraw: true });
const NOTE_PREFIX = "pane-open/";
const noteKey = (sessionId) => `${NOTE_PREFIX}${sessionId}`;
const DAY_MS = 24 * 60 * 60 * 1000;
const NOTE_FRESH_MS = DAY_MS;
const NOTE_TTL_MS = 7 * DAY_MS;
const isNoted = (value) => value === true || typeof value === "number";
async function drawSafely(kept, o) {
  try {
    const drawn = await o.draw();
    kept.needsDraw = false;
    return drawn;
  } catch (cause) {
    kept.needsDraw = true;
    o.log(`the pane fell back to its plain list (${String(cause)})`);
    return o.plain(cause);
  }
}
const PLAIN_MAX = 20;
function plainPane(ui, o) {
  const { Box, Text } = ui;
  const shown = o.lines.slice(0, PLAIN_MAX);
  return h(Box, {
    flexDirection: "column"
  }, o.head, h(Text, {
    dimColor: true
  }, o.notice), shown.map((line, i) => h(Text, {
    key: `plain-${i}`,
    wrap: "truncate-end"
  }, line)), o.lines.length > shown.length && h(Text, {
    dimColor: true
  }, "…"));
}
function reopenKeptTab(kept, nouns) {
  if (kept.isHeld)
    return;
  kept.isHeld = true;
  nouns.soon(() => {
    (async () => {
      if (!await nouns.isListed())
        await nouns.reopen();
    })().catch((cause) => nouns.log(`could not reopen the pane (${String(cause)})`));
  });
}
async function restorePane(kept, nouns) {
  try {
    if (isNoted(await nouns.note.read())) {
      kept.isHeld = true;
      if (!await nouns.isListed())
        await nouns.reopen();
    }
  } catch (cause) {
    nouns.log(`could not restore the pane (${String(cause)})`);
  }
  nouns.redraw();
}
async function watchPane(kept, nouns, isBeat = false) {
  try {
    const isOpen = await nouns.isListed();
    kept.isHeld ||= isOpen;
    if (!isOpen)
      kept.needsDraw = true;
    const noted = await nouns.note.read();
    const now = await nouns.now();
    const isFresh = typeof noted === "number" && now - noted < NOTE_FRESH_MS;
    if (isOpen && !isFresh)
      await nouns.note.write(now);
    if (!isOpen && isNoted(noted))
      await nouns.note.write(undefined);
    if (isOpen && (kept.needsDraw || isBeat))
      nouns.redraw();
  } catch (cause) {
    nouns.log(`could not look at the pane (${String(cause)})`);
  }
}
function staleNotes(entries, o) {
  return entries.filter(([key, value]) => key.startsWith(NOTE_PREFIX) && key !== o.own && !(typeof value === "number" && o.now - value < NOTE_TTL_MS)).map(([key]) => key);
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

const FILES_SHOWN = 2;
function filesText(files) {
  if (files.length === 0)
    return "";
  const names = files.slice(-FILES_SHOWN).reverse().map(baseName).join(", ");
  const more = files.length > FILES_SHOWN ? ` +${files.length - FILES_SHOWN}` : "";
  return `${words().files(files.length)}: ${names}${more}`;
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
    const map = { c: tones.c, h: tones.hi, l: tones.lo, a: AMBER.m };
    stamp(f, { x: 0, y: 5, rows: [".....aa", "....aac", "......c", "...aacc", "..aaacc", ".....cc", "..aaacc", ".aaaacc", ".....cc"], map, cls: BACK });
    stamp(f, { x: 0, y: 14, rows: ["a......", "aa.....", "cc.....", "cc.....", "ccc....", ".cccccc", "..lllll"], map, cls: BACK });
    holding(f, arm, [".....", "...h.", ".cccc", "cccc.", ".cc.."], map);
    core(f, tones);
    legs(f, tones.c);
  },
  opus: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, k: toned(tones.c, -0.6) };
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
const KILN = { m: "#E58A5F", d: "#9C4423" };
const IRIS = { m: "#B19CF3", d: "#6243C4" };
const LAGOON = { m: "#5CC8C2", d: "#10696E" };
const MOSS = { m: "#6FC593", d: "#1F6C42" };
const ORCHID = { m: "#E07BC0", d: "#A2317B" };
const AMBER = { m: "#E9B949", d: "#7F5800" };
const FLARE = { m: "#F2727F", d: "#B32336" };
const WHITE = "#F4F3EE";
const EDGE$1 = "#B4B2A6";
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
  read: AMBER.m,
  write: AMBER.m,
  test: MOSS.d,
  ship: AMBER.m,
  radio: AMBER.m,
  lead: AMBER.m,
  plan: AMBER.m,
  review: AMBER.m,
  design: AMBER.m,
  guard: AMBER.d
};
const mortarboard = (f, t) => {
  stamp(f, { x: 4, y: 3, rows: ["..........hh..........", ".....hhhhhhhhhhhh.....", "kkkkkkkkkkkkkkkkkkkkkk", "....kkkkkkkkkkkkkk....", "......dddddddddd......", ".....dddddddddddd.....", "....dddddddddddddd...."], map: { k: TIDE.d, h: TIDE.m, d: "#17426B" } });
  f([5, 6, 1, 2], t);
  f([4, 8, 3, 2], t);
};
const WORK_COSTUMES = {
  read: (f, t, look) => {
    crabBody(f, {}, look);
    mortarboard(f, t);
    stamp(f, { x: 7, y: 15, rows: ["mmmm........mmmm", "mmmmm......mmmmm", "mmmmmm....mmmmmm", "mmmmmmm..mmmmmmm", "mmmmmmmmmmmmmmmm", "mdmdmdmdmdmdmdmd", "dddddddddddddddd"], map: { m: TIDE.m, d: TIDE.d } });
    stamp(f, { x: 23, y: 8, rows: ["ttttttt", "twwtggt", "twgtggt", "twwtggt", "twgtggt", "ttttttt"], map: { t: TIDE.d, w: WHITE, g: EDGE$1 } });
    stamp(f, { x: 27, y: 9, rows: ["ww", "gw", "ww", "gw"], map: { w: WHITE, g: EDGE$1 }, cls: "pg" });
  },
  write: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp(f, { x: 4, y: 3, rows: ["......kkkkkkkkkk......", ".....kkkkllkkkkkk.....", ".....kkkkkkkkwwwk.....", ".....bbbbbbbbwtwb.....", "kkkkkkkkkkkkkkkkkkkkkk", ".dddddddddddddddddddd."], map: { k: KILN.d, l: "#C8673F", b: KILN.m, d: "#6E2C12", w: WHITE, t } });
    stamp(f, { x: 7, y: 15, rows: ["dwwddwwddwwddwwd", "dwwddwwddwwddwwd", "..dd............", "..ww............", "..dd............", "..ww............", "..mm............"], map: { m: KILN.m, d: KILN.d, w: WHITE } });
    stamp(f, { x: 23, y: 0, rows: [".....ww", "....www", "...wwwg", "...wwg.", "..wwg..", "..wg...", ".wg....", ".g.....", "k......", "k......"], map: { w: WHITE, g: KILN.d, k: INK }, cls: "it" });
    stamp(f, { x: 0, y: 7, rows: ["ggggg", "gwwwg", "gwtwg", "gwwwg", "gwtwg", "gwwwg", "ggggg"], map: { w: WHITE, g: EDGE$1, t: KILN.d } });
  },
  test: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp(f, { x: 5, y: 3, rows: ["...o..oo...o..oo..o.", ".owwwwwwwwwwwwwwwwo.", "owwwowwwwwwwwwwowwwo", "owwwwwwwwwwwwwwwwwwo", "owowwwwwwwwwwwwwwowo", "owowwwwwwwwwwwwwwowo", "oo................oo", "o..................o"], map: { w: WHITE, o: EDGE$1 } });
    stamp(f, { x: 7, y: 6, rows: [".ffffff..ffffff.", "kfccccfkkfccccfk", "kfccccfkkfccccfk", ".ffffff..ffffff."], map: { f: MOSS.d, c: "#A9D6F5", k: INK } });
    stamp(f, { x: 7, y: 15, rows: ["wwmm........mmww", "wwwmm......mmwww", "wwwwwmmmmmmwwwww", "ewwwwwwwwwwttwwe", "ewwwwwwwwwwttwwe", "ewwwwwwwwwwwwwwe", "eeeeeeeeeeeeeeee"], map: { w: WHITE, e: EDGE$1, m: MOSS.m, t } });
    stamp(f, { x: 23, y: 3, rows: ["..gg..", "..gg..", "..gg..", ".gllg.", "gllllg", "gllllg", "gggggg"], map: { g: "#B7C6D4", l: MOSS.m }, cls: "it" });
    f([25, 1, 1, 1], MOSS.m, "bub");
    f([27, 0, 1, 1], MOSS.m, "bub");
  },
  ship: (f, t, look) => {
    crabBody(f, { front: -4, cls: "box" }, look);
    stamp(f, { x: 6, y: 4, rows: [".....mmmmmmmm.....", "...mmmmmmmmmmmm...", "..mmmmmttmmmmmmm..", "..mmmmmttmmmmmmm..", "..mmmmmmmmmmmmmm..", "dddddddddddddddddd"], map: { m: WOOD.m, d: WOOD.d, t } });
    stamp(f, { x: 9, y: 15, rows: ["..........ss", "........ss..", "......ss....", "....ss......", "..ss........", "ss.........."], map: { s: WOOD.d } });
    stamp(f, { x: 6, y: 18, rows: ["aaaaaa", "bbbbbb", "bbbbbb", "dddddd"], map: { a: AMBER.m, b: WOOD.m, d: WOOD.d } });
    stamp(f, { x: 22, y: 5, rows: ["bbbtbbb", "bbbtbbb", "ttttttt", "bbbtbbb", "bbbtbbb", "ddddddd"], map: { b: "#C8955A", d: CLAY_RIM, t: AMBER.m }, cls: "box" });
  },
  radio: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp(f, { x: 5, y: 5, rows: [".....kkkkkkkkkk.....", "...kkk........kkk...", "..kk............kk..", ".kk..............kk.", "ttk..............ktt", "ttk..............ktt", "ttk..............ktt", "ttk..............ktt"], map: { k: IRIS.d, t: IRIS.m } });
    f([7, 13, 1, 2], IRIS.d);
    f([8, 15, 2, 1], IRIS.d);
    stamp(f, { x: 9, y: 15, rows: [".k........k.", "..k......k..", "...k....k...", "...wwwwww...", "...wttttw...", "...wwwwww..."], map: { k: IRIS.d, w: WHITE, t } });
    stamp(f, { x: 23, y: 2, rows: ["a....", "a....", "dddd.", "dlld.", "dddd.", "dssd.", "dssd.", "dddd."], map: { a: STEEL.s, d: IRIS.d, s: IRIS.m, l: "#CFE9FF" }, cls: "it" });
    f([24, 5, 2, 1], "#CFE9FF", "ant");
    stamp(f, { x: 26, y: 0, rows: ["s...", ".s..", ".s.s", "s..s", "...s"], map: { s: IRIS.m }, cls: "sig" });
  },
  lead: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp(f, { x: 5, y: 3, rows: ["....wwwwwwwwwwww....", "..wwwwwwwwwwwwwwww..", ".wwwwwwwwwwwwwwwwww.", ".eeeeeeeeyyeeeeeeee.", "..nnnnnnnyynnnnnnn..", "..nnnnnnnnnnnnnnnn..", "kkkkkkkkkkkkkkkkkkkk"], map: { w: WHITE, e: EDGE$1, n: ORCHID.d, y: t, k: "#5E1A45" } });
    stamp(f, { x: 7, y: 15, rows: ["mmmmmmwwwwmmmmmm", "mmmmmmmwwmmmmmmm", "mmmmammmmmmammmm", "mmmmmmmmmmmmmmmm", "mmmmammmmmmammmm", "mmmmmmmmmmmmmmmm", "dddddddddddddddd"], map: { m: ORCHID.m, d: ORCHID.d, w: WHITE, a: AMBER.m } });
    stamp(f, { x: 21, y: 3, rows: [".....rr", "...wwrr", ".wwwwrr", "kwwwwrr", "kwwwwrr", ".wwwwrr", "...wwrr", ".....rr"], map: { r: ORCHID.d, w: WHITE, k: INK }, cls: "it" });
    stamp(f, { x: 28, y: 4, rows: ["s.", ".s", ".s", ".s", ".s", "s."], map: { s: ORCHID.m }, cls: "sig" });
  },
  plan: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp(f, { x: 5, y: 5, rows: ["......gggggggggg....", "....gggggggggggggg..", "...ggghggghggghgggg.", "..ggggggggggggggggg.", "dddddddddddddddd...."], map: { g: ORCHID.m, h: "#F2B3DE", d: ORCHID.d } });
    f([14, 4, 2, 1], t);
    stamp(f, { x: 7, y: 15, rows: ["dddd........dddd", "dddda......adddd", "ddddd......ddddd", "dddda......adddd", "dddddd....dddddd", "dddddd....dddddd", ".ddddd....ddddd."], map: { d: ORCHID.d, a: ORCHID.m } });
    stamp(f, { x: 21, y: 2, rows: ["bbbbbbbbb", "bwwwwwbwb", "bwbbbwbwb", "bwbbbwwwb", "bwwwwwbbb", "bbbbbbbwb", "bbwwwwwwb", "bbbbbbbbb"], map: { b: TIDE.d, w: "#CFE3FF" }, cls: "it" });
  },
  review: (f, t, look) => {
    crabBody(f, {}, look);
    stamp(f, { x: 4, y: 4, rows: ["......oooooooooo......", "....oowwgwwgwwgwoo....", "...owgwwwgwwwwgwwgo...", "..owwwwwwwwwwwwwwwwo..", "..ogwwwwwwwwwwwwwwgo..", ".owwwwwwwwwwwwwwwwwwo.", ".ogw..............wgo.", ".oww..............wwo.", ".ogw..............wgo.", ".ooo..............ooo."], map: { w: WHITE, g: "#D2D1C8", o: EDGE$1 } });
    stamp(f, { x: 7, y: 15, rows: ["mmmmmwwwwwwmmmmm", "mmmmmmwwwwmmmmmm", "mmmmmmwmmwmmmmmm", "mmmmmmwmmwmmmmmm", "mmmmmmmmmmmmmmmm", "mmmmmmmmmmmmmmmm", "dddddddddddddddd"], map: { m: FLARE.d, d: "#8A1626", w: WHITE } });
    f([27, 8, 1, 7], WOOD.m, "it");
    stamp(f, { x: 25, y: 5, rows: ["ddtdd", "ddtdd", "ddtdd"], map: { d: WOOD.d, t }, cls: "it" });
  },
  design: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp(f, { x: 5, y: 2, rows: [".........d..........", ".........d..........", ".....rrrrrrrr.......", "..rrrrrrrrrrrrrr....", ".rrrrhhrrrrrrrrrrr..", "rrrrrrrrrrrrrrrrrrr.", "rrrrrrrrrrrrrrrrrr..", "..dddddddddddddddd.."], map: { r: FLARE.m, h: "#F8B3BA", d: FLARE.d } });
    stamp(f, { x: 7, y: 15, rows: ["eeeeeeeeeeeeeeee", "ewwwwwwwwwwwwwwe", "ewwbbwwwwwwwwwwe", "ewwwwwwwwyywwwwe", "ewrrwwwwwwwwwwwe", "ewwwwwwwwwggwwwe", "eeeeeeeeeeeeeeee"], map: { e: EDGE$1, w: WHITE, b: TIDE.m, y: AMBER.m, r: FLARE.m, g: MOSS.m } });
    stamp(f, { x: 23, y: 0, rows: ["....tt.", "...ttt.", "...ss..", "...h...", "..hh...", "..h....", ".hh....", ".h.....", ".h.....", ".h....."], map: { t, s: STEEL.h, h: WOOD.m }, cls: "it" });
    stamp(f, { x: 0, y: 8, rows: [".pppp.", "pypprp", "pp..pp", "pbppgp", ".pppp."], map: { p: "#D9B382", y: AMBER.m, r: FLARE.m, b: TIDE.m, g: MOSS.m } });
  },
  guard: (f, t, look) => {
    crabBody(f, {}, look);
    stamp(f, { x: 6, y: 0, rows: ["........rrr.......", ".......rrrrr......", ".......rrrrrrr....", "....ssssrrrsss....", "..sshsssssssssss..", ".sshssssssssssssd.", ".sssssssssssssssd.", ".sssssssssssssssd.", ".sssssssssssssssd.", ".yyyyyyyyyyyyyyyy.", "ss..............sd", "ss..............sd", "ss..............sd", "s................d"], map: { ...STEEL, r: FLARE.m, y: AMBER.m } });
    stamp(f, { x: 7, y: 15, rows: ["ssssssssssssssss", "sshhsshhsshhsshh", "ssssssssssssssss", "hhsshhsshhsshhss", "ssssssssssssssss", "yyyyyyyttyyyyyyy", "dddddddddddddddd"], map: { ...STEEL, y: WOOD.d, t } });
    stamp(f, { x: 0, y: 10, rows: ["ddddddd", "dtttttd", "dtwwwtd", "dtwwwtd", "dttwttd", "dttwttd", ".dtttd.", "..dtd..", "...d..."], map: { d: STEEL.d, t: FLARE.m, w: WHITE }, cls: "sh" });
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
  stamp(f, { x: 7, y: 2, rows: [".......ww.......", "......wwww......", "....mmmmmmmm....", "..mmdmmdmmdmmd..", ".mmdmmdmmdmmdmm.", "mmdmmdmmdmmdmmdm", "mmmmmmmmmmmmmmmm", "cccccccccccccccc", "eeeeeeeeeeeeeeee"], map: { m: FLARE.m, d: FLARE.d, w: WHITE, c: WHITE, e: EDGE$1 } });
  stamp(f, { x: 7, y: 14, rows: [".ss..........ss.", ".ss..........ss.", "..ss........ss..", "...dddddddddd...", "...dlllttllld...", "dddddddddddddddd", "dddddddddddddddd", "llllllllllllllll"], map: { s: TIDE.d, d: TIDE.d, l: TIDE.m, t } });
  stamp(f, { x: 23, y: 4, rows: [".kkkk.", "ekkkke", "wwwwee", "wkkw.e", "wwwwee", "eeee.."], map: { k: "#6B3E1F", w: WHITE, e: EDGE$1 }, cls: "it" });
};
const COSTUMES = {
  fable: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    f([6, 8, 18, 14], "rgba(169,214,245,.28)");
    stamp(f, { x: 7, y: 17, rows: ["llllllwwwwllllll", "ddddddwttwdddddd"], map: { l: LAGOON.m, d: LAGOON.d, w: WHITE, t } });
    f([6, 7, 18, 1], "#E6E8EE");
    f([5, 8, 1, 14], "#E6E8EE");
    f([24, 8, 1, 14], "#E6E8EE");
    f([6, 22, 18, 1], "#C9CCD2");
    f([8, 9, 2, 1], "#fff");
    f([8, 10, 1, 2], "#fff");
    f([14, 4, 2, 3], "#C9CCD2");
    f([13, 2, 4, 2], LAGOON.m, "ant");
    stamp(f, { x: 24, y: 4, rows: ["..ll..", ".llll.", "aaaaaa", ".lddl.", "..dd.."], map: { l: LAGOON.m, d: LAGOON.d, a: AMBER.m }, cls: "it" });
    f([28, 0, 1, 3], AMBER.m, "star");
    f([27, 1, 3, 1], AMBER.m, "star");
  },
  heavy: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp(f, { x: 6, y: 3, rows: ["......bbbbbb......", "....bbcbbcbbbb....", "...bbbbbbbbbbbb...", "..bcbbcbbcbbcbbb..", ".bbbbbbbbbbbbbbbb.", "dddddddddddddddddd"], map: { b: LAGOON.m, c: LAGOON.d, d: LAGOON.d } });
    f([6, 9, 18, 1], t);
    stamp(f, { x: 7, y: 15, rows: ["dddddddddddddddd", "dmmmmmmmmmmmmmmd", "dmmmmmmmmmmmmmmd", ".dddddddddddddd."], map: { m: LAGOON.d, d: "#0B4A4D" } });
    stamp(f, { x: 22, y: 0, rows: [".aaaa.", "agggga", "agggga", "agggga", "agggga", ".aaaa."], map: { a: AMBER.m, g: "rgba(169,214,245,.75)" }, cls: "it" });
    f([24, 6, 2, 4], WOOD.d, "it");
    f([23, 1, 1, 2], "#fff", "gl");
  },
  careful: (f, t, look) => {
    crabBody(f, {}, look);
    stamp(f, { x: 6, y: 2, rows: ["......mmmmmm......", "....mmmmmllmmmm...", "...mmmmmllmmmmm...", "..mmmmmmllmmmmmmm.", "..mmmmmmmmmmmmmmm.", ".mmmmmmmmmmmmmmmmm", "dddddddddddddddddd", "dddddddddddddddddd"], map: { m: KILN.m, l: "#F6C2A6", d: KILN.d } });
    f([10, 6, 3, 2], t);
    stamp(f, { x: 7, y: 15, rows: ["mmmm........mmmm", "mmmm........mmmm", "wwww........wwww", "mmmm........mmmm", "mmmmm......mmmmm", "wwwww......wwwww", "ddddd......ddddd"], map: { m: KILN.d, w: WHITE, d: "#6E2C12" } });
    stamp(f, { x: 3, y: 7, rows: ["h..h", "hhhh", ".ss.", ".ss.", ".ss.", ".ss.", ".dd."], map: { h: STEEL.h, s: STEEL.s, d: STEEL.d }, cls: "it" });
  },
  medium: (f, t, look) => {
    crabBody(f, { front: -4, cls: "pan" }, look);
    stamp(f, { x: 6, y: 0, rows: ["........lll.......", ".......lllll......", ".wwwwgwwwwwwgwwwww", "wwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwww", "wwwwwgwwwwwggwwwww", ".wwwwgwwwwwggwwwww", ".bbbbbbbbbbbbbbbb.", ".eeeeeeeeeeeeeeee."], map: { w: WHITE, l: "#FBFAF6", g: "#D2D1C8", b: "#E4E2DA", e: EDGE$1 } });
    stamp(f, { x: 7, y: 15, rows: ["tttttttttttttttt", "ewwwwwttttwwwwwe", "ewwwwwwttwwwwwwe", "ewwkwwwwwwwwkwwe", "ewwwwwwwwwwwwwwe", "ewwkwwwwwwwwkwwe", "eeeeeeeeeeeeeeee"], map: { t, w: WHITE, e: EDGE$1, k: STEEL.d } });
    f([22, 8, 7, 2], "#4A4A48", "pan");
    f([22, 8, 7, 1], "#77777A", "pan");
    f([26, 10, 1, 1], "#4A4A48", "pan");
    f([24, 7, 3, 1], "#F5B731", "egg");
  },
  light: (f, t, look) => {
    crabBody(f, { front: -4 }, look);
    stamp(f, { x: 6, y: 4, rows: ["....rrrrrrrrrr....", "..rrrrrrwwrrrrrr..", ".rrrrrrrwwrrrrrrr.", ".rrrrrrrwwrrrrrrr.", ".rrrrrrrwwrrrrrrr.", ".dddddddddddddddd.", ".kkkkkkkkkkkkkkkkr"], map: { r: IRIS.m, w: WHITE, d: IRIS.d, k: INK } });
    f([7, 15, 2, 7], IRIS.m);
    f([21, 15, 2, 7], IRIS.m);
    stamp(f, { x: 11, y: 15, rows: ["eeeeeeee", "ewwwkwwe", "ewwkkwwe", "ewwwkwwe", "ewwwkwwe", "eeeeeeee"], map: { e: EDGE$1, w: WHITE, k: t } });
    f([25, 0, 1, 10], STEEL.s);
    stamp(f, { x: 26, y: 0, rows: ["wkwk", "kwkw", "wkwk", "kwkw"], map: { w: "#F8F6F1", k: INK }, cls: "flag" });
  },
  explore: (f, t, look) => {
    crabBody(f, {}, look);
    stamp(f, { x: 5, y: 3, rows: [".kk..............kk.", ".kkk....kkkk....kkk.", "..kkkkkkkwwkkkkkkk..", "..kkkkkkkkkkkkkkkk..", ".gggggggggggggggggg."], map: { k: LAGOON.d, w: WHITE, g: AMBER.m } });
    f([8, 10, 14, 1], INK);
    f([18, 11, 4, 3], INK);
    stamp(f, { x: 7, y: 15, rows: ["wwwwwwwwwwwwwwww", "llllllllllllllll", "wwwwwwwwwwwwwwww", "tttttttttttttttt", "tttttttttttttttt", "ttwwwwwwwwwwwwww", "tt.............."], map: { w: WHITE, l: LAGOON.m, t } });
    f([27, 5, 1, 9], STEEL.h, "it");
    f([28, 6, 1, 8], STEEL.d, "it");
    f([26, 14, 4, 1], AMBER.m, "it");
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
const SWEAT = TIDE.m;
const CRAB_SCALE$1 = 1.1;
const outfitOf = (costume) => COSTUMES[costume] ?? WORK_COSTUMES[costume] ?? everyday;
const ACCENT = { fable: LAGOON.d, heavy: AMBER.m, careful: AMBER.m, medium: "#D8433B", light: IRIS.d, explore: "#D8433B", other: AMBER.m };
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
  outfitOf(key)(f, opts.accent ?? ACCENT[key] ?? WORK_COLOR[key] ?? KILN.m, worn);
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
const STEP = 8;
const groundY = (x) => LAND.base + 3.4 * Math.sin(x / 61 + 1.3) + 1.8 * Math.sin(x / 23 + 0.4);
const hillY = (x) => LAND.base - 13 + 6 * Math.sin(x / 97 + 0.2) + 3 * Math.sin(x / 41 + 2);
const farY = (x) => LAND.base - 25 + 8 * Math.sin(x / 151 + 2.4) + 3 * Math.sin(x / 67 + 0.9);
const curve = (y, from, to, lift = 0) => {
  const xs = Array.from({ length: Math.max(1, Math.ceil((to - from) / STEP)) + 1 }, (_, i) => Math.min(to, from + i * STEP));
  return xs.map((x, i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${(y(x) + lift).toFixed(1)}`).join("");
};
const groundLine = (from, to, lift) => curve(groundY, from, to, lift);
const rnd = (i, salt) => {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const px = (cls, box) => `<rect class="${cls}" x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}"/>`;
const PINE = [[-1, -2, 2, 2], [-4, -5, 8, 3], [-3, -8, 6, 3], [-2, -11, 4, 3], [-1, -13, 2, 2]];
const PINE_STEP = 52;
const pines = (width) => {
  let out = "";
  for (let i = 0;24 + i * PINE_STEP < width - 12; i += 1) {
    if (rnd(i, 7) < 0.45)
      continue;
    const x = 24 + i * PINE_STEP + rnd(i, 8) * 24;
    const size = 0.7 + rnd(i, 9) * 0.45;
    out += `<g transform="translate(${x.toFixed(1)},${(hillY(x) + 1).toFixed(1)}) scale(${size.toFixed(2)})" shape-rendering="crispEdges">${PINE.map((box) => px("pine", box)).join("")}</g>`;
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

const DARK = {
  line: "rgba(255,255,255,.14)",
  lineStrong: "rgba(255,255,255,.24)",
  track: "rgba(255,255,255,.10)",
  hi: "rgba(255,255,255,.92)",
  mid: "rgba(255,255,255,.72)",
  lo: "rgba(255,255,255,.52)",
  on: "rgba(0,0,0,.72)"
};
const LIGHT = {
  line: "rgba(0,0,0,.14)",
  lineStrong: "rgba(0,0,0,.22)",
  track: "rgba(0,0,0,.08)",
  hi: "rgba(0,0,0,.90)",
  mid: "rgba(0,0,0,.68)",
  lo: "rgba(0,0,0,.56)",
  on: "#FFFFFF"
};
const HEX_RADIX = 16;
const TINT = 0.16;
const LINE = 0.36;
const alphaOf = (hex, alpha) => `rgba(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), HEX_RADIX)).join(",")},${alpha})`;
const tone = (fg) => ({ fg, tint: alphaOf(fg, TINT), line: alphaOf(fg, LINE) });
const ROLES = {
  run: { dark: tone("#B19CF3"), light: tone("#6243C4") },
  ok: { dark: tone("#6FC593"), light: tone("#1F6C42") },
  danger: { dark: tone("#F2727F"), light: tone("#B32336") },
  edit: { dark: tone("#E58A5F"), light: tone("#9C4423") },
  amber: { dark: tone("#E9B949"), light: tone("#7F5800") },
  tide: { dark: tone("#7FB6E8"), light: tone("#23629C") },
  plan: { dark: tone("#E07BC0"), light: tone("#A2317B") }
};
const ROLE_NAMES = Object.keys(ROLES);
function palette(isLight) {
  const mode = isLight ? "light" : "dark";
  const roles = Object.fromEntries(ROLE_NAMES.map((role) => [role, ROLES[role][mode]]));
  return { ...isLight ? LIGHT : DARK, ...roles };
}
function themeOf(value) {
  const name = typeof value === "string" ? value.toLowerCase() : "";
  if (name.includes("light"))
    return "light";
  return name.includes("dark") ? "dark" : "auto";
}
function vars(p) {
  const tones = ROLE_NAMES.map((role) => `--${role}:${p[role].fg};--${role}-t:${p[role].tint};--${role}-l:${p[role].line}`);
  return [
    `--line:${p.line};--line2:${p.lineStrong};--track:${p.track}`,
    `--hi:${p.hi};--mid:${p.mid};--lo:${p.lo};--on:${p.on}`,
    ...tones
  ].join(";");
}
const FONT = `-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif`;
const MONO_FONT = `ui-monospace,"SF Mono",Menlo,Consolas,monospace`;
const TYPE = [
  `text{font-family:${FONT};font-variant-numeric:tabular-nums}`,
  `.mono{font-family:${MONO_FONT}}`,
  ".headline{font-size:16px;font-weight:600}",
  ".title{font-size:13.5px;font-weight:600}",
  ".label{font-size:12px;font-weight:500}",
  ".micro{font-size:10.5px;font-weight:500}",
  ".hi{fill:var(--hi)}.mid{fill:var(--mid)}.lo{fill:var(--lo)}",
  ".f-edit{fill:var(--edit)}.f-ok{fill:var(--ok)}.f-danger{fill:var(--danger)}.f-run{fill:var(--run)}.f-amber{fill:var(--amber)}.f-tide{fill:var(--tide)}.f-plan{fill:var(--plan)}"
].join("");
const CALM = "@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}";
function svgStyle(extra = "") {
  const dark = vars(palette(false));
  const light = vars(palette(true));
  return `<style>svg{${dark}}svg.t-light{${light}}@media (prefers-color-scheme: light){svg.t-auto{${light}}}${TYPE}${extra}${CALM}</style>`;
}
function svgDoc(size, body, extraCss = "") {
  const { width, height, theme } = size;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="t-${theme}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${svgStyle(extraCss)}${body}</svg>`;
}

const PAD$1 = 12;
const EDGE = 22;
const GOAL_INSET = 12;
const GOAL_ROOM = 22;
const LIFT = 7;
const MIN_GAP = 13;
const CRAB_SCALE = 1.2;
const HELPER = { scale: 0.7, gap: 17, behind: 27, shown: 3 };
const WALK = { delay: 0.55, min: 1.1, max: 2.8, perPx: 1 / 180, stride: 0.3, samples: 8 };
const HOP_DELAY = 0.2;
const HOP_STAGGER = 0.12;
const RADIUS = 12;
const SCENE_CSS = '<style>.way{stroke:var(--mid)}.st circle[stroke="var(--line2)"]{stroke:var(--mid)}rect.flag{fill:var(--mid);opacity:1}</style>';
const SCHEME = "<style>:root{color-scheme:light dark}</style>";
function layOf(spec) {
  const n = spec.steps.length;
  const x0 = PAD$1 + EDGE;
  const goal = spec.width - PAD$1 - GOAL_INSET - (spec.scene?.end ?? 0);
  const x1 = Math.max(x0, goal - GOAL_ROOM);
  const at = (i) => n <= 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * i / (n - 1);
  const standX = spec.stand >= n ? goal - EDGE : at(spec.stand);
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
const standing = (lay, x, { scale, inner }) => `<g transform="translate(${f1(x - CRAB_GRID.w * scale / 2)},${f1(lay.y(x) + 1)}) scale(${scale})">${inner}</g>`;
function helpersSvg(spec, lay, o) {
  const { cues } = o;
  const after = cues.from === undefined ? HOP_DELAY : WALK.delay + o.walk;
  const shown = spec.helpers.slice(0, HELPER.shown);
  const isRoomLeft = lay.standX - HELPER.behind - shown.length * HELPER.gap > PAD$1;
  return shown.map((helper, k) => {
    const x = isRoomLeft ? lay.standX - HELPER.behind - k * HELPER.gap : lay.standX + HELPER.behind + k * HELPER.gap;
    const isNew = cues.from !== undefined || k >= shown.length - cues.arrived;
    const body = `<g class="wk">${crabSvg(helper.dress)}</g>`;
    const hop = `<g class="hop" style="animation-delay:${(after + k * HOP_STAGGER).toFixed(2)}s">${body}</g>`;
    return `<g class="st"><title>${xml(helper.task)}</title>${standing(lay, x, { scale: HELPER.scale, inner: isNew ? hop : body })}</g>`;
  }).join("");
}
function leadSvg(spec, lay, o) {
  const isReached = spec.stand >= spec.steps.length;
  const crab = crabSvg(spec.lead, isReached ? "happy" : "awake");
  const breath = spec.isLive && !isReached ? `<g class="br">${crab}</g>` : crab;
  const inner = o.cues.from === undefined ? breath : `<g class="walkin">${breath}</g>`;
  return standing(lay, lay.standX, { scale: CRAB_SCALE, inner });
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
  const fromX = cues.from === undefined ? lay.standX : cues.from >= spec.steps.length ? lay.goal - EDGE : lay.at(cues.from);
  const walk = Math.min(WALK.max, WALK.min + Math.abs(lay.standX - fromX) * WALK.perPx);
  const stones = lay.hasStones ? spec.steps.map((_, i) => stoneSvg(spec, i, { lay, cues })).join("") : "";
  const css = CSS + (cues.from === undefined ? "" : walkCss(lay, fromX, walk));
  const { scene } = spec;
  const land = scene === undefined ? landSvg(spec.width) : `<defs><clipPath id="win"><rect width="${spec.width}" height="${scene.height}" rx="${RADIUS}"/></clipPath></defs><g clip-path="url(#win)">${scene.back}${scene.front}</g>${SCENE_CSS}`;
  const body = SCHEME + land + pathSvg(spec, { lay, cues, walk }) + goalSvg(lay, spec.stand >= spec.steps.length) + stones + helpersSvg(spec, lay, { cues, walk }) + leadSvg(spec, lay, { cues, walk });
  return { source: svgDoc({ width: spec.width, height: lay.height, theme: spec.theme }, body, css), alt: spec.alt, width: spec.width, height: lay.height };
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
const colorOf = (tier) => TIER_COLOR[tier] ?? "#888780";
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
  return { costume: TRADE_COSTUME[a.trade] ?? a.trade, accent: tier === "other" ? undefined : colorOf(tier) };
};

const textOf = (value) => typeof value === "string" ? value : undefined;
function sourceOf(run) {
  const worker = run.outside?.worker;
  const look = typeof run.look === "number" ? run.look : undefined;
  return { id: run.id, look, model: textOf(run.model), outside: worker === "chatgpt" || worker === "gemini" || worker === "dimi" ? { worker } : undefined };
}
const dressedAs = (run) => ({ ...dressOf({ type: run.type, effort: textOf(run.effort), trade: textOf(run.trade) }), look: drawnLookOf(sourceOf(run)) });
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
  return { lead: main !== undefined && isAtWork ? dressedAs(main) : restingDress(familyOf(textOf(main?.model))), byKey };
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
const motion = { reset: () => heroCues.reset() };
const MARK_COLS = 3;
const MARK$1 = { w: 16, h: 20, cx: 8, cy: 10 };
const PAGE_PAD = 1;
const ROOM_STEPS = 12;
const PX_PER_COL = 8.5;
const SHORE_PX_PER_COL = 9;
const fitted = (source) => source.replace(/ width="\d+" height="\d+" viewBox/, ' width="100%" viewBox');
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
  const above = shown.start > 0 ? [{ key: "more-above", state: "done", isDone: true, more: words().earlierSteps(shown.start) }] : [];
  const below = shown.end < steps.length ? [{ key: "more-below", state: "next", isDone: false, more: words().moreSteps(steps.length - shown.end) }] : [];
  return [...above, ...rows, ...below];
}
function headOf(plan, tracks, isWaiting = false) {
  const say = words();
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
function metaOf(view) {
  const eta = etaOf(view.plan, view.tracks);
  const right = view.note !== "" ? view.note : eta === null ? "" : words().left(formatDuration(eta));
  const { steps } = view.plan;
  const done = steps.filter((step) => step.status === "completed").length;
  const isSeveral = steps.filter((step) => step.status === "in_progress").length > 1;
  const current = currentIndex(steps, view.tracks);
  const named = current >= 0 ? current : steps.findIndex((step) => step.status !== "completed");
  const isSaid = !isSeveral && named === done;
  const count = done > 0 && done < steps.length && !isSaid ? words().drawnCount(done, steps.length) : "";
  return [words().from(view.plan.source), count, right].filter(Boolean).join(" · ");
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
    return run === 1 ? words().tickedAtOnce : words().tickedTogether(run);
  }
  return track?.finishedAt ? words().doneAgo(formatDuration(Math.max(0, view.now - track.finishedAt))) : "";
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
  return o === undefined ? agent.description : `↗ ${words().outsideBadges[o.worker]}: ${o.task || agent.description}`;
}
function whoOf(helpers, isLive) {
  const say = words();
  if (helpers.length === 1)
    return [say.helperOn(helpers[0])];
  if (helpers.length > 1)
    return [say.helpersOn(helpers.length), ...helpers.map((task) => `•  ${task}`)];
  return isLive ? [say.claudeOn] : [];
}
function currentLines(ui, step, view) {
  const { Text } = ui;
  const say = words();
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
function wordsOf(ui, entry, view) {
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
  const source = svgDoc({ width: MARK$1.w, height: MARK$1.h, theme: view.theme }, dot);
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
  const said = [helpers.length === 0 ? "" : `${words().agentsDone(helpers.length)}: ${helpers.join(", ")}`, files].filter(Boolean).join(" · ");
  return said === "" ? null : h(Text, {
    key: "done-line",
    dimColor: true,
    maxLines: DONE_ROWS
  }, said);
}
function rowOf(ui, entry, view) {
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
  }, wordsOf(ui, entry, view), helpersLine(ui, entry, view)));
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
  const width = Math.round(Math.min(HERO_W.max, Math.max(HERO_W.min, (view.columns - 2 * PAGE_PAD) * (view.scene === undefined ? PX_PER_COL : SHORE_PX_PER_COL))));
  const helpers = current >= 0 ? helpersOf(view, current) : [];
  const done = steps.map((step) => step.status === "completed");
  const seen = { plan: `${view.plan.source}:${steps[0]?.key ?? ""}:${steps.length}`, stand, done, helpers: helpers.length };
  const { isLive } = view;
  const lead = (view.crew ?? NO_CREW).lead;
  const scene = view.scene?.(width, isLive);
  const sig = JSON.stringify([scene, width, view.theme, isLive, steps.map((step) => [step.title, step.status]), lead, helpers]);
  const say = words();
  const spec = { width, steps: steps.map((step, i) => ({ title: step.title, isDone: done[i] === true })), stand, isLive, lead, helpers, theme: view.theme, ...scene === undefined ? {} : { scene }, alt: headOf(view.plan, view.tracks, view.isWaiting), tip: (at, title) => `${say.stepTitle(at)}: ${title}` };
  const hero = heroSvg(spec, heroCues.cuesOf(sig, seen));
  return h(Svg, {
    key: "journey",
    source: scene === undefined ? hero.source : fitted(hero.source),
    alt: hero.alt,
    width: hero.width,
    height: hero.height,
    isInteractive: true
  });
}
function deskPlan(ui, view) {
  const { Box, Text } = ui;
  const entries = entriesOf(view);
  const meta = metaOf(view);
  return h(Box, {
    flexDirection: "column",
    paddingX: PAGE_PAD,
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
  }, headOf(view.plan, view.tracks, view.isWaiting)), meta !== "" && h(Text, {
    dimColor: true
  }, meta)), h(Box, {
    key: "path",
    flexDirection: "column",
    rowGap: 1
  }, entries.map((entry) => rowOf(ui, entry, view))));
}

const GLYPH_CELLS = 2;
const PAD = 1;
const BAR_MIN = 8;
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
function bar(ui, view) {
  const { Box, Text } = ui;
  const width = Math.max(BAR_MIN, view.columns - 2 * PAD - (view.eta === "" ? 0 : view.eta.length + 2));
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
function lookOf(step, context) {
  const elapsed = durationOf(context.track, context.now);
  const time = elapsed === null ? "" : formatDuration(elapsed);
  if (step.status === "completed")
    return { glyph: "✓", glyphColor: "success", isDim: true, isBold: false, right: isTickedUnseen(context.track) ? words().tickedAtOnce : time };
  if (step.status === "in_progress") {
    const right = context.isCurrent ? time : [checksText(step), time].filter(Boolean).join(" · ");
    const live = context.isLive ? "claude" : undefined;
    return { glyph: "◐", glyphColor: live, isDim: !context.isCurrent, isBold: context.isCurrent, right, rightColor: context.isCurrent ? live : undefined };
  }
  return { glyph: "○", isDim: false, isBold: false, right: checksText(step) };
}
function stepRow(ui, step, look) {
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
    step.checksTotal > 0 ? words().checks(step.checksDone, step.checksTotal) : "",
    filesText(track?.files ?? []),
    done > 0 ? words().agentsDone(done) : ""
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
    out.push(more(ui, "more-above", `✓ ${words().moreSteps(shown.start)}`));
  steps.slice(shown.start, shown.end).forEach((step, offset) => {
    const isCurrent = shown.start + offset === current;
    out.push(stepRow(ui, step, lookOf(step, { track: view.tracks[step.key], now: view.now, isCurrent, isLive })));
    if (isCurrent)
      out.push(...details(ui, lines));
  });
  if (shown.end < steps.length)
    out.push(more(ui, "more-below", `+${words().moreSteps(steps.length - shown.end)}`));
  return out;
}
function headline(plan) {
  const progress = progressOf(plan);
  return `Plan · ${words().headline(progress.done, progress.total)}`;
}
function emptyPane(ui) {
  const { Box, Text } = ui;
  return h(Box, {
    flexDirection: "column",
    paddingX: PAD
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
  }, words().emptyLead), h(Text, {
    dimColor: true
  }, ` · ${words().emptyHow}`))));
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
  }, words().emptyLead), h(Text, {
    dimColor: true
  }, words().emptyHow));
}
function desktopPane(ui, view, columns) {
  const plan = view.plan;
  if (plan === null || plan.steps.length === 0)
    return deskEmpty(ui);
  const state = stateOf({ ...view, plan });
  const isWaiting = state === "stale";
  const shown = { plan, tracks: view.tracks, now: view.now, theme: view.theme, outside: view.outside ?? {}, crew: view.crew, scene: view.scene, columns };
  return deskPlan(ui, { ...shown, note: isWaiting ? quietNote(view) : noteOf(view), isLive: state === "live", isWaiting });
}
function quietNote(view) {
  const touchedAt = view.touchedAt ?? -1;
  return touchedAt < 0 ? "" : words().quietSince(formatDuration(view.now - touchedAt));
}
function stateOf(view) {
  const isBusy = hasRunningAgent(view.tracks);
  if (view.touchedAt === null && !isBusy)
    return null;
  return planState(view.plan, { now: view.now, touchedAt: view.touchedAt ?? view.now, isBusy });
}
const isLiveView = (view) => stateOf(view) === "live";
function noteOf(view) {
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
    paddingX: PAD
  }, header(ui, headline(plan), [plan.source, noteOf(view)].filter(Boolean).join(" · ")), bar(ui, { percent: progressOf(plan).percent, columns: layout.columns, eta: eta === null || noteOf(view) !== "" ? "" : words().left(formatDuration(eta)) }), h(Text, null, " "), stepList(ui, { ...view, plan }, layout.rows));
}

const docAtom$1 = atom({ plugin: "plan-steps", key: "doc" }, null);
const tasksAtom$1 = atom({ plugin: "plan-steps", key: "tasks" }, []);
const tickAtom = atom({ plugin: "plan-steps", key: "tick" }, 0);
const tracksAtom$1 = atom({ plugin: "plan-steps", key: "tracks" }, {});
const PANE = "plan-steps";
const PANE_TITLE = "Plan";
const TICK_MS = 30000;
const WATCH_MS = 5000;
const BEAT_LOOKS = 6;
const DEFAULT_ROWS = 24;
const DEFAULT_COLUMNS = 48;
const HOME_ROWS = 1;
const MARK = { completed: "✓", in_progress: "▸", pending: "○" };
const pane = { ticker: null, theme: "auto", isWatched: false, watch: null };
const kept = paneKept();
const logOf = ($) => (text) => $.ui.log(`plan-steps: ${text}`, { to: "debug" });
async function goHome($) {
  try {
    await $.state.set({ plugin: "plan-steps", key: "home" }, { at: await $.clock.now() });
  } catch (error) {
    logOf($)(`home failed (${String(error)})`);
  }
}
async function reportShown($) {
  try {
    if ((await $.state.get({ plugin: "modz", key: "isOn" })).value !== true)
      return;
    await $.state.set({ plugin: "plan-steps", key: "shown" }, shownOf(HUB_PANE, await $.clock.now()));
  } catch (error) {
    logOf($)(`shown failed (${String(error)})`);
  }
}
async function refreshTheme($) {
  try {
    pane.theme = themeOf((await $.config.list()).find((row) => row.key === "theme")?.value);
  } catch (error) {
    logOf($)(`theme not readable (${error instanceof Error ? error.message : "unknown"})`);
  }
}
async function openPane($, focus = true) {
  kept.isHeld = true;
  await refreshTheme($);
  motion.reset();
  const opened = await $.ui.open(focus ? { id: PANE, title: PANE_TITLE, focus: true } : { id: PANE, title: PANE_TITLE });
  if (opened.isPlaced)
    await reportShown($);
  pane.ticker ??= $.clock.every(TICK_MS, () => void update($, tickAtom, (tick) => tick + 1));
  watchWhileOpen($);
}
async function askForPage($) {
  const drawn = (await $.state.get({ plugin: "modz", key: "drawn" })).value;
  if (!Array.isArray(drawn) || !drawn.includes(HUB_PANE))
    return openPane($);
  await $.state.set({ plugin: "plan-steps", key: "home" }, { pane: HUB_PANE, at: await $.clock.now() });
}
const keepNouns = ($) => ({
  isListed: async () => (await $.ui.panes()).some((up) => up.id === PANE),
  reopen: () => openPane($, false),
  redraw: () => $.ui.invalidate("ui.render"),
  soon: (work) => $.clock.after(0, work),
  note: {
    read: async () => $.store.get(noteKey(await $.session.id())),
    write: async (at) => {
      const key = noteKey(await $.session.id());
      return at === undefined ? $.store.delete(key) : $.store.set(key, at);
    }
  },
  now: () => $.clock.now(),
  log: logOf($)
});
async function startWatch($) {
  if (pane.isWatched)
    return;
  pane.isWatched = true;
  try {
    const entries = [];
    for (const key of await $.store.keys())
      if (key.startsWith(NOTE_PREFIX))
        entries.push([key, await $.store.get(key)]);
    for (const key of staleNotes(entries, { own: noteKey(await $.session.id()), now: await $.clock.now() }))
      await $.store.delete(key);
  } catch (error) {
    logOf($)(`could not drop old pane notes (${String(error)})`);
  }
  watchWhileOpen($);
}
function watchWhileOpen($) {
  if (!pane.isWatched || pane.watch !== null)
    return;
  let looks = 0;
  pane.watch = $.clock.every(WATCH_MS, () => void lookAtPane($, ++looks % BEAT_LOOKS === 0));
}
async function lookAtPane($, isBeat) {
  const nouns = keepNouns($);
  await watchPane(kept, nouns, isBeat);
  if (await nouns.isListed().catch(() => true))
    return;
  pane.watch?.cancel();
  pane.watch = null;
  pane.ticker?.cancel();
  pane.ticker = null;
  nouns.redraw();
}
function opening(on) {
  on("command.run", { command: "steps" }, async ($) => {
    await askForPage($);
    return {};
  });
  on("session.attach", async ($, e, next) => {
    const done = await next(e);
    if (e.surface !== "desktop")
      return done;
    await restorePane(kept, keepNouns($));
    await startWatch($);
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "modz", key: "open" }, async ($, e, next) => {
    const done = await next(e);
    if (isOpenFor(e.value, HUB_PANE))
      await openPane($);
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "modz", key: "stage" }, async ($, e, next) => {
    const done = await next(e);
    if (isOffStage(e.value, HUB_PANE))
      await $.ui.close({ id: PANE });
    return done;
  }).catch(($, e, next) => next(e));
  on("ui.close", { id: PANE }, ($, e, next) => {
    kept.isHeld = true;
    pane.ticker?.cancel();
    pane.ticker = null;
    return next(e);
  }).catch(($, e, next) => next(e));
}
async function drawnPane($, ui, o) {
  const [, tasks, doc, agents, tracks, now, hub] = await Promise.all([
    read($, tickAtom),
    read($, tasksAtom$1),
    read($, docAtom$1),
    $.state.get({ plugin: "savvy-progress", key: "agents" }),
    read($, tracksAtom$1),
    $.clock.now(),
    $.state.get({ plugin: "modz", key: "isOn" })
  ]);
  const view = { plan: resolvePlan(tasks, doc), tracks, now, theme: pane.theme, touchedAt: o.touchedAt, outside: outsideOfAgents(agents.value), crew: crewOfAgents(agents.value) };
  const isHubOn = hub.value === true;
  if (!isHubOn)
    return planPane(ui, view, o.room);
  const { Box } = ui;
  return h(Box, {
    flexDirection: "column"
  }, HomeButton(ui, () => void goHome($), PANE_TITLE), planPane(ui, view, { ...o.room, rows: o.room.rows - HOME_ROWS }));
}
async function plainOf($, ui) {
  const plan = await (async () => resolvePlan(await read($, tasksAtom$1), await read($, docAtom$1)))().catch(() => null);
  return plainPane(ui, { notice: words().paneFailed, lines: (plan?.steps ?? []).map((step) => `${MARK[step.status]} ${step.title}`) });
}
function wirePane(on, ctx) {
  opening(on);
  on("ui.render", { component: "Pane", requestId: PANE }, async ($, e) => {
    const ui = $.ui.resolve(e);
    const nouns = keepNouns($);
    reopenKeptTab(kept, nouns);
    const room = { columns: e.props.bodyColumns || DEFAULT_COLUMNS, rows: e.props.scroll?.bodyRows || e.viewport?.rows || DEFAULT_ROWS, surface: e.surface };
    return pinned(e, await drawSafely(kept, { draw: () => drawnPane($, ui, { room, touchedAt: ctx.touchedAt() }), plain: () => plainOf($, ui), log: nouns.log }));
  }).catch(async ($, e, next) => {
    const kind = next.error.kind;
    if (kind === "re-entry")
      return next(e);
    kept.needsDraw = true;
    return pinned(e, await plainOf($, $.ui.resolve(e)));
  });
}

const STATUS_TITLE_MAX = 36;
const STRONG = 2;
const WEAK = 1;
function statusText(plan, tracks) {
  if (plan === null || plan.steps.length === 0)
    return;
  const progress = progressOf(plan);
  const head = `plan ${progress.done}/${progress.total}`;
  if (progress.done === progress.total)
    return `${head} · ${words().allDone}`;
  const current = plan.steps[currentIndex(plan.steps, tracks)];
  return current === undefined ? head : `${head} · ${clip(current.title, STATUS_TITLE_MAX)}`;
}
function mayHoldPlan(path) {
  return isPlanPath(path) || isMarkdownPath(path);
}
function fileDoc(path, text) {
  const isNamed = isPlanPath(path);
  const parsed = parsePlan(text);
  if (parsed === null || !isNamed && !parsed.isStructured)
    return null;
  return { kind: "file", label: baseName(path), path, strength: isNamed ? STRONG : WEAK, steps: parsed.steps };
}
function approvedDoc(result) {
  const record = result;
  if (typeof record?.plan !== "string")
    return null;
  const parsed = parsePlan(record.plan);
  if (parsed === null)
    return null;
  const path = typeof record.filePath === "string" ? record.filePath : null;
  return { kind: "approved", label: words().approvedLabel, path, strength: STRONG, steps: parsed.steps };
}
function isReplacing(before, doc, isRead = false) {
  const isSamePath = before !== null && before.path !== null && before.path === doc.path;
  if (before === null || isSamePath)
    return true;
  return doc.strength >= before.strength && !(isRead && before.kind === "approved");
}

const STATUSES = ["pending", "in_progress", "completed"];
function statusOf(value) {
  return STATUSES.includes(value) ? value : null;
}
function fromTodos(todos) {
  if (!Array.isArray(todos))
    return [];
  return todos.flatMap((todo, index) => {
    const status = statusOf(todo.status);
    const subject = typeof todo.content === "string" ? todo.content.trim() : "";
    return status === null || subject === "" ? [] : [{ id: `todo-${index}`, subject, status }];
  });
}
function createTask(tasks, task) {
  return [...tasks.filter((one) => one.id !== task.id), { id: task.id, subject: task.subject.trim(), status: "pending" }];
}
function updateTask(tasks, patch) {
  const id = String(patch.taskId ?? "");
  if (patch.status === "deleted")
    return tasks.filter((task) => task.id !== id);
  const status = statusOf(patch.status);
  const subject = typeof patch.subject === "string" && patch.subject.trim() !== "" ? patch.subject.trim() : null;
  return tasks.map((task) => task.id === id ? { ...task, status: status ?? task.status, subject: subject ?? task.subject } : task);
}
function createdId(result, tasks) {
  const id = result?.task?.id;
  if (typeof id === "string" || typeof id === "number")
    return String(id);
  return String(tasks.length + 1);
}
function steps(value) {
  return new Set(Array.isArray(value) ? value.filter(Number.isInteger).map((n) => n - 1) : []);
}
function advanced(tasks) {
  const current = tasks.findIndex((task) => task.status === "in_progress");
  const next = tasks.findIndex((task, index) => index > current && task.status === "pending");
  return tasks.map((task, index) => {
    if (index === current)
      return { ...task, status: "completed" };
    return index === next ? { ...task, status: "in_progress" } : task;
  });
}
function fromDeskPlan(tasks, plan) {
  if (Array.isArray(plan.items))
    return fromTodos(plan.items);
  if (plan.advance === true)
    return advanced(tasks);
  const done = steps(plan.done);
  const start = Number.isInteger(plan.start) ? plan.start - 1 : -1;
  return tasks.map((task, index) => {
    if (done.has(index))
      return { ...task, status: "completed" };
    if (index === start)
      return { ...task, status: "in_progress" };
    return start !== -1 && task.status === "in_progress" ? { ...task, status: "pending" } : task;
  });
}
const isLastStepLeft = (tasks) => tasks.length > 0 && tasks.at(-1)?.status === "in_progress" && tasks.slice(0, -1).every((task) => task.status === "completed");
function finished(tasks) {
  return tasks.map((task) => ({ ...task, status: "completed" }));
}
function replayDesk(calls, opts) {
  return calls.reduce((tasks, call, index) => {
    if (!call.isWrapUp)
      return fromDeskPlan(tasks, call.plan);
    return opts.isTurnOver && index === calls.length - 1 ? finished(tasks) : tasks;
  }, []);
}

const DESK_PLAN = "mcp__ccd_turn__update_plan";
const DESK_WRAP_UP = "mcp__ccd_turn__wrap_up";
const RECENT_ROWS = 200;
const deskCallsOf = (messages, skipId) => messages.flatMap((message) => message.role === "assistant" ? message.toolUses ?? [] : []).filter((use) => (use.tool === DESK_PLAN || use.tool === DESK_WRAP_UP) && use.tool_use_id !== skipId && use.isError !== true).map((use) => ({ isWrapUp: use.tool === DESK_WRAP_UP, plan: use.input }));
function fromWholeList(calls) {
  const at = calls.findLastIndex((call) => !call.isWrapUp && Array.isArray(call.plan.items));
  return at === -1 ? null : calls.slice(at);
}
async function deskCalls($, skipId) {
  const recent = await $.session.messages({ last: RECENT_ROWS }).catch(() => null);
  const calls = recent === null || "deny" in recent ? null : fromWholeList(deskCallsOf(recent, skipId));
  if (calls !== null)
    return calls;
  const all = await $.session.messages();
  return "deny" in all ? [] : deskCallsOf(all, skipId);
}
async function deskTasks($, skipId, isTurnOver = false) {
  try {
    return replayDesk(await deskCalls($, skipId), { isTurnOver });
  } catch (error) {
    $.ui.log(`plan-steps: transcript not readable (${error instanceof Error ? error.message : "unknown"})`, { to: "debug" });
    return [];
  }
}

const docAtom = atom({ plugin: "plan-steps", key: "doc" }, null);
const tasksAtom = atom({ plugin: "plan-steps", key: "tasks" }, []);
const tracksAtom = atom({ plugin: "plan-steps", key: "tracks" }, {});
const EDIT_TOOLS = ["Edit", "Write", "MultiEdit", "NotebookEdit"];
const FILE_TOOLS = ["Read", ...EDIT_TOOLS];
const LIVE_AGENT = ["async_launched", "teammate_spawned"];
const hubRef = { plugin: "plan-steps", key: "hub" };
const flags = { cwd: "", isWrapUpPending: false, isDeskList: false, isStatusLine: false, isSettled: false, touchedAt: -1, quiet: null, status: null };
function showStatus($, text) {
  if (text === flags.status)
    return;
  flags.status = text;
  $.ui.status(text);
}
function isOk(ran) {
  return ran.deny === undefined && ran.isError !== true;
}
function relative(path) {
  return flags.cwd !== "" && path.startsWith(`${flags.cwd}/`) ? path.slice(flags.cwd.length + 1) : path;
}
async function currentPlan($) {
  return resolvePlan(await read($, tasksAtom), await read($, docAtom));
}
function currentStep(plan, tracks) {
  const step = plan.steps[currentIndex(plan.steps, tracks)];
  return step === undefined ? null : { title: step.title, startedAt: tracks[step.key]?.startedAt ?? null };
}
async function writeHub($, shown) {
  if (isShowing((await $.state.get(hubRef)).value, shown))
    return;
  const card = { pane: HUB_PANE, ...shown, at: await $.clock.now() };
  await $.state.set(hubRef, card);
}
async function sync($) {
  const plan = await currentPlan($);
  const now = await $.clock.now();
  const tracks = await update($, tracksAtom, (before) => plan === null ? before : observe(before, plan.steps, now));
  const progress = plan === null ? null : progressOf(plan);
  const state = planState(plan, { now, touchedAt: flags.touchedAt, isBusy: hasRunningAgent(tracks) });
  if (progress === null || progress.done < progress.total)
    flags.isSettled = false;
  showStatus($, !flags.isStatusLine || flags.isSettled || !isShown(state) ? undefined : statusText(plan, tracks));
  await writeHub($, hubOf(progress, state, plan === null ? null : currentStep(plan, tracks)));
}
async function touch($) {
  flags.touchedAt = await $.clock.now();
  flags.quiet?.cancel();
  flags.quiet = $.clock.after(STALE_MS, () => void sync($));
}
async function setTasks($, change) {
  const before = await read($, tasksAtom);
  const after = await update($, tasksAtom, change);
  if (isNewList(before, after))
    await update($, tracksAtom, freshTracks);
  resetNudge();
  await touch($);
  await sync($);
}
async function offerDoc($, doc, isRead = false) {
  if (doc === null || !isReplacing(await read($, docAtom), doc, isRead))
    return;
  await update($, docAtom, () => doc);
  resetNudge();
  await touch($);
  await sync($);
}
async function onCurrent($, change) {
  const plan = await currentPlan($);
  if (plan === null)
    return;
  let isMoved = false;
  await update($, tracksAtom, (tracks) => {
    const step = plan.steps[currentIndex(plan.steps, tracks)];
    const track = step === undefined ? undefined : tracks[step.key];
    if (step === undefined || track === undefined)
      return tracks;
    isMoved = true;
    return { ...tracks, [step.key]: change(track) };
  });
  if (isMoved)
    await revive($);
}
async function revive($) {
  const wasStale = await $.clock.now() - flags.touchedAt >= STALE_MS;
  await touch($);
  if (wasStale)
    await sync($);
}
async function afterFile($, call) {
  const path = call.file_path ?? call.notebook_path;
  if (typeof path !== "string")
    return;
  if (EDIT_TOOLS.includes(call.tool))
    await onCurrent($, (track) => addFile(track, relative(path)));
  const isHelperRead = call.agentId !== undefined && !EDIT_TOOLS.includes(call.tool);
  if (isHelperRead || !mayHoldPlan(path))
    return;
  try {
    await offerDoc($, fileDoc(path, await $.fs.read(path)), !EDIT_TOOLS.includes(call.tool));
  } catch (error) {
    $.ui.log(`plan-steps: could not read ${baseName(path)} (${error instanceof Error ? error.message : "unknown"})`, { to: "debug" });
  }
}
async function afterTasks($, call, ran) {
  const isMainLoop = call.agentId === undefined;
  if (call.tool === "TodoWrite" && isMainLoop) {
    flags.isDeskList = false;
    await setTasks($, () => fromTodos(call.todos));
  }
  if (call.tool === DESK_PLAN && isMainLoop) {
    flags.isDeskList = true;
    const before = await deskTasks($, call.tool_use_id);
    await setTasks($, (tasks) => fromDeskPlan(before.length > 0 ? before : tasks, call));
  }
  if (call.tool === DESK_WRAP_UP && isMainLoop)
    flags.isWrapUpPending = true;
  if (call.tool === "TaskCreate") {
    const subject = String(call.subject ?? "");
    await setTasks($, (tasks) => createTask(withoutRestored(tasks), { id: createdId(ran.result, withoutRestored(tasks)), subject }));
  }
  if (call.tool === "TaskUpdate")
    await setTasks($, (tasks) => updateTask(tasks, { taskId: call.taskId, subject: call.subject, status: call.status }));
}
async function startAgent($, call) {
  const description = String(call.description ?? call.subagent_type ?? words().subagent);
  await onCurrent($, (track) => addAgent(track, { key: call.tool_use_id, description, isRunning: true, agentId: null }));
}
async function endAgent($, call, ran) {
  const record = ran.result;
  const id = record?.agentId ?? record?.agent_id;
  const isLive = isOk(ran) && LIVE_AGENT.includes(String(record?.status));
  const patch = { isRunning: isLive, agentId: typeof id === "string" ? id : null };
  await update($, tracksAtom, (tracks) => settleAgents(tracks, (agent) => agent.key === call.tool_use_id, patch));
}
async function onToolCall($, call, run) {
  if (call.tool === "Agent")
    await startAgent($, call);
  await noteCall($, call);
  const ran = await run();
  if (call.tool === "Agent")
    await endAgent($, call, ran);
  if (!isOk(ran))
    return ran;
  if (FILE_TOOLS.includes(call.tool))
    await afterFile($, call);
  else if (call.tool === "ExitPlanMode")
    await offerDoc($, approvedDoc(ran.result));
  else
    await afterTasks($, call, ran);
  return ran;
}
async function reset($) {
  await update($, docAtom, () => null);
  await update($, tasksAtom, () => []);
  await update($, tracksAtom, () => ({}));
  flags.isSettled = false;
  flags.quiet?.cancel();
  flags.quiet = null;
  showStatus($, undefined);
  await writeHub($, hubOf(null, "none"));
}
function lifecycle(on) {
  on("session.start", async ($, e, next) => {
    setLang(await $.env.get("MODZ_LANG").catch(() => {
      return;
    }));
    flags.cwd = e.cwd.replace(/\/$/, "");
    flags.status = null;
    if ((await read($, tasksAtom)).length === 0 && await $.session.turns().catch(() => 0) > 0) {
      const rebuilt = await deskTasks($, undefined, true);
      if (rebuilt.length > 0)
        await update($, tasksAtom, () => rebuilt);
    }
    const plan = await currentPlan($);
    const state = planState(plan, { now: await $.clock.now(), touchedAt: flags.touchedAt });
    await writeHub($, hubOf(plan === null ? null : progressOf(plan), state, plan === null ? null : currentStep(plan, await read($, tracksAtom))));
    try {
      await $.command.register({ name: "steps", description: words().command });
    } catch {
      $.ui.log("plan-steps: could not register /steps", { to: "debug" });
    }
    return next(e);
  });
  on("session.end", async ($, e, next) => {
    if (e.reason === "clear" || e.reason === "resume")
      await reset($);
    if (e.reason !== "clear")
      await leavePlan($, e.sessionId);
    return next(e);
  }).catch(($, e, next) => next(e));
}
function tracking(on) {
  on("tool.call", ($, e, next) => onToolCall($, e, () => next(e))).catch(($, e, next) => next(e));
  on("turn.complete", async ($, e, next) => {
    const agentId = e.agentId;
    if (agentId !== undefined) {
      await update($, tracksAtom, (tracks) => settleAgents(tracks, (agent) => agent.agentId === agentId, { isRunning: false }));
    }
    const isWrapped = agentId === undefined && flags.isWrapUpPending;
    if (agentId === undefined)
      flags.isWrapUpPending = false;
    const tasks = await read($, tasksAtom);
    const isLastLeft = flags.isDeskList && isLastStepLeft(tasks);
    if ((isWrapped || isLastLeft) && agentId === undefined && e.reason === "answer" && tasks.length > 0)
      await setTasks($, finished);
    return next(e);
  }).catch(($, e, next) => next(e));
  on("prompt.submit", async ($, e, next) => {
    flags.isWrapUpPending = false;
    flags.isSettled = (await currentPlan($))?.steps.every((step) => step.status === "completed") ?? false;
    if (flags.isSettled)
      await sync($);
    return next(e);
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "plan-steps", key: "carried" }, async ($, e, next) => {
    const done = await next(e);
    if (e.value !== null)
      await sync($);
    return done;
  }).catch(($, e, next) => next(e));
}
const register = (on, options) => {
  flags.isStatusLine = options.statusLine === true;
  lifecycle(on);
  tracking(on);
  wireCarry(on);
  wireFinish(on, { touchedAt: () => flags.touchedAt, isStrict: options.holdFinish === true });
  wirePane(on, { touchedAt: () => flags.touchedAt });
  wireNudge(on);
};

export { register };

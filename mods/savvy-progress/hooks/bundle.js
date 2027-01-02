// Built by `bin/modz build` from the files beside it. Never edited by hand.
import { atom, read, update } from 'claude-code';

let current$1 = "en";
const langOf$2 = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang$2(value) {
  current$1 = langOf$2(value);
  return current$1;
}
const pick = (table) => table[current$1];

let current = "en";
const langOf$1 = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang$1(value) {
  current = langOf$1(value);
  return current;
}
const upper = (text) => text.toLocaleUpperCase(current);

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const BRAND = { chatgpt: "ChatGPT", gemini: "Gemini", dimi: "Dimi" };
const STATES$5 = [
  ["running", "working"],
  ["waiting", "waiting"],
  ["quiet", "quiet"],
  ["done", "done"],
  ["failed", "failed"],
  ["stopped", "stopped"],
  ["ended", "ended with no result known"]
];
const crewSay$2 = (c) => {
  const parts = STATES$5.filter(([key]) => (c[key] ?? 0) > 0);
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
  fileEdits: (n) => plural(n, "change", "changes"),
  fileReads: (n) => plural(n, "read", "reads"),
  fileGone: (path) => `${path} is no longer there`,
  fileNotOpened: (path) => `Could not open ${path}`,
  moreFiles: (n) => `+${plural(n, "more file", "more files")}`,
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
  tools: (n) => plural(n, "step", "steps"),
  errors: (n) => `${n} failed`,
  crew: (n) => plural(n, "helper agent", "helper agents"),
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
  stripPlanDone: (total) => `all ${plural(total, "step", "steps")} done`,
  stripPlanAt: (at, total) => `Step ${at} of ${total}`,
  stripWeek: "weekly allowance",
  stripFive: "5-hour allowance",
  stripPace: { label: "At this pace", ends: (allowance, when) => `${allowance} runs out around ${when}`, full: (allowance) => `${allowance} used up`, lasts: (allowance) => `the ${allowance} lasts until it resets` },
  stripUsed: (n) => `${n}% used`,
  andMore: (first, n) => `${first} and ${plural(n, "more task", "more tasks")}`,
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
        crew: (working, ended) => [working > 0 ? plural(working, "sub-agent working", "sub-agents working") : "", ended > 0 ? `${working > 0 ? ended : plural(ended, "sub-agent", "sub-agents")} done` : ""].filter(Boolean).join(", "),
        moreHelpers: (n) => `and ${plural(n, "more sub-agent", "more sub-agents")} (in the Agents panel)`,
        steps: (n) => plural(n, "step", "steps"),
        openLog: "Open the step log ›",
        recent: "Dimi's latest jobs"
      }
    }
  },
  crab: {
    moods: { sleeping: "napping", working: "working", happy: "happy", worried: "worried" }
  }
};

const STATES$4 = [
  ["running", "работает", "работают"],
  ["waiting", "ждёт", "ждут"],
  ["quiet", "молчит", "молчат"],
  ["done", "закончил", "закончили"],
  ["failed", "не справился", "не справились"],
  ["stopped", "остановлен", "остановлены"],
  ["ended", "закрыт без итога", "закрыты без итога"]
];
const crewSay$1 = (c) => {
  const parts = STATES$4.filter(([key]) => (c[key] ?? 0) > 0);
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
const BACK$1 = "aıou";
const lastVowel = (lower) => [...lower].reverse().find((ch) => VOWELS.includes(ch)) ?? "i";
const suffixed = (name, pick) => {
  const lower = name.toLocaleLowerCase("tr");
  const buffer = VOWELS.includes(lower.at(-1) ?? "") ? "y" : "";
  return `${name}'${buffer}${pick(lastVowel(lower))}`;
};
const SAID_ACCUSATIVE = { ChatGPT: "ChatGPT'yi" };
const accusative = (name) => SAID_ACCUSATIVE[name] ?? suffixed(name, (vowel) => HARMONY[vowel] ?? "i");
const dative = (name) => suffixed(name, (vowel) => BACK$1.includes(vowel) ? "a" : "e");
const ONES = ["", "i", "si", "ü", "ü", "i", "sı", "si", "i", "u"];
const TENS = ["", "u", "si", "u", "ı", "si", "ı", "i", "i", "ı"];
const HUNDRED = 100;
const TEN = 10;
const ofThem = (n) => {
  const suffix = n % TEN ? ONES[n % TEN] : n % HUNDRED ? TENS[Math.floor(n % HUNDRED / TEN)] : "ü";
  return `${n}'${suffix}`;
};
const TO = { chatgpt: "ChatGPT'ye", gemini: "Gemini'ye", dimi: "Dimi'ye" };
const STATES$3 = [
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
  const parts = STATES$3.filter(([key]) => (c[key] ?? 0) > 0);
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
let lang = "en";
const t = () => STRINGS[lang];
const currentLang = () => lang;
const tradeWord = (a) => a.trade === undefined ? "" : t().trades[a.trade];
const jobWord = (a) => a.trade === "cook" ? "" : tradeWord(a);
const setLang = (next) => {
  lang = next;
  setLang$1(next);
  setLang$2(next);
};
const plainLang = () => lang === "tr" ? "tr" : "en";
const langOf = (value) => {
  if (typeof value !== "string" || !value.trim())
    return null;
  if (/^(tr|turk|türk)/i.test(value.trim()))
    return "tr";
  if (/^(ru|russian|рус)/i.test(value.trim()))
    return "ru";
  return "en";
};
const isLang = (v) => v === "tr" || v === "en" || v === "ru";

const DRIVE$1 = /^[A-Za-z]:(?=[\\/]|$)/;
const UNC = /^\\\\[^\\/]+[\\/]/;
const BASH_DRIVE = /^\/([A-Za-z])(?=\/|$)/;
const isWindowsPath = (path) => DRIVE$1.test(path) || UNC.test(path);
const slashed = (path) => isWindowsPath(path) ? path.replace(/\\/g, "/") : path;
const isRootedPath = (path) => path.startsWith("/") || isWindowsPath(path);
const fromBash = (path, cwd) => isWindowsPath(cwd) ? path.replace(BASH_DRIVE, (_, drive) => `${drive.toUpperCase()}:`) : path;
const baseName$2 = (path) => slashed(path).split("/").filter((part) => part !== "").at(-1) ?? path;
function absoluteOf(path, cwd) {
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
function isInside$1(path, dir) {
  const [inner, outer] = [samePathKey(path), samePathKey(dir)];
  return outer !== "" && (inner === outer || inner.startsWith(outer === "/" ? "/" : `${outer}/`));
}
const homeFrom = async (get) => await get("HOME") || await get("USERPROFILE") || "";
const fileUrl = (path) => {
  const own = slashed(path);
  if (own.startsWith("//"))
    return `file:${own}`;
  return own.startsWith("/") ? `file://${own}` : `file:///${own}`;
};

const TARGET_MAX = 40;
const KILO = 1000;
const MEGA = 1e6;
const COST_WIDE = 10;
const SECOND$5 = 1000;
const MINUTE_S = 60;
const HOUR_S = 3600;
const clip$2 = (s, max) => s.length > max ? s.slice(0, Math.max(1, max - 1)) + "…" : s;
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
  const s = Math.max(0, Math.round(ms / SECOND$5));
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
const toolName = (tool) => tool.startsWith("mcp__") ? tool.split("__").at(-1) || tool : tool;
const lastSegments = (path) => slashed(path).split("/").filter(Boolean).slice(-2).join("/");
const TARGET_KEYS = ["command", "pattern", "query", "description", "subject", "skill", "prompt"];
const DETAIL_MAX = 160;
const PATH_DEPTH = 3;
const aimOf$1 = (input) => {
  const str = (key) => typeof input[key] === "string" ? String(input[key]).trim() : "";
  const key = TARGET_KEYS.find((k) => str(k));
  return {
    path: str("file_path") || str("notebook_path") || str("path"),
    url: str("url"),
    text: key ? str(key).split(`
`)[0] ?? "" : ""
  };
};
function toolTarget(input) {
  const aim = aimOf$1(input);
  if (aim.path)
    return clip$2(lastSegments(aim.path), TARGET_MAX);
  if (aim.url)
    return clip$2(/^[a-z]+:\/\/([^/?#]+)/i.exec(aim.url)?.[1] ?? aim.url, TARGET_MAX);
  return clip$2(aim.text, TARGET_MAX);
}
const toolDetail = (input) => {
  const aim = aimOf$1(input);
  return clip$2(aim.path || aim.url || aim.text, DETAIL_MAX);
};
const shortPath = (path, depth = PATH_DEPTH) => {
  const parts = slashed(path).split("/").filter(Boolean);
  const tail = parts.slice(-depth).join("/");
  return parts.length > depth ? `…/${tail}` : path;
};

const DESCRIPTION_MAX = 160;
const DEFAULT_TYPE = "general-purpose";
const TASK_TITLE_MAX = 40;
const BUILTIN_TYPES = [
  { name: DEFAULT_TYPE, description: "Research, search and multi-step work", source: "built-in" },
  { name: "Explore", description: "Fast, read-only code search", source: "built-in" },
  { name: "Plan", description: "Drafts an implementation plan", source: "built-in" }
];
const blankDraft = () => ({ isOpen: false, type: DEFAULT_TYPE });
function parseAgentFile(text, source) {
  const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!front)
    return null;
  const field = (key) => new RegExp(`^${key}:\\s*(.+)$`, "m").exec(front[1] ?? "")?.[1]?.trim().replace(/^["']|["']$/g, "");
  const name = field("name");
  if (!name)
    return null;
  return { name, description: clip$2(field("description") ?? "", DESCRIPTION_MAX), source };
}
function mergeTypes(current, found) {
  const fresh = found.filter((type, i) => !current.some((c) => c.name === type.name) && found.findIndex((f) => f.name === type.name) === i);
  return fresh.length ? [...current, ...fresh] : current;
}
const chosenOf = (types, draft) => types.find((type) => type.name === draft?.type) ?? types[0];
const describe = (type) => t().builtins[type.name] ?? (type.description || t().noDescription);
const sourceWord = (source) => t().sources[source] ?? source;
const offered = (e) => ({
  name: e.agent,
  description: clip$2(e.description.split(`
`)[0] ?? "", DESCRIPTION_MAX),
  source: e.source
});

const INK$1 = "#1F1E1D";
const stamp$1 = (f, { x, y, rows, map, cls }) => rows.forEach((row, dy) => {
  for (const run of row.matchAll(/(.)\1*/g)) {
    const c = map[run[0][0] ?? ""];
    if (c)
      f([x + (run.index ?? 0), y + dy, run[0].length, 1], c, cls);
  }
});
const TIDE$2 = { m: "#7FB6E8", d: "#23629C" };
const KILN$1 = { m: "#E58A5F", d: "#9C4423" };
const IRIS$1 = { m: "#B19CF3", d: "#6243C4" };
const LAGOON$1 = { m: "#5CC8C2", d: "#10696E" };
const MOSS$1 = { m: "#6FC593", d: "#1F6C42" };
const ORCHID$1 = { m: "#E07BC0", d: "#A2317B" };
const AMBER = { m: "#E9B949", d: "#7F5800" };
const FLARE$2 = { m: "#F2727F", d: "#B32336" };
const WHITE = "#F4F3EE";
const EDGE$3 = "#B4B2A6";
const STEEL = { s: "#9AA1AB", h: "#D5DAE0", d: "#6E757F" };
const WOOD$1 = { m: "#B07A45", d: "#6E4421" };
const eyesOf = (f, kind) => {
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
const crabBody = (f, arm, look) => {
  if (look.kind !== undefined)
    return creature(f, arm, { ...look, kind: look.kind });
  const c = look.shell;
  f([7, 10, 16, 12], c);
  f([3, 14, 4, 4], c);
  f([23, 14 + (arm.front ?? 0), 4, 4], c, arm.cls);
  const face = arm.face ?? look.face;
  if (face)
    face.forEach((box) => f(box, INK$1));
  else
    eyesOf(f, look.eyes);
  f([7, 22, 2, 4], c, "la");
  f([17, 22, 2, 4], c, "la");
  f([11, 22, 2, 4], c, "lb");
  f([21, 22, 2, 4], c, "lb");
};

const FAMILIES$2 = ["fable", "mythos", "opus", "sonnet", "haiku"];
const familyOf = (model) => FAMILIES$2.find((family) => (model ?? "").toLowerCase().includes(family));
const CELL$1 = { fable: 2, mythos: 2, opus: 1.5, sonnet: 1.5, haiku: 1 };
const PLAIN = 1.5;
const LEAD_SIZE = 2;
const sizeOf$3 = (who) => {
  const family = familyOf(who.model);
  return family === undefined ? PLAIN : CELL$1[family];
};
const toned$1 = (hex, amount) => {
  const to = amount > 0 ? 255 : 0;
  const part = (at) => {
    const value = Number.parseInt(hex.slice(at, at + 2), 16);
    return Math.round(value + (to - value) * Math.abs(amount)).toString(16).padStart(2, "0");
  };
  return /^#[0-9a-f]{6}$/i.test(hex) ? `#${part(1)}${part(3)}${part(5)}` : hex;
};
const tonesOf = (shell) => ({ c: shell, hi: toned$1(shell, 0.24), lo: toned$1(shell, -0.26) });
function core(f, { c, hi, lo }) {
  f([8, 10, 14, 1], hi);
  f([7, 11, 16, 10], c);
  f([8, 21, 14, 1], lo);
}
function eyes(f, at) {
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
function legs(f, c) {
  const pairs = [[7, "la"], [17, "la"], [11, "lb"], [21, "lb"]];
  for (const [x, cls] of pairs)
    f([x, 22, 2, 4], c, cls);
}
function holding(f, arm, rows, map) {
  stamp$1(f, { x: 23, y: 12 + (arm.front ?? 0), rows, map, ...arm.cls === undefined ? {} : { cls: arm.cls } });
}
const PINCER = ["h.hh..", "c..cc.", "c..cc.", "ccccc.", ".cccc.", "..cccc", "..cccc"];
const HOLDER = ["..h.h", "..c.c", ".cccc", "cccc.", "cccc."];
const BACK = "bk";
const BODIES = {
  fable: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo };
    stamp$1(f, { x: 1, y: 10, rows: PINCER, map, cls: BACK });
    holding(f, arm, HOLDER, map);
    core(f, tones);
    legs(f, tones.c);
  },
  mythos: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, a: AMBER.m };
    stamp$1(f, { x: 0, y: 5, rows: [".....aa", "....aac", "......c", "...aacc", "..aaacc", ".....cc", "..aaacc", ".aaaacc", ".....cc"], map, cls: BACK });
    stamp$1(f, { x: 0, y: 14, rows: ["a......", "aa.....", "cc.....", "cc.....", "ccc....", ".cccccc", "..lllll"], map, cls: BACK });
    holding(f, arm, [".....", "...h.", ".cccc", "cccc.", ".cc.."], map);
    core(f, tones);
    legs(f, tones.c);
  },
  opus: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, k: toned$1(tones.c, -0.6) };
    stamp$1(f, { x: 0, y: 15, rows: ["c......", "cc.....", "cchkhkh", "ccckckc", "ccckckc", "ccckckc", "cc.....", "c......"], map, cls: BACK });
    stamp$1(f, { x: 0, y: 3, rows: ["c......", ".c.....", "..c....", "c..c...", ".c..c..", "..c..c.", "...c.c."], map, cls: BACK });
    stamp$1(f, { x: 0, y: 8, rows: [".hh.h..", "ccc.cc.", "ccc.cc.", "cccccc.", ".ccccc.", "...ccc."], map, cls: BACK });
    holding(f, arm, HOLDER, map);
    core(f, tones);
    legs(f, tones.c);
  },
  sonnet: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, s: "#EBD9B4", t: "#F6EAD0", b: WOOD$1.m, d: "#CDB78C" };
    const shell = ["..tttt..", ".ssssss.", "ssbbbbss", "sbssssbs", "sbsbbsbs", "sbsbssbs", "sbsbbbbs", "sbssssss", "ssbbbbbs", ".ssssss.", "..dddd.."];
    stamp$1(f, { x: 0, y: 7, rows: shell, map, cls: BACK });
    stamp$1(f, { x: 3, y: 18, rows: ["ccc.", "ccc.", ".cc."], map, cls: BACK });
    holding(f, arm, [".....", "..hh.", "cccc.", "cccc.", ".cc.."], map);
    core(f, tones);
    legs(f, tones.c);
  },
  haiku: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, w: WHITE };
    stamp$1(f, { x: 0, y: 5, rows: ["www....", "www....", ".ww....", ".ccl...", "..ccc..", "...clc.", "....ccc", "....ccc", ".....cc", "......c"], map, cls: BACK });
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

const SHELLS$2 = ["#D97757", "#4FA3C7", "#6BB26F", "#B07CC6", "#E07A9A", "#7C93B8", "#4DB6A0", "#B8977A"];
const EYES$2 = ["dot", "tall", "wide", "wink"];
const NAMES = ["Pip", "Mako", "Nori", "Kiko", "Kelp", "Fenn", "Coral", "Rio", "Zuzu", "Moss", "Dune", "Juno", "Otto", "Lumi", "Skip", "Nemo"];
const CLAY = SHELLS$2[0] ?? "#D97757";
const OUTSIDE_SHELL = { chatgpt: "#10A37F", gemini: "#5B8DEF", dimi: "#D8A31A" };
const hashOf = (id) => [...id].reduce((sum, ch) => sum * 31 + ch.charCodeAt(0) >>> 0, 7);
const nameAt = (slot) => {
  const name = NAMES[slot % NAMES.length] ?? "Pip";
  const round = Math.floor(slot / NAMES.length) + 1;
  return round === 1 ? name : `${name} ${round}`;
};
const lookAt = (slot) => ({
  shell: SHELLS$2[slot % SHELLS$2.length] ?? CLAY,
  eyes: EYES$2[Math.floor(slot / SHELLS$2.length) % EYES$2.length] ?? "dot",
  name: nameAt(slot)
});
const drawnLookOf = (a) => {
  const slot = lookAt(a.look ?? hashOf(a.id) % NAMES.length);
  const kind = a.outside ? undefined : familyOf(a.model);
  const look = kind === undefined ? slot : { ...slot, kind };
  return a.outside ? { ...look, shell: OUTSIDE_SHELL[a.outside.worker] } : look;
};

const lookOf$2 = (a) => {
  const look = drawnLookOf(a);
  if (a.outside)
    return { ...look, name: `${t().outside.badges[a.outside.worker]} · ${look.name}` };
  return a.isMain === true ? { ...look, name: t().mainName } : look;
};
const nextLook = (list) => list.reduce((top, a) => Math.max(top, (a.look ?? -1) + 1), 0);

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

const QUIET_MS$1 = 2 * 60000;
const ENGINE_ENDED = ["completed", "failed", "killed"];
const PAUSED = ["waiting", "idle"];
const AGENT_CALLS = ["Agent", "Task"];
const HELD_MAX_MS = 30 * 60000;
const MISS_POLLS = 3;
const FINAL = ["stopped", "done", "failed", "ended"];
const OPEN = ["working", "waiting", "silent"];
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
  return child === undefined ? undefined : lookOf$2(child).name;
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
const isInFlight = (a, at) => (a.stepAt !== undefined || (a.history ?? []).some((e) => e.endAt === undefined)) && !isStaleWork(a, at);
function atWork$1(a, at, list) {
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
function stateOf$3(a, at, list = []) {
  const ended = a.endedAt ?? lastHeard(a);
  if (a.status === "failed")
    return { kind: a.endReason === "aborted" ? "stopped" : "failed", since: ended };
  if (a.status === "ended")
    return { kind: "ended", since: ended };
  if (a.isMain === true)
    return a.status === "running" ? { kind: "working", since: lastHeard(a) } : { kind: "done", since: ended };
  const answered = answeredOf(a);
  return answered === undefined ? atWork$1(a, at, list) : afterAnswer(a, answered, { at, list });
}
function withStates(list, at) {
  let isMoved = false;
  const running = list.filter((a) => a.status === "running");
  const next = list.map((a) => {
    const crew = stateOf$3(a, at, running);
    if (isSame(crew, a.crew))
      return a;
    isMoved = true;
    return { ...a, crew };
  });
  return isMoved ? next : list;
}
const crewStateOf = (a) => a.crew ?? stateOf$3(a, lastHeard(a));
const kindOf$4 = (a) => crewStateOf(a).kind;
const isWorking$1 = (a) => kindOf$4(a) === "working";
const isOpen = (a) => OPEN.includes(kindOf$4(a));

const textOf$1 = (entry, lang) => entry[lang === "tr" ? 1 : 0];
const own$1 = (table, key) => Object.hasOwn(table, key) ? table[key] : undefined;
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
const TYPES$1 = ["Checking the code for type errors", "Kodda tip hatası var mı diye denetliyor"];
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
  tsc: TYPES$1,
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
    typecheck: TYPES$1,
    "type-check": TYPES$1,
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
const FAMILIES$1 = {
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
      dropOptions(words, own$1(WRAPPER_VALUES, wrapper) ?? NO_VALUES);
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
  return first === undefined || first.startsWith("#") ? null : { ...realOf(first, args), out: unquote(ungroup(out)) };
}

const SHELL$2 = {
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
const lookOf$1 = (args) => ({
  verb: args[0] ?? "",
  plain: args.filter((arg) => arg !== "" && !isFlag(arg)),
  has: (...flags) => args.some((arg) => flags.includes(arg)),
  letter: (letter) => args.some((arg) => /^-[a-zA-Z]+$/.test(arg) && arg.includes(letter))
});
const fileOf = (plain) => base(plain.filter((arg) => !/^\d+$/.test(arg)).at(-1) ?? "");
function gitSpecial({ verb, plain, has, letter }) {
  const act = own$1(GIT_ACTS, `${verb} ${plain[1] ?? ""}`);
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
  const act = own$1(GH_ACTS, `${look.verb} ${look.plain[1] ?? ""}`);
  if (act !== undefined)
    return { say: act[0], kind: act[1] };
  return GH_NOUNS.has(look.verb) && !GH_LOOKS.has(look.plain[1] ?? "") ? { say: "ghWork", kind: "github" } : null;
}
function specialOf(call) {
  const name = base(call.name);
  const look = lookOf$1(call.args);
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

const WORDS$2 = {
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
const kindWord = (kind, lang) => WORDS$2[kind][lang === "tr" ? 1 : 0];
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
const WAITS$1 = new Set(["sleep"]);
const MARKERS = new Set(["echo", "printf"]);
const isWait = (call) => WAITS$1.has(base(call.name)) || MARKERS.has(base(call.name)) && call.out === "";
const HEAVY$1 = new Set(["edit", "delete"]);
const FETCHES = new Set(["curl", "wget"]);
const INLINE_DEPTH = 3;
const isSilent$1 = (call) => SILENT.has(base(call.name));
function fedOf(call, before) {
  const from = before.find((other) => FETCHES.has(base(other.name)));
  const isFed = own$1(COMMANDS, base(call.name)) === SCRIPT && call.args.every((arg) => arg.startsWith("-"));
  return from !== undefined && isFed ? { ...call, fetched: hostOf(from.args) } : call;
}
function teeOf(call, before) {
  const file = call.args.filter((arg) => !arg.startsWith("-") && !arg.startsWith("/dev/")).at(-1);
  const isFedText = before.every((other) => WRITERS.has(base(other.name)));
  return base(call.name) === "tee" && file !== undefined && call.out === "" && isFedText ? { ...call, out: file } : call;
}
const isShaping = (call) => FILTERS.has(base(call.name)) && !HEAVY$1.has(commandKind(call));
const weightOf = (call) => WEIGHT.indexOf(commandKind(call));
function leadOf$2(pipe) {
  const plain = pipe.map(callOf).filter((call) => call !== null);
  const calls = plain.map((call, i) => teeOf(fedOf(call, plain.slice(0, i)), plain.slice(0, i)));
  const working = calls.filter((call) => !isShaping(call) && !isSilent$1(call) && !(calls.length > 1 && isWait(call)));
  const heavy = working.filter((call) => call.fetched !== undefined || HEAVY$1.has(commandKind(call)));
  const heaviest = heavy.reduce((top, call) => top === undefined || weightOf(call) > weightOf(top) ? call : top, undefined);
  return heaviest ?? working[0] ?? calls[0] ?? null;
}
function leadsOf(command, depth = 0) {
  const leads = stepsOf$1(command).map((pipe) => leadOf$2(pipe)).filter((call) => call !== null).flatMap((call) => {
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
const fieldOf$2 = (input, name) => {
  const value = typeof input === "object" && input !== null ? input[name] : undefined;
  return typeof value === "string" ? value.trim() : "";
};
function kindOf$3(tool, input) {
  if (tool === "Bash" || tool === "PowerShell")
    return shellKind(fieldOf$2(input, "command"));
  const reached = tool.startsWith("mcp__") ? own$1(TOOL_KIND, tool.split("__").slice(2).join("__")) : undefined;
  if (reached !== undefined)
    return reached;
  if (tool.startsWith("mcp__"))
    return serviceKind(tool);
  return own$1(TOOL_KIND, tool) ?? "service";
}
const PURPOSE_MAX = 96;
function purposeOf(input) {
  const text = (fieldOf$2(input, "description") || fieldOf$2(input, "action_summary")).split(`
`)[0]?.trim() ?? "";
  return text.length > PURPOSE_MAX ? `${text.slice(0, PURPOSE_MAX - 1)}…` : text;
}
const REASON_MAX = 160;
function reasonOf(answer) {
  const line = answer.split(`
`).map((part) => part.replace(/[*_`#>]+/g, "").trim()).filter((part) => part !== "").at(-1) ?? "";
  const text = line.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[:：]$/, "").trim();
  return text.length > REASON_MAX ? `${text.slice(0, REASON_MAX - 1)}…` : text;
}

const STEPS_SHOWN$1 = 2;
const NAME_MAX$2 = 40;
const FETCHERS = new Set(["npx", "bunx", "uvx", "pipx"]);
const FETCH_VALUES = new Set(["-p", "--package", "--from"]);
const MANAGERS = new Set(["npm", "pnpm", "yarn", "bun"]);
const MANAGER_FETCH = new Set(["x", "dlx", "exec"]);
const PASS_ON = new Set(["run", "run-script", "exec", "x", "dlx", "-m", "plugin"]);
const INLINE = new Set(["-c", "-e", "-"]);
const SCRIPT_FILE = /\.(m?[jt]sx?|cjs|py|sh|swift|dart|go|rb)$/;
const PROPER = /^(GitHub|Git\b|Docker|Claude|Flutter|Dart|JSON|Python|iOS|Mac)/;
const clip$1 = (text) => text.length > NAME_MAX$2 ? `${text.slice(0, NAME_MAX$2 - 1)}…` : text;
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
const say = (entry, lang, x = "") => fill(textOf$1(entry, lang), x);
function familySay(family, args, lang) {
  const words = args.filter((arg) => !isFlag(arg) || arg === "-m");
  const at = words.findIndex((word) => !PASS_ON.has(word));
  if (words.length === 0 && args.some((arg) => /^(--version|-v|-V)$/.test(arg)))
    return say(VERSION, lang);
  const sub = words[at] ?? words[0] ?? (args.length === 0 ? "" : "-");
  if (SCRIPT_FILE.test(sub))
    return say(SCRIPT, lang, clip$1(base(sub)));
  const known = own$1(family.sub, sub) ?? own$1(family.sub, words[0] ?? "") ?? words.map((word) => own$1(family.sub, word)).find(Boolean);
  const entry = known ?? family.rest;
  return say(entry, lang, entry === family.rest ? clip$1(sub) : namedOf$1(entry[2], words.slice(at + 1)));
}
function scriptSay(call, lang) {
  const first = call.args[0] ?? "";
  const isRunner = own$1(COMMANDS, call.name) === SCRIPT;
  const isInline = call.args.length === 0 || INLINE.has(first) || first === "<<" || call.args.some((arg) => /^-[a-zA-Z]*[ce]$/.test(arg));
  if (isRunner && isInline)
    return say(SHELL$2.inlineScript, lang);
  if (isRunner && first === "-m")
    return callSay({ ...call, name: call.args[1] ?? "", args: call.args.slice(2) }, lang);
  const isFetched = FETCHERS.has(call.name) || MANAGERS.has(call.name) && MANAGER_FETCH.has(first);
  if (isFetched) {
    const rest = FETCHERS.has(call.name) ? [...call.args] : call.args.slice(1);
    dropOptions(rest, FETCH_VALUES);
    const [tool = "", ...args] = rest;
    const known = callSay({ name: tool, args, out: "" }, lang);
    return known === say(SHELL$2.unknown, lang, clip$1(base(tool))) ? say(SHELL$2.fetchedTool, lang, clip$1(tool)) : known;
  }
  return null;
}
function callSay(call, lang) {
  const name = base(call.name);
  if (isSilent$1(call))
    return null;
  const special = specialOf(call);
  if (special?.say !== undefined)
    return say(SHELL$2[special.say], lang, clip$1(special.x ?? ""));
  const script = scriptSay({ ...call, name }, lang);
  if (script !== null)
    return script;
  const family = own$1(FAMILIES$1, name);
  if (family !== undefined)
    return familySay(family, call.args, lang);
  const entry = own$1(COMMANDS, name);
  if (entry !== undefined)
    return say(entry, lang, entry === SERVICE ? name : namedOf$1(entry[2], call.args));
  if (call.name.includes("/"))
    return say(SHELL$2.ownScript, lang, clip$1([name, ...call.args.filter((arg) => !isFlag(arg)).slice(0, 1)].join(" ")));
  return name.startsWith("$") ? say(SHELL$2.any, lang) : say(SHELL$2.unknown, lang, clip$1(name));
}
const lowerFirst = (text, lang) => PROPER.test(text) ? text : text.charAt(0).toLocaleLowerCase(lang) + text.slice(1);
function plainShell(command, lang) {
  const steps = stepsOf$1(command);
  const leads = leadsOf(command);
  const said = leads.map((call) => callSay(call, lang) ?? "");
  const unique = said.filter((text, i) => text !== "" && said.indexOf(text) === i);
  if (unique.length === 0)
    return say(steps.some((pipe) => pipe.some((c) => /^cd\b/.test(c))) ? COMMANDS.cd : SHELL$2.any, lang);
  const weightiest = weightiestOf(leads);
  const heavy = weightiest === undefined ? "" : said[leads.indexOf(weightiest)] ?? "";
  const first = unique.slice(0, STEPS_SHOWN$1);
  const picked = heavy === "" || first.includes(heavy) ? first : [...first.slice(0, -1), heavy];
  const shown = picked.map((text, i) => i === 0 ? text : lowerFirst(text, lang));
  const more = unique.length - shown.length;
  return shown.join(textOf$1(SHELL$2.then, lang)) + (more > 0 ? say(SHELL$2.more, lang, String(more)) : "");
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
const STATES$2 = { tr: [/\bsilinir\)/g, "silindi)"], en: [/\bare lost\)/g, "were lost)"] };
function pastOfPart(text, lang) {
  const [state, past] = STATES$2[lang];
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

const NAME_MAX$1 = 48;
const EDIT$1 = [["Changing the file {x}", "{x} dosyasını değiştiriyor"], "file_path", "file"];
const TASKS = [["Updating its to-do list", "Yapılacaklar listesini güncelliyor"]];
const HELPER = [["Handing a job to a helper agent[: {x}]", "Bir yardımcı ajana iş veriyor[: {x}]"], "description"];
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
const clip = (text) => text.length > NAME_MAX$1 ? `${text.slice(0, NAME_MAX$1 - 1)}…` : text;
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
  return fill(textOf$1(entry, lang).replace("{s}", server), "open" in aim ? aim.open : aim.ask);
}
function serviceSay(tool, fields, lang) {
  const [, server = "", ...rest] = tool.split("__");
  const name = rest.join(" ");
  if (own$1(TOOLS, rest.join("__")) !== undefined)
    return plainCall(rest.join("__"), fields, lang);
  const known = SERVERS.find(([pattern]) => pattern.test(server))?.[1];
  const aim = aimOf(fields);
  const act = BROWSER_ACTS.find(([pattern]) => pattern.test(name))?.[1];
  if (known === BROWSER)
    return aim !== undefined && (act === undefined || act === BROWSER_ACTS[0]?.[1]) ? aimedSay(aim, "", lang) : textOf$1(act ?? BROWSER, lang);
  if (known !== undefined)
    return textOf$1(known, lang);
  const isId = /^[0-9a-f-]{20,}$/i.test(server);
  if (aim !== undefined)
    return aimedSay(aim, (isId ? name : server).replace(/[_-]+/g, " "), lang);
  return fill(textOf$1(isId ? OTHER.tool : OTHER.service, lang), clip((isId ? name : server).replace(/[_-]+/g, " ")));
}
function plainCall(tool, input, lang) {
  const fields = fieldsOf(input);
  if (tool === "Bash" || tool === "PowerShell") {
    const command = typeof fields.command === "string" ? fields.command : "";
    return command.trim() === "" ? textOf$1(OTHER.command, lang) : plainShell(command, lang);
  }
  if (tool.startsWith("mcp__"))
    return serviceSay(tool, fields, lang);
  const known = own$1(TOOLS, tool);
  if (known === undefined)
    return fill(textOf$1(OTHER.tool, lang), clip(tool));
  const [entry, field, as] = known;
  const named = field === undefined ? "" : namedOf(fields[field], as);
  const template = textOf$1(entry, lang);
  return named === "" && /(^|[^[])\{x\}/.test(template.replace(/\[[^\]]*\]/g, "")) ? fill(textOf$1(OTHER.tool, lang), tool) : fill(template, named);
}
[
  ...Object.values(TOOLS).map(([entry]) => entry),
  ...SERVERS.map(([, entry]) => entry),
  ...BROWSER_ACTS.map(([, entry]) => entry),
  ...Object.values(AIMED),
  ...Object.values(OTHER),
  VERSION,
  ...Object.values(COMMANDS),
  ...Object.values(FAMILIES$1).flatMap((family) => [family.rest, ...Object.values(family.sub)]),
  ...Object.entries(SHELL$2).filter(([name]) => name !== "then" && name !== "more").map(([, entry]) => entry)
];

const FROM$1 = {
  read: "read",
  search: "search",
  edit: "edit",
  delete: "edit",
  run: "run",
  install: "run",
  test: "test",
  save: "save",
  github: "save",
  web: "web",
  service: "web",
  agent: "agent",
  wait: "wait",
  ask: "message",
  plan: "other"
};
const MESSAGE = /SendMessage|transceiver|send_message|start_session|slack|(^|_)(send|reply|ask|inbox)$/i;
const workKindOf = (tool, input) => MESSAGE.test(tool) ? "message" : FROM$1[kindOf$3(tool, input)] ?? "other";
const IS_HANDS_ON = {
  read: false,
  search: false,
  edit: true,
  run: true,
  test: true,
  save: true,
  web: false,
  message: false,
  agent: false,
  wait: false,
  other: false
};

const fold = (text) => text.normalize("NFC").replace(/İ/g, "i").toLowerCase().replace(/ı/g, "i");
const stems = (...list) => list.length === 0 ? /(?!)/ : new RegExp(`(?<![\\p{L}\\p{N}])(?:${list.map((stem) => fold(stem).replace(/\$$/, "(?![\\p{L}\\p{N}])")).join("|")})`, "u");
const WORDS$1 = [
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
const TIERS$1 = [3, 2, 1];
const TYPES = [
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
const BRIEF_SHARE = 1 / (TIERS$1.reduce((sum, tier) => sum + tier, 0) + 1);
const BRIEF_OPENING = 300;
const LABEL = /^\s*([^\s:]+(?:\s+[^\s:]+)?)\s*:\s*([\s\S]*)$/;
function addWords(score, text, share) {
  const folded = fold(text);
  for (const [trade, ...tiers] of WORDS$1) {
    const points = tiers.reduce((sum, words, i) => sum + (words.test(folded) ? TIERS$1[i] ?? 0 : 0), 0);
    if (points)
      score.set(trade, (score.get(trade) ?? 0) + points * share);
  }
}
function tradeOfTask(who) {
  const score = new Map;
  const typed = TYPES.find(([, pattern]) => pattern.test(who.type.replace(/^.*:/, "").toLowerCase()))?.[0];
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
  for (const [trade] of WORDS$1) {
    if ((score.get(trade) ?? 0) > top)
      [best, top] = [trade, score.get(trade) ?? 0];
  }
  return best;
}
function purposeTrade(input) {
  const score = new Map;
  addWords(score, purposeOf(input), 1);
  return bestOf(score);
}
const FROM = {
  read: "read",
  search: "search",
  edit: "build",
  delete: "build",
  run: "run",
  install: "run",
  test: "test",
  save: "ship",
  github: "ship",
  web: "web",
  service: null,
  agent: "lead",
  plan: "plan",
  wait: null,
  ask: null
};
const BY_NAME = [
  [null, /update_plan|mark_chapter|savvy-progress|ccd_|^ToolSearch$/],
  ["guard", /secur|secret_scan|guvenlik|güvenlik/i],
  ["review", /(^|[_:-])(code-?)?review/i],
  ["design", /figma|canva|image|design|impeccable/i],
  ["ship", /publish|deploy|pull_request|push_files/i]
];
const FILES = [
  ["test", /\.(test|spec)\.|(^|\/)(tests?|__tests__)\//],
  ["design", /\.(css|scss|sass|less|svg|html?|png|jpe?g|gif|webp|ico)$|(^|\/)design\//i],
  ["write", /\.(md|mdx|txt|rst)$|(^|\/)(readme|changelog|license)[^/]*$|(^|\/)docs\//i]
];
const SHELL$1 = [
  ["guard", ["read", "search", "run", "test", "install", "web"], /(^|[\s/;&|])(gitleaks|semgrep|trivy|osv-scanner|bandit|snyk)\b|\b(npm|pnpm|yarn) audit\b|guvenlik\/tara/],
  ["review", ["read", "github", "run"], /\bgit(?: -C \S+)? (diff|show)\b|\bgit log\b[^|;&\n]{0,200}\s(-p|--patch)\b|\bgh pr (diff|view|checks)\b/]
];
const STAND_INS = { "web-fetch": "web" };
const fieldOf$1 = (input, name) => {
  const value = typeof input === "object" && input !== null ? input[name] : undefined;
  return typeof value === "string" ? value : "";
};
function tradeOfCall(tool, input) {
  const named = BY_NAME.find(([, pattern]) => pattern.test(tool) || pattern.test(fieldOf$1(input, "skill")));
  if (named)
    return named[0];
  const kind = kindOf$3(tool, input);
  if (kind === "ask" || kind === "wait")
    return null;
  if (workKindOf(tool, input) === "message")
    return "radio";
  const standIn = kind === "agent" ? STAND_INS[fieldOf$1(input, "subagent_type")] : undefined;
  if (standIn)
    return standIn;
  const command = fieldOf$1(input, "command");
  const shell = SHELL$1.find(([, kinds, pattern]) => kinds.includes(kind) && pattern.test(command));
  if (shell)
    return shell[0];
  const path = fieldOf$1(input, "file_path") || fieldOf$1(input, "notebook_path");
  const file = kind === "edit" ? FILES.find(([, pattern]) => pattern.test(path)) : undefined;
  const said = kind === "run" ? purposeTrade(input) : undefined;
  return file?.[0] ?? said ?? FROM[kind] ?? null;
}
const TRAIL = 6;
function settled$1(prev, seen) {
  if (seen === null)
    return prev;
  const tradeTrail = [...prev.tradeTrail ?? [], seen].slice(-TRAIL);
  const seenTimes = (trade) => tradeTrail.filter((one) => one === trade).length;
  const isChange = !prev.trade || seen === "lead" || seenTimes(seen) > seenTimes(prev.trade);
  return { trade: isChange ? seen : prev.trade, tradeTrail };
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
const REPORT$1 = /(?<![\w./-])(?:rapor|report)[^\s/]*[^/\n]{0,80}?(\/[^\s"'`)]+?\.md)(?=$|[\s"'`),;:]|\.(?:[\s"'`]|$))/i;
const OUTSIDE = [
  { worker: "chatgpt", prefix: "Sol", app: "Codex", isCommand: (c) => CODEX.test(c), read: readCodex },
  { worker: "gemini", prefix: "Neon", app: "Antigravity", isCommand: (c) => AGY.test(c), read: readAgy },
  { worker: "dimi", prefix: "Dimi", app: "Dimi", isOptIn: true, isCommand: (c) => DIMI.test(c), read: readDimi }
];
let isDimiOn = false;
const setDimiOn = (isOn) => void (isDimiOn = isOn);
const known$2 = () => OUTSIDE.filter((kind) => kind.isOptIn !== true || isDimiOn);
const kindOf$2 = (worker) => OUTSIDE.find((k) => k.worker === worker);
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
    reportPath: (isTask ? REPORT$1.exec(command)?.[1] : undefined) ?? o.reportPath,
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
const namedIn$1 = (worker, output) => worker === "gemini" ? lastOf(output, CONVERSATION) : worker === "dimi" ? DIMI_RECORD.exec(output)?.[1] : undefined;
function launchOf(command, output) {
  const kind = known$2().find((one) => one.isCommand(command));
  if (kind === undefined)
    return;
  const conversationId = output === undefined ? undefined : namedIn$1(kind.worker, textOf(output));
  return { worker: kind.worker, ...conversationId === undefined ? {} : { conversationId } };
}
function outsideOf$1(description) {
  for (const kind of known$2()) {
    const m = new RegExp(`^\\s*${kind.prefix}\\s*:\\s*`, "i").exec(description);
    if (m)
      return { worker: kind.worker, task: description.slice(m[0].length).trim() || description, state: "starting" };
  }
  return;
}
function textOf(result) {
  if (typeof result === "string")
    return result;
  const r = result ?? {};
  return [r.stdout, r.stderr].filter((s) => typeof s === "string").join(`
`);
}
const SHELLS = ["Bash", "PowerShell"];
const isShell = (tool) => SHELLS.includes(tool);
const isInBackground = (result) => typeof result?.backgroundTaskId === "string";
function outsideCall(a, { call, at, result, isClosed }) {
  const kind = a.outside && kindOf$2(a.outside.worker);
  const command = typeof call.command === "string" ? call.command : "";
  if (!a.outside || !kind || !isShell(call.tool) || !kind.isCommand(command))
    return a;
  return { ...a, outside: kind.read({ ...a.outside, isSeen: true }, { command, output: isClosed && !isInBackground(result) ? textOf(result) : undefined, at }) };
}
function outsideEnded(o, isAnswered) {
  if (o.isSeen !== true)
    return;
  if (o.state === "done" || o.state === "failed")
    return o;
  if (o.state === "starting")
    return { ...o, state: "failed" };
  if (o.worker === "gemini")
    return o;
  return { ...o, state: isAnswered ? "done" : "failed" };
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
const specOf$1 = (o, t) => [o.model === undefined ? "" : workerModelName(o.model), o.effort === undefined ? "" : t.efforts[o.effort] ?? ""].filter(Boolean).join(" · ");
const TONE$1 = { starting: "work", running: "work", done: "done", failed: "failed" };
function outsideWords(run, t) {
  const o = run.outside;
  const kind = o && kindOf$2(o.worker);
  if (!o || !kind)
    return;
  const words = t.outside;
  const reportLabel = o.state !== "done" ? words.lands : o.worker === "chatgpt" ? words.lastMessage : words.report;
  const path = o.state === "failed" ? undefined : o.reportPath;
  const report = { report: o.state === "done" ? path : undefined, reportPath: path, reportName: path === undefined ? "" : baseName$2(path), reportLabel };
  const place = o.worker === "gemini" ? words.where.agy(o.title) : o.worker === "dimi" ? words.where.dimi : words.where.codex;
  const where = o.worker === "chatgpt" ? `${place}; ${words.where.notInApp}` : place;
  const view = { badge: words.badges[o.worker], app: kind.app, ...report, tokens: o.tokens, spec: specOf$1(o, t), where, place };
  const isAtWork = o.state === "running" || o.state === "maybe-waiting";
  if (run.status !== "running" && isAtWork)
    return { ...view, state: words.left(kind.app), short: words.short.left, hint: words.hint.left(kind.app), tone: "left" };
  if (o.state === "maybe-waiting")
    return { ...view, state: words.maybeWaiting(kind.app), short: words.short.wait, hint: words.hint.wait(kind.app), tone: "wait" };
  return { ...view, state: words.states[o.state], short: words.states[o.state], hint: "", tone: TONE$1[o.state] };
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
const PER_MILLION = 1e6;
const SMALL_WINDOW = 200000;
const LARGE_WINDOW = 1e6;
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
const costOf$1 = (model, u, isRequest) => {
  const prompt = isRequest ? (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0) : 0;
  const rates = priceOf(model, prompt);
  if (rates === null)
    return null;
  const [i, o, r, w] = rates;
  const sum = (u.input_tokens || 0) * i + (u.output_tokens || 0) * o + (u.cache_read_input_tokens || 0) * r + (u.cache_creation_input_tokens || 0) * w;
  return sum / PER_MILLION;
};
const costText = (a) => isPriced(a.model) ? `≈${fmtCost(a.costUsd)}` : "";
const tokensOf$1 = (u) => (u.input_tokens || 0) + (u.output_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
const windowOf = (model) => /haiku-4|claude-3/i.test(model) ? SMALL_WINDOW : LARGE_WINDOW;

const TASK_TOOLS = ["TodoWrite", "TaskCreate", "TaskUpdate"];
const STATUSES = ["pending", "in_progress", "completed"];
const statusOf = (s) => STATUSES.includes(s) ? s : "pending";
const fromTodos = (todos) => {
  if (!Array.isArray(todos))
    return [];
  return todos.filter((todo) => typeof todo?.content === "string" && todo.content.trim()).map((todo, i) => ({ id: `todo-${i + 1}`, title: String(todo.content).trim(), status: statusOf(todo.status) }));
};
const taskIdOf = (result) => {
  const id = result?.task?.id;
  return typeof id === "string" ? id : "";
};
const createTask = (list, call, result) => {
  const id = taskIdOf(result);
  if (!id)
    return list;
  const title = typeof call.subject === "string" && call.subject.trim() ? call.subject.trim() : id;
  return [...list.filter((task) => task.id !== id), { id, title, status: "pending" }];
};
const updateTask = (list, call) => {
  if (call.status === "deleted")
    return list.filter((task) => task.id !== call.taskId);
  return list.map((task) => {
    if (task.id !== call.taskId)
      return task;
    const title = typeof call.subject === "string" && call.subject.trim() ? call.subject.trim() : task.title;
    return { ...task, title, status: call.status ? statusOf(call.status) : task.status };
  });
};
function applyTaskTool(list, call, result) {
  if (call.tool === "TodoWrite")
    return fromTodos(call.todos);
  if (call.tool === "TaskCreate")
    return createTask(list, call, result);
  if (call.tool === "TaskUpdate")
    return updateTask(list, call);
  return list;
}
const countTasks = (list) => ({
  done: list.filter((task) => task.status === "completed").length,
  active: list.filter((task) => task.status === "in_progress").length,
  total: list.length
});
const openTasks = (list) => list.filter((task) => task.status !== "completed");

const BRIEF_MAX = 800;
const ANSWER_MAX = 1500;
const THREAD_MAX = 12;
function planStepOf(plan) {
  const steps = Array.isArray(plan) ? plan : [];
  const at = steps.findIndex((step) => step?.status === "in_progress");
  const subject = steps[at]?.subject;
  return typeof subject === "string" ? { subject, at: at + 1, of: steps.length } : undefined;
}
const MOVE_GRACE_MS = 2 * 60000;
function servedStep(run, { steps, current, now }) {
  const own = run.planStep ?? run.heldStep;
  if (run.status !== "running" || own === undefined)
    return { planStep: run.planStep, heldStep: run.heldStep };
  const isEarly = now - run.startedAt <= MOVE_GRACE_MS;
  const index = steps.findIndex((one) => one?.subject === own.subject);
  if (index === -1) {
    if (!isEarly || steps.length === 0)
      return {};
    return current === undefined ? { heldStep: own } : { planStep: current };
  }
  if (steps[index]?.status === "completed" && isEarly && current !== undefined)
    return { planStep: current };
  return { planStep: own.at === index + 1 && own.of === steps.length ? own : { subject: own.subject, at: index + 1, of: steps.length } };
}
function movedOn(list, plan, now) {
  const current = planStepOf(plan);
  const steps = Array.isArray(plan) ? plan : [];
  const next = list.map((run) => servedStep(run, { steps, current, now }));
  const isSame = (run, step) => step?.planStep === run.planStep && step?.heldStep === run.heldStep;
  if (next.every((step, i) => list[i] !== undefined && isSame(list[i], step)))
    return list;
  return list.map((run, i) => isSame(run, next[i]) ? run : { ...run, planStep: next[i]?.planStep, heldStep: next[i]?.heldStep });
}
function addRun(list, spawn) {
  const outside = outsideOf$1(spawn.description);
  const description = outside?.task ?? spawn.description;
  const same = list.filter((a) => description && norm(a.description) === norm(description));
  const run = {
    id: spawn.id,
    agentId: spawn.agentId,
    toolUseId: spawn.toolUseId,
    parentId: spawn.parentId,
    type: spawn.type,
    description,
    model: spawn.model,
    effort: spawn.effort,
    brief: spawn.brief?.trim() ? clip$2(spawn.brief.trim(), BRIEF_MAX) : undefined,
    isAsked: spawn.isAsked,
    planStep: spawn.planStep,
    trade: tradeOfTask({ type: spawn.type, description, brief: spawn.brief }),
    status: "running",
    startedAt: spawn.at,
    contextTokens: 0,
    contextMax: windowOf(spawn.model),
    tokens: 0,
    costUsd: 0,
    steps: 0,
    round: 1 + same.length,
    look: list.find((a) => a.id === spawn.id)?.look ?? nextLook(list),
    toolCount: 0,
    outside
  };
  return [...list.filter((a) => a.id !== run.id), run];
}
const withTurn = (a, turn) => ({ ...a, thread: [...a.thread ?? [], turn].slice(-THREAD_MAX) });
const askedAgain = (a, text, at) => withTurn(a, { from: "you", text: clip$2(text.trim(), BRIEF_MAX), at });
const patchRun = (list, agentId, fn) => list.map((a) => a.agentId === agentId ? fn(a) : a);
const stepUsage = (a, facts) => ({
  ...a,
  model: facts.model,
  effort: typeof facts.effort === "string" ? facts.effort : a.effort,
  contextTokens: tokensOf$1(facts.usage),
  contextMax: windowOf(facts.model),
  tokens: a.tokens + tokensOf$1(facts.usage),
  costUsd: a.costUsd + (costOf$1(facts.model, facts.usage, true) ?? 0),
  steps: a.steps + 1
});
const ENDED_HISTORY = 20;
const keptEnded = (a) => (a.history?.length ?? 0) > ENDED_HISTORY ? { ...a, history: a.history?.slice(-ENDED_HISTORY) } : a;
const endRun = (a, facts) => {
  const isAnswered = facts.reason === "answer";
  if (isAnswered && a.status === "failed" && a.endReason === "aborted")
    return a;
  const usage = a.steps === 0 ? facts.usage : undefined;
  const model = usage?.model || a.model;
  const answer = facts.answer?.trim() ? clip$2(facts.answer.trim(), ANSWER_MAX) : undefined;
  const isTold = a.thread?.at(-1)?.text === answer;
  const told = isAnswered && answer && !isTold ? withTurn(a, { from: "agent", text: answer, at: facts.at }) : a;
  const isAgain = isAnswered && a.status === "done";
  const ended = isAgain ? a.endedAt ?? facts.at : facts.at;
  return {
    ...keptEnded(told),
    status: isAnswered ? "done" : "failed",
    endReason: isAnswered ? undefined : facts.reason,
    endedAt: ended,
    ...isAnswered ? { answeredAt: isAgain ? a.answeredAt ?? ended : facts.at, engine: undefined, misses: 0 } : {},
    answer: answer ?? a.answer,
    outside: a.outside && outsideEnded(a.outside, isAnswered),
    ...usage ? { model, tokens: tokensOf$1(usage), costUsd: costOf$1(model, usage, false) ?? 0 } : {}
  };
};
const toolActivity = (a, call) => {
  const tool = String(call.tool ?? "");
  const dressed = a.isMain === true ? settled$1(a, tradeOfCall(tool, call)) : a;
  return {
    ...a,
    toolCount: (a.toolCount || 0) + 1,
    lastTool: toolName(tool),
    lastKind: workKindOf(tool, call),
    trade: dressed.trade,
    tradeTrail: dressed.tradeTrail,
    lastTarget: toolTarget(call) || undefined,
    lastDetail: toolDetail(call) || undefined,
    lastPlain: purposeOf(call) || plainCall(tool, call, plainLang())
  };
};
const ownTasks = (a, call, result) => ({
  ...a,
  todos: applyTaskTool(a.todos ?? [], call, result)
});
const stepReport = (a, input) => {
  const total = Math.max(0, Math.round(input.total ?? a.stepTotal ?? 0));
  const done = Math.max(0, Math.round(input.done ?? a.stepDone ?? 0));
  return { ...a, stepTotal: total, stepDone: total ? Math.min(total, done) : done, stepNote: input.note?.trim() || undefined };
};
const heard = (a, at) => ({ ...a, heardAt: Math.max(a.heardAt ?? 0, at) });
const wake = (a, at) => a.isMain === true || a.status === "running" && answeredOf(a) === undefined ? a : { ...a, status: "running", endReason: undefined, endedAt: undefined, wokeAt: at, round: a.round + 1, engine: undefined, misses: 0, heardAt: Math.max(a.heardAt ?? 0, at) };
const KEY_TAIL = 240;
const KEY_MARK = "text:";
function textKey(text) {
  const words = text.replace(/\s+/g, " ").trim();
  return words === "" ? "" : `${KEY_MARK}${words.slice(-KEY_TAIL)}`;
}
const isNewestWords = (row, newest) => row !== "" && newest.startsWith(KEY_MARK) && newest.endsWith(row.slice(KEY_MARK.length));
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

const isEnded = (info) => ENGINE_ENDED.includes(info.status);
const ROSTER_LAG_MS = 2000;
const arrival$1 = (info, list, at) => ({
  id: info.id,
  agentId: info.id,
  parentId: info.parentId,
  type: info.type,
  description: info.description,
  model: "",
  status: "running",
  startedAt: at,
  contextTokens: 0,
  contextMax: windowOf(""),
  tokens: 0,
  costUsd: 0,
  steps: 0,
  round: 1,
  look: nextLook(list),
  trade: tradeOfTask({ type: info.type, description: info.description }),
  toolCount: 0
});
const settled = (a, info) => ({
  ...keptEnded(a),
  status: info.status === "completed" ? "done" : "failed",
  endReason: info.status === "killed" ? "aborted" : a.endReason,
  endedAt: a.endedAt ?? lastEventOf(a)
});
function seen$1(a, info, at) {
  const isNewWord = a.engine?.status !== info.status;
  const name = info.name ?? a.engineName;
  if (!isNewWord && a.isListed === true && (a.misses ?? 0) === 0 && name === a.engineName)
    return a;
  return { ...a, isListed: true, misses: 0, ...name === undefined ? {} : { engineName: name }, engine: isNewWord ? { status: info.status, since: at } : a.engine };
}
const isLostUnlisted = (a, at) => a.status === "running" && at - lastEventOf(a) >= HELD_MAX_MS && stateOf$3(a, at).kind === "silent";
function missed(a, at) {
  const misses = a.misses ?? 0;
  if (a.isListed !== true && !isLostUnlisted(a, at))
    return a;
  if (misses >= MISS_POLLS)
    return a;
  const next = { ...a, misses: misses + 1 };
  const isGone = next.misses >= MISS_POLLS && a.status === "running" && answeredOf(a) === undefined;
  return isGone ? { ...keptEnded(next), status: "ended", endedAt: lastEventOf(a) } : next;
}
const back = (a, info) => a.status === "ended" && !isEnded(info) ? { ...a, status: "running", endedAt: undefined } : a;
const WAKE_GRACE_MS = 30000;
const isSettleable = (a, at) => !isInFlight(a, at) && (a.wokeAt === undefined || at - a.wokeAt >= WAKE_GRACE_MS);
function foldOne(a, info, at) {
  if (a.isMain === true)
    return a;
  if (at - lastEventOf(a) < ROSTER_LAG_MS)
    return a;
  if (info === undefined)
    return missed(a, at);
  const next = back(seen$1(a, info, at), info);
  return next.status === "running" && isEnded(info) && answeredOf(next) === undefined && isSettleable(next, at) ? settled(next, info) : next;
}
const sameWords = (a, info) => a.agentId === undefined && a.status === "running" && a.description === info.description && a.type === info.type;
const adopt = (a, info) => ({ ...a, agentId: info.id, parentId: a.parentId ?? info.parentId });
const reopen = (a) => a.status === "running" || a.endReason === "aborted" ? a : { ...a, status: "running", endReason: undefined, endedAt: undefined };
function reconcile(list, roster, at) {
  let next = list;
  const known = new Set(list.flatMap((a) => a.agentId === undefined ? [a.id] : [a.agentId, a.id]));
  for (const info of roster) {
    if (known.has(info.id))
      continue;
    const waiting = next.find((a) => sameWords(a, info));
    if (waiting)
      next = next.map((a) => a === waiting ? adopt(a, info) : a);
    else if (!isEnded(info))
      next = [...next, arrival$1(info, next, at)];
  }
  const listed = new Map(roster.map((info) => [info.id, info]));
  const folded = next.map((a) => foldOne(a, listed.get(a.agentId ?? a.id), at));
  return folded.every((a, i) => a === next[i]) ? next : folded;
}

const MAIN_ID = "main";
const TITLE_MAX$1 = 80;
const HEAD_MAX = 20000;
const isMain = (a) => a.isMain === true;
const crewOf$2 = (list) => list.filter((a) => !isMain(a));
const TAG_LINE = /^<\/?[\w-]+(\s[^>]*)?>$/;
const HARNESS = /<(system-reminder|ide_[\w-]+|local-command-[\w-]+)\b[^>]*>[\s\S]*?<\/\1>/gi;
const HANDED = /^\s*Background \(from the session that started this one\):[\s\S]*?\n\s*Task:[ \t]*\n/;
const titleOf$1 = (prompt) => {
  const unwrapped = prompt.slice(0, HEAD_MAX).replace(HARNESS, "").replace(HANDED, "").replace(/^\s*<[\w-]+(\s[^>]*)?>/, "").replace(/<\/[\w-]+>\s*$/, "");
  const line = unwrapped.split(`
`).map((text) => text.trim()).find((text) => text !== "" && !TAG_LINE.test(text)) ?? "";
  return line.startsWith("/") ? "" : clip$2(line, TITLE_MAX$1);
};
function mainAwake(list, start) {
  const known = list.find(isMain);
  if (known && start.title === undefined)
    return known.status === "running" ? list : list.map((a) => a === known ? reopen(a) : a);
  const description = start.title || known?.description || t().mainTask;
  const spawn = { id: MAIN_ID, agentId: MAIN_ID, type: t().mainType, description, model: known?.model ?? "", at: start.at };
  return addRun(list, spawn).map((a) => a.id === MAIN_ID ? { ...a, isMain: true, trade: undefined } : a);
}

const agents$4 = atom({ plugin: "savvy-progress", key: "agents" }, []);
let latest;
let onBusy;
const sent = new Map;
const isMoving = (run) => kindOf$4(run) === "working" || kindOf$4(run) === "silent";
async function crewNow($) {
  if (latest !== undefined)
    return latest;
  const stored = await read($, agents$4);
  latest ??= stored;
  return latest;
}
const isCrewBusy = () => crewOf$2(latest ?? []).some(isMoving);
const isAnyBusy = () => (latest ?? []).some(isMoving);
function noteCrew(list) {
  latest = list;
  if (isCrewBusy())
    onBusy?.();
}
const whenBusy = (fn) => {
  onBusy = fn;
};
function forgetCrew() {
  latest = undefined;
  sent.clear();
}
const asSent = (at) => (a) => ({ ...heard(wake(a, at), at), stepAt: at });
const withRequest = (list, who, at) => patchRun(list, who, asSent(at));
const holdRequest = (who, at) => void sent.set(who, at);
function heldRequests() {
  const taken = [...sent];
  return {
    apply: (list) => taken.reduce((all, [who, at]) => withRequest(all, who, at), list),
    drop: () => {
      for (const [who, at] of taken)
        if (sent.get(who) === at)
          sent.delete(who);
    }
  };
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

const effortWord = (effort = "") => t().efforts[effort] ?? effort;
const plannedTierOf = (tier) => Object.hasOwn(TIER_MODEL, tier) ? tier : "other";

const EYES$1 = ["dot", "tall", "wide", "wink"];
const FAMILIES = ["fable", "mythos", "opus", "sonnet", "haiku"];
const HEX$3 = /^#[0-9a-f]{6}$/i;
const COSTUME = /^[a-z-]{1,24}$/;
const homeKind = (all) => familyOf(all.find((a) => a.isMain === true)?.model);
const restingDress = (kind) => ({ costume: "other", look: kind === undefined ? lookAt(0) : { ...lookAt(0), kind } });
function homeDress(all) {
  const main = all.find((a) => a.isMain === true);
  return main === undefined || !isWorking$1(main) ? restingDress(homeKind(all)) : { ...dressOf(main), look: lookOf$2(main) };
}
const sharedDressOf = ({ costume, accent, look }) => ({
  costume,
  ...accent === undefined ? {} : { accent },
  shell: (look ?? lookAt(0)).shell,
  eyes: (look ?? lookAt(0)).eyes,
  ...look?.kind === undefined ? {} : { kind: look.kind }
});
function dressIn(value, name) {
  if (typeof value !== "object" || value === null)
    return;
  const v = value;
  const eyes = EYES$1.find((one) => one === v.eyes);
  if (typeof v.costume !== "string" || !COSTUME.test(v.costume) || typeof v.shell !== "string" || !HEX$3.test(v.shell) || eyes === undefined)
    return;
  const kind = FAMILIES.find((one) => one === v.kind);
  const accent = typeof v.accent === "string" && HEX$3.test(v.accent) ? v.accent : undefined;
  return { costume: v.costume, ...accent === undefined ? {} : { accent }, look: { shell: v.shell, eyes, name, ...kind === undefined ? {} : { kind } } };
}

const SECOND$4 = 1000;
const MINUTE$4 = 60 * SECOND$4;
const HEARTBEAT_MS = 30 * SECOND$4;
const IDLE_BEAT_MS = MINUTE$4;
const SCAN_MS = 5 * SECOND$4;
const READ_MS = { shown: 15 * SECOND$4, busy: HEARTBEAT_MS, idle: MINUTE$4, unseen: 2 * MINUTE$4 };
const STALE_MS = 2 * MINUTE$4;
const KEY_PREFIX = "sessions/";
const TITLE_MAX = 40;
const SECRET_LIKE = /\b(?=[A-Za-z0-9_\-]*\d)(?=[A-Za-z0-9_\-]*[A-Za-z])[A-Za-z0-9_\-]{20,}\b/g;
const MASK = "•••";
const WRAPPED = /<([a-z][\w-]*)[^>]*>[\s\S]*?<\/\1>/gi;
const TAG = /<\/?[a-z][\w-]*[^>]*>/gi;
const STATES$1 = ["working", "waiting", "idle"];
const RANK = { waiting: 0, working: 1, idle: 2 };
const keyOf$1 = (id) => `${KEY_PREFIX}${id}`;
const stateOf$2 = (self) => {
  if (self.asks.length > 0)
    return "waiting";
  return self.isWorking ? "working" : "idle";
};
const titleOf = (text) => {
  const said = text.replace(WRAPPED, " ").replace(HANDED, "").replace(TAG, " ");
  const line = said.split(`
`).map((part) => part.trim()).find(Boolean) ?? "";
  return clip$2(line.replace(/\s+/g, " ").replace(SECRET_LIKE, MASK), TITLE_MAX);
};
const projectOf = (path) => baseName$2(path);
const blankSelf = (at) => ({ id: "", project: "", title: "", isWorking: false, asks: [], since: at });
const settle = (prev, next, at) => stateOf$2(prev) === stateOf$2(next) ? next : { ...next, since: at };
const withAsk = (self, id) => self.asks.includes(id) ? self : { ...self, asks: [...self.asks, id] };
const withoutAsk = (self, id) => self.asks.includes(id) ? { ...self, asks: self.asks.filter((ask) => ask !== id) } : self;
const sharedOf = (list) => list.filter((a) => isWorking$1(a) && a.isMain !== true).map((a) => ({ id: a.id, name: lookOf$2(a).name, title: titleOf(a.description || a.type), startedAt: a.startedAt, costUsd: a.costUsd }));
function sharedPlanOf(tasks) {
  const steps = (Array.isArray(tasks) ? tasks : []).filter((step) => typeof step?.subject === "string" && typeof step.status === "string");
  const current = steps.findIndex((step) => step.status === "in_progress");
  const open = current >= 0 ? current : steps.findIndex((step) => step.status !== "completed");
  const at = open >= 0 ? open : steps.length - 1;
  const step = steps[at];
  if (step === undefined)
    return;
  return { done: steps.filter((one) => one.status === "completed").length, total: steps.length, at: at + 1, step: titleOf(String(step.subject)) };
}
const beatOf = (self, at, shared = {}) => ({
  project: self.project,
  title: self.title,
  state: stateOf$2(self),
  since: self.since,
  at,
  ...shared.agents && shared.agents.length > 0 ? { agents: shared.agents } : {},
  ...shared.plan ? { plan: shared.plan } : {},
  ...shared.dress ? { dress: shared.dress } : {}
});
const bodyOf$1 = (beat) => ({
  project: beat.project,
  title: beat.title,
  state: beat.state,
  since: beat.since,
  ...beat.agents ? { agents: beat.agents.map(({ costUsd: _cost, ...who }) => who) } : {}
});
const isHeartbeat = (value) => {
  if (typeof value !== "object" || value === null)
    return false;
  const v = value;
  const isText = typeof v.project === "string" && typeof v.title === "string";
  const isTime = Number.isFinite(v.since) && Number.isFinite(v.at);
  return isText && isTime && STATES$1.includes(v.state);
};
const isShared = (value) => {
  if (typeof value !== "object" || value === null)
    return false;
  const v = value;
  return typeof v.id === "string" && typeof v.name === "string" && typeof v.title === "string" && Number.isFinite(v.startedAt);
};
const agentsIn = (value, now) => (Array.isArray(value) ? value.filter(isShared) : []).map((a) => ({
  id: a.id,
  name: a.name,
  title: a.title,
  minutes: Math.max(0, Math.floor((now - a.startedAt) / MINUTE$4)),
  costUsd: Number.isFinite(a.costUsd) ? Number(a.costUsd) : 0
}));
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
const isStale = (beat, now) => now - beat.at > STALE_MS;
function scanOf(entries, own, now) {
  const chats = [];
  const gone = [];
  for (const [key, value] of entries) {
    if (!key.startsWith(KEY_PREFIX) || key === own)
      continue;
    if (!isHeartbeat(value) || isStale(value, now)) {
      gone.push(key);
      continue;
    }
    const minutes = Math.max(0, Math.floor((now - value.since) / MINUTE$4));
    const agents = agentsIn(value.agents, now);
    const plan = planIn(value.plan);
    const worn = dressIn(value.dress, "");
    const dress = worn === undefined ? undefined : sharedDressOf(worn);
    chats.push({ id: key.slice(KEY_PREFIX.length), project: value.project, title: value.title, state: value.state, minutes, ...agents.length > 0 ? { agents } : {}, ...plan ? { plan } : {}, ...dress ? { dress } : {} });
  }
  chats.sort((a, b) => RANK[a.state] - RANK[b.state] || b.minutes - a.minutes || a.id.localeCompare(b.id));
  return { chats, gone };
}
const waitingOf = (chats) => chats.filter((chat) => chat.state === "waiting");
const crewedOf = (chats) => chats.filter((chat) => (chat.agents?.length ?? 0) > 0);
const quietOf = (chats) => chats.filter((chat) => chat.state !== "waiting");
const CHATS_MAX = 8;
const CHAT_AGENTS_MAX = 6;
function listedChats(chats) {
  const listed = chats.slice(0, CHATS_MAX).map((chat) => chat.agents && chat.agents.length > CHAT_AGENTS_MAX ? { ...chat, agents: chat.agents.slice(0, CHAT_AGENTS_MAX) } : chat);
  return { chats: listed, more: chats.length - listed.length };
}

const PHASES = ["plan", "design", "delegate", "review", "close"];
const TIERS = ["fable", "heavy", "careful", "medium", "light"];
const MAX_TASKS = 200;
const MAX_AFTER = 20;
const MAX_TITLE = 120;
const UNTITLED = "savvy-flow";
const blankFlow = () => ({
  title: UNTITLED,
  total: 0,
  done: 0,
  phase: "plan",
  isFinished: false,
  tasks: []
});
const isNewFlow = (prev, input) => !prev || prev.isFinished || input.title !== undefined && clip$2(input.title.trim(), MAX_TITLE) !== prev.title;
const tierName = (v) => {
  const tier = v.replace(/^savvy-/, "").trim().toLowerCase();
  return TIERS.includes(tier) ? tier : "";
};
const cleanTasks = (tasks) => tasks?.filter((task) => task.title?.trim()).slice(0, MAX_TASKS).map((task) => ({
  title: (task.title ?? "").trim(),
  tier: tierName(task.tier ?? ""),
  after: (task.after ?? []).filter((n) => Number.isInteger(n) && n > 0).slice(0, MAX_AFTER)
}));
const mergeFlow = (prev, input) => {
  const base = isNewFlow(prev, input) || !prev ? blankFlow() : { ...blankFlow(), ...prev };
  const tasks = cleanTasks(input.tasks) ?? base.tasks;
  const total = Math.min(MAX_TASKS, Math.max(0, Math.round(input.total ?? (input.tasks ? tasks.length : base.total))));
  const done = Math.min(total || 1 / 0, Math.max(0, Math.round(input.done ?? base.done)));
  const phase = input.phase && PHASES.includes(input.phase) ? input.phase : base.phase;
  return {
    title: clip$2(input.title?.trim() || base.title, MAX_TITLE),
    total,
    done,
    phase: input.finished ? "close" : phase,
    isFinished: input.finished === true,
    tasks
  };
};
const plannedOf = (f, list) => {
  if (!f || f.isFinished)
    return [];
  const started = new Set(list.filter((a) => a.startedAt >= (f.startedAt ?? 0)).map((a) => norm(a.description)));
  return (f.tasks ?? []).map((task, i) => ({ ...task, n: i + 1 })).filter((task) => !started.has(norm(task.title)));
};

const SECOND$3 = 1000;
const MINUTE$3 = 60 * SECOND$3;
const HOUR$2 = 60 * MINUTE$3;
const FAILURE_FRESH_MS = 10 * MINUTE$3;
const roughSpan = (ms) => {
  const s = t();
  if (ms < MINUTE$3)
    return s.seconds(Math.floor(ms / SECOND$3));
  if (ms < HOUR$2)
    return s.minutes(Math.floor(ms / MINUTE$3));
  return s.hours(Math.floor(ms / HOUR$2));
};
function stuckOf(a, at) {
  const state = crewStateOf(a);
  return state.kind === "silent" ? { reason: t().quiet(roughSpan(Math.max(0, at - state.since))), since: state.since, isQuiet: true } : null;
}
const isSilent = (a, at) => stuckOf(a, at)?.isQuiet === true;
const attention = (a, reason, role) => ({
  agentId: a.id,
  name: lookOf$2(a).name,
  title: a.description || a.type,
  reason,
  role
});
const isFreshFailure = (a, at) => kindOf$4(a) === "failed" && a.endedAt !== undefined && at - a.endedAt < FAILURE_FRESH_MS;
function attentionOf(list, at) {
  const stuck = list.map((a) => ({ a, why: stuckOf(a, at) })).filter((x) => x.why !== null).sort((x, y) => x.why.since - y.why.since)[0];
  if (stuck)
    return attention(stuck.a, stuck.why.reason, "warn");
  const failed = list.filter((a) => isFreshFailure(a, at)).sort((x, y) => (y.endedAt ?? 0) - (x.endedAt ?? 0))[0];
  return failed ? attention(failed, t().failedNow, "danger") : null;
}

const FIVE_HOUR$1 = "five_hour";
const MIN_POINTS = 0.5;
const MIN_USD = 0.05;
const TENTH = 0.1;
const ONE_DECIMAL_BELOW = 10;
const readingOf = (rateLimits, usd) => {
  const window = rateLimits.find((limit) => limit.kind === FIVE_HOUR$1);
  if (!window || usd === undefined)
    return null;
  return { percent: window.percentUsed, usd, resetsAt: window.resetsAt };
};
const rateBetween = (track) => {
  const points = track.percent - track.basePercent;
  const usd = track.usd - track.baseUsd;
  return points >= MIN_POINTS && usd >= MIN_USD ? points / usd : null;
};
const trackLimit = (prev, reading) => {
  if (!prev)
    return { basePercent: reading.percent, baseUsd: reading.usd, percent: reading.percent, usd: reading.usd, resetsAt: reading.resetsAt };
  const hasReset = reading.resetsAt !== undefined && prev.resetsAt !== undefined && reading.resetsAt !== prev.resetsAt;
  if (!hasReset)
    return { ...prev, percent: reading.percent, usd: reading.usd, resetsAt: reading.resetsAt ?? prev.resetsAt };
  const carried = rateBetween(prev) ?? prev.carriedRate;
  return { basePercent: reading.percent, baseUsd: reading.usd, percent: reading.percent, usd: reading.usd, resetsAt: reading.resetsAt, carriedRate: carried };
};
const rateOf = (track) => track ? rateBetween(track) ?? track.carriedRate ?? null : null;
const WHOLE = 100;
const shareOf$1 = (costUsd, track) => {
  const rate = rateOf(track);
  const share = rate === null ? null : costUsd * rate;
  return share === null || share > WHOLE ? null : share;
};
const shareNumber = (points) => {
  if (points < TENTH)
    return `<${fixed(TENTH, 1)}`;
  return points < ONE_DECIMAL_BELOW ? fixed(points, 1) : String(Math.round(points));
};

const LIVE_DONE_MS = 20000;
const LIVE_SHOWN_MAX = 2;
const CLAIMS_MAX = 12;
function heldRuns(prev, seen, now) {
  const found = new Map(seen.map((run) => [`${run.worker}:${run.id}`, run]));
  const kept = prev.flatMap((old) => {
    const key = `${old.worker}:${old.id}`;
    const run = found.get(key);
    found.delete(key);
    if (run === undefined && old.worker === "dimi" && old.state !== "done")
      return [];
    if (run !== undefined && run.state !== "done")
      return [run];
    const endedAt = old.endedAt ?? now;
    if (now - endedAt >= LIVE_DONE_MS)
      return [];
    return [{ ...run ?? old, state: "done", endedAt }];
  });
  return [...kept, ...[...found.values()].filter((run) => run.state !== "done")];
}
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
const placeOf$3 = (path) => (DRIVE.test(path) ? path.replaceAll("\\", "/").toLowerCase() : path).replace(/\/+$/, "");
const isInside = (path, root) => root !== "" && path !== "" && (placeOf$3(path) === placeOf$3(root) || placeOf$3(path).startsWith(`${placeOf$3(root)}/`));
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
    figures.push({ ...run, origin, isThisProject: isInside(run.path, at.root) });
  }
  const rank = (one) => (one.isThisProject ? 0 : 2) + (one.state === "done" ? 1 : 0);
  const sorted = figures.sort((one, two) => rank(one) - rank(two) || two.updatedAt - one.updatedAt);
  const max = at.max ?? LIVE_SHOWN_MAX;
  return { figures: sorted.slice(0, max), enrich, more: Math.max(0, sorted.length - max) };
}
const claimsWith = (claims, claim) => [...claims, claim].slice(-CLAIMS_MAX);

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
  const count = (kind) => crew.filter((a) => kindOf$4(a) === kind).length;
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
function headOf(d) {
  const s = t();
  const crew = crewOf$2(d.list);
  const title = crew.length > 0 ? s.inChat(s.crewSay(crewCountOf(crew, d.gone))) : s.soloSay(d.running.length > 0);
  return { title, ...handedOf(crew), ...whyOf$1(d), spent: spentOf(d, crew) };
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
const whyOf$1 = (d) => {
  const step = headStepOf(d);
  return step !== undefined ? { why: t().headerWhy(step.at, step.of, step.subject) } : {};
};

const NEAR_DONE = 0.99;
const PERCENT = 100;
const isBusy = (a) => kindOf$4(a) === "working" || kindOf$4(a) === "silent";
const partialOf = (a) => {
  if (!isBusy(a))
    return null;
  if (a.stepTotal)
    return Math.min(1, (a.stepDone ?? 0) / a.stepTotal);
  const own = countTasks(a.todos ?? []);
  return own.total ? own.done / own.total : null;
};
const creditOf = (list) => {
  const parts = list.map(partialOf).filter((p) => p !== null && p > 0);
  return { sum: parts.reduce((sum, p) => sum + p, 0), isEstimate: parts.length > 0 };
};
const NO_CREDIT = { sum: 0, isEstimate: false };
const ratioOf = ({ done, credit, total, isFinished }) => {
  if (isFinished)
    return 1;
  if (!total)
    return null;
  const ratio = Math.min(NEAR_DONE, (done + credit.sum) / total);
  return ratio > 0 ? ratio : null;
};
const helpersOf$3 = (list) => list.filter((a) => a.isMain !== true);
const sinceFlow = (f, list) => list.filter((a) => a.startedAt >= (f.startedAt ?? 0));
const jobAgents = (input) => {
  const { job } = input;
  if (!job || job.isHidden)
    return [];
  return input.agents.filter((a) => job.agentIds.includes(a.id));
};
const agentsTitle = (list, asked) => {
  if (asked)
    return asked;
  const first = list[0];
  const name = first ? first.description || first.type : t().agents;
  return list.length > 1 ? t().andMore(name, list.length - 1) : name;
};
const reportLabel = (f, running) => {
  const s = t();
  if (f.isFinished)
    return s.done;
  if (f.phase === "plan")
    return s.plan;
  if (f.phase === "design")
    return s.design;
  const word = f.phase === "review" ? s.review : s.tasks;
  if (f.total)
    return `${word} ${f.done}/${f.total}`;
  return running ? `${word} · ${running} ${s.busy}` : word;
};
function reportView(f, list, input) {
  const running = list.filter(isBusy);
  const credit = f.total ? creditOf(running) : NO_CREDIT;
  const handed = new Set(list.map((a) => norm(a.description))).size;
  const launched = f.total ? Math.min(f.total, Math.max(f.done + running.length, handed)) / f.total : 0;
  const done = f.isFinished ? f.total : Math.min(f.done, f.total);
  return {
    source: "report",
    title: f.title === UNTITLED ? agentsTitle(list, input.job?.asked) : f.title,
    label: reportLabel(f, running.filter(isWorking$1).length),
    ratio: ratioOf({ done: f.done, credit, total: f.total, isFinished: f.isFinished }),
    isEstimate: credit.isEstimate && !f.isFinished,
    launched: f.isFinished ? 1 : launched,
    units: f.total,
    done,
    active: f.isFinished ? 0 : Math.max(0, Math.round(launched * f.total) - done),
    isFinished: f.isFinished,
    isWorking: running.length > 0,
    crew: helpersOf$3(input.job ? list : sinceFlow(f, input.agents)).length + plannedOf(f, input.agents).length,
    failed: 0
  };
}
function tasksView(tasks, list, asked) {
  const count = countTasks(tasks);
  const running = list.filter(isBusy).length;
  const isFinished = count.done === count.total && running === 0;
  return {
    source: "tasks",
    title: agentsTitle(list, asked),
    label: isFinished ? t().done : `${t().tasks} ${count.done}/${count.total}`,
    ratio: ratioOf({ done: count.done, credit: NO_CREDIT, total: count.total, isFinished }),
    isEstimate: false,
    launched: isFinished ? 1 : (count.done + count.active) / count.total,
    units: count.total,
    done: count.done,
    active: isFinished ? 0 : count.active,
    isFinished,
    isWorking: running > 0,
    crew: list.length,
    failed: 0
  };
}
function agentsView(list, asked) {
  const s = t();
  const running = list.filter(isBusy);
  const ended = list.length - running.length;
  const count = crewCountOf(list);
  const isFinished = running.length === 0;
  const credit = creditOf(running);
  const done = count.failed > 0 ? `${s.done} · ${s.errors(count.failed)}` : s.done;
  return {
    source: "agents",
    title: agentsTitle(list, asked),
    label: isFinished && !count.waiting ? done : s.inAsk(s.crewSay(count)),
    ratio: ratioOf({ done: ended, credit, total: list.length, isFinished }),
    isEstimate: credit.isEstimate && !isFinished,
    launched: 1,
    units: list.length,
    done: ended,
    active: running.length,
    isFinished,
    isWorking: !isFinished,
    crew: list.length,
    failed: count.failed
  };
}
function deriveJob(input) {
  const list = jobAgents(input);
  if (input.flow)
    return reportView(input.flow, list, input);
  if (!list.length)
    return null;
  const asked = input.job?.asked;
  return input.tasks.length ? tasksView(input.tasks, list, asked) : agentsView(list, asked);
}
const percentText = (view) => {
  if (view.ratio === null)
    return "—";
  const n = Math.max(1, Math.round(view.ratio * PERCENT));
  return `${view.isEstimate ? "~" : ""}${t().pct(n)}`;
};
const joinJob = (prev, id, at, asked) => {
  if (!prev || prev.isSealed)
    return { agentIds: [id], startedAt: at, isSealed: false, isHidden: false, ...asked ? { asked } : {} };
  return { ...prev, agentIds: [...prev.agentIds.filter((other) => other !== id), id] };
};
const sealJob = (prev, list) => {
  if (!prev)
    return null;
  return list.some((a) => prev.agentIds.includes(a.id) && isBusy(a)) ? prev : { ...prev, isSealed: true };
};

const TOOL = "mcp__savvy-progress__progress";
const STEP_TOOL = "mcp__savvy-progress__step";
const PANE = "savvy-agents";
const HUB_PANE = "agents";
const DIMI_PANE = "dimi";
const MAX_RUNS = 200;

const SEP = " · ";
const isOwnOpen = (value) => typeof value === "object" && value !== null && value.pane === HUB_PANE;
const toneOf$1 = (view) => {
  if (!view)
    return "idle";
  if (!view.isFinished)
    return "live";
  return view.failed ? "warn" : "ok";
};
const hubDetailOf = (view, running, others = {}, crew = []) => {
  const { waiting = 0, working = 0 } = others;
  const jobPart = view ? jobWords(view, running, crew) : "";
  const works = working > 0 ? t().chats.hubWorks(working) : "";
  const waits = waiting > 0 ? t().chats.hubWaits(waiting) : works;
  return [jobPart, waits].filter(Boolean).join(SEP);
};
function jobWords(view, running, crew) {
  if (view.isFinished)
    return endedWords(crew) ?? view.label;
  if (view.source !== "agents")
    return running > 0 ? `${view.label}${SEP}${t().hubCrew(running, 0)}` : view.label;
  const ended = view.done - view.failed;
  const failed = view.failed > 0 ? `${SEP}${t().errors(view.failed)}` : "";
  return `${t().hubCrew(view.active, ended)}${failed}`;
}
function endedWords(crew) {
  const count = crewCountOf([...crew]);
  if (crew.length === 0 || count.running + (count.quiet ?? 0) + (count.waiting ?? 0) > 0)
    return;
  const ended = count.done + (count.stopped ?? 0) + (count.ended ?? 0);
  const last = [...crew].reverse().sort((one, two) => (two.endedAt ?? two.startedAt) - (one.endedAt ?? one.startedAt))[0];
  const task = last === undefined ? "" : last.description || last.type;
  const parts = [ended > 0 ? t().hubEnded(ended) : "", count.failed > 0 ? t().errors(count.failed) : "", task === "" ? "" : t().hubLast(clip$2(task, LABEL_MAX))];
  return parts.filter(Boolean).join(SEP);
}
const LIVE_LINES = 3;
const LABEL_MAX = 160;
const LABEL_MIN = 40;
const COST_MIN = 1;
const roundCost = (usd) => `≈$${Math.floor(usd)}`;
const lineLabel = (a) => {
  const task = isMain(a) && a.lastPlain || a.description || a.type;
  const view = outsideWords(a, t());
  if (view === undefined && isMain(a))
    return `${t().mainName}: ${clip$2(task, LABEL_MAX - t().mainName.length - 2)}`;
  if (view === undefined)
    return clip$2(task, LABEL_MAX);
  const head = view.tone === "wait" ? `↗ ${view.badge} · ${view.short}: ` : `↗ ${view.badge}: `;
  return `${head}${clip$2(task, Math.max(LABEL_MIN, LABEL_MAX - head.length))}`;
};
const hubLiveOf = (agents, isCrewOnly = false) => {
  const helpers = crewOf$2(agents).filter(isWorking$1).reverse().sort((one, two) => two.startedAt - one.startedAt);
  const running = isCrewOnly ? helpers : [...agents.filter((a) => isWorking$1(a) && isMain(a)), ...helpers];
  if (running.length === 0)
    return;
  const lines = running.slice(0, LIVE_LINES).map((a) => ({
    label: lineLabel(a),
    since: a.startedAt,
    ...a.costUsd >= COST_MIN ? { value: roundCost(a.costUsd) } : {}
  }));
  return running.length > LIVE_LINES ? { lines, more: running.length - LIVE_LINES } : { lines };
};
const hubCardOf = (src) => {
  const view = deriveJob({ flow: src.flow, agents: src.agents, job: src.job, tasks: src.tasks });
  const others = { waiting: waitingOf(src.chats).length, working: quietOf(src.chats).filter((chat) => chat.state === "working").length };
  const live = hubLiveOf(src.agents, view !== null);
  const tone = !view && (others.working > 0 || live !== undefined) ? "live" : toneOf$1(view);
  const crew = view === null ? [] : crewOf$2(jobAgents(src));
  return { detail: hubDetailOf(view, crewOf$2(src.agents).filter(isWorking$1).length, others, crew), tone, ...live ? { live } : {} };
};
const isShowing = (card, shown) => card.detail === shown.detail && card.tone === shown.tone && isSame(card.live, shown.live);

const paneKept = () => ({ isHeld: false, needsDraw: true });
const NOTE_PREFIX = "pane-open/";
const noteKey = (sessionId) => `${NOTE_PREFIX}${sessionId}`;
const DAY_MS$2 = 24 * 60 * 60 * 1000;
const NOTE_FRESH_MS = DAY_MS$2;
const NOTE_TTL_MS = 7 * DAY_MS$2;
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
const SCHEME$1 = "<style>:root{color-scheme:light dark}</style>";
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
  const scheme = SAYS_SCHEME.test(inner) ? "" : SCHEME$1;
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

const motion$1 = paneMotion();
function picture(ui, placed) {
  const { Svg } = ui;
  return h(Svg, {
    key: placed.key,
    ...motion$1.pic(placed.at, placed.pic, placed.opts)
  });
}

const paneHeld = paneKept();

const CALM_LOOKS = 60;
const REST_EVERY$1 = 6;
let stirs = 0;
const stir = () => {
  stirs += 1;
};
function pacer(isLively = () => false) {
  let seen = stirs;
  let calm = 0;
  return () => {
    if (seen !== stirs || isAnyBusy() || isLively())
      calm = 0;
    seen = stirs;
    calm += 1;
    return calm <= CALM_LOOKS || calm % REST_EVERY$1 === 0;
  };
}

const now$1 = atom({ plugin: "savvy-progress", key: "now" }, 0);
const paneBeat$1 = atom({ plugin: "savvy-progress", key: "paneBeat" }, 0);
const HOME$2 = { plugin: "savvy-progress", key: "home" };
async function reportShown($, at) {
  try {
    if ((await $.state.get({ plugin: "modz", key: "isOn" })).value !== true)
      return;
    await $.state.set({ plugin: "savvy-progress", key: "shown" }, shownOf(HUB_PANE, at));
  } catch (cause) {
    $.ui.log(`savvy-progress: could not tell MODZ the pane is shown: ${String(cause)}`, { to: "debug" });
  }
}
async function openPane($) {
  stir();
  paneHeld.isHeld = true;
  const at = await $.clock.now();
  await update($, now$1, () => at);
  motion$1.reset();
  const opened = await $.ui.open({ id: PANE, title: t().pane, focus: true });
  if (opened.isPlaced)
    await reportShown($, at);
  watchWhileOpen($);
}
const watch$1 = { isOn: false, timer: null };
const WATCH_MS = 5000;
const BEAT_LOOKS = 6;
async function reopenPane($) {
  stir();
  const opened = await $.ui.open({ id: PANE, title: t().pane });
  if (opened.isPlaced)
    await reportShown($, await $.clock.now());
  watchWhileOpen($);
}
const keepNouns = ($) => ({
  isListed: async () => (await $.ui.panes()).some((p) => p.id === PANE),
  reopen: () => reopenPane($),
  redraw: () => $.ui.invalidate("ui.render"),
  note: {
    read: async () => $.store.get(noteKey(await $.session.id())),
    write: async (at) => {
      const key = noteKey(await $.session.id());
      return at === undefined ? $.store.delete(key) : $.store.set(key, at);
    }
  },
  now: () => $.clock.now(),
  log: (text) => $.ui.log(`savvy-progress: ${text}`, { to: "debug" })
});
async function pruneNotes($) {
  try {
    const entries = [];
    for (const key of await $.store.keys())
      if (key.startsWith(NOTE_PREFIX))
        entries.push([key, await $.store.get(key)]);
    for (const key of staleNotes(entries, { own: noteKey(await $.session.id()), now: await $.clock.now() }))
      await $.store.delete(key);
  } catch (cause) {
    $.ui.log(`savvy-progress: could not drop old pane notes: ${String(cause)}`, { to: "debug" });
  }
}
async function redrawPane($) {
  if (paneHeld.needsDraw)
    await $.ui.invalidate("ui.render");
  else
    await update($, paneBeat$1, (beat) => beat + 1);
}
function watchWhileOpen($) {
  if (!watch$1.isOn || watch$1.timer !== null)
    return;
  let looks = 0;
  watch$1.timer = $.clock.every(WATCH_MS, () => void lookAtPane($, ++looks % BEAT_LOOKS === 0));
}
async function lookAtPane($, isBeat) {
  const nouns = keepNouns($);
  const failed = (cause) => nouns.log(`could not redraw the pane: ${String(cause)}`);
  await watchPane(paneHeld, { ...nouns, redraw: () => void redrawPane($).catch(failed) }, isBeat);
  if (await nouns.isListed().catch(() => true))
    return;
  watch$1.timer?.cancel();
  watch$1.timer = null;
}
async function isHubDrawn($) {
  const drawn = (await $.state.get({ plugin: "modz", key: "drawn" })).value;
  return Array.isArray(drawn) && drawn.includes(HUB_PANE);
}
async function askHub($, page = HUB_PANE) {
  await $.state.set(HOME$2, { pane: page, at: await $.clock.now() });
}
async function togglePane($) {
  if (await isHubDrawn($)) {
    await askHub($);
    return true;
  }
  const isOpen = (await $.ui.panes()).some((p) => p.id === PANE);
  if (isOpen) {
    paneHeld.isHeld = true;
    await $.ui.close({ id: PANE });
    return false;
  }
  await openPane($);
  return true;
}
async function showPane($) {
  if (await isHubDrawn($))
    return askHub($);
  await openPane($);
}
const showDimiLog = ($) => askHub($, DIMI_PANE);
function onOpen(on) {
  on("command.run", { command: "agents-info" }, async ($) => {
    const isOpen = await togglePane($);
    return { text: isOpen ? t().opened : t().closed };
  });
  on("session.attach", async ($, e, next) => {
    const done = await next(e);
    if (e.surface !== "desktop")
      return done;
    await restorePane(paneHeld, keepNouns($));
    if (!watch$1.isOn) {
      watch$1.isOn = true;
      await pruneNotes($);
      watchWhileOpen($);
    }
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "modz", key: "open" }, async ($, e, next) => {
    const done = await next(e);
    if (!isOwnOpen(e.value))
      return done;
    if (await isHubDrawn($))
      $.clock.after(0, () => void askHub($).catch((cause) => $.ui.log(`savvy-progress: could not ask MODZ for the page: ${String(cause)}`, { to: "debug" })));
    else
      await openPane($);
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "modz", key: "stage" }, async ($, e, next) => {
    const done = await next(e);
    stir();
    if (isOffStage(e.value, HUB_PANE) || paneOf(e.value) === HUB_PANE && await isHubDrawn($)) {
      paneHeld.isHeld = true;
      await $.ui.close({ id: PANE });
    }
    return done;
  }).catch(($, e, next) => next(e));
}

const MINUTE$2 = 60 * 1000;
const REST_MS = 10 * MINUTE$2;
const TURNS_KEY = "crab/turns";
const restingCrab = (turns) => ({ mood: "sleeping", turns, endedAt: 0 });
const started$1 = (crab) => ({ ...crab, mood: "working" });
const ended = (crab, end) => {
  const isAnswer = end.reason === "answer";
  return { mood: isAnswer ? "happy" : "worried", turns: crab.turns + (isAnswer ? 1 : 0), endedAt: end.at };
};
const rested = (crab, now) => {
  const isAwake = crab.mood === "happy" || crab.mood === "worried";
  return isAwake && now - crab.endedAt >= REST_MS ? { ...crab, mood: "sleeping" } : crab;
};
const isIdleMood = (mood) => mood !== "working";
const turnsFrom = (value) => typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : 0;

const NO_TALLY = { tokens: 0, busyMs: 0, turns: 0, lastCost: 0, costBefore: 0 };
const SECOND$2 = 1000;
const MINUTE$1 = 60;
const HOUR$1 = 60 * MINUTE$1;
const spanText = (ms) => {
  const s = Math.round(ms / SECOND$2);
  const words = t();
  if (s >= HOUR$1)
    return `${words.hours(Math.floor(s / HOUR$1))} ${words.minutes(Math.floor(s % HOUR$1 / MINUTE$1))}`;
  if (s >= MINUTE$1)
    return `${words.minutes(Math.floor(s / MINUTE$1))} ${words.seconds(s % MINUTE$1)}`;
  return words.seconds(s);
};

const TROPIC = 23.5;
const GROUNDS = { tropic: "beach", desert: "sand", mountain: "meadow", plain: "meadow", north: "meadow" };
const groundOf = (sky) => GROUNDS[sky.where ?? "coast"] ?? "park";
const isBeach = (sky) => groundOf(sky) === "beach";
const isSandy = (sky) => isBeach(sky) || groundOf(sky) === "sand";
const isWhite = (sky) => sky.isWhite ?? sky.weather === "snow";
const MOON = { month: 29.530588853 * 86400000, isNewAt: Date.UTC(2000, 0, 6, 18, 14), steps: 8 };
const moonOf = (now) => Math.round(((now - MOON.isNewAt) % MOON.month + MOON.month) % MOON.month / MOON.month * MOON.steps) % MOON.steps;
const DAY_MS$1 = 86400000;
const RAD = Math.PI / 180;
const J2000 = 2451545;
const UNIX_EPOCH_JULIAN = 2440587.5;
const RISE_ANGLE = -0.833 * RAD;
const TILT = 23.4397 * RAD;
function sunTimes(now, place) {
  const turn = -place.lon / 360;
  const days = Math.round(now / DAY_MS$1 + UNIX_EPOCH_JULIAN - J2000 - 0.0009 - turn) + 0.0009 + turn;
  const anomaly = RAD * (357.5291 + 0.98560028 * days);
  const centre = RAD * (1.9148 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly) + 0.0003 * Math.sin(3 * anomaly));
  const longitude = anomaly + centre + RAD * 102.9372 + Math.PI;
  const noon = J2000 + days + 0.0053 * Math.sin(anomaly) - 0.0069 * Math.sin(2 * longitude);
  const tilt = Math.asin(Math.sin(longitude) * Math.sin(TILT));
  const lat = place.lat * RAD;
  const cos = (Math.sin(RISE_ANGLE) - Math.sin(lat) * Math.sin(tilt)) / (Math.cos(lat) * Math.cos(tilt));
  if (cos > 1)
    return "night";
  if (cos < -1)
    return "day";
  const half = Math.acos(cos) / (2 * Math.PI);
  const toMs = (julian) => (julian - UNIX_EPOCH_JULIAN) * DAY_MS$1;
  return { rise: toMs(noon - half), set: toMs(noon + half) };
}
const clockTimes = (now) => ({ rise: new Date(now).setHours(6, 30, 0, 0), set: new Date(now).setHours(18, 30, 0, 0) });
const GLOW_MS = 45 * 60000;
const STEPS = 120;
const stepped = (at) => Math.round(Math.min(1, Math.max(0, at)) * STEPS) / STEPS;
function skyOf(now, place) {
  const times = place === undefined ? clockTimes(now) : sunTimes(now, place);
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
function placeFromText(text) {
  const [lat, lon] = (text ?? "").split(",").map(Number);
  if (lat === undefined || lon === undefined || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180))
    return;
  return { lat, lon };
}
const ZONE_PLACE = /^([+-])(\d{2})(\d{2})(\d{2})?([+-])(\d{3})(\d{2})(\d{2})?$/;
const degrees = (sign, deg, min, sec = "0") => (sign === "-" ? -1 : 1) * (Number(deg) + Number(min) / 60 + Number(sec) / 3600);
function placeOfZone(zoneTab, zone) {
  const row = zoneTab.split(`
`).find((line) => line.split("\t")[2] === zone);
  const found = ZONE_PLACE.exec(row?.split("\t")[1] ?? "");
  if (found === null)
    return;
  const [, latSign = "+", latDeg = "0", latMin = "0", latSec, lonSign = "+", lonDeg = "0", lonMin = "0", lonSec] = found;
  return { lat: degrees(latSign, latDeg, latMin, latSec), lon: degrees(lonSign, lonDeg, lonMin, lonSec) };
}

const CITIES = {
  istanbul: { lat: 41.02, lon: 28.97, km: 70, name: "Istanbul", tr: "İstanbul", zone: "Europe/Istanbul" },
  ankara: { lat: 39.92, lon: 32.85, km: 45, name: "Ankara" },
  izmir: { lat: 38.42, lon: 27.14, km: 45, name: "Izmir", tr: "İzmir" },
  london: { lat: 51.51, lon: -0.13, km: 45, name: "London", tr: "Londra", zone: "Europe/London" },
  paris: { lat: 48.86, lon: 2.35, km: 40, name: "Paris", zone: "Europe/Paris" },
  berlin: { lat: 52.52, lon: 13.4, km: 40, name: "Berlin", zone: "Europe/Berlin" },
  newyork: { lat: 40.71, lon: -74.01, km: 45, name: "New York", zone: "America/New_York", also: ["nyc", "new york city"] },
  sanfrancisco: { lat: 37.77, lon: -122.42, km: 60, name: "San Francisco", also: ["sf"] },
  tokyo: { lat: 35.68, lon: 139.75, km: 50, name: "Tokyo", zone: "Asia/Tokyo", also: ["tokio"] }
};

const ROWS$6 = "c38p2m3p7mc31m16pm4p4m5p57c38p12c154m7p16c25p167m6p38m2p12c74|c42p7m2c34m3c3m7p2m12p19mp37c37p14c10mc142m5c6p10c23p168m5p53c40m2c35|c47pm3c41m7p4m11p1" + "3m5p37c36p14c11mpc141m3c8p9c16p176m2p4m5p15m2p7m2p19c40m2c37|c47m2c44m22p58c34p12c9p5c152p7c18p181m10p15m7p17c40m3c37|c94m10p2m9p58c35p25c152p7c18p168" + "m4p5m16p14m6p15c40pm4c37|c94m8p5m8p59c34p27c115pc35p6c18p167m3p3m20p9m9pm2p9m3c39p3m4p2c36|c96m10p2m7p59c34p27c115p2m2c33p4c13pc5p166m3p2m22p4m2p3m9p2" + "m4p7mc40m9c36|c99m17p66c26p27c116p2c34pc15p173m27pm4p9m6p2m6pm2c40m9c37|c99m18p67c24p28c116pc51p172mc4m21p5m3p7m7p2m4pc42m9c38|c101m9p2m6p69c20p31c114" + "p3c49p172mc4m11p26m5p2m5c43m9c38|c101m7p7m7p71c12p35c114p2c48p131m2pmp9m7p2m2p17c5m4p3m2p31m9c43m7c40|c101m6p9m7p71c9p37c104p2c9p2c38pc5p134m5p6m13p16" + "c6m3p25m3p11m7c43m6c41|c102m7p6m10p69c9p36c102p5c9p4c20p2c4pc7p143m6p5m15p12c6m4p38m10c41m6c41|c104m4p7m12p67c10p35c4pc99p4c8p4c19p159mpm25p8c8mp47m4p" + "2c4p2c33m3c44|c105m6p4m14p65c10p43c96p3c7p6c13p166m12p4m11p6c7mp45m8p9c33m2c44|c106m5p6m13p65c9p43c95pc10p9c8p165m18pm13pc9m3p44m2pm5p9c33mc45|c106m10" + "p2m13p65c8p40c111p5c10p157m39c8p48mp3m6p3mpmp3c79|c108m9pm13p67c6p37c114p5c9p156m41c7p49mp3m6p3m5c80|c110m22p108c127p18m2p3m2p133m36pm10p54m8p2m2p2c80" + "|c112m20p93c139p29m2p130m20p4m7p2m3pm3p3m2p4m2p2m2p5mp41m7p2mp3c5m2c73|c114m19p92c139p33m4p123m32p3m12p3m3pmp3m4p42m3p4m3pmc5m2c73|c115m19p48c4p36c23p" + "2c114p36m5p4mp117m28p6m3p2mpm5p4m2p5m2p41m2p8m3p2mc80|c116m18p47c8p32c24p6c107p18m2p8m2p9m6pm6p115m20p6m3p4m5p10m4p56m3p3c81|c116m20p43c12p25m3c6p2c17" + "p8c106p15m4p13mp15m6p116m17p3mp2m2pm9p10m2pmp55m6c82|c116m5p5m10p41c15p26c5p4c129p18m3p2m14p13m7p109m25pm2pm12p23d6p40m3pmc83|c113m8p6m16p32c17p25c4p7" + "c129p15m21p15m5p21c5p21c7p15d5p34m13p3m11pm16p19d12p5m2p29m2pmc84|c113pm7p6m16p32c18p24c3p9c129p13m20p13m4pm5p7c4p5c9p19c10p13d8p35m10p4m27p17d14p5mp2" + "9m5c84|c113pm7p2m18p34c6p3c16p30c129p11m21p13m4p2m4p6c8pc9p18c12p12d11p5d7p18m2pm9p7m26p14d16p34m5c85|c113pm27p43c17p27c131p6m4pm14c4m3p13m10p4c10pc9p" + "16c14p11d13p3d10p15m11p12m23p13d17p21m3p12m2c86|c113m33p37c19p8c3p12c134p5m13p4mp2c6mp12m11p4c10pc7p17c14p12d15pd10p11m14p8mpm24p3d29p21m2p13c88|c113p" + "m33p4mp31c8pc10p5c6p10c136p5m12pc2m3p2c7m5p7m3p11c20p15c12p14d29p8m13p10m14d3m9d31p20m3p13c89|c113pm5pm27p4m3p29c6p2c19p2m2p3mp2c139p6m10c6m3c8m8p2m3p" + "11c24m6p6c12p13d31p7m19pm3p4m10d43p2m2p16m3p12c90|c113m5p6m11pm11p4m3p29c5p3c7p2c9p3mp4mc140p6m3c3m3c9m2c10m12p10c25m7p5c11p12d21md10mp6m35d45m2p18m2p" + "5mp2mpm2c15m3c73|c113m3p9m9pm12p36c6p2c7pc10p4mp4c140m7c17p3mc10m14p5c28m11c12p10d22m3d7m43d44m2p21mpm2c4mc17m3c73|c112m8p2m2pm5p4m10p3m3p33c6p5c13p6m" + "p3c126p2m7p4m9c18p2m2c11m15pc30m10c12p8d24m43p2m7d44pm3p19m2pmc24mc74|c113m3pm4pm3p3m12pm2p5m2p33c6p3c11p8mp5c126m5p5m4pm7c20m2c12m12p3c31m10c14p4d26m" + "47p2md44p2m3p17m4c101|c113m4pm2p2m4pm3p2m2pm3p8m2pm2p33c4p4c9p10mp4c127m4p8m3p3m3c23mc12m11p4c30m10c15p2d26m42p8md36p11m2p17m3c102|c113m15p3md2pm6p4m5" + "p34c3p5c6p14c132mp6m3p2m4pc28m2c9m8c4p2c12m4c14m13c14pd25pm25p10m5p2mp8d35p7m7p4c2p8m6c102|c113m9pm9d2m8p3m6p60c133mp4m5pmpm3c31m2c7m7c17m9c10m14c14d2" + "6pm22p24m3pmd30m7p2m7p5c5p6m6c103|c113m9pm9d2m9pm6p61c133m8p3mpm2c42m3c16m35pm2c12pd25m23p4d12p14m2d31pmp2m11pc7p6m4c26mc78|c114m8pm5p2m3pm17p59c133p5" + "m2p7mc44m2c12m7p5mp2m2p2m20p3c10m2p2d23m23p2d15p5m17d26p2m8p5c14m2c27m2c77|c114m2pm5pm11pm16p49m2p4c137p15c45m2c10m4p12m2p2m22c12mp3d21m18p5d18p2m23d2" + "2pm8p4c17m2c27m2c77|c115mpm35p47m3p4c137p15c45mc11m5pm2p7m3pm23c12p3m3d18m21p2d18pm27d20m8p4c18pmc27mc78|c116p2m33p47mp2m2p3c137p10m5c57m10p3m29c12p3m" + "4d16m22p3d15m12p3m18d4pd12m7p5c19p3c24mc79|c116m35p55c137p8m5c60m9p2m12pmp2m14c12p2m7d13pm24p3d11m14p5m17dmp3d11m7p6c19p2c24mc79|c117mpm6d8m20p53c142p" + "2m5c62m18p4m18c12m11d10p8m22p3d4m18p4m23p8dm5pm2p8c18pmc22m2c79|c117m2pm7d3md2m10p3m5pmp53c213mc5m2c6mp11m15c9m12d8p3m39p2m15p7m17p9m4pm3p9c17p2mc19m3" + "c80|c118m2pm6dm2d3m4p4m2p3m5pmp41m5p8c159m4c2p2m2pm3c53p15m9pm4c4m6pm10d4p2m40p5m2p6m30p9m4pm2p11c15p4c16m6c80|c119mp2m5d6mp2m2p4mp2m7p40m5p9c156m3p3m" + "6p2mp2mc53p16m5p4m15pm9p3m40p20m23p3m2p5m6pm2p10c16m3pc15m6c81|c120m3d8mdmpm3p6m4pm2p40m5p10c153m4p4m2pm4p4mp2c52p2m2p12m5p3m5pm6d4m10p2m41p22m2p5mp2m" + "11p2m3p3m11p10c16mc20mc84|c122md8md2m5p6m3p44m3p9c145mc3mc4m2p8m2pm7p2c53p3m2p12m12p4d8pm2p2m3pm34p2m4p8mp26m4p2m7pm12p14c122|c124m5d6m4pm3p2mdp55c146" + "p2m6p10m3d9pc54mp6dp10m15d8pm4pm2pm42p5m3p4m2p11mp8mpm3pm20p13c122|c126m2d20m2d2p49c147m6p13d12c53m2d11p6m16dm2d2mdm7pmpm20pm21pm3pmp5m2p2m3p6m2p10m2p" + "2m20p14c120|c127md20md3p48c146pm7p11d16c51m2d18m2dm17d4m5p3m20p3m28p6m2pmp4m2p2m2p7m2p3m18p15c120|c127md20md4p46c145p3m6p6mp2d20pc19d4c25m2d21m9pm8d5m" + "5p2m12pm4p2m2p4m16p3mp6m2p8mp4m7p4m2p2m17p19c119|c127m2d24p44c146p3m8p3m2pd23pm3pc12d8c23mpd22p2m7p2m6d6m4p3d3mdm5p2m4p2m2p6m20p2m5p7m3p2m9p2m23p17c11" + "9|c128md25p43c145p2m8p4md28p5c10d10c20m2p2d21p3m15d5m4pd8m4p2m4p11m25p9m24p4m10p17c119|c128m2dcd24p40c145m9p2d37pc10d16c12d3mp3d20p4m16d4m3pd9m3p2m4p1" + "2m25p4m27p7m8p6m4p8c118|c129mdc3d5md18p24c3pc2p8c146m8d41p2c7d27c2dm2p5d18p4m17d4m2d18mp12m25p2m4p3m21p8m7p8m3p7c119|c129mdc3d5m4d16p20c11pc3p2c146m7d" + "44p3c2d29p2dm2p5d24m3d9m3d4m2d12m3d3mp6d4p3m20p2m2pm5pm22p8m8p14m2p2c119|c135d4m5d15p11c8pc15p3c145m4d50pd30p2dm2p5d21c2d2m2d9m4pdm3d12m3d3mp4d7p4m52p" + "6m9p14mp3c119|c135d5m4d11m2p12c26p2c144m4d82m2c2mp5d20c4d2m2d8m5pm4d11md5mp2d9p5m51p5m6p10m2p4mpmp5c117|c136d4m4d11m3p8c30pc143p2d85c3m2p5d20c4d3m2d7m" + "5pm4d11md5pd10p9m49p2m7p11m2p5m6c118|c137d3m4d12mp8c31p2c140d89c4mp5d21c4d11m9d12md16p11m51p4mp16m7c119|c133mc5dm4d13p8c31p2c136d93c5m3p2d22c4d9m3p2m5" + "d12md15p14m49p4mp2m3p11m7c119|c133mc7m4d13p7c31p3c134d95c5mp3d23c5d8c2m2p4md27p20m20pm20p2mp7m2p5m2p4m3pm3c120|c142m6d11mp5c32p2c134d95c6m2pd24c5d7c2m" + "7d25p25m15p2m18p2m2p9m3p4m2p4mp2m3c121|c142pm6d10m2p4c32p2c132d98c5m3d26c9dc2m7d24p40m22pm3p3m2p2m6pm3p6mpm2c121|c143pm5d9m3p4c33pc131d99c6m2d27c7d2c7" + "m2d23p36m26p2m3pmp3mpm10p4m2pm2c122|c144m6d3m3d2m3p3c166d100c5m2d27c6d3c9d22p37m10p2m12p3m5p3m13p4m4c123|c145m6d2mpm8pc166d100c6md27c4d5c20d10p42m5p2m" + "pm10p4m6p6m8p5m3c124|c147m4p3mp4m4pc165d102c6d36c21d6p45m4p5m20p5m2pm5p6m2c125|c148m4p5m6pc165d102c6d36c25p29m2p16m4p5m14p2m4p5m2p11mc127|c149m4c5m6c1" + "64d103c6d36m3c69m4c3m20c19mc128|c149m5c4m4c165d105c5d36m4c68m4c3m10cm10c147|c150m5c3m4c165d107c4d35c3d2c54mc12m5c2m4cm6cm7c149|c150m5c3m5c163d108c3d36" + "c3d3c53mc12m4c3m4cm6c2m5c150|c150m5cm2cm5c162d66md41c4d2md32c4dc68m3c3m4cm6c3m4c150|c150m3c4mc2m5c161d66m2d41c3d2m2d31c73m3c3m5cm5c3m5c149|c150m4cmc2m" + "7c162d67mdm2d37c4d2cmd30c54m2c19mc3m8cmcm8c149|c151m15c161d69m2d37c5d2cmd29c33m2c17m2cmc19m2c2m8cm10c149|c153m14c48m4c108d108c6d2m2d28c34mc18mcmc19m2c" + "2m8cm9c150|c154m13c49m4c108d107c7dm2d28c34mc16mcmc22mc3m7cm10c149|c157m11c160d108cdc4d2m2d27c34mc15m3c24mc2m5c7m2cm3c149|c158m11c5mc153d107mcdc5dcm2d2" + "6c34mc15m2c28m5c2m3c7m2c30m2c116|c161m17c149d108m2cdc4d2cmd24c36mc47m4c2m3c38m2c116|c164m14c149d109mcdc4d3md21cdc86m3c2m3c38m2c116|c167mc5m5c3mc145d26" + "cd83md3c4dcmd18c90m3c2m3c9mc28mc117|c175m7c145d24c2d84mc9m3c9m2c95m3c14m3c25mc118|c176m15c139d21cd85mc9m4c3m6c96m3c12m5c144|c177m13c144d2c13dc5d77c2d2" + "m4d2c5m6cm4c99m2c3mc9m5c143|c180m9c167d76c2d2m4d3c4m8c103mc3m2c9m4c143|c182m8c188d53c2md2m5d3c3m5c58mc47mc17m2c142|c186m4c189d52c2m8d4c3m2c60mc47mc18m" + "c142|c187m2c193d48c3m8d5c65mc46mc6mc10m2c142|c334m2c51d42c3m9d6c119m2c6mcm2c142|c334m2c51d40c4m10d5c66m4c51mc7m2c143|c334mc52d5cd2c2d30c4m10d6c66m2c60" + "mc144|c189m2c21m4c3m4c111m2c52d4c2d2c4d27cm13cd5c10m4c52m2c205|c190m2c19m4c4m4c112mc52d4c3dc3d3cd24cm13c4m2c5m3c58m3c204|c192mc20m2c4m8c5m2c100mc43mc3" + "4d13c2m24c62m2c204|c212m3c4m3c154m4c38dc8m3cm14c69m2c204|c212m3c3m2c157m2c4m3c42m2c2m12c276|c204mc6m8c164m2c3mc39m13c169m2c108|c205m13c163m8c40m13c79m" + "c87m3c108|c206m11c164m4c3m2c39m14c78m2c86mc110|c206m11c10m3c149m5c45m13cmc77m2c86mc110|c206m11c9m5c3m6c138m5c46m11c3m2c117mc157|c207m10c9m5cm6cm2c138m" + "3c47m10cm2cm2c117m2c29mc126|c207m9c9m7c2m3cm4c136m4c47m2cm4cm2c2m2c119m2c29mc126|c206m9c10m2cm5c5m4c137m3c45mc4dm3c2m2c2mc109m3c7m2c28m3c125|c206m8c11" + "m2cm6c2m4c140m2c43m4c2d4m2c117mc7m2c26m4c126|c206m7c15m4cm2c190m5cd6mc117mc7mc25m4c127|c206m7c15m5c195m3d7mc117mc6mc24m5c127|c206m7c17m3c188m2c6m2d8c1" + "17m3c28m7c126|c205m6c20m3c187m2c6m2d9c118m2c27m7c126|c204m7c17mc4mc2mc183m3c6m3dmd6c118m2c27m7c126|c203m6c18m2cm4c2mc183m2c6m8d5c118mc19mc6m8c126|c203" + "m4c20m3c2m2c185m3c6m8d4c119m2c18m2c5m7c127|c201m5c22m2c187m4c9m7c123m2c23m5c130|c201m5c211m4c10m5c125mc20mcm3c133|c201m5c211m3c11m6c125mc18m2cm2c134|c" + "201m4c211m5c10m3c2mc125mc62m2c93|c201m4c211m5c9m4cmc127mc36mc24m3c92|c201m4c209m6c10m3c130m2c26mc8m3c33mc83|c201m4c211m4c10m7c127m2c24m2c7mc36m3c81|c2" + "01m4c211m4c10m6c129mc67m6c81|c200m5c72m2c136m6c8m3c134m2c64m9c3mc75|c199m6c72m2c137m4c9m3c2m4c129mc65m11c76|c199m6c212m3c15m3c130m2c66m14c70|c199m8c21" + "0m2c221m11c69|c200m8c210mcmc13m2c206m9c69|c200m8c210m4c11m3c208m9c67|c201m8c208m3c12m4c138m2c69m8c67|c202m7c208mcm5c7m5c140mc69mcm5c67|c203m6c205m2c2m" + "7c4m5c148m3c68mc66|c203m6c204m2c3m7cm2cm4c221mc65|c204m5c204m2cmc4m2cm10c220m2c64|c204m8c177mc22m5c9m7c222mc64|c205m7c177m2c20m6c9m5c289|c205m7c176m2c" + "21mc2m3c8m6c289|c206m7c202mc9m6c289|c206m8c60m2c148mcm5c7m2c280|c207m10c57mc113m2c33m2cm5c8mc280|c207m11c57mc112m2c32m2c3m2c291|c208m11c56mcmc108dcm2c" + "32mc4m3c290|c209m13c42m2c9m3c107dc2m2c31m2c4m4c289|c209m15c40m2c9m3c107dc2mc31m2c6m3c27mc261|c209m16c39m2c13m2c103d2cm2c30m2c7m3c26m3c260|c210m15c40mc" + "13mc104d2m2c30m2c6mcm2c27m3c260|c211m16c38mc118d2mdc30m2c3m2cm4c3m2c21m3c261|c213m7c2m6c155d6c28m2c9m4c25m2c261|c215m6cm7c154d2m2d5c24mcm6c5m3c23m3c26" + "2|c217m5cm7c153d2mcd6c21m2c2mc35m3c263|c218m4c2m8c151d2m2cd6c20mc38m3cmc262|c219m4c2m9c37mc111d2mc2d6c19m2c10m2c23mcm3c2mc262|c220m4c2m8c37m2c111d2m2c" + "d6c30m2c23mc6mc262|c220m3c3m8c38mc2mc108d3mcd6c29m3c23mc5m2c148d10c5d4c95|c220m3c3m8c38m3c110d2mc2d5c30m2c23m2cm4c147d13c3d6c94|c219dcm3d2m8c39m6c107d" + "2c3d5c28m3c24m6c146d14c3d6c94|c219dcm3d3m7c39m6c107d3c2d5c13d4c10m4c24m6c145d38c80|c219d2m3d2cm7c39m5c108d3c2d6c11d5c12mc25m5c146d38c80|c220dm4cm8c39m" + "cmc111d3c2d8c10dc42m3c146d38c80|c221m13c32mc5mcm3c111d2mcd16c45m3c146d38c80|c220dm12c33mcm8c112d2mcmd16c44m2c147d38c80|c220dmdm9c35m4c118d2m2d16c10m2c" + "33mc147d38c80|c220dmdm9c157d2m2d17c10mc32m2c147d38c80|c220dmdm9p34c123d2m2pd17p8m2p9c18p3m3c134p14d38p21c59|c220m12p31m2c124d3mp2d16p8m3p8c19p2m3c134p" + "14d38p22c58|c220m12p30m2c125d3mp3d15p8m4p4c22p3mc135p14d38p23c57|c220m11p31c127d3mpmp2d14p7m5p2c164p13d38p24c56|c218dcm11p31c127d4pmp2d14p9m3p2c164p13" + "d38p25c55|c218d2m11p30mc128d4p4d13p10m2p2c164p13d38p25c55|c218dm12p28mpmc129m2d2p3d13p10m3pc164p13d38p25c55|c218dm11p29mpmc130m3pmd14p9m4pc164p13d38p2" + "6c54|c219m11p30m2c130m5pd13p8m5c165p13d38p24m2c54|c219m11p30m2c132p5d12p7m2p2m2c166p12d38p24m2c54|c219m11p29mc134mp6dpd8p5m7c167p12d44p18m2c54|c218m9p" + "m2p27m3c135mp8d7p4m7c169p11d44p16m4c54|c218m9p4m2p25mc136mp13d2p4m6c170p11d45p15mpm2c54|c218m10p2m3p24c139mp13dp3m7c170p11d44p16mpmc55|c218m10pm4p23c1" + "40m2p16m6c171p50d4p17mpmc55|c218m14p23c142m2p15m4c174p27c5p37m4c55|c218m7p4m3p23c143m2p9m9c174p23c12p35m3c55|c218m5p4m5p23c143m3pm4pm9c176p18c19p33m2c" + "56|c218m5p4m4p23c144m5p6m6c177p16c21p5c3p24mpc57|c218m5p4m2pmp22c145m7p8c179p15c24p3c3p20mp2m2c58|c218m4pmp28c146m6c188p7c32pc5p20mp2m2c58|c217m7p18c5" + "p4c342p4c41p22mc59|c217m7p18c396p22mc59|c217m7p19c396p17m2p2c60|c216m9p19c396p15m4c61|c216m8p20c397p13m5c61|c215pm7p22c396p11m7c61|c215pm7p22c396p10m8" + "c61|c214m9p21c399p5c3m3c66|c214pm7p19c479|c214pm5p14c476m4c6|c215m6p13c476m3c7|c215m5p14c477m2c7|c214m5pmp3mp9c486|c214m5p6m2p2c491|c215m4p6m3pc491|c2" + "16m3p3mp2m3pc422m5c49m2c13|c216m3p2m5p3c423m3c49m2c14|c216m3pm6p3c423p2c50mc15|c215m4p2m4p4c474m2c15|c215m3p3mp6c473m2c17|c215m2p3m2p6c471m3c18|c215m4" + "p2mp4c471m4c19|c215m2p4mp3c471m5c19|c214m4p6c471m5c20|c214m4p6c496|c214m5pm3pc496|c213m6p3mp2c495|c214m4p4mp4c493|c214m4p7c495|c212m7p5c496|c212m6p6c4" + "96|c213m6p4c497|c213m6p2c499|c213m4p4c499|c215mp5c499|c216p5c499|c216p3c501|c720|c720|c720|c223mc496|c224mc495";
const NORTH = 60;
const PER_DEGREE = 2;
const RUN$2 = /([cdmp])(\d*)/g;
function landAt({ lat, lon }) {
  const row = ROWS$6.split("|")[Math.floor((NORTH - lat) * PER_DEGREE)];
  if (lat > NORTH || row === undefined)
    return;
  let left = Math.floor(((lon + 180) % 360 + 360) % 360 * PER_DEGREE);
  for (const [, land, count] of row.matchAll(RUN$2)) {
    left -= count === "" ? 1 : Number(count);
    if (left < 0)
      return land;
  }
  return;
}

const ALIASES = { "Asia/Istanbul": "istanbul", Turkey: "istanbul", GB: "london", Japan: "tokyo", "US/Eastern": "newyork" };
const KM_PER_DEGREE = 111.2;
const kmTo = (place, city) => Math.hypot(place.lat - city.lat, (place.lon - city.lon) * Math.cos(city.lat * Math.PI / 180)) * KM_PER_DEGREE;
const POLAR = 60;
const LANDS$1 = { c: "coast", d: "desert", m: "mountain", p: "plain" };
function whereOf(place) {
  if (place === undefined)
    return "coast";
  const town = Object.entries(CITIES).find(([, city]) => kmTo(place, city) <= city.km)?.[0];
  if (town !== undefined)
    return town;
  const far = Math.abs(place.lat);
  if (far >= POLAR)
    return "north";
  const land = LANDS$1[landAt(place) ?? "c"];
  return land === "coast" && far < TROPIC ? "tropic" : land;
}
function placeKnown(zone) {
  const city = CITIES[ALIASES[zone] ?? "istanbul"];
  const found = ALIASES[zone] === undefined ? Object.values(CITIES).find((one) => one.zone === zone) : city;
  return found === undefined ? undefined : { lat: found.lat, lon: found.lon };
}
const SEASONS$1 = ["winter", "spring", "summer", "autumn"];
const WARM_DESERT = 35;
function seasonOf(now, place) {
  const far = Math.abs(place?.lat ?? 45);
  if (far < TROPIC || far < WARM_DESERT && whereOf(place) === "desert")
    return "summer";
  const quarter = Math.floor((new Date(now).getMonth() + 1) % 12 / 3);
  return SEASONS$1[(quarter + ((place?.lat ?? 0) < 0 ? 2 : 0)) % SEASONS$1.length] ?? "summer";
}

const WEATHER_EVERY_MS = 15 * 60000;
const WEATHER_AGAIN_MS = 3 * 60000;
const weatherUrl = (place) => `https://api.open-meteo.com/v1/forecast?latitude=${place.lat.toFixed(1)}&longitude=${place.lon.toFixed(1)}&current=weather_code,wind_speed_10m,snow_depth`;
const KINDS = [
  [0, "clear"],
  [2, "cloudy"],
  [3, "overcast"],
  [45, "fog"],
  [51, "rain"],
  [71, "snow"],
  [80, "rain"],
  [85, "snow"],
  [95, "storm"]
];
const CODE_MAX = 99;
function currentOf(text) {
  try {
    return JSON.parse(text)?.current;
  } catch {
    return;
  }
}
const WIND_FROM = { breeze: 20, strong: 39 };
function windOfText(text) {
  const speed = currentOf(text)?.wind_speed_10m;
  if (typeof speed !== "number" || !(speed >= 0))
    return;
  if (speed >= WIND_FROM.strong)
    return 2;
  return speed >= WIND_FROM.breeze ? 1 : 0;
}
function weatherOfText(text) {
  const code = currentOf(text)?.weather_code;
  if (typeof code !== "number" || !(code >= 0 && code <= CODE_MAX))
    return;
  return KINDS.findLast(([from]) => code >= from)?.[1];
}
const LIGHT$2 = [51, 53, 56, 61, 66, 71, 77, 80, 85];
const HEAVY = [65, 67, 75, 82, 86, 96, 99];
const WHITE_FROM = 0.01;
function airOfText(text) {
  const { weather_code: code, snow_depth: deep } = currentOf(text) ?? {};
  return {
    ...typeof code === "number" && code >= 51 ? { force: LIGHT$2.includes(code) ? 0 : HEAVY.includes(code) ? 2 : 1 } : {},
    ...typeof deep === "number" && deep >= 0 ? { isWhite: deep >= WHITE_FROM } : {}
  };
}
const isWeatherOn = (env, answer) => env === "on" || env === "off" ? env === "on" : answer === "on";
function cityOfZone(zone) {
  const parts = zone.split("/");
  const city = parts.at(-1)?.replaceAll("_", " ").trim();
  if (parts.length < 2 || parts[0] === "Etc" || city === undefined || !/^[\p{L} .'-]+$/u.test(city))
    return;
  return city;
}
const geocodeUrl = (city) => `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=10&format=json`;
const isLat = (value) => typeof value === "number" && Math.abs(value) <= 90;
const isLon = (value) => typeof value === "number" && Math.abs(value) <= 180;
function placeOfGeocode(text, zone) {
  let results;
  try {
    results = JSON.parse(text)?.results;
  } catch {
    return;
  }
  if (!Array.isArray(results))
    return;
  const found = results.find((one) => one?.timezone === zone && isLat(one.latitude) && isLon(one.longitude));
  return found === undefined ? undefined : { lat: found.latitude, lon: found.longitude };
}

const agents$3 = atom({ plugin: "savvy-progress", key: "agents" }, []);
const crewIndex$2 = atom({ plugin: "savvy-progress", key: "crewIndex" }, []);
const crab$5 = atom({ plugin: "savvy-progress", key: "crab" }, restingCrab(0));
const asking$1 = atom({ plugin: "savvy-progress", key: "asking" }, false);
const tally$1 = atom({ plugin: "savvy-progress", key: "tally" }, NO_TALLY);
const HOME$1 = { plugin: "savvy-progress", key: "home" };
const outsideLive = atom({ plugin: "savvy-progress", key: "outsideLive" }, { runs: [], root: "" });
const outsideClaims$2 = atom({ plugin: "savvy-progress", key: "outsideClaims" }, []);
const TEAM_SHOWN = { plugin: "savvy-progress", key: "teamShown" };
const ZONE_TAB = "/usr/share/zoneinfo/zone.tab";
const placeKey = (zone) => `place:${zone}`;
async function isWeatherAsked($) {
  let answer;
  try {
    answer = (await $.state.get({ plugin: "skins", key: "weather" })).value;
  } catch {
    answer = undefined;
  }
  return isWeatherOn(await $.env.get("MODZ_WEATHER"), answer);
}
async function placeByName($, zone) {
  const kept = placeFromText(String(await $.store.get(placeKey(zone)) ?? ""));
  const city = cityOfZone(zone);
  if (kept !== undefined || city === undefined || !await isWeatherAsked($))
    return kept;
  const found = placeOfGeocode((await $.http.fetch(geocodeUrl(city))).text, zone);
  if (found !== undefined)
    await $.store.set(placeKey(zone), `${found.lat},${found.lon}`);
  return found;
}
async function placeChosen($) {
  try {
    const { lat, lon } = (await $.state.get({ plugin: "skins", key: "place" })).value;
    return placeFromText(`${lat},${lon}`);
  } catch {
    return;
  }
}
let placeFound;
async function placeOf$2($) {
  const exact = placeFromText(await $.env.get("MODZ_PLACE")) ?? await placeChosen($);
  if (exact !== undefined)
    return exact;
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const table = await $.fs.read(ZONE_TAB).catch(() => {
    return;
  });
  return (table === undefined ? placeKnown(zone) : placeOfZone(table, zone)) ?? await placeByName($, zone).catch(() => {
    return;
  });
}
const NEVER$1 = Number.NEGATIVE_INFINITY;
let weatherSeen = { at: NEVER$1, kind: undefined, wind: undefined, air: {} };
let moves = 0;
let chosenPlace = "null";
async function askWeather($) {
  const asked = moves;
  const place = await isWeatherAsked($) ? await (placeFound ??= placeOf$2($)) : undefined;
  if (place === undefined)
    placeFound = undefined;
  const text = place === undefined ? "" : (await $.http.fetch(weatherUrl(place))).text;
  if (asked !== moves)
    return;
  const heard = { kind: weatherOfText(text), wind: windOfText(text), air: airOfText(text) };
  if (place !== undefined && heard.kind === undefined)
    throw new Error("the forecast said nothing of the present weather");
  const { at, ...known } = weatherSeen;
  if (JSON.stringify(heard) === JSON.stringify(known))
    return;
  weatherSeen = { ...heard, at };
  await $.ui.invalidate("ui.render");
}
const weatherOf = ($, now) => {
  if (now - weatherSeen.at >= WEATHER_EVERY_MS) {
    weatherSeen = { ...weatherSeen, at: now };
    $.clock.after(0, () => void askWeather($).catch((cause) => {
      weatherSeen = { ...weatherSeen, at: Math.min(weatherSeen.at, now - WEATHER_EVERY_MS + WEATHER_AGAIN_MS) };
      $.ui.log(`savvy-progress: the weather could not be read: ${String(cause)}`, { to: "debug" });
    }));
  }
  return weatherSeen.kind;
};
function onPlaceAndWeather(on) {
  const again = async ($, kept) => {
    weatherSeen = { ...weatherSeen, ...kept, at: NEVER$1 };
    placeFound = undefined;
    await $.ui.invalidate("ui.render");
  };
  on("state.set", { plugin: "skins", key: "weather" }, async ($, e, next) => {
    const done = await next(e);
    await again($, {});
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "skins", key: "place" }, async ($, e, next) => {
    const done = await next(e);
    const chosen = JSON.stringify(e.value ?? null);
    if (chosen === chosenPlace)
      return done;
    chosenPlace = chosen;
    moves += 1;
    await again($, { kind: undefined, wind: undefined, air: {} });
    return done;
  }).catch(($, e, next) => next(e));
}
async function isWorldAsked($) {
  try {
    const prefs = (await $.state.get({ plugin: "skins", key: "prefs" })).value;
    return prefs?.world === true;
  } catch {
    return false;
  }
}
async function listenForWork($) {
  await Promise.all([read($, crab$5), read($, asking$1), read($, agents$3), read($, tally$1), read($, outsideLive), $.state.get({ plugin: "plan-steps", key: "tasks" }).catch(() => {
    return;
  })]);
}
async function hasDimiLog($) {
  try {
    const cards = (await $.state.get({ plugin: "modz", key: "cards" })).value ?? {};
    return Object.values(cards).some((card) => card.pane === DIMI_PANE);
  } catch {
    return false;
  }
}
async function newsOf($) {
  const plan = $.state.get({ plugin: "plan-steps", key: "tasks" }).then((got) => got.value, () => {
    return;
  });
  const [mood, isAsking, index, steps, live] = await Promise.all([read($, crab$5), read($, asking$1), read($, crewIndex$2), plan, read($, outsideLive)]);
  const hasLog = live.runs.some((run) => run.worker === "dimi") && await hasDimiLog($);
  return JSON.stringify([mood, isAsking, index, steps, live.runs.map((run) => [run.id, run.state]), hasLog]);
}
const stripIo = ($) => ({
  usage: () => $.session.usage(),
  now: () => $.clock.now(),
  place: () => placeFound ??= placeOf$2($),
  weather: async () => weatherOf($, await $.clock.now()),
  wind: async () => weatherSeen.wind,
  air: async () => weatherSeen.air,
  plan: async () => (await $.state.get({ plugin: "plan-steps", key: "tasks" })).value,
  isHubOn: async () => (await $.state.get({ plugin: "modz", key: "isOn" })).value === true,
  pace: async () => (await $.state.get({ plugin: "hud-pro", key: "pace" })).value,
  team: async () => (await $.state.get({ plugin: "transceiver", key: "team" })).value,
  tally: () => read($, tally$1),
  agents: () => read($, agents$3),
  outside: async () => {
    const live = await read($, outsideLive);
    return { ...live, claims: await read($, outsideClaims$2), hasLog: live.runs.some((run) => run.worker === "dimi") && await hasDimiLog($) };
  },
  mood: async () => (await read($, crab$5)).mood,
  isAsking: () => read($, asking$1),
  home: (value) => $.state.set(HOME$1, value),
  teamShown: {
    read: async () => (await $.state.get(TEAM_SHOWN)).value,
    write: (value) => {
      const failed = (cause) => $.ui.log(`savvy-progress: the teammate chip could not say its room: ${String(cause)}`, { to: "debug" });
      $.clock.after(0, () => void $.state.set(TEAM_SHOWN, value).catch(failed));
    }
  },
  run: (command) => $.command.run(command),
  log: (text) => $.ui.log(`savvy-progress: ${text}`, { to: "debug" }),
  onAgents: () => showPane($)
});

const SETTLE_MS$1 = 16000;
const TURN_S = 9;
const ARC_STEPS$1 = 24;
const stepOf = (sky) => Math.round(sky.at * ARC_STEPS$1);
const isOther = (from, to) => from.weather !== to.weather || (from.wind ?? 0) !== (to.wind ?? 0) || (from.force ?? 1) !== (to.force ?? 1);
const isMoved = (from, to) => from.phase !== to.phase || isOther(from, to) || isWhite(from) !== isWhite(to) || stepOf(from) !== stepOf(to);
const lightKind = (sky) => sky.phase === "night" ? "moon" : "sun";
const once$1 = (name, timing, elapsed) => `animation:${name} ${timing.seconds}s ${timing.ease ?? "ease-in-out"} ${((timing.delay ?? 0) - elapsed).toFixed(2)}s backwards`;
function changeCss({ from, to, elapsed, shift }) {
  const isPhase = from.phase !== to.phase;
  const isWeather = isOther(from, to);
  const isScene = isPhase || isWeather;
  const isSameLight = lightKind(from) === lightKind(to);
  const rules = [
    isSameLight ? `.b-lt{${once$1("b-lt", { seconds: 7 }, elapsed)}}@keyframes b-lt{from{transform:translate(${-shift.x}px,${-shift.y}px)}}` : `.b-lt{${once$1("b-rise", { seconds: 8, delay: 3, ease: "cubic-bezier(.2,.8,.2,1)" }, elapsed)}}@keyframes b-rise{from{transform:translateY(140px);opacity:0}}` + `.b-set{opacity:0;${once$1("b-set", { seconds: 7, ease: "ease-in" }, elapsed)}}@keyframes b-set{from{opacity:1;transform:none}to{opacity:0;transform:translateY(140px)}}`,
    isScene ? `.b-wold{opacity:0;${once$1("b-wold", { seconds: 7 }, elapsed)}}@keyframes b-wold{from{opacity:1}}` : "",
    isScene ? `.b-new{${once$1("b-new", { seconds: 9, delay: 2 }, elapsed)}}@keyframes b-new{from{opacity:0}}` : "",
    isScene ? `.b-cin{${once$1("b-cin", { seconds: 10, ease: "cubic-bezier(.2,.8,.2,1)" }, elapsed)}}@keyframes b-cin{from{opacity:0;transform:translateX(-220px)}}` : "",
    isWeather ? `.b-fin{${once$1("b-fin", { seconds: 8, delay: 3, ease: "ease-in" }, elapsed)}}@keyframes b-fin{from{opacity:0}}` : "",
    isWeather ? `.b-fogin{${once$1("b-fogin", { seconds: 12, ease: "cubic-bezier(.2,.8,.2,1)" }, elapsed)}}@keyframes b-fogin{from{opacity:0;transform:translateX(-360px)}}` : "",
    isFirstFlash(from, to) ? `.b-flash{opacity:0;${once$1("b-flash", { seconds: 2.4, delay: 4, ease: "linear" }, elapsed)}}@keyframes b-flash{0%{opacity:0}6%{opacity:.5}12%{opacity:.08}20%{opacity:.32}100%{opacity:0}}` : ""
  ];
  return rules.join("");
}
const isFirstFlash = (from, to) => to.weather === "storm" && from.weather !== undefined && from.weather !== "storm";
const BOLT = "M1004 190l-16 48 12 10-26 56 14 10-30 62 10 8-22 64M974 304l-30 34-6 30";
const flashSvg = () => `<g class="b-flash"><rect class="f-foam" width="100%" height="100%" opacity=".3"/><path class="s-foam" d="${BOLT}" fill="none" stroke-width="14" stroke-linejoin="bevel" opacity=".3"/><path class="s-foam" d="${BOLT}" fill="none" stroke-width="3.5" stroke-linejoin="miter"/></g>`;

const PAGE$1 = { dark: "#14131a", light: "#f9f7f2" };
const GLASS = 0.5;
const TIDEMARK_BASE = { page: PAGE$1, glass: GLASS };
const isDullOf = (weather) => weather !== undefined && weather !== "clear" && weather !== "cloudy";
const kindOf$1 = (weather) => weather === "storm" ? "storm" : isDullOf(weather) ? "dull" : "clear";
const WEATHER_INK = {
  dark: { cloud: ["#ECE8E1", 0.42], rim: ["#F6F3EE", 0.25], belly: ["#B4AEC2", 0.34], deck: ["#9C97AA", 0.45], storm: ["#5E5A78", 0.85], drop: ["#CAD3E2", 0.7], flake: ["#F4F1EA", 0.9], fog: ["#C9C4CF", 0.42] },
  light: { cloud: ["#FFFFFF", 0.9], rim: ["#FFFFFF", 1], belly: ["#C9C3D2", 0.9], deck: ["#8D8796", 0.4], storm: ["#4A4552", 0.55], drop: ["#5F7290", 0.7], flake: ["#8D96A8", 0.9], fog: ["#BFB9C4", 0.55] }
};
const HEX$2 = /^#([0-9a-f]{6})$/i;
const rgbOf = (hex) => {
  const found = HEX$2.exec(hex)?.[1];
  if (found === undefined)
    throw new Error(`sky-palette: not a #rrggbb colour: ${hex}`);
  const n = Number.parseInt(found, 16);
  return [n >> 16, n >> 8 & 255, n & 255];
};
const hexOf = (rgb) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;
const over$1 = (under, tint) => {
  const a = rgbOf(under);
  const b = rgbOf(tint[0]);
  return hexOf(a.map((v, i) => v + tint[1] * ((b[i] ?? 0) - v)));
};
const seenOf = (tints, scheme, base = TIDEMARK_BASE) => {
  const layers = typeof tints[0] === "string" ? [tints] : tints;
  const page = base.page[scheme];
  return over$1(layers.reduce(over$1, page), [page, base.glass]);
};
const under$2 = (seen, page, glass) => {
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
const TURN$1 = 360;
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
  return { l, c: Math.hypot(a, b), h: (Math.atan2(b, a) * DEGREES + TURN$1) % TURN$1 };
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
const SEASONS = {
  spring: { land: { c: 0.11, h: 128, share: 0.55 }, leaf: { c: 0.11, h: 132, share: 0.4 }, lawn: { c: 0.1, h: 132, share: 0.5 }, sand: {}, sky: { c: 0.78 }, sea: { c: 0.85 } },
  summer: { land: STAYS, leaf: STAYS, lawn: STAYS, sand: {}, sky: { c: 0.95 }, sea: {} },
  autumn: { land: { c: 0.095, h: 62, share: 0.85 }, leaf: { c: 0.115, h: 56, share: 0.9 }, lawn: { c: 0.075, h: 104, share: 0.75 }, sand: { c: 0.9 }, sky: { c: 0.75 }, sea: { c: 0.7 } },
  winter: { land: { c: 0.03, h: 150, share: 0.7 }, leaf: { c: 0.04, h: 120, share: 0.6 }, lawn: { c: 0.042, h: 132, share: 0.85 }, sand: { c: 0.55 }, sky: { c: 0.58, l: 1.04 }, sea: { c: 0.52, l: 0.96 } }
};
function inSeason(hour, season, phase) {
  const { land, leaf, lawn, sand, sky, sea } = SEASONS[season];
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
function inWeather$1(hour, weather, phase) {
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
const WIDE$3 = ["sky0", "sky1", "sky2", "sky3", "cloud", "belly", "farlit", "farcloud", "farbelly", "isle0", "isle1", "isle2", "lit0", "lit1", "lit2", "sea0", "sea1", "sea2", "shallow", "sand0", "sand1", "sand2", "fog", "leaf0", "leaf1", "leaf2", "pine0", "pine1", "pave", "pool"];
const PINE = { c: 0.05, h: 152, share: 0.75 };
const BLOOM = { c: 0.1, h: 355, share: 0.75 };
const HAZE$1 = 0.1;
const LOST = 0.7;
function named$1(hour, phase, { grown, isLost, isSandy }) {
  const { sky, isle, sea, sand, leaf } = hour;
  const far = (hex) => mix(hex, sky[2], 0.45);
  const over = (hex) => mix(hex, sky[3], isLost ? LOST : HAZE$1);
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
  const weathered = inWeather$1(inSeason(HOURS[sky.phase], sky.season ?? "summer", sky.phase), sky.weather, sky.phase);
  const snowed = isWhite(sky) ? inSnow(weathered, sky.phase) : weathered;
  const grown = inWeather$1(HOURS[sky.phase], sky.weather, sky.phase).leaf;
  const inks = named$1(isSandy(sky) ? snowed : { ...snowed, sand: snowed.lawn }, sky.phase, { grown, isLost: sky.weather === "fog", isSandy: isSandy(sky) });
  return Object.fromEntries(INK_NAMES.map((name) => [name, scheme === "light" ? pastel(inks[name]) : LIGHTS.includes(name) || TOWN.includes(name) ? inks[name] : calm(inks[name])]));
}
const AA = 4.5;
const DIM = 4;
const LARGE = 3;
const OWN$2 = 0.85;
const STEP$3 = { down: 0.965, up: 1.012 };
const TRIES$1 = 60;
function readable(name, seen, side, shown) {
  const isDark = luminance(side.page) < luminance(side.text);
  const text = Math.min(LIGHTS.includes(name) ? LARGE : AA, contrast(side.page, side.text) * OWN$2);
  const dim = WIDE$3.includes(name) ? Math.min(DIM, contrast(side.page, side.dim) * OWN$2) : 0;
  let ink = seen;
  for (let i = 0;i < TRIES$1 && (contrast(shown(ink), side.text) < text || contrast(shown(ink), side.dim) < dim); i += 1) {
    const { l, c, h } = lchOf(ink);
    ink = hexOfLch({ l: Math.min(1, l * (isDark ? STEP$3.down : STEP$3.up)), c, h });
  }
  return ink;
}

const BEAT = 8;
const onBeat = (seconds) => Math.round(seconds * 2) / 2;
const n1 = (v) => String(Math.round(v * 10) / 10);
const n0 = (v) => Math.round(v);
const percent = (share) => String(Math.round(share * 1000) / 10);
const rnd = (i, salt) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const times = (count, make) => Array.from({ length: count }, (_, i) => make(i));
const fromFoot = (inner) => `<svg x="0" y="100%" width="100%" height="1" overflow="visible">${inner}</svg>`;
const stops = (list) => list.map(([at, ink, alpha]) => `<stop class="c-${ink}" offset="${at}"${alpha === undefined ? "" : ` stop-opacity="${alpha}"`}/>`).join("");
const downward = (id, list) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(list)}</linearGradient>`;
const outward = (id, list) => `<radialGradient id="${id}">${stops(list)}</radialGradient>`;
const stepsIn = (seconds) => Math.max(1, Math.round(seconds * BEAT));
const loop = (name, seconds, late = 0) => `animation:${name} ${n1(seconds)}s steps(${stepsIn(seconds)},end) ${late === 0 ? "0s" : `-${n1(late % seconds)}s`} infinite`;
const loopIn = (name, seconds, parts, late = 0) => `animation:${name} ${n1(seconds)}s steps(${stepsIn(seconds / parts)},end) ${late === 0 ? "0s" : `-${n1(late % seconds)}s`} infinite`;
const loopSlow = (name, seconds, parts, late = 0) => loopIn(name, seconds, parts * 2, late);
const CREEP = 1.6;
const slide = (name, by, seconds, late = 0) => `.${name}{${(Math.abs(by) / (seconds * BEAT) < CREEP ? loopSlow : loopIn)(name, seconds, 1, late)}}@keyframes ${name}{to{transform:translateX(${n1(by)}px)}}`;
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
const REST = 1 / 2;
const atRest = (css) => css.replace(/(s steps\()(\d+)(,end\))/g, (_, before, steps, after) => `${before}${Math.max(1, Math.round(Number(steps) * REST))}${after}`);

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
const FAR$1 = [
  { x: 160, wide: 330, tall: 62, seed: 1.2, shade: "isle0", lit: "lit0" },
  { x: 720, wide: 260, tall: 40, seed: 4.1, shade: "isle0", lit: "lit0" },
  { x: 900, wide: 460, tall: 96, seed: 2.6, shade: "isle1", lit: "lit1" },
  { x: 1980, wide: 420, tall: 70, seed: 3.3, shade: "isle0", lit: "lit0" },
  { x: 2500, wide: 360, tall: 52, seed: 0.9, shade: "isle0", lit: "lit0" }
];
const isles = () => FAR$1.map(isle).join("");
const CAPE = { x: 1130, wide: 620, tall: 128, seed: 0.4, shade: "isle2", lit: "lit2" };
const onCape = (x) => SEA + ridge$1((x - CAPE.x) / CAPE.wide, CAPE.tall, CAPE.seed);
const isLampLit = (sky) => sky.phase === "night" || sky.phase === "dusk" || isDullOf(sky.weather) && sky.weather !== "overcast";
const HOUSES = [[1184, 12, 15, 10], [1206, 14, 18, 12], [1300, 42, 15, 10], [1322, 24, 20, 13], [1346, 34, 16, 11], [1364, 22, 24, 16]];
const TREES = [[1172, 8, 5], [1230, 6, 6], [1240, 10, 4.5], [1290, 20, 6], [1312, 12, 5], [1398, 22, 7], [1410, 26, 5], [1386, 46, 5], [1268, 44, 5]];
const TOWER = 1262;
const HEARTHS = [5, 1];
const SMOKE$1 = { puffs: 3, seconds: 6 };
const smoke$1 = () => {
  const tops = HEARTHS.map((house) => {
    const [x, down, w, h] = HOUSES[house];
    return [x + w * 0.72, -(onCape(x) - down) - h - w * 0.42];
  });
  const pots = tops.map(([x, y]) => `M${n1(x - 2)} ${n1(y - 2)}h4v8h-4z`).join("");
  const puffs = times(SMOKE$1.puffs, (i) => `<path class="b-smoke s-lit" fill="none" stroke-width="8" stroke-linecap="round" opacity="${i === 0 ? 0.6 : 0}" style="animation-delay:-${i * (SMOKE$1.seconds / SMOKE$1.puffs)}s" d="${tops.map(([x, y]) => `M${n1(x)} ${n1(y - 6)}h0`).join("")}"/>`).join("");
  return `<path class="f-wood" d="${pots}"/>${puffs}`;
};
const MILL = { x: 1440, tall: 34 };
const mill = () => {
  const sail = "M-1 0V-25h9v19h-7z";
  return `<g transform="translate(${MILL.x},${n1(-onCape(MILL.x) + 4)})"><path class="f-house" d="M-8 0l3-${MILL.tall}h10l3 ${MILL.tall}z"/><path class="f-roof" d="M-7-${MILL.tall}q7-12 14 0z"/><g transform="translate(0,-${MILL.tall})"><g class="b-mill">${times(4, (i) => `<path class="f-sail" transform="rotate(${i * 90})" d="${sail}"/>`).join("")}</g><circle class="f-wood" r="2.4"/></g></g>`;
};
function village$1(isLit, isSpring) {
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
const BEAM_S = 12;
const lampOf = (at, isLit) => `<linearGradient id="b-beam" x1="1" y1="0" x2="0" y2="0"><stop class="c-lamp" offset="0" stop-opacity=".62"/><stop class="c-lamp" offset="1" stop-opacity="0"/></linearGradient>${outward("b-lamp", [[0, "lamp", 0.9], [1, "lamp", 0]])}<g transform="translate(${n1(at.x)},${n1(-at.up)})"${isLit ? "" : ' opacity=".55"'}><path class="b-beam" fill="url(#b-beam)" d="M0-2L-640-54V46L0 2z"/><circle r="26" fill="url(#b-lamp)"/></g>`;
function cape(sky, isWorking) {
  const isLit = isLampLit(sky);
  const y = -(onCape(TOWER) - 3);
  const at = (dy) => n1(y - dy);
  const tower = `<path class="f-house" d="M${TOWER - 9} ${at(0)}l3-52h12l3 52z"/><path class="f-roof" d="M${TOWER - 8} ${at(17)}h16l-.7-12h-14.6zM${n1(TOWER - 6.6)} ${at(41)}h13.2l-.6-11h-12zM${TOWER - 7} ${at(64)}l7-9 7 9z"/><path class="f-${isLit || isWorking ? "lamp" : "sky3"}" d="M${TOWER - 5} ${at(52)}v-12h10v12z"/>`;
  const beam = lampOf({ x: TOWER, up: onCape(TOWER) + 55 }, isLit);
  return { still: isle(CAPE) + village$1(isLit, sky.season === "spring" && !isWhite(sky)) + tower, live: mill() + smoke$1() + (isLit || isWorking ? beam : "") };
}
const PALMS = [[92, 120, 0.9], [150, 92, -0.5], [330, 104, 0.7], [1392, 88, 0.6], [1446, 126, -0.8], [1660, 110, 0.7], [2080, 120, -0.6], [2150, 92, 0.7]];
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
const palms = (sand) => PALMS.map(([x, size, lean], i) => palm(x, sand(x) - 10, size, lean, onBeat(rnd(i, 61) * 4))).join("");
const TURN = [6, 3, 2];
const DRIFT = [7, 20, 34];
const SWAY$1 = [{ seconds: 5, deg: 3 }, { seconds: 3, deg: 6 }, { seconds: 2, deg: 10 }];
function landCss(sky, seconds) {
  const sway = SWAY$1[sky.wind ?? 0] ?? SWAY$1[0];
  const wind = sky.wind ?? 0;
  return `.b-mill{${loopIn("b-mill", TURN[wind] ?? 6, 1)}}@keyframes b-mill{to{transform:rotate(90deg)}}.b-smoke{opacity:0;${loopIn("b-smoke", SMOKE$1.seconds, 2)}}@keyframes b-smoke{0%{opacity:.75;transform:none}50%{opacity:.5;transform:translate(${DRIFT[wind]}px,-17px)}100%{opacity:0;transform:translate(${n1((DRIFT[wind] ?? 7) * 2.4)}px,-32px)}}
.b-palm{${loopIn("b-palm", sway.seconds, 2)}}@keyframes b-palm{50%{transform:rotate(${sway.deg}deg)}}
.b-beam{${loopIn("b-beam", BEAM_S, 4, seconds)}}@keyframes b-beam{0%,100%{transform:scaleX(1);opacity:.9}25%{transform:scaleX(.02);opacity:.5}50%{transform:scaleX(-1);opacity:.9}75%{transform:scaleX(-.02);opacity:.5}}
`;
}

const showing = ({ name, round, seconds, pace, out, at }) => {
  const count = seconds * pace;
  const percent = (i) => `${Number((i / (round * pace) * 100).toFixed(3))}%`;
  const pictures = times(count, (i) => at(i / count));
  const told = pictures.map((picture, i) => i > 0 && picture === pictures[i - 1] ? "" : `${percent(i)}{${picture}}`).join("");
  return `@keyframes ${name}{${told}${percent(count)},100%{${out}}}`;
};
const delayed = (seconds, round, late = 0) => `style="animation-delay:${n1(late - seconds % round)}s"`;
const pane$1 = (at, inner) => `<svg x="${at.x}" y="${-SEA + at.down - at.tall}" width="${at.wide}" height="${at.tall}">${inner}</svg>`;
const POD = { round: 52, seconds: 4, down: 66, wide: 460, tall: 100 };
const LEAP = { long: 130, high: 72, under: 40, turn: 58, size: 0.85 };
const DOLPHIN = '<path class="f-lit" d="M-20 1Q-9-11 7-8q7 1 11 6l6 2-7 3Q3 8-11 5l-8 6q-1-5 1-8l-7-5q5-1 9 1zM-3-9l-7-7q9 0 12 7z"/><path class="f-foam" d="M17 1Q6 9-10 4q12 1 25-5z"/><circle class="f-bird" cx="11" cy="-3" r="1.2"/>';
const leapAt = (t) => {
  const leaps = 2;
  const u = t * leaps % 1;
  const x = (Math.floor(t * leaps) + u) * LEAP.long * 1.15;
  return `transform:translate(${n1(x)}px,${n1(LEAP.under - (LEAP.high + LEAP.under) * 4 * u * (1 - u))}px) rotate(${n1((u * 2 - 1) * LEAP.turn)}deg)`;
};
const POD_OUT = `transform:translate(0,${LEAP.under + 20}px)`;
const SPLASH = `<path class="s-foam b-splash" fill="none" stroke-width="2" stroke-linecap="round" d="M${n1(68 + LEAP.long * 1.05)} 96q5-3 12-1m8-9q-2 5-2 8m8-4q5-1 9 4"/>`;
const POD_X = [430, 560, 690, 800];
const placeOf$1 = (places, seconds, every) => places[Math.floor(rnd(Math.floor(seconds / every), 91) * places.length)] ?? 0;
const isCalm = (sky) => sky.weather !== "storm" && sky.weather !== "fog";
function dolphins(seconds) {
  const one = (i) => `<g transform="translate(${74 - i * 24},${POD.tall - i * 9}) scale(${n1(1 - i * 0.1)})"><g class="b-pod" ${delayed(seconds, POD.round, i * 0.5)}><g transform="scale(${LEAP.size})">${DOLPHIN}</g></g></g>`;
  return pane$1({ x: placeOf$1(POD_X, seconds, POD.round * 9), down: POD.down, wide: POD.wide, tall: POD.tall }, `${[2, 1, 0].map(one).join("")}<g ${delayed(seconds, POD.round)} class="b-wet">${SPLASH}</g>`);
}
const WHALE = { round: 180, seconds: 12, from: 40, down: 26, wide: 220, tall: 96 };
const WHALE_X = [520, 660, 860, 960];
const ramp = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));
const during = (t, from, to, soft = 0.08) => Math.min(ramp(t, from, from + soft), 1 - ramp(t, to - soft, to));
const whale = (seconds) => {
  const late = WHALE.from;
  const part = (name, inner) => `<g class="${name}" ${delayed(seconds, WHALE.round, late)}>${inner}</g>`;
  const body = '<path class="f-lit" d="M8 62q4-21 36-24 20-1 32 6l5-8q4 2 4 11 12 5 21 15z"/><path class="f-cloud" d="M12 62q8-8 30-6t58 6z"/>';
  const blow = '<path class="s-foam" fill="none" stroke-width="3" stroke-linecap="round" d="M42 38V24M42 22q-3-9-11-8M42 22q3-9 11-8M36 12l-2-4M49 12l2-4"/>';
  const tail = '<path class="f-lit" d="M98 62q7-12 7-23-14 1-21-11 14-3 23 5 8-8 23-6-6 13-19 12 0 12 6 23z"/>';
  return pane$1({ x: placeOf$1(WHALE_X, seconds, WHALE.round * 3), down: WHALE.down, wide: WHALE.wide, tall: WHALE.tall }, `<g transform="scale(1.6)">${part("b-whale", body)}${part("b-blow", blow)}${part("b-fluke", tail)}</g>`);
};
const DAY_S = 86400;
const isItsDay = (seconds, salt, share) => rnd(Math.floor(seconds / DAY_S) % 997, salt) < share;
const BALLOON = { round: 840, y: 212 };
const balloon = (seconds) => `<g class="b-air" ${delayed(seconds, BALLOON.round)}><g class="b-sway"><path class="f-roof" d="M0-62a31 31 0 0 1 31 31q0 17-21 35h-20q-21-18-21-35a31 31 0 0 1 31-31z"/><path class="f-lamp" d="M0-62q17 6 17 31 0 20-11 35h-12q-11-15-11-35 0-25 17-31z"/><path class="f-house" d="M0-62q6 10 6 31 0 20-3 35h-6q-3-15-3-35 0-21 6-31z"/><path class="s-wood" fill="none" stroke-width="1.2" d="M-9 4l3 12M9 4l-3 12"/><path class="f-wood" d="M-7 15h14v10h-14z"/></g></g>`;
const RIBBONS = [{ ink: "#3fa58c", d: "M-90 316q90-74 200-22t220-12 200-34 240 34 220-40 260 26 240-20 260 14 240-20 260 10 300 0", late: 0 }, { ink: "#6a62b4", d: "M-90 208q80 46 220 10t240 6 230-24 210 30 240-34 220 20 260-10 240 14 260-20 240 8 300 0", late: 3 }];
const BANDS = [0.34, 0.27, 0.2, 0.14, 0.09, 0.05];
const BAND$1 = 24;
const aurora = () => RIBBONS.map(({ ink, d, late }) => `<g class="b-veil" style="animation-delay:-${late}s" fill="none" stroke="${ink}"><path stroke-width="3" opacity=".5" d="${d}"/>${BANDS.map((alpha, i) => `<path transform="translate(0,${-(i + 0.5) * BAND$1})" stroke-width="${BAND$1}" opacity="${alpha}" d="${d}"/>`).join("")}</g>`).join("");
const swimmers = (sky, seconds, sea) => isCalm(sky) && sea !== "none" ? { far: sea === "open" ? whale(seconds) : "", near: dolphins(seconds) } : { far: "", near: "" };
const FAIR$1 = [undefined, "clear", "cloudy"];
function visitors(sky, seconds) {
  if (sky.phase === "night")
    return sky.where === "north" && sky.season === "winter" && !isDullOf(sky.weather) && isItsDay(seconds, 92, 0.5) ? aurora() : "";
  return sky.where !== "istanbul" && sky.season !== "winter" && FAIR$1.includes(sky.weather) && (sky.wind ?? 0) < 2 && isItsDay(seconds, 93, 0.6) ? balloon(seconds) : "";
}
const fade = (v) => `opacity:${Number(v.toFixed(2))}`;
const swimCss = `.b-pod{${POD_OUT};animation:b-pod ${POD.round}s steps(1,end) infinite}${showing({ name: "b-pod", round: POD.round, seconds: POD.seconds, pace: 8, out: `${POD_OUT};opacity:0`, at: leapAt })}
.b-wet{opacity:0;animation:b-wet ${POD.round}s steps(1,end) infinite}${showing({ name: "b-wet", round: POD.round, seconds: POD.seconds + 1, pace: 4, out: "opacity:0", at: (t) => fade(during(t, 0.34, 0.66, 0.1)) })}
.b-whale,.b-fluke{transform:translateY(62px)}.b-blow{opacity:0}.b-whale{animation:b-whale ${WHALE.round}s steps(1,end) infinite}.b-blow{animation:b-blow ${WHALE.round}s steps(1,end) infinite}.b-fluke{animation:b-fluke ${WHALE.round}s steps(1,end) infinite}
${showing({ name: "b-whale", round: WHALE.round, seconds: WHALE.seconds, pace: 4, out: "transform:translateY(62px);opacity:0", at: (t) => `transform:translate(${Math.round(20 - t * 20)}px,${n1(62 - 52 * during(t, 0, 0.78, 0.18))}px)` })}${showing({ name: "b-blow", round: WHALE.round, seconds: WHALE.seconds, pace: 4, out: "opacity:0", at: (t) => `${fade(Math.max(during(t, 0.16, 0.34), during(t, 0.42, 0.62)))};transform:translate(${Math.round(20 - t * 20)}px,8px)` })}${showing({ name: "b-fluke", round: WHALE.round, seconds: WHALE.seconds, pace: 4, out: "transform:translateY(62px);opacity:0", at: (t) => `transform:translate(${Math.round(20 - t * 20)}px,${n1(62 - 56 * during(t, 0.72, 1, 0.12))}px)` })}`;
const airCss = `.b-air{transform:translate(-80px,${BALLOON.y}px);${loop("b-air", BALLOON.round)}}@keyframes b-air{from{transform:translate(-80px,${BALLOON.y + 30}px)}to{transform:translate(1760px,${BALLOON.y - 60}px)}}
.b-sway{animation:b-sway 8s steps(16,end) infinite}@keyframes b-sway{50%{transform:translateY(-7px) rotate(2deg)}}`;
const veilCss = `.b-veil{animation:b-veil 12s steps(24,end) infinite}@keyframes b-veil{50%{transform:translateX(38px) skewX(-5deg);opacity:.5}}`;
const aliveCss = (svg) => (svg.includes('"b-pod"') ? swimCss : "") + (svg.includes('"b-air"') ? airCss : "") + (svg.includes('"b-veil"') ? veilCss : "");

const ROUND$5 = 1700;
const REACH = 3200 + ROUND$5;
const PACE$1 = 420;
const HURRY = { 0: 1, 1: 0.55, 2: 0.26 };
const NEAR$1 = ["belly", "cloud", "lit"];
const FAR = ["farbelly", "farcloud", "farlit"];
const SIDE = -0.6;
function heap(wide, seed, tones) {
  const count = Math.max(6, Math.round(wide / 26));
  const crown = 0.34 + rnd(seed, 1) * 0.32;
  const discs = Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count;
    const r = wide * (0.07 + 0.09 * Math.exp(-(((t - crown) / 0.24) ** 2))) * (0.82 + rnd(seed + i, 2) * 0.4);
    return { x: (t - 0.5) * wide * 0.86, y: -r * (0.55 + 0.35 * Math.exp(-(((t - crown) / 0.2) ** 2))), r };
  });
  const disc = (x, y, r) => {
    if (y + r <= 0)
      return `M${n0(x - r)} ${n0(y)}a${n0(r)} ${n0(r)} 0 1 1 ${n0(2 * r)} 0a${n0(r)} ${n0(r)} 0 1 1 ${n0(-2 * r)} 0z`;
    const half = Math.sqrt(Math.max(0, r * r - y * y));
    return `M${n0(x - half)} 0A${n0(r)} ${n0(r)} 0 ${y < 0 ? 1 : 0} 1 ${n0(x + half)} 0z`;
  };
  const d = (grow, dx, dy) => discs.map(({ x, y, r }) => disc(x + dx * r, y + dy * r, r * grow)).join("");
  const [from, to] = [discs[0]?.x ?? 0, discs.at(-1)?.x ?? 0];
  const foot = `M${n0(from)} 0h${n0(to - from)}v${n0(-wide * 0.05)}h${n0(from - to)}z`;
  return `<path class="f-${tones[0]}" d="${d(1, 0, 0)}${foot}"/><path class="f-${tones[1]}" d="${d(0.93, SIDE * 0.06, -0.17)}"/><path class="f-${tones[2]}" d="${d(0.7, SIDE * 0.26, -0.44)}"/>`;
}
const FAIR = [[[140, 330, 120], [640, 372, 90], [1080, 318, 150], [1400, 360, 100]], [[250, 250, 210], [1010, 196, 250], [1420, 262, 180]], [[800, 96, 330], [180, 128, 240]]];
const CLOUDY = [[[120, 330, 150], [470, 372, 120], [820, 340, 140], [1180, 318, 170], [1500, 360, 110]], [[260, 244, 260], [690, 268, 190], [1060, 200, 300], [1480, 250, 210]], [[840, 104, 400], [230, 120, 340], [1380, 90, 300]]];
const LOW$2 = [[296, 40, [210, 130, 320, 170, 90, 260, 140, 240, 140]], [196, 48, [300, 160, 110, 260, 190, 340, 120, 220]], [88, 52, [180, 340, 130, 240, 100, 290, 160, 260]]];
const DECKS = [["farbelly", "farcloud", "farlit"], ["cloud", "farcloud", "cloud"], ["belly", "cloud", "belly"]];
const deckOf = ([down, deep, swells], [body, , hem]) => {
  const hung = (by, aside) => `M0 0h${ROUND$5}v${down + by}${swells.map((_, i) => swells[(i + aside) % swells.length] ?? 0).map((wide) => `a${n0(wide * 0.54)} ${n0(deep * (0.4 + wide / 420))} 0 0 1 ${-wide} 0`).join("")}z`;
  return `<path class="f-${hem}" opacity=".55" d="${hung(13, 2)}"/><path class="f-${body}" d="${hung(0, 0)}"/>`;
};
const isFair$1 = (sky) => sky.weather === undefined || sky.weather === "clear";
const TALL$3 = { far: 460, near: 290 };
function cloudsOf(sky, seconds, name = "b-c") {
  if (sky.weather === "fog")
    return { css: "", far: "", near: "" };
  const isLow = !isFair$1(sky) && sky.weather !== "cloudy";
  const shown = (isFair$1(sky) ? FAIR : CLOUDY).map((row, depth) => sky.phase === "night" && isFair$1(sky) && depth === 2 ? [] : row);
  const rows = shown.map((row, depth) => {
    const deck = LOW$2[depth];
    if (isLow && deck !== undefined)
      return deckOf(deck, DECKS[depth] ?? NEAR$1);
    const heaps = row.flatMap(([x, y, wide], i) => {
      const shape = heap(wide, x + i, depth === 0 ? FAR : NEAR$1);
      const at = [x, ...x - wide / 2 < 0 ? [x + ROUND$5] : [], ...x + wide / 2 > ROUND$5 ? [x - ROUND$5] : []];
      return at.map((left) => `<g transform="translate(${left},${y})">${shape}</g>`);
    });
    return heaps.join("");
  });
  const laid = (id, { rect, tall }, drawn) => `<pattern id="${id}" width="${ROUND$5}" height="${tall}" patternUnits="userSpaceOnUse">${drawn.replace(/ -/g, "-")}</pattern><rect ${rect} height="${tall - 1}" fill="url(#${id})"/>`;
  const [far = "", ...near] = rows;
  return {
    css: slide(name, ROUND$5, Math.round(PACE$1 * HURRY[sky.wind ?? 0]), seconds),
    far: laid(`${name}-far`, { rect: 'width="100%"', tall: TALL$3.far }, far),
    near: laid(`${name}-near`, { rect: `class="${name}" x="${-ROUND$5}" width="${REACH}"`, tall: TALL$3.near }, near.join(""))
  };
}

const box = (x, up, wide, tall) => `M${n1(x)} ${n1(-up)}v${n1(-tall)}h${n1(wide)}v${n1(tall)}z`;
const dome = (x, up, r, tall) => `M${n1(x - r)} ${n1(-up)}a${n1(r)} ${n1(tall)} 0 0 1 ${n1(2 * r)} 0z`;
const spire = (x, up, wide, tall) => `M${n1(x - wide / 2)} ${n1(-up)}l${n1(wide / 2)} ${n1(-tall)}l${n1(wide / 2)} ${n1(tall)}z`;
const disc = (x, up, r) => `M${n1(x - r)} ${n1(-up)}a${n1(r)} ${n1(r)} 0 1 1 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 1 ${n1(-2 * r)} 0z`;
const oval = (x, up, rx, ry) => `M${n1(x - rx)} ${n1(-up)}a${n1(rx)} ${n1(ry)} 0 1 1 ${n1(2 * rx)} 0a${n1(rx)} ${n1(ry)} 0 1 1 ${n1(-2 * rx)} 0z`;
const line$1 = (x, up, toX, toUp) => `M${n1(x)} ${n1(-up)}L${n1(toX)} ${n1(-toUp)}`;
const short = (d) => d.replace(/ -/g, "-").replace(/(^|[^\d.])0\./g, "$1.");
const sizeOf$2 = (r) => r < 4 ? Math.max(2, Math.round(r) * 2) : r < 10 ? Math.round(r / 1.5) * 3 : Math.round(r / 3) * 6;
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
        draw(layer, ink, { wide: sizeOf$2(r) }, `M${n0(x)} ${n0(-up)}h0`);
    },
    svg: () => [...held.values()].sort((a, b) => a.layer - b.layer).map(({ open, d }) => d.length === 0 ? "" : `${open} d="${short(d.join(""))}"/>`).join("")
  };
}

const AT$1 = { haze: 0, hill: 1, trees: 2, back: 3, body: 4, shade: 5, roof: 6, lit: 7, front: 8, lamps: 9 };
const RIDGE_STEP = 22;
const ridge = (from, to, high, step = RIDGE_STEP) => {
  const count = Math.round((to - from) / step);
  return `M${from} 0${times(count + 1, (i) => `L${n1(from + (to - from) * i / count)} ${n1(-high(from + (to - from) * i / count))}`).join("")}V0z`;
};
const mound = (x, { from, to, tall, soft = 0.8 }) => tall * Math.sin(Math.PI * Math.max(0, Math.min(1, (x - from) / (to - from)))) ** soft;
function trees(to, { from, every, count, seed, high, size = 7, layer = AT$1.trees }) {
  const all = times(count, (i) => {
    const x = from + i * every + (rnd(i, seed) - 0.5) * every * 0.6;
    return { x, up: high(x) + rnd(i, seed + 1) * 3, r: size * (0.7 + rnd(i, seed + 2) * 0.6) };
  });
  to.rounds(layer, "pine1", ...all.map(({ x, up, r }) => ({ x, up: up - 2, r })));
  to.rounds(layer + 0.1, "pine0", ...all.map(({ x, up, r }) => ({ x: x - 2, up: up + 1, r: r * 0.66 })));
}
function house(to, at, { isLit, isSmall }) {
  const { x, up, wide, tall, seed, isRose = rnd(seed, 51) < 0.45, roof = "roof" } = at;
  const layer = AT$1.back + 0.3;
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
function block(to, { stuff, layer = AT$1.back + 0.3, ...at }, light) {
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
      to.add((layer ?? AT$1.back + 0.3) - 0.1, "dome1", box(x + w * 0.3, high, w * 0.34, 5));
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
  to.add(AT$1.haze, "isle0", `${d}V0z`);
}
function minaret(to, { x, tall, wide = 4.2, galleries = 2, layer = AT$1.front }, up) {
  to.add(layer, "stone0", box(x - wide / 2, up, wide, tall), ...times(galleries, (i) => box(x - wide / 2 - 1.2, up + tall * (0.58 + 0.2 * i), wide + 2.4, 2.2)));
  to.add(layer + 0.1, "stone1", box(x + wide * 0.1, up, wide * 0.4, tall));
  to.add(layer + 0.1, "dome1", spire(x, up + tall, wide + 1, 13), box(x - 0.4, up + tall + 12, 0.8, 4));
}
function cupola(to, x, up, r, tall, layer = AT$1.roof) {
  to.add(layer, "dome1", dome(x, up, r, tall));
  to.add(layer + 0.1, "dome0", `M${n1(x - r)} ${n1(-up)}a${n1(r)} ${n1(tall)} 0 0 1 ${n1(r)} ${n1(-tall)}q${n1(-r * 0.12)} ${n1(tall * 0.5)} ${n1(r * 0.1)} ${n1(tall)}z`);
  if (r > 8)
    to.add(layer, "lamp", box(x - 0.6, up + tall - 0.5, 1.2, 5), disc(x, up + tall + 5, 1.3));
}
const arch = (x, up, wide, tall) => `M${n1(x)} ${n1(-up)}v${n1(-tall + wide / 2)}a${n1(wide / 2)} ${n1(wide / 2)} 0 0 1 ${n1(wide)} 0v${n1(tall - wide / 2)}z`;
function wall(to, at, isLit) {
  const { x, up, wide, tall, windows = 0, isRose = false } = at;
  to.add(AT$1.body, isRose ? "rose0" : "stone0", box(x - wide / 2, up, wide, tall));
  to.add(AT$1.shade, isRose ? "rose1" : "stone1", box(x + wide * 0.3, up, wide * 0.2, tall));
  if (windows > 0)
    to.add(AT$1.lit, isLit ? "lamp" : "dome1", ...times(windows, (i) => `M${n1(x - wide / 2 + wide * (i + 0.5) / windows - 1)} ${n1(-up - tall * 0.28)}v${n1(-tall * 0.34)}a1 1 0 0 1 2 0v${n1(tall * 0.34)}z`));
}
function hungDeck(to, { from, near, far, to: end, deck, tall, ink, cable, every = 14 }, { isLit }) {
  const mid = (near + far) / 2;
  const sag = (x) => deck + 9 + (tall - deck - 12) * ((x - mid) / ((far - near) / 2)) ** 2;
  to.add(AT$1.back, ink, box(from, deck - 4, end - from, 4.5));
  to.draw(AT$1.back, ink, { wide: 0.8, alpha: 0.7 }, ...times(Math.ceil((far - near) / every), (i) => near + every * (i + 1)).filter((x) => x < far - 6).map((x) => line$1(x, deck, x, sag(x))));
  to.draw(AT$1.back, cable, { wide: 1.8 }, `M${near} ${-tall + 2}Q${mid} ${-(2 * (deck + 9) - tall + 2)} ${far} ${-tall + 2}M${near} ${-tall + 2}L${from + 6} ${-deck}M${far} ${-tall + 2}L${end - 6} ${-deck}`);
  if (isLit)
    to.add(AT$1.lamps, "lamp", ...times(Math.floor((end - from) / 21), (i) => disc(from + 8 + i * 21, deck + 2, 1.5)), ...[near, far].map((x) => disc(x + 1, tall + 3, 2)));
}
function arched(to, { from, to: end, count, deck, stuff, layer = AT$1.front }, { isLit }) {
  const each = (end - from) / count;
  const pier = 11;
  const r = (each - pier) / 2;
  const high = deck - 7;
  const bays = times(count, (i) => from + i * each + pier / 2);
  const foot = bays.map((x) => `L${n1(x)} 0V${n1(-high * 0.25)}a${n1(r)} ${n1(high * 0.75)} 0 0 1 ${n1(2 * r)} 0V0`).join("");
  to.add(layer, `${stuff}0`, `M${n1(from)} ${n1(-deck)}V0${foot}H${n1(end)}V${n1(-deck)}z`);
  to.add(layer + 0.1, `${stuff}1`, box(from, deck - 4.5, end - from, 1.6), ...bays.map((x) => `M${n1(x + 2 * r)} 0V${n1(-high * 0.25)}a${n1(r)} ${n1(high * 0.75)} 0 0 0 ${n1(-r * 0.5)} ${n1(-high * 0.65)}q${n1(r * 0.2)} ${n1(high * 0.3)} ${n1(r * 0.16)} ${n1(high * 0.9)}z`));
  if (isLit)
    to.add(AT$1.lamps, "lamp", ...times(count + 1, (i) => disc(from + i * each, deck + 6, 1.8)));
  to.add(layer, "iron", ...times(count + 1, (i) => box(from + i * each - 0.5, deck, 1, 6)));
}

const OLD$1 = { from: 40, to: 940 };
const GALATA = { from: 1052, to: 1322, tower: 1176 };
const BRIDGE = { from: 1300, near: 1392, far: 1846, to: 1990, deck: 60, tall: 150 };
function blueMosque(to, x, up, isLit) {
  for (const [dx, tall] of [[-34, 92], [34, 92]])
    minaret(to, { x: x + dx, tall, layer: AT$1.back }, up);
  wall(to, { x, up, wide: 132, tall: 20, windows: 17 }, isLit);
  wall(to, { x, up: up + 20, wide: 92, tall: 13, windows: 11 }, isLit);
  wall(to, { x, up: up + 33, wide: 52, tall: 12, windows: 9 }, isLit);
  for (const dx of [-54, -42, 42, 54])
    cupola(to, x + dx, up + 20, 6, 6);
  for (const dx of [-32, 32])
    cupola(to, x + dx, up + 32, 14, 13);
  for (const dx of [-29, 29])
    cupola(to, x + dx, up + 45, 4, 6, AT$1.lit);
  cupola(to, x, up + 45, 26, 23, AT$1.lit);
  for (const [dx, tall] of [[-88, 76], [-64, 98], [64, 98], [88, 76]])
    minaret(to, { x: x + dx, tall, galleries: tall > 80 ? 3 : 2 }, up);
}
function ayasofya(to, x, up, isLit) {
  wall(to, { x, up, wide: 124, tall: 24, windows: 13, isRose: true }, isLit);
  wall(to, { x, up: up + 24, wide: 84, tall: 16, windows: 8, isRose: true }, isLit);
  for (const dx of [-47, 47])
    cupola(to, x + dx, up + 24, 11, 9);
  for (const dx of [-36, 36]) {
    to.add(AT$1.lit, "rose0", box(x + dx - 7, up, 14, 44));
    to.add(AT$1.lit + 0.1, "rose1", box(x + dx + 2, up, 5, 44));
  }
  to.add(AT$1.body, "rose0", box(x - 30, up + 40, 60, 9));
  to.add(AT$1.lit, isLit ? "lamp" : "dome1", ...times(13, (i) => box(x - 27 + i * 4.3, up + 42, 1.8, 5)));
  cupola(to, x, up + 49, 31, 21, AT$1.lit);
  for (const [dx, tall] of [[-76, 78], [-60, 84], [60, 84], [76, 78]])
    minaret(to, { x: x + dx, tall, wide: 5.6, galleries: 1 }, up);
}
function palace(to, x, up, isLit) {
  for (const [dx, wide, tall] of [[-62, 40, 11], [-18, 38, 14], [30, 48, 11]]) {
    wall(to, { x: x + dx, up, wide, tall, windows: Math.round(wide / 7) }, isLit);
    to.add(AT$1.roof, "dome1", `M${n1(x + dx - wide / 2 - 2)} ${n1(-up - tall)}l5-6h${n1(wide - 6)}l5 6z`);
  }
  to.add(AT$1.roof, "stone1", ...times(7, (i) => box(x - 44 + i * 8, up + 16, 2.4, 9)));
  to.add(AT$1.lit, "stone0", box(x + 2, up, 13, 42));
  to.add(AT$1.lit + 0.1, "stone1", box(x + 10, up, 5, 42));
  to.add(AT$1.lit + 0.1, isLit ? "lamp" : "dome1", ...[4.5, 8.5, 12].map((dx) => box(x + dx, up + 32, 1.8, 7)));
  to.add(AT$1.lit + 0.1, "dome1", spire(x + 8.5, up + 42, 16, 24));
}
function farMosque(to, x, size) {
  const up = 26 * size;
  to.add(AT$1.haze, "isle0", `M${n1(x - 150 * size)} 0q${n1(70 * size)} ${n1(-up * 1.2)} ${n1(150 * size)} ${n1(-up * 1.1)}t${n1(150 * size)} ${n1(up * 1.1)}z`);
  to.add(AT$1.haze, "isle0", box(x - 30 * size, up * 0.9, 60 * size, 16 * size), box(x - 18 * size, up * 0.9, 36 * size, 27 * size), dome(x, up * 0.9 + 26 * size, 18 * size, 17 * size));
  to.add(AT$1.haze, "isle0", ...[-44, -32, 32, 44].flatMap((dx) => [box(x + dx * size - 1, up * 0.8, 2, 58 * size), spire(x + dx * size, up * 0.8 + 58 * size, 3, 8 * size)]));
}
const ridgeAt = (x) => {
  const t = (x - OLD$1.from) / (OLD$1.to - OLD$1.from);
  const ends = Math.min(1, t / 0.16) * Math.min(1, (1 - t) / 0.09);
  return Math.max(0, ends) ** 0.6 * (24 + 5 * Math.sin(x / 71) + 3 * Math.sin(x / 29));
};
function oldCity(to, light) {
  const { isLit } = light;
  to.add(AT$1.hill, "isle2", ridge(OLD$1.from, OLD$1.to, ridgeAt));
  const gardens = times(74, (i) => ({ x: OLD$1.from + 24 + i * 11.2, up: ridgeAt(OLD$1.from + 24 + i * 11.2) + rnd(i, 53) * 3, r: rnd(i, 54) }));
  to.rounds(AT$1.trees, "pine1", ...gardens.map(({ x, up, r }) => ({ x, up: up - 2, r: 5 + r * 4 })));
  to.rounds(AT$1.trees + 0.1, "pine0", ...gardens.map(({ x, up, r }) => ({ x: x - 2, up: up + 1, r: 3 + r * 3 })));
  for (const [from, to_] of [[96, 418], [616, 628], [786, 800]])
    for (let x = from, i = from;x < to_; i += 1) {
      const wide = 9 + rnd(i, 55) * 9;
      house(to, { x, up: ridgeAt(x) * (0.45 + rnd(i, 56) * 0.4), wide, tall: 8 + rnd(i, 57) * 8, seed: i }, light);
      x += wide + 1 + rnd(i, 58) * 5;
    }
  blueMosque(to, 520, 20, isLit);
  ayasofya(to, 706, 21, isLit);
  palace(to, 862, 24, isLit);
  to.add(AT$1.front, "stone1", box(OLD$1.from + 20, 0, OLD$1.to - OLD$1.from - 44, 5.5), ...times(13, (i) => box(OLD$1.from + 40 + i * 64, 0, 9, 10)));
}
const hillAt = (x) => {
  const t = (x - GALATA.from) / (GALATA.to - GALATA.from);
  return 44 * Math.sin(Math.PI * Math.max(0, Math.min(1, t))) ** 0.8;
};
function galata(to, light) {
  const { isLit } = light;
  to.add(AT$1.hill, "isle2", ridge(GALATA.from, GALATA.to, hillAt));
  for (const [row, share] of [0.86, 0.5, 0.06].entries())
    for (let x = GALATA.from + 8 + row * 2, i = row * 40;x < GALATA.to - 14; i += 1) {
      const wide = 10 + rnd(i, 61) * 8;
      const tall = 13 + rnd(i, 62) * 11;
      if (rnd(i, 63) > 0.1)
        house(to, { x, up: hillAt(x + wide / 2) * share, wide, tall, seed: 200 + i }, light);
      else
        to.add(AT$1.back + 0.3, "pine0", disc(x + wide / 2, hillAt(x) * share + 6, 7));
      x += wide + 0.5;
    }
  const [x, up] = [GALATA.tower, hillAt(GALATA.tower) - 4];
  to.add(AT$1.body, "stone0", `M${x - 14} ${n1(-up)}l1.6-62h24.8l1.6 62z`, box(x - 15.5, up + 62, 31, 4), box(x - 11, up + 66, 22, 15), box(x - 13, up + 81, 26, 3));
  to.add(AT$1.shade, "stone1", `M${x + 4} ${n1(-up)}v-62h8.4l1.6 62z`, box(x + 4, up + 62, 11.5, 4), box(x + 4, up + 66, 7, 15), box(x + 4, up + 81, 9, 3));
  to.add(AT$1.roof, "dome1", spire(x, up + 84, 29, 33), box(x - 0.6, up + 116, 1.2, 8));
  to.add(AT$1.roof + 0.1, "dome0", `M${x - 14.5} ${n1(-up - 84)}l14.5-33 1 33z`);
  to.add(AT$1.lit, isLit ? "lamp" : "dome1", ...times(5, (i) => `M${n1(x - 9.4 + i * 4.3)} ${n1(-up - 68)}v-7a1 1 0 0 1 2.2 0v7z`), ...[16, 30, 44].flatMap((h) => [box(x - 7, up + h, 2.2, 4.5), box(x + 1, up + h + 4, 2.2, 4.5)]));
}
function bridge(to, light) {
  const { from, near, far, to: end, deck, tall } = BRIDGE;
  const side = (x) => Math.min(1, Math.max(0, (x - 1900) / 260)) ** 0.8 * (64 + 14 * Math.sin(x / 190) + 6 * Math.sin(x / 67));
  to.add(AT$1.haze, "isle0", `M1010 0q160-40 330-34t300-10 330 12 420-8 800 6V0z`);
  to.add(AT$1.hill, "isle2", ridge(1900, 3200, side));
  to.rounds(AT$1.trees, "pine1", ...times(70, (i) => ({ x: 1960 + i * 18, up: side(1960 + i * 18) * (0.3 + rnd(i, 64) * 0.7), r: 6 + rnd(i, 65) * 6 })));
  times(44, (i) => house(to, { x: 1980 + i * 27, up: side(1980 + i * 27) * (0.1 + rnd(i, 66) * 0.6), wide: 12 + rnd(i, 67) * 8, tall: 11 + rnd(i, 68) * 8, seed: 400 + i }, light));
  hungDeck(to, { from, near, far, to: end, deck, tall, ink: "stone1", cable: "stone0" }, light);
  to.add(AT$1.back, "stone1", ...[1322, 1370, 1880, 1912].map((x) => box(x, 0, 4, deck - 2)));
  for (const x of [near, far]) {
    to.add(AT$1.back + 0.1, "stone0", box(x - 5, 0, 4, tall), box(x + 3, 0, 4, tall), ...[30, 92, 128].map((up) => box(x - 5, up, 12, 3.5)));
    to.add(AT$1.back + 0.2, "stone1", box(x + 5, 0, 2, tall));
  }
}
function ortakoy(to, isLit) {
  const x = 1346;
  to.add(AT$1.front, "stone0", box(x - 30, 0, 60, 4), box(x - 16, 4, 32, 30));
  to.add(AT$1.front + 0.1, "stone1", box(x + 7, 4, 9, 30), box(x + 16, 0, 14, 4));
  to.add(AT$1.front + 0.2, isLit ? "lamp" : "dome1", ...[-12, -5, 2].flatMap((dx) => [`M${x + dx} -8v-9a2 2 0 0 1 4 0v9z`, `M${x + dx} -22v-6a2 2 0 0 1 4 0v6z`]));
  cupola(to, x, 34, 14, 14, AT$1.front + 0.3);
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
const ferryCss = `.b-ferry{${loopIn("b-ferry", FERRY.seconds, 1)}}@keyframes b-ferry{from{transform:translateX(-120px)}to{transform:translateX(1760px)}}`;

const isFair = (sky) => sky.weather === undefined || sky.weather === "clear" || sky.weather === "cloudy";
const FLOCK = [[0, 0, 1], [-24, 11, 0.9], [-30, -9, 0.85], [-52, 20, 0.8], [-60, -2, 0.75], [-84, 9, 0.7]];
const wings = (up) => FLOCK.map(([x, y, s]) => `M${(x - 8 * s).toFixed(1)} ${(y - up * s).toFixed(1)}Q${(x - 3 * s).toFixed(1)} ${(y - 1.5 - up * 0.4).toFixed(1)} ${x} ${y}Q${(x + 3 * s).toFixed(1)} ${(y - 1.5 - up * 0.4).toFixed(1)} ${(x + 8 * s).toFixed(1)} ${(y - up * s).toFixed(1)}`).join("");
const ROUND$4 = 118;
const birds$1 = (seconds) => `<g class="b-birds s-bird" style="animation-delay:-${(seconds + 30) % ROUND$4}s"><path class="b-flapa" d="${wings(6)}"/><path class="b-flapb" d="${wings(-2)}"/></g>`;
const LEAVES = [[0.06, 380, 7], [0.2, 620, 9], [0.34, 480, 6], [0.52, 700, 8], [0.7, 300, 7], [0.86, 560, 9]];
const LEAF_INKS = ["roof", "lamp", "leaf1"];
const leaves$1 = () => LEAVES.map(([late, y, seconds], i) => `<g class="b-leaf" style="${loopIn("b-leaf", seconds, 4 / 3, Math.round(late * seconds))}"><path class="f-${LEAF_INKS[i % LEAF_INKS.length] ?? "roof"}" d="M0 ${y}q7-7 15 0q-8 6-15 0z"/></g>`).join("");
function flyers(sky, seconds) {
  const wind = sky.wind ?? 0;
  const flying = sky.phase !== "night" && isFair(sky) && wind < 2 ? birds$1(seconds) : "";
  const isLeafy = sky.weather !== "snow" && (wind === 2 || wind === 1 && sky.season === "autumn");
  return flying + (isLeafy ? leaves$1() : "");
}
const lifeCss = `.b-birds path{fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.b-birds{${loop("b-birds", ROUND$4)};transform:translate(-120px,270px)}
@keyframes b-birds{from{transform:translate(-120px,290px)}to{transform:translate(1980px,150px)}}
.b-flapa{animation:b-flap 1s steps(1,end) infinite}.b-flapb{opacity:0;animation:b-flap 1s steps(1,end) -.5s infinite}@keyframes b-flap{0%{opacity:1}50%{opacity:0}}
.b-leaf{opacity:0}@keyframes b-leaf{0%{transform:translate(-40px,0);opacity:0}25%{transform:translate(390px,-46px);opacity:.9}50%{transform:translate(820px,10px);opacity:.9}75%{transform:translate(1240px,28px);opacity:.8}100%{transform:translate(1660px,-20px);opacity:0}}
`;

const ARC_STEPS = 24;
const WAY = { from: 340, to: 560, high: 104, low: 210 };
const LOW$1 = { over: 8, per: 640, most: 86 };
const R = { moon: 25, day: 29, dusk: 42, dawn: 35 };
const radiusOf = (sky) => sky.phase === "night" ? R.moon : R[sky.phase];
function lightPlace(sky) {
  const at = Math.round(sky.at * ARC_STEPS) / ARC_STEPS;
  const x = Math.round(WAY.from + at * (WAY.to - WAY.from));
  if (sky.phase === "dawn" || sky.phase === "dusk")
    return { x, up: Math.round(SEA + LOW$1.over + Math.min(LOW$1.most, LOW$1.per * (sky.phase === "dusk" ? Math.max(0, 1 - sky.at) : sky.at))) };
  return { x, top: Math.round(WAY.low - (WAY.low - WAY.high) * Math.sin(Math.PI * at)) };
}
const TALL$2 = 880;
function lightShift(from, to) {
  const topOf = (place) => ("top" in place) ? place.top : TALL$2 - place.up;
  const [a, b] = [lightPlace(from), lightPlace(to)];
  return { x: b.x - a.x, y: topOf(b) - topOf(a) };
}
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
const SEAS = [[-0.35, -0.32, 0.3], [0.1, -0.42, 0.2], [0.38, -0.12, 0.23], [-0.45, 0.16, 0.26], [0.05, 0.12, 0.13], [0.22, 0.52, 0.12]];
const FULL$3 = 4;
function moonSvg(phase, id) {
  const lit = litPart(phase, R.moon);
  const seas = SEAS.map(([x, y, r]) => `<circle cx="${n1(x * R.moon)}" cy="${n1(y * R.moon)}" r="${n1(r * R.moon)}"/>`).join("");
  const dark = `<circle class="f-sun" r="${R.moon}" opacity=".16"/>`;
  return lit === "" ? dark : `${dark}<clipPath id="${id}-lit"><path d="${lit}"/></clipPath><path class="b-moon f-sun" d="${lit}"/><g class="f-halo" opacity=".45" clip-path="url(#${id}-lit)">${seas}</g>`;
}
const shareOf = (phase) => (1 - Math.cos(2 * Math.PI * phase / EIGHTHS)) / 2;
const RINGS = [[2.9, 0.12], [2.05, 0.18], [1.45, 0.24]];
function lightAt(sky, id) {
  const r = radiusOf(sky);
  const isNight = sky.phase === "night";
  const phase = sky.moon ?? FULL$3;
  const share = isNight ? 0.3 + 0.7 * shareOf(phase) : 1;
  const rings = RINGS.map(([k, alpha]) => `<circle class="f-halo" r="${n1(r * k)}" opacity="${n1(alpha * share * 10) === "0" ? 0 : (alpha * share).toFixed(2)}"/>`).join("");
  const disc = `${outward(id, [[0, "halo", 0.75], [0.35, "halo", 0.34], [1, "halo", 0]])}<g opacity="${n1(share)}"><circle r="${r * 7}" fill="url(#${id})"/></g>${rings}${isNight ? moonSvg(phase, id) : `<circle class="b-sun f-sun" r="${r}"/>`}`;
  const place = lightPlace(sky);
  return "top" in place ? `<g transform="translate(${place.x},${place.top})">${disc}</g>` : fromFoot(`<g transform="translate(${place.x},${-place.up})">${disc}</g>`);
}
const roadWide = (sky) => (sky.phase === "day" ? 26 : 34) * (sky.phase === "night" ? 0.5 + 0.5 * shareOf(sky.moon ?? FULL$3) : 1);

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
const BIG = {
  umbrella: [
    "............r............",
    "........hhhrrrhhh........",
    ".....rrhhhhrrrhhhhrr.....",
    "...hrrrhhhhrrrhhhhrrrh...",
    "..hhrrrhhhhrrrhhhhrrrhh..",
    ".hhhrrrhhhhrrrhhhhrrrhhh.",
    "hhhrrrhhhhrrrrrhhhhrrrhhh",
    "h.hr.rrh.hhr.rrhh.hrr.r.h",
    "............k............",
    "............k............",
    "............k............",
    "............k............",
    "............k............",
    "............k............",
    "............k............",
    "............k............",
    "uuuu........k....uuuuuu.."
  ],
  castle: [
    ".......k.......",
    ".......krr.....",
    ".......kr......",
    ".....t.t.t.....",
    ".....ttttt.....",
    "t.t..tttuu..t.t",
    "ttt..ttkuu..ttt",
    "ttu.t.tkuut.ttu",
    "ttutttttttttttu",
    "ttuttttkkkttttu",
    "tttttttkkkttuuu",
    "ttttttukkkuttuuu"
  ],
  boat: [
    "w......................w",
    "rw....................wr",
    "rrwwwwwwwwwwwwwwwwwwwwrr",
    ".rrrrrrrrrrrrrrrrrrrrrr.",
    ".hhhhhhhhhhhhhhhhhhhhhh.",
    "..rrrrrrrrrrrrrrrrrrrr..",
    "...rrrrrrrrrrrrrrrrrr...",
    "uuuuuuuuuuuuuuuuuuuuuuuu"
  ],
  fire: ["....k......k....", ".kkkkk....kkkk..", "...kkkkkkkkk....", "cb..kkkkkkk..cb.", "bbcbbkcbkcbbcbbc"],
  snowcrab: [
    "...k.......k...",
    "...w.......w...",
    "...wwwwwwwww...",
    "..wwwwwwwwwww..",
    "..wwkwwwwwkww..",
    "w.wwkwwwwwkww.w",
    "wwwwwwwwwwwwwww",
    "w.wwwkkkkkwww.w",
    "..wwwwwwwwwww..",
    "...rrrrrrrrr...",
    "...wwwwwwrww...",
    "..wwwwwwwrwww..",
    "..wwwwwwwwwww.."
  ],
  lantern: [".kkk.", "kkkkk", "khyhk", "kyyyk", "khyhk", "kkkkk", "..k..", "..k..", "..k..", "..k..", "..k..", "..k..", ".uku."],
  cart: [
    ".rrrrrrrrrrrrrrrrrrrrrr.",
    "rrrhhhrrrhhhrrrhhhrrrhhh",
    "rrrhhhrrrhhhrrrhhhrrrhhh",
    ".r..h..r..h..r..h..r..h.",
    "..k..................k..",
    "..k..................k..",
    "..kiiiiiiiiiiiiiiiiiik..",
    "..kiyyyiyyyiyyyiyyyiik..",
    "..kiyiyiyiyiyiyiyiyiik..",
    "..kiyyyiyyyiyyyiyyyiik..",
    ".kkkkkkkkkkkkkkkkkkkkkk.",
    ".rrrrrrrrrrrrrrrrrrrrrr.",
    ".rryrrryrrryrrryrrryrrr.",
    ".rrrrrrrrrrrrrrrrrrrrrr.",
    "...xxx............xxx...",
    "..x.x.x..........x.x.x..",
    "..xxxxx..........xxxxx..",
    "..x.x.x..........x.x.x..",
    "uuuxxxuuuuuuuuuuuuxxxuuu"
  ],
  cat: ["..r...r.......", "..rr.rr.......", "..rrrrr.......", "..rkrkr.......", "..rrwrr.....r.", "...www......rr", "...rwrrr.....r", "..rwwwrrrr..rr", "..rwwwryrrrrr.", "..rwwrrryrrr..", "..rwwrrrrrr...", ".wwrwwrrrww...", "uuuuuuuuuuuuu."],
  sheep: ["..............", "....cccccc....", "..cciicciicc..", ".ciicciicciicx", ".ccicciiccicxx", ".ciicciicciixkx", ".cciicciiccc.xx", "..cccccccccc..", "...x.x..x.x...", "...x.x..x.x...", "uuuuuuuuuuuuuu"],
  tent: [
    "..........kk..........",
    "..........rr..........",
    ".........rrrr.........",
    "........rrrrhh........",
    ".......rrrrhhhh.......",
    "......rrrrrhhhhh......",
    ".....rrrrrkkhhhhh.....",
    "....rrrrrrkykhhhhh....",
    "...rrrrrrkkykkhhhhh...",
    "..rrrrrrrkyyykhhhhhh..",
    ".rrrrrrrkkyyykkhhhhhh.",
    "rrrrrrrrkyyyyykhhhhhhh",
    "kuuuuuuuuuuuuuuuuuuuuk"
  ],
  camel: [
    "..................kk....",
    ".................tttt...",
    ".................tktttt.",
    ".........tt......ttttttt",
    "........tttt.....ttt.kk.",
    ".......tttttt....ttt....",
    "......tttttttt..tttt....",
    "....rrryrryrrrttttt.....",
    "...trryyryyrrttttt......",
    "..ttrrryrryrrtttt.......",
    ".tttttttttttttttt.......",
    ".tkttttttttttttt........",
    ".k.ttttttttttttttt......",
    "..tttuuuttttuuutttt.....",
    "uuuuuuuuuuuuuuuuuuuuuuu."
  ],
  brazier: ["...rk.rk.rkrk...", "..rkrkrkrkrkrk..", ".xxxxxxxxxxxxxx.", "..kkkkkkkkkkkk..", "..kyykkyykkyyk..", "..kkkkkkkkkkkk..", "...xx......xx...", "...x........x...", "uuxxuuuuuuuuxxuu"]
};
const SNOWED = ["tuft", "rock", "drift", "sprig", "twig"];
const WARM$1 = ["spring", "summer", undefined];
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
  return own === "flower" && !WARM$1.includes(sky.season) ? "sprig" : own;
}

const WIDE$2 = 3200;
const STEP$2 = 40;
const sandY = (x) => 196 + 15 * Math.sin(x / 290 + 0.6) + 5 * Math.sin(x / 97);
const ROWS$5 = { beach: 6, quay: 4 };
const PERIOD = { least: 260, more: 60 };
function water(sky) {
  const wind = sky.weather === "storm" ? 2 : sky.wind ?? 0;
  const [count, apart] = isBeach(sky) ? [ROWS$5.beach, 3.2] : [ROWS$5.quay, 7.4];
  const rows = times(count, (i) => {
    const wide = PERIOD.least + i * PERIOD.more;
    const tall = 14;
    const ink = wind === 2 && i > 2 && i % 2 === 1 ? "foam" : "wave";
    const d = times(3 + wind, (k) => {
      const w = (10 + i * 7) * (0.6 + rnd(i * 9 + k, 7));
      return `M${n1(rnd(i * 5 + k, 8) * (wide - w))} ${n1(4 + k * (1 + i * 0.5))}q${n1(w / 2)} ${n1(-(1 + i * 0.45) * (1 + wind * 0.6))} ${n1(w)} 0`;
    }).join("");
    return `<pattern id="b-w-${i}" width="${wide}" height="${tall}" patternUnits="userSpaceOnUse"><path class="s-${ink}" fill="none" stroke-width="${n1(0.9 + i * 0.22 + wind * 0.25)}" stroke-linecap="round" opacity="${n1(0.45 + i * 0.06)}" d="${d}"/></pattern><g transform="translate(0,${n1(-SEA + 3 + i * i * apart)})"><rect class="b-w${i}" x="${-wide}" width="${WIDE$2 + 2 * wide}" height="${tall}" fill="url(#b-w-${i})"/></g>`;
  });
  const hurry = [1, 0.7, 0.45][wind] ?? 1;
  return {
    css: times(count, (i) => slide(`b-w${i}`, (i % 2 === 0 ? 1 : -1) * (PERIOD.least + i * PERIOD.more), Math.round((60 - i * 4) * hurry))).join(""),
    still: `${downward("b-sea", [[0, "sea0"], [0.4, "sea1"], [1, "sea2"]])}<rect y="${-SEA}" width="100%" height="${SEA}" fill="url(#b-sea)"/>`,
    swell: rows.join("")
  };
}
const GLINTS = 30;
function road$1(sky) {
  const { x: at } = lightPlace(sky);
  const wide = roadWide(sky);
  const lot = (which) => times(GLINTS, (i) => {
    if (i % 2 !== which)
      return "";
    const w = wide + i * 4.2 * rnd(i, 11);
    const x = (rnd(i, 12) - 0.5) * (10 + i * 2.6);
    return `M${n1(at + x - w / 2)} ${n1(-SEA + 2 + i * 3.7)}h${n1(w)}a1.2 1.2 0 0 1 0 ${n1(1.6 + i * 0.05)}h${n1(-w)}z`;
  }).join("");
  return [0, 1].map((which) => `<path class="b-road f-road"${which === 0 ? "" : ' style="animation-delay:-1s"'} d="${lot(which)}"/>`).join("");
}
const BOATS = [{ seconds: 420, late: 190, down: 18, size: 1.15 }, { seconds: 640, late: 250, down: 5, size: 0.6 }];
const isOut = (sky) => sky.weather !== "storm" && !(sky.weather === "snow" && sky.wind === 2);
function boat(which, sky, timing) {
  if (!isOut(sky))
    return "";
  const { late, down, size, seconds } = BOATS[which];
  return `<g class="b-boat${which}" style="animation-delay:-${(timing.seconds + late) % seconds}s"><g transform="translate(0,${-SEA + down}) scale(${size})"><g class="b-bob"><path class="f-roof" d="M-17 0h36l-7 9h-23z"/><path class="f-sail" d="M1-44V-4h22z"/><path class="f-cloud" d="M-2-38V-4h-15z"/>${timing.isLit ? '<circle class="f-lamp" cx="14" cy="-3" r="2.6"/>' : ""}</g></g></g>`;
}
const line = (up, isFirst = true) => times(WIDE$2 / STEP$2 + 1, (i) => `${i === 0 && isFirst ? "M" : "L"}${i * STEP$2} ${n1(-sandY(i * STEP$2) - up - 3 * Math.sin(i * STEP$2 / 61))}`).join("");
const under$1 = (up) => `M0 0${line(up, false)}L${WIDE$2} 0z`;
const LIES = ["pebbles", "sprig", "shell", "tuft", "star", "ripple", "conch", "tuft", "drift", "pebbles", "flower", "rock", "ripple", "shell"];
const APART = { least: 24, more: 40 };
const DOT$1 = 1.5;
function things(sky, edge = sandY) {
  const d = new Map;
  for (let x = 20, i = 0;x < 2200; i += 1, x += APART.least + rnd(i, 21) * APART.more) {
    const thing = lying(LIES[Math.floor(rnd(i, 23) * LIES.length)] ?? "sprig", sky);
    if (thing === undefined)
      continue;
    const rows = LOW[thing];
    const top = -edge(x) + 14 + rnd(i, 22) ** 1.4 * 150;
    rows.forEach((row, y) => {
      for (const found of row.matchAll(/([a-z])\1*/g)) {
        const ink = LETTERS[found[1] ?? ""];
        if (ink === undefined)
          continue;
        const runs = d.get(ink) ?? [];
        runs.push(`M${n1(Math.round(x) + found.index * DOT$1)} ${n1(Math.round(top) + y * DOT$1)}h${n1(found[0].length * DOT$1)}`);
        d.set(ink, runs);
      }
    });
  }
  return `<g fill="none" stroke-width="${DOT$1}">${[...d].map(([ink, runs]) => `<path class="s-${ink}" d="${runs.join("")}"/>`).join("")}</g>`;
}
function beach(sky) {
  const glimmer = sky.phase === "night" && sky.weather !== "snow" ? `<path class="b-road s-foam" fill="none" stroke-width="2.4" stroke-linecap="round" d="${times(46, (i) => `M${n1(rnd(i, 15) * 1700)} ${n1(-sandY(rnd(i, 15) * 1700) - 12 - rnd(i, 16) * 26)}h0`).join("")}"/>` : "";
  return `${rollers()}<g class="b-tide"><path class="f-shallow" d="${under$1(13)}"/><path class="s-foam" fill="none" stroke-width="3.4" stroke-linecap="round" d="${line(13)}"/><path class="s-foam" fill="none" stroke-width="1.6" stroke-dasharray="46 30 14 22" d="${line(21)}"/></g>${glimmer}<path class="f-sand2" d="${under$1(4)}"/>${downward("b-sand", [[0, "sand1"], [SAND_EVEN, "sand0"], [1, "sand0"]])}<path fill="url(#b-sand)" d="${under$1(0)}"/>${things(sky)}`;
}
const SAND_EVEN = 0.16;
const TIDE$1 = { seconds: 8, by: [8, 10, 15] };
const ROLL = { from: [74, 88, 104], up: 13 };
const rollers = () => ["b-roll", "b-roll2"].map((name) => `<g class="${name}"><path class="s-wave" fill="none" stroke-width="8" opacity=".4" d="${line(ROLL.up + 5)}"/><path class="s-foam" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="120 34 60 18 190 52" d="${line(ROLL.up)}"/></g>`).join("");
function seaCss(sky, seconds) {
  const wind = sky.weather === "storm" ? 2 : sky.wind ?? 0;
  const by = TIDE$1.by[wind] ?? 8;
  const out = ROLL.from[wind] ?? 74;
  return `.b-road{${loopIn("b-road", 2, 2, seconds)}}@keyframes b-road{50%{opacity:.25}}.b-bob{${loopIn("b-bob", 4, 2, seconds)}}@keyframes b-bob{50%{transform:translateY(-1.6px) rotate(2.4deg)}}
.b-boat0{${loop("b-boat", BOATS[0].seconds)}}.b-boat1{${loop("b-boat", BOATS[1].seconds)}}@keyframes b-boat{from{transform:translateX(-60px)}to{transform:translateX(1700px)}}
.b-tide{${loopIn("b-tide", TIDE$1.seconds, 2, seconds)}}@keyframes b-tide{0%,100%{transform:translateY(7px)}50%{transform:translateY(${7 - 2 * by}px)}}
.b-roll,.b-roll2{opacity:0}.b-roll{${loopSlow("b-roll", TIDE$1.seconds, 4, seconds)}}@keyframes b-roll{0%{opacity:0;transform:translateY(${-out}px)}25%{opacity:.35;transform:translateY(${n1(-out * 0.72)}px)}75%{opacity:.85;transform:translateY(${n1(-out * 0.2)}px)}100%{opacity:1;transform:translateY(7px)}}
.b-roll2{${loopSlow("b-roll2", TIDE$1.seconds, 2, seconds + TIDE$1.seconds / 2)}}@keyframes b-roll2{0%{opacity:0;transform:translateY(${n1(-out * 1.1)}px)}50%{opacity:.4;transform:translateY(${n1(-out * 0.7)}px)}100%{opacity:0;transform:translateY(${n1(-out * 0.45)}px)}}
`;
}

const WIDE$1 = 3200;
const STEP$1 = 40;
const lawnY = (x) => 200 + 4 * Math.sin(x / 310 + 0.6) + 1.5 * Math.sin(x / 97);
const WALK$2 = 13;
const QUAY = 9;
const edge = (up, isFirst = true) => {
  const at = (i) => Math.round((-lawnY(i * STEP$1) - up) * 10) / 10;
  return `${isFirst ? "M" : "L"}0 ${n1(at(0))}l${times(WIDE$1 / STEP$1, (i) => `${STEP$1} ${n1(at(i + 1) - at(i))}`).join(" ")}`.replace(/ -/g, "-");
};
const under = (up) => `M0 0${edge(up, false)}L${WIDE$1} 0z`;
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
function cypress(to, x, tall) {
  const up = lawnY(x) - 4;
  const wide = tall * 0.13;
  const flame = (w, t, dx) => `M${n1(x + dx)} ${n1(-up - t)}C${n1(x + dx + w * 0.9)} ${n1(-up - t * 0.66)} ${n1(x + dx + w * 1.15)} ${n1(-up - t * 0.2)} ${n1(x + dx + w * 0.5)} ${n1(-up - 5)}h${n1(-w)}C${n1(x + dx - w * 1.15)} ${n1(-up - t * 0.2)} ${n1(x + dx - w * 0.9)} ${n1(-up - t * 0.66)} ${n1(x + dx)} ${n1(-up - t)}z`;
  to.add(18, "wood", box(x - 2, up, 4, 8));
  to.add(18, "pine1", flame(wide, tall, 0));
  to.add(19, "pine0", flame(wide * 0.52, tall * 0.9, -wide * 0.3));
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
function poplar$1(to, x, tall, sky) {
  const up = lawnY(x) - 4;
  to.draw(18, "wood", { wide: 4 }, `M${x} ${n1(-up)}v${n1(-tall * 0.9)}`);
  to.draw(18, "wood", { wide: 1.4 }, ...times(16, (i) => {
    const foot = up + tall * (0.16 + i * 0.045);
    const way = i % 2 === 0 ? 1 : -1;
    return `M${x} ${n1(-foot)}q${n1(way * tall * 0.05)} ${n1(-tall * 0.06)} ${n1(way * tall * 0.055 * (1 - i / 22))} ${n1(-tall * 0.2)}`;
  }));
  const crown = isWhite(sky) ? undefined : CROWN[sky.season ?? "summer"];
  if (crown === undefined)
    return;
  const [low, , high] = sky.season === "spring" ? ["leaf1", "leaf0", "leaf0"] : crown.inks;
  const flame = (w, t, dx) => `M${n1(x + dx)} ${n1(-up - t)}C${n1(x + dx + w)} ${n1(-up - t * 0.7)} ${n1(x + dx + w * 1.1)} ${n1(-up - t * 0.34)} ${n1(x + dx + w * 0.3)} ${n1(-up - t * 0.14)}h${n1(-w * 0.6)}C${n1(x + dx - w * 1.1)} ${n1(-up - t * 0.34)} ${n1(x + dx - w)} ${n1(-up - t * 0.7)} ${n1(x + dx)} ${n1(-up - t)}z`;
  to.add(19, low, flame(tall * 0.12, tall, 0));
  to.add(20, high, flame(tall * 0.06, tall * 0.92, -tall * 0.035));
}
function bushes(to, x, count, r, isSnowed) {
  const all = times(count, (i) => ({ x: x + (i - (count - 1) / 2) * r * 1.3, up: lawnY(x) + r * 0.3, r: r * (0.86 + rnd(i + x, 89) * 0.3) }));
  to.rounds(18, "pine1", ...all);
  to.rounds(19, "pine0", ...all.map((one) => ({ x: one.x - r * 0.2, up: one.up + r * 0.26, r: one.r * 0.62 })));
  if (isSnowed)
    to.add(20, "sand1", ...all.map((one) => oval(one.x - r * 0.1, one.up + r * 0.72, one.r * 0.66, r * 0.2)));
}
const LEAFY = [{ x: 312, tall: 262, seed: 3, lean: -0.05 }, { x: 1488, tall: 236, seed: 11, lean: 0.06 }, { x: 2010, tall: 290, seed: 17, lean: 0.05 }];
const SLIM = [[168, 176], [204, 138], [1590, 184], [1630, 150], [2230, 170]];
const PINES = [{ x: 70, tall: 226, seed: 5 }, { x: 1790, tall: 236, seed: 7 }, { x: 2390, tall: 220, seed: 9 }, { x: 2640, tall: 240, seed: 13 }];
const LOW_SPOTS = [[70, 5, 20], [186, 4, 15], [1606, 5, 17], [1790, 5, 22], [2230, 4, 18], [2420, 6, 22]];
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
function planted(to, sky) {
  const { frame, slim, far } = plantingOf(sky);
  const isSnowed = isWhite(sky);
  const alone = [];
  const still = (x, tall, lean) => alone.push(palm(x, lawnY(x) - 10, tall, lean));
  for (const [x, tall] of SLIM) {
    if (slim === "cypress")
      cypress(to, x, tall);
    if (slim === "fir")
      bigFir(to, x, tall * 0.94, isSnowed);
    if (slim === "poplar")
      poplar$1(to, x, tall * 1.16, sky);
  }
  for (const tree of PINES) {
    if (far === "pine")
      stonePine(to, tree, sky);
    if (far === "fir")
      bigFir(to, tree.x, tree.tall, isSnowed);
    if (far === "palm")
      still(tree.x, tree.tall * 0.62, tree.seed % 4 === 1 ? 0.8 : -0.6);
  }
  if (far === "bush")
    for (const [x, count, r] of LOW_SPOTS)
      bushes(to, x, count, r, isSnowed);
  for (const tree of LEAFY) {
    if (frame === "leafy")
      leafy(to, tree, sky);
    if (frame === "pine")
      stonePine(to, { ...tree, tall: tree.tall * 0.86 }, sky);
    if (frame === "fir")
      bigFir(to, tree.x, tree.tall * 0.95, isSnowed);
    if (frame === "palm")
      still(tree.x, tree.tall * 0.72, tree.seed === 11 ? 0.7 : -0.7), still(tree.x + (tree.seed === 11 ? 62 : -66), tree.tall * 0.5, tree.seed === 11 ? -0.5 : 0.6);
  }
  return alone.join("");
}
const LAMPS = [250, 566, 882, 1232, 1548, 1864, 2180, 2496];
const LAMP = { tall: 104 };
function lampPost(to, x, sky) {
  const up = lawnY(x) + 5;
  const top = up + LAMP.tall;
  to.add(26, "iron", box(x - 5, up, 10, 4), box(x - 3.2, up + 4, 6.4, 10), box(x - 1.4, up + 14, 2.8, LAMP.tall - 14), box(x - 2.6, up + 40, 5.2, 2), box(x - 4.5, top, 9, 2), spire(x, top + 16, 15, 7), box(x - 0.7, top + 22, 1.4, 4));
  to.add(27, isLampLit(sky) ? "lamp" : "sky3", `M${x - 3.5} ${n1(-top - 2)}l-2.5-14h12l-2.5 14z`);
  if (isWhite(sky))
    to.add(28, "sand1", spire(x, top + 19, 10, 5));
}
function bench(to, x, sky) {
  const up = lawnY(x) + 1;
  to.add(26, "iron", ...[-24, 20].flatMap((dx) => [box(x + dx, up, 3, 15), box(x + dx - 1, up, 6, 2), box(x + dx, up + 15, 2.4, 17)]));
  to.add(27, "roof", box(x - 29, up + 13, 58, 3.4), box(x - 28, up + 20, 56, 3.2), box(x - 28, up + 25.5, 56, 3.2));
  if (isWhite(sky))
    to.add(28, "sand1", `M${x - 29} ${n1(-up - 16)}q29-9 58 0z`, `M${x - 28} ${n1(-up - 28.5)}q28-5 56 0z`);
}
const BENCHES = [700, 1110, 1690, 2100];
function railing(to, isSnowed) {
  const at = (x) => lawnY(x) + WALK$2 - 1;
  const posts = times(WIDE$1 / 158, (i) => i * 158 + 92);
  to.add(12, "stone1", ...posts.map((x) => box(x - 4.5, at(x), 9, 21)));
  to.add(13, "stone0", ...posts.flatMap((x) => [box(x - 4.5, at(x), 5, 21), box(x - 6, at(x) + 21, 12, 3.4)]));
  for (const up of [5, 16.5])
    to.draw(11, "iron", { wide: 1.7 }, edge(WALK$2 - 1 + up));
  to.draw(11, "iron", { wide: 11.5, dash: "1 10" }, edge(WALK$2 - 1 + 10.75));
  if (isSnowed)
    to.add(14, "sand1", ...posts.map((x) => `M${x - 6.5} ${n1(-at(x) - 24)}q6.5-7 13 0z`));
}
const ROCKS = [[470, 118, 30], [1196, 142, 22], [1340, 96, 34], [226, 64, 40], [1730, 110, 36], [2120, 150, 30], [2560, 90, 44]];
function rocks(to, isSnowed) {
  for (const [x, up, r] of ROCKS) {
    to.add(9, "sand2", oval(x + r * 0.2, up - r * 0.06, r * 1.25, r * 0.2));
    to.add(10, "stone1", `M${x - r} ${-up}l${n1(r * 0.24)} ${n1(-r * 0.5)} ${n1(r * 0.5)} ${n1(-r * 0.3)} ${n1(r * 0.6)} ${n1(r * 0.12)} ${n1(r * 0.5)} ${n1(r * 0.34)} ${n1(r * 0.16)} ${n1(r * 0.34)}z`);
    to.add(10.1, isSnowed ? "sand1" : "stone0", `M${x - r} ${-up}l${n1(r * 0.24)} ${n1(-r * 0.5)} ${n1(r * 0.5)} ${n1(-r * 0.3)} ${n1(r * 0.6)} ${n1(r * 0.12)} ${n1(-r * 0.5)} ${n1(r * 0.16)} ${n1(-r * 0.36)} ${n1(r * 0.52)}z`);
  }
}
const FENCE = { every: 86, tall: 30 };
function fence(to, isSnowed) {
  const posts = times(WIDE$1 / FENCE.every, (i) => i * FENCE.every + 30);
  const at = (x) => lawnY(x) - 2;
  for (const up of [12, 23])
    to.draw(25, "wood", { wide: 3.4 }, ...posts.map((x, i) => `M${x} ${n1(-at(x) - up - i % 3)}L${x + FENCE.every} ${n1(-at(x + FENCE.every) - up + i % 2)}`));
  to.add(25.1, "wood", ...posts.map((x, i) => box(x - 3, at(x), 6, FENCE.tall + i % 3 * 2)));
  to.add(25.2, isSnowed ? "sand1" : "roof", ...posts.map((x, i) => box(x - 3, at(x) + FENCE.tall + i % 3 * 2 - 1, 6, isSnowed ? 4 : 1.6)));
  if (isSnowed)
    to.draw(25.2, "sand1", { wide: 2.2 }, ...posts.map((x, i) => `M${x + 5} ${n1(-at(x) - 25 - i % 3)}L${x + FENCE.every - 5} ${n1(-at(x + FENCE.every) - 25 + i % 2)}`));
}
const laid = (id, { wide, tall }, drawn) => `<pattern id="${id}" width="${wide}" height="${tall}" patternUnits="userSpaceOnUse" y="${-tall}">${`<g transform="translate(0,${tall})">${drawn}</g>`}</pattern><rect y="${-tall}" width="${WIDE$1}" height="${tall}" fill="url(#${id})"/>`;
const TURF = { wide: 1320, tall: 196 };
function lawn(sky) {
  const to = sheet();
  const isSnowed = isWhite(sky);
  const spot = (i, salt) => {
    const near = rnd(i, salt + 1) ** 0.8;
    return { x: 12 + rnd(i, salt) * (TURF.wide - 24), up: 182 - near * 174, near };
  };
  const tuft = ({ x, up, near }) => {
    const t = 4 + near * 7;
    return `M${n0(x)} ${n0(-up)}l${n0(-t * 0.5)} ${n0(-t * 0.7)}m${n0(t * 0.6)} ${n0(t * 0.6)}v${n0(-t)}m${n0(t * 0.3)} ${n0(t)}l${n0(t * 0.5)} ${n0(-t * 0.7)}`;
  };
  const tufts = (ink, count, salt) => times(count, (i) => spot(i, salt)).forEach((at) => to.draw(6, ink, { wide: at.near > 0.5 ? 2.6 : 1.6 }, tuft(at)));
  tufts("sand2", isSnowed ? 24 : 78, 101);
  if (!isSnowed)
    tufts("sand1", 54, 104);
  if (isSnowed)
    to.add(5, "sand1", ...times(15, (i) => spot(i, 107)).map(({ x, up, near }) => oval(Math.min(TURF.wide - 140, Math.max(140, x)), up, 46 + near * 90, 4 + near * 8)));
  else if (sky.season === "spring") {
    const beds = times(90, (i) => spot(i, 110));
    for (const [k, ink] of ["roof", "lamp", "bloom"].entries())
      to.add(8, ink, ...beds.filter((_, i) => i % 3 === k).map(({ x, up, near }) => `M${n1(x - 1 - near * 1.5)} ${n1(-up - 5 - near * 7)}l${n1(1 + near * 1.5)} 2 ${n1(1 + near * 1.5)}-2v${n1(3 + near * 3)}q${n1(-1 - near * 1.5)} 3 ${n1(-2 - near * 3)} 0z`));
    to.draw(7, "leaf1", { wide: 1.2 }, ...beds.map(({ x, up, near }) => `M${n1(x)} ${n1(-up)}v${n1(-2 - near * 4)}`));
  } else if (sky.season === "summer")
    to.rounds(8, "foam", ...times(54, (i) => spot(i, 113)).map(({ x, up, near }) => ({ x, up, r: 1 + near * 1.3 })));
  else {
    const fallen = times(sky.season === "autumn" ? 124 : 20, (i) => spot(i, 116));
    for (const [k, ink] of ["roof", "lamp", "leaf0"].entries())
      fallen.filter((_, i) => i % 3 === k).forEach(({ x, up, near }, i) => to.draw(8, ink, { wide: near > 0.5 ? 3.4 : 2.2 }, `M${n0(x)} ${n0(-up)}h${n0(1 + near * 3 * (0.5 + rnd(i, 119)))}`));
  }
  return laid("b-turf", TURF, to.svg());
}
function puddles(to) {
  const at = [[330, 166, 44], [452, 190, 34], [340, 92, 58], [600, 26, 74], [764, 207, 34], [1184, 208, 40], [1450, 156, 46], [1440, 78, 52], [1130, 22, 66], [150, 70, 80], [1760, 120, 80], [2100, 60, 90]];
  to.add(9, "sand2", ...at.map(([x, up, r]) => oval(x + 2, up - 1.5, r + 4, r * 0.1 + 3)));
  to.add(9.1, "pool", ...at.map(([x, up, r]) => oval(x, up, r, r * 0.1 + 1.5)));
  to.draw(9.2, "foam", { wide: 1.2, alpha: 0.6 }, ...at.map(([x, up, r]) => `M${n1(x - r * 0.5)} ${n1(-up - r * 0.03)}h${n1(r * 0.4)}m${n1(r * 0.2)} 2h${n1(r * 0.22)}`));
}
const BLADES = { wide: 690, tall: 44 };
const near = (isSnowed) => {
  const blades = (salt, tall) => times(BLADES.wide / 15, (i) => {
    const x = 4 + i * 15 + rnd(i, salt) * 6;
    const t = tall * (0.5 + rnd(i, salt + 1) * 0.6);
    const lean = (rnd(i, salt + 2) - 0.5) * t * 0.9;
    return `M${n0(x - 3)} 2q${n0(1 + lean * 0.2)} ${n0(-t * 0.7)} ${n0(3 + lean)} ${n0(-t)}q${n0(-lean * 0.3)} ${n0(t * 0.5)} ${n0(4 - lean)} ${n0(t)}z`;
  }).join("").replace(/ -/g, "-");
  return laid("b-blades", BLADES, isSnowed ? `<path class="f-sand2" d="${blades(121, 17)}"/>` : `<path class="f-leaf2" d="${blades(121, 30)}"/><path class="f-sand2" d="${blades(125, 20)}"/>`);
};
const lampLight = () => `${outward("b-pool", [[0, "lamp", 0.5], [0.5, "lamp", 0.16], [1, "lamp", 0]])}<g fill="url(#b-pool)">${LAMPS.map((x) => `<circle cx="${x}" cy="${n1(-lawnY(x) - LAMP.tall - 15)}" r="44"/><ellipse cx="${x}" cy="${n1(-lawnY(x) - 2)}" rx="96" ry="20"/>`).join("")}</g>`;
const EVEN = 0.1;
const quayFoam = () => `<path class="s-foam b-tide" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="64 22 30 40 110 26" d="${edge(WALK$2 + QUAY + 2)}"/>`;
const GROUND$1 = () => `${downward("b-sand", [[0, "sand1"], [EVEN, "sand0"], [1, "sand0"]])}<path fill="url(#b-sand)" d="${under(0)}"/>`;
const isWetUnder = (sky) => sky.weather === "rain" || sky.weather === "storm";
function park(sky) {
  const isSnowed = isWhite(sky);
  const ground = sheet();
  if (isWetUnder(sky))
    puddles(ground);
  railing(ground, isSnowed);
  const stands = sheet();
  const palms = planted(stands, sky);
  for (const x of LAMPS)
    lampPost(stands, x, sky);
  for (const x of BENCHES)
    bench(stands, x, sky);
  const walk = isSnowed ? "sand1" : "pave";
  return [
    `<path class="f-stone1" d="${under(WALK$2 + QUAY)}"/><path class="f-${walk}" d="${under(WALK$2)}"/><path class="f-sand2" d="${under(1.5)}"/>`,
    GROUND$1(),
    lawn(sky),
    ground.svg(),
    palms,
    stands.svg(),
    isLampLit(sky) ? lampLight() : "",
    near(isSnowed)
  ].join("");
}
function meadow(sky) {
  const isSnowed = isWhite(sky);
  const ground = sheet();
  if (isWetUnder(sky))
    puddles(ground);
  rocks(ground, isSnowed);
  const stands = sheet();
  fence(stands, isSnowed);
  const palms = planted(stands, sky);
  bench(stands, 700, sky);
  return [`<path class="f-shallow" d="${under(QUAY + 5)}"/><path class="f-stone1" d="${under(QUAY)}"/><path class="f-sand2" d="${under(3)}"/>`, GROUND$1(), lawn(sky), ground.svg(), palms, stands.svg(), near(isSnowed)].join("");
}
function oasis(sky) {
  const ground = sheet();
  ground.draw(4, "sand2", { wide: 1.8 }, ...times(64, (i) => {
    const [x, up, long] = [rnd(i, 131) * 2400, 14 + rnd(i, 132) * 160, 26 + rnd(i, 133) * 60];
    return `M${n0(x)} ${n0(-up)}q${n0(long * 0.25)} -4 ${n0(long * 0.5)} 0t${n0(long * 0.5)} 0`;
  }));
  rocks(ground, isWhite(sky));
  const reeds = sheet();
  for (const [k, ink] of ["pine1", "pine0"].entries())
    reeds.add(k, ink, ...times(46, (i) => {
      const x = (i % 2 === 0 ? 560 : 1290) + Math.floor(i / 2) * 9 + rnd(i, 134 + k) * 9 - i % 3 * 160;
      const tall = 18 + rnd(i, 135 + k) * 26;
      return `M${n1(x)} ${n1(-lawnY(x) - 2)}q1 ${n1(-tall * 0.6)} ${n1((rnd(i, 136 + k) - 0.5) * 14)} ${n1(-tall)}q3 ${n1(tall * 0.5)} 3.6 ${n1(tall)}z`;
    }));
  return [`<path class="f-shallow" d="${under(QUAY + 5)}"/><path class="f-sand2" d="${under(4)}"/>`, GROUND$1(), ground.svg(), things(sky, lawnY), planted(reeds, sky), reeds.svg()].join("");
}
function shoreFoot(sky) {
  const ground = groundOf(sky);
  return ground === "meadow" ? meadow(sky) : ground === "sand" ? oasis(sky) : park(sky);
}

function bank(to, { from, to: end, seed, size = 5.5, gaps = [] }) {
  to.add(AT$1.front + 0.4, "stone1", box(from, 0, end - from, 6));
  const starts = [from, ...gaps.map((gap) => gap[1])];
  const ends = [...gaps.map((gap) => gap[0]), end];
  starts.forEach((start, i) => {
    const wide = (ends[i] ?? end) - start;
    if (wide < 20)
      return;
    trees(to, { from: start + 9, every: 17, count: Math.floor(wide / 17), seed: seed + i, size, layer: AT$1.front + 0.2, high: () => 8 });
  });
}
const row = (x, up, count, apart, wide, tall) => times(count, (i) => arch(x + i * apart, up, wide, tall));
const glassOf = (light) => light.isLit ? "lamp" : "dome1";
function westminster(to, x, light) {
  const glass = glassOf(light);
  slab(to, AT$1.body, "rose", { x, up: 6, wide: 236, tall: 34, dark: 0.1 });
  to.add(AT$1.lit, glass, ...row(x + 6, 11, 29, 8, 3.4, 11), ...row(x + 6, 26, 29, 8, 3.4, 9));
  to.add(AT$1.shade, "rose1", ...times(15, (i) => box(x + 1 + i * 16, 6, 2, 39)), ...times(15, (i) => spire(x + 2 + i * 16, 45, 4, 8)));
  to.add(AT$1.body - 0.1, "dome1", `M${x + 6}-40l10-13h204l10 13z`);
  slab(to, AT$1.lit, "rose", { x: x - 10, up: 6, wide: 30, tall: 84 });
  to.add(AT$1.lit + 0.2, glass, ...row(x - 5, 22, 3, 8, 4, 22), ...row(x - 5, 56, 3, 8, 4, 22));
  to.add(AT$1.lit + 0.2, "rose0", ...[-10, 16].flatMap((dx) => [box(x + dx, 90, 4, 9), spire(x + dx + 2, 99, 5, 9)]));
  to.add(AT$1.lit, "iron", box(x + 4.6, 90, 0.9, 24));
  to.add(AT$1.lit, "rose0", box(x + 102, 52, 22, 20));
  to.add(AT$1.lit + 0.1, "rose1", box(x + 115, 52, 9, 20));
  to.add(AT$1.lit + 0.1, "dome1", spire(x + 113, 72, 22, 34));
  const at = x + 246;
  slab(to, AT$1.front, "rose", { x: at, up: 4, wide: 22, tall: 88 });
  to.add(AT$1.front + 0.2, "rose1", ...[4, 8.4, 12.8].map((dx) => box(at + dx, 14, 1, 72)));
  slab(to, AT$1.front + 0.3, "stone", { x: at - 2, up: 92, wide: 26, tall: 24 });
  to.add(AT$1.front + 0.5, "lamp", disc(at + 8.6, 104, 8));
  to.draw(AT$1.front + 0.6, "iron", { wide: 1.3 }, `M${at + 8.6}-104v-5.5M${at + 8.6}-104l3.6 2`);
  to.add(AT$1.front + 0.3, "rose0", box(at, 116, 22, 9));
  to.add(AT$1.front + 0.5, glass, ...row(at + 2, 117, 4, 5, 2.6, 7));
  to.add(AT$1.front + 0.4, "dome1", `M${at - 2}-125h26l-7 15h-12z`, box(at + 5, 139, 12, 6), spire(at + 11, 145, 13, 27));
  to.add(AT$1.front + 0.5, "dome0", `M${at - 2}-125h13l-1 15h-5z`);
}
function eye(to, x, { isLit }) {
  const [up, r] = [66, 58];
  const around = (i, count, far) => [x + Math.cos(i / count * 2 * Math.PI) * far, up + Math.sin(i / count * 2 * Math.PI) * far];
  to.draw(AT$1.front, "dome1", { wide: 4 }, line$1(x, up, x - 26, 0), line$1(x, up, x + 26, 0));
  to.draw(AT$1.front, "stone1", { wide: 0.7, alpha: 0.8 }, ...times(16, (i) => line$1(x, up, ...around(i + 0.5, 16, r))));
  const ring = (far) => `M${x - far} ${-up}a${far} ${far} 0 1 1 ${2 * far} 0a${far} ${far} 0 1 1 ${-2 * far} 0`;
  to.draw(AT$1.front + 0.1, "stone0", { wide: 2.4 }, ring(r));
  to.draw(AT$1.front + 0.1, "stone1", { wide: 1 }, ring(r - 5));
  to.add(AT$1.front + 0.2, isLit ? "lamp" : "stone0", ...times(28, (i) => disc(...around(i, 28, r + 4), 2.4)), disc(x, up, 4));
}
function stPauls(to, x, light) {
  const glass = glassOf(light);
  slab(to, AT$1.body, "stone", { x: x - 66, up: 6, wide: 132, tall: 34, dark: 0.3 });
  to.add(AT$1.lit, glass, ...row(x - 60, 12, 15, 8.4, 3.4, 10), ...row(x - 60, 26, 15, 8.4, 3.4, 9));
  for (const dx of [-58, 42]) {
    slab(to, AT$1.lit, "stone", { x: x + dx, up: 34, wide: 16, tall: 34 });
    to.add(AT$1.lit + 0.1, "dome1", dome(x + dx + 8, 68, 7, 9), box(x + dx + 7, 76, 2, 7));
  }
  slab(to, AT$1.lit, "stone", { x: x - 25, up: 40, wide: 50, tall: 9 });
  slab(to, AT$1.lit, "stone", { x: x - 21, up: 49, wide: 42, tall: 17 });
  to.add(AT$1.lit + 0.2, "stone1", ...times(10, (i) => box(x - 20 + i * 4.3, 50, 1.4, 15)));
  cupola(to, x, 66, 20, 27, AT$1.lit + 0.3);
  slab(to, AT$1.lit + 0.5, "stone", { x: x - 4, up: 91, wide: 8, tall: 11 });
  to.add(AT$1.lit + 0.6, "lamp", spire(x, 102, 6, 6), box(x - 0.7, 106, 1.4, 9), box(x - 3, 111, 6, 1.4));
}
function cityTowers(to, x, light) {
  blocks(to, { from: x - 30, to: x + 190, tall: (at) => 62 + mound(at, { from: x - 40, to: x + 200, tall: 34 }), seed: 310, layer: AT$1.back - 0.5, stuffs: ["stone", "dome"] }, light);
  const gherkin = `M${x + 4} -6c-6-50-3-96 12-122 15 26 18 72 12 122z`;
  to.add(AT$1.body, "dome0", gherkin);
  to.add(AT$1.body + 0.1, "dome1", `M${x + 16}-128c15 26 18 72 12 122h-10c4-44 4-90-2-122z`);
  to.draw(AT$1.body + 0.2, light.isLit ? "lamp" : "stone1", { wide: 1, alpha: 0.7 }, ...times(5, (i) => `M${x + 2} ${-22 - i * 17}q14-16 28-14M${x + 30} ${-22 - i * 17}q-14-16-28-14`));
  to.add(AT$1.body, "dome0", `M${x + 52} 0v-150l34 150z`);
  to.add(AT$1.body + 0.1, "dome1", `M${x + 52}-150l34 150h-12z`);
  to.draw(AT$1.body + 0.2, light.isLit ? "lamp" : "stone1", { wide: 1.2, dash: "2.4 3.6", alpha: 0.8 }, ...[0, 1, 2, 3].map((i) => `M${x + 56 + i * 6}-6v${-128 + i * 28}`));
  to.add(AT$1.body, "stone0", `M${x + 108} 0q4-60-4-112q18-9 38-3q-8 55-4 115z`);
  to.add(AT$1.body + 0.1, "stone1", `M${x + 130} 0q-3-60 1-117l11 2q-8 55-4 115z`);
  to.draw(AT$1.body + 0.2, glassOf(light), { wide: 1.6, dash: "2.4 3.6" }, ...[0, 1, 2, 3].map((i) => `M${x + 111 + i * 6}-8v-100`));
}
function shard(to, x, light) {
  to.add(AT$1.body, "dome0", `M${x - 30} 0l24-190 3-6 3 200z`);
  to.add(AT$1.body + 0.1, "dome1", `M${x - 1}-196l5 8 24 188h-29z`);
  to.draw(AT$1.body + 0.2, light.isLit ? "lamp" : "stone1", { wide: 1.4, dash: "2.4 4.6", alpha: 0.75 }, `M${x - 20}-4l13-118`, `M${x - 12}-4l8-150`, `M${x + 6}-4l-4-150`, `M${x + 15}-4l-9-118`);
}
function towerBridge(to, { near, far, end }, light) {
  const glass = glassOf(light);
  const deck = 24;
  to.add(AT$1.front, "dome0", box(near - 130, deck - 4, end - near + 130, 5));
  to.draw(AT$1.front, "dome0", { wide: 3.4 }, `M${near - 128}-32q66 2 ${128 - 8}-46`, `M${far + 8}-78q58 46 ${end - far - 14} 46`);
  to.draw(AT$1.front, "dome0", { wide: 1, alpha: 0.8 }, ...times(8, (i) => line$1(near - 114 + i * 14, deck, near - 114 + i * 14, 32 + (i / 8) ** 2 * 40)), ...times(8, (i) => line$1(far + 18 + i * 14, deck, far + 18 + i * 14, 32 + ((8 - i) / 8) ** 2 * 40)));
  to.add(AT$1.front, "dome0", box(near, 88, far - near, 4), box(near, 98, far - near, 3));
  to.draw(AT$1.front, "dome0", { wide: 1 }, `M${near} -92${times(Math.round((far - near) / 12), (i) => `l6-6l6 6`).join("")}`);
  for (const x of [near, far]) {
    to.add(AT$1.front + 0.1, "stone1", box(x - 24, 0, 48, 15));
    slab(to, AT$1.front + 0.2, "stone", { x: x - 16, up: 15, wide: 32, tall: 96 });
    to.add(AT$1.front + 0.4, glass, arch(x - 7, 15, 14, 24), ...[46, 64, 82].flatMap((up) => row(x - 9, up, 3, 7, 4, 11)));
    to.add(AT$1.front + 0.4, "dome1", spire(x, 111, 26, 34));
    to.add(AT$1.front + 0.5, "dome0", `M${x - 13}-111l13-34v34z`);
    for (const dx of [-16, 16]) {
      to.add(AT$1.front + 0.5, "stone0", box(x + dx - 3.5, 15, 7, 101));
      to.add(AT$1.front + 0.6, "stone1", box(x + dx + 0.5, 15, 3, 101));
      to.add(AT$1.front + 0.6, "dome1", spire(x + dx, 116, 8, 15));
    }
    to.add(AT$1.front + 0.6, "lamp", box(x - 0.8, 143, 1.6, 9));
  }
  if (light.isLit)
    to.add(AT$1.lamps, "lamp", ...times(Math.round((end - near + 120) / 24), (i) => disc(near - 124 + i * 24, deck + 4, 1.5)));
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
  to.add(AT$1.back + 0.29, "dome0", ridge(from, end, (x) => up(x) + tall[1] + 5));
}
function montmartre(to, x, light) {
  const high = (at) => mound(at, { from: x - 250, to: x + 230, tall: 62 });
  to.add(AT$1.hill, "isle2", ridge(x - 250, x + 230, high));
  trees(to, { from: x - 200, every: 13, count: 30, seed: 410, high: (at) => high(at) * 0.94 });
  for (const [i, share] of [0.72, 0.34].entries())
    street(to, { from: x - 190 + i * 14, to: x + 176, up: (at) => high(at) * share, wide: [12, 20], tall: [12, 20], seed: 414 + i * 40, isRose: false, roof: "dome1" }, light);
  const up = 58;
  slab(to, AT$1.body, "stone", { x: x - 30, up, wide: 60, tall: 24 });
  to.add(AT$1.body + 0.2, glassOf(light), ...[-12, -3, 6].map((dx) => arch(x + dx, up, 6, 13)));
  const egg = (at, foot, r, tall) => {
    to.add(AT$1.lit, "stone0", `M${n1(at - r)} ${-foot}c0 ${n1(-tall * 0.66)} ${n1(r * 0.6)} ${n1(-tall * 0.9)} ${n1(r)} ${-tall}c${n1(r * 0.4)} ${n1(tall * 0.1)} ${n1(r)} ${n1(tall * 0.34)} ${n1(r)} ${tall}z`);
    to.add(AT$1.lit + 0.1, "stone1", `M${n1(at + r * 0.2)} ${-foot}q${n1(r * 0.2)} ${n1(-tall * 0.6)} ${n1(-r * 0.2)} ${-tall}c${n1(r * 0.4)} ${n1(tall * 0.1)} ${n1(r)} ${n1(tall * 0.34)} ${n1(r)} ${tall}z`, box(at - 1, foot + tall - 1, 2, 7));
  };
  for (const dx of [-22, 22]) {
    slab(to, AT$1.lit, "stone", { x: x + dx - 6, up: up + 24, wide: 12, tall: 7 });
    egg(x + dx, up + 31, 6.5, 16);
  }
  slab(to, AT$1.lit, "stone", { x: x - 12, up: up + 24, wide: 24, tall: 15 });
  to.add(AT$1.lit + 0.2, "dome1", ...row(x - 10, up + 27, 5, 4.2, 2, 9));
  egg(x, up + 39, 13, 35);
  slab(to, AT$1.body, "stone", { x: x + 34, up, wide: 9, tall: 50 });
  egg(x + 38.5, up + 50, 5, 11);
}
function notreDame(to, x, light) {
  const glass = glassOf(light);
  slab(to, AT$1.body, "stone", { x: x - 20, up: 6, wide: 132, tall: 32, dark: 0.12 });
  to.add(AT$1.body, "dome1", `M${x - 20}-38l6-17h118l8 17z`);
  to.add(AT$1.body + 0.1, glass, ...row(x + 32, 16, 9, 8.6, 4, 17));
  to.add(AT$1.shade, "stone1", ...times(9, (i) => box(x + 29 + i * 8.6, 6, 1.8, 34)));
  for (const dx of [-22, 12]) {
    slab(to, AT$1.lit, "stone", { x: x + dx, up: 6, wide: 24, tall: 74 });
    to.add(AT$1.lit + 0.2, "dome1", arch(x + dx + 4, 50, 6, 24), arch(x + dx + 13, 50, 6, 24));
  }
  slab(to, AT$1.lit, "stone", { x: x + 2, up: 6, wide: 10, tall: 46, dark: 0 });
  to.add(AT$1.lit + 0.3, glass, disc(x + 7, 42, 7), ...[-15, 3, 19].map((dx) => arch(x + dx, 6, 9, 17)));
  to.add(AT$1.lit, "dome1", spire(x + 62, 54, 9, 46), box(x + 61.4, 98, 1.2, 8));
}
function invalides(to, x, light) {
  slab(to, AT$1.body, "stone", { x: x - 48, up: 6, wide: 96, tall: 24 });
  to.add(AT$1.body + 0.2, glassOf(light), ...row(x - 43, 12, 11, 8, 3.4, 12));
  slab(to, AT$1.body + 0.2, "stone", { x: x - 17, up: 30, wide: 34, tall: 20 });
  to.add(AT$1.body + 0.4, "dome1", ...row(x - 14, 33, 6, 4.9, 2.4, 13));
  to.add(AT$1.lit, "lamp", dome(x, 50, 16, 25));
  to.add(AT$1.lit + 0.1, "rose1", dome(x + 9, 50, 5, 16));
  slab(to, AT$1.lit, "stone", { x: x - 3.5, up: 74, wide: 7, tall: 9 });
  to.add(AT$1.lit + 0.1, "lamp", spire(x, 83, 6, 17));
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
    to.add(AT$1.front + (side === 1 ? 0.1 : 0), side === -1 ? "rose0" : "rose1", `M${n1(x + side * half(4))}-4${edgeOf(side, half)}L${x}-205${back}z`);
  }
  if (!isSmall)
    to.draw(AT$1.front + 0.2, "iron", { wide: 1, alpha: 0.55 }, ...times(20, (i) => 8 + i * 9).flatMap((up) => [-1, 1].map((side) => `M${n1(x + side * half(up))} ${-up}L${n1(x + side * inside(up + 9))} ${-up - 9}M${n1(x + side * inside(up))} ${-up}L${n1(x + side * half(up + 9))} ${-up - 9}`)));
  to.draw(AT$1.front + 0.1, "rose1", { wide: 3.4 }, `M${n1(x - half(10) + 13)}-10Q${x}-64 ${n1(x + half(10) - 13)}-10`);
  to.add(AT$1.front + 0.3, "rose0", box(x - half(47) - 4, 45, 2 * half(47) + 8, 5), box(x - half(95) - 3, 93, 2 * half(95) + 6, 4.4), box(x - 6, 205, 12, 4), box(x - 3.6, 209, 7.2, 8));
  to.add(AT$1.front + 0.4, "rose1", box(x - half(47) - 4, 44, 2 * half(47) + 8, 1.6), box(x - half(95) - 3, 92, 2 * half(95) + 6, 1.4));
  to.add(AT$1.front + 0.3, "iron", box(x - 0.7, 217, 1.4, 14));
  to.add(AT$1.front, "stone1", box(x - 58, 0, 24, 8), box(x + 34, 0, 24, 8));
  if (isLit)
    to.draw(AT$1.lamps, "lamp", { wide: 1.6, dash: "1.6 5" }, ...[-1, 1].map((side) => `M${n1(x + side * half(4))}-4${edgeOf(side, half)}`), `M${n1(x - half(47))}-50h${n1(2 * half(47))}M${n1(x - half(95))}-98h${n1(2 * half(95))}`);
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
  to.add(AT$1.hill, "isle2", ridge(1500, 2700, far));
  boulevard(to, { from: 1606, end: 3200, seed: 500 }, light);
  arched(to, { from: 1270, to: 1610, count: 5, deck: 30, stuff: "stone" }, light);
  for (const x of [1278, 1594]) {
    slab(to, AT$1.front + 0.3, "stone", { x, up: 0, wide: 12, tall: 62 });
    to.add(AT$1.front + 0.5, "lamp", spire(x + 6, 66, 14, 9), box(x, 62, 12, 4));
  }
  bank(to, { from: 0, to: 1274, seed: 520, gaps: [[726, 870], [1066, 1190]] });
  bank(to, { from: 1610, to: 3200, seed: 524 });
}
function reichstag(to, x, light) {
  const glass = glassOf(light);
  slab(to, AT$1.body, "stone", { x: x - 84, up: 6, wide: 168, tall: 36, dark: 0.12 });
  to.add(AT$1.lit, glass, ...row(x - 76, 13, 6, 10, 4.6, 12), ...row(x + 22, 13, 6, 10, 4.6, 12), ...row(x - 76, 29, 6, 10, 4.6, 9), ...row(x + 22, 29, 6, 10, 4.6, 9));
  for (const dx of [-84, 64])
    slab(to, AT$1.lit + 0.1, "stone", { x: x + dx, up: 6, wide: 20, tall: 52 });
  to.add(AT$1.lit + 0.3, "dome1", ...[-79, 69].flatMap((dx) => row(x + dx, 14, 2, 6, 3.6, 30)));
  to.add(AT$1.lit + 0.1, "stone1", box(x - 22, 8, 44, 32));
  to.add(AT$1.lit + 0.2, "stone0", ...times(6, (i) => box(x - 21 + i * 7.6, 8, 4, 30)), box(x - 24, 38, 48, 4), spire(x, 42, 50, 13));
  to.add(AT$1.body, "dome0", dome(x, 42, 23, 35));
  to.draw(AT$1.body + 0.1, light.isLit ? "lamp" : "stone0", { wide: 1, alpha: 0.85 }, ...[50, 57, 64, 70].map((up) => `M${n1(x - 23 * Math.sqrt(1 - ((up - 42) / 35) ** 2))} ${-up}h${n1(46 * Math.sqrt(1 - ((up - 42) / 35) ** 2))}`), ...[-12, 0, 12].map((dx) => `M${x + dx}-42Q${n1(x + dx * 0.9)}-62 ${x}-77`));
}
function brandenburg(to, x, { isLit }) {
  to.add(AT$1.body, isLit ? "lamp" : "rose1", box(x - 46, 8, 92, 40));
  for (const i of times(6, (k) => k))
    slab(to, AT$1.lit, "stone", { x: x - 48 + i * 17.6, up: 6, wide: 8, tall: 42 });
  slab(to, AT$1.lit + 0.2, "stone", { x: x - 52, up: 48, wide: 104, tall: 9, dark: 0.1 });
  slab(to, AT$1.lit + 0.2, "stone", { x: x - 46, up: 57, wide: 92, tall: 5, dark: 0.1 });
  slab(to, AT$1.lit + 0.2, "stone", { x: x - 22, up: 62, wide: 44, tall: 8, dark: 0.2 });
  to.add(AT$1.lit + 0.4, "dome1", ...[-13, -7, -1, 5].map((dx) => `M${x + dx}-70v-6l-3-1 1-4 4-3 1 4h6l1 10h-2v-5h-5v5z`), box(x + 12, 70, 5, 12), disc(x + 14.5, 85, 2.4), box(x + 9, 78, 1, 15));
}
const FERNSEHTURM = { x: 952, tall: 216 };
const TV_TOWER = FERNSEHTURM;
function tvTower(to, { isLit }) {
  const { x } = FERNSEHTURM;
  to.add(AT$1.body, "stone0", `M${x - 7} 0q4-60 4-140h6q0 80 4 140z`);
  to.add(AT$1.body + 0.1, "stone1", `M${x + 1} 0v-140h2q0 80 4 140z`);
  to.add(AT$1.body + 0.2, "dome1", disc(x, 148, 15));
  to.add(AT$1.body + 0.3, "dome0", `M${x - 15}-148a15 15 0 0 1 15-15q-5 14 2 30a15 15 0 0 1-17-15z`);
  to.add(AT$1.body + 0.4, isLit ? "lamp" : "stone0", box(x - 14, 145, 28, 3.4));
  to.add(AT$1.body + 0.2, "stone0", box(x - 3, 162, 6, 14));
  to.add(AT$1.body + 0.3, "roof", ...[176, 192, 208].map((up, i) => box(x - 1.9 + i * 0.4, up, 3.8 - i * 0.8, 8)));
  to.add(AT$1.body + 0.3, "stone0", ...[184, 200].map((up) => box(x - 1.5, up, 3, 8)));
}
function berlinDom(to, x, light) {
  slab(to, AT$1.body, "stone", { x: x - 54, up: 6, wide: 108, tall: 34, dark: 0.24 });
  to.add(AT$1.lit, glassOf(light), arch(x - 8, 6, 16, 27), ...row(x - 46, 14, 4, 9, 5, 18), ...row(x + 14, 14, 4, 9, 5, 18));
  for (const dx of [-45, 45]) {
    slab(to, AT$1.lit, "stone", { x: x + dx - 9, up: 40, wide: 18, tall: 15 });
    to.add(AT$1.lit + 0.1, "pine1", dome(x + dx, 55, 9, 13), box(x + dx - 0.8, 67, 1.6, 9));
    to.add(AT$1.lit + 0.2, "pine0", dome(x + dx - 3, 55, 5, 11));
  }
  slab(to, AT$1.lit, "stone", { x: x - 24, up: 40, wide: 48, tall: 17 });
  to.add(AT$1.lit + 0.2, "dome1", ...row(x - 21, 43, 7, 6.2, 3, 11));
  to.add(AT$1.lit + 0.2, "pine1", dome(x, 57, 24, 31));
  to.add(AT$1.lit + 0.3, "pine0", `M${x - 24}-57a24 31 0 0 1 24-31q-7 14-5 31z`);
  slab(to, AT$1.lit + 0.4, "stone", { x: x - 4, up: 86, wide: 8, tall: 9 });
  to.add(AT$1.lit + 0.6, "lamp", dome(x, 95, 4, 6), box(x - 0.8, 100, 1.6, 10), box(x - 3, 105, 6, 1.5));
}
function oberbaum(to, { from, end }, light) {
  arched(to, { from, to: end, count: 7, deck: 26, stuff: "rose" }, light);
  const mid = (from + end) / 2;
  slab(to, AT$1.front, "rose", { x: from, up: 40, wide: end - from, tall: 4, dark: 0 });
  to.add(AT$1.front, "rose1", ...times(Math.floor((end - from) / 12), (i) => box(from + 4 + i * 12, 26, 2.6, 14)));
  to.add(AT$1.front + 0.1, "lamp", box(from + 54, 45, 96, 11));
  to.add(AT$1.front + 0.2, "iron", ...times(12, (i) => box(from + 57 + i * 7.8, 49, 5, 4)), box(from + 54, 44, 96, 1.6));
  for (const x of [mid - 34, mid + 34]) {
    slab(to, AT$1.front + 0.3, "rose", { x: x - 11, up: 0, wide: 22, tall: 76 });
    to.add(AT$1.front + 0.5, light.isLit ? "lamp" : "rose1", ...row(x - 7, 54, 3, 5.4, 3, 14));
    to.add(AT$1.front + 0.5, "rose0", ...[-11, -4, 3, 8].map((dx) => box(x + dx, 76, 3, 5)));
    to.add(AT$1.front + 0.4, "dome1", spire(x, 78, 18, 28));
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
  to.add(AT$1.trees + 0.2, "pine1", ...times(10, (i) => oval(594 + i * 7.5, 24 + i % 3 * 3, 5, 18)));
}

function empireState(to, x, light) {
  for (const [half, up, tall] of [[30, 0, 42], [22, 42, 62], [16, 104, 42], [11, 146, 9], [7, 155, 8]]) {
    slab(to, AT$1.body, "stone", { x: x - half, up, wide: 2 * half, tall });
    if (tall > 20)
      panes(to, AT$1.body + 0.2, { x: x - half, up, wide: 2 * half, tall, seed: 800 + up }, light);
  }
  to.add(AT$1.body + 0.2, "dome1", `M${x - 4}-163l1.4-13h5.2l1.4 13z`, box(x - 0.7, 176, 1.4, 22));
  if (light.isLit)
    to.add(AT$1.lamps, "lamp", box(x - 11, 146, 22, 3), box(x - 7, 155, 14, 2.4));
}
function chrysler(to, x, light) {
  slab(to, AT$1.body, "stone", { x: x - 18, up: 0, wide: 36, tall: 74 });
  slab(to, AT$1.body, "stone", { x: x - 12, up: 74, wide: 24, tall: 46 });
  panes(to, AT$1.body + 0.2, { x: x - 18, up: 0, wide: 36, tall: 74, seed: 820 }, light);
  panes(to, AT$1.body + 0.2, { x: x - 12, up: 74, wide: 24, tall: 44, seed: 826 }, light);
  to.add(AT$1.body + 0.3, "dome0", dome(x, 120, 12, 17), dome(x, 129, 8.5, 16), dome(x, 138, 5.4, 16));
  to.add(AT$1.body + 0.4, "dome1", `M${x + 3}-120h9a12 17 0 0 0-9-16z`, spire(x, 150, 5, 32));
  to.draw(AT$1.body + 0.5, light.isLit ? "lamp" : "dome1", { wide: 1.2 }, `M${x - 8}-122a8 11 0 0 1 16 0`, `M${x - 5.6}-132a5.6 9 0 0 1 11 0`, `M${x - 3.4}-141a3.4 7 0 0 1 6.8 0`);
}
function oneWorldTrade(to, x, light) {
  to.add(AT$1.body, "dome0", `M${x - 21} 0v-20l9-158h24l9 158v20z`);
  to.add(AT$1.body + 0.1, "dome1", `M${x - 21} 0v-20l21 20zM${x + 21} 0v-20l-9-158-17 178z`);
  to.draw(AT$1.body + 0.2, light.isLit ? "lamp" : "stone1", { wide: 1.4, dash: "2.4 4.6", alpha: 0.8 }, ...[-14, -8, -2, 4, 10].map((dx) => `M${x + dx}-22V${-168 + Math.abs(dx)}`));
  to.add(AT$1.body + 0.2, "stone0", box(x - 10, 178, 20, 3), box(x - 0.9, 181, 1.8, 34));
}
function brooklynBridge(to, light) {
  const at = { from: 1260, near: 1356, far: 1640, to: 1760, deck: 46, tall: 116 };
  hungDeck(to, { ...at, ink: "rose1", cable: "stone0", every: 11 }, light);
  for (const x of [at.near, at.far]) {
    slab(to, AT$1.back + 0.2, "rose", { x: x - 20, up: 0, wide: 40, tall: 112, dark: 0.3 });
    to.add(AT$1.back + 0.5, "rose1", box(x - 23, 110, 46, 5), box(x - 22, 42, 44, 4));
    to.add(AT$1.back + 0.5, "sky3", ...[-13, 3].map((dx) => `M${x + dx}-48v-34q0-10 5-15 5 5 5 15v34z`));
  }
}
function newYork(to, light) {
  farTown(to, { from: 0, to: 3200, tall: (x) => 34 + mound(x, { from: 260, to: 1290, tall: 70 }), seed: 830 });
  blocks(to, { from: 24, to: 360, tall: (x) => 34 + x / 9, seed: 840, wide: [18, 34] }, light);
  blocks(to, { from: 352, to: 1236, tall: (x) => 74 + 44 * Math.sin((x - 340) / 120) ** 2 - mound(x, { from: 980, to: 1110, tall: 62 }), seed: 860, layer: AT$1.back - 0.5, wide: [18, 32] }, light);
  oneWorldTrade(to, 612, light);
  for (const [x, wide, tall, stuff] of [[404, 30, 96, "stone"], [452, 26, 118, "rose"], [520, 34, 132, "stone"], [560, 24, 104, "dome"], [646, 30, 126, "rose"], [686, 26, 92, "stone"], [742, 34, 88, "rose"], [800, 28, 104, "dome"], [1194, 30, 88, "stone"]])
    block(to, { x, up: 0, wide, tall, stuff, seed: x }, light);
  slab(to, AT$1.body, "stone", { x: 486, up: 0, wide: 22, tall: 140 });
  panes(to, AT$1.body + 0.2, { x: 486, up: 0, wide: 22, tall: 140, seed: 870 }, light);
  to.add(AT$1.body + 0.2, "pine0", spire(497, 140, 22, 30));
  slab(to, AT$1.body, "stone", { x: 884, up: 0, wide: 13, tall: 184 });
  panes(to, AT$1.body + 0.2, { x: 884, up: 0, wide: 13, tall: 184, seed: 880, every: 4 }, light);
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
    to.add(AT$1.back + 0.1, "stone1", box(x - 15, 0, 30, 8));
    for (const [up, high, wide] of [[6, 58, 7], [64, 42, 6], [106, 32, 5], [138, 26, 4]])
      to.add(AT$1.back + 0.2, "roof", box(x - 11, up, wide, high), box(x + 11 - wide, up, wide, high));
    to.add(AT$1.back + 0.3, "rose1", ...[6, 64, 106, 138].map((up, i) => box(x + 11 - 2.4, up, 2.4, [58, 42, 32, 26][i] ?? 26)));
    to.add(AT$1.back + 0.2, "roof", ...[30, 62, 84, 104, 122, 138, tall - 6].map((up) => box(x - 9, up, 18, 3.6)));
  }
}
const slope = (x) => Math.max(6, mound(x, { from: 250, to: 680, tall: 58 }) + mound(x, { from: 540, to: 1120, tall: 30 }) * 0.9);
function sanFrancisco(to, light) {
  const { isLit } = light;
  const marin = (x) => mound(x, { from: 1500, to: 2500, tall: 96 }) + mound(x, { from: 2200, to: 3300, tall: 70 }) + 6 * Math.sin(x / 41);
  to.add(AT$1.haze, "isle0", `M980 0${times(26, (i) => `L${980 + i * 40} ${n1(-mound(980 + i * 40, { from: 960, to: 1980, tall: 62 }) - 5 * Math.sin(i * 1.9))}`).join("")}V0z`);
  to.add(AT$1.hill, "isle2", ridge(1510, 3200, (x) => Math.max(0, marin(x))));
  to.add(AT$1.hill + 0.1, "lit2", `M1560 0${times(13, (i) => `L${1560 + i * 30} ${n1(-Math.max(0, marin(1560 + i * 30) - 4))}`).join("")}q-40 30-90 40t-70 40z`);
  trees(to, { from: 1600, every: 24, count: 64, seed: 905, high: (x) => Math.max(0, marin(x)) * 0.4, size: 9 });
  to.add(AT$1.hill, "isle2", ridge(20, 1100, (x) => x < 60 || x > 1070 ? 2 : slope(x)));
  blocks(to, { from: 560, to: 1000, tall: (x) => 72 + mound(x, { from: 540, to: 980, tall: 56 }), seed: 910, layer: AT$1.back - 0.5, wide: [18, 30] }, light);
  to.add(AT$1.body - 0.4, "dome0", "M740 0v-150q0-28 17-32 17 4 17 32v150z");
  to.add(AT$1.body - 0.3, "dome1", "M757-182q17 4 17 32v150h-13z");
  panes(to, AT$1.body - 0.2, { x: 740, up: 0, wide: 34, tall: 156, seed: 912 }, light);
  to.add(AT$1.body - 0.4, "stone0", "M640 0l21-190 2-6 2 6 21 190z");
  to.add(AT$1.body - 0.3, "stone1", "M663-196l2 6 21 190h-19z", "M649-118l-5 8v32l2 1z", "M677-118l5 8v32l-2 1z");
  if (!light.isSmall)
    to.draw(AT$1.body - 0.2, isLit ? "lamp" : "dome1", { wide: 1.8, dash: "2.4 2.6" }, ...times(15, (i) => `M${n1(663 - 17 + i * 0.95)} ${-18 - i * 9}H${n1(663 + 17 - i * 0.95)}`));
  for (const [i, share] of [0.84, 0.56, 0.24].entries())
    street(to, { from: 64 + i * 8, to: 1066, up: (x) => slope(x) * share - 2, wide: [13, 18], tall: [16, 24], seed: 920 + i * 90, gap: 0.6 }, light);
  const coit = 470;
  const top = slope(coit) - 2;
  trees(to, { from: coit - 66, every: 11, count: 13, seed: 916, high: (x) => slope(x) - 3 });
  slab(to, AT$1.body, "stone", { x: coit - 9, up: top, wide: 18, tall: 56 });
  to.add(AT$1.body + 0.2, isLit ? "lamp" : "stone1", ...times(4, (i) => arch(coit - 7.4 + i * 4, top + 44, 2.4, 9)));
  to.add(AT$1.body + 0.1, "stone0", box(coit - 10, top + 56, 20, 3));
  slab(to, AT$1.front, "stone", { x: 846, up: 4, wide: 150, tall: 17, dark: 0.1 });
  to.add(AT$1.front + 0.2, isLit ? "lamp" : "dome1", ...times(17, (i) => arch(851 + i * 8.4, 6, 4.6, 10)));
  slab(to, AT$1.front + 0.2, "stone", { x: 914, up: 21, wide: 14, tall: 44 });
  to.add(AT$1.front + 0.4, "lamp", disc(920, 52, 4.2));
  to.add(AT$1.front + 0.2, "stone1", box(916, 65, 10, 9), box(918, 74, 6, 7), spire(921, 81, 5, 9));
  to.add(AT$1.front, "stone1", box(30, 0, 1070, 4.5));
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
  to.draw(3, "iron", { wide: 1.3 }, line$1(-82, 14, -79, 46), line$1(-68, 14, -71, 46), line$1(-82, 26, -69, 38), line$1(-68, 26, -81, 38));
  to.add(4, "house", box(-83, 46, 16, 10), spire(-75, 56, 18, 6));
  to.add(4, "house", `M40-24l2.4-54h8l2.4 54z`);
  to.add(5, "stone1", "M47-24v-54h3.4l2.4 54z", box(39, 78, 14, 2.6));
  to.add(5, "lamp", box(42.4, 80.6, 7, 8));
  to.add(6, "roof", spire(46, 88, 11, 7));
  return `<g transform="translate(${ALCATRAZ.x},${-SEA + ALCATRAZ.down})">${to.svg()}<path class="s-foam" fill="none" stroke-width="1.6" stroke-linecap="round" opacity=".7" d="M-116 2h30m12 3h52m16-2h40m14-2h46"/></g>`;
}

const farHills = (to, tall, seed) => {
  const high = (k) => (x) => tall * (1 - k * 0.3) * (0.66 + 0.22 * Math.sin(x / (210 - k * 60) + seed + k * 2) + 0.12 * Math.sin(x / (83 - k * 20) + seed * 2));
  to.add(AT$1.haze, "isle0", ridge(0, 3200, high(0), 40));
  to.add(AT$1.haze + 0.1, "isle1", ridge(0, 3200, (x) => high(1)(x) * 0.72, 40));
};
const CASTLE = { from: 250, to: 640, tall: 74 };
const crag = (x) => mound(x, { ...CASTLE, soft: 0.7 }) + (x > CASTLE.from && x < CASTLE.to ? 2 * Math.sin(x / 13) : 0);
function castle(to, light) {
  to.add(AT$1.hill, "isle2", ridge(CASTLE.from, CASTLE.to, (x) => Math.max(0, crag(x)), 16));
  for (const [i, share] of [0.62, 0.36, 0.1].entries())
    street(to, { from: CASTLE.from + 46 - i * 14, to: CASTLE.to - 60 + i * 16, up: (x) => crag(x) * share, wide: [11, 17], tall: [10, 17], seed: 1100 + i * 50 }, light);
  const stand = (x) => crag(x) - 5;
  const towers = [372, 404, 436, 468, 500, 530];
  for (const [i, x] of towers.entries()) {
    const next = towers[i + 1];
    slab(to, AT$1.body + 0.2, "rose", { x: x - 6, up: stand(x), wide: 13, tall: 27 });
    to.add(AT$1.body + 0.3, "rose0", ...[-6, -1.4, 3.2].map((dx) => box(x + dx, stand(x) + 27, 2.8, 3)));
    if (next !== undefined)
      to.add(AT$1.body, "rose1", `M${x} ${n1(-stand(x) + 4)}V${n1(-stand(x) - 18)}L${next} ${n1(-stand(next) - 18)}V${n1(-stand(next) + 4)}z`);
  }
  to.add(AT$1.body + 0.4, "iron", box(435.6, stand(436) + 27, 1, 20));
  to.add(AT$1.body + 0.4, "roof", box(436.6, stand(436) + 38, 14, 9));
}
function anitkabir(to, x, light) {
  const high = (at) => mound(at, { from: x - 210, to: x + 210, tall: 34, soft: 0.6 });
  to.add(AT$1.hill, "isle2", ridge(x - 210, x + 210, high, 20));
  trees(to, { from: x - 196, every: 11, count: 36, seed: 1150, high: (at) => high(at) * 0.5, size: 9 });
  const up = 32;
  to.add(AT$1.body, "stone0", box(x - 104, up, 208, 5), box(x - 92, up + 5, 184, 4));
  to.add(AT$1.body + 0.1, "stone1", ...[0, 1, 2, 3].map((i) => box(x - 40, up + 1 + i * 2.2, 80, 0.9)));
  to.add(AT$1.body + 0.1, light.isLit ? "lamp" : "rose1", box(x - 82, up + 9, 164, 38));
  slab(to, AT$1.lit, "stone", { x: x - 86, up: up + 46, wide: 172, tall: 9, dark: 0.08 });
  for (const i of times(10, (k) => k))
    slab(to, AT$1.lit, "stone", { x: x - 84 + i * 17.8, up: up + 9, wide: 8, tall: 37 });
  slab(to, AT$1.lit + 0.2, "stone", { x: x - 60, up: up + 55, wide: 120, tall: 12, dark: 0.1 });
  for (const dx of [-132, 116]) {
    slab(to, AT$1.lit, "stone", { x: x + dx, up: up - 2, wide: 16, tall: 20 });
    to.add(AT$1.lit + 0.2, "dome1", spire(x + dx + 8, up + 18, 19, 9));
  }
  to.add(AT$1.lit, "iron", box(x - 112, up, 1.2, 62));
  to.add(AT$1.lit, "roof", box(x - 111, up + 50, 17, 11));
}
function kocatepe(to, x, { isLit }) {
  const up = 16;
  to.add(AT$1.hill, "isle2", ridge(x - 130, x + 130, (at) => mound(at, { from: x - 130, to: x + 130, tall: 20 }), 20));
  for (const dx of [-38, 38])
    minaret(to, { x: x + dx, tall: 96, layer: AT$1.back, galleries: 3 }, up);
  wall(to, { x, up, wide: 116, tall: 21, windows: 14 }, isLit);
  wall(to, { x, up: up + 21, wide: 82, tall: 13, windows: 10 }, isLit);
  wall(to, { x, up: up + 34, wide: 48, tall: 9, windows: 8 }, isLit);
  for (const dx of [-47, 47])
    cupola(to, x + dx, up + 21, 8, 8);
  for (const dx of [-28, 28])
    cupola(to, x + dx, up + 33, 13, 12);
  cupola(to, x, up + 43, 23, 21, AT$1.lit);
  for (const dx of [-62, 62])
    minaret(to, { x: x + dx, tall: 104, galleries: 3 }, up);
}
const ATAKULE = { x: 1400, tall: 168 };
function atakule(to, { isLit }) {
  const { x } = ATAKULE;
  slab(to, AT$1.body, "stone", { x: x - 6, up: 0, wide: 12, tall: 118 });
  to.add(AT$1.body + 0.2, "stone1", `M${x - 6}-100l-14-18h40l-14 18z`);
  to.add(AT$1.body + 0.3, "stone0", box(x - 24, 118, 48, 5), box(x - 20, 131, 40, 3));
  to.add(AT$1.body + 0.3, isLit ? "lamp" : "dome1", box(x - 21, 123, 42, 8));
  cupola(to, x, 134, 17, 17, AT$1.body + 0.4);
  to.add(AT$1.body + 0.4, "iron", box(x - 0.7, 150, 1.4, 20));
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
  to.add(AT$1.front, "pine1", ...poplars.map((x, i) => poplar(x, 30 + rnd(i, 1241) * 14)));
  to.add(AT$1.front + 0.1, "pine0", ...poplars.map((x, i) => poplar(x - 1.6, 25 + rnd(i, 1241) * 12, 2.4)));
  bank(to, { from: 0, to: 3200, seed: 1250 });
}
const poplar = (x, tall, half = 4.6) => `M${n1(x)} ${n1(-tall)}q${n1(half * 1.5)} ${n1(tall * 0.5)} ${n1(half * 0.6)} ${n1(tall)}h${n1(-half * 1.2)}q${n1(-half * 0.9)} ${n1(-tall * 0.5)} ${n1(half * 0.6)} ${n1(-tall)}z`;
const kadifekale = (x) => mound(x, { from: 320, to: 980, tall: 84, soft: 0.75 });
const varyant = (x) => mound(x, { from: 1010, to: 1640, tall: 62, soft: 0.7 });
const CLOCK = { x: 968, tall: 112 };
function clockTower(to, { isLit }) {
  const { x } = CLOCK;
  const glass = isLit ? "lamp" : "rose1";
  to.add(AT$1.front, "stone1", box(x - 32, 4, 64, 4), box(x - 27, 8, 54, 3));
  for (const dx of [-21, 21]) {
    slab(to, AT$1.front + 0.1, "stone", { x: x + dx - 7, up: 11, wide: 14, tall: 17 });
    to.add(AT$1.front + 0.3, glass, arch(x + dx - 3.4, 11, 6.8, 13));
    cupola(to, x + dx, 28, 7, 9, AT$1.front + 0.2);
  }
  slab(to, AT$1.front + 0.3, "stone", { x: x - 13, up: 11, wide: 26, tall: 30 });
  to.add(AT$1.front + 0.5, glass, arch(x - 6, 11, 12, 24));
  to.add(AT$1.front + 0.3, "stone0", box(x - 15, 41, 30, 3));
  slab(to, AT$1.front + 0.3, "stone", { x: x - 9.5, up: 44, wide: 19, tall: 24 });
  to.add(AT$1.front + 0.5, "lamp", disc(x - 1, 57, 5.6));
  to.draw(AT$1.front + 0.6, "iron", { wide: 1 }, `M${x - 1}-57v-3.6M${x - 1}-57l2.6 1.4`);
  to.add(AT$1.front + 0.3, "stone0", box(x - 12, 68, 24, 3));
  slab(to, AT$1.front + 0.3, "stone", { x: x - 7, up: 71, wide: 14, tall: 15 });
  to.add(AT$1.front + 0.5, glass, ...[-5, 1].map((dx) => arch(x + dx, 73, 3.6, 10)));
  to.add(AT$1.front + 0.3, "stone0", box(x - 9, 86, 18, 2.4));
  cupola(to, x, 88, 6.4, 13, AT$1.front + 0.4);
  to.add(AT$1.front + 0.4, "iron", box(x - 0.6, 101, 1.2, 9));
}
function asansor(to, x, light) {
  slab(to, AT$1.body, "rose", { x: x - 11, up: 6, wide: 22, tall: 78 });
  to.add(AT$1.body + 0.2, light.isLit ? "lamp" : "dome1", ...[0, 1, 2].flatMap((i) => [-7, 1].map((dx) => arch(x + dx, 18 + i * 20, 5, 12))));
  slab(to, AT$1.body + 0.1, "rose", { x: x + 11, up: 72, wide: 62, tall: 9, dark: 0 });
  to.add(AT$1.body, "rose1", ...[28, 50].map((dx) => box(x + dx, 34, 4, 38)));
  slab(to, AT$1.body + 0.2, "stone", { x: x - 14, up: 84, wide: 28, tall: 10 });
  to.add(AT$1.body + 0.4, "roof", spire(x, 94, 32, 11));
}
function izmir(to, light) {
  farHills(to, 104, 2.7);
  for (const [x, wide, tall] of [[96, 26, 118], [132, 24, 148], [166, 24, 148], [212, 30, 100], [256, 28, 86]])
    block(to, { x, up: 0, wide, tall, seed: 1300 + x, stuff: "dome", layer: AT$1.back - 0.5 }, light);
  to.add(AT$1.hill, "isle2", ridge(320, 980, kadifekale));
  for (const [i, share] of [0.84, 0.6, 0.38].entries())
    street(to, { from: 352 - i * 4, to: 950, up: (x) => kadifekale(x) * share, wide: [13, 21], tall: [10, 16], seed: 1310 + i * 60, gap: 2, isRose: false }, light);
  const rampart = (up) => times(13, (i) => `${i === 0 ? "M" : "L"}${562 + i * 15} ${n1(-kadifekale(562 + i * 15) - up)}`).join("");
  to.draw(AT$1.body, "rose1", { wide: 13 }, rampart(6));
  to.draw(AT$1.body + 0.05, "rose0", { wide: 2.4 }, rampart(12));
  for (const x of [566, 612, 656, 700, 736])
    slab(to, AT$1.body + 0.1, "rose", { x: x - 6, up: kadifekale(x) + 2, wide: 12, tall: 20 });
  to.add(AT$1.body + 0.2, "pine0", ...times(14, (i) => disc(566 + i * 13, kadifekale(566 + i * 13) - 3, 6)));
  for (let x = 24, i = 0;x < 900; i += 1) {
    const wide = Math.round(24 + rnd(i, 1560) * 16);
    const tall = Math.round(38 + rnd(i, 1561) * 12);
    slab(to, AT$1.lit, "stone", { x, up: 4, wide, tall, dark: 0.2 });
    panes(to, AT$1.lit + 0.2, { x, up: 4, wide, tall, seed: 1562 + i }, light);
    to.draw(AT$1.lit + 0.2, "stone1", { wide: 0.9 }, ...times(Math.floor(tall / 6) - 1, (k) => line$1(x + 1, 9.4 + k * 6, x + wide - 1, 9.4 + k * 6)));
    x += wide + 1;
  }
  to.add(AT$1.hill, "isle2", ridge(1010, 1640, varyant));
  for (const [i, share] of [0.8, 0.5, 0.16].entries())
    street(to, { from: 1040 - i * 6, to: 1610, up: (x) => varyant(x) * share, wide: [14, 22], tall: [12, 20], seed: 1700 + i * 60, gap: 2, isRose: false }, light);
  asansor(to, 1196, light);
  clockTower(to, light);
  blocks(to, { from: 1620, to: 3200, tall: (x) => 46 + 18 * Math.sin(x / 120) ** 2, seed: 1900, wide: [24, 42], stuffs: ["stone", "stone", "rose"] }, light);
  to.add(AT$1.front + 0.4, "stone1", box(0, 0, 3200, 5));
  palmRow(to, [...times(15, (i) => 52 + i * 58), 912, 1024, ...times(18, (i) => 1068 + i * 62)]);
}
function palmRow(to, xs) {
  to.draw(AT$1.front + 0.5, "wood", { wide: 1.8 }, ...xs.map((x) => `M${x}-5v-19`));
  to.draw(AT$1.front + 0.6, "pine0", { wide: 2.4 }, ...xs.map((x) => `M${x}-24q-6-6-11 1M${x}-24q-3-9-8-8M${x}-24q3-9 8-8M${x}-24q6-6 11 1`));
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
  to.add(AT$1.trees + 0.3, "pine1", ...all.map(({ x, up, t }) => fir(x, up, t)));
  to.add(AT$1.trees + 0.4, "pine0", ...all.filter((_, i) => i % 2 === 0).map(({ x, up, t }) => `M${n1(x)} ${n1(-up - t)}l${n1(-t * 0.19)} ${n1(t * 0.94)}h${n1(t * 0.12)}z`));
};
function chalet(to, { x, up, wide, seed }, { isLit }) {
  const tall = wide * 0.5;
  to.add(AT$1.front, "stone0", box(x, up, wide, tall * 0.55));
  to.add(AT$1.front, "rose1", box(x, up + tall * 0.55, wide, tall * 0.5));
  to.add(AT$1.front + 0.1, "rose0", spire(x + wide / 2, up + tall, wide, wide * 0.34));
  to.draw(AT$1.front + 0.2, "roof", { wide: 3 }, `M${n1(x - 4)} ${n1(-up - tall + 2)}L${n1(x + wide / 2)} ${n1(-up - tall - wide * 0.36)}L${n1(x + wide + 4)} ${n1(-up - tall + 2)}`);
  to.add(AT$1.front + 0.2, isLit && rnd(seed, 93) > 0.25 ? "lamp" : "dome1", ...[0.2, 0.62].map((t) => box(x + wide * t, up + tall * 0.6, wide * 0.17, tall * 0.3)), box(x + wide * 0.4, up, wide * 0.18, tall * 0.42));
}
const CHAPEL = { x: 1020, up: 74 };
function church(to, { x, up }, { isLit }) {
  slab(to, AT$1.front, "stone", { x: x + 9, up, wide: 42, tall: 20, dark: 0 });
  to.add(AT$1.front + 0.1, "roof", `M${x + 5} ${-up - 20}l8-15h34l8 15z`);
  slab(to, AT$1.front + 0.2, "stone", { x: x - 9, up, wide: 18, tall: 44 });
  to.add(AT$1.front + 0.4, isLit ? "lamp" : "dome1", arch(x - 4, up + 29, 7, 11), ...[17, 28, 39].map((dx) => arch(x + dx, up + 5, 5, 10)));
  to.add(AT$1.front + 0.3, "dome1", `M${x - 11} ${-up - 44}h22l-7-9-4-31-4 31z`);
  to.add(AT$1.front + 0.4, "dome0", `M${x - 11} ${-up - 44}h10l1-40-4 31z`);
}
function mountains(to, light, sky) {
  const isCold = sky.season === "winter" || isWhite(sky);
  const snow = isCold ? 0.72 : sky.season === "summer" ? 0.22 : 0.4;
  range(to, AT$1.haze, times(9, (i) => ({ x: 60 + i * 392 + rnd(i, 94) * 120, tall: 130 + rnd(i, 95) * 60, half: 300, seed: i * 9 })), { lit: "belly", shade: "isle1", snow: snow * 0.8 });
  range(to, AT$1.hill, [[250, 168, 300], [660, 226, 340], [1180, 176, 320], [1560, 236, 360], [2080, 190, 340], [2520, 230, 360], [3000, 180, 330]].map(([x = 0, tall = 0, half = 0], i) => ({ x, tall, half, seed: 100 + i * 9 })), { lit: "dome1", shade: "bird", snow });
  const foot = (x) => 22 + 15 * Math.sin(x / 190 + 1) + 8 * Math.sin(x / 71);
  to.add(AT$1.trees, "isle2", `M0 0${times(81, (i) => `L${i * 40} ${n1(-foot(i * 40))}`).join("")}V0z`);
  firs(to, { from: 10, every: 22, count: 146, seed: 96, high: (x) => foot(x) - 6, tall: 36 });
  const field = (x) => mound(x, { from: 830, to: 1390, tall: 24, soft: 0.6 });
  to.add(AT$1.back, "lit2", `M830 0${times(15, (i) => `L${830 + i * 40} ${n1(-field(830 + i * 40))}`).join("")}V0z`);
  church(to, { x: CHAPEL.x, up: 13 }, light);
  for (const [i, [x, up, wide]] of [[884, 5, 30], [928, 9, 26], [968, 4, 28], [1086, 12, 30], [1128, 5, 34], [1176, 9, 28], [1222, 4, 32], [1270, 7, 26], [1316, 3, 30]].entries())
    chalet(to, { x, up, wide, seed: i }, light);
  to.add(AT$1.front + 0.5, "wood", box(1040, 2, 66, 2.4), ...[1044, 1062, 1080, 1100].map((x) => box(x, 0, 1.8, 4)));
}
const LANDING = { x: 1030, up: 62 };
function plain$1(to, light, sky) {
  const roll = (k) => (x) => [74, 58, 15][k] * (0.72 + 0.28 * Math.sin(x / [330, 260, 210][k] + k * 2.2)) + 3 * Math.sin(x / 90 + k);
  const line = (high) => `M0 0${times(81, (i) => `L${i * 40} ${n1(-high(i * 40))}`).join("")}V0z`;
  to.add(AT$1.haze, "isle0", line((x) => roll(0)(x) + 22));
  to.add(AT$1.haze + 0.1, "isle1", line(roll(0)));
  to.add(AT$1.hill, "isle2", line(roll(1)));
  const field = (from, wide, high) => `M${from} ${n1(-high(from) * 0.42)}L${from + wide * 0.16} ${n1(-high(from + wide * 0.16) + 1)}${times(4, (i) => `L${n1(from + wide * (0.16 + (i + 1) * 0.16))} ${n1(-high(from + wide * (0.16 + (i + 1) * 0.16)) + 1)}`).join("")}L${from + wide} ${n1(-high(from + wide) * 0.42)}z`;
  const inks = isWhite(sky) ? ["sand1", "lit2"] : sky.season === "summer" ? ["lamp", "lit2", "leaf0"] : sky.season === "autumn" ? ["leaf0", "sand2", "roof"] : ["lit2", "leaf1", "leaf0"];
  times(22, (i) => to.add(AT$1.hill + 0.1 + i % 2 * 0.1, inks[i % inks.length] ?? "lit2", field(i * 148 + rnd(i, 1400) * 40, 128 + rnd(i, 1401) * 40, roll(1))));
  for (const [x, size] of [[560, 1], [660, 0.86], [742, 0.94], [1480, 1], [1590, 0.88], [1676, 0.96], [2360, 1], [2470, 0.9]]) {
    const up = roll(0)(x) - 4;
    const hub = up + 92 * size;
    to.add(AT$1.hill - 0.5, "stone0", `M${n1(x - 2)} ${n1(-up)}l1.2 ${n1(-92 * size)}h1.6l1.2 ${n1(92 * size)}z`, disc(x, hub, 2.4));
    to.draw(AT$1.hill - 0.4, "stone0", { wide: 2.2 }, ...[0.3, 0.3 + 2.0944, 0.3 + 4.1888].map((turn) => `M${x} ${n1(-hub)}L${n1(x + Math.sin(turn + x) * 40 * size)} ${n1(-hub - Math.cos(turn + x) * 40 * size)}`));
  }
  to.add(AT$1.trees - 0.1, "isle2", line((x) => roll(2)(x) * 0.7));
  trees(to, { from: 10, every: 31, count: 104, seed: 1410, high: (x) => roll(2)(x) * 0.55, size: 9 });
  const rows = [[120, 9], [430, 8], [880, 7], [1230, 11], [1720, 9], [2140, 10], [2620, 9]];
  to.add(AT$1.back, "pine1", ...rows.flatMap(([x, count], k) => times(count, (i) => poplar(x + i * 13, 40 + rnd(i, 1420 + k) * 22, 5))));
  to.add(AT$1.back + 0.1, "pine0", ...rows.flatMap(([x, count], k) => times(count, (i) => poplar(x + i * 13 - 1.8, 35 + rnd(i, 1420 + k) * 20, 2.6))));
  for (const [x, seed] of [[330, 1], [704, 2], [1096, 3], [1500, 4], [1950, 5], [2460, 6]])
    farm(to, x, seed, light);
  to.add(AT$1.front + 0.5, "wood", box(972, 3, 74, 3), ...[976, 994, 1012, 1040].map((x) => box(x, 0, 2, 5)), box(1028, 4, 4, 56));
  to.add(AT$1.front + 0.6, "roof", spire(1030, 68, 13, 7));
  to.add(AT$1.front + 0.6, light.isLit ? "lamp" : "sky3", box(1025.5, 59, 9, 9));
}
function farm(to, x, seed, { isLit }) {
  const up = 5;
  to.add(AT$1.front, "rose0", `M${x} ${-up}v-20l8-11 15-6 15 6 8 11v20z`);
  to.add(AT$1.front + 0.1, "rose1", `M${x + 30} ${-up}v-35l8 4 8 11v20z`);
  to.draw(AT$1.front + 0.2, "dome1", { wide: 2.4 }, `M${x - 2} ${-up - 19}l9-13 16-6.4 16 6.4 9 13`);
  to.add(AT$1.front + 0.2, "stone0", box(x + 15, up, 14, 15));
  for (const k of times(1 + seed % 2, (i) => i)) {
    slab(to, AT$1.front, "dome", { x: x + 54 + k * 15, up, wide: 12, tall: 34 - k * 7 });
    to.add(AT$1.front + 0.2, "dome0", `M${x + 54 + k * 15} ${-up - 34 + k * 7}a6 5 0 0 1 12 0z`);
  }
  slab(to, AT$1.front, "stone", { x: x - 48, up, wide: 32, tall: 14 });
  to.add(AT$1.front + 0.1, "roof", `M${x - 52} ${-up - 14}l7-11h26l7 11z`);
  to.add(AT$1.front + 0.2, isLit ? "lamp" : "dome1", ...[-43, -34, -25].map((dx) => box(x + dx, up + 5, 4, 5)));
}
const WATCH = { x: 1086, up: 98 };
function desert(to, light) {
  const dune = (layer, { x, half, tall }, inks) => {
    to.add(layer, inks[0], `M${x - half} 0Q${n1(x - half * 0.42)} ${n1(-tall * 0.28)} ${x} ${n1(-tall)}Q${n1(x + half * 0.4)} ${n1(-tall * 0.42)} ${n1(x + half)} 0z`);
    to.add(layer + 0.02, inks[1], `M${x} ${n1(-tall)}Q${n1(x + half * 0.4)} ${n1(-tall * 0.42)} ${n1(x + half)} 0H${n1(x + half * 0.16)}q${n1(-half * 0.02)} ${n1(-tall * 0.34)} ${n1(-half * 0.14)} ${n1(-tall * 0.52)}t${n1(-half * 0.02)} ${n1(-tall * 0.48)}z`);
  };
  times(8, (i) => dune(AT$1.hill + i * 0.05, { x: 120 + i * 430, half: 330, tall: 70 + rnd(i, 1500) * 26 }, ["sand1", "sand2"]));
  times(8, (i) => dune(AT$1.trees + i * 0.05, { x: -40 + i * 440 + rnd(i, 1502) * 60, half: 310, tall: 46 + rnd(i, 1501) * 22 }, ["sand0", "wood"]));
  dune(AT$1.trees + 0.42, TREK, ["sand0", "wood"]);
  caravan(to);
  town(to, light);
  const palms = [770, 806, 838, 1214, 1250, 1284, 1330, 240, 276, 520, 1560, 1600, 1920, 2200, 2240, 2700].map((x, i) => ({ x, tall: 42 + rnd(i, 1510) * 24, lean: (rnd(i, 1511) - 0.5) * 16 }));
  to.draw(AT$1.front + 0.5, "wood", { wide: 2.8 }, ...palms.map(({ x, tall, lean }) => `M${x}-2q${n1(lean * 0.2)} ${n1(-tall * 0.6)} ${n1(lean)} ${n1(-tall)}`));
  const crown = ({ x, tall, lean }, k) => `M${n1(x + lean)} ${n1(-tall - 2)}${[[-17, 7], [-15, -3], [-8, -11], [8, -11], [15, -3], [17, 7]].filter((_, i) => (i < 3 ? 0 : 1) === k).map(([dx = 0, dy = 0]) => `q${n1(dx * 0.6)} ${n1(dy - 7)} ${dx} ${dy}m${-dx} ${-dy}`).join("")}`;
  to.draw(AT$1.front + 0.6, "pine0", { wide: 3 }, ...palms.map((palm) => crown(palm, 0)));
  to.draw(AT$1.front + 0.6, "pine1", { wide: 3 }, ...palms.map((palm) => crown(palm, 1)));
  to.add(AT$1.front + 0.4, "pine0", ...times(60, (i) => `M${n1(i * 52 + rnd(i, 1520) * 30)} 0l-3-9 4 5 1-9 2 8 4-6-2 11z`));
  to.add(AT$1.front + 0.3, "sand1", `M0 0V-5q400-5 800-1t800-2 800 2 800-1V0z`);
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
  to.add(AT$1.trees + 0.45, "wood", ...[0.44, 0.56, 0.68, 0.8].map((t) => camel(at(t))), `M${n1(x)} ${n1(-up + 1)}v-9q-1-4 2-4t2 4v9z`, disc(x + 2, up + 13, 2));
}
function town(to, { isLit }) {
  const glass = isLit ? "lamp" : "rose1";
  const clay = (x, up, wide, tall, layer = AT$1.front) => {
    slab(to, layer, "rose", { x, up, wide, tall, dark: 0.28 });
    to.add(layer + 0.2, glass, ...times(Math.max(1, Math.floor(wide / 15)), (i) => arch(x + 5 + i * 14, up + tall * 0.42, 4, 8)));
    to.add(layer + 0.2, "wood", ...times(Math.floor(wide / 8), (i) => box(x + 3 + i * 8, up + tall - 5, 1.6, 1.6)));
  };
  for (const [x, wide, tall] of [[866, 44, 38], [930, 52, 50], [1000, 46, 44], [1116, 50, 40], [1174, 34, 34]])
    clay(x, 3, wide, tall, AT$1.body);
  for (const [x, wide, tall] of [[846, 40, 22], [892, 46, 26], [944, 38, 20], [988, 56, 28], [1052, 30, 20], [1104, 44, 24], [1154, 50, 20]])
    clay(x, 3, wide, tall);
  to.add(AT$1.body + 0.3, "stone0", `M944-53a14 15 0 0 1 28 0z`);
  to.add(AT$1.body + 0.4, "stone1", `M960-67q12 3 12 14h-9q1-8-3-14z`);
  slab(to, AT$1.front + 0.1, "rose", { x: WATCH.x - 9, up: 3, wide: 18, tall: 84, dark: 0.34 });
  to.add(AT$1.front + 0.3, glass, ...[24, 46, 66].map((up) => arch(WATCH.x - 3, up, 4, 9)));
  slab(to, AT$1.front + 0.2, "rose", { x: WATCH.x - 12, up: 87, wide: 24, tall: 4 });
  to.add(AT$1.front + 0.3, "rose0", ...[-12, -5, 2, 9].map((dx) => box(WATCH.x + dx, 91, 3.4, 5)));
}
const SKERRY = { x: 1030, down: 38 };
const SKERRY_LAMP = { x: SKERRY.x, up: -SKERRY.down + 92 };
function fjord(to, light, sky) {
  const snow = sky.season === "winter" || isWhite(sky) ? 0.78 : sky.season === "summer" ? 0.24 : 0.46;
  range(to, AT$1.haze, [[640, 150, 260], [960, 128, 240], [1180, 160, 260]].map(([x = 0, tall = 0, half = 0], i) => ({ x, tall, half, seed: 200 + i * 9 })), { lit: "belly", shade: "isle1", snow: snow * 0.8 });
  range(to, AT$1.hill, [[420, 216, 330], [1420, 228, 330], [2200, 200, 360], [2760, 230, 360]].map(([x = 0, tall = 0, half = 0], i) => ({ x, tall, half, seed: 240 + i * 9 })), { lit: "dome1", shade: "bird", snow });
  range(to, AT$1.hill + 0.2, [[110, 262, 300], [1700, 274, 330], [3060, 240, 320]].map(([x = 0, tall = 0, half = 0], i) => ({ x, tall, half, seed: 280 + i * 9 })), { lit: "lit2", shade: "isle2", snow: snow * 0.72 });
  to.draw(AT$1.hill + 0.3, "foam", { wide: 3, alpha: 0.8 }, "M1606-122q-5 30 2 52t-1 66");
  to.draw(AT$1.hill + 0.3, "foam", { wide: 1.4, alpha: 0.7 }, "M1612-116q-3 30 3 50t2 62", "M1594-3h26");
  firs(to, { from: 6, every: 19, count: 24, seed: 1600, high: (x) => mound(x, { from: -240, to: 470, tall: 26 }), tall: 30 });
  firs(to, { from: 1330, every: 19, count: 98, seed: 1604, high: (x) => 7 + 7 * Math.sin(x / 120), tall: 30 });
  to.add(AT$1.back, "isle2", `M300 0q40-16 120-15t160 6 140 9z`, `M1290 0q50-13 130-12h1780V0z`);
  for (const [i, [x, wide]] of [[332, 26], [370, 30], [412, 24], [450, 32], [494, 26], [534, 28], [1326, 28], [1366, 24], [1404, 32], [1450, 26], [1492, 30], [1538, 24], [1960, 30], [2010, 26], [2056, 30]].entries())
    cabin(to, x, wide, i, light);
}
function cabin(to, x, wide, seed, { isLit }) {
  const up = 7;
  const tall = 12 + rnd(seed, 1610) * 4;
  const wallInk = seed % 4 === 2 ? "lamp" : "roof";
  to.add(AT$1.front, "wood", ...[1, wide / 2, wide - 2.6].map((dx) => box(x + dx, 0, 1.6, up)), box(x - 3, up - 1.6, wide + 6, 1.8));
  to.add(AT$1.front, wallInk === "lamp" ? "stone0" : "roof", box(x, up, wide, tall));
  to.add(AT$1.front + 0.1, wallInk === "lamp" ? "stone1" : "rose1", box(x + wide * 0.72, up, wide * 0.28, tall));
  to.add(AT$1.front + 0.1, "dome1", `M${n1(x - 3)} ${n1(-up - tall)}l6-10h${n1(wide - 6)}l6 10z`);
  to.add(AT$1.front + 0.2, isLit && rnd(seed, 1611) > 0.2 ? "lamp" : "sail", ...times(Math.floor(wide / 9), (i) => box(x + 4 + i * 8, up + 4, 4, 5)));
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
  to.draw(3.4, "iron", { wide: 0.9 }, line$1(-10, 86, 10, 86));
  return `<g transform="translate(${SKERRY.x},${-SEA + SKERRY.down})">${to.svg()}<path class="s-foam" fill="none" stroke-width="1.6" stroke-linecap="round" opacity=".7" d="M-76 2h24m12 3h36m14-2h30m10-2h22"/></g>`;
}

function fuji(to, x) {
  const [half, tall] = [400, 156];
  to.add(AT$1.haze - 1, "belly", `M${x - half} 0Q${x - 130} ${-tall * 0.34} ${x - 34} ${-tall}q8 5 17 1t17 2 17-2 17-1Q${x + 130} ${-tall * 0.34} ${x + half} 0z`);
  const gullies = [[-64, 0.72], [-46, 0.56], [-34, 0.7], [-17, 0.5], [-4, 0.68], [13, 0.52], [26, 0.72], [44, 0.56], [62, 0.74]];
  to.add(AT$1.haze - 0.9, "sail", `M${x - 34} ${-tall}q8 5 17 1t17 2 17-2 17-1L${x + 70} ${n1(-tall * 0.7)}${[...gullies].reverse().map(([dx, share]) => `L${x + dx} ${n1(-tall * share)}`).join("")}L${x - 70} ${n1(-tall * 0.7)}z`);
}
function skytree(to, x, { isLit }) {
  to.add(AT$1.body, "stone0", `M${x - 12} 0q7-80 7-150h10q0 70 7 150z`);
  to.add(AT$1.body + 0.1, "stone1", `M${x + 1} 0q1-80 0-150h4q0 70 7 150z`);
  to.draw(AT$1.body + 0.2, "stone1", { wide: 0.9, alpha: 0.8 }, ...times(14, (i) => `M${n1(x - 11 + i * 0.5)} ${-4 - i * 10}L${n1(x + 10 - i * 0.5)} ${-14 - i * 10}`));
  to.add(AT$1.body + 0.3, "dome1", `M${x - 6}-148l-6-9v-5h24v5l-6 9z`, `M${x - 5}-180l-4-6v-4h18v4l-4 6z`);
  to.add(AT$1.body + 0.3, "stone0", box(x - 4.4, 162, 8.8, 18), box(x - 2.4, 190, 4.8, 18), box(x - 1, 208, 2, 30));
  to.add(AT$1.body + 0.4, isLit ? "lamp" : "stone0", box(x - 11, 157.6, 22, 2.4), box(x - 8, 186.6, 16, 2));
}
const TOKYO_TOWER = { x: 962, tall: 200 };
function tokyoTower(to, { isLit, isSmall }) {
  const { x } = TOKYO_TOWER;
  const half = (up) => 2.4 + 35 * Math.exp(-up / 44);
  const ups = [0, 20, 40, 62, 84, 110, 140, 168];
  const inside = (up) => up < 62 ? half(up) * 0.62 * (1 - up / 90) : 0;
  for (const side of [-1, 1])
    to.add(AT$1.front + (side === 1 ? 0.1 : 0), side === -1 ? "roof" : "rose1", `M${n1(x + side * half(0))} 0${ups.map((up) => `L${n1(x + side * half(up))} ${-up}`).join("")}L${x}-168${[...ups].reverse().map((up) => `L${n1(x + side * inside(up))} ${-up}`).join("")}z`);
  to.add(AT$1.front + 0.2, "stone0", ...[104, 136, 166].map((up) => box(x - half(up), up, 2 * half(up), 10)), box(x - 17, 60, 34, 10), box(x - 7, 124, 14, 6), box(x - 1, 168, 2, 16));
  to.add(AT$1.front + 0.2, "roof", box(x - 1, 184, 2, 16));
  if (!isSmall)
    to.draw(AT$1.front + 0.2, "iron", { wide: 1, alpha: 0.5 }, ...times(10, (i) => 6 + i * 9).filter((up) => up < 58 || up > 72).flatMap((up) => [line$1(x - half(up), up, x - inside(up + 9), up + 9), line$1(x + half(up), up, x + inside(up + 9), up + 9)]));
  to.add(AT$1.front + 0.3, isLit ? "lamp" : "dome1", box(x - 15, 63, 30, 3.4), box(x - 6, 126, 12, 2.4));
  if (isLit)
    to.draw(AT$1.lamps, "lamp", { wide: 1.6, dash: "1.6 5" }, ...[-1, 1].map((side) => `M${n1(x + side * half(0))} 0${ups.map((up) => `L${n1(x + side * half(up))} ${-up}`).join("")}`));
}
const eaves = (x, up, half, top, tall) => `M${n1(x - half)} ${n1(-up - 3)}q${n1(half * 0.5)} 1 ${n1(half - top)} ${n1(-tall + 3)}h${n1(2 * top)}q${n1(half - top - half * 0.5)} ${n1(tall - 2)} ${n1(half - top)} ${n1(tall - 3)}l-3 4h${n1(-2 * half + 6)}z`;
function pagoda(to, x, { isLit }) {
  const floors = [[24, 15], [21, 13], [18, 12], [15, 11], [12, 10]];
  let up = 8;
  to.add(AT$1.front, "stone1", box(x - 22, 0, 44, 8));
  floors.forEach(([half, tall], i) => {
    slab(to, AT$1.front, "rose", { x: x - half * 0.56, up, wide: half * 1.12, tall });
    to.add(AT$1.front + 0.2, "roof", box(x - half * 0.56, up + tall - 4, half * 1.12, 2));
    to.add(AT$1.front + 0.2, isLit ? "lamp" : "dome1", ...[-0.34, 0.02].map((dx) => box(x + half * dx, up + 2, half * 0.3, tall - 8)));
    up += tall - 1;
    to.add(AT$1.front + 0.3, "dome1", eaves(x, up, half + 3, half * 0.42, 8));
    up += i === floors.length - 1 ? 7 : 5;
  });
  to.add(AT$1.front + 0.3, "iron", box(x - 0.8, up, 1.6, 26), ...times(6, (i) => box(x - 2.8, up + 3 + i * 3, 5.6, 1.4)));
}
function temple(to, x, { isLit }) {
  to.add(AT$1.front, "rose0", box(x - 34, 4, 68, 24));
  to.add(AT$1.front + 0.1, "rose1", box(x + 12, 4, 22, 24));
  to.add(AT$1.front + 0.1, isLit ? "lamp" : "dome1", ...times(6, (i) => box(x - 30 + i * 10.6, 7, 7, 15)));
  to.add(AT$1.front + 0.2, "dome1", eaves(x, 28, 46, 20, 24));
  to.add(AT$1.front + 0.3, "dome0", box(x - 22, 51, 44, 3.4));
}
function rainbowBridge(to, light) {
  const at = { from: 1214, near: 1330, far: 1630, to: 1760, deck: 52, tall: 130 };
  hungDeck(to, { ...at, ink: "stone1", cable: "stone0", every: 12 }, light);
  to.add(AT$1.back, "stone1", box(at.from, 41, at.to - at.from, 3));
  for (const x of [at.near, at.far]) {
    to.add(AT$1.back + 0.2, "stone1", box(x - 20, 0, 40, 9));
    to.add(AT$1.back + 0.3, "stone0", `M${x - 14}-9l3-121h6l-2 121z`, `M${x + 7}-9l-2-121h6l3 121z`, box(x - 11, 60, 22, 7), box(x - 10, 116, 20, 10));
    to.add(AT$1.back + 0.4, "stone1", `M${x + 10.6}-9l-2.6-121h3l3 121z`);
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
  blocks(to, { from: 764, to: 920, tall: () => 70, seed: 990, layer: AT$1.back - 0.5, stuffs: ["stone", "dome"] }, light);
  tokyoTower(to, light);
  blocks(to, { from: 1006, to: 1216, tall: (x) => 78 + 26 * Math.sin(x / 60) ** 2, seed: 1000, wide: [20, 32], stuffs: ["dome", "stone", "stone"] }, light);
  for (const x of [1092, 1118]) {
    block(to, { x, up: 0, wide: 18, tall: 124, seed: x, stuff: "stone", layer: AT$1.body }, light);
    to.add(AT$1.body + 0.1, "stone1", box(x + 5, 124, 8, 6));
  }
  block(to, { x: 1086, up: 0, wide: 56, tall: 84, seed: 1010, stuff: "stone", layer: AT$1.body + 0.3 }, light);
  rainbowBridge(to, light);
  blocks(to, { from: 1744, to: 3200, tall: (x) => 60 + 30 * Math.sin(x / 170) ** 2, seed: 1020, wide: [22, 44], stuffs: ["stone", "dome"] }, light);
  to.draw(AT$1.front, "stone1", { wide: 2 }, line$1(1960, 44, 1944, 0), line$1(1960, 44, 1976, 0), "M1920-44a40 40 0 1 1 80 0a40 40 0 1 1-80 0");
  to.add(AT$1.front + 0.1, light.isLit ? "lamp" : "stone0", ...times(16, (i) => disc(1960 + Math.cos(i * 0.3927) * 40, 44 + Math.sin(i * 0.3927) * 40, 2.2)), spire(1960, 42, 4, 4));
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
  plain: { far: plain$1, lamp: LANDING, craft: "sail", sea: "none" },
  desert: { far: desert, lamp: WATCH, craft: "none", sea: "none" },
  north: { far: fjord, near: skerry, lamp: SKERRY_LAMP, craft: "sail", sea: "open" }
};
const viewOf$1 = (sky) => sky.where === undefined || sky.where === "coast" || sky.where === "tropic" ? undefined : VIEWS[sky.where];
const seaOf = (sky) => viewOf$1(sky)?.sea ?? "open";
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
const farSail = (sky, seconds) => viewOf$1(sky)?.craft === "none" ? "" : boat(1, sky, { seconds, isLit: isLampLit(sky) });
const shimmer = (sky) => !isLampLit(sky) || viewOf$1(sky)?.isTown !== true ? "" : [0, 1].map((lot) => `<path class="b-road s-lamp" fill="none" stroke-width="1.6" stroke-linecap="round" opacity=".5"${lot === 0 ? "" : ' style="animation-delay:-1s"'} d="${times(46, (i) => i % 2 === lot ? `M${n0(90 + rnd(i, 71) * 1260)} ${n0(-SEA + 4 + rnd(i, 72) * 15)}h${n0(4 + rnd(i, 73) * 8)}` : "").join("")}"/>`).join("");

const TALL$1 = 620;
const BEYOND = 2600;
const wash = () => `${downward("b-sky", [[0, "sky0"], [0.42, "sky1"], [0.78, "sky2"], [1, "sky3"]])}${fromFoot(`<rect class="f-sky0" y="${-BEYOND}" width="100%" height="${BEYOND - SEA - TALL$1 + 1}"/><rect y="${-SEA - TALL$1}" width="100%" height="${TALL$1 + 1}" fill="url(#b-sky)"/>`)}`;
const STARS = { count: 130, wide: 2600, tall: 440 };
const SIZES = [{ width: 2, alpha: 0.5 }, { width: 2.6, alpha: 0.75 }, { width: 3.4, alpha: 0.9 }];
const BRIGHT = [[232, 96], [716, 70], [1180, 210], [1424, 112], [1990, 150]];
const METEOR_S = 98;
function stars() {
  const field = SIZES.map(({ width, alpha }, kind) => {
    const d = times(STARS.count, (i) => i % SIZES.length === kind ? `M${n1(rnd(i, 3) * STARS.wide)} ${n1(rnd(i, 4) * STARS.tall)}h0` : "").join("");
    return `<path stroke-width="${width}" opacity="${alpha}" d="${d}"/>`;
  }).join("");
  return `<g class="b-star">${field}</g>`;
}
const brightStars = (seconds) => `<g class="b-star"><path class="b-tw" stroke-width=".9" opacity=".7" d="${BRIGHT.map(([x, y]) => `M${x - 6} ${y}h12M${x} ${y - 6}v12`).join("")}"/><path class="b-meteor" style="animation-delay:-${seconds % METEOR_S}s" stroke-width="2.2" d="M560 110l46-18"/></g>`;
const skyCss = `.b-star{fill:none;stroke:#fff;stroke-linecap:round}
.b-tw{${loopSlow("b-tw", 6, 2)}}@keyframes b-tw{50%{opacity:.2}}
.b-meteor{opacity:0;${loop("b-meteor", METEOR_S)}}@keyframes b-meteor{0%,98.9%{opacity:0;transform:none;animation-timing-function:steps(1,end)}99%{opacity:.8;transform:none;animation-timing-function:linear}100%{opacity:0;transform:translate(-170px,66px)}}
`;

const W = 3200;
const H = 1500;
const flakes = (count, draw) => ({ count, draw, size: [0, 0] });
const FALLS = {
  rain: { wide: 610, tall: 620, seconds: 0.8, lots: [{ count: 52, draw: "b-drop b-rfar", size: [13, 9] }, { count: 18, draw: "b-drop b-rnear", size: [26, 16] }] },
  storm: { wide: 570, tall: 620, seconds: 0.6, lots: [{ count: 68, draw: "b-drop b-rfar", size: [16, 10] }, { count: 28, draw: "b-drop b-rnear", size: [32, 20] }] },
  snow: { wide: 690, tall: 720, seconds: 24, lots: [flakes(84, "b-flake b-sfar"), flakes(36, "b-flake b-smid"), flakes(13, "b-flake b-snear")] }
};
const FORCE = [0.45, 1, 1.7];
const LEAN$2 = { 0: { drop: 0.1, flake: 0.12 }, 1: { drop: 0.3, flake: 0.6 }, 2: { drop: 0.55, flake: 1.5 } };
const FASTER = { drop: 3, flake: 2, breeze: 3 };
const SWAY = [0, 9, 13, 9, 0, -9, -13, -9];
const falls = (seconds, isSnow) => {
  const faster = FASTER[isSnow ? "flake" : "drop"];
  const parts = isSnow ? SWAY.length : 1;
  const steps = 2 * Math.round(seconds * BEAT * faster / parts / 2);
  return `${isSnow ? "b-snow" : "b-fall"} ${Number((steps * parts / BEAT / faster).toFixed(4))}s steps(${steps},end) infinite`;
};
const lotPath = ({ count, size }, { wide, tall }, salt) => Array.from({ length: count }, (_, i) => {
  const long = Math.round(size[0] + rnd(i, salt + 2) * size[1]);
  return `M${Math.round((i + rnd(i, salt)) * wide / count)} ${Math.round(12 + rnd(i, salt + 1) * (tall - long - 24))}v${long}`;
}).join("");
function falling({ weather, wind = 0, force = 1 }, name = "b-f") {
  const fall = weather === undefined ? undefined : FALLS[weather];
  if (fall === undefined)
    return "";
  const isSnow = weather === "snow";
  const lean = LEAN$2[wind][isSnow ? "flake" : "drop"];
  const { wide, tall } = fall;
  const aside = Math.round(lean * tall);
  const drawn = fall.lots.map((lot, i) => `<path class="${lot.draw} s-${isSnow ? "flake" : "rain"}" d="${lotPath({ ...lot, count: Math.round(lot.count * (FORCE[force] ?? 1)) }, fall, 41 + i * 5)}"/>`).join("");
  return `<pattern id="${name}-all" width="${wide}" height="${tall}" patternUnits="userSpaceOnUse" patternTransform="matrix(1 0 ${-lean} 1 0 0)">${drawn}</pattern><rect class="b-fall" style="--b-x:${-aside}px;--b-y:${tall}px;animation:${falls(fall.seconds, isSnow)}" x="-20" y="${-tall}" width="${W + aside + 40}" height="${H + tall}" fill="url(#${name}-all)"/>`;
}
const BREATHS = [["M0 330q150-34 270-6t190-16q34-20 14-38t-34 4", 7, 0], ["M0 560q210-30 330 2t240-22", 9, 3.1], ["M0 210q120 26 250 2t170 14q40 14 26 36t-36-2", 8, 5.4], ["M0 700q180-26 300-4t210-18", 10, 6.8]];
const breathsOf = ({ wind = 0 }) => BREATHS.slice(0, wind * 2).map(([d, seconds, late]) => `<path class="b-breeze s-lit" style="${loopIn("b-breeze", Math.round(seconds / wind) + 2, 4 / FASTER.breeze, Math.round(late))}" d="${d}"/>`).join("");
const sheetLightning = (weather, id = "b-g-flash") => weather === "storm" ? `${outward(id, [[0, "foam", 0.55], [1, "foam", 0]])}<ellipse class="b-sheet" cx="62%" cy="200" rx="560" ry="230" fill="url(#${id})"/>` : "";
const BANKS = [[250, 120], [330, 130], [440, 120]];
const FOG_REACH = 400;
const HAZE = { top: 640, foot: 190 };
const SWELL = { every: 520, wide: 480 };
function fogBanks(wide = W) {
  const swells = (up, tall, salt) => Array.from({ length: Math.ceil((wide + 2 * FOG_REACH) / SWELL.every) }, (_, i) => `<ellipse cx="${Math.round(-FOG_REACH + (i + rnd(i, salt) * 0.5) * SWELL.every)}" cy="${Math.round(-up + (rnd(i, salt + 1) - 0.5) * 30)}" rx="${SWELL.wide}" ry="${Math.round(tall * (0.45 + rnd(i, salt + 2) * 0.3))}" fill="url(#b-fog)"/>`).join("");
  const banks = `<g class="b-bank">${BANKS.map(([up, tall], i) => swells(up, tall, 71 + i * 3)).join("")}</g>`;
  const haze = `<linearGradient id="b-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="c-fog" stop-opacity="0"/><stop offset=".65" class="c-fog" stop-opacity=".7"/><stop offset="1" class="c-fog" stop-opacity="0"/></linearGradient><rect y="${-HAZE.top}" width="100%" height="${HAZE.top - HAZE.foot}" fill="url(#b-haze)"/>`;
  return `${outward("b-fog", [[0, "fog", 0.9], [0.5, "fog", 0.5], [1, "fog", 0]])}${haze}${banks}`;
}
const weatherCss = `.b-drop,.b-flake,.b-breeze{fill:none;stroke-linecap:round}.b-rfar{stroke-width:1.4;opacity:.45}.b-rnear{stroke-width:2;opacity:.7}
.b-sfar{stroke-width:3;opacity:.5}.b-smid{stroke-width:4.6;opacity:.75}.b-snear{stroke-width:7;opacity:.9}
@keyframes b-fall{to{transform:translate(var(--b-x),var(--b-y))}}
@keyframes b-snow{${[...SWAY, 0].map((x, i) => `${i * 100 / SWAY.length}%{transform:translate(calc(var(--b-x)*${i / SWAY.length} + ${x}px),calc(var(--b-y)*${i / SWAY.length}))}`).join("")}}
.b-breeze{stroke-width:2.4;opacity:0}@keyframes b-breeze{0%{transform:translateX(-520px);opacity:0}25%{transform:translateX(-160px);opacity:.5}50%{transform:translateX(480px);opacity:.5}75%{transform:translateX(1140px);opacity:.25}100%{transform:translateX(1500px);opacity:0}}
.b-sheet{opacity:0;animation:b-sheet 13s steps(1,end) infinite}@keyframes b-sheet{0%,87%{opacity:0}87.5%{opacity:.7}88.5%{opacity:.1}90%{opacity:.45}91%,100%{opacity:0}}
.b-bank{${loopIn("b-bank", 92, 2)}}@keyframes b-bank{50%{transform:translateX(150px)}}
`;

const PAGE_CHROMA = 0.008;
const GREY = 0.001;
const character = (page, muted) => {
  const own = lchOf(page);
  if (own.c >= PAGE_CHROMA)
    return own;
  const ink = lchOf(muted);
  return { c: ink.c * own.l / Math.max(ink.l, Number.EPSILON), h: ink.h };
};
const HOME = lchOf(PAGE$1.dark);
const MOST = 1.2;
const WARM_KEEP = 0.45;
const LEAN$1 = 22;
function shiftOf(ground) {
  const own = character(ground.dark.page, ground.muted);
  const turn = (own.h - HOME.h + TURN$1 * 1.5) % TURN$1 - TURN$1 / 2;
  return { turn: own.c < GREY ? 0 : Math.max(-LEAN$1, Math.min(LEAN$1, turn)), keep: Math.min(MOST, own.c / HOME.c) };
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
    const shown = (ink) => seenOf([under$2(ink, page, base.glass), 1], scheme, base);
    const fresh = Object.fromEntries(INK_NAMES.map((ink) => {
      const own = shift === null ? seen[ink] : tinted(seen[ink], LANDS.test(ink) ? { turn: shift.turn * LAND_TURN, keep: shift.keep } : shift);
      return [ink, under$2(readable(ink, own, sides[scheme], shown), page, base.glass)];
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
const WORDS = { dark: { page: PAGE$1.dark, text: "#ece8e1", dim: "#aba5b2" }, light: { page: PAGE$1.light, text: "#1c1b19", dim: "#57534d" } };
const TIDEMARK_LOOK = lookOf("", TIDEMARK_BASE, WORDS, null);
const isHome = (ground, shift) => shift.turn === 0 && shift.keep === 1 && ground.dark.page === PAGE$1.dark && ground.light.page === PAGE$1.light && ground.glass === GLASS;
function toldLook(ground) {
  const shift = shiftOf(ground);
  if (isHome(ground, shift))
    return TIDEMARK_LOOK;
  return lookOf(JSON.stringify(ground), { page: { dark: ground.dark.page, light: ground.light.page }, glass: ground.glass }, ground, shift);
}
const HEX$1 = /^#[0-9a-f]{6}$/i;
const isHex = (value) => typeof value === "string" && HEX$1.test(value);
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

const SKY_SCENE = "modz-sky";
const WORLD_SCENE = "modz-world";
const MOOD = { working: "#E58A5F", happy: "#6FC593", worried: "#F2727F" };
const LOTS = 5;
const PER_LOT = 4;
const RISE_PARTS = 4;
const embers = (at) => Array.from({ length: LOTS }, (_, lot) => {
  const sparks = Array.from({ length: PER_LOT }, (_, k) => {
    const i = lot + k * LOTS;
    const { x, y } = at((i + rnd(i, 31)) / (LOTS * PER_LOT));
    return `<circle cx="${x}" cy="${y.toFixed(0)}" r="${rnd(i, 32) > 0.6 ? 2.8 : 1.9}"/>`;
  }).join("");
  const seconds = 6 + Math.floor(rnd(lot, 33) * 5);
  return `<g class="b-em" style="animation:b-em ${seconds}s steps(${seconds * BEAT / RISE_PARTS},end) -${Math.floor(rnd(lot, 34) * seconds)}s infinite;--b-rise:${(-150 - rnd(lot, 35) * 170).toFixed(0)}px">${sparks}</g>`;
}).join("");
const MOOD_GLOW = { ry: 150, rx: "62%" };
const moodGlow = (mood) => {
  const tint = MOOD[mood];
  if (tint === undefined)
    return "";
  const stop = (offset, alpha) => `<stop offset="${offset}" stop-color="${tint}" stop-opacity="${alpha}"/>`;
  return `<radialGradient id="b-g-mood">${stop(0, 0.42)}${stop(0.35, 0.2)}${stop(0.7, 0.06)}${stop(1, 0)}</radialGradient><ellipse class="b-hz${mood === "working" ? "" : " b-in"}" cx="50%" cy="${-SEA}" rx="${MOOD_GLOW.rx}" ry="${MOOD_GLOW.ry}" fill="url(#b-g-mood)"/>`;
};
const moodCss = `.b-em{fill:#E58A5F;opacity:0}
@keyframes b-em{0%{transform:translateY(0);opacity:0}25%{transform:translateY(calc(var(--b-rise)*.42));opacity:.8}50%{transform:translateY(calc(var(--b-rise)*.7));opacity:.6}75%{transform:translateY(calc(var(--b-rise)*.89));opacity:.3}100%{transform:translateY(var(--b-rise));opacity:0}}
.b-in{animation:b-in 1.4s ease-out backwards}@keyframes b-in{from{opacity:0}}
`;
const backdropKey = ({ sky, mood, ground }) => [sky.phase, Math.round(sky.at * ARC_STEPS), sky.weather ?? "", sky.wind ?? 0, sky.season ?? "", sky.where ?? "", sky.force ?? "", isWhite(sky), sky.phase === "night" ? sky.moon ?? "" : "", mood, skyLookOf(ground).key].join(" ");
const SECOND_MS = 1000;
const THROUGH = { fog: 0.5, overcast: 0.3 };
const lightOf = (sky, id) => {
  const through = isDullOf(sky.weather) ? (sky.weather === undefined ? undefined : THROUGH[sky.weather]) ?? 0 : 1;
  return through === 0 ? "" : through === 1 ? lightAt(sky, id) : `<g opacity="${through}">${lightAt(sky, id)}</g>`;
};
const COMES_IN = { stars: "b-new", lights: "b-new", far: "b-new", bright: "b-new", clouds: "b-cin", sheet: "b-cin", flies: "b-new", breaths: "b-new", falls: "b-fin", fog: "b-fogin" };
const NOW = { cloud: "b-c", flash: "b-g-flash", fall: "b-f" };
const OLD = { cloud: "b-o", flash: "b-g-wflash", fall: "b-of" };
function airsOf(sky, seconds, names) {
  const clouds = cloudsOf(sky, seconds, names.cloud);
  const isStarry = sky.phase === "night" && !isDullOf(sky.weather);
  return {
    css: clouds.css,
    airs: {
      stars: isStarry ? stars() : "",
      lights: isStarry ? visitors(sky, seconds) : "",
      far: clouds.far,
      bright: isStarry ? brightStars(seconds) : "",
      clouds: clouds.near,
      sheet: sheetLightning(sky.weather, names.flash),
      flies: (sky.phase === "night" ? "" : visitors(sky, seconds)) + flyers(sky, seconds),
      breaths: breathsOf(sky),
      falls: falling(sky, names.fall),
      fog: sky.weather === "fog" ? fogBanks() : ""
    }
  };
}
function airOf$1({ sky, at = 0, was }) {
  const seconds = Math.floor(at / SECOND_MS);
  const now = airsOf(sky, seconds, NOW);
  if (was === undefined)
    return { ...now, gone: "", light: lightOf(sky, "b-g-sun") };
  const same = airsOf(was.sky, seconds, NOW).airs;
  const old = airsOf(was.sky, seconds, OLD);
  const pieces = Object.keys(COMES_IN);
  const gone = pieces.filter((piece) => same[piece] !== now.airs[piece]).map((piece) => old.airs[piece]).join("");
  const airs = Object.fromEntries(pieces.map((piece) => [piece, same[piece] === now.airs[piece] || now.airs[piece] === "" ? now.airs[piece] : `<g class="${COMES_IN[piece]}">${now.airs[piece]}</g>`]));
  const [light, before] = [lightOf(sky, "b-g-sun"), lightOf(was.sky, "b-g-was")];
  const isHidden = light === "" || before === "";
  const leaves = before === "" || !isHidden && lightKind(was.sky) === lightKind(sky) ? "" : `<g class="${isHidden ? "b-wold" : "b-set"}">${before}</g>`;
  return {
    css: now.css + (gone === "" ? "" : old.css) + changeCss({ from: was.sky, to: sky, elapsed: (at - was.at) / SECOND_MS, shift: lightShift(was.sky, sky) }),
    airs,
    gone: (gone === "" ? "" : `<g class="b-wold">${gone}</g>`) + (isFirstFlash(was.sky, sky) ? flashSvg() : ""),
    light: `${leaves}<g class="${isHidden ? "b-new" : "b-lt"}">${light}</g>`
  };
}
function backdropSvg(spec) {
  const { sky, mood, at = 0, was, ground } = spec;
  const seconds = Math.floor(at / SECOND_MS);
  const isWorking = mood === "working";
  const { css, airs, gone, light } = airOf$1(spec);
  const sea = water(sky);
  const swims = was === undefined ? swimmers(sky, seconds, seaOf(sky)) : { far: "", near: "" };
  const isRoad = !isDullOf(sky.weather);
  const paced = isWorking ? (drawn) => drawn : atRest;
  const isSand = isBeach(sky);
  const near = nearOf(sky, isWorking);
  const still = `${wash()}${airs.stars}${airs.lights}${light}${airs.far}${fromFoot(`${moodGlow(mood)}${sea.still}${acrossStill(sky)}${near.still}`)}`;
  const onWater = `${sea.swell}${isRoad ? road$1(sky) : ""}${shimmer(sky)}${swims.far}${farSail(sky, seconds)}${near.live}${craftOf(sky, seconds)}${swims.near}${airs.fog}`;
  const land = fromFoot(`${onWater}${isSand ? beach(sky) + palms(sandY) : quayFoam() + shoreFoot(sky)}`);
  const back = still + land;
  const air = `${airs.bright}${gone}${airs.clouds}${airs.sheet}${paced(airs.flies)}${isWorking ? fromFoot(embers((share) => ({ x: `${n2(share * 100)}%`, y: -SEA }))) : ""}`;
  const drawn = `${back}${air}${paced(airs.breaths)}${sky.weather === "snow" ? paced(airs.falls) : airs.falls}`;
  const inks = inkCss(drawn, { sky, look: skyLookOf(ground), was: was === undefined ? undefined : { sky: was.sky, seconds: TURN_S, elapsed: (at - was.at) / SECOND_MS } });
  const loops = `${skyCss}${sea.css}${seaCss(sky, seconds)}${landCss(sky, seconds)}${onWater.includes("b-ferry") ? ferryCss : ""}${lifeCss}${aliveCss(drawn)}${moodCss}${weatherCss}${css}`;
  const style = `<style>:root{color-scheme:light dark}
${inks}
${paced(loops)}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
</style>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="b-root" width="100%" height="100%">${style}${drawn}</svg>`;
}
const n2 = (v) => v.toFixed(1);

async function skyNow(io, now) {
  const place = await io.place().catch(() => {
    return;
  });
  const wind = await io.wind().catch(() => {
    return;
  });
  const weather = await io.weather().catch(() => {
    return;
  });
  const { force, isWhite } = await io.air?.().catch(() => {
    return;
  }) ?? {};
  return {
    ...skyOf(now, place),
    season: seasonOf(now, place),
    moon: moonOf(now),
    where: whereOf(place),
    weather,
    ...wind === undefined ? {} : { wind },
    ...force === undefined ? {} : { force },
    ...isWhite === undefined ? {} : { isWhite }
  };
}

const crab$4 = atom({ plugin: "savvy-progress", key: "crab" }, restingCrab(0));
const skyStep = atom({ plugin: "savvy-progress", key: "skyStep" }, "");
const shownSky = atom({ plugin: "savvy-progress", key: "sky" }, null);
const ground = atom({ plugin: "skins", key: "ground" }, null);
const PAINTER = "skins";
const LOOK_MS = 5 * 60000;
const specOf = async ($) => {
  const io = stripIo($);
  const at = await io.now();
  return { sky: await skyNow(io, at), mood: (await read($, crab$4)).mood, at, ground: await read($, ground) };
};
let drawn;
let was;
let isWatching = false;
function settleLater($) {
  $.clock.after(SETTLE_MS$1, () => void update($, skyStep, (step) => `${step} settled`).catch((cause) => $.ui.log(`savvy-progress: the sky did not settle: ${String(cause)}`, { to: "debug" })));
}
function watch($) {
  if (isWatching)
    return;
  isWatching = true;
  $.clock.every(LOOK_MS, () => {
    (async () => {
      const key = backdropKey(await specOf($));
      if (key !== await read($, skyStep))
        await update($, skyStep, () => key);
    })().catch((cause) => $.ui.log(`savvy-progress: the sky did not look at the hour: ${String(cause)}`, { to: "debug" }));
  });
}
function later($, failure, write) {
  $.clock.after(0, () => void write().catch((cause) => $.ui.log(`savvy-progress: ${failure}: ${String(cause)}`, { to: "debug" })));
}
const toldOf = ({ phase, at, weather, season, where, force, moon, isWhite }) => {
  const all = { phase, at: Math.round(at * ARC_STEPS) / ARC_STEPS, weather, season, where, force, moon, isWhite };
  return Object.fromEntries(Object.entries(all).filter(([, value]) => value !== undefined));
};
async function tell($, sky) {
  const told = toldOf(sky);
  if (JSON.stringify(await read($, shownSky)) !== JSON.stringify(told))
    await update($, shownSky, () => told);
}
function onBackdrop(on) {
  on("ui.render", { component: "Backdrop" }, async ($, e, next) => {
    const ui = $.ui.resolve(e);
    const asked = e.props;
    if (asked.scene !== SKY_SCENE && asked.scene !== WORLD_SCENE || asked.plugin !== PAINTER || !("Svg" in ui))
      return next(e);
    const { Svg } = ui;
    watch($);
    await read($, skyStep);
    const spec = await specOf($);
    const now = spec.at ?? 0;
    if (drawn !== undefined && isMoved(drawn.sky, spec.sky)) {
      was = { sky: drawn.sky, at: now };
      settleLater($);
    }
    const moving = was !== undefined && now - was.at < SETTLE_MS$1 ? was : undefined;
    const key = `${backdropKey(spec)}${moving === undefined ? "" : ` moving ${moving.at}`}`;
    if (drawn?.key !== key) {
      drawn = { key, sky: spec.sky, source: backdropSvg({ ...spec, was: moving }) };
      later($, "the panel was not told the sky", () => tell($, spec.sky));
    }
    return h(Svg, {
      source: drawn.source,
      alt: t().backdropAlt,
      isInteractive: true
    });
  }).catch(($, e, next) => next(e));
}

const CLAY_RIM = "#8A5F30";
const WORK_COLOR = {
  read: AMBER.m,
  write: AMBER.m,
  test: MOSS$1.d,
  ship: AMBER.m,
  radio: AMBER.m,
  lead: AMBER.m,
  plan: AMBER.m,
  review: AMBER.m,
  design: AMBER.m,
  guard: AMBER.d
};
const mortarboard = (f, t) => {
  stamp$1(f, { x: 4, y: 3, rows: ["..........hh..........", ".....hhhhhhhhhhhh.....", "kkkkkkkkkkkkkkkkkkkkkk", "....kkkkkkkkkkkkkk....", "......dddddddddd......", ".....dddddddddddd.....", "....dddddddddddddd...."], map: { k: TIDE$2.d, h: TIDE$2.m, d: "#17426B" } });
  f([5, 6, 1, 2], t);
  f([4, 8, 3, 2], t);
};
const WORK_COSTUMES = {
  read: (f, t, look) => {
    crabBody(f, {}, look);
    mortarboard(f, t);
    stamp$1(f, { x: 7, y: 15, rows: ["mmmm........mmmm", "mmmmm......mmmmm", "mmmmmm....mmmmmm", "mmmmmmm..mmmmmmm", "mmmmmmmmmmmmmmmm", "mdmdmdmdmdmdmdmd", "dddddddddddddddd"], map: { m: TIDE$2.m, d: TIDE$2.d } });
    stamp$1(f, { x: 23, y: 8, rows: ["ttttttt", "twwtggt", "twgtggt", "twwtggt", "twgtggt", "ttttttt"], map: { t: TIDE$2.d, w: WHITE, g: EDGE$3 } });
    stamp$1(f, { x: 27, y: 9, rows: ["ww", "gw", "ww", "gw"], map: { w: WHITE, g: EDGE$3 }, cls: "pg" });
  },
  write: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp$1(f, { x: 4, y: 3, rows: ["......kkkkkkkkkk......", ".....kkkkllkkkkkk.....", ".....kkkkkkkkwwwk.....", ".....bbbbbbbbwtwb.....", "kkkkkkkkkkkkkkkkkkkkkk", ".dddddddddddddddddddd."], map: { k: KILN$1.d, l: "#C8673F", b: KILN$1.m, d: "#6E2C12", w: WHITE, t } });
    stamp$1(f, { x: 7, y: 15, rows: ["dwwddwwddwwddwwd", "dwwddwwddwwddwwd", "..dd............", "..ww............", "..dd............", "..ww............", "..mm............"], map: { m: KILN$1.m, d: KILN$1.d, w: WHITE } });
    stamp$1(f, { x: 23, y: 0, rows: [".....ww", "....www", "...wwwg", "...wwg.", "..wwg..", "..wg...", ".wg....", ".g.....", "k......", "k......"], map: { w: WHITE, g: KILN$1.d, k: INK$1 }, cls: "it" });
    stamp$1(f, { x: 0, y: 7, rows: ["ggggg", "gwwwg", "gwtwg", "gwwwg", "gwtwg", "gwwwg", "ggggg"], map: { w: WHITE, g: EDGE$3, t: KILN$1.d } });
  },
  test: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp$1(f, { x: 5, y: 3, rows: ["...o..oo...o..oo..o.", ".owwwwwwwwwwwwwwwwo.", "owwwowwwwwwwwwwowwwo", "owwwwwwwwwwwwwwwwwwo", "owowwwwwwwwwwwwwwowo", "owowwwwwwwwwwwwwwowo", "oo................oo", "o..................o"], map: { w: WHITE, o: EDGE$3 } });
    stamp$1(f, { x: 7, y: 6, rows: [".ffffff..ffffff.", "kfccccfkkfccccfk", "kfccccfkkfccccfk", ".ffffff..ffffff."], map: { f: MOSS$1.d, c: "#A9D6F5", k: INK$1 } });
    stamp$1(f, { x: 7, y: 15, rows: ["wwmm........mmww", "wwwmm......mmwww", "wwwwwmmmmmmwwwww", "ewwwwwwwwwwttwwe", "ewwwwwwwwwwttwwe", "ewwwwwwwwwwwwwwe", "eeeeeeeeeeeeeeee"], map: { w: WHITE, e: EDGE$3, m: MOSS$1.m, t } });
    stamp$1(f, { x: 23, y: 3, rows: ["..gg..", "..gg..", "..gg..", ".gllg.", "gllllg", "gllllg", "gggggg"], map: { g: "#B7C6D4", l: MOSS$1.m }, cls: "it" });
    f([25, 1, 1, 1], MOSS$1.m, "bub");
    f([27, 0, 1, 1], MOSS$1.m, "bub");
  },
  ship: (f, t, look) => {
    crabBody(f, { front: -4, cls: "box" }, look);
    stamp$1(f, { x: 6, y: 4, rows: [".....mmmmmmmm.....", "...mmmmmmmmmmmm...", "..mmmmmttmmmmmmm..", "..mmmmmttmmmmmmm..", "..mmmmmmmmmmmmmm..", "dddddddddddddddddd"], map: { m: WOOD$1.m, d: WOOD$1.d, t } });
    stamp$1(f, { x: 9, y: 15, rows: ["..........ss", "........ss..", "......ss....", "....ss......", "..ss........", "ss.........."], map: { s: WOOD$1.d } });
    stamp$1(f, { x: 6, y: 18, rows: ["aaaaaa", "bbbbbb", "bbbbbb", "dddddd"], map: { a: AMBER.m, b: WOOD$1.m, d: WOOD$1.d } });
    stamp$1(f, { x: 22, y: 5, rows: ["bbbtbbb", "bbbtbbb", "ttttttt", "bbbtbbb", "bbbtbbb", "ddddddd"], map: { b: "#C8955A", d: CLAY_RIM, t: AMBER.m }, cls: "box" });
  },
  radio: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp$1(f, { x: 5, y: 5, rows: [".....kkkkkkkkkk.....", "...kkk........kkk...", "..kk............kk..", ".kk..............kk.", "ttk..............ktt", "ttk..............ktt", "ttk..............ktt", "ttk..............ktt"], map: { k: IRIS$1.d, t: IRIS$1.m } });
    f([7, 13, 1, 2], IRIS$1.d);
    f([8, 15, 2, 1], IRIS$1.d);
    stamp$1(f, { x: 9, y: 15, rows: [".k........k.", "..k......k..", "...k....k...", "...wwwwww...", "...wttttw...", "...wwwwww..."], map: { k: IRIS$1.d, w: WHITE, t } });
    stamp$1(f, { x: 23, y: 2, rows: ["a....", "a....", "dddd.", "dlld.", "dddd.", "dssd.", "dssd.", "dddd."], map: { a: STEEL.s, d: IRIS$1.d, s: IRIS$1.m, l: "#CFE9FF" }, cls: "it" });
    f([24, 5, 2, 1], "#CFE9FF", "ant");
    stamp$1(f, { x: 26, y: 0, rows: ["s...", ".s..", ".s.s", "s..s", "...s"], map: { s: IRIS$1.m }, cls: "sig" });
  },
  lead: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp$1(f, { x: 5, y: 3, rows: ["....wwwwwwwwwwww....", "..wwwwwwwwwwwwwwww..", ".wwwwwwwwwwwwwwwwww.", ".eeeeeeeeyyeeeeeeee.", "..nnnnnnnyynnnnnnn..", "..nnnnnnnnnnnnnnnn..", "kkkkkkkkkkkkkkkkkkkk"], map: { w: WHITE, e: EDGE$3, n: ORCHID$1.d, y: t, k: "#5E1A45" } });
    stamp$1(f, { x: 7, y: 15, rows: ["mmmmmmwwwwmmmmmm", "mmmmmmmwwmmmmmmm", "mmmmammmmmmammmm", "mmmmmmmmmmmmmmmm", "mmmmammmmmmammmm", "mmmmmmmmmmmmmmmm", "dddddddddddddddd"], map: { m: ORCHID$1.m, d: ORCHID$1.d, w: WHITE, a: AMBER.m } });
    stamp$1(f, { x: 21, y: 3, rows: [".....rr", "...wwrr", ".wwwwrr", "kwwwwrr", "kwwwwrr", ".wwwwrr", "...wwrr", ".....rr"], map: { r: ORCHID$1.d, w: WHITE, k: INK$1 }, cls: "it" });
    stamp$1(f, { x: 28, y: 4, rows: ["s.", ".s", ".s", ".s", ".s", "s."], map: { s: ORCHID$1.m }, cls: "sig" });
  },
  plan: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp$1(f, { x: 5, y: 5, rows: ["......gggggggggg....", "....gggggggggggggg..", "...ggghggghggghgggg.", "..ggggggggggggggggg.", "dddddddddddddddd...."], map: { g: ORCHID$1.m, h: "#F2B3DE", d: ORCHID$1.d } });
    f([14, 4, 2, 1], t);
    stamp$1(f, { x: 7, y: 15, rows: ["dddd........dddd", "dddda......adddd", "ddddd......ddddd", "dddda......adddd", "dddddd....dddddd", "dddddd....dddddd", ".ddddd....ddddd."], map: { d: ORCHID$1.d, a: ORCHID$1.m } });
    stamp$1(f, { x: 21, y: 2, rows: ["bbbbbbbbb", "bwwwwwbwb", "bwbbbwbwb", "bwbbbwwwb", "bwwwwwbbb", "bbbbbbbwb", "bbwwwwwwb", "bbbbbbbbb"], map: { b: TIDE$2.d, w: "#CFE3FF" }, cls: "it" });
  },
  review: (f, t, look) => {
    crabBody(f, {}, look);
    stamp$1(f, { x: 4, y: 4, rows: ["......oooooooooo......", "....oowwgwwgwwgwoo....", "...owgwwwgwwwwgwwgo...", "..owwwwwwwwwwwwwwwwo..", "..ogwwwwwwwwwwwwwwgo..", ".owwwwwwwwwwwwwwwwwwo.", ".ogw..............wgo.", ".oww..............wwo.", ".ogw..............wgo.", ".ooo..............ooo."], map: { w: WHITE, g: "#D2D1C8", o: EDGE$3 } });
    stamp$1(f, { x: 7, y: 15, rows: ["mmmmmwwwwwwmmmmm", "mmmmmmwwwwmmmmmm", "mmmmmmwmmwmmmmmm", "mmmmmmwmmwmmmmmm", "mmmmmmmmmmmmmmmm", "mmmmmmmmmmmmmmmm", "dddddddddddddddd"], map: { m: FLARE$2.d, d: "#8A1626", w: WHITE } });
    f([27, 8, 1, 7], WOOD$1.m, "it");
    stamp$1(f, { x: 25, y: 5, rows: ["ddtdd", "ddtdd", "ddtdd"], map: { d: WOOD$1.d, t }, cls: "it" });
  },
  design: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp$1(f, { x: 5, y: 2, rows: [".........d..........", ".........d..........", ".....rrrrrrrr.......", "..rrrrrrrrrrrrrr....", ".rrrrhhrrrrrrrrrrr..", "rrrrrrrrrrrrrrrrrrr.", "rrrrrrrrrrrrrrrrrr..", "..dddddddddddddddd.."], map: { r: FLARE$2.m, h: "#F8B3BA", d: FLARE$2.d } });
    stamp$1(f, { x: 7, y: 15, rows: ["eeeeeeeeeeeeeeee", "ewwwwwwwwwwwwwwe", "ewwbbwwwwwwwwwwe", "ewwwwwwwwyywwwwe", "ewrrwwwwwwwwwwwe", "ewwwwwwwwwggwwwe", "eeeeeeeeeeeeeeee"], map: { e: EDGE$3, w: WHITE, b: TIDE$2.m, y: AMBER.m, r: FLARE$2.m, g: MOSS$1.m } });
    stamp$1(f, { x: 23, y: 0, rows: ["....tt.", "...ttt.", "...ss..", "...h...", "..hh...", "..h....", ".hh....", ".h.....", ".h.....", ".h....."], map: { t, s: STEEL.h, h: WOOD$1.m }, cls: "it" });
    stamp$1(f, { x: 0, y: 8, rows: [".pppp.", "pypprp", "pp..pp", "pbppgp", ".pppp."], map: { p: "#D9B382", y: AMBER.m, r: FLARE$2.m, b: TIDE$2.m, g: MOSS$1.m } });
  },
  guard: (f, t, look) => {
    crabBody(f, {}, look);
    stamp$1(f, { x: 6, y: 0, rows: ["........rrr.......", ".......rrrrr......", ".......rrrrrrr....", "....ssssrrrsss....", "..sshsssssssssss..", ".sshssssssssssssd.", ".sssssssssssssssd.", ".sssssssssssssssd.", ".sssssssssssssssd.", ".yyyyyyyyyyyyyyyy.", "ss..............sd", "ss..............sd", "ss..............sd", "s................d"], map: { ...STEEL, r: FLARE$2.m, y: AMBER.m } });
    stamp$1(f, { x: 7, y: 15, rows: ["ssssssssssssssss", "sshhsshhsshhsshh", "ssssssssssssssss", "hhsshhsshhsshhss", "ssssssssssssssss", "yyyyyyyttyyyyyyy", "dddddddddddddddd"], map: { ...STEEL, y: WOOD$1.d, t } });
    stamp$1(f, { x: 0, y: 10, rows: ["ddddddd", "dtttttd", "dtwwwtd", "dtwwwtd", "dttwttd", "dttwttd", ".dtttd.", "..dtd..", "...d..."], map: { d: STEEL.d, t: FLARE$2.m, w: WHITE }, cls: "sh" });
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
const everyday = (f, t, look) => {
  crabBody(f, { front: -4, cls: "it" }, look);
  stamp$1(f, { x: 7, y: 2, rows: [".......ww.......", "......wwww......", "....mmmmmmmm....", "..mmdmmdmmdmmd..", ".mmdmmdmmdmmdmm.", "mmdmmdmmdmmdmmdm", "mmmmmmmmmmmmmmmm", "cccccccccccccccc", "eeeeeeeeeeeeeeee"], map: { m: FLARE$2.m, d: FLARE$2.d, w: WHITE, c: WHITE, e: EDGE$3 } });
  stamp$1(f, { x: 7, y: 14, rows: [".ss..........ss.", ".ss..........ss.", "..ss........ss..", "...dddddddddd...", "...dlllttllld...", "dddddddddddddddd", "dddddddddddddddd", "llllllllllllllll"], map: { s: TIDE$2.d, d: TIDE$2.d, l: TIDE$2.m, t } });
  stamp$1(f, { x: 23, y: 4, rows: [".kkkk.", "ekkkke", "wwwwee", "wkkw.e", "wwwwee", "eeee.."], map: { k: "#6B3E1F", w: WHITE, e: EDGE$3 }, cls: "it" });
};
const COSTUMES = {
  fable: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    f([6, 8, 18, 14], "rgba(169,214,245,.28)");
    stamp$1(f, { x: 7, y: 17, rows: ["llllllwwwwllllll", "ddddddwttwdddddd"], map: { l: LAGOON$1.m, d: LAGOON$1.d, w: WHITE, t } });
    f([6, 7, 18, 1], "#E6E8EE");
    f([5, 8, 1, 14], "#E6E8EE");
    f([24, 8, 1, 14], "#E6E8EE");
    f([6, 22, 18, 1], "#C9CCD2");
    f([8, 9, 2, 1], "#fff");
    f([8, 10, 1, 2], "#fff");
    f([14, 4, 2, 3], "#C9CCD2");
    f([13, 2, 4, 2], LAGOON$1.m, "ant");
    stamp$1(f, { x: 24, y: 4, rows: ["..ll..", ".llll.", "aaaaaa", ".lddl.", "..dd.."], map: { l: LAGOON$1.m, d: LAGOON$1.d, a: AMBER.m }, cls: "it" });
    f([28, 0, 1, 3], AMBER.m, "star");
    f([27, 1, 3, 1], AMBER.m, "star");
  },
  heavy: (f, t, look) => {
    crabBody(f, { front: -4, cls: "it" }, look);
    stamp$1(f, { x: 6, y: 3, rows: ["......bbbbbb......", "....bbcbbcbbbb....", "...bbbbbbbbbbbb...", "..bcbbcbbcbbcbbb..", ".bbbbbbbbbbbbbbbb.", "dddddddddddddddddd"], map: { b: LAGOON$1.m, c: LAGOON$1.d, d: LAGOON$1.d } });
    f([6, 9, 18, 1], t);
    stamp$1(f, { x: 7, y: 15, rows: ["dddddddddddddddd", "dmmmmmmmmmmmmmmd", "dmmmmmmmmmmmmmmd", ".dddddddddddddd."], map: { m: LAGOON$1.d, d: "#0B4A4D" } });
    stamp$1(f, { x: 22, y: 0, rows: [".aaaa.", "agggga", "agggga", "agggga", "agggga", ".aaaa."], map: { a: AMBER.m, g: "rgba(169,214,245,.75)" }, cls: "it" });
    f([24, 6, 2, 4], WOOD$1.d, "it");
    f([23, 1, 1, 2], "#fff", "gl");
  },
  careful: (f, t, look) => {
    crabBody(f, {}, look);
    stamp$1(f, { x: 6, y: 2, rows: ["......mmmmmm......", "....mmmmmllmmmm...", "...mmmmmllmmmmm...", "..mmmmmmllmmmmmmm.", "..mmmmmmmmmmmmmmm.", ".mmmmmmmmmmmmmmmmm", "dddddddddddddddddd", "dddddddddddddddddd"], map: { m: KILN$1.m, l: "#F6C2A6", d: KILN$1.d } });
    f([10, 6, 3, 2], t);
    stamp$1(f, { x: 7, y: 15, rows: ["mmmm........mmmm", "mmmm........mmmm", "wwww........wwww", "mmmm........mmmm", "mmmmm......mmmmm", "wwwww......wwwww", "ddddd......ddddd"], map: { m: KILN$1.d, w: WHITE, d: "#6E2C12" } });
    stamp$1(f, { x: 3, y: 7, rows: ["h..h", "hhhh", ".ss.", ".ss.", ".ss.", ".ss.", ".dd."], map: { h: STEEL.h, s: STEEL.s, d: STEEL.d }, cls: "it" });
  },
  medium: (f, t, look) => {
    crabBody(f, { front: -4, cls: "pan" }, look);
    stamp$1(f, { x: 6, y: 0, rows: ["........lll.......", ".......lllll......", ".wwwwgwwwwwwgwwwww", "wwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwww", "wwwwwgwwwwwggwwwww", ".wwwwgwwwwwggwwwww", ".bbbbbbbbbbbbbbbb.", ".eeeeeeeeeeeeeeee."], map: { w: WHITE, l: "#FBFAF6", g: "#D2D1C8", b: "#E4E2DA", e: EDGE$3 } });
    stamp$1(f, { x: 7, y: 15, rows: ["tttttttttttttttt", "ewwwwwttttwwwwwe", "ewwwwwwttwwwwwwe", "ewwkwwwwwwwwkwwe", "ewwwwwwwwwwwwwwe", "ewwkwwwwwwwwkwwe", "eeeeeeeeeeeeeeee"], map: { t, w: WHITE, e: EDGE$3, k: STEEL.d } });
    f([22, 8, 7, 2], "#4A4A48", "pan");
    f([22, 8, 7, 1], "#77777A", "pan");
    f([26, 10, 1, 1], "#4A4A48", "pan");
    f([24, 7, 3, 1], "#F5B731", "egg");
  },
  light: (f, t, look) => {
    crabBody(f, { front: -4 }, look);
    stamp$1(f, { x: 6, y: 4, rows: ["....rrrrrrrrrr....", "..rrrrrrwwrrrrrr..", ".rrrrrrrwwrrrrrrr.", ".rrrrrrrwwrrrrrrr.", ".rrrrrrrwwrrrrrrr.", ".dddddddddddddddd.", ".kkkkkkkkkkkkkkkkr"], map: { r: IRIS$1.m, w: WHITE, d: IRIS$1.d, k: INK$1 } });
    f([7, 15, 2, 7], IRIS$1.m);
    f([21, 15, 2, 7], IRIS$1.m);
    stamp$1(f, { x: 11, y: 15, rows: ["eeeeeeee", "ewwwkwwe", "ewwkkwwe", "ewwwkwwe", "ewwwkwwe", "eeeeeeee"], map: { e: EDGE$3, w: WHITE, k: t } });
    f([25, 0, 1, 10], STEEL.s);
    stamp$1(f, { x: 26, y: 0, rows: ["wkwk", "kwkw", "wkwk", "kwkw"], map: { w: "#F8F6F1", k: INK$1 }, cls: "flag" });
  },
  explore: (f, t, look) => {
    crabBody(f, {}, look);
    stamp$1(f, { x: 5, y: 3, rows: [".kk..............kk.", ".kkk....kkkk....kkk.", "..kkkkkkkwwkkkkkkk..", "..kkkkkkkkkkkkkkkk..", ".gggggggggggggggggg."], map: { k: LAGOON$1.d, w: WHITE, g: AMBER.m } });
    f([8, 10, 14, 1], INK$1);
    f([18, 11, 4, 3], INK$1);
    stamp$1(f, { x: 7, y: 15, rows: ["wwwwwwwwwwwwwwww", "llllllllllllllll", "wwwwwwwwwwwwwwww", "tttttttttttttttt", "tttttttttttttttt", "ttwwwwwwwwwwwwww", "tt.............."], map: { w: WHITE, l: LAGOON$1.m, t } });
    f([27, 5, 1, 9], STEEL.h, "it");
    f([28, 6, 1, 8], STEEL.d, "it");
    f([26, 14, 4, 1], AMBER.m, "it");
  },
  other: everyday,
  mate: (f, _t, look) => {
    crabBody(f, {}, look);
    stamp$1(f, { x: 7, y: 3, rows: [".......ww.......", "......wwww......", "....bbbbbbbb....", "..bbbbbbbbbbbb..", ".bbbbbbbbbbbbbb.", ".bbbbbbbbbbbbbb.", "rrrrrrrrrrrrrrrr"], map: { w: WHITE, b: "#3E8E7E", r: "#2E6B5F" } });
    stamp$1(f, { x: 7, y: 15, rows: ["bbbbbbbbbbbbbbbb", "rrrrrrrrrrrrrrrr", "..bb............", "..rr............", "..ww............"], map: { b: "#3E8E7E", r: "#2E6B5F", w: WHITE } });
  }
};
const FACES$1 = {
  sleeping: [[9, 13, 2, 1], [19, 13, 2, 1]],
  working: undefined,
  happy: [[9, 12, 2, 1], [8, 13, 1, 1], [11, 13, 1, 1], [19, 12, 2, 1], [18, 13, 1, 1], [21, 13, 1, 1]],
  worried: [[9, 13, 2, 2], [19, 13, 2, 2]]
};
const SWEAT = TIDE$2.m;
const CRAB_SCALE = 1.1;
const outfitOf = (costume) => COSTUMES[costume] ?? WORK_COSTUMES[costume] ?? everyday;
const ACCENT = { fable: LAGOON$1.d, heavy: AMBER.m, careful: AMBER.m, medium: "#D8433B", light: IRIS$1.d, explore: "#D8433B", other: AMBER.m };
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
  const worn = { ...opts.look ?? lookAt(0), face: opts.mood && FACES$1[opts.mood] };
  outfitOf(key)(f, opts.accent ?? ACCENT[key] ?? WORK_COLOR[key] ?? KILN$1.m, worn);
  if (opts.mood === "worried") {
    f([13, 10, 1, 1], SWEAT);
    f([12, 11, 2, 2], SWEAT);
  }
  return key;
}
function crabRects(opts) {
  const rects = [];
  paint(opts, (box, c, cls = "bd") => void rects.push([...box, c, cls]));
  return rects;
}
const crab$3 = (x, y, opts) => {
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
  return `<g transform="translate(${x},${y}) scale(${opts.scale ?? CRAB_SCALE})" opacity="${opts.isDim ? 0.45 : 1}" shape-rendering="crispEdges"><g class="c-${key}${walk}">${body}${group("la")}${group("lb")}</g></g>`;
};

const FONT = "-apple-system,BlinkMacSystemFont,'SF Pro Text',Inter,system-ui,sans-serif";
const ink$2 = (light, dark) => [`rgba(0,0,0,${light})`, `rgba(255,255,255,${dark})`];
const HI = ink$2(0.9, 0.92);
const MID = ink$2(0.68, 0.72);
const LO = ink$2(0.56, 0.52);
const TRACK = ink$2(0.08, 0.1);
const NEUTRALS = {
  t: HI,
  s: MID,
  m: LO,
  k: TRACK,
  card: ink$2(0.04, 0.05),
  chip: ink$2(0.04, 0.05)
};
const STROKES = {
  ln: ink$2(0.14, 0.14),
  "i-m": LO,
  "i-s": MID,
  rk: TRACK
};
const HEX_RADIX$1 = 16;
const TINT = ["0.1", "0.16"];
const LINE = ["0.32", "0.36"];
const alphaOf$1 = (hex, alpha) => `rgba(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), HEX_RADIX$1)).join(",")},${alpha})`;
const role = (light, dark) => ({
  fg: [light, dark],
  tint: [alphaOf$1(light, TINT[0]), alphaOf$1(dark, TINT[1])],
  line: [alphaOf$1(light, LINE[0]), alphaOf$1(dark, LINE[1])]
});
const ROLES$1 = {
  read: role("#23629C", "#7FB6E8"),
  edit: role("#9C4423", "#E58A5F"),
  plan: role("#A2317B", "#E07BC0"),
  run: role("#6243C4", "#B19CF3"),
  search: role("#10696E", "#5CC8C2"),
  ok: role("#1F6C42", "#6FC593"),
  warn: role("#7F5800", "#E9B949"),
  danger: role("#B32336", "#F2727F")
};
const rulesOf = (side) => {
  const fills = Object.entries(NEUTRALS).map(([cls, pair]) => `.${cls}{fill:${pair[side]}}`);
  const strokes = Object.entries(STROKES).map(([cls, pair]) => `.${cls}{stroke:${pair[side]}}`);
  const roles = Object.entries(ROLES$1).map(([role, c]) => `.f-${role}{fill:${c.fg[side]}}.b-${role}{fill:${c.tint[side]}}.l-${role}{stroke:${c.line[side]}}.i-${role}{stroke:${c.fg[side]}}`);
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

const HOME_LOOK = lookAt(0);
const SNOOZE$1 = { x1: 27, y1: 6, x2: 30, y2: 2.6, size1: 4.8, size2: 3.5, min1: 9, min2: 7 };
const snoozeSvg = (x, y, scale) => {
  const big = Math.max(SNOOZE$1.min1, SNOOZE$1.size1 * scale);
  const small = Math.max(SNOOZE$1.min2, SNOOZE$1.size2 * scale);
  const z = (zx, zy, size) => `<text class="m" x="${x + zx * scale}" y="${y + zy * scale}" font-family="${FONT}" font-size="${size}" font-weight="700">z</text>`;
  return z(SNOOZE$1.x1, SNOOZE$1.y1, big) + z(SNOOZE$1.x2, SNOOZE$1.y2, small);
};
const homeCrab = (x, y, opts) => {
  const { mood } = opts.home;
  const body = crab$3(x, y, { ...restingDress(opts.home.kind), mood, scale: opts.scale });
  return mood === "sleeping" ? body + snoozeSvg(x, y, opts.scale) : body;
};
const FACES = { sleeping: "(-_-) zz", working: "(•_•)", happy: "(^_^)", worried: "(°_°;)" };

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

const HOUR = 3600000;
const DAY = 24 * HOUR;
const FIVE_HOUR = "five_hour";
const SEVEN_DAY = "seven_day";
const SPAN_MS = { [FIVE_HOUR]: 5 * HOUR, [SEVEN_DAY]: 7 * DAY };
const MIN_ELAPSED = 0.05;
const MIN_PERCENT = 3;
const FULL$2 = 100;
const TWO_DIGITS = 2;
function runwayOf(limit, now) {
  const span = SPAN_MS[limit.kind];
  if (span === undefined)
    return null;
  const reset = limit.resetsAt === undefined ? Number.NaN : Date.parse(limit.resetsAt);
  if (Number.isNaN(reset))
    return { kind: limit.kind, percent: limit.percentUsed, resetsAt: null, endsAt: null };
  const base = { kind: limit.kind, percent: limit.percentUsed, resetsAt: reset };
  if (limit.percentUsed >= FULL$2)
    return { ...base, endsAt: now };
  const elapsed = now - (reset - span);
  if (elapsed < span * MIN_ELAPSED || limit.percentUsed < MIN_PERCENT)
    return { ...base, endsAt: null };
  const endsAt = now + elapsed * (FULL$2 - limit.percentUsed) / limit.percentUsed;
  return endsAt < reset ? { ...base, endsAt } : { ...base, endsAt: null, isLasting: true };
}
function whenText(at, now) {
  const moment = new Date(at);
  const clock = `${String(moment.getHours()).padStart(TWO_DIGITS, "0")}:${String(moment.getMinutes()).padStart(TWO_DIGITS, "0")}`;
  const isToday = moment.toDateString() === new Date(now).toDateString();
  return isToday ? clock : `${t().stripDays[moment.getDay()] ?? ""} ${clock}`.trim();
}

function planWords(steps) {
  if (steps.length === 0)
    return null;
  const live = steps.findIndex((step) => step.status === "in_progress");
  const index = live === -1 ? steps.findIndex((step) => step.status !== "completed") : live;
  const current = steps[index];
  if (current === undefined)
    return { at: t().stripPlanDone(steps.length), subject: "" };
  return { at: t().stripPlanAt(index + 1, steps.length), subject: current.subject };
}

const worked = new Map;
function withCrew(steps, crew) {
  const current = steps.find((step) => step.status === "in_progress");
  for (const subject of worked.keys())
    if (!steps.some((step) => step.subject === subject))
      worked.delete(subject);
  for (const a of crew) {
    const subject = a.planStep?.subject ?? current?.subject;
    if (a.isMain === true || subject === undefined)
      continue;
    const seen = worked.get(subject) ?? new Map;
    seen.set(a.id, { name: lookOf$2(a).name, shell: lookOf$2(a).shell });
    worked.set(subject, seen);
  }
  return steps.map((step) => ({ ...step, crew: [...worked.get(step.subject)?.values() ?? []] }));
}
const WALK_MS = 3600;
const stood = { x: Number.NaN, from: Number.NaN, at: 0 };
function walkFrom(x, now) {
  if (!Number.isNaN(stood.x) && x !== stood.x) {
    stood.from = stood.x;
    stood.at = now;
  }
  stood.x = x;
  return now - stood.at < WALK_MS ? stood.from : undefined;
}
const TICK_MS = 2500;
const ticks = new Map;
function tickedOf(steps, now) {
  for (const step of steps) {
    const seen = ticks.get(step.subject);
    if (step.status !== "completed")
      ticks.set(step.subject, 0);
    else if (seen === 0)
      ticks.set(step.subject, now);
    else if (seen === undefined)
      ticks.set(step.subject, -1);
  }
  return steps.flatMap((step, i) => {
    const at = ticks.get(step.subject) ?? -1;
    return step.status === "completed" && at > 0 && now - at < TICK_MS ? [i] : [];
  });
}
const ARRIVE_MS$1 = 2000;
const LEAVE_MS = 2600;
function helpersOf$2(agents, now) {
  return agents.flatMap((run) => {
    if (run.isMain === true)
      return [];
    if (isOpen(run))
      return [{ run, motion: now - run.startedAt < ARRIVE_MS$1 ? "arrive" : "" }];
    return run.endedAt !== undefined && now - run.endedAt < LEAVE_MS ? [{ run, motion: "leave" }] : [];
  });
}

const THOUGHT = {
  other: [7, 12, 17].map((cx, i) => `<circle class="s d${i + 1}" cx="${cx}" cy="7.5" r="1.6"/>`).join(""),
  read: `<rect class="i-read" x="7" y="2.5" width="10" height="10" rx="1.5" fill="none" stroke-width="1.2"/>${[5, 7.5, 10].map((y, i) => `<rect class="f-read ty${i + 1}" x="9.5" y="${y}" width="5" height="1"/>`).join("")}`,
  edit: [5.5, 10.25, 15].map((x, i) => `<rect class="f-edit ty${i + 1}" x="${x}" y="5.5" width="3.5" height="4" rx=".8"/>`).join(""),
  run: '<polyline class="i-run" points="6.5,4.5 10,7.5 6.5,10.5" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><rect class="f-run car" x="12.5" y="9" width="5.5" height="1.6"/>',
  agent: [6, 11, 16].map((x, i) => `<rect class="f-plan d${i + 1}" x="${x}" y="6" width="3" height="3"/>`).join("")
};
const HAPPY$1 = '<path class="i-ok chk" d="M7.5 7.8l3 3 6-6.2" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
const WORRIED = '<rect class="f-warn live" x="11" y="3" width="2" height="6" rx="1"/><rect class="f-warn live" x="11" y="10.4" width="2" height="2" rx="1"/>';
const BUBBLE = { x: -19, y: -45, w: 24, h: 15 };
const bubble = (inner) => `<g transform="translate(${BUBBLE.x},${BUBBLE.y})"><rect class="card ln" x=".5" y=".5" width="${BUBBLE.w - 1}" height="${BUBBLE.h - 1}" rx="7" stroke-width="1"/><circle class="card ln" cx="21" cy="17.5" r="1.8" stroke-width="1"/><circle class="card ln" cx="24.5" cy="21" r="1.1" stroke-width="1"/>${inner}</g>`;

const stroke = (cls, d, width = 1.3) => `<path class="${cls}" d="${d}" fill="none" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const MORE = {
  search: `<g class="swp"><circle class="i-read" cx="10.5" cy="6.8" r="3.2" fill="none" stroke-width="1.4"/>${stroke("i-read", "M12.9 9.2l2.6 2.6", 1.6)}</g>`,
  test: [4.5, 9.5, 14.5].map((x, i) => stroke(`i-ok ty${i + 1}`, `M${x} 7.6l1.6 1.6 3-3.4`, 1.5)).join(""),
  save: '<path class="f-warn dropin" d="M9 2.8h6v9.6l-3-2.4-3 2.4z"/>',
  web: `<circle class="i-read" cx="12" cy="7.5" r="4.6" fill="none" stroke-width="1.2"/>${stroke("i-read", "M7.4 7.5h9.2", 1)}<ellipse class="i-read spin" cx="12" cy="7.5" rx="2.2" ry="4.6" fill="none" stroke-width="1"/>`,
  message: `${stroke("i-plan trail", "M3.2 6h2M2.6 9h2.6", 1)}<g class="fly"><rect class="i-plan" x="7" y="4" width="10" height="7" rx="1" fill="none" stroke-width="1.2"/>${stroke("i-plan", "M7.5 4.6l4.5 3.6 4.5-3.6", 1.2)}</g>`,
  wait: `<circle class="i-m" cx="12" cy="7.5" r="4.6" fill="none" stroke-width="1.2"/>${stroke("i-m hand", "M12 7.5V4.4")}`
};
const thoughtOf = (kind) => kind === "read" || kind === "edit" || kind === "run" || kind === "agent" || kind === "other" ? THOUGHT[kind] : MORE[kind];
const ROW_CSS = `<style>
.swp{animation:swp 1.8s steps(9,end) infinite}@keyframes swp{0%,100%{transform:translateX(-2.5px)}50%{transform:translateX(3px)}}
.dropin{animation:dropin 1.8s steps(6,end) infinite}@keyframes dropin{0%{transform:translateY(-5px);opacity:0}35%,100%{transform:translateY(0);opacity:1}}
.spin{transform-box:fill-box;transform-origin:center;animation:spin 2.2s steps(11,end) infinite}@keyframes spin{50%{transform:scaleX(.15)}}
.fly{animation:fly 1.8s steps(4,end) infinite}@keyframes fly{0%{transform:translateX(-3px);opacity:0}20%{opacity:1}70%{transform:translateX(2px);opacity:1}100%{transform:translateX(8px);opacity:0}}
.trail{animation:trail 1.8s steps(4,end) infinite}@keyframes trail{0%,55%{opacity:0}75%{opacity:.9}100%{opacity:0}}
.hand{transform-box:fill-box;transform-origin:50% 100%;animation:hand 4s steps(12) infinite}@keyframes hand{to{transform:rotate(360deg)}}
.mv-read,.mv-web{animation:hops 3.4s steps(4,end) infinite}.mv-search{animation:hops 1.7s steps(2,end) infinite}
.mv-edit,.mv-run,.mv-test,.mv-save{animation:hops 1.3s steps(2,end) infinite}.mv-agent,.mv-other{animation:hops 4.2s steps(5,end) infinite}
@keyframes hops{0%,100%{transform:translate(0,0)}12%{transform:translate(2.5px,-5px)}25%{transform:translate(5px,0)}37%{transform:translate(7.5px,-5px)}50%{transform:translate(10px,0)}62%{transform:translate(7.5px,-5px)}75%{transform:translate(5px,0)}87%{transform:translate(2.5px,-5px)}}
.mv-message{animation:nod 2s steps(3,end) infinite}@keyframes nod{0%,30%,100%{transform:translateY(0)}12%{transform:translateY(-5px)}}
.wig{transform-box:fill-box;transform-origin:50% 100%}.who:hover .wig{animation:wig .45s ease-in-out 2}
@keyframes wig{25%{transform:rotate(-7deg)}75%{transform:rotate(7deg)}}
.born{transform-box:fill-box;transform-origin:50% 100%;animation:born .5s cubic-bezier(.3,1.5,.5,1) both}
@keyframes born{from{transform:scale(0);opacity:0}}
.hop{animation:hop .5s ease-out both}@keyframes hop{40%{transform:translateY(-5px)}}
.once,.once *{animation-iteration-count:2!important}
</style>`;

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
const ROUND$3 = 0.22;
const num = (value) => String(Math.round(value * 100) / 100);
function rectsOf(grid, o, mark, index) {
  return grid.flatMap((row, r) => [...row].map((c, col) => c === mark ? `<rect x="${num(o.x + col * o.pitch)}" y="${num(o.y + r * o.pitch)}" width="${o.cell}" height="${o.cell}" rx="${num(o.cell * ROUND$3)}"${o.cellAttrs?.({ row: r, col, index, isTone: mark === "o" }) ?? ""}/>` : "")).join("");
}
function cells$1(grid, o, index = 0) {
  const main = `<g class="${o.className}">${rectsOf(grid, o, "X", index)}</g>`;
  const tone = o.toneClass === undefined ? "" : rectsOf(grid, o, "o", index);
  return tone === "" ? main : `<g class="${o.toneClass}">${tone}</g>${main}`;
}
function pixelGrid(grid, o) {
  const size = sizeOf$1(grid, o.pitch, o.cell);
  return cells$1(grid, { ...o, x: o.x + (o.box - size.width) / 2, y: o.y + (o.box - size.height) / 2 });
}
const sizeOf$1 = (grid, pitch, cell) => ({
  width: Math.max(...grid.map((row) => row.length)) * pitch - (pitch - cell),
  height: grid.length * pitch - (pitch - cell)
});
function pixelGlyph(name, o) {
  return pixelGrid(PIXEL_GLYPHS[name] ?? FALLBACK, o);
}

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
  return `${own.done}/${own.total}${active && isWorking$1(a) ? " · " + active.title : ""}`;
};
const UNNAMED = ["", "inherit"];
const hasModelName = (a) => !UNNAMED.includes(a.model ?? "");
const modelLine = (a) => {
  const round = a.round > 1 ? `${t().round} ${a.round}` : "";
  const model = hasModelName(a) ? modelName(a.model) : "";
  return [model, effortWord(a.effort), round].filter(Boolean).join(" · ");
};
const crabSvg = (opts) => paneSvg(CRAB$2.w, CRAB$2.h, crab$3(1, 0, opts));
const CARD_CRAB = { w: 30, h: 28, scale: 0.92 };
const cardCrabSvg = (opts) => paneSvg(CARD_CRAB.w, CARD_CRAB.h, crab$3(1, 0, { ...opts, scale: CARD_CRAB.scale }));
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
  const [model = "", effort] = (TIER_MODEL[plannedTierOf(p.tier)] ?? "").split(" · ");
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

const HISTORY_MAX = 150;
const READ = ["Read", "Grep", "Glob", "LS", "WebFetch", "WebSearch", "NotebookRead"];
const EDIT = ["Edit", "Write", "MultiEdit", "NotebookEdit"];
const RUN$1 = ["Bash", "BashOutput", "KillShell", "Monitor"];
const AGENT = ["Agent", "Task", "SendMessage"];
const kindOf = (tool) => {
  if (READ.includes(tool))
    return "read";
  if (EDIT.includes(tool))
    return "edit";
  if (RUN$1.includes(tool))
    return "run";
  return AGENT.includes(tool) ? "agent" : "other";
};
const KIND_GLYPH = { read: "◇", edit: "✎", run: "❯", agent: "◆", other: "•" };
const pathOf$1 = (call) => {
  const value = call.file_path ?? call.notebook_path;
  return typeof value === "string" && isRootedPath(value) ? value : undefined;
};
const openEvent = (a, facts) => {
  const tool = String(facts.call.tool ?? "");
  const owed = a.reason !== undefined && a.reason.left > 0 ? a.reason : undefined;
  const event = { id: facts.id, tool: toolName(tool), target: toolTarget(facts.call), plain: plainCall(tool, facts.call, plainLang()), why: purposeOf(facts.call) || undefined, because: owed?.text, path: pathOf$1(facts.call), at: facts.at };
  return { ...a, reason: owed ? { ...owed, left: owed.left - 1 } : a.reason, history: [...a.history ?? [], event].slice(-HISTORY_MAX) };
};
const withReason = (a, step) => {
  const text = reasonOf(step.answer);
  if (text === "" || step.calls === 0)
    return a.reason ? { ...a, reason: undefined } : a;
  const list = a.history ?? [];
  const opened = list.filter((e) => e.at >= step.sentAt).slice(-step.calls);
  const history = list.map((e) => opened.includes(e) ? { ...e, because: text } : e);
  return { ...a, history, reason: { text, left: step.calls - opened.length } };
};
const closeEvent = (a, facts) => {
  const list = a.history ?? [];
  const name = toolName(facts.tool);
  const isOpen = (e) => e.endAt === undefined && (facts.id ? e.id === facts.id : e.tool === name);
  const index = list.map(isOpen).lastIndexOf(true);
  if (index < 0)
    return a;
  const closed = list.map((e, i) => i === index ? { ...e, endAt: facts.at, isError: facts.isError } : e);
  return { ...a, history: closed };
};

const SECOND$1 = 1000;
const PATH = /^[~.]?\//;
const agoOf = (ms) => ms < SECOND$1 ? t().now : t().ago(roughSpan(ms));
const AT_REST = { done: "done", failed: "failed", stopped: "failed", ended: "ended", silent: "quiet", waiting: "waiting" };
const stateOf$1 = (a, last) => {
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
  const state = stateOf$1(a, last);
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
  return { state, kind, verb, tool: last.tool, target, isPath: PATH.test(target), span };
}

const CARD = { task: 2, doing: 1 };
const isLeaving = (h) => h.motion === "leave";
function minutesText(ms) {
  const minutes = Math.max(1, Math.floor(ms / 60000));
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${t().hours(hours)} ${t().minutes(minutes % 60)}` : t().minutes(minutes);
}
const TENTHS = 10;
const roughCost = (usd) => {
  const rounded = Math.round(usd * TENTHS) / TENTHS;
  return usd > 0 && rounded === 0 ? `<${fmtCost(1 / TENTHS)}` : fmtCost(rounded);
};
const restOf = (run, now) => {
  const crew = crewStateOf(run);
  if (crew.kind === "waiting")
    return waitWord(crew);
  return stuckOf(run, now)?.reason;
};
function linesOf$1(h, now) {
  const { run } = h;
  const words = outsideWords(run, t());
  const card = t().stripCard;
  const spec = words === undefined ? [hasModelName(run) ? modelName(run.model) : "", run.effort === undefined ? "" : effortWord(run.effort)] : [words.spec];
  const head = [lookOf$2(run).name, ...spec].filter(Boolean).join(" · ");
  const ends = { stopped: card.stopped, failed: card.failed, ended: card.gone };
  const leaving = ends[kindOf$4(run)] ?? card.ended;
  const doing = isLeaving(h) ? leaving : words?.state ?? restOf(run, now) ?? t().rowDoing[run.lastKind ?? "other"];
  const job = words === undefined ? jobWord(run) : "";
  return [
    { text: head, isBold: true },
    ...job === "" ? [] : [{ text: job }],
    ...words === undefined ? [] : [{ label: card.where, text: words.place }],
    { label: card.task, text: run.outside?.task ?? run.description, max: job === "" && words === undefined ? CARD.task : 1 },
    { label: card.doing, text: doing, max: CARD.doing },
    { label: card.time, text: minutesText((run.endedAt ?? now) - run.startedAt) },
    ...isPriced(run.model) ? [{ label: card.cost, text: roughCost(run.costUsd) }] : []
  ];
}

const WORKING_MS = 10 * 60000;
const CRAB$1 = ["X.....X", "XX...XX", ".XXXXX.", "XXXXXXX", ".X.X.X."];
const PIXEL = { pitch: 1.9, cell: 1.6 };
const isText = (v) => typeof v === "string" && v.trim() !== "";
const mateFrom = (one) => {
  const m = one;
  if (!isText(m?.name) || typeof m.at !== "number")
    return [];
  return [{ name: m.name, at: m.at, ...isText(m.branch) ? { branch: m.branch } : {} }];
};
const lastFrom = (value) => {
  const l = value;
  if (!isText(l?.name) || !isText(l.text))
    return null;
  return { name: l.name, text: oneLine$1(l.text), isAgent: l.isAgent === true };
};
const oneLine$1 = (s) => s.replace(/\s+/g, " ").trim();
const mineFrom = (recent) => {
  const newest = Array.isArray(recent) ? recent.at(-1) : undefined;
  if (newest?.isMine !== true || !isText(newest.text) || typeof newest.ts !== "number")
    return null;
  return { text: oneLine$1(newest.text), ts: newest.ts };
};
function teamFrom(value) {
  const v = value;
  const [first, ...rest] = Array.isArray(v?.mates) ? v.mates.flatMap(mateFrom) : [];
  if (first === undefined || !isText(v?.roomId))
    return null;
  return { roomId: v.roomId, mates: [first, ...rest], unread: typeof v?.unread === "number" ? v.unread : 0, last: lastFrom(v?.last), mine: mineFrom(v?.recent) };
}
const isWorking = (at, now) => now - at < WORKING_MS;
function talkOf(team, now) {
  const [mate] = team.mates;
  const mine = team.mine !== null && isWorking(team.mine.ts, now) ? team.mine.text : null;
  const said = mine === null && team.unread > 0 ? team.last : null;
  return { name: mate.name, isWorking: isWorking(mate.at, now), said, mine };
}

Math.max(...CRAB$1.map((row) => row.length)) * PIXEL.pitch;

const REST_LOOPS = 3;
const ONCE = `
.arr{animation:arr .7s cubic-bezier(.2,.8,.2,1) both}@keyframes arr{from{transform:translateY(9px);opacity:0}}
.lv{animation:lv .9s cubic-bezier(.4,0,1,1) .6s both}@keyframes lv{to{transform:translateY(8px);opacity:0}}
.tk{stroke-dasharray:8;animation:tk .6s cubic-bezier(.2,.8,.2,1) .2s both}@keyframes tk{from{stroke-dashoffset:8}}
`;
const SCENE_CSS = `<style>${ONCE}
.br{animation:br 2.8s steps(14,end) infinite}.sl{animation:br 4.6s ease-in-out ${REST_LOOPS}}
@keyframes br{50%{transform:translateY(-1.5px)}}
.lift{transition:transform .2s cubic-bezier(.2,.8,.2,1)}.who:hover .lift{transform:translateY(-4px)}
.now{transform-box:fill-box;transform-origin:center;animation:now 1.8s steps(9,end) infinite}
@keyframes now{50%{transform:scale(1.35);opacity:.5}}
.d1,.d2,.d3{animation:dot 1.6s steps(5,end) infinite}.d2{animation-delay:.192s}.d3{animation-delay:.384s}
@keyframes dot{0%,60%,100%{transform:translateY(0);opacity:.6}30%{transform:translateY(-2.5px);opacity:1}}
.car{animation:car 1.1s steps(1) infinite}@keyframes car{50%{opacity:0}}
.ty1{animation:ty1 2s steps(1) infinite}.ty2{animation:ty2 2s steps(1) infinite}.ty3{animation:ty3 2s steps(1) infinite}
@keyframes ty1{0%,92%{opacity:1}93%,100%{opacity:0}}
@keyframes ty2{0%,24%{opacity:0}25%,92%{opacity:1}93%,100%{opacity:0}}
@keyframes ty3{0%,49%{opacity:0}50%,92%{opacity:1}93%,100%{opacity:0}}
.chk{stroke-dasharray:14;animation:chk .7s cubic-bezier(.2,.8,.2,1) both}@keyframes chk{from{stroke-dashoffset:14}}
.zz{animation:zz 3.4s ease-in ${REST_LOOPS} both}.zz2{animation-delay:-1.7s}
@keyframes zz{0%{transform:translate(0,2px);opacity:0}25%{opacity:.9}100%{transform:translate(5px,-8px);opacity:0}}
</style>`;

const EDGE$2 = 36;
const SUBJECT_LINES = 3;
const isDone$1 = (step) => step.status === "completed";
function stateOf(step, i, lay) {
  const card = t().stripCard;
  if (isDone$1(step))
    return { text: card.done, tone: "f-ok" };
  return i === lay.standIndex && step.status === "in_progress" ? { text: card.now, tone: "f-run" } : { text: card.next };
}
function stoneLines(step, i, lay) {
  const state = stateOf(step, i, lay);
  const names = (step.crew ?? []).map((a) => a.name);
  const isWorked = isDone$1(step) || state.tone === "f-run";
  const by = names.length > 0 ? names.join(", ") : isWorked ? "Claude" : "";
  return [
    { text: `${t().stripPlanAt(i + 1, lay.at.length)} · ${state.text}`, isBold: true, ...state.tone === undefined ? {} : { tone: state.tone } },
    { text: step.subject, max: SUBJECT_LINES },
    ...by === "" ? [] : [{ label: t().stripCard.by, text: by, max: 2 }]
  ];
}

const PAD = 14;
const GRID$2 = { w: 30, feet: 26 };
const LEAD_SCALE = 1.3;
const standIndexOf = (steps) => {
  const current = steps.findIndex((step) => step.status === "in_progress");
  if (current >= 0)
    return current;
  const next = steps.findIndex((step) => !isDone$1(step));
  return next >= 0 ? next : steps.length - 1;
};
function layoutOf$1(spec) {
  const x0 = PAD + EDGE$2;
  const x1 = Math.max(x0, spec.width - PAD - EDGE$2);
  const last = spec.steps.length - 1;
  const at = spec.steps.map((_, i) => last <= 0 ? (x0 + x1) / 2 : x0 + (x1 - x0) * i / last);
  const standIndex = standIndexOf(spec.steps);
  return { x0, x1, at, stand: Math.round(at[standIndex] ?? (x0 + x1) / 2), standIndex };
}
const SNOOZE = [
  { x: 34, y: -31, size: 9 },
  { x: 39, y: -37, size: 7 }
].map((z) => `<text class="m" x="${z.x}" y="${z.y}" font-size="${z.size}" font-weight="700" font-family="sans-serif">z</text>`).join("");
const still = (inner) => inner.replace(/ (d[123]|live|chk)(?=")/g, "");
const RESTING = { sleeping: SNOOZE, working: bubble(still(THOUGHT.other)), happy: bubble(still(HAPPY$1)), worried: bubble(still(WORRIED)) };
function leadDress(spec) {
  const main = spec.crew.find((a) => a.isMain === true);
  return main === undefined ? { ...restingDress(spec.home), mood: spec.mood } : { ...dressOf(main), look: lookOf$2(main) };
}
function leadOf$1(spec, isWalkingIn) {
  const main = spec.crew.find((a) => a.isMain === true);
  if (main === undefined) {
    const body = crab$3(0, -GRID$2.feet * LEAD_SCALE, { ...leadDress(spec), isWalking: isWalkingIn, scale: LEAD_SCALE });
    return { body, extra: RESTING[spec.mood], doing: t().stripResting[spec.mood], breath: "sl" };
  }
  const kind = main.lastKind ?? "other";
  const body = crab$3(0, -GRID$2.feet * LEAD_SCALE, { ...leadDress(spec), isWalking: IS_HANDS_ON[kind] || isWalkingIn, isBusy: true, scale: LEAD_SCALE });
  return { body, extra: bubble(thoughtOf(kind)), doing: t().rowDoing[kind], breath: IS_HANDS_ON[kind] ? "" : "br" };
}
const FULL$1 = 100;
const QUARTER_MS = 15 * 60000;
function paceLines(limits, now) {
  const pace = t().stripPace;
  const nameOf = (run) => run.kind === SEVEN_DAY ? t().stripWeek : t().stripFive;
  const first = limits.flatMap((run) => run.endsAt === null ? [] : [{ run, at: run.endsAt }]).sort((one, two) => one.at - two.at)[0];
  if (first !== undefined) {
    const at = Math.round(first.at / QUARTER_MS) * QUARTER_MS;
    const text = first.run.percent >= FULL$1 ? pace.full(nameOf(first.run)) : pace.ends(nameOf(first.run), whenText(at, now));
    return [{ label: pace.label, text }];
  }
  const lasting = limits.find((run) => run.isLasting === true);
  return lasting === undefined ? [] : [{ label: pace.label, text: pace.lasts(nameOf(lasting)) }];
}
function leadLines(spec, lay, doing) {
  const card = t().stripCard;
  const step = spec.steps[lay.standIndex];
  const pace = spec.lead === undefined ? [] : paceLines(spec.lead.limits ?? [], spec.now ?? 0);
  const planMax = pace.length > 0 ? 1 : 2;
  const plan = step === undefined ? [] : [{ label: t().stripPlan, text: `${t().stripPlanAt(lay.standIndex + 1, spec.steps.length)}: ${step.subject}`, max: planMax }];
  const cost = spec.lead === undefined || spec.lead.cost === null ? [] : [{ label: card.cost, text: roughCost(spec.lead.cost) }];
  const lead = spec.lead === undefined ? [] : [{ label: card.time, text: minutesText(spec.lead.busyMs) }, ...cost, ...pace];
  return [{ text: card.main, isBold: true }, { label: card.doing, text: doing }, ...plan, ...lead];
}
const leadCard = (spec) => leadLines(spec, layoutOf$1(spec), spec.isAsking === true ? t().stripAsks : leadOf$1(spec, false).doing);

const FULL = 100;
const MINUTE_MS$1 = 60000;
const stepsFrom = (value) => Array.isArray(value) ? value.flatMap((one) => {
  const step = one;
  return typeof step?.subject === "string" && typeof step.status === "string" ? [{ subject: step.subject, status: step.status }] : [];
}) : [];
const withPace = (limits, pace) => {
  const told = pace;
  if (typeof told?.window !== "string" || told.fullAt !== null && typeof told.fullAt !== "number")
    return limits;
  const fullAt = told.fullAt;
  const isBeforeReset = (run) => fullAt === null || run.resetsAt === null || fullAt < run.resetsAt;
  return limits.map((run) => run.kind === told.window && run.percent < FULL && isBeforeReset(run) ? { ...run, endsAt: fullAt, isLasting: false } : run);
};
const costOf = (usage) => {
  const usd = usage?.cost?.usd;
  return typeof usd === "number" && Number.isFinite(usd) ? usd : null;
};
async function factsOf$2(io) {
  const usage = await io.usage().catch(() => {
    return;
  });
  const now = await io.now();
  const all = await io.agents();
  return {
    cost: costOf(usage),
    tally: { ...NO_TALLY, ...await io.tally() },
    all,
    crew: all.filter(isWorking$1),
    mood: await io.mood(),
    isAsking: await io.isAsking(),
    steps: stepsFrom(await io.plan().catch(() => {
      return;
    })),
    limits: withPace((usage?.rateLimits ?? []).flatMap((limit) => runwayOf(limit, now) ?? []), await io.pace().catch(() => {
      return;
    })),
    now,
    isHubOn: await io.isHubOn().catch(() => false),
    team: teamFrom(await io.team().catch(() => {
      return;
    }))
  };
}
const busyOf = (tally, now) => tally.busyMs + (tally.turnAt ? Math.max(0, now - tally.turnAt) : 0);
function stripText(facts) {
  const plan = planWords(facts.steps);
  const week = facts.limits.find((run) => run.kind === SEVEN_DAY);
  return [
    plan === null ? "" : `${t().stripPlan}: ${plan.at}`,
    facts.cost === null ? "" : `${t().stripCost} ${fmtCost(facts.cost)}`,
    `${t().stripTokens} ${fmtTokens(facts.tally.tokens)}`,
    `${t().stripTime} ${spanText(busyOf(facts.tally, facts.now))}`,
    week === undefined ? "" : `${t().stripWeek} ${t().stripUsed(Math.round(week.percent))}`
  ].filter(Boolean).join(" · ");
}
async function sayShown(io, roomId) {
  const said = await io.teamShown.read().catch(() => {
    return;
  });
  if ((said?.roomId ?? null) === roomId && said !== undefined)
    return;
  io.teamShown.write(null );
}
async function stripFacts(io) {
  const seen = await factsOf$2(io);
  return { ...seen, steps: withCrew(seen.steps, seen.crew) };
}
const leadOf = (facts, spec) => ({ busyMs: busyOf(facts.tally, spec.now ?? facts.now), cost: facts.cost, limits: facts.limits });
async function sceneSpecOf(io, facts, width) {
  const from = facts.steps.length === 0 ? undefined : walkFrom(layoutOf$1({ width, steps: facts.steps }).stand, facts.now);
  const sky = await skyNow(io, facts.now);
  const talk = facts.team === null ? {} : { talk: talkOf(facts.team, facts.now) };
  const home = homeKind(facts.all);
  const helpers = helpersOf$2(facts.all, facts.now);
  const couriers = helpers.flatMap(({ run }) => run.outside === undefined ? [] : [{ id: run.id, worker: run.outside.worker, ...run.outside.conversationId === undefined ? {} : { conversationId: run.outside.conversationId } }]);
  const live = await io.outside().catch(() => ({ runs: [], root: "", claims: [], hasLog: false }));
  return {
    width,
    crew: facts.crew.filter((a) => a.isMain === true),
    ...home === undefined ? {} : { home },
    mood: facts.mood,
    isAsking: facts.isAsking,
    steps: facts.steps,
    sky,
    ...from === undefined ? {} : { from },
    ...talk,
    helpers,
    outside: { ...joinLive(live.runs, { claims: live.claims, couriers, root: live.root }), hasLog: live.hasLog === true },
    ticked: tickedOf(facts.steps, facts.now),
    now: Math.floor(facts.now / MINUTE_MS$1) * MINUTE_MS$1
  };
}
async function sceneFacts(io, width) {
  const facts = await stripFacts(io);
  const spec = await sceneSpecOf(io, facts, width);
  return { ...spec, lead: leadOf(facts, spec) };
}
async function stripOf(io, ui) {
  const facts = await stripFacts(io);
  await sayShown(io, null);
  const { Text } = ui;
  return h(Text, {
    key: "savvy-strip",
    dimColor: true
  }, stripText(facts));
}

const agents$2 = atom({ plugin: "savvy-progress", key: "agents" }, []);
const flow$4 = atom({ plugin: "savvy-progress", key: "flow" }, null);
const job$3 = atom({ plugin: "savvy-progress", key: "job" }, null);
const tasks$3 = atom({ plugin: "savvy-progress", key: "tasks" }, []);
const crab$2 = atom({ plugin: "savvy-progress", key: "crab" }, restingCrab(0));
const DEFAULT_COLS$1 = 100;
const TERM = { dot: 2, buttons: 20, gaps: 6, titleMin: 8, meterMin: 8, meterMax: 40, segMin: 3 };
const CELL = {
  ok: { key: "subtle", glyph: "━" },
  danger: { key: "error", glyph: "━" },
  run: { key: "claude", glyph: "━" },
  wait: { key: null, glyph: "─" }
};
const unitKind = (view, i) => {
  if (i < view.done - view.failed)
    return "ok";
  if (i < view.done)
    return "danger";
  return i < view.done + view.active ? "run" : "wait";
};
const stateInk = (view) => {
  if (!view.isFinished)
    return { color: "claude" };
  return view.failed ? { color: "error" } : { dimColor: true };
};
async function dismiss($) {
  await update($, flow$4, () => null);
  await update($, job$3, (prev) => prev ? { ...prev, isSealed: true, isHidden: true } : prev);
}
function buttons(ui, $, view) {
  const { Button, Text } = ui;
  return [
    view.source === "agents" ? null : h(Text, {
      key: "savvy-agents-count",
      dimColor: true
    }, t().crew(view.crew)),
    h(Button, {
      key: "savvy-agents",
      label: t().pane,
      plain: true,
      onPress: () => showPane($)
    }),
    h(Button, {
      key: "savvy-dismiss",
      label: "✕",
      plain: true,
      role: "dismiss",
      onPress: () => dismiss($)
    })
  ];
}
const termCells = (view, width) => {
  const units = Math.max(1, view.units);
  const per = Math.floor((width - (units - 1)) / units);
  const gap = { key: null, glyph: " " };
  if (view.units > 0 && per >= TERM.segMin) {
    return Array.from({ length: units }, (_, i) => [...i ? [gap] : [], ...Array(per).fill(CELL[unitKind(view, i)] ?? gap)]).flat();
  }
  if (view.units < 1)
    return Array(width).fill(CELL.wait ?? gap);
  return Array.from({ length: width }, (_, i) => CELL[unitKind(view, Math.floor(i * units / width))] ?? gap);
};
function meterText(ui, cells) {
  const { Text } = ui;
  const runs = [];
  for (const cell of cells) {
    const last = runs.at(-1);
    if (last && last.key === cell.key)
      last.text += cell.glyph;
    else
      runs.push({ key: cell.key, text: cell.glyph });
  }
  return h(Text, null, runs.map((run, i) => run.key ? h(Text, {
    key: `m${i}`,
    color: run.key
  }, run.text) : h(Text, {
    key: `m${i}`,
    dimColor: true
  }, run.text)));
}
const termPlan = (view, cols) => {
  const avail = cols - TERM.dot - view.label.length - percentText(view).length - TERM.buttons - TERM.gaps;
  const natural = view.title.length;
  if (avail - natural >= TERM.meterMin)
    return { titleW: natural, meterW: Math.min(TERM.meterMax, avail - natural) };
  const titleW = Math.max(TERM.titleMin, avail - TERM.meterMin);
  const meterW = avail - titleW;
  return meterW >= TERM.meterMin ? { titleW, meterW } : { titleW: Math.max(TERM.titleMin, avail + 1), meterW: 0 };
};
function terminalBand(ui, $, { view, cols, mood }) {
  const { Box, Text } = ui;
  const face = mood ? FACES[mood] : "";
  const plan = termPlan(view, (cols || DEFAULT_COLS$1) - (face ? face.length + 1 : 0));
  return h(Box, {
    key: "savvy-band",
    flexDirection: "row",
    columnGap: 1
  }, h(Box, {
    width: plan.titleW + TERM.dot,
    flexShrink: 0
  }, h(Text, {
    ...stateInk(view)
  }, "● "), h(Text, {
    bold: true,
    wrap: "truncate-end"
  }, view.title)), h(Text, {
    ...stateInk(view)
  }, view.label), plan.meterW > 0 && meterText(ui, termCells(view, plan.meterW)), h(Text, {
    bold: true
  }, percentText(view)), face !== "" && h(Text, {
    dimColor: true
  }, face), buttons(ui, $, view));
}
async function viewOf($) {
  return deriveJob({ flow: await read($, flow$4), agents: await read($, agents$2), job: await read($, job$3), tasks: await read($, tasks$3) });
}
async function bandMood($, isCrabInBand) {
  if (!isCrabInBand)
    return;
  const { mood } = await read($, crab$2);
  return isIdleMood(mood) ? mood : undefined;
}
function onBand(on, opts) {
  onOpen(on);
  on("ui.render", { component: "AbovePrompt" }, async ($, e, next) => {
    if (e.props.hasSurvey)
      return next(e);
    const theirs = await next(e);
    const ui = $.ui.resolve(e);
    const { Box } = ui;
    const isDesktop = e.surface !== "terminal" && "Svg" in ui;
    if (isDesktop) {
      await sayShown(stripIo($), null);
      return theirs;
    }
    const view = await viewOf($);
    const job = view === null ? null : terminalBand(ui, $, { view, cols: e.props.bodyColumns, mood: await bandMood($, opts.isCrabInBand) });
    const strip = await stripOf(stripIo($), ui);
    return h(Box, {
      flexDirection: "column"
    }, job === null ? null : pinned(e, job), pinned(e, strip), theirs);
  });
}

const types$2 = atom({ plugin: "savvy-progress", key: "types" }, BUILTIN_TYPES);
function onDispatch(on) {
  on("agent.offer", async ($, e, next) => {
    const answer = await next(e);
    const type = offered(e);
    if (!(await read($, types$2)).some((known) => known.name === type.name))
      await update($, types$2, (current) => mergeTypes(current, [type]));
    return answer;
  }).catch(($, e, next) => next(e));
}

const crewIndex$1 = atom({ plugin: "savvy-progress", key: "crewIndex" }, []);
const crewRow$1 = atom({ plugin: "savvy-progress", key: "crewRow" }, "");
const isAtWork = (run) => run.kind === undefined ? run.status === "running" : run.kind === "working";
function crewAt(list, rows, newest) {
  const helpers = list.filter((run) => run.isMain !== true);
  const isHere = (run) => run.toolUseId !== undefined && rows.includes(run.toolUseId);
  const atWork = helpers.filter(isAtWork);
  const following = newest === "" ? atWork.filter(isHere) : rows.includes(newest) ? atWork : [];
  return [...following, ...helpers.filter((run) => !isAtWork(run) && isHere(run))];
}
const MOVING_MAX = 4;
const movingOf = (index) => new Set(index.filter(isAtWork).slice(-MOVING_MAX).map((spot) => spot.id));
const WORDS_TAIL = 24;
const wordsOf$2 = (row) => row.slice(KEY_MARK.length);
const isShortWords = (row) => row.startsWith(KEY_MARK) && wordsOf$2(row).length < WORDS_TAIL;
const rowKeyOf = (row) => row.startsWith(KEY_MARK) ? KEY_MARK + wordsOf$2(row).slice(-WORDS_TAIL) : row;
function placesOf(index, newest) {
  const moving = movingOf(index);
  const places = new Map;
  const put = (row, spot, rank) => {
    const key = rowKeyOf(row);
    places.set(key, { row, spots: [...places.get(key)?.spots ?? [], { ...spot, rank, isMoving: moving.has(spot.id) }] });
  };
  index.forEach((spot, rank) => {
    const row = newest === "" ? spot.toolUseId : newest;
    if (isAtWork(spot) && row !== undefined)
      put(row, spot, rank);
  });
  index.forEach((spot, rank) => {
    if (!isAtWork(spot) && spot.toolUseId !== undefined)
      put(spot.toolUseId, spot, rank);
  });
  return places;
}
const placeOf = async ($, key) => (await $.state.get({ plugin: "savvy-progress", key: "crewAt", id: key })).value ?? null;
async function standingAt($, rows) {
  const places = await Promise.all(rows.map((row) => placeOf($, row)));
  return places.flatMap((place) => place?.spots ?? []).sort((a, b) => Number(isAtWork(b)) - Number(isAtWork(a)) || a.rank - b.rank);
}
async function standingAtWords($, row) {
  const place = await placeOf($, rowKeyOf(row));
  return place !== null && isNewestWords(row, place.row) ? place.spots : [];
}
async function sharedAt($, row) {
  const [index, newest] = [await read($, crewIndex$1), await read($, crewRow$1)];
  const moving = movingOf(index);
  return crewAt(index, [isNewestWords(row, newest) ? newest : row], newest).map((spot, rank) => ({ ...spot, rank, isMoving: moving.has(spot.id) }));
}
let placed;
async function setPlace($, key, place) {
  await $.state.set({ plugin: "savvy-progress", key: "crewAt", id: key }, place);
  if (place === null)
    placed?.delete(key);
  else
    placed?.set(key, place);
}
async function syncPlaces($, now, stored) {
  placed ??= new Map([...placesOf(stored.index, stored.newest).keys()].map((key) => [key, undefined]));
  const next = placesOf(now.index, now.newest);
  for (const key of [...placed.keys()])
    if (!next.has(key))
      await setPlace($, key, null);
  for (const [key, place] of next)
    if (!isSame(place, placed.get(key)))
      await setPlace($, key, place);
}

const agents$1 = atom({ plugin: "savvy-progress", key: "agents" }, []);
const crewIndex = atom({ plugin: "savvy-progress", key: "crewIndex" }, []);
const crewRow = atom({ plugin: "savvy-progress", key: "crewRow" }, "");
const crewGone$1 = atom({ plugin: "savvy-progress", key: "crewGone" }, { done: 0, failed: 0, stopped: 0, ended: 0 });
const crewGoneIds = atom({ plugin: "savvy-progress", key: "crewGoneIds" }, []);
const GONE_IDS_MAX = 500;
const CARD_STEPS = 12;
const crewIndexOf = (list) => list.filter((run) => run.isMain !== true).map((run) => ({ id: run.id, ...run.toolUseId === undefined ? {} : { toolUseId: run.toolUseId }, status: run.status, kind: kindOf$4(run) }));
const cardRunOf = (run) => {
  const { files: _files, thread: _thread, todos: _todos, ...rest } = run;
  return (run.history?.length ?? 0) > CARD_STEPS ? { ...rest, history: run.history?.slice(-CARD_STEPS) } : rest;
};
function evicted(list) {
  let over = list.length - MAX_RUNS;
  if (over <= 0)
    return { list, gone: [] };
  const gone = list.filter((run) => {
    const isDropped = over > 0 && run.isMain !== true && FINAL.includes(kindOf$4(run));
    if (isDropped)
      over -= 1;
    return isDropped;
  });
  return { list: list.filter((run) => !gone.includes(run)), gone };
}
const tallied = (tally, gone) => gone.reduce((sum, run) => {
  const kind = kindOf$4(run);
  const key = kind === "done" || kind === "failed" || kind === "stopped" ? kind : "ended";
  return { ...sum, [key]: sum[key] + 1 };
}, tally);
const written = new Map;
let isBehind = false;
const isCrewBehind = () => isBehind;
async function syncCard($, run) {
  const card = cardRunOf(run);
  if (!written.has(run.id))
    written.set(run.id, (await $.state.get({ plugin: "savvy-progress", key: "crewCard", id: run.id })).value ?? {});
  if (isSame(card, written.get(run.id)))
    return;
  await $.state.set({ plugin: "savvy-progress", key: "crewCard", id: run.id }, card);
  written.set(run.id, card);
}
const storedPlacement = async ($) => ({ index: await read($, crewIndex), newest: await read($, crewRow) });
async function syncCrew($, list, moves) {
  const { gone } = moves;
  const index = crewIndexOf(list);
  const stored = await storedPlacement($);
  const newest = moves.row ?? stored.newest;
  if (!isSame(index, stored.index))
    await update($, crewIndex, () => index);
  if (newest !== stored.newest)
    await update($, crewRow, () => newest);
  await syncPlaces($, { index, newest }, stored);
  for (const run of list)
    if (run.isMain !== true && (moves.isMoved(run) || !written.has(run.id)))
      await syncCard($, run);
  for (const run of gone) {
    await $.state.set({ plugin: "savvy-progress", key: "crewCard", id: run.id }, null);
    written.delete(run.id);
  }
}
let started = 0;
async function writeNow($, fn, row) {
  const mine = ++started;
  const wasBehind = isBehind;
  isBehind = true;
  const at = await $.clock.now();
  const requests = heldRequests();
  let gone = [];
  let still = new Set;
  const next = await update($, agents$1, (list) => {
    const kept = evicted(withStates(fn(requests.apply(list)), at));
    gone = kept.gone;
    const stored = new Set(list);
    still = new Set(kept.list.filter((run) => stored.has(run)).map((run) => run.id));
    return kept.list;
  });
  requests.drop();
  noteCrew(next);
  if (gone.length > 0) {
    await update($, crewGone$1, (tally) => tallied(tally, gone));
    await update($, crewGoneIds, (ids) => [...ids, ...gone.map((run) => run.agentId ?? run.id)].slice(-GONE_IDS_MAX));
  }
  await syncCrew($, next, { gone, row, isMoved: (run) => wasBehind || !still.has(run.id) });
  isBehind = mine !== started;
  return next;
}
let tail = Promise.resolve();
let queuedCount = 0;
const WRITE_WAIT_MS = 5000;
const settledOrLate = ($, before) => new Promise((resolve) => {
  const timer = $.clock.after(WRITE_WAIT_MS, () => resolve());
  before.then(() => {
    timer.cancel();
    resolve();
  });
});
function queued($, work) {
  queuedCount += 1;
  const turn = settledOrLate($, tail).then(work).finally(() => {
    queuedCount -= 1;
  });
  tail = turn.catch(() => {
    return;
  });
  return turn;
}
function writeAgents($, fn, row) {
  return queued($, () => writeNow($, fn, row));
}
async function requestOut($, who, at) {
  const run = (await crewNow($)).find((a) => a.agentId === who);
  const isQuietlyKept = queuedCount === 0 && run !== undefined && isWorking$1(run) && run.status === "running" && answeredOf(run) === undefined;
  if (isQuietlyKept)
    holdRequest(who, at);
  else
    await writeAgents($, (list) => withRequest(list, who, at));
}
async function moveNow($, row) {
  const stored = await storedPlacement($);
  if (stored.newest === row)
    return;
  await update($, crewRow, () => row);
  await syncPlaces($, { index: stored.index, newest: row }, stored);
}
function moveCrew($, row) {
  return queued($, () => moveNow($, row));
}
async function withoutGone($, roster) {
  const ids = await read($, crewGoneIds);
  if (ids.length === 0)
    return [...roster];
  const gone = new Set(ids);
  return roster.filter((info) => !gone.has(info.id));
}
async function cardsOf$1($, spots) {
  const runs = await Promise.all(spots.map(async (spot) => (await $.state.get({ plugin: "savvy-progress", key: "crewCard", id: spot.id })).value));
  return runs.filter((run) => run !== null && run !== undefined);
}

const runNamed = (list, to) => list.find((a) => a.isMain !== true && (a.agentId === to || a.engineName === to || a.id === to));
async function agentIdOf($, to) {
  const known = runNamed(await crewNow($), to);
  if (known?.agentId !== undefined)
    return known.agentId;
  const roster = await $.agent.list().catch(() => []);
  return roster.find((info) => info.name === to || info.id === to)?.id;
}
async function onAgent($, to, fn) {
  if (typeof to !== "string" || to === "")
    return;
  const id = await agentIdOf($, to);
  if (id === undefined)
    return;
  const at = await $.clock.now();
  await writeAgents($, (list) => patchRun(list, id, (a) => fn(a, at)));
}
const isDone = (result) => result.deny === undefined && result.isError !== true;
const tag = (text, name) => new RegExp(`<${name}>\\s*([^<\\s]+)\\s*</${name}>`).exec(text)?.[1];
function noticeOf(text) {
  if (!text.includes("<task-notification>"))
    return null;
  const status = tag(text, "status");
  if (status === undefined)
    return null;
  const taskId = tag(text, "task-id");
  const toolUseId = tag(text, "tool-use-id");
  return { status, ...taskId === undefined ? {} : { taskId }, ...toolUseId === undefined ? {} : { toolUseId } };
}
const REASON = { completed: "answer", failed: "error", killed: "aborted" };
function byNotice(a, notice, at) {
  const reason = REASON[notice.status];
  const isOpenNow = isInFlight(a, at);
  if (reason === undefined || a.status !== "running" || answeredOf(a) !== undefined)
    return a;
  if (reason !== "aborted" && (isOpenNow || at - lastEventOf(a) < ROSTER_LAG_MS))
    return a;
  return endRun(a, { reason, at });
}
async function noticed($, text) {
  const notice = noticeOf(text);
  if (notice === null)
    return;
  const at = await $.clock.now();
  const isNamed = (a) => notice.taskId !== undefined && a.agentId === notice.taskId || notice.toolUseId !== undefined && a.toolUseId === notice.toolUseId;
  await writeAgents($, (list) => list.map((a) => a.isMain !== true && isNamed(a) ? byNotice(a, notice, at) : a));
}
function onWakes(on) {
  on("tool.call", { tool: "SendMessage" }, async ($, e, next) => {
    const result = await next(e);
    if (isDone(result))
      await onAgent($, e.to, wake);
    return result;
  }).catch(($, e, next) => next(e));
  on("tool.call", { tool: "TaskStop" }, async ($, e, next) => {
    const result = await next(e);
    const call = e;
    if (isDone(result))
      await onAgent($, call.task_id ?? call.shell_id, (a, at) => a.status === "running" ? endRun(a, { reason: "aborted", at }) : a);
    return result;
  }).catch(($, e, next) => next(e));
}

const homeOf = ($) => homeFrom((name) => (name === "HOME" ? $.env.get("HOME") : $.env.get("USERPROFILE")).catch(() => {
  return;
}));
const isWindows$1 = async ($) => await $.env.get("OS").catch(() => {
  return;
}) === "Windows_NT";

const NAME = /^[\w.:-]{1,64}$/;
const KEY = /^\s*(model|model_reasoning_effort)\s*=\s*(?:"([^"\n]*)"|'([^'\n]*)')\s*(?:#.*)?$/;
const TABLE = /^\s*\[/;
const PINNED = /--model=["']?([\w.:-]{1,64})/;
const TITLE_TAIL = /--title="\$2([^"$`\\\n]{0,40})"/;
const PROFILE = /^[\w.-]{1,64}$/;
const KEEP_MS = 5 * 60000;
function topKeys(text) {
  const facts = {};
  for (const line of text.split(`
`)) {
    if (TABLE.test(line))
      break;
    const m = KEY.exec(line);
    const value = m?.[2] ?? m?.[3];
    if (!m || value === undefined || !NAME.test(value))
      continue;
    if (m[1] === "model")
      facts.model ??= value;
    else
      facts.effort ??= value;
  }
  return facts;
}
function scriptFacts(text) {
  const model = PINNED.exec(text)?.[1];
  const tail = TITLE_TAIL.exec(text)?.[1];
  return { ...model ? { model } : {}, ...tail ? { title: tail } : {} };
}
const kept$2 = new Map;
async function factsAt($, path, at, parse) {
  const hit = kept$2.get(path);
  if (hit && at - hit.at < KEEP_MS)
    return hit.facts;
  const facts = await $.fs.read(path).then((text) => parse(String(text)), () => ({}));
  kept$2.set(path, { at, facts });
  return facts;
}
async function codexFacts($, profile, at) {
  const home = await $.env.get("CODEX_HOME") || await homeOf($) && `${await homeOf($)}/.codex`;
  if (!home)
    return {};
  const own = profile && PROFILE.test(profile) ? await factsAt($, `${home}/${profile}.config.toml`, at, topKeys) : {};
  const base = await factsAt($, `${home}/config.toml`, at, topKeys);
  return { model: own.model ?? base.model, effort: own.effort ?? base.effort };
}
async function agyFacts($, script, at) {
  const home = await homeOf($);
  const path = script.startsWith("~/") ? home ? `${home}${script.slice(1)}` : "" : script;
  return isRootedPath(path) ? factsAt($, path, at, scriptFacts) : {};
}
const defined = (facts) => Object.fromEntries(Object.entries(facts).filter(([, v]) => v !== undefined));
async function configOf($, o, at) {
  const from = o.configFrom;
  const read = from?.script ? await agyFacts($, from.script, at) : from ? await codexFacts($, from.profile, at) : {};
  const title = o.title !== undefined && read.title ? `${o.title}${read.title}` : o.title;
  return defined({ model: o.model ?? read.model, effort: o.effort ?? read.effort, title });
}
async function settleOutside($, agentId) {
  try {
    const o = (await crewNow($)).find((a) => a.agentId === agentId)?.outside;
    if (!o?.configFrom || o.isConfigRead)
      return;
    const facts = await configOf($, o, await $.clock.now());
    await writeAgents($, (list) => patchRun(list, agentId, (a) => a.outside ? { ...a, outside: { ...a.outside, ...facts, isConfigRead: true } } : a));
  } catch (error) {
    $.ui.log(`savvy-progress: outside worker's model not read (${String(error)})`, { to: "debug" });
  }
}

const FILES_MAX = 40;
const READS = ["Read", "NotebookRead"];
const EDITS = ["Edit", "Write", "MultiEdit", "NotebookEdit"];
const pathOf = (call) => {
  const value = call.file_path ?? call.notebook_path;
  return typeof value === "string" ? value.trim() : "";
};
const touchFile = (a, facts) => {
  const tool = toolName(String(facts.call.tool ?? ""));
  const isRead = READS.includes(tool);
  const path = pathOf(facts.call);
  if (!path || !isRead && !EDITS.includes(tool))
    return a;
  const list = a.files ?? [];
  const prev = list.find((f) => f.path === path);
  const next = {
    path,
    reads: (prev?.reads ?? 0) + (isRead ? 1 : 0),
    edits: (prev?.edits ?? 0) + (isRead ? 0 : 1),
    at: facts.at
  };
  return { ...a, files: [...list.filter((f) => f.path !== path), next].slice(-FILES_MAX) };
};
const filesShown = (files) => {
  const latest = [...files].sort((x, y) => y.at - x.at);
  return [...latest.filter((f) => f.edits > 0), ...latest.filter((f) => f.edits === 0)];
};
const touchedPaths = (d) => filesShown(d.list.find((a) => a.id === d.panel.selected)?.files ?? []).map((f) => f.path).filter(isRootedPath);

const OPEN_SHOWN_MS = 500;
const opened = (facts) => (a) => outsideCall(heard(openEvent(touchFile(toolActivity(a, facts.call), facts), facts), facts.at), facts);
function trackCall($, who, facts) {
  let opening;
  const timer = $.clock.after(OPEN_SHOWN_MS, () => {
    const isBash = facts.call.tool === "Bash";
    opening = writeAgents($, (list) => patchRun(list, who, opened(facts))).then(() => isBash ? settleOutside($, who) : undefined);
  });
  return async (result) => {
    timer.cancel();
    if (opening)
      await opening;
    const closing = { id: facts.id, tool: String(facts.call.tool), at: await $.clock.now(), isError: result.deny !== undefined || result.isError === true };
    const seen = { call: facts.call, at: closing.at, result: result.result, isClosed: true };
    const isTasks = TASK_TOOLS.includes(closing.tool) && !closing.isError;
    const close = (a) => {
      const done = outsideCall(heard(closeEvent(opening ? a : opened(facts)(a), closing), closing.at), seen);
      return isTasks && who !== MAIN_ID ? ownTasks(done, facts.call, result.result) : done;
    };
    await writeAgents($, (list) => patchRun(list, who, close));
  };
}

const SOL_ORIGINATOR = "codex_exec";
const OWN_ORIGINATORS = new Set(["Codex Desktop", "codex_vscode", "codex-tui", "codex_work_desktop"]);
const HEAD_BYTES = 2048;
const TAIL_BYTES = 65536;
const LINE_MAX = 140;
const KIND_HEAD = 400;
const FIELD_MAX = 2000;
function oneLine(text, max = LINE_MAX) {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > max ? `${line.slice(0, max - 1).trimEnd()}…` : line;
}
function unescaped(body) {
  const cut = body.replace(/\\u?[0-9a-fA-F]{0,3}$|\\$/, "");
  try {
    return JSON.parse(`"${cut}"`);
  } catch {
    return cut.replace(/\\n/g, " ").replace(/\\"/g, '"');
  }
}
const ASKED_MAX = 20000;
const fieldOf = (text, name, max = FIELD_MAX) => {
  const m = new RegExp(`"${name}":"((?:[^"\\\\]|\\\\.){0,${max}})`).exec(text);
  return m?.[1] === undefined ? undefined : unescaped(m[1]);
};
function codexHead(head) {
  const meta = head.slice(head.indexOf('"payload":{'));
  const originator = fieldOf(meta, "originator") ?? "";
  const id = fieldOf(meta, "id") ?? "";
  const isExec = originator === SOL_ORIGINATOR;
  if (id === "" || !isExec && !OWN_ORIGINATORS.has(originator))
    return;
  return { id, cwd: fieldOf(meta, "cwd") ?? "", startedBy: isExec ? "claude" : "owner", isExec };
}
const REQUEST_MARK = /## My request(?: for Codex)?:/;
const taskOf = (text) => {
  const mark = REQUEST_MARK.exec(text);
  const asked = (mark === null ? text : text.slice(mark.index + mark[0].length)).trim();
  return oneLine(asked.split(/\n\s*\n/)[0] ?? asked);
};
function codexFirst(lines) {
  const found = {};
  for (const line of lines.split(`
`)) {
    const head = line.slice(0, KIND_HEAD);
    if (found.model === undefined && head.includes('"type":"turn_context"'))
      found.model = fieldOf(line, "model");
    else if (found.task === undefined && (head.includes('"type":"UserMessage"') || head.includes('"payload":{"type":"user_message"'))) {
      const said = fieldOf(line, head.includes('"type":"UserMessage"') ? "text" : "message", ASKED_MAX);
      if (said !== undefined && said.trim() !== "")
        found.task = taskOf(said);
    }
  }
  return found;
}
const numberIn = (text, name) => Number(new RegExp(`"${name}":(\\d+)`).exec(text)?.[1] ?? 0);
function tokensOf(line) {
  const usage = /"total_token_usage":\{[^}]*\}/.exec(line)?.[0];
  return usage === undefined ? undefined : Math.max(0, numberIn(usage, "input_tokens") - numberIn(usage, "cached_input_tokens")) + numberIn(usage, "output_tokens");
}
function commandOf(line) {
  let row;
  try {
    row = JSON.parse(line);
  } catch {
    return;
  }
  const payload = row.payload ?? {};
  if (typeof payload.input === "string") {
    const m = /\bcmd:\s*"((?:[^"\\]|\\.){0,2000})"/.exec(payload.input);
    return m?.[1] === undefined ? undefined : unescaped(m[1]);
  }
  if (typeof payload.arguments === "string") {
    try {
      const args = JSON.parse(payload.arguments);
      const command = args.cmd ?? args.command;
      return Array.isArray(command) ? String(command.at(-1) ?? "") : typeof command === "string" ? command : undefined;
    } catch {
      return;
    }
  }
  const command = payload.item?.command;
  return Array.isArray(command) ? String(command.at(-1) ?? "") : undefined;
}
const plainWords = (text) => text.replace(/\*\*|__|`+/g, "").replace(/^#+\s*/gm, "");
const saidLine = (text) => text === undefined || text.trim() === "" ? undefined : oneLine(plainWords(text));
const askedLine = (text) => text === undefined || text.trim() === "" ? undefined : taskOf(text);
function codexTail(text, lang, isWhole = false) {
  const tail = { turn: "unknown" };
  const lines = text.split(`
`);
  for (const line of isWhole ? lines : lines.slice(1)) {
    const head = line.slice(0, KIND_HEAD);
    if (head.includes('"payload":{"type":"task_started"')) {
      const at = Date.parse(fieldOf(head, "timestamp") ?? "");
      tail.turn = "started";
      if (Number.isFinite(at))
        tail.turnAt = at;
    } else if (head.includes('"payload":{"type":"task_complete"') || head.includes('"payload":{"type":"turn_aborted"'))
      tail.turn = "ended";
    else if (head.includes('"type":"turn_context"'))
      tail.model = fieldOf(line, "model") ?? tail.model;
    else if (head.includes('"payload":{"type":"token_count"'))
      tail.tokens = tokensOf(line) ?? tail.tokens;
    else if (head.includes('"item":{"type":"AgentMessage"'))
      tail.now = saidLine(fieldOf(line, "text")) ?? tail.now;
    else if (head.includes('"payload":{"type":"agent_message"'))
      tail.now = saidLine(fieldOf(line, "message")) ?? tail.now;
    else if (head.includes('"item":{"type":"UserMessage"'))
      tail.task = askedLine(fieldOf(line, "text", ASKED_MAX)) ?? tail.task;
    else if (/"payload":\{"type":"(custom_tool_call|function_call|local_shell_call)"/.test(head) || head.includes('"item":{"type":"CommandExecution"')) {
      const command = commandOf(line);
      if (command !== undefined && command.trim() !== "")
        tail.now = oneLine(plainCall("Bash", { command }, lang));
    }
  }
  return tail;
}
const CODEX_FRESH_MS = 90000;
const CODEX_QUIET_MAX_MS = 10 * 60000;
function codexState(tail, at) {
  if (tail.turn === "ended")
    return at.wasLive ? "done" : undefined;
  const still = at.now - at.changedAt;
  if (still <= CODEX_FRESH_MS)
    return "working";
  return at.wasLive && still <= CODEX_QUIET_MAX_MS ? "quiet" : undefined;
}
const NEON_SQL = "SELECT conversation_id, title, preview, step_count, last_modified_time, workspace_uris, status, last_user_input_time, not_fully_idle FROM conversation_summaries WHERE status != 'CASCADE_RUN_STATUS_IDLE' OR not_fully_idle OR last_modified_time > datetime('now', '-10 minutes')";
const NEON_AT_WORK = /CASCADE_RUN_STATUS_(RUNNING|BUSY|CANCELING)/;
const isMarked = (value) => value === 1 || value === true || value === "1" || value === "true";
const NO_TIME_BEFORE = Date.UTC(2000, 0, 1);
const timeOf$2 = (value) => {
  const ms = sqliteTime(value);
  return ms > NO_TIME_BEFORE ? ms : Number.NaN;
};
const laterOf = (changed, asked) => Number.isFinite(asked) && !(changed >= asked) ? asked : changed;
const CLAUDE_TITLE = /(?:\s*\(Claude verdi\))+\s*$/;
const NEON_QUIET_MS = 45000;
const NEON_STALE_MS = 30 * 60000;
function sqliteTime(value) {
  const m = /^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d:\d\d)(\.\d+)?(Z|[+-]\d\d:?\d\d)?$/.exec(String(value ?? "").trim());
  if (m === null)
    return Number.NaN;
  const [, day, time, fraction = "", zone = "Z"] = m;
  return Date.parse(`${day}T${time}${fraction.slice(0, 4)}${zone === "+00:00" ? "Z" : zone}`);
}
function foldersOf(value) {
  try {
    const uris = JSON.parse(String(value ?? "") || "[]");
    return (Array.isArray(uris) ? uris : []).flatMap((uri) => typeof uri === "string" && uri.startsWith("file://") ? [decodeURIComponent(uri.slice(7)).replace(/\/$/, "")] : []);
  } catch {
    return [];
  }
}
function neonRows(text) {
  let rows;
  try {
    rows = JSON.parse(text.trim() || "[]");
  } catch {
    return [];
  }
  return (Array.isArray(rows) ? rows : []).flatMap((raw) => {
    const id = typeof raw?.conversation_id === "string" ? raw.conversation_id : "";
    if (raw === null || id === "")
      return [];
    return [{
      id,
      title: String(raw.title ?? ""),
      preview: String(raw.preview ?? ""),
      steps: Number(raw.step_count) || 0,
      changedAt: laterOf(timeOf$2(raw.last_modified_time), timeOf$2(raw.last_user_input_time)),
      askedAt: timeOf$2(raw.last_user_input_time),
      folders: foldersOf(raw.workspace_uris),
      isAtWork: NEON_AT_WORK.test(String(raw.status ?? "")) || isMarked(raw.not_fully_idle)
    }];
  });
}
function neonSeen(rows, first, now) {
  const untimed = new Set;
  const seen = rows.map((row) => {
    if (!row.isAtWork || Number.isFinite(row.changedAt))
      return row;
    untimed.add(row.id);
    const at = first.get(row.id) ?? now;
    first.set(row.id, at);
    return { ...row, changedAt: at, askedAt: at };
  });
  for (const id of [...first.keys()])
    if (!untimed.has(id))
      first.delete(id);
  return seen;
}
const baseName$1 = (path) => path.replace(/[\\/]+$/, "").split(/[\\/]/).at(-1) ?? "";
function neonRun(row, at) {
  const isStale = !Number.isFinite(row.changedAt) || at.now - row.changedAt > NEON_STALE_MS;
  const state = row.isAtWork && !isStale ? at.now - row.changedAt > NEON_QUIET_MS ? "quiet" : "working" : at.wasLive ? "done" : undefined;
  if (state === undefined)
    return;
  const isClaude = CLAUDE_TITLE.test(row.title);
  const title = row.title.replace(CLAUDE_TITLE, "");
  const path = row.folders[0] ?? "";
  return {
    worker: "gemini",
    id: row.id,
    startedBy: isClaude ? "claude" : "owner",
    task: oneLine(title || row.preview),
    now: at.stepWord(row.steps),
    folder: baseName$1(path),
    path,
    startedAt: Number.isFinite(row.askedAt) ? row.askedAt : row.changedAt,
    updatedAt: row.changedAt,
    state,
    steps: row.steps,
    ...title === "" ? {} : { title: oneLine(title, 60) }
  };
}
function codexRun(facts) {
  const { head, first, tail } = facts;
  const model = tail.model ?? first.model;
  return {
    worker: "chatgpt",
    id: head.id,
    startedBy: head.startedBy,
    task: tail.task ?? first.task ?? "",
    now: tail.now ?? "",
    folder: baseName$1(head.cwd),
    path: head.cwd,
    startedAt: facts.startedAt,
    updatedAt: facts.changedAt,
    state: facts.state,
    ...model === undefined ? {} : { model },
    ...tail.tokens === undefined ? {} : { tokens: tail.tokens }
  };
}
function rolloutStart(name) {
  const m = /^rollout-(\d{4}-\d\d-\d\d)T(\d\d)-(\d\d)-(\d\d)/.exec(name);
  return m === null ? Number.NaN : new Date(`${m[1]}T${m[2]}:${m[3]}:${m[4]}`).getTime();
}

const SENTENCES = 1;
const MAX_CHARS = 200;
const ROOTED = /(?<![\p{L}\p{N}_.:/-])(?:~|\.{1,2})?\/(?:[\p{L}\p{N}_.@*{},-]+\/)+[\p{L}\p{N}_.@*{},-]+/gu;
const RELATIVE = /(?<![\p{L}\p{N}_.:/-])(?:[\p{L}\p{N}_.@-]+\/){2,}[\p{L}\p{N}_@-]+\.[\p{L}\p{N}]+/gu;
const fileName = (path) => path.split("/").filter(Boolean).at(-1) ?? path;
const shortenPaths = (text) => text.replace(ROOTED, fileName).replace(RELATIVE, fileName);
const SENTENCE_END = /[.!?…](?=\s|$)/g;
const plainOf$1 = (text) => text.split(`
`).filter((line) => !/^\s*#{1,6}\s/.test(line)).map((line) => line.replace(/^\s*(>\s*|[-*+]\s+|(\*\*|__)?\d+[.)]\s+)/, "").trim()).filter((line) => line !== "" && !/^(```|---|\|)/.test(line)).join(" ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/(\*\*|__|`)/g, "").replace(/\s+/g, " ").trim();
const atWord = (text, max) => {
  if (text.length <= max)
    return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > 0 ? cut.slice(0, space) : cut).replace(/[,;:]$/, "")}…`;
};
function findingOf(answer) {
  const text = shortenPaths(plainOf$1(answer ?? ""));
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

const DIMI_JOB = /^\d{8}-\d{6}-[\w-]+$/;
const DIMI_FILE = "durum.json";
const DIMI_QUIET_MS = 3 * 60000;
const DIMI_GONE_MS = 10 * 60000;
const NAME_MAX = 24;
const MAIN_TYPE = "ana";
const STATES = { calisiyor: "working", tamam: "done", hata: "failed", kesildi: "cut" };
const isRaw = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const wordsOf$1 = (value) => typeof value === "string" ? value : "";
const numberOf = (value) => typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;
const saidOf$1 = (value) => typeof value === "string" && Object.hasOwn(STATES, value) ? STATES[value] : undefined;
const firstSentence = (text) => /^.*?[.!?…](?=\s|$)/.exec(text.trim().split(`
`)[0] ?? "")?.[0] ?? text.trim().split(`
`)[0] ?? "";
function helpersOf$1(value, job) {
  return (Array.isArray(value) ? value : []).flatMap((raw, i) => {
    if (i === 0 || !isRaw(raw) || raw.tip === MAIN_TYPE)
      return [];
    const state = saidOf$1(raw.durum) ?? "working";
    return [{
      id: wordsOf$1(raw.id) || String(i),
      name: oneLine(wordsOf$1(raw.ad), NAME_MAX),
      type: oneLine(wordsOf$1(raw.tip), NAME_MAX),
      task: oneLine(wordsOf$1(raw.aciklama)),
      steps: numberOf(raw.adim),
      state: state === "working" && job !== "working" ? "cut" : state
    }];
  });
}
function dimiRecord(text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return;
  }
  if (!isRaw(raw))
    return;
  const said = saidOf$1(raw.durum);
  const id = wordsOf$1(raw.id);
  const startedAt = numberOf(raw.basladi);
  const updatedAt = numberOf(raw.guncellendi);
  if (said === undefined || id === "" || startedAt === 0 || updatedAt === 0)
    return;
  const path = wordsOf$1(raw.klasor);
  const model = oneLine(wordsOf$1(raw.model), NAME_MAX * 2);
  const used = isRaw(raw.token) ? raw.token : {};
  const tokens = numberOf(used.girdi) + numberOf(used.cikti);
  const result = said === "working" ? "" : findingOf(wordsOf$1(raw.sonuc));
  return {
    worker: "dimi",
    id,
    startedBy: "claude",
    task: oneLine(wordsOf$1(raw.etiket).trim() || firstSentence(wordsOf$1(raw.gorev))),
    now: oneLine(wordsOf$1(raw.son)),
    folder: baseName$1(path),
    path,
    startedAt,
    updatedAt,
    steps: numberOf(raw.adim),
    said,
    source: raw.kaynak === "web" ? "web" : "worker",
    helpers: helpersOf$1(raw.ajanlar, said),
    ...raw.mod === "plan" ? { mode: "plan" } : raw.mod === "acceptEdits" ? { mode: "edit" } : {},
    ...model === "" ? {} : { model },
    ...tokens === 0 ? {} : { tokens },
    ...result === "" ? {} : { result }
  };
}
function dimiRun({ said, ...facts }, now) {
  if (said === "failed" || said === "cut")
    return { ...facts, state: "done", ending: said };
  if (said === "done")
    return { ...facts, state: "done" };
  const still = now - facts.updatedAt;
  if (still > DIMI_GONE_MS)
    return;
  return { ...facts, state: still > DIMI_QUIET_MS ? "quiet" : "working" };
}
function dimiRoot(dir, localAppData) {
  const path = (dir ?? "").trim().replace(/^%LOCALAPPDATA%/i, () => localAppData ?? "");
  return path.replaceAll("\\", "/").replace(/\/+$/, "");
}

const live = atom({ plugin: "savvy-progress", key: "outsideLive" }, { runs: [], root: "" });
const pane = atom({ plugin: "savvy-progress", key: "outsidePane" }, { runs: [], root: "", recent: [] });
const RUN = { timeoutMs: 4000 };
const FIND_EVERY_MS = 60000;
const IDLE_LOOK_MS = 15000;
const EXPECT_MS = 60000;
const SETTLED_LOOK_MS = 60000;
const NEON_EVERY_MS = 4000;
const MIDNIGHT_MS = 60 * 60000;
const DIMI_LOOKED = 20;
const RECENT_MS = 12 * 60 * 60000;
const RECENT_MAX = 5;
const STEPS_EVERY_MS = 30000;
const ROUND$2 = { at: 30000, tokens: 1000 };
const memory = {
  isBusy: false,
  lookedAt: Number.NEGATIVE_INFINITY,
  hasRuns: false,
  expectUntil: Number.NEGATIVE_INFINITY,
  rollouts: new Map,
  resumed: new Set,
  findAt: Number.NEGATIVE_INFINITY,
  neon: { at: Number.NEGATIVE_INFINITY, stamp: "", rows: [] },
  neonFirst: new Map,
  dimi: new Map,
  paneAt: Number.NEGATIVE_INFINITY
};
const pad$1 = (n) => String(n).padStart(2, "0");
const dayDir = (root, at) => {
  const day = new Date(at);
  return `${root}/${day.getFullYear()}/${pad$1(day.getMonth() + 1)}/${pad$1(day.getDate())}`;
};
async function text($, argv) {
  const done = await $.process.run(argv, RUN).catch(() => {
    return;
  });
  return done === undefined || done.exitCode !== 0 ? "" : done.stdout;
}
async function listed($, dir, since) {
  const entries = await $.fs.list(dir).catch(() => []);
  return entries.flatMap((entry) => entry.kind === "file" && entry.name.startsWith("rollout-") && entry.name.endsWith(".jsonl") && entry.mtimeMs >= since ? [{ path: `${dir}/${entry.name}`, name: entry.name, changedAt: entry.mtimeMs }] : []);
}
async function resumed($, root, now) {
  if (now - memory.findAt >= FIND_EVERY_MS) {
    memory.findAt = now;
    const found = await text($, ["find", root, "-name", "rollout-*.jsonl", "-mmin", "-2"]);
    for (const path of found.split(`
`))
      if (path.trim() !== "")
        memory.resumed.add(path.trim());
  }
  const kept = [];
  for (const path of memory.resumed) {
    const stat = await $.fs.stat(path).catch(() => {
      return;
    });
    if (stat === undefined || now - stat.mtimeMs > CODEX_QUIET_MAX_MS)
      memory.resumed.delete(path);
    else
      kept.push({ path, name: path.split("/").at(-1) ?? "", changedAt: stat.mtimeMs });
  }
  return kept;
}
async function codexRuns($, home, at) {
  const root = `${await $.env.get("CODEX_HOME") || `${home}/.codex`}/sessions`;
  const since = at.now - CODEX_QUIET_MAX_MS;
  const days = new Date(at.now).getHours() * 3600000 + new Date(at.now).getMinutes() * 60000 < MIDNIGHT_MS ? [at.now, at.now - 86400000] : [at.now];
  const found = (await Promise.all(days.map((day) => listed($, dayDir(root, day), since)))).flat();
  if (found.length === 0 && await $.fs.stat(root).catch(() => {
    return;
  }) === undefined)
    return [];
  const all = new Map([...found, ...await resumed($, root, at.now)].map((one) => [one.path, one]));
  for (const path of memory.rollouts.keys())
    if (!all.has(path))
      memory.rollouts.delete(path);
  const runs = [];
  for (const one of all.values()) {
    const run = await codexOne($, one, at);
    if (run !== undefined)
      runs.push(run);
  }
  return runs;
}
async function codexOne($, one, at) {
  const kept = memory.rollouts.get(one.path) ?? { head: codexHead(await text($, ["head", "-c", String(HEAD_BYTES), one.path])) ?? null };
  memory.rollouts.set(one.path, kept);
  if (kept.head === null || kept.head === undefined)
    return;
  const head = kept.head;
  const stamp = String(one.changedAt);
  if (kept.tail?.stamp !== stamp) {
    const end = await text($, ["tail", "-c", String(TAIL_BYTES), one.path]);
    kept.tail = { stamp, facts: codexTail(end, currentLang() === "tr" ? "tr" : "en", end.length < TAIL_BYTES) };
  }
  const tail = kept.tail.facts;
  const state = codexState(tail, { changedAt: one.changedAt, now: at.now, wasLive: at.wasLive(head.id) });
  if (state === undefined)
    return;
  kept.first ??= codexFirst(await text($, ["grep", "-m", "3", "-E", '"type":"turn_context"|"type":"UserMessage"|"payload":\\{"type":"user_message"', one.path]));
  const started = rolloutStart(one.name);
  const startedAt = tail.turnAt ?? (Number.isFinite(started) ? started : one.changedAt);
  return codexRun({ head, first: kept.first, tail, startedAt, changedAt: one.changedAt, state });
}
async function neonQuery($, db) {
  const plain = await $.process.run(["sqlite3", "-readonly", "-json", db, NEON_SQL], RUN).catch(() => {
    return;
  });
  if (plain !== undefined && plain.exitCode === 0)
    return neonRows(plain.stdout);
  return neonRows(await text($, ["sqlite3", "-readonly", "-json", `file:${encodeURI(db)}?immutable=1`, NEON_SQL]));
}
async function neonRuns($, home, at) {
  const db = `${home}/.gemini/antigravity/conversation_summaries.db`;
  if (at.now - memory.neon.at >= NEON_EVERY_MS) {
    memory.neon.at = at.now;
    const main = await $.fs.stat(db).catch(() => {
      return;
    });
    const wal = main === undefined ? undefined : await $.fs.stat(`${db}-wal`).catch(() => {
      return;
    });
    const stamp = main === undefined ? "" : `${main.mtimeMs}:${wal?.mtimeMs ?? 0}:${wal?.size ?? 0}`;
    if (stamp !== memory.neon.stamp)
      memory.neon = { at: at.now, stamp, rows: stamp === "" ? [] : await neonQuery($, db) };
  }
  const stepWord = t().outside.live.step;
  return neonSeen(memory.neon.rows, memory.neonFirst, at.now).flatMap((row) => neonRun(row, { now: at.now, wasLive: at.wasLive(row.id), stepWord }) ?? []);
}
async function dimiOne($, file, job, now) {
  const kept = memory.dimi.get(job.name);
  if (kept?.settledAt !== undefined && now - kept.settledAt < SETTLED_LOOK_MS)
    return kept.facts && dimiRun(kept.facts, now);
  const stat = await $.fs.stat(file).catch(() => {
    return;
  });
  const age = stat === undefined ? Number.POSITIVE_INFINITY : now - stat.mtimeMs;
  const stamp = stat === undefined ? "" : `${stat.mtimeMs}:${stat.size}`;
  const facts = age <= RECENT_MS && stamp !== kept?.stamp ? await $.fs.read(file).then((text) => dimiRecord(String(text)), () => {
    return;
  }) : undefined;
  const known = facts ?? kept?.facts;
  const run = known && dimiRun(known, now);
  const isUnread = age <= DIMI_GONE_MS && facts === undefined && stamp !== kept?.stamp;
  const isSettled = !isUnread && (run === undefined ? now - (stat?.mtimeMs ?? job.madeAt) > DIMI_GONE_MS : run.state === "done");
  memory.dimi.set(job.name, { stamp: facts === undefined ? kept?.stamp ?? "" : stamp, ...known ? { facts: known } : {}, ...isSettled ? { settledAt: now } : {} });
  return run;
}
async function dimiDir($) {
  const named = await $.env.get("MODZ_DIMI_DIR").catch(() => {
    return;
  });
  const root = named ? dimiRoot(named, await $.env.get("LOCALAPPDATA").catch(() => {
    return;
  })) : "";
  setDimiOn(root !== "");
  return root;
}
async function dimiRuns($, now) {
  const root = await dimiDir($);
  if (root === "" || await $.fs.stat(root).catch(() => {
    return;
  }) === undefined)
    return [];
  const entries = await $.fs.list(root).catch(() => {
    return;
  });
  const made = new Map((entries ?? []).map((entry) => [entry.name, entry.mtimeMs]));
  const jobs = entries === undefined ? [...memory.dimi.keys()] : entries.flatMap((entry) => entry.kind === "dir" && DIMI_JOB.test(entry.name) ? [entry.name] : []).sort();
  const isThere = new Set(jobs);
  for (const job of memory.dimi.keys())
    if (!isThere.has(job))
      memory.dimi.delete(job);
  const newest = new Set(jobs.slice(-DIMI_LOOKED));
  const runs = await Promise.all([...new Set([...newest, ...memory.dimi.keys()])].map(async (job) => {
    const run = await dimiOne($, `${root}/${job}/${DIMI_FILE}`, { name: job, madeAt: made.get(job) ?? now }, now);
    if (!newest.has(job) && (run === undefined || run.state === "done"))
      memory.dimi.delete(job);
    return run;
  }));
  return runs.flatMap((run) => run ?? []);
}
async function startOutside($) {
  Object.assign(memory, { lookedAt: Number.NEGATIVE_INFINITY, hasRuns: false, expectUntil: Number.NEGATIVE_INFINITY });
  await dimiDir($);
}
const expectOutside = (at) => {
  memory.expectUntil = at + EXPECT_MS;
};
const hasOutside = () => memory.hasRuns;
async function isLookDue($, now) {
  const isLively = memory.hasRuns || now < memory.expectUntil;
  if (!isLively && now - memory.lookedAt < IDLE_LOOK_MS)
    return false;
  return (await $.session.surfaces().catch(() => null))?.length !== 0;
}
const unixHome = async ($) => await isWindows$1($) ? "" : await $.env.get("HOME") ?? "";
const steady = (run) => ({
  ...run,
  updatedAt: Math.floor(run.updatedAt / ROUND$2.at) * ROUND$2.at,
  ...run.tokens === undefined ? {} : { tokens: Math.round(run.tokens / ROUND$2.tokens) * ROUND$2.tokens }
});
const stillOf = (run) => ({ ...run, updatedAt: 0 });
function recentOf(shown, now) {
  const isShown = new Set(shown.map((run) => run.id));
  const over = [...memory.dimi.values()].flatMap(({ facts }) => facts === undefined || isShown.has(facts.id) || now - facts.updatedAt > RECENT_MS ? [] : dimiRun(facts, now) ?? []);
  return over.filter((run) => run.state === "done").sort((one, two) => two.updatedAt - one.updatedAt).slice(0, RECENT_MAX).map(({ helpers: _helpers, ...run }) => ({ ...run, now: "" }));
}
const stepless = (runs) => runs.map(({ tokens: _tokens, ...run }) => ({ ...run, now: "", steps: 0, helpers: run.helpers?.map((helper) => ({ ...helper, steps: 0 })) }));
async function rootOf($) {
  const repo = await $.session.repo().catch(() => null);
  return repo?.root ?? await $.session.cwd().catch(() => "");
}
async function watchOutside($) {
  if (memory.isBusy)
    return;
  memory.isBusy = true;
  try {
    const now = await $.clock.now();
    if (!await isLookDue($, now))
      return;
    memory.lookedAt = now;
    const home = await unixHome($);
    const prev = await read($, live);
    const wasLive = (id) => prev.runs.some((run) => run.id === id && run.state !== "done");
    const homeRuns = home === "" ? [] : [...await codexRuns($, home, { now, wasLive }), ...await neonRuns($, home, { now, wasLive })];
    const seen = [...homeRuns, ...await dimiRuns($, now)].map(steady);
    const next = { runs: heldRuns(prev.runs, seen, now), root: await rootOf($) };
    memory.hasRuns = next.runs.length > 0;
    if (!isSame(next, prev))
      await update($, live, () => next);
    const still = { root: next.root, runs: next.runs.map(stillOf), recent: recentOf(next.runs, now) };
    const shown = await read($, pane);
    const isOnlySteps = shown.root === still.root && isSame(still.recent, shown.recent) && isSame(stepless(still.runs), stepless(shown.runs));
    if (!isSame(still, shown) && (!isOnlySteps || now - memory.paneAt >= STEPS_EVERY_MS)) {
      memory.paneAt = now;
      await update($, pane, () => still);
    }
  } catch (error) {
    $.ui.log(`savvy-progress: no look at the outside workers this time (${String(error)})`, { to: "debug" });
  } finally {
    memory.isBusy = false;
  }
}

const tally = atom({ plugin: "savvy-progress", key: "tally" }, NO_TALLY);
const flow$3 = atom({ plugin: "savvy-progress", key: "flow" }, null);
const job$2 = atom({ plugin: "savvy-progress", key: "job" }, null);
const now = atom({ plugin: "savvy-progress", key: "now" }, 0);
const tasks$2 = atom({ plugin: "savvy-progress", key: "tasks" }, []);
const outsideClaims$1 = atom({ plugin: "savvy-progress", key: "outsideClaims" }, []);
const NO_ROW = /^mcp__(ccd_|savvy-progress__)/;
const limit$2 = atom({ plugin: "savvy-progress", key: "limit" }, null);
const launchEffort = new Map;
let asked;
const STEP_BRIEF = `

Progress reporting: before any other work, call \`${STEP_TOOL}\` with \`total\` (your plan in 3-8 steps) and \`done: 0\`; call it again with \`done\` and a few-word \`note\` as each step finishes. It only draws a progress bar.`;
const NOTES_IN = {
  en: "",
  tr: `

Write your task-list items, progress notes and the description of every tool call in Turkish, in plain words: the person follows them on screen.`,
  ru: `

Write your task-list items, progress notes and the description of every tool call in Russian, in plain words: the person follows them on screen.`
};
async function stamp($) {
  const at = await $.clock.now();
  await update($, now, () => at);
  return at;
}
function onReports(on) {
  on("tool.call", { tool: TOOL }, async ($, e) => {
    if (e.agentId)
      return { result: "ignored: only the main session reports the flow" };
    const input = e;
    const prev = await read($, flow$3);
    const startedAt = isNewFlow(prev, input) ? await $.clock.now() : prev?.startedAt;
    const next = await update($, flow$3, (p) => ({ ...mergeFlow(p, input), ...startedAt === undefined ? {} : { startedAt } }));
    const view = deriveJob({ flow: next, agents: [], job: null, tasks: [] });
    return { result: `ok: ${view?.label ?? ""}` };
  });
  on("tool.call", { tool: STEP_TOOL }, async ($, e) => {
    const agentId = e.agentId;
    if (!agentId)
      return { result: "ignored: only subagents report steps" };
    const input = e;
    const at = await $.clock.now();
    const list = await writeAgents($, (all) => patchRun(all, agentId, (a) => heard(stepReport(a, input), at)));
    return { result: list.some((a) => a.agentId === agentId) ? "ok" : `ignored: no panel row for agent ${agentId}` };
  });
}
const planOf = async ($) => (await $.state.get({ plugin: "plan-steps", key: "tasks" })).value;
function onLaunches(on) {
  on("tool.call", { tool: "Agent" }, async ($, e, next) => {
    if (typeof e.effort === "string" && e.tool_use_id)
      launchEffort.set(e.tool_use_id, e.effort);
    try {
      return await next(e);
    } finally {
      launchEffort.delete(e.tool_use_id ?? "");
    }
  });
  on("agent.spawn", async ($, e, next) => {
    const isUnbriefed = savvyTierOf(e.subagentType) !== null && !e.prompt.includes(STEP_TOOL);
    const brief = (isUnbriefed ? STEP_BRIEF : "") + NOTES_IN[currentLang()];
    const started = await next(brief === "" ? e : { ...e, prompt: e.prompt + brief });
    if (started.deny !== undefined)
      return started;
    const at = await stamp($);
    const id = started.agentId ?? e.tool_use_id;
    const spawn = { id, agentId: started.agentId, toolUseId: e.tool_use_id, parentId: e.parentAgentId, at };
    const who = { type: e.subagentType, description: e.description, brief: e.prompt, model: started.model, effort: launchEffort.get(e.tool_use_id) };
    const plan = e.parentAgentId ? undefined : await planOf($).catch(() => {
      return;
    });
    const row = e.parentAgentId || !e.tool_use_id ? undefined : e.tool_use_id;
    await writeAgents($, (list) => addRun(list, { ...spawn, ...who, planStep: planStepOf(plan) }), row);
    if (!e.parentAgentId) {
      const main = (await crewNow($)).find((a) => a.isMain === true && isOpen(a))?.description;
      const asked = main === t().mainTask ? undefined : main;
      await update($, job$2, (prev) => joinJob(prev, id, at, asked));
    }
    return started;
  });
  on("state.set", { plugin: "plan-steps", key: "tasks" }, async ($, e, next) => {
    const result = await next(e);
    const at = await $.clock.now();
    const list = await crewNow($);
    if (movedOn(list, e.value, at) !== list)
      await writeAgents($, (runs) => movedOn(runs, e.value, at));
    return result;
  });
  on("prompt.submit", async ($, e, next) => {
    const result = await next(e);
    if (e.origin.kind === "task-notification") {
      await noticed($, e.text);
      return result;
    }
    asked = titleOf$1(e.text);
    const list = await crewNow($);
    const before = await read($, job$2);
    const kept = isSame(sealJob(before, list), before) ? before : await update($, job$2, (prev) => sealJob(prev, list));
    const open = await read($, tasks$2);
    if ((!kept || kept.isSealed) && !isSame(openTasks(open), open))
      await update($, tasks$2, openTasks);
    if ((await read($, flow$3))?.isFinished)
      await update($, flow$3, (f) => f?.isFinished ? null : f);
    return result;
  });
}
async function claimLaunch($, claim) {
  expectOutside(claim.at);
  try {
    const same = (one) => one.at === claim.at && one.by === claim.by && one.worker === claim.worker;
    await update($, outsideClaims$1, (list) => list.some(same) ? list.map((one) => same(one) ? claim : one) : claimsWith(list, claim));
  } catch (error) {
    $.ui.log(`savvy-progress: an outside worker's start was not noted (${String(error)})`, { to: "debug" });
  }
}
function onActivity(on) {
  on("tool.call", async ($, e, next) => {
    const call = e;
    const name = String(e.tool);
    const agentId = e.agentId;
    const who = agentId ?? MAIN_ID;
    const id = typeof call.tool_use_id === "string" ? call.tool_use_id : undefined;
    const isModelCall = next.origin.plugin === "engine";
    const list = await crewNow($);
    const isNewRow = isModelCall && agentId === undefined && id !== undefined && !NO_ROW.test(name);
    if (isNewRow && list.some((a) => a.isMain !== true && isWorking$1(a)))
      await moveCrew($, id);
    const isTracked = isModelCall && name !== STEP_TOOL && list.some((a) => a.agentId === who);
    const at = await $.clock.now();
    const closeCall = isTracked ? trackCall($, who, { call, at, id }) : undefined;
    const command = isModelCall && isShell(name) && typeof call.command === "string" ? call.command : "";
    const launch = command === "" ? undefined : launchOf(command);
    if (launch !== undefined)
      await claimLaunch($, { ...launch, at, by: who });
    const result = await next(e);
    await closeCall?.(result);
    const named = launch !== undefined && isNamedByOutput(launch.worker) ? launchOf(command, result.result) : undefined;
    if (named?.conversationId !== undefined)
      await claimLaunch($, { ...named, at, by: who });
    if (isTracked && name === "Bash")
      await settleOutside($, who);
    if (!TASK_TOOLS.includes(name) || result.deny !== undefined || result.isError)
      return result;
    if (agentId && !isTracked)
      await writeAgents($, (all) => patchRun(all, agentId, (a) => ownTasks(a, call, result.result)));
    else if (!agentId)
      await update($, tasks$2, (all) => applyTaskTool(all, call, result.result));
    return result;
  }).catch(($, e, next) => next(e));
}
async function countTurn$1($, e) {
  const isMain = e.agentId === undefined;
  const cost = isMain ? (await $.session.usage().catch(() => {
    return;
  }))?.cost?.usd ?? 0 : 0;
  await update($, tally, (x) => {
    const was = { ...NO_TALLY, ...x };
    if (!isMain)
      return was;
    return { ...was, busyMs: was.busyMs + (e.durationMs ?? 0), turns: was.turns + 1, lastCost: was.costBefore > 0 ? Math.max(0, cost - was.costBefore) : 0, costBefore: cost, turnAt: 0 };
  });
}
async function foldRoster($, at) {
  const listed = await $.agent.list().catch(() => null);
  const roster = listed && await withoutGone($, listed);
  const list = await crewNow($);
  if (roster && reconcile(list, roster, at) !== list)
    await writeAgents($, (runs) => reconcile(runs, roster, at));
}
function onSteps(on) {
  on("turn.step", async function* ($, e, next) {
    const agentId = e.agentId ?? MAIN_ID;
    const sent = await $.clock.now();
    if (!e.agentId && e.index === 0) {
      const title = asked;
      asked = undefined;
      await writeAgents($, (list) => withRequest(mainAwake(list, { title, at: sent }), MAIN_ID, sent));
      await update($, tally, (x) => ({ ...NO_TALLY, ...x, turnAt: sent }));
      await foldRoster($, sent);
    } else {
      await requestOut($, agentId, sent);
    }
    let result;
    try {
      result = yield* next(e);
    } catch (error) {
      await writeAgents($, (list) => patchRun(list, agentId, (a) => ({ ...a, stepAt: undefined })));
      throw error;
    }
    const usage = result.usage;
    const facts = usage && { model: usage.model || e.model, effort: e.effort, usage };
    const at = await $.clock.now();
    if (usage)
      await update($, tally, (x) => ({ ...NO_TALLY, ...x, tokens: (x?.tokens ?? 0) + tokensOf$1(usage) }));
    const step = { answer: result.answer, calls: result.toolUses.length, sentAt: sent };
    const wrote = e.agentId ? "" : textKey(result.answer);
    const row = wrote !== "" && (await crewNow($)).some((a) => a.isMain !== true && isWorking$1(a)) ? wrote : undefined;
    const isAnswer = e.agentId !== undefined && result.stopReason === "end_turn" && result.toolUses.length === 0;
    const stepped = (a) => heard({ ...withReason(facts ? stepUsage(a, facts) : a, step), stepAt: undefined }, at);
    await writeAgents($, (list) => patchRun(list, agentId, (a) => isAnswer ? endRun(stepped(a), { reason: "answer", at, answer: result.answer }) : stepped(a)), row);
    return result;
  });
  on("turn.complete", async ($, e, next) => {
    const agentId = e.agentId ?? MAIN_ID;
    const at = await stamp($);
    await writeAgents($, (list) => patchRun(list, agentId, (a) => endRun(a, { reason: e.reason, at, answer: e.answer, usage: e.usage })));
    await countTurn$1($, e).catch((cause) => $.ui.log(`savvy-progress: could not count the turn: ${String(cause)}`, { to: "debug" }));
    return next(e);
  });
}
async function follow($, reading) {
  if (!reading)
    return;
  const prev = await read($, limit$2);
  if (!isSame(trackLimit(prev, reading), prev))
    await update($, limit$2, (p) => trackLimit(p, reading));
}
function onLimit(on) {
  on("session.measure", async ($, e, next) => {
    await follow($, readingOf(e.rateLimits, e.cost?.usd));
    return next(e);
  });
}
function onEvents(on) {
  onLimit(on);
  onReports(on);
  onLaunches(on);
  onActivity(on);
  onSteps(on);
  onWakes(on);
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
  }), null );
}

const OUTSIDE_SIZE = 1.5;
const MARKS$2 = {
  chatgpt: { rows: [".mmm.", "m.m.m", "mmmmm", "m.m.m", ".mmm."], c: "#0B6E55" },
  gemini: { rows: ["..m..", ".mmm.", "mmmmm", ".mmm.", "..m.."], c: "#2B57B8" },
  dimi: { rows: ["mmmmm..", "mm..mm.", "mm...mm", "mm...mm", "mm...mm", "mm..mm.", "mmmmm.."], c: "#7A5200" }
};
const CAP = { m: "#2B2A33", d: "#17161C" };
const HAPPY = [[9, 12, 2, 1], [8, 13, 1, 1], [11, 13, 1, 1], [19, 12, 2, 1], [18, 13, 1, 1], [21, 13, 1, 1]];
const DIGITS$1 = [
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
  const look = drawnLookOf({ id: at.id, outside: { worker } });
  const mark = MARKS$2[worker];
  crabBody(f, { front: -4, cls: "it" }, at.isDone ? { ...look, face: HAPPY } : look);
  stamp$1(f, { x: 7, y: 5, rows: ["...mmmmmmmmmm...", "..mmmmmmmmmmmm..", "..mmmmmmmmmmmm..", ".dddddddddddddddddd"], map: { m: CAP.m, d: CAP.d } });
  f([12, 6, 6, 1], mark.c);
  stamp$1(f, { x: 9, y: 15, rows: ["..........ww", "........ww..", "......ww....", "....ww......", "..ww........"], map: { w: WHITE } });
  stamp$1(f, { x: 4, y: 18, rows: ["eeeeee", "ewwwwe", "ewmmwe", "eeeeee"], map: { e: EDGE$3, w: WHITE, m: mark.c } });
  const tall = mark.rows.length;
  f([26, tall + 1, 1, 14 - tall], WOOD$1.d, "it");
  stamp$1(f, { x: 22, y: 0, rows: ["eeeeeeeee", ...mark.rows.map(() => "ewwwwwwwe"), "eeeeeeeee"], map: { e: INK$1, w: WHITE }, cls: "it" });
  stamp$1(f, { x: 26 - (tall - 1) / 2, y: 1, rows: mark.rows, map: { m: mark.c }, cls: "it" });
  const digit = DIGITS$1[Math.min(at.helpers ?? 0, DIGITS$1.length) - 1];
  if (digit !== undefined) {
    f([1, 0, 5, 9], mark.c);
    f([0, 1, 7, 7], mark.c);
    stamp$1(f, { x: 1, y: 1, rows: digit, map: { m: WHITE } });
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

const OPEN_AGENTS = "open-agents";
const OPEN_LOG = "open-dimi-log";
const CARD_HELPERS = 3;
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
const helpersOf = (run) => [...run.helpers ?? []].sort((one, two) => Number(two.state === "working") - Number(one.state === "working"));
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
function helperLines(run) {
  const all = helpersOf(run);
  if (all.length === 0)
    return [];
  const more = all.length - CARD_HELPERS;
  return [
    { text: helpersSay(run) },
    ...all.slice(0, CARD_HELPERS).map((helper) => ({ label: helper.name, text: helperText(helper) })),
    ...more > 0 ? [{ text: t().outside.live.dimi.moreHelpers(more) }] : []
  ];
}
const logLines = (run, hasLog) => run.worker === "dimi" && hasLog ? [{ text: t().outside.live.dimi.openLog, tone: "suggestion", action: OPEN_LOG }] : [];
const timeOf$1 = (run, now) => {
  const span = minutesText((run.endedAt ?? now) - run.startedAt);
  return run.tokens === undefined ? span : `${span} · ${t().outside.live.tokens(fmtTokens(run.tokens))}`;
};
function liveLines(run, at) {
  const card = t().stripCard;
  const words = t().outside.live;
  const model = run.model === undefined ? "" : workerModelName(run.model);
  return [
    { text: liveName(run), isBold: true, ...model === "" ? {} : { meta: model } },
    ...liveBy(run) === "" ? [] : [{ label: words.byLabel, text: liveBy(run) }],
    ...run.task === "" ? [] : [{ label: card.task, text: run.task }],
    { label: card.doing, text: liveNow(run), isLive: run.state === "working" },
    ...helperLines(run),
    { label: card.time, text: timeOf$1(run, at.now) },
    { label: card.where, text: liveWhere(run) },
    ...at.more > 0 ? [{ text: words.more(at.more) }] : [],
    ...logLines(run, at.hasLog === true),
    { text: words.open, tone: "suggestion", action: OPEN_AGENTS }
  ];
}
const runRects = (run) => outsideRects(run.worker, { id: run.id, isDone: run.state === "done" && run.ending === undefined, helpers: workingOf(run) });
function outsideCrabs(join, now) {
  const figures = join?.figures ?? [];
  return figures.map((run, i) => ({
    id: `x-${run.worker}-${run.id}`,
    size: OUTSIDE_SIZE,
    rects: runRects(run),
    lines: liveLines(run, { now, more: i === figures.length - 1 ? join?.more ?? 0 : 0, hasLog: join?.hasLog === true }),
    isMoving: run.state === "working",
    isNew: false,
    isLeaving: run.state === "done",
    landsIn: 0
  }));
}
function enrichedLines(lines, { run, hasLog }) {
  if (run === undefined)
    return [...lines];
  const doing = t().stripCard.doing;
  return [...lines.flatMap((line) => line.label === doing ? [{ ...line, text: liveNow(run), isLive: run.state === "working" }, ...helperLines(run)] : [line]), ...logLines(run, hasLog)];
}

const pad = (n) => String(n).padStart(2, "0");
const timeOf = (at) => {
  const date = new Date(at);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
const hrefOf = (path) => fileUrl(encodeURI(slashed(path)));
const linkOf$1 = (path) => `[${baseName$2(path).replace(/([\\`*_[\]<>])/g, "\\$1")}](<${hrefOf(path)}>)`;
const filesMarkdown = (paths) => paths.filter(isRootedPath).map(linkOf$1).join(" · ");

const homeAlt = (home) => `${HOME_LOOK.name}, ${t().crab.moods[home.mood]}`;
function headTree(ui, view) {
  const { Box, Button, Text } = ui;
  const { d, on } = view;
  const head = headOf(d);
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
function emptyTree(ui, view) {
  const { Box, Button, Text } = ui;
  const { layout, on } = view;
  const home = view.d.home;
  const s = t();
  const crab = layout.isDesktop && picture(ui, { key: "crab", at: "hero-crab", pic: { source: heroCrabSvg(home), alt: homeAlt(home), width: HERO_CRAB.w, height: HERO_CRAB.h } });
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

const TONE = { working: "claude", quiet: "warning", done: undefined };
const ENDING_TONE = { failed: "error", cut: "warning" };
const toneOf = (run) => run.ending === undefined ? TONE[run.state] : ENDING_TONE[run.ending];
const toned = (tone) => tone === undefined ? { dimColor: true } : { color: tone };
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
  }, helpersSay(run)), helpersOf(run).map((helper) => h(Box, {
    key: `${key}-${helper.id}`,
    flexDirection: "row",
    columnGap: 1
  }, h(Box, {
    flexShrink: 0
  }, h(Text, {
    ...toned(HELPER_TONE[helper.state])
  }, HELPER_GLYPH[helper.state])), h(Box, {
    flexShrink: 1,
    minWidth: 0
  }, h(Text, {
    dimColor: helper.state !== "working",
    wrap: "wrap"
  }, `${helper.name} · ${helperText(helper)}`)))));
}
function markOf$1(ui, run, isDesktop) {
  const { Box, Text } = ui;
  if (!isDesktop)
    return h(Text, {
      ...toned(toneOf(run))
    }, run.state === "done" ? HELPER_GLYPH[run.ending ?? "done"] : "●");
  const isDone = run.state === "done" && run.ending === undefined;
  const pic = { source: outsideCrabSvg(run.worker, { id: run.id, isDone }), alt: liveName(run), width: OUTSIDE_PIC.w, height: OUTSIDE_PIC.h };
  return h(Box, {
    flexShrink: 0
  }, picture(ui, { key: "crab", at: `out-crab-${run.id}`, pic }));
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
  }, isDesktop && run.state === "working" ? picture(ui, { key: "live", at: `out-live-${run.id}`, pic: pulse() }) : null, h(Text, {
    ...toned(toneOf(run))
  }, stateWord(run))), by === "" ? null : h(Text, {
    dimColor: true
  }, `· ${by}`));
}
function nowLine(ui, run) {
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
function factsOf$1(run, now) {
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
  }, markOf$1(ui, run, at.isDesktop), h(Box, {
    flexDirection: "column",
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0
  }, nameLine$1(ui, run, at.isDesktop), run.task === "" ? null : h(Text, {
    wrap: "wrap"
  }, run.task), nowLine(ui, run), factsRow(ui, { key: "facts", facts: factsOf$1(run, at.now) }), h(Text, {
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
    ...toned(toneOf(run))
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
    ...toned(toneOf(run))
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
const MINUTES_PER_HOUR = 60;
const spanOf = (minutes) => {
  const s = t();
  if (minutes >= MINUTES_PER_HOUR)
    return s.hours(Math.floor(minutes / MINUTES_PER_HOUR));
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
  }, s.waiting(spanOf(chat.minutes))))), rest > 0 && h(Text, {
    dimColor: true
  }, s.more(rest)));
}
const agentLine = (agent) => [agent.name, agent.title, spanOf(agent.minutes), agent.costUsd > 0 ? `≈${fmtCost(agent.costUsd)}` : ""].filter(Boolean).join(" · ");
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
  }, ` · ${chat.title || s.untitled} · ${chat.state === "working" ? spanOf(chat.minutes) || s.states.working : s.states.idle}`))));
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

const SCRATCHPAD = /^(\/private)?\/tmp\/claude-[^/]+\/s\/[^/]+\/scratchpad(\/|$)/;
const LEARNED_KEY = "__modzSessionFolders";
const holder = globalThis;
const learned = holder[LEARNED_KEY] ??= { real: new Map, added: new Set };
const keyOf = (dir) => absoluteOf(dir, "/") ?? dir;
const learnRealFolder = (cwd, real) => void learned.real.set(keyOf(cwd), real);
const learnAddedFolder = (dir) => void learned.added.add(dir);
const isUnder = (path, dir) => dir !== "/" && isInside$1(path, dir);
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

const FILE_HREF = /\]\(\s*(?:<(file:\/\/[^>\n]+)>|(file:\/\/[^)\s]+))(?:\s+(?:"[^"\n]*"|'[^'\n]*'|\([^)\n]*\)))?\s*\)/g;
const SCHEME = /^file:\/\/(localhost)?(?=\/)/i;
const DRIVE_SLASH = /^\/(?=[A-Za-z]:\/)/;
const MAX_LINKS = 256;
const MAX_HREF = 2048;
const spellings = (href) => href.includes(" ") ? [href, href.replace(/ /g, "%20")] : [href];
function fileHrefs(text) {
  const hrefs = [...text.matchAll(FILE_HREF)].flatMap((match) => spellings(match[1] ?? match[2] ?? ""));
  return [...new Set(hrefs)].filter((href) => href !== "" && href.length <= MAX_HREF).slice(0, MAX_LINKS);
}
function pathOfHref(href) {
  if (!SCHEME.test(href))
    return null;
  try {
    const path = decodeURIComponent(href.replace(SCHEME, ""));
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
const setMainTranscript = (path) => {
  mainTranscript = path;
};
const agentLogPath = (transcript, agentId) => transcript.endsWith(".jsonl") && agentId ? `${transcript.slice(0, -".jsonl".length)}/subagents/agent-${agentId}.jsonl` : "";
const linkOf = (path) => `[${baseName$2(path)}](<${fileUrl(encodeURI(slashed(path)))}>)`;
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
  }, isWorking$1(a) && step !== undefined && step.subject === planSaid ? null : line(s.aboutWhy, why), path !== "" && Markdown ? logLink(ui, { key: `about-log-${a.id}`, text: `${s.aboutLog}: ${s.aboutLogText}: ${linkOf(path)}`, ...at.links ? { links: at.links } : {} }) : null, line(s.aboutLearns, s.aboutLearnsText(writtenOf(a))));
}

function sectionTree(ui, o) {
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
  return sectionTree(ui, { key: `brief-box-${a.id}`, title: a.isAsked ? s.you : s.brief, body });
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
  const who = o.turn.from === "you" ? t().you : lookOf$2(a).name;
  return h(Box, {
    key,
    flexDirection: "column"
  }, h(Text, {
    bold: true
  }, who), answer || h(Text, null, o.ctx.isDesktop ? breakable(o.turn.text) : o.turn.text));
}
const isAwaited = (a, turns, isNowShown) => turns.at(-1)?.from === "you" || isWorking$1(a) && !isNowShown && a.outside === undefined;
function tailTree(ui, a, o) {
  const { turns, isNowShown } = o;
  const { Text } = ui;
  const s = t();
  const isQuiet = stuckOf(a, o.at)?.isQuiet === true;
  if (a.status !== "failed" && !isQuiet && isAwaited(a, turns, isNowShown))
    return h(Text, {
      key: "tail",
      color: "claude"
    }, `● ${s.answering(lookOf$2(a).name)}`);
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
    tailTree(ui, a, { turns, isNowShown: ctx.isNowShown, at: ctx.at })
  ].filter(Boolean);
}

const AT = String.raw`(?:^|[/\s"'=])`;
const END = String.raw`(?=[\s"'|;)]|$)`;
const SECRET_PATH = new RegExp([
  String.raw`${AT}\.env(rc)?(\.[\w.-]+)?${END}`,
  String.raw`${AT}[^\s"']*\.(pem|p12|pfx|jks)${END}`,
  String.raw`(^|/)[^/\s"']+\.key${END}`,
  String.raw`${AT}id_(rsa|dsa|ecdsa|ed25519)(?!\.pub)`,
  String.raw`${AT}[^/\s"']*credentials[^/\s"']*\.(json|ya?ml|toml|ini|xml)${END}`,
  String.raw`(^|/)credentials${END}`,
  String.raw`secrets?\.(json|ya?ml|toml)${END}`,
  String.raw`${AT}service-account[^/\s"']*\.json${END}`,
  String.raw`${AT}\.(npmrc|netrc|pgpass)${END}`
].join("|"), "i");
const SECRET_ENV = /\b[A-Z0-9_]*(KEY|TOKEN|SECRET)[A-Z0-9_]*=["']?(?!\d+\b)[^\s"'`]{12,}|\b[A-Z0-9_]*(PASSWORD|PASSWD|PASS|PWD)[A-Z0-9_]*=["']?(?!\d+\b)(?![/~$])[^\s"'`]{4,}|\b[A-Z0-9_]*(KEY|TOKEN|SECRET)[A-Z0-9_]*\s+=\s+["'](?=[^"'\s]*\d)(?=[^"'\s]*[A-Za-z])[^"'\s.]{16,}["']|_authToken\s*=/;
const SECRET_SENT = /authorization:|x-api-key:|cookie:|bearer\s+\S|\s(-u|--user)\s+\S+:\S+|\b[a-z][\w+.-]*:\/\/[^\s/:@]+:[^\s/@]+@|[?&](token|key|access_token|api_key|apikey|secret|password)=[^&\s]+|--(token|password|api-key|secret)\b|\b(mysql|mysqldump|mysqladmin|psql)\b[^\n]*\s-p[^\s-]\S*/i;
const SECRET_SHAPE = /-----BEGIN [A-Z ]*PRIVATE KEY|\bAKIA[0-9A-Z]{16}\b|\bgithub_pat_\w{20,}|\bgh[pousr]_\w{20,}|\bglpat-[\w-]{20,}|\bAIza[\w-]{30,}|\bnpm_\w{30,}|\bxox[abprs]-[\w-]{8,}|\b[sr]k_live_\w{8,}|\bhf_\w{20,}|\bwhsec_\w{16,}|\bsk-[\w-]{16,}|\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}/;
const SECRET_NAMED = /(?:^|[^\w.])(?:db\.)?(?:password|passwd|secret|client_secret|api_?key|access_?token|auth_?token)["']?\s*[:=]\s*["'`]?([^\s"'`,;)}\]]+)/gi;
const TYPE_WORD = /^(string|number|boolean|bigint|unknown|any|null|undefined|true|false|[A-Z][A-Za-z]*(\[\])?)$/;
const NAMED_LEAST = 6;
const isNamed = (text) => [...text.matchAll(SECRET_NAMED)].some((found) => {
  const value = found[1] ?? "";
  return value.length >= NAMED_LEAST && !TYPE_WORD.test(value);
});
const CONTENT = [SECRET_ENV, SECRET_SENT, SECRET_SHAPE];
const isSecretContent = (texts) => texts.some((text) => CONTENT.some((pattern) => pattern.test(text)) || isNamed(text));
const isSecret = (texts) => texts.some((text) => SECRET_PATH.test(text)) || isSecretContent(texts);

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
const LIGHT$1 = paletteOf(true);
const palette = (isLight) => DARK;
const OWN_BADGES = {
  doc: { dark: { fg: "#B8AADA", tint: alphaOf("#B8AADA", DARK_ALPHA.tint) }, light: { fg: "#5A4691", tint: alphaOf("#5A4691", LIGHT_ALPHA.tint) } },
  misc: { dark: { fg: DARK.mid, tint: DARK.track }, light: { fg: LIGHT$1.mid, tint: LIGHT$1.track } }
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

const THUMB_MAX_PX = 160;
const DEFAULT_GROUND = "inverseText";
const CARD_GAP = 1;
const CARD_INDENT = 2;
const CARD_FRAME_ROWS = 6;
const CARD_ROOM = PEEK.lines + CARD_FRAME_ROWS;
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
function footOf$1(path, at) {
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
  const foot = footOf$1(o.path, { isInside, ...o.editor ? { editor: o.editor } : {} });
  const card = { ...o.peek ? { peek: o.peek } : {}, ...o.isCardless ? { isCardless: true } : {}, ...o.isAbove ? { isAbove: true } : {}, ...o.ground ? { ground: o.ground } : {}, ...foot ? { foot } : {} };
  return withPreview(ui, { key: `${o.key}-ref`, now: o.now, children: line, ...card });
}

const STEPS_SHOWN = 5;
const FILES_SHOWN = 6;
const NOW_KEY = { call: "claude", thinking: "claude", starting: "claude", quiet: "warning", failed: "error" };
const capital = (s) => upper(s.charAt(0)) + s.slice(1);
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
  }, capital(quiet ?? now.verb)), now.span && quiet === undefined ? h(Text, {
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
function glyphOf(ui, tool) {
  const kind = kindOf(tool);
  const key = KIND_KEY[kind];
  return h(ui.Text, {
    ...key === undefined ? { dimColor: true } : { color: key }
  }, KIND_GLYPH[kind]);
}
function kindIcon(ui, e) {
  const kind = kindOf$3(e.tool, { command: e.target, file_path: e.path });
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
  const icon = ctx.isDesktop && ui.Svg ? kindIcon(ui, e) : glyphOf(ui, e.tool);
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
  const first = isAll ? 0 : Math.max(0, list.length - STEPS_SHOWN);
  const isLive = isOpen(a);
  const count = list.length < a.toolCount ? `${list.length}/${a.toolCount}` : String(list.length);
  const shown = list.slice(first).map((e, i) => ({ e, index: first + i })).reverse();
  return h(Box, {
    key: `steps-${a.id}`,
    flexDirection: "column",
    rowGap: ctx.isDesktop ? 1 : 0
  }, shown.map(({ e, index }) => stepTree(ui, e, { ...ctx, id: a.id, isLive, index })), list.length > STEPS_SHOWN && toggleTree(ui, { key: `log-${a.id}`, label: t().logOpen, isOpen: isAll, note: isAll ? "" : count, onPress: () => ctx.onLog(a.id) }));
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
  }, `${KIND_GLYPH[kind]} `), h(Text, null, shortPath(f.path)), h(Text, {
    dimColor: true
  }, `  ${counts}`));
}
function fileRow(ui, f, at) {
  const counts = [f.edits ? t().fileEdits(f.edits) : "", f.reads ? t().fileReads(f.reads) : ""].filter(Boolean).join(" · ");
  const where = shortPath(f.path).replace(/[^/]*$/, "").replace(/\/$/, "");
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
  const shown = all.slice(0, FILES_SHOWN);
  const more = all.length - shown.length;
  const links = shown.map((f) => filesMarkdown([f.path])).filter(Boolean).map((link) => `- ${link}`).join(`
`);
  const isLinks = ctx.isDesktop && ui.Markdown && links !== "";
  const refs = ctx.isDesktop && ctx.files ? ctx.files : null;
  let list = shown.map((f) => fileText(ui, f));
  if (refs)
    list = shown.map((f) => fileRow(ui, f, { id: a.id, refs }));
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
  const cost = costText(a);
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
  const name = lookOf$2(a).name;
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
  return sectionTree(ui, { key: `now-box-${a.id}`, title: isOpen(a) ? t().saysNow : t().saysEnded, body: nowTree(ui, a, ctx) });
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
  const title = isOpen(a) ? s.lastSaid : kindOf$4(a) === "done" ? s.saysFound : s.saysEnded;
  return sectionTree(ui, { key: `result-${a.id}`, title, body: h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, answers) });
}
function footTree$1(ui, a, ctx) {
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
  const isDone = kindOf$4(a) === "done";
  return h(Box, {
    key: `detail-${a.id}`,
    flexDirection: "column",
    rowGap: ctx.isDesktop ? 2 : 1,
    marginTop: 1
  }, nowSection(ui, a, ctx), workerTree(ui, a, ctx), isDone && resultTree(ui, a, ctx), briefTree(ui, a, ctx), hasWork && sectionTree(ui, { key: `steps-box-${a.id}`, title: s.history, body: stepsTree(ui, a, ctx) }), !isDone && resultTree(ui, a, ctx), files && sectionTree(ui, { key: `files-box-${a.id}`, title: s.files, body: files }), actionsTree(ui, a, ctx), footTree$1(ui, a, ctx));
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
const GLYPH = { running: "●", waiting: "◌", done: "✓", failed: "✗", ended: "–" };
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
  const kind = kindOf$4(a);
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
  if (kindOf$4(a) === "done")
    return { lead: s.saysFound, text: findingOf(a.answer) || stepsOf(a) || s.completed };
  return lastStepSay(a);
}
const courierSay = (a) => a.status === "done" && findingOf(a.answer) ? sayOf(a) : null;
function factsOf(a, at) {
  const s = t();
  const cost = costText(a);
  const model = a.outside ? outsideWords(a, s)?.spec ?? "" : hasModelName(a) ? modelLine(a) : "";
  const facts = model ? [[s.modelWord, model]] : [];
  facts.push([s.time.toLocaleLowerCase(), fmtTime(elapsed(a, at))]);
  if (cost)
    facts.push([s.cost.toLocaleLowerCase(), cost]);
  if (a.toolCount)
    facts.push([s.stepsWord, String(a.toolCount)]);
  return facts;
}
const metaOf$1 = (a, at) => {
  const facts = factsOf(a, at);
  const [first, ...rest] = facts;
  return (first?.[0] === t().modelWord ? [...rest, first] : facts).map((f) => f.join(" ")).join(" · ");
};
function factsTree(ui, a, ctx) {
  const { Box, Text } = ui;
  if (!ctx.isDesktop)
    return h(Text, {
      dimColor: true,
      wrap: "truncate-end"
    }, metaOf$1(a, ctx.at));
  const facts = factsOf(a, ctx.at);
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
function markOf(ui, a, ctx, stuck) {
  const { Box, Text } = ui;
  if (!ctx.isDesktop)
    return h(Text, {
      ...statusProps(a, stuck)
    }, GLYPH[KIND_STATUS[kindOf$4(a)]] ?? "●");
  const crab = cardCrabSvg({ ...dressOf(a), look: lookOf$2(a) });
  const alt = [lookOf$2(a).name, tradeWord(a)].filter(Boolean).join(" · ");
  return h(Box, {
    flexShrink: 0
  }, picture(ui, { key: "crab", at: `crab-${a.id}`, pic: { source: crab, alt, width: CARD_CRAB.w, height: CARD_CRAB.h } }));
}
function nameLine(ui, a, ctx, stuck) {
  const { Box, Text } = ui;
  const tone = a.outside ? outsideWords(a, t())?.tone : undefined;
  const isLive = ctx.isDesktop && isWorking$1(a) && !stuck && tone !== "wait" && tone !== "failed";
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
  }, lookOf$2(a).name), a.outside || jobWord(a) === "" ? null : h(Text, {
    dimColor: true,
    hover: { dimColor: false }
  }, `· ${jobWord(a)}`)), h(Box, {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 1
  }, isLive && picture(ui, { key: "live", at: `live-${a.id}`, pic: pulse }), a.outside ? outsideState(ui, a) : h(Text, {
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
  const mark = ctx.isDesktop && !isOpen(a) && picture(ui, { key: "end", at: `end-${a.id}`, pic: { source: outcomeSvg(kindOf$4(a) === "done"), alt: statusWord(a, null), width: OUTCOME, height: OUTCOME } });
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
  }, markOf(ui, a, ctx, stuck), h(Box, {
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
  const crab = { source: crabSvg({ ...dressOf({ type: `savvy-${tier}`, trade }), isDim: true }), alt: t().trades[trade], width: CRAB$2.w, height: CRAB$2.h };
  return h(Box, {
    key: `plan-${p.n}`,
    flexDirection: "row",
    columnGap: ctx.isDesktop ? 2 : 1
  }, ctx.isDesktop ? picture(ui, { key: "crab", at: `plan-crab-${p.n}`, pic: crab }) : h(Text, {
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
const PX_PER_COL = 9;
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
function paneTree(ui, view) {
  const { Box } = ui;
  const { d, layout, on } = view;
  const isDrafting = d.panel.draft?.isOpen === true;
  const form = isDrafting && draftTree(ui, { draft: d.panel.draft, types: d.types, layout }, on);
  if (d.list.length === 0 && d.planned.length === 0) {
    return h(Box, {
      flexDirection: "column",
      rowGap: 2
    }, isDrafting ? form : emptyTree(ui, view));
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
  }, waitingTree(ui, d.chats, layout), paneTree(ui, view), outsideLiveTree(ui, { live: d.outside, recent: d.recent }, { key: "outside-live", now: d.at, isDesktop: layout.isDesktop }), crewTree(ui, listed.chats, layout), quiet, listed.more > 0 && h(Text, {
    key: "chats-more",
    dimColor: true
  }, t().chats.more(listed.more)));
}
const layoutOf = (isDesktop, columns) => {
  if (!isDesktop)
    return { isDesktop, W: 0, inner: columns, cols: columns };
  const W = Math.max(MIN_W, Math.min(MAX_W, columns * PX_PER_COL));
  return { isDesktop, W, inner: W - FRAME_PX, cols: columns - FRAME_COLS };
};

const PAGE = "agents";
const BARE = ["onChats", "onNewTask", "onCancelTask"];
const ONE = ["onToggle", "onLook", "onBrief", "onReport", "onStop", "onLog", "onPickType", "onStartTask"];
const SEND = "onSend";
const isOf = (list, action) => list.includes(action);
const sendOf = (arg) => {
  try {
    const pair = JSON.parse(arg ?? "");
    if (!Array.isArray(pair) || pair.length !== 2)
      return null;
    const [id, text] = pair;
    return typeof id === "string" && typeof text === "string" ? [id, text] : null;
  } catch {
    return null;
  }
};
function runPageAct(on, action, arg) {
  const pair = action === SEND ? sendOf(arg) : null;
  if (isOf(BARE, action))
    on[action]();
  else if (isOf(ONE, action) && typeof arg === "string")
    on[action](arg);
  else if (pair !== null)
    on.onSend(...pair);
  else
    return false;
  return true;
}
function pageActOf(value) {
  if (typeof value !== "object" || value === null)
    return null;
  const { page, action, arg } = value;
  if (page !== PAGE || typeof action !== "string")
    return null;
  return typeof arg === "string" ? { action, arg } : { action };
}

const deliveryText = (result) => result.isDelivered ? t().delivered : t().notDelivered(result.reason ?? "");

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
const known$1 = new Set;
async function learnKnown($) {
  const rules = (await $.state.get(ENGINE_RULES).catch(() => null))?.value;
  const dirs = Array.isArray(rules?.directories) ? rules.directories : [];
  for (const { path } of dirs) {
    if (typeof path !== "string" || known$1.has(path))
      continue;
    known$1.add(path);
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

const PEEKS = { plugin: "savvy-progress", key: "peeks" };
const glue = fileGlue();
function ioOf($) {
  return {
    run: (argv, init) => $.process.run(argv, init),
    stat: (path) => $.fs.stat(path, { resolve: true }),
    read: (path) => $.fs.read(path),
    readBytes: async (path) => (await $.fs.read(path, { as: "bytes" })).base64,
    env: { os: () => $.env.get("OS"), home: () => $.env.get("HOME"), tmp: () => $.env.get("TMPDIR"), openWith: () => $.env.get("MODZ_OPEN_WITH") },
    after: (ms, fn) => void $.clock.after(ms, fn),
    save: (peeks) => $.state.set(PEEKS, peeks),
    say: (text) => $.ui.toast(text),
    words: { gone: (path) => t().fileGone(path), failed: (path) => t().fileNotOpened(path) }
  };
}
async function fileRefsOf($, paths) {
  const [saved, preview, now, cwd] = await Promise.all([$.state.get(PEEKS), $.env.get("MODZ_PREVIEW"), $.clock.now(), readSessionCwd($)]);
  const isCardless = isPreviewOff(preview);
  if (!isCardless)
    glue.want(ioOf($), paths, now);
  const editor = glue.editor();
  return { peeks: saved.value ?? {}, isCardless, now, cwd, ...editor ? { editor } : {}, open: (path) => void glue.open(ioOf($), path) };
}
const openFileOf = ($, path) => glue.open(ioOf($), path);

const agents = atom({ plugin: "savvy-progress", key: "agents" }, []);
const flow$2 = atom({ plugin: "savvy-progress", key: "flow" }, null);
const minute$2 = atom({ plugin: "savvy-progress", key: "minute" }, 0);
const paneBeat = atom({ plugin: "savvy-progress", key: "paneBeat" }, 0);
const panel = atom({ plugin: "savvy-progress", key: "panel" }, {});
const limit$1 = atom({ plugin: "savvy-progress", key: "limit" }, null);
const types$1 = atom({ plugin: "savvy-progress", key: "types" }, BUILTIN_TYPES);
const crab$1 = atom({ plugin: "savvy-progress", key: "crab" }, restingCrab(0));
const chats$2 = atom({ plugin: "savvy-progress", key: "chats" }, []);
const outsidePane = atom({ plugin: "savvy-progress", key: "outsidePane" }, { runs: [], root: "" });
const outsideClaims = atom({ plugin: "savvy-progress", key: "outsideClaims" }, []);
const crewGone = atom({ plugin: "savvy-progress", key: "crewGone" }, { done: 0, failed: 0, stopped: 0, ended: 0 });
const MIN_COLS = 24;
const DEFAULT_COLS = 40;
async function sendTo($, id, text) {
  const message = text.trim();
  if (!message)
    return;
  const run = (await read($, agents)).find((a) => a.id === id);
  const sent = await $.session.send({ to: { agentId: run?.agentId ?? id }, text: message });
  if (!sent.isDelivered) {
    $.ui.toast(deliveryText(sent));
    return;
  }
  const at = await $.clock.now();
  await writeAgents($, (list) => list.map((a) => a.id === id ? wake(askedAgain(a, message, at), at) : a));
}
async function requestStop($, agentId) {
  const ran = await $.tool.call({ tool: "TaskStop", task_id: agentId });
  return ran.deny === undefined;
}
async function stopAgent($, id) {
  try {
    const run = (await read($, agents)).find((a) => a.id === id);
    const isStopped = await requestStop($, run?.agentId ?? id);
    $.ui.toast(isStopped ? t().stopAsked : t().stopRefused);
    if (!isStopped)
      return;
    const at = await $.clock.now();
    await writeAgents($, (list) => list.map((a) => a.id === id && a.status === "running" ? endRun(a, { reason: "aborted", at }) : a));
  } catch (error) {
    $.ui.log(`savvy-progress: stop failed (${String(error)})`, { to: "debug" });
    $.ui.toast(t().stopFailed);
  }
}
async function paneData($) {
  const [list, flowNow, beat, now, panelNow, limitNow, typesNow, crabNow, chatsNow, gone, outside, claims] = await Promise.all([
    read($, agents),
    read($, flow$2),
    read($, minute$2),
    $.clock.now(),
    read($, panel),
    read($, limit$1),
    read($, types$1),
    read($, crab$1),
    read($, chats$2),
    read($, crewGone),
    read($, outsidePane),
    read($, outsideClaims),
    read($, paneBeat)
  ]);
  return paneDataOf({ list, flow: flowNow, now: Math.max(beat, now), panel: panelNow, limit: limitNow, types: typesNow, crab: crabNow, chats: chatsNow, gone, outside: { ...outside, claims } });
}
const draftOf = (draft) => draft ?? blankDraft();
const patchDraft = ($, patch) => update($, panel, (prev) => ({ ...prev, draft: { ...draftOf(prev.draft), ...patch } }));
async function startTask($, type, text) {
  const prompt = text.trim();
  if (!prompt)
    return;
  try {
    const description = clip$2(prompt.split(`
`)[0] ?? prompt, TASK_TITLE_MAX);
    const started = await $.agent.spawn({ subagentType: type, prompt, description });
    if (started.deny !== undefined) {
      await patchDraft($, { notice: t().denied(started.deny) });
      return;
    }
    const id = started.agentId;
    const at = await $.clock.now();
    const spawn = { id: id ?? `task-${at}`, agentId: id, type, description, brief: prompt, model: started.model, isAsked: true, at };
    const isKnown = (a) => a.agentId !== undefined && a.agentId === id;
    const list = await writeAgents($, (prev) => prev.some(isKnown) ? prev.map((a) => isKnown(a) ? { ...a, isAsked: true } : a) : addRun(prev, spawn));
    await update($, panel, (prev) => ({ ...prev, selected: spawn.id, draft: { ...draftOf(prev.draft), isOpen: false, notice: undefined } }));
    const run = list.find((a) => a.id === spawn.id);
    $.ui.toast(t().launched(run ? lookOf$2(run).name : type));
  } catch (error) {
    $.ui.log(`savvy-progress: spawn failed (${String(error)})`, { to: "debug" });
    await patchDraft($, { notice: t().spawnFailed });
  }
}
const draftHandlers = ($, view) => ({
  onNewTask: () => patchDraft($, { isOpen: !draftOf(view.draft).isOpen, notice: undefined }),
  onCancelTask: () => patchDraft($, { isOpen: false, notice: undefined }),
  onPickType: (name) => patchDraft($, { type: name, notice: undefined }),
  onStartTask: (text) => startTask($, chosenOf(view.types, view.draft)?.name ?? DEFAULT_TYPE, text)
});
function handlersOf($, d) {
  const flip = (fn) => () => update($, panel, fn);
  return {
    onToggle: (id) => update($, panel, (prev) => ({ ...prev, selected: prev.selected === id ? undefined : id })),
    onLook: (id) => update($, panel, (prev) => ({ ...prev, selected: id })),
    onBrief: (id) => update($, panel, (prev) => ({ ...prev, briefOpen: prev.briefOpen === id ? undefined : id })),
    onReport: (id) => update($, panel, (prev) => ({ ...prev, reportOpen: prev.reportOpen === id ? undefined : id })),
    onSend: (id, text) => sendTo($, id, text),
    onStop: (id) => stopAgent($, id),
    onLog: (id) => update($, panel, (prev) => ({ ...prev, logOpen: prev.logOpen === id ? undefined : id })),
    onChats: flip((prev) => ({ ...prev, isChatsOpen: prev.isChatsOpen !== true })),
    ...draftHandlers($, { draft: d.panel.draft, types: d.types })
  };
}
async function goHome($) {
  try {
    await $.state.set({ plugin: "savvy-progress", key: "home" }, { at: await $.clock.now() });
  } catch (error) {
    $.ui.log(`savvy-progress: home failed (${String(error)})`, { to: "debug" });
  }
}
async function drawnPane($, ui, room) {
  const { Box } = ui;
  const [hub, d] = await Promise.all([$.state.get({ plugin: "modz", key: "isOn" }), paneData($)]);
  const home = hub.value === true && HomeButton(ui, () => void goHome($));
  const files = room.isDesktop ? await fileRefsOf($, touchedPaths(d)) : undefined;
  const body = agentsTree(ui, { d, layout: layoutOf(room.isDesktop, room.columns), on: { ...handlersOf($, d), ...files ? { files } : {} } });
  return h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, home, body);
}
async function plainOf($, ui) {
  const list = await read($, agents).catch(() => []);
  const lines = [...list].sort((a, b) => Number(isWorking$1(b)) - Number(isWorking$1(a)));
  return plainPane(ui, { notice: t().paneFailed, lines: lines.map((a) => `${isWorking$1(a) ? "● " : ""}${a.description || a.type}`) });
}
const logOf = ($) => (text) => $.ui.log(`savvy-progress: ${text}`, { to: "debug" });
async function handOn($, press) {
  if (!runPageAct(handlersOf($, await paneData($)), press.action, press.arg))
    $.ui.log(`savvy-progress: unknown hub press ${press.action}`, { to: "debug" });
}
function onPane(on) {
  on("ui.render", { component: "Pane", requestId: PANE }, async ($, e) => {
    const ui = $.ui.resolve(e);
    reopenKeptTab(paneHeld, {
      isListed: async () => (await $.ui.panes()).some((p) => p.id === PANE),
      reopen: () => reopenPane($),
      soon: (work) => $.clock.after(0, work),
      log: logOf($)
    });
    const room = { isDesktop: e.surface === "desktop" && "Svg" in ui, columns: Math.max(MIN_COLS, e.props.bodyColumns || DEFAULT_COLS) };
    return pinned(e, await drawSafely(paneHeld, { draw: () => drawnPane($, ui, room), plain: () => plainOf($, ui), log: logOf($) }));
  }).catch(async ($, e, next) => {
    const kind = next.error.kind;
    if (kind === "re-entry")
      return next(e);
    paneHeld.needsDraw = true;
    return pinned(e, await plainOf($, $.ui.resolve(e)));
  });
  on("state.set", { plugin: "modz", key: "act" }, async ($, e, next) => {
    const done = await next(e);
    const press = pageActOf(e.value);
    if (press !== null) {
      $.clock.after(0, () => void handOn($, press).catch((cause) => $.ui.log(`savvy-progress: the hub's ${press.action} press failed: ${String(cause)}`, { to: "debug" })));
    }
    return done;
  }).catch(($, e, next) => next(e));
}

const transcript = atom({ plugin: "savvy-progress", key: "transcript" }, "");
const MINUTE = 60000;
const TITLE_FOUND_MS = 5 * MINUTE;
const TITLE_MISSED_MS = [MINUTE, 5 * MINUTE, 30 * MINUTE];
const TITLE_TAIL_BYTES = 1024 * 1024;
const OVERLAP_BYTES = 4096;
const LOOKUP_TIMEOUT_MS = 5000;
const SESSION_ID = /^[0-9a-f-]{8,64}$/;
const TITLE_LINE = '^\\{"type":"(custom-title|ai-title)"';
const IS_TITLE = new RegExp(TITLE_LINE);
const TRANSCRIPT_TAIL = /([\\/][^\\/]*){3}$/;
const isSessionId = (id) => SESSION_ID.test(id);
const lineOf$1 = (line) => {
  if (!IS_TITLE.test(line))
    return null;
  try {
    const value = JSON.parse(line);
    return typeof value === "object" && value !== null ? value : null;
  } catch {
    return null;
  }
};
const named = (value) => typeof value === "string" && value.trim() !== "" ? value : undefined;
function sidebarTitleOf(lines) {
  let written;
  for (const line of lines.split(`
`).reverse()) {
    const fact = lineOf$1(line);
    const given = fact?.type === "custom-title" ? named(fact.customTitle) : undefined;
    if (given !== undefined)
      return { title: given, isGiven: true };
    if (written === undefined && fact?.type === "ai-title")
      written = named(fact.aiTitle);
  }
  return written === undefined ? undefined : { title: written, isGiven: false };
}
const waitOf$1 = (looked) => looked.title === undefined ? TITLE_MISSED_MS[Math.min(looked.misses, TITLE_MISSED_MS.length) - 1] ?? 0 : TITLE_FOUND_MS;
const isDue = (looked, now) => looked === undefined || now - looked.at >= waitOf$1(looked);
let own = { id: "" };
let seen;
function forgetTitle() {
  own = { id: "" };
  seen = undefined;
}
const sidebarTitle = (id) => own.id === id ? own.looked?.title : undefined;
function expectTitle() {
  if (own.looked?.title === undefined && own.looked !== undefined)
    own.looked = { ...own.looked, misses: Math.min(own.looked.misses, 1) };
}
async function configRoot($, path) {
  if (path.endsWith(".jsonl"))
    return path.replace(TRANSCRIPT_TAIL, "");
  const dir = await $.env.get("CLAUDE_CONFIG_DIR").catch(() => {
    return;
  });
  if (dir)
    return dir;
  const home = await homeOf($);
  return home === "" ? "" : `${home}/.claude`;
}
async function newLines($, path) {
  const size = (await $.fs.stat(path).catch(() => {
    return;
  }))?.size;
  if (size === undefined)
    return;
  const before = seen?.path === path && seen.upTo <= size ? seen : { upTo: 0, hasGap: false };
  if (before.upTo === size)
    return "";
  const offset = Math.max(0, before.upTo - OVERLAP_BYTES, size - TITLE_TAIL_BYTES);
  const text = String(await $.fs.read(path, { offset, length: size - offset }));
  seen = { path, upTo: size, hasGap: before.hasGap || offset > before.upTo };
  return text;
}
async function searched($, root, id) {
  const argv = ["find", `${root}/projects`, "-maxdepth", "2", "-name", `${id}.jsonl`, "-exec", "grep", "-a", "-h", "-E", TITLE_LINE, "{}", "+"];
  return (await $.process.run(argv, { timeoutMs: LOOKUP_TIMEOUT_MS })).stdout;
}
async function lookUp($, id) {
  const path = await read($, transcript);
  const added = path.endsWith(`${id}.jsonl`) ? await newLines($, path) : undefined;
  const near = sidebarTitleOf(added ?? "");
  if (near !== undefined)
    return near;
  if (added !== undefined && (own.looked?.title !== undefined || seen?.hasGap !== true))
    return;
  if (await isWindows$1($))
    return;
  const root = await configRoot($, path);
  return root === "" ? undefined : sidebarTitleOf(await searched($, root, id));
}
async function nameSession($, id) {
  if (!isSessionId(id))
    return;
  if (own.id !== id)
    own = { id };
  const now = await $.clock.now();
  const before = own.looked;
  if (!isDue(before, now))
    return;
  own.looked = { ...before, at: now, misses: (before?.misses ?? 0) + 1 };
  try {
    const found = await lookUp($, id);
    const title = titleOf(found?.title ?? "");
    if (found === undefined || title === "" || own.id !== id || before?.isGiven === true && !found.isGiven)
      return;
    own.looked = { title, isGiven: found.isGiven, at: now, misses: 0 };
  } catch (error) {
    $.ui.log(`savvy-progress: no sidebar name for this chat this time (${String(error)})`, { to: "debug" });
  }
}

const NIGHT = ["night", "dusk"];
const LEAN = { dawn: 1, day: 0.4, dusk: 1, night: 0.6 };
const airOf = (sky) => ({
  isNight: NIGHT.includes(sky.phase),
  season: sky.season ?? "summer",
  wind: sky.wind ?? 0,
  lean: kindOf$1(sky.weather) === "clear" ? LEAN[sky.phase] : 0,
  ...sky.weather === undefined ? {} : { weather: sky.weather },
  ...sky.force === undefined ? {} : { force: sky.force },
  ...isWhite(sky) || sky.weather === "snow" ? { isWhite: isWhite(sky) } : {},
  ...sky.where === undefined || groundOf(sky) === "park" ? {} : { where: sky.where }
});
const isWet = (air) => air.weather === "rain" || air.weather === "storm";
const isSnowy = (air) => air.weather === "snow";

const BEATS = "01234567";
const ROUND$1 = BEATS.length;
const TIMED = "@";
const WORN = "^";
const at = (beats, isWorn = false) => `${TIMED}${beats}${isWorn ? WORN : ""}`;
const LAID = `${TIMED}${BEATS}=`;
const isTimed = (group) => group.startsWith(TIMED);
const bodyOf = (rects) => rects.filter((rect) => !isTimed(rect[5]));
const withoutWork = (rects) => rects.filter(([, , , , , group]) => !isTimed(group) || group.endsWith(WORN) || group === LAID);
const WALK$1 = { by: { la: [1, 0], lb: [0, 1], bd: [0, -1], bk: [-1, 0] }, held: [-1, 0] };
const STAND = { la: [0], lb: [0], bd: [0], bk: [-1, 0] };
const GAITS = {
  edit: { by: WALK$1.by, held: [0, -3, 0, -3, 0, -3, 0, 0], aside: [0, 1, 0, 1, 0, 1, 0, 0] },
  run: { by: { ...WALK$1.by, la: [1, 0, 1, 0, 1, 0, 1, 1], lb: [0, 1, 0, 1, 0, 1, 1, 1], bd: [0, -1, 0, -1, 0, -2, 0, -1] }, held: [-1, 0], aside: [0, 0, 1, 1, 1, 0, 0, 0] },
  read: { by: { ...STAND, bd: [0, 0, -1, -1, 0, 0, -1, -1], bk: [0, 0, -1, -1, 0, 0, -1, -1] }, held: [0, 0, -1, -1], aside: [0, 1, 0, 1, 1, 0, 0, 1] },
  search: { by: { la: [0, 1, 0, 1, 0, 1, 0, 0], lb: [1, 0, 1, 0, 1, 0, 0, 0], bd: [0, -2, 0, -2, 0, -2, 0, 0], bk: [0, -1, 0, -1, 0, -1, 0, 0] }, held: [-1, 0], aside: [-1, 1, -1, 1, -1, 1, 1, 1] },
  test: { by: { ...STAND, bd: [0, -1, -1, 0, 0, 0, -1, 0] }, held: [0, -1, -2, -1], aside: [0, 1, 1, 1, -1, -1, 0, 0] },
  save: { by: WALK$1.by, held: [0, 0, 0, -2, -2, -2, 0, 0], aside: [0, 0, 1, 1, 1, 1, 0, 0] },
  web: { by: { ...STAND, bd: [0, 0, 0, -1] }, held: [-1, -1, 0, 0], aside: [0, 0, 1, 1] },
  message: { by: { ...STAND, bd: [0, -1, 0, -2, 0, 0, 0, 0] }, held: [0, -1, -2, -3, 0, 0, 0, 0], aside: [0, 0, 0, -1, 1, 1, 0, 0] },
  agent: { by: { ...STAND, bd: [0, -1] }, held: [0, -2] },
  wait: { by: { ...STAND, la: [0, 1, 0, 1, 0, 0, 0, 0], bk: [0] }, held: [0] },
  other: { by: { ...STAND, bd: [0, 0, -1, -1] }, held: [0, 0, -1, -1] },
  ok: { by: { la: [0, 1, 0, 0], lb: [0, 0, 0, 1], bd: [-2, 0], bk: [0, -3] }, held: [-3, 0], aside: [0, 1, 0, -1] }
};
const LEGS = ["la", "lb"];
const turn = (way, beat) => way?.[beat % way.length] ?? 0;
function crabFrame(crab, beat, isWalking = false) {
  if (!crab.isMoving && !isWalking)
    return crab.rects.filter((rect) => !isTimed(rect[5]) || rect[5] === LAID);
  const now = (beat % ROUND$1 + ROUND$1) % ROUND$1;
  const gait = isWalking || crab.sign === undefined ? WALK$1 : GAITS[crab.sign] ?? WALK$1;
  const lean = isWalking ? 0 : turn(gait.aside, now) * (crab.side ?? 1);
  const rects = isWalking ? bodyOf(crab.rects) : crab.rects;
  return rects.flatMap(([x, y, wide, tall, c, group]) => {
    if (isTimed(group) && !group.includes(String(now)))
      return [];
    if (isTimed(group) && !group.endsWith(WORN))
      return [[x, y, wide, tall, c, group]];
    const part = isTimed(group) ? "bd" : group;
    return [[x + (LEGS.includes(part) ? 0 : lean), y - Math.min(y, turn(gait.by[part] ?? gait.held, now)), wide, tall, c, group]];
  });
}

const FOOT_CELL = { w: 8.4, h: 17 };
const realm = () => globalThis;
const SCALE = { usual: 2, least: 0.5, most: 5 };
let told$1;
function tellScreen(platform, screen) {
  told$1 = screen ?? (platform === "windows" ? { cell: FONTS.windows.w, scale: 1 } : undefined);
}
function screenScale() {
  const asked = realm().devicePixelRatio;
  return typeof asked === "number" && asked >= SCALE.least && asked <= SCALE.most ? asked : told$1?.scale ?? SCALE.usual;
}
const PROBE$1 = { chars: 20, off: 0.6 };
const FONTS = { windows: { font: "13px Consolas", w: 7.15 }, other: { font: '14px "Courier New"', w: FOOT_CELL.w } };
const isWindows = () => /^win/i.test(String(realm().navigator?.platform ?? "")) || /windows/i.test(String(realm().navigator?.userAgent ?? ""));
const widths = new Map;
function measured() {
  const { document } = realm();
  const { font, w } = isWindows() ? FONTS.windows : FONTS.other;
  if (!document?.body)
    return w;
  try {
    const probe = document.createElement("span");
    probe.style.font = font;
    probe.style.position = "absolute";
    probe.style.whiteSpace = "pre";
    probe.textContent = "0".repeat(PROBE$1.chars);
    document.body.appendChild(probe);
    const wide = probe.getBoundingClientRect().width / PROBE$1.chars;
    probe.remove();
    return Math.abs(wide - w) < PROBE$1.off ? wide : w;
  } catch {
    return w;
  }
}
function cellWidth() {
  if (told$1 !== undefined && !realm().document?.body)
    return told$1.cell;
  const scale = screenScale();
  const known = widths.get(scale) ?? measured();
  widths.set(scale, known);
  return known;
}
const snap = (points, scale = screenScale()) => Math.round(points * scale) / scale;
const ROOM$1 = { points: 52, rows: 26 };
const BIGGEST = 2;
const SPARE = 2;
function dotOf(size, scale = screenScale()) {
  const room = Math.max(1, Math.floor(ROOM$1.points * scale / ROOM$1.rows));
  const most = size < BIGGEST && room > SPARE ? room - 1 : room;
  return Math.max(1, Math.min(most, Math.round(size * scale))) / scale;
}

const FOOT_ROWS = { rest: 4, tall: 14 };
const CROWD = 4;
const BADGES_MAX = 12;
const BADGES_CROWD = 7;
const isStudded = ({ steps, helpers }) => steps.length > (helpers.length >= CROWD ? BADGES_CROWD : BADGES_MAX);
const STUD = { w: 5, h: 6 };
const FOOT_CEIL = 53;
const GROUND = 1;
const GRID$1 = { w: 30, feet: 26 };
const dotFor = (crab) => dotOf(crab.size);
const GAP = { most: 1.1, least: 0.3, by: 0.1 };
const GAP_FEW = 1.4;
const WORK_REACH = 4;
const EDGE_ROOM = 2;
const ROAD_FROM = 26;
const FLAG = { pole: 2, tall: 36, air: 1, clear: 2 };
const flagWide = (count) => count === undefined ? 0 : FLAG.pole + (count.length + FLAG.air) * cellWidth();
const CARD_OVER = 6;
const STEP_SPOT = { down: 0, tall: 16, half: 12 };
const crabsOf = (props) => [props.lead, ...props.helpers];
const sizesOf = (props) => [props.lead, ...props.helpers];
const halfOf = (dot) => GRID$1.w * dot / 2;
function seated(lead, dots, room) {
  const last = { [room.side]: lead, [-room.side]: lead };
  const placed = [];
  for (const dot of dots) {
    const fits = [room.side, -room.side].map((side) => ({ side, x: (last[side]?.x ?? lead.x) + side * room.gap * GRID$1.w * ((last[side]?.dot ?? lead.dot) + dot) / 2 })).find((at) => at.x - halfOf(dot) >= room.lo && at.x + halfOf(dot) <= room.hi);
    if (fits === undefined)
      return;
    last[fits.side] = { x: fits.x, dot };
    placed.push(fits.x);
  }
  return placed;
}
function helpersBeside(lead, dots, room) {
  const most = dots.length < CROWD ? GAP_FEW : GAP.most;
  const steps = Math.round((most - GAP.least) / GAP.by);
  for (let k = 0;k <= steps; k++) {
    const placed = seated(lead, dots, { ...room, gap: most - k * GAP.by });
    if (placed !== undefined)
      return placed;
  }
  const loose = seated(lead, dots, { ...room, lo: -1 / 0, hi: 1 / 0, gap: GAP.least }) ?? [];
  return loose.map((x, i) => Math.max(room.lo + halfOf(dots[i] ?? 1), Math.min(room.hi - halfOf(dots[i] ?? 1), x)));
}
function layout(props, cols) {
  const wide = cols * cellWidth();
  const leadDot = dotFor(props.lead);
  const cloth = flagWide(props.count);
  const from = ROAD_FROM;
  const to = Math.max(from, wide - EDGE_ROOM - cloth - FLAG.clear - halfOf(leadDot));
  const last = props.steps.length - 1;
  const steps = props.steps.map((_, i) => last <= 0 ? (from + to) / 2 : from + (to - from) * i / last);
  const want = props.stand < 0 ? (from + to) / 2 : from + (to - from) * props.stand;
  const lead = Math.max(EDGE_ROOM + halfOf(leadDot), Math.min(wide - EDGE_ROOM - halfOf(leadDot), want));
  const side = lead > (from + to) / 2 ? -1 : 1;
  const helpers = helpersBeside({ x: lead, dot: leadDot }, props.helpers.map(dotFor), { lo: EDGE_ROOM, hi: wide - EDGE_ROOM, side });
  const crabs = [lead, ...helpers];
  const rightest = Math.max(to + STEP_SPOT.half, ...crabs.map((x, i) => x + halfOf(dotFor(sizesOf(props)[i] ?? props.lead))));
  const flag = Math.min(wide - EDGE_ROOM - cloth, rightest + FLAG.clear);
  return { from, to, steps, lead, crabs, flag };
}
function crabGround(props, cols) {
  const lay = layout(props, cols);
  return sizesOf(props).map((crab, i) => ({ x: snap(lay.crabs[i] ?? 0), lift: GROUND, half: halfOf(dotFor(crab)), tall: GRID$1.feet * dotFor(crab) }));
}
function spots(props, cols) {
  const ground = crabGround(props, cols);
  const over = GROUND + Math.max(...ground.map((at) => at.tall)) + CARD_OVER;
  return {
    crabs: crabsOf(props).flatMap((crab, i) => {
      const at = ground[i];
      return at === undefined ? [] : [{ key: `c:${crab.id}`, lines: crab.lines, over, ...at }];
    }),
    steps: layout(props, cols).steps.map((x, i) => ({ key: `s:${i}`, x, lift: STEP_SPOT.down, lines: props.steps[i]?.lines ?? [], tall: STEP_SPOT.tall, half: STEP_SPOT.half, over }))
  };
}

const SCREEN = "#23213A";
const DAMP = "#9C6B3F";
const SANDY = { m: "#E4BE86", h: "#F6DDB0", d: "#B98A55" };
const dart = (x, y, beats) => [[x, y, 2, 1, WHITE, beats], [x, y + 1, 4, 1, WHITE, beats], [x, y + 2, 6, 1, WHITE, beats], [x + 1, y + 3, 2, 1, ORCHID$1.m, beats]];
const WORKS = {
  edit: [
    [25, 23, 9, 3, SANDY.m],
    [25, 23, 9, 1, SANDY.h],
    [28, 24, 2, 2, SANDY.d],
    [26, 19, 7, 4, SANDY.m, "234567"],
    [26, 19, 7, 1, SANDY.h, "234567"],
    [27, 15, 5, 4, SANDY.m, "4567"],
    [27, 15, 5, 1, SANDY.h, "4567"],
    [29, 17, 1, 2, SANDY.d, "4567"],
    [29, 10, 1, 5, SANDY.h, "67"],
    [30, 10, 3, 2, KILN$1.m, "6"],
    [30, 11, 3, 2, KILN$1.m, "7"]
  ],
  run: [
    [25, 16, 10, 8, STEEL.s],
    [26, 17, 8, 6, SCREEN],
    [27, 24, 6, 2, STEEL.d],
    [27, 18, 2, 1, IRIS$1.m],
    [30, 18, 3, 1, WHITE, "1234567"],
    [27, 19, 5, 1, WHITE, "234567"],
    [27, 20, 3, 1, WHITE, "34567"],
    [27, 21, 6, 1, MOSS$1.m, "567"],
    [27, 21, 1, 1, WHITE, "024"]
  ],
  search: [
    [25, 25, 10, 1, DAMP],
    [27, 24, 7, 1, SANDY.m],
    [28, 23, 5, 1, SANDY.h, "234567"],
    [29, 22, 3, 1, SANDY.h, "4567"],
    [26, 21, 1, 1, SANDY.h, "024"],
    [28, 18, 1, 1, SANDY.h, "024"],
    [31, 20, 1, 1, SANDY.h, "024"],
    [27, 18, 1, 1, SANDY.h, "135"],
    [30, 16, 1, 1, SANDY.h, "135"],
    [33, 21, 1, 1, SANDY.h, "135"],
    [29, 18, 3, 3, AMBER.m, "67"],
    [30, 17, 1, 5, AMBER.m, "6"],
    [28, 19, 5, 1, AMBER.m, "6"],
    [30, 19, 1, 1, WHITE, "67"]
  ],
  read: [
    [25, 21, 5, 4, WHITE],
    [30, 21, 5, 4, WHITE],
    [25, 25, 10, 1, TIDE$2.d],
    [30, 21, 1, 4, TIDE$2.d],
    [26, 22, 3, 1, STEEL.s],
    [26, 23, 2, 1, STEEL.s],
    [32, 22, 2, 1, STEEL.s],
    [32, 23, 2, 1, STEEL.s],
    [31, 18, 3, 3, WHITE, "3"],
    [29, 17, 2, 4, WHITE, "4"],
    [26, 18, 3, 3, WHITE, "5"]
  ],
  test: [
    [27, 21, 7, 5, STEEL.h],
    [29, 17, 3, 4, STEEL.h],
    [28, 16, 5, 1, STEEL.d],
    [28, 22, 5, 3, ORCHID$1.m, "0123"],
    [28, 22, 5, 3, MOSS$1.m, "4567"],
    [30, 19, 1, 3, ORCHID$1.m, "13"],
    [30, 19, 1, 3, MOSS$1.m, "57"],
    [30, 14, 1, 1, ORCHID$1.m, "0"],
    [31, 12, 2, 2, ORCHID$1.m, "1"],
    [29, 13, 1, 1, ORCHID$1.m, "2"],
    [30, 11, 2, 2, ORCHID$1.m, "3"],
    [31, 14, 1, 1, MOSS$1.m, "4"],
    [29, 12, 2, 2, MOSS$1.m, "5"],
    [31, 13, 1, 1, MOSS$1.m, "6"],
    [30, 11, 2, 2, MOSS$1.m, "7"]
  ],
  save: [
    [25, 21, 10, 5, WOOD$1.m],
    [25, 21, 10, 1, WOOD$1.d],
    [29, 21, 2, 2, AMBER.m],
    [25, 18, 10, 3, WOOD$1.m, "0167"],
    [25, 18, 10, 1, AMBER.d, "0167"],
    [25, 15, 10, 2, WOOD$1.m, "2345"],
    [25, 15, 10, 1, AMBER.d, "2345"],
    [26, 19, 8, 2, AMBER.m, "2345"],
    [29, 10, 2, 2, AMBER.m, "2"],
    [29, 13, 2, 2, AMBER.m, "3"],
    [29, 17, 2, 2, WHITE, "4"]
  ],
  web: [
    [27, 15, 6, 8, TIDE$2.m],
    [26, 16, 8, 6, TIDE$2.m],
    [29, 23, 2, 2, WOOD$1.m],
    [27, 25, 6, 1, WOOD$1.d],
    [26, 17, 2, 3, MOSS$1.m, "01"],
    [30, 19, 3, 2, MOSS$1.m, "01"],
    [27, 17, 3, 3, MOSS$1.m, "23"],
    [32, 19, 2, 2, MOSS$1.m, "23"],
    [29, 17, 3, 3, MOSS$1.m, "45"],
    [26, 20, 2, 1, MOSS$1.m, "45"],
    [31, 17, 3, 3, MOSS$1.m, "67"],
    [27, 20, 3, 2, MOSS$1.m, "67"]
  ],
  message: [
    [26, 21, 8, 5, WHITE, "01"],
    [26, 21, 2, 1, ORCHID$1.m, "01"],
    [32, 21, 2, 1, ORCHID$1.m, "01"],
    [28, 22, 4, 1, ORCHID$1.m, "01"],
    ...dart(26, 22, "23"),
    ...dart(27, 18, "4"),
    ...dart(28, 14, "5"),
    ...dart(29, 10, "6")
  ],
  agent: [
    [26, 11, 1, 15, SANDY.h],
    [25, 25, 3, 1, SANDY.d],
    [27, 11, 4, 4, KILN$1.m, "0246"],
    [31, 12, 4, 3, KILN$1.d, "0246"],
    [27, 12, 4, 4, KILN$1.m, "1357"],
    [31, 11, 3, 4, KILN$1.d, "1357"]
  ],
  wait: [
    [26, 15, 8, 1, WOOD$1.m],
    [26, 25, 8, 1, WOOD$1.m],
    [27, 16, 6, 4, STEEL.h],
    [29, 20, 2, 1, STEEL.h],
    [27, 21, 6, 4, STEEL.h],
    [28, 17, 4, 2, AMBER.m, "01"],
    [28, 18, 4, 1, AMBER.m, "234"],
    [29, 19, 2, 1, AMBER.m, "01234567"],
    [29, 21, 1, 4, AMBER.m, "0123456"],
    [28, 24, 4, 1, AMBER.m, "234567"],
    [28, 23, 4, 1, AMBER.m, "567"]
  ],
  other: [
    [27, 18, 6, 5, TIDE$2.m],
    [28, 17, 4, 1, TIDE$2.d],
    [33, 19, 1, 2, TIDE$2.d],
    [26, 23, 8, 1, INK$1],
    [28, 24, 4, 2, KILN$1.m, "0246"],
    [27, 24, 3, 2, KILN$1.m, "1357"],
    [29, 25, 2, 1, AMBER.m],
    [33, 16, 1, 2, WHITE, "04"],
    [32, 14, 1, 2, WHITE, "15"],
    [33, 12, 1, 2, WHITE, "26"],
    [32, 10, 1, 1, WHITE, "37"]
  ]
};
const BLINK = "5";
const EYES = [{ from: 8, to: 12 }, { from: 18, to: 22 }];
const LID = { top: 11, foot: 14 };
const SHELL = { x: 15, y: 13 };
function lids(rects) {
  const shell = rects.filter(([x, y, w, h, , part]) => part === "bd" && SHELL.x >= x && SHELL.x < x + w && SHELL.y >= y && SHELL.y < y + h).at(-1)?.[4];
  if (shell === undefined || shell === INK$1)
    return [];
  const shut = EYES.map((eye) => {
    const own = rects.filter(([x, y, w, h, c]) => c === INK$1 && x >= eye.from && x + w <= eye.to && y >= LID.top && y + h <= LID.foot);
    const [left, right] = [Math.min(...own.map(([x]) => x)), Math.max(...own.map(([x, , w]) => x + w))];
    const [top, foot] = [Math.min(...own.map(([, y]) => y)), Math.max(...own.map(([, y, , h]) => y + h))];
    return own.length === 0 || foot - top < 2 ? undefined : [[left, top, right - left, foot - top - 1, shell, at(BLINK, true)], [left, foot - 1, right - left, 1, INK$1, at(BLINK, true)]];
  });
  return shut.flatMap((lid) => lid ?? []);
}
const BADGE$1 = 9;
function workSide(laid, cols, seat) {
  const ground = crabGround(laid, cols);
  const own = ground[seat];
  const lead = ground[0];
  const helper = ground[1];
  if (own === undefined || lead === undefined)
    return { side: 1, isFree: () => false };
  const away = seat === 0 ? lead.x - (helper?.x ?? -1 / 0) : own.x - lead.x;
  const { flag, steps } = layout(laid, cols);
  const end = laid.count === undefined ? cols * cellWidth() : flag - FLAG.clear;
  const reach = own.half + WORK_REACH * dotFor((seat === 0 ? laid.lead : laid.helpers[seat - 1]) ?? laid.lead);
  const isInside = (side) => side > 0 ? own.x + reach <= end : own.x - reach >= 0;
  const inner = own.half - REACH_IN * own.half * 2 / GRID$1.w;
  const isClear = (side) => isStudded(laid) || steps.every((x) => (x - own.x) * side < inner - BADGE$1 || (x - own.x) * side > reach + BADGE$1);
  const sides = away < 0 ? [-1, 1] : [1, -1];
  const isFree = (side) => isInside(side) && isClear(side);
  return { side: sides.find(isFree) ?? sides.find(isInside) ?? sides[0] ?? 1, isFree };
}
const REACH_IN = 5;
const flipped = (rects) => rects.map(([x, ...rest]) => [GRID$1.w - x - rest[1], ...rest]);
function atWork(props, laid) {
  const own = (crab, seat) => {
    if (!crab.isMoving)
      return crab;
    const { side } = workSide(laid, props.cols, seat);
    const isPlain = seat > 0 && props.helpers.length >= CROWD;
    const pieces = isPlain || crab.sign === undefined ? [] : WORKS[crab.sign] ?? [];
    const work = pieces.map(([x, y, w, h, c, beats = BEATS]) => [x, y, w, h, c, at(beats)]);
    return { ...crab, side, rects: [...crab.rects, ...lids(crab.rects), ...side > 0 ? work : flipped(work)] };
  };
  return { ...props, lead: own(props.lead, 0), helpers: props.helpers.map((crab, i) => own(crab, i + 1)) };
}

const BODY$1 = "bd";
const SNOW_LOW = 12;
function ledges(rects) {
  const tops = Array.from({ length: GRID$1.w }, (_, x) => Math.min(...rects.flatMap(([left, top, w, , c, part]) => part === BODY$1 && !c.startsWith("rgba") && x >= left && x < left + w ? [top] : [])));
  const runs = [];
  for (const [x, y] of tops.entries()) {
    if (y > SNOW_LOW)
      continue;
    const last = runs.at(-1);
    if (last !== undefined && last.y === y && last.x + last.w === x)
      last.w += 1;
    else
      runs.push({ x, y, w: 1 });
  }
  return runs;
}
const snowOn = (rects) => ledges(rects).flatMap(({ x, y, w }) => [[x, y, w, 1, WHITE, BODY$1], ...w > 3 ? [[x + 1, y + 1, w - 2, 1, WHITE, BODY$1]] : []]);
const DROP = { h: 2, falls: 4 };
function rainOff(rects) {
  const runs = ledges(rects);
  const [first, last] = [runs[0], runs.at(-1)];
  if (first === undefined || last === undefined)
    return [];
  return [{ x: first.x - 1, y: first.y, from: 0 }, { x: last.x + last.w, y: last.y, from: 3 }].flatMap(({ x, y, from }) => Array.from({ length: DROP.falls }, (_, k) => [x, Math.min(y + k * DROP.falls, GRID$1.feet - DROP.h), 1, DROP.h, TIDE$2.m, at(String((from + k) % 8))]));
}
const GLOW$1 = { far: "rgba(255,190,90,0.13)", near: "rgba(255,205,110,0.26)" };
const LANTERN = [
  [27, 16, 6, 1, INK$1, LAID],
  [29, 15, 2, 1, INK$1, LAID],
  [27, 17, 1, 7, INK$1, LAID],
  [32, 17, 1, 7, INK$1, LAID],
  [27, 24, 6, 2, INK$1, LAID],
  [28, 17, 4, 7, AMBER.m, LAID],
  [29, 19, 2, 4, "#FFF1C2", LAID]
];
const ROUND = { far: [[9, 4], [11, 7], [13, 9], [16, 10], [22, 9], [24, 8]], near: [[14, 4], [16, 6], [22, 5]] };
const MIDDLE = 30;
const LIGHT = ["far", "near"].flatMap((part) => ROUND[part].map(([y, half], i) => [MIDDLE - half, y, half * 2, (ROUND[part][i + 1]?.[0] ?? GRID$1.feet) - y, GLOW$1[part], LAID]));
const GLASSES = [[7, 11, 6, 4, INK$1, BODY$1], [17, 11, 6, 4, INK$1, BODY$1], [13, 12, 4, 1, INK$1, BODY$1], [8, 12, 2, 1, TIDE$2.m, BODY$1], [18, 12, 2, 1, TIDE$2.m, BODY$1]];
const FINE = [undefined, "clear", "cloudy"];
const isSunny = (air, phase) => phase === "day" && air.season !== "winter" && FINE.includes(air.weather);
function inWeather(props, laid, phase) {
  const { air } = props;
  const wet = (rects) => isSnowy(air) ? [...rects, ...snowOn(bodyOf(rects))] : isWet(air) ? [...rects, ...rainOff(bodyOf(rects))] : rects;
  const { side, isFree } = workSide(laid, props.cols, 0);
  const far = side > 0 ? -1 : 1;
  const isLamp = phase === "night" && !isWet(air) && isFree(far);
  const turned = (rects) => far > 0 ? rects : flipped(rects);
  const isShaded = !props.lead.isMoving && props.lead.sign !== "ask" && props.lead.sign !== "bad" && isSunny(air, phase);
  const lead = [...isLamp ? turned(LIGHT) : [], ...wet(props.lead.rects), ...isShaded ? GLASSES : [], ...isLamp ? turned(LANTERN) : []];
  return { ...props, lead: { ...props.lead, rects: lead }, helpers: props.helpers.map((crab) => ({ ...crab, rects: wet(crab.rects) })) };
}
function cheering(props) {
  const own = (crab) => ({ ...crab, isMoving: true, sign: "ok", side: 1, rects: withoutWork(crab.rects) });
  return { ...props, lead: own(props.lead), helpers: props.helpers.map(own) };
}

const SOLID$1 = /^#[0-9a-f]{6}$/i;
function grown(may, wide, tall, from) {
  let [left, top, right, foot] = [from.x, from.y, from.x, from.y];
  const isRow = (y) => {
    if (y < 0 || y >= tall)
      return false;
    for (let x = left;x <= right; x++)
      if (may[y * wide + x] !== 1)
        return false;
    return true;
  };
  const isColumn = (x) => {
    if (x < 0 || x >= wide)
      return false;
    for (let y = top;y <= foot; y++)
      if (may[y * wide + x] !== 1)
        return false;
    return true;
  };
  const across = () => {
    while (isColumn(right + 1))
      right += 1;
    while (isColumn(left - 1))
      left -= 1;
  };
  if (from.isWideFirst)
    across();
  while (isRow(foot + 1))
    foot += 1;
  while (isRow(top - 1))
    top -= 1;
  across();
  return [left, top, right - left + 1, foot - top + 1];
}
function needed(boxes, todo, wide) {
  const own = boxes.map(([x, y, w, h]) => todo.filter((at) => at % wide >= x && at % wide < x + w && at >= y * wide && at < (y + h) * wide));
  const times = new Map;
  for (const at of own.flat())
    times.set(at, (times.get(at) ?? 0) + 1);
  return boxes.filter((_, i) => {
    const mine = own[i] ?? [];
    if (mine.some((at) => times.get(at) === 1))
      return true;
    for (const at of mine)
      times.set(at, (times.get(at) ?? 0) - 1);
    return false;
  });
}
function covering(grid) {
  const [tall, wide] = [grid.length, Math.max(0, ...grid.map((row) => row.length))];
  const sizes = new Map;
  for (const row of grid)
    for (const c of row)
      if (c !== undefined)
        sizes.set(c, (sizes.get(c) ?? 0) + 1);
  const order = [...sizes].sort(([a, m], [b, n]) => n - m || (a < b ? -1 : 1)).map(([c]) => c);
  const boxes = [];
  const rest = new Set(order);
  for (const c of order) {
    rest.delete(c);
    const isSolid = SOLID$1.test(c);
    const may = new Uint8Array(wide * tall);
    const todo = [];
    grid.forEach((row, y) => row.forEach((under, x) => {
      if (under === c)
        todo.push(y * wide + x);
      if (under === c || isSolid && under !== undefined && rest.has(under) && SOLID$1.test(under))
        may[y * wide + x] = 1;
    }));
    const done = new Uint8Array(wide * tall);
    const own = [];
    for (const at of todo) {
      if (done[at] === 1)
        continue;
      const from = { x: at % wide, y: Math.floor(at / wide) };
      const [one, two] = [grown(may, wide, tall, { ...from, isWideFirst: true }), grown(may, wide, tall, { ...from, isWideFirst: false })];
      const [x, y, w, h] = one[2] * one[3] >= two[2] * two[3] ? one : two;
      for (let row = y;row < y + h; row++) {
        done.fill(1, row * wide + x, row * wide + x + w);
        if (!isSolid)
          may.fill(0, row * wide + x, row * wide + x + w);
      }
      own.push([x, y, w, h, c]);
    }
    boxes.push(...needed(own, todo, wide));
  }
  return boxes;
}
const KEPT_MOST = 400;
const kept$1 = new Map;
function spriteBoxes(rows, map) {
  const key = `${rows.join("/")} ${JSON.stringify(map)}`;
  const known = kept$1.get(key);
  if (known !== undefined)
    return known;
  const boxes = covering(rows.map((row) => [...row].map((ch) => map[ch])));
  if (kept$1.size >= KEPT_MOST)
    kept$1.clear();
  kept$1.set(key, boxes);
  return boxes;
}
const seeded = (i, salt) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const meets = (x, half, spans) => spans.some(([from, to]) => x + half > from && x - half < to);

const CAN_FAIL = ["edit", "run", "test", "save"];
function callSign(run) {
  const kind = run.lastKind ?? "other";
  const last = run.history?.at(-1);
  if (last?.endAt === undefined)
    return kind;
  if (last.isError === true && CAN_FAIL.includes(kind))
    return "bad";
  return kind === "test" && last.isError === false ? "ok" : kind;
}
const ENDS = { done: "ok", failed: "bad", waiting: "wait", silent: "wait" };
const helperSign = ({ run, motion }) => isWorking$1(run) && motion !== "leave" ? callSign(run) : ENDS[kindOf$4(run)];
const RESTS$1 = { sleeping: "sleep", working: "other", happy: "ok", worried: "bad" };
const leadSign = (spec) => {
  const main = spec.crew.find((a) => a.isMain === true);
  if (spec.isAsking === true)
    return "ask";
  return main === undefined ? RESTS$1[spec.mood] : callSign(main);
};

const FOOT_STEPS_MAX = 24;
const FOOT_HELPERS_MAX = 5;
const BODY = "bd";
const SPAN = 64;
const OFF = 8;
function* pixelsOf$1([x, y, wide, tall]) {
  for (let row = y;row < y + tall; row++)
    for (let col = x;col < x + wide; col++)
      yield (row + OFF) * SPAN + col + OFF;
}
function covered(top, part) {
  const grid = Array.from({ length: SPAN }, (_, y) => Array.from({ length: SPAN }, (__, x) => top.get(y * SPAN + x)));
  return covering(grid).map(([x, y, wide, tall, c]) => [x - OFF, y - OFF, wide, tall, c, part]);
}
const RGBA = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/;
const HEX = /^#[0-9a-f]{6}$/i;
function over(c, under) {
  const glass = RGBA.exec(c);
  if (glass === null || under === undefined || !HEX.test(under))
    return c;
  const alpha = Number(glass[4]);
  const part = (i) => {
    const below = Number.parseInt(under.slice(1 + i * 2, 3 + i * 2), 16);
    return Math.round(Number(glass[i + 1]) * alpha + below * (1 - alpha)).toString(16).padStart(2, "0");
  };
  return `#${part(0)}${part(1)}${part(2)}`;
}
const MERGED_MOST = 60;
const known = new Map;
function merged(rects) {
  const key = JSON.stringify(rects);
  const boxes = known.get(key) ?? fewer(rects);
  if (known.size >= MERGED_MOST)
    known.clear();
  known.set(key, boxes);
  return boxes;
}
function fewer(rects) {
  const owner = new Map;
  const seen = new Map;
  const inks = new Map;
  for (const rect of rects) {
    const mine = inks.get(rect[5]) ?? new Map;
    inks.set(rect[5], mine);
    for (const key of pixelsOf$1(rect)) {
      const c = over(rect[4], seen.get(key));
      seen.set(key, c);
      mine.set(key, c);
      owner.set(key, rect[5]);
    }
  }
  return [...new Set([BODY, ...rects.map((rect) => rect[5])])].flatMap((part) => {
    const top = new Map([...inks.get(part) ?? []].filter(([key]) => part === BODY || owner.get(key) === part));
    return covered(top, part);
  });
}
const metaOf = (run) => run === undefined ? "" : [hasModelName(run) ? modelName(run.model) : "", run.effort === undefined ? "" : effortWord(run.effort)].filter(Boolean).join(" · ");
function plain(lines, who = { name: "", isLive: false }) {
  const card = t().stripCard;
  const job = who.run === undefined ? "" : jobWord(who.run);
  const generic = who.run === undefined ? "" : t().rowDoing[who.run.lastKind ?? "other"];
  return lines.map(({ text, label, isBold }) => {
    if (isBold === true) {
      const meta = text.startsWith(`${who.name} · `) ? text.slice(who.name.length + 3) : metaOf(who.run);
      return { text: text.startsWith(`${who.name} · `) ? who.name : text, isBold, ...meta === "" ? {} : { meta } };
    }
    if (label === undefined)
      return text === job ? { text, tone: "suggestion" } : { text };
    if (label !== card.doing || !who.isLive)
      return { text, label };
    return { text: text === generic || text === "" ? who.run?.lastPlain || text : text, label, isLive: true };
  });
}
const standsAs = (helper, run) => run === undefined ? { size: sizeOf$3(helper), rects: merged(crabRects({ ...dressOf(helper), look: lookOf$2(helper) })) } : { size: OUTSIDE_SIZE, rects: merged(runRects(run)) };
const signed = (sign) => sign === undefined ? {} : { sign };
function footOf(spec, cols) {
  const props = crewOf$1(spec, cols);
  return inWeather(atWork(props, props), props, spec.sky.phase);
}
function crewOf$1(spec, cols) {
  const lay = layoutOf$1(spec);
  const now = spec.now ?? 0;
  const steps = spec.steps.length > FOOT_STEPS_MAX ? [] : spec.steps;
  const main = spec.crew.find((a) => a.isMain === true);
  const outside = outsideCrabs(spec.outside, now);
  const shown = spec.helpers ?? [];
  const enrich = spec.outside?.enrich ?? {};
  return {
    cols,
    air: airOf(spec.sky),
    isLively: spec.mood === "working" && spec.isAsking !== true,
    steps: steps.map((step, i) => ({ state: isDone$1(step) ? "done" : i === lay.standIndex && step.status === "in_progress" ? "now" : "next", lines: plain(stoneLines(step, i, lay)) })),
    stand: spec.steps.length === 0 ? -1 : lay.standIndex / Math.max(1, spec.steps.length - 1),
    ...spec.steps.length === 0 ? {} : { count: `${lay.standIndex + 1}/${spec.steps.length}` },
    lead: { id: "lead", size: LEAD_SIZE, rects: merged(crabRects(leadDress(spec))), lines: plain(leadCard(spec), { name: t().stripCard.main, run: main, isLive: main !== undefined }), isMoving: main !== undefined && spec.isAsking !== true, isNew: false, isLeaving: false, landsIn: 0, sign: leadSign(spec) },
    helpers: [...shown.slice(Math.max(0, shown.length - (FOOT_HELPERS_MAX - outside.length))).map((helper) => ({
      id: helper.run.id,
      ...standsAs(helper.run, enrich[helper.run.id]),
      lines: enrichedLines(plain(linesOf$1(helper, now), { name: lookOf$2(helper.run).name, run: helper.run, isLive: isWorking$1(helper.run) && helper.motion !== "leave" }), { run: enrich[helper.run.id], hasLog: spec.outside?.hasLog === true }),
      isMoving: isWorking$1(helper.run) && helper.motion !== "leave",
      isNew: helper.motion === "arrive",
      isLeaving: helper.motion === "leave",
      landsIn: 0,
      ...signed(helperSign(helper))
    })), ...outside.map((crab) => ({ ...crab, rects: merged(crab.rects) }))]
  };
}

const CUE_MS = { step: 2700, done: 6000 };
function cueNow(last, seen) {
  const kind = seen.isAllDone ? "done" : "step";
  const isOn = last !== null && seen.now - last.at < CUE_MS[last.kind];
  const isNew = seen.ticked.some((step) => last?.steps.includes(step) !== true) || kind === "done" && seen.ticked.length > 0 && last?.kind !== "done";
  if (!isNew)
    return isOn ? last : null;
  return { id: `${kind}-${seen.now}`, kind, steps: [...seen.ticked], at: seen.now };
}

const cells = (n) => Math.round(n * 1000) / 1000;
const ASIDE = 0.125;
function ink$1(ui, rows, box) {
  const { Box } = ui;
  const scale = screenScale();
  const wide = cellWidth();
  const [left, foot] = [snap(box.x, scale), snap(box.lift, scale)];
  const across = Math.max(1 / scale, snap(box.x + box.w, scale) - left);
  const tall = Math.max(1 / scale, snap(box.lift + box.h, scale) - foot);
  const aside = ASIDE / scale;
  return h(Box, {
    key: box.key,
    position: "absolute",
    left: cells((left + aside) / wide),
    top: cells(rows - (foot + tall - aside) / FOOT_CELL.h),
    width: cells(across / wide),
    height: cells(tall / FOOT_CELL.h),
    backgroundColor: box.c
  });
}

const EDGE$1 = 12;
const MARK_CLEAR = 15;
const STUD_CLEAR = STUD.w / 2 + 3;
function clearOf(laid, cols, isBehind = false) {
  const lay = layout(laid, cols);
  const isLow = isStudded(laid);
  const clear = isLow ? STUD_CLEAR : MARK_CLEAR;
  return [
    ...crabGround(laid, cols).map((at) => [at.x - at.half, at.x + at.half]),
    ...laid.count === undefined ? [] : [[lay.flag - FLAG.clear, lay.flag + flagWide(laid.count)]],
    ...isLow && isBehind ? [] : lay.steps.map((x) => [x - clear, x + clear])
  ];
}
const MARKS$1 = {
  shade: { half: 26, lift: 6, dot: 2 },
  castle: { half: 24, lift: 4, dot: 2 },
  fire: { half: 18, lift: 4, dot: 2 }
};
const WARM = ["spring", "summer"];
const OWN$1 = {
  park: { shade: "cat", castle: "cart", fire: "brazier" },
  meadow: { shade: "sheep", castle: "tent", fire: "fire" },
  sand: { shade: "camel", castle: "tent", fire: "fire" }
};
function standing(mark, air) {
  const ground = groundOf(air);
  if (mark === "castle" && isWhite(air))
    return "snowcrab";
  if (ground !== "beach")
    return OWN$1[ground][mark];
  return mark === "shade" ? WARM.includes(air.season) && !isWhite(air) ? "umbrella" : "boat" : mark;
}
const hearth = (air) => MARKS$1.fire.lift + (BIG[standing("fire", air)].length - 1) * dotOf(MARKS$1.fire.dot);
const TRIES = 24;
const PLACED = [["shade", 41], ["castle", 42], ["fire", 43]];
function landmarks(laid, cols) {
  const wide = cols * cellWidth();
  const taken = clearOf(laid, cols, true);
  const found = {};
  for (const [name, salt] of PLACED) {
    const { half } = MARKS$1[name];
    const x = Array.from({ length: TRIES }, (_, k) => EDGE$1 + half + seeded(k, salt) * (wide - 2 * (EDGE$1 + half))).find((at) => at - half >= EDGE$1 && !meets(at, half, taken));
    if (x === undefined)
      continue;
    found[name] = x;
    taken.push([x - half, x + half]);
  }
  return found;
}
const landmarkSpans = (at) => Object.entries(at).map(([name, x]) => [x - MARKS$1[name].half, x + MARKS$1[name].half]);

const lettersIn = (inks) => Object.fromEntries(Object.entries(LETTERS).map(([letter, name]) => [letter, inks[name]]));
const ROWS$4 = {
  far: { lift: 20, stray: 5, gap: 46, dot: 1, things: ["ripple", "tuft", "pebbles", "sprig", "ripple", "rock", "star", "drift"], salt: 0 },
  mid: { lift: 9, stray: 6, gap: 54, dot: 1.5, things: ["tuft", "shell", "ripple", "flower", "pebbles", "sprig", "rock", "star"], salt: 1 },
  near: { lift: GROUND, stray: 2, gap: 40, dot: 2, things: ["tuft", "sprig", "conch", "tuft", "flower", "rock", "shell", "tuft", "drift", "star"], salt: 2 }
};
const ROOM = 2;
function thing(ui, at) {
  const left = snap(at.x - at.wide * at.dot / 2);
  return at.boxes.map(([x, y, w, h, c], k) => ink$1(ui, at.rows ?? FOOT_ROWS.rest, { key: `${at.key}-${k}`, x: left + x * at.dot, lift: at.lift + (at.tall - y - h) * at.dot, w: w * at.dot, h: h * at.dot, c }));
}
function grovesOf(ui, { cols, laid, air, inks }, row) {
  const wide = cols * cellWidth();
  const taken = [...clearOf(laid, cols, row !== "near"), ...landmarkSpans(landmarks(laid, cols))];
  const letters = lettersIn(inks);
  const { lift, stray, gap, things, salt } = ROWS$4[row];
  const dot = dotOf(ROWS$4[row].dot);
  const drawn = [];
  for (let x = EDGE$1 + seeded(salt, 9) * gap, i = 0;x < wide - EDGE$1; i++, x += gap * (0.6 + seeded(i, 13 + salt) * 0.8)) {
    const kind = lying(things[Math.floor(seeded(i, 11 + salt) * things.length)] ?? "sprig", air);
    if (kind === undefined)
      continue;
    const rows = LOW[kind];
    const across = rows[0]?.length ?? 0;
    const half = across * dot / 2;
    if (meets(x, half + ROOM, taken) || x - half < EDGE$1 || x + half > wide - EDGE$1)
      continue;
    drawn.push(...thing(ui, { key: `${row}${i}`, x, lift: lift + Math.round(seeded(i, 15 + salt) * stray), dot, boxes: spriteBoxes(rows, letters), tall: rows.length, wide: across }));
  }
  return drawn;
}

const ARRIVE_MS = 2600;
({ boxes: spriteBoxes(["..ppppp..", ".pwppppp.", "pwpppppdd", "pwpppppdd", "ppppppddd", "ppppppddd", ".pppppdd.", "..ppddd..", "...ddd...", "....d...."], { p: "#E07BC0", w: "#F3B9DD", d: "#B4588F" }), tall: 10, wide: 9, dot: 2 });

const TAKES$1 = { day: 0.05, dawn: 0.12, dusk: 0.15, night: 0.2 };
const SOLID = /^#[0-9a-f]{6}$/i;
function inLight(props, phase, inks) {
  const lit = (rects) => rects.map(([x, y, w, h, c, part]) => [x, y, w, h, SOLID.test(c) ? mix(c, inks.sand2, TAKES$1[phase]) : c, part]);
  const own = (crab) => ({ ...crab, rects: lit(crab.rects) });
  return { ...props, lead: own(props.lead), helpers: props.helpers.map(own) };
}
const STRIPS = [{ alpha: 0.38, by: 0 }, { alpha: 0.28, by: 0.2 }, { alpha: 0.16, by: 0.44 }];
const SHADOW = { tall: 2.5, wide: 0.86, thins: 0.2 };
const shadowOf = (ui, { lean }, at) => STRIPS.slice(0, lean === 0 ? 1 : STRIPS.length).map(({ alpha, by }, k) => {
  const reach = at.half * (SHADOW.wide - k * SHADOW.thins);
  return ink$1(ui, at.rows, { key: `${at.key}${k}`, x: at.x - reach + at.half * 2 * by * lean, lift: GROUND + 1 + k * SHADOW.tall, w: reach * 2, h: SHADOW.tall, c: `rgba(0,0,0,${alpha})` });
});
const shadows = (ui, scene, off = []) => crabGround(scene.laid, scene.cols).flatMap(({ x, half }, i) => off[i] === null ? [] : shadowOf(ui, scene.air, { key: `cast${i}`, x: x + (off[i] ?? 0), half, rows: FOOT_ROWS.rest }));

const TIDE = "#23629C";
const KILN = "#C2582C";
const IRIS = "#6243C4";
const LAGOON = "#10696E";
const MOSS = "#1F7A45";
const ORCHID = "#A2317B";
const FLARE = "#C0263B";
const WOOD = "#8A5A2B";
const SIGN_INK = { paper: "#F4EFE3", rim: "#17162A", amber: "#F2B632", dark: "#1B1830" };
const MAP = { b: TIDE, o: KILN, v: IRIS, l: LAGOON, g: MOSS, p: ORCHID, r: FLARE, w: WOOD, a: "#E0A326", k: SIGN_INK.dark, s: "#9AA3AE", t: "#F0C9A0", z: SIGN_INK.paper };
const PICTURES = {
  read: [
    [".........", "bbbb.bbbb", "b..bbb..b", "b.sbbbs.b", "b..bbb..b", "bbbbbbbbb", "....b...."],
    [".....bb..", "bbbbb.bbb", "b..bb.b.b", "b.sbbbs.b", "b..bbb..b", "bbbbbbbbb", "....b...."]
  ],
  search: [
    [".lll.....", "l...l....", "l.s.l....", "l...l....", ".lll.....", "....ll...", ".....ll.."],
    ["...lll...", "..l...l..", "..l.s.l..", "..l...l..", "...lll...", "......ll.", ".......ll"]
  ],
  edit: [
    [".....oo..", "....oooo.", "...oooo..", "..oooo...", "..too....", "..kt.....", "bb......."],
    [".......oo", "......ooo", ".....ooo.", "....ooo..", "....to...", "....k....", "bbbb....."]
  ],
  run: [
    [".........", "vv.......", ".vv......", "..vv.....", ".vv......", "vv..vvvv.", "........."],
    [".........", "vv.......", ".vv......", "..vv.....", ".vv......", "vv.......", "........."]
  ],
  test: [
    ["..kkkkk..", "...k.k...", "...k.k...", "..k...k..", ".kgggggk.", "kgggagggk", ".kkkkkkk."],
    ["..kkkkk..", "...k.k...", "...k.k...", "..kg..k..", ".kggaggk.", "kgagggggk", ".kkkkkkk."]
  ],
  save: [
    [".........", ".wwwwwww.", "wwwwwwwww", "kkkkakkkk", "wwwwawwww", "wwwwwwwww", "kkkkkkkkk"],
    [".wwwwwww.", "wwwwwwwww", "k.a.a.a.k", "kkkkakkkk", "wwwwawwww", "wwwwwwwww", "kkkkkkkkk"]
  ],
  web: [
    ["..bbbbb..", ".bbggbbb.", "bgggbbbgb", "bbggbbggb", "bbbgbbbgb", ".bbbbgbb.", "..bbbbb.."],
    ["..bbbbb..", ".bbbbggb.", "bgbbgggbb", "bggbbggbb", "bgbbbbgbb", ".bgbbbbb.", "..bbbbb.."]
  ],
  message: [
    [".........", "ppppppppp", "pp.....pp", "p.pp.pp.p", "p...p...p", "p.......p", "ppppppppp"],
    ["ppppppppp", "pp.....pp", "p.pp.pp.p", "p...p...p", "p.......p", "ppppppppp", "........."]
  ],
  agent: [
    ["oo.....oo", "o.......o", "oo.ooo.oo", "..okoko..", ".ooooooo.", "..ooooo..", "..o...o.."],
    [".........", "oo.....oo", "oo.ooo.oo", "o.okoko.o", ".ooooooo.", "..ooooo..", ".o.....o."]
  ],
  wait: [
    [".wwwwwww.", "..kaaak..", "...kak...", "....k....", "...k.k...", "..k.a.k..", ".wwwwwww."],
    [".wwwwwww.", "..k...k..", "...kak...", "....a....", "...kak...", "..kaaak..", ".wwwwwww."]
  ],
  other: [
    [".........", "vv.......", "vv.vv....", "...vv.vv.", "......vv.", ".........", "........."],
    [".........", "......vv.", "...vv.vv.", "vv.vv....", "vv.......", ".........", "........."]
  ],
  ok: [[".........", ".......gg", "......ggg", "gg...ggg.", "ggg.ggg..", ".ggggg...", "..ggg...."]],
  bad: [[".rr...rr.", ".rrr.rrr.", "..rrrrr..", "...rrr...", "..rrrrr..", ".rrr.rrr.", ".rr...rr."]],
  sleep: [
    ["......zzz", ".......z.", "......zzz", "zzz......", ".z.......", "zzz......", "........."],
    [".....zzz.", "......z..", ".....zzz.", ".........", ".zzz.....", "..z......", ".zzz....."]
  ],
  ask: [["..kkkkk..", ".kkk.kkk.", ".....kkk.", "....kkk..", "...kkk...", ".........", "...kkk..."]]
};
const WIDE = 9;
const TALL = 7;
const pictureOf = (sign, isUp) => {
  const frames = PICTURES[sign];
  return spriteBoxes(frames[isUp ? 0 : frames.length - 1] ?? [], MAP);
};
const DOT = { lead: 1.5, helper: 1.3, ask: 2 };
const PADS = { lead: { x: 4, y: 2.5 }, helper: { x: 2.5, y: 1.5 } };
const RIM = 1;
function signSize(sign, isLead) {
  const dot = dotOf(sign === "ask" ? DOT.ask : isLead ? DOT.lead : DOT.helper);
  const pad = isLead ? PADS.lead : PADS.helper;
  return { w: WIDE * dot + 2 * (pad.x + RIM), h: TALL * dot + 2 * (pad.y + RIM), dot, pad };
}
function signBoxes(ui, at) {
  const { w, h, dot, pad } = signSize(at.sign, at.isLead);
  const [x, lift] = [snap(at.x), snap(at.lift)];
  const box = (name, dx, dy, bw, bh, c) => ink$1(ui, at.rows, { key: `${at.key}${name}`, x: x + dx, lift: lift + dy, w: bw, h: bh, c });
  const left = RIM + pad.x;
  const foot = RIM + pad.y;
  const drawn = pictureOf(at.sign, at.isUp).map(([px, py, pw, ph, c], i) => box(`p${i}`, left + px * dot, foot + (TALL - py - ph) * dot, pw * dot, ph * dot, c));
  if (at.sign === "sleep")
    return drawn;
  const face = at.sign === "ask" ? SIGN_INK.amber : SIGN_INK.paper;
  const tail = [box("t", at.tail.x - 2.5, at.tail.lift - 1, 5, 4, SIGN_INK.rim), box("u", at.tail.x - 1.5, at.tail.lift, 3, 3, face)];
  if (at.isPlain)
    return [tail[0], box("1", 0, 0, w, h, SIGN_INK.rim), box("3", RIM, RIM, w - 2 * RIM, h - 2 * RIM, face), ...drawn];
  const cut = 2;
  return [
    tail[0],
    box("1", cut, 0, w - 2 * cut, h, SIGN_INK.rim),
    box("2", 0, cut, w, h - 2 * cut, SIGN_INK.rim),
    box("3", cut, RIM, w - 2 * cut, h - 2 * RIM, face),
    box("4", RIM, cut, w - 2 * RIM, h - 2 * cut, face),
    tail[1],
    ...drawn
  ];
}

const PACE = { start: 500, perPoint: 6, most: 2600 };
const LEAST = 3;
const ease = (t) => t * t * (3 - 2 * t);
const walkedTo = (walk, age = walk?.age ?? 0) => walk === undefined || age >= walk.ms ? 0 : walk.dx * (1 - ease(Math.max(0, age) / walk.ms));
const noPlaces = () => ({ wide: 0, crabs: new Map });
function onTheWay(props, laid, places, now) {
  const wide = props.cols * cellWidth();
  if (places.wide !== wide)
    places.crabs.clear();
  places.wide = wide;
  const ground = crabGround(laid, props.cols);
  const walks = crabsOf(props).map((crab, i) => {
    const x = ground[i]?.x ?? 0;
    const last = places.crabs.get(crab.id);
    const isOn = last?.walk !== undefined && now - last.at < last.walk.ms;
    if (last === undefined || crab.landsIn > 0)
      places.crabs.set(crab.id, { x, at: now });
    else if (Math.abs(last.x - x) >= LEAST) {
      const dx = last.x + (last.walk === undefined ? 0 : walkedTo({ ...last.walk, age: now - last.at })) - x;
      const ms = Math.min(PACE.most, PACE.start + Math.abs(dx) * PACE.perPoint);
      places.crabs.set(crab.id, { x, at: now, walk: { id: `${crab.id}-${now}`, dx, ms } });
    } else if (isOn)
      return { ...last.walk, age: now - last.at };
    else if (last.walk !== undefined)
      places.crabs.set(crab.id, { x, at: now });
    const set = places.crabs.get(crab.id);
    return set?.walk === undefined ? undefined : { ...set.walk, age: now - set.at };
  });
  const here = new Set(crabsOf(props).map((crab) => crab.id));
  for (const id of places.crabs.keys())
    if (!here.has(id))
      places.crabs.delete(id);
  const own = (crab, seat) => walks[seat] === undefined ? crab : { ...crab, walk: walks[seat] };
  return { ...props, lead: own(props.lead, 0), helpers: props.helpers.map((crab, i) => own(crab, i + 1)) };
}

const SIGN = { drop: 11, tuck: 10, over: 3, tail: 1, nod: 1 };
function pillAt(at, way) {
  const xOf = (side) => side > 0 ? at.x + at.half : at.x - at.half - way.w;
  const isInside = (side) => xOf(side) - SIGN.tail >= 0 && xOf(side) + way.w + SIGN.tail <= way.wide;
  const side = [way.side, -way.side].find(isInside) ?? way.side;
  const tuck = side === way.side ? 0 : -side * SIGN.tuck;
  const x = Math.max(SIGN.tail, Math.min(way.wide - way.w - SIGN.tail, xOf(side) + tuck));
  return { x, lift: Math.min(at.lift + at.tall - SIGN.drop, FOOT_CEIL - way.h), side };
}
const signSide = (crabs, cols) => {
  const [lead, helper] = crabs;
  if (lead === undefined)
    return 1;
  if (helper !== undefined)
    return helper.x > lead.x ? -1 : 1;
  return lead.x > cols * cellWidth() / 2 ? -1 : 1;
};
function signOver(ui, props, at) {
  const crab = crabsOf(props)[at.seat];
  const all = spots(props, props.cols).crabs;
  const place = all[at.seat];
  const spot = place === undefined ? undefined : { ...place, x: place.x + (at.dx ?? 0) };
  if (crab?.sign === undefined || spot === undefined)
    return [];
  const isLead = at.seat === 0;
  const wide = props.cols * cellWidth();
  const size = signSize(crab.sign, isLead);
  const base = { key: "th", sign: crab.sign, isLead, isPlain: !isLead && props.helpers.length >= CROWD, isUp: at.isUp, rows: at.rows };
  if (!isLead) {
    const x = Math.max(0, Math.min(wide - size.w, spot.x - size.w / 2));
    return signBoxes(ui, { ...base, x, lift: Math.min(spot.lift + spot.tall + SIGN.over, FOOT_CEIL - size.h), tail: { x: spot.x - x, lift: -2 } });
  }
  const end = props.count === undefined ? wide : layout(props, props.cols).flag;
  const pill = pillAt(spot, { side: signSide(all, props.cols), wide: end, w: size.w, h: size.h });
  const nod = crab.sign === "ask" && !at.isUp ? SIGN.nod : 0;
  return signBoxes(ui, { ...base, x: pill.x, lift: pill.lift - nod, tail: { x: pill.side > 0 ? 5 : size.w - 5, lift: -2 } });
}

const NEAR = { l: 1.3, c: 1.25, most: 0.78 };
const SAND = ["sand0", "sand2", "wood"];
const nearer = (hex) => {
  const { l, c, h } = lchOf(hex);
  return hexOfLch({ l: Math.max(l, Math.min(NEAR.most, l * NEAR.l)), c: c * NEAR.c, h });
};
function groundSeen(sky, scheme, ground) {
  const look = skyLookOf(ground);
  const inks = look.inks(sky, scheme);
  const seen = (name) => seenOf([inks[name], 1], scheme, look);
  return Object.fromEntries(INK_NAMES.map((name) => [name, scheme === "light" || SAND.includes(name) ? seen(name) : nearer(seen(name))]));
}

function screenOf(data) {
  const { cell = 0, scale = 0 } = (typeof data === "object" && data !== null ? data.screen : undefined) ?? {};
  return cell > 4 && cell < 16 && scale >= 0.5 && scale <= 5 ? { cell, scale } : undefined;
}

const ROWS$3 = FOOT_ROWS.rest;
const isBurning = (air) => air.isNight && !isWet(air);
const GLOW = { rounds: [42, 26], strip: 4, flat: 0.7, c: "rgba(229,150,84,0.16)" };
const glow = (ui, x) => GLOW.rounds.flatMap((reach, i) => Array.from({ length: Math.floor(reach * GLOW.flat / GLOW.strip) }, (_, k) => {
  const half = Math.round(reach * Math.sqrt(1 - ((k + 0.5) / (reach * GLOW.flat / GLOW.strip)) ** 2));
  return ink$1(ui, ROWS$3, { key: `glow${i}${k}`, x: x - half, lift: 1 + k * GLOW.strip, w: half * 2, h: GLOW.strip, c: GLOW.c });
}));
const Far = (props, surface) => {
  const ui = surface.elements;
  const { Box } = ui;
  const places = landmarks(props.laid, props.cols);
  const letters = lettersIn(props.inks);
  const mark = (name) => {
    const x = places[name];
    if (x === undefined)
      return null;
    const rows = BIG[standing(name, props.air)];
    return thing(ui, { key: name, x, lift: MARKS$1[name].lift, dot: dotOf(MARKS$1[name].dot), boxes: spriteBoxes(rows, letters), tall: rows.length, wide: rows[0]?.length ?? 0 });
  };
  return h(Box, {
    width: props.cols,
    height: ROWS$3
  }, places.fire === undefined || !isBurning(props.air) ? null : glow(ui, places.fire), grovesOf(ui, props, "far"), grovesOf(ui, props, "mid"), mark("shade"), mark("castle"), mark("fire"));
};

const ROWS$2 = FOOT_ROWS.rest;
const PLAN_INK = { gold: "#F2C14E", goldDeep: "#8A6118", violet: "#B19CF3", rim: "#17162A", face: "#3A3856", pale: "#E9E6F5", road: "#8E8AA6", dark: "#1B1830" };
const BADGE = { rows: ["..ooooo..", ".offfffo.", "offfffffo", "offfffffo", "offfffffo", "offfffffo", "offfffffo", ".offfffo.", "..ooooo.."], size: 1.5 };
const TICK = ["....x", "...xx", "x.xx.", "xxx..", ".x..."];
const DIGITS = ["xxx x.x x.x x.x xxx", ".x. xx. .x. .x. xxx", "xxx ..x xxx x.. xxx", "xxx ..x .xx ..x xxx", "x.x x.x xxx ..x ..x", "xxx x.. xxx ..x xxx", "xxx x.. xxx x.x xxx", "xxx ..x ..x .x. .x.", "xxx x.x xxx x.x xxx", "xxx x.x xxx ..x xxx"].map((rows) => rows.split(" "));
const ROAD = { h: 3 };
const numberRows = (n) => {
  const digits = String(n).split("").map((digit) => DIGITS[Number(digit)] ?? []);
  return (digits[0] ?? []).map((_, y) => digits.map((rows) => rows[y] ?? "").join("."));
};
function badgeRows(mark) {
  const wide = mark[0]?.length ?? 0;
  const more = Math.max(0, wide - 5);
  const stretched = BADGE.rows.map((row) => `${row.slice(0, 4)}${(row[4] ?? "").repeat(1 + more)}${row.slice(5)}`);
  const [left, top] = [Math.floor(((stretched[0]?.length ?? 0) - wide) / 2), Math.floor((stretched.length - mark.length) / 2)];
  return stretched.map((row, y) => [...row].map((ch, x) => mark[y - top]?.[x - left] === "x" ? "x" : ch).join(""));
}
const TICKED = spriteBoxes(badgeRows(TICK), { o: PLAN_INK.rim, f: PLAN_INK.gold, x: PLAN_INK.dark });
function badge(ui, at) {
  const dot = dotOf(BADGE.size);
  const left = snap(at.x - at.wide * dot / 2);
  return at.boxes.map(([x, y, w, h, c], k) => ink$1(ui, ROWS$2, { key: `${at.key}-${k}`, x: left + x * dot, lift: (BADGE.rows.length - y - h) * dot, w: w * dot, h: h * dot, c }));
}
function step(ui, props, at) {
  const state = props.laid.steps[at.i];
  const key = `m${at.i}`;
  if (isStudded(props.laid)) {
    const c = state === "done" ? PLAN_INK.gold : state === "now" ? PLAN_INK.violet : PLAN_INK.pale;
    return [ink$1(ui, ROWS$2, { key: `${key}o`, x: at.x - STUD.w / 2 - 1, lift: 0, w: STUD.w + 2, h: STUD.h + 1, c: PLAN_INK.rim }), ink$1(ui, ROWS$2, { key, x: at.x - STUD.w / 2, lift: 0, w: STUD.w, h: STUD.h, c })];
  }
  if (state === "now")
    return [];
  if (state === "done")
    return badge(ui, { key, x: at.x, boxes: TICKED, wide: BADGE.rows[0]?.length ?? 0 });
  const rows = badgeRows(numberRows(at.i + 1));
  const inks = { o: PLAN_INK.pale, f: PLAN_INK.face, x: PLAN_INK.pale };
  return badge(ui, { key, x: at.x, boxes: spriteBoxes(rows, inks), wide: rows[0]?.length ?? 0 });
}
const STAND_PAST = 7;
function road(ui, props) {
  const lay = layout(props.laid, props.cols);
  const lead = crabGround(props.laid, props.cols)[0];
  if (lead === undefined)
    return [];
  const wide = props.cols * cellWidth();
  const end = Math.max(lay.flag + FLAG.pole, lay.to);
  const [from, to] = [Math.max(0, lead.x - lead.half - STAND_PAST), Math.min(wide, lead.x + lead.half + STAND_PAST)];
  const walked = props.isAllDone ? end : lead.x;
  const line = (key, x, until, lift, h, c) => until <= x ? null : ink$1(ui, ROWS$2, { key, x, lift, w: until - x, h, c });
  return [
    line("road-rim", 0, end, 0, ROAD.h + 1, PLAN_INK.rim),
    line("road", 0, end, 0, ROAD.h, PLAN_INK.road),
    line("walked", 0, walked, 0, ROAD.h, PLAN_INK.gold),
    ...props.isAllDone ? [] : [line("stand-rim", from - 1, to + 1, 0, ROAD.h + 2, PLAN_INK.rim), line("stand", from, to, 0, ROAD.h + 1, PLAN_INK.violet)]
  ];
}
function flag(ui, props, count) {
  const { Box, Text } = ui;
  const { flag: x } = layout(props.laid, props.cols);
  const scale = screenScale();
  const cloth = { x: snap(x + FLAG.pole, scale), lift: snap(GROUND + FLAG.tall - FOOT_CELL.h, scale), w: flagWide(count) - FLAG.pole, h: FOOT_CELL.h };
  return [
    ink$1(ui, ROWS$2, { key: "pole-rim", x: x - 1, lift: 0, w: FLAG.pole + 2, h: GROUND + FLAG.tall + 3, c: PLAN_INK.rim }),
    ink$1(ui, ROWS$2, { key: "pole", x, lift: 0, w: FLAG.pole, h: GROUND + FLAG.tall + 2, c: PLAN_INK.pale }),
    ink$1(ui, ROWS$2, { key: "cloth-rim", x: cloth.x, lift: cloth.lift - 1, w: cloth.w + 1, h: cloth.h + 2, c: PLAN_INK.rim }),
    ink$1(ui, ROWS$2, { key: "cloth", ...cloth, c: props.isAllDone ? PLAN_INK.gold : PLAN_INK.violet }),
    h(Box, {
      key: "count",
      position: "absolute",
      left: cells(cloth.x / cellWidth() + FLAG.air / 2),
      top: cells(ROWS$2 - (cloth.lift + cloth.h) / FOOT_CELL.h),
      width: count.length,
      height: 1
    }, h(Text, {
      bold: true,
      color: PLAN_INK.dark
    }, count))
  ];
}
const Plan = (props, surface) => {
  const ui = surface.elements;
  const { Box } = ui;
  const { count } = props.laid;
  return h(Box, {
    width: props.cols,
    height: ROWS$2
  }, count === undefined ? null : road(ui, props), layout(props.laid, props.cols).steps.map((x, i) => step(ui, props, { i, x })), count === undefined ? null : flag(ui, props, count));
};

const ROWS$1 = FOOT_ROWS.rest;
const LIFE_TICK_MS = 140;
const REST_EVERY = 7;
const EDGE = 12;
const ink = (ui, box) => ink$1(ui, ROWS$1, box);
const round = (n, size) => (n % size + size) % size;
const sheer = (hex, alpha) => `rgba(${rgbOf(hex).join(",")},${alpha.toFixed(2)})`;
const FLAMES = [
  ["....e.....", "...ee.e...", "...eee....", "..eeffee..", "..effffe..", ".eefggfee.", ".effgggfe.", "..efggfe.."],
  [".....e....", "..e.ee....", "...eeee...", "..eeffe...", ".eefffee..", ".effggfe..", ".efgggffe.", "..efggfe.."],
  ["......e...", "...e.ee...", "...eeee...", "...effee..", "..eefffe..", "..efggffe.", ".effgggfe.", "..efggfe.."]
].map((rows) => spriteBoxes(rows, { e: "#C9622F", f: "#E79A3C", g: "#FBE08A" }));
const SPARKS = { most: 5, life: 20 };
function fire({ ui, props, t }, x) {
  const dot = dotOf(MARKS$1.fire.dot);
  const sparks = Array.from({ length: SPARKS.most }, (_, i) => {
    const age = round(t + i * SPARKS.life / SPARKS.most, SPARKS.life);
    return ink(ui, { key: `spark${i}`, x: x + Math.sin(i * 2.4 + age * 0.3) * 7 + age * props.air.wind * 0.6, lift: hearth(props.air) + 10 + age, w: 1.5, h: 1.5, c: sheer("#FFC46B", 1 - age / SPARKS.life) });
  });
  return [...thing(ui, { key: "flame", x, lift: hearth(props.air) - dot, dot, boxes: FLAMES[t % FLAMES.length] ?? [], tall: 8, wide: 10 }), ...sparks];
}
const SMOKE = { puffs: 4, life: 26, up: 0.9 };
const smoke = ({ ui, props, t }, x) => Array.from({ length: SMOKE.puffs }, (_, i) => {
  const age = round(t + i * SMOKE.life / SMOKE.puffs, SMOKE.life);
  const size = 2 + age * 0.14;
  return ink(ui, { key: `smoke${i}`, x: x + age * (0.2 + props.air.wind * 0.55), lift: hearth(props.air) + age * SMOKE.up, w: size, h: size, c: sheer(props.inks.lit, 0.5 * (1 - age / SMOKE.life)) });
});
const GULL = { stand: [".ww...", "yww...", ".wwwwb", "..wwb.", "..y.y."], peck: ["......", "......", ".wwwwb", "wwwwb.", "y.y.y."], reach: 20, walk: 0.05 };
const GULLLESS = ["meadow", "sand"];
const mirrored = (rows) => rows.map((row) => [...row].reverse().join(""));
function gull({ ui, props, t }, x) {
  const at = t * GULL.walk;
  const isStill = Math.abs(Math.cos(at)) < 0.35;
  const rows = isStill && t % 8 < 3 ? GULL.peck : GULL.stand;
  const facing = Math.cos(at) < 0 ? rows : mirrored(rows);
  return thing(ui, { key: "gull", x: x + Math.sin(at) * GULL.reach, lift: GROUND + 2, dot: dotOf(1.5), boxes: spriteBoxes(facing, { w: props.inks.foam, b: props.inks.belly, y: props.inks.lamp }), tall: 5, wide: 6 });
}
const TURTLE = {
  key: "turtle",
  body: ["...SSSSS......", "..SsSsSsS..gg.", ".SsSSsSSsS.gkg", "SSSSSSSSSSSggg", ".gggggggggggg."],
  feet: [".gg.....gg....", "..gg...gg....."],
  inks: { S: "#3F8F63", s: "#8CCB7A", g: "#C9D68C", k: "#1F1E1D" },
  pace: 0.55
};
const CAT = {
  key: "cat",
  body: ["r............r.r", ".r...........rrr", ".r..rrrrrrrrrrkr", "..rrryrryrryrrrw", "....rrrrrrrrrrw."],
  feet: ["....r..r..r..r..", ".....rr....rr..."],
  inks: { r: "#C98250", y: "#A5623A", w: "#EADFD0", k: "#1F1E1D" },
  pace: 1.1
};
const PASSERS = { beach: TURTLE, park: CAT, meadow: CAT, sand: { ...CAT, inks: { r: "#D9B27A", y: "#B98A50", w: "#F3E6CF", k: "#1F1E1D" } } };
const PASSER = { rounds: 4, from: 0.55, stop: 46, looks: 10 };
function passer({ ui, props, wide, t }) {
  const { key, body, feet, inks, pace } = PASSERS[groundOf(props.air)];
  const walked = Math.floor(t / PASSER.stop) * (PASSER.stop - PASSER.looks) + Math.min(t % PASSER.stop, PASSER.stop - PASSER.looks);
  const isStill = t % PASSER.stop >= PASSER.stop - PASSER.looks;
  const x = round(walked * pace + wide * (PASSER.rounds - PASSER.from), wide * PASSER.rounds);
  if (x < EDGE * 2 || x > wide - EDGE * 2)
    return null;
  return thing(ui, { key, x, lift: GROUND + 4, dot: dotOf(1.5), boxes: spriteBoxes([...body, feet[isStill ? 0 : Math.floor(t / 2) % 2] ?? ""], inks), tall: body.length + 1, wide: body[0]?.length ?? 0 });
}
const REEDS = { most: 16, w: 1.5, foot: 4, tip: 4.5, sway: [0.8, 2, 3.4] };
function reeds({ ui, props, wide, t }, taken) {
  const c = props.inks.leaf1;
  const far = REEDS.sway[props.air.wind] ?? 0;
  return Array.from({ length: REEDS.most }, (_, i) => {
    const x = EDGE + seeded(i, 51) * (wide - EDGE * 2);
    if (meets(x, REEDS.w + far, taken))
      return null;
    const lean = far * (0.35 * props.air.wind + Math.sin(t * (0.16 + 0.1 * props.air.wind) - x * 0.02));
    return [ink(ui, { key: `rf${i}`, x, lift: GROUND, w: REEDS.w, h: REEDS.foot, c }), ink(ui, { key: `rt${i}`, x: x + lean, lift: GROUND + REEDS.foot, w: REEDS.w, h: REEDS.tip, c })];
  });
}
const BIRD = { up: ["b...b", ".b.b.", "..b.."], down: [".....", ".bbb.", "b...b"], pace: 2.1, lift: 40 };
function birds({ ui, props, wide, t }) {
  const lead = round(t * BIRD.pace, wide * 2.4) - 40;
  return [[0, 0], [-13, -5], [-15, 5]].flatMap(([dx = 0, dy = 0], i) => {
    const x = lead + dx;
    if (x < EDGE || x > wide - EDGE)
      return [];
    const rows = (t + i) % 6 < 3 ? BIRD.up : BIRD.down;
    return thing(ui, { key: `bird${i}`, x, lift: BIRD.lift + dy + Math.sin(t * 0.08 + i) * 2, dot: dotOf(1), boxes: spriteBoxes(rows, { b: props.inks.foam }), tall: 3, wide: 5 });
  });
}
function butterflies({ ui, props, wide, t }) {
  return [0, 1].flatMap((i) => {
    const x = 40 + seeded(i, 7) * (wide - 80) + Math.sin(t * 0.05 + i * 3) * 34;
    const lift = GROUND + 16 + Math.sin(t * 0.13 + i * 3) * 8;
    const span = (t + i) % 2 === 0 ? 3 : 1.5;
    const c = i === 0 ? props.inks.bloom : props.inks.lamp;
    return [ink(ui, { key: `bl${i}`, x: x - span, lift, w: span, h: 3.5, c }), ink(ui, { key: `br${i}`, x: x + 1, lift, w: span, h: 3.5, c }), ink(ui, { key: `bb${i}`, x, lift: lift - 0.5, w: 1, h: 3, c: props.inks.wood })];
  });
}
const FLIES = 7;
const fireflies = ({ ui, wide, t }) => Array.from({ length: FLIES }, (_, i) => {
  const glow = Math.sin(t * 0.33 + i * 1.7);
  if (glow < -0.15)
    return null;
  const x = 20 + seeded(i, 5) * (wide - 40) + Math.sin(t * 0.07 + i * 2.1) * 16;
  return ink(ui, { key: `ff${i}`, x, lift: GROUND + 11 + seeded(i, 6) * 22 + Math.sin(t * 0.11 + i) * 6, w: 2, h: 2, c: glow > 0.5 ? "#FFE9A0" : "#C9B469" });
});
const LEAF = { most: 7, inks: ["leaf0", "roof", "leaf1"], pace: [0, 5, 9] };
const leaves = ({ ui, props, wide, t }) => Array.from({ length: LEAF.most }, (_, i) => {
  const x = round(seeded(i, 61) * wide + t * (LEAF.pace[props.air.wind] ?? 0) * (0.7 + seeded(i, 62) * 0.6), wide);
  const isFlat = (t + i) % 4 < 2;
  return ink(ui, { key: `leaf${i}`, x, lift: GROUND + 6 + seeded(i, 63) * 34 + Math.sin(t * 0.3 + i * 2) * 5, w: isFlat ? 3 : 1.5, h: isFlat ? 1.5 : 3, c: props.inks[LEAF.inks[i % LEAF.inks.length] ?? "leaf0"] });
});
const FALL = { drops: 22, flakes: 24, high: 52, share: [0.5, 1, 1.5] };
const fallingOf = (most, air) => Math.round(most * (FALL.share[air.force ?? 1] ?? 1));
const rain = ({ ui, props, wide, t }) => Array.from({ length: fallingOf(FALL.drops, props.air) }, (_, i) => {
  const fallen = round(seeded(i, 71) * FALL.high + t * (13 + seeded(i, 72) * 5), FALL.high);
  const x = round(seeded(i, 73) * wide + fallen * 0.35 * props.air.wind + Math.floor(t / 4) * 37 * seeded(i, 74), wide);
  if (fallen > FALL.high - 9)
    return ink(ui, { key: `drop${i}`, x: x - 2, lift: GROUND + 2, w: 5, h: 1, c: sheer(props.inks.foam, 0.7) });
  return ink(ui, { key: `drop${i}`, x, lift: FALL.high - fallen - 7, w: 1, h: 7, c: sheer(props.inks.rain, 0.8) });
});
const snow = ({ ui, props, wide, t }) => Array.from({ length: fallingOf(FALL.flakes, props.air) }, (_, i) => {
  const fallen = round(seeded(i, 81) * FALL.high + t * (0.8 + seeded(i, 82) * 0.8), FALL.high);
  const size = seeded(i, 84) < 0.4 ? 2 : 1.5;
  return ink(ui, { key: `flake${i}`, x: round(seeded(i, 83) * wide + Math.sin(t * 0.08 + i) * 5 + t * props.air.wind * 1.4, wide), lift: FALL.high - fallen, w: size, h: size, c: sheer(props.inks.flake, 0.95) });
});
const BURST = { most: 14, up: 6, pull: 0.36, out: 2.8, inks: [PLAN_INK.gold, "#FFF3C4", PLAN_INK.violet] };
const burst = ({ ui }, { x, key, age }) => Array.from({ length: BURST.most }, (_, i) => {
  const turn = i / (BURST.most - 1) * 2 - 1;
  const lift = GROUND + 12 + age * BURST.up * (0.7 + seeded(i, 91) * 0.4) * (1 - Math.abs(turn) * 0.35) - BURST.pull * age * age;
  if (lift < GROUND || lift > FALL.high)
    return null;
  const size = age > 10 ? 2 : 3;
  return ink(ui, { key: `${key}-${i}`, x: x + turn * age * BURST.out, lift, w: size, h: size, c: BURST.inks[i % BURST.inks.length] ?? PLAN_INK.gold });
});
const PAPER = { most: 46, pace: 1.5, inks: [PLAN_INK.gold, PLAN_INK.violet, "#F2727F", "#5CC8C2", "#FFF3C4"] };
const paper = ({ ui, wide }, age) => Array.from({ length: PAPER.most }, (_, i) => {
  const fallen = (age - seeded(i, 95) * 16) * PAPER.pace * (0.8 + seeded(i, 96) * 0.6);
  if (fallen < 0)
    return null;
  const lift = Math.max(GROUND + 1, FALL.high - fallen);
  const isFlat = lift <= GROUND + 1 || (age + i) % 4 < 2;
  return ink(ui, { key: `paper${i}`, x: EDGE + seeded(i, 97) * (wide - 2 * EDGE) + Math.sin(age * 0.25 + i) * 4, lift, w: isFlat ? 4 : 2, h: isFlat ? 1.5 : 4, c: PAPER.inks[i % PAPER.inks.length] ?? PLAN_INK.gold });
});
function cueAge(ref, t) {
  const { cue } = ref.props;
  if (cue === undefined)
    return;
  if (ref.cue?.id !== cue.id)
    ref.cue = { id: cue.id, from: t - Math.round(cue.age / LIFE_TICK_MS) };
  const age = t - ref.cue.from;
  return age * LIFE_TICK_MS < CUE_MS[cue.kind] ? age : undefined;
}
function moment(stage, ref) {
  const age = cueAge(ref, stage.t);
  const { cue, laid, cols } = stage.props;
  if (cue === undefined || age === undefined)
    return null;
  const { steps } = layout(laid, cols);
  const sparks = cue.steps.slice(-4).map((step) => burst(stage, { x: steps[step] ?? 0, key: `burst${step}`, age }));
  return cue.kind === "done" ? [...sparks, paper(stage, age)] : sparks;
}
function flying(stage) {
  const { air } = stage.props;
  if (isWet(air) || isSnowy(air))
    return null;
  if (air.isNight)
    return air.season === "winter" ? null : fireflies(stage);
  return [air.wind < 2 ? birds(stage) : null, air.wind === 0 && air.season !== "winter" ? butterflies(stage) : null];
}
function seat(props, surface) {
  const state = { t: 0, ref: { props, beat: 0 } };
  surface.setState(state);
  surface.every(LIFE_TICK_MS, () => {
    const cur = surface.state;
    if (cur === undefined || surface.isMotionReduced === true || surface.isWindowFocused === false)
      return;
    cur.ref.beat += 1;
    if (cur.ref.props.isLively || cueAge(cur.ref, cur.t) !== undefined || cur.ref.beat % REST_EVERY === 0)
      surface.setState({ ...cur, t: cur.t + 1 });
  });
  return state;
}
const Life = (props, surface) => {
  const ui = surface.elements;
  const { Box } = ui;
  const state = surface.state ?? seat(props, surface);
  state.ref.props = props;
  const { air, cols, laid } = props;
  const stage = { ui, props, wide: cols * cellWidth(), t: state.t };
  const at = landmarks(laid, cols);
  return h(Box, {
    width: cols,
    height: ROWS$1
  }, at.fire === undefined || isWet(air) ? null : smoke(stage, at.fire), at.fire === undefined || !isBurning(air) ? null : fire(stage, at.fire), at.castle === undefined || GULLLESS.includes(groundOf(air)) || air.isNight || isWet(air) || isSnowy(air) ? null : gull(stage, at.castle), air.isNight || isWet(air) || isSnowy(air) ? null : passer(stage), reeds(stage, [...clearOf(laid, cols), ...landmarkSpans(at)]), flying(stage), air.wind > 0 && !isSnowy(air) ? leaves(stage) : null, isWet(air) ? rain(stage) : null, isSnowy(air) ? snow(stage) : null, moment(stage, state.ref));
};

const Near = (props, surface) => {
  const ui = surface.elements;
  const { Box } = ui;
  return h(Box, {
    width: props.cols,
    height: FOOT_ROWS.rest
  }, grovesOf(ui, props, "near"));
};

const ROWS = FOOT_ROWS.rest;
const childrenOf = (node) => [node.children, node.props?.children].flat(9).filter((child) => typeof child === "object" && child !== null);
const sizeOf = (nodes) => JSON.stringify(nodes)?.length ?? 0;
const part = (key, node) => ({ key, node, size: sizeOf(node) + 1 });
const kept = new Map;
function once(place, facts, draw) {
  const by = JSON.stringify([cellWidth(), screenScale(), facts]);
  const last = kept.get(place);
  if (last?.by === by)
    return last.parts;
  const parts = draw();
  kept.set(place, { by, parts });
  return parts;
}
function partsOf(ui, module, props, state) {
  const surface = { elements: ui, state, columns: 0, rows: ROWS, beneath: [], isWindowFocused: true, isMotionReduced: true, setState: (state) => void (surface.state = state), every: () => () => {
    return;
  }, onPointer: () => () => {
    return;
  }, post: () => {
    return;
  } };
  const tree = module(props, surface);
  return childrenOf(tree).map((node) => part(String(node.props?.key ?? node.key ?? ""), node));
}
const DUNE = { base: 31, waves: [[7, 140, 2.4], [3, 60, 0.9]] };
const duneAt = (x) => DUNE.waves.reduce((sum, [tall, long, at]) => sum + tall * Math.sin(x / long + at), DUNE.base);
const SHORE = { wide: 72, strips: 6 };
const STEP = { x: 6, y: 3 };
function land(ui, cols, sand) {
  const wide = cols * cellWidth();
  const shore = Math.min(SHORE.wide, wide / 4);
  const high = (x) => Math.round(duneAt(x) / STEP.y) * STEP.y;
  const strip = shore / SHORE.strips;
  const ends = Array.from({ length: SHORE.strips }, (_, i) => {
    const share = (i + 1) / (SHORE.strips + 1);
    const c = `rgba(${rgbOf(sand).join(",")},${cells(share * share * (3 - 2 * share))})`;
    return [i * strip, wide - (i + 1) * strip].map((x, end) => ({ key: `end${end}${i}`, x, lift: 0, w: strip, h: high(x), c }));
  }).flat();
  const runs = [];
  for (let x = shore;x < wide - shore; x += STEP.x) {
    const w = Math.min(STEP.x, wide - shore - x);
    const last = runs.at(-1);
    if (last !== undefined && last.h === high(x))
      last.w += w;
    else
      runs.push({ key: `run${runs.length}`, x, lift: 0, w, h: high(x), c: sand });
  }
  return [...ends, ...runs].map((box) => part("land", ink$1(ui, ROWS, { ...box, key: `land-${box.key}` })));
}
const isOnWay = (crab) => walkedTo(crab.walk) !== 0;
const edgesOf = (rects) => {
  const [x, y] = [Math.min(...rects.map((rect) => rect[0])), Math.min(...rects.map((rect) => rect[1]))];
  return { x, y, w: Math.max(...rects.map((rect) => rect[0] + rect[2])) - x, h: Math.max(...rects.map((rect) => rect[1] + rect[3])) - y };
};
function pixelsOf(rects, edge) {
  const grid = Array.from({ length: edge.h }, () => Array.from({ length: edge.w }, () => {
    return;
  }));
  for (const [x, y, wide, tall, c] of rects) {
    for (const row of grid.slice(Math.max(0, y - edge.y), Math.max(0, y - edge.y + tall)))
      row.fill(c, Math.max(0, x - edge.x), Math.max(0, x - edge.x + wide));
  }
  return grid;
}
const isSolid = (c) => c !== undefined && !c.startsWith("rgba");
const POSES_MOST = 300;
const posesKept = new Map;
function posed(poses) {
  const [first = [], ...others] = poses;
  const key = JSON.stringify(poses.map((rects) => rects.map((rect) => rect.slice(0, 5))));
  const known = posesKept.get(key);
  if (known !== undefined)
    return known;
  const edge = edgesOf(first);
  const grids = others.map((rects) => pixelsOf(rects, edge));
  const boxes = covering(pixelsOf(first, edge).map((row, y) => row.map((c, x) => grids.every((grid) => isSolid(grid[y]?.[x])) ? c : undefined))).map(([x, y, w, h, c]) => [x + edge.x, y + edge.y, w, h, c]);
  if (posesKept.size >= POSES_MOST)
    posesKept.clear();
  posesKept.set(key, boxes);
  return boxes;
}
function stillCrab(ui, props, seat, isMoved, beat = 0) {
  const crab = seat === 0 ? props.lead : props.helpers[seat - 1];
  const at = crabGround(props, props.cols)[seat];
  if (crab === undefined || at === undefined)
    return [];
  const poses = isMoved && crab.isMoving ? [...BEATS].map(Number) : [isMoved ? 0 : beat];
  const x0 = at.x + Math.round(walkedTo(crab.walk));
  const dot = dotFor(crab);
  return posed(poses.map((one) => crabFrame(crab, one, isOnWay(crab)))).map(([x, y, w, h, c], i) => ink$1(ui, ROWS, { key: `b${i}`, x: x0 + (x - GRID$1.w / 2) * dot, lift: at.lift + (GRID$1.feet - y - h) * dot, w: w * dot, h: h * dot, c }));
}
const signOf = (ui, props, seat, isUp) => signOver(ui, props, { seat, rows: ROWS, isUp, dx: Math.round(walkedTo((seat === 0 ? props.lead : props.helpers[seat - 1])?.walk)) }).map((node) => part("sign", node));
const TREE_MOST = 95000;
const TAKES = { box: 128, sign: 2600 };
const tightest = { by: "", left: 1 / 0 };
function roomFor(by, left) {
  tightest.left = tightest.by === by ? Math.min(tightest.left, left) : left;
  tightest.by = by;
  return tightest.left;
}
const GROWTH = /^(far|mid|near|rf|rt)(\d+)/;
const MARKS = [["fire", /^(fire|glow|flame|spark|smoke)/], ["shade", /^shade/], ["castle", /^(castle|gull)/]];
const thingOf = (key) => {
  const [, kind, place] = GROWTH.exec(key) ?? [];
  return kind === undefined ? MARKS.find(([, own]) => own.test(key))?.[0] : `${kind.replace(/^r[ft]$/, "r")}${place}`;
};
const nodesOf = (parts) => parts.map((one) => one.node);
const total = (parts) => parts.reduce((sum, one) => sum + one.size, 0);
function crabOf(ui, { props, ground, isMoved, beat }, seat) {
  const crab = seat === 0 ? props.lead : props.helpers[seat - 1];
  if (crab === undefined || crab.landsIn > 0)
    return [];
  const dx = walkedTo(crab.walk);
  if (isMoved && crab.walk !== undefined)
    return [];
  const turn = beat.beat + seat * 3;
  const isTurn = turn % 2 === 0;
  const now = crab.isMoving || dx !== 0 ? turn % BEATS.length : 0;
  const body = once(`crab-${seat}-${isMoved ? 0 : now}`, [ground.cols, ground.laid, crab.id, crab.size, crab.isMoving, crab.sign, crab.rects, isMoved, dx], () => stillCrab(ui, props, seat, isMoved, now).map((node) => part(crab.id, node)));
  return isMoved || crab.sign === undefined ? body : [...body, ...once(`sign-${seat}-${isTurn}`, [ground.cols, ground.laid, crab.sign, dx], () => signOf(ui, props, seat, isTurn))];
}
function stillScene(ui, facts) {
  const { props, ground, inks, isMoved, beat } = facts;
  const helpers = props.helpers.map((_, i) => crabOf(ui, facts, i + 1));
  const plan = once("plan", facts.plan, () => partsOf(ui, Plan, facts.plan));
  const lead = crabOf(ui, facts, 0);
  const offs = [props.lead, ...props.helpers].map((crab) => isMoved && crab.walk !== undefined ? null : Math.round(walkedTo(crab.walk)));
  const back = [
    ...once("land", [props.cols, inks?.sand0], () => inks === null ? [] : land(ui, props.cols, inks.sand0)),
    ...once("far", ground, () => partsOf(ui, Far, ground)),
    ...once("cast", [ground, offs], () => shadows(ui, ground, offs).map((node) => part("cast", node))),
    ...once("near", ground, () => partsOf(ui, Near, ground)),
    ...isMoved ? [] : partsOf(ui, Life, facts.life, { t: beat.t, ref: { props: facts.life, beat: 0 } })
  ];
  const most = (crab, parts) => Math.max(total(parts), parts.length === 0 ? 0 : crab.rects.length * TAKES.box + TAKES.sign);
  const room = TREE_MOST - facts.spent - helpers.reduce((sum, parts, i) => sum + most(props.helpers[i] ?? props.lead, parts), 0) - total(plan) - most(props.lead, lead) - total(back.filter((one) => thingOf(one.key) === undefined));
  let left = roomFor(JSON.stringify([props.cols, isMoved, props.lead.id, props.helpers.map((crab) => crab.id)]), room);
  const things = new Map;
  for (const { key, size } of back) {
    const name = thingOf(key);
    if (name !== undefined)
      things.set(name, (things.get(name) ?? 0) + size);
  }
  const marks = MARKS.map(([name]) => name);
  const names = [...things.keys()].filter((name) => !marks.includes(name));
  const stays = new Set;
  for (const name of [...marks, ...names.filter((_, i) => i % 2 === 0), ...names.filter((_, i) => i % 2 === 1)]) {
    const size = things.get(name) ?? 0;
    if (size > left)
      continue;
    left -= size;
    stays.add(name);
  }
  return { back: nodesOf(back.filter((one) => thingOf(one.key) === undefined || stays.has(thingOf(one.key) ?? ""))), helpers: helpers.map(nodesOf), plan: nodesOf(plan), lead: nodesOf(lead) };
}

function turf(ui, cols, c) {
  const { Box } = ui;
  return h(Box, {
    key: "turf",
    position: "absolute",
    left: 0,
    bottom: 0,
    width: cols,
    height: cells(GROUND / FOOT_CELL.h),
    backgroundColor: c
  });
}
const COLS_MIN = 30;
const BAND = 6;
function sceneBand(cols) {
  const wide = Math.max(COLS_MIN, COLS_MIN + Math.floor((cols - COLS_MIN) / BAND) * BAND);
  return { cols: wide, from: Math.floor(Math.max(0, cols - wide) / 2) };
}

const WINDOWS = { most: 768 / 7.15, margin: 64 / 7.15 };
const BOXES = { macos: { most: 122, margin: 8 }, windows: WINDOWS };
const RIGHT = 1.3;
function footRoom(pane, platform) {
  const { most, margin } = BOXES[platform ?? ""] ?? WINDOWS;
  const reach = Math.max(COLS_MIN, Math.floor(pane.floatColumns ?? 0));
  const wide = Math.min(most, reach - margin);
  const cols = Math.max(COLS_MIN, Math.floor(wide));
  return { cols, right: RIGHT + Math.max(0, wide - cols) / 2, rows: Math.floor(pane.floatRows ?? 0) };
}

const SPEC_PX = 720;
const came = new Map;
let isSeated = false;
const bare = ({ sign: _, ...crab }, isHeard) => isHeard ? { ...crab, rects: [] } : { ...crab, rects: [], lines: [], isMoving: false, isNew: false, isLeaving: false, landsIn: 0 };
const sceneOf = (props, only) => {
  const isHeard = only === props.lead.id;
  const own = (crab) => crab.id === only ? { ...crab, lines: isHeard ? crab.lines : [] } : bare(crab, isHeard);
  return { ...props, only, lead: own(props.lead), helpers: props.helpers.map(own), steps: isHeard ? props.steps : props.steps.map((step) => ({ ...step, lines: [] })) };
};
const laidOf = (props) => ({
  stand: props.stand,
  ...props.count === undefined ? {} : { count: props.count },
  steps: props.steps.map((step) => step.state),
  lead: { size: props.lead.size },
  helpers: props.helpers.map((helper) => ({ size: helper.size }))
});
function comers(props, cols, { now, isMoved }) {
  for (const crab of props.helpers)
    if (!came.has(crab.id))
      came.set(crab.id, { at: isMoved && (isSeated || crab.isNew) ? now : 0, turn: came.size });
  isSeated = true;
  const crabs = props.helpers.flatMap((crab, i) => {
    const set = came.get(crab.id);
    const age = now - (set?.at ?? 0);
    crab.landsIn = isMoved ? Math.max(0, ARRIVE_MS - age) : 0;
    return set === undefined || crab.landsIn === 0 ? [] : [{ id: crab.id, size: crab.size, rects: bodyOf(crab.rects), seat: i, way: set.turn, age }];
  });
  return { cols, laid: laidOf(props), crabs };
}
const places = noPlaces();
let lastSpec = null;
let lastInks = null;
const forgetFoot = () => {
  lastSpec = null;
  lastInks = null;
  cue = null;
  places.crabs.clear();
  Object.assign(facts, { at: 0, news: "", isAhead: false, isAtWork: false });
};
async function inksOf($, spec) {
  try {
    const ground = groundIn((await $.state.get({ plugin: "skins", key: "ground" })).value);
    const isLight = (await $.state.get({ plugin: "skins", key: "isLight" })).value === true;
    return groundSeen(spec.sky, isLight ? "light" : "dark", ground);
  } catch {
    return groundSeen(spec.sky, "dark", null);
  }
}
let platform;
async function platformOf($) {
  try {
    return (await $.session.info()).platform;
  } catch {
    return;
  }
}
let lastRoom = null;
const roomOf = (pane) => {
  if (lastRoom === null || (pane.floatColumns ?? 0) > 0)
    lastRoom = footRoom(pane, platform);
  return lastRoom;
};
const PROBE = "savvy-foot-probe";
const CLIENTS = "savvy-foot";
let screen = null;
const SCREEN_KEY = "foot-screen";
let isKeptAsked = false;
async function recallScreen($) {
  if (isKeptAsked || screen !== null)
    return;
  isKeptAsked = true;
  const kept = screenOf({ screen: await $.store.get(SCREEN_KEY).catch(() => {
    return;
  }) });
  screen ??= kept ?? null;
}
const keepScreen = ($, seen) => $.store.set(SCREEN_KEY, seen).catch((cause) => $.ui.log(`savvy-progress: the screen was not kept: ${String(cause)}`, { to: "debug" }));
const clients = { isLive: false, since: 0, falls: 0, quietUntil: 0 };
const SECOND = 1000;
const WAITS = { load: [15, 30, 60, 120], late: [2, 5, 15, 60] };
const STEADY_MS = 60 * SECOND;
const waitOf = (phase) => {
  const waits = phase === "load" ? WAITS.load : WAITS.late;
  return (waits[Math.min(clients.falls, waits.length - 1)] ?? 60) * SECOND;
};
const isMovedByClients = () => clients.isLive && platform !== "windows";
const beatAtom = atom({ plugin: "savvy-progress", key: "footBeat" }, 0);
async function redraw($) {
  try {
    await update($, beatAtom, (n) => n + 1);
  } catch (cause) {
    $.ui.log(`savvy-progress: the scene was not drawn again: ${String(cause)}`, { to: "debug" });
  }
}
const RESTED_MS = 600 * SECOND;
const WORK = { ms: 600, ticks: 4 };
const WALK = { ms: 200, ticks: 1 };
const LAST_REST = { ms: 300 * SECOND, ticks: 3 };
const RESTS = [{ ms: 2400, ticks: 3, untilMs: 120 * SECOND }, { ms: 12 * SECOND, ticks: 3, untilMs: RESTED_MS }, LAST_REST];
const motion = { beat: 0, t: 0, due: null, beaten: null, isAtRest: false, stirred: 0 };
const LATE_MS = 5 * SECOND;
const FACTS_EVERY = 4;
const FACTS_MS = 2 * SECOND;
const facts = { at: 0, news: "", isAhead: false, isAtWork: false, isAsked: false };
async function readAhead($) {
  try {
    const spec = await sceneFacts(stripIo($), SPEC_PX);
    const isMoved = JSON.stringify(spec) !== JSON.stringify(lastSpec);
    lastSpec = spec;
    facts.at = await $.clock.now();
    facts.isAhead = true;
    return isMoved;
  } catch (cause) {
    $.ui.log(`savvy-progress: the scene's facts were not read ahead: ${String(cause)}`, { to: "debug" });
    facts.at = 0;
    return true;
  }
}
function factsOn($) {
  if (facts.isAsked || !isMovedByClients())
    return;
  facts.isAsked = true;
  $.clock.after(FACTS_MS, () => {
    facts.isAsked = false;
    readAhead($).then((isMoved) => isMoved ? redraw($) : factsOn($));
  });
}
function beatOn($, { isAtWork, isWalking, now }) {
  if (isMovedByClients())
    return;
  motion.isAtRest = !isAtWork && !isWalking;
  if (isAtWork)
    motion.stirred = now;
  const pace = isWalking ? WALK : isAtWork ? WORK : RESTS.find((one) => now - motion.stirred < (one.untilMs ?? 1 / 0)) ?? LAST_REST;
  if (motion.due !== null && motion.due.at <= now + pace.ms && now - motion.due.at < LATE_MS)
    return;
  const due = { at: now + pace.ms };
  motion.due = due;
  $.clock.after(pace.ms, () => {
    if (motion.due !== due)
      return;
    motion.due = null;
    motion.beaten = due.at;
    motion.beat += 1;
    motion.t += pace.ticks;
    if (facts.isAtWork && motion.beat % FACTS_EVERY === 0)
      readAhead($).then(() => redraw($));
    else
      redraw($);
  });
}
let cue = null;
function cueOf($, spec, now) {
  const last = cue;
  cue = cueNow(last, { ticked: spec.ticked ?? [], isAllDone: spec.steps.length > 0 && spec.steps.every(isDone$1), now });
  if (cue === null)
    return {};
  const { at, ...told } = cue;
  if (cue !== last)
    $.clock.after(CUE_MS[cue.kind], () => void redraw($));
  return { cue: { ...told, age: now - at } };
}
const WALK_SPARE = 200;
let arrival = null;
function whenArrived($, ms) {
  const asked = {};
  arrival = asked;
  $.clock.after(ms + WALK_SPARE, () => {
    if (arrival === asked)
      redraw($);
  });
}
const CARDS_MS = 2 * SECOND;
let told = null;
function cardsOf(props, now) {
  const shape = JSON.stringify([props.cols, laidOf(props), props.lead.id, props.helpers.map((helper) => helper.id)]);
  if (told !== null && told.shape === shape && now - told.at < CARDS_MS)
    return told.props;
  const still = ({ sign: _, walk: _walk, ...crab }) => ({ ...crab, rects: [], isMoving: false, isNew: false, isLeaving: false, landsIn: 0 });
  told = { at: now, shape, props: { ...props, only: props.lead.id, isLively: false, lead: still(props.lead), helpers: props.helpers.map(still) } };
  return told.props;
}
function footTree(ui, spec, room) {
  const { Box, Client } = ui;
  const { cols, from } = sceneBand(room.cols);
  const { inks } = room;
  const crew = footOf(spec, cols);
  const lit = inLight(room.cue?.kind === "done" ? cheering(crew) : crew, spec.sky.phase, inks);
  const isMoved = isMovedByClients();
  const coming = comers(lit, cols, { now: room.now, isMoved });
  const laid = laidOf(lit);
  const props = onTheWay(lit, laid, places, room.now);
  const walks = [props.lead, ...props.helpers].flatMap((crab) => crab.walk === undefined ? [] : [crab.walk.ms - crab.walk.age]);
  if (isMoved && walks.length > 0)
    room.onWalk?.(Math.max(...walks));
  const ground = { cols, laid, air: props.air, inks };
  const life = { ...ground, isLively: props.isLively, ...room.cue === undefined ? {} : { cue: room.cue } };
  const plan = { cols, laid, isAllDone: laid.steps.length > 0 && laid.steps.every((state) => state === "done") };
  const layer = { position: "absolute", left: from, bottom: 0, width: cols };
  const live = isMoved ? {
    life: h(Box, {
      key: "life-live",
      ...layer
    }, h(Client, {
      key: "savvy-foot-life",
      module: "./foot-life.tsx",
      props: life,
      width: cols
    })),
    helpers: props.helpers.map((crab) => h(Box, {
      key: `${crab.id}-live`,
      ...layer
    }, h(Client, {
      key: `savvy-foot-${crab.id}`,
      module: "./foot-client.tsx",
      props: sceneOf(props, crab.id),
      width: cols
    }))),
    arrive: coming.crabs.length === 0 ? null : h(Box, {
      key: "arrive-live",
      ...layer
    }, h(Client, {
      key: "savvy-foot-arrive",
      module: "./foot-arrive.tsx",
      props: coming,
      width: cols
    }))
  } : null;
  const cards = clients.isLive ? h(Box, {
    key: "cards",
    ...layer
  }, h(Client, {
    key: "savvy-foot",
    module: "./foot-client.tsx",
    props: { ...isMoved ? sceneOf(props, props.lead.id) : cardsOf(props, room.now), maxRows: room.rows },
    width: cols
  })) : null;
  room.onBeat({ isAtWork: room.cue !== undefined || props.isLively || props.helpers.some((crab) => crab.isMoving), isWalking: walks.length > 0 });
  const beat = { beat: motion.beat, t: motion.t };
  const spent = cards === null ? 0 : Math.ceil(JSON.stringify([live, cards]).length / 4000) * 4000;
  const rest = stillScene(ui, { props, ground, plan, life, inks, isMoved, spent, beat });
  const lies = (key, boxes) => h(Box, {
    key,
    ...layer,
    height: FOOT_ROWS.rest
  }, boxes);
  return h(Box, {
    width: 0,
    height: 1
  }, h(Box, {
    key: "scene",
    position: "absolute",
    anchor: "above",
    right: cells(room.right),
    width: room.cols,
    height: FOOT_ROWS.rest
  }, turf(ui, room.cols, inks.sand2), lies("land", rest.back), live?.life ?? null, props.helpers.flatMap((crab, i) => [lies(crab.id, rest.helpers[i] ?? []), live?.helpers[i] ?? null]), lies("plan", rest.plan), lies("lead", rest.lead), cards, live?.arrive ?? null, room.now < clients.quietUntil ? null : h(Box, {
    key: "probe",
    position: "absolute",
    left: 0,
    bottom: 0,
    width: 1,
    height: 1,
    overflow: "hidden"
  }, h(Client, {
    key: PROBE,
    module: "./foot-probe.tsx",
    props: {},
    width: 1,
    height: 1
  }))));
}
const askedOf = (data) => typeof data === "object" && data !== null ? data.action : undefined;
function onClients(on) {
  on("ui.message", async ($, e, next) => {
    const seen = e.element === PROBE ? screenOf(e.data) : undefined;
    if (seen !== undefined) {
      const isMoved = screen?.cell !== seen.cell || screen.scale !== seen.scale;
      const isNew = !clients.isLive || isMoved;
      screen = seen;
      if (isMoved)
        await keepScreen($, seen);
      if (!clients.isLive)
        clients.since = await $.clock.now();
      clients.isLive = true;
      if (isNew)
        await redraw($);
      return {};
    }
    const asked = e.element === CLIENTS ? askedOf(e.data) : undefined;
    if (asked === OPEN_AGENTS)
      await showPane($);
    else if (asked === OPEN_LOG)
      await showDimiLog($);
    else
      return next(e);
    return {};
  }).catch(($, e, next) => next(e));
  on("ui.fault", async ($, e, next) => {
    if (!String(e.element).startsWith(CLIENTS))
      return next(e);
    const now = await $.clock.now();
    if (now < clients.quietUntil)
      return next(e);
    if (clients.isLive && now - clients.since > STEADY_MS)
      clients.falls = 0;
    const wait = waitOf(e.phase);
    clients.falls += 1;
    clients.isLive = false;
    clients.quietUntil = now + wait;
    $.ui.log(`savvy-progress: the scene's cards are sent for again in ${wait / SECOND} s: ${String(e.element)} (${String(e.phase)}): ${String(e.reason)}`, { to: "debug" });
    $.clock.after(wait, () => void redraw($));
    return next(e);
  });
}
function onFoot(on) {
  onClients(on);
  on("ui.render", { component: "BesidePrompt" }, async ($, e, next) => {
    const ui = $.ui.resolve(e);
    if (e.surface !== "desktop" || !("Client" in ui))
      return next(e);
    if (!await isWorldAsked($)) {
      forgetFoot();
      return next(e);
    }
    await read($, beatAtom);
    const now = await $.clock.now();
    const isBeat = motion.beaten !== null && now - motion.beaten < LATE_MS;
    if (!isBeat)
      motion.stirred = now;
    const isMoveOnly = isBeat && !isMovedByClients() && motion.beat % FACTS_EVERY !== 0 && now - motion.stirred < RESTED_MS;
    motion.beaten = null;
    if (isMoveOnly && motion.isAtRest)
      await listenForWork($);
    const news = await newsOf($);
    const isAhead = facts.isAhead;
    const isHeld = facts.isAtWork && news === facts.news && (isAhead || now - facts.at < FACTS_MS);
    facts.isAhead = false;
    facts.news = news;
    const isKept = (isMoveOnly || isHeld) && lastSpec !== null;
    const spec = isKept && lastSpec !== null ? lastSpec : await sceneFacts(stripIo($), SPEC_PX);
    if (!isKept)
      facts.at = now;
    const inks = isMoveOnly && lastInks !== null ? lastInks : await inksOf($, spec);
    platform ??= await platformOf($);
    await recallScreen($);
    tellScreen(platform, screen);
    const onBeat = (stir) => {
      facts.isAtWork = stir.isAtWork;
      beatOn($, { ...stir, now });
      if (stir.isAtWork)
        factsOn($);
    };
    const tree = footTree(ui, spec, { ...roomOf(e.props), ...cueOf($, isKept && !isAhead ? { ...spec, ticked: [] } : spec, now), now, inks, onBeat, onWalk: (ms) => whenArrived($, ms) });
    if (isKept && !facts.isAtWork)
      await listenForWork($);
    lastSpec = spec;
    lastInks = inks;
    return tree;
  }).catch(async ($, e, next) => {
    const kind = next.error.kind;
    if (kind === "re-entry" || e.surface !== "desktop" || lastSpec === null)
      return next(e);
    try {
      const ui = $.ui.resolve(e);
      if (!("Client" in ui))
        return next(e);
      const now = await $.clock.now();
      return footTree(ui, lastSpec, { ...roomOf(e.props), now, inks: lastInks ?? groundSeen(lastSpec.sky, "dark", null), onBeat: (stir) => beatOn($, { ...stir, now }) });
    } catch (cause) {
      $.ui.log(`savvy-progress: the scene's last facts could not be drawn either: ${String(cause)}`, { to: "debug" });
      return next(e);
    }
  });
}

const village = atom({ plugin: "savvy-progress", key: "village" }, null);
const villageSelfOf = (list) => ({
  helpers: sharedOf(list).map(({ name, title }) => ({ name, title })),
  dress: sharedDressOf(homeDress(list))
});
async function syncVillage($) {
  const next = villageSelfOf(await crewNow($));
  if (!isSame(await read($, village), next))
    await update($, village, () => next);
}

const self$1 = atom({ plugin: "savvy-progress", key: "self" }, null);
const chats$1 = atom({ plugin: "savvy-progress", key: "chats" }, []);
const flow$1 = atom({ plugin: "savvy-progress", key: "flow" }, null);
const job$1 = atom({ plugin: "savvy-progress", key: "job" }, null);
const tasks$1 = atom({ plugin: "savvy-progress", key: "tasks" }, []);
const hub$1 = atom({ plugin: "savvy-progress", key: "hub" }, { pane: HUB_PANE, detail: "", tone: "idle", at: 0 });
const UNREAD = { at: Number.NEGATIVE_INFINITY, isShown: false };
let last = UNREAD;
const forgetOthers = () => {
  last = UNREAD;
};
async function syncHub$1($) {
  const sources = { flow: await read($, flow$1), agents: await crewNow($), job: await read($, job$1), tasks: await read($, tasks$1) };
  const shown = hubCardOf({ ...sources, chats: await read($, chats$1) });
  if (isShowing(await read($, hub$1), shown))
    return;
  const at = await $.clock.now();
  await update($, hub$1, () => ({ pane: HUB_PANE, ...shown, at }));
}
const areOthersShown = () => last.isShown;
const isChatBusy = async ($) => {
  const mine = await read($, self$1);
  return isCrewBusy() || mine !== null && stateOf$2(mine) !== "idle";
};
async function readAll($) {
  last = { ...last, at: await $.clock.now() };
  const own = keyOf$1(await $.session.id());
  const entries = [];
  for (const key of await $.store.keys())
    if (key.startsWith(KEY_PREFIX) && key !== own)
      entries.push([key, await $.store.get(key)]);
  const found = scanOf(entries, own, await $.clock.now());
  for (const key of found.gone)
    await $.store.delete(key);
  if (isSame(found.chats, await read($, chats$1)))
    return;
  await update($, chats$1, () => found.chats);
  await syncHub$1($);
}
async function isChatsShown($) {
  if ((await $.ui.panes()).some((pane) => pane.id === PANE))
    return true;
  return (await $.state.get({ plugin: "modz", key: "stage" })).value?.pane === HUB_PANE;
}
async function readEvery($, isShown) {
  if (isShown)
    return READ_MS.shown;
  if ((await $.session.surfaces().catch(() => null))?.length === 0)
    return READ_MS.unseen;
  return await isChatBusy($) ? READ_MS.busy : READ_MS.idle;
}
async function readOthers($) {
  const isShown = await isChatsShown($);
  const hasAppeared = isShown && !last.isShown;
  last = { ...last, isShown };
  if (hasAppeared || await $.clock.now() - last.at >= await readEvery($, isShown))
    await readAll($);
}

const self = atom({ plugin: "savvy-progress", key: "self" }, null);
const crab = atom({ plugin: "savvy-progress", key: "crab" }, restingCrab(0));
const asking = atom({ plugin: "savvy-progress", key: "asking" }, false);
const NEVER = Number.NEGATIVE_INFINITY;
let wroteAt = NEVER;
const QUESTION_TOOL = "AskUserQuestion";
const ANY_END = ["answer", "aborted", "refusal", "error"];
const ANY_SESSION = [true, false];
const ANY_TOOL = /./;
const log = ($, what, error) => $.ui.log(`savvy-progress: ${what} (${String(error)})`, { to: "debug" });
async function change($, fn) {
  const prev = await read($, self);
  if (!prev)
    return false;
  const at = await $.clock.now();
  if (isSame(settle(prev, fn(prev), at), prev))
    return false;
  await update($, self, (current) => current ? settle(current, fn(current), at) : current);
  return true;
}
const planNow = ($) => $.state.get({ plugin: "plan-steps", key: "tasks" }).then((got) => got.value, () => {
  return;
});
async function publish($, isBeat) {
  const mine = await read($, self);
  if (!mine)
    return;
  const id = await $.session.id();
  if (id === mine.endedId)
    return;
  const list = await crewNow($);
  const beat = beatOf(mine, await $.clock.now(), { agents: sharedOf(list), plan: sharedPlanOf(await planNow($)), dress: sharedDressOf(homeDress(list)) });
  if (!isBeat && id === mine.id && isSame(bodyOf$1(beat), mine.sent))
    return;
  if (mine.id && mine.id !== id)
    await $.store.delete(keyOf$1(mine.id));
  await $.store.set(keyOf$1(id), beat);
  wroteAt = beat.at;
  await update($, self, (current) => current ? { ...current, id, sent: bodyOf$1(beat) } : current);
}
async function changeAndPublish($, fn) {
  try {
    if (await change($, fn))
      await publish($, false);
  } catch (error) {
    log($, "heartbeat not written", error);
  }
}
async function nameSelf($) {
  const id = await $.session.id();
  await nameSession($, id);
  const title = sidebarTitle(id);
  if (title !== undefined)
    await change($, (prev) => ({ ...prev, title }));
}
async function moveCrab($, fn) {
  const prev = await read($, crab);
  if (!isSame(fn(prev), prev))
    await update($, crab, fn);
}
async function nameFirst($) {
  try {
    await nameSelf($);
    await publish($, false);
  } catch (error) {
    log($, "no chat name this time", error);
  }
}
async function beat($) {
  try {
    await nameSelf($);
    const now = await $.clock.now();
    await publish($, now - wroteAt >= IDLE_BEAT_MS - HEARTBEAT_MS / 2 || await isChatBusy($));
    await moveCrab($, (prev) => rested(prev, now));
  } catch (error) {
    log($, "no chat heartbeat this beat", error);
  }
}
async function glance($) {
  try {
    await publish($, false);
    await syncVillage($);
    await readOthers($);
  } catch (error) {
    log($, "no look at the other chats this time", error);
  }
}
async function projectName($, cwd) {
  try {
    const repo = await $.session.repo();
    return projectOf(repo?.root ?? cwd);
  } catch (error) {
    log($, "no repository, naming the folder", error);
    return projectOf(cwd);
  }
}
async function followFolder($) {
  try {
    const project = await projectName($, await $.session.cwd());
    await change($, (prev) => ({ ...prev, project }));
  } catch (error) {
    log($, "the folder could not be read this beat", error);
  }
}
async function firstBeat($) {
  try {
    await publish($, true);
    await readAll($);
  } catch (error) {
    log($, "no chat heartbeat at the start", error);
  }
}
async function start($, cwd) {
  forgetTitle();
  forgetFoot();
  forgetOthers();
  wroteAt = NEVER;
  try {
    const turns = turnsFrom(await $.store.get(TURNS_KEY));
    await moveCrab($, (prev) => prev.mood === "working" ? { ...prev, turns } : { ...prev, mood: "sleeping", turns });
    const at = await $.clock.now();
    const project = await projectName($, cwd);
    const prev = await read($, self);
    await update($, self, () => prev ? { ...prev, project, endedId: undefined } : { ...blankSelf(at), project });
    await tellAsking($);
  } catch (error) {
    log($, "other chats and the crab wait for the next beat", error);
  }
  await startOutside($);
  await firstBeat($);
  $.clock.every(HEARTBEAT_MS, () => void followFolder($).then(() => beat($)));
  const isDue = pacer(() => areOthersShown() || hasOutside());
  $.clock.every(SCAN_MS, () => {
    if (!isDue())
      return;
    glance($);
    watchOutside($);
  });
  $.clock.after(0, () => void nameFirst($));
}
async function countTurn($) {
  const turns = turnsFrom(await $.store.get(TURNS_KEY)) + 1;
  await $.store.set(TURNS_KEY, turns);
  return turns;
}
async function crabEnded($, reason) {
  try {
    const at = await $.clock.now();
    const turns = reason === "answer" ? await countTurn($) : (await read($, crab)).turns;
    await moveCrab($, (prev) => ({ ...ended(prev, { reason, at }), turns }));
  } catch (error) {
    log($, "the crab missed a turn", error);
  }
}
const ASK_SHOWN_MS = 1200;
async function tellAsking($) {
  const isAsking = ((await read($, self))?.asks.length ?? 0) > 0;
  if (await read($, asking) !== isAsking)
    await update($, asking, () => isAsking);
}
const askOpened = async ($, id) => {
  await changeAndPublish($, (prev) => withAsk(prev, id));
  $.clock.after(ASK_SHOWN_MS, () => void tellAsking($).catch((error) => log($, "the scene did not hear of an ask", error)));
};
async function askClosed($, id) {
  if (typeof id !== "string" || !(await read($, self))?.asks.includes(id))
    return;
  await changeAndPublish($, (prev) => withoutAsk(prev, id));
  await tellAsking($);
}
function onSession(on) {
  on("session.start", { isInteractive: ANY_SESSION }, async ($, e, next) => {
    const result = await next(e);
    await start($, result.cwd);
    return result;
  }).catch(($, e, next) => next(e));
  on("session.end", async ($, e, next) => {
    try {
      await $.store.delete(keyOf$1(e.sessionId));
      const at = await $.clock.now();
      await update($, self, (prev) => ({ ...blankSelf(at), project: prev?.project ?? "", endedId: e.sessionId }));
      await tellAsking($);
    } catch (error) {
      log($, "heartbeat not removed", error);
    }
    return next(e);
  }).catch(($, e, next) => next(e));
}
function onTurns(on) {
  on("turn.start", async ($, e, next) => {
    stir();
    const result = await next(e);
    await changeAndPublish($, (prev) => ({ ...prev, isWorking: true, title: prev.title || titleOf(e.text) }));
    await moveCrab($, started$1).catch((error) => log($, "the crab missed a turn", error));
    return result;
  }).catch(($, e, next) => next(e));
  on("turn.complete", { reason: ANY_END }, async ($, e, next) => {
    stir();
    const result = await next(e);
    if (e.agentId !== undefined)
      return result;
    expectTitle();
    await changeAndPublish($, (prev) => ({ ...prev, isWorking: false, asks: [] }));
    await tellAsking($);
    await crabEnded($, e.reason);
    return result;
  }).catch(($, e, next) => next(e));
}
function onAsks(on) {
  on("tool.check", async ($, e, next) => {
    const verdict = await next(e);
    const id = e.tool_use_id;
    if (verdict.decision === "ask" && id !== undefined)
      await askOpened($, id);
    return verdict;
  }).catch(($, e, next) => next(e));
  on("tool.call", { tool: ANY_TOOL }, async ($, e, next) => {
    stir();
    const id = e.tool_use_id;
    if (typeof id === "string" && e.tool === QUESTION_TOOL)
      await askOpened($, id);
    try {
      return await next(e);
    } finally {
      await askClosed($, id);
    }
  }).catch(($, e, next) => next(e));
}
function onPresence(on) {
  onSession(on);
  onTurns(on);
  onAsks(on);
}

function blocksOf(css) {
  const blocks = [];
  let at = 0;
  while (at < css.length) {
    const open = css.indexOf("{", at);
    if (open === -1)
      break;
    let depth = 1;
    let close = open + 1;
    for (;close < css.length && depth > 0; close++)
      depth += css[close] === "{" ? 1 : css[close] === "}" ? -1 : 0;
    blocks.push({ prelude: css.slice(at, open).trim(), body: css.slice(open + 1, close - 1) });
    at = close;
  }
  return blocks;
}
function selectorsOf(prelude) {
  const parts = [];
  let depth = 0;
  let from = 0;
  for (let i = 0;i < prelude.length; i++) {
    const ch = prelude[i];
    if (ch === "(")
      depth++;
    else if (ch === ")")
      depth--;
    else if (ch === "," && depth === 0) {
      parts.push(prelude.slice(from, i));
      from = i + 1;
    }
  }
  return [...parts, prelude.slice(from)];
}
const classesIn = (text) => [...text.matchAll(/\.([\w-]+)/g)].map((match) => match[1] ?? "");
const isUsed = (selector, used) => {
  const anyOf = [...selector.matchAll(/:is\(([^)]*)\)/g)].map((match) => classesIn(match[1] ?? ""));
  const plain = classesIn(selector.replace(/:is\([^)]*\)/g, ""));
  return plain.every((name) => used.has(name)) && anyOf.every((group) => group.some((name) => used.has(name)));
};
const usedClasses = (markup) => new Set([...markup.matchAll(/class="([^"]*)"/g)].flatMap((match) => (match[1] ?? "").split(/\s+/).filter(Boolean)));
function keptRules(css, used) {
  return blocksOf(css).flatMap((block) => {
    if (block.prelude.startsWith("@keyframes"))
      return [block];
    if (!block.prelude.startsWith("@"))
      return selectorsOf(block.prelude).some((one) => isUsed(one, used)) ? [block] : [];
    const inner = keptRules(block.body, used);
    return inner.length > 0 ? [{ prelude: block.prelude, body: inner.map((b) => `${b.prelude}{${b.body}}`).join("") }] : [];
  });
}
const namedIn = (rules) => new Set(rules.flatMap((rule) => [...rule.body.matchAll(/animation(?:-name)?\s*:\s*([\w-]+)/g)].map((match) => match[1] ?? "")));
function prunedCss(css, markup) {
  const rules = keptRules(css, usedClasses(markup));
  const plain = rules.filter((rule) => !rule.prelude.startsWith("@keyframes"));
  const named = namedIn(plain.flatMap((rule) => rule.prelude.startsWith("@") ? blocksOf(rule.body) : [rule]));
  const kept = rules.filter((rule) => !rule.prelude.startsWith("@keyframes") || named.has(rule.prelude.replace("@keyframes", "").trim()));
  return kept.map((rule) => `${rule.prelude}{${rule.body}}`).join(`
`);
}
const stylesOf = (source) => [...source.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((match) => match[1] ?? "").join(`
`);

const GRID = { feet: 26 };
const CRAB = { w: 66, h: 44, x: 24, feetPad: 3 };
const THOUGHT_DROP = 7;
const REPORT = { sentences: 2, enough: 120 };
const CODE_WORD = /^[\w-]*$/;
const wordsOf = (event) => event.why || event.plain || event.tool;
function mergedLines(history) {
  const lines = [];
  for (const event of history) {
    const text = wordsOf(event);
    const last = lines.at(-1);
    if (last?.text === text)
      Object.assign(last, { count: last.count + 1, isError: last.isError || event.isError === true });
    else
      lines.push({ text, count: 1, isError: event.isError === true });
  }
  return lines;
}
const restLine = (crew, quiet) => {
  if (crew.kind === "waiting")
    return { text: waitWord(crew), count: 1, state: "waiting" };
  return crew.kind === "silent" && quiet !== "" ? { text: quiet, count: 1, state: "quiet" } : undefined;
};
function linesOf(run, hasResult, quiet) {
  const crew = crewStateOf(run);
  const isOpen = crew.kind === "working" || crew.kind === "silent" || crew.kind === "waiting";
  const lines = workLines(run, hasResult, isOpen);
  const now = restLine(crew, quiet);
  if (now === undefined)
    return lines;
  return [...lines.at(-1)?.state === "live" ? lines.slice(0, -1) : lines, now];
}
function workLines(run, hasResult, isOpen) {
  const merged = mergedLines(run.history ?? []);
  const done = (line) => ({ text: doneOf(line.text, plainLang()), count: line.count, state: line.isError ? "failed" : "done" });
  if (!isOpen)
    return hasResult ? [] : merged.slice(-1).map(done);
  const now = merged.at(-1);
  if (now === undefined)
    return [{ text: run.lastPlain || t().rowDoing[run.lastKind ?? "other"], count: 1, state: "live" }];
  const before = merged.at(-2);
  return [...before === undefined ? [] : [done(before)], { text: now.text, count: now.count, state: "live" }];
}
function whyOf(run, isPlanSaid) {
  if (crewStateOf(run).kind !== "working")
    return "";
  const because = run.history?.at(-1)?.because;
  if (because)
    return because;
  if (run.stepNote)
    return run.stepTotal ? `${t().rowStep(run.stepDone ?? 0, run.stepTotal)}: ${run.stepNote}` : run.stepNote;
  return run.planStep === undefined || isPlanSaid ? "" : t().rowPlan(run.planStep.at, run.planStep.of, run.planStep.subject);
}
const ITEM = "␞";
const prose = (text) => text.replace(/```[\s\S]*?```/g, " ").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/^\s*\|?[\s:|-]*-[\s:|-]*\|?\s*$/gm, "").replace(/^(\s*)\*\*(?=\d+[.)]\s)/gm, "$1").replace(/^\s*([-*+]|\d+[.)]|\|)\s+|^\s*\|/gm, ITEM).replace(/^\s*(#+|>)\s*/gm, "").replace(/\*\*|`/g, "").replace(/(?<!\w)__(?=\S)(.+?)(?<=\S)__(?![\w.])/g, "$1").replace(/(?<![\w*])\*(?=\S)|(?<=\S)\*(?![\w*])/g, "").replace(/\|/g, " ").replace(/\s+/g, " ").trim();
function firstSentences(report) {
  const sentences = prose(report).split(new RegExp(`(?<=[.!?…])\\s+|\\s*${ITEM}\\s*`, "u")).filter(Boolean);
  let said = "";
  for (const sentence of sentences.slice(0, REPORT.sentences)) {
    if (said.length >= REPORT.enough)
      break;
    said = said === "" ? sentence : `${said} ${sentence}`;
  }
  return said;
}
function resultOf(run) {
  const kind = crewStateOf(run).kind;
  if (kind === "done")
    return run.answer ? firstSentences(run.answer) : t().rowEnded.done;
  if (kind === "waiting" && run.status === "done")
    return run.answer ? firstSentences(run.answer) : "";
  if (kind === "ended")
    return t().rowEnded.gone;
  if (kind === "stopped")
    return t().rowEnded.stopped;
  if (kind !== "failed")
    return "";
  const reason = CODE_WORD.test(run.endReason ?? "") ? "" : run.endReason;
  return reason ? `${t().rowEnded.failed}: ${reason}` : t().rowEnded.failed;
}
function crabAt(run, stand) {
  const isWalking = stand.kind === "edit" || stand.kind === "run" || stand.kind === "test" || stand.kind === "save";
  const body = crab$3(0, -GRID.feet, { ...dressOf(run), look: lookOf$2(run), isWalking, isBusy: stand.kind !== undefined });
  const thought = stand.thought === "" ? "" : `<g transform="translate(0,${THOUGHT_DROP})">${bubble(stand.thought)}</g>`;
  const who = `<g class="lift"><g class="wig"><g class="${isWalking || stand.kind === undefined ? "" : "br"}">${body}</g></g>${thought}</g>`;
  const moving = `<g class="once${stand.kind === undefined ? "" : ` mv-${stand.kind}`}">${who}</g>`;
  return `<g transform="translate(${CRAB.x},${CRAB.h - CRAB.feetPad})"><g class="${stand.arrival}">${moving}</g></g>`;
}
const SOURCES = new Map;
const SOURCES_MAX = 64;
function sourceOf(body) {
  const known = SOURCES.get(body);
  if (known !== undefined)
    return known;
  const css = prunedCss(stylesOf(paneSvg(CRAB.w, CRAB.h, SCENE_CSS + ROW_CSS)), body);
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${CRAB.w}" height="${CRAB.h}" viewBox="0 0 ${CRAB.w} ${CRAB.h}"><style>${css}</style>${body}</svg>`;
  if (SOURCES.size >= SOURCES_MAX)
    SOURCES.delete(SOURCES.keys().next().value ?? "");
  SOURCES.set(body, source);
  return source;
}
const saidOf = (crew, kind, quiet) => {
  const ended = t().rowEnded;
  const words = { working: t().rowDoing[kind], waiting: waitWord(crew), silent: quiet || t().rowDoing[kind], done: ended.done, stopped: ended.stopped, failed: ended.failed, ended: ended.gone };
  return words[crew.kind];
};
function crabPic(run, pose = {}) {
  const quiet = pose.quiet ?? "";
  const crew = crewStateOf(run);
  const isAtWork = crew.kind === "working" && pose.isStill !== true;
  const kind = run.lastKind ?? "other";
  const isNew = (run.history ?? []).length <= 1;
  const stand = isAtWork ? { thought: thoughtOf(kind), kind, arrival: isNew ? "born" : "hop" } : { thought: "", arrival: "" };
  const body = `<g class="who"><rect width="${CRAB.w}" height="${CRAB.h}" fill="transparent"/>${crabAt(run, stand)}</g>`;
  const said = saidOf(crew, kind, quiet);
  return { source: sourceOf(body), alt: [lookOf$2(run).name, tradeWord(run), said].filter(Boolean).join(" · "), width: CRAB.w, height: CRAB.h };
}
function agentCard(run, opts = {}) {
  const result = resultOf(run);
  const quiet = (opts.at === undefined ? null : stuckOf(run, opts.at))?.reason ?? "";
  return {
    name: lookOf$2(run).name,
    spec: run.outside ? outsideWords(run, t())?.spec ?? "" : modelLine(run),
    task: opts.isTaskSaid === true ? "" : run.description,
    lines: linesOf(run, result !== "" && run.status === "done" && run.answer !== undefined, quiet),
    why: whyOf(run, opts.isPlanSaid === true),
    result,
    isFailed: crewStateOf(run).kind === "failed" || crewStateOf(run).kind === "stopped",
    isMoving: crewStateOf(run).kind === "working" && opts.isStill !== true,
    crab: crabPic(run, { quiet, isStill: opts.isStill })
  };
}

const OWN = new Set([TOOL, STEP_TOOL]);
const minute$1 = atom({ plugin: "savvy-progress", key: "minute" }, 0);
const isSameStep = (run, above) => above !== undefined && above.planStep !== undefined && above.planStep.subject === run.planStep?.subject && !above.stepNote && !above.history?.at(-1)?.because;
const isOwnTool = (tool) => OWN.has(tool);
const isQuietCall = (call) => isOwnTool(call.tool) && !call.isErrored && call.isInterrupted !== true;
const MARK = { live: "●", waiting: "◌", quiet: "◌", done: "✓", failed: "✗" };
const MARK_COLOR = { live: "claude", waiting: undefined, quiet: "warning", done: undefined, failed: "error" };
const lineOf = (ui, line, key) => {
  const { Text } = ui;
  return h(Text, {
    key,
    weight: line.state === "live" ? "medium" : undefined
  }, h(Text, {
    color: MARK_COLOR[line.state],
    dimColor: line.state === "done" || line.state === "waiting"
  }, `${MARK[line.state]} `), breakable(line.text), line.count > 1 ? h(Text, {
    dimColor: true
  }, ` ×${line.count}`) : null);
};
const cardOf = (ui, card, at) => {
  const { run } = at;
  const { Box, Svg, Text } = ui;
  return h(Box, {
    key: `agent-${run.id}`,
    flexDirection: "row",
    columnGap: 1,
    alignItems: "flex-start"
  }, h(Box, {
    flexShrink: 0
  }, h(Svg, {
    source: card.crab.source,
    alt: card.crab.alt,
    width: card.crab.width,
    height: card.crab.height,
    isInteractive: card.isMoving
  })), h(Box, {
    flexDirection: "column",
    flexShrink: 1,
    flexGrow: 1,
    minWidth: 0
  }, h(Text, null, h(Text, {
    weight: "semibold"
  }, card.name), card.spec === "" ? null : h(Text, {
    dimColor: true
  }, ` · ${card.spec}`)), card.task === "" ? null : h(Text, null, breakable(card.task)), card.lines.map((line, i) => lineOf(ui, line, `line-${i}`)), card.why === "" ? null : h(Text, {
    dimColor: true
  }, `↳ ${breakable(card.why)}`), card.result === "" ? null : h(Text, {
    color: card.isFailed ? "error" : undefined
  }, card.isFailed ? `✗ ${breakable(card.result)}` : `→ ${breakable(card.result)}`), outsideTree(ui, run, { key: `outside-${run.id}`, links: at.links })));
};
async function crewOf(ui, $, where) {
  const row = where.row ?? "";
  const [at, cwd] = await Promise.all([read($, minute$1), readSessionCwd($)]);
  const runs = new Map((await cardsOf$1($, where.spots)).map((run) => [run.id, run]));
  return where.spots.flatMap((spot, i) => {
    const run = runs.get(spot.id);
    if (run === undefined)
      return [];
    const above = where.spots[i - 1];
    const isPlanSaid = isAtWork(spot) && isSameStep(run, above === undefined ? undefined : runs.get(above.id));
    const links = { cwd, open: (path) => void openFileOf($, path) };
    return [cardOf(ui, agentCard(run, { isPlanSaid, isTaskSaid: row !== "" && run.toolUseId === row, at, isStill: !spot.isMoving }), { run, links })];
  });
}
const nothing = (ui) => {
  const { Box } = ui;
  return h(Box, null);
};
const cardsShown = async ($, crew) => crew.length > 0 && await isWorldAsked($) ? crew.filter((run) => !isAtWork(run)) : crew;
function onTranscript(on) {
  on("ui.render", { component: "ToolUse" }, async ($, e, next) => {
    if (isQuietCall(e.props))
      return nothing($.ui.resolve(e));
    const crew = e.surface === "desktop" ? await cardsShown($, await standingAt($, [e.props.tool_use_id])) : [];
    if (crew.length === 0)
      return next(e);
    const ui = $.ui.resolve(e);
    const { Box } = ui;
    return pinned(e, h(Box, {
      flexDirection: "column",
      rowGap: 1
    }, await next(e), await crewOf(ui, $, { spots: crew, row: e.props.tool_use_id })));
  });
  on("ui.render", { component: "AssistantMessage" }, async ($, e, next) => {
    if (e.surface !== "desktop")
      return next(e);
    const row = textKey(e.props.text);
    const crew = await cardsShown($, isShortWords(row) ? await sharedAt($, row) : await standingAtWords($, row));
    if (crew.length === 0)
      return next(e);
    const ui = $.ui.resolve(e);
    const { Box } = ui;
    return pinned(e, h(Box, {
      flexDirection: "column",
      rowGap: 1
    }, await next(e), await crewOf(ui, $, { spots: crew })));
  });
  on("ui.render", { component: "ToolResult" }, async ($, e, next) => {
    if (!isQuietCall(e.props))
      return next(e);
    return nothing($.ui.resolve(e));
  });
  on("ui.render", { component: "ToolGroup" }, async ($, e, next) => {
    const calls = e.props.calls;
    if (calls.length > 0 && calls.every(isQuietCall))
      return nothing($.ui.resolve(e));
    const rows = calls.flatMap((call) => call.tool_use_id ?? []);
    const workers = e.surface === "desktop" ? await cardsShown($, await standingAt($, rows)) : [];
    if (workers.length === 0)
      return next(e);
    const ui = $.ui.resolve(e);
    const { Box } = ui;
    return pinned(e, h(Box, {
      flexDirection: "column",
      rowGap: 1
    }, await next(e), await crewOf(ui, $, { spots: workers })));
  });
}

const transcriptAtom = atom({ plugin: "savvy-progress", key: "transcript" }, "");
const minute = atom({ plugin: "savvy-progress", key: "minute" }, 0);
const limit = atom({ plugin: "savvy-progress", key: "limit" }, null);
const flow = atom({ plugin: "savvy-progress", key: "flow" }, null);
const job = atom({ plugin: "savvy-progress", key: "job" }, null);
const tasks = atom({ plugin: "savvy-progress", key: "tasks" }, []);
const types = atom({ plugin: "savvy-progress", key: "types" }, BUILTIN_TYPES);
const hub = atom({ plugin: "savvy-progress", key: "hub" }, { pane: HUB_PANE, detail: "", tone: "idle", at: 0 });
const chats = atom({ plugin: "savvy-progress", key: "chats" }, []);
const BUSY_TICK_MS = 1000;
const IDLE_TICK_MS = 5000;
const MINUTE_MS = 60000;
const AGENTS_DIR = ".claude/agents";
const PROGRESS_SPEC = {
  name: "progress",
  description: "Report /savvy-flow progress to the progress bar above the prompt and the agents panel. " + 'Call it after presenting the plan (title, total, tasks, phase "delegate"), each time a task is accepted (done), ' + "when switching phase or re-planning (tasks), and once at the end with finished: true. Fields left out keep their previous value. " + "For the main session only: a call from a subagent is ignored (workers report with `step`).",
  inputSchema: {
    type: "object",
    properties: {
      title: { type: "string", description: "Short name of the overall task, a few words." },
      total: { type: "integer", minimum: 0, description: "Number of planned worker tasks." },
      done: { type: "integer", minimum: 0, description: "Number of tasks accepted after review." },
      phase: { type: "string", enum: [...PHASES] },
      finished: { type: "boolean", description: "True once the flow is closed." },
      tasks: {
        type: "array",
        description: "The planned worker tasks in order, numbered from 1. Each title must equal the Agent tool `description` the task will be delegated with, so the panel can match runs to tasks.",
        items: {
          type: "object",
          properties: {
            title: { type: "string", description: "A few words; reused verbatim as the Agent description." },
            tier: { type: "string", enum: [...TIERS] },
            after: { type: "array", items: { type: "integer" }, description: "Numbers of the tasks this one waits for." }
          },
          required: ["title", "tier"]
        }
      }
    }
  }
};
const STEP_SPEC = {
  name: "step",
  description: "Savvy-flow workers only: report your own task steps to the agents panel, as your brief says.",
  inputSchema: {
    type: "object",
    properties: {
      done: { type: "integer", minimum: 0, description: "Steps finished." },
      total: { type: "integer", minimum: 1, description: "Steps planned." },
      note: { type: "string", description: "The step under way, a few words." }
    },
    required: ["done"]
  },
  isDeferred: false
};
async function settingsLang($) {
  try {
    const settings = await $.settings.read();
    return langOf(settings.language);
  } catch (error) {
    $.ui.log(`savvy-progress: settings unreadable, using the locale (${String(error)})`, { to: "debug" });
    return null;
  }
}
async function detectLang($, option) {
  if (isLang(option))
    return option;
  const fromModz = langOf(await $.env.get("MODZ_LANG").catch(() => {
    return;
  }));
  if (fromModz)
    return fromModz;
  const fromSettings = await settingsLang($);
  if (fromSettings)
    return fromSettings;
  const locale = await $.env.get("LC_ALL") || await $.env.get("LC_MESSAGES") || await $.env.get("LANG");
  return langOf(locale) ?? "en";
}
async function seedLimit($) {
  try {
    const usage = await $.session.usage();
    const reading = readingOf(usage.rateLimits, usage.cost?.usd);
    const prev = await read($, limit);
    if (reading && !isSame(trackLimit(prev, reading), prev))
      await update($, limit, (p) => trackLimit(p, reading));
  } catch (error) {
    $.ui.log(`savvy-progress: no usage yet, the 5h share waits for a measure (${String(error)})`, { to: "debug" });
  }
}
async function scanDir($, dir, source) {
  const found = [];
  try {
    for (const entry of await $.fs.list(dir)) {
      if (!entry.name.endsWith(".md"))
        continue;
      const type = parseAgentFile(await $.fs.read(`${dir}/${entry.name}`), source);
      if (type)
        found.push(type);
    }
  } catch (error) {
    $.ui.log(`savvy-progress: no agent files in ${dir} (${String(error)})`, { to: "debug" });
  }
  return found;
}
async function scanTypes($) {
  const home = await homeOf($);
  const project = await scanDir($, AGENTS_DIR, "project");
  const user = home ? await scanDir($, `${home}/${AGENTS_DIR}`, "user") : [];
  const found = [...project, ...user];
  const known = await read($, types);
  if (found.length && !isSame(mergeTypes(known, found), known))
    await update($, types, (current) => mergeTypes(current, found));
}
async function syncRoster($) {
  try {
    const listed = await $.agent.list().catch(() => null);
    const roster = listed === null ? null : await withoutGone($, listed);
    const at = await $.clock.now();
    const prev = await crewNow($);
    const fold = (list) => withStates(roster === null ? list : reconcile(list, roster, at), at);
    if (fold(prev) === prev && !isCrewBehind())
      return;
    await writeAgents($, fold);
    await syncHub($);
  } catch (error) {
    $.ui.log(`savvy-progress: no agent list this beat (${String(error)})`, { to: "debug" });
  }
}
async function look($) {
  await syncRoster($);
  if (!isAnyBusy())
    return;
  const at = await $.clock.now();
  const whole = Math.floor(at / MINUTE_MS) * MINUTE_MS;
  if (await read($, minute) !== whole)
    await update($, minute, () => whole);
}
function startBeat($) {
  let busy = null;
  const tick = () => {
    if (!isCrewBusy()) {
      busy?.cancel();
      busy = null;
    }
    look($);
  };
  const hurry = () => {
    busy ??= $.clock.every(BUSY_TICK_MS, tick);
  };
  whenBusy(hurry);
  const isDue = pacer();
  $.clock.every(IDLE_TICK_MS, () => {
    if (busy === null && isDue())
      tick();
  });
  if (isCrewBusy())
    hurry();
}
async function syncHub($, isForced = false) {
  const sources = { flow: await read($, flow), agents: await crewNow($), job: await read($, job), tasks: await read($, tasks) };
  const shown = hubCardOf({ ...sources, chats: await read($, chats) });
  await syncVillage($);
  if (!isForced && isShowing(await read($, hub), shown))
    return;
  const at = await $.clock.now();
  await update($, hub, () => ({ pane: HUB_PANE, ...shown, at }));
}
function onHubSources(on) {
  on("state.set", { plugin: "savvy-progress", key: "flow" }, async ($, e, next) => {
    const done = await next(e);
    await syncHub($);
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "savvy-progress", key: "agents" }, async ($, e, next) => {
    const done = await next(e);
    noteCrew(e.value);
    await syncHub($);
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "savvy-progress", key: "job" }, async ($, e, next) => {
    const done = await next(e);
    await syncHub($);
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "savvy-progress", key: "tasks" }, async ($, e, next) => {
    const done = await next(e);
    await syncHub($);
    return done;
  }).catch(($, e, next) => next(e));
}
const register = (on, options) => {
  learnAddedFolders(on);
  on("classic.SessionStart", async ($, e, next) => {
    const path = typeof e.transcript_path === "string" ? e.transcript_path : "";
    setMainTranscript(path);
    await update($, transcriptAtom, () => path);
    return next(e);
  }).catch(($, e, next) => next(e));
  on("session.start", async ($, e, next) => {
    forgetCrew();
    setLang(await detectLang($, options.language));
    setMainTranscript(await read($, transcriptAtom));
    const started = await next(e);
    await $.tool.register(PROGRESS_SPEC);
    await $.tool.register(STEP_SPEC);
    await $.command.register({
      name: "agents-info",
      description: t().command
    });
    startBeat($);
    await syncRoster($);
    await writeAgents($, (list) => list);
    await seedLimit($);
    await scanTypes($);
    await syncHub($, true);
    return started;
  });
  onEvents(on);
  onPane(on);
  onDispatch(on);
  onBand(on, { isCrabInBand: options.crabInBand === true });
  onBackdrop(on);
  onPlaceAndWeather(on);
  onFoot(on);
  onPresence(on);
  onHubSources(on);
  onTranscript(on);
};

export { register };

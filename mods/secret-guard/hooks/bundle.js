// Built by `bin/modz build` from the files beside it. Never edited by hand.
import { atom, read, update } from 'claude-code';

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const BITS_PER_CHAR = 6;
const BITS_PER_BYTE = 8;
const BYTE_MASK = 255;
const URL_TWIN = { "+": "-", "/": "_" };
function decodeBase64Url(text) {
  let buffer = 0;
  let bits = 0;
  let out = "";
  for (const char of text.replace(/=+$/, "")) {
    const value = ALPHABET.indexOf(URL_TWIN[char] ?? char);
    if (value < 0)
      return "";
    buffer = buffer << BITS_PER_CHAR | value;
    bits += BITS_PER_CHAR;
    if (bits >= BITS_PER_BYTE) {
      bits -= BITS_PER_BYTE;
      out += String.fromCharCode(buffer >> bits & BYTE_MASK);
    }
  }
  return out;
}
function isServiceRoleJwt(token) {
  const payload = token.split(".")[1];
  if (payload === undefined)
    return false;
  return /"role"\s*:\s*"service_role"/.test(decodeBase64Url(payload));
}

const ENTROPY_MIN = 3.5;
const GENERIC_MIN = 12;
const GENERIC_LONG = 24;
const MASK_KEEP = 4;
const SCAN_MAX_CHARS = 2000000;
const isMixed = (value) => /[A-Z]/.test(value) && /[a-z]/.test(value) && /\d/.test(value);
const isMixedCase = (value) => /[A-Z]/.test(value) && /[a-z]/.test(value);
const RULES = [
  { kind: "anthropic", label: "Anthropic API key", pattern: /sk-ant-[A-Za-z0-9_-]{20,}/g, envName: "ANTHROPIC_API_KEY" },
  { kind: "openai", label: "sk- API key", pattern: /\bsk-(?!ant-)[A-Za-z0-9_-]{20,}/g, envName: "OPENAI_API_KEY", isReal: isMixed },
  { kind: "stripe", label: "Stripe live key", pattern: /\b(?:sk|rk)_live_[0-9a-zA-Z]{16,}/g, envName: "STRIPE_SECRET_KEY" },
  { kind: "stripe", label: "Stripe test key", pattern: /\b(?:sk|rk)_test_[0-9a-zA-Z]{16,}/g, envName: "STRIPE_SECRET_KEY" },
  { kind: "aws-id", label: "AWS access key id", pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, envName: "AWS_ACCESS_KEY_ID" },
  {
    kind: "aws-secret",
    label: "AWS secret key",
    pattern: /aws_?secret_?access_?key["']?\s*[:=]\s*["']?([A-Za-z0-9/+=]{40})/gi,
    envName: "AWS_SECRET_ACCESS_KEY",
    group: 1
  },
  { kind: "github", label: "GitHub token", pattern: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})/g, envName: "GITHUB_TOKEN" },
  { kind: "gitlab", label: "GitLab token", pattern: /\bglpat-[0-9A-Za-z_-]{20,}/g, envName: "GITLAB_TOKEN" },
  { kind: "slack", label: "Slack token", pattern: /\bxox[abposr]-[0-9A-Za-z-]{20,}/g, envName: "SLACK_TOKEN", isReal: isMixed },
  { kind: "slack-webhook", label: "Slack webhook URL", pattern: /https:\/\/hooks\.slack\.com\/(?:services|workflows|triggers)\/[A-Za-z0-9_/-]{20,}/g, envName: "SLACK_WEBHOOK_URL" },
  { kind: "google", label: "Google API key", pattern: /\bAIza[0-9A-Za-z_-]{35}/g, envName: "GOOGLE_API_KEY" },
  { kind: "huggingface", label: "Hugging Face token", pattern: /\bhf_[A-Za-z0-9]{30,}/g, envName: "HF_TOKEN", isReal: isMixedCase },
  { kind: "sendgrid", label: "SendGrid API key", pattern: /\bSG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}/g, envName: "SENDGRID_API_KEY" },
  { kind: "supabase-secret", label: "Supabase secret key", pattern: /\bsb_secret_[A-Za-z0-9_-]{20,}/g, envName: "SUPABASE_SECRET_KEY" },
  {
    kind: "database-url",
    label: "database URL with a password",
    pattern: /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?):\/\/[^\s:@/'"`]+:[^\s@/'"`]+@[^\s'"`]+/g,
    envName: "DATABASE_URL",
    isReal: (url) => isRealPassword(url)
  },
  { kind: "bearer", label: "bearer token", pattern: /\bBearer\s+([A-Za-z0-9._~+/-]{16,}=*)/g, envName: "API_TOKEN", group: 1, isMovable: false, isReal: (value) => isRandomLooking(value) },
  { kind: "private-key", label: "private key", pattern: /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY(?: BLOCK)?-----/g, envName: "PRIVATE_KEY", isMovable: false }
];
const JWT = /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g;
const GENERIC = /\b((?:[A-Za-z_][A-Za-z0-9_]*)?(?:SECRET|TOKEN|PASSWORD|PASSWD|PWD)|[A-Za-z_][A-Za-z0-9_]*(?:KEY|AUTH|CREDENTIALS?|_PASS))\b["']?\s*[:=]\s*(["'`]?)([^\s"'`;,()[\]{}]{12,})\2/gi;
const PLACEHOLDER = /⟦|process\.env|os\.environ|getenv|\$\{|<|>|your|xxx|example|changeme|placeholder|dummy|redacted|\*\*\*/i;
const MEMBER_ACCESS = /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)+$/;
const DOTTED_NAME = /^[A-Za-z][A-Za-z0-9]*(?:[-.][A-Za-z][A-Za-z0-9]*)+$/;
const FILE_PATH = /^(?:(?:~|\.{1,2})?\/[\w.@-]+(?:\/[\w.@-]+)*\/?|[\w.@-]+(?:\/[\w.@-]+)+\.[A-Za-z][A-Za-z0-9]{0,4})$/;
const HEX = /^[0-9a-f]+$/i;
const GIT_SHA = /^[0-9a-f]{40}$/;
const HASH_NAME = /CACHE|HASH|SHA|DIGEST|ETAG|CHECKSUM|COMMIT|REVISION|INTEGRITY/i;
const SECRET_NAME = /SECRET|PASSWORD|PASSWD|PWD|PRIVATE|API|AUTH|ACCESS|SESSION|GITHUB|GH_/i;
const DEFAULT_PASSWORDS = /^(?:password|pass|postgres|root|secret|admin|test|mysql|redis|guest)$/i;
const TEST_PATH = /(^|\/)(tests?|__tests__|fixtures?|__mocks__)\/|\.(test|spec)\.[cm]?[jt]sx?$/;
const LENIENT_IN_TESTS = new Set(["generic", "private-key"]);
const FAKE_VALUE = /test|fake|dummy|mock|sample|example|fixture/i;
function isTestPath(path) {
  return TEST_PATH.test(path);
}
function mask(value) {
  return `${value.slice(0, MASK_KEEP)}****`;
}
function entropy(text) {
  const counts = new Map;
  for (const char of text)
    counts.set(char, (counts.get(char) ?? 0) + 1);
  let bits = 0;
  for (const count of counts.values()) {
    const share = count / text.length;
    bits -= share * Math.log2(share);
  }
  return bits;
}
function lineAt(text, index) {
  let line = 1;
  for (let at = 0;at < index; at += 1)
    if (text.charCodeAt(at) === 10)
      line += 1;
  return line;
}
function isRandomLooking(value) {
  if (value.length < GENERIC_MIN || PLACEHOLDER.test(value) || MEMBER_ACCESS.test(value) || DOTTED_NAME.test(value) || FILE_PATH.test(value))
    return false;
  const hasDigit = /\d/.test(value);
  return entropy(value) >= ENTROPY_MIN && (hasDigit || value.length >= GENERIC_LONG);
}
function isHashLike(name, value) {
  return HEX.test(value) && (HASH_NAME.test(name) || GIT_SHA.test(value) && !SECRET_NAME.test(name));
}
function isRealPassword(url) {
  const [, user = "", password = ""] = /:\/\/([^:]+):([^@]+)@/.exec(url) ?? [];
  return password !== user && !password.startsWith("$") && !PLACEHOLDER.test(password) && !DEFAULT_PASSWORDS.test(password);
}
function envNameOf(name) {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1_$2").replace(/[^A-Za-z0-9_]/g, "_").toUpperCase();
}
function ruleHits(text) {
  const found = [];
  for (const rule of RULES) {
    for (const match of text.matchAll(rule.pattern)) {
      const value = match[rule.group ?? 0] ?? "";
      if (value === "" || rule.isReal?.(value) === false)
        continue;
      found.push({ kind: rule.kind, label: rule.label, value, envName: rule.envName, line: lineAt(text, match.index ?? 0), isMovable: rule.isMovable !== false });
    }
  }
  for (const match of text.matchAll(JWT)) {
    if (!isServiceRoleJwt(match[0]))
      continue;
    found.push({ kind: "supabase", label: "Supabase service_role key", value: match[0], envName: "SUPABASE_SERVICE_ROLE_KEY", line: lineAt(text, match.index ?? 0), isMovable: true });
  }
  return found;
}
function genericHits(text, known) {
  const found = [];
  for (const match of text.matchAll(GENERIC)) {
    const name = match[1] ?? "";
    const value = match[3] ?? "";
    if ([...known].some((secret) => secret.includes(value) || value.includes(secret)) || !isRandomLooking(value) || isHashLike(name, value))
      continue;
    found.push({ kind: "generic", label: `${name} value`, value, envName: envNameOf(name), line: lineAt(text, match.index ?? 0), isMovable: true });
  }
  return found;
}
function findSecrets(text, path = "") {
  const isTest = isTestPath(path);
  const scanned = text.length > SCAN_MAX_CHARS ? text.slice(0, SCAN_MAX_CHARS) : text;
  const specific = ruleHits(scanned);
  const all = [...specific, ...genericHits(scanned, new Set(specific.map((secret) => secret.value)))];
  const seen = new Set;
  return all.filter((secret) => {
    if (isTest && (LENIENT_IN_TESTS.has(secret.kind) || FAKE_VALUE.test(secret.value)))
      return false;
    if (seen.has(secret.value))
      return false;
    seen.add(secret.value);
    return true;
  });
}

const SOURCE_LONG = "--source";
const SOURCE_SHORT = "-s";
const HERE = /^\.\/?$/;
function ghPush(tokens) {
  const isGh = (tokens[0] ?? "").split("/").pop() === "gh";
  if (!isGh || tokens[1] !== "repo" || tokens[2] !== "create" || !tokens.includes("--push"))
    return null;
  let source = null;
  for (const [at, word] of tokens.entries()) {
    if (word === SOURCE_LONG || word === SOURCE_SHORT)
      source = tokens[at + 1] ?? null;
    else if (word.startsWith(`${SOURCE_LONG}=`))
      source = word.slice(SOURCE_LONG.length + 1);
  }
  return { kind: "push", cwd: source === null || HERE.test(source) ? null : source };
}

const DRIVE = /^[A-Za-z]:(?=[\\/]|$)/;
const UNC = /^\\\\[^\\/]+[\\/]/;
const BASH_DRIVE = /^\/([A-Za-z])(?=\/|$)/;
const isWindowsPath = (path) => DRIVE.test(path) || UNC.test(path);
const slashed = (path) => isWindowsPath(path) ? path.replace(/\\/g, "/") : path;
const isRootedPath = (path) => path.startsWith("/") || isWindowsPath(path);
const fromBash = (path, cwd) => isWindowsPath(cwd) ? path.replace(BASH_DRIVE, (_, drive) => `${drive.toUpperCase()}:`) : path;
const baseName$1 = (path) => slashed(path).split("/").filter((part) => part !== "").at(-1) ?? path;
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
const homeFrom = async (get) => await get("HOME") || await get("USERPROFILE") || "";

const GIT_VALUE_OPTIONS = ["-C", "-c", "--git-dir", "--work-tree", "--namespace"];
const MAKERS = new Set(["mkdir", "cp", "mv", "rsync", "ln", "ditto", "install"]);
const MAKE_NOTHING = new Set(["cd", "echo", "printf", "pwd", "ls", "cat", "true", "false", "test", "[", "which", "type", "sleep", "export", "set", ":", "fi", "done", "esac"]);
const GIT_MAKERS = new Set(["init", "clone"]);
const GIT_MAKE_NOTHING = new Set(["add", "commit", "push", "status", "log", "diff", "show", "fetch", "config", "remote", "branch", "tag", "rev-parse", "ls-files"]);
const NOTHING = { names: [], isDoubtful: false };
const DOUBT = { names: [], isDoubtful: true };
const namesIn = (words) => words.flatMap((word) => !word.startsWith("-") ? [word] : word.includes("=") ? [word.slice(word.indexOf("=") + 1)] : []);
const repoName = (word) => /[/:]/.test(word) ? [(word.replace(/\/+$/, "").split(/[/:]/).pop() ?? "").replace(/\.git$/, "")] : [];
function madeByGit(command) {
  let at = 1;
  while ((command[at] ?? "").startsWith("-"))
    at += GIT_VALUE_OPTIONS.includes(command[at] ?? "") ? 2 : 1;
  const verb = command[at] ?? "";
  const rest = command.slice(at + 1);
  if (verb === "worktree" && rest[0] === "add")
    return { names: namesIn(rest.slice(1)), isDoubtful: false };
  if (GIT_MAKERS.has(verb))
    return { names: [...namesIn(rest), ...verb === "clone" ? namesIn(rest).flatMap(repoName) : []], isDoubtful: false };
  return GIT_MAKE_NOTHING.has(verb) ? NOTHING : DOUBT;
}
function madeBy(command) {
  const name = command[0] ?? "";
  if (name === "" || MAKE_NOTHING.has(name))
    return NOTHING;
  if (MAKERS.has(name))
    return { names: namesIn(command.slice(1)), isDoubtful: false };
  return name === "git" ? madeByGit(command) : DOUBT;
}
function tidy(path) {
  const parts = slashed(path).split("/").filter((part, at) => part !== "." && (part !== "" || at === 0));
  return parts.join("/") || path;
}

const EXE = ".exe";
const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/;
const REDIRECT_ALONE = /^(?:\d*|&)(?:>>?|<|>\|)$/;
const REDIRECT_GLUED = /^(?:\d*|&)(?:>>?|<)/;
const WRAPPERS = {
  sudo: ["-u", "-g", "-C", "-D", "--chdir", "-h", "-p", "-r", "-t", "-T", "-U"],
  doas: ["-u", "-C"],
  env: ["-u", "-C", "--unset", "--chdir"],
  nice: ["-n", "--adjustment"],
  timeout: ["-s", "-k", "--signal", "--kill-after"],
  exec: ["-a"],
  nohup: [],
  time: [],
  command: [],
  builtin: []
};
const CHDIR = { env: "-C", sudo: "-D" };
const KEYWORDS$1 = new Set(["then", "do", "else", "!", "if", "elif", "while", "until"]);
function words$1(segment) {
  const found = [];
  let isTarget = false;
  for (const match of segment.matchAll(/"((?:[^"\\]|\\.)*)"|'([^']*)'|(\S+)/g)) {
    const bare = match[3] ?? "";
    if (bare.startsWith("#"))
      break;
    const isRedirect = REDIRECT_ALONE.test(bare) || REDIRECT_GLUED.test(bare);
    if (!isTarget && !isRedirect)
      found.push(match[1] ?? match[2] ?? bare);
    isTarget = REDIRECT_ALONE.test(bare);
  }
  return found;
}
function commandStart(tokens) {
  let at = 0;
  while (at < tokens.length) {
    const word = tokens[at] ?? "";
    const valued = Object.hasOwn(WRAPPERS, word) ? WRAPPERS[word] : undefined;
    if (!ASSIGNMENT.test(word) && !KEYWORDS$1.has(word) && valued === undefined)
      break;
    at += 1;
    if (word === "timeout")
      at = skipOptions(tokens, at, valued ?? []) + 1;
    else if (valued !== undefined)
      at = skipOptions(tokens, at, valued);
  }
  return at;
}
const plainCommand = (command) => /\.exe$/i.test(command[0] ?? "") ? [baseName$1((command[0] ?? "").replace(/\\/g, "/")).slice(0, -EXE.length).toLowerCase(), ...command.slice(1)] : command;
function wrapperDir(prefix) {
  let wrapper = "";
  let dir;
  for (let at = 0;at < prefix.length; at += 1) {
    const word = prefix[at] ?? "";
    if (Object.hasOwn(WRAPPERS, word))
      wrapper = word;
    const short = CHDIR[wrapper];
    if (short === undefined)
      continue;
    if (word === short || word === "--chdir")
      dir = prefix[at + 1];
    else if (word.startsWith("--chdir="))
      dir = word.slice("--chdir=".length);
    else if (word.startsWith(short) && word.length > short.length)
      dir = word.slice(short.length);
  }
  return dir;
}
function skipOptions(tokens, from, valued) {
  let at = from;
  while ((tokens[at] ?? "").startsWith("-") && tokens[at] !== "-") {
    const option = tokens[at] ?? "";
    at += 1;
    if (option === "--")
      break;
    if (valued.includes(option))
      at += 1;
  }
  return at;
}
function readAssignments(tokens, vars) {
  const list = tokens[0] === "export" ? tokens.slice(1) : tokens;
  if (list.length === 0 || !list.every((word) => ASSIGNMENT.test(word)))
    return;
  for (const word of list) {
    const at = word.indexOf("=");
    const value = expandVars(word.slice(at + 1).replace(/["']/g, ""), vars);
    if (/[$`]/.test(value))
      vars.delete(word.slice(0, at));
    else
      vars.set(word.slice(0, at), value);
  }
}
function expandVars(text, vars) {
  return text.replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}|\$([A-Za-z_][A-Za-z0-9_]*)/g, (whole, braced, bare) => vars.get(braced ?? bare ?? "") ?? whole);
}

const SEPARATOR$1 = /[;&|\n]/;
const HEREDOC$1 = /^<<-?[ \t]*(['"]?)([A-Za-z0-9_.-]+)\1/;
const HEREDOC_SCAN = 256;
function heredocAt(text, at) {
  if (!text.startsWith("<<", at) || text[at - 1] === "<" || text[at + 2] === "<")
    return null;
  const found = HEREDOC$1.exec(text.slice(at, at + HEREDOC_SCAN));
  return found === null ? null : { delimiter: found[2] ?? "", length: found[0].length };
}
function afterBodies(text, from, delimiters) {
  let at = from;
  for (const delimiter of delimiters) {
    while (at < text.length) {
      const end = text.indexOf(`
`, at);
      const line = text.slice(at, end === -1 ? text.length : end);
      at = end === -1 ? text.length : end + 1;
      if (line.replace(/^\t+/, "").trimEnd() === delimiter)
        break;
    }
  }
  return at;
}
const isCommentAt = (text, at) => text[at] === "#" && (at === 0 || /[\s;&|(]/.test(text[at - 1] ?? ""));
function step(text, i, stack) {
  const c = text[i];
  const top = stack[stack.length - 1];
  const isClosing = c === "`" && top === "`" || c === '"' && top === '"' || c === "'" && top === "'" || c === ")" && top === "(";
  if (isClosing)
    stack.pop();
  else if (top === "'")
    return i;
  else if (c === "$" && text[i + 1] === "(") {
    stack.push("(");
    return i + 1;
  } else if (top === "(" && c === "(" || c === "`" || c === '"' && top !== "`")
    stack.push(c === "`" || c === '"' ? c : "(");
  else if (c === "'" && top !== '"')
    stack.push("'");
  return i;
}
function segments(command) {
  const parts = [];
  const stack = [];
  const pending = [];
  let start = 0;
  for (let i = 0;i < command.length; i += 1) {
    const c = command[i] ?? "";
    const top = stack[stack.length - 1];
    const heredoc = top === "'" || top === '"' ? null : heredocAt(command, i);
    if (c === "\\" && top !== "'") {
      i += 1;
    } else if (top !== "'" && top !== '"' && top !== "`" && isCommentAt(command, i)) {
      const newline = command.indexOf(`
`, i);
      i = (newline === -1 ? command.length : newline) - 1;
    } else if (c === `
` && pending.length > 0 && top !== "'" && top !== '"') {
      const end = afterBodies(command, i + 1, pending.splice(0));
      if (stack.length === 0) {
        parts.push(command.slice(start, i));
        start = end;
      }
      i = end - 1;
    } else if (heredoc !== null) {
      pending.push(heredoc.delimiter);
      i += heredoc.length - 1;
    } else if (stack.length === 0 && SEPARATOR$1.test(c)) {
      parts.push(command.slice(start, i));
      start = i + 1;
    } else {
      i = step(command, i, stack);
    }
  }
  parts.push(command.slice(start));
  return parts;
}

const FILE_TOOLS = ["Write", "Edit", "MultiEdit", "NotebookEdit"];
function isFileTool(input) {
  return typeof input.tool === "string" && FILE_TOOLS.includes(input.tool);
}
function pathOf(input) {
  const path = input.file_path ?? input.notebook_path;
  return typeof path === "string" && path !== "" ? path : null;
}
function editsOf(input) {
  return Array.isArray(input.edits) ? input.edits : [];
}
function fileText(input) {
  if (input.tool === "Write")
    return String(input.content ?? "");
  if (input.tool === "Edit")
    return String(input.new_string ?? "");
  if (input.tool === "NotebookEdit")
    return String(input.new_source ?? "");
  return editsOf(input).map((edit) => String(edit.new_string ?? "")).join(`
`);
}
function patchedFields(input, change) {
  if (input.tool === "Write")
    return { content: change(String(input.content ?? "")) };
  if (input.tool === "Edit")
    return { new_string: change(String(input.new_string ?? "")) };
  if (input.tool === "NotebookEdit")
    return { new_source: change(String(input.new_source ?? "")) };
  return { edits: editsOf(input).map((edit) => ({ ...edit, new_string: change(String(edit.new_string ?? "")) })) };
}
function resolvePath(base, path) {
  if (isWindowsPath(base) || isWindowsPath(path))
    return absoluteOf(path, base) ?? path;
  if (path.startsWith("/"))
    return path;
  const parts = base.split("/");
  for (const part of path.split("/")) {
    if (part === "..")
      parts.pop();
    else if (part !== "." && part !== "")
      parts.push(part);
  }
  return parts.join("/") || "/";
}

const SEEN_WRITES = new Set(["grep", "egrep", "rg", "head", "tail", "wc", "sort", "uniq", "cut", "tr", "awk", "jq", "diff", "cmp", "stat", "du", "df", "file", "date", "basename", "dirname", "realpath", "readlink", "kill", "pkill", "chmod", "touch", "rm", "rmdir", "mkdir", "gh", "open", "sed", "for", "case", "read", "wait", "exit", "return", "unset", "local"]);
const CHECKERS = new Set(["test", "lint", "check", "typecheck", "type-check", "vet", "analyze", "vitest", "jest", "pytest", "mocha", "prettier", "eslint", "biome", "black", "ruff", "gofmt", "rustfmt"]);
const RUNNERS = new Set(["npm", "pnpm", "yarn", "bun", "npx", "bunx", "corepack", "go", "cargo", "flutter", "dart", "deno", "python", "python3", "swift", "claude", "uv"]);
const PACKAGERS = new Set(["npm", "pnpm", "yarn", "bun", "corepack", "uv"]);
const INSTALLS = new Set(["i", "install", "ci", "add", "remove", "uninstall"]);
const PASS_THROUGH = new Set(["exec", "run", "x", "dlx", "-m", "npm", "pnpm", "yarn", "plugin"]);
const RUNNER_VALUED = new Set(["--filter", "-F", "--prefix", "-C", "--dir", "--cwd", "-w", "--workspace", "workspace"]);
const INLINE_CODE = new Set(["python", "python3", "node", "bun", "deno", "ruby", "perl"]);
const INLINE_FLAG = /^(?:-|-c|-e|--eval|-p|-pi|-pe|-ne|--check)$/;
const COPIERS = new Set(["cp", "mv", "rsync", "ditto", "install", "ln"]);
const OUTSIDE = /^(?:\/|~|[A-Za-z]:[\\/]|\.\.(?:\/|$)|\$)|(?:^|\/)\.env(?:\.|$)/;
const TEMP = /^(?:\/tmp|\/private\/tmp|\/var\/folders|(?:[A-Za-z]:|\/[a-z])[\\/]Users[\\/][^\\/]+[\\/]AppData[\\/]Local[\\/]Temp)[\\/]/;
const REDIRECT$1 = /(?:^|[^\d&>])>>?(?!&)\s*(?!\/dev\/)[^\s&|;]/;
const QUOTED = /"(?:[^"\\]|\\.)*"|'[^']*'/g;
const PRINTERS$1 = new Set(["echo", "printf"]);
const FROM_SHELL = /[$`]/;
const ONLY_PRINTS = /^(?:--version|--help)$/;
const ONLY_PRINTS_SHORT = /^-[vVh]$/;
const READS_INPUT = new Set(["sh", "bash", "zsh", "dash", "ksh", "python", "python3"]);
const CURL_SAVES = /^(?:-[a-zA-Z]*[oODc][a-zA-Z]*|--(?:output|output-dir|remote-name|remote-name-all|dump-header|cookie-jar|trace|trace-ascii|stderr|libcurl|etag-save|hsts|alt-svc)(?:=.*)?)$/;
const DISCARDED = /^(?:\/dev\/null|-)$/;
const WGET_PRINTS = /^(?:-[a-zA-Z]*O-|--output-document=-|--spider)$/;
const WGET_LOGS = /^(?:-[a-zA-Z]*[oa][a-zA-Z]*|--(?:output-file|append-output)(?:=.*)?)$/;
function ownOptions(args) {
  const end = args.findIndex((word) => !word.startsWith("-") || word === "-");
  return end === -1 ? args : args.slice(0, end + 1);
}
function runWord(args) {
  for (let at = 0;at < args.length; at += RUNNER_VALUED.has(args[at] ?? "") ? 2 : 1) {
    const word = args[at] ?? "";
    if (!PASS_THROUGH.has(word) && !RUNNER_VALUED.has(word) && !word.startsWith("-"))
      return word.split(":")[0] ?? "";
  }
  return "";
}
function isSeenRun(name, args) {
  if (CHECKERS.has(name) || name === "tsc" && args.includes("--noEmit"))
    return true;
  if (INLINE_CODE.has(name) && ownOptions(args).some((word) => INLINE_FLAG.test(word)))
    return true;
  if (!RUNNERS.has(name))
    return false;
  const run = runWord(args);
  return CHECKERS.has(run) || run === "tsc" && args.includes("--noEmit") || PACKAGERS.has(name) && INSTALLS.has(run);
}
function isPrintingDownload(name, args) {
  if (name === "curl")
    return !args.some((word, at) => CURL_SAVES.test(word) && !DISCARDED.test(args[at + 1] ?? ""));
  const isToOutput = args.some((word, at) => WGET_PRINTS.test(word) || /^-[a-zA-Z]*O$|^--output-document$/.test(word) && args[at + 1] === "-");
  return name === "wget" && isToOutput && !args.some((word) => WGET_LOGS.test(word));
}
const isOnlyPrinting = (name, args) => args.length === 1 && (ONLY_PRINTS.test(args[0] ?? "") || ONLY_PRINTS_SHORT.test(args[0] ?? "") && !READS_INPUT.has(name));
function writesUnseen(command, text, line) {
  const name = (command[0] ?? "").split("/").pop() ?? "";
  const args = command.slice(1);
  if (name === "" || /^\d+$/.test(name) || name === "git")
    return false;
  const isRedirected = REDIRECT$1.test(text.replace(QUOTED, ""));
  if (PRINTERS$1.has(name) && !FROM_SHELL.test(text))
    return false;
  if (isRedirected && line.hasFetched)
    return true;
  const isDownload = !isRedirected && isPrintingDownload(name, args);
  if (isDownload)
    line.hasFetched = true;
  if (isDownload || !isRedirected && isOnlyPrinting(name, args))
    return false;
  const isFromOutside = args.some((word) => !word.startsWith("-") && OUTSIDE.test(word));
  if (MAKE_NOTHING.has(name) || SEEN_WRITES.has(name))
    return isFromOutside && isRedirected;
  if (COPIERS.has(name))
    return !TEMP.test(args.filter((word) => !word.startsWith("-")).pop() ?? "") && args.slice(0, -1).some((word) => !word.startsWith("-") && OUTSIDE.test(word));
  return !isSeenRun(name, args);
}

const FILES_MAX = 300;
const UNPUSHED = ["HEAD", "--not", "--remotes", "--max-count=200"];
const ENV_FILE = /^\.env(\..+)?$/;
const ENV_TEMPLATE = /\.(example|sample|template|dist)$/i;
const COMMIT_VALUED = /^-[a-zA-Z]*[mFCct]$/;
const COMMIT_VALUED_LONG = new Set(["--message", "--file", "--reuse-message", "--reedit-message", "--author", "--date", "--template", "--fixup", "--squash", "--trailer", "--cleanup"]);
const UNKNOWN_FOLDER = "unknown folder: ";
const MISSING_FOLDER = "missing folder: ";
const UNSCANNED_PUSH = "unscanned push: ";
const BLIND_PUSH = "blind push: ";
const PUSH_ALONE = "A commit stays on this computer; run git push as its own command, and that push scans every commit not pushed yet.";
const UNKNOWN_DIR = /[$`]|^-(?:\/|$)|^~[^/]/;
const SUBSTITUTION = /\$\(|`/;
const CD_OPTION = /^-[LPe@]+$/;
function stepOf(tokens) {
  if (baseName(tokens[0] ?? "") !== "git")
    return ghPush(tokens);
  let at = 1;
  let cwd = null;
  while (at < tokens.length && (tokens[at] ?? "").startsWith("-")) {
    const option = tokens[at] ?? "";
    if (option === "-C")
      cwd = tokens[at + 1] ?? null;
    at += GIT_VALUE_OPTIONS.includes(option) ? 2 : 1;
  }
  const verb = tokens[at];
  const rest = tokens.slice(at + 1);
  if (verb === "add")
    return { kind: "add", cwd, args: rest };
  if (verb === "commit")
    return { kind: "commit", cwd, isAll: rest.some((word) => word === "--all" || /^-[a-zA-Z]*a[a-zA-Z]*$/.test(word)), paths: commitPaths(rest) };
  if (verb === "push")
    return { kind: "push", cwd };
  return null;
}
function commitPaths(rest) {
  const paths = [];
  for (let i = 0;i < rest.length; i += 1) {
    const word = rest[i] ?? "";
    if (word === "--")
      return [...paths, ...rest.slice(i + 1)];
    if (!word.startsWith("-"))
      paths.push(word);
    else if (COMMIT_VALUED.test(word) || COMMIT_VALUED_LONG.has(word))
      i += 1;
  }
  return paths;
}
const ROOTED = /^(?:~|\$HOME\b|\$\{HOME\}|\$\(git rev-parse --show-toplevel\))/;
const HOME_WORD = /^(?:~|\$HOME\b|\$\{HOME\})(?=\/|$)/;
const TOPLEVEL_WORD = /^\$\(git rev-parse --show-toplevel\)(?=\/|$)/;
function movedTo(dir, arg, vars) {
  if (arg === undefined)
    return "~";
  const path = expandVars(arg, vars);
  if (dir !== null && TOPLEVEL_WORD.test(path))
    return `$(cd ${dir} && git rev-parse --show-toplevel)${path.replace(TOPLEVEL_WORD, "")}`;
  if (isRootedPath(path) || ROOTED.test(path) || dir === null)
    return path;
  return `${dir}/${path}`;
}
function cdTarget(args) {
  let at = 0;
  while (CD_OPTION.test(args[at] ?? ""))
    at += 1;
  return args[args[at] === "--" ? at + 1 : at];
}
const isMadeOnLine = (cwd, made) => cwd !== null && (cwd.includes("mktemp") || made.map(tidy).some((path) => path === tidy(cwd) || path.startsWith(`${tidy(cwd)}/`) || tidy(cwd).startsWith(`${path}/`)));
function noteMade(command, line) {
  const made = madeBy(command);
  line.made.push(...made.names.map((path) => movedTo(line.dir, path, line.vars)));
  if (made.isDoubtful)
    line.isDoubtful = true;
}
function whereOf(cwd, seen) {
  if (isMadeOnLine(cwd, seen.made))
    return { isFolderMade: true };
  return cwd !== null && seen.isDoubtful ? { ifMissing: { scan: seen.before } } : {};
}
function noteUnseen(unseen, step, isWriter) {
  if (isWriter)
    unseen.hasWritten = true;
  if (step?.kind === "add" && unseen.hasWritten)
    unseen.hasStaged = true;
  const isTakingTree = step?.kind === "commit" && (step.isAll || step.paths.length > 0);
  if (step?.kind === "commit" && (unseen.hasStaged || unseen.hasWritten && isTakingTree))
    unseen.hasCommitted = true;
}
function readSegment(segment, line) {
  const text = segment.replace(/\\\n/g, " ").trim();
  const opens = /^[({\s]*/.exec(text)?.[0] ?? "";
  const body = text.slice(opens.length);
  const trailing = /[)}\s]*$/.exec(body)?.[0] ?? "";
  for (const bracket of opens)
    if (bracket === "(")
      line.scopes.push(line.dir);
  const tokens = words$1(body.slice(0, body.length - trailing.length));
  readAssignments(tokens, line.vars);
  const start = commandStart(tokens);
  const command = plainCommand(tokens.slice(start));
  noteMade(command, line);
  if (command[0] === "cd") {
    line.moved = { before: line.dir, made: [...line.made], isDoubtful: line.isDoubtful };
    line.dir = movedTo(line.dir, cdTarget(command.slice(1)), line.vars);
  }
  const step = command[0] === "cd" ? null : stepOf(command);
  const isInSubstitution = tokens.slice(0, start).some((word) => word.includes("$("));
  noteUnseen(line.unseen, step, !isInSubstitution && writesUnseen(command, body, line.unseen));
  const bare = body.replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, "").replace(/(?:^|\s)#[^\n]*/g, "");
  const closes = (bare.match(/\)/g)?.length ?? 0) - (bare.match(/\(/g)?.length ?? 0);
  const dir = line.dir;
  for (let k = 0;k < closes && line.scopes.length > 0; k += 1)
    line.dir = line.scopes.pop() ?? null;
  if (step === null)
    return null;
  const runIn = wrapperDir(tokens.slice(0, start));
  const base = runIn === undefined ? dir : movedTo(dir, runIn, line.vars);
  const cwd = step.cwd === null ? base : movedTo(base, step.cwd, line.vars);
  const seen = step.cwd === null && runIn === undefined ? line.moved : { before: dir, made: line.made, isDoubtful: line.isDoubtful };
  const isBlind = step.kind === "push" && line.unseen.hasCommitted;
  return { ...step, cwd, ...whereOf(cwd, seen), ...isBlind ? { isBlind } : {} };
}
const LONG_BLANKS = /\s{64,}/g;
function gitSteps(command) {
  const line = { dir: null, moved: { before: null, made: [], isDoubtful: false }, scopes: [], vars: new Map, made: [], isDoubtful: false, unseen: { hasWritten: false, hasStaged: false, hasCommitted: false, hasFetched: false } };
  const short = command.replace(LONG_BLANKS, (run) => run.includes(`
`) ? `
` : " ");
  return segments(short).flatMap((segment) => readSegment(segment, line) ?? []);
}
function baseName(path) {
  const parts = path.split("/");
  return parts[parts.length - 1] ?? path;
}
function isEnvFile(path) {
  const name = baseName(slashed(path));
  return ENV_FILE.test(name) && !ENV_TEMPLATE.test(name);
}
function dryRunPaths(stdout) {
  return stdout.split(`
`).map((line) => /^add '(.*)'$/.exec(line.trim())?.[1]).filter((path) => path !== undefined);
}
function addedByFile(diff) {
  const files = new Map;
  let current = "";
  for (const line of diff.split(`
`)) {
    const header = /^\+\+\+ b\/(.*)$/.exec(line);
    if (header !== null) {
      current = header[1] ?? "";
      continue;
    }
    if (line.startsWith("+") && !line.startsWith("+++") && current !== "") {
      files.set(current, `${files.get(current) ?? ""}${line.slice(1)}
`);
    }
  }
  return files;
}
async function stepDir(host, cwd) {
  if (cwd === null)
    return host.cwd;
  const top = TOPLEVEL_WORD.test(cwd) ? (await host.git(["rev-parse", "--show-toplevel"], host.cwd)).trim() : "";
  const path = cwd.replace(TOPLEVEL_WORD, top || "$").replace(HOME_WORD, host.home || "$");
  if (UNKNOWN_DIR.test(path))
    throw new Error(`${UNKNOWN_FOLDER}${cwd}`);
  return resolvePath(host.cwd, path);
}
async function scanAdd(host, step, found) {
  const dir = await stepDir(host, step.cwd);
  found.envFiles.push(...step.args.filter(isEnvFile));
  const paths = dryRunPaths(await host.git(["add", "-n", ...step.args], dir));
  found.envFiles.push(...paths.filter(isEnvFile));
  for (const path of paths.filter((entry) => !isEnvFile(entry)).slice(0, FILES_MAX)) {
    const text = await host.read(resolvePath(dir, path));
    found.secrets.push(...findSecrets(text, path).map((secret) => ({ ...secret, where: `${path}:${secret.line}` })));
  }
}
async function scanPush(host, dir, found) {
  const names = (await host.git(["log", "--name-only", "--format=", ...UNPUSHED], dir)).split(`
`).filter((name) => name !== "");
  found.envFiles.push(...names.filter(isEnvFile));
  for (const [path, added] of addedByFile(await host.git(["log", "-p", "-U0", "--no-color", "--format=", ...UNPUSHED], dir))) {
    found.secrets.push(...findSecrets(added, path).map((secret) => ({ ...secret, where: path })));
  }
}
async function scanStep(host, step, found) {
  if (step.isBlind === true)
    throw new Error(`${BLIND_PUSH}${await stepDir(host, step.cwd).catch(() => step.cwd ?? host.cwd)}`);
  try {
    await scanIn(host, step, found);
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "";
    const cwd = step.cwd ?? "";
    const isMissing = message.startsWith(MISSING_FOLDER);
    const isUnknown = message.startsWith(UNKNOWN_FOLDER);
    const isMade = step.isFolderMade === true && (isMissing || isUnknown && cwd.includes("mktemp"));
    if (step.kind === "push" && (isMade || isMissing && step.ifMissing !== undefined))
      throw new Error(`${UNSCANNED_PUSH}${isMissing ? message.slice(MISSING_FOLDER.length) : cwd}`);
    if (isMade) {
      found.notes?.push(`secret-guard did not scan ${cwd || "the folder"} for secrets: this command makes that folder, so it was not there yet to read. ${PUSH_ALONE}`);
      return;
    }
    if (isMissing && step.ifMissing !== undefined) {
      const scan = step.ifMissing.scan;
      found.notes?.push(`secret-guard could not find ${cwd}: an earlier command on this line may make it, so it was not refused. It scanned ${scan ?? "the session folder"} instead, where git runs if that folder is never made; what git takes there if it is made was not scanned. ${PUSH_ALONE}`);
      return scanStep(host, { ...step, cwd: scan, ifMissing: undefined, isFolderMade: true }, found);
    }
    if (!isUnknown || !SUBSTITUTION.test(cwd))
      throw cause;
    found.notes?.push(`secret-guard could not tell which folder ${cwd} is before the line runs, so it scanned the session folder's repository instead. To have the right folder checked, run git -C with the folder's full path.`);
    await scanIn(host, { ...step, cwd: null }, found);
  }
}
async function scanIn(host, step, found) {
  if (step.kind === "add")
    return scanAdd(host, step, found);
  const dir = await stepDir(host, step.cwd);
  if (step.kind === "push")
    return scanPush(host, dir, found);
  const named = step.paths.length > 0 ? ["--", ...step.paths] : [];
  const scopes = step.isAll || named.length > 0 ? [["--cached"], []] : [["--cached"]];
  for (const scope of scopes) {
    const limit = scope.length === 0 ? named : [];
    const names = (await host.git(["diff", ...scope, "--name-only", ...limit], dir)).split(`
`).filter((name) => name !== "");
    found.envFiles.push(...names.filter(isEnvFile));
    for (const [path, added] of addedByFile(await host.git(["diff", ...scope, "-U0", "--no-color", ...limit], dir))) {
      found.secrets.push(...findSecrets(added, path).map((secret) => ({ ...secret, where: path })));
    }
  }
}

function bashWord(text, isKept = false) {
  const own = isKept ? text : text.replace(/\\/g, "/");
  if (/^[\w./:=@%+-]+$/.test(own))
    return own;
  if (!own.includes("'"))
    return `'${own}'`;
  return /[$`"\\]/.test(own) ? `'${own.replace(/'/g, "’")}'` : `"${own}"`;
}

const PIECE = /"([^"]*)"|(&&|\|\||[&|])|(\d?>>?(?:&\d)?)|((?:\^.|[^\s"&|>])+)/g;
const FLAG = /^\/[a-z](?::\S*)?$/i;
const LOOP_NAME = /%%?(?:~[a-z]*)?([a-z])(?![\w%])/gi;
const NOWHERE = /^nul$/i;
const FOUND_EVERYWHERE = /[*?]/;
const plain = (text) => text.replace(/%(\w+)%/g, (_, name) => `$${name.toUpperCase() === "USERPROFILE" ? "HOME" : name.toUpperCase()}`);
const quoted = (words) => words.map((word) => bashWord(plain(word))).join(" ");
function sayDelete(paths, flags) {
  if (!flags.includes("s"))
    return `${/[qf]/.test(flags) ? "rm -f" : "rm"} ${quoted(paths)}`;
  return paths.map((path) => {
    const own = plain(path).replace(/\\/g, "/");
    const name = baseName$1(own);
    const folder = own.slice(0, own.length - name.length).replace(/(?<=[^:/])\/$/, "");
    return FOUND_EVERYWHERE.test(name) ? `find ${bashWord(folder || ".")} -name ${bashWord(name)} -delete` : `rm -rf ${bashWord(own)}`;
  }).join(`
`);
}
function afterTest(words) {
  let at = 1;
  while (/^(?:\/i|not)$/i.test(words[at] ?? ""))
    at += 1;
  if (/^(?:exist|defined|errorlevel|cmdextversion)$/i.test(words[at] ?? ""))
    return words.slice(at + 2);
  if (/^(?:==|equ|neq|lss|leq|gtr|geq)$/i.test(words[at + 1] ?? ""))
    return words.slice(at + 3);
  return words.slice(at + (words[at + 1]?.startsWith("==") ? 2 : 1));
}
function unwrapped(words) {
  const [first = "", ...rest] = words;
  const own = [first.replace(/^[@(]+/, ""), ...rest];
  const last = own.at(-1) ?? "";
  if (!last.includes("("))
    own[own.length - 1] = last.replace(/\)+$/, "");
  return own.filter((word, at) => word !== "" || words[at] === "");
}
function sayOne(given) {
  const other = given.findIndex((word) => /^\)?else\(?$/i.test(word));
  if (other > 0)
    return [given.slice(0, other), given.slice(other + 1)].map(sayOne).filter((line) => line !== "").join(`
`);
  const words = unwrapped(given);
  const verbOf = words[0]?.toLowerCase();
  if (verbOf === undefined)
    return "";
  if (verbOf === "call")
    return sayOne(words.slice(1));
  if (verbOf === "if")
    return sayOne(afterTest(words)) || "echo";
  const loop = verbOf === "for" ? words.findIndex((word) => word.toLowerCase() === "do") : -1;
  if (loop > 0)
    return sayOne(words.slice(loop + 1).map((word) => word.replace(LOOP_NAME, "$$$1")));
  const name = baseName$1((words[0] ?? "").replace(/\\/g, "/")).replace(/\.(?:exe|cmd|bat)$/i, "");
  const verb = name.toLowerCase();
  const paths = words.slice(1).filter((word) => !FLAG.test(word));
  const flags = words.slice(1).filter((word) => FLAG.test(word)).join("").toLowerCase();
  if (verb === "rd" || verb === "rmdir")
    return `${flags.includes("s") ? "rm -rf" : "rmdir"} ${quoted(paths)}`;
  if (verb === "del" || verb === "erase")
    return sayDelete(paths, flags);
  if (verb === "copy" || verb === "xcopy")
    return `cp ${quoted(paths)}`;
  if (verb === "move")
    return `mv ${quoted(paths)}`;
  if (verb === "md" || verb === "mkdir")
    return `mkdir -p ${quoted(paths)}`;
  if (verb === "cd" || verb === "chdir")
    return `cd ${quoted(paths)}`;
  if (verb === "type")
    return `cat ${quoted(paths)}`;
  if (verb === "format")
    return `dd of=/dev/${paths[0]?.replace(":", "") ?? "disk"}`;
  if (["dir", "echo", "set", "rem", "ver", "where", "cls", "pause"].includes(verb))
    return "echo";
  return `${bashWord(name)} ${quoted(words.slice(1))}`.trim();
}
function cmdToUnix(given) {
  const line = given.length === 1 ? given[0] ?? "" : given.map((word) => /\s/.test(word) ? `"${word}"` : word).join(" ");
  const lines = [];
  let words = [];
  let writes = "";
  let sign = "";
  const end = () => {
    if (words.length > 0)
      lines.push(`${sayOne(words)}${writes}`);
    words = [];
    writes = "";
  };
  for (const [, text, separator, redirect, bare] of line.matchAll(PIECE)) {
    const word = text ?? bare?.replace(/\^(.)/g, "$1") ?? "";
    if (separator !== undefined)
      end();
    else if (redirect !== undefined)
      sign = redirect.includes("&") ? "" : redirect;
    else if (sign === "")
      words.push(word);
    else {
      if (!sign.startsWith("2") && !NOWHERE.test(word))
        writes += ` ${sign.replace("1", "")} ${quoted([word])}`;
      sign = "";
    }
  }
  end();
  return lines.join(`
`);
}

const BLANK = /[ \t\r,]/;
const WORD_END = /[\s;|&,>)}]/;
const CLOSER = { "(": ")", "{": "}" };
const STREAM = /^[1-6*]$/;
const OUTPUT_STREAMS = new Set(["", "1", "*"]);
const SIGN = /^(?:[-+*/%]|\?\?)?=/;
const ONLY_SIGN = /^(?:[-+*/%]|\?\?)?=$/;
const TARGET = /^[$[]/;
const ESCAPES = { n: `
`, r: "\r", t: "\t", 0: "\x00" };
const MAX_DEPTH = 50;
const blankCommand = () => ({ words: [], isCalled: false, isPiped: false, writes: [] });
const blankWord = () => ({ text: "", isQuoted: false, isKnown: true, isListed: false, groups: [] });
const isSign = (word) => word !== undefined && !word.isQuoted && ONLY_SIGN.test(word.text);
const isTargetNext = (words) => words.every((word) => isSign(word) || !word.isQuoted && TARGET.test(word.text));
function signAt(words) {
  const at = words.findIndex(isSign);
  return at > 0 && isTargetNext(words.slice(0, at)) ? at : -1;
}
const targetOf$1 = (words, sign) => (words[sign - 1]?.text ?? "").replace(/^(?:\[[^\]]*\])+/, "");

class Reader {
  text;
  at = 0;
  depth = 0;
  constructor(text) {
    this.text = text;
  }
  get end() {
    return this.at;
  }
  commands(close) {
    const done = [];
    let now = blankCommand();
    const end = (isPiped) => {
      if (now.words.length > 0 || now.writes.length > 0)
        done.push({ ...now, isPiped });
      now = blankCommand();
    };
    while (this.at < this.text.length) {
      const c = this.text[this.at] ?? "";
      if (c === close) {
        this.at += 1;
        break;
      }
      const size = this.separator(now);
      if (size > 0) {
        end(c === "|" && size === 1);
        this.at += size;
      } else if (this.skipsBlank(now) || this.skipsComment())
        continue;
      else if (c === "&") {
        now.isCalled = true;
        this.at += 1;
      } else if (c === ">")
        this.redirect(now);
      else if (c === ")" || c === "}")
        this.at += 1;
      else
        now.words.push(this.sign(now.words) ?? this.word(isTargetNext(now.words)));
    }
    end(false);
    return done;
  }
  sign(words) {
    const last = words.at(-1);
    const found = last === undefined || isSign(last) || !isTargetNext(words) ? undefined : SIGN.exec(this.text.slice(this.at, this.at + 3))?.[0];
    if (found === undefined)
      return null;
    this.at += found.length;
    return { ...blankWord(), text: found };
  }
  separator(now) {
    const two = this.text.slice(this.at, this.at + 2);
    if (two === "&&" || two === "||")
      return 2;
    const c = this.text[this.at] ?? "";
    return c === ";" || c === `
` || c === "|" || c === "&" && now.words.length > 0 && !isSign(now.words.at(-1)) ? 1 : 0;
  }
  skipsBlank(now) {
    const isJoined = this.text[this.at] === "`" && /^`\r?\n/.test(this.text.slice(this.at, this.at + 3));
    if (!isJoined && !BLANK.test(this.text[this.at] ?? ""))
      return false;
    const last = now.words.at(-1);
    if (this.text[this.at] === "," && last !== undefined)
      last.isListed = true;
    this.at += isJoined ? 2 : 1;
    return true;
  }
  skipsComment() {
    const isBlock = this.text.startsWith("<#", this.at);
    if (!isBlock && this.text[this.at] !== "#")
      return false;
    const end = this.text.indexOf(isBlock ? "#>" : `
`, this.at);
    const after = isBlock ? end + 2 : end;
    this.at = end < 0 ? this.text.length : after;
    return true;
  }
  redirect(now) {
    const last = now.words.at(-1);
    const isStream = last !== undefined && !last.isQuoted && STREAM.test(last.text) && this.text[this.at - 1] === last.text;
    const stream = isStream ? now.words.pop()?.text ?? "" : "";
    const isAppend = this.text[this.at + 1] === ">";
    this.at += isAppend ? 2 : 1;
    if (/^&\d/.test(this.text.slice(this.at, this.at + 2))) {
      this.at += 2;
      return;
    }
    while (/[ \t]/.test(this.text[this.at] ?? ""))
      this.at += 1;
    const target = this.word();
    if (OUTPUT_STREAMS.has(stream) && target.text !== "")
      now.writes.push({ target, isAppend });
  }
  word(isTarget = false) {
    const word = blankWord();
    const start = this.at;
    while (this.at < this.text.length) {
      const c = this.text[this.at] ?? "";
      const next = this.text[this.at + 1] ?? "";
      if (WORD_END.test(c))
        break;
      if (isTarget && !word.isQuoted && TARGET.test(word.text) && SIGN.test(this.text.slice(this.at, this.at + 3)))
        break;
      if (c === "'" || c === '"')
        this.quoted(word, start);
      else if (c === "@" && (next === "'" || next === '"'))
        this.hereString(word);
      else if (c === "`")
        this.escape(word);
      else if (c === "(" || c === "{") {
        if (this.at > start && !/[$@]$/.test(word.text))
          break;
        this.group(word);
      } else {
        if (c === "$" && /[\w{:?^$]/.test(next))
          word.isKnown = false;
        word.text += c;
        this.at += 1;
      }
    }
    if (this.at === start)
      word.text = this.text[this.at++] ?? "";
    return word;
  }
  escape(word) {
    word.text += this.text[this.at + 1] ?? "";
    this.at += 2;
  }
  group(word) {
    const start = this.at;
    const close = CLOSER[this.text[start] ?? ""] ?? ")";
    this.at += 1;
    word.isKnown = false;
    if (this.depth >= MAX_DEPTH) {
      word.text += this.text[start];
      return;
    }
    this.depth += 1;
    word.groups.push(this.commands(close));
    this.depth -= 1;
    word.text += this.text.slice(start, this.at);
  }
  quoted(word, start) {
    if (this.at === start)
      word.isQuoted = true;
    const quote = this.text[this.at] ?? "";
    this.at += 1;
    while (this.at < this.text.length) {
      const c = this.text[this.at] ?? "";
      if (c === quote && this.text[this.at + 1] === quote) {
        word.text += quote;
        this.at += 2;
      } else if (c === quote) {
        this.at += 1;
        return;
      } else
        this.quotedLetter(word, quote);
    }
  }
  quotedLetter(word, quote) {
    const c = this.text[this.at] ?? "";
    const next = this.text[this.at + 1] ?? "";
    if (quote === '"' && c === "`") {
      word.text += ESCAPES[next] ?? next;
      this.at += 2;
    } else if (quote === '"' && c === "$" && next === "(") {
      word.text += c;
      this.at += 1;
      this.group(word);
    } else {
      if (quote === '"' && c === "$" && /[\w{]/.test(next))
        word.isKnown = false;
      word.text += c;
      this.at += 1;
    }
  }
  hereString(word) {
    const quote = this.text[this.at + 1] ?? "";
    const from = this.text.indexOf(`
`, this.at);
    const end = from < 0 ? -1 : this.text.indexOf(`
${quote}@`, from);
    const body = this.text.slice(from < 0 ? this.at + 2 : from + 1, end < 0 ? this.text.length : Math.max(end, from + 1));
    word.isQuoted = true;
    word.isKnown = quote === "'" || !body.includes("$");
    if (quote === '"' && body.includes("$("))
      word.groups.push(...substitutions(body));
    word.text += body.replace(/\r/g, "");
    this.at = end < 0 ? this.text.length : end + 3;
  }
}
function substitutions(body) {
  const found = [];
  for (let at = body.indexOf("$(");at >= 0; ) {
    const reader = new Reader(body.slice(at + 2));
    found.push(reader.commands(")"));
    at = body.indexOf("$(", at + 2 + reader.end);
  }
  return found;
}
const psCommands = (line) => new Reader(line).commands(null);
const allCommands = (commands) => commands.flatMap((command) => [...[...command.words, ...command.writes.map((write) => write.target)].flatMap((word) => word.groups.flatMap(allCommands)), command]);

const SWITCHES = ["recurse", "force", "append", "whatif", "confirm", "noclobber", "nonewline", "notypeinformation", "verbose", "passthru", "container", "directory", "file", "raw", "wait", "asbytestream", "usebasicparsing", "hidden", "useculture"];
const VALUED = ["path", "literalpath", "destination", "filepath", "value", "itemtype", "name", "outfile", "uri", "include", "exclude", "filter", "encoding", "erroraction", "warningaction", "informationaction", "errorvariable", "outvariable", "inputobject", "argumentlist", "workingdirectory", "width", "stream", "delimiter", "credential", "depth", "tail", "totalcount", "readcount", "method", "headers", "body", "target", "stackname", "variable"];
const SHORT = { ea: "erroraction", wa: "warningaction", ia: "informationaction", ev: "errorvariable", ov: "outvariable", lp: "literalpath", pspath: "literalpath", wi: "whatif", cf: "confirm", type: "itemtype", args: "argumentlist", url: "uri" };
const PARAMETER = /^-([a-z]\w*)(?::(.*))?$/i;
function nameOf$1(typed) {
  const name = typed.toLowerCase();
  return SHORT[name] ?? [...SWITCHES, ...VALUED].find((each) => each.startsWith(name)) ?? null;
}
function listed(word) {
  const [only, ...more] = word.groups[0] ?? [];
  const isList = /^@?\(/.test(word.text) && word.groups.length === 1 && more.length === 0 && only !== undefined && only.writes.length === 0 && !only.isPiped && only.words.every((each, at) => each.isQuoted || each.isListed || only.words[at - 1]?.isListed === true);
  return isList ? only.words : [word];
}
function argsOf(words) {
  const args = { named: new Map, free: [] };
  for (let at = 0;at < words.length; at += 1) {
    const word = words[at];
    const found = word.isQuoted ? null : PARAMETER.exec(word.text);
    const name = found === null ? null : nameOf$1(found[1] ?? "");
    if (name === null) {
      args.free.push(...listed(word));
      continue;
    }
    const glued = found?.[2];
    const value = glued === undefined || glued === "" ? [] : [{ ...word, text: glued }];
    while (value.length === 0 ? VALUED.includes(name) && at + 1 < words.length : words[at]?.isListed === true && at + 1 < words.length)
      value.push(words[at += 1]);
    args.named.set(name, value.flatMap(listed));
  }
  return args;
}
const valuesOf = (args, ...names) => names.flatMap((name) => args.named.get(name) ?? []);
const isOn = (args, name) => args.named.has(name) && !/^\$false$/i.test(args.named.get(name)?.[0]?.text ?? "");
function pathsOf(args, isFirst = false) {
  const named = valuesOf(args, "path", "literalpath", "filepath");
  if (named.length > 0)
    return named;
  if (isFirst === "but last")
    return args.free.slice(0, -1);
  if (!isFirst)
    return args.free;
  const end = args.free.findIndex((word) => !word.isListed);
  return args.free.slice(0, end + 1);
}

const UNKNOWN = "$(…)";
const VARIABLE$1 = /^\$(?:env:)?\w+$/i;
const MEMBER = /^\$[\w:]+[.[]/;
const EXPRESSION = /^(?:[[(@{]|-?\d[\d.]*$)/;
const PIPED_ITEM = /^\$(?:_|PSItem)\b/i;
const DOWNLOADS = /\b(?:DownloadString|Invoke-WebRequest|Invoke-RestMethod|iwr|irm|curl|wget)\b/i;
const NOT_FILES = /^(?:env|function|variable|alias):/i;
const DOTNET_IO = /^\[(?:System\.)?IO\.(File|Directory)\]::(\w+)$/i;
const KEYWORDS = new Set(["if", "elseif", "else", "foreach", "for", "while", "do", "until", "switch", "try", "catch", "finally", "function", "filter", "param", "begin", "process", "end", "trap", "throw", "break", "continue", "exit", "foreach-object", "%", "where-object", "where", "?"]);
const READS = /^(?:(?:get|select|sort|measure|group|compare|convertfrom|convertto|join|split|resolve)-\w+|test-(?:path|connection|netconnection|json|modulemanifest|wsman)|write-(?:host|output|error|warning|verbose|debug|information|progress)|read-host|convert-path|format-(?:table|list|wide|custom|hex)|out-(?:null|host|string|default)|start-sleep|clear-host)$/;
const READ_ALIASES = new Set(["echo", "write", "select", "sort", "measure", "group", "compare", "diff", "pwd", "gl", "gi", "gp", "gcm", "gps", "ps", "ft", "fl", "cls", "clear", "sleep", "h", "history"]);
const WIPES_DISK = /^(?:format-volume|clear-disk|initialize-disk|remove-partition)$/;
const SETTINGS = /^(?:set-(?:strictmode|variable|psdebug|alias)|clear-variable)$/;
const variables = (text) => text.replace(/\$\{([\w:]+)\}/g, "$$$1").replace(/\$env:userprofile\b|\$home\b/gi, "$$HOME").replace(/\$env:te?mp\b/gi, "/tmp").replace(/\$pwd\b/gi, ".").replace(/\$(env:)?(\w+)/gi, (_, isEnv, name) => isEnv || name === "HOME" ? `$${name.toUpperCase()}` : `$${name.toLowerCase()}`);
function textOf$1(word) {
  if (word.isKnown)
    return word.text;
  if (/^\$null$/i.test(word.text))
    return "/dev/null";
  return word.groups.length > 0 || !word.isQuoted && MEMBER.test(word.text) ? UNKNOWN : variables(word.text);
}
const said = (word) => bashWord(textOf$1(word));
const list = (words) => words.map(said).join(" ");
const line = (...parts) => parts.filter((part) => part !== "").join(" ");
function sayRemove(args, command) {
  const flags = args.free.filter((word) => /^(?:\/[a-z]|-[rf]+)$/i.test(word.text)).map((word) => word.text).join("");
  const letters = `${isOn(args, "recurse") || /[sr]/i.test(flags) ? "r" : ""}${isOn(args, "force") || /[qf]/i.test(flags) ? "f" : ""}`;
  const rm = letters === "" ? "rm" : `rm -${letters}`;
  const named = pathsOf(args).filter((word) => !/^(?:\/[a-z]|-[rf]+)$/i.test(word.text));
  const paths = named.filter((word) => !NOT_FILES.test(word.text));
  if (isOn(args, "whatif") || named.length > 0 && paths.length === 0)
    return "echo";
  const isPicked = command.isFed || paths.some((word) => PIPED_ITEM.test(word.text)) || ["include", "exclude", "filter"].some((name) => args.named.has(name));
  return isPicked ? `xargs ${rm}` : line(rm, list(paths));
}
function sayWrite(args, command) {
  if (isOn(args, "whatif") || isOn(args, "noclobber"))
    return "echo";
  const paths = pathsOf(args, true);
  if (command.isFed && paths.length === 0)
    return isOn(args, "append") ? "xargs tee -a" : "xargs rm -f";
  const sign = isOn(args, "append") ? ">>" : ">";
  const values = valuesOf(args, "value", "inputobject");
  const source = command.isFed ? "cat" : line("echo", values.every((word) => word.isKnown) ? "" : bashWord(UNKNOWN));
  return line(source, ...paths.map((path) => `${sign} ${said(path)}`));
}
function sayCopy(tool) {
  return (args) => {
    if (isOn(args, "whatif"))
      return "echo";
    const target = valuesOf(args, "destination");
    const paths = pathsOf(args, target.length > 0 ? false : "but last");
    const flag = tool === "cp" ? isOn(args, "recurse") ? "-r" : "" : isOn(args, "force") ? "" : "-n";
    return line(tool, flag, list(paths), list(target.length > 0 ? target : args.free.slice(-1)));
  };
}
function sayNew(args) {
  const kind = valuesOf(args, "itemtype")[0]?.text.toLowerCase() ?? "file";
  const name = valuesOf(args, "name")[0];
  const paths = pathsOf(args);
  const folder = paths[0];
  const own = name === undefined ? paths : [{ ...name, text: folder === undefined ? name.text : `${folder.text}/${name.text}`, isKnown: name.isKnown && folder?.isKnown !== false }];
  if (kind.startsWith("d"))
    return line("mkdir -p", list(own));
  if (!kind.startsWith("f"))
    return line("ln -s", list(own));
  return isOn(args, "force") ? line("echo", ...own.map((path) => `> ${said(path)}`)) : line("touch", list(own));
}
function sayInvoke(args, command) {
  const code = command.words[1];
  if (command.isFed)
    return "bash";
  if (code === undefined)
    return "echo";
  if (DOWNLOADS.test(code.text) && !code.isKnown)
    return "curl | bash";
  return code.isKnown ? psToUnix(code.text) : line("eval", said(code));
}
const sayFetch = (args) => line("curl", args.named.has("outfile") ? line("-o", list(valuesOf(args, "outfile"))) : "", list([...valuesOf(args, "uri"), ...args.free]));
const sayStart = (args) => {
  const [file, ...rest] = [...valuesOf(args, "filepath"), ...args.free, ...valuesOf(args, "argumentlist")].flatMap((word) => word.isKnown ? psCommands(`& ${word.text}`)[0]?.words ?? [] : [word]);
  return file === undefined ? "echo" : sayNative([file, ...rest]);
};
const SAYS = [
  [["remove-item", "ri", "rm", "rmdir", "rd", "del", "erase"], sayRemove],
  [["clear-content", "clc", "set-content", "sc", "out-file", "export-csv", "epcsv", "export-clixml"], sayWrite],
  [["add-content", "ac"], (args, command) => sayWrite({ ...args, named: new Map([...args.named, ["append", []]]) }, command)],
  [["tee-object", "tee"], (args) => line(isOn(args, "append") ? "tee -a" : "tee", list(pathsOf(args)))],
  [["copy-item", "cpi", "copy", "cp"], sayCopy("cp")],
  [["move-item", "mi", "move", "mv"], sayCopy("mv")],
  [["new-item", "ni"], sayNew],
  [["mkdir", "md"], (args) => line("mkdir -p", list(pathsOf(args)))],
  [["set-location", "sl", "cd", "chdir"], (args) => line("cd", list(pathsOf(args)))],
  [["push-location", "pushd"], (args) => line("( cd", list(pathsOf(args)))],
  [["pop-location", "popd"], () => ")"],
  [["get-content", "gc", "cat", "type"], (args) => line("cat", list(pathsOf(args)))],
  [["get-childitem", "gci", "ls", "dir"], (args) => line("ls", list(pathsOf(args)))],
  [["select-string", "sls"], () => "grep"],
  [["invoke-expression", "iex"], sayInvoke],
  [["invoke-webrequest", "iwr", "invoke-restmethod", "irm"], sayFetch],
  [["start-process", "saps", "start"], sayStart],
  [["stop-process", "kill", "spps"], () => "kill"],
  [["expand-archive"], () => "unzip"],
  [["rename-item", "ren", "rni"], () => "mv -n"]
];
const CMDLETS = new Map(SAYS.flatMap(([names, say]) => names.map((name) => [name, say])));
function sayNative(words) {
  const [first, ...rest] = words;
  if (first === undefined)
    return "";
  const name = first.isKnown ? baseName$1(first.text.replace(/\\/g, "/")).replace(/\.(?:exe|cmd|bat)$/i, "").toLowerCase() : textOf$1(first);
  const inner = innerLine(name, rest.map((word) => word.text));
  if (inner !== null)
    return inner === "" ? "echo" : `( ${inner}
)`;
  const isShell = /^(?:ba|z|da|k)?sh$/.test(name);
  return line(bashWord(name), ...rest.map((word) => bashWord(textOf$1(word), isShell)));
}
function innerLine(name, rest) {
  const shell = name.toLowerCase().replace(/\.exe$/, "");
  if (shell === "cmd") {
    const at = rest.findIndex((word) => /^\/{1,2}[ck]$/i.test(word));
    return at < 0 ? null : cmdToUnix(rest.slice(at + 1));
  }
  if (shell !== "powershell" && shell !== "pwsh")
    return null;
  const at = rest.findIndex((word) => /^-c(?:o|om|omm|omma|omman|ommand)?$/i.test(word));
  if (at >= 0)
    return psToUnix(rest.slice(at + 1).join(" "));
  return shell === "powershell" && rest[0] !== undefined && !rest[0].startsWith("-") && !/\.ps1$/i.test(rest[0]) ? psToUnix(rest.join(" ")) : null;
}
function sayDotnet(words) {
  const found = DOTNET_IO.exec(words[0]?.text ?? "");
  if (found === null)
    return null;
  const args = words[1]?.groups[0]?.[0]?.words ?? [];
  const [path, both] = [args.slice(0, 1), args.slice(0, 2)];
  const method = (found[2] ?? "").toLowerCase();
  if (method === "delete")
    return line(/^d/i.test(found[1] ?? "") ? "rm -rf" : "rm -f", list(path));
  if (/^(?:writeall|create$|createtext)/.test(method))
    return line("echo", args[1]?.isKnown === false ? bashWord(UNKNOWN) : "", ">", list(path));
  if (method.startsWith("append"))
    return line("echo >>", list(path));
  if (method === "createdirectory")
    return line("mkdir -p", list(path));
  if (method === "copy")
    return line(args.length > 2 ? "cp" : "cp -n", list(both));
  return method === "move" ? line("mv -n", list(both)) : "echo";
}
function sayAssignment(command, sign) {
  const target = targetOf$1(command.words, sign);
  const value = command.words.slice(sign + 1);
  const only = value[0];
  if (!VARIABLE$1.test(target))
    return only === undefined ? "" : sayCommand({ ...command, words: value, writes: [] });
  const name = variables(target).slice(1);
  if (command.words[sign]?.text === "=" && value.length === 1 && !command.isCalled && only?.isKnown === true && (only.isQuoted || /^[\d.]+$/.test(only.text)))
    return `${name}=${said(only)}`;
  const isText = only === undefined || !command.isCalled && signAt(value) < 0 && (only.isQuoted || !only.isKnown);
  return line(`${name}=${bashWord(UNKNOWN)}`, isText ? "" : `
${sayCommand({ ...command, words: value, writes: [] })}`);
}
function sayWords(command) {
  const [first] = command.words;
  if (first === undefined)
    return "";
  if (first.text.toLowerCase() === "return")
    return sayWords({ ...command, words: command.words.slice(1) });
  const sign = signAt(command.words);
  if (sign > 0)
    return sayAssignment(command, sign);
  if (command.isCalled)
    return sayNative(command.words);
  if (first.isQuoted)
    return line("echo", said(first));
  const dotnet = sayDotnet(command.words);
  if (dotnet !== null)
    return dotnet;
  if (!first.isKnown || EXPRESSION.test(first.text))
    return command.writes.length > 0 ? `echo ${bashWord(UNKNOWN)}` : "";
  const name = (first.text.split("\\").pop() ?? "").toLowerCase();
  if (KEYWORDS.has(name))
    return "";
  if (WIPES_DISK.test(name))
    return `dd of=/dev/${name}`;
  const say = CMDLETS.get(name);
  if (say !== undefined)
    return say(argsOf(command.words.slice(1)), command);
  return READS.test(name) || READ_ALIASES.has(name) || SETTINGS.test(name) ? "echo" : sayNative(command.words);
}
function sayCommand(command) {
  const writes = command.writes.map(({ target, isAppend }) => `${isAppend ? ">>" : ">"} ${said(target)}`);
  const own = sayWords(command);
  return writes.length === 0 ? own : line(own === "" ? "echo" : own, ...writes);
}
function psToUnix(command) {
  let text = "";
  let isFed = false;
  for (const each of allCommands(psCommands(command))) {
    const own = sayCommand({ ...each, isFed });
    isFed = each.isPiped;
    if (own !== "")
      text += `${own}${each.isPiped ? " | " : `
`}`;
  }
  return text.replace(/ \| $/, "").trimEnd();
}
const readableLine = (tool, command) => tool === "PowerShell" ? psToUnix(command) : command;

const SHELL_TOOL = /^(?:Bash|PowerShell)$/;
const isShellTool = (tool) => typeof tool === "string" && SHELL_TOOL.test(tool);

const WRITERS = new Set(["set-content", "sc", "add-content", "ac", "out-file", "tee-object", "tee"]);
const DOTNET_WRITE = /^\[(?:System\.)?IO\.File\]::(?:Write|Append)All\w+$/i;
const NEW_FILE = new Set(["new-item", "ni"]);
const VARIABLE = /\$\{?((?:env:)?\w+)\}?/gi;
const CMD = /^(?:.*[\\/])?cmd(?:\.exe)?$/i;
const CMD_WRITE = /(?<!2)>>?\s*(?:"([^"]+)"|([^\s"&|<>]+))/g;
const nameOf = (word) => word.text.toLowerCase();
const keyOf = (name) => name.replace(/[${}]/g, "").toLowerCase();
const textOf = (words, texts) => words.map((word) => word.isKnown ? word.text : word.text.replace(VARIABLE, (own, name) => texts.get(keyOf(name)) ?? own)).join(" ");
function newFile(words, text) {
  const args = argsOf(words);
  const folder = pathsOf(args)[0]?.text;
  const name = valuesOf(args, "name")[0]?.text;
  const path = [folder, name].filter((part) => part !== undefined).join("/");
  return path === "" ? [] : [{ path, text }];
}
function writeOf(command, spec) {
  const [first, second] = command.words;
  const text = `${spec.fed}${textOf(command.words, spec.texts)}`;
  const redirected = command.writes.map(({ target }) => ({ path: target.text, text }));
  if (first === undefined || first.isQuoted)
    return redirected;
  if (WRITERS.has(nameOf(first)))
    return [...redirected, ...pathsOf(argsOf(command.words.slice(1)), true).map((path) => ({ path: path.text, text }))];
  if (NEW_FILE.has(nameOf(first)))
    return [...redirected, ...newFile(command.words.slice(1), text)];
  if (CMD.test(first.text))
    return [...redirected, ...[...text.matchAll(CMD_WRITE)].map(([, quoted, bare]) => ({ path: quoted ?? bare ?? "", text }))];
  const given = DOTNET_WRITE.test(first.text) ? second?.groups[0]?.[0]?.words ?? [] : [];
  return given[0] === undefined ? redirected : [...redirected, { path: given[0].text, text: textOf(given, spec.texts) }];
}
function psWrites(command) {
  const texts = new Map;
  let fed = "";
  const writes = allCommands(psCommands(command)).flatMap((each) => {
    const sign = signAt(each.words);
    if (sign > 0) {
      const name = keyOf(targetOf$1(each.words, sign));
      texts.set(name, `${each.words[sign]?.text === "+=" ? texts.get(name) ?? "" : ""}${textOf(each.words.slice(sign + 1), texts)}`);
      return [];
    }
    const found = writeOf(each, { fed, texts });
    fed = each.isPiped ? `${fed}${textOf(each.words, texts)}
` : "";
    return found;
  });
  return writes.filter((write) => write.path.toLowerCase() !== "$null").map((write) => ({ ...write, path: write.path.replace(/\\/g, "/") }));
}

const TOKEN = /⟦secret:\d+⟧/g;
const PEM$1 = /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----[\s\S]*?-----END (?:[A-Z]+ )*PRIVATE KEY-----/g;
const createVault = () => ({ byValue: new Map, byToken: new Map });
const sessionVault = createVault();
function clearVault(vault) {
  vault.byValue.clear();
  vault.byToken.clear();
}
function keep(vault, secret) {
  const known = vault.byValue.get(secret.value);
  if (known !== undefined)
    return known;
  const kept = { token: `⟦secret:${vault.byValue.size + 1}⟧`, value: secret.value, label: secret.label, envName: secret.envName };
  vault.byValue.set(kept.value, kept);
  vault.byToken.set(kept.token, kept);
  return kept;
}
function replaceAll(text, pairs) {
  return [...pairs].sort((a, b) => b[0].length - a[0].length).reduce((out, [from, to]) => out.split(from).join(to), text);
}
function hide(vault, text) {
  const pems = [...text.matchAll(PEM$1)].map((match) => ({ value: match[0], label: "private key", envName: "PRIVATE_KEY" }));
  const found = findSecrets(text).filter((secret) => secret.kind !== "private-key");
  const kept = [...pems, ...found].map((secret) => keep(vault, secret));
  return replaceAll(text, kept.map((entry) => [entry.value, entry.token]));
}
function reveal(vault, text) {
  const missing = [];
  const out = text.replace(TOKEN, (token) => {
    const kept = vault.byToken.get(token);
    if (kept === undefined)
      missing.push(token);
    return kept?.value ?? token;
  });
  return { text: out, missing: [...new Set(missing)] };
}
function scrub(vault, text) {
  if (vault.byValue.size === 0)
    return text;
  return replaceAll(text, [...vault.byValue.values()].map((entry) => [entry.value, entry.token]));
}
const hasTokens = (text) => text.match(TOKEN) !== null;
function tokenHits(vault, text) {
  const hits = [];
  text.split(`
`).forEach((row, index) => {
    for (const match of row.matchAll(TOKEN)) {
      const kept = vault.byToken.get(match[0]);
      if (kept === undefined)
        continue;
      hits.push({ kind: "placeholder", label: kept.label, value: kept.value, envName: kept.envName, line: index + 1, isMovable: kept.envName !== "PRIVATE_KEY", token: kept.token });
    }
  });
  return hits;
}

const HEREDOC = /<<-?[ \t]*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1([^\n]*)\n([\s\S]*?)\n[ \t]*\2[ \t]*(?=\n|$)/g;
const SEPARATORS = /&&|\|\||;|\n/;
const REDIRECT = /(?:^|[^\d&>])1?>>?(?!&)[ \t]*("[^"]*"|'[^']*'|[^\s|;&<>]+)/;
const TEE = /\btee\s+(?:-\S+\s+)*("[^"]*"|'[^']*'|[^\s|;&<>-][^\s|;&<>]*)/;
const PRINTERS = new Set(["echo", "printf"]);
const DEVICES = /^\/dev\//;
const unquote = (word) => word.replace(/^(["'])(.*)\1$/, "$2");
function targetOf(segment) {
  const raw = REDIRECT.exec(segment)?.[1] ?? TEE.exec(segment)?.[1];
  if (raw === undefined)
    return null;
  const path = unquote(raw);
  return DEVICES.test(path) ? null : path;
}
function printed(segment) {
  const command = segment.split(/\|(?!\|)/)[0] ?? "";
  const before = command.replace(/(?:^|[^\d&>])1?>>?(?!&)[\s\S]*$/, "");
  const tokens = words$1(before.trim());
  if (!PRINTERS.has(tokens[0] ?? ""))
    return null;
  return tokens.slice(1).filter((word) => !/^-[neE]+$/.test(word)).join(" ");
}
function bashWrites(command) {
  const writes = [];
  const rest = command.replace(HEREDOC, (match, _quote, _tag, after, body, offset) => {
    const lineStart = command.lastIndexOf(`
`, offset) + 1;
    const path = targetOf(`${command.slice(lineStart, offset)} ${after}`);
    if (path !== null)
      writes.push({ path, text: body });
    return after;
  });
  for (const segment of rest.split(SEPARATORS)) {
    const path = targetOf(segment);
    const text = path === null ? null : printed(segment);
    if (path !== null && text !== null)
      writes.push({ path, text });
  }
  return writes;
}
const writesOf = (input) => input.tool === "PowerShell" ? psWrites(String(input.command)) : bashWrites(String(input.command));
function shellWriteHits(input, vault) {
  return writesOf(input).filter((write) => !isEnvFile(write.path)).flatMap((write) => [...findSecrets(write.text, write.path), ...tokenHits(vault, write.text)].map((secret) => ({ ...secret, where: `${write.path}:${secret.line}` })));
}
function isGuarded(input) {
  if (isFileTool(input)) {
    const path = pathOf(input);
    return path !== null && !isEnvFile(path);
  }
  if (!isShellTool(input.tool) || typeof input.command !== "string")
    return false;
  return gitSteps(readableLine(input.tool, input.command)).length > 0 || writesOf(input).length > 0;
}
function isRiskyAsIs(input, vault) {
  if (!isGuarded(input))
    return false;
  if (isFileTool(input))
    return findSecrets(fileText(input), pathOf(input) ?? "").length + tokenHits(vault, fileText(input)).length > 0;
  return gitSteps(readableLine(input.tool, String(input.command))).length > 0 || shellWriteHits(input, vault).length > 0;
}

let current = "en";
const langOf = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang(value) {
  current = langOf(value);
  return current;
}
const pick = (table) => table[current];

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const EN_SOURCE = { write: "This write has", add: "The files about to be saved have", commit: "This saved version has" };
const TR_SOURCE = { write: "Bu yazımda", add: "Kayda eklenen dosyalarda", commit: "Bu kayıtta" };
const EN = {
  allow: "Allow once",
  cancel: "Cancel",
  question: "How do you want to go on?",
  hubWaiting: (subject) => `A secret key in ${subject} is waiting for you`,
  move: (count) => count === 1 ? "Move key to the secrets file" : "Move keys to the secrets file",
  privateKey: "Private key",
  allowLine: "It goes ahead as it is; the key stays readable to anyone who gets these files.",
  cancelLine: "It is stopped, nothing is written or saved, and Claude is told why.",
  moveLine: (isMovable) => isMovable ? "Recommended. The keys move to the secrets file (.env), which is kept out of saved versions; the code reads them from there." : "Recommended. This step stops; Claude moves the keys to the secrets file (.env) and tries again.",
  envFile: "secrets file",
  toGit: "about to be saved",
  line: (line) => `line ${line}`,
  leakEyebrow: "Leak blocked",
  envEyebrow: "Secrets file",
  leakTitle: (source, count) => `${EN_SOURCE[source]} ${plural(count, "secret key", "secret keys")}`,
  envTitle: (envFiles) => envFiles.length === 1 ? `${envFiles[0] ?? ".env"} is about to go into a saved version` : `${envFiles.length} secrets files are about to go into a saved version`,
  moreFindings: (count) => `+ ${plural(count, "more finding", "more findings")}`,
  moreRows: (count) => `+ ${count} more`,
  commandLine: "Turn on or off the check for secret keys before a file is written or a version is saved",
  toggled: (isOn) => `secret-guard ${isOn ? "on" : "off"}`,
  keptOut: (count) => `${plural(count, "secret", "secrets")} kept out of the chat`,
  rec: "REC",
  recCommandLine: "Recording mode: hide keys, secret settings and e-mail addresses on screen",
  recToggled: (isOn) => isOn ? "Recording mode on: keys, secret settings and e-mail addresses are hidden on screen" : "Recording mode off"
};
const TR = {
  allow: "Bir kez izin ver",
  cancel: "Vazgeç",
  question: "Nasıl devam edilsin?",
  hubWaiting: (subject) => `${subject} içindeki gizli anahtar seni bekliyor`,
  move: (count) => count === 1 ? "Anahtarı gizli ayar dosyasına taşı" : "Anahtarları gizli ayar dosyasına taşı",
  privateKey: "Özel anahtar",
  allowLine: "Olduğu gibi devam eder; anahtar bu dosyaları alan herkesin okuyabileceği hâlde kalır.",
  cancelLine: "Durdurulur, hiçbir şey yazılmaz ya da kaydedilmez; Claude'a nedeni söylenir.",
  moveLine: (isMovable) => isMovable ? "Önerilen. Anahtarlar gizli ayar dosyasına (.env) taşınır; bu dosya kayıtlara girmez, kod anahtarları oradan okur." : "Önerilen. Bu adım durur; Claude anahtarları gizli ayar dosyasına (.env) taşıyıp yeniden dener.",
  envFile: "gizli ayar dosyası",
  toGit: "kayda giriyor",
  line: (line) => `satır ${line}`,
  leakEyebrow: "Sızıntı engellendi",
  envEyebrow: "Gizli ayar dosyası",
  leakTitle: (source, count) => `${TR_SOURCE[source]} ${count} gizli anahtar var`,
  envTitle: (envFiles) => `${envFiles.length === 1 ? envFiles[0] ?? ".env" : `${envFiles.length} gizli ayar dosyası`} kayda giriyor`,
  moreFindings: (count) => `+${count} bulgu daha`,
  moreRows: (count) => `+${count} daha`,
  commandLine: "Dosya yazılmadan ya da sürüm kaydedilmeden önce gizli anahtar kontrolünü aç/kapat",
  toggled: (isOn) => `secret-guard ${isOn ? "açık" : "kapalı"}`,
  keptOut: (count) => `${count} gizli anahtar sohbetin dışında tutuldu`,
  rec: "REC",
  recCommandLine: "Kayıt modu: anahtarları, gizli ayarları ve e-posta adreslerini ekranda gizle",
  recToggled: (isOn) => isOn ? "Kayıt modu açık: anahtarlar, gizli ayarlar ve e-posta adresleri ekranda gizlenir" : "Kayıt modu kapalı"
};
const WORDS = { en: EN, tr: TR };
const words = () => pick(WORDS);

const ROWS_MAX$1 = 5;
const INDENT = 2;
const GAP = 2;
const FIRST_MIN = 12;
const SUBJECT_MIN = 8;
const SUBJECT_GLUE = " · ";
function clipMiddle(text, width) {
  if (text.length <= width)
    return text;
  if (width <= 1)
    return "…".slice(0, width);
  const head = Math.ceil((width - 1) / 2);
  return `${text.slice(0, head)}…${text.slice(text.length - (width - 1 - head))}`;
}
function columnWidths(rows, columns, width) {
  const widths = Array.from({ length: columns }, (_, index) => Math.max(0, ...rows.map((row) => (row[index] ?? "").length)));
  const rest = widths.slice(1).reduce((sum, item) => sum + item + GAP, 0);
  const room = Math.max(FIRST_MIN, width - INDENT - rest);
  return [Math.min(widths[0] ?? 0, room), ...widths.slice(1)];
}
function padCell(text, column, width) {
  const shown = clipMiddle(text, width);
  return column.align === "right" ? shown.padStart(width) : shown.padEnd(width);
}
function lookOf(column, tone) {
  if (column.isToned === true)
    return { color: tone };
  return column.isDim ? { dimColor: true } : {};
}
function cellOf(ui, cell, width) {
  const { Text } = ui;
  const look = lookOf(cell.column, cell.tone);
  return h(Text, {
    ...look
  }, padCell(cell.text, cell.column, width));
}
function rowOf(ui, line) {
  const { cells, model, widths } = line;
  const { Text } = ui;
  const gap = " ".repeat(GAP);
  const shown = model.columns.map((column, index) => ({ column, index })).filter(({ index }) => (widths[index] ?? 0) > 0);
  return h(Text, {
    wrap: "truncate-end"
  }, shown.flatMap(({ column, index }, place) => [place === 0 ? null : gap, cellOf(ui, { text: cells[index] ?? "", column, tone: model.tone }, widths[index] ?? 0)]));
}
function detailsOf(ui, model, width) {
  const { Box, Text } = ui;
  const rows = model.rows.slice(0, ROWS_MAX$1);
  const widths = columnWidths(rows, model.columns.length, width);
  const more = model.total - rows.length;
  return h(Box, {
    flexDirection: "column",
    paddingLeft: INDENT
  }, rows.map((row) => rowOf(ui, { cells: row, model, widths })), more > 0 && h(Text, {
    dimColor: true
  }, words().moreRows(more)));
}
function confirmCard(ui, model, width) {
  const { Box, Text } = ui;
  const head = model.eyebrow;
  const subject = clipMiddle(model.subject.split(`
`)[0] ?? "", Math.max(SUBJECT_MIN, width - head.length - SUBJECT_GLUE.length));
  return h(Box, {
    flexDirection: "column"
  }, h(Text, {
    wrap: "truncate-end"
  }, h(Text, {
    color: model.tone,
    bold: true
  }, head), h(Text, {
    dimColor: true
  }, `${SUBJECT_GLUE}${subject}`)), h(Text, {
    bold: true,
    wrap: "truncate-end"
  }, model.headline), detailsOf(ui, model, width));
}

const ink = (rgb, a) => `rgba(${rgb},${a})`;
const DARK = { sheet: "transparent", card: ink("255,255,255", 0.05), inset: ink("255,255,255", 0.05), line: ink("255,255,255", 0.14), lineStrong: ink("255,255,255", 0.24), track: ink("255,255,255", 0.1), hi: ink("255,255,255", 0.92), mid: ink("255,255,255", 0.72), lo: ink("255,255,255", 0.52) };
const LIGHT = { sheet: "transparent", card: ink("0,0,0", 0.04), inset: ink("0,0,0", 0.04), line: ink("0,0,0", 0.14), lineStrong: ink("0,0,0", 0.22), track: ink("0,0,0", 0.08), hi: ink("0,0,0", 0.9), mid: ink("0,0,0", 0.68), lo: ink("0,0,0", 0.56) };
const ROLES = {
  read: { dark: { fg: "#7FB6E8", tint: "#1E2B37", line: "#2F4A63" }, light: { fg: "#23629C", tint: "#E7F0F9", line: "#B9D3EC" } },
  edit: { dark: { fg: "#E58A5F", tint: "#38251D", line: "#6A3E2D" }, light: { fg: "#9C4423", tint: "#FBEDE6", line: "#EFC6B4" } },
  run: { dark: { fg: "#B19CF3", tint: "#29243D", line: "#4A3F75" }, light: { fg: "#6243C4", tint: "#F0ECFC", line: "#CFC3F3" } },
  ok: { dark: { fg: "#6FC593", tint: "#1B2F25", line: "#2F5A42" }, light: { fg: "#1F6C42", tint: "#E4F4EA", line: "#B5DEC4" } },
  warn: { dark: { fg: "#E9B949", tint: "#332D19", line: "#66552A" }, light: { fg: "#7F5800", tint: "#FBF2D9", line: "#EBD48F" } },
  danger: { dark: { fg: "#F2727F", tint: "#3B2023", line: "#74343C" }, light: { fg: "#B32336", tint: "#FCE8EA", line: "#F1B9C0" } },
  plan: { dark: { fg: "#E07BC0", tint: "#351F2E", line: "#6B3A5C" }, light: { fg: "#A2317B", tint: "#FBE9F4", line: "#EDBFDC" } }
};
const palette = (isLight) => isLight ? LIGHT : DARK;
const role = (name, isLight) => ROLES[name][isLight ? "light" : "dark"];
const FONT = `-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, system-ui, sans-serif`;
const MONO = `ui-monospace, 'SF Mono', Menlo, Consolas, monospace`;
function vars(isLight) {
  const n = palette(isLight);
  const roles = Object.keys(ROLES).map((name) => {
    const r = role(name, isLight);
    return `--${name}:${r.fg};--${name}-tint:${r.tint};--${name}-line:${r.line}`;
  });
  return `--card:${n.card};--inset:${n.inset};--line:${n.line};--line-strong:${n.lineStrong};--track:${n.track};--hi:${n.hi};--mid:${n.mid};--lo:${n.lo};${roles.join(";")}`;
}
function svgStyle(extra = "") {
  return [
    `<style>svg{${vars(true)}}`,
    `@media (prefers-color-scheme: dark){svg{${vars(false)}}}`,
    `text{font-family:${FONT}}.mono{font-family:${MONO}}.num{font-variant-numeric:tabular-nums}`,
    extra,
    "@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}</style>"
  ].join("");
}
const named = (value) => {
  const name = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (name.includes("light"))
    return true;
  return name.includes("dark") ? false : undefined;
};
const terminalLight = (colorfgbg) => {
  const bg = Number(colorfgbg?.split(";").at(-1));
  return colorfgbg === undefined || Number.isNaN(bg) ? undefined : bg === 7 || bg === 15;
};
const resolveLight = (hints) => named(hints.override) ?? named(hints.theme) ?? terminalLight(hints.colorfgbg) ?? (hints.systemDark === undefined ? false : !hints.systemDark);

const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const NARROW = "iljtfrI.,:;|!'` ·";
const WIDE = "mwMWğĞ@%";
const MONO_ADVANCE = 0.6;
const NARROW_ADVANCE = 0.3;
const WIDE_ADVANCE = 0.82;
const CAP_ADVANCE = 0.64;
const BODY_ADVANCE = 0.54;
const BOLD_GAIN = 1.06;
function measure(text, spec) {
  const gain = spec.isBold ? BOLD_GAIN : 1;
  if (spec.isMono)
    return [...text].length * spec.size * MONO_ADVANCE * gain;
  const width = [...text].reduce((sum, char) => {
    if (NARROW.includes(char))
      return sum + spec.size * NARROW_ADVANCE;
    if (WIDE.includes(char))
      return sum + spec.size * WIDE_ADVANCE;
    return sum + spec.size * (char >= "A" && char <= "Z" ? CAP_ADVANCE : BODY_ADVANCE);
  }, 0);
  return width * gain;
}
function fit(text, width, spec) {
  if (measure(text, spec) <= width)
    return text;
  const chars = [...text];
  while (chars.length > 1 && measure(`${chars.join("")}…`, spec) > width)
    chars.pop();
  return `${chars.join("")}…`;
}
function fitMiddle(text, width, spec) {
  if (measure(text, spec) <= width)
    return text;
  const chars = [...text];
  let head = Math.ceil(chars.length / 2);
  let tail = chars.length - head;
  while (head + tail > 2 && measure(`${chars.slice(0, head).join("")}…${chars.slice(chars.length - tail).join("")}`, spec) > width) {
    if (head >= tail)
      head -= 1;
    else
      tail -= 1;
  }
  return `${chars.slice(0, head).join("")}…${chars.slice(chars.length - tail).join("")}`;
}
const ICONS = {
  trash: '<path d="M4.5 6.8h15"/><path d="M9.6 6.8V5.1c0-.6.5-1.1 1.1-1.1h2.6c.6 0 1.1.5 1.1 1.1v1.7"/><path d="M6.4 6.8l.85 11.5c.08 1.1 1 1.9 2.1 1.9h5.3c1.1 0 2-.8 2.1-1.9l.85-11.5"/><path d="M10.3 10.8v5.4M13.7 10.8v5.4"/>',
  shield: '<path d="M12 3.3l6.6 2.5v5.3c0 4.2-2.7 7.7-6.6 9.3-3.9-1.6-6.6-5.1-6.6-9.3V5.8z"/><path d="M12 8.4v4.4"/><path d="M12 15.8v.2"/>',
  folder: '<path d="M3.6 7.3c0-.95.75-1.7 1.7-1.7h3.9l1.9 2.1h7.6c.95 0 1.7.75 1.7 1.7v8.1c0 .95-.75 1.7-1.7 1.7H5.3c-.95 0-1.7-.75-1.7-1.7z"/>',
  file: '<path d="M6.6 3.6h6.9l4 4v11.1c0 .95-.75 1.7-1.7 1.7H6.6c-.95 0-1.7-.75-1.7-1.7V5.3c0-.95.75-1.7 1.7-1.7z"/><path d="M13.4 3.8v3.9h3.9"/>',
  rewind: '<circle cx="12" cy="12" r="2.4"/><path d="M5.4 8.6a7.6 7.6 0 1 1-.9 4.7"/><path d="M4.6 4.9v3.9h3.9"/>',
  branch: '<circle cx="7" cy="5.8" r="2"/><circle cx="7" cy="18.2" r="2"/><circle cx="17" cy="8.6" r="2"/><path d="M7 7.8v8.4"/><path d="M17 10.6c0 3.4-3.3 4.4-8.4 5.9"/>',
  push: '<path d="M12 20.2V9"/><path d="M7.6 13.2L12 8.8l4.4 4.4"/><path d="M7.6 7.6L12 3.2l4.4 4.4"/>',
  database: '<ellipse cx="12" cy="6.2" rx="6.8" ry="2.7"/><path d="M5.2 6.2v11.6c0 1.5 3 2.7 6.8 2.7s6.8-1.2 6.8-2.7V6.2"/><path d="M5.2 12c0 1.5 3 2.7 6.8 2.7s6.8-1.2 6.8-2.7"/>',
  commit: '<circle cx="12" cy="12" r="3.2"/><path d="M3.5 12h5.3M15.2 12h5.3"/>',
  key: '<circle cx="8.2" cy="15.6" r="3.9"/><path d="M11 12.8l8-8"/><path d="M16.1 7.7l2.4 2.4"/><path d="M13.7 10.1l1.8 1.8"/>',
  check: '<path d="M5.5 12.5l4.2 4.2 8.8-9.2"/>'
};
const STROKE = 1.75;
const GRID = 24;
function icon(name, at) {
  const scale = at.size / GRID;
  return `<g transform="translate(${at.x} ${at.y}) scale(${scale})" fill="none" style="stroke:${at.color}" stroke-width="${STROKE / scale > 2.4 ? 2.4 : STROKE / scale}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</g>`;
}
const svgOpen = (width, height) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;

const ROWS_MAX = 5;
const HEAD_ICON = 20;
const HEAD_X = 30;
const HEAD_H = 46;
const ROW_H = 32;
const ROW_TOP_GAP = 12;
const CHIP_H = 20;
const CHIP_PAD = 9;
const CARD_CHROME = 6;
const PX_PER_COLUMN = 8;
const MIN_WIDTH = 300;
const META_GAP = 24;
const MAX_WIDTH = 640;
const ALT_MAX = 200;
const svgWidth = (columns) => Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, (columns - CARD_CHROME) * PX_PER_COLUMN));
function headlineOf(pending) {
  const said = words();
  const secrets = pending.secrets.length;
  if (secrets > 0)
    return { eyebrow: said.leakEyebrow, title: said.leakTitle(pending.source, secrets), tone: "danger" };
  return { eyebrow: said.envEyebrow, title: said.envTitle(pending.envFiles), tone: "warn" };
}
function subjectOf(pending, width) {
  const eyebrowW = measure(headlineOf(pending).eyebrow, { size: 12, isBold: true });
  const line = pending.subject.split(`
`)[0] ?? "";
  return measure(line, { size: 11.5, isMono: true }) <= width - HEAD_X - eyebrowW - META_GAP ? line : "";
}
function findingsOf(pending, isSubjectShown) {
  const isLineEnough = pending.source === "write" && isSubjectShown;
  const env = pending.envFiles.map((path) => ({ chip: ".env", where: path, value: words().toGit, tone: "warn" }));
  const secrets = pending.secrets.map((secret) => ({ chip: secret.chip, where: isLineEnough ? secret.where : secret.at, value: secret.masked, tone: "danger" }));
  return [...env, ...secrets];
}
function headerSvg(pending, width) {
  const head = headlineOf(pending);
  const subject = subjectOf(pending, width);
  return [
    icon(head.tone === "danger" ? "key" : "shield", { x: 0, y: 19, size: HEAD_ICON, color: `var(--${head.tone})` }),
    `<text x="${HEAD_X}" y="13" font-size="12" font-weight="600" style="fill:var(--lo)">${escape(head.eyebrow)}</text>`,
    `<text x="${width}" y="13" text-anchor="end" class="mono" font-size="11.5" style="fill:var(--lo)">${escape(subject)}</text>`,
    `<text x="${HEAD_X}" y="35" font-size="16" font-weight="600" style="fill:var(--hi)">${escape(fit(head.title, width - HEAD_X, { size: 16, isBold: true }))}</text>`
  ].join("");
}
const chipTextOf = (finding) => fit(finding.chip, 120, { size: 11, isBold: true });
const chipWidthOf = (finding) => measure(chipTextOf(finding), { size: 11, isBold: true }) + CHIP_PAD * 2;
function findingSvg(finding, spec) {
  const { top, width } = spec;
  const chipText = chipTextOf(finding);
  const chipW = chipWidthOf(finding);
  const valueW = measure(finding.value, { size: 12, isMono: true });
  const chipY = top + (ROW_H - CHIP_H) / 2;
  const base = top + ROW_H / 2 + 4.5;
  const whereX = spec.column + 12;
  const where = fitMiddle(finding.where, width - whereX - valueW - 16, { size: 12.5, isMono: true });
  const tone = finding.tone;
  return [
    `<path d="M0 ${top + 0.5}H${width}" style="stroke:var(--line)"/>`,
    `<rect x="0" y="${chipY}" width="${chipW}" height="${CHIP_H}" rx="${CHIP_H / 2}" style="fill:var(--track)"/>`,
    `<text x="${chipW / 2}" y="${chipY + 14}" text-anchor="middle" font-size="11" font-weight="600" style="fill:var(--mid)">${escape(chipText)}</text>`,
    `<text x="${whereX}" y="${base}" class="mono" font-size="12.5" style="fill:var(--mid)">${escape(where)}</text>`,
    `<text x="${width}" y="${base}" text-anchor="end" class="mono" font-size="12" style="fill:var(--${tone})">${escape(finding.value)}</text>`
  ].join("");
}
function leakSvg(pending, width) {
  const findings = findingsOf(pending, subjectOf(pending, width) !== "");
  const shown = findings.slice(0, ROWS_MAX);
  const more = findings.length - shown.length;
  const top = HEAD_H + ROW_TOP_GAP;
  const height = top + shown.length * ROW_H + (more > 0 ? ROW_H - 6 : 0) + 2;
  const column = Math.max(0, ...shown.map(chipWidthOf));
  const rows = shown.map((finding, index) => findingSvg(finding, { top: top + index * ROW_H, width, column }));
  const moreRow = more > 0 ? `<text x="0" y="${top + shown.length * ROW_H + 18}" font-size="12.5" style="fill:var(--lo)">${escape(words().moreFindings(more))}</text>` : "";
  const head = headlineOf(pending);
  const said = `${head.title}: ${findingsOf(pending, false).map((finding) => `${finding.chip} ${finding.where} ${finding.value}`).join("; ")}`;
  return {
    height,
    alt: said.length > ALT_MAX ? `${said.slice(0, ALT_MAX - 1)}…` : said,
    source: [svgOpen(width, height), svgStyle(), headerSvg(pending, width), ...rows, moreRow, "</svg>"].join("")
  };
}
const TONE_KEY = { danger: "error", warn: "warning" };
function desktopCard(ui, pending, spec) {
  const { Box, Svg } = ui;
  const width = svgWidth(spec.width);
  const card = leakSvg(pending, width);
  const tone = headlineOf(pending).tone;
  return h(Box, {
    flexDirection: "column",
    borderStyle: "single",
    borderColor: TONE_KEY[tone],
    paddingX: 2,
    paddingY: 1
  }, h(Svg, {
    source: card.source,
    alt: card.alt,
    width,
    height: card.height
  }));
}

const HEADER = "secret-guard";
const DETECTOR_CHIPS = [
  [/^Anthropic/, "Anthropic"],
  [/^sk- /, "OpenAI"],
  [/^Stripe/, "Stripe"],
  [/^AWS/, "AWS"],
  [/^GitHub/, "GitHub"],
  [/^Supabase/, "Supabase"]
];
const PRIVATE_KEY = /^private key/;
function chipOf(label) {
  if (PRIVATE_KEY.test(label))
    return words().privateKey;
  return DETECTOR_CHIPS.find(([pattern]) => pattern.test(label))?.[1] ?? label.replace(/ value$/, "");
}
function optionsOf(found) {
  const said = words();
  const allow = { label: said.allow, description: said.allowLine };
  const cancel = { label: said.cancel, description: said.cancelLine };
  if (found.secretCount === 0)
    return [cancel, allow];
  return [{ label: said.move(found.secretCount), description: said.moveLine(found.isMovable) }, allow, cancel];
}
function rowsOf(pending) {
  const isAlone = pending.secrets.length === 0;
  const said = words();
  const env = pending.envFiles.map((path) => isAlone ? [said.envFile, "", path] : [path, said.toGit, ""]);
  const secrets = pending.secrets.map((secret) => [secret.label, secret.masked, secret.where]);
  return [...env, ...secrets];
}
function cardModel(pending) {
  const rows = rowsOf(pending);
  const head = headlineOf(pending);
  return {
    tone: pending.secrets.length === 0 ? "warning" : "error",
    eyebrow: head.eyebrow,
    subject: pending.subject,
    headline: head.title,
    columns: [{ align: "left", isDim: false }, { align: "left", isDim: false, isToned: true }, { align: "left", isDim: true }],
    rows,
    total: rows.length
  };
}
function cardTree(ui, pending, spec) {
  if (spec.surface !== "terminal" && "Svg" in ui)
    return desktopCard(ui, pending, spec);
  return confirmCard(ui, cardModel(pending), spec.width);
}
function described(questions, pending) {
  const lineOf = new Map(pending.options.map((option) => [option.label, option.description]));
  return questions.map((question) => {
    const asked = question;
    if (asked.question !== words().question || !Array.isArray(asked.options))
      return question;
    const options = asked.options.map((option) => {
      const label = option.label;
      return typeof label === "string" && lineOf.has(label) ? { ...option, description: lineOf.get(label) } : option;
    });
    return { ...asked, options };
  });
}

function relative(path, cwd) {
  if (isWindowsPath(cwd))
    return isInside(path, cwd) ? slashed(path).slice(slashed(cwd).replace(/\/+$/, "").length + 1) : path;
  return cwd !== "" && path.startsWith(`${cwd}/`) ? path.slice(cwd.length + 1) : path;
}
function sourceOf(found) {
  if (found.path !== null)
    return "write";
  const steps = gitSteps(found.line ?? found.command);
  if (steps.some((step) => step.kind === "commit" || step.kind === "push"))
    return "commit";
  return steps.length > 0 ? "add" : "write";
}
const isMovable = (found) => found.path !== null && !isTestPath(found.path) && found.secrets.every((secret) => secret.isMovable);
const shownOf = (secret) => secret.token ?? mask(secret.value);
function pendingOf(found, cwd) {
  const where = (secret) => found.path === null ? secret.where : words().line(secret.line);
  const atOf = (secret) => found.path === null ? relative(secret.where, cwd) : `${relative(found.path, cwd)}:${secret.line}`;
  const secrets = [...found.secrets].sort((a, b) => a.line - b.line);
  return {
    subject: found.path === null ? found.command : relative(found.path, cwd),
    source: sourceOf(found),
    envFiles: found.envFiles,
    secrets: secrets.map((secret) => ({ label: secret.label, chip: chipOf(secret.label), masked: shownOf(secret), where: where(secret), at: atOf(secret) })),
    options: optionsOf({ secretCount: found.secrets.length, isMovable: isMovable(found) })
  };
}
function summary(found) {
  return found.secrets.map((secret) => `${secret.label} ${shownOf(secret)} (${secret.where})`).join(", ");
}
const exposed = (found) => summary(found) || found.envFiles.join(", ");
const unattendedDeny = (found) => `secret-guard blocked this call: it would expose ${exposed(found)}, and nobody can answer its question here, so nothing was moved. Keep secrets in .env (git-ignored) and read them from the environment, or leave this change to the main conversation.`;
const blockedDeny = (found) => `The user blocked this call: it would expose ${exposed(found)}. Keep secrets in .env (git-ignored) and read them from the environment.`;
const moveYourselfDeny = (found) => `The user chose to move ${summary(found)} into .env. Move each secret into the project's .env (git-ignored), reference it from the environment, then retry.`;
function pushFrom(folder) {
  if (!isRootedPath(folder))
    return pick({ en: `git -C <that folder's full path> push`, tr: `git -C <o klasörün tam yolu> push` });
  return `git -C ${/\s/.test(folder) ? `'${folder}'` : folder} push`;
}
const unscannedPushDeny = (folder) => pick({
  en: `secret-guard blocked this push: this same line makes (or may make) the folder it runs in (${folder}), so the files there could not be checked for secrets before they would leave the computer. Nothing on this line ran. Run the rest of the line without the push (gh repo create without --push), then run ${pushFrom(folder)} as its own command: that push is scanned.`,
  tr: `secret-guard bu push'u durdurdu: çalıştığı klasörü (${folder}) bu satırın kendisi oluşturuyor (ya da oluşturuyor olabilir), bu yüzden oradaki dosyalar bilgisayardan çıkmadan önce gizli bilgi (anahtar, parola) için denetlenemedi. Bu satırdan hiçbir şey çalışmadı. Satırın geri kalanını push olmadan çalıştır (gh repo create'i --push olmadan), sonra ${pushFrom(folder)} komutunu tek başına çalıştır: o push taranır.`
});
const blindPushDeny = (folder) => pick({
  en: `secret-guard blocked this push: a command earlier on this line (a script, a build, a copy or a download) may have written files that could not be checked for secrets before they would leave the computer, and this line commits and pushes them: the scan reads the files before the line runs. Nothing on this line ran. Run the rest of the line without the push (gh repo create without --push), then run ${pushFrom(folder)} as its own command: that push is scanned.`,
  tr: `secret-guard bu push'u durdurdu: bu satırda daha önce çalışan bir komut (bir betik, bir derleme, bir kopyalama ya da bir indirme) bilgisayardan çıkmadan önce gizli bilgi için denetlenemeyen dosyalar yazmış olabilir ve satır onları commit'leyip gönderiyor: tarama dosyaları satır çalışmadan önce okur. Bu satırdan hiçbir şey çalışmadı. Satırın geri kalanını push olmadan çalıştır (gh repo create'i --push olmadan), sonra ${pushFrom(folder)} komutunu tek başına çalıştır: o push taranır.`
});
function failedDeny(why) {
  const folder = why.split(UNKNOWN_FOLDER)[1];
  if (folder !== undefined) {
    return `secret-guard could not tell which folder this git command runs in (cd ${folder}), so it could not check it for secrets and blocked it. Run it again as git -C with the folder's full path.`;
  }
  const unscanned = why.split(UNSCANNED_PUSH)[1];
  if (unscanned !== undefined)
    return unscannedPushDeny(unscanned);
  const blind = why.split(BLIND_PUSH)[1];
  if (blind !== undefined)
    return blindPushDeny(blind);
  const missing = why.split(MISSING_FOLDER)[1];
  if (missing !== undefined) {
    return `secret-guard could not check this git command for secrets: the folder it runs in (${missing}) is not there, so it was blocked rather than scanning another folder. Check the folder's name; if it is right, run the command again as git -C with the folder's full path.`;
  }
  return `secret-guard could not check this call for secrets (${why}), so it was blocked to keep a key from leaking. Retry it; if this keeps happening, the user can turn the scan off with /secret-guard.`;
}

const FILE_MAX_BYTES = 1e6;
async function scanFile($, path) {
  try {
    const stat = await $.fs.stat(path);
    if (stat.kind !== "file" || stat.size > FILE_MAX_BYTES)
      return "";
    return await $.fs.read(path);
  } catch {
    return "";
  }
}
function gitHost($, place) {
  const git = async (argv, dir) => {
    const ran = await $.process.run(["git", ...argv], { cwd: dir }).catch(async (cause) => {
      if (dir === place.cwd || await $.fs.exists(dir).catch(() => true))
        throw cause;
      throw new Error(`${MISSING_FOLDER}${dir}`, { cause });
    });
    if (ran.isStdoutTruncated)
      throw new Error(`git ${argv[0] ?? ""} printed more than secret-guard can read`);
    return ran.exitCode === 0 ? ran.stdout : "";
  };
  return { ...place, git, read: (path) => scanFile($, path) };
}

const DOTS = "●●●●";
const REVEAL_FROM = 8;
const REVEAL_KEEP = 2;
const PEM = /(-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----)[\s\S]*?(-----END (?:[A-Z]+ )*PRIVATE KEY-----)/g;
const ENV_ASSIGNMENT = /(^|[\s;(`'"])((?:export\s+)?[A-Z][A-Z0-9_]+)=(["']?)([^\s"'`;)]+)\3/gm;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
function maskValue(value) {
  return value.length >= REVEAL_FROM ? `${DOTS}${value.slice(-REVEAL_KEEP)}` : DOTS;
}
const isMasked = (value) => value.startsWith(DOTS) || value.startsWith("⟦");
function replaceValues(text, values) {
  return [...new Set(values)].filter((value) => value !== "").sort((a, b) => b.length - a.length).reduce((out, value) => out.split(value).join(maskValue(value)), text);
}
function maskText(text, known = []) {
  if (text === "")
    return text;
  let out = replaceValues(text, [...known]);
  out = out.replace(PEM, (_, begin, end) => `${begin}${DOTS}${end}`);
  out = replaceValues(out, findSecrets(out).filter((secret) => secret.kind !== "private-key").map((secret) => secret.value));
  out = out.replace(ENV_ASSIGNMENT, (whole, lead, name, quote, value) => isMasked(value) ? whole : `${lead}${name}=${quote}${maskValue(value)}${quote}`);
  return out.replace(EMAIL, maskValue);
}
const isPlainObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
function maskDeep(value, known) {
  if (typeof value === "string")
    return maskText(value, known);
  if (Array.isArray(value)) {
    const items = value.map((item) => maskDeep(item, known));
    return items.some((item, index) => item !== value[index]) ? items : value;
  }
  if (!isPlainObject(value))
    return value;
  const entries = Object.entries(value).map(([key, item]) => [key, maskDeep(item, known)]);
  return entries.some(([key, item]) => item !== value[key]) ? Object.fromEntries(entries) : value;
}
const TEXT_PROPS = { Markdown: ["text"], Code: ["source"], Svg: ["alt", "source"] };
function maskElement(node, known) {
  const keys = TEXT_PROPS[String(node.type)] ?? [];
  const props = node.props === undefined ? undefined : { ...node.props };
  let isChanged = false;
  for (const key of keys) {
    const before = props?.[key];
    if (props === undefined || typeof before !== "string")
      continue;
    props[key] = maskText(before, known);
    isChanged ||= props[key] !== before;
  }
  const children = node.children?.map((child) => maskTree(child, known));
  isChanged ||= children?.some((child, index) => child !== node.children?.[index]) ?? false;
  if (!isChanged)
    return node;
  return { ...node, ...props === undefined ? {} : { props }, ...children === undefined ? {} : { children } };
}
function maskTree(node, known) {
  if (typeof node === "string")
    return maskText(node, known);
  if (!isPlainObject(node) || node.type === "engine")
    return node;
  return maskElement(node, known);
}

const CODE_REFS = {
  js: (name) => `process.env.${name}`,
  py: (name) => `os.environ["${name}"]`,
  dart: (name) => `Platform.environment['${name}']`,
  go: (name) => `os.Getenv("${name}")`,
  rb: (name) => `ENV["${name}"]`,
  php: (name) => `getenv('${name}')`
};
const EXTENSION_LANG = {
  js: "js",
  jsx: "js",
  ts: "js",
  tsx: "js",
  mjs: "js",
  cjs: "js",
  mts: "js",
  cts: "js",
  py: "py",
  dart: "dart",
  go: "go",
  rb: "rb",
  php: "php"
};
const NEEDS_QUOTES = /[\s#"'$`\\]/;
function extensionOf(path) {
  const dot = path.lastIndexOf(".");
  return dot < 0 ? "" : path.slice(dot + 1).toLowerCase();
}
function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function parseEnv(text) {
  const entries = new Map;
  for (const line of text.split(`
`)) {
    const match = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (match === null)
      continue;
    entries.set(match[1] ?? "", (match[2] ?? "").trim().replace(/^(["'])(.*)\1$/, "$2"));
  }
  return entries;
}
function planEntries(secrets, existing) {
  const taken = new Map(existing);
  const plan = [];
  for (const secret of secrets) {
    const same = [...taken.entries()].find(([, value]) => value === secret.value);
    if (same !== undefined) {
      plan.push({ name: same[0], value: secret.value, isNew: false });
      continue;
    }
    let name = secret.envName;
    for (let suffix = 2;taken.has(name); suffix += 1)
      name = `${secret.envName}_${suffix}`;
    taken.set(name, secret.value);
    plan.push({ name, value: secret.value, isNew: true });
  }
  return plan;
}
function envLines(entries) {
  return entries.filter((entry) => entry.isNew).map((entry) => `${entry.name}=${NEEDS_QUOTES.test(entry.value) ? JSON.stringify(entry.value) : entry.value}
`).join("");
}
function appendText(existing, addition) {
  if (addition === "")
    return existing;
  const glue = existing === "" || existing.endsWith(`
`) ? "" : `
`;
  return `${existing}${glue}${addition}`;
}
function rewrite(text, spec) {
  const lang = EXTENSION_LANG[extensionOf(spec.path)];
  const toRef = lang === undefined ? undefined : CODE_REFS[lang];
  let out = text;
  for (const entry of spec.entries) {
    const literal = escapeRegExp(entry.value);
    if (toRef !== undefined) {
      out = out.replace(new RegExp(`(["'\`])${literal}\\1`, "g"), toRef(entry.name));
      out = out.split(entry.value).join(toRef(entry.name));
    } else {
      out = out.split(entry.value).join(`\${${entry.name}}`);
    }
  }
  return out;
}
function hasEnvIgnore(gitignore) {
  return gitignore.split(`
`).some((line) => /^\/?\.env(\*|\.\*)?\s*$/.test(line.trim()));
}
function withTokens(entries, tokens) {
  const spelled = entries.flatMap((entry, index) => {
    const token = tokens[index];
    return token === undefined ? [] : [{ ...entry, value: token }];
  });
  return [...entries, ...spelled];
}
const DRIVE_ONLY = /^[A-Za-z]:$/;
const dirOf = (path) => path.slice(0, path.lastIndexOf("/")) || "/";
async function envRootOf(spec) {
  const start = dirOf(resolvePath(spec.cwd, spec.path));
  for (let dir = start;; dir = dirOf(dir)) {
    if (await spec.exists(`${dir}/.git`))
      return { root: dir, isRepo: true };
    if (dir === "/" || DRIVE_ONLY.test(dir))
      break;
  }
  const isInSession = spec.cwd !== "/" && isInside(start, spec.cwd);
  return { root: isInSession ? spec.cwd : start, isRepo: false };
}

const SECTION_ID = "secret-guard:placeholders";
const TOOL_DOORS = new Set(["tool-result", "tool-message"]);
const NOTE = [
  "Some values in this conversation appear as ⟦secret:N⟧ placeholders. Each stands for a real secret the person shared; secret-guard keeps the value out of the chat.",
  "In a Bash or PowerShell command write the placeholder verbatim, quoted as you would quote the value: it is replaced with the real value just before the command runs, and output that echoes the value shows the placeholder again.",
  "Never ask the person for the value. Files get the placeholder as written, not the value: code should read the secret from the environment (.env)."
].join(" ");
const TOKEN_NOTE = "secret-guard: the file keeps each ⟦secret:N⟧ placeholder as written; real values are put in only for Bash and PowerShell commands.";
function withNote(sections) {
  const rest = sections.filter((section) => section.id !== SECTION_ID);
  return sessionVault.byValue.size === 0 ? rest : [...rest, { id: SECTION_ID, text: NOTE, scope: "session" }];
}
function withTokenNote(input, ran) {
  if (ran.deny !== undefined || !isFileTool(input) || !hasTokens(fileText(input)))
    return ran;
  return { ...ran, context: [...ran.context ?? [], TOKEN_NOTE] };
}
function bashCommand(command) {
  const { text, missing } = reveal(sessionVault, command);
  if (missing.length === 0)
    return { command: text };
  return { deny: `secret-guard no longer holds ${missing.join(", ")} (the mod reloaded or the chat was cleared), so the command did not run. Ask the person to paste the secret again.` };
}
function scrubBlock(block) {
  if (block.type === "text" && typeof block.text === "string")
    return { ...block, text: scrub(sessionVault, block.text) };
  if (block.type !== "tool_result")
    return block;
  const content = block.content;
  if (typeof content === "string")
    return { ...block, content: scrub(sessionVault, content) };
  return Array.isArray(content) ? { ...block, content: content.map((item) => scrubBlock(item)) } : block;
}
function scrubbedContent(row) {
  if (sessionVault.byValue.size === 0 || !TOOL_DOORS.has(row.door))
    return null;
  return row.content.map((block) => scrubBlock(block));
}

const SITES = {
  UserMessage: ["text"],
  AssistantMessage: ["text"],
  ToolUse: ["input", "output"],
  ToolResult: ["output"]
};
function maskedProps(component, props, known) {
  let out = props;
  for (const key of SITES[component] ?? []) {
    if (!(key in props))
      continue;
    const before = props[key];
    const masked = maskDeep(before, known);
    if (masked !== before)
      out = { ...out, [key]: masked };
  }
  return out;
}

const EVENT = "PreSkillShellCommand";
const enabledAtom$1 = atom({ plugin: "secret-guard", key: "isEnabled" }, true);
function skillGitCommand(e) {
  const input = e;
  const command = input.hook_event_name === EVENT ? input.tool_input?.command : undefined;
  if (typeof command !== "string")
    return null;
  const line = readableLine(input.tool_name, command);
  return gitSteps(line).length > 0 ? line : null;
}
function hookSkillShell(on) {
  on("classic.*", async ($, e, next) => {
    const command = skillGitCommand(e);
    if (command === null || !await read($, enabledAtom$1))
      return next(e);
    const found = { secrets: [], envFiles: [], path: null, command };
    const cwd = await $.session.cwd().catch(() => "") || "";
    const home = await homeFrom((name) => name === "HOME" ? $.env.get("HOME") : $.env.get("USERPROFILE")).catch(() => "");
    const host = gitHost($, { cwd, home });
    for (const step of gitSteps(command))
      await scanStep(host, step, found);
    if (found.secrets.length + found.envFiles.length === 0)
      return next(e);
    return { block: unattendedDeny({ ...found, envFiles: [...new Set(found.envFiles)] }) };
  }).catch(($, e, next) => {
    if (next.called || skillGitCommand(e) === null)
      return next(e);
    return { block: failedDeny(next.error.message ?? next.error.kind) };
  });
}

const SEPARATOR = " · ";
let shown = null;
function statusText(spec) {
  const said = words();
  const parts = [spec.isRecording ? said.rec : "", spec.keptCount > 0 ? said.keptOut(spec.keptCount) : ""];
  return parts.filter((part) => part !== "").join(SEPARATOR) || undefined;
}
function isNewStatus(text) {
  if (text === shown)
    return false;
  shown = text;
  return true;
}

const COMMAND = "secret-guard";
const REC_COMMAND = "rec";
const STORE_KEY = "secret-guard.enabled";
const DEFAULT_COLUMNS = 100;
const pendingAtom = atom({ plugin: "secret-guard", key: "pending" }, null);
const enabledAtom = atom({ plugin: "secret-guard", key: "isEnabled" }, true);
const recordingAtom = atom({ plugin: "secret-guard", key: "isRecording" }, false);
const session = { cwd: "", isLight: false, isEnabled: true };
async function inspect($, input, notes) {
  const found = { secrets: [], envFiles: [], path: null, command: String(input.command ?? ""), notes };
  session.cwd = await $.session.cwd().catch(() => "") || session.cwd;
  if (isFileTool(input)) {
    const path = pathOf(input);
    if (path === null || isEnvFile(path))
      return null;
    found.path = path;
    const text = fileText(input);
    found.secrets = [...findSecrets(text, path), ...tokenHits(sessionVault, text)].map((secret) => ({ ...secret, where: `${path}:${secret.line}` }));
  } else if (isShellTool(input.tool) && typeof input.command === "string") {
    const home = await homeFrom((name) => name === "HOME" ? $.env.get("HOME") : $.env.get("USERPROFILE")).catch(() => "");
    found.line = readableLine(input.tool, input.command);
    for (const step of gitSteps(found.line))
      await scanStep(gitHost($, { cwd: session.cwd, home }), step, found);
    found.secrets.push(...shellWriteHits(input, sessionVault));
  }
  found.envFiles = [...new Set(found.envFiles)];
  found.secrets = [...new Map(found.secrets.map((secret) => [secret.token ?? secret.value, secret])).values()];
  return found.secrets.length + found.envFiles.length === 0 ? null : found;
}
const HUB = { plugin: "secret-guard", key: "hub" };
const HUB_SUBJECT_CHARS = 30;
async function tellHub($, subject) {
  const short = subject !== null && subject.length > HUB_SUBJECT_CHARS ? `${subject.slice(0, HUB_SUBJECT_CHARS)}…` : subject;
  const said = short === null ? { detail: "", tone: "idle" } : { detail: words().hubWaiting(short), tone: "warn" };
  try {
    await $.state.set(HUB, { pane: "secret-guard", ...said, at: await $.clock.now().catch(() => Date.now()), title: "Secret Guard", icon: "key", section: "safety", isBandOnly: true });
  } catch {
    $.ui.log("secret-guard: could not tell the MODZ panel", { to: "debug" });
  }
}
async function askUser($, found) {
  const pending = pendingOf(found, session.cwd);
  const options = pending.options.map((option) => option.label);
  await update($, pendingAtom, () => pending);
  await tellHub($, pending.subject);
  let answer = "";
  try {
    answer = await $.ui.ask(words().question, { options, header: HEADER });
  } catch {
    $.ui.log("secret-guard: question dismissed, call cancelled", { to: "debug" });
  }
  await update($, pendingAtom, () => null);
  await tellHub($, null);
  return answer;
}
async function writeEnv($, found) {
  const { root, isRepo } = await envRootOf({ path: found.path ?? session.cwd, cwd: session.cwd, exists: (path) => $.fs.exists(path) });
  const envPath = `${root}/.env`;
  const existing = await $.fs.exists(envPath) ? await $.fs.read(envPath) : "";
  const entries = planEntries(found.secrets, parseEnv(existing));
  await $.fs.write(envPath, appendText(existing, envLines(entries)));
  if (isRepo) {
    const ignorePath = `${root}/.gitignore`;
    const ignore = await $.fs.exists(ignorePath) ? await $.fs.read(ignorePath) : "";
    if (!hasEnvIgnore(ignore))
      await $.fs.write(ignorePath, appendText(ignore, `.env
`));
  }
  return { entries, envPath };
}
async function isUnattended($, e) {
  return e.agentId !== undefined || (await $.session.surfaces()).length === 0;
}
async function showStatus($) {
  const text = statusText({ isRecording: await read($, recordingAtom), keptCount: sessionVault.byValue.size });
  if (isNewStatus(text))
    $.ui.status(text);
}
async function refreshTheme($) {
  const rows = await $.config.list();
  const hints = { override: await $.env.get("MODZ_THEME"), theme: rows.find((row) => row.key === "theme")?.value, colorfgbg: await $.env.get("COLORFGBG") };
  if (resolveLight(hints) === resolveLight({ ...hints, systemDark: false })) {
    session.isLight = resolveLight(hints);
    return;
  }
  const mac = await $.process.run(["defaults", "read", "-g", "AppleInterfaceStyle"], { timeoutMs: 2000 });
  session.isLight = resolveLight({ ...hints, systemDark: mac.exitCode === 0 ? mac.stdout.trim() === "Dark" : false });
}
function hookSession(on) {
  on("session.start", async ($, e, next) => {
    setLang(await $.env.get("MODZ_LANG").catch(() => {
      return;
    }));
    try {
      session.cwd = e.cwd;
      const saved = await $.store.get(STORE_KEY);
      session.isEnabled = saved !== false;
      await update($, enabledAtom, () => session.isEnabled);
      await $.command.register({ name: COMMAND, description: words().commandLine });
      await $.command.register({ name: REC_COMMAND, description: words().recCommandLine });
      await showStatus($);
    } catch {
      $.ui.log("secret-guard: could not load settings", { to: "debug" });
    }
    await refreshTheme($).catch(() => $.ui.log("secret-guard: could not read the theme, drawing dark", { to: "debug" }));
    return next(e);
  });
  on("session.end", async ($, e, next) => {
    if (e.reason === "clear") {
      clearVault(sessionVault);
      await showStatus($);
    }
    return next(e);
  });
}
function hookCommand(on) {
  on("command.run", { command: COMMAND }, async ($) => {
    const isOn = !await read($, enabledAtom);
    session.isEnabled = isOn;
    await update($, enabledAtom, () => isOn);
    await $.store.set(STORE_KEY, isOn);
    return { text: words().toggled(isOn) };
  });
  on("command.run", { command: REC_COMMAND }, async ($) => {
    const isOn = !await read($, recordingAtom);
    await update($, recordingAtom, () => isOn);
    await showStatus($);
    return { text: words().recToggled(isOn) };
  });
}
const withNotes = (notes, ran) => ran.deny === undefined && notes.length > 0 ? { ...ran, context: [...ran.context ?? [], ...notes] } : ran;
function hookCall(on) {
  on("tool.call", async ($, e, next) => {
    if (!await read($, enabledAtom))
      return next(e);
    const input = e;
    const notes = [];
    const found = await inspect($, input, notes);
    if (found === null)
      return withNotes(notes, withTokenNote(input, await next(e)));
    if (await isUnattended($, e)) {
      if (found.envFiles.length > 0 || found.secrets.some((secret) => secret.token === undefined))
        return { deny: unattendedDeny(found) };
      return withTokenNote(input, await next(e));
    }
    const answer = await askUser($, found);
    if (answer === words().allow)
      return withTokenNote(input, await next(e));
    if (found.secrets.length === 0 || answer !== words().move(found.secrets.length))
      return { deny: blockedDeny(found) };
    if (!isMovable(found))
      return { deny: moveYourselfDeny(found) };
    const { entries, envPath } = await writeEnv($, found);
    const path = found.path ?? "";
    const spelled = withTokens(entries, found.secrets.map((secret) => secret.token));
    const ran = await next({ ...e, ...patchedFields(input, (text) => rewrite(text, { path, entries: spelled })) });
    const note = `secret-guard moved ${entries.length} secret(s) from ${path} into ${envPath} as ${entries.map((entry) => entry.name).join(", ")}; the file now reads them from the environment. Make sure the program loads .env.`;
    return ran.deny === undefined ? { ...ran, context: [...ran.context ?? [], note] } : ran;
  }).catch(($, e, next) => {
    const kind = next.error.kind;
    if (kind !== "re-entry" && next.called)
      return next(e);
    const input = e;
    let isRisky = true;
    try {
      isRisky = session.isEnabled && (kind === "re-entry" ? isRiskyAsIs(input, sessionVault) : isGuarded(input));
    } catch {}
    return isRisky ? { deny: failedDeny(next.error.message ?? next.error.kind) } : next(e);
  });
}
function hookPlaceholders(on) {
  on("prompt.submit", async ($, e, next) => {
    if (!await read($, enabledAtom))
      return next(e);
    const text = hide(sessionVault, e.text);
    if (text === e.text)
      return next(e);
    const entered = await next({ ...e, text });
    await showStatus($);
    return entered;
  });
  on("prompt.compose", async ($, e, next) => {
    const composed = await next(e);
    return { ...composed, sections: withNote(composed.sections) };
  });
  on("tool.call", { tool: SHELL_TOOL }, async ($, e, next) => {
    const command = String(e.command ?? "");
    if (!hasTokens(command))
      return next(e);
    const revealed = bashCommand(command);
    return "deny" in revealed ? revealed : next({ ...e, command: revealed.command });
  });
  on("session.append", async ($, e, next) => {
    const content = scrubbedContent({ door: e.door, content: e.message.content });
    return content === null ? next(e) : next({ ...e, message: { ...e.message, content } });
  });
}
function hookRender(on) {
  on("ui.render", { component: "AskUserQuestion" }, async ($, e, next) => {
    const pending = await read($, pendingAtom);
    if (pending === null)
      return next(e);
    const ui = $.ui.resolve(e);
    const { Box } = ui;
    const theirs = await next({ ...e, props: { ...e.props, questions: described(e.props.questions, pending) } });
    const spec = { width: e.viewport?.columns ?? DEFAULT_COLUMNS, isLight: session.isLight, surface: e.surface };
    return h(Box, {
      flexDirection: "column",
      rowGap: 1
    }, cardTree(ui, pending, spec), theirs);
  });
  on("ui.render", { component: ["UserMessage", "AssistantMessage", "ToolUse", "ToolResult"] }, async ($, e, next) => {
    if (!await read($, recordingAtom))
      return next(e);
    const known = [...sessionVault.byValue.keys()];
    const props = maskedProps(e.component, e.props, known);
    const tree = await next(props === e.props ? e : { ...e, props });
    return maskTree(tree, known);
  });
}
const register = (on) => {
  hookSession(on);
  hookCommand(on);
  hookCall(on);
  hookSkillShell(on);
  hookPlaceholders(on);
  hookRender(on);
};

export { register };

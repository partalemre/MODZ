// Built by `bin/modz build` from the files beside it. Never edited by hand.
import { atom, update, read } from 'claude-code';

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
const fileUrl = (path) => {
  const own = slashed(path);
  if (own.startsWith("//"))
    return `file:${own}`;
  return own.startsWith("/") ? `file://${own}` : `file:///${own}`;
};

const BROAD = ["", "Downloads", "Desktop", "Documents"];
const BROAD_WINDOWS = [...BROAD, "OneDrive", "OneDrive/Desktop", "OneDrive/Documents"];
const DRIVE_ROOT = /^[a-z]:$/;
function isTooBroad(cwd, home) {
  if (!isWindowsPath(cwd))
    return cwd === "/" || BROAD.some((name) => cwd === (name === "" ? home : `${home}/${name}`));
  const key = samePathKey(cwd);
  if (DRIVE_ROOT.test(key) || isInside(home, cwd))
    return true;
  return BROAD_WINDOWS.some((name) => key === samePathKey(`${slashed(home)}/${name}`));
}

const WAIT_FOR_GC = `f="$1/gc.pid"; while [ -n "$(find "$f" -mmin -720 2>/dev/null)" ] && ps -p "$(cut -d' ' -f1 "$f")" -o comm= 2>/dev/null | grep -q git; do sleep 1; done`;
const GC_WAIT_MS = 180000;
const GC_STALE_MS = 43200000;
const GC_LOOK_MS = 1000;
const DAY_MS$2 = 86400000;
function unixDisk(run, cwd) {
  return {
    copy: async (from, to) => (await run(["cp", from, to], { cwd })).exitCode === 0,
    drop: async (path) => void await run(["rm", "-f", path], { cwd }),
    removeFiles: async (paths) => void await run(["rm", "-f", "--", ...paths.map((path) => `${cwd}/${path}`)], { cwd }),
    larger: async (paths, kb) => {
      const out = await run(["find", ...paths.map((path) => `./${path}`), "-maxdepth", "0", "-type", "f", "-size", `+${kb}k`, "-print"], { cwd });
      return out.stdout.split(`
`).filter((line) => line !== "").map((line) => line.replace(/^\.\//, ""));
    },
    write: async (path, text) => void await run(["sh", "-c", 'mkdir -p "$(dirname "$1")" && cat > "$1"', "sh", path], { cwd, stdin: text }),
    waitForGc: async (gitDir) => void await run(["sh", "-c", WAIT_FOR_GC, "sh", gitDir], { cwd, timeoutMs: GC_WAIT_MS }).catch(() => null),
    dropOld: async (dir, days) => void await run(["find", dir, "-mindepth", "1", "-maxdepth", "1", "-type", "d", "-name", "*.git", "-mtime", `+${days}`, "-exec", "rm", "-rf", "{}", "+"], { cwd })
  };
}
function orMissing(cause) {
  if (/ENOENT/.test(String(cause)))
    return null;
  throw cause;
}
async function isCollecting(io, gitDir) {
  const path = `${gitDir}/gc.pid`;
  const found = await io.stat(path).catch(orMissing);
  if (found === null || await io.now() - found.mtimeMs > GC_STALE_MS)
    return false;
  const pid = /^\d+/.exec(await io.read(path))?.[0];
  return pid !== undefined && /^git/im.test((await io.run(["tasklist", "/FI", `PID eq ${pid}`, "/NH"])).stdout);
}
async function waitForGc(io, gitDir) {
  const until = await io.now() + GC_WAIT_MS;
  while (await isCollecting(io, gitDir) && await io.now() < until)
    await io.sleep(GC_LOOK_MS);
}
async function removeTree(io, dir) {
  for (const entry of await io.list(dir)) {
    const path = `${dir}/${entry.name}`;
    if (entry.kind === "dir")
      await removeTree(io, path);
    else
      await io.remove(path);
  }
  await io.remove(dir);
}
function plainDisk(io, root) {
  const remove = async (path) => void await io.remove(path).catch(orMissing);
  const at = (path) => `${root}/${path}`;
  return {
    copy: async (from, to) => {
      if (await io.stat(from).catch(orMissing) === null)
        return false;
      await io.copy(from, to);
      return true;
    },
    drop: remove,
    removeFiles: async (paths) => {
      for (const path of paths)
        await remove(at(path));
    },
    larger: async (paths, kb) => {
      const sizes = await Promise.all(paths.map((path) => io.stat(at(path)).then(({ kind, size }) => kind === "file" ? size : 0, () => 0)));
      return paths.filter((_, i) => (sizes[i] ?? 0) > kb * 1024);
    },
    write: io.write,
    waitForGc: (gitDir) => waitForGc(io, gitDir).catch(() => {
      return;
    }),
    dropOld: async (dir, days) => {
      const cut = await io.now() - days * DAY_MS$2;
      for (const { name, kind } of await io.list(dir).catch(orMissing) ?? []) {
        const isOld = kind === "dir" && name.endsWith(".git") && (await io.stat(`${dir}/${name}`)).mtimeMs < cut;
        if (isOld)
          await removeTree(io, `${dir}/${name}`);
      }
    }
  };
}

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
const keyOf$1 = (path) => `${slug(path).slice(-SLUG_TAIL).replace(/^[-.]+/, "")}-${hash53(path).toString(RADIX$1)}`;
const scopeOf = (root, session) => `refs/checkpoints/${keyOf$1(root)}/${slug(session)}/`;

const KEEP = 30;
const PRUNE_SLACK = 4;
const HEAD_TRAILER = "Checkpoint-Head";
const INDEX_TRAILER = "Checkpoint-Index";
const SHADOW_SKIP = ["node_modules/", ".venv/", "venv/", "__pycache__/", ".next/", ".nuxt/", "dist/", "build/", "target/", ".gradle/", ".dart_tool/", "Pods/", ".cache/", ".DS_Store"];
const DEFAULT_FILE_MB = 5;
const limits = { fileMb: DEFAULT_FILE_MB };
const KB_PER_MB$1 = 1024;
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
const diskOf = (run, repo) => repo.disk ?? unixDisk(run, repo.root);
const literal = (path) => `:(literal)${path}`;
const STORE_DAYS = 30;
const storeOf = (home) => `${slashed(home)}/.cache/claude-checkpoint`;
async function dropStale$1(run, home, disk = unixDisk(run, home)) {
  if (home === "")
    return;
  await disk.dropOld(storeOf(home), STORE_DAYS);
}
async function locate(run, opts) {
  const { cwd, home, bin } = opts;
  const withDisk = (repo) => {
    const disk = opts.diskAt?.(repo.root);
    return disk === undefined ? repo : { ...repo, disk };
  };
  const found = await run([bin, "rev-parse", "--show-toplevel", "--absolute-git-dir"], { cwd });
  const [root, gitDir] = found.stdout.trim().split(`
`);
  if (found.exitCode === 0 && root !== undefined && gitDir !== undefined)
    return withDisk({ root, gitDir, isShadow: false, bin });
  if (home === "" || isTooBroad(cwd, home))
    return null;
  const isWindows = isWindowsPath(cwd);
  const repo = withDisk({ root: slashed(cwd), gitDir: `${storeOf(home)}/${keyOf$1(isWindows ? samePathKey(cwd) : cwd)}.git`, isShadow: true, bin });
  const probe = await run([bin, `--git-dir=${repo.gitDir}`, "rev-parse", "--git-dir"], { cwd });
  if (probe.exitCode !== 0 && opts.isProbeOnly === true)
    return null;
  if (probe.exitCode !== 0) {
    await git(run, { ...repo, isShadow: false }, ["init", "-q", "--bare", repo.gitDir]);
    await git(run, { ...repo, isShadow: false }, [`--git-dir=${repo.gitDir}`, "config", "core.bare", "false"]);
    if (isWindows)
      await git(run, { ...repo, isShadow: false }, [`--git-dir=${repo.gitDir}`, "config", "core.autocrlf", "false"]);
    await diskOf(run, repo).write(`${repo.gitDir}/info/exclude`, SHADOW_SKIP.join(`
`) + `
`);
  }
  return repo;
}
async function bigFiles(run, repo, env) {
  const listed = await run(argvOf(repo, ["ls-files", "-o", "--exclude-standard", "-z"]), { cwd: repo.root, env });
  const untracked = listed.stdout.split("\x00").filter((path) => path !== "");
  const big = [];
  for (const part of chunks(untracked))
    big.push(...await diskOf(run, repo).larger(part, Math.round(limits.fileMb * KB_PER_MB$1)));
  return big;
}
async function headOf(run, repo) {
  const found = await run(argvOf(repo, ["rev-parse", "--verify", "-q", "HEAD"]), { cwd: repo.root });
  return found.exitCode === 0 ? found.stdout.trim() : null;
}
async function storeTree(run, repo) {
  const disk = diskOf(run, repo);
  const index = `${repo.gitDir}/checkpoint-${Math.random().toString(RADIX).slice(2)}.index`;
  const env = { GIT_INDEX_FILE: index };
  const drop = () => disk.drop(index).catch(() => {
    return;
  });
  try {
    const isCopied = !repo.isShadow && await disk.copy(`${repo.gitDir}/index`, index);
    const [staged, big, head] = await Promise.all([
      isCopied ? run(argvOf(repo, ["write-tree"]), { cwd: repo.root, env }) : null,
      bigFiles(run, repo, env),
      headOf(run, repo)
    ]);
    if (repo.isShadow)
      await disk.waitForGc(repo.gitDir);
    await gitWith(run, repo, { args: ["add", "-A", "--", ".", ...big.map((path) => `:(exclude,literal)${path}`)], init: { env } });
    for (const part of chunks(big)) {
      await gitWith(run, repo, { args: ["rm", "--cached", "-q", "--ignore-unmatch", "--", ...part.map(literal)], init: { env } });
    }
    const tree = await gitWith(run, repo, { args: ["write-tree"], init: { env } });
    return { tree, index: staged?.exitCode === 0 ? staged.stdout.trim() : null, big, head, drop };
  } catch (error) {
    await drop();
    throw error;
  }
}
async function writeTree(run, repo) {
  const { tree, index, big, drop } = await storeTree(run, repo);
  await drop();
  return { tree, index, big };
}
async function commitOf(run, repo, spec) {
  const { tree, index, head } = spec.stored;
  const commitTree = (args) => gitWith(run, repo, { args: ["commit-tree", ...args], init: { env: IDENTITY } });
  const staged = index === null ? null : await commitTree([index, "-m", "checkpoint index"]);
  const parents = [head, staged].flatMap((parent) => parent === null ? [] : ["-p", parent]);
  const trailers = [head === null ? "" : `${HEAD_TRAILER}: ${head}`, staged === null ? "" : `${INDEX_TRAILER}: ${index}`].filter(Boolean);
  const message = trailers.length === 0 ? [] : ["-m", trailers.join(`
`)];
  return commitTree([tree, ...parents, "-m", spec.label, ...message]);
}
async function pointAt(run, repo, spec) {
  try {
    const commit = await commitOf(run, repo, spec);
    await git(run, repo, ["update-ref", `${repo.scope}${spec.ref}`, commit]);
    return commit;
  } finally {
    await spec.stored.drop();
  }
}
async function snapshot(run, repo, opts) {
  const stored = await storeTree(run, repo);
  return { commit: await pointAt(run, repo, { ...opts, stored }), big: stored.big };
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
async function list$1(run, repo) {
  const format = "%(refname)%09%(objectname)%09%(committerdate:unix)%09%(subject)";
  const out = await git(run, repo, ["for-each-ref", "--sort=-committerdate", `--format=${format}`, repo.scope]);
  return out.split(`
`).filter((line) => line !== "").map((line) => {
    const [ref = "", commit = "", unix = "0", ...rest] = line.split("\t");
    return { ref, commit, at: Number(unix) * 1000, label: rest.join("\t") };
  });
}
async function prune(run, repo, slack = 0) {
  const all = await list$1(run, repo);
  const stale = all.slice(KEEP);
  if (stale.length <= slack)
    return all;
  const stdin = stale.map((entry) => `delete ${entry.ref}
`).join("");
  await gitWith(run, repo, { args: ["update-ref", "--stdin"], init: { stdin } });
  if (repo.isShadow)
    await run(argvOf(repo, ["gc", "--auto", "--quiet"]), { cwd: repo.root });
  return all.slice(0, KEEP);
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
    await diskOf(run, repo).removeFiles(part);
  }
  if (opts.index !== null && !repo.isShadow)
    await git(run, repo, ["read-tree", opts.index]);
}

const DAY_MS$1 = 86400000;
const GC_TIMEOUT_MS = 600000;
const GC_GRACE = "1.hour.ago";
const FORMAT = "%(refname)%09%(committerdate:unix)";
const SNAPSHOT_UNDER_WAY = `find "$1" -maxdepth 1 -name 'checkpoint-*' -mmin -30 | grep -q .`;
const LIST_STORES = `for d in "$1"/*.git; do [ -d "$d" ] || continue; echo "#$d"; "$2" --git-dir="$d" for-each-ref --format='${FORMAT}' refs/checkpoints; done`;
const chatOf = (ref) => ref.slice(0, ref.lastIndexOf("/") + 1);
function staleRefs(rows, opts) {
  const newest = new Map;
  for (const row of rows)
    newest.set(chatOf(row.ref), Math.max(newest.get(chatOf(row.ref)) ?? 0, row.at));
  const own = `/${slug(opts.session)}/`;
  const isStale = (chat) => !chat.endsWith(own) && (newest.get(chat) ?? 0) < opts.cut;
  return { refs: rows.filter((row) => isStale(chatOf(row.ref))).map((row) => row.ref), chats: [...newest.keys()].filter(isStale).length };
}
function rowOf(line) {
  const [ref = "", unix = ""] = line.split("\t");
  return ref.startsWith("refs/checkpoints/") && Number(unix) > 0 ? { ref, at: Number(unix) * 1000 } : null;
}
const rowsOf = (out) => out.split(`
`).flatMap((line) => rowOf(line) ?? []);
async function listed$1(run, git) {
  const out = await run([...git.argv, "for-each-ref", `--format=${FORMAT}`, "refs/checkpoints"], { cwd: git.cwd });
  return out.exitCode === 0 && !out.isStdoutTruncated ? rowsOf(out.stdout) : null;
}
async function candidates(run, at, cut) {
  const out = await run(["sh", "-c", LIST_STORES, "sh", `${at.home}/.cache/claude-checkpoint`, at.bin], { cwd: at.home });
  const stores = new Map;
  let rows = [];
  for (const line of out.stdout.split(`
`)) {
    if (line.startsWith("#"))
      stores.set(line.slice(1), rows = []);
    else
      rows.push(...rowsOf(line));
  }
  return [...stores].filter(([, found]) => staleRefs(found, cut).refs.length > 0).map(([dir]) => dir);
}
async function sizeKb(run, dir) {
  const out = await run(["du", "-sk", dir], { cwd: dir });
  return out.exitCode === 0 ? Number(out.stdout.split("\t")[0]) || 0 : 0;
}
async function dropStale(run, git, cut) {
  const stale = staleRefs(await listed$1(run, git) ?? [], cut);
  if (stale.refs.length === 0)
    return { points: 0, chats: 0 };
  const out = await run([...git.argv, "update-ref", "--stdin"], { cwd: git.cwd, stdin: stale.refs.map((ref) => `delete ${ref}
`).join("") });
  return out.exitCode === 0 ? { points: stale.refs.length, chats: stale.chats } : { points: 0, chats: 0 };
}
async function collect(run, git, log) {
  const busy = await run(["sh", "-c", SNAPSHOT_UNDER_WAY, "sh", git.cwd], { cwd: git.cwd });
  if (busy.exitCode === 0)
    return 0;
  const before = await sizeKb(run, git.cwd);
  const done = await run([...git.argv, "gc", `--prune=${GC_GRACE}`, "--quiet"], { cwd: git.cwd, timeoutMs: GC_TIMEOUT_MS }).catch((cause) => (log?.(`checkpoint: ${git.cwd} could not be collected (${String(cause)})`), null));
  return done?.exitCode === 0 ? Math.max(0, before - await sizeKb(run, git.cwd)) : 0;
}
async function retire(run, at, opts) {
  const total = { points: 0, chats: 0, kb: 0 };
  if (!(opts.days > 0))
    return total;
  const cut = { cut: opts.now - opts.days * DAY_MS$1, session: opts.session };
  const add = (done, kb = 0) => Object.assign(total, { points: total.points + done.points, chats: total.chats + done.chats, kb: total.kb + kb });
  if (at.repoRoot !== null)
    add(await dropStale(run, { argv: [at.bin], cwd: at.repoRoot }, cut));
  if (at.home === "")
    return total;
  for (const dir of await candidates(run, at, cut)) {
    const git = { argv: [at.bin, `--git-dir=${dir}`], cwd: dir };
    const done = await dropStale(run, git, cut);
    if (done.points > 0)
      add(done, await collect(run, git, opts.log));
  }
  return total;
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

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const KB_PER_MB = 1024;
const KB_PER_GB = KB_PER_MB * KB_PER_MB;
function sizeText$1(kb, comma = ".") {
  if (kb < KB_PER_MB)
    return "";
  return kb < KB_PER_GB ? `${Math.round(kb / KB_PER_MB)} MB` : `${(kb / KB_PER_GB).toFixed(1).replace(".", comma)} GB`;
}
const namedOf = (big, more) => [big.names.join(", "), big.count > big.names.length ? more(big.count - big.names.length) : ""].filter(Boolean).join(" ");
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
  emptyRest: "One is saved by itself before the first file change.",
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
  notSaved: "Couldn't save a restore point: what Claude changes now can't be undone from here.",
  failed: "Couldn't undo; the reason is in Claude Code's log (debug log).",
  planChanged: "The files changed after you were asked, so nothing was undone. Check the new count below and press again.",
  failedHalfway: "The undo stopped partway, so some files may already be back. The state before it was saved first: press Redo to return to it.",
  commitsKept: (count) => `${plural(count, "saved version", "saved versions")} (commits) made since this point stay in the history; the undo shows up as new changes on top.`,
  indexBack: "Files marked for the next saved version (staged) go back as they were too.",
  ignoredKept: "Files the project keeps out of its saved versions (such as the secrets file .env) are left as they are.",
  bigLeft: (big) => `${plural(big.count, "new file", "new files")} over ${big.mb} MB ${big.count === 1 ? "was" : "were"} not saved at this point, so the undo leaves ${big.count === 1 ? "it as it is" : "them as they are"}: ${namedOf(big, (count) => `+ ${count} more`)}.`,
  retired: (done) => [`Dropped ${plural(done.points, "restore point", "restore points")} of ${plural(done.chats, "chat", "chats")} not used for ${done.days} days`, sizeText$1(done.kb) === "" ? "" : `${sizeText$1(done.kb)} of disk space freed`].filter(Boolean).join(" · "),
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
  retired: (done) => [`${done.days} gündür kullanılmayan ${done.chats} sohbetin ${done.points} geri dönüş noktası silindi`, sizeText$1(done.kb, ",") === "" ? "" : `${sizeText$1(done.kb, ",")} yer açıldı`].filter(Boolean).join(" · "),
  restored: (count, target) => `${count} dosya ${target} öncesine döndü.`,
  toggled: (isOn) => `geri dönüş noktaları ${isOn ? "açık" : "kapalı"}`,
  toggleLine: "Her turun ilk dosya değişikliğinden önce sessizce geri dönüş noktası alır: aç/kapa",
  paneLine: "Geri dönüş noktalarını listeler; bir turu geri alır",
  promptFallback: "tur"
};
const SAFETY_PREFIXES = [EN.safetyPrefix, TR.safetyPrefix];
const words = () => pick$1({ en: EN, tr: TR });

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
  PowerShell: "$",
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
  const command = head.match(COMMAND);
  if (command !== null)
    return say(SAID.command, lang, `/${command[1]}`);
  const summary = head.match(SUMMARY)?.[1];
  const named = summary === undefined ? null : summaryName(summary.trim(), lang);
  return named ?? say(SAID.automatic, lang);
}

const AUTO = { mode: "auto", isLight: false };
const NEUTRALS = ["card", "inset", "line", "strong", "track", "hi", "mid", "lo"];
const ROLES$1 = ["tide", "kiln", "iris", "moss", "amber", "flare", "orchid"];
const ROLE_FG$1 = {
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
function paletteOf$1(isLight) {
  const ink = (alpha) => isLight ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha})`;
  const [tint, line] = isLight ? [0.1, 0.32] : [0.16, 0.36];
  const swatch = (role) => {
    const fg = ROLE_FG$1[role][isLight ? 1 : 0];
    return { fg, tint: alphaOf$1(fg, tint), line: alphaOf$1(fg, line) };
  };
  const neutrals = isLight ? { card: ink(0.04), inset: ink(0.04), line: ink(0.14), strong: ink(0.22), track: ink(0.08), hi: ink(0.9), mid: ink(0.68), lo: ink(0.56) } : { card: ink(0.05), inset: ink(0.05), line: ink(0.14), strong: ink(0.24), track: ink(0.1), hi: ink(0.92), mid: ink(0.72), lo: ink(0.52) };
  return { ...neutrals, ...Object.fromEntries(ROLES$1.map((role) => [role, swatch(role)])) };
}
const DARK$1 = paletteOf$1(false);
const LIGHT$1 = paletteOf$1(true);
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
  ...ROLES$1.flatMap((role) => [`--${role}:${palette[role].fg}`, `--${role}-t:${palette[role].tint}`, `--${role}-l:${palette[role].line}`])
].join(";");
function themeCss() {
  return `svg,.t-dark{${varsOf(DARK$1)}}.t-light{${varsOf(LIGHT$1)}}@media (prefers-color-scheme: light){.t-auto{${varsOf(LIGHT$1)}}}`;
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
function line$1(spec) {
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
const SUB_LINE_H = 20;
const LEAD = { size: 16, weight: 600 };
const SUB = { size: 13 };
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
  const above = spec.isFirst ? "" : line$1({ x1: DOT_X, y1: 0, x2: DOT_X, y2: DOT_Y - DOT_CLEAR, ink: "line" });
  const below = spec.isLast ? "" : line$1({ x1: DOT_X, y1: DOT_Y + DOT_CLEAR, x2: DOT_X, y2: RAIL_H, ink: "line" });
  return above + below;
}
function railSvg(frame, spec) {
  return drawing({ ...frame, width: RAIL_W }, { height: RAIL_H, body: railOf(spec) + dotOf(spec), alt: spec.meta.isUndone === true ? words().undone : "" });
}
const META = { size: 12, isMono: true };
const STAT_LINE_Y = 17;
const STAT_NOTE_Y = 37;
const STAT_BAR_W = 60;
const STAT_GAP = 12;
const FILE_X = 34;
const FILE_ROW_H = 24;
const FILE_ROW_TALL = 38;
const FILE_NAME = { size: 13 };
const FILE_DIR = { size: 12 };
const TAG = { size: 12 };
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
  return { svg: text({ size: 12.5, x: FILE_X, y: y + 15, text: said, ink: "lo" }), height: MORE_H, text: said };
}
function diffstatSvg(frame, pending, isListed = false) {
  const total = pending.added + pending.removed;
  const sumFont = { size: 13, isMono: true };
  const summary = runs({ x: 0, y: STAT_LINE_Y, size: sumFont.size, parts: [{ text: `+${pending.added}`, ink: "moss", weight: 650, isMono: true }, { text: ` −${pending.removed}`, ink: "flare", weight: 650, isMono: true }] });
  const sumW = measure(`+${pending.added} −${pending.removed}`, sumFont) + STAT_GAP;
  const blocks = bar({ x: sumW, y: STAT_LINE_Y - 8, width: STAT_BAR_W, height: 6, total: Math.max(1, total), parts: [{ value: pending.added, ink: "moss" }, { value: pending.removed, ink: "flare" }] });
  const parts = [words().linesChanged, pending.remove > 0 ? words().toDelete(pending.remove) : ""].filter((part) => part !== "").join(" · ");
  const noteX = sumW + STAT_BAR_W + STAT_GAP;
  const isNoteBeside = noteX + measure(parts, { size: 12.5 }) <= frame.width;
  const note = text({ size: 12.5, x: isNoteBeside ? noteX : 0, y: isNoteBeside ? STAT_LINE_Y : STAT_NOTE_Y, text: parts, ink: "lo" });
  const statH = (isNoteBeside ? STAT_LINE_Y : STAT_NOTE_Y) + 13;
  const drawn = isListed ? [] : pending.files;
  const isTall = drawn.some((file) => !fileFits(frame, file));
  const rowH = isTall ? FILE_ROW_TALL : FILE_ROW_H;
  const files = drawn.map((file, index) => fileRow(frame, file, { y: statH + index * rowH, isTall }));
  const more = moreOf(pending, statH + drawn.length * rowH);
  const height = statH + drawn.length * rowH + more.height;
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
  return [pending.commits > 0 ? said.commitsKept(pending.commits) : "", pending.isIndexMoved ? said.indexBack : "", said.ignoredKept, pending.big ? said.bigLeft(pending.big) : ""].filter((note) => note !== "");
}
const emptyText = () => `${words().emptyLead}. ${words().emptyRest}`;
function targetOf$1(turn, label, max = LABEL_MAX) {
  if (turn !== null && turn !== undefined)
    return words().turn(turn);
  const name = turnName(label, lang());
  return isTurnName(name) ? clip(name, max) : `"${clip(name, max)}"`;
}
const QUESTION_LABEL_MAX = 40;
const questionOf = (pending) => words().question(targetOf$1(pending.turn, pending.entry.label, QUESTION_LABEL_MAX));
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
const undoPaths = (pending) => pending?.root === undefined ? [] : pending.files.map((file) => `${pending.root}/${file.path}`);
function undoFiles(ui, pending, opts) {
  const { files } = opts;
  if (!files || !opts.look.isRich || pending.root === undefined)
    return null;
  const said = words();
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
  const frame = { width: svgWidth(opts.look.columns, { ...WIDTH, reserve: CARD_RESERVE }), mode: opts.look.theme.mode };
  const said = words();
  const head = headSvg(frame, { label: said.undo, meta: said.undoMeta, lead: questionOf(pending), rest: changedText(pending) });
  const confirm = confirmOf();
  const listed = undoFiles(ui, pending, opts);
  return cardColumn(ui, { borderStyle: "single", borderColor: boxColor("amber"), paddingX: 2, paddingY: 1, rowGap: 1 }, [
    picture(ui, head, "cp-card-head"),
    picture(ui, diffstatSvg(frame, pending, listed !== null), "cp-card-stat"),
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
  if (!opts.look.isRich)
    return textPane(ui, view, opts);
  const frame = { width: svgWidth(opts.look.columns, WIDTH), mode: opts.look.theme.mode };
  const count = view.entries.length;
  const said = words();
  const turns = view.entries.filter((entry) => titleOf(entry, opts.meta).title !== said.beforeUndo).length;
  const lead = count === 0 ? { lead: said.emptyLead, rest: said.emptyRest, joiner: ". " } : { lead: said.turnsSaved(turns), rest: "" };
  const meta = turns === count ? "" : said.hubDetail(count);
  const head = headSvg(frame, { label: said.title, meta, ...lead });
  const hasCards = opts.files !== undefined && view.pending !== null && view.pending.files.length > 0;
  return cardColumn(ui, { rowGap: 1, paddingBottom: hasCards ? CARD_ROOM : 0 }, [
    picture(ui, head, "cp-head", { shows: { lead, turns, count, frame } }),
    statusRow(ui, view, opts.actions),
    view.pending !== null && confirmCard(ui, view.pending, opts),
    view.pending === null && count > 0 && timeline(ui, view, opts)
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
const targetOf = (words, sign) => (words[sign - 1]?.text ?? "").replace(/^(?:\[[^\]]*\])+/, "");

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
function nameOf(typed) {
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
    const name = found === null ? null : nameOf(found[1] ?? "");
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
const VARIABLE = /^\$(?:env:)?\w+$/i;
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
function textOf(word) {
  if (word.isKnown)
    return word.text;
  if (/^\$null$/i.test(word.text))
    return "/dev/null";
  return word.groups.length > 0 || !word.isQuoted && MEMBER.test(word.text) ? UNKNOWN : variables(word.text);
}
const said = (word) => bashWord(textOf(word));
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
  const name = first.isKnown ? baseName$1(first.text.replace(/\\/g, "/")).replace(/\.(?:exe|cmd|bat)$/i, "").toLowerCase() : textOf(first);
  const inner = innerLine(name, rest.map((word) => word.text));
  if (inner !== null)
    return inner === "" ? "echo" : `( ${inner}
)`;
  const isShell = /^(?:ba|z|da|k)?sh$/.test(name);
  return line(bashWord(name), ...rest.map((word) => bashWord(textOf(word), isShell)));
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
  const target = targetOf(command.words, sign);
  const value = command.words.slice(sign + 1);
  const only = value[0];
  if (!VARIABLE.test(target))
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
const METHOD = /(?:\.|::)\w+\s*\(|(?:%|\bforeach-object)\s+[a-z]/i;
const callsMethod = (tool, command) => tool === "PowerShell" && METHOD.test(command);

const SHELL_TOOL = /^(?:Bash|PowerShell)$/;
const isShellTool = (tool) => typeof tool === "string" && SHELL_TOOL.test(tool);

const WRITE_TOOLS = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);
const PROMPT_LABEL_MAX = 100;
const turn = { isArmed: false, label: "", pending: null, number: 0, saved: null, files: new Set, tools: new Set };
function armTurn(text) {
  Object.assign(turn, { isArmed: true, label: clip(turnName(text, lang()).split(`
`)[0]?.trim() || words().promptFallback, PROMPT_LABEL_MAX), saved: null });
  turn.number += 1;
  turn.files.clear();
  turn.tools.clear();
}
const CLEANS_GIT = /\bgit\b[^\n;|&]*\b(?:gc|prune|repack|maintenance)\b/;
async function untilSafe(e) {
  const isCleaning = CLEANS_GIT.test(String(e.command ?? ""));
  await (isCleaning ? turn.saved : turn.pending);
}
const isFileTool = (tool) => WRITE_TOOLS.has(tool);
function isWrite(e) {
  const call = e;
  const path = call.file_path ?? call.notebook_path;
  if (isFileTool(String(call.tool))) {
    if (typeof path === "string")
      turn.files.add(path);
    return true;
  }
  const command = String(call.command ?? "");
  return isShellTool(call.tool) && (callsMethod(call.tool, command) || !isReadOnly(readableLine(call.tool, command)));
}

const META_KEY = "checkpoint.meta";
const GIT_TIMEOUT_MS = 60000;
const BIG_NAMED = 3;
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
const chat = { cwd: null };
async function noteFolder($) {
  chat.cwd = await $.session.cwd().catch(() => chat.cwd);
}
const roots = new Map;
async function rootOf($, cwd) {
  if (!roots.has(cwd)) {
    const bin = await gitOf($, cwd);
    const found = bin === null ? null : await runnerOf($)([bin, "rev-parse", "--show-toplevel"], { cwd }).catch(() => null);
    roots.set(cwd, found?.exitCode === 0 ? found.stdout.trim().split(`
`)[0] ?? null : null);
  }
  return roots.get(cwd) ?? null;
}
async function isHelperAway($, e) {
  const mine = chat.cwd;
  if (e.agentId === undefined || mine === null)
    return false;
  const theirs = await $.session.cwd();
  if (theirs === mine)
    return false;
  const [myRoot, theirRoot] = [await rootOf($, mine), await rootOf($, theirs)];
  if (theirRoot === null)
    return !isInside(theirs, myRoot ?? mine);
  return theirRoot !== myRoot;
}
const homeOf = ($) => homeFrom((name) => name === "HOME" ? $.env.get("HOME") : $.env.get("USERPROFILE"));
function diskFor($, root) {
  if (!isWindowsPath(root))
    return;
  return plainDisk({
    copy: (from, to) => $.fs.copy(from, to),
    remove: (path) => $.fs.remove(path),
    write: (path, text) => $.fs.write(path, text),
    read: (path) => $.fs.read(path),
    stat: (path) => $.fs.stat(path),
    list: (path) => $.fs.list(path),
    run: runnerOf($),
    now: () => $.clock.now(),
    sleep: (ms) => $.clock.sleep(ms)
  }, slashed(root));
}
async function gitOf($, cwd) {
  tools.git ??= await gitBinary(runnerOf($), cwd);
  return tools.git;
}
async function repoOf($, isProbeOnly = false) {
  const cwd = chat.cwd ?? await $.session.cwd();
  let repo = repos.get(cwd) ?? null;
  if (repo === null) {
    const home = await homeOf($);
    const bin = await gitOf($, cwd);
    if (bin === null)
      return null;
    repo = await locate(runnerOf($), { cwd, home, bin, isProbeOnly, diskAt: (root) => diskFor($, root) });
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
  const writtenAt = async () => (await $.state.get(HUB)).value?.at;
  try {
    const before = await writtenAt();
    const repo = await repoOf($, true);
    const entries = repo === null ? [] : await list$1(runnerOf($), repo);
    if (await writtenAt() === before)
      await writeHub($, entries);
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
const told = { isFailed: false };
function reportFailed($, error) {
  $.ui.log(`checkpoint: snapshot failed (${error instanceof Error ? error.message : "unknown"})`, { to: "debug" });
  if (!told.isFailed)
    $.ui.toast(words().notSaved);
  told.isFailed = true;
  return null;
}
async function store($) {
  const repo = await repoOf($);
  if (repo === null) {
    $.ui.log("checkpoint: no working git, or folder too broad for a shadow copy; skipped", { to: "debug" });
    return null;
  }
  const ref = await refName($);
  return { repo, ref, stored: await storeTree(runnerOf($), repo) };
}
async function nameAndShow($, kept, spec) {
  const { repo, ref, stored } = kept;
  const { big } = stored;
  await pointAt(runnerOf($), repo, { ref, label: spec.label, stored });
  const full = `${repo.scope}${ref}`;
  const left = big.length === 0 ? {} : { big: { count: big.length, names: big.slice(0, BIG_NAMED), mb: limits.fileMb } };
  try {
    const entries = await prune(runnerOf($), repo, PRUNE_SLACK);
    await saveMeta($, (meta) => ({ ...keepListed(meta, entries), [full]: { turn: spec.number, ...left } }));
    await setView($, { entries });
    await writeHub($, entries);
  } catch (error) {
    $.ui.log(`checkpoint: the point is saved, its list is not (${error instanceof Error ? error.message : "unknown"})`, { to: "debug" });
  }
  return full;
}
function take($, spec) {
  const kept = store($).catch((error) => reportFailed($, error));
  return {
    stored: kept.then(() => {
      return;
    }),
    saved: kept.then((point) => point === null ? null : nameAndShow($, point, spec)).catch((error) => reportFailed($, error))
  };
}

async function planned($, repo, entry) {
  const run = runnerOf($);
  const changes = await plan(run, repo, entry.commit);
  const taken = await takenWith(run, repo, entry.commit);
  const isIndexMoved = taken.index !== null && taken.index !== changes.index;
  if (changes.restore.length + changes.remove.length === 0 && !isIndexMoved)
    return { changes, index: taken.index, pending: null };
  const stats = await numstat(run, repo, { tree: changes.tree, commit: entry.commit });
  const own = (await read($, metaAtom))[entry.ref];
  const turnOf = own?.turn ?? null;
  const commits = await madeSince(run, repo, taken.head ?? null);
  const pending = pendingOf(entry, { changes, stats, turn: turnOf, commits, isIndexMoved });
  return { changes, index: taken.index, pending: { ...pending, root: repo.root, ...own?.big === undefined ? {} : { big: own.big } } };
}
const isSamePlan = (a, b) => JSON.stringify([a.restore, a.remove, a.added, a.removed, a.isIndexMoved, a.files]) === JSON.stringify([b.restore, b.remove, b.added, b.removed, b.isIndexMoved, b.files]);
async function ask($, entry) {
  if ((await read($, viewAtom)).isBusy)
    return;
  await setView($, { isBusy: true, pending: null, status: { text: words().checking, tone: "busy" } });
  let change = { status: failed() };
  try {
    await turn.saved;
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
  const { commit } = await snapshot(run, repo, { ref: safety, label });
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
  return { status: { text: words().restored(total, targetOf$1(number, entry.label)), tone: "success", redo } };
}
async function confirm($) {
  const view = await read($, viewAtom);
  if (view.isBusy || view.pending === null)
    return;
  await setView($, { isBusy: true, status: { text: words().undoing, tone: "busy" } });
  let change = { status: failed() };
  try {
    await turn.saved;
    change = await restore($, view.pending);
  } catch (error) {
    $.ui.log(`checkpoint: undo failed (${error instanceof Error ? error.message : "unknown"})`, { to: "debug" });
  }
  await setView($, { isBusy: false, pending: null, ...change });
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

const PEEKS = { plugin: "checkpoint", key: "peeks" };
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
    words: { gone: (path) => pick$1({ en: `${path} is no longer there`, tr: `${path} artık yok` }), failed: (path) => pick$1({ en: `Could not open ${path}`, tr: `${path} açılamadı` }) }
  };
}
async function undoCards($, paths) {
  const [saved, preview, now, cwd] = await Promise.all([$.state.get(PEEKS), $.env.get("MODZ_PREVIEW"), $.clock.now(), readSessionCwd($)]);
  const isCardless = isPreviewOff(preview);
  if (!isCardless)
    glue.want(ioOf($), paths, now);
  const editor = glue.editor();
  return { peeks: saved.value ?? {}, isCardless, cwd, ...editor ? { editor } : {} };
}
const openUndoFile = ($, path) => glue.open(ioOf($), path);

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
    await turn.saved;
    const repo = await repoOf($);
    const entries = repo === null ? [] : await list$1(runnerOf($), repo);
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
function settingsOf(options) {
  const days = Number(options?.keepDays);
  const mb = Number(options?.maxFileMb);
  return { keepDays: Number.isFinite(days) && days >= 1 ? Math.round(days) : 0, fileMb: Number.isFinite(mb) && mb > 0 ? mb : DEFAULT_FILE_MB };
}
async function retireOld($, days) {
  if (days === 0)
    return;
  const home = await homeOf($);
  const bin = await gitOf($, home || await $.session.cwd());
  if (bin === null)
    return;
  const repo = await repoOf($, true);
  const at = { bin, home, repoRoot: repo === null || repo.isShadow ? null : repo.root };
  const log = (text) => $.ui.log(text, { to: "debug" });
  const done = await retire(runnerOf($), at, { days, now: await $.clock.now(), session: await $.session.id(), log });
  if (done.points > 0)
    $.ui.log(words().retired({ ...done, days }));
}
function hookCommands(on, settings) {
  on("session.start", async ($, e, next) => {
    const language = await $.env.get("MODZ_LANG").catch(() => {
      return;
    });
    setLang$1(language);
    setLang(language);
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
    await noteFolder($);
    greetHub($);
    const home = await homeOf($);
    retireOld($, settings.keepDays).catch((cause) => $.ui.log(`checkpoint: old chats' points could not be dropped (${String(cause)})`, { to: "debug" }));
    dropStale$1(runnerOf($), home, diskFor($, home)).catch((cause) => $.ui.log(`checkpoint: old stores could not be dropped (${String(cause)})`, { to: "debug" }));
    return done;
  });
  on("command.run", { command: TOGGLE }, async ($, e) => (await toggle($, e.args.trim().toLowerCase()), {}));
  on("command.run", { command: PANE }, async ($) => (await askForPage($), {}));
}
async function beginPoint($) {
  if (!turn.isArmed || !await read($, enabledAtom) || !turn.isArmed)
    return;
  turn.isArmed = false;
  const { stored, saved } = take($, { label: turn.label, number: turn.number });
  Object.assign(turn, { pending: stored, saved });
}
function hookTurns(on) {
  on("prompt.submit", async ($, e, next) => (armTurn(e.text), await noteFolder($), next(e))).catch(($, e, next) => next(e));
  on("tool.call", async ($, e, next) => {
    const glyph = glyphOf$1(String(e.tool));
    if (glyph !== undefined)
      turn.tools.add(glyph);
    if (await isHelperAway($, e))
      return next(e);
    if (e.agentId === undefined)
      await noteFolder($);
    if (!isWrite(e))
      return next(e);
    await beginPoint($);
    await untilSafe(e);
    return next(e);
  }).catch(($, e, next) => next(e));
  on("turn.step", async function* ($, e, next) {
    if (e.agentId !== undefined || !turn.isArmed)
      return yield* next(e);
    const stream = next(e);
    for await (const chunk of stream) {
      if (chunk.kind === "tool" && isFileTool(chunk.name))
        noteFolder($).then(() => beginPoint($)).catch(() => {
          return;
        });
      yield chunk;
    }
    return await stream.result;
  }).catch(async function* (_$, e, next) {
    return yield* next(e);
  });
  on("turn.complete", async ($, e, next) => {
    const { saved } = turn;
    const done = { files: turn.files.size, tools: sortGlyphs(turn.tools) };
    if (e.agentId === undefined)
      await noteFolder($);
    const ref = e.agentId === undefined ? await saved : null;
    if (ref !== null) {
      await saveMeta($, (meta) => ({ ...meta, [ref]: { ...meta[ref], ...done } })).catch(() => $.ui.log("checkpoint: could not keep turn notes", { to: "debug" }));
    }
    return next(e);
  });
}
const register = (on, options) => {
  const settings = settingsOf(options);
  limits.fileMb = settings.fileMb;
  learnAddedFolders(on);
  hookCommands(on, settings);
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
    const cards = look.isRich ? await undoCards($, undoPaths(view.pending)) : null;
    const files = cards ? { ...cards, now, open: (path) => void openUndoFile($, path) } : undefined;
    const tree = paneTree(ui, view, { now, meta, look, actions, isHomed: isHubOn, ...files ? { files } : {} });
    return pinned(e, withHome(ui, tree, { onHome: isHubOn ? goHome : null, title: words().title }));
  });
};

export { register, settingsOf };

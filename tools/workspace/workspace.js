#!/usr/bin/env node
/**
 * Keeps the CollabSkool workspace identical on several computers (office <-> home).
 *
 *   node AdminPanel/tools/workspace/workspace.js status          what is not yet saved / synced
 *   node AdminPanel/tools/workspace/workspace.js save [-m "msg"] encrypt secrets + commit + push both repos
 *   node AdminPanel/tools/workspace/workspace.js load            clone/pull both repos + decrypt secrets
 *   node AdminPanel/tools/workspace/workspace.js pack | unpack   only the secrets bundle
 *   node AdminPanel/tools/workspace/workspace.js verify          compare the bundle with files on disk
 *
 * Code travels through git. Files git ignores on purpose (.env, service-account keys, .env.local ...)
 * travel in ONE encrypted file (AES-256-GCM, key from your passphrase via scrypt) committed in AdminPanel.
 * The passphrase is never stored: type it when asked, or set WORKSPACE_SECRET_PASSPHRASE.
 * Also carries Claude Code's project memory so the AI assistant has the same context on every computer.
 * No npm dependencies: needs only Node.js and git.
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const zlib = require("zlib");
const crypto = require("crypto");
const readline = require("readline");
const { spawnSync } = require("child_process");

const args = process.argv.slice(2);
const cmd = args[0] || "help";
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

const ROOT = path.resolve(opt("--root") || path.join(__dirname, "..", "..", ".."));
const CONFIG = JSON.parse(fs.readFileSync(path.join(__dirname, "workspace.config.json"), "utf-8"));
const BUNDLE = path.join(ROOT, CONFIG.bundle);
const SKIP = CONFIG.skip.map((p) => new RegExp(p));
const MEMORY_PREFIX = "@claude-memory/";

const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");
const log = (...m) => console.log(...m);
const die = (m) => {
  console.error(`\n✖ ${m}`);
  process.exit(1);
};

function git(dir, gitArgs, { allowFail = false } = {}) {
  const r = spawnSync("git", gitArgs, { cwd: dir, encoding: "utf-8", maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0 && !allowFail) {
    die(`git ${gitArgs.join(" ")} failed in ${rel(dir) || "."}\n${(r.stderr || r.stdout || "").trim()}`);
  }
  return (r.stdout || "").trim();
}

/** Claude Code keeps per-project memory in ~/.claude/projects/<workspace path with non-alphanumerics as "-">/memory */
function claudeMemoryDir() {
  const p = ROOT.replace(/^([A-Za-z]):/, (_, d) => `${d.toLowerCase()}:`);
  return path.join(os.homedir(), ".claude", "projects", p.replace(/[^a-zA-Z0-9]/g, "-"), "memory");
}

/** Every file git ignores in each repo, minus regenerable ones (build output, dependencies, machine-specific). */
function collectSecretFiles() {
  const bundled = [];
  const skipped = [];
  for (const repo of CONFIG.repos) {
    const dir = path.join(ROOT, repo.dir);
    if (!fs.existsSync(path.join(dir, ".git"))) continue;
    // --directory collapses fully ignored folders (node_modules/, .next/ ...) into one entry
    const out = git(dir, ["ls-files", "--others", "--ignored", "--exclude-standard", "--directory", "-z"]);
    const visit = (r) => {
      if (rel(BUNDLE) === r) return;
      if (SKIP.some((re) => re.test(r))) return void skipped.push(r);
      const abs = path.join(ROOT, r);
      const stat = fs.statSync(abs, { throwIfNoEntry: false });
      if (!stat) return;
      if (stat.isDirectory()) {
        for (const child of fs.readdirSync(abs)) visit(`${r.replace(/\/$/, "")}/${child}${fs.statSync(path.join(abs, child)).isDirectory() ? "/" : ""}`);
      } else if (stat.size > CONFIG.maxFileMB * 1024 * 1024) skipped.push(`${r} (bigger than ${CONFIG.maxFileMB} MB)`);
      else bundled.push(r);
    };
    out.split("\0").filter(Boolean).forEach((f) => visit(`${repo.dir}/${f}`));
  }
  const mem = claudeMemoryDir();
  if (fs.existsSync(mem)) {
    for (const f of fs.readdirSync(mem)) {
      if (fs.statSync(path.join(mem, f)).isFile()) bundled.push(MEMORY_PREFIX + f);
    }
  }
  return { bundled, skipped };
}

const resolveTarget = (r) =>
  r.startsWith(MEMORY_PREFIX) ? path.join(claudeMemoryDir(), r.slice(MEMORY_PREFIX.length)) : path.join(ROOT, r);

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s.includes(question)) rl.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function getPassphrase(confirm) {
  if (process.env.WORKSPACE_SECRET_PASSPHRASE) return process.env.WORKSPACE_SECRET_PASSPHRASE;
  if (!process.stdin.isTTY) die("No terminal to ask the passphrase: set WORKSPACE_SECRET_PASSPHRASE");
  const p = await askHidden("Secrets passphrase: ");
  if (p.length < 10) die("Passphrase must be at least 10 characters");
  if (confirm && !fs.existsSync(BUNDLE)) {
    const again = await askHidden("Repeat passphrase (first time): ");
    if (again !== p) die("Passphrases do not match");
  }
  return p;
}

const KDF = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function encrypt(plain, passphrase) {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(passphrase, salt, 32, KDF);
  const c = crypto.createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([c.update(plain), c.final()]);
  return JSON.stringify(
    {
      format: "collabskool-workspace-secrets",
      v: 1,
      kdf: { name: "scrypt", N: KDF.N, r: KDF.r, p: KDF.p },
      salt: salt.toString("base64"),
      iv: iv.toString("base64"),
      tag: c.getAuthTag().toString("base64"),
      data: data.toString("base64"),
    },
    null,
    1
  );
}

function decrypt(text, passphrase) {
  const b = JSON.parse(text);
  const key = crypto.scryptSync(passphrase, Buffer.from(b.salt, "base64"), 32, {
    N: b.kdf.N,
    r: b.kdf.r,
    p: b.kdf.p,
    maxmem: KDF.maxmem,
  });
  const d = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(b.iv, "base64"));
  d.setAuthTag(Buffer.from(b.tag, "base64"));
  try {
    return Buffer.concat([d.update(Buffer.from(b.data, "base64")), d.final()]);
  } catch {
    die("Wrong passphrase (or the bundle is damaged)");
  }
}

async function readBundle() {
  if (!fs.existsSync(BUNDLE)) die(`No secrets bundle at ${rel(BUNDLE)} — run "save" (or "pack") on the computer that has the files`);
  const pass = await getPassphrase(false);
  return JSON.parse(zlib.gunzipSync(decrypt(fs.readFileSync(BUNDLE, "utf-8"), pass)).toString("utf-8"));
}

async function pack() {
  const { bundled } = collectSecretFiles();
  const pass = await getPassphrase(true);
  if (fs.existsSync(BUNDLE)) {
    // Same passphrase as before, otherwise the other computer could not open it
    decrypt(fs.readFileSync(BUNDLE, "utf-8"), pass);
  }
  const files = bundled.map((r) => ({ path: r, b64: fs.readFileSync(resolveTarget(r)).toString("base64") }));
  const payload = { createdAt: new Date().toISOString(), host: os.hostname(), files };
  fs.mkdirSync(path.dirname(BUNDLE), { recursive: true });
  fs.writeFileSync(BUNDLE, encrypt(zlib.gzipSync(Buffer.from(JSON.stringify(payload))), pass));
  log(`🔐 ${files.length} secret/ignored files encrypted -> ${rel(BUNDLE)}`);
  files.forEach((f) => log(`   • ${f.path}`));
}

async function unpack() {
  const payload = await readBundle();
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  let written = 0;
  let same = 0;
  for (const f of payload.files) {
    const target = resolveTarget(f.path);
    const content = Buffer.from(f.b64, "base64");
    if (fs.existsSync(target)) {
      const current = fs.readFileSync(target);
      if (current.equals(content)) {
        same++;
        continue;
      }
      fs.copyFileSync(target, `${target}.before-sync-${stamp}`);
      log(`   ↺ ${f.path} changed here too — old copy kept as *.before-sync-${stamp}`);
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
    written++;
    log(`   ✓ ${f.path}`);
  }
  log(`🔓 Restored ${written} files, ${same} already identical (bundle from ${payload.host}, ${payload.createdAt})`);
}

async function verify() {
  const payload = await readBundle();
  const inBundle = new Set(payload.files.map((f) => f.path));
  let diff = 0;
  for (const f of payload.files) {
    const t = resolveTarget(f.path);
    const state = !fs.existsSync(t) ? "missing here" : fs.readFileSync(t).equals(Buffer.from(f.b64, "base64")) ? null : "different";
    if (state) {
      diff++;
      log(`   ≠ ${f.path}: ${state}`);
    }
  }
  for (const r of collectSecretFiles().bundled) {
    if (!inBundle.has(r)) {
      diff++;
      log(`   + ${r}: not in bundle yet`);
    }
  }
  log(diff ? `⚠ ${diff} difference(s) — run "save" here, or "load" to take the bundle` : `✅ Bundle matches all ${inBundle.size} files on this computer`);
}

function repoState(repo) {
  const dir = path.join(ROOT, repo.dir);
  if (!fs.existsSync(path.join(dir, ".git"))) return { dir, missing: true };
  const branch = git(dir, ["branch", "--show-current"]);
  const changes = git(dir, ["status", "--porcelain"]).split("\n").filter(Boolean);
  const upstream = git(dir, ["rev-parse", "--abbrev-ref", "@{u}"], { allowFail: true });
  const ahead = upstream ? Number(git(dir, ["rev-list", "--count", "@{u}..HEAD"], { allowFail: true }) || 0) : null;
  return { dir, branch, changes, upstream, ahead };
}

async function status() {
  for (const repo of CONFIG.repos) {
    const s = repoState(repo);
    if (s.missing) {
      log(`📁 ${repo.dir}: not cloned here ("load" clones it)`);
      continue;
    }
    const push = s.upstream ? (s.ahead ? `${s.ahead} commit(s) not pushed` : "pushed") : "branch never pushed";
    log(`📁 ${repo.dir} [${s.branch}]: ${s.changes.length} uncommitted change(s), ${push}`);
    s.changes.slice(0, 15).forEach((c) => log(`     ${c}`));
  }
  const { bundled, skipped } = collectSecretFiles();
  const newest = Math.max(0, ...bundled.map((r) => fs.statSync(resolveTarget(r)).mtimeMs));
  const bundleTime = fs.existsSync(BUNDLE) ? fs.statSync(BUNDLE).mtimeMs : 0;
  log(`🔐 Secret/ignored files carried in the bundle (${bundled.length}):`);
  bundled.forEach((r) => log(`     • ${r}`));
  log(
    !bundleTime
      ? '   ⚠ No bundle yet — run "save"'
      : newest > bundleTime
        ? '   ⚠ Some of these changed after the last bundle — run "save"'
        : "   ✓ Bundle is newer than all of them"
  );
  log(`⏭  Not carried, recreated automatically (${skipped.length}) — see skipReasons in workspace.config.json`);
  const groups = {};
  skipped.forEach((r) => {
    const g = r.split("/").slice(0, 3).join("/");
    groups[g] = (groups[g] || 0) + 1;
  });
  Object.entries(groups).slice(0, 20).forEach(([g, n]) => log(`     - ${g}${n > 1 ? ` (${n} files)` : ""}`));
}

async function save() {
  await pack();
  const msg = opt("-m") || `Workspace sync from ${os.hostname()} ${new Date().toISOString().slice(0, 16).replace("T", " ")}`;
  for (const repo of CONFIG.repos) {
    const s = repoState(repo);
    if (s.missing) continue;
    if (s.changes.length || repo.dir === CONFIG.bundle.split("/")[0]) {
      git(s.dir, ["add", "-A"]);
      const staged = git(s.dir, ["diff", "--cached", "--name-only"]);
      if (staged) {
        git(s.dir, ["commit", "-m", msg]);
        log(`📝 ${repo.dir}: committed ${staged.split("\n").length} file(s)`);
      }
    }
    git(s.dir, ["push", "-u", "origin", s.branch]);
    log(`⬆  ${repo.dir}: pushed ${s.branch}`);
  }
  log('\n✅ Saved. On the other computer run:  node AdminPanel/tools/workspace/workspace.js load');
}

async function load() {
  for (const repo of CONFIG.repos) {
    const dir = path.join(ROOT, repo.dir);
    if (!fs.existsSync(path.join(dir, ".git"))) {
      log(`⬇  Cloning ${repo.dir}...`);
      git(ROOT, ["clone", repo.url, repo.dir]);
    }
  }
  const wantBranch = opt("--branch");
  for (const repo of CONFIG.repos) {
    const s = repoState(repo);
    if (s.changes.length) {
      die(`${repo.dir} has ${s.changes.length} uncommitted change(s) on this computer. Run "save" here first (or discard them), then "load".`);
    }
    git(s.dir, ["fetch", "--all", "--prune"]);
    if (wantBranch && wantBranch !== s.branch) git(s.dir, ["checkout", wantBranch]);
    const branch = git(s.dir, ["branch", "--show-current"]);
    const hasRemote = git(s.dir, ["ls-remote", "--heads", "origin", branch]);
    if (hasRemote) {
      git(s.dir, ["pull", "--ff-only", "origin", branch]);
      log(`⬇  ${repo.dir}: up to date with origin/${branch}`);
    } else log(`   ${repo.dir}: branch ${branch} is not on GitHub yet`);
  }
  await unpack();
  log(`
Next (only when dependencies changed or on a fresh computer):
  cd AdminPanel/backend; npm install
  cd AdminPanel/admin;   npm install
  cd collabskool-app;    flutter pub get`);
}

const commands = { status, save, load, pack, unpack, verify };
if (!commands[cmd]) {
  log(fs.readFileSync(__filename, "utf-8").split("*/")[0].replace(/^#!.*\n\/\*\*?/, "").replace(/^ \* ?/gm, ""));
  process.exit(cmd === "help" ? 0 : 1);
}
commands[cmd]().catch((e) => die(e?.stack || e));

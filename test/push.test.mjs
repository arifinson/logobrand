import { test as baseTest } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const HAS_GIT = spawnSync("git", ["--version"]).status === 0;
const test = (name, fn) => baseTest(name, { skip: HAS_GIT ? false : "git is not installed" }, fn);
const script = fileURLToPath(new URL("../scripts/push.mjs", import.meta.url));
// An empty config file, so the tests ignore your own git settings.
// (The null device does not work as a git config path on Windows.)
const EMPTY_CONFIG = join(mkdtempSync(join(tmpdir(), "lb-gitcfg-")), "gitconfig");
writeFileSync(EMPTY_CONFIG, "");
const ENV = {
  ...process.env,
  GIT_AUTHOR_NAME: "Test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "Test",
  GIT_COMMITTER_EMAIL: "test@example.com",
  GITHUB_TOKEN: "",
  GH_TOKEN: "",
  GIT_CONFIG_GLOBAL: EMPTY_CONFIG,
  GIT_CONFIG_SYSTEM: EMPTY_CONFIG,
  GIT_TERMINAL_PROMPT: "0",
};
const sh = (cwd, cmd, args) => spawnSync(cmd, args, { cwd, encoding: "utf8", env: ENV });
const git = (cwd, ...args) => {
  const r = sh(cwd, "git", args);
  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
const push = (dir, remote, ...extra) => spawnSync(process.execPath, [script, "--dir", dir, "--remote", remote, "--skip-tests", ...extra], { encoding: "utf8", env: ENV });

function project(version = "1.1.0", files = {}) {
  const dir = mkdtempSync(join(tmpdir(), "lb-proj-"));
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "demo", version, scripts: {} }));
  writeFileSync(join(dir, "CHANGELOG.md"), `# Changelog\n\n## ${version}\n- Something new\n\n## 1.0.0\n- First\n`);
  writeFileSync(join(dir, ".gitignore"), "node_modules/\n");
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(join(dir, name, ".."), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return dir;
}
function bareRemote() {
  const dir = mkdtempSync(join(tmpdir(), "lb-remote-"));
  git(dir, "init", "--bare", "-b", "main");
  return dir;
}
const cleanup = (...dirs) => dirs.forEach((d) => rmSync(d, { recursive: true, force: true }));

test("push: first push to an empty remote creates the branch and the tag", () => {
  const remote = bareRemote();
  const dir = project("1.1.0", { "a.txt": "a" });
  try {
    const r = push(dir, remote);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /first commit/);
    assert.equal(git(remote, "log", "--format=%s", "main"), "Release 1.1.0");
    assert.equal(git(remote, "tag"), "v1.1.0");
    assert.ok(git(remote, "ls-tree", "-r", "--name-only", "main").split("\n").includes("a.txt"));
  } finally {
    cleanup(remote, dir);
  }
});

test("push: without .git it builds on the remote history and keeps your files", () => {
  const remote = bareRemote();
  const seed = project("1.0.0", { "keep.txt": "old", "gone.txt": "x" });
  const dir = project("1.1.0", { "keep.txt": "new", "added.txt": "y" });
  try {
    assert.equal(push(seed, remote).status, 0);
    const r = push(dir, remote, "-m", "Add things");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /Started from the existing history/);
    const log = git(remote, "log", "--format=%s", "main").split("\n");
    assert.deepEqual(log, ["Add things", "Release 1.0.0"]);
    assert.equal(git(remote, "show", "main:keep.txt"), "new");
    assert.equal(git(remote, "show", "main:added.txt"), "y");
    // gone.txt is not in the working folder, so the new commit deletes it
    assert.ok(!git(remote, "ls-tree", "-r", "--name-only", "main").split("\n").includes("gone.txt"));
    assert.deepEqual(git(remote, "tag").split("\n").sort(), ["v1.0.0", "v1.1.0"]);
    assert.equal(readFileSync(join(dir, "keep.txt"), "utf8"), "new");
  } finally {
    cleanup(remote, seed, dir);
  }
});

test("push: second run with nothing new is a clean no-op", () => {
  const remote = bareRemote();
  const dir = project("1.1.0", { "a.txt": "a" });
  try {
    assert.equal(push(dir, remote).status, 0);
    const again = push(dir, remote);
    assert.equal(again.status, 0, again.stdout + again.stderr);
    assert.match(again.stdout, /Nothing to commit/);
    assert.equal(git(remote, "log", "--format=%s", "main").split("\n").length, 1);
  } finally {
    cleanup(remote, dir);
  }
});

test("push: new changes with an already released version are refused", () => {
  const remote = bareRemote();
  const dir = project("1.1.0", { "a.txt": "a" });
  try {
    assert.equal(push(dir, remote).status, 0);
    writeFileSync(join(dir, "a.txt"), "changed");
    const r = push(dir, remote);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /already exists on the remote/);
    assert.equal(git(remote, "log", "--format=%s", "main").split("\n").length, 1);
  } finally {
    cleanup(remote, dir);
  }
});

test("push: dry run changes nothing (no .git, no commit, no push)", () => {
  const remote = bareRemote();
  const dir = project("1.1.0", { "a.txt": "a" });
  try {
    const r = push(dir, remote, "--dry-run");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /DRY RUN/);
    assert.match(r.stdout, /Dry run finished/);
    assert.ok(!existsSync(join(dir, ".git")));
    assert.equal(git(remote, "branch", "--list").trim(), "");
    assert.equal(git(remote, "tag"), "");
  } finally {
    cleanup(remote, dir);
  }
});

test("push: refuses when the remote is ahead (never overwrites)", () => {
  const remote = bareRemote();
  const a = project("1.0.0", { "a.txt": "a" });
  const other = mkdtempSync(join(tmpdir(), "lb-other-"));
  try {
    assert.equal(push(a, remote).status, 0);
    git(other, "clone", remote, ".");
    writeFileSync(join(other, "b.txt"), "b");
    git(other, "add", "-A");
    git(other, "commit", "-m", "Someone else");
    git(other, "push", "origin", "main");
    writeFileSync(join(a, "CHANGELOG.md"), "# Changelog\n\n## 1.0.1\n- x\n\n## 1.0.0\n- First\n");
    writeFileSync(join(a, "package.json"), JSON.stringify({ name: "demo", version: "1.0.1", scripts: {} }));
    const r = push(a, remote);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /remote has 1 commit/);
    assert.equal(git(remote, "log", "--format=%s", "main").split("\n")[0], "Someone else");
  } finally {
    cleanup(remote, a, other);
  }
});

test("push: bad input fails before touching anything", () => {
  const remote = bareRemote();
  const dir = project("1.1.0", { "a.txt": "a" });
  const noNotes = project("1.2.0");
  writeFileSync(join(noNotes, "CHANGELOG.md"), "# Changelog\n\n## 1.1.0\n- x\n");
  try {
    for (const args of [["--branch", "bad..name"], ["--tag", "-x"], ["--bogus"], ["--release"], ["--message"], ["--remote", "ftp://x"]]) {
      const r = push(dir, remote, ...args);
      assert.equal(r.status, 1, args.join(" "));
    }
    const r = push(noNotes, remote);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /no "## 1\.2\.0" section/);
    assert.ok(!existsSync(join(dir, ".git")));
    assert.equal(git(remote, "branch", "--list").trim(), "");
  } finally {
    cleanup(remote, dir, noNotes);
  }
});

test("push: a failing test run stops the push; the token never shows in output", () => {
  const remote = bareRemote();
  const dir = project("1.1.0", { "a.txt": "a" });
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "demo", version: "1.1.0", scripts: { test: "node -e \"process.exit(1)\"" } }));
  try {
    const r = spawnSync(process.execPath, [script, "--dir", dir, "--remote", remote], { encoding: "utf8", env: { ...ENV, GITHUB_TOKEN: "ghp_SECRETSECRET123" } });
    assert.equal(r.status, 1);
    assert.doesNotMatch(r.stdout + r.stderr, /SECRETSECRET/);
    assert.equal(git(remote, "branch", "--list").trim(), "");
    assert.ok(!existsSync(join(dir, ".git")));
  } finally {
    cleanup(remote, dir);
  }
});

test("push: --help works and --no-tag skips the tag", () => {
  const help = spawnSync(process.execPath, [script, "--help"], { encoding: "utf8", env: ENV });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /--dry-run/);
  const remote = bareRemote();
  const dir = project("1.1.0", { "a.txt": "a" });
  try {
    assert.equal(push(dir, remote, "--no-tag").status, 0);
    assert.equal(git(remote, "tag"), "");
  } finally {
    cleanup(remote, dir);
  }
});
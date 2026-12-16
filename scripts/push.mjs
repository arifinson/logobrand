#!/usr/bin/env node
// Maintainer tool: test, commit, tag and push this project to GitHub.
//
//   npm run push                       commit "Release <version>", tag v<version>, push branch and tag
//   npm run push -- --dry-run          show what would happen, change nothing
//   npm run push -- --release          also create the GitHub Release (needs GITHUB_TOKEN)
//   npm run push -- --help
//
// It never force-pushes, never rewrites history and never stores your token: the token is passed
// to git for one command only. Without a local .git folder it starts from the remote history, so
// your commit lands on top of what is already on GitHub.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HELP = `logobrand push

Usage: npm run push -- [options]

  --message, -m <text>   commit message (default: "Release <version>")
  --branch <name>        branch to push (default: main)
  --remote <url>         remote URL (default: "repository.url" of package.json)
  --tag <name>           tag to create (default: v<version>)
  --no-tag               do not create or push a tag
  --release              create a GitHub Release from the CHANGELOG (needs a token)
  --token <token>        GitHub token (default: $GITHUB_TOKEN or $GH_TOKEN). Prefer the env var.
  --skip-tests           do not run "npm test" first
  --dry-run              print the steps and change nothing
  --dir <path>           project folder (default: the folder above scripts/)
  --help, -h

Token: create a fine-grained token with "Contents: read and write" for the repository
(GitHub > Settings > Developer settings). For --release the same permission is enough.`;

const fail = (message) => {
  console.error(`\nError: ${message}`);
  process.exit(1);
};

function parseArgs(argv) {
  const o = { branch: "main", tag: undefined, noTag: false, release: false, skipTests: false, dryRun: false, message: "", remote: "", token: "", dir: "" };
  const need = (i, flag) => (argv[i + 1] === undefined || argv[i + 1].startsWith("--") ? fail(`${flag} needs a value.`) : argv[i + 1]);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") {
      console.log(HELP);
      process.exit(0);
    } else if (a === "--message" || a === "-m") o.message = need(i++, a);
    else if (a === "--branch") o.branch = need(i++, a);
    else if (a === "--remote") o.remote = need(i++, a);
    else if (a === "--tag") o.tag = need(i++, a);
    else if (a === "--token") o.token = need(i++, a);
    else if (a === "--dir") o.dir = need(i++, a);
    else if (a === "--no-tag") o.noTag = true;
    else if (a === "--release") o.release = true;
    else if (a === "--skip-tests") o.skipTests = true;
    else if (a === "--dry-run") o.dryRun = true;
    else fail(`Unknown option: ${a}\n\n${HELP}`);
  }
  return o;
}

const opts = parseArgs(process.argv.slice(2));
const root = resolve(opts.dir || resolve(dirname(fileURLToPath(import.meta.url)), ".."));
const token = opts.token || process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";

if (!/^[\w][\w./-]*$/.test(opts.branch) || opts.branch.includes("..") || opts.branch.endsWith("/") || opts.branch.endsWith(".lock")) {
  fail(`"${opts.branch}" is not a valid branch name.`);
}
if (opts.tag !== undefined && (!/^[\w][\w./-]*$/.test(opts.tag) || opts.tag.includes("..") || opts.tag.endsWith("/") || opts.tag.endsWith(".lock"))) {
  fail(`"${opts.tag}" is not a valid tag name.`);
}

const redact = (text) => (token ? String(text).split(token).join("***") : String(text));
const log = (text) => console.log(redact(text));
const step = (text) => console.log(`\n> ${redact(text)}`);

// Runs a command without a shell. Never prints the token.
function run(cmd, args, { allowFail = false, input, quiet = false, env } = {}) {
  // npm is a .cmd file on Windows, which Node only starts through a shell. The arguments are fixed strings.
  const r = spawnSync(cmd, args, { cwd: root, encoding: "utf8", input, env: { ...process.env, ...env }, maxBuffer: 1e8, shell: process.platform === "win32" && cmd.endsWith(".cmd") });
  if (r.error) fail(`Cannot run "${cmd}": ${r.error.message}`);
  if (!quiet && r.stdout && r.stdout.trim()) log(r.stdout.trimEnd());
  if (!quiet && r.stderr && r.stderr.trim()) log(r.stderr.trimEnd());
  if (r.status !== 0 && !allowFail) fail(redact(`"${cmd} ${args.join(" ")}" failed (exit code ${r.status}).`));
  return { ok: r.status === 0, out: (r.stdout || "").trim(), err: (r.stderr || "").trim() };
}
const git = (args, o) => run("git", args, o);
// Read-only git calls that run even in a dry run.
const gitRead = (args) => git(args, { allowFail: true, quiet: true });

// ---------------------------------------------------------------- checks
if (!existsSync(resolve(root, "package.json"))) fail(`No package.json in ${root}`);
const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const version = String(pkg.version || "");
if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)) fail(`package.json has no valid version ("${version}").`);
const tag = opts.tag ?? `v${version}`;

let remoteUrl = opts.remote || (pkg.repository && (typeof pkg.repository === "string" ? pkg.repository : pkg.repository.url)) || "";
remoteUrl = remoteUrl.replace(/^git\+/, "");
if (!remoteUrl) fail('No remote. Pass --remote <url> or set "repository.url" in package.json.');
if (!/^(https:\/\/|git@|ssh:\/\/|file:\/\/|\/|[A-Za-z]:[\\/])/.test(remoteUrl)) fail(`Unsupported remote URL: ${remoteUrl}`);
if (/^https:\/\/[^/]*@/.test(remoteUrl)) fail("Do not put a token in the remote URL. Use GITHUB_TOKEN instead.");

const changelog = existsSync(resolve(root, "CHANGELOG.md")) ? readFileSync(resolve(root, "CHANGELOG.md"), "utf8").replace(/\r\n/g, "\n") : "";
const escapedVersion = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const section = changelog.match(new RegExp(`^## ${escapedVersion}\\s*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m"));
if (!section) fail(`CHANGELOG.md has no "## ${version}" section. Write the release notes first.`);

if (!gitRead(["--version"]).ok) fail("git is not installed or not on PATH.");

log(`Project: ${root}\nVersion: ${version}   Branch: ${opts.branch}   Tag: ${opts.noTag ? "(none)" : tag}\nRemote:  ${remoteUrl}${opts.dryRun ? "\nMode:    DRY RUN, nothing will change" : ""}`);

const hasGit = existsSync(resolve(root, ".git"));
if (opts.release && !token) fail("--release needs a token. Set GITHUB_TOKEN (or pass --token).");
if (opts.release && opts.noTag) fail("--release needs a tag. Remove --no-tag.");
if (opts.release && !/^https:\/\/github\.com\/[^/]+\/[^/]+?(\.git)?\/?$/.test(remoteUrl)) fail("--release only works with a github.com HTTPS remote.");

// Only github.com over https gets the token, and only for the commands that talk to the remote.
const authArgs = () => {
  if (!token || !/^https:\/\/github\.com\//.test(remoteUrl)) return [];
  const basic = Buffer.from(`x-access-token:${token}`).toString("base64");
  return ["-c", `http.extraheader=AUTHORIZATION: basic ${basic}`];
};

// ---------------------------------------------------------------- tests
if (opts.skipTests) log("\nSkipping tests (--skip-tests).");
else if (pkg.scripts && pkg.scripts.test) {
  step("npm test");
  if (opts.dryRun) log("[dry run] would run the tests");
  else run(process.platform === "win32" ? "npm.cmd" : "npm", ["test", "--silent"], { quiet: false });
} else log("\nNo test script, skipping tests.");

// ---------------------------------------------------------------- repository
if (!hasGit) {
  step(`git init -b ${opts.branch}   (no .git folder yet)`);
  if (opts.dryRun) {
    log("[dry run] would init, add the remote and start from the remote history if it has any");
  } else {
    git(["init", "-b", opts.branch]);
    git(["remote", "add", "origin", remoteUrl]);
    step(`git fetch origin ${opts.branch}`);
    const fetched = git([...authArgs(), "fetch", "origin", opts.branch], { allowFail: true, quiet: true });
    if (fetched.ok) {
      // Point the branch at the remote history but keep every file as it is on disk.
      git(["reset", "--mixed", "FETCH_HEAD"], { quiet: true });
      git(["branch", "--set-upstream-to", `origin/${opts.branch}`], { allowFail: true, quiet: true });
      log("Started from the existing history on the remote. Your files are untouched.");
    } else if (/couldn't find remote ref|Couldn't find remote ref/i.test(fetched.err)) {
      log("The remote has no such branch yet: this will be the first commit.");
    } else {
      fail(redact(`Cannot read the remote (is the URL right, and do you have access?)\n${fetched.err}`));
    }
  }
} else {
  const current = gitRead(["remote", "get-url", "origin"]);
  if (!current.ok) {
    step(`git remote add origin ${remoteUrl}`);
    if (!opts.dryRun) git(["remote", "add", "origin", remoteUrl]);
  } else if (current.out !== remoteUrl && opts.remote) {
    step(`git remote set-url origin ${remoteUrl}`);
    if (!opts.dryRun) git(["remote", "set-url", "origin", remoteUrl]);
  } else if (current.out !== remoteUrl) {
    log(`\nNote: "origin" is ${current.out}, which differs from package.json. Using "origin". Pass --remote to change it.`);
    remoteUrl = current.out;
  }
  const head = gitRead(["rev-parse", "--abbrev-ref", "HEAD"]);
  if (head.ok && head.out !== opts.branch) {
    if (gitRead(["rev-parse", "--verify", "--quiet", `refs/heads/${opts.branch}`]).ok) {
      fail(`You are on "${head.out}". Switch first: git switch ${opts.branch}   (or pass --branch ${head.out})`);
    }
    if (gitRead(["rev-parse", "--verify", "--quiet", "HEAD"]).ok) fail(`You are on "${head.out}" and there is no "${opts.branch}" branch. Pass --branch ${head.out} or create it.`);
  }
  // The remote must not be ahead of us: we only push fast-forwards.
  const fetched = git([...authArgs(), "fetch", "origin", opts.branch], { allowFail: true, quiet: true });
  if (fetched.ok) {
    const ahead = gitRead(["rev-list", "--count", "HEAD..FETCH_HEAD"]);
    if (ahead.ok && Number(ahead.out) > 0) {
      fail(`The remote has ${ahead.out} commit(s) you do not have. Run: git pull --rebase origin ${opts.branch}   then try again.`);
    }
  } else if (!/couldn't find remote ref/i.test(fetched.err)) {
    fail(redact(`Cannot read the remote:\n${fetched.err}`));
  }
}

// ---------------------------------------------------------------- commit
const message = opts.message || `Release ${version}`;
step("git add -A");
if (!opts.dryRun || hasGit) {
  if (!opts.dryRun) git(["add", "-A"]);
}
const identity = gitRead(["var", "GIT_AUTHOR_IDENT"]);
const staged = opts.dryRun ? gitRead(["status", "--porcelain"]) : gitRead(["diff", "--cached", "--name-only"]);
const hasChanges = opts.dryRun && !hasGit ? true : staged.out.length > 0;

let committed = false;
if (hasChanges) {
  step(`git commit -m "${message}"`);
  if (opts.dryRun) {
    log(`[dry run] would commit:\n${hasGit ? staged.out : "(all files)"}`);
  } else {
    if (!identity.ok) fail('git does not know who you are. Run:\n  git config --global user.name "Your Name"\n  git config --global user.email "you@example.com"');
    git(["commit", "-m", message], { quiet: true });
    log(git(["log", "-1", "--stat", "--format=%h %s"], { quiet: true }).out);
    committed = true;
  }
} else {
  log("\nNothing to commit: the files are the same as the last commit.");
}

// ---------------------------------------------------------------- tag
let tagIsNew = false;
if (!opts.noTag) {
  step(`git tag ${tag}`);
  const localTag = hasGit ? gitRead(["rev-parse", "--verify", "--quiet", `refs/tags/${tag}`]) : { ok: false, out: "" };
  const remoteTag = opts.dryRun && !hasGit ? { out: "" } : gitRead([...authArgs(), "ls-remote", "--tags", "origin", `refs/tags/${tag}`]);
  if (remoteTag.out) {
    if (hasChanges) fail(`Tag ${tag} already exists on the remote, but there are new changes. Bump the version in package.json (and CHANGELOG.md) first.`);
    log(`Tag ${tag} is already on the remote. Nothing to tag.`);
  } else if (localTag.ok && !opts.dryRun) {
    const tagCommit = gitRead(["rev-list", "-n", "1", tag]).out;
    const headCommit = gitRead(["rev-parse", "HEAD"]).out;
    if (tagCommit !== headCommit) fail(`Tag ${tag} already exists locally on another commit. Bump the version, or delete it: git tag -d ${tag}`);
    log(`Tag ${tag} already exists locally on this commit.`);
    tagIsNew = true;
  } else if (opts.dryRun) {
    log(`[dry run] would create tag ${tag}`);
  } else {
    git(["tag", "-a", tag, "-m", `${pkg.name} ${version}`]);
    tagIsNew = true;
  }
}

// ---------------------------------------------------------------- push
step(`git push origin ${opts.branch}`);
if (opts.dryRun) log(`[dry run] would push ${opts.branch}${opts.noTag ? "" : ` and tag ${tag}`} to ${remoteUrl}`);
else {
  // Plain push: Git refuses anything that is not a fast-forward. No --force, ever.
  git([...authArgs(), "push", "-u", "origin", `HEAD:refs/heads/${opts.branch}`]);
  if (!opts.noTag && tagIsNew) {
    step(`git push origin ${tag}`);
    git([...authArgs(), "push", "origin", `refs/tags/${tag}`]);
  }
}

// ---------------------------------------------------------------- release
if (opts.release) {
  step(`GitHub Release ${tag}`);
  const match = remoteUrl.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/);
  if (opts.dryRun) log(`[dry run] would create the release ${tag} on ${match[1]}/${match[2]} with the CHANGELOG notes`);
  else {
    const res = await fetch(`https://api.github.com/repos/${match[1]}/${match[2]}/releases`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json", "User-Agent": "logobrand-push", "X-GitHub-Api-Version": "2022-11-28" },
      body: JSON.stringify({ tag_name: tag, name: `${pkg.name} ${version}`, body: section[1].trim(), draft: false, prerelease: version.includes("-") }),
    });
    if (res.status === 422) log("A release for this tag already exists. Skipping.");
    else if (!res.ok) fail(redact(`GitHub answered ${res.status} ${res.statusText}: ${(await res.text()).slice(0, 300)}`));
    else log(`Release created: ${(await res.json()).html_url}`);
  }
}

log(`\n${opts.dryRun ? "Dry run finished. Nothing was changed." : committed || tagIsNew ? "Done." : "Done. Nothing new to push."}`);
if (!opts.dryRun && /^https:\/\/github\.com\//.test(remoteUrl)) log(`Check it: ${remoteUrl.replace(/\.git$/, "")}`);

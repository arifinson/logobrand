import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../bin/cli.js", import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", maxBuffer: 1e7 });
const lines = (r) => r.stdout.trim().split("\n");

test("cli list: default 50, custom limit, pages, all", () => {
  assert.equal(lines(run("list")).length, 50);
  assert.equal(lines(run("list", "--100")).length, 100);
  assert.equal(lines(run("list", "--limit", "7")).length, 7);
  assert.notEqual(run("list", "--5", "--page", "2").stdout, run("list", "--5").stdout);
  assert.ok(lines(run("list", "--all")).length >= 4000);
});

test("cli search: every spelling of the query gives the same result", () => {
  const plain = run("search", "git");
  assert.match(plain.stdout, /^github\s+GitHub$/m);
  for (const args of [["--git"], ["--name", "git"], ["--nama", "git"]]) {
    assert.equal(run("search", ...args).stdout, plain.stdout);
  }
});

test("cli: bad input exits with code 1", () => {
  for (const args of [["nope"], ["list", "--0"], ["list", "--limit"], ["list", "--999999", "--page", "2"], ["search"], ["search", "zzzzqq"]]) {
    assert.equal(run(...args).status, 1, args.join(" "));
  }
});

test("cli list --source: games, indonesia, apps, any", () => {
  assert.equal(lines(run("list", "--all", "--source", "games")).length, 337);
  assert.equal(lines(run("list", "--all", "--source", "indonesia")).length, 59);
  assert.equal(lines(run("list", "--all", "--source", "apps")).length, 903);
  assert.ok(lines(run("list", "--all", "--source", "any")).length >= 5300);
  assert.match(run("list", "--all", "--source", "games").stdout, /^minecraft\s+Minecraft\s+\(games\)$/m);
  assert.equal(run("list", "--source", "nope").status, 1);
  assert.equal(run("list", "--source").status, 1);
});

test("cli search finds games and apps next to the main brands", () => {
  const r = run("search", "minecraft");
  assert.equal(r.status, 0);
  assert.match(r.stdout, /^minecraft\s+Minecraft\s+\(games\)$/m);
  assert.match(run("search", "pubg").stdout, /^pubgm\s+PUBG Mobile\s+\(games\)$/m);
  assert.match(run("search", "pubg").stdout, /^pubg\s+PUBG$/m);
  assert.match(run("search", "tokopedia").stdout, /\(indonesia\)/);
  assert.match(run("search", "Mobile Legends").stdout, /^mlbb\s/m);
  const json = JSON.parse(run("search", "minecraft", "--json").stdout);
  assert.ok(json.some((e) => e.key === "minecraft" && e.source === "games" && e.group === "sandbox"));
});

test("cli info shows source, link and the import line", () => {
  const games = run("info", "minecraft");
  assert.equal(games.status, 0);
  assert.match(games.stdout, /import \{ minecraft \} from "logobrand\/games"/);
  assert.match(games.stdout, /https:\/\/minecraft\.net/);
  const main = run("info", "Next.js");
  assert.match(main.stdout, /key:\s+nextdotjs/);
  assert.match(main.stdout, /import \{ nextdotjs \} from "logobrand\/platforms"|brand\("nextdotjs"\)/);
  assert.equal(run("info", "zzzzqq").status, 1);
  assert.equal(run("info").status, 1);
});

test("cli groups lists group sizes", () => {
  const out = run("groups", "games").stdout;
  assert.match(out, /^games$/m);
  assert.match(out, /^\s+shooter\s+\d+$/m);
  const all = JSON.parse(run("groups", "--json").stdout);
  assert.ok(all.platforms.crypto >= 430 && all.platforms.aimodels >= 140 && all.games.sandbox > 0);
  assert.equal(run("groups", "nope").status, 1);
});

test("cli svg prints a standalone, valid-looking svg and can write a file", async () => {
  const r = run("svg", "pubgm", "--size", "32", "--color", "#fff");
  assert.equal(r.status, 0);
  assert.match(r.stdout, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 48 48" width="32" height="32" fill="currentColor" color="#fff" role="img"><title>PUBG Mobile<\/title><g stroke-width="2">/);
  assert.match(r.stdout.trim(), /<\/svg>$/);
  assert.match(run("svg", "github").stdout, /<title>GitHub<\/title>/);
  for (const args of [["svg"], ["svg", "zzzzqq"], ["svg", "github", "--size", "0"], ["svg", "github", "--size", "99999"], ["svg", "github", "--color", "red;x"], ["svg", "github", "--bogus"], ["svg", "github", "--out"]]) {
    assert.equal(run(...args).status, 1, args.join(" "));
  }
  const { mkdtempSync, readFileSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = mkdtempSync(join(tmpdir(), "logobrand-"));
  try {
    const file = join(dir, "x.svg");
    assert.equal(run("svg", "minecraft", "--out", file).status, 0);
    assert.match(readFileSync(file, "utf8"), /<title>Minecraft<\/title>/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// The snippet command prints code that people paste into a project, so the imports must be exact.
test("cli snippet: imports every brand from the right entry point", () => {
  const r = run("snippet", "react", "Next.js", "minecraft", "tokopedia", "rabobank");
  assert.equal(r.status, 0);
  // Presets come from /platforms under their preset key ("nextjs", not the Simple Icons slug "nextdotjs").
  assert.match(r.stdout, /^import \{ react, nextjs \} from "logobrand\/platforms";$/m);
  assert.match(r.stdout, /^import \{ minecraft \} from "logobrand\/games";$/m);
  assert.match(r.stdout, /^import \{ tokopedia \} from "logobrand\/indonesia";$/m);
  assert.match(r.stdout, /^import \{ rabobank \} from "logobrand\/apps";$/m);
  assert.match(r.stdout, /<BrandIcons items=\{\[react, nextjs, minecraft, tokopedia, rabobank\]\} \/>/);
  assert.match(r.stdout, /^import "logobrand\/styles\.css";$/m);
  // The Arcticons license note goes to stderr, so stdout stays clean to paste.
  assert.match(r.stderr, /CC BY-SA 4\.0/);
  assert.doesNotMatch(r.stdout, /CC BY-SA/);
});

test("cli snippet: a brand that is not a preset uses brand() from /all, and repeats are dropped", () => {
  const r = run("snippet", "react", "react", "1001tracklists");
  assert.equal(r.status, 0);
  assert.match(r.stdout, /^import \{ brand \} from "logobrand\/all";/m);
  assert.match(r.stdout, /items=\{\[react, brand\("1001tracklists"\)\]\}/);
  // No pack icons, so no license note.
  assert.equal(r.stderr.trim(), "");
});

test("cli snippet: --variant, --display and --transparent become props; defaults are left out", () => {
  const plain = run("snippet", "react").stdout;
  assert.doesNotMatch(plain, /variant=|display=|transparent/);
  const full = run("snippet", "react", "--variant", "marquee", "--display", "icon", "--transparent").stdout;
  assert.match(full, /<BrandIcons items=\{\[react\]\} variant="marquee" display="icon" transparent \/>/);
});

test("cli snippet: bad input exits with code 1 and prints no code", () => {
  for (const args of [["snippet"], ["snippet", "zzzzqq"], ["snippet", "react", "zzzzqq"], ["snippet", "react", "--variant", "wide"], ["snippet", "react", "--display"], ["snippet", "react", "--bogus"]]) {
    const r = run(...args);
    assert.equal(r.status, 1, args.join(" "));
    assert.doesNotMatch(r.stdout, /BrandIcons/, args.join(" "));
  }
  // The error names the brand that was not found.
  assert.match(run("snippet", "react", "zzzzqq").stderr, /zzzzqq/);
});

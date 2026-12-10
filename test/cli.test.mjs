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
  assert.ok(lines(run("list", "--all")).length >= 3400);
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

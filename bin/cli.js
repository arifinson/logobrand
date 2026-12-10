#!/usr/bin/env node
import { readFileSync } from "node:fs";

const HELP = `brand-icons

  list                 first 50 brands
  list --100           first 100 (any number, or --limit 100)
  list --100 --page 2  the next 100
  list --all           every brand
  search <name>        every match (also: search --<name>, search --name <name>)
  --version, --help`;

const fail = (message) => {
  console.error(`${message}\n\n${HELP}`);
  process.exit(1);
};
// Piping into `head` closes the stream early; that is not an error.
process.stdout.on("error", (e) => process.exit(e.code === "EPIPE" ? 0 : 1));

const [command, ...args] = process.argv.slice(2);

async function print(keys) {
  const { brand } = await import("../dist/all.js");
  const width = keys.reduce((w, k) => Math.max(w, k.length), 0);
  for (const key of keys) console.log(`${key.padEnd(width)}  ${brand(key).name}`);
}

if (!command || ["help", "--help", "-h"].includes(command)) {
  console.log(HELP);
} else if (["--version", "-v"].includes(command)) {
  console.log(JSON.parse(readFileSync(new URL("../package.json", import.meta.url))).version);
} else if (command === "list") {
  let limit = 50;
  let page = 1;
  let all = false;
  const positive = (v, flag) => (/^[1-9]\d*$/.test(v ?? "") ? Number(v) : fail(`${flag} needs a whole number above 0.`));
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--all") all = true;
    else if (a === "--limit") limit = positive(args[++i], a);
    else if (a === "--page") page = positive(args[++i], a);
    else if (/^--[1-9]\d*$/.test(a)) limit = Number(a.slice(2));
    else fail(`Unknown option: ${a}`);
  }
  const { brandKeys } = await import("../dist/all.js");
  const start = all ? 0 : (page - 1) * limit;
  const keys = brandKeys.slice(start, all ? undefined : start + limit);
  if (!keys.length) fail(`Page ${page} is past the end.`);
  await print(keys);
  console.error(`\n${start + 1}-${start + keys.length} of ${brandKeys.length}`);
} else if (command === "search") {
  const query = args
    .filter((a) => a !== "--name" && a !== "--nama")
    .map((a) => a.replace(/^--?/, ""))
    .join(" ");
  if (!query.trim()) fail("Type a name to search for.");
  const { searchBrands } = await import("../dist/all.js");
  const keys = searchBrands(query, Infinity);
  if (!keys.length) {
    console.error(`No brand matches "${query}".`);
    process.exit(1);
  }
  await print(keys);
  console.error(`\n${keys.length} found`);
} else {
  fail(`Unknown command: ${command}`);
}

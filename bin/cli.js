#!/usr/bin/env node
// The `logobrand` command line tool (package.json "bin"). It reads the built files in dist/ and answers
// questions about the icons: list, search, info, groups, svg and snippet. Run `npx logobrand --help`.
// Every command prints to stdout. Counts and errors go to stderr, so `--json` output stays clean for scripts.
import { readFileSync, writeFileSync } from "node:fs";

const PACKS = ["games", "indonesia", "apps"];
const SOURCES = ["all", ...PACKS, "any"];

const HELP = `logobrand

  list                       first 50 brands
  list --100                 first 100 (any number, or --limit 100)
  list --100 --page 2        the next 100
  list --all                 every brand
  list --source games        brands of one source: all (default), games, indonesia, apps, any
  search <n>                 every match, in every source (also: search --<n>, search --name <n>)
  info <name>                details and the import line for one brand
  groups [source]            groups and how many brands each has (source: platforms, games, indonesia, apps)
  svg <name>                 print a standalone SVG (--size 64, --color "#fff", --out logo.svg)
  snippet <name>...          print the imports and the <BrandIcons> code for a list of brands
                             (--variant grid|marquee, --display cover|icon, --transparent)
  --json                     machine readable output for list, search and groups
  --version, --help

Sources: "all" = logobrand/all, plus the extra entries logobrand/games, logobrand/indonesia and logobrand/apps.`;

// Print an error with the help text and stop with exit code 1.
const fail = (message) => {
  console.error(`${message}\n\n${HELP}`);
  process.exit(1);
};
// Piping into `head` closes the stream early; that is not an error.
process.stdout.on("error", (e) => process.exit(e.code === "EPIPE" ? 0 : 1));

const [command, ...args] = process.argv.slice(2);

// Parse a flag value such as "--limit 5" into a whole number above 0, or fail with a clear message.
const positive = (v, flag) => (/^[1-9]\d*$/.test(v ?? "") ? Number(v) : fail(`${flag} needs a whole number above 0.`));
// Fold a name into the form used for matching: no accents, lower case, "+" as "plus", "." as "dot", letters and digits only.
const norm = (s) =>
  String(s)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\+/g, "plus")
    .replace(/\./g, "dot")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");

// One entry per brand: { key, name, url, source, group?, item }
// Loads every brand of logobrand/all (the Simple Icons set).
async function loadAll() {
  const { brandKeys, brand } = await import("../dist/all.js");
  return brandKeys.map((key) => {
    const item = brand(key);
    return { key, name: item.name, url: item.url || "", source: "all", item };
  });
}

// Loads one extra entry point ("games", "indonesia" or "apps"), sorted by key, with the group of each item.
async function loadPack(source) {
  const mod = await import(`../dist/${source}.js`);
  const groupOf = new Map();
  for (const [group, items] of Object.entries(mod.groups)) for (const item of items) groupOf.set(item, group);
  const entries = [];
  for (const [key, item] of Object.entries(mod)) {
    if (item && typeof item === "object" && !Array.isArray(item) && typeof item.name === "string") {
      entries.push({ key, name: item.name, url: item.url || "", source, group: groupOf.get(item), item });
    }
  }
  return entries.sort((a, b) => (a.key < b.key ? -1 : 1));
}

// Loads the entries of one source name from SOURCES.
async function loadSource(source) {
  if (source === "all") return loadAll();
  if (source === "any") return (await Promise.all(SOURCES.filter((s) => s !== "any").map(loadSource))).flat();
  return loadPack(source);
}

const label = (e) => (e.source === "all" ? "" : `  (${e.source})`);

// Print entries as aligned text, or as a JSON array when `json` is true.
function print(entries, json) {
  if (json) {
    console.log(JSON.stringify(entries.map(({ key, name, url, source, group }) => ({ key, name, url, source, ...(group ? { group } : {}) })), null, 2));
    return;
  }
  const width = entries.reduce((w, e) => Math.max(w, e.key.length), 0);
  for (const e of entries) console.log(`${e.key.padEnd(width)}  ${e.name}${label(e)}`);
}

// Finds one brand by key or name in any source. "all" wins over the extra entries.
async function find(input) {
  const q = norm(input);
  if (!q) return null;
  const { hasBrand, brand, brandKeys } = await import("../dist/all.js");
  if (hasBrand(input)) {
    const target = brand(input);
    const html = target.icon.props.dangerouslySetInnerHTML.__html;
    const key = brandKeys.find((k) => {
      const b = brand(k);
      return b.name === target.name && b.icon.props.dangerouslySetInnerHTML.__html === html;
    });
    return { key, name: target.name, url: target.url || "", source: "all", item: target };
  }
  for (const source of PACKS) {
    const hit = (await loadPack(source)).find((e) => e.key === q || norm(e.name) === q);
    if (hit) return hit;
  }
  return null;
}

// Escape text for use inside SVG or HTML.
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Build a standalone SVG string for one entry. Outline icons carry their own stroke, so `fill` only affects solid ones.
function toSvg(entry, size, color) {
  const props = entry.item.icon.props;
  const html = props.dangerouslySetInnerHTML.__html;
  const colorAttr = color ? ` color="${color}"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${props.viewBox}" width="${size}" height="${size}" fill="currentColor"${colorAttr} role="img"><title>${esc(entry.name)}</title>${html}</svg>`;
}

/**
 * Work out where one brand is imported from.
 *
 * @param {string} input  A key or a name typed by the user.
 * @returns {Promise<{ key: string, from: "platforms" | "all" | "games" | "indonesia" | "apps" } | null>}
 *   `from` is the entry point to import from, and `key` is the name to import or to pass to `brand()`.
 *   A brand that is a ready-made preset comes from "platforms", under the preset's own key.
 *   Any other Simple Icons brand comes from "all" and is read with `brand(key)`. Null when no brand matches.
 */
async function snippetSource(input) {
  const entry = await find(input);
  if (!entry) return null;
  const key = entry.key ?? input;
  if (entry.source !== "all") return { key, from: entry.source };
  const platforms = await import("../dist/platforms.js");
  const html = entry.item.icon.props.dangerouslySetInnerHTML.__html;
  // A preset may use a shorter key than the Simple Icons slug ("nextjs" for "nextdotjs"). Match by name and artwork,
  // so the snippet imports the preset that the README and the docs show.
  const presetKey = Object.keys(platforms).find((k) => {
    const p = platforms[k];
    return p && p.name === entry.name && p.icon && p.icon.props && p.icon.props.dangerouslySetInnerHTML.__html === html;
  });
  return presetKey ? { key: presetKey, from: "platforms" } : { key, from: "all" };
}

/**
 * Build the code a person pastes into a project to show some brands.
 *
 * @param {Array<{ key: string, from: string }>} sources  Result of snippetSource(), in the order the person typed them.
 * @param {{ variant: string, display: string, transparent: boolean }} options  Props to add to <BrandIcons>.
 * @returns {string} Import lines, then a small page component. Props that match the defaults are left out.
 */
function buildSnippet(sources, options) {
  const named = {};
  const useAll = sources.some((s) => s.from === "all");
  for (const s of sources) if (s.from !== "all") (named[s.from] ||= []).push(s.key);

  const lines = ['import { BrandIcons } from "logobrand";'];
  for (const from of ["platforms", "games", "indonesia", "apps"]) {
    if (named[from]) lines.push(`import { ${named[from].join(", ")} } from "logobrand/${from}";`);
  }
  if (useAll) {
    // The README warns about this file: it is about 5.5 MB, so it belongs in Server Components only.
    lines.push('import { brand } from "logobrand/all"; // large: import it in Server Components only');
  }
  lines.push('import "logobrand/styles.css";', "");

  const items = sources.map((s) => (s.from === "all" ? `brand("${s.key}")` : s.key)).join(", ");
  const props = [`items={[${items}]}`];
  if (options.variant !== "grid") props.push(`variant="${options.variant}"`);
  if (options.display !== "cover") props.push(`display="${options.display}"`);
  if (options.transparent) props.push("transparent");
  lines.push("export default function Page() {", `  return <BrandIcons ${props.join(" ")} />;`, "}");
  return lines.join("\n");
}

if (!command || ["help", "--help", "-h"].includes(command)) {
  console.log(HELP);
} else if (["--version", "-v"].includes(command)) {
  console.log(JSON.parse(readFileSync(new URL("../package.json", import.meta.url))).version);
} else if (command === "list") {
  let limit = 50;
  let page = 1;
  let all = false;
  let json = false;
  let source = "all";
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--all") all = true;
    else if (a === "--json") json = true;
    else if (a === "--limit") limit = positive(args[++i], a);
    else if (a === "--page") page = positive(args[++i], a);
    else if (a === "--source") {
      source = args[++i];
      if (!SOURCES.includes(source)) fail(`--source must be one of: ${SOURCES.join(", ")}.`);
    } else if (/^--[1-9]\d*$/.test(a)) limit = Number(a.slice(2));
    else fail(`Unknown option: ${a}`);
  }
  const entries = await loadSource(source);
  const start = all ? 0 : (page - 1) * limit;
  const slice = entries.slice(start, all ? undefined : start + limit);
  if (!slice.length) fail(`Page ${page} is past the end.`);
  print(slice, json);
  console.error(`\n${start + 1}-${start + slice.length} of ${entries.length}`);
} else if (command === "search") {
  const json = args.includes("--json");
  const query = args
    .filter((a) => a !== "--name" && a !== "--nama" && a !== "--json")
    .map((a) => a.replace(/^--?/, ""))
    .join(" ");
  if (!query.trim()) fail("Type a name to search for.");
  const { searchBrands, brand } = await import("../dist/all.js");
  const found = searchBrands(query, Infinity).map((key) => {
    const item = brand(key);
    return { key, name: item.name, url: item.url || "", source: "all", item };
  });
  const q = norm(query);
  const extra = [];
  for (const source of PACKS) {
    for (const e of await loadPack(source)) {
      const k = e.key.indexOf(q);
      const n = norm(e.name).indexOf(q);
      const at = k === -1 ? n : n === -1 ? k : Math.min(k, n);
      if (at === -1) continue;
      extra.push([e.key === q || norm(e.name) === q ? 0 : at === 0 ? 1 : 2, e.key.length, e]);
    }
  }
  extra.sort((a, b) => a[0] - b[0] || a[1] - b[1] || (a[2].key < b[2].key ? -1 : 1));
  const entries = [...found, ...extra.map((x) => x[2])];
  if (!entries.length) {
    console.error(`No brand matches "${query}".`);
    process.exit(1);
  }
  print(entries, json);
  console.error(`\n${entries.length} found`);
} else if (command === "info") {
  const input = args.join(" ").trim();
  if (!input) fail("Type a brand name or key.");
  const entry = await find(input);
  if (!entry) {
    console.error(`No brand "${input}". Try: logobrand search ${input}`);
    process.exit(1);
  }
  const lines = [entry.name, `  key:    ${entry.key}`];
  if (entry.source === "all") {
    const platforms = await import("../dist/platforms.js");
    const isPreset = platforms[entry.key] && platforms[entry.key].name === entry.name;
    const group = isPreset ? Object.entries(platforms.groups).find(([, items]) => items.includes(platforms[entry.key]))?.[0] : null;
    lines.push(`  from:   logobrand/all${isPreset ? " and logobrand/platforms" : ""}${group ? ` (group: ${group})` : ""}`);
    lines.push(`  link:   ${entry.url || "none"}`);
    lines.push(`  use:    import { brand } from "logobrand/all"; brand("${entry.key}")`);
    if (isPreset) lines.push(`          import { ${entry.key} } from "logobrand/platforms";`);
  } else {
    lines.push(`  from:   logobrand/${entry.source}${entry.group ? ` (group: ${entry.group})` : ""}`);
    lines.push(`  link:   ${entry.url || "none"}`);
    lines.push(`  use:    import { ${entry.key} } from "logobrand/${entry.source}";`);
    lines.push(`  note:   these icons are CC BY-SA 4.0 (Arcticons), see THIRD_PARTY_NOTICES.md`);
  }
  console.log(lines.join("\n"));
} else if (command === "groups") {
  const json = args.includes("--json");
  const rest = args.filter((a) => a !== "--json");
  if (rest.length > 1) fail(`Unexpected argument: ${rest[1]}`);
  const wanted = rest[0];
  const modules = ["platforms", ...PACKS];
  if (wanted && !modules.includes(wanted)) fail(`Source must be one of: ${modules.join(", ")}.`);
  const out = {};
  for (const name of wanted ? [wanted] : modules) {
    const mod = await import(`../dist/${name}.js`);
    out[name] = Object.fromEntries(Object.entries(mod.groups).map(([g, items]) => [g, items.length]));
  }
  if (json) console.log(JSON.stringify(out, null, 2));
  else {
    for (const [name, groups] of Object.entries(out)) {
      console.log(`${name}`);
      const width = Object.keys(groups).reduce((w, g) => Math.max(w, g.length), 0);
      for (const [g, n] of Object.entries(groups)) console.log(`  ${g.padEnd(width)}  ${n}`);
    }
  }
} else if (command === "svg") {
  let size = 64;
  let color = "";
  let out = "";
  const words = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--size") size = positive(args[++i], a);
    else if (a === "--color") {
      color = args[++i] ?? "";
      if (!/^(#[0-9a-f]{3,8}|[a-z]+)$/i.test(color)) fail('--color needs a hex value like "#fff" or a color name.');
    } else if (a === "--out") {
      out = args[++i] ?? "";
      if (!out) fail("--out needs a file name.");
    } else if (a.startsWith("--")) fail(`Unknown option: ${a}`);
    else words.push(a);
  }
  const input = words.join(" ").trim();
  if (!input) fail("Type a brand name or key.");
  if (size > 4096) fail("--size must be 4096 or less.");
  const entry = await find(input);
  if (!entry) {
    console.error(`No brand "${input}". Try: logobrand search ${input}`);
    process.exit(1);
  }
  const svg = toSvg(entry, size, color);
  if (out) {
    writeFileSync(out, svg + "\n");
    console.error(`Wrote ${out}`);
  } else {
    console.log(svg);
  }
} else if (command === "snippet") {
  const options = { variant: "grid", display: "cover", transparent: false };
  const words = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--variant") {
      options.variant = args[++i];
      if (!["grid", "marquee"].includes(options.variant)) fail("--variant must be grid or marquee.");
    } else if (a === "--display") {
      options.display = args[++i];
      if (!["cover", "icon"].includes(options.display)) fail("--display must be cover or icon.");
    } else if (a === "--transparent") options.transparent = true;
    else if (a.startsWith("--")) fail(`Unknown option: ${a}`);
    else words.push(a);
  }
  if (!words.length) fail("Type at least one brand name or key.");
  const sources = [];
  const missing = [];
  for (const word of words) {
    const source = await snippetSource(word);
    if (!source) missing.push(word);
    // Skip a brand that was already listed, so the import line never repeats a name.
    else if (!sources.some((s) => s.key === source.key && s.from === source.from)) sources.push(source);
  }
  if (missing.length) {
    console.error(`No brand matches: ${missing.join(", ")}. Try: logobrand search ${missing[0]}`);
    process.exit(1);
  }
  console.log(buildSnippet(sources, options));
  if (sources.some((s) => ["games", "indonesia", "apps"].includes(s.from))) {
    console.error("\nNote: the games, indonesia and apps icons are CC BY-SA 4.0 (Arcticons), see THIRD_PARTY_NOTICES.md");
  }
} else {
  fail(`Unknown command: ${command}`);
}

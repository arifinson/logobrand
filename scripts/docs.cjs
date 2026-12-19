// Rebuilds docs/index.html from the generated dist/ files: the data of the playground, the counts
// and the version. It also copies assets/*.png to docs/assets/, because GitHub Pages serves only docs/. Run it after `npm run gen`. Usage: node scripts/docs.cjs
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const file = path.join(root, "docs", "index.html");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const PACKS = { games: "allGames", indonesia: "allIndonesia", apps: "allApps" };
const fmt = (n) => n.toLocaleString("en-US");

function replaceOnce(text, from, to, label) {
  const i = text.indexOf(from);
  if (i === -1) throw new Error(`docs: cannot find ${label}`);
  return text.slice(0, i) + to + text.slice(i + from.length);
}
function replaceRe(text, re, to, label) {
  if (!re.test(text)) throw new Error(`docs: cannot find ${label}`);
  return text.replace(re, to);
}

(async () => {
  const platforms = await import(path.join(root, "dist", "platforms.js"));
  const all = await import(path.join(root, "dist", "all.js"));
  const modules = {};
  for (const name of Object.keys(PACKS)) modules[name] = await import(path.join(root, "dist", `${name}.js`));

  const DATA = [];
  const GROUPS = {};
  const MOD = {};
  const rowOf = (key, item) => {
    const p = item.icon && item.icon.props;
    return [key, item.name, item.url || "", p ? p.viewBox : "", p ? p.dangerouslySetInnerHTML.__html : ""];
  };
  const keyOf = new Map();
  for (const [key, item] of Object.entries(platforms)) {
    if (item && typeof item === "object" && !Array.isArray(item) && item.name) {
      keyOf.set(item, key);
      DATA.push(rowOf(key, item));
    }
  }
  for (const [g, items] of Object.entries(platforms.groups)) GROUPS[g] = items.map((i) => keyOf.get(i));
  for (const [name, mod] of Object.entries(modules)) {
    const packKey = new Map();
    for (const [key, item] of Object.entries(mod)) {
      if (item && typeof item === "object" && !Array.isArray(item) && item.name) {
        packKey.set(item, key);
        DATA.push(rowOf(key, item));
        MOD[key] = name;
      }
    }
    for (const [g, items] of Object.entries(mod.groups)) GROUPS[`${name}/${g}`] = items.map((i) => packKey.get(i));
  }
  const presetCount = Object.keys(platforms).filter((k) => platforms[k] && platforms[k].name).length;
  const packCount = Object.keys(MOD).length;
  const brandCount = all.brandKeys.length;
  const iconTotal = brandCount + packCount;
  const approx = Math.floor(iconTotal / 100) * 100;

  let html = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

  // Component styles and component code: copy the real files from dist/, so the playground always shows what the package
  // ships. (They used to be pasted by hand, and the copy fell behind dist/.)
  const css = fs.readFileSync(path.join(root, "dist", "styles.css"), "utf8").replace(/\r\n/g, "\n").trimEnd();
  // The component CSS sits between `<style>` and the page CSS, which starts with `:root{--bg`.
  html = replaceRe(html, /<style>\n[\s\S]*?\n(?=:root\{--bg)/, () => `<style>\n${css}\n\n`, "component CSS");
  const source = fs
    .readFileSync(path.join(root, "dist", "index.js"), "utf8")
    .replace(/\r\n/g, "\n")
    .replace(/^(?:\/\/[^\n]*\n)*import [^\n]*\n+/, "") // drop the header comment and the import: the docs page has its own tiny jsx runtime
    .replace(/^export default [^\n]*\n?/m, "")
    .replace(/^export /gm, "")
    .trimEnd();
  // The component code sits between the jsx runtime and the playground data (`const ITEMS`).
  html = replaceRe(html, /const jsxs = jsx;\n\n[\s\S]*?(?=\n\n\nconst ITEMS)/, () => `const jsxs = jsx;\n\n${source}\n`, "component code");

  // data
  html = replaceRe(html, /^const \[DATA, GROUPS\] = .*$/m, () => `const [DATA, GROUPS] = ${JSON.stringify([DATA, GROUPS]).replace(/<\//g, "<\\/")};\nconst MOD = ${JSON.stringify(MOD)};`, "data line");
  html = html.replace(/\nconst MOD = \{[^\n]*\};\nconst MOD = /, "\nconst MOD = "); // idempotent re-runs

  // playground: imports from the right entry point
  if (!html.includes("const modOf = ")) {
    html = replaceOnce(
      html,
      `  const names = group ? "groups" : keys.join(",\\n  ");
  const items = group ? "groups." + group : \`[\${keys.join(", ")}]\`;`,
      `  const modOf = k => MOD[k] || "platforms";
  let imports, items;
  if (group) {
    const [m, g] = group.includes("/") ? group.split("/") : ["platforms", group];
    imports = \`import {\\n  groups\\n} from "logobrand/\${m}";\`;
    items = "groups." + g;
  } else {
    const by = {};
    for (const k of keys) (by[modOf(k)] ||= []).push(k);
    imports = Object.entries(by).map(([m, ks]) => \`import {\\n  \${ks.join(",\\n  ")}\\n} from "logobrand/\${m}";\`).join("\\n");
    items = \`[\${keys.join(", ")}]\`;
  }`,
      "playground code()",
    );
    html = replaceOnce(
      html,
      `import {\\n  \${names}\\n} from "logobrand/platforms";\nimport "logobrand/styles.css";`,
      `\${imports}\nimport "logobrand/styles.css";`,
      "playground import template",
    );
  }

  // text
  html = replaceRe(html, /<b>logobrand [\d.]+<\/b>/, `<b>logobrand ${pkg.version}</b>`, "header version");
  html = replaceRe(html, /content="logobrand shows your tech stack as a grid or marquee\.[^"]*"/, `content="logobrand shows your tech stack as a grid or marquee. ${fmt(presetCount)} presets, ${fmt(approx)}+ brand icons including games, AI and crypto, TypeScript types."`, "meta description");
  html = replaceRe(html, /<p>A React and Next\.js component with [^<]*<\/p>/, `<p>A React and Next.js component with ${fmt(presetCount)} presets you import by name and ${fmt(approx)}+ brand icons, from AI labs and coins to Minecraft, PUBG Mobile and Indonesian apps. It uses no hooks, so it renders in Server Components.</p>`, "hero text");
  html = replaceRe(html, /placeholder="Search [\d,]+ (platforms|brands)"/, `placeholder="Search ${fmt(presetCount + packCount)} brands"`, "search placeholder");
  html = html.replace(/<p>For other brands use <code>\/all<\/code>\. It is about [\d.]+ MB/, `<p>For other brands use <code>/all</code>. It is about ${(fs.statSync(path.join(root, "dist", "all.js")).size / 1048576).toFixed(1)} MB`);

  if (!html.includes('id="games"')) {
    html = replaceOnce(
      html,
      '<section class="w" id="cli">',
      `<section class="w" id="games">
<h2>Games, Indonesian brands and apps</h2>
<p>${fmt(packCount)} more icons live in three extra entry points, so they only reach your bundle when you import them: <code>logobrand/games</code> (popular games such as Minecraft, PUBG Mobile, Free Fire and Mobile Legends), <code>logobrand/indonesia</code> and <code>logobrand/apps</code>. They are outline icons from Arcticons (CC BY-SA 4.0), see <a href="https://github.com/arifinson/logobrand/blob/main/THIRD_PARTY_NOTICES.md">the notices</a>.</p>
<pre><button type="button" data-copy>Copy</button><code>import { BrandIcons } from "logobrand";
import { minecraft, pubgm, freefire, mlbb } from "logobrand/games";
import { tokopedia, dana, gojek } from "logobrand/indonesia";
import "logobrand/styles.css";

export default function Page() {
  return &lt;BrandIcons items={[minecraft, pubgm, freefire, mlbb, tokopedia, dana]} /&gt;;
}</code></pre>
<p>Each entry point also exports <code>groups</code> and a list with every item. Find a key with <code>npx logobrand search minecraft</code>.</p>
</section>
<section class="w" id="cli">`,
      "cli section anchor",
    );
  }
  if (!html.includes("npx logobrand info minecraft")) html = replaceRe(
    html,
    /npx logobrand search react<\/code><\/pre>/,
    `npx logobrand search react
npx logobrand list --source games
npx logobrand info minecraft
npx logobrand groups games
npx logobrand svg pubgm --size 64 --out pubgm.svg</code></pre>`,
    "cli examples",
  );
  html = html.replace(/<details><summary>Can I use these logos\?<\/summary><p>[^<]*<\/p><\/details>/, `<details><summary>Can I use these logos?</summary><p>The code is MIT. Each logo belongs to its owner, so check their brand guidelines. The icons in <code>logobrand/games</code>, <code>logobrand/indonesia</code> and <code>logobrand/apps</code> are CC BY-SA 4.0 (Arcticons): credit them and share changes to those icons under the same license.</p></details>`);

  // Changelog: rebuild the block of the current version from CHANGELOG.md on every run, so an edit to the notes shows up.
  {
    const notes = fs
      .readFileSync(path.join(root, "CHANGELOG.md"), "utf8")
      .replace(/\r\n/g, "\n")
      .match(new RegExp(`^## ${pkg.version.replace(/\./g, "\\.")}\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, "m"));
    if (!notes) throw new Error(`docs: no CHANGELOG section for ${pkg.version}`);
    const lis = notes[1]
      .split("\n")
      .filter((l) => l.startsWith("- "))
      .map((l) => `<li>${l.slice(2).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/`([^`]+)`/g, "<code>$1</code>")}</li>`)
      .join("");
    const block = `<details open><summary>${pkg.version}</summary><ul>${lis}</ul></details>`;
    const existing = new RegExp(`<details(?: open)?><summary>${pkg.version.replace(/\./g, "\\.")}</summary>[\\s\\S]*?</details>`);
    if (existing.test(html)) {
      html = html.replace(existing, () => block);
    } else {
      html = html.replace("<details open><summary>", "<details><summary>");
      html = replaceOnce(html, "<h2>Changelog</h2>\n", `<h2>Changelog</h2>\n${block}\n`, "changelog heading");
    }
  }

  // The "more icons" count in the games section was written once and never updated. Keep it equal to the real count.
  html = replaceRe(html, /<p>[\d,]+ more icons live in three extra entry points/, `<p>${fmt(packCount)} more icons live in three extra entry points`, "pack count");
  // The social card text repeats the meta description, so both always match.
  const metaDescription = html.match(/<meta name="description" content="([^"]*)">/)[1];
  html = replaceRe(html, /<meta property="og:description" content="[^"]*">/, () => `<meta property="og:description" content="${metaDescription}">`, "og:description");

  // GitHub Pages serves docs/ only, so the page cannot reach ../assets. Copy the PNG files next to the page on every
  // build, and remove copies of files that no longer exist in assets/.
  const assetsDir = path.join(root, "assets");
  const outDir = path.join(root, "docs", "assets");
  const pngs = fs.readdirSync(assetsDir).filter((f) => f.endsWith(".png")).sort();
  fs.mkdirSync(outDir, { recursive: true });
  for (const f of fs.readdirSync(outDir)) if (!pngs.includes(f)) fs.rmSync(path.join(outDir, f));
  for (const f of pngs) fs.copyFileSync(path.join(assetsDir, f), path.join(outDir, f));

  fs.writeFileSync(file, html);
  console.log(`docs: ${fmt(DATA.length)} items, ${Object.keys(GROUPS).length} groups, ${(html.length / 1e6).toFixed(1)} MB, ${pngs.length} asset files`);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});

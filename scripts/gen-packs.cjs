// Builds dist/games.*, dist/indonesia.* and dist/apps.* from scripts/packs/*.txt.
// Icons come from Arcticons (CC BY-SA 4.0) through @iconify-json/arcticons. They live in their own
// entry points so the rest of the package stays plain MIT. See THIRD_PARTY_NOTICES.md.
const fs = require("fs");
const path = require("path");

const dist = path.join(__dirname, "..", "dist");
const ICONS = JSON.parse(fs.readFileSync(require.resolve("@iconify-json/arcticons/icons.json"), "utf8")).icons;

const PACKS = {
  games: { all: "allGames", label: "popular games" },
  indonesia: { all: "allIndonesia", label: "Indonesian brands" },
  apps: { all: "allApps", label: "regional and global apps" },
};
const RESERVED = new Set("item jsx groups break case catch class const continue debugger default delete do else enum export extends false finally for function if import in instanceof new null return super switch this throw true try typeof var void while with yield let static implements interface package private protected public await async undefined NaN Infinity arguments eval allGames allIndonesia allApps".split(" "));
const UNSAFE = /\sid=|url\(#|<defs|<style|<image|<use|<mask|<clipPath|<filter|Gradient|<script|\son\w+=|href|<text|<foreignObject|<pattern|<symbol|<svg/i;

const HEADER = `// Icons in this file are from Arcticons (https://github.com/Arcticons-Team/Arcticons),
// licensed CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/).
// They were converted to JavaScript strings and wrapped in <g stroke-width="2">.
// The rest of logobrand is MIT. See THIRD_PARTY_NOTICES.md.`;

const seenKeys = new Map();
const summary = [];
for (const [pack, meta] of Object.entries(PACKS)) {
  const rows = fs
    .readFileSync(path.join(__dirname, "packs", `${pack}.txt`), "utf8")
    .split("\n")
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => l.split("|").map((s) => s.trim()));
  const lines = [];
  const types = [];
  const groups = {};
  const names = new Set();
  for (const [key, name, id, domain, group] of rows) {
    if (!/^[a-z][a-z0-9]*$/.test(key) || RESERVED.has(key)) throw new Error(`${pack}: bad key ${key}`);
    if (seenKeys.has(key)) throw new Error(`${pack}: key "${key}" is already used in ${seenKeys.get(key)}`);
    if (!name || names.has(name.toLowerCase())) throw new Error(`${pack}: missing or duplicate name for ${key}`);
    if (!group || !/^[a-z]+$/.test(group)) throw new Error(`${pack}: bad group for ${key}`);
    if (domain && !/^[a-z0-9.-]+\.[a-z]{2,}(\/[\w\-./%]*)?$/i.test(domain)) throw new Error(`${pack}: bad domain for ${key}: ${domain}`);
    const icon = ICONS[id];
    if (!icon) throw new Error(`${pack}: no Arcticons icon "${id}" for ${key}`);
    if (UNSAFE.test(icon.body)) throw new Error(`${pack}: icon "${id}" has markup that is not allowed`);
    seenKeys.set(key, pack);
    names.add(name.toLowerCase());
    (groups[group] ||= []).push(key);
    const inner = `<g stroke-width="2">${icon.body}</g>`;
    lines.push(`export const ${key} = /* @__PURE__ */ item(${JSON.stringify(name)}, ${JSON.stringify(domain ? "https://" + domain : "")}, ${JSON.stringify(inner)});`);
    types.push(`export declare const ${key}: BrandIconsItem;`);
  }
  const keys = rows.map((r) => r[0]);
  fs.writeFileSync(
    path.join(dist, `${pack}.js`),
    `${HEADER}
import { jsx } from "react/jsx-runtime";

const item = (name, url, html) => ({
  name,
  ...(url ? { url } : {}),
  icon: jsx("svg", { viewBox: "0 0 48 48", fill: "currentColor", dangerouslySetInnerHTML: { __html: html } }),
});

${lines.join("\n")}

export const ${meta.all} = /* @__PURE__ */ (() => [${keys.join(", ")}])();

export const groups = /* @__PURE__ */ (() => ({
${Object.entries(groups).map(([g, ks]) => `  ${g}: [${ks.join(", ")}],`).join("\n")}
}))();
`,
  );
  fs.writeFileSync(
    path.join(dist, `${pack}.d.ts`),
    `${HEADER}
import type { BrandIconsItem } from "./index.js";

${types.join("\n")}

export declare const ${meta.all}: BrandIconsItem[];

export declare const groups: {
${Object.keys(groups).map((g) => `  ${g}: BrandIconsItem[];`).join("\n")}
};
`,
  );
  summary.push(`${pack}: ${keys.length}`);
}
console.log(`packs: ${summary.join(", ")}`);

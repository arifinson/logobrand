// Regenerates dist/platforms.* and dist/all.* from the Simple Icons set in react-icons.
// Usage: npm i -D react react-dom react-icons && node scripts/gen.cjs
const fs = require("fs");
const path = require("path");
const Si = require("react-icons/si");
const FA = require("react-icons/fa6"); // Font Awesome 6 Free (brands), CC BY 4.0
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const dist = path.join(__dirname, "..", "dist");
const fullUrl = (u) => (u ? "https://" + u : "");

// Icons that are not in Simple Icons.
const read = (file) => fs.readFileSync(path.join(__dirname, file), "utf8").trim();
const traced = (file) => ({ viewBox: "0 0 240 240", inner: `<path fill-rule="evenodd" d="${read(file)}"/>` });
const lemon = JSON.parse(read("lemonade-mark.json"));

const CUSTOM = {
  // Traced from the PNG marks supplied for this package.
  agilebot: traced("agilebot-path.txt"),
  rostudio: traced("rostudio-path.txt"),
  // The icon part of lemonade.gg/logomark.svg (the wordmark is left out).
  lemonade: {
    viewBox: lemon.viewBox.split(" ").map((n) => Math.round(Number(n) * 1000) / 1000).join(" "),
    inner: lemon.paths.map((d) => `<path d="${d}"/>`).join(""),
  },
  // Traced from the TelosForge logo supplied by its owner.
  telosforge: {
    viewBox: "0 0 240 240",
    inner: `<path fill-rule="evenodd" d="${fs.readFileSync(path.join(__dirname, "telosforge-path.txt"), "utf8").trim()}"/>`,
  },
  // The current Polar mark (rays + arc), from polarsource/polar (Apache-2.0):
  // clients/apps/web/src/components/Brand/logos/paths.ts, LOGO_MARK_RAYS_PATH + LOGO_MARK_ARC_PATH.
  // The mark is 281.42 wide and 310 tall; the viewBox is shifted so it sits in the middle of a square.
  // Framewisp: the pixel-art robot from the supplied 48 px PNG, rebuilt as exact pixel rectangles (eyes and mouth are holes).
  framewisp: { viewBox: "4 4.5 39 39", inner: `<path d="${read("framewisp-path.txt")}"/>` },
  // Recursive: the Penrose triangle traced from the supplied 99 px JPG (a very pale mark on white, so the edges are approximate).
  recursive: { viewBox: "7 0 791 791", inner: `<path fill-rule="evenodd" d="${read("recursive-path.txt")}"/>` },
  polarsh: { viewBox: "-14.29 0 310 310", inner: `<path d="${read("polarsh-path.txt")}"/>` },
};

// key | display name | react-icons slug(s), first one that exists | url
const PRESETS = `
nextjs|Next.js|Nextdotjs|nextjs.org
react|React|React|react.dev
vue|Vue.js|Vuedotjs|vuejs.org
nuxt|Nuxt|Nuxt,Nuxtdotjs|nuxt.com
angular|Angular|Angular|angular.dev
svelte|Svelte|Svelte|svelte.dev
astro|Astro|Astro|astro.build
vite|Vite|Vite|vite.dev
typescript|TypeScript|Typescript|typescriptlang.org
javascript|JavaScript|Javascript|developer.mozilla.org/docs/Web/JavaScript
tailwindcss|Tailwind CSS|Tailwindcss|tailwindcss.com
shadcnui|shadcn/ui|Shadcnui|ui.shadcn.com
lucide|Lucide|Lucide|lucide.dev
nodejs|Node.js|Nodedotjs|nodejs.org
bun|Bun|Bun|bun.sh
deno|Deno|Deno|deno.com
express|Express|Express|expressjs.com
nestjs|NestJS|Nestjs|nestjs.com
hono|Hono|Hono|hono.dev
python|Python|Python|python.org
go|Go|Go|go.dev
rust|Rust|Rust|rust-lang.org
php|PHP|Php|php.net
laravel|Laravel|Laravel|laravel.com
django|Django|Django|djangoproject.com
fastapi|FastAPI|Fastapi|fastapi.tiangolo.com
supabase|Supabase|Supabase|supabase.com
firebase|Firebase|Firebase|firebase.google.com
postgresql|PostgreSQL|Postgresql|postgresql.org
mysql|MySQL|Mysql|mysql.com
mongodb|MongoDB|Mongodb|mongodb.com
redis|Redis|Redis|redis.io
sqlite|SQLite|Sqlite|sqlite.org
prisma|Prisma|Prisma|prisma.io
drizzle|Drizzle|Drizzle|orm.drizzle.team
upstash|Upstash|Upstash|upstash.com
vercel|Vercel|Vercel|vercel.com
netlify|Netlify|Netlify|netlify.com
cloudflare|Cloudflare|Cloudflare|cloudflare.com
railway|Railway|Railway|railway.com
render|Render|Render|render.com
flyio|Fly.io|Flydotio|fly.io
digitalocean|DigitalOcean|Digitalocean|digitalocean.com
googlecloud|Google Cloud|Googlecloud|cloud.google.com
docker|Docker|Docker|docker.com
kubernetes|Kubernetes|Kubernetes|kubernetes.io
git|Git|Git|git-scm.com
github|GitHub|Github|github.com
gitlab|GitLab|Gitlab|gitlab.com
bitbucket|Bitbucket|Bitbucket|bitbucket.org
githubactions|GitHub Actions|Githubactions|github.com/features/actions
npm|npm|Npm|npmjs.com
pnpm|pnpm|Pnpm|pnpm.io
figma|Figma|Figma|figma.com
postman|Postman|Postman|postman.com
stripe|Stripe|Stripe|stripe.com
clerk|Clerk|Clerk|clerk.com
auth0|Auth0|Auth0|auth0.com
resend|Resend|Resend|resend.com
sentry|Sentry|Sentry|sentry.io
discord|Discord|Discord|discord.com
roblox|Roblox|Roblox,Robloxstudio|create.roblox.com
remix|Remix|Remix|remix.run
solidjs|Solid|Solid|solidjs.com
qwik|Qwik|Qwik|qwik.dev
htmx|htmx|Htmx|htmx.org
bootstrap|Bootstrap|Bootstrap|getbootstrap.com
expo|Expo|Expo|expo.dev
flutter|Flutter|Flutter|flutter.dev
swift|Swift|Swift|swift.org
kotlin|Kotlin|Kotlin|kotlinlang.org
java|OpenJDK|Openjdk|openjdk.org
dotnet|.NET|Dotnet|dotnet.microsoft.com
ruby|Ruby|Ruby|ruby-lang.org
rails|Rails|Rubyonrails|rubyonrails.org
graphql|GraphQL|Graphql|graphql.org
nginx|NGINX|Nginx|nginx.org
neon|Neon|Neon|neon.com
turso|Turso|Turso|turso.tech
planetscale|PlanetScale|Planetscale|planetscale.com
mariadb|MariaDB|Mariadb|mariadb.org
aws|AWS|fa6:FaAws|aws.amazon.com
terraform|Terraform|Terraform|terraform.io
ansible|Ansible|Ansible|ansible.com
webpack|webpack|Webpack|webpack.js.org
eslint|ESLint|Eslint|eslint.org
vitest|Vitest|Vitest|vitest.dev
jest|Jest|Jest|jestjs.io
cypress|Cypress|Cypress|cypress.io
anthropic|Anthropic|Anthropic|anthropic.com
huggingface|Hugging Face|Huggingface|huggingface.co
ollama|Ollama|Ollama|ollama.com
polarsh|Polar|custom:polarsh|polar.sh
lemonsqueezy|Lemon Squeezy|Lemonsqueezy|lemonsqueezy.com
paypal|PayPal|Paypal|paypal.com
posthog|PostHog|Posthog|posthog.com
datadog|Datadog|Datadog|datadoghq.com
strapi|Strapi|Strapi|strapi.io
wordpress|WordPress|Wordpress|wordpress.org
sanity|Sanity|Sanity|sanity.io
`.trim().split("\n").map((l) => l.split("|"));

// 400 more presets live in presets-1.1.txt (key|name|simple-icons slug|domain|group).
const EXTRA = fs
  .readFileSync(path.join(__dirname, "presets-1.1.txt"), "utf8")
  .split("\n")
  .filter((l) => l.trim() && !l.startsWith("#"))
  .map((l) => l.split("|").map((s) => s.trim()));
const siBySlug = new Map(Object.keys(Si).filter((k) => k.startsWith("Si")).map((k) => [k.slice(2).toLowerCase(), k]));
const RESERVED = new Set("item jsx groups break case catch class const continue debugger default delete do else enum export extends false finally for function if import in instanceof new null return super switch this throw true try typeof var void while with yield let static implements interface package private protected public await async undefined NaN Infinity arguments eval".split(" "));
// More brands, plus a "roblox" group of Roblox development tools.
EXTRA.push(
  ...fs
    .readFileSync(path.join(__dirname, "presets-1.2.txt"), "utf8")
    .split("\n")
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => l.split("|").map((s) => s.trim())),
);

// 1,600+ more brands from Simple Icons (see the header of presets-1.3.txt for the rules).
EXTRA.push(
  ...fs
    .readFileSync(path.join(__dirname, "presets-1.3.txt"), "utf8")
    .split("\n")
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => l.split("|").map((s) => s.trim())),
);

for (const [key, name, slug, url, group] of EXTRA) {
  if (!/^[a-z][a-z0-9]*$/.test(key) || RESERVED.has(key)) throw new Error(`Bad preset key: ${key}`);
  if (!siBySlug.has(slug)) throw new Error(`Preset ${key}: no Simple Icons slug "${slug}"`);
  PRESETS.push([key, name, siBySlug.get(slug).slice(2), url]);
}

const GROUPS = {
  frontend: "nextjs react vue nuxt angular svelte astro vite tailwindcss shadcnui lucide typescript javascript remix solidjs qwik htmx bootstrap",
  mobile: "expo flutter swift kotlin",
  backend: "nodejs bun deno express nestjs hono python go rust php laravel django fastapi java dotnet ruby rails graphql nginx",
  database: "supabase firebase postgresql mysql mongodb redis sqlite prisma drizzle upstash neon turso planetscale mariadb",
  hosting: "vercel netlify cloudflare railway render flyio digitalocean googlecloud aws",
  devops: "docker kubernetes git github gitlab bitbucket githubactions npm pnpm terraform ansible webpack eslint",
  testing: "vitest jest cypress",
  ai: "anthropic huggingface ollama",
  services: "stripe clerk auth0 resend sentry postman figma discord roblox polarsh lemonsqueezy paypal posthog datadog",
  cms: "strapi wordpress sanity",
};

for (const [key, , , , group] of EXTRA) {
  GROUPS[group] = GROUPS[group] ? GROUPS[group] + " " + key : key;
}

// Roblox development tools (kept out of EXTRA because not all of them are in Simple Icons).
for (const row of [
  ["robloxstudio", "Roblox Studio", "Robloxstudio", "create.roblox.com/docs/studio"],
  ["lemonade", "Lemonade", "custom:lemonade", "lemonade.gg"],
  ["agilebot", "AgileBot", "custom:agilebot", "agilebot.dev"],
  ["rostudio", "RoStudio", "custom:rostudio", "rostud.io"],
  ["telosforge", "TelosForge", "custom:telosforge", "telosforge.dev"],
  ["framewisp", "Framewisp", "custom:framewisp", "framewisp.com"],
]) PRESETS.push(row);
GROUPS.roblox = "robloxstudio lemonade agilebot rostudio telosforge framewisp";
PRESETS.push(["recursive", "Recursive", "custom:recursive", "recursive.com"]);
GROUPS.more += " recursive";

// AI tools: "lobe:" marks come from @lobehub/icons-static-svg (MIT), the rest from Simple Icons.
const AI_TOOLS = `
openai|OpenAI|lobe:openai|openai.com
codex|Codex|lobe:codex|openai.com/codex
claudecode|Claude Code|Claudecode|claude.com/product/claude-code
geminicli|Gemini CLI|lobe:geminicli|github.com/google-gemini/gemini-cli
cline|Cline|Cline|cline.bot
roocode|Roo Code|lobe:roocode|roocode.com
kilocode|Kilo Code|lobe:kilocode|kilocode.ai
opencode|OpenCode|Opencode|opencode.ai
openhands|OpenHands|lobe:openhands|openhands.dev
antigravity|Antigravity|lobe:antigravity|antigravity.google
trae|Trae|lobe:trae|trae.ai
kiro|Kiro|lobe:kiro|kiro.dev
lovable|Lovable|lobe:lovable|lovable.dev
v0|v0|V0|v0.app
devin|Devin|lobe:devin|devin.ai
goose|goose|lobe:goose|github.com/block/goose
junie|Junie|lobe:junie|jetbrains.com/junie
openclaw|OpenClaw|lobe:openclaw|openclaw.ai
manus|Manus|lobe:manus|manus.im
openrouter|OpenRouter|Openrouter|openrouter.ai
grok|Grok|lobe:grok|grok.com
qwen|Qwen|Qwen|qwen.ai
kimi|Kimi|lobe:kimi|kimi.com
minimax|MiniMax|Minimax|minimax.io
zai|Z.ai|lobe:zai|z.ai
cohere|Cohere|lobe:cohere|cohere.com
groq|Groq|lobe:groq|groq.com
lmstudio|LM Studio|Lmstudio|lmstudio.ai
openwebui|Open WebUI|lobe:openwebui|openwebui.com
comfyui|ComfyUI|lobe:comfyui|comfy.org
dify|Dify|Dify|dify.ai
firecrawl|Firecrawl|lobe:firecrawl|firecrawl.dev
midjourney|Midjourney|lobe:midjourney|midjourney.com
runway|Runway|lobe:runway|runwayml.com
meshy|Meshy|lobe:meshy|meshy.ai
`.trim().split("\n").map((l) => l.split("|"));
PRESETS.push(...AI_TOOLS);
GROUPS.aitools = AI_TOOLS.map((row) => row[0]).join(" ");

// 1.1.0: AI model makers and providers (Lobe Icons, MIT) and coins (cryptocurrency-icons, CC0).
const readRows = (file) =>
  fs.readFileSync(path.join(__dirname, file), "utf8").split("\n").filter((l) => l.trim() && !l.startsWith("#")).map((l) => l.split("|").map((x) => x.trim()));
for (const file of ["presets-ai-models.txt", "presets-crypto.txt"]) {
  for (const [key, name, spec, url, group] of readRows(file)) {
    if (!/^[a-z][a-z0-9]*$/.test(key) || RESERVED.has(key)) throw new Error(`Bad preset key: ${key}`);
    PRESETS.push([key, name, spec, url]);
    GROUPS[group] = GROUPS[group] ? GROUPS[group] + " " + key : key;
  }
}
const CRYPTO = JSON.parse(fs.readFileSync(require.resolve("@iconify-json/cryptocurrency/icons.json"), "utf8")).icons;

function lobe(slug) {
  const svg = fs.readFileSync(require.resolve(`@lobehub/icons-static-svg/icons/${slug}.svg`), "utf8");
  const root = svg.match(/<svg[^>]*>/)[0];
  let body = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/<title>[\s\S]*?<\/title>/, "");
  // A clip that only covers the whole canvas does nothing: drop it so no ids end up on the page.
  body = body
    .replace(/<defs><clipPath id="[^"]*"><(?:rect|path)[^>]*(?:\/>|><\/(?:rect|path)>)<\/clipPath><\/defs>/g, "")
    .replace(/ clip-path="url\(#[^)]*\)"/g, "");
  if (/\sid=|url\(#/.test(body)) throw new Error(`Icon ${slug} uses ids, which would clash on a page`);
  return {
    viewBox: root.match(/viewBox="([^"]+)"/)[1],
    inner: /fill-rule="evenodd"/.test(root) ? `<g fill-rule="evenodd">${body}</g>` : body,
  };
}

const DOT_SUFFIXES = "js io com net org ai dev app ws fm at ch ru lv to sc me tv cc blog chat rs fyi x inet".split(" ");
const DOT_RE = new RegExp(`^(.+?)dot(${DOT_SUFFIXES.join("|")})$`);

function prettyName(slug, reactName) {
  const m = slug.match(DOT_RE);
  if (!m) return reactName;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  return `${cap(m[1])}.${m[2]}`;
}

function parse(Comp) {
  const markup = renderToStaticMarkup(React.createElement(Comp));
  return {
    viewBox: markup.match(/viewBox="([^"]+)"/)[1],
    inner: markup.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, ""),
  };
}

const presetBySlug = new Map();
const presetKeys = [];
const platformLines = [];
const platformTypes = [];

const extraBrands = {}; // brands that are not in Simple Icons but are presets

for (const [key, name, spec, url] of PRESETS) {
  let icon;
  if (spec === "text:") {
    presetKeys.push(key);
    platformLines.push(`export const ${key} = /* @__PURE__ */ ({ name: ${JSON.stringify(name)}, url: ${JSON.stringify(fullUrl(url))} });`);
    platformTypes.push(`export declare const ${key}: BrandIconsItem;`);
    continue;
  }
  if (spec.startsWith("lobe:")) {
    icon = lobe(spec.slice(5));
    extraBrands[key] = [name, icon.viewBox, icon.inner, fullUrl(url)];
  } else if (spec.startsWith("crypto:")) {
    const c = CRYPTO[spec.slice(7)];
    if (!c || /\sid=|url\(#|<defs|<style|<image|Gradient|<mask|<clipPath|<use/.test(c.body)) throw new Error(`No usable coin icon for preset ${key}`);
    icon = { viewBox: "0 0 32 32", inner: c.body };
    extraBrands[key] = [name, icon.viewBox, icon.inner, fullUrl(url)];
  } else if (spec.startsWith("custom:")) {
    icon = CUSTOM[spec.slice(7)];
    if (!icon) throw new Error(`No custom icon for preset ${key}`);
    extraBrands[key] = [name, icon.viewBox, icon.inner, fullUrl(url)];
  } else if (spec.startsWith("fa6:")) {
    if (!FA[spec.slice(4)]) throw new Error(`No Font Awesome icon for preset ${key}`);
    const { viewBox, inner } = parse(FA[spec.slice(4)]);
    icon = { viewBox, inner };
    extraBrands[key] = [name, viewBox, inner, fullUrl(url)];
  } else {
    const slug = spec.split(",").find((s) => Si["Si" + s]);
    if (!slug) throw new Error(`No icon for preset ${key}`);
    icon = parse(Si["Si" + slug]);
    presetBySlug.set(slug.toLowerCase(), { name, url: fullUrl(url) });
  }
  presetKeys.push(key);
  platformLines.push(
    `export const ${key} = /* @__PURE__ */ item(${JSON.stringify(name)}, ${JSON.stringify(fullUrl(url))}, ${JSON.stringify(icon.viewBox)}, ${JSON.stringify(icon.inner)});`,
  );
  platformTypes.push(`export declare const ${key}: BrandIconsItem;`);
}

for (const [group, keys] of Object.entries(GROUPS)) {
  for (const k of keys.split(" ")) if (!presetKeys.includes(k)) throw new Error(`Group ${group}: unknown preset ${k}`);
}
{ const seen = new Set(); for (const k of presetKeys) { if (seen.has(k)) throw new Error(`Duplicate preset key: ${k}`); seen.add(k); } }
const names = PRESETS.map((p) => p[1].toLowerCase());
if (new Set(names).size !== names.length) throw new Error("Duplicate preset name");
const grouped = Object.values(GROUPS).flatMap((v) => v.split(" "));
if (grouped.length !== presetKeys.length || new Set(grouped).size !== presetKeys.length) {
  throw new Error("Groups must cover every preset exactly once");
}

fs.writeFileSync(
  path.join(dist, "platforms.js"),
  `import { jsx } from "react/jsx-runtime";

const item = (name, url, viewBox, html) => ({
  name,
  ...(url ? { url } : {}),
  icon: jsx("svg", { viewBox, fill: "currentColor", dangerouslySetInnerHTML: { __html: html } }),
});

${platformLines.join("\n")}

export const allPlatforms = /* @__PURE__ */ (() => [${presetKeys.join(", ")}])();

export const groups = /* @__PURE__ */ (() => ({
${Object.entries(GROUPS).map(([g, keys]) => `  ${g}: [${keys.split(" ").join(", ")}],`).join("\n")}
}))();
`,
);
fs.writeFileSync(
  path.join(dist, "platforms.d.ts"),
  `import type { BrandIconsItem } from "./index.js";

${platformTypes.join("\n")}

export declare const allPlatforms: BrandIconsItem[];

export declare const groups: {
${Object.keys(GROUPS).map((g) => `  ${g}: BrandIconsItem[];`).join("\n")}
};
`,
);

// all brands
const data = {};
for (const exportName of Object.keys(Si).filter((k) => k.startsWith("Si")).sort()) {
  const slug = exportName.slice(2).toLowerCase();
  const { viewBox, inner } = parse(Si[exportName]);
  const preset = presetBySlug.get(slug);
  const entry = [preset ? preset.name : prettyName(slug, exportName.slice(2)), viewBox, inner];
  if (preset) entry.push(preset.url);
  data[slug] = entry;
}

for (const [k, entry] of Object.entries(extraBrands)) {
  if (data[k]) throw new Error(`Brand key clash: ${k}`);
  data[k] = entry;
}

fs.writeFileSync(
  path.join(dist, "all.js"),
  `import { jsx } from "react/jsx-runtime";

// key (Simple Icons slug) -> [name, viewBox, svg inner markup, url?]
const data = ${JSON.stringify(data).replace(/<\//g, "<\\/")};

export const brandKeys = Object.freeze(Object.keys(data));

const has = (key) => Object.prototype.hasOwnProperty.call(data, key);

/** "Next.js" -> "nextdotjs", "C++" -> "cplusplus", "AT&T" -> "atandt" (Simple Icons slug rules). */
export function normalizeKey(input) {
  return String(input)
    .normalize("NFD")
    .replace(/[\\u0300-\\u036f]/g, "")
    .toLowerCase()
    .replace(/\\+/g, "plus")
    .replace(/\\./g, "dot")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");
}

// "nextjs" works as an alias of "nextdotjs", "nodejs" of "nodedotjs"...
const DOT_RE = /^(.+?)dot(${DOT_SUFFIXES.join("|")})$/;
const aliasOf = new Map(); // key -> alias
const keyOfAlias = new Map(); // alias -> key
for (const k of brandKeys) {
  const m = k.match(DOT_RE);
  if (!m) continue;
  const alias = m[1] + m[2];
  if (has(alias) || keyOfAlias.has(alias)) continue;
  aliasOf.set(k, alias);
  keyOfAlias.set(alias, k);
}

// Curated names also work: "CockroachDB" -> "cockroachlabs", "Rails" -> "rubyonrails".
const keyOfName = new Map(); // normalized curated name -> key
const nameOfKey = new Map(); // key -> normalized curated name
for (const k of brandKeys) {
  if (data[k].length !== 4) continue;
  const n = normalizeKey(data[k][0]);
  if (n === k || has(n) || keyOfAlias.has(n) || keyOfName.has(n)) continue;
  keyOfName.set(n, k);
  nameOfKey.set(k, n);
}

function resolve(input) {
  const key = normalizeKey(input);
  if (has(key)) return key;
  if (keyOfAlias.has(key)) return keyOfAlias.get(key);
  return keyOfName.has(key) ? keyOfName.get(key) : null;
}

export function hasBrand(key) {
  return resolve(key) !== null;
}

export function searchBrands(query, limit = 20) {
  const q = normalizeKey(query);
  if (!q) return [];
  const ranked = [];
  for (const key of brandKeys) {
    const alias = aliasOf.get(key);
    let at = key.indexOf(q);
    let len = key.length; // length of the form that matched, so "nextjs" beats "nextcloud" for "next"
    for (const form of [alias, nameOfKey.get(key)]) {
      if (!form) continue;
      const a = form.indexOf(q);
      if (a !== -1 && (at === -1 || a < at || (a === at && form.length < len))) {
        at = a;
        len = form.length;
      }
    }
    if (at === -1) continue;
    const popular = data[key].length === 4; // curated presets rank first
    const exact = key === q || alias === q || nameOfKey.get(key) === q;
    ranked.push([exact ? 0 : at === 0 ? (popular ? 1 : 2) : popular ? 3 : 4, len, key]);
  }
  ranked.sort((a, b) => a[0] - b[0] || a[1] - b[1] || (a[2] < b[2] ? -1 : 1));
  return ranked.slice(0, Math.max(0, limit)).map((r) => r[2]);
}

function distance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
}

function suggest(input) {
  const q = normalizeKey(input);
  if (!q) return [];
  const hits = searchBrands(input, 5);
  const prefixed = hits.filter((k) => k.startsWith(q) || (aliasOf.get(k) || "").startsWith(q));
  const max = q.length <= 4 ? 1 : 2;
  const found = [];
  for (const key of brandKeys) {
    let best = Infinity;
    for (const form of aliasOf.has(key) ? [key, aliasOf.get(key)] : [key]) {
      if (Math.abs(form.length - q.length) <= max) best = Math.min(best, distance(form, q));
    }
    if (best <= max) found.push([best, key]);
  }
  const popular = (k) => (data[k].length === 4 ? 0 : 1);
  found.sort((a, b) => a[0] - b[0] || popular(a[1]) - popular(b[1]) || (a[1] < b[1] ? -1 : 1));
  const all = [...new Set([...found.map((f) => f[1]), ...prefixed])];
  return (all.length ? all : hits).slice(0, 5);
}

export function brand(input, overrides) {
  const key = resolve(input);
  if (key === null) {
    const hints = suggest(input);
    throw new Error(
      \`[logobrand] Unknown brand "\${input}".\` + (hints.length ? \` Did you mean: \${hints.join(", ")}?\` : "") +
        \` Games and apps live in logobrand/games, logobrand/indonesia and logobrand/apps.\`,
    );
  }
  const [name, viewBox, html, url] = data[key];
  const result = {
    name,
    icon: jsx("svg", { viewBox, fill: "currentColor", dangerouslySetInnerHTML: { __html: html } }),
  };
  if (url) result.url = url;
  if (overrides) {
    for (const [k, v] of Object.entries(overrides)) if (v !== undefined) result[k] = v;
    // Your own logo file replaces the bundled icon (an item with both would show the icon).
    // Pass \`icon\` too if you really want both fields on the item.
    const img = overrides.image;
    const hasImage = typeof img === "string" ? img !== "" : !!(img && typeof img === "object" && typeof img.src === "string" && img.src);
    if (hasImage && overrides.icon === undefined) delete result.icon;
  }
  return result;
}

export function brands(inputs) {
  return inputs.map((input) => brand(input));
}
`,
);
fs.writeFileSync(
  path.join(dist, "all.d.ts"),
  `import type { BrandIconsItem } from "./index.js";

/** Every available Simple Icons slug. */
export declare const brandKeys: readonly string[];

/** "Next.js" -> "nextdotjs", "C++" -> "cplusplus". */
export declare function normalizeKey(input: string): string;

export declare function hasBrand(key: string): boolean;

/** Search by name or slug. Returns slugs, best match first. */
export declare function searchBrands(query: string, limit?: number): string[];

/** Get one brand as an item. Accepts a slug or a name ("nextdotjs", "Next.js"). Throws when unknown. */
export declare function brand(key: string, overrides?: Partial<BrandIconsItem>): BrandIconsItem;

/** Get several brands at once. Throws when one is unknown. */
export declare function brands(keys: string[]): BrandIconsItem[];
`,
);
console.log(`presets: ${presetKeys.length}, brands: ${Object.keys(data).length}`);
require("./gen-packs.cjs");

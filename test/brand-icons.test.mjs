import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BrandIcons } from "../dist/index.js";
import DefaultExport from "../dist/index.js";
import * as platforms from "../dist/platforms.js";
import { brand, brands, brandKeys, hasBrand, searchBrands, normalizeKey } from "../dist/all.js";

// Presets without a logo file render as a name only (none right now).
const TEXT_ONLY = new Set([]);
const icon = h("svg", { viewBox: "0 0 24 24" });
const render = (props) => renderToStaticMarkup(h(BrandIcons, props));
const count = (html, re) => (html.match(re) || []).length;

// Capture React warnings (key warnings, invalid props...) during a render.
function withConsoleErrors(fn) {
  const errors = [];
  const original = console.error;
  console.error = (...args) => errors.push(args.join(" "));
  try {
    return [fn(), errors];
  } finally {
    console.error = original;
  }
}

test("renders items and safe links", () => {
  const html = render({ items: [{ name: "React", icon, url: "https://react.dev" }, { name: "Lucide", icon }] });
  assert.match(html, /<section[^>]*class="bi"/);
  assert.match(html, /<a class="bi-item" href="https:\/\/react.dev" target="_blank" rel="noopener noreferrer"/);
  assert.equal(count(html, /<li>/g), 2);
  assert.match(html, /data-theme="dark"/);
  assert.match(html, /data-variant="grid"/);
});

test("default export is the same component", () => {
  assert.equal(DefaultExport, BrandIcons);
});

test("renders nothing for empty, missing or invalid items", () => {
  for (const items of [[], undefined, null, "x", 5, {}, [null, undefined, 3]]) {
    assert.equal(render({ items }), "", `items=${JSON.stringify(items)}`);
  }
  assert.equal(renderToStaticMarkup(h(BrandIcons)), "");
});

test("blocks unsafe URLs but keeps safe ones", () => {
  const bad = ["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,x", "//evil.com", "vbscript:x", "ftp://x.com", "evil.com"];
  for (const url of bad) {
    const html = render({ items: [{ name: "X", url }] });
    assert.doesNotMatch(html, /href=/, `blocked: ${url}`);
    assert.match(html, /<span class="bi-item"/);
  }
  const good = ["https://a.com", "http://a.com", " https://a.com ", "mailto:a@b.com", "/docs", "#top", "./docs", "../docs", "?tab=1"];
  for (const url of good) {
    assert.match(render({ items: [{ name: "X", url }] }), /href="/, `allowed: ${url}`);
  }
});

test("escapes item names", () => {
  const html = render({ items: [{ name: "<script>alert(1)</script>" }] });
  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /&lt;script&gt;/);
});

test("showNames=false keeps items accessible", () => {
  const html = render({ showNames: false, items: [{ name: "React", icon, url: "https://react.dev" }, { name: "Lucide", icon }] });
  assert.doesNotMatch(html, /bi-name/);
  assert.match(html, /<a class="bi-item"[^>]*aria-label="React"/);
  assert.match(html, /<span class="bi-item" role="img" aria-label="Lucide"/);
});

test("item without icon still shows its name when showNames=false", () => {
  const html = render({ showNames: false, items: [{ name: "Only text" }] });
  assert.match(html, /bi-name">Only text</);
  assert.doesNotMatch(html, /role="img"/);
});

test("image logos render as img", () => {
  const html = render({ items: [{ name: "Mine", image: "/logo.png" }] });
  assert.match(html, /<img src="\/logo.png" alt=""/);
  const both = render({ items: [{ name: "Both", icon, image: "/logo.png" }] });
  assert.doesNotMatch(both, /<img/);
});

test("invalid theme and variant fall back safely", () => {
  const html = render({ theme: "neon", variant: "carousel", items: [{ name: "X" }] });
  assert.match(html, /data-theme="dark"/);
  assert.match(html, /data-variant="grid"/);
  for (const theme of ["light", "auto", "transparent"]) {
    assert.match(render({ theme, items: [{ name: "X" }] }), new RegExp(`data-theme="${theme}"`));
  }
});

test("title feature is removed: old props render nothing", () => {
  const html = render({ items: [{ name: "X" }], title: "Built With", titleAs: "h2" });
  assert.doesNotMatch(html, /Built With|bi-title|title=|titleAs|<h2|aria-label/i);
});

test("numeric props are clamped or fall back", () => {
  const style = (props) => render({ items: [{ name: "X" }], ...props }).match(/style="([^"]*)"/)[1];
  assert.match(style({ columns: 4 }), /--bi-cols:4;--bi-cols-md:3;--bi-cols-sm:2/);
  assert.match(style({ columns: 1 }), /--bi-cols:1;--bi-cols-md:1;--bi-cols-sm:1/);
  assert.match(style({ columns: 0 }), /--bi-cols:1;/);
  assert.match(style({ columns: 99 }), /--bi-cols:8;/);
  assert.match(style({ columns: 3.9 }), /--bi-cols:3;/);
  assert.match(style({ columns: "abc" }), /--bi-cols:6;/);
  assert.match(style({ columns: NaN }), /--bi-cols:6;/);
  assert.match(style({ columns: -5 }), /--bi-cols:1;/);
  assert.match(style({ size: 32 }), /--bi-icon:32px/);
  assert.match(style({ size: 1000 }), /--bi-icon:128px/);
  assert.match(style({ size: -3 }), /--bi-icon:8px/);
  assert.match(style({ size: "x" }), /--bi-icon:24px/);
  assert.match(style({ speed: 60 }), /--bi-speed:60s/);
  assert.match(style({ speed: 0 }), /--bi-speed:5s/);
  assert.match(style({ speed: Infinity }), /--bi-speed:40s/);
});

test("style, className and rest props are merged", () => {
  const html = render({
    items: [{ name: "X" }],
    className: "custom",
    style: { color: "red", "--bi-bg": "#000" },
    id: "stack",
    "data-testid": "wall",
    "aria-label": "Our stack",
  });
  assert.match(html, /class="bi custom"/);
  assert.match(html, /id="stack"/);
  assert.match(html, /data-testid="wall"/);
  assert.match(html, /aria-label="Our stack"/);
  assert.match(html, /color:red/);
  assert.match(html, /--bi-bg:#000/);
  assert.match(html, /--bi-cols:6/);
});

test("bordered and reverse set data attributes", () => {
  const html = render({ items: [{ name: "X" }], bordered: false, reverse: true });
  assert.match(html, /data-bordered="false"/);
  assert.match(html, /data-reverse="true"/);
  const normal = render({ items: [{ name: "X" }] });
  assert.doesNotMatch(normal, /data-bordered|data-reverse/);
});

const units = (html) => count(html, /<ul /g);
const WIDE = 3840; // one half of the track must cover a 4K screen

test("marquee: seamless loop, only the first copy is accessible", () => {
  const items = Array.from({ length: 20 }, (_, i) => ({ name: `N${i}`, icon, url: "https://a.com" }));
  const html = render({ items, variant: "marquee" });
  const total = units(html);
  assert.equal(total % 2, 0, "two equal halves");
  assert.equal(count(html, /<ul class="bi-unit" aria-hidden="true"/g), total - 1);
  assert.match(html, /<ul class="bi-unit" role="list"><li>/); // the first copy is not hidden
  assert.equal(count(html, /tabindex="-1"/g), 20 * (total - 1));
  assert.match(html, /data-variant="marquee"/);
  assert.doesNotMatch(html, /bi-list/);
});

test("marquee: one half of the track always covers a wide screen (no blank gap at the loop end)", () => {
  for (const n of [1, 2, 3, 12, 20, 40, 3000]) {
    for (const size of [8, 24, 64, 128]) {
      for (const gap of [undefined, 8, 56, 200]) {
        const items = Array.from({ length: n }, (_, i) => ({ name: `N${i}` }));
        const html = render({ items, variant: "marquee", display: "icon", size, gap });
        const reps = units(html) / 2;
        assert.ok(Number.isInteger(reps) && reps >= 1, `n=${n} size=${size} gap=${gap}`);
        const itemWidth = size + (gap ?? 56);
        // Either the half is wide enough, or the list alone is already wider than the target.
        assert.ok(reps * n * itemWidth >= WIDE, `n=${n} size=${size} gap=${gap}: ${reps} reps cover ${reps * n * itemWidth}px`);
        // ...and it is not repeated more than needed.
        assert.ok(reps === 1 || (reps - 1) * n * itemWidth < WIDE, `n=${n} size=${size} gap=${gap}: too many copies`);
      }
    }
  }
});

test("marquee: the scroll speed does not depend on how often the list is repeated", () => {
  const loopOldReps = (n) => Math.max(1, Math.ceil(12 / n));
  for (const n of [1, 3, 12, 20, 40]) {
    const items = Array.from({ length: n }, (_, i) => ({ name: `N${i}` }));
    for (const display of ["icon", "cover"]) {
      const html = render({ items, variant: "marquee", display, speed: 40 });
      const reps = units(html) / 2;
      const seconds = Number(html.match(/--bi-speed:([\d.]+)s/)[1]);
      // items per second as the earlier layout drew it: loopOldReps * n items in `speed` seconds
      const before = (loopOldReps(n) * n) / 40;
      const now = (reps * n) / seconds;
      assert.ok(Math.abs(now - before) / before < 0.01, `n=${n} ${display}: ${now} vs ${before}`);
    }
  }
  // the grid keeps the plain value
  assert.match(render({ items: [{ name: "A" }], speed: 90 }), /--bi-speed:90s/);
});

test("marquee: repeats short lists, a single item still loops", () => {
  const html = render({ items: [{ name: "A" }, { name: "B" }, { name: "C" }], variant: "marquee" });
  assert.ok(units(html) >= 8);
  assert.equal(count(html, /aria-hidden="true"/g), units(html) - 1 + count(html, /<span class="bi-icon" aria-hidden/g));
  const one = render({ items: [{ name: "A" }], variant: "marquee" });
  assert.ok(units(one) >= 24);
});

test("gap prop sets --bi-gap only when given, and is clamped", () => {
  const style = (props) => render({ items: [{ name: "X" }], ...props }).match(/style="([^"]*)"/)[1];
  assert.doesNotMatch(style({}), /--bi-gap/);
  assert.doesNotMatch(style({ variant: "marquee" }), /--bi-gap/); // your own CSS variable keeps working
  assert.match(style({ gap: 72 }), /--bi-gap:72px/);
  assert.match(style({ gap: 1 }), /--bi-gap:8px/);
  assert.match(style({ gap: 9999 }), /--bi-gap:200px/);
  assert.match(style({ gap: "abc" }), /--bi-gap:56px/);
  assert.doesNotMatch(style({ gap: "" }), /--bi-gap/);
});

test("pauseOnHover=false sets data-pause, the default does not", () => {
  assert.match(render({ items: [{ name: "X" }], pauseOnHover: false }), /data-pause="false"/);
  assert.doesNotMatch(render({ items: [{ name: "X" }] }), /data-pause/);
  assert.doesNotMatch(render({ items: [{ name: "X" }], pauseOnHover: true }), /data-pause/);
});

test("only absolute web links open in a new tab", () => {
  const link = (url) => render({ items: [{ name: "X", url }] }).match(/<a [^>]*>/)[0];
  for (const url of ["https://a.com", "http://a.com", " HTTPS://a.com "]) {
    assert.match(link(url), /target="_blank" rel="noopener noreferrer"/, url);
  }
  for (const url of ["#top", "/docs", "mailto:a@b.com"]) {
    assert.doesNotMatch(link(url), /target=|rel=/, url);
    assert.match(link(url), /href="/, url);
  }
});

test("lists keep their list role (Safari and VoiceOver drop it with list-style: none)", () => {
  assert.match(render({ items: [{ name: "X" }] }), /<ul class="bi-list" role="list">/);
  assert.match(render({ items: [{ name: "X" }], variant: "marquee" }), /<ul class="bi-unit" role="list">/);
});

test("image accepts a URL or an object with src (Next.js static import)", () => {
  assert.match(render({ items: [{ name: "A", image: { src: "/_next/static/a.png", width: 10, height: 10 } }] }), /<img src="\/_next\/static\/a.png" alt=""/);
  for (const image of [{}, { src: 5 }, { src: "" }, "", 5, null, []]) {
    const html = render({ items: [{ name: "A", image }] });
    assert.doesNotMatch(html, /<img/, JSON.stringify(image));
    assert.match(html, /bi-name">A</, JSON.stringify(image)); // falls back to the name
  }
});

test("duplicate names do not trigger React warnings", () => {
  const items = [{ name: "Same", icon }, { name: "Same", icon }, { name: "Same", icon }];
  for (const variant of ["grid", "marquee"]) {
    const [, errors] = withConsoleErrors(() => render({ items, variant }));
    assert.deepEqual(errors, [], variant);
  }
});

test("no React warnings for every option combination", () => {
  const items = [{ name: "A", icon, url: "https://a.com" }, { name: "B", image: "/b.png" }, { name: "C" }];
  const [, errors] = withConsoleErrors(() => {
    for (const theme of ["dark", "light", "auto", "transparent"])
      for (const variant of ["grid", "marquee"])
        for (const display of [undefined, "cover", "icon"])
          for (const transparent of [false, true])
            render({ items, theme, variant, display, transparent, columns: 4, size: 32, reverse: true, bordered: false });
  });
  assert.deepEqual(errors, []);
});

test("output is deterministic (hydration safe)", () => {
  const items = [{ name: "A", icon, url: "https://a.com" }, { name: "B" }];
  for (const variant of ["grid", "marquee"]) {
    assert.equal(render({ items, variant }), render({ items, variant }));
  }
});

test("platforms: exactly 3371 presets, unique, complete and grouped exactly once", () => {
  const { allPlatforms, groups } = platforms;
  assert.equal(allPlatforms.length, 3371);
  assert.equal(new Set(allPlatforms.map((p) => p.name)).size, 3371);
  for (const p of allPlatforms) {
    assert.ok(p.name, p.name);
    if (TEXT_ONLY.has(p.name)) { assert.ok(!p.icon && !p.image, p.name); continue; }
    assert.ok(p.icon || p.image, p.name);
    if (!p.url) assert.ok(platforms.groups.crypto.includes(p), `${p.name} has no link`); // coins have no single official site
    else assert.match(p.url, /^https:\/\/[a-z0-9.-]+/i, p.name);
    if (!p.icon) {
      assert.match(p.image, /^https:\/\//, p.name);
      continue;
    }
    assert.match(p.icon.props.viewBox, /^-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+$/, p.name);
    assert.ok(p.icon.props.dangerouslySetInnerHTML.__html.length > 20, p.name);
  }
  const grouped = Object.values(groups).flat();
  assert.equal(grouped.length, 3371);
  assert.equal(new Set(grouped).size, 3371);
  assert.deepEqual(new Set(grouped), new Set(allPlatforms));
  assert.deepEqual(Object.keys(groups), ["frontend", "mobile", "backend", "database", "hosting", "devops", "testing", "ai", "services", "cms", "payments", "security", "analytics", "communication", "productivity", "design", "os", "editors", "community", "more", "roblox", "aitools", "aimodels", "crypto"]);
  assert.equal(platforms.nextjs.name, "Next.js");
});

test("platforms: extended presets are real brands with their own icon and a clean https link", () => {
  const entries = Object.entries(platforms).filter(([, v]) => v && v.name);
  assert.equal(entries.length, 3371);
  const markup = new Map();
  for (const [key, item] of entries) {
    assert.match(key, /^[a-z][a-z0-9]*$/, key);
    if (TEXT_ONLY.has(item.name)) { assert.equal(new URL(item.url).protocol, "https:", key); continue; }
    const html = item.icon ? item.icon.props.dangerouslySetInnerHTML.__html : item.image;
    assert.ok(!markup.has(html), `${key} reuses the icon of ${markup.get(html)}`);
    markup.set(html, key);
    if (!item.url) { assert.ok(platforms.groups.crypto.includes(item), key); continue; }
    assert.doesNotThrow(() => new URL(item.url), key);
    assert.equal(new URL(item.url).protocol, "https:", key);
  }
  assert.equal(platforms.rust.name, "Rust");
  assert.equal(platforms.cplusplus.name, "C++");
  assert.equal(platforms.onepassword.name, "1Password");
  assert.equal(platforms.turborepo.url, "https://turborepo.dev");
  assert.ok(platforms.groups.payments.includes(platforms.paddle));
  assert.ok(platforms.groups.ai.includes(platforms.pytorch));
  // brands Simple Icons no longer ships must not sneak back in as look-alikes
  for (const gone of ["slack", "twilio", "adobe", "linkedin"]) assert.equal(platforms[gone], undefined, gone);
});

test("platforms: Polar (polarsh) and AWS are real presets, not look-alikes", () => {
  const { polarsh, aws, groups } = platforms;
  assert.equal(polarsh.name, "Polar");
  assert.equal(polarsh.url, "https://polar.sh");
  const polarSvg = polarsh.icon.props.dangerouslySetInnerHTML.__html;
  assert.match(polarSvg, /^<path d="M139\.50 117\.29L/); // current mark from polarsource/polar
  assert.doesNotMatch(polarSvg, /stroke=/); // filled shape, not the old outline globe
  assert.equal((polarSvg.match(/<path /g) || []).length, 1);
  assert.equal(polarsh.icon.props.viewBox, "-14.29 0 310 310");
  assert.ok(groups.services.includes(polarsh));
  assert.equal(aws.name, "AWS");
  assert.equal(aws.icon.props.viewBox, "0 0 640 512");
  assert.ok(groups.hosting.includes(aws));
  // the icon must not be the unrelated "Polars" dataframe logo
  assert.notEqual(polarSvg, brand("polars").icon.props.dangerouslySetInnerHTML.__html);
  assert.equal(brand("polarsh").name, "Polar");
  assert.equal(brand("aws").url, "https://aws.amazon.com");
});

test("all: brand lookup by slug or name", () => {
  assert.ok(brandKeys.length >= 4000);
  assert.ok(Object.isFrozen(brandKeys));
  assert.equal(brand("nextdotjs").name, "Next.js");
  assert.equal(brand("Next.js").name, "Next.js");
  assert.equal(brand("  NEXT.JS ").name, "Next.js");
  assert.equal(brand("Node.js").url, "https://nodejs.org");
  assert.ok(brand("C++").icon);
  assert.ok(brand("AT&T").icon);
  assert.equal(brand("devdotto").name, "Dev.to");
  assert.equal(brand("godotengine").name, "Godot Engine"); // "dot" inside a word is left alone: the slug is not split
  assert.equal(hasBrand("godotengine"), true);
  assert.equal(normalizeKey("Café"), "cafe");
});

test("all: curated names resolve even when the slug differs", () => {
  assert.equal(brand("CockroachDB").url, brand("cockroachlabs").url);
  assert.equal(brand("Rails").name, "Rails");
  assert.equal(hasBrand("Tor"), true);
  assert.equal(searchBrands("cockroachdb")[0], "cockroachlabs");
});

test("all: overrides, errors and search", () => {
  assert.equal(brand("lucide", { name: "Lucide Icons" }).name, "Lucide Icons");
  assert.equal(brand("lucide", { name: undefined }).name, "Lucide");
  assert.equal(brand("lucide", { url: "https://lucide.dev" }).url, "https://lucide.dev");
  for (const bad of ["definitely-not-a-brand", "constructor", "__proto__", "toString", "", "   "]) {
    assert.throws(() => brand(bad), /Unknown brand/, bad);
    assert.equal(hasBrand(bad), false, bad);
  }
  assert.throws(() => brand("nexjs"), /Did you mean: .*nextdotjs/);
  assert.throws(() => brand("hjsdkqwzx"), (e) => /Unknown brand/.test(e.message) && !/Did you mean/.test(e.message));
  // aliases without "dot"
  assert.equal(brand("nextjs").name, "Next.js");
  assert.equal(brand("nodejs").name, "Node.js");
  assert.equal(brand("vuejs").name, "Vue.js");
  assert.equal(hasBrand("nextjs"), true);
  assert.equal(searchBrands("nextjs")[0], "nextdotjs");
  assert.equal(brand("dotenv").name, "Dotenv"); // real keys always win over aliases
  assert.equal(hasBrand("React"), true);
  assert.equal(searchBrands("next")[0], "nextdotjs");
  assert.equal(searchBrands("git")[0], "git");
  assert.deepEqual(searchBrands(""), []);
  assert.deepEqual(searchBrands("zzzzqq"), []);
  assert.equal(searchBrands("a", 3).length, 3);
  assert.deepEqual(searchBrands("react", 0), []);
  assert.deepEqual(brands(["react", "Vue.js"]).map((b) => b.name), ["React", "Vue.js"]);
  assert.throws(() => brands(["react", "nope-nope-nope"]), /Unknown brand/);
});

test("every one of the brands renders in grid and marquee without warnings", () => {
  const items = brandKeys.map((k) => brand(k));
  assert.equal(items.length, brandKeys.length);
  const [out, errors] = withConsoleErrors(() => [
    render({ items }),
    render({ items, variant: "marquee" }),
  ]);
  assert.deepEqual(errors, []);
  assert.equal(count(out[0], /<svg/g), brandKeys.length);
  assert.equal(count(out[1], /<svg/g), brandKeys.length * 2);
  for (const html of out) assert.doesNotMatch(html, /<\/script/i);
});

test("styles.css is well formed and has what the component needs", () => {
  const css = readFileSync(new URL("../dist/styles.css", import.meta.url), "utf8");
  assert.equal(count(css, /\{/g), count(css, /\}/g));
  for (const needle of ['data-transparent="true"', "@keyframes bi-scroll", "prefers-reduced-motion", 'data-theme="light"', 'data-theme="auto"', 'data-theme="transparent"', ".bi-marquee", ".bi-unit", "--bi-cols-sm"]) {
    assert.ok(css.includes(needle), needle);
  }
});

test("display: cover shows names, icon is icon-only and stays accessible", () => {
  const items = [{ name: "React", icon, url: "https://react.dev" }, { name: "Lucide", icon }];
  for (const props of [{}, { display: "cover" }, { display: "cover", showNames: false }]) {
    const html = render({ items, ...props });
    assert.equal(count(html, /bi-name/g), 2, JSON.stringify(props));
    assert.doesNotMatch(html, /role="img"/);
  }
  for (const props of [{ display: "icon" }, { display: "icon", showNames: true }, { showNames: false }, { display: "bogus", showNames: false }]) {
    const html = render({ items, ...props });
    assert.equal(count(html, /bi-name/g), 0, JSON.stringify(props));
    assert.match(html, /<a class="bi-item"[^>]*aria-label="React"/);
    assert.match(html, /role="img" aria-label="Lucide"/);
  }
  assert.equal(count(render({ items, display: "bogus" }), /bi-name/g), 2); // unknown value falls back to the default
  const marquee = render({ items, display: "icon", variant: "marquee" });
  assert.equal(count(marquee, /bi-name/g), 0);
  assert.ok(count(marquee, /aria-label="React"/g) >= 1);
});

test("transparent: transparent background in any theme", () => {
  for (const theme of ["dark", "light", "auto", "transparent"]) {
    assert.match(render({ items: [{ name: "X" }], theme, transparent: true }), /data-transparent="true"/, theme);
    assert.doesNotMatch(render({ items: [{ name: "X" }], theme }), /data-transparent/, theme);
  }
  assert.doesNotMatch(render({ items: [{ name: "X" }], transparent: false }), /data-transparent/);
});

test("roblox tools: plain names, no domain suffix, logos present", () => {
  const { groups } = platforms;
  assert.deepEqual(groups.roblox.map((p) => p.name), ["Roblox Studio", "Lemonade", "AgileBot", "RoStudio", "TelosForge", "Framewisp"]);
  for (const p of groups.roblox) if (!TEXT_ONLY.has(p.name)) assert.ok(p.icon && !p.image, p.name); // bundled, no network needed
  assert.equal(platforms.framewisp.url, "https://framewisp.com");
  assert.equal(platforms.recursive.url, "https://recursive.com");
  assert.ok(platforms.framewisp.icon && platforms.recursive.icon);
  assert.equal(brand("framewisp").name, "Framewisp");
  assert.equal(brand("recursive").url, "https://recursive.com");
  assert.ok(groups.more.includes(platforms.recursive));
  for (const name of ["Roblox Studio", "Lemonade", "AgileBot", "RoStudio", "TelosForge"]) {
    const item = brand(name);
    assert.equal(item.name, name);
    assert.ok(item.icon, name);
  }
});

test("AI tools group has bundled logos", () => {
  assert.equal(platforms.groups.aitools.length, 35);
  for (const p of platforms.groups.aitools) assert.ok(p.icon.props.dangerouslySetInnerHTML.__html.includes("<path"), p.name);
  assert.equal(brand("Claude Code").name, "Claude Code");
  assert.equal(brand("openai").name, "OpenAI");
});

test("brand() takes your own logo URL and your own link, or keeps the bundled ones", () => {
  const bundled = brand("polarsh");
  assert.ok(bundled.icon && !bundled.image);
  assert.equal(bundled.url, "https://polar.sh");
  // bundled logo, custom link
  const link = brand("polarsh", { url: "https://my.site/polar" });
  assert.ok(link.icon);
  assert.equal(link.url, "https://my.site/polar");
  // custom logo URL, bundled link
  const logo = brand("polarsh", { image: "https://cdn.example.com/polar.svg" });
  assert.equal(logo.icon, undefined);
  assert.equal(logo.image, "https://cdn.example.com/polar.svg");
  assert.equal(logo.url, "https://polar.sh");
  assert.match(render({ items: [logo] }), /<img src="https:\/\/cdn\.example\.com\/polar\.svg"/);
  // custom logo URL (object with src) and custom link
  const both = brand("polarsh", { image: { src: "/polar.png" }, url: "https://my.site" });
  assert.equal(both.icon, undefined);
  assert.equal(both.url, "https://my.site");
  // an empty image does not remove the bundled logo
  assert.ok(brand("polarsh", { image: "" }).icon);
  assert.ok(brand("polarsh", { image: {} }).icon);
  // an explicit icon still wins
  assert.ok(brand("polarsh", { image: "/x.png", icon }).icon);
  // a preset spread works too
  const spread = { ...platforms.polarsh, icon: undefined, image: "/mine.svg", url: "https://mine.dev" };
  assert.match(render({ items: [spread] }), /<img src="\/mine\.svg"/);
});

test("Meshy, MediaFire, Railway and OpenRouter are presets", () => {
  const { meshy, mediafire, railway, openrouter, groups } = platforms;
  assert.equal(meshy.url, "https://meshy.ai");
  assert.ok(groups.aitools.includes(meshy) && groups.aitools.includes(openrouter));
  assert.equal(mediafire.name, "MediaFire");
  assert.equal(mediafire.url, "https://mediafire.com");
  assert.ok(groups.productivity.includes(mediafire));
  assert.ok(groups.hosting.includes(railway));
  assert.equal(brand("Meshy").name, "Meshy");
  assert.equal(brand("mediafire").url, "https://mediafire.com");
  assert.ok(groups.more.length > 2000);
});

// A tap on a touch screen leaves :hover and :focus-within stuck on the tapped logo. They used to pause
// the marquee until the next tap somewhere else, so these rules must stay behind hover-capable devices.
function cssWithoutBlocks(css, header) {
  let out = "";
  let i = 0;
  while (i < css.length) {
    const at = css.indexOf(header, i);
    if (at === -1) { out += css.slice(i); break; }
    out += css.slice(i, at);
    let depth = 0;
    let j = css.indexOf("{", at);
    for (; j < css.length; j++) {
      if (css[j] === "{") depth++;
      if (css[j] === "}" && --depth === 0) break;
    }
    i = j + 1;
  }
  return out;
}

test("styles.css: hover and focus never pause or highlight on touch screens", () => {
  const css = readFileSync(new URL("../dist/styles.css", import.meta.url), "utf8");
  let rest = cssWithoutBlocks(css, "@media (hover: hover) and (pointer: fine)");
  rest = cssWithoutBlocks(rest, "@supports not selector(:has(*))");
  rest = rest.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(rest, /:hover/, "every :hover rule sits inside (hover: hover) and (pointer: fine)");
  assert.doesNotMatch(rest, /:focus-within/, ":focus-within sticks after a tap");
  assert.match(css, /\.bi-track:has\(:focus-visible\)\s*\{\s*animation-play-state: paused/);
  assert.match(css, /\.bi:not\(\[data-pause="false"\]\) \.bi-marquee:hover \.bi-track\s*\{\s*animation-play-state: paused/);
  assert.match(css, /prefers-reduced-motion: reduce\), print/);
});

test("package.json: every export target exists and styles.css has types", async () => {
  const { existsSync } = await import("node:fs");
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const targets = [];
  const walk = (v) => (typeof v === "string" ? targets.push(v) : v && typeof v === "object" && Object.values(v).forEach(walk));
  walk(pkg.exports);
  walk(pkg.typesVersions);
  targets.push(pkg.main, pkg.module, pkg.types);
  for (const t of targets) {
    if (!t.startsWith("./") && !t.startsWith("dist/")) continue;
    assert.ok(existsSync(new URL(`../${t}`, import.meta.url)), `missing ${t}`);
  }
  assert.equal(pkg.exports["./styles.css"].types, "./dist/styles.d.ts");
  assert.ok(pkg.files.includes("dist"));
});

// 1.2.0: the grid must cope with narrow boxes (sidebar, card, phone). Layout itself was checked in a real browser;
// this test guards the CSS rules that make it work, so nobody removes them by accident.
test("styles.css: the grid copes with narrow boxes and big icons", () => {
  const css = readFileSync(new URL("../dist/styles.css", import.meta.url), "utf8");
  // Cells have a minimum width, so columns drop out in a narrow box even on a wide screen.
  assert.match(css, /\.bi-list > li \{[^}]*min-width: min\(100%, max\(120px, calc\(var\(--bi-icon\) \* 2\.5\)\)\)/);
  // A name that does not fit beside the icon drops under it instead of being cut in the middle of a word.
  assert.match(css, /\.bi-list \.bi-item \{[^}]*flex-wrap: wrap/);
  assert.match(css, /\.bi-list \.bi-name \{[^}]*overflow-wrap: break-word/);
  // Big icons may shrink to fit their cell.
  assert.match(css, /\.bi-list \.bi-icon \{[^}]*flex: 0 1 var\(--bi-icon\)/);
  // The static layout (reduced motion, print) may wrap on a narrow screen.
  assert.match(css, /\.bi-unit > li \{ flex: 0 1 auto; min-width: 0; max-width: 100%; \}/);
  // No container-type: it would collapse the wall to zero width inside a shrink-to-fit parent such as a flex item.
  assert.doesNotMatch(css, /container-type/);
});

// 1.2.0: a grid with a long name (for example "Mobile Legends: Bang Bang") stacks every icon over its name, so the wall
// looks even. These tests protect when the component asks for that layout.
test("grid: a long name turns on the stacked layout for the whole grid", () => {
  const long = { name: "Mobile Legends: Bang Bang", icon };
  const short = { name: "Free Fire", icon };
  assert.match(render({ items: [long, short] }), /data-stack="true"/);
  // Exactly 18 characters is still short enough to sit beside the icon.
  assert.doesNotMatch(render({ items: [{ name: "x".repeat(18), icon }, short] }), /data-stack/);
  assert.match(render({ items: [{ name: "x".repeat(19), icon }] }), /data-stack="true"/);
  assert.doesNotMatch(render({ items: [short, { name: "PUBG Mobile", icon }] }), /data-stack/);
});

// Protects the cases where stacking would make no sense: no names shown, a marquee, or a long name with no logo.
test("grid: the stacked layout is skipped for icon-only, marquee and name-only items", () => {
  const long = { name: "Mobile Legends: Bang Bang", icon };
  assert.doesNotMatch(render({ items: [long], display: "icon" }), /data-stack/);
  assert.doesNotMatch(render({ items: [long], showNames: false }), /data-stack/);
  assert.doesNotMatch(render({ items: [long], variant: "marquee" }), /data-stack/);
  assert.doesNotMatch(render({ items: [{ name: "A name without any logo at all" }] }), /data-stack/);
  // A long name next to a logo that is an image counts too.
  assert.match(render({ items: [{ name: "Mobile Legends: Bang Bang", image: "/mlbb.png" }] }), /data-stack="true"/);
});

// Protects the CSS rules of the stacked layout, which was checked in a real browser at several screen and box widths.
test("styles.css: the stacked grid keeps even cells, readable names and no overflow", () => {
  const css = readFileSync(new URL("../dist/styles.css", import.meta.url), "utf8");
  // Icon over name, centered, never wrapping the icon beside the name.
  assert.match(css, /\.bi\[data-stack="true"\] \.bi-list \.bi-item \{[^}]*flex-direction: column/);
  // Cells are top-aligned so the icons of one row sit on one line.
  assert.match(css, /\.bi\[data-stack="true"\] \.bi-list > li \{[^}]*align-items: flex-start/);
  // The name size follows the icon but is capped, so a big icon never makes 40px text.
  assert.match(css, /font-size: clamp\(13px, calc\(var\(--bi-icon\) \* 0\.625\), 18px\)/);
  // A very long name stops at three lines, and a long word cannot push the name past its cell.
  assert.match(css, /-webkit-line-clamp: 3/);
  assert.match(css, /\.bi\[data-stack="true"\] \.bi-list \.bi-name \{[^}]*overflow-wrap: anywhere/);
  assert.doesNotMatch(css, /container-type/);
});

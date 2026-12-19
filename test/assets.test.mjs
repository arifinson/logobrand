// Guards the logo files in assets/ and everything that uses them: the README, the docs site and the version numbers.
// Run with `npm test` (Node test runner). Reads files only, so it needs no network and no build.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(root, rel), "utf8").replace(/\r\n/g, "\n");
const pngs = readdirSync(join(root, "assets")).filter((f) => f.endsWith(".png")).sort();

// The docs page ends with one huge line of icon data. Drop it so the checks below stay fast.
const docs = read("docs/index.html").replace(/^const \[DATA, GROUPS\] = .*$/m, "");
const readme = read("README.md");
const assetsReadme = read("assets/README.md");

/**
 * Read the pixel size from the header of a PNG file.
 *
 * @param {string} file  Path of the PNG file.
 * @returns {[number, number]} Width and height in pixels.
 */
function pngSize(file) {
  const bytes = readFileSync(file);
  // Every PNG starts with these 8 bytes; the width and height follow in the IHDR chunk.
  assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", `${file} is not a PNG file`);
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

test("assets: the folder holds the nine logo files", () => {
  assert.deepEqual(pngs, [
    "favicon-180.png", "favicon-32.png", "favicon-512.png", "favicon-64.png",
    "icon-transparent.png", "icon.png", "logo-transparent.png", "logo.png", "social-preview.png",
  ]);
});

test("assets: every file is used by the README, the docs site and assets/README.md", () => {
  for (const f of pngs) {
    assert.ok(readme.includes(`assets/${f}`), `README.md does not use assets/${f}`);
    assert.ok(docs.includes(`assets/${f}`), `docs/index.html does not use assets/${f}`);
    assert.ok(assetsReadme.includes(`\`${f}\``), `assets/README.md does not list ${f}`);
  }
});

test("assets: the sizes in assets/README.md match the real files", () => {
  for (const f of pngs) {
    const [w, h] = pngSize(join(root, "assets", f));
    const favicon = f.match(/^favicon-(\d+)\.png$/);
    if (favicon) {
      // Favicons are square, and the number in the file name is their side.
      assert.deepEqual([w, h], [Number(favicon[1]), Number(favicon[1])], f);
      continue;
    }
    // The table row looks like: | `logo.png` | 2400 x 1000 | ...
    const row = assetsReadme.match(new RegExp(`\`${f.replace(/\./g, "\\.")}\` \\| (\\d+) x (\\d+) \\|`));
    assert.ok(row, `assets/README.md has no size for ${f}`);
    assert.deepEqual([w, h], [Number(row[1]), Number(row[2])], f);
  }
});

test("docs: docs/assets is an exact copy of assets (run `npm run docs` if this fails)", () => {
  const copies = readdirSync(join(root, "docs", "assets")).sort();
  assert.deepEqual(copies, pngs);
  for (const f of pngs) {
    assert.ok(readFileSync(join(root, "assets", f)).equals(readFileSync(join(root, "docs", "assets", f))), `${f} differs`);
  }
});

/**
 * Collect the local files that a document points to.
 *
 * @param {string} text     Markdown or HTML source.
 * @param {string} baseDir  Folder that relative paths start from.
 * @returns {string[]} Absolute paths. Web links, anchors, mailto: and data: links are skipped.
 */
function localTargets(text, baseDir) {
  const noCode = text.replace(/```[\s\S]*?```/g, "");
  const found = [...noCode.matchAll(/(?:src|srcset|href)="([^"]+)"/g)].map((m) => m[1]);
  found.push(...[...noCode.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]));
  return found
    .filter((t) => !/^(https?:|mailto:|data:|#|\/\/)/i.test(t))
    .map((t) => resolve(baseDir, t.split("#")[0].split("?")[0]));
}

test("README: every local image and link points to a file that exists", () => {
  const targets = localTargets(readme, root);
  assert.ok(targets.length >= 10, "expected the README to link to the logo files and the sources");
  for (const t of targets) assert.ok(existsSync(t), `README.md points to a missing path: ${t}`);
});

test("docs: every local image, icon and link points to a file that exists", () => {
  for (const t of localTargets(docs, join(root, "docs"))) {
    assert.ok(existsSync(t), `docs/index.html points to a missing path: ${t}`);
  }
});

test("docs: favicons, Apple touch icon and social card come from assets", () => {
  for (const f of ["favicon-32.png", "favicon-64.png", "favicon-512.png"]) {
    assert.match(docs, new RegExp(`<link rel="icon"[^>]*href="assets/${f.replace(/\./g, "\\.")}"`));
  }
  assert.match(docs, /<link rel="apple-touch-icon"[^>]*href="assets\/favicon-180\.png"/);
  // Social cards need an absolute URL, on the domain in docs/CNAME.
  const domain = read("docs/CNAME").trim();
  assert.match(docs, new RegExp(`<meta property="og:image" content="https://${domain.replace(/\./g, "\\.")}/assets/social-preview\\.png">`));
  assert.match(docs, /<meta name="twitter:card" content="summary_large_image">/);
  // The social preview is 1280 x 640, and the tags must say so.
  assert.deepEqual(pngSize(join(root, "assets", "social-preview.png")), [1280, 640]);
  assert.match(docs, /og:image:width" content="1280"/);
  assert.match(docs, /og:image:height" content="640"/);
  // The social text repeats the page description.
  const description = docs.match(/<meta name="description" content="([^"]*)">/)[1];
  assert.ok(docs.includes(`<meta property="og:description" content="${description}">`));
});

test("docs: the footer credits every license the package ships", () => {
  const footer = docs.match(/<footer[^>]*>([\s\S]*?)<\/footer>/)[1];
  for (const credit of ["Simple Icons", "LobeHub Icons", "cryptocurrency-icons", "Arcticons", "CC BY-SA 4.0", "polarsource/polar", "Font Awesome Free"]) {
    assert.ok(footer.includes(credit), `the footer does not mention ${credit}`);
  }
  assert.ok(!footer.includes("Iconoir"), "the Polar mark does not come from Iconoir");
});

test("assets are for the repository only: the npm package does not ship them", () => {
  const { files } = JSON.parse(read("package.json"));
  assert.ok(!files.some((f) => f.startsWith("assets") || f.startsWith("docs")));
});

test("version: package.json, the lock file, the docs header and the changelog agree", () => {
  const { version } = JSON.parse(read("package.json"));
  const lock = JSON.parse(read("package-lock.json"));
  assert.equal(lock.version, version);
  assert.equal(lock.packages[""].version, version);
  assert.ok(docs.includes(`<b>logobrand ${version}</b>`), "docs header shows another version");
  assert.match(read("CHANGELOG.md"), new RegExp(`^## ${version.replace(/\./g, "\\.")}$`, "m"));
});

test("docs: the games section shows the real number of extra icons", async () => {
  const counts = await Promise.all(["games", "indonesia", "apps"].map(async (n) => Object.values(await import(`../dist/${n}.js`)).filter((v) => v && v.name).length));
  const total = counts.reduce((a, b) => a + b, 0).toLocaleString("en-US");
  assert.ok(docs.includes(`<p>${total} more icons live in three extra entry points`), `expected ${total} in the games section`);
});

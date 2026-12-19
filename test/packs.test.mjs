import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BrandIcons } from "../dist/index.js";
import * as games from "../dist/games.js";
import * as indonesia from "../dist/indonesia.js";
import * as apps from "../dist/apps.js";
import * as platforms from "../dist/platforms.js";
import { brand, brandKeys } from "../dist/all.js";

const PACKS = { games: [games, "allGames"], indonesia: [indonesia, "allIndonesia"], apps: [apps, "allApps"] };
const render = (items, extra = {}) => renderToStaticMarkup(h(BrandIcons, { items, ...extra }));
const UNSAFE = /\sid=|url\(#|<defs|<style|<image|<use|<mask|<clipPath|<filter|Gradient|<script|\son\w+=|href|<text|<foreignObject|<pattern|<symbol|<svg/i;

test("packs: sizes and exports line up (items, all list, groups)", () => {
  const expected = { games: 337, indonesia: 59, apps: 903 };
  for (const [name, [mod, all]] of Object.entries(PACKS)) {
    const entries = Object.entries(mod).filter(([k, v]) => v && v.name && !Array.isArray(v));
    assert.equal(entries.length, expected[name], name);
    assert.equal(mod[all].length, expected[name], name);
    const grouped = Object.values(mod.groups).flat();
    assert.equal(grouped.length, expected[name], `${name}: every item is in exactly one group`);
    assert.equal(new Set(grouped).size, expected[name], name);
    assert.deepEqual(new Set(grouped), new Set(mod[all]), name);
    assert.deepEqual(new Set(mod[all]), new Set(entries.map(([, v]) => v)), name);
  }
});

test("packs: keys and names are unique across packs and never clash with /platforms or /all", () => {
  const keys = new Map();
  const names = new Set();
  const platformKeys = new Set(Object.keys(platforms));
  for (const [name, [mod]] of Object.entries(PACKS)) {
    for (const [key, item] of Object.entries(mod)) {
      if (!item || !item.name || Array.isArray(item)) continue;
      assert.match(key, /^[a-z][a-z0-9]*$/, key);
      assert.ok(!keys.has(key), `${key} is in ${keys.get(key)} and ${name}`);
      assert.ok(!platformKeys.has(key), `${key} clashes with /platforms`);
      assert.ok(!brandKeys.includes(key), `${key} clashes with /all`);
      keys.set(key, name);
      assert.ok(!names.has(item.name.toLowerCase()), `duplicate name ${item.name}`);
      names.add(item.name.toLowerCase());
    }
  }
  assert.equal(keys.size, 337 + 59 + 903);
});

test("packs: every icon is a clean outline svg with a safe link", () => {
  const seen = new Map();
  for (const [name, [mod, all]] of Object.entries(PACKS)) {
    for (const item of mod[all]) {
      const where = `${name}/${item.name}`;
      assert.ok(item.name.trim(), where);
      assert.equal(item.icon.props.viewBox, "0 0 48 48", where);
      const html = item.icon.props.dangerouslySetInnerHTML.__html;
      assert.ok(html.startsWith('<g stroke-width="2">') && html.endsWith("</g>"), where);
      assert.doesNotMatch(html, UNSAFE, where);
      assert.ok(html.length > 60, where);
      assert.ok(!seen.has(html), `${where} reuses the icon of ${seen.get(html)}`);
      seen.set(html, where);
      if (item.url) {
        assert.match(item.url, /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}/i, where);
        assert.doesNotThrow(() => new URL(item.url), where);
      }
    }
  }
});

test("games: the headline games are there, with names and links", () => {
  assert.equal(games.minecraft.name, "Minecraft");
  assert.equal(games.minecraft.url, "https://minecraft.net");
  assert.equal(games.pubgm.name, "PUBG Mobile");
  assert.equal(games.pubgm.url, "https://pubgmobile.com");
  assert.equal(games.freefire.name, "Free Fire");
  assert.equal(games.mlbb.name, "Mobile Legends: Bang Bang");
  for (const k of ["genshin", "honkaistarrail", "brawlstars", "clashofclans", "amongus", "pubgnewstate", "callofduty", "wildrift", "pokemongo"]) {
    assert.ok(games[k] && games[k].name, k);
  }
  assert.ok(games.groups.shooter.includes(games.pubgm));
  assert.ok(games.groups.moba.includes(games.mlbb));
  assert.ok(games.groups.sandbox.includes(games.minecraft));
  assert.deepEqual(Object.keys(games.groups), ["shooter", "moba", "rpg", "strategy", "sandbox", "sports", "racing", "casual", "indie", "platform"]);
});

test("indonesia and apps: key local and global brands are there", () => {
  for (const k of ["tokopedia", "traveloka", "dana", "ovo", "gopay", "vidio", "byu", "mytelkomsel", "brimo", "mybca", "livinbymandiri", "plnmobile"]) {
    assert.ok(indonesia[k] && indonesia[k].name, k);
  }
  assert.equal(indonesia.tokopedia.name, "Tokopedia");
  assert.equal(indonesia.dana.url, "https://dana.id");
  for (const k of ["agoda", "binance", "capcut", "duolingo", "kindle"]) {
    const item = apps[k] || indonesia[k];
    assert.ok(item || brandKeys.includes(k), k);
  }
});

test("packs render in grid and marquee without React warnings, links and icons intact", () => {
  const errors = [];
  const original = console.error;
  console.error = (...a) => errors.push(a.join(" "));
  try {
    for (const [name, [mod, all]] of Object.entries(PACKS)) {
      const items = mod[all];
      const grid = render(items);
      const marquee = render(items, { variant: "marquee" });
      assert.equal((grid.match(/<svg/g) || []).length, items.length, name);
      assert.equal((marquee.match(/<svg/g) || []).length, items.length * 2, name);
      for (const html of [grid, marquee]) assert.doesNotMatch(html, /<\/script/i);
    }
  } finally {
    console.error = original;
  }
  assert.deepEqual(errors, []);
});

test("AI models and coins: new presets and brands", () => {
  const { groups } = platforms;
  assert.ok(groups.aimodels.length >= 140);
  assert.ok(groups.crypto.length >= 430);
  assert.equal(platforms.mistral.name, "Mistral");
  assert.equal(platforms.mistral.url, "https://mistral.ai");
  assert.equal(brand("stability").name, "Stability AI");
  for (const coin of groups.crypto) {
    assert.ok(coin.name && coin.icon, coin.name);
    assert.equal(coin.url, undefined, `${coin.name}: coins have no link`);
  }
  // coins can be looked up with brand() and render without a link
  const item = brand(Object.keys(platforms).find((k) => platforms[k] === groups.crypto[0]));
  assert.equal(item.url, undefined);
  assert.match(render([item]), /<span class="bi-item" role="img"|<span class="bi-item"/);
});

test("brand() points to the packs when a game or app is not in /all", () => {
  assert.throws(() => brand("minecraft"), /logobrand\/games/);
  assert.throws(() => brand("definitelynotabrand"), /Unknown brand/);
});

// 1.2.0 added 750 icons to the packs: spot-check one item from each pack, plus the grand total.
test("1.2.0: 750 new pack icons, with names, links and groups", () => {
  // Packs held 549 icons in 1.1.0, so 1.2.0 must hold 549 + 750.
  assert.equal(games.allGames.length + indonesia.allIndonesia.length + apps.allApps.length, 549 + 750);
  assert.equal(games.warframe.name, "Warframe");
  assert.equal(games.warframe.url, "https://warframe.com");
  assert.ok(games.groups.shooter.includes(games.warframe));
  assert.equal(indonesia.krlaccess.name, "KRL Access");
  assert.equal(indonesia.bsimobile.name, "BSI Mobile");
  assert.ok(indonesia.groups.bank.includes(indonesia.bsimobile));
  assert.equal(apps.trainline.name, "Trainline");
  assert.equal(apps.trainline.url, "https://thetrainline.com");
  assert.ok(apps.groups.travel.includes(apps.trainline));
});

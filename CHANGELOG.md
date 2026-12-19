# Changelog

## 1.2.5
- New CLI command `logobrand snippet <name>...`. It prints the import lines and a `<BrandIcons>` component for the brands you name. Each brand is imported from the right entry point (`platforms`, `games`, `indonesia`, `apps`, or `brand()` from `all`), and a preset key is used when one exists, so `Next.js` gives `nextjs`. Options: `--variant grid|marquee`, `--display cover|icon` and `--transparent`. An unknown name exits with code 1 and points you to `search`.
- The README and the docs site now show the logo from `assets/`. The README uses `logo-transparent.png` on dark pages and `logo.png` on light pages, and has a Brand assets section with all 9 files, their sizes and their use.
- The docs site uses every file in `assets/`: the favicons (32, 64 and 512 px), the 180 px Apple touch icon, the social card for Open Graph and X (`social-preview.png`), the header mark, the hero logo and a new Brand assets section. `npm run docs` copies `assets/*.png` to `docs/assets/`, because GitHub Pages serves only `docs/`.
- Fix: the docs footer credited the Polar mark to Iconoir and left out Arcticons (CC BY-SA 4.0) and cryptocurrency-icons (CC0). It now matches `THIRD_PARTY_NOTICES.md` and links to it.
- Fix: the games section of the docs said "549 more icons". It now shows the real count (1,299) and is rebuilt on every `npm run docs`.
- Fix: the docs search box was labeled "Search platforms" for screen readers, but it searches all brands.
- Fix: `package-lock.json` still said 1.2.0.
- `AGENTS.md`: the push command block is now written for Windows PowerShell. The bash line continuation (`\`) broke there. The commit message now goes in a single-quoted here-string.
- `dist/index.js` and `bin/cli.js` now have a header comment and JSDoc, as `AGENTS.md` asks. Behavior is the same.
- Tests: new `test/assets.test.mjs` checks that every file in `assets/` is used by the README and the docs, that the sizes match `assets/README.md`, that `docs/assets/` is an exact copy, and that no local image or link in the README is broken. New `snippet` tests in `test/cli.test.mjs`.

## 1.2.0
- 750 new brand icons in the three Arcticons entry points (CC BY-SA 4.0), which now hold 1,299 icons in total.
- `logobrand/apps` grows from 237 to 903: banks, telcos, airlines, retailers, delivery, media and tools from Europe, Asia, Latin America and the Middle East, such as Rabobank, Kuda, PalmPay, Getir, Trainline, Eurostar, OUIGO and Waymo.
- `logobrand/games` grows from 255 to 337: Warframe, Hytale, Wuthering Waves, Stardew Valley, Starfield, Red Dead Redemption and more, in the same 10 groups.
- `logobrand/indonesia` grows from 57 to 59: BSI Mobile and KRL Access.
- Every new key and name is unique across all entry points, and no new item reuses an existing icon.
- Fix: narrow boxes. The grid used screen breakpoints only, so a wall inside a narrow sidebar or card on a wide screen still showed 6 columns squeezed together, and big icons (`size` 64 and up) ran past the edge. Cells now have a minimum width, so columns drop out as the box gets narrower (6, 5, 3, 2, then 1), whatever the screen size. A name that does not fit beside its icon now drops under it, a word is only broken when it cannot fit on its own line, and big icons shrink to fit their cell. The static layout (reduced motion and print) also wraps on narrow screens. Normal phone and desktop layouts (2, 3, 6 and 8 columns) are unchanged.
- Fix: long names in the grid. A name such as "Mobile Legends: Bang Bang" was squeezed beside its icon on up to four lines, and a wall with long and short names looked uneven. When any name in a grid is longer than 18 characters, the component now sets `data-stack="true"` and every cell shows the icon over its name, centered, with the icons on one line. The name is a little smaller (13px to 18px, never 40px text next to a big icon), usually fits on two lines, stops at three, and a long word can no longer push past its cell. Grids with short names, the marquee, icon-only walls and name-only items look the same as before.
- Fix: the docs playground now uses the real `dist/styles.css` and `dist/index.js` on every build. Its copy of them was out of date, so the playground did not show the narrow-box fix and the 1.0.1 link fix.
- Fix: the package file list and the generated headers now point to `THIRD_PARTY_NOTICES.md`, which is the real file name (it was `THIRD_PARTY.md`).
- Added `AGENTS.md` with project notes, English-only and commenting rules for the team, and the writing-quality checks.

## 1.1.0
- 1,142 new brand icons. `/platforms` and `/all` grow by 593 (now 3,371 presets in 24 groups, 4,073 brands in `/all`); three new entry points add 549 more.
- New group `aimodels` (150): AI labs, model families and inference providers such as Mistral, Stability AI, Together AI and Kling. Icons from Lobe Icons (MIT).
- New group `crypto` (443): coins and tokens from cryptocurrency-icons (CC0). Coins have no single official site, so they have no link.
- New entry point `logobrand/games` (255 popular games): Minecraft, PUBG Mobile (`pubgm`), PUBG: New State, Free Fire, Mobile Legends (`mlbb`), Genshin Impact, Honkai: Star Rail, Call of Duty, Brawl Stars, Clash of Clans, Among Us and more, in 10 groups.
- New entry point `logobrand/indonesia` (57): Tokopedia, Traveloka, DANA, OVO, GoPay, Vidio, Telkomsel, BRImo, myBCA, Livin' by Mandiri, PLN Mobile and more.
- New entry point `logobrand/apps` (237): regional and global apps, banks, telcos, airlines, delivery and tools.
- The three new entry points use outline icons from Arcticons (CC BY-SA 4.0). They are separate on purpose, so the rest of the package stays plain MIT. See `THIRD_PARTY_NOTICES.md`.
- CLI: `list --source games|indonesia|apps|any`, `search` now also finds games and apps, new `info`, `groups` and `svg` commands, and `--json` output.
- `brand()` errors now point to the new entry points. Items may have no `url` (coins); the component already handled that.
- `npm run push`: tests, commits, tags and pushes to GitHub (see the README). Never force-pushes and never stores your token.
- Docs playground now covers the new icons and writes the right import lines. CI workflow added. Line endings are now LF everywhere (`.gitattributes`).

## 1.0.1
- Fix: `url` values starting with `./`, `../` or `?` are now rendered as links, as the docs already said. Before, only `/path` and `#anchor` worked. Unsafe links (`javascript:`, `data:`, `//host`, bare hosts) are still blocked.

## 1.0.0
- First release.
- `BrandIcons` component: grid or endless marquee, `display="cover"` (logo with name) or `"icon"` (logo only), `transparent` background, themes `dark`, `light`, `auto`, `transparent`. No heading is rendered; write your own above the component.
- Props `gap` (marquee spacing in px) and `pauseOnHover` (default `true`). `image` accepts a URL or an imported image object with a `src` (Next.js static imports). Hover pauses the marquee only on devices with a real pointer, and focus only for keyboard focus, so tapping a logo on a phone never freezes it.
- `/platforms`: 2,778 ready-made presets in 22 groups, including Polar (current mark from polarsource/polar, Apache-2.0), Roblox tools and 35 AI tools.
- `/all`: 3,400+ brand icons with `brand()`, `brands()`, `searchBrands()`, `hasBrand()`. `brand(key, { image, url })` replaces the bundled logo or link with your own.
- CLI: `logobrand list` (50 by default, `--100`, `--page`, `--all`) and `logobrand search <name>`.
- Safe links (`http(s)`, `mailto:`, relative, `#`); only `http(s)` links open in a new tab. Reduced-motion support, static list when printed, list roles kept in Safari and VoiceOver.
- TypeScript types for every entry point, including `logobrand/styles.css`.

## Notes
- The Polar icon is the official mark from polarsource/polar (Apache-2.0). The AWS icon comes from Font Awesome Free (CC BY 4.0). Credits are in the README.

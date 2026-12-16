# Changelog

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

# Changelog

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

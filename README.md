<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-transparent.png">
    <img src="assets/logo.png" alt="logobrand" width="480">
  </picture>
</p>

# logobrand

A logo wall for React and Next.js. Grid or endless marquee, logos with names ("cover") or icons only, dark, light or transparent background, 3,371 ready-made presets in 24 groups, 4,000+ brand icons, and 1,299 more icons for games, Indonesian brands and apps.

Works in Next.js (App Router and Pages), Vite and any React 18+ project. It uses no hooks, so it also works as a Server Component. The package is ESM only. Try it in the [playground](https://logobrand.is-cool.dev).

## Install

```bash
npm install logobrand
```

## Quick start

```tsx
import { BrandIcons } from "logobrand";
import { nextjs, react, tailwindcss, polarsh, supabase, vercel } from "logobrand/platforms";
import "logobrand/styles.css";

export default function Page() {
  return (
    <>
      <h2>Built with</h2> {/* your own heading, optional */}
      <BrandIcons items={[nextjs, react, tailwindcss, polarsh, supabase, vercel]} transparent />
    </>
  );
}
```

The component renders only logos. It has no `title` prop: write your own heading above it.

## CLI

```bash
npm install logobrand
npx logobrand list              # 50 brands
npx logobrand list --100        # 100 brands
npx logobrand search react      # every match, in every source
npx logobrand search minecraft  # finds games and apps too
npx logobrand list --source games
npx logobrand info pubgm        # name, link, import line
npx logobrand groups games      # groups and sizes
npx logobrand svg pubgm --size 64 --color "#fff" --out pubgm.svg
npx logobrand snippet react nextjs minecraft --variant marquee   # imports + <BrandIcons> code, ready to paste
```

`snippet` imports each brand from the right entry point and uses the preset key when one exists (`Next.js` gives `nextjs`). Options: `--variant grid|marquee`, `--display cover|icon`, `--transparent`.

Add `--json` to `list`, `search` and `groups` for scripts. Sources are `all` (default), `games`, `indonesia`, `apps` and `any`.

Without installing first, run `npx logobrand list`.

## Options

```tsx
import { groups } from "logobrand/platforms";

<BrandIcons items={groups.frontend} columns={4} theme="light" />        {/* logos with names (default) */}
<BrandIcons items={groups.database} display="icon" size={32} />         {/* icons only */}
<BrandIcons items={groups.hosting} variant="marquee" speed={60} transparent />
<BrandIcons items={groups.hosting} theme="transparent" bordered={false} />
<BrandIcons items={groups.ai} variant="marquee" gap={32} pauseOnHover={false} />  {/* tighter spacing, never pauses */}
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | `{ name, icon?, image?, url? }[]` | required | Empty list renders nothing |
| `display` | `"cover" \| "icon"` | `"cover"` | `cover` = logo with its name, `icon` = logo only (still accessible) |
| `transparent` | `boolean` | `false` | Transparent background in any theme; the theme still sets the logo colors |
| `theme` | `"dark" \| "light" \| "auto" \| "transparent"` | `"dark"` | `auto` follows the OS; `transparent` = transparent background and colors inherited from your page |
| `variant` | `"grid" \| "marquee"` | `"grid"` | |
| `columns` | `number` (1 to 8) | `6` | Most columns per row, grid only. The grid drops columns by itself when its box is narrow (sidebar, card, phone), so you do not need a smaller number there |
| `size` | `number` (8 to 128) | `24` | Icon size in px |
| `bordered` | `boolean` | `true` | Top and bottom lines |
| `speed` | `number` (5 to 600) | `40` | Seconds per marquee loop |
| `gap` | `number` (8 to 200) | `56` | Space between marquee items in px. Same as `--bi-gap`, but prefer the prop: it also tells the marquee how many copies of the list it needs |
| `pauseOnHover` | `boolean` | `true` | Pause the marquee under a mouse pointer. Keyboard focus always pauses it, and touch screens never do |
| `reverse` | `boolean` | `false` | Marquee direction |
| `showNames` | `boolean` | `true` | Older way to ask for icons only (`showNames={false}`). `display` wins when both are set |
| `className`, `style`, `id`, `data-*`... | | | Passed to the root `<section>` |

Item fields: `name` (text), `icon` (any React node, colored with `currentColor`), `image` (your own logo file: a URL, or an imported image object with a `src`, so Next.js static imports work), `url` (only `http(s)`, `mailto:`, relative paths and `#anchors` become links; `http(s)` links open in a new tab, the others stay in the same tab).

## Long names

Names such as "Mobile Legends: Bang Bang" do not fit beside a small icon. When any name in a grid is longer than 18 characters, the grid puts every icon over its name (centered, icons on one line, up to three lines of name), so all cells look the same. A grid with only short names keeps the icon beside the name. The marquee always keeps names on one line.

## Marquee

- **Touch screens:** the marquee never pauses. A tap follows the link and the strip keeps scrolling. (Browsers keep `:hover` and focus "stuck" on the tapped logo until the next tap elsewhere, so the marquee only pauses for a real mouse hover and for keyboard focus.)
- **Mouse:** pauses on hover. Turn it off with `pauseOnHover={false}`.
- **Keyboard:** pauses while a logo has keyboard focus. Only the first copy of the list is focusable and read by screen readers.
- **Wide screens:** the list is repeated until one half of the strip is wider than a 4K screen, so there is no blank gap at the end of the loop. The scroll speed does not change with the number of copies. Set the spacing with the `gap` prop (not only the CSS variable) so the copy count matches your spacing.
- **Reduced motion and print:** the strip becomes a static, wrapped list.

## Presets (`/platforms`)

3,371 presets, each exported by name (`nextjs`, `polarsh`, `supabase`, `aws`...), plus `allPlatforms` and `groups`. Import only what you use: bundlers drop the rest. `allPlatforms` and `groups` pull in all 3,371 (about 1.8 MB of source).

- `frontend`: nextjs, react, vue, nuxt, angular, svelte, astro, vite, tailwindcss, shadcnui, lucide, typescript, javascript, remix, solidjs, qwik, htmx, bootstrap, preact, alpinejs, emberjs, jquery, lit, stencil, gatsby, eleventy, hugo, jekyll, docusaurus, storybook, redux, reactrouter, reactquery, threejs, chartjs, framer, sass, postcss, styledcomponents, mui, chakraui, antdesign, daisyui, radixui, bulma, mantine, babel, rollupjs, esbuild, turborepo, nx, vuetify, quasar, ionic, capacitor, electron, tauri, html5, css, webassembly, trpc, zod, axios, mobx, rxjs, leaflet, mapbox, biome, prettier, stylelint, wix, webflow, shopify
- `mobile`: expo, flutter, swift, kotlin, androidstudio, android, ios, xcode, dart, nativescript, jetpackcompose, fastlane, googleplay, appstore, revenuecat, unity, unrealengine, godotengine
- `backend`: nodejs, bun, deno, express, nestjs, hono, python, go, rust, php, laravel, django, fastapi, java, dotnet, ruby, rails, graphql, nginx, flask, symfony, spring, springboot, gin, phoenix, elixir, erlang, scala, clojure, haskell, ocaml, zig, julia, r, perl, lua, cplusplus, c, gnubash, webrtc, socketio, apollographql, openapiinitiative, swagger, kong, traefikproxy, caddy, apache, tomcat, rabbitmq, apachekafka, nats, celery, pydantic, sqlalchemy, adonisjs, koajs, fastify, cloudflareworkers, bruno
- `database`: supabase, firebase, postgresql, mysql, mongodb, redis, sqlite, prisma, drizzle, upstash, neon, turso, planetscale, mariadb, cockroachdb, clickhouse, duckdb, elasticsearch, opensearch, meilisearch, algolia, neo4j, cassandra, couchdb, influxdb, timescaledb, snowflake, databricks, bigquery, appwrite, pocketbase, hasura, directus, airtable, couchbase, surrealdb, typeorm, sequelize, mongoose, apacheairflow, apachespark, apacheflink, apachehadoop, metabase, looker, redash
- `hosting`: vercel, netlify, cloudflare, railway, render, flyio, digitalocean, googlecloud, aws, cloudflarepages, githubpages, koyeb, hetzner, vultr, ovhcloud, scaleway, hostinger, namecheap, godaddy, porkbun, bunny, fastly, akamai, backblaze, wasabi, cpanel, plesk, alibabacloud, openstack, proxmox, vmware, coolify
- `devops`: docker, kubernetes, git, github, gitlab, bitbucket, githubactions, npm, pnpm, terraform, ansible, webpack, eslint, vagrant, podman, helm, argo, istio, prometheus, grafana, opentelemetry, newrelic, splunk, pagerduty, elastic, kibana, logstash, jaeger, circleci, jenkins, travisci, teamcity, gitea, forgejo, sonarqube, snyk, dependabot, renovate, codecov, yarn, pypi, homebrew, nixos, pulumi, openshift, rancher, portainer, vault
- `testing`: vitest, jest, cypress, puppeteer, selenium, testinglibrary, mocha, chai, junit5, pytest, k6, locust, mockserviceworker, chromatic, saucelabs, lighthouse, webdriverio, appium
- `ai`: anthropic, huggingface, ollama, claude, googlegemini, mistralai, perplexity, meta, nvidia, langchain, pytorch, tensorflow, keras, scikitlearn, numpy, pandas, jupyter, kaggle, opencv, onnx, wandb, mlflow, replicate, elevenlabs, githubcopilot, cursor, windsurf, qdrant, deepseek, mcp, n8n
- `services`: stripe, clerk, auth0, resend, sentry, postman, figma, discord, roblox, polarsh, lemonsqueezy, paypal, posthog, datadog, zapier, makecom, ifttt, mailgun, mailchimp, brevo, loops, pusher, livekit, agora, zoom, googlemeet, cloudinary
- `cms`: strapi, wordpress, sanity, ghost, contentful, prismic, storyblok, payloadcms, keystonejs, drupal, joomla, craftcms, tinacms, decapcms, contentstack
- `payments`: paddle, wise, square, adyen, klarna, razorpay, braintree, gumroad, patreon, kofi, buymeacoffee, githubsponsors, opencollective, bitcoin, ethereum, solana
- `security`: okta, keycloak, betterauth, lastpass, bitwarden, onepassword, letsencrypt, openssl, wireguard, openvpn, tailscale, nordvpn, protonvpn, protonmail, signal, tor, kalilinux, metasploit, owasp
- `analytics`: plausible, googleanalytics, googletagmanager, mixpanel, hotjar, matomo, umami, fathom, rollbar, uptimekuma
- `communication`: telegram, whatsapp, matrix, element, mattermost, rocketdotchat, zulip, intercom, zendesk, hubspot, gmail, thunderbird
- `productivity`: notion, obsidian, linear, jira, confluence, trello, asana, clickup, basecamp, todoist, evernote, logseq, googledrive, googlecalendar, googledocs, googlesheets, dropbox, mediafire, nextcloud, calendly, typeform, miro
- `design`: sketch, inkscape, gimp, blender, krita, davinciresolve, obsstudio, googlefonts, fontawesome, iconify, lottiefiles, rive, penpot
- `os`: linux, ubuntu, debian, fedora, archlinux, redhat, opensuse, alpinelinux, freebsd, macos, apple, raspberrypi, arduino, espressif
- `editors`: vscodium, jetbrains, intellijidea, pycharm, webstorm, phpstorm, goland, rider, datagrip, neovim, vim, sublimetext, helix, eclipseide, netbeans, codesandbox, stackblitz, replit
- `community`: stackoverflow, reddit, x, bluesky, mastodon, medium, devdotto, hashnode, substack
- `more`: 2,236 other brands (hardware, media, cars, finance, tools). Find them with `searchBrands()` from `/all` or in `dist/platforms.d.ts`.
- `roblox`: robloxstudio, lemonade, agilebot, rostudio, telosforge, framewisp
- `aitools`: openai, codex, claudecode, geminicli, cline, roocode, kilocode, opencode, openhands, antigravity, trae, kiro, lovable, v0, devin, goose, junie, openclaw, manus, openrouter, grok, qwen, kimi, minimax, zai, cohere, groq, lmstudio, openwebui, comfyui, dify, firecrawl, midjourney, runway, meshy

- `aimodels`: mistral, stability, together, fireworks, nebius, kling, luma, ideogram, recraft, krea, sambanova, cerebras and 138 more AI labs, model families and providers
- `crypto`: 443 coins and tokens such as `aave`, `arcblock`, `zilliqa`. They have no `url` because a coin has no single official site.

Brands that Simple Icons no longer ships (Slack, Twilio, Adobe and others) are not presets. Pass your own file instead: `{ name: "Slack", image: "/slack.svg", url: "https://slack.com" }`.

## Games, Indonesian brands and apps

1,299 more icons live in three extra entry points, so they only reach your bundle if you import them. Each one exports every item by name, plus `groups` and a list with everything (`allGames`, `allIndonesia`, `allApps`).

```tsx
import { BrandIcons } from "logobrand";
import { minecraft, pubgm, freefire, mlbb } from "logobrand/games";
import { tokopedia, dana, gojek } from "logobrand/indonesia";
import "logobrand/styles.css";

<BrandIcons items={[minecraft, pubgm, freefire, mlbb, tokopedia, dana]} />;
```

- `logobrand/games` (337): `shooter` (PUBG Mobile `pubgm`, PUBG: New State, Free Fire, Call of Duty, Brawl Stars, Among Us...), `moba` (Mobile Legends `mlbb`, Wild Rift, Honor of Kings, Pokémon Unite...), `rpg` (Genshin Impact, Honkai: Star Rail, Zenless Zone Zero, Blue Archive, Pokémon GO...), `strategy` (Clash of Clans, Clash Royale, Hay Day...), `sandbox` (Minecraft, Terraria, Subnautica...), `sports`, `racing` (Asphalt, Bus Simulator Indonesia...), `casual` (Candy Crush, Angry Birds, Subway Surfers...), `indie` and `platform` (Garena, Xbox Game Pass...).
- `logobrand/indonesia` (59): `ecommerce`, `fintech`, `bank`, `telco`, `transport`, `media`, `health`, `gov`... Tokopedia, Traveloka, DANA, OVO, GoPay, Vidio, Telkomsel, BRImo, myBCA and more.
- `logobrand/apps` (903): `finance`, `telco`, `travel`, `retail`, `media`, `social`, `tools`.

These are outline icons from [Arcticons](https://github.com/Arcticons-Team/Arcticons), **CC BY-SA 4.0**, not MIT. Credit Arcticons and share changes to those icons under the same license. See `THIRD_PARTY_NOTICES.md`. They are separate entry points on purpose: if you never import them, none of these icons are in your project. Popular games that are on Simple Icons (Steam, Epic Games, Valorant, League of Legends, Fortnite, PUBG...) are in `/platforms` and `/all` as before. Use `npx logobrand search <name>` to find any key.

## Any brand (`/all`)

```tsx
import { brand, brands, searchBrands } from "logobrand/all";

<BrandIcons items={[brand("Next.js"), brand("nodedotjs"), brand("lucide", { name: "Lucide Icons", url: "https://lucide.dev" })]} />
<BrandIcons items={brands(["react", "vue", "svelte"])} />

searchBrands("git"); // ["git", "github", "gitlab", ...]
```

**Logo and link: bundled or your own.** The logo and the link are separate, so you can mix them:

```jsx
brand("polarsh")                                              // bundled logo, bundled link
brand("polarsh", { url: "https://my.site" })                  // bundled logo, your link
brand("polarsh", { image: "https://cdn.me/polar.svg" })       // your logo URL, bundled link
brand("polarsh", { image: "/polar.png", url: "https://my.site" }) // your logo and your link
{ ...polarsh, icon: undefined, image: "/mine.svg" }          // same with a preset from /platforms
```

`image` is a URL, a path in `public/`, or an imported image object with a `src`. Because an item with both `icon` and `image` shows the icon, `brand()` drops the bundled icon when you pass a usable `image`; with a preset spread, set `icon: undefined` yourself.

`brand()` accepts a Simple Icons slug or a name and throws an error with suggestions when the brand is unknown, so typos fail at build time. Names of lesser-known brands are generated from the slug, so pass `{ name }` when you want exact spelling.

`/all` is about 5.5 MB. Use it in Server Components, and **do not import it from a file with `"use client"`**, or it will be shipped to the browser.

## Colors

Override CSS variables on the component or a parent:

```css
.my-wall { --bi-bg: #0b1020; --bi-color: #94a3b8; --bi-hover: #fff; --bi-line: rgba(255,255,255,.12); }
```

```tsx
<BrandIcons className="my-wall" items={...} gap={72} />   {/* marquee spacing: use the gap prop */}
```

`theme="auto"` uses `prefers-color-scheme`. If your site switches themes with a class (for example Tailwind's `dark`), use `theme="transparent"` and set the text color on a parent.

## Publishing to GitHub (maintainers)

`npm run push` runs the tests, commits, tags `v<version>` and pushes to `repository.url` of `package.json`. It never force-pushes. Without a `.git` folder it starts from the remote history, so your commit lands on top of what is on GitHub.

```bash
export GITHUB_TOKEN=github_pat_...   # fine-grained token, "Contents: read and write"
npm run push -- --dry-run            # show the steps, change nothing
npm run push                         # test, commit "Release 1.2.5", tag v1.2.5, push
npm run push -- --release            # also create the GitHub Release from the CHANGELOG
```

Options: `--message`, `--branch`, `--remote`, `--tag`, `--no-tag`, `--skip-tests`, `--dir`, `--help`. If you use SSH or a credential manager, you do not need a token. Make sure `CHANGELOG.md` has a `## <version>` section first. To rebuild the icon data after changing `scripts/`, run `npm run build`.

## TypeScript

Types are included. `logobrand/platforms`, `/all`, `/games`, `/indonesia`, `/apps` and `/styles.css` also resolve with the older `moduleResolution: "node"`. `import "logobrand/styles.css"` type-checks without a global `*.css` declaration (TypeScript 6 checks side-effect imports by default).

## Brand assets

The logo files are in [`assets/`](assets/). They are for the repository, the [docs site](https://logobrand.is-cool.dev) and social cards, and they are not part of the npm package. [`scripts/make-logo.py`](scripts/make-logo.py) draws all of them. The transparent files are white, so on a light page the preview shows the black version instead.

| Preview | File | Size | Use |
|---|---|---|---|
| <img src="assets/logo.png" alt="logobrand logo, white on black" width="240"> | [`logo.png`](assets/logo.png) | 2400 x 1000 | Mark and name, white on black |
| <picture><source media="(prefers-color-scheme: dark)" srcset="assets/logo-transparent.png"><img src="assets/logo.png" alt="logobrand logo, white on a transparent background" width="240"></picture> | [`logo-transparent.png`](assets/logo-transparent.png) | 2400 x 1000 | Mark and name, white on a transparent background, for dark pages |
| <img src="assets/icon.png" alt="logobrand mark, white on black" width="96"> | [`icon.png`](assets/icon.png) | 1024 x 1024 | Mark only, white on black, for avatars |
| <picture><source media="(prefers-color-scheme: dark)" srcset="assets/icon-transparent.png"><img src="assets/icon.png" alt="logobrand mark, white on a transparent background" width="96"></picture> | [`icon-transparent.png`](assets/icon-transparent.png) | 1024 x 1024 | Mark only, white on a transparent background |
| <img src="assets/social-preview.png" alt="logobrand social preview card" width="240"> | [`social-preview.png`](assets/social-preview.png) | 1280 x 640 | GitHub social preview, and the card for Open Graph and X on the docs site |
| <img src="assets/favicon-32.png" alt="favicon, 32 pixels" width="32"> <img src="assets/favicon-64.png" alt="favicon, 64 pixels" width="64"> <img src="assets/favicon-180.png" alt="favicon, 180 pixels" width="64"> <img src="assets/favicon-512.png" alt="favicon, 512 pixels" width="64"> | [`favicon-32.png`](assets/favicon-32.png), [`favicon-64.png`](assets/favicon-64.png), [`favicon-180.png`](assets/favicon-180.png), [`favicon-512.png`](assets/favicon-512.png) | 32, 64, 180 and 512 square | Site icons. The 180 px file is the Apple touch icon |

`npm run docs` copies the PNG files to `docs/assets/`, because GitHub Pages serves only `docs/`. Edit the script and run it again instead of editing the PNG files by hand.

## License and credits

MIT. Logos and brand names belong to their respective owners; check their brand guidelines before use.

- The **TelosForge** mark is traced from artwork supplied by its owner. **AgileBot** and **RoStudio** are traced from supplied PNG marks, and **Lemonade** is the icon from its logomark SVG.
- The AI tools and AI models icons come from [LobeHub Icons](https://github.com/lobehub/lobe-icons) (MIT).
- The `crypto` icons come from [cryptocurrency-icons](https://github.com/spothq/cryptocurrency-icons) (CC0).
- `logobrand/games`, `/indonesia` and `/apps` use [Arcticons](https://github.com/Arcticons-Team/Arcticons) (**CC BY-SA 4.0**). Details in `THIRD_PARTY_NOTICES.md`.
- Most icon data comes from [Simple Icons](https://simpleicons.org) (CC0) via react-icons.
- The **Polar** icon is the current Polar mark from [polarsource/polar](https://github.com/polarsource/polar) (Apache-2.0).
- The **AWS** icon is from [Font Awesome Free](https://fontawesome.com) 6 (brands, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).

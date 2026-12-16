# Third-party notices

The code of logobrand is MIT (see `LICENSE`). The logos are trademarks of their owners; check their brand guidelines before you use them.

Icon sources, by entry point:

| Entry point | Source | License |
|---|---|---|
| `logobrand/all`, `logobrand/platforms` | [Simple Icons](https://simpleicons.org) (via `react-icons`) | CC0 1.0 |
| AWS preset | [Font Awesome Free](https://fontawesome.com) brands | CC BY 4.0 |
| Polar preset | [polarsource/polar](https://github.com/polarsource/polar) | Apache-2.0 |
| AI tools and AI models groups | [Lobe Icons](https://github.com/lobehub/lobe-icons) | MIT |
| `crypto` group | [cryptocurrency-icons](https://github.com/spothq/cryptocurrency-icons) (via `@iconify-json/cryptocurrency`) | CC0 1.0 |
| `logobrand/games`, `logobrand/indonesia`, `logobrand/apps` | [Arcticons](https://github.com/Arcticons-Team/Arcticons) (via `@iconify-json/arcticons`) | **CC BY-SA 4.0** |

## Arcticons (CC BY-SA 4.0)

The icons in `dist/games.js`, `dist/indonesia.js` and `dist/apps.js` are from Arcticons by the Arcticons Team and contributors, <https://github.com/Arcticons-Team/Arcticons>, licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

Changes: each icon was converted into a JavaScript string and wrapped in `<g stroke-width="2">` so the lines stay readable at small sizes. The artwork itself is unchanged.

These files are the only part of the package under a share-alike license. They are separate entry points on purpose: if you never import `logobrand/games`, `logobrand/indonesia` or `logobrand/apps`, none of these icons end up in your project. If you do use them, credit Arcticons and share any changes to the icons under CC BY-SA 4.0.

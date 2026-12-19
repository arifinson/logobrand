# Assets

<img src="logo.png" alt="logobrand" width="320">

Logo files for logobrand. They are for the repository, the docs and social cards, and are not part of the npm package.

| File | Size | Use |
|---|---|---|
| `logo.png` | 2400 x 1000 | Mark and name, white on black |
| `logo-transparent.png` | 2400 x 1000 | Mark and name, white on a transparent background (for dark pages) |
| `icon.png` | 1024 x 1024 | Mark only, white on black (avatars) |
| `icon-transparent.png` | 1024 x 1024 | Mark only, white on a transparent background |
| `social-preview.png` | 1280 x 640 | GitHub social preview (Settings, Social preview) |
| `favicon-512.png`, `favicon-180.png`, `favicon-64.png`, `favicon-32.png` | square | Site icons |

All files are made by `scripts/make-logo.py` (see the header of that file). Edit the script and run it again instead of editing the PNG files by hand.

The docs site serves a copy of every PNG from `docs/assets/`. `npm run docs` makes that copy, so run it after you change a file here. The README shows all files in its Brand assets section.

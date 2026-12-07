# ZOUXTR — project archive

A static, dependency-free home page for all my public GitHub projects, styled
like a 1990s DOS terminal with a CRT monitor effect.

Live at **https://zouxtr.github.io/my_home_page/** (after GitHub Pages is enabled).

## What's inside

- **Plain HTML + CSS + vanilla JS.** No build step, no frameworks, no CDNs.
- **Bundled font** — VT323 (SIL Open Font License, see `assets/fonts/OFL.txt`),
  so it works fully offline.
- **11 public repositories**, all owned by `zouxtr`, no forks.
- **DOS-style UI** — monitor bezel, menu bar, `DIR` listing, panel windows,
  a command prompt, and a skippable BIOS boot sequence.
- **CRT effect** — scanlines, aperture grille, vignette, flicker and a rolling
  refresh beam. Toggle it with the `CRT` button or the `CRT` command.
- **Three palettes** — VGA (default), amber phosphor, green phosphor. Toggle
  with the `THEME` button or the `THEME` command; the choice is remembered.

## Structure

```
index.html              the page
404.html                DOS-style "BAD COMMAND OR FILE NAME" page
data/projects.json      the single source of truth for project data
css/                    theme, layout, components, CRT layers
js/                     data loading, rendering, prompt, boot, app wiring
assets/fonts/           bundled VT323 font + license
assets/screenshots/     one image per project (currently empty placeholders)
assets/favicon.svg
```

## Editing project data

Everything the page shows comes from **`data/projects.json`**. Each entry:

```json
{
  "name": "cube",
  "description": "Single-file Rubik's Cube scrambler ...",
  "language": "HTML",
  "stars": 0,
  "repoUrl": "https://github.com/zouxtr/cube",
  "websiteUrl": "https://example.com",
  "websiteIsPlaceholder": true,
  "screenshot": "assets/screenshots/cube.png",
  "topics": [],
  "updated": "2026-09-08T19:20:54Z"
}
```

- **`websiteUrl`** — the live site. Where a repo has no known site I set
  `https://example.com` and `"websiteIsPlaceholder": true`; the card then shows a
  red `?` marker. Replace the URL and set the flag to `false` when a real site
  exists.
- **`websiteIsPlaceholder`** — must be `true` or `false`.
- **`featured`** — optional. Set `"featured": true` on primary repos to float
  them to the top (in file order) and highlight them in yellow. Omit or set
  `false` for normal projects.
- **`updated`** — ISO timestamp; non-featured cards sort newest-first by this.
- The page validates the file on load and shows a clear error if a required
  field is missing or a `repoUrl` doesn't point at `github.com/zouxtr/`.

> **Note:** `walk-to-osm` advertises
> `https://zouxtr.github.io/walk-to-osm/` in its own README, but that GitHub
> Pages site is **not published yet** (it currently 404s). Either enable Pages
> for that repo or change its `websiteUrl` to `https://example.com` with
> `websiteIsPlaceholder: true`.

## Adding screenshots

`assets/screenshots/` holds one **empty** `*.png` per project. While a file is
empty, the card shows a red **NO SIGNAL** panel. To add a real screenshot,
**overwrite the empty file, keeping the same filename** — the card picks it up on
the next load. Recommended: 1280×720 (16:9) PNG/WebP under ~300 KB.
See `assets/screenshots/README.md` for the full filename → project table.

## Running locally

The page loads `data/projects.json` with `fetch()`, so open it over HTTP, not as
a `file://` URL:

```bash
python3 -m http.server 8080
# then open http://localhost:8080
```

## Commands (the `C:\>` prompt at the bottom)

| Command | Action |
|---|---|
| `HELP` | list commands |
| `DIR` / `LS` | list all projects |
| `ABOUT` | jump to the about section |
| `PROJECTS` | jump to the projects section |
| `OPEN <name>` | open a project's GitHub repo |
| `SITE <name>` | open a project's live website |
| `GITHUB` | open github.com/zouxtr |
| `THEME [vga\|amber\|green]` | switch palette |
| `CRT [on\|off]` | toggle the CRT effect |
| `CLEAR` / `CLS` | clear the output |

## Deploying to GitHub Pages

1. Push this folder to the repo.
2. Repo **Settings → Pages → Source: Deploy from a branch → `main` / `root`**.
3. `.nojekyll` is included so Jekyll doesn't touch the files.
4. Site appears at `https://<user>.github.io/<repo>/`.

All asset paths are relative, so it works at a subpath without changes.

## Accessibility

Semantic landmarks and headings, visible focus outlines, reduced-motion support
(disables flicker, beam and boot animation), full keyboard operation, and a
`<noscript>` list of every project so the page is usable without JavaScript.

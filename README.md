# Arithmetic Dynamics

[![CI](https://github.com/Simiacryptus/arithmatic-dynamics/actions/workflows/ci.yml/badge.svg)](https://github.com/Simiacryptus/arithmatic-dynamics/actions/workflows/ci.yml)
[![Play on GitHub Pages](https://img.shields.io/badge/Play-GitHub%20Pages-brightgreen)](https://simiacryptus.github.io/arithmatic-dynamics/)
[![Cognotik Games](https://img.shields.io/badge/Arcade-Cognotik%20Games-blue)](https://games.cognotik.com/games/arithmatic-dynamics/)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)

> **Split, swap, group, and combine chunky number tiles until a whole arithmetic expression shrinks down to a single answer — every legal move preserves the exact value.**

![Arithmetic Dynamics screenshot](demo/series/02-split-and-history/screenshots/03-round-twenty.webp)

## Play Online

- **Play this repo (GitHub Pages):** https://simiacryptus.github.io/arithmatic-dynamics/
- **Play in the arcade:** https://games.cognotik.com/games/arithmatic-dynamics/
- **Player guide & game overview:** See [`COGNOTIK.md`](COGNOTIK.md).

## Quick Start (Local Development)

Requires **Node.js 20+** ([download here](https://nodejs.org/)).

```bash
git clone https://github.com/Simiacryptus/arithmatic-dynamics.git
cd arithmatic-dynamics
./setup
./serve
```

Open **http://localhost:8080** in your browser.
_(On Windows PowerShell/CMD, run `npm run setup` and `npm run serve`.)_

## Fork & Make It Yours

This repo is designed to be forked, customized, and self-hosted for free on GitHub Pages:

1. Click **Fork** at the top right of this repository.
2. In your fork, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push any change to `main` — your live playable version will automatically deploy to `https://<your-username>.github.io/arithmatic-dynamics/`!

### Easy First Tweaks (5-Minute Experiments)

- **Change the color themes:** Edit `theme.themecad.js` and run `npm run solve:theme` to regenerate `tokens.css` and `themes.js`.
- **Add new handcrafted puzzles:** Open the level definitions in `src/game/levels/` and add a new puzzle with target move counts and allowed verbs.
- **Tweak random puzzle generation:** Adjust number ranges and operator weights in `src/game/generator.js`.
- **Add a new algebraic transformation:** Inspect `src/core/transformations.js` and `src/core/legality.js`, then add a matching unit test in `tests/transformations.test.js`.

## Project Map

```text
├── index.html          # Main entry page & welcome overlay
├── styles/             # Main layout, tile styling & move animations
├── src/
│   ├── core/           # Expression tree, value evaluation, legality & transformations
│   ├── game/           # Puzzle session state, star scoring, generator & levels/
│   ├── ui/             # Tile rendering, gestures, radial menu & move history
│   ├── color/          # ThemeCAD theme manager & contrast helpers
│   └── urlSettings.js  # Linkable URL settings parser
├── tests/              # Fast unit tests (run with ./test)
├── e2e/                # Playwright browser tests & narrated demo scripts
├── theme.themecad.js   # ThemeCAD color palette definitions
├── COGNOTIK.md         # Player-facing arcade description
├── setup / serve / build / test / check  # Standard lifecycle scripts
└── .github/workflows/  # CI validation & GitHub Pages auto-deploy
```

## Scripts

| Command   | Windows / npm   | What it does                                            |
| :-------- | :-------------- | :------------------------------------------------------ |
| `./setup` | `npm run setup` | Checks Node version and installs dev dependencies       |
| `./serve` | `npm run serve` | Starts local dev server at `http://localhost:8080`      |
| `./test`  | `npm test`      | Runs fast unit tests (`./test --coverage` for coverage) |
| `./build` | `npm run build` | Builds standalone static bundle in `dist/`              |
| `./check` | `npm run check` | Runs format, lint, theme validation, tests, and build   |

## Contributing & License

Ideas, bug reports, custom puzzle packs, and pull requests are all welcome! See [`CONTRIBUTING.md`](CONTRIBUTING.md) for a beginner-friendly walkthrough.

Licensed under the [Apache License 2.0](LICENSE).

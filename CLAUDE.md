# Mugna contributor guide

Mugna has one shared map engine and two front ends: the static browser build and
the Electron desktop shell. Keep tile geometry and print dimensions identical.

## Commands

- `npm ci` installs the exact dependencies in the lockfile.
- `npm test` runs geometry, export, and simulation unit tests.
- `npm run web:dev` starts the browser build locally.
- `npm run web:build` writes the GitHub Pages site to `dist/`.
- `npm start` starts the Electron desktop app.

## Key files

- `tiles.js`, `obstacle-tiles.js`, `layout.js`: measured paths and export frame.
- `renderer.js`, `index.html`, `styles.css`: map UI and browser interactions.
- `web-entry.js`, `web-files.js`, `vite.config.mjs`: browser entry and downloads.
- `main.js`, `preload.js`, `print-export.js`: desktop file and PDF operations.
- `pathfinding.js`, `robot-sim.js`: experimental Test Lab logic.

Keep saved JSON maps compatible when changing settings or tile IDs. A board may
extend beyond the selected print surface; exports crop to that surface without
rescaling tile sizes. Keep the Twentynine Robotics brand rules in `assets/BRAND.md`.

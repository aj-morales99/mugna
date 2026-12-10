# Contributing

Thanks for helping improve Mugna. The editor runs in a browser and as a local Electron app; changes should keep saved projects and print dimensions compatible.

Use [Mugna Issues](https://github.com/twentyninerobotics/mugna/issues) for bug reports and track suggestions.

## Get started

1. Install a current Node.js release.
2. Run `npm ci`, then `npm test` and `npm run web:dev`. Use `npm start` for the desktop app.
3. Make a focused change and describe what users will see differently.
4. Run `npm test`. For interaction or layout changes, check the affected flow in the app and include a screenshot in the pull request when useful.

## Where to work

- `tiles.js`: tile geometry, ports, and palette metadata. Shared edges must join at identical port coordinates. Keep existing tile IDs readable in old projects; hide obsolete tiles from the new palette instead of deleting them.
- `pathfinding.js` and `robot-sim.js`: route planning, clearance, and the experimental robot motion model. Keep numerical logic independent of the page where practical so it can be tested.
- `renderer.js`, `index.html`, `styles.css`: project state, controls, and visual layout. Save new project settings through the JSON serialization and loading path. Avoid breaking keyboard and pointer workflows.
- `main.js` and `preload.js`: desktop file access. Keep renderer access limited to the preload API.
- `test/`: tests for geometry, project rules, and motion calculations.

## Print and robot checks

- SVG exports use physical millimetre dimensions. Preserve the full grid and the chosen print surface when changing export code.
- Verify a new tile's ports and path at both default and reduced tile sizes. Smooth curves should join their neighbors without a seam.
- Simulation settings are estimates. Document assumptions about sensor spacing, motor speed, wheelbase, and the meaning of a passed preview. Do not present simulation results as validated physical robot performance.

Code contributions are accepted under the repository's MIT License. Keep public issues and sample files free of private event maps, personal data, and credentials.

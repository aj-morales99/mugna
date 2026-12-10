# Mugna

An open source tool for creating print sized line tracing maps. Build a map from measured tiles, mark possible obstacle locations, and export artwork at the chosen physical print size. Made by Twentynine Robotics.

[Open Mugna online](https://twentyninerobotics.github.io/mugna/) · [View the source](https://github.com/twentyninerobotics/mugna) · [Suggest a track](https://github.com/twentyninerobotics/mugna/issues/new/choose)

Mugna is in active development. Map creation and physical print sizing are the current focus; the Test Lab simulation is experimental. Suggestions for new track tiles and clearer workflows are welcome in GitHub Issues. See [Contributing](CONTRIBUTING.md) before sending a pull request.

## Run the web app

```bash
npm ci
npm test
npm run web:dev
```

Open the local address printed by Vite. To prepare a static site for GitHub Pages, run `npm run web:build`; the deployable files are in `dist/`. The web app downloads map JSON, SVG and PNG to your device and opens saved JSON files. No account or server storage is needed. The web build currently offers SVG in place of the desktop Photoshop PDF export, and browser fonts may differ between devices.

## Run the desktop app

```bash
npm ci
npm start
```

On a new Windows laptop, follow [Windows setup](docs/WINDOWS_SETUP.md). See [Contributing](CONTRIBUTING.md) for the project structure and contribution workflow.

## Build a map

- The default tile is **25 cm**. The default white path is **23 cm** wide and the black line is **30 mm** wide. A 20 cm robot has only 1.5 cm of white path on either side of a straight line at these settings, so test the robot on physical turns before printing a full course. Use larger tiles or paths if it needs more margin.
- **Basic** shows straight paths, corners, curves, and smooth waves. **Advanced** also shows zigzags and intersections. Older diagonal tiles remain available when opening existing projects.
- **Right angles** includes four half-box tiles. Each starts and ends at a side midpoint and follows three tile edges; adjacent tiles align along their shared edge.
- Number shortcuts show tile previews. Place tiles with a click or drag. A tile click keeps the current zoom and scroll position. Use the zoom buttons or **Alt + wheel** to zoom at the pointer; ordinary wheel movement scrolls.
- Set the **print surface** to the exact dimensions you will send to the printer. The **tile board** is the centered editing workspace and may be larger than the print surface. The setup preview shows how much will be cropped. The safe-edge guide is a warning line inside the print area, not another crop. Rounded corners default to half the tile size; right-click a placed corner to adjust it.

## Plan obstacle locations

Expand **Obstacle locations** in Map Maker. Set the center grid spacing and square obstacle footprint in centimetres, then choose **Place locations** and click the print area. Markers snap to the measured grid and stay inside the print edge. Drag a marker to another grid point, or right-click it to remove it. The list shows each location's center position measured from the printed page's top-left corner. Save the project to keep these locations with the map.

Choose **Export guide SVG** for the organizer's map with a placement grid and numbered possible locations. Its page size matches the print surface. The regular Photoshop, Illustrator, Canva and PNG exports omit the grid and location markers, so they cannot accidentally appear on the printed course.

Under **Obstacle paths**, choose **Box left → right** or **Box top → bottom** for a centered square with connectors on only the chosen axis. Adjacent boxes of the same orientation join into one rectangle. At full tile size, the box reaches the tile edges and its connectors disappear. The four T tiles each have one cap, on the named edge, with a line extending across the tile. Box size defaults to half a tile; T cap length defaults to one third. Change both in **Box and T path sizes** under Print setup. These are track tiles with the same white path and black line widths as other tiles. **Possible obstacle locations** remains a separate organizer guide.

To center a box on the boundary between two tiles, place **Half box on right edge** in the left tile and **Half box on left edge** in the right tile. Top and bottom halves work the same way for vertically adjacent tiles. Give both halves the same box size; right-click a placed half to edit its size. **Broken line horizontal** and **Broken line vertical** keep a continuous white path and print the black tracing line in long dashes. **Half broken** tiles place a broken section on just one half of the tile; pair right with left or bottom with top to center that section on a tile seam.

The diagonal path tiles are available again in the tile picker. In Print export, enable **Snap grid** to align artwork at 1, 2, 5, 10, 15, or 20 cm increments. Add an Arrow in Layers for a small triangle marker, then adjust its fill color, size, and rotation in Properties.

## Finish and print

On desktop, the **Export** button offers Photoshop PDF, Illustrator SVG, Canva SVG, and PNG. The web app offers SVG and PNG; PDF conversion remains desktop-only. The **Print export** tab previews only the selected print surface. Tiles can extend past its edge in Map Maker, but the export crops them at the white print frame without changing tile or stroke size. The printed border uses the print surface's edge for its offset, width and color. Right-click a round corner or gentle bend to set that tile's radius or bend depth, up to half the tile size. The same shape is used in the Test Lab route and export.

**Photoshop print PDF** is a vector base compatible with older Photoshop versions. Open it in Photoshop and choose the needed resolution, or place it in an existing document as a Smart Object. **Print-size SVG** records the same physical page in points (72 points per inch) and writes the track paths and strokes in that same coordinate system for Illustrator. **Canva upload SVG** keeps the vector geometry but uses a 200 px upload width; create the Canva canvas at the pixel dimensions shown in the app, fill the page with the map, and set the printer's final physical size to the inches shown. Importing into a design tool can change scale, so proof one tile at its intended centimetres before production. Older projects with in-app artwork still include those layers in the separate **Full SVG** export.

SVG remains vector at any print size. PNG is limited to 16,000 pixels per side and 100 million pixels total. Canva currently limits custom pixel dimensions and SVG uploads; see [Canva custom size](https://www.canva.com/help/design-from-scratch/) and [SVG upload requirements](https://www.canva.com/help/upload-formats-requirements/). Photoshop can open vector artwork at a chosen resolution; check the resolution if converting it to pixels. This app does not export a layered PSD.

## Test Lab

Set a start tile and heading, plan a route, then run a robot preview. The preview begins on the selected tile's centerline. Test Lab has its own Fit, zoom, and Center controls; **Alt + wheel** zooms at the pointer. Base speed, kP, and kD default to **120 PWM**, **0.07**, and **0.08**. The calculation follows the supplied NanoMCB10A_8CH sketch's PD wheel commands: left = speed + correction and right = speed − correction, each limited to ±255. Project JSON saves the tuning and the motor, wheelbase, and sensor span estimates.

The preview estimates a sensor position from the planned line and uses a differential drive motion model. It does not reproduce the Nano's real sensor readings, motor response, wheel slip, or surface conditions. Treat a failed run as a design warning and a passed run as a reason to proceed to a physical test, not proof that the robot will complete the printed map.

## Project files

`renderer.js` handles app state and interaction, `tiles.js` defines paths and ports, `pathfinding.js` plans routes and checks clearance, `robot-sim.js` runs the PD motion preview, and `main.js` handles desktop file operations. The source, tests, and lockfile are included. Generated builds and `node_modules` are excluded.

The header displays the user-provided Twentynine Robotics logo from `assets/twentynine-robotics-logo.svg`. The route-and-grid mark in `assets/line-trace-app-mark.svg` is the app icon; its PNG and ICO copies support desktop windows and packaging. The code is MIT licensed; [brand use](assets/BRAND.md) is documented separately.
